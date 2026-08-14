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
import Allocations from './pages/Allocations';
import Timetable from './pages/Timetable';
import Settings from './pages/Settings';
import Preferences from './pages/Preferences';
import SwapRequests from './pages/SwapRequests';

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
            <Route path="/departments" element={<Departments />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/subjects" element={<Subjects />} />
            <Route path="/rooms" element={<Rooms />} />
            <Route path="/faculty" element={<Faculty />} />
            <Route path="/students" element={<Students />} />
            <Route path="/semesters" element={<Semesters />} />
            <Route path="/allocations" element={<Allocations />} />
            <Route path="/timetable" element={<Timetable />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/preferences" element={<Preferences />} />
            <Route path="/swaps" element={<SwapRequests />} />
            {/* Add other routes here as they are built */}
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
