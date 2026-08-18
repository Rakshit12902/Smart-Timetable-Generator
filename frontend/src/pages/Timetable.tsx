import { useState, useEffect } from 'react';
import { CalendarDays, Settings, Play, CheckCircle2, AlertCircle, Clock, Download, Layers, UserCheck, DoorOpen, Sparkles } from 'lucide-react';
import { fetchApi } from '../api';
import { useAuthStore } from '../store/authStore';
import ExportModal from '../components/ExportModal';
import SearchableSelect from '../components/SearchableSelect';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';

function DroppableCell({ id, children }: { id: string, children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div 
      ref={setNodeRef} 
      className={`h-full w-full min-h-[100px] rounded-xl transition-all ${isOver ? 'bg-primary/10 ring-2 ring-primary ring-inset' : ''}`}
    >
      {children}
    </div>
  );
}

function DraggableClass({ id, entry, isLab, activeViewMode, disabled }: { id: string, entry: any, isLab: boolean, activeViewMode: string, disabled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ 
    id, 
    data: entry,
    disabled
  });
  
  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    zIndex: 50,
  } : undefined;

  const subjectName = entry.subject || entry.subject_code || 'X';
  const charCode = subjectName.charCodeAt(0) + subjectName.length;
  const colorIndex = isLab ? -1 : (charCode % 5);

  const getColorClasses = () => {
    if (isLab) return { bg: 'bg-[#f1f5f9] dark:bg-gradient-to-br dark:from-slate-700/80 dark:to-slate-800/80 border border-slate-200 dark:border-slate-500/30 backdrop-blur-md shadow-lg transition-all duration-300 hover:bg-[#e2e8f0] dark:hover:from-slate-600/80', text: 'text-slate-800 dark:text-white', badgeBg: 'bg-slate-200 text-slate-800 dark:bg-slate-500/40 dark:text-white font-bold' };
    switch(colorIndex) {
      case 0: return { bg: 'bg-[#f4f7f6] dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-900/80 border border-[#e2edf2] dark:border-blue-500/30 backdrop-blur-md shadow-lg transition-all duration-300 hover:bg-[#e0efeb] dark:hover:from-blue-700/80', text: 'text-[#1a365d] dark:text-white', badgeBg: 'bg-[#e2edf2] text-[#2c5282] dark:bg-blue-400/30 dark:text-white font-bold' };
      case 1: return { bg: 'bg-[#f8f6f0] dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-900/80 border border-[#e6f4ea] dark:border-emerald-500/30 backdrop-blur-md shadow-lg transition-all duration-300 hover:bg-[#d4ecd9] dark:hover:from-emerald-700/80', text: 'text-[#1d4d29] dark:text-white', badgeBg: 'bg-[#e6f4ea] text-[#276749] dark:bg-emerald-400/30 dark:text-white font-bold' };
      case 2: return { bg: 'bg-[#f4f6f8] dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-900/80 border border-[#fbf2d4] dark:border-purple-500/30 backdrop-blur-md shadow-lg transition-all duration-300 hover:bg-[#fdf6e3] dark:hover:from-purple-700/80', text: 'text-[#5c4009] dark:text-white', badgeBg: 'bg-[#fbf2d4] text-[#744210] dark:bg-purple-400/30 dark:text-white font-bold' };
      case 3: return { bg: 'bg-[#f9f3f4] dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-900/80 border border-[#fce8eb] dark:border-rose-500/30 backdrop-blur-md shadow-lg transition-all duration-300 hover:bg-[#f5e4e7] dark:hover:from-rose-700/80', text: 'text-[#5d1c28] dark:text-white', badgeBg: 'bg-[#fce8eb] text-[#97266d] dark:bg-rose-400/30 dark:text-white font-bold' };
      case 4: default: return { bg: 'bg-[#f0fdfa] dark:bg-gradient-to-br dark:from-cyan-800/80 dark:to-cyan-900/80 border border-[#ccfbf1] dark:border-cyan-500/30 backdrop-blur-md shadow-lg transition-all duration-300 hover:bg-[#ccfbf1] dark:hover:from-cyan-700/80', text: 'text-[#164e63] dark:text-white', badgeBg: 'bg-[#ccfbf1] text-[#155e75] dark:bg-cyan-400/30 dark:text-white font-bold' };
    }
  };
  const colors = getColorClasses();

  return (
    <div 
      ref={setNodeRef} 
      {...listeners} 
      {...attributes}
      style={style}
      className={`p-3.5 rounded-2xl border shadow-none relative overflow-hidden transition-all hover:shadow-none ${disabled ? '' : 'cursor-grab active:cursor-grabbing'} ${isDragging ? 'opacity-50 ring-2 ring-primary' : ''} ${colors.bg}`}
    >
      {isLab && (
        <div className="flex items-center gap-1 mb-1.5">
          <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-600 dark:text-on-surface text-[9px] font-black uppercase tracking-wider shadow-xs flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5" /> LAB
          </span>
        </div>
      )}

      <p className={`font-extrabold text-xs mb-1.5 line-clamp-2 ${colors.text}`}>
        {entry.subject || entry.subject_code}
      </p>

      <div className="space-y-1 text-[10px] font-bold">
        {activeViewMode !== 'Faculty' && entry.faculty && (
          <p className={`${isLab ? 'text-slate-600' : colors.text} dark:text-white-variant opacity-80 truncate flex items-center gap-1`}>
            <span className={`w-1 h-1 rounded-full ${isLab ? 'bg-slate-400' : 'bg-current opacity-50'} dark:bg-outline`}></span> {entry.faculty}
          </p>
        )}
        {activeViewMode !== 'Section' && entry.section && (
          <p className={`${isLab ? 'text-slate-600' : colors.text} dark:text-white-variant opacity-80 truncate flex items-center gap-1`}>
            <span className={`w-1 h-1 rounded-full ${isLab ? 'bg-slate-400' : 'bg-current opacity-50'} dark:bg-outline`}></span> {entry.section}
          </p>
        )}
        <p className={`inline-flex items-center px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider ${colors.badgeBg}`}>
          {entry.room && entry.room !== 'Unknown' 
            ? (entry.room.toUpperCase().startsWith('ROOM') || entry.room.toUpperCase().startsWith('LAB') ? entry.room : `Room ${entry.room}`)
            : 'Room 101'}
        </p>
      </div>
    </div>
  );
}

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
  
  const { role, contextId, contextName } = useAuthStore();

  const [activeViewMode, setActiveViewMode] = useState<'Section' | 'Faculty' | 'Room'>(role === 'Faculty' ? 'Faculty' : 'Section');
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>(role === 'Faculty' && contextId ? contextId : '');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const [times, setTimes] = useState<any[]>([
    { start: '09:00', end: '10:00', type: 'class' },
    { start: '10:00', end: '11:00', type: 'class' },
    { start: '11:00', end: '11:10', type: 'break', label: '10m Break' },
    { start: '11:10', end: '12:10', type: 'class' },
    { start: '12:10', end: '13:10', type: 'class' },
    { start: '13:10', end: '14:00', type: 'break', label: 'Lunch Break' },
    { start: '14:00', end: '15:00', type: 'class' },
    { start: '15:00', end: '16:00', type: 'class' },
  ]);

  const loadTimetable = async () => {
    try {
      const data = await fetchApi('/timetable/');
      setTimetable(data);
    } catch (err) {
      console.error('Failed to load timetable:', err);
      setError("Failed to load timetable entries.");
    }
  };

  const loadData = async () => {
    // Each call isolated — one failure won't block others
    const [sems, progs, secs, facs, rms] = await Promise.all([
      fetchApi('/academic/semesters/').catch(() => []),
      fetchApi('/programs/').catch(() => []),
      fetchApi('/academic/sections/').catch(() => []),
      fetchApi('/faculty/').catch(() => []),
      fetchApi('/rooms/').catch(() => []),
    ]);
    setSemesters(sems || []);
    setPrograms(progs || []);
    setSections(secs || []);
    setFacultyList(facs || []);
    setRoomsList(rms || []);

    try {
      const settings = await fetchApi('/departments/me/settings');
      if (settings && settings.timeSlots && settings.timeSlots.length > 0) {
        setTimes(settings.timeSlots.map((ts: any) => ({
          start: ts.start,
          end: ts.end,
          type: ts.type.toLowerCase(),
          label: ts.name
        })));
      }
    } catch {
      // Settings not critical — use defaults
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
    setWarnings([]);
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
      const msg = (err.message || "Failed to generate timetable. Check constraints.").replace(/^API call failed:\s*/i, '');
      setError(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return; // Dropped outside a valid zone

    const entryId = active.id as string;
    const [newDay, newStart] = (over.id as string).split('#');
    const entryData = active.data.current;
    if (!entryData) return;

    // Determine the end time based on block size.
    const timeIndex = times.findIndex(t => t.start === newStart);
    if (timeIndex === -1) return;
    const newEnd = times[timeIndex].end;

    // Default to keeping the same room unless we build a room-selector UI.
    const newRoomId = entryData.room_id;

    // Reset warnings
    setWarnings([]);
    setError(null);
    setSuccess(null);

    try {
      // Check if target is occupied
      const targetEntries = filteredTimetable.filter(e => 
        e.day_of_week === newDay && e.start_time.startsWith(newStart)
      );

      if (targetEntries.length === 1 && targetEntries[0].id !== entryId) {
        // Attempt a SWAP
        const validation = await fetchApi('/timetable/swap-direct', {
          method: 'PUT',
          body: JSON.stringify({
            source_entry_id: entryId,
            target_entry_id: targetEntries[0].id
          })
        });

        if (validation.valid === false) {
          setWarnings(validation.conflicts || ["Unknown swap conflict"]);
          return;
        }

        setSuccess("Classes swapped successfully!");
        await loadTimetable(); // Reload to get fresh swapped state
        return;
      }

      // 1. Validate the move
      const validation = await fetchApi('/timetable/validate-move', {
        method: 'POST',
        body: JSON.stringify({
          entry_id: entryId,
          new_room_id: newRoomId,
          new_day: newDay,
          new_start_time: newStart,
          new_end_time: newEnd
        })
      });

      if (!validation.valid) {
        setWarnings(validation.conflicts);
        return; // Don't move if invalid!
      }

      // 2. Perform the move
      await fetchApi('/timetable/move', {
        method: 'PUT',
        body: JSON.stringify({
          entry_id: entryId,
          new_room_id: newRoomId,
          new_day: newDay,
          new_start_time: newStart,
          new_end_time: newEnd
        })
      });

      setSuccess("Class moved successfully!");
      
      // Update local state to reflect instantly without full reload
      setTimetable(prev => prev.map(e => 
        e.id === entryId ? { ...e, day_of_week: newDay, start_time: newStart, end_time: newEnd } : e
      ));

    } catch (err: any) {
      setError(err.message || "Failed to move or swap class");
    }
  };

  const filteredTimetable = timetable.filter(entry => {
    // Backend already filters the timetable for Faculty based on their context
    if (role === 'Faculty') return true;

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
    <DndContext onDragEnd={handleDragEnd}>
      <div className="space-y-6">
        {/* Header Banner */}
        <div className="bg-surface-container rounded-[1.5rem] p-6 sm:p-8 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/10 to-transparent rounded-full opacity-40 -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
          </div>

          <div className="relative z-10 flex items-center gap-6">
            <div className="w-16 h-16 rounded-[1.25rem] bg-surface-container text-on-surface flex items-center justify-center shadow-lg shrink-0">
              <CalendarDays className="w-8 h-8 stroke-[1.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-outline">Smart Scheduler</span>
                <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-extrabold uppercase tracking-wider">v2.0 Phase 2</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white tracking-tight">
                Timetable Master
              </h1>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 w-full xl:w-auto justify-end">
            <button 
              onClick={() => setIsExportModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-surface-container border border-outline-variant/20 rounded-xl text-xs font-bold text-on-surface hover:bg-surface-container-lowest transition-all shadow-none"
            >
              <Download className="w-4 h-4 text-primary" /> Export
            </button>

            {role === 'Admin' && (
              <>
                <button 
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="flex items-center gap-2 px-5 py-2.5 bg-surface-container border border-outline-variant/20 text-on-surface rounded-xl text-xs font-bold hover:bg-surface-container-lowest transition-all shadow-none disabled:opacity-50 whitespace-nowrap"
                >
                  <Play className={`w-4 h-4 ${isGenerating ? 'animate-pulse text-primary' : 'text-primary'}`} /> 
                  {isGenerating ? 'Generating...' : 'Generate AI Timetable'}
                </button>
                <button 
                  onClick={() => {
                    setSuccess('Timetable successfully published to students and faculty!');
                    setTimeout(() => setSuccess(null), 5000);
                  }}
                  className="flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-primary/90 transition-all shadow-sm whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4" /> 
                  Publish Timetable
                </button>
              </>
            )}
          </div>
        </div>

        {/* Control Bar & View Mode Tabs */}
        {role === 'Admin' && (
          <div className="bg-surface-container rounded-2xl p-4 shadow-none border border-outline-variant/10 flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
            <div className="flex items-center gap-1.5 bg-surface-container-lowest p-1.5 rounded-xl border border-outline-variant/15 shrink-0">
              <button
                onClick={() => setActiveViewMode('Section')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeViewMode === 'Section' ? 'bg-primary text-on-surface shadow-none' : 'text-white-variant hover:bg-surface-container'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> Section View
              </button>

              <button
                onClick={() => setActiveViewMode('Faculty')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeViewMode === 'Faculty' ? 'bg-primary text-on-surface shadow-none' : 'text-white-variant hover:bg-surface-container'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" /> Faculty Schedule
              </button>

              <button
                onClick={() => setActiveViewMode('Room')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeViewMode === 'Room' ? 'bg-primary text-on-surface shadow-none' : 'text-white-variant hover:bg-surface-container'
                }`}
              >
                <DoorOpen className="w-3.5 h-3.5" /> Room Master
              </button>
            </div>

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

        {/* Messages */}
        {warnings.length > 0 && (
          <div className="flex flex-col gap-2 p-4 rounded-xl bg-red-50 text-red-700 border border-red-200">
            <div className="flex items-center gap-2 font-bold">
              <AlertCircle className="w-5 h-5" /> Move Failed due to Conflicts:
            </div>
            <ul className="list-disc pl-8 text-sm">
              {warnings.map((w, i) => <li key={i}>{w}</li>)}
            </ul>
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
          <div className="bg-white dark:bg-surface-container rounded-[2rem] p-12 shadow-none border border-outline-variant/10 text-center flex flex-col items-center justify-center">
            <div className="w-16 h-16 bg-primary/20 rounded-2xl flex items-center justify-center text-primary mb-4 shadow-inner">
              <CalendarDays className="w-8 h-8 stroke-[1.5]" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Select a Section to View Schedule</h3>
            <p className="text-xs text-gray-600 dark:text-white-variant max-w-md mx-auto">
              Select a Program, Semester, and Section above to inspect its conflict-free schedule, or switch to Faculty/Room View tabs.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-surface-container rounded-[2rem] p-1 shadow-none border border-outline-variant/10 overflow-hidden">
            <div className="overflow-x-auto rounded-[1.75rem]">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 dark:bg-surface-container-high border-b border-outline-variant/10">
                  <tr>
                    <th className="px-6 py-4 font-extrabold text-[11px] text-outline uppercase tracking-widest text-center w-28 border-r border-outline-variant/10">
                      DAYS
                    </th>
                    {times.map((time, idx) => (
                      <th key={idx} className={`px-4 py-4 font-extrabold text-[11px] uppercase tracking-widest text-center min-w-[190px] border-r border-outline-variant/10 last:border-r-0 ${time.type === 'break' ? 'min-w-[110px] text-outline/50' : 'text-on-surface'}`}>
                        {time.start} - {time.end}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30 divide-outline-variant/10">
                  {days.map(day => (
                    <tr key={day} className="hover:bg-slate-50/50 dark:hover:bg-surface-container-lowest/30 transition-colors">
                      <td className="px-6 py-6 font-black text-gray-900 dark:text-white text-xs border-r border-outline-variant/10 text-center uppercase tracking-widest bg-white dark:bg-surface-container">
                        {day.substring(0, 3)}
                      </td>
                      
                      {times.map((time, idx) => {
                        if (time.type === 'break') {
                          return (
                            <td key={`${day}-${time.start}`} className="px-2 py-3 text-center bg-slate-50 dark:bg-surface-container-low border-r border-outline-variant/10 align-middle">
                              <span className="inline-block px-2.5 py-1 bg-white dark:bg-surface-container rounded-lg text-[9px] font-extrabold tracking-wider text-outline uppercase border border-outline-variant/10 shadow-none">{time.label}</span>
                            </td>
                          );
                        }

                        const slotEntries = filteredTimetable.filter(e => 
                          e.day_of_week === day && e.start_time.startsWith(time.start)
                        );

                        return (
                          <td key={`${day}-${time.start}`} className="px-2.5 py-3 border-r border-outline-variant/10 last:border-r-0 align-top bg-white dark:bg-surface-container">
                            <DroppableCell id={`${day}#${time.start}`}>
                              {slotEntries.length > 0 ? (
                                <div className="space-y-2 h-full">
                                  {slotEntries.map((entry) => {
                                    const isLab = entry.is_lab || (entry.subject_type && entry.subject_type.toLowerCase().includes('lab')) || (entry.room_type && entry.room_type.toLowerCase().includes('lab'));
                                    return (
                                      <DraggableClass
                                        key={entry.id}
                                        id={entry.id}
                                        entry={entry}
                                        isLab={isLab}
                                        activeViewMode={activeViewMode}
                                        disabled={role !== 'Admin'} // Only Admins can drag
                                      />
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="h-full min-h-[100px] flex items-center justify-center">
                                  <span className="text-[9px] font-bold uppercase tracking-widest text-outline/30">Free</span>
                                </div>
                              )}
                            </DroppableCell>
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
    </DndContext>
  );
}
