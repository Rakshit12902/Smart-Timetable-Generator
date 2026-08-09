# Implementation Plan — Version 2.0 Phase 2: Multi-View PDF Exporter, Calendar Sync & UI Enhancements

This plan details the technical execution for **Phase 2 of Version 2.0**, focusing on building a **Print-Ready PDF Exporter Modal**, **iCal/Google Calendar Sync (.ics download & subscription feeds)**, and **Multi-View Timetable Grid Tabs** (Section, Faculty, and Room views).

---

## User Review Required

> [!IMPORTANT]
> **Key Decisions Incorporated from Alignment Interview (`/grill-me`):**
> 1. **Multi-View PDF Exporter Modal**: Formatted print-ready PDF exporter supporting:
>    - *Section Class Timetables*
>    - *Faculty Individual Schedules*
>    - *Room Master Schedules*
>    - *Master Department Batch PDF Compilation* (all sections in a clean multipage document with institution headers and color-coded lab blocks).
> 2. **Calendar Integration (.ics / iCal)**:
>    - Client-side **Instant `.ics` File Download** for single-click import into Google Calendar, Apple Calendar, and Outlook.
>    - Backend **iCal Subscription Feed Endpoint (`/api/v1/timetable/ical/{token}`)** for live calendar syncing.
> 3. **Timetable UI View Selector Tabs**:
>    - Dedicated tabs for **Section View**, **Faculty View**, and **Room View**.
>    - Distinct gradient badges for **2-Hour Continuous Lab Blocks** and room types.
> 4. **Strict Approval Workflow**: No code changes will be pushed or applied until you explicitly approve this implementation plan.

---

## Proposed Changes

### 1. Backend iCal Subscription & Calendar Feed Engine

#### [NEW] [ical.py](file:///c:/newidea%20tryout/college-timetable/backend/app/api/endpoints/ical.py)
* Endpoint `/api/v1/timetable/ical/faculty/{faculty_id}`: Returns live `.ics` iCal calendar feed for faculty schedules.
* Endpoint `/api/v1/timetable/ical/section/{section_id}`: Returns live `.ics` iCal calendar feed for section student schedules.

#### [MODIFY] [router.py](file:///c:/newidea%20tryout/college-timetable/backend/app/api/router.py)
* Register `ical` endpoint router under `/api/v1/timetable/ical`.

---

### 2. Frontend PDF Exporter & iCal Generator Engine

#### [MODIFY] [export.ts](file:///c:/newidea%20tryout/college-timetable/frontend/src/utils/export.ts)
* Upgrade PDF generator using `jsPDF` and `jspdf-autotable`:
  * Dynamic Custom Admin Header: Incorporates user-configured Institution Name, Header Title/Subtitle, Department, Academic Session, and Footer Notes.
  * Color-Coded Cells: Distinct styling for Theory classes (Indigo/Blue) vs 2-Hour Practical Lab Sessions (Purple/Amber).
  * Multi-Page Batch Export: Function `exportMasterTimetablePDF` to loop across all sections and generate a master university timetable PDF.
* Add `exportToICalFile(timetableEntries, filename)` utility to build standard RFC 5545 `.ics` calendar files client-side.

#### [NEW] [ExportModal.tsx](file:///c:/newidea%20tryout/college-timetable/frontend/src/components/ExportModal.tsx)
* Modal dialog triggered from the Timetable page header with dedicated **Admin PDF Customization Section**:
  * **Admin Customization Inputs**:
    * 🏛️ *Institution Name* (e.g., "National Institute of Technology")
    * 📜 *Document Header Title & Subtitle* (e.g., "Official Class Timetable — Fall Semester 2026")
    * 🏫 *Department / Campus Label*
    * 📝 *Custom Footer Notes / Approval Disclaimer* (e.g., "Issued by Academic Affairs Controller")
  * **Export View Selector**: Section, Faculty, Room, or Master Batch.
  * **Format Buttons**: "Download PDF" (with Admin custom header) and "Download iCal (.ics)" + "Copy iCal Feed URL".

---

### 3. Timetable Grid UI View Mode Extensions

#### [MODIFY] [Timetable.tsx](file:///c:/newidea%20tryout/college-timetable/frontend/src/pages/Timetable.tsx)
* Add View Mode Segmented Control (`Section View` | `Faculty View` | `Room View`).
* Filter timetable entries dynamically based on active tab and selected filter.
* Render 2-hour lab blocks with custom visual indicators (`LAB` pill, continuous span indicator, room capacity indicator).
* Integrate `ExportModal` component into the header bar.

---

## Verification Plan

### Automated Tests & Code Quality
* Run frontend build `npm run build` inside `frontend` to verify TypeScript types, React component props, and zero build errors.
* Verify `.ics` calendar file formatting against standard RFC 5545 iCal spec.

### Manual Verification
* Test PDF Exporter Modal:
  1. Generate Section PDF and verify header, grid formatting, and subject legend.
  2. Generate Master Batch PDF and verify multipage rendering for all sections.
* Test Calendar Sync:
  1. Click "Download iCal (.ics)" and import into Google Calendar / Apple Calendar to verify events populate with correct start/end times and room locations.
  2. Fetch `/api/v1/timetable/ical/section/{id}` and confirm `text/calendar` header response.

