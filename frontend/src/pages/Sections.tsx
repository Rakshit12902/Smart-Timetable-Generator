import { Layers, Calendar, Search, Plus, Trash2, ArrowRight, CheckCircle2, Users, Edit2, BookOpen, FileSpreadsheet } from 'lucide-react';
import { useState, useEffect } from 'react';
import Modal from '../components/Modal';
import ExcelImportModal from '../components/ExcelImportModal';
import { fetchApi, DEFAULT_INSTITUTION_ID } from '../api';

export default function Sections() {
  const [sections, setSections] = useState<any[]>([]);
  const [semesters, setSemesters] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [expandedProgramId, setExpandedProgramId] = useState<string | null>(null);
  
  const [newSectionName, setNewSectionName] = useState('Section A');
  const [newSectionStrength, setNewSectionStrength] = useState('60');
  const [newSectionSemId, setNewSectionSemId] = useState('');
  const [newSectionHomeRoomId, setNewSectionHomeRoomId] = useState('');
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [secs, sems, progs] = await Promise.all([
        fetchApi('/academic/sections/').catch(() => []),
        fetchApi('/academic/semesters/').catch(() => []),
        fetchApi('/programs/').catch(() => [])
      ]);
      setSections(Array.isArray(secs) ? secs : []);
      setSemesters(Array.isArray(sems) ? sems : []);
      setPrograms(Array.isArray(progs) ? progs : []);
      if (Array.isArray(sems) && sems.length > 0) setNewSectionSemId(sems[0].id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const body: any = {
        semester_id: newSectionSemId,
        name: newSectionName,
        student_strength: parseInt(newSectionStrength)
      };
      if (newSectionHomeRoomId) body.home_room_id = newSectionHomeRoomId;
      
      await fetchApi('/academic/sections/', {
        method: 'POST',
        body: JSON.stringify(body)
      });
      setIsSectionModalOpen(false);
      setNewSectionName('Section ' + String.fromCharCode(65 + sections.length % 26));
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteSection = async (id: string) => {
    if (!confirm("Are you sure you want to delete this section?")) return;
    try { 
      await fetchApi(`/academic/sections/${id}`, { method: 'DELETE' }); 
      loadData(); 
    } catch(e) {
      console.error(e);
    }
  };

  const groupedPrograms = programs.map(prog => {
    const progSemesters = semesters.filter(s => s.program_id === prog.id);
    const sectionsCount = progSemesters.reduce((acc, sem) => acc + sections.filter(s => s.semester_id === sem.id).length, 0);
    return {
      program: prog,
      semesters: progSemesters,
      sectionsCount
    };
  }).filter(group => group.semesters.length > 0 || programs.length > 0);

  return (
    <div className="space-y-8 pb-10 max-w-7xl mx-auto">
      {!expandedProgramId ? (
        <>
          <div className="flex justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-on-surface tracking-tight">Sections & Batches</h1>
              <p className="text-sm text-on-surface-variant mt-1">Manage student sections and practical lab batches.</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-6">
            {loading ? (
              <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
                Loading...
              </div>
            ) : groupedPrograms.length === 0 ? (
              <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
                No programs found.
              </div>
            ) : (
              groupedPrograms.map((group, index) => {
                const styles = [
                  { card: 'bg-white dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconBg: 'bg-[#89a8b2] dark:bg-blue-500/30', iconColor: 'text-[#1a365d] dark:text-white', pillBg: 'bg-[#e2edf2] dark:bg-blue-400/20', pillText: 'text-[#2c5282] dark:text-blue-200' },
                  { card: 'bg-white dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', blob: 'from-[#d4ecd9] dark:from-emerald-400/15', iconBg: 'bg-[#98c9a3] dark:bg-emerald-500/30', iconColor: 'text-[#1d4d29] dark:text-white', pillBg: 'bg-[#e6f4ea] dark:bg-emerald-400/20', pillText: 'text-[#276749] dark:text-emerald-200' },
                  { card: 'bg-white dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', blob: 'from-[#fdf6e3] dark:from-purple-400/15', iconBg: 'bg-[#e0c082] dark:bg-purple-500/30', iconColor: 'text-[#5c4009] dark:text-white', pillBg: 'bg-[#fbf2d4] dark:bg-purple-400/20', pillText: 'text-[#744210] dark:text-purple-200' },
                  { card: 'bg-white dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconBg: 'bg-[#d69fa8] dark:bg-rose-500/30', iconColor: 'text-[#5d1c28] dark:text-white', pillBg: 'bg-[#fce8eb] dark:bg-rose-400/20', pillText: 'text-[#97266d] dark:text-rose-200' },
                ];
                const style = styles[index % styles.length];

                return (
                  <div 
                    key={group.program.id} 
                    className={`relative overflow-hidden rounded-[2rem] transition-all duration-500 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 ${style.card} hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)]`}
                  >
                    <div className={`absolute top-0 right-0 w-[250px] h-[250px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-3xl pointer-events-none`}></div>
                    
                    <div className="relative p-6 z-10 flex flex-col h-full">
                      <div className="flex justify-between items-start mb-6">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconColor} shadow-inner`}>
                          <Layers className="w-7 h-7 stroke-[1.5]" />
                        </div>
                      </div>
                      
                      <div className="mb-6">
                        <h3 className="text-xl font-bold text-on-surface tracking-tight leading-tight mb-2">
                          {group.program.name}
                        </h3>
                        {group.program.code && (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider uppercase ${style.pillBg} ${style.pillText}`}>
                            {group.program.code}
                          </span>
                        )}
                      </div>
                      
                      <div className="mt-auto">
                        <button 
                          onClick={() => setExpandedProgramId(group.program.id)}
                          className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-surface-container-lowest/50 hover:bg-surface-container group/btn transition-colors border border-outline-variant/10"
                        >
                          <span className="text-sm font-bold text-on-surface">{group.sectionsCount} Sections</span>
                          <ArrowRight className="w-4 h-4 text-outline group-hover/btn:translate-x-1 transition-transform group-hover/btn:text-on-surface" />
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
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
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
                <div className="bg-surface-container rounded-[1.5rem] p-6 sm:p-8 flex items-center justify-between gap-6 shadow-none border border-outline-variant/30 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/10 to-transparent rounded-full opacity-40 -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
                  
                  <div className="flex items-center gap-6 relative z-10">
                    <div className="relative">
                      <div className="w-20 h-20 rounded-[1.25rem] bg-surface-container-lowest text-on-surface flex items-center justify-center border border-outline-variant/30">
                        <Users className="w-10 h-10 stroke-[1.5]" />
                      </div>
                      <div className="absolute -bottom-2 -right-2 bg-surface-container rounded-full p-0.5">
                        <CheckCircle2 className="w-6 h-6 text-green-500 fill-green-100" />
                      </div>
                    </div>
                    
                    <div className="flex flex-col">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-outline mb-1">
                        Program Sections
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
                        {group.program.name}
                      </h2>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 relative z-10">
                    <button 
                      onClick={() => setIsImportModalOpen(true)}
                      className="flex items-center gap-2 bg-surface-container-high text-on-surface px-5 py-2.5 rounded-xl font-semibold hover:bg-surface-container-highest shadow-sm transition-all active:scale-95 border border-outline-variant/30"
                    >
                      <FileSpreadsheet className="w-4 h-4" /> Import Excel
                    </button>
                    <button 
                      onClick={() => setIsSectionModalOpen(true)}
                      className="flex items-center gap-2 bg-primary text-on-primary px-5 py-2.5 rounded-xl font-semibold hover:bg-primary/90 shadow-sm transition-all active:scale-95"
                    >
                      <Plus className="w-4 h-4" /> Add Section
                    </button>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {group.semesters.sort((a: any, b: any) => a.semester_number - b.semester_number).map((sem: any) => {
                  const semSections = sections.filter((s: any) => s.semester_id === sem.id);

                  return (
                    <div key={sem.id} className="bg-surface-container rounded-3xl border border-outline-variant/30 overflow-hidden">
                      <div className="p-4 bg-surface-container-low border-b border-outline-variant/30 flex justify-between items-center">
                        <h4 className="text-lg font-bold text-on-surface flex items-center gap-2">
                          <Calendar className="w-5 h-5 text-outline" /> Semester {sem.semester_number}
                        </h4>
                        <span className="px-2 py-1 bg-surface-container-lowest rounded-md text-xs font-bold text-on-surface-variant border border-outline-variant/30 uppercase tracking-wider">
                          {sem.type}
                        </span>
                      </div>
                      
                      <div className="p-4 space-y-3">
                        {semSections.length === 0 ? (
                          <div className="text-sm text-outline italic text-center py-4 bg-surface-container-lowest rounded-2xl border border-outline-variant/10">
                            No sections in this semester
                          </div>
                        ) : (
                          semSections.map((sec: any) => (
                            <div key={sec.id} className="flex flex-col gap-2 p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 hover:border-outline-variant transition-colors group">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold">
                                    {sec.name}
                                  </div>
                                  <div>
                                    <p className="font-bold text-on-surface">{group.program.code} - Sem {sem.semester_number} - {sec.name}</p>
                                    <p className="text-xs font-medium text-on-surface-variant flex items-center gap-1 mt-0.5">
                                      <Users className="w-3 h-3" /> {sec.student_strength || 60} Students
                                    </p>
                                  </div>
                                </div>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={() => deleteSection(sec.id)} className="p-2 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-lg transition-colors">
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                              
                              {/* Batches Preview */}
                              <div className="mt-2 pt-3 border-t border-outline-variant/20 flex gap-2">
                                <span className="px-3 py-1 bg-surface-container rounded-lg text-xs font-bold text-on-surface border border-outline-variant/10">Batch 1</span>
                                <span className="px-3 py-1 bg-surface-container rounded-lg text-xs font-bold text-on-surface border border-outline-variant/10">Batch 2</span>
                                <button className="px-3 py-1 bg-surface-container-high hover:bg-surface-container-highest text-on-surface rounded-lg text-xs font-bold border border-outline-variant/10 transition-colors flex items-center gap-1">
                                  <Plus className="w-3 h-3" /> Manage Batches
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      <Modal
        isOpen={isSectionModalOpen}
        onClose={() => setIsSectionModalOpen(false)}
        title="Add New Section"
      >
        <form onSubmit={handleCreateSection} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Semester</label>
            <select
              value={newSectionSemId}
              onChange={(e) => setNewSectionSemId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              required
            >
              {semesters.map(s => {
                const p = programs.find(p => p.id === s.program_id);
                return (
                  <option key={s.id} value={s.id}>{p?.name} - Sem {s.semester_number}</option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Section Name (e.g. A, B)</label>
            <input
              type="text"
              required
              value={newSectionName}
              onChange={(e) => setNewSectionName(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Student Strength</label>
            <input
              type="number"
              min="1"
              required
              value={newSectionStrength}
              onChange={(e) => setNewSectionStrength(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            />
          </div>
          
          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-outline-variant/30">
            <button
              type="button"
              onClick={() => setIsSectionModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-on-surface-variant bg-surface-container hover:bg-surface-container-high rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-on-primary bg-primary hover:bg-primary/90 rounded-xl transition-colors"
            >
              Add Section
            </button>
          </div>
        </form>
      </Modal>

      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        entityName="Sections"
        onSuccess={loadData}
      />
    </div>
  );
}
