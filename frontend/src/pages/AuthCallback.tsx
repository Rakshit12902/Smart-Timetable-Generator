import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

export default function AuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    const userStr = params.get('user');

    if (token && userStr) {
      try {
        const user = JSON.parse(decodeURIComponent(userStr));
        login(token, user);
        
        // Navigate based on role
        if (user.role === 'Admin') {
          navigate('/dashboard', { replace: true });
        } else {
          navigate('/timetable', { replace: true });
        }
      } catch (e) {
        console.error("Failed to parse user from OAuth callback", e);
        navigate('/login?error=Invalid+OAuth+Response', { replace: true });
      }
    } else {
      navigate('/login?error=Authentication+Failed', { replace: true });
    }
  }, [location, login, navigate]);

  return (
    <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center p-6">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-10 h-10 text-emerald-400 animate-spin" />
        <h2 className="text-xl font-semibold text-white tracking-tight">Authenticating...</h2>
        <p className="text-slate-400 text-sm">Please wait while we complete your sign-in.</p>
      </div>
    </div>
  );
}
