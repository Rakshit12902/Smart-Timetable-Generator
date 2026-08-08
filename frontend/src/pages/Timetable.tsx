import { useState, useEffect } from 'react';
import { CalendarDays, Settings, Play, CheckCircle2, AlertCircle, Clock, Download } from 'lucide-react';
import { fetchApi } from '../api';
import { useAuthStore } from '../store/authStore';
import { exportTimetableToPDF } from '../utils/export';
import SearchableSelect from '../components/SearchableSelect';

export default function Timetable() {
  const [timetable, setTimetable] = useState<any[]>([]);
  const [semesters, setSemesters] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [targetProgramId, setTargetProgramId] = useState<string>('');
  const [targetSemesterId, setTargetSemesterId] = useState<string>('');
  const [targetSectionId, setTargetSectionId] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const { role, contextId, contextName } = useAuthStore();
  
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const times = [
    { start: '09:00', end: '10:00', type: 'class' },
    { start: '10:00', end: '11:00', type: 'class' },
    { start: '11:00', end: '11:10', type: 'break', label: '10m Break' },
    { start: '11:10', end: '12:10', type: 'class' },
    { start: '12:10', end: '13:10', type: 'class' },
    { start: '13:10', end: '14:00', type: 'break', label: 'Lunch Break' },
    { start: '14:00', end: '15:00', type: 'class' },
    { start: '15:00', end: '16:00', type: 'class' },
  ];

  const loadTimetable = async () => {
    try {
      const data = await fetchApi('/timetable/');
      setTimetable(data);
    } catch (err) {
      console.error(err);
      setError("Failed to load timetable.");
    }
  };

  const loadData = async () => {
    try {
      const [sems, progs, secs] = await Promise.all([
        fetchApi('/academic/semesters/'),
        fetchApi('/programs/'),
        fetchApi('/academic/sections/')
      ]);
      setSemesters(sems);
      setPrograms(progs);
      setSections(secs);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadTimetable();
    loadData();
  }, []);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    setSuccess(null);
    try {
      const solverTimeLimit = parseInt(localStorage.getItem('solverTime') || '120', 10);
      const sendSmsAlerts = localStorage.getItem('smsAlerts') === 'true';

      const result = await fetchApi('/timetable/generate', { 
        method: 'POST',
        body: JSON.stringify({ 
          semester_id: targetSemesterId || null,
          section_id: targetSectionId || null,
          solver_time_limit: solverTimeLimit,
          send_sms: sendSmsAlerts
        })
      });
      setSuccess(`Success! Generated ${result.entries_created} timetable slots.`);
      await loadTimetable();
    } catch (err: any) {
      setError(err.message || "Failed to generate timetable. Check constraints.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Filter timetable based on user role and context
  const filteredTimetable = timetable.filter(entry => {
    if (role === 'Admin') {
      if (targetSemesterId && entry.semester_id !== targetSemesterId) return false;
      if (targetSectionId && entry.section_id !== targetSectionId) return false;
      return true;
    }
    if (role === 'Faculty' && entry.faculty_id === contextId) return true;
    if (role === 'Student' && entry.section_id === contextId) return true;
    return false;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-[1.5rem] p-6 sm:p-8 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 relative">
        <div className="absolute inset-0 overflow-hidden rounded-[1.5rem] pointer-events-none">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/10 to-transparent rounded-full opacity-60 -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
        </div>
        <div className="relative z-10 flex items-center gap-6">
          <div className="w-16 h-16 rounded-[1.25rem] bg-[#0a192f] text-white flex items-center justify-center shadow-lg shrink-0">
            <CalendarDays className="w-8 h-8 stroke-[1.5]" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-outline mb-1 block">Smart Scheduler</span>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Timetable</h1>
          </div>
        </div>
        
        {role === 'Admin' && (
          <div className="relative z-10 flex flex-wrap items-end gap-3 w-full xl:w-auto">
            <button 
              onClick={() => exportTimetableToPDF(filteredTimetable, role, contextName || '')}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-outline-variant/20 rounded-xl text-sm font-bold text-gray-900 hover:bg-surface-container-lowest transition-all shadow-sm"
            >
              <Download className="w-4 h-4" /> Export PDF
            </button>
            <div className="h-8 w-px bg-outline-variant/20 mx-2 hidden sm:block"></div>
            <div className="w-full sm:w-48">
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-outline mb-1.5">Program</label>
              <SearchableSelect 
                value={targetProgramId}
                onChange={(val) => {
                  setTargetProgramId(val);
                  setTargetSemesterId(''); // Reset semester when program changes
                  setTargetSectionId(''); // Reset section
                }}
                options={[
                  { value: '', label: 'All Programs' },
                  ...programs.map(p => ({ value: p.id, label: p.name }))
                ]}
                placeholder="All Programs"
              />
            </div>
            <div className="w-full sm:w-40">
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-outline mb-1.5">Semester</label>
              <SearchableSelect 
                value={targetSemesterId}
                onChange={(val) => {
                  setTargetSemesterId(val);
                  setTargetSectionId(''); // Reset section when semester changes
                }}
                disabled={!targetProgramId}
                options={[
                  { value: '', label: 'All Semesters' },
                  ...semesters.filter(s => s.program_id === targetProgramId).map(s => {
                    return { value: s.id, label: `Semester ${s.semester_number}` };
                  })
                ]}
                placeholder={targetProgramId ? "All Semesters" : "Select Program First"}
              />
            </div>
            <div className="w-full sm:w-48">
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-outline mb-1.5">Section</label>
              <SearchableSelect 
                value={targetSectionId}
                onChange={(val) => setTargetSectionId(val)}
                disabled={!targetSemesterId}
                options={[
                  { value: '', label: 'All Sections' },
                  ...sections
                    .filter(s => s.semester_id === targetSemesterId)
                    .map(s => ({ value: s.id, label: s.name }))
                ]}
                placeholder={targetSemesterId ? "All Sections" : "Select semester first"}
              />
            </div>
            <button 
              onClick={handleGenerate}
              disabled={isGenerating}
              className="flex items-center gap-2 px-5 py-2 bg-[#0a192f] text-white rounded-xl text-sm font-bold hover:bg-[#112a4f] transition-all shadow-md disabled:opacity-50 whitespace-nowrap"
            >
              <Play className={`w-4 h-4 ${isGenerating ? 'animate-pulse' : ''}`} /> 
              {isGenerating ? 'Generating...' : 'Generate AI Timetable'}
            </button>
          </div>
        )}
        {role !== 'Admin' && (
          <div className="relative z-10 flex items-center gap-3 w-full sm:w-auto">
            <button 
              onClick={() => exportTimetableToPDF(filteredTimetable, role, contextName || '')}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-outline-variant/20 rounded-xl text-sm font-bold text-gray-900 hover:bg-surface-container-lowest transition-all shadow-sm"
            >
              <Download className="w-4 h-4" /> Export PDF
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-error-container text-on-error-container">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-primary-container text-on-primary-container">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{success}</p>
        </div>
      )}

      {/* Timetable Grid */}
      {role === 'Admin' && !targetSectionId ? (
        <div className="bg-white rounded-[2rem] p-16 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 text-center flex flex-col items-center justify-center">
          <div className="w-20 h-20 bg-blue-50 rounded-[1.5rem] flex items-center justify-center text-blue-500 mb-6 shadow-inner">
            <CalendarDays className="w-10 h-10 stroke-[1.5]" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-3 tracking-tight">Select a Section to View</h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
            Viewing all sections at once would overlap the schedule. Please use the dropdowns above to select a specific Program, Semester, and Section.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-[2rem] p-1 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 overflow-hidden">
          <div className="overflow-x-auto rounded-[1.75rem]">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#f8f9fa] border-b border-outline-variant/10">
                <tr>
                  <th className="px-6 py-5 font-extrabold text-[11px] text-outline uppercase tracking-widest text-center w-32 border-r border-outline-variant/10">
                    DAYS
                  </th>
                  {times.map((time, idx) => (
                    <th key={idx} className={`px-4 py-5 font-extrabold text-[11px] uppercase tracking-widest text-center min-w-[200px] border-r border-outline-variant/10 last:border-r-0 ${time.type === 'break' ? 'min-w-[120px] text-outline/50' : 'text-gray-900'}`}>
                      {time.start} - {time.end}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {days.map(day => (
                  <tr key={day} className="hover:bg-surface-container-lowest/30 transition-colors">
                    <td className="px-6 py-6 font-black text-gray-900 text-sm border-r border-outline-variant/10 text-center uppercase tracking-widest bg-white">
                      {day.substring(0, 3)}
                    </td>
                    
                    {times.map((time, idx) => {
                      if (time.type === 'break') {
                        return (
                          <td key={`${day}-${time.start}`} className="px-3 py-3 text-center bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImEiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTTAgNDBoNDBWMEgwem0yMCAwbDIwLTIwTTAgMjBMMjAgMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZjNmNGY2IiBzdHJva2Utd2lkdGg9IjIiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjYSkiLz48L3N2Zz4=')] border-r border-outline-variant/10 align-middle">
                            <span className="inline-block px-3 py-1 bg-white/80 backdrop-blur-sm rounded-lg text-[10px] font-extrabold tracking-widest text-outline uppercase border border-outline-variant/10 shadow-sm">{time.label}</span>
                          </td>
                        );
                      }

                      const slotEntries = filteredTimetable.filter(e => 
                        e.day_of_week === day && e.start_time.startsWith(time.start)
                      );

                      return (
                        <td key={`${day}-${time.start}`} className="px-3 py-3 border-r border-outline-variant/10 last:border-r-0 align-top bg-white">
                          {slotEntries.length > 0 ? (
                            <div className="space-y-3">
                              {slotEntries.map((entry, index) => {
                                const styles = [
                                  { bg: 'bg-[#e2edf2]', border: 'border-[#b8d6e3]', title: 'text-[#1a365d]', meta: 'text-[#2c5282]' },
                                  { bg: 'bg-[#e6f4ea]', border: 'border-[#c3e6cb]', title: 'text-[#1d4d29]', meta: 'text-[#276749]' },
                                  { bg: 'bg-[#fbf2d4]', border: 'border-[#f2e09a]', title: 'text-[#5c4009]', meta: 'text-[#744210]' },
                                  { bg: 'bg-[#fce8eb]', border: 'border-[#f5c2c9]', title: 'text-[#5d1c28]', meta: 'text-[#97266d]' },
                                ];
                                const style = styles[index % styles.length];
                                
                                return (
                                  <div key={entry.id} className={`p-4 rounded-[1.25rem] ${style.bg} border ${style.border} shadow-sm relative overflow-hidden group`}>
                                    <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                    <p className={`font-black text-sm mb-2 ${style.title} leading-tight line-clamp-2`} title={entry.subject}>{entry.subject}</p>
                                    <div className="space-y-1.5 relative z-10">
                                      {role !== 'Faculty' && (
                                        <p className={`text-[11px] font-bold ${style.meta} truncate flex items-center gap-1.5`}>
                                          <span className="w-1 h-1 rounded-full bg-current opacity-50"></span> {entry.faculty}
                                        </p>
                                      )}
                                      {role !== 'Student' && entry.section && (
                                        <p className={`text-[11px] font-bold ${style.meta} truncate flex items-center gap-1.5`}>
                                          <span className="w-1 h-1 rounded-full bg-current opacity-50"></span> {entry.section}
                                        </p>
                                      )}
                                      <p className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider bg-white/50 ${style.title}`}>
                                        {entry.room}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="h-full min-h-[120px] flex items-center justify-center">
                              <span className="text-[10px] font-extrabold uppercase tracking-widest text-outline/30">
                                Empty
                              </span>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
