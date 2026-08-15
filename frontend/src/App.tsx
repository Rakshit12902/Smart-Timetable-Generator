import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import AuthCallback from './pages/AuthCallback';
import LinkAccount from './pages/LinkAccount';
import SetupPassword from './pages/SetupPassword';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Departments from './pages/Departments';
import Programs from './pages/Programs';
import Rooms from './pages/Rooms';
import Faculty from './pages/Faculty';
import Students from './pages/Students';
import Subjects from './pages/Subjects';
import Semesters from './pages/Semesters';
import Sections from './pages/Sections';
import Allocations from './pages/Allocations';
import Timetable from './pages/Timetable';
import Settings from './pages/Settings';
import Preferences from './pages/Preferences';
import SwapRequests from './pages/SwapRequests';
import AuditLogs from './pages/AuditLogs';
import DepartmentProfile from './pages/DepartmentProfile';
import FacultyAvailability from './pages/FacultyAvailability';
import RoomAvailability from './pages/RoomAvailability';
import Constraints from './pages/Constraints';

import MyProfile from './pages/faculty/MyProfile';
import MySubjects from './pages/faculty/MySubjects';
import MySections from './pages/faculty/MySections';
import MyWorkload from './pages/faculty/MyWorkload';
import TodaySchedule from './pages/faculty/TodaySchedule';
import MyAvailability from './pages/faculty/MyAvailability';
import MyPreferences from './pages/faculty/MyPreferences';
import ReportIssue from './pages/faculty/ReportIssue';
import MyRequests from './pages/faculty/MyRequests';
import Announcements from './pages/faculty/Announcements';

import StudentSubjects from './pages/student/StudentSubjects';
import StudentFaculty from './pages/student/StudentFaculty';
import StudentRooms from './pages/student/StudentRooms';

import { AuthProvider, useAuth } from './context/AuthContext';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/auth/link" element={<LinkAccount />} />
          <Route path="/setup-password" element={<SetupPassword />} />
          
          {/* Protected Routes wrapped in Layout */}
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/department-profile" element={<DepartmentProfile />} />
            <Route path="/departments" element={<Departments />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/subjects" element={<Subjects />} />
            <Route path="/rooms" element={<Rooms />} />
            <Route path="/rooms/:id/availability" element={<RoomAvailability />} />
            <Route path="/faculty" element={<Faculty />} />
            <Route path="/faculty/:id/availability" element={<FacultyAvailability />} />
            <Route path="/students" element={<Students />} />
            <Route path="/semesters" element={<Semesters />} />
            <Route path="/sections" element={<Sections />} />
            <Route path="/allocations" element={<Allocations />} />
            <Route path="/timetable" element={<Timetable />} />
            <Route path="/constraints" element={<Constraints />} />
            <Route path="/settings" element={<Settings />} />
            
            {/* Faculty Specific Routes */}
            <Route path="/my-profile" element={<MyProfile />} />
            <Route path="/my-subjects" element={<MySubjects />} />
            <Route path="/my-sections" element={<MySections />} />
            <Route path="/my-workload" element={<MyWorkload />} />
            <Route path="/today" element={<TodaySchedule />} />
            <Route path="/availability" element={<MyAvailability />} />
            <Route path="/preferences" element={<MyPreferences />} />
            
            <Route path="/requests/change" element={<SwapRequests />} />
            <Route path="/requests/issue" element={<ReportIssue />} />
            <Route path="/requests" element={<MyRequests />} />
            
            <Route path="/announcements" element={<Announcements />} />
            
            {/* Student Specific Routes */}
            <Route path="/student/subjects" element={<StudentSubjects />} />
            <Route path="/student/faculty" element={<StudentFaculty />} />
            <Route path="/student/rooms" element={<StudentRooms />} />
            
            <Route path="/audit-logs" element={<AuditLogs />} />
            {/* Add other routes here as they are built */}
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
