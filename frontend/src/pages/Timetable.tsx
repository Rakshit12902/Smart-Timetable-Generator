import { useState, useEffect } from 'react';
import { CalendarDays, Settings, Play, CheckCircle2, AlertCircle, Clock, Download, Layers, UserCheck, DoorOpen, Sparkles } from 'lucide-react';
import { fetchApi } from '../api';
import { useAuthStore } from '../store/authStore';
import ExportModal from '../components/ExportModal';
import SearchableSelect from '../components/SearchableSelect';

export default function Timetable() {
  const [timetable, setTimetable] = useState<any[]>([]);
  const [semesters, setSemesters] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [roomsList, setRoomsList] = useState<any[]>([]);

  const [targetProgramId, setTargetProgramId] = useState<string>('');
  const [targetSemesterId, setTargetSemesterId] = useState<string>('');
  const [targetSectionId, setTargetSectionId] = useState<string>('');
  
  // Phase 2 View Selector Tabs
  const [activeViewMode, setActiveViewMode] = useState<'Section' | 'Faculty' | 'Room'>('Section');
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>('');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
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
      const [sems, progs, secs, facs, rms] = await Promise.all([
        fetchApi('/academic/semesters/'),
        fetchApi('/programs/'),
        fetchApi('/academic/sections/'),
        fetchApi('/faculty/'),
        fetchApi('/rooms/')
      ]);
      setSemesters(sems);
      setPrograms(progs);
      setSections(secs);
      setFacultyList(facs);
      setRoomsList(rms);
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

  // Filter timetable based on active View Tab (Section / Faculty / Room) or User Role
  const filteredTimetable = timetable.filter(entry => {
    if (role === 'Faculty') return entry.faculty_id === contextId || entry.faculty === contextName;
    if (role === 'Student') return entry.section_id === contextId;

    if (activeViewMode === 'Section') {
      if (targetSemesterId && entry.semester_id !== targetSemesterId) return false;
      if (targetSectionId && entry.section_id !== targetSectionId && entry.section !== targetSectionId) return false;
      return true;
    }

    if (activeViewMode === 'Faculty') {
      if (!selectedFacultyId) return true;
      return entry.faculty_id === selectedFacultyId || entry.faculty === selectedFacultyId;
    }

    if (activeViewMode === 'Room') {
      if (!selectedRoomId) return true;
      return entry.room_id === selectedRoomId || entry.room === selectedRoomId;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-[1.5rem] p-6 sm:p-8 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/10 to-transparent rounded-full opacity-60 -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
        </div>

        <div className="relative z-10 flex items-center gap-6">
          <div className="w-16 h-16 rounded-[1.25rem] bg-[#0a192f] text-white flex items-center justify-center shadow-lg shrink-0">
            <CalendarDays className="w-8 h-8 stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-outline">Smart Scheduler</span>
              <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-extrabold uppercase tracking-wider">v2.0 Phase 2</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Timetable Master</h1>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-3 w-full xl:w-auto justify-end">
          <button 
            onClick={() => setIsExportModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-outline-variant/20 rounded-xl text-xs font-bold text-gray-900 hover:bg-surface-container-lowest transition-all shadow-sm"
          >
            <Download className="w-4 h-4 text-primary" /> Print PDF & iCal Export
          </button>

          {role === 'Admin' && (
            <button 
              onClick={handleGenerate}
              disabled={isGenerating}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#0a192f] text-white rounded-xl text-xs font-bold hover:bg-[#112a4f] transition-all shadow-md disabled:opacity-50 whitespace-nowrap"
            >
              <Play className={`w-4 h-4 ${isGenerating ? 'animate-pulse' : ''}`} /> 
              {isGenerating ? 'Generating...' : 'Generate AI Timetable'}
            </button>
          )}
        </div>
      </div>

      {/* Control Bar & View Mode Tabs */}
      {role === 'Admin' && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-outline-variant/10 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
          {/* Segmented View Mode Tabs */}
          <div className="flex items-center gap-1.5 bg-surface-container-lowest p-1.5 rounded-xl border border-outline-variant/15 shrink-0">
            <button
              onClick={() => setActiveViewMode('Section')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeViewMode === 'Section' ? 'bg-primary text-white shadow-sm' : 'text-gray-600 hover:bg-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Section View
            </button>

            <button
              onClick={() => setActiveViewMode('Faculty')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeViewMode === 'Faculty' ? 'bg-primary text-white shadow-sm' : 'text-gray-600 hover:bg-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" /> Faculty Schedule
            </button>

            <button
              onClick={() => setActiveViewMode('Room')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeViewMode === 'Room' ? 'bg-primary text-white shadow-sm' : 'text-gray-600 hover:bg-white'
              }`}
            >
              <DoorOpen className="w-3.5 h-3.5" /> Room Master
            </button>
          </div>

          {/* Dynamic Filters depending on Active Tab */}
          <div className="flex flex-wrap items-center gap-3">
            {activeViewMode === 'Section' && (
              <>
                <div className="w-full sm:w-44">
                  <SearchableSelect 
                    value={targetProgramId}
                    onChange={(val) => {
                      setTargetProgramId(val);
                      setTargetSemesterId('');
                      setTargetSectionId('');
                    }}
                    options={[
                      { value: '', label: 'All Programs' },
                      ...programs.map(p => ({ value: p.id, label: p.name }))
                    ]}
                    placeholder="All Programs"
                  />
                </div>

                <div className="w-full sm:w-40">
                  <SearchableSelect 
                    value={targetSemesterId}
                    onChange={(val) => {
                      setTargetSemesterId(val);
                      setTargetSectionId('');
                    }}
                    disabled={!targetProgramId}
                    options={[
                      { value: '', label: 'All Semesters' },
                      ...semesters.filter(s => s.program_id === targetProgramId).map(s => ({ value: s.id, label: `Sem ${s.semester_number}` }))
                    ]}
                    placeholder="All Semesters"
                  />
                </div>

                <div className="w-full sm:w-44">
                  <SearchableSelect 
                    value={targetSectionId}
                    onChange={(val) => setTargetSectionId(val)}
                    disabled={!targetSemesterId}
                    options={[
                      { value: '', label: 'All Sections' },
                      ...sections.filter(s => s.semester_id === targetSemesterId).map(s => ({ value: s.id, label: s.name }))
                    ]}
                    placeholder="All Sections"
                  />
                </div>
              </>
            )}

            {activeViewMode === 'Faculty' && (
              <div className="w-full sm:w-64">
                <SearchableSelect
                  value={selectedFacultyId}
                  onChange={(val) => setSelectedFacultyId(val)}
                  options={[
                    { value: '', label: 'All Faculty Members' },
                    ...facultyList.map(f => ({ value: f.id, label: `${f.first_name} ${f.last_name}` }))
                  ]}
                  placeholder="Select Faculty"
                />
              </div>
            )}

            {activeViewMode === 'Room' && (
              <div className="w-full sm:w-64">
                <SearchableSelect
                  value={selectedRoomId}
                  onChange={(val) => setSelectedRoomId(val)}
                  options={[
                    { value: '', label: 'All Campus Rooms' },
                    ...roomsList.map(r => ({ value: r.id, label: `Room ${r.room_number} (${r.type})` }))
                  ]}
                  placeholder="Select Room"
                />
              </div>
            )}
          </div>
        </div>
      )}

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
      {role === 'Admin' && activeViewMode === 'Section' && !targetSectionId ? (
        <div className="bg-white rounded-[2rem] p-12 shadow-sm border border-outline-variant/10 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-500 mb-4 shadow-inner">
            <CalendarDays className="w-8 h-8 stroke-[1.5]" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Select a Section to View Schedule</h3>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            Select a Program, Semester, and Section above to inspect its conflict-free schedule, or switch to Faculty/Room View tabs.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-[2rem] p-1 shadow-sm border border-outline-variant/10 overflow-hidden">
          <div className="overflow-x-auto rounded-[1.75rem]">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#f8f9fa] border-b border-outline-variant/10">
                <tr>
                  <th className="px-6 py-4 font-extrabold text-[11px] text-outline uppercase tracking-widest text-center w-28 border-r border-outline-variant/10">
                    DAYS
                  </th>
                  {times.map((time, idx) => (
                    <th key={idx} className={`px-4 py-4 font-extrabold text-[11px] uppercase tracking-widest text-center min-w-[190px] border-r border-outline-variant/10 last:border-r-0 ${time.type === 'break' ? 'min-w-[110px] text-outline/50' : 'text-gray-900'}`}>
                      {time.start} - {time.end}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {days.map(day => (
                  <tr key={day} className="hover:bg-surface-container-lowest/30 transition-colors">
                    <td className="px-6 py-6 font-black text-gray-900 text-xs border-r border-outline-variant/10 text-center uppercase tracking-widest bg-white">
                      {day.substring(0, 3)}
                    </td>
                    
                    {times.map((time, idx) => {
                      if (time.type === 'break') {
                        return (
                          <td key={`${day}-${time.start}`} className="px-2 py-3 text-center bg-slate-50 border-r border-outline-variant/10 align-middle">
                            <span className="inline-block px-2.5 py-1 bg-white rounded-lg text-[9px] font-extrabold tracking-wider text-outline uppercase border border-outline-variant/10 shadow-sm">{time.label}</span>
                          </td>
                        );
                      }

                      const slotEntries = filteredTimetable.filter(e => 
                        e.day_of_week === day && e.start_time.startsWith(time.start)
                      );

                      return (
                        <td key={`${day}-${time.start}`} className="px-2.5 py-3 border-r border-outline-variant/10 last:border-r-0 align-top bg-white">
                          {slotEntries.length > 0 ? (
                            <div className="space-y-2">
                              {slotEntries.map((entry) => {
                                const isLab = entry.is_lab || (entry.subject_type && entry.subject_type.toLowerCase().includes('lab')) || (entry.room_type && entry.room_type.toLowerCase().includes('lab'));

                                return (
                                  <div 
                                    key={entry.id} 
                                    className={`p-3.5 rounded-2xl border shadow-sm relative overflow-hidden transition-all hover:shadow-md ${
                                      isLab 
                                        ? 'bg-purple-50/70 border-purple-200/80' 
                                        : 'bg-indigo-50/60 border-indigo-200/70'
                                    }`}
                                  >
                                    {isLab && (
                                      <div className="flex items-center gap-1 mb-1.5">
                                        <span className="px-2 py-0.5 rounded-full bg-purple-600 text-white text-[9px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1">
                                          <Sparkles className="w-2.5 h-2.5" /> LAB 2H
                                        </span>
                                      </div>
                                    )}

                                    <p className={`font-extrabold text-xs mb-1.5 line-clamp-2 ${isLab ? 'text-purple-950' : 'text-indigo-950'}`}>
                                      {entry.subject || entry.subject_code}
                                    </p>

                                    <div className="space-y-1 text-[10px] font-bold">
                                      {activeViewMode !== 'Faculty' && entry.faculty && (
                                        <p className="text-gray-700 truncate flex items-center gap-1">
                                          <span className="w-1 h-1 rounded-full bg-gray-400"></span> {entry.faculty}
                                        </p>
                                      )}
                                      {activeViewMode !== 'Section' && entry.section && (
                                        <p className="text-gray-700 truncate flex items-center gap-1">
                                          <span className="w-1 h-1 rounded-full bg-gray-400"></span> {entry.section}
                                        </p>
                                      )}
                                      <p className={`inline-flex items-center px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider ${
                                        isLab ? 'bg-purple-200/60 text-purple-900' : 'bg-indigo-200/60 text-indigo-900'
                                      }`}>
                                        Room {entry.room}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="h-full min-h-[100px] flex items-center justify-center">
                              <span className="text-[9px] font-bold uppercase tracking-widest text-outline/30">Free</span>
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

      {/* Export Modal Component */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        sections={sections}
        facultyList={facultyList}
        roomsList={roomsList}
        timetableData={timetable}
        programs={programs}
        semesters={semesters}
      />
    </div>
  );
}
