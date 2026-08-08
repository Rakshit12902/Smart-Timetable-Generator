import { useState, useEffect } from 'react';
import { Users, GraduationCap, Building2, TrendingUp, CalendarDays, Clock, CheckCircle2, AlertCircle, BookOpen } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { fetchApi } from '../api';

export default function Dashboard() {
  const { role, contextName, contextId } = useAuthStore();
  const [stats, setStats] = useState({ faculty: 0, programs: 0, rooms: 0, utilization: '0%' });
  const [todayClasses, setTodayClasses] = useState<any[]>([]);
  const [allClasses, setAllClasses] = useState<any[]>([]);
  const [facultyAllocations, setFacultyAllocations] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [semesters, setSemesters] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        if (role === 'Admin') {
          const [facRes, progRes, roomRes, ttRes] = await Promise.all([
            fetchApi('/faculty/').catch(() => []),
            fetchApi('/programs/').catch(() => []),
            fetchApi('/rooms/').catch(() => []),
            fetchApi('/timetable/').catch(() => [])
          ]);
          setStats({
            faculty: facRes.length || 0,
            programs: progRes.length || 0,
            rooms: roomRes.length || 0,
            utilization: ttRes.length > 0 ? Math.min(100, Math.round((ttRes.length / (roomRes.length * 40)) * 100)) + '%' : '0%'
          });
          setAllClasses(ttRes);
        } else {
          const ttRes = await fetchApi('/timetable/').catch(() => []);
          const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
          let todayName = days[new Date().getDay()];
          if (todayName === 'Sunday' || todayName === 'Saturday') todayName = 'Monday';
          
          let filtered = ttRes.filter((t: any) => t.day_of_week === todayName);
          
          if (role === 'Faculty' && contextId) {
            const facClasses = ttRes.filter((t: any) => t.faculty_id === contextId);
            setAllClasses(facClasses);
            filtered = facClasses.filter((t: any) => t.day_of_week === todayName);
            
            const [allocs, subs, secs, sems, progs] = await Promise.all([
               fetchApi('/allocations/').catch(() => []),
               fetchApi('/subjects/').catch(() => []),
               fetchApi('/academic/sections/').catch(() => []),
               fetchApi('/academic/semesters/').catch(() => []),
               fetchApi('/programs/').catch(() => [])
            ]);
            setFacultyAllocations(allocs.filter((a: any) => a.faculty_id === contextId));
            setSubjects(subs);
            setSections(secs);
            setSemesters(sems);
            setPrograms(progs);
          } else if (role === 'Student' && contextId) {
            filtered = filtered.filter((t: any) => t.section_id === contextId);
          }
          
          filtered.sort((a: any, b: any) => a.start_time.localeCompare(b.start_time));
          setTodayClasses(filtered);
        }
      } catch (err) {
        console.error("Failed to load dashboard data", err);
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [role, contextId]);

  const renderAdminDashboard = () => {
    const adminStats = [
      { label: 'Total Faculty', value: stats.faculty.toString(), icon: Users, color: 'text-[#1a365d]', bg: 'bg-[#89a8b2]', blob: 'from-[#e0efeb]' },
      { label: 'Total Programs', value: stats.programs.toString(), icon: GraduationCap, color: 'text-[#1d4d29]', bg: 'bg-[#98c9a3]', blob: 'from-[#d4ecd9]' },
      { label: 'Total Rooms', value: stats.rooms.toString(), icon: Building2, color: 'text-[#5c4009]', bg: 'bg-[#e0c082]', blob: 'from-[#fdf6e3]' },
      { label: 'Utilization', value: stats.utilization, icon: TrendingUp, color: 'text-[#5d1c28]', bg: 'bg-[#d69fa8]', blob: 'from-[#f5e4e7]' },
    ];
    const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const chartData = daysOfWeek.map(day => ({
      day: day.substring(0, 3),
      count: allClasses.filter((c: any) => c.day_of_week === day).length
    }));
    const maxCount = Math.max(...chartData.map(d => d.count), 1);

    const activities = [
      { icon: CheckCircle2, text: `${stats.programs} Programs configured and active.`, time: 'System Active', color: 'text-green-700', bg: 'bg-green-100' },
      { icon: Users, text: `${stats.faculty} Faculty members onboarded.`, time: 'System Active', color: 'text-[#1a365d]', bg: 'bg-[#e2edf2]' },
      { icon: Building2, text: `${stats.rooms} Rooms ready for allocation.`, time: 'System Active', color: 'text-[#5c4009]', bg: 'bg-[#fbf2d4]' }
    ];
    if (allClasses.length > 0) {
      activities.unshift({ icon: CalendarDays, text: `${allClasses.length} class sessions successfully scheduled!`, time: 'Recently Updated', color: 'text-[#5d1c28]', bg: 'bg-[#fce8eb]' });
    }

    return (
      <>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {adminStats.map((stat, idx) => (
            <div key={idx} className="bg-white rounded-[2rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)] transition-all group relative overflow-hidden flex flex-col h-full">
              <div className={`absolute top-0 right-0 w-[200px] h-[200px] bg-gradient-to-bl ${stat.blob} to-transparent rounded-full opacity-70 -translate-y-1/4 translate-x-1/4 blur-2xl pointer-events-none transition-transform duration-500 group-hover:scale-110`}></div>
              
              <div className="relative z-10 flex flex-col h-full">
                <div className={`w-14 h-14 rounded-[1.25rem] flex items-center justify-center shrink-0 ${stat.bg} ${stat.color} shadow-inner mb-6`}>
                  <stat.icon className="w-7 h-7 stroke-[1.5]" />
                </div>
                
                <div className="mt-auto">
                  <p className="text-[11px] font-extrabold uppercase tracking-widest text-outline mb-1">{stat.label}</p>
                  <h3 className="text-4xl font-black text-gray-900 tracking-tight">
                    {loading ? <span className="animate-pulse bg-outline-variant/50 h-10 w-20 block rounded"></span> : stat.value}
                  </h3>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-[2rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 relative overflow-hidden">
            <div className="relative z-10 h-full flex flex-col">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">Weekly Schedule Overview</h2>
              <div className="flex-1 flex items-end justify-around gap-2 rounded-[1.5rem] bg-surface-container-lowest/50 border border-outline-variant/10 p-6 pt-12">
                {chartData.map((d, i) => (
                  <div key={i} className="flex flex-col items-center gap-3 w-full group">
                    <div className="w-full relative flex justify-center items-end h-48 bg-surface-container/30 rounded-xl overflow-hidden">
                      <div 
                        className="w-full bg-gradient-to-t from-[#89a8b2] to-[#b8d6e3] rounded-xl transition-all duration-700 ease-out group-hover:opacity-80"
                        style={{ height: `${maxCount > 0 ? (d.count / maxCount) * 100 : 0}%` }}
                      ></div>
                      <div className="absolute top-2 opacity-0 group-hover:opacity-100 transition-opacity text-xs font-bold text-[#1a365d] bg-white/80 px-2 py-1 rounded-md shadow-sm">
                        {d.count}
                      </div>
                    </div>
                    <span className="text-[10px] font-extrabold text-outline uppercase tracking-widest">{d.day}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="bg-white rounded-[2rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">Recent Activity</h2>
              <div className="space-y-4">
                {activities.slice(0, 3).map((activity, index) => (
                  <div key={index} className="flex gap-4 p-4 rounded-2xl bg-surface-container-lowest/50 border border-outline-variant/10 hover:bg-surface-container-low/50 transition-colors">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-inner ${activity.bg} ${activity.color}`}>
                      <activity.icon className="w-5 h-5 stroke-[1.5]" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900 leading-tight">{activity.text}</p>
                      <p className="text-[10px] font-bold text-outline uppercase tracking-wider mt-1.5">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  };

  const renderFacultyDashboard = () => {
    const getSectionName = (secId: string) => {
      const sec = sections.find(s => s.id === secId);
      if (!sec) return "Unknown Section";
      const sem = semesters.find(s => s.id === sec.semester_id);
      const prog = programs.find(p => p.id === sem?.program_id);
      return `${prog?.name || ''} Sem ${sem?.semester_number || ''} Section: ${sec.name}`;
    };

    const workloadDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const workloadCounts = workloadDays.map(day => allClasses.filter(c => c.day_of_week === day).length);
    const maxWorkload = Math.max(...workloadCounts, 1);
    const barColors = ['bg-[#e2e8f0]', 'bg-[#cbd5e1]', 'bg-[#94a3b8]', 'bg-[#64748b]', 'bg-[#475569]'];

    return (
      <div className="space-y-12">
        {/* Profile / Workload Header */}
        <div className="bg-[#f8f9fc] rounded-[2rem] p-8 sm:p-10 border border-outline-variant/10 shadow-[0_8px_30px_rgb(0,0,0,0.02)] flex flex-col md:flex-row justify-between items-start md:items-center gap-8 relative overflow-hidden">
          <div className="flex items-center gap-6 relative z-10">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-md flex-shrink-0 bg-white flex items-center justify-center">
              <span className="text-3xl font-bold text-[#1a365d]">{contextName?.[0] || 'F'}</span>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl font-bold text-gray-900">{contextName}</h1>
                <CheckCircle2 className="w-5 h-5 text-green-500 fill-green-100" />
              </div>
              <p className="text-base text-[#1a365d] font-semibold mb-4">Faculty Member • Dept. of Computer Science</p>
              
              <div className="flex flex-wrap items-center gap-6 text-sm text-gray-600 font-medium">
                <span className="flex items-center gap-2"><BookOpen className="w-4 h-4" /> Teaching {facultyAllocations.length} Classes</span>
                <span className="flex items-center gap-2"><Clock className="w-4 h-4" /> {facultyAllocations.length * 3} Hrs / Week</span>
                <span className="flex items-center gap-2"><Users className="w-4 h-4" /> {facultyAllocations.length * 45} Students Total</span>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-outline-variant/5 relative z-10 group">
            <p className="text-[10px] font-extrabold text-outline uppercase tracking-widest mb-3">Workload Trend</p>
            <div className="flex items-end gap-1.5 h-12">
              {workloadCounts.map((count, i) => (
                <div key={i} className="relative w-6 h-full flex items-end group/bar">
                  <div 
                    className={`w-full rounded-sm transition-all duration-700 ${barColors[i]} ${count === 0 ? 'opacity-30' : 'opacity-100'}`} 
                    style={{ 
                      height: count > 0 ? `${(count / maxWorkload) * 100}%` : '4px',
                    }}
                  ></div>
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 transition-opacity bg-gray-900 text-white text-[10px] font-bold py-0.5 px-1.5 rounded shadow-sm whitespace-nowrap z-20 pointer-events-none">
                    {count} {count === 1 ? 'class' : 'classes'}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between mt-1 text-[8px] font-extrabold text-outline uppercase">
              {workloadDays.map((day, i) => <span key={i} className="w-6 text-center">{day.substring(0,1)}</span>)}
            </div>
          </div>
        </div>

        {/* Current Allocations Section */}
        <div>
          <div className="flex items-center gap-4 mb-8">
            <div className="w-8 h-px bg-outline-variant/30"></div>
            <h2 className="text-lg font-medium text-gray-700">Current Allocations</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {facultyAllocations.map((alloc, idx) => {
              const sub = subjects.find(s => s.id === alloc.subject_id);
              const styles = [
                { topBorder: 'border-t-[#1a365d]', iconBg: 'bg-[#e2edf2]', iconText: 'text-[#1a365d]' },
                { topBorder: 'border-t-[#d97706]', iconBg: 'bg-[#fef3c7]', iconText: 'text-[#b45309]' },
                { topBorder: 'border-t-[#15803d]', iconBg: 'bg-[#dcfce3]', iconText: 'text-[#166534]' }
              ];
              const style = styles[idx % styles.length];
              
              return (
                <div key={alloc.id} className={`bg-[#fbfcfc] rounded-[1.5rem] p-6 sm:p-8 border-t-4 ${style.topBorder} border-x border-b border-x-outline-variant/10 border-b-outline-variant/10 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex flex-col hover:-translate-y-1 transition-all duration-300`}>
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex gap-4 items-start">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${style.iconBg} ${style.iconText}`}>
                        <BookOpen className="w-5 h-5 stroke-[2]" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 text-lg leading-tight mb-2 line-clamp-2">{sub?.name || 'Unknown'}</h3>
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider bg-gray-100 text-gray-600 uppercase border border-gray-200">
                          {sub?.code || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-500 mb-8 line-clamp-2 flex-1">
                    {sub?.description || 'Advanced topics in specific domains related to this subject.'}
                  </p>
                  
                  <div className="bg-white rounded-xl p-3 flex items-center gap-3 border border-gray-100 shadow-sm mt-auto">
                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-700 shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold text-gray-700">{getSectionName(alloc.section_id)}</span>
                  </div>
                </div>
              );
            })}
            
            {facultyAllocations.length === 0 && (
              <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-[2rem] border border-dashed border-outline-variant/30">
                You have no current allocations.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderStudentDashboard = () => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const now = new Date();
    const currentDayIdx = now.getDay();
    const isWeekend = currentDayIdx === 0 || currentDayIdx === 6;
    const displayDayName = isWeekend ? 'Monday' : days[currentDayIdx];
    
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    
    let nextClass = null;
    if (todayClasses.length > 0) {
      if (isWeekend) {
        nextClass = todayClasses[0];
      } else {
        for (const c of todayClasses) {
          const [endH, endM] = c.end_time.split(':').map(Number);
          const endMinutes = endH * 60 + endM;
          if (endMinutes > currentMinutes) {
            nextClass = c;
            break;
          }
        }
      }
    }

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="col-span-2 bg-white rounded-[2rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 relative overflow-hidden">
            <h2 className="text-xl font-bold text-gray-900 mb-6">My Timetable ({displayDayName})</h2>
            {loading ? (
               <div className="text-center p-4 text-on-surface-variant">Loading schedule...</div>
            ) : todayClasses.length === 0 ? (
               <div className="text-center p-8 border border-dashed border-outline-variant/50 rounded-[1.5rem] bg-surface-container-lowest/50">
                 <p className="text-on-surface-variant font-medium">You have no classes scheduled for {displayDayName}.</p>
               </div>
            ) : (
              <div className="space-y-3">
                {todayClasses.map((c, i) => {
                  const [startH, startM] = c.start_time.split(':').map(Number);
                  const startMinutes = startH * 60 + startM;
                  const [endH, endM] = c.end_time.split(':').map(Number);
                  const endMinutes = endH * 60 + endM;
                  
                  let isOngoing = false;
                  let isPast = false;
                  
                  if (!isWeekend) {
                    if (currentMinutes >= startMinutes && currentMinutes <= endMinutes) isOngoing = true;
                    if (currentMinutes > endMinutes) isPast = true;
                  }

                  return (
                    <div key={i} className={`flex items-center gap-4 p-4 rounded-2xl border transition-all group ${
                      isOngoing 
                        ? 'border-blue-500/30 bg-blue-50/50 shadow-sm' 
                        : isPast 
                          ? 'border-outline-variant/10 bg-gray-50 opacity-60' 
                          : 'border-outline-variant/10 bg-surface-container-lowest/50 hover:bg-white hover:shadow-sm'
                    }`}>
                      <div className={`w-12 h-12 rounded-[1rem] flex items-center justify-center flex-shrink-0 shadow-inner ${
                        isOngoing ? 'bg-blue-200 text-blue-700' : isPast ? 'bg-gray-200 text-gray-500' : 'bg-[#e0c082] text-[#5c4009]'
                      }`}>
                        <CalendarDays className="w-6 h-6 stroke-[1.5]" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className={`font-bold text-base leading-tight ${isPast ? 'text-gray-600' : 'text-gray-900'}`}>{c.subject}</h3>
                          {isOngoing && <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest bg-blue-500 text-white animate-pulse">Now</span>}
                        </div>
                        <p className={`text-sm font-medium mt-1 ${isPast ? 'text-gray-500' : 'text-on-surface-variant'}`}>{c.start_time} - {c.end_time} • {c.faculty}</p>
                      </div>
                      <div className="text-right">
                        <span className={`px-3 py-1.5 rounded-lg text-xs font-extrabold tracking-wide uppercase ${
                          isOngoing ? 'bg-blue-100 text-blue-800' : isPast ? 'bg-gray-200 text-gray-600' : 'bg-[#fbf2d4] text-[#744210]'
                        }`}>{c.room}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="bg-white rounded-[2rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 relative overflow-hidden flex flex-col items-center justify-center text-center">
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-bl from-[#fdf6e3] to-transparent rounded-full opacity-70 -translate-y-1/4 translate-x-1/4 blur-2xl pointer-events-none"></div>
            <div className="relative z-10 flex flex-col items-center">
              <div className={`w-20 h-20 rounded-[1.5rem] flex items-center justify-center mb-6 shadow-lg ${nextClass ? 'bg-[#e0c082] text-[#5c4009]' : 'bg-gray-100 text-gray-400'}`}>
                {nextClass ? <Clock className="w-10 h-10 stroke-[1.5]" /> : <Building2 className="w-10 h-10 stroke-[1.5]" />}
              </div>
              <h3 className="text-2xl font-black text-gray-900 mb-1">{nextClass ? 'Up Next' : 'No More Classes'}</h3>
              <p className={`text-lg font-bold leading-tight ${nextClass ? 'text-[#744210]' : 'text-gray-500'}`}>{nextClass ? nextClass.subject : 'You are done for today!'}</p>
              {nextClass && <p className="text-[11px] font-extrabold uppercase tracking-widest text-outline mt-2">at {nextClass.room} • {nextClass.start_time}</p>}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {role !== 'Faculty' && (
        <div className="bg-white rounded-[1.5rem] p-6 sm:p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/10 to-transparent rounded-full opacity-60 -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
          <div className="relative z-10 flex items-center gap-6">
            <div className="w-16 h-16 rounded-[1.25rem] bg-[#0a192f] text-white flex items-center justify-center shadow-lg shrink-0">
              <TrendingUp className="w-8 h-8 stroke-[1.5]" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-outline mb-1 block">Overview</span>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                {role === 'Admin' ? 'Admin Dashboard' : `Welcome, ${contextName || role}`}
              </h1>
            </div>
          </div>
        </div>
      )}

      {role === 'Admin' && renderAdminDashboard()}
      {role === 'Faculty' && renderFacultyDashboard()}
      {role === 'Student' && renderStudentDashboard()}
    </div>
  );
}
