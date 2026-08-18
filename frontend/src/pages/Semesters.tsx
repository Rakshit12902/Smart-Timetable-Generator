import { Calendar, Search, Plus, Trash2, ArrowRight, Layers, CheckCircle2, BookOpen, Clock, FileSpreadsheet } from 'lucide-react';
import { useState, useEffect } from 'react';
import Modal from '../components/Modal';
import ExcelImportModal from '../components/ExcelImportModal';
import { fetchApi, DEFAULT_INSTITUTION_ID } from '../api';

export default function Semesters() {
  const [semesters, setSemesters] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  
  const [isSemesterModalOpen, setIsSemesterModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [expandedProgramId, setExpandedProgramId] = useState<string | null>(null);
  
  const [newProgramId, setNewProgramId] = useState('');
  const [newSemesterNumber, setNewSemesterNumber] = useState('1');
  const [newSemesterType, setNewSemesterType] = useState('Odd');
  const [startDate, setStartDate] = useState('2026-08-01');
  const [endDate, setEndDate] = useState('2026-12-15');
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [sems, progs] = await Promise.all([
        fetchApi('/academic/semesters/').catch(() => []),
        fetchApi('/programs/').catch(() => [])
      ]);
      setSemesters(Array.isArray(sems) ? sems : []);
      setPrograms(Array.isArray(progs) ? progs : []);
      if (Array.isArray(progs) && progs.length > 0) setNewProgramId(progs[0].id);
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

  const deleteSemester = async (id: string) => {
    if (!confirm("Are you sure you want to delete this semester?")) return;
    try { 
      await fetchApi(`/academic/semesters/${id}`, { method: 'DELETE' }); 
      loadData(); 
    } catch(e) {
      console.error(e);
    }
  };
  
  const groupedPrograms = programs.map(prog => {
    const progSemesters = semesters.filter(s => s.program_id === prog.id);
    return {
      program: prog,
      semesters: progSemesters
    };
  }).filter(group => group.semesters.length > 0 || programs.length > 0);

  return (
    <div className="space-y-8 pb-10 max-w-7xl mx-auto">
      {!expandedProgramId ? (
        <>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-on-surface tracking-tight">Semesters</h1>
              <p className="text-on-surface-variant mt-1">Manage academic terms for each of your programs.</p>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsImportModalOpen(true)}
                className="flex items-center gap-2 bg-surface-container-high text-on-surface px-4 py-2 rounded-xl font-medium hover:bg-surface-container-highest shadow-sm transition-all active:scale-95 border border-outline-variant/30"
              >
                <FileSpreadsheet className="w-4 h-4" /> Import Excel
              </button>
              <button 
                onClick={() => setIsSemesterModalOpen(true)} 
                className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-xl font-medium hover:bg-primary/90 shadow-sm transition-all active:scale-95"
              >
                <Plus className="w-4 h-4" /> Add Semester
              </button>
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
                          <BookOpen className="w-7 h-7 stroke-[1.5]" />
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
                          <span className="text-sm font-bold text-on-surface">{group.semesters.length} Semesters</span>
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
                <div className="bg-surface-container rounded-[1.5rem] p-6 sm:p-8 flex items-center gap-6 shadow-none border border-outline-variant/30 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/10 to-transparent rounded-full opacity-40 -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
                  
                  <div className="relative">
                    <div className="w-20 h-20 rounded-[1.25rem] bg-surface-container-lowest text-on-surface flex items-center justify-center border border-outline-variant/30">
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
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {group.semesters.sort((a: any, b: any) => a.semester_number - b.semester_number).map((sem: any, index: number) => {
                  const styles = [
                    { card: 'bg-[#f4f7f6] dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconBg: 'bg-[#89a8b2] dark:bg-blue-500/30', iconColor: 'text-[#1a365d] dark:text-white', pillBg: 'bg-[#e2edf2] dark:bg-blue-400/20', pillText: 'text-[#2c5282] dark:text-blue-200' },
                    { card: 'bg-[#f8f6f0] dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', blob: 'from-[#d4ecd9] dark:from-emerald-400/15', iconBg: 'bg-[#98c9a3] dark:bg-emerald-500/30', iconColor: 'text-[#1d4d29] dark:text-white', pillBg: 'bg-[#e6f4ea] dark:bg-emerald-400/20', pillText: 'text-[#276749] dark:text-emerald-200' },
                    { card: 'bg-[#f4f6f8] dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', blob: 'from-[#fdf6e3] dark:from-purple-400/15', iconBg: 'bg-[#e0c082] dark:bg-purple-500/30', iconColor: 'text-[#5c4009] dark:text-white', pillBg: 'bg-[#fbf2d4] dark:bg-purple-400/20', pillText: 'text-[#744210] dark:text-purple-200' },
                    { card: 'bg-[#f9f3f4] dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconBg: 'bg-[#d69fa8] dark:bg-rose-500/30', iconColor: 'text-[#5d1c28] dark:text-white', pillBg: 'bg-[#fce8eb] dark:bg-rose-400/20', pillText: 'text-[#97266d] dark:text-rose-200' },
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
                        
                        <div className="mb-6">
                          <h4 className="text-xl font-bold text-on-surface leading-tight mb-2 pr-4">Semester {sem.semester_number}</h4>
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wider ${style.pillBg} ${style.pillText}`}>
                            {sem.type}
                          </span>
                        </div>
                        
                        <div className="mt-auto">
                          <div className="bg-surface-container-lowest/50 rounded-2xl p-4 flex flex-col gap-2 border border-outline-variant/10">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-secondary-container/50 flex items-center justify-center text-on-secondary-container shrink-0">
                                <Clock className="w-4 h-4" />
                              </div>
                              <div>
                                <p className="text-[10px] text-outline font-bold uppercase tracking-wider">Start Date</p>
                                <span className="text-[11px] font-bold text-on-surface">Aug 1, 2026</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 pt-2 border-t border-outline-variant/10">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                                <Clock className="w-4 h-4" />
                              </div>
                              <div>
                                <p className="text-[10px] text-outline font-bold uppercase tracking-wider">End Date</p>
                                <span className="text-[11px] font-bold text-on-surface">Dec 15, 2026</span>
                              </div>
                            </div>
                          </div>
                        </div>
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

      {/* Add Semester Modal */}
      <Modal
        isOpen={isSemesterModalOpen}
        onClose={() => setIsSemesterModalOpen(false)}
        title="Add New Semester"
      >
        <form onSubmit={handleCreateSemester} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Program</label>
            <select
              value={newProgramId}
              onChange={(e) => setNewProgramId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              required
            >
              {programs.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Semester Number</label>
            <input
              type="number"
              min="1"
              max="10"
              required
              value={newSemesterNumber}
              onChange={(e) => setNewSemesterNumber(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Semester Type</label>
            <select
              value={newSemesterType}
              onChange={(e) => setNewSemesterType(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            >
              <option value="Odd">Odd</option>
              <option value="Even">Even</option>
              <option value="Summer">Summer</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-surface-container border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">End Date</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 bg-surface-container border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-outline-variant/30">
            <button
              type="button"
              onClick={() => setIsSemesterModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-on-surface-variant bg-surface-container hover:bg-surface-container-high rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-on-primary bg-primary hover:bg-primary/90 rounded-xl transition-colors"
            >
              Add Semester
            </button>
          </div>
        </form>
      </Modal>

      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        entityName="Semesters"
        onSuccess={loadData}
      />
    </div>
  );
}
