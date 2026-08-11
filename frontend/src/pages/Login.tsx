import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, GraduationCap, ShieldCheck, Users, ArrowRight, Sparkles, ChevronLeft } from 'lucide-react';
import { fetchApi } from '../api';
import { useAuthStore } from '../store/authStore';

export default function Login() {
  const [step, setStep] = useState<'select' | 'form'>('select');
  const [role, setRole] = useState<'Admin' | 'Faculty' | 'Student'>('Admin');
  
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

  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);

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

  const handlePortalSelect = (selectedRole: 'Admin' | 'Faculty' | 'Student') => {
    setRole(selectedRole);
    setStep('form');
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (role === 'Admin') {
      setAuth('Admin');
    } else if (role === 'Faculty') {
      const fac = facultyList.find(f => f.id === selectedFaculty);
      setAuth('Faculty', selectedFaculty, fac ? `${fac.first_name} ${fac.last_name}` : 'Faculty Member');
    } else if (role === 'Student') {
      const sec = sectionsList.find(s => s.id === selectedSection);
      if (!sec) return; // Require valid section
      const sem = semestersList.find(s => s.id === sec.semester_id);
      const prog = programsList.find(p => p.id === sem?.program_id);
      setAuth('Student', selectedSection, sec ? `${prog?.name || ''} Sem ${sem?.semester_number || ''} - ${sec.name}` : 'Student');
    }
    
    if (role === 'Admin') {
      navigate('/dashboard');
    } else {
      navigate('/timetable');
    }
  };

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
          <p className="text-slate-400 text-center max-w-2xl text-sm sm:text-base leading-relaxed mb-16">
            Access the Smart Timetable command center. Intelligent scheduling, real-time insights, and seamless academic orchestration await.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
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
            
            {role === 'Admin' && (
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
              <div className="space-y-4">
                <div>
                  <label className={`block text-[11px] font-extrabold ${theme.text} uppercase tracking-widest mb-1.5 ml-1`}>Select Department</label>
                  <select 
                    value={selectedFacultyDepartment} 
                    onChange={(e) => {
                      setSelectedFacultyDepartment(e.target.value);
                      setSelectedFaculty('');
                    }}
                    className={`block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none focus:outline-none focus:ring-2 ${theme.ring} bg-slate-900/50 transition-all duration-300 text-sm font-medium [&>option]:bg-slate-800`}
                  >
                    <option value="">All Departments</option>
                    {departmentsList.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className={`block text-[11px] font-extrabold ${theme.text} uppercase tracking-widest mb-1.5 ml-1`}>Select Faculty Profile</label>
                  <select 
                    value={selectedFaculty} 
                    onChange={(e) => setSelectedFaculty(e.target.value)}
                    required
                    className={`block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none focus:outline-none focus:ring-2 ${theme.ring} bg-slate-900/50 transition-all duration-300 text-sm font-medium [&>option]:bg-slate-800`}
                  >
                    <option value="">Select Faculty...</option>
                    {facultyList
                      .filter(f => !selectedFacultyDepartment || f.department_id === selectedFacultyDepartment)
                      .map(f => <option key={f.id} value={f.id}>{f.first_name} {f.last_name}</option>)}
                  </select>
                </div>
              </div>
            )}

            {role === 'Student' && (
              <div className="space-y-4">
                <div>
                  <label className={`block text-[11px] font-extrabold ${theme.text} uppercase tracking-widest mb-1.5 ml-1`}>Program</label>
                  <select 
                    value={selectedProgram} 
                    onChange={(e) => {
                      setSelectedProgram(e.target.value);
                      setSelectedSemester('');
                      setSelectedSection('');
                    }}
                    required
                    className={`block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none focus:outline-none focus:ring-2 ${theme.ring} bg-slate-900/50 transition-all duration-300 text-sm font-medium [&>option]:bg-slate-800`}
                  >
                    <option value="">Select Program...</option>
                    {programsList.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className={`block text-[11px] font-extrabold ${theme.text} uppercase tracking-widest mb-1.5 ml-1`}>Semester</label>
                  <select 
                    value={selectedSemester} 
                    onChange={(e) => {
                      setSelectedSemester(e.target.value);
                      setSelectedSection('');
                    }}
                    required
                    disabled={!selectedProgram}
                    className={`block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none focus:outline-none focus:ring-2 ${theme.ring} bg-slate-900/50 transition-all duration-300 text-sm font-medium disabled:opacity-50 disabled:bg-slate-900/30 [&>option]:bg-slate-800`}
                  >
                    <option value="">Select Semester...</option>
                    {semestersList.filter(s => s.program_id === selectedProgram).map(s => <option key={s.id} value={s.id}>Semester {s.semester_number}</option>)}
                  </select>
                </div>

                <div>
                  <label className={`block text-[11px] font-extrabold ${theme.text} uppercase tracking-widest mb-1.5 ml-1`}>Section</label>
                  <select 
                    value={selectedSection} 
                    onChange={(e) => setSelectedSection(e.target.value)}
                    required
                    disabled={!selectedSemester}
                    className={`block w-full rounded-xl border border-slate-700/50 py-3.5 px-4 text-white shadow-none focus:outline-none focus:ring-2 ${theme.ring} bg-slate-900/50 transition-all duration-300 text-sm font-medium disabled:opacity-50 disabled:bg-slate-900/30 [&>option]:bg-slate-800`}
                  >
                    <option value="">Select Section / Batch...</option>
                    {sectionsList.filter(s => s.semester_id === selectedSemester).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>
            )}

            <div className="pt-6">
              <button type="submit" className={`group flex w-full justify-center items-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 ${theme.button}`}>
                <span>Sign in</span>
                <LogIn className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
