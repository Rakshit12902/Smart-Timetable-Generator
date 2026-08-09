import collections
from ortools.sat.python import cp_model
from typing import List, Dict, Any
from datetime import time
import uuid

# Define the standard time slots for a day
# 6 slots per day, satisfying "10 min break after 2 classes" and "lunch break slot"
TIMESLOTS = [
    {"id": 0, "start": time(9, 0), "end": time(10, 0)},
    {"id": 1, "start": time(10, 0), "end": time(11, 0)},
    # 11:00 - 11:10 (10 min break)
    {"id": 2, "start": time(11, 10), "end": time(12, 10)},
    {"id": 3, "start": time(12, 10), "end": time(13, 10)},
    # 13:10 - 14:00 (50 min lunch break)
    {"id": 4, "start": time(14, 0), "end": time(15, 0)},
    {"id": 5, "start": time(15, 0), "end": time(16, 0)},
]
DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

def generate_timetable(
    allocations: List[Dict[str, Any]],
    rooms: List[Dict[str, Any]],
    sections: List[Dict[str, Any]],
    existing_schedules: List[Dict[str, Any]] = None,
    pref_data: Dict[str, Any] = None,
    solver_time_limit: float = 120.0
) -> List[Dict[str, Any]]:
    """
    Generates a conflict-free timetable using Google OR-Tools CP-SAT solver.
    """
    model = cp_model.CpModel()
    
    # Pre-process inputs for quick lookup
    room_capacity = {r['id']: r['capacity'] for r in rooms}
    section_strength = {s['id']: s['student_strength'] for s in sections}
    
    # 1. Variables
    # x[allocation_id, day, slot, room_id] = True/False
    x = {}
    for alloc in allocations:
        is_lab = alloc.get('is_lab', False) or alloc.get('lab_block_size', 1) > 1
        sec_size = section_strength.get(alloc['section_id'], 0)
        
        for d, day in enumerate(DAYS):
            for s, slot in enumerate(TIMESLOTS):
                for r in rooms:
                    r_cap = room_capacity[r['id']]
                    r_type = str(r.get('type', '')).lower()
                    
                    if is_lab:
                        # For labs, prefer lab rooms.
                        # If lab rooms exist, use lab rooms with capacity >= 30 (to accommodate lab batches)
                        lab_rooms = [rm for rm in rooms if 'lab' in str(rm.get('type', '')).lower()]
                        if lab_rooms:
                            if 'lab' not in r_type:
                                continue
                            if r_cap < min(sec_size, 30):
                                continue
                        else:
                            if r_cap < sec_size:
                                continue
                    else:
                        # For theory classes, require room capacity >= section size
                        if r_cap < sec_size:
                            continue

                    x[(alloc['id'], d, s, r['id'])] = model.NewBoolVar(
                        f"x_a{alloc['id']}_d{d}_s{s}_r{r['id']}"
                    )
    
    # 2. Hard Constraints
    
    # A. Each allocation needs to be taught a certain number of times per week.
    for alloc in allocations:
        weekly_hours = alloc.get('weekly_hours', 1)
        lab_block_size = alloc.get('lab_block_size', 2 if alloc.get('is_lab') else 1)
        is_lab = alloc.get('is_lab', False) or lab_block_size > 1
        
        # Total slots per week
        model.Add(
            sum(
                x[(alloc['id'], d, s, r['id'])]
                for d in range(len(DAYS))
                for s in range(len(TIMESLOTS))
                for r in rooms
                if (alloc['id'], d, s, r['id']) in x
            ) == weekly_hours
        )
        
        if is_lab and lab_block_size > 1:
            # Continuous lab block constraint
            # Avoid crossing the lunch break (between slot 3 and 4)
            valid_start_slots = []
            for s in range(len(TIMESLOTS)):
                if s + lab_block_size <= len(TIMESLOTS):
                    # Check if it crosses lunch break (s <= 3 and s + lab_block_size > 4)
                    # Slot 3 is 12:10-13:10, Slot 4 is 14:00-15:00
                    if s <= 3 and s + lab_block_size > 4:
                        continue
                    valid_start_slots.append(s)
            
            # Non-start slots cannot initiate a block independently
            for d in range(len(DAYS)):
                for r in rooms:
                    for s in range(len(TIMESLOTS)):
                        if (alloc['id'], d, s, r['id']) in x:
                            # A slot s is valid if it belongs to ANY valid start block
                            valid_for_s = any(start <= s < start + lab_block_size for start in valid_start_slots)
                            if not valid_for_s:
                                model.Add(x[(alloc['id'], d, s, r['id'])] == 0)
                
                # For each valid start slot, if it's used, the next N-1 slots must also be used in the SAME room
                for s in valid_start_slots:
                    for r in rooms:
                        if (alloc['id'], d, s, r['id']) in x:
                            # We create a boolean for "this block starts here"
                            b_start = model.NewBoolVar(f"start_a{alloc['id']}_d{d}_s{s}_r{r['id']}")
                            # If b_start is true, all N slots are true
                            for offset in range(lab_block_size):
                                if (alloc['id'], d, s + offset, r['id']) in x:
                                    model.AddImplication(b_start, x[(alloc['id'], d, s + offset, r['id'])])
                            # If this slot is used but it's NOT part of a block starting earlier, it must start here
                            # Actually, simpler logic:
                            # if slot s is true AND slot s-1 is false, then slots s+1...s+N-1 must be true.
                            prev_var = x[(alloc['id'], d, s-1, r['id'])] if s > 0 and (alloc['id'], d, s-1, r['id']) in x else None
                            if prev_var is not None:
                                # if x[s] and not x[s-1], then x[s+1]..
                                start_condition = model.NewBoolVar(f"cond_a{alloc['id']}_d{d}_s{s}_r{r['id']}")
                                model.AddBoolAnd([x[(alloc['id'], d, s, r['id'])], prev_var.Not()]).OnlyEnforceIf(start_condition)
                                model.AddBoolOr([x[(alloc['id'], d, s, r['id'])].Not(), prev_var]).OnlyEnforceIf(start_condition.Not())
                                
                                for offset in range(1, lab_block_size):
                                    if (alloc['id'], d, s + offset, r['id']) in x:
                                        model.AddImplication(start_condition, x[(alloc['id'], d, s + offset, r['id'])])
                            else:
                                for offset in range(1, lab_block_size):
                                    if (alloc['id'], d, s + offset, r['id']) in x:
                                        model.AddImplication(x[(alloc['id'], d, s, r['id'])], x[(alloc['id'], d, s + offset, r['id'])])
        else:
            # Soft-ish Hard constraint for normal theory classes: avoid scheduling same subject for same section multiple times per day if weekly_hours <= 5
            max_per_day = 1 if weekly_hours <= 5 else 2
            for d in range(len(DAYS)):
                model.Add(
                    sum(
                        x[(alloc['id'], d, s, r['id'])]
                        for s in range(len(TIMESLOTS))
                        for r in rooms
                        if (alloc['id'], d, s, r['id']) in x
                    ) <= max_per_day
                )
        
    # B. Faculty No-Overlap & Max Consecutive Hours Limit & Building Travel
    faculty_allocs = collections.defaultdict(list)
    for alloc in allocations:
        faculty_allocs[alloc['faculty_id']].append(alloc['id'])
        
    for f_id, alloc_ids in faculty_allocs.items():
        pref = pref_data.get(f_id, {}) if pref_data else {}
        max_daily = pref.get('max_daily_hours', 4)
        max_consec = pref.get('max_consecutive_hours', 2)
        
        for d in range(len(DAYS)):
            # Max Daily Hours per Faculty
            model.Add(
                sum(
                    x[(a_id, d, s, r['id'])]
                    for s in range(len(TIMESLOTS))
                    for a_id in alloc_ids
                    for r in rooms
                    if (a_id, d, s, r['id']) in x
                ) <= max_daily
            )
            
            # B1. No overlap per slot
            for s in range(len(TIMESLOTS)):
                model.AddAtMostOne(
                    x[(a_id, d, s, r['id'])]
                    for a_id in alloc_ids
                    for r in rooms
                    if (a_id, d, s, r['id']) in x
                )
            
            # B2. Strict Max Consecutive Hours Limit (No max_consec + 1 consecutive slots allowed)
            for s in range(len(TIMESLOTS) - max_consec):
                model.Add(
                    sum(
                        x[(a_id, d, s + offset, r['id'])]
                        for offset in range(max_consec + 1)
                        for a_id in alloc_ids
                        for r in rooms
                        if (a_id, d, s + offset, r['id']) in x
                    ) <= max_consec
                )
                
            # B3. Inter-Building Travel Buffer (Prevent back-to-back if different buildings)
            for s in range(len(TIMESLOTS) - 1):
                for r1 in rooms:
                    for r2 in rooms:
                        b1 = r1.get('building_name')
                        b2 = r2.get('building_name')
                        if b1 and b2 and b1 != b2:
                            # If faculty is in r1 at slot s, they cannot be in r2 at slot s+1
                            sum_r1 = sum(x[(a_id, d, s, r1['id'])] for a_id in alloc_ids if (a_id, d, s, r1['id']) in x)
                            sum_r2 = sum(x[(a_id, d, s+1, r2['id'])] for a_id in alloc_ids if (a_id, d, s+1, r2['id']) in x)
                            # Implication: if sum_r1 is 1, sum_r2 must be 0
                            b_r1_active = model.NewBoolVar(f"f{f_id}_d{d}_s{s}_r{r1['id']}")
                            model.Add(sum_r1 == 1).OnlyEnforceIf(b_r1_active)
                            model.Add(sum_r1 == 0).OnlyEnforceIf(b_r1_active.Not())
                            model.Add(sum_r2 == 0).OnlyEnforceIf(b_r1_active)

    # C. Section No-Overlap
    section_allocs = collections.defaultdict(list)
    for alloc in allocations:
        section_allocs[alloc['section_id']].append(alloc['id'])
        
    for s_id, alloc_ids in section_allocs.items():
        for d in range(len(DAYS)):
            for s in range(len(TIMESLOTS)):
                model.AddAtMostOne(
                    x[(a_id, d, s, r['id'])]
                    for a_id in alloc_ids
                    for r in rooms
                    if (a_id, d, s, r['id']) in x
                )

    # D. Room No-Overlap
    for r in rooms:
        for d in range(len(DAYS)):
            for s in range(len(TIMESLOTS)):
                model.AddAtMostOne(
                    x[(alloc['id'], d, s, r['id'])]
                    for alloc in allocations
                    if (alloc['id'], d, s, r['id']) in x
                )
                
    # E. Existing Schedules (Partial Generation)
    if existing_schedules:
        for existing in existing_schedules:
            try:
                d_idx = DAYS.index(existing['day_of_week'])
                s_idx = next(i for i, slot in enumerate(TIMESLOTS) if slot['start'] == existing['start_time'])
            except (ValueError, StopIteration):
                continue
                
            # Block the room
            r_id = existing['room_id']
            model.Add(
                sum(x[(alloc['id'], d_idx, s_idx, r_id)] for alloc in allocations if (alloc['id'], d_idx, s_idx, r_id) in x) == 0
            )
            
            # Block the faculty
            f_id = existing['faculty_id']
            faculty_alloc_ids = faculty_allocs.get(f_id, [])
            if faculty_alloc_ids:
                model.Add(
                    sum(x[(a_id, d_idx, s_idx, r['id'])] for a_id in faculty_alloc_ids for r in rooms if (a_id, d_idx, s_idx, r['id']) in x) == 0
                )
                
    # 3. Soft Constraints / Objective: Distribute room usage & prefer matching room types
    # Prefer 'Theory' / 'Classroom' rooms for theory subjects over 'Lab' rooms if multiple rooms exist
    objective_terms = []
    for (a_id, d, s, r_id), var in x.items():
        room_obj = next((r for r in rooms if r['id'] == r_id), None)
        if room_obj and room_obj.get('type'):
            rtype = str(room_obj.get('type')).lower()
            # Penalty for placing normal classes in Lab rooms if non-lab rooms exist
            if 'lab' in rtype:
                objective_terms.append(var * -10)
            else:
                objective_terms.append(var * 5)
                
        # Faculty Preference Soft Constraints
        fac_id = next((a['faculty_id'] for a in allocations if a['id'] == a_id), None)
        if fac_id and pref_data and fac_id in pref_data:
            pref = pref_data[fac_id]
            day_name = DAYS[d]
            start_time_str = TIMESLOTS[s]['start'].strftime("%H:%M")
            
            # Check preferred
            for p_slot in pref.get('preferred_slots', []):
                if p_slot.get('day') == day_name and p_slot.get('start_time') == start_time_str:
                    objective_terms.append(var * 20)  # High reward
                    
            # Check unpreferred
            for u_slot in pref.get('unpreferred_slots', []):
                if u_slot.get('day') == day_name and u_slot.get('start_time') == start_time_str:
                    objective_terms.append(var * -20) # High penalty
                
    if objective_terms:
        model.Maximize(sum(objective_terms))
                
    # 3. Solve
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = float(solver_time_limit)
    status = solver.Solve(model)
    
    # 4. Extract Solution
    results = []
    if status == cp_model.OPTIMAL or status == cp_model.FEASIBLE:
        for alloc in allocations:
            for d, day in enumerate(DAYS):
                for s, slot in enumerate(TIMESLOTS):
                    for r in rooms:
                        key = (alloc['id'], d, s, r['id'])
                        if key in x and solver.Value(x[key]):
                            results.append({
                                "allocation_id": alloc['id'],
                                "room_id": r['id'],
                                "day_of_week": day,
                                "start_time": slot['start'],
                                "end_time": slot['end']
                            })
    else:
        raise Exception("No feasible schedule could be found with the given constraints.")
        
    return results
