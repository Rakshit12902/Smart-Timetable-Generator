import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, GraduationCap, Zap, Sparkles, Clock } from 'lucide-react';
import { fetchApi } from '../api';
import { useAuthStore } from '../store/authStore';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  return (
    <div className="min-h-screen flex font-sans bg-white">
      {/* Left Side: Split screen background based on reference */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#061121] overflow-hidden">
        <img 
          src="/login_bg_new.jpg" 
          alt="Smart Timetable Background" 
          className="absolute inset-0 w-full h-full object-cover mix-blend-overlay opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061121] via-transparent to-transparent opacity-80" />
        
        <div className="relative z-10 w-full h-full flex flex-col justify-between p-12 lg:p-16">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-black/60 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/10 shadow-lg">
              <GraduationCap className="w-8 h-8 text-yellow-500" />
            </div>
            <span className="text-white font-bold text-lg tracking-wide">Smart Timetable</span>
          </div>

          <div className="mt-auto mb-16">
            <h1 className="text-6xl font-bold text-white tracking-tight leading-tight mb-6">
              The Future <br/>of <br/>
              <span className="text-[#86efac]">Academic</span><br/>
              <span className="text-[#86efac]">Scheduling.</span>
            </h1>
            <p className="text-lg text-blue-50/80 max-w-md leading-relaxed mb-10">
              Orchestrate time intelligently. Our AI-driven engine predicts conflicts, optimizes room allocation, and seamlessly adapts to dynamic campus needs.
            </p>

            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl px-4 py-2.5">
                <Zap className="w-4 h-4 text-green-400" />
                <span className="text-white text-xs font-bold tracking-wider">LIVE UPDATES</span>
              </div>
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl px-4 py-2.5">
                <Sparkles className="w-4 h-4 text-yellow-400" />
                <span className="text-white text-xs font-bold tracking-wider">AI INSIGHTS</span>
              </div>
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl px-4 py-2.5">
                <Clock className="w-4 h-4 text-white" />
                <span className="text-white text-xs font-bold tracking-wider">CONFLICT RESOLUTION</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side: Clean White Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center py-12 px-6 sm:px-12 lg:px-24 xl:px-32 relative bg-white overflow-hidden">
        
        {/* Subtle background blobs for the right side */}
        <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 w-full max-w-md mx-auto">
          <div className="mb-10 text-center lg:text-left">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900">
              Welcome back
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Please sign in to your account
            </p>
          </div>
          
          <div className="bg-white py-8 px-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sm:rounded-3xl border border-gray-100">
            {/* Role Selector (Toggle) */}
            <div className="flex p-1.5 bg-gray-50 rounded-xl mb-8 border border-gray-100 shadow-inner">
              {(['Admin', 'Faculty', 'Student'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg transition-all duration-300 ${
                    role === r
                      ? 'bg-[#0a192f] text-white shadow-md transform scale-100'
                      : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100 transform scale-95'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <form className="space-y-5" onSubmit={handleLogin}>
              
              {role === 'Admin' && (
                <>
                  <div>
                    <label htmlFor="email" className="block text-[11px] font-extrabold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Email address</label>
                    <input id="email" name="email" type="email" required 
                      className="block w-full rounded-xl border border-gray-200 py-3.5 px-4 text-gray-900 shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 bg-white transition-all duration-300 text-sm font-medium"
                      placeholder="admin@institution.edu"
                      value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>

                  <div>
                    <label htmlFor="password" className="block text-[11px] font-extrabold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Password</label>
                    <input id="password" name="password" type="password" required 
                      className="block w-full rounded-xl border border-gray-200 py-3.5 px-4 text-gray-900 shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 bg-white transition-all duration-300 text-sm font-medium"
                      placeholder="••••••••"
                      value={password} onChange={(e) => setPassword(e.target.value)} />
                  </div>
                </>
              )}

              {role === 'Faculty' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-extrabold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Select Department</label>
                    <select 
                      value={selectedFacultyDepartment} 
                      onChange={(e) => {
                        setSelectedFacultyDepartment(e.target.value);
                        setSelectedFaculty('');
                      }}
                      className="block w-full rounded-xl border border-gray-200 py-3.5 px-4 text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 bg-white transition-all duration-300 text-sm font-medium"
                    >
                      <option value="">All Departments</option>
                      {departmentsList.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Select Faculty Profile</label>
                    <select 
                      value={selectedFaculty} 
                      onChange={(e) => setSelectedFaculty(e.target.value)}
                      required
                      className="block w-full rounded-xl border border-gray-200 py-3.5 px-4 text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 bg-white transition-all duration-300 text-sm font-medium"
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
                    <label className="block text-[11px] font-extrabold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Program</label>
                    <select 
                      value={selectedProgram} 
                      onChange={(e) => {
                        setSelectedProgram(e.target.value);
                        setSelectedSemester('');
                        setSelectedSection('');
                      }}
                      required
                      className="block w-full rounded-xl border border-gray-200 py-3.5 px-4 text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 bg-white transition-all duration-300 text-sm font-medium"
                    >
                      <option value="">Select Program...</option>
                      {programsList.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Semester</label>
                    <select 
                      value={selectedSemester} 
                      onChange={(e) => {
                        setSelectedSemester(e.target.value);
                        setSelectedSection('');
                      }}
                      required
                      disabled={!selectedProgram}
                      className="block w-full rounded-xl border border-gray-200 py-3.5 px-4 text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 bg-white transition-all duration-300 text-sm font-medium disabled:opacity-50 disabled:bg-gray-50"
                    >
                      <option value="">Select Semester...</option>
                      {semestersList.filter(s => s.program_id === selectedProgram).map(s => <option key={s.id} value={s.id}>Semester {s.semester_number}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Section</label>
                    <select 
                      value={selectedSection} 
                      onChange={(e) => setSelectedSection(e.target.value)}
                      required
                      disabled={!selectedSemester}
                      className="block w-full rounded-xl border border-gray-200 py-3.5 px-4 text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 bg-white transition-all duration-300 text-sm font-medium disabled:opacity-50 disabled:bg-gray-50"
                    >
                      <option value="">Select Section / Batch...</option>
                      {sectionsList.filter(s => s.semester_id === selectedSemester).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center">
                  <input id="remember-me" name="remember-me" type="checkbox" className="h-4 w-4 rounded border-gray-300 text-[#0a192f] focus:ring-[#0a192f] bg-white transition-colors cursor-pointer" />
                  <label htmlFor="remember-me" className="ml-2 block text-xs font-semibold text-gray-500 cursor-pointer">Remember me</label>
                </div>
                {role === 'Admin' && (
                  <div className="text-xs">
                    <a href="#" className="font-bold text-blue-600 hover:text-blue-500 transition-colors">Forgot password?</a>
                  </div>
                )}
              </div>

              <div className="pt-4">
                <button type="submit" className="group flex w-full justify-center items-center gap-2 rounded-xl bg-[#0a192f] text-white px-4 py-3.5 text-sm font-bold shadow-lg shadow-[#0a192f]/20 hover:bg-[#112a4f] hover:shadow-xl hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a192f] transition-all duration-300">
                  <span>Sign in to {role} Portal</span>
                  <LogIn className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
