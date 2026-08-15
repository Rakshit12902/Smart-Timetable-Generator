import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogIn, GraduationCap, ShieldCheck, Users, ArrowRight, Sparkles, ChevronLeft, AlertCircle, Crown } from 'lucide-react';
import { fetchApi } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [step, setStep] = useState<'select' | 'form'>('select');
  const [role, setRole] = useState<'SuperAdmin' | 'Admin' | 'Faculty' | 'Student'>('SuperAdmin');
  
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [sectionsList, setSectionsList] = useState<any[]>([]);
  
  const [programsList, setProgramsList] = useState<any[]>([]);
  const [semestersList, setSemestersList] = useState<any[]>([]);
  const [departmentsList, setDepartmentsList] = useState<any[]>([]);
  
  const [selectedProgram, setSelectedProgram] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [selectedFacultyDepartment, setSelectedFacultyDepartment] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [selectedSection, setSelectedSection] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuth();

  useEffect(() => {
    const loadMockData = async () => {
      try {
        const facs = await fetchApi('/faculty/');
        setFacultyList(facs);
        if (facs.length > 0) setSelectedFaculty(facs[0].id);
        
        const secs = await fetchApi('/academic/sections/');
        setSectionsList(secs);
        
        const progs = await fetchApi('/programs/');
        setProgramsList(progs);
        
        const sems = await fetchApi('/academic/semesters/');
        setSemestersList(sems);
        
        const depts = await fetchApi('/departments/');
        setDepartmentsList(depts);
      } catch (err) {
        console.error(err);
      }
    };
    loadMockData();
  }, []);

  const handlePortalSelect = (selectedRole: 'SuperAdmin' | 'Admin' | 'Faculty' | 'Student') => {
    setRole(selectedRole);
    setError('');
    
    // Auto-fill credentials for demo purposes
    if (selectedRole === 'SuperAdmin') {
      setEmail('rakshitkatiyar808@gmail.com');
      setPassword('rakshit');
    } else if (selectedRole === 'Admin') {
      setEmail('');
      setPassword('password123');
    } else if (selectedRole === 'Faculty') {
      setEmail('aashikasharma919@gmail.com');
      setPassword('password123');
    } else if (selectedRole === 'Student') {
      setEmail('CSE-A');
      setPassword('password123');
    }
    
    setStep('form');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    setLoading(true);
    try {
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);

      const response = await fetch('http://localhost:8000/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.detail === 'SETUP_REQUIRED') {
            navigate(`/setup-password?identifier=${encodeURIComponent(email)}&msg=auto_sent`);
            return;
        }
        
        let errorMsg = 'Login failed';
        if (Array.isArray(errorData.detail)) {
          errorMsg = errorData.detail.map((err: any) => err.msg).join(', ');
        } else if (errorData.detail) {
          errorMsg = errorData.detail;
        }
        throw new Error(errorMsg);
      }

      const data = await response.json();
      const userWithContext = { ...data.user, context_id: data.context_id, context_name: data.context_name };
      login(data.access_token, userWithContext);
      
      const userRole = (data.user.role || '').toUpperCase();
      if (userRole === 'STUDENT' || userRole === 'FACULTY') {
        navigate('/timetable');
      } else {
        navigate('/dashboard'); // Both SUPER_ADMIN and DEPT_ADMIN go to dashboard
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during login');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthLogin = (provider: string) => {
    window.location.href = `http://localhost:8000/api/v1/auth/${provider}/login?portal=${role}`;
  };

  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const globalError = searchParams.get('error');

  if (step === 'select') {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center relative overflow-hidden p-6 font-sans">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <img src="/login_bg_premium.jpg" alt="Background" className="w-full h-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-[#070b14]/70 backdrop-blur-[2px]"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-transparent"></div>
        </div>

        {/* Background Effects */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-blue-900/10 rounded-full blur-[120px] pointer-events-none z-0"></div>
        <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-black/50 to-transparent pointer-events-none z-0"></div>

        <div className="relative z-10 flex flex-col items-center max-w-6xl w-full">
          {/* Top glowing icon */}
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-900/40 to-rose-950/40 border border-rose-500/20 flex items-center justify-center shadow-[0_0_30px_rgba(244,63,94,0.15)] mb-8">
            <Sparkles className="w-7 h-7 text-rose-400" />
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight mb-4 text-center">
            Select your portal
          </h1>
          <p className="text-slate-400 text-center max-w-2xl text-sm sm:text-base leading-relaxed mb-8">
            Access the Smart Timetable command center. Intelligent scheduling, real-time insights, and seamless academic orchestration await.
          </p>

          {globalError && (
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 mb-8 max-w-2xl w-full flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <p className="text-sm text-rose-400 font-medium">{globalError}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
            {/* Super Admin Card */}
            <div 
              onClick={() => handlePortalSelect('SuperAdmin')}
              className="flex flex-col bg-gradient-to-br from-amber-800/80 to-amber-950/80 border border-amber-500/30 rounded-[2rem] p-8 sm:p-10 cursor-pointer transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(245,158,11,0.2)] group relative overflow-hidden min-h-[360px]"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-amber-400/0 to-amber-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
              
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 flex items-center justify-center mb-8 border border-amber-400/20">
                <Crown className="w-7 h-7 text-amber-200" />
              </div>
              
              <h2 className="text-3xl font-bold text-white mb-3 tracking-tight">Super Admin</h2>
              <p className="text-amber-100/80 text-sm leading-relaxed mb-12">
                Institutional authority. Manage all departments, cross-college solvers, and high-level policies.
              </p>
              
              <div className="mt-auto border-t border-amber-400/20 pt-6 flex items-center justify-between">
                <span className="text-[11px] font-extrabold tracking-widest uppercase text-amber-200">Access Portal</span>
                <ArrowRight className="w-5 h-5 text-amber-200 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
            {/* Admin Card */}
            <div 
              onClick={() => handlePortalSelect('Admin')}
              className="flex flex-col bg-gradient-to-br from-emerald-800/80 to-emerald-950/80 border border-emerald-500/30 rounded-[2rem] p-8 sm:p-10 cursor-pointer transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(16,185,129,0.2)] group relative overflow-hidden min-h-[360px]"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/0 to-emerald-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
              
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 flex items-center justify-center mb-8 border border-emerald-400/20">
                <ShieldCheck className="w-7 h-7 text-emerald-200" />
              </div>
              
              <h2 className="text-3xl font-bold text-white mb-3 tracking-tight">Administrator</h2>
              <p className="text-emerald-100/80 text-sm leading-relaxed mb-12">
                System configuration, global timetable generation, and high-level conflict resolution.
              </p>
              
              <div className="mt-auto border-t border-emerald-400/20 pt-6 flex items-center justify-between">
                <span className="text-[11px] font-extrabold tracking-widest uppercase text-emerald-200">Access Portal</span>
                <ArrowRight className="w-5 h-5 text-emerald-200 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Faculty Card */}
            <div 
              onClick={() => handlePortalSelect('Faculty')}
              className="flex flex-col bg-gradient-to-br from-rose-800/80 to-rose-950/80 border border-rose-500/30 rounded-[2rem] p-8 sm:p-10 cursor-pointer transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(244,63,94,0.2)] group relative overflow-hidden min-h-[360px]"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-rose-400/0 to-rose-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

              <div className="w-14 h-14 rounded-2xl bg-rose-500/20 flex items-center justify-center mb-8 border border-rose-400/20">
                <Users className="w-7 h-7 text-rose-200" />
              </div>
              
              <h2 className="text-3xl font-bold text-white mb-3 tracking-tight">Faculty</h2>
              <p className="text-rose-100/80 text-sm leading-relaxed mb-12">
                Manage your individual schedule, request room swaps, and view class allocations.
              </p>
              
              <div className="mt-auto border-t border-rose-400/20 pt-6 flex items-center justify-between">
                <span className="text-[11px] font-extrabold tracking-widest uppercase text-rose-200">Access Portal</span>
                <ArrowRight className="w-5 h-5 text-rose-200 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Student Card */}
            <div 
              onClick={() => handlePortalSelect('Student')}
              className="flex flex-col bg-gradient-to-br from-purple-800/80 to-purple-950/80 border border-purple-500/30 rounded-[2rem] p-8 sm:p-10 cursor-pointer transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(168,85,247,0.2)] group relative overflow-hidden min-h-[360px]"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-purple-400/0 to-purple-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

              <div className="w-14 h-14 rounded-2xl bg-purple-500/20 flex items-center justify-center mb-8 border border-purple-400/20">
                <GraduationCap className="w-7 h-7 text-purple-200" />
              </div>
              
              <h2 className="text-3xl font-bold text-white mb-3 tracking-tight">Student</h2>
              <p className="text-purple-100/80 text-sm leading-relaxed mb-12">
                View personal timetable, check upcoming classes, and track room locations.
              </p>
              
              <div className="mt-auto border-t border-purple-400/20 pt-6 flex items-center justify-between">
                <span className="text-[11px] font-extrabold tracking-widest uppercase text-purple-200">Access Portal</span>
                <ArrowRight className="w-5 h-5 text-purple-200 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- FORM STEP ---
  const formStyles = {
    SuperAdmin: {
      bg: 'bg-amber-950/40',
      border: 'border-amber-500/30',
      ring: 'focus:ring-amber-500/50 focus:border-amber-500/50',
      button: 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-900/50',
      text: 'text-amber-400',
      glow: 'bg-amber-500/20'
    },
    Admin: {
      bg: 'bg-emerald-950/40',
      border: 'border-emerald-500/30',
      ring: 'focus:ring-emerald-500/50 focus:border-emerald-500/50',
      button: 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/50',
      text: 'text-emerald-400',
      glow: 'bg-emerald-500/20'
    },
    Faculty: {
      bg: 'bg-rose-950/40',
      border: 'border-rose-500/30',
      ring: 'focus:ring-rose-500/50 focus:border-rose-500/50',
      button: 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/50',
      text: 'text-rose-400',
      glow: 'bg-rose-500/20'
    },
    Student: {
      bg: 'bg-purple-950/40',
      border: 'border-purple-500/30',
      ring: 'focus:ring-purple-500/50 focus:border-purple-500/50',
      button: 'bg-purple-600 hover:bg-purple-500 text-white shadow-purple-900/50',
      text: 'text-purple-400',
      glow: 'bg-purple-500/20'
    }
  };
  const theme = formStyles[role];

  return (
    <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center relative overflow-hidden p-6 font-sans">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img src="/login_bg_premium.jpg" alt="Background" className="w-full h-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-[#070b14]/70 backdrop-blur-[2px]"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-transparent"></div>
      </div>

      <div className={`absolute z-0 top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] ${theme.glow} rounded-full blur-[150px] pointer-events-none transition-colors duration-1000`}></div>
      
      <div className="relative z-10 w-full max-w-md animate-in fade-in zoom-in duration-500">
        <button 
          onClick={() => setStep('select')}
          className="flex items-center gap-2 text-slate-400 hover:text-white mb-8 transition-colors text-sm font-medium"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Portals
        </button>

        <div className={`bg-[#0c1222]/80 backdrop-blur-xl border ${theme.border} rounded-[2rem] p-8 sm:p-10 shadow-2xl`}>
          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight text-white mb-2">
              {role} Portal
            </h2>
            <p className="text-sm text-slate-400">
              Enter your credentials to access your account.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleLogin}>
            {error && (
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <p className="text-sm text-rose-400 font-medium">{error}</p>
              </div>
            )}
            
            {(role === 'Admin' || role === 'SuperAdmin') && (
              <>
                <div>
                  <label htmlFor="email" className={`block text-[11px] font-extrabold ${theme.text} uppercase tracking-widest mb-1.5 ml-1`}>Email address</label>
                  <input id="email" name="email" type="email" required 
                    className={`block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none placeholder:text-slate-500 focus:outline-none focus:ring-2 ${theme.ring} bg-slate-900/50 transition-all duration-300 text-sm font-medium`}
                    placeholder="admin@institution.edu"
                    value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>

                <div>
                  <label htmlFor="password" className={`block text-[11px] font-extrabold ${theme.text} uppercase tracking-widest mb-1.5 ml-1`}>Password</label>
                  <input id="password" name="password" type="password" required 
                    className={`block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none placeholder:text-slate-500 focus:outline-none focus:ring-2 ${theme.ring} bg-slate-900/50 transition-all duration-300 text-sm font-medium`}
                    placeholder="••••••••"
                    value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
              </>
            )}

            {role === 'Faculty' && (
              <>
                <div>
                  <label htmlFor="email" className={`block text-[11px] font-extrabold ${theme.text} uppercase tracking-widest mb-1.5 ml-1`}>Faculty Code or Email</label>
                  <input id="email" name="email" type="text" required 
                    className={`block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none placeholder:text-slate-500 focus:outline-none focus:ring-2 ${theme.ring} bg-slate-900/50 transition-all duration-300 text-sm font-medium`}
                    placeholder="e.g. FAC001 or name@institution.edu"
                    value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="password" className={`block text-[11px] font-extrabold ${theme.text} uppercase tracking-widest mb-1.5 ml-1`}>Password</label>
                  <input id="password" name="password" type="password" required 
                    className={`block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none placeholder:text-slate-500 focus:outline-none focus:ring-2 ${theme.ring} bg-slate-900/50 transition-all duration-300 text-sm font-medium`}
                    placeholder="••••••••"
                    value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <div className="flex justify-end">
                    <button type="button" onClick={() => navigate('/setup-password')} className={`text-xs ${theme.text} hover:underline`}>Forgot or Setup Password?</button>
                </div>
              </>
            )}

            {role === 'Student' && (
              <>
                <div>
                  <label htmlFor="email" className={`block text-[11px] font-extrabold ${theme.text} uppercase tracking-widest mb-1.5 ml-1`}>Section Name</label>
                  <input id="email" name="email" type="text" required 
                    className={`block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none placeholder:text-slate-500 focus:outline-none focus:ring-2 ${theme.ring} bg-slate-900/50 transition-all duration-300 text-sm font-medium`}
                    placeholder="e.g. CSE-A"
                    value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="password" className={`block text-[11px] font-extrabold ${theme.text} uppercase tracking-widest mb-1.5 ml-1`}>Section Password</label>
                  <input id="password" name="password" type="password" required 
                    className={`block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none placeholder:text-slate-500 focus:outline-none focus:ring-2 ${theme.ring} bg-slate-900/50 transition-all duration-300 text-sm font-medium`}
                    placeholder="••••••••"
                    value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <div className="flex justify-end">
                    <button type="button" onClick={() => navigate('/setup-password')} className={`text-xs ${theme.text} hover:underline`}>Forgot or Setup Password?</button>
                </div>
              </>
            )}

            <div className="pt-6">
              <button type="submit" disabled={loading} className={`group flex w-full justify-center items-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 ${theme.button} disabled:opacity-50`}>
                <span>{loading ? 'Signing in...' : 'Sign in'}</span>
                <LogIn className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
            
          </form>

          <div className="mt-8">
            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-700/50" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-[#0c1222] text-slate-400 font-medium tracking-wide text-xs uppercase">
                  Or continue with SSO
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleOAuthLogin('google')}
                className="w-full inline-flex justify-center items-center py-3 px-4 border border-slate-700/50 rounded-xl shadow-sm bg-slate-900/50 text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-all hover:-translate-y-0.5"
              >
                <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="h-5 w-5 mr-2" />
                Google
              </button>
              <button
                type="button"
                onClick={() => handleOAuthLogin('microsoft')}
                className="w-full inline-flex justify-center items-center py-3 px-4 border border-slate-700/50 rounded-xl shadow-sm bg-slate-900/50 text-sm font-semibold text-slate-300 hover:bg-slate-800 transition-all hover:-translate-y-0.5"
              >
                <img src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg" alt="Microsoft" className="h-4 w-4 mr-2" />
                Microsoft
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
