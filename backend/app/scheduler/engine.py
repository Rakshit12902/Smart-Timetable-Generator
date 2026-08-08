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
        
        if is_lab and lab_block_size == 2:
            # Continuous 2-hour lab block constraint:
            # Valid start slots for a 2-hour block are 0, 2, 4 (so they don't cross breaks)
            valid_start_slots = [0, 2, 4]
            
            # Non-start slots cannot initiate a block independently
            for d in range(len(DAYS)):
                for r in rooms:
                    for s in range(len(TIMESLOTS)):
                        if (alloc['id'], d, s, r['id']) in x:
                            if s not in valid_start_slots and (s - 1) not in valid_start_slots:
                                # Slot cannot be used if it's not a valid start nor part of a block
                                model.Add(x[(alloc['id'], d, s, r['id'])] == 0)
                
                # For each valid start slot s, if slot s is used in room r, then slot s+1 MUST be used in the SAME room r
                for s in valid_start_slots:
                    s_next = s + 1
                    for r in rooms:
                        if (alloc['id'], d, s, r['id']) in x and (alloc['id'], d, s_next, r['id']) in x:
                            model.Add(x[(alloc['id'], d, s, r['id'])] == x[(alloc['id'], d, s_next, r['id'])])
                        elif (alloc['id'], d, s, r['id']) in x:
                            model.Add(x[(alloc['id'], d, s, r['id'])] == 0)
                            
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
        
    # B. Faculty No-Overlap & Max 2 Consecutive Hours Limit
    faculty_allocs = collections.defaultdict(list)
    for alloc in allocations:
        faculty_allocs[alloc['faculty_id']].append(alloc['id'])
        
    for f_id, alloc_ids in faculty_allocs.items():
        for d in range(len(DAYS)):
            # B1. No overlap per slot
            for s in range(len(TIMESLOTS)):
                model.AddAtMostOne(
                    x[(a_id, d, s, r['id'])]
                    for a_id in alloc_ids
                    for r in rooms
                    if (a_id, d, s, r['id']) in x
                )
            
            # B2. Strict Max 2 Consecutive Hours Limit (No 3 consecutive slots allowed)
            for s in range(len(TIMESLOTS) - 2):
                model.Add(
                    sum(
                        x[(a_id, d, s + offset, r['id'])]
                        for offset in range(3)
                        for a_id in alloc_ids
                        for r in rooms
                        if (a_id, d, s + offset, r['id']) in x
                    ) <= 2
                )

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
