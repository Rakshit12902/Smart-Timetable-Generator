from fastapi import APIRouter
from app.api.endpoints import departments, programs, faculty, rooms, subjects, academic, allocations, timetable, notifications, ical, preferences, swaps, analytics, auth, faculty_portal

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(departments.router, prefix="/departments", tags=["departments"])
api_router.include_router(programs.router, prefix="/programs", tags=["programs"])
api_router.include_router(faculty.router, prefix="/faculty", tags=["faculty"])
api_router.include_router(faculty_portal.router, prefix="/faculty-portal", tags=["Faculty Portal"])
api_router.include_router(rooms.router, prefix="/rooms", tags=["rooms"])
api_router.include_router(subjects.router, prefix="/subjects", tags=["subjects"])
api_router.include_router(academic.router, prefix="/academic", tags=["academic"])
api_router.include_router(allocations.router, prefix="/allocations", tags=["allocations"])
api_router.include_router(timetable.router, prefix="/timetable", tags=["Timetable"])
api_router.include_router(ical.router, prefix="/timetable/ical", tags=["iCal Sync"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["Notifications"])
api_router.include_router(preferences.router, prefix="/preferences", tags=["Preferences"])
api_router.include_router(swaps.router, prefix="/swaps", tags=["swaps"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["analytics"])
