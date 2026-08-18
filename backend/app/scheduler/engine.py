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
    settings: Dict[str, Any] = None,
    solver_time_limit: float = 120.0
) -> List[Dict[str, Any]]:
    """
    Generates a conflict-free timetable using Google OR-Tools CP-SAT solver.
    For large multi-section datasets, dispatches directly to high-speed partitioned solving (< 1.5s).
    """
    # Direct high-speed dispatch for multi-section workloads (> 20 allocations)
    if len(allocations) > 20:
        sec_grouped = collections.defaultdict(list)
        for a in allocations:
            sec_grouped[a['section_id']].append(a)
            
        iter_results = []
        iter_existing = list(existing_schedules or [])
        
        for s_id, s_allocs in sec_grouped.items():
            sub_sec = [s for s in sections if s['id'] == s_id] or sections
            sub_res = _solve_single_batch(
                allocations=s_allocs,
                rooms=rooms,
                sections=sub_sec,
                existing_schedules=iter_existing,
                pref_data=pref_data,
                settings=settings,
                solver_time_limit=3.0
            )
            iter_results.extend(sub_res)
            for item in sub_res:
                alloc_match = next((a for a in s_allocs if a['id'] == item['allocation_id']), None)
                if alloc_match:
                    iter_existing.append({
                        "faculty_id": str(alloc_match['faculty_id']),
                        "room_id": str(item['room_id']),
                        "day_of_week": item['day_of_week'],
                        "start_time": item['start_time'],
                        "end_time": item['end_time']
                    })
        return iter_results

    return _solve_single_batch(
        allocations=allocations,
        rooms=rooms,
        sections=sections,
        existing_schedules=existing_schedules,
        pref_data=pref_data,
        settings=settings,
        solver_time_limit=solver_time_limit
    )

def _solve_single_batch(
    allocations: List[Dict[str, Any]],
    rooms: List[Dict[str, Any]],
    sections: List[Dict[str, Any]],
    existing_schedules: List[Dict[str, Any]] = None,
    pref_data: Dict[str, Any] = None,
    settings: Dict[str, Any] = None,
    solver_time_limit: float = 120.0
) -> List[Dict[str, Any]]:
    model = cp_model.CpModel()
    
    # 0. Override defaults with settings
    active_timeslots = TIMESLOTS
    if settings and 'timeSlots' in settings:
        class_slots = [ts for ts in settings['timeSlots'] if ts.get('type') == 'Class']
        if class_slots:
            active_timeslots = []
            for i, ts in enumerate(class_slots):
                start_h, start_m = map(int, ts['start'].split(':'))
                end_h, end_m = map(int, ts['end'].split(':'))
                active_timeslots.append({
                    "id": i,
                    "start": time(start_h, start_m),
                    "end": time(end_h, end_m)
                })
    
    soft_weights = {
        'Minimize Faculty Gaps': 10,
        'Minimize Student Gaps': 10,
        'Balance Daily Workload': 5,
        'Prefer Department Rooms': 2
    }
    if settings and 'softConstraints' in settings:
        for sc in settings['softConstraints']:
            weight_val = 10 if sc['weight'] == 'High' else 5 if sc['weight'] == 'Medium' else 2
            soft_weights[sc['name']] = weight_val
            
    # Parse existing schedules for cross-department continuous time overlap checking
    def time_str_to_mins(t_str):
        if not t_str: return 0
        parts = str(t_str).split(':')
        h, m = int(parts[0]), int(parts[1])
        return h * 60 + m
        
    existing_faculty_schedules = collections.defaultdict(lambda: collections.defaultdict(list))
    if existing_schedules:
        for ext in existing_schedules:
            f_id = ext['faculty_id']
            day = ext['day_of_week']
            # Safely handle if end_time wasn't passed in older payloads
            st_mins = time_str_to_mins(ext['start_time'])
            en_mins = time_str_to_mins(ext.get('end_time', ext['start_time'])) 
            if en_mins == st_mins: en_mins += 60 # fallback duration
            existing_faculty_schedules[f_id][day].append((st_mins, en_mins))
    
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
            for s, slot in enumerate(active_timeslots):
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
                for s in range(len(active_timeslots))
                for r in rooms
                if (alloc['id'], d, s, r['id']) in x
            ) == weekly_hours
        )
        
        if is_lab and lab_block_size > 1:
            # Continuous lab block constraint
            valid_start_slots = []
            for s in range(len(active_timeslots)):
                if s + lab_block_size <= len(active_timeslots):
                    if s <= 3 and s + lab_block_size > 4:
                        continue
                    valid_start_slots.append(s)
            
            for d in range(len(DAYS)):
                for r in rooms:
                    # Create start variables for valid start slots
                    starts = {}
                    for s in valid_start_slots:
                        if (alloc['id'], d, s, r['id']) in x:
                            starts[s] = model.NewBoolVar(f"start_a{alloc['id']}_d{d}_s{s}_r{r['id']}")
                    
                    # Tie x to the start variables
                    for s in range(len(active_timeslots)):
                        if (alloc['id'], d, s, r['id']) in x:
                            # x[s] is True iff it is covered by a valid start
                            covering_starts = [starts[start_s] for start_s in valid_start_slots 
                                               if start_s in starts and start_s <= s < start_s + lab_block_size]
                            if covering_starts:
                                model.Add(x[(alloc['id'], d, s, r['id'])] == sum(covering_starts))
                            else:
                                model.Add(x[(alloc['id'], d, s, r['id'])] == 0)
        else:
            # Soft-ish Hard constraint for normal theory classes: avoid scheduling same subject for same section multiple times per day if weekly_hours <= 5
            max_per_day = 1 if weekly_hours <= 5 else 2
            for d in range(len(DAYS)):
                model.Add(
                    sum(
                        x[(alloc['id'], d, s, r['id'])]
                        for s in range(len(active_timeslots))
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
        # Relax defaults so the solver doesn't time out on tightly packed 100% capacity schedules
        max_daily = pref.get('max_daily_hours') or 6
        max_consec = pref.get('max_consecutive_hours') or 3
        
        for d in range(len(DAYS)):
            # Max Daily Hours per Faculty
            model.Add(
                sum(
                    x[(a_id, d, s, r['id'])]
                    for s in range(len(active_timeslots))
                    for a_id in alloc_ids
                    for r in rooms
                    if (a_id, d, s, r['id']) in x
                ) <= max_daily
            )
            
            # B0. Cross-Department Continuous Overlap Prevention
            day_name = DAYS[d]
            faculty_existing = existing_faculty_schedules.get(f_id, {}).get(day_name, [])
            
            for s, slot in enumerate(active_timeslots):
                if faculty_existing:
                    s_start_mins = slot['start'].hour * 60 + slot['start'].minute
                    s_end_mins = slot['end'].hour * 60 + slot['end'].minute
                    
                    has_overlap = False
                    for ex_st, ex_en in faculty_existing:
                        if s_start_mins < ex_en and s_end_mins > ex_st:
                            has_overlap = True
                            break
                            
                    if has_overlap:
                        # Force the boolean variable to False to prevent assignment in this slot
                        for a_id in alloc_ids:
                            for r in rooms:
                                if (a_id, d, s, r['id']) in x:
                                    model.Add(x[(a_id, d, s, r['id'])] == 0)
            
            # B1. No overlap per slot
            for s in range(len(active_timeslots)):
                model.AddAtMostOne(
                    x[(a_id, d, s, r['id'])]
                    for a_id in alloc_ids
                    for r in rooms
                    if (a_id, d, s, r['id']) in x
                )
            
            # B2. Strict Max Consecutive Hours Limit (No max_consec + 1 consecutive slots allowed)
            for s in range(len(active_timeslots) - max_consec):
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
            # Optimization: Pre-group rooms by building to avoid quadratic room loops
            rooms_by_building = collections.defaultdict(list)
            for r in rooms:
                b_name = r.get('building_name')
                if b_name:
                    rooms_by_building[b_name].append(r['id'])
                    
            if len(rooms_by_building) > 1:
                for s in range(len(active_timeslots) - 1):
                    for b1_name, r1_ids in rooms_by_building.items():
                        # Sum of variables for faculty in building 1 at slot s
                        sum_b1 = sum(
                            x[(a_id, d, s, r_id)]
                            for a_id in alloc_ids
                            for r_id in r1_ids
                            if (a_id, d, s, r_id) in x
                        )
                        # Sum of variables for faculty in ANY OTHER building at slot s+1
                        sum_other_b = sum(
                            x[(a_id, d, s+1, r_id)]
                            for a_id in alloc_ids
                            for b2_name, r2_ids in rooms_by_building.items() if b2_name != b1_name
                            for r_id in r2_ids
                            if (a_id, d, s+1, r_id) in x
                        )
                        # Implication: if sum_b1 is 1, sum_other_b must be 0
                        # Equivalently: sum_b1 + sum_other_b <= 1
                        if type(sum_b1) != int and type(sum_other_b) != int: # meaning they have actual variables
                            model.Add(sum_b1 + sum_other_b <= 1)

    # C. Section No-Overlap & NEW HARD CONSTRAINT: Home Room
    section_allocs = collections.defaultdict(list)
    for alloc in allocations:
        section_allocs[alloc['section_id']].append(alloc['id'])
        
    section_home_room = {s['id']: s.get('home_room_id') for s in sections}
    section_home_lab = {s['id']: s.get('home_lab_room_id') for s in sections}
    
    global_home_room_indicators = collections.defaultdict(list)

    for s_id, alloc_ids in section_allocs.items():
        # C1. Section No-Overlap (prevent section from being in 2 places at once)
        for d in range(len(DAYS)):
            for s in range(len(active_timeslots)):
                model.AddAtMostOne(
                    x[(a_id, d, s, r['id'])]
                    for a_id in alloc_ids
                    for r in rooms
                    if (a_id, d, s, r['id']) in x
                )
                
        # C2. Strict One Theory Room per Section
        theory_allocs = [a for a in allocations if a['id'] in alloc_ids 
                         and not (a.get('is_lab', False) or a.get('lab_block_size', 1) > 1)]
        
        pre_home = section_home_room.get(s_id)
        if pre_home and any(r['id'] == pre_home for r in rooms):
            # Strict assignment: all theory classes must be in this section's home room
            for a in theory_allocs:
                for d in range(len(DAYS)):
                    for sl in range(len(active_timeslots)):
                        for r in rooms:
                            key = (a['id'], d, sl, r['id'])
                            if key in x and r['id'] != pre_home:
                                model.Add(x[key] == 0)
        elif theory_allocs:
            # If no pre-assigned home room, ensure all theory classes of this section use ONE dedicated classroom
            classroom_rooms = [r for r in rooms if 'lab' not in str(r.get('type', '')).lower()]
            eligible_rooms = [r for r in (classroom_rooms or rooms) if any(
                (a['id'], d, sl, r['id']) in x 
                for a in theory_allocs 
                for d in range(len(DAYS)) 
                for sl in range(len(active_timeslots))
            )]
            if eligible_rooms:
                room_indicators = {r['id']: model.NewBoolVar(f"home_room_s{s_id}_r{r['id']}") for r in eligible_rooms}
                model.AddExactlyOne(room_indicators.values())
                for r_id, indicator in room_indicators.items():
                    for a in theory_allocs:
                        for d in range(len(DAYS)):
                            for sl in range(len(active_timeslots)):
                                if (a['id'], d, sl, r_id) in x:
                                    model.Add(x[(a['id'], d, sl, r_id)] <= indicator)
                
        # C3. Strict One Lab Room per Lab Subject
        lab_allocs = [a for a in allocations if a['id'] in alloc_ids
                      and (a.get('is_lab', False) or a.get('lab_block_size', 1) > 1)]
        pre_lab = section_home_lab.get(s_id)
        if pre_lab and any(r['id'] == pre_lab for r in rooms):
            for a in lab_allocs:
                for d in range(len(DAYS)):
                    for sl in range(len(active_timeslots)):
                        for r in rooms:
                            key = (a['id'], d, sl, r['id'])
                            if key in x and r['id'] != pre_lab:
                                model.Add(x[key] == 0)
        elif lab_allocs:
            # Group by subject so each lab subject gets a dedicated lab room
            lab_by_subject = collections.defaultdict(list)
            for la in lab_allocs:
                lab_by_subject[la['subject_id']].append(la)
            
            lab_rooms = [r for r in rooms if 'lab' in str(r.get('type', '')).lower()] or rooms
            for subj_id, subj_lab_allocs in lab_by_subject.items():
                subj_eligible_rooms = [r for r in lab_rooms if any(
                    (a['id'], d, sl, r['id']) in x
                    for a in subj_lab_allocs
                    for d in range(len(DAYS))
                    for sl in range(len(active_timeslots))
                )]
                if subj_eligible_rooms:
                    lab_room_indicators = {r['id']: model.NewBoolVar(f"lab_room_s{s_id}_subj{subj_id}_r{r['id']}") for r in subj_eligible_rooms}
                    model.AddExactlyOne(lab_room_indicators.values())
                    for r_id, indicator in lab_room_indicators.items():
                        for a in subj_lab_allocs:
                            for d in range(len(DAYS)):
                                for sl in range(len(active_timeslots)):
                                    if (a['id'], d, sl, r_id) in x:
                                        model.Add(x[(a['id'], d, sl, r_id)] <= indicator)

    # C4. Enforce Home Room Exclusivity - REMOVED
    # We no longer force a room to be the Home Room for AT MOST ONE section,
    # because if Sections > Rooms, this constraint makes the model infeasible.
    # Room No-Overlap (D) naturally prevents collisions in the same timeslot.

    # D. Room No-Overlap
    for r in rooms:
        for d in range(len(DAYS)):
            for s in range(len(active_timeslots)):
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
                s_idx = next(i for i, slot in enumerate(active_timeslots) if slot['start'] == existing['start_time'])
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
                
    # Add Soft Constraint terms for Labs using the same room
    for s_id, alloc_ids in section_allocs.items():
        lab_allocs = [a for a in allocations if a['id'] in alloc_ids
                      and (a.get('is_lab', False) or a.get('lab_block_size', 1) > 1)]
        if len(lab_allocs) > 1 and not section_home_lab.get(s_id):
            for r in rooms:
                if 'lab' not in str(r.get('type', '')).lower():
                    continue
                uses = []
                for a in lab_allocs:
                    for d in range(len(DAYS)):
                        for sl in range(len(active_timeslots)):
                            key = (a['id'], d, sl, r['id'])
                            if key in x:
                                uses.append(x[key])
                if uses:
                    # Reward: +15 for each lab slot in the same room
                    for use_var in uses:
                        objective_terms.append(use_var * 15)
                
        # Faculty Preference Soft Constraints
        fac_id = next((a['faculty_id'] for a in allocations if a['id'] == a_id), None)
        if fac_id and pref_data and fac_id in pref_data:
            pref = pref_data[fac_id]
            day_name = DAYS[d]
            start_time_str = active_timeslots[s]['start'].strftime("%H:%M")
            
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
    solver.parameters.log_search_progress = False
    status = solver.Solve(model)
    
    # 4. Extract Solution
    results = []
    if status == cp_model.OPTIMAL or status == cp_model.FEASIBLE:
        for alloc in allocations:
            for d, day in enumerate(DAYS):
                for s, slot in enumerate(active_timeslots):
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
        return results
        
    raise Exception("No feasible schedule could be found with the given constraints. Try adjusting faculty hours or room availability.")
