# Product Requirements Document (PRD): Smart Timetable Generator v2.0

## Executive Summary
**Smart Timetable Generator v2.0** evolves the platform from a core conflict-free schedule generator into an **Intelligent Academic Resource Optimization & Operations Platform**. 

While v1.0 successfully solved fundamental hard constraints (faculty, section, and room overlaps with capacity matching), v2.0 introduces support for **multi-hour practical blocks**, **advanced faculty preferences**, **real-time drag-and-drop manual overrides**, **print-ready PDF exporting**, **automated class swap workflows**, and **resource utilization analytics**.

---

## Vision & Key Objectives
1. **Zero Scheduling Friction**: Empower administrators to generate, fine-tune, and publish complete university-wide timetables in under 5 minutes.
2. **Pedagogical & Workload Fairness**: Respect faculty availability, prevent faculty burnout (max consecutive hours), and optimize student learning retention with smart subject distribution.
3. **Operational Flexibility**: Provide real-time constraint validation during manual tweaks and automated faculty class-swap workflows.
4. **Seamless Accessibility**: Enable instant delivery of personalized schedules to faculty and students via Web, PDF, and iCal calendar subscriptions.

---

## User Roles & Personas

| Role | Responsibilities & Goals | Key v2.0 Needs |
| :--- | :--- | :--- |
| **Academic Admin / Timetable Coordinator** | Master timetable creation, infrastructure allocation, institutional constraints. | Drag-and-drop builder, continuous lab block scheduling, room utilization analytics. |
| **Head of Department (HOD)** | Departmental workload approval, faculty allocation review, swap approvals. | Department-level dashboard, class swap approval queue, workload balance metrics. |
| **Faculty / Professor** | Class delivery, schedule tracking, availability preference management. | Personal timetable view, iCal sync, time slot preference submission, swap requests. |
| **Student** | Attending classes, tracking room locations & daily schedules. | Mobile-friendly schedule view, instant schedule updates/notifications. |

---

## Key Feature Epics & Requirements

```mermaid
graph TD
    A[Smart Timetable Generator v2.0] --> B[Epic 1: Advanced Solver Engine]
    A --> C[Epic 2: Interactive UI & Manual Override]
    A --> D[Epic 3: Export & Publishing Engine]
    A --> E[Epic 4: Faculty Self-Service & Swaps]
    A --> F[Epic 5: Resource Analytics & Dashboards]

    B --> B1[Multi-Hour Continuous Lab Blocks]
    B --> B2[Faculty Preferences & Off-Days]
    B --> B3[Inter-Building Travel Buffers]

    C --> C1[Drag-and-Drop Grid with Live Validation]
    C --> C2[Conflict Heatmap & Repair Suggestions]

    D --> D1[Print-Ready PDF Generator]
    D --> D2[iCal / Google Calendar Sync]

    E --> E1[Peer-to-Peer Class Swap Requests]
    E --> E2[Automated Substitute Finder]

    F --> F1[Room Occupancy & Peak-Load Metrics]
    F --> F2[Faculty Workload Balance Charts]
```

---

### Epic 1: Advanced Solver Engine Extensions
*Enhancing the OR-Tools CP-SAT constraint satisfaction engine.*

* **REQ-1.1: Multi-Hour Continuous Block Scheduling (Labs & Practical Sessions)**
  * Support 2-hour, 3-hour, and 4-hour uninterrupted continuous slots for practical sessions, computer labs, and workshops.
  * Guarantee that lab blocks cannot cross break times (e.g., lunch break) unless configured.
* **REQ-1.2: Soft Constraint Priority Matrix & Faculty Preferences**
  * Allow faculty members to specify preferred/unpreferred teaching windows (e.g., morning preferred, no Friday afternoon classes).
  * Enforce maximum daily teaching hours per faculty (e.g., max 4 hours/day) and max consecutive teaching hours (e.g., max 2 hours back-to-back).
* **REQ-1.3: Inter-Building & Inter-Campus Travel Buffer Constraints**
  * Support building locations and travel distances.
  * Prevent back-to-back scheduling across different buildings if travel time exceeds 5 minutes.

---

### Epic 2: Interactive Timetable Builder & Live Manual Override
*Providing administrative control with real-time feedback.*

* **REQ-2.1: Drag-and-Drop Schedule Adjustment**
  * Allow administrators to visually drag a scheduled class block to a new time slot or room.
* **REQ-2.2: Instant Constraint Validation & Heatmap**
  * On dragging a block, highlight valid destination slots in green and invalid slots in red with exact conflict descriptions (e.g., *"Prof. Smith busy in Room 204"* or *"Lab 102 capacity 30 < section strength 45"*).
* **REQ-2.3: AI-Assisted Auto-Repair Suggestions**
  * If a manual move creates a conflict, provide one-click "Suggested Fixes" that swap or shift minimal classes to restore feasibility.

---

### Epic 3: Export, Publishing & Calendar Sync Engine
*Delivering schedules to all stakeholders in native formats.*

* **REQ-3.1: Multi-View Print-Ready PDF Exporter**
  * Generate high-resolution, print-ready PDF documents exclusively, formatted for:
    * Section / Student Class Timetables
    * Faculty Individual Schedules
    * Room Master Schedules
    * Departmental Master Grid
* **REQ-3.2: Live iCal / Google Calendar / Outlook Feed**
  * Provide unique encrypted iCal URLs for each faculty member and student to sync live class schedules directly to their mobile calendar apps.

---

### Epic 4: Faculty Self-Service & Class Swap Workflow
*Empowering faculty while maintaining schedule integrity.*

* **REQ-4.1: Peer-to-Peer Class Swap Requests**
  * Faculty members can request a class swap with a colleague for a specific date/time.
  * System performs real-time validation to verify neither section nor room suffers a conflict.
  * HOD receives a one-click notification to approve or reject the swap.
* **REQ-4.2: Temporary Substitute Assignment**
  * In case of leave, HODs can select an available substitute faculty member; system filters candidates by subject expertise and free time slots.

---

### Epic 5: Resource Analytics & Optimization Dashboard
*Data-driven insights for university leadership.*

* **REQ-5.1: Room Occupancy & Peak-Hour Heatmaps**
  * Visualize room utilization rates across buildings and time slots to identify underutilized infrastructure.
* **REQ-5.2: Faculty Workload & Fairness Metrics**
  * Display graphs comparing scheduled hours vs. target workloads across departments.

---

## Technical Architecture & Schema Additions

### Data Model Enhancements (SQLAlchemy / Database)
```python
# Extended Models Overview

class FacultyPreference(Base):
    __tablename__ = 'faculty_preferences'
    id = Column(UUID, primary_key=True)
    faculty_id = Column(UUID, ForeignKey('faculty.id'))
    day_of_week = Column(String)
    preferred_slots = Column(JSON)  # List of slot IDs
    unpreferred_slots = Column(JSON)
    max_daily_hours = Column(Integer, default=4)
    max_consecutive_hours = Column(Integer, default=2)

class SwapRequest(Base):
    __tablename__ = 'swap_requests'
    id = Column(UUID, primary_key=True)
    requester_faculty_id = Column(UUID, ForeignKey('faculty.id'))
    target_faculty_id = Column(UUID, ForeignKey('faculty.id'))
    source_schedule_id = Column(UUID, ForeignKey('timetable_slots.id'))
    target_schedule_id = Column(UUID, ForeignKey('timetable_slots.id'))
    status = Column(String)  # PENDING, APPROVED, REJECTED
    created_at = Column(DateTime)
```

---

## Release Roadmap & Phased Execution

```mermaid
gantt
    title Smart Timetable Generator v2.0 Release Timeline
    dateFormat  YYYY-MM-DD
    section Phase 1: Solver Engine
    Block Scheduling & Multi-Hour Labs :p1, 2026-08-10, 10d
    Faculty Preferences & Soft Constraints :p2, after p1, 7d
    section Phase 2: Interactive UI
    Drag-and-Drop Builder & Live Validation :p3, after p2, 12d
    Auto-Repair Suggestions Engine :p4, after p3, 5d
    section Phase 3: Export & Sync
    Print-Ready PDF Exporter Engine :p5, after p4, 7d
    iCal / Google Calendar Feeds :p6, after p5, 5d
    section Phase 4: Swaps & Analytics
    Faculty Swap Workflow & HOD Approval :p7, after p6, 10d
    Resource Occupancy & Workload Analytics :p8, after p7, 7d
```

---

## Success Metrics (KPIs)
1. **Generation Efficiency**: Complete master timetable generation within $\le 60\text{ seconds}$ for up to 500 sections and 200 rooms.
2. **Conflict Rate**: $0\%$ hard constraint violations on initial generation and manual overrides.
3. **Preference Fulfillment**: $\ge 90\%$ satisfaction of faculty preferred timeslots.
4. **Room Utilization**: Increase overall room capacity utilization by $\ge 15\%$ across prime hours.

