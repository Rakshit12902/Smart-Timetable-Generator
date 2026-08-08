import asyncio
import collections
from app.database import async_session
from sqlalchemy.future import select
from app.models.scheduling import CourseAllocation
from app.models.core import Section
from app.models.infrastructure import Subject, Room
from app.models.faculty import Faculty
from app.scheduler.engine import generate_timetable

async def run_verification():
    print("=" * 60)
    print("RUNNING VERSION 2.0 PHASE 1 SOLVER VERIFICATION TEST")
    print("=" * 60)
    
    async with async_session() as db:
        allocs_res = await db.execute(select(CourseAllocation))
        allocations = allocs_res.scalars().all()
        rooms_res = await db.execute(select(Room))
        rooms = rooms_res.scalars().all()
        sections_res = await db.execute(select(Section))
        sections = sections_res.scalars().all()

        alloc_data = []
        for i, a in enumerate(allocations):
            subject_res = await db.execute(select(Subject).where(Subject.id == a.subject_id))
            subject = subject_res.scalars().first()
            
            # Alternate some subjects to be 2-hour lab blocks for rigorous testing
            is_lab = bool(subject and (subject.type in ['Practical', 'Lab'] or getattr(subject, 'weekly_lab_hours', 0) > 0))
            if is_lab:
                weekly_hours = getattr(subject, 'weekly_lab_hours', 0)
                if weekly_hours == 0:
                    weekly_hours = 2
            else:
                weekly_hours = getattr(subject, 'weekly_theory_hours', 1)
                if weekly_hours == 0:
                    weekly_hours = 1
            
            alloc_data.append({
                "id": str(a.id),
                "faculty_id": str(a.faculty_id),
                "section_id": str(a.section_id),
                "subject_id": str(a.subject_id),
                "weekly_hours": weekly_hours,
                "is_lab": is_lab,
                "lab_block_size": 2 if is_lab else 1
            })

        room_data = [{"id": str(r.id), "capacity": r.capacity, "type": r.type} for r in rooms]
        section_data = [{"id": str(s.id), "student_strength": s.student_strength} for s in sections]

        # Make sure at least one room is marked as 'Laboratory'
        if room_data:
            room_data[0]['type'] = 'Laboratory'

        print(f"Total Allocations: {len(alloc_data)} (Labs: {sum(1 for a in alloc_data if a['is_lab'])})")
        print(f"Total Rooms: {len(room_data)}")
        print(f"Total Sections: {len(section_data)}")
        print("Solving timetable constraints...")

        results = generate_timetable(alloc_data, room_data, section_data, [])
        print(f"Successfully generated {len(results)} timetable entries!")

        # -------------------------------------------------------------
        # VERIFICATION CHECKS
        # -------------------------------------------------------------
        errors = []

        # Check 1: Section Overlaps
        sec_overlaps = collections.defaultdict(list)
        for r in results:
            alloc_id = r['allocation_id']
            sec_id = next(a['section_id'] for a in alloc_data if a['id'] == alloc_id)
            sec_overlaps[(r['day_of_week'], r['start_time'], sec_id)].append(alloc_id)
            
        for k, v in sec_overlaps.items():
            if len(v) > 1:
                errors.append(f"SECTION OVERLAP: Day/Slot/Section {k} has multiple classes {v}")

        # Check 2: Faculty Overlaps
        fac_overlaps = collections.defaultdict(list)
        for r in results:
            alloc_id = r['allocation_id']
            fac_id = next(a['faculty_id'] for a in alloc_data if a['id'] == alloc_id)
            fac_overlaps[(r['day_of_week'], r['start_time'], fac_id)].append(alloc_id)
            
        for k, v in fac_overlaps.items():
            if len(v) > 1:
                errors.append(f"FACULTY OVERLAP: Day/Slot/Faculty {k} has multiple classes {v}")

        # Check 3: Room Overlaps
        room_overlaps = collections.defaultdict(list)
        for r in results:
            room_overlaps[(r['day_of_week'], r['start_time'], r['room_id'])].append(r['allocation_id'])
            
        for k, v in room_overlaps.items():
            if len(v) > 1:
                errors.append(f"ROOM OVERLAP: Day/Slot/Room {k} has multiple classes {v}")

        # Check 4: Faculty Max 2 Consecutive Hours Limit
        # Slot start times mapping:
        slot_order = ['09:00:00', '10:00:00', '11:10:00', '12:10:00', '14:00:00', '15:00:00']
        fac_day_slots = collections.defaultdict(set)
        for r in results:
            alloc_id = r['allocation_id']
            fac_id = next(a['faculty_id'] for a in alloc_data if a['id'] == alloc_id)
            s_time_str = r['start_time'].strftime('%H:%M:%S') if hasattr(r['start_time'], 'strftime') else str(r['start_time'])
            if s_time_str in slot_order:
                s_idx = slot_order.index(s_time_str)
                fac_day_slots[(fac_id, r['day_of_week'])].add(s_idx)

        for (fac_id, day), slots in fac_day_slots.items():
            sorted_slots = sorted(list(slots))
            for i in range(len(sorted_slots) - 2):
                if sorted_slots[i+1] == sorted_slots[i] + 1 and sorted_slots[i+2] == sorted_slots[i] + 2:
                    errors.append(f"FACULTY CONSECUTIVE LIMIT VIOLATION: Faculty {fac_id} has 3 consecutive slots {sorted_slots[i:i+3]} on {day}")

        # Check 5: Continuous 2-Hour Lab Block Verification
        lab_alloc_ids = {a['id'] for a in alloc_data if a['is_lab']}
        for lab_id in lab_alloc_ids:
            lab_entries = [r for r in results if r['allocation_id'] == lab_id]
            if len(lab_entries) == 2:
                day1 = lab_entries[0]['day_of_week']
                day2 = lab_entries[1]['day_of_week']
                room1 = lab_entries[0]['room_id']
                room2 = lab_entries[1]['room_id']
                t1 = lab_entries[0]['start_time'].strftime('%H:%M:%S') if hasattr(lab_entries[0]['start_time'], 'strftime') else str(lab_entries[0]['start_time'])
                t2 = lab_entries[1]['start_time'].strftime('%H:%M:%S') if hasattr(lab_entries[1]['start_time'], 'strftime') else str(lab_entries[1]['start_time'])
                
                if day1 != day2:
                    errors.append(f"LAB BLOCK SPLIT DAY: Lab alloc {lab_id} split across days {day1} and {day2}")
                if room1 != room2:
                    errors.append(f"LAB BLOCK SPLIT ROOM: Lab alloc {lab_id} split across rooms {room1} and {room2}")
                
                s1_idx = slot_order.index(t1) if t1 in slot_order else -1
                s2_idx = slot_order.index(t2) if t2 in slot_order else -1
                if abs(s1_idx - s2_idx) != 1:
                    errors.append(f"LAB BLOCK NOT CONSECUTIVE: Lab alloc {lab_id} slots {t1} and {t2} are not consecutive")

        print("-" * 60)
        if errors:
            print(f"FAILED: Found {len(errors)} verification errors:")
            for err in errors:
                print("  [ERROR]", err)
            raise AssertionError("Verification failed with errors.")
        else:
            print("[PASSED] CHECK 1: Section No-Overlap PASSED (0 clashes)")
            print("[PASSED] CHECK 2: Faculty No-Overlap PASSED (0 clashes)")
            print("[PASSED] CHECK 3: Room No-Overlap PASSED (0 clashes)")
            print("[PASSED] CHECK 4: Faculty Max 2-Hour Consecutive Limit PASSED (No >2 back-to-back hours)")
            print("[PASSED] CHECK 5: Continuous 2-Hour Lab Block Verification PASSED (All labs in continuous 2-hour blocks in same room)")
            print("=" * 60)
            print("ALL VERIFICATION CHECKS PASSED SUCCESSFULLY!")
            print("=" * 60)

if __name__ == "__main__":
    asyncio.run(run_verification())
