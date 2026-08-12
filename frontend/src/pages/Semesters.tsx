import { Calendar, Users, Search, Plus, Trash2, ArrowRight, GraduationCap, Clock, Layers, BookOpen, Edit2, CheckCircle2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import Modal from '../components/Modal';
import SearchableSelect from '../components/SearchableSelect';
import { fetchApi, DEFAULT_INSTITUTION_ID } from '../api';

export default function Semesters() {
  const [semesters, setSemesters] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  
  const [isSemesterModalOpen, setIsSemesterModalOpen] = useState(false);
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [expandedProgramId, setExpandedProgramId] = useState<string | null>(null);
  
  const [newProgramId, setNewProgramId] = useState('');
  const [newSemesterNumber, setNewSemesterNumber] = useState('1');
  const [newSemesterType, setNewSemesterType] = useState('Odd');
  
  const [newSectionName, setNewSectionName] = useState('Section A');
  const [newSectionStrength, setNewSectionStrength] = useState('60');
  const [newSectionSemId, setNewSectionSemId] = useState('');
  const [newSectionHomeRoomId, setNewSectionHomeRoomId] = useState('');
  const [newSectionHomeLabRoomId, setNewSectionHomeLabRoomId] = useState('');
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [sems, secs, progs, rms] = await Promise.all([
        fetchApi('/academic/semesters/'),
        fetchApi('/academic/sections/'),
        fetchApi('/programs/'),
        fetchApi('/rooms/')
      ]);
      setSemesters(sems);
      setSections(secs);
      setPrograms(progs);
      setRooms(rms);
      if (progs.length > 0) setNewProgramId(progs[0].id);
      if (sems.length > 0) setNewSectionSemId(sems[0].id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/academic/semesters/', {
        method: 'POST',
        body: JSON.stringify({
          institution_id: DEFAULT_INSTITUTION_ID,
          program_id: newProgramId,
          semester_number: parseInt(newSemesterNumber),
          type: newSemesterType
        })
      });
      setIsSemesterModalOpen(false);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const body: any = {
          institution_id: DEFAULT_INSTITUTION_ID,
          semester_id: newSectionSemId,
          name: newSectionName,
          student_strength: parseInt(newSectionStrength)
      };
      if (newSectionHomeRoomId) body.home_room_id = newSectionHomeRoomId;
      if (newSectionHomeLabRoomId) body.home_lab_room_id = newSectionHomeLabRoomId;
      
      await fetchApi('/academic/sections/', {
        method: 'POST',
        body: JSON.stringify(body)
      });
      setIsSectionModalOpen(false);
      
      // Reset state
      setNewSectionName('Section ' + String.fromCharCode(65 + sections.length % 26));
      setNewSectionHomeRoomId('');
      setNewSectionHomeLabRoomId('');
      
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteSemester = async (id: string) => {
    if (!confirm("Are you sure?")) return;
    try { await fetchApi(`/academic/semesters/${id}`, { method: 'DELETE' }); loadData(); } catch(e){}
  };
  
  const deleteSection = async (id: string) => {
    if (!confirm("Are you sure?")) return;
    try { await fetchApi(`/academic/sections/${id}`, { method: 'DELETE' }); loadData(); } catch(e){}
  };

  const groupedPrograms = programs.map(prog => {
    const progSemesters = semesters.filter(s => s.program_id === prog.id);
    const sectionsCount = progSemesters.reduce((acc, sem) => acc + sections.filter((s: any) => s.semester_id === sem.id).length, 0);
    return {
      program: prog,
      semesters: progSemesters,
      sectionsCount
    };
  }).filter(group => group.semesters.length > 0 || programs.length > 0);

  return (
    <div className="space-y-8">
      {!expandedProgramId ? (
        <>
          <div className="flex justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-on-background tracking-tight">Semesters & Sections</h1>
              <p className="text-sm text-on-surface-variant mt-1">Manage academic terms and student batches.</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setIsSemesterModalOpen(true)} className="flex items-center gap-2 bg-surface-container text-on-surface-variant px-4 py-2 rounded-xl text-sm font-medium hover:bg-surface-container-high shadow-none transition-all active:scale-95 border border-outline-variant/30">
                <Plus className="w-4 h-4" /> Add Sem
              </button>
              <button onClick={() => setIsSectionModalOpen(true)} className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-xl text-sm font-medium hover:bg-primary-fixed-variant shadow-none transition-all active:scale-95">
                <Plus className="w-4 h-4" /> Add Section
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-6">
            {loading ? (
              <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
                Loading programs...
              </div>
            ) : groupedPrograms.length === 0 ? (
              <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
                No programs found.
              </div>
            ) : (
              groupedPrograms.map((group, index) => {
                const styles = [
                  { bg: 'bg-[#f4f7f6] dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', badgeBg: 'bg-[#e2f0e9] dark:bg-blue-400/20', badgeText: 'text-[#3d7a5d] dark:text-blue-200', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconColor: 'text-[#458b6e] dark:text-blue-200' },
                  { bg: 'bg-[#f8f6f0] dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', badgeBg: 'bg-[#f0e8d5] dark:bg-emerald-400/20', badgeText: 'text-[#8b6f38] dark:text-emerald-200', blob: 'from-[#f5eedc] dark:from-emerald-400/15', iconColor: 'text-[#a68645] dark:text-emerald-200' },
                  { bg: 'bg-[#f4f6f8] dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', badgeBg: 'bg-[#e0eaf3] dark:bg-purple-400/20', badgeText: 'text-[#3d5a80] dark:text-purple-200', blob: 'from-[#e4ecf4] dark:from-purple-400/15', iconColor: 'text-[#4b6d99] dark:text-purple-200' },
                  { bg: 'bg-[#f9f3f4] dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', badgeBg: 'bg-[#f3dfe2] dark:bg-rose-400/20', badgeText: 'text-[#8b404d] dark:text-rose-200', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconColor: 'text-[#a84d5d] dark:text-rose-200' },
                ];
                const style = styles[index % styles.length];

                return (
                  <div 
                    key={group.program.id} 
                    className={`relative overflow-hidden rounded-[2rem] transition-all duration-500 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 ${style.bg} hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)]`}
                  >
                    <div className={`absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-3xl pointer-events-none`}></div>
                    
                    <div className="relative p-8 sm:p-10 z-10 flex flex-col h-full">
                      <div className="flex justify-between items-start">
                        <div className="max-w-[65%]">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${style.badgeBg} ${style.badgeText}`}>
                            {group.semesters.length} {group.semesters.length === 1 ? 'Semester' : 'Semesters'}
                          </span>
                          
                          <h3 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mt-5 mb-4 tracking-tight leading-tight">
                            {group.program.name}
                          </h3>
                          
                          <div className="flex gap-4 text-sm text-on-surface-variant font-medium mb-8">
                            <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> {group.semesters.length} Sems</span>
                            <span className="flex items-center gap-1.5"><Users className="w-4 h-4" /> {group.sectionsCount} Sections</span>
                          </div>
                        </div>
                        
                        <div className={`hidden sm:flex absolute right-10 top-10 w-28 h-28 rounded-[1.5rem] bg-white dark:bg-surface-container shadow-[0_15px_35px_rgb(0,0,0,0.1)] items-center justify-center ${style.iconColor} ring-1 ring-black/5 transform rotate-3 hover:rotate-6 transition-transform duration-300`}>
                          <GraduationCap className="w-12 h-12 stroke-[1.5]" />
                        </div>
                      </div>
                      
                      <div className="mt-auto pt-4">
                        <button 
                          onClick={() => setExpandedProgramId(group.program.id)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-black/5 hover:bg-black/10 text-on-surface text-sm font-bold transition-all group"
                        >
                          Explore Batches 
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 mt-6">
          <button 
            onClick={() => setExpandedProgramId(null)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-medium text-sm transition-colors"
          >
            <ArrowRight className="w-4 h-4 rotate-180" /> Back to Programs
          </button>
          
          {(() => {
            const group = groupedPrograms.find(g => g.program.id === expandedProgramId);
            if (!group) return null;
            return (
              <div className="space-y-8">
                <div className="bg-surface-container rounded-[1.5rem] p-6 sm:p-8 flex items-center gap-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/10 to-transparent rounded-full opacity-40 -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
                  
                  <div className="relative">
                    <div className="w-20 h-20 rounded-[1.25rem] bg-surface-container text-on-surface flex items-center justify-center shadow-lg">
                      <Layers className="w-10 h-10 stroke-[1.5]" />
                    </div>
                    <div className="absolute -bottom-2 -right-2 bg-surface-container rounded-full p-0.5">
                      <CheckCircle2 className="w-6 h-6 text-green-500 fill-green-100" />
                    </div>
                  </div>
                  
                  <div className="flex flex-col relative z-10">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-outline mb-1">
                      Program Semesters
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
                      {group.program.name}
                    </h2>
                    <div className="flex items-center gap-2 mt-2 text-sm font-medium text-on-surface-variant">
                      <Calendar className="w-4 h-4" /> {group.semesters.length} {group.semesters.length === 1 ? 'semester' : 'semesters'} configured
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {group.semesters.sort((a: any, b: any) => a.semester_number - b.semester_number).map((sem: any, index: number) => {
                  const semSections = sections.filter((s: any) => s.semester_id === sem.id);
                  const styles = [
                    { card: 'bg-white dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconBg: 'bg-[#89a8b2] dark:bg-blue-500/30', iconColor: 'text-[#1a365d] dark:text-white', pillBg: 'bg-[#e2edf2] dark:bg-blue-400/20', pillText: 'text-[#2c5282] dark:text-blue-200' },
                    { card: 'bg-white dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', blob: 'from-[#d4ecd9] dark:from-emerald-400/15', iconBg: 'bg-[#98c9a3] dark:bg-emerald-500/30', iconColor: 'text-[#1d4d29] dark:text-white', pillBg: 'bg-[#e6f4ea] dark:bg-emerald-400/20', pillText: 'text-[#276749] dark:text-emerald-200' },
                    { card: 'bg-white dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', blob: 'from-[#fdf6e3] dark:from-purple-400/15', iconBg: 'bg-[#e0c082] dark:bg-purple-500/30', iconColor: 'text-[#5c4009] dark:text-white', pillBg: 'bg-[#fbf2d4] dark:bg-purple-400/20', pillText: 'text-[#744210] dark:text-purple-200' },
                    { card: 'bg-white dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconBg: 'bg-[#d69fa8] dark:bg-rose-500/30', iconColor: 'text-[#5d1c28] dark:text-white', pillBg: 'bg-[#fce8eb] dark:bg-rose-400/20', pillText: 'text-[#97266d] dark:text-rose-200' },
                  ];
                  const style = styles[index % styles.length];

                  return (
                    <div key={sem.id} className={`flex flex-col p-6 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)] transition-all group relative overflow-hidden ${style.card}`}>
                      <div className={`absolute top-0 right-0 w-[250px] h-[250px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-2xl pointer-events-none`}></div>
                      
                      <div className="relative z-10 flex flex-col h-full">
                        <div className="flex justify-between items-start mb-6">
                          <div className={`w-16 h-16 rounded-[1.25rem] flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconColor} shadow-inner`}>
                            <Calendar className="w-8 h-8 stroke-[1.5]" />
                          </div>
                          
                          <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-surface-container/80 backdrop-blur rounded-xl p-1 shadow-none border border-outline-variant/20">
                            <button onClick={() => deleteSemester(sem.id)} className="p-1.5 text-on-surface-variant hover:text-error rounded-lg hover:bg-error-container/50 transition-colors" title="Delete Semester">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        
                        <div className="mb-8">
                          <h4 className="text-xl font-bold text-gray-900 dark:text-white leading-tight mb-3 pr-4">Semester {sem.semester_number}</h4>
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wider ${style.pillBg} ${style.pillText}`}>
                            {sem.type}
                          </span>
                        </div>
                        
                        <div className="mt-auto">
                          <div className="bg-surface-container-lowest/50 rounded-2xl p-4 flex flex-col gap-3 border border-outline-variant/10 group-hover:bg-surface-container group-hover:shadow-none transition-all">
                            <div className="text-[10px] font-extrabold uppercase tracking-widest text-outline flex justify-between items-center">
                              Sections ({semSections.length})
                              <button onClick={() => { setNewSectionSemId(sem.id); setIsSectionModalOpen(true); }} className="text-primary hover:text-primary/80 transition-colors">
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                            
                            {semSections.length === 0 ? (
                              <div className="text-xs text-outline italic text-center py-2">
                                No sections added
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {semSections.map((sec: any) => (
                                  <div key={sec.id} className="flex items-center justify-between p-2 rounded-xl bg-surface-container-high/50 group/sec">
                                    <div className="flex items-center gap-3">
                                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${style.iconBg} ${style.iconColor} bg-opacity-30`}>
                                        {sec.name}
                                      </div>
                                      <div className="flex flex-col">
                                        <span className="text-xs font-bold text-on-surface flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-outline" /> {sec.student_strength}</span>
                                        {(sec.home_room_id || sec.home_lab_room_id) && (
                                          <div className="text-[9px] text-outline mt-0.5 flex items-center gap-2">
                                            {sec.home_room_id && <span>Th: {rooms.find(r => r.id === sec.home_room_id)?.room_number || 'Auto'}</span>}
                                            {sec.home_lab_room_id && <span>Lab: {rooms.find(r => r.id === sec.home_lab_room_id)?.room_number || 'Auto'}</span>}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                    <button onClick={() => deleteSection(sec.id)} className="p-1.5 opacity-0 group-hover/sec:opacity-100 text-on-surface-variant hover:text-error rounded-md transition-all">
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )})}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      <Modal isOpen={isSemesterModalOpen} onClose={() => setIsSemesterModalOpen(false)} title="Add Semester">
        <form onSubmit={handleCreateSemester} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Program</label>
            <SearchableSelect 
              value={newProgramId} 
              onChange={(val) => setNewProgramId(val)} 
              options={programs.map(p => ({ value: p.id, label: p.name }))}
              placeholder="Select Program"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface">Semester Number (e.g. 1, 2, 3)</label>
            <input required type="number" min="1" value={newSemesterNumber} onChange={(e) => setNewSemesterNumber(e.target.value)} className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 bg-surface-container-lowest" />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface">Type</label>
            <select value={newSemesterType} onChange={(e) => setNewSemesterType(e.target.value)} className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 bg-surface-container-lowest">
              <option value="Odd">Odd</option>
              <option value="Even">Even</option>
            </select>
          </div>
          <button type="submit" className="w-full mt-4 bg-primary text-on-primary py-2 rounded-xl">Create Semester</button>
        </form>
      </Modal>

      <Modal isOpen={isSectionModalOpen} onClose={() => setIsSectionModalOpen(false)} title="Add Section">
        <form onSubmit={handleCreateSection} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-on-surface">Semester</label>
            <select value={newSectionSemId} onChange={(e) => setNewSectionSemId(e.target.value)} className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 bg-surface-container-lowest">
              {semesters.map(s => {
                const prog = programs.find(p => p.id === s.program_id);
                return <option key={s.id} value={s.id}>{prog?.name} - Sem {s.semester_number}</option>
              })}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface">Section Name (e.g. A, B)</label>
            <input required type="text" value={newSectionName} onChange={(e) => setNewSectionName(e.target.value)} className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 bg-surface-container-lowest" />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface">Student Strength</label>
            <input required type="number" min="1" value={newSectionStrength} onChange={(e) => setNewSectionStrength(e.target.value)} className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 bg-surface-container-lowest" />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Home Room (Theory)</label>
            <SearchableSelect 
              value={newSectionHomeRoomId} 
              onChange={(val) => setNewSectionHomeRoomId(val)} 
              options={[{value: '', label: 'Auto (Solver will assign)'}, ...rooms.filter(r => r.type === 'Classroom' || !r.type.toLowerCase().includes('lab')).map(r => ({ value: r.id, label: `${r.room_number} (Cap: ${r.capacity})` }))]}
              placeholder="Auto-assign"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Home Lab Room</label>
            <SearchableSelect 
              value={newSectionHomeLabRoomId} 
              onChange={(val) => setNewSectionHomeLabRoomId(val)} 
              options={[{value: '', label: 'Auto (Solver will assign)'}, ...rooms.filter(r => r.type.toLowerCase().includes('lab')).map(r => ({ value: r.id, label: `${r.room_number} (Cap: ${r.capacity})` }))]}
              placeholder="Auto-assign"
            />
          </div>
          <button type="submit" className="w-full mt-4 bg-primary text-on-primary py-2 rounded-xl">Create Section</button>
        </form>
      </Modal>

    </div>
  );
}
