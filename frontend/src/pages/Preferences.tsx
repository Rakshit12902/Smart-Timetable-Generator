import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import Constraints from './Constraints';

export default function Preferences() {
  const { role } = useAuthStore();
  if (role === 'Admin' || role === 'SuperAdmin') {
    return <Constraints />;
  }
  return <Navigate to="/dashboard" replace />;
}
