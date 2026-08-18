import { BookOpen, Users, Building, Plus, Trash2, ArrowRight, Library, GraduationCap, School, CheckCircle2, ChevronRight, Search, FileSpreadsheet } from 'lucide-react';
import { useState, useEffect } from 'react';
import Modal from '../components/Modal';
import ExcelImportModal from '../components/ExcelImportModal';
import SearchableSelect from '../components/SearchableSelect';
import MultiSearchableSelect from '../components/MultiSearchableSelect';
import { fetchApi, DEFAULT_INSTITUTION_ID } from '../api';

export default function Allocations() {
  const [allocations, setAllocations] = useState<any[]>([]);
  const [faculty, setFaculty] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [semesters, setSemesters] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [expandedFacId, setExpandedFacId] = useState<string | null>(null);
  
  const [newFacId, setNewFacId] = useState('');
  const [newSubIds, setNewSubIds] = useState<string[]>([]);
  const [newProgId, setNewProgId] = useState('');
  const [newSecIds, setNewSecIds] = useState<string[]>([]);
  const [newSemId, setNewSemId] = useState('');
  const [newBatch, setNewBatch] = useState('');
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [allocs, facs, subs, secs, sems, progs] = await Promise.all([
        fetchApi('/allocations/').catch(() => []),
        fetchApi('/faculty/').catch(() => []),
        fetchApi('/subjects/').catch(() => []),
        fetchApi('/academic/sections/').catch(() => []),
        fetchApi('/academic/semesters/').catch(() => []),
        fetchApi('/programs/').catch(() => [])
      ]);
      setAllocations(Array.isArray(allocs) ? allocs : []);
      setFaculty(Array.isArray(facs) ? facs : []);
      setSubjects(Array.isArray(subs) ? subs : []);
      setSections(Array.isArray(secs) ? secs : []);
      setSemesters(Array.isArray(sems) ? sems : []);
      setPrograms(Array.isArray(progs) ? progs : []);
      
      if (Array.isArray(facs) && facs.length > 0) setNewFacId(facs[0].id);
      if (Array.isArray(subs) && subs.length > 0) setNewSubIds([subs[0].id]);
      if (Array.isArray(secs) && secs.length > 0) {
          setNewSecIds([secs[0].id]);
          setNewSemId(secs[0].semester_id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newSubIds.length === 0 || newSecIds.length === 0) {
      alert("Please select at least one subject and one section.");
      return;
    }
    
    try {
      await fetchApi('/allocations/bulk', {
        method: 'POST',
        body: JSON.stringify({
          faculty_id: newFacId,
          subject_ids: newSubIds,
          section_ids: newSecIds
        })
      });
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteAllocation = async (id: string) => {
    if (!confirm("Are you sure?")) return;
    try { await fetchApi(`/allocations/${id}`, { method: 'DELETE' }); loadData(); } catch(e){}
  };
  
  const [searchQuery, setSearchQuery] = useState('');
  
  const getSectionName = (secId: string) => {
      const sec = sections.find(s => s.id === secId);
      if (!sec) return "Unknown";
      const sem = semesters.find(s => s.id === sec.semester_id);
      const prog = programs.find(p => p.id === sem?.program_id);
      return `${prog?.name || ''} Sem ${sem?.semester_number || ''} - ${sec.name}`;
  }

  // Create faculty groups for allocations
  const validFaculty = faculty.filter(f => allocations.some(a => a.faculty_id === f.id));
  const filteredFaculty = validFaculty.filter(f => {
    const fullName = `${f.first_name || ''} ${f.last_name || ''}`.toLowerCase();
    const empCode = (f.employee_code || '').toLowerCase();
    const query = searchQuery.toLowerCase();
    return fullName.includes(query) || empCode.includes(query);
  });
  
  const groupedAllocations = filteredFaculty.map(fac => ({
    faculty: fac,
    allocations: allocations.filter(a => a.faculty_id === fac.id)
  }));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-2xl font-bold text-on-background tracking-tight">Course Allocations</h1>
          <p className="text-sm text-on-surface-variant mt-1">Assign teachers to specific subjects and student sections.</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-2 bg-surface-container-high text-on-surface px-4 py-2 rounded-xl text-sm font-medium hover:bg-surface-container-highest shadow-none transition-all active:scale-95 border border-outline-variant/30"
          >
            <FileSpreadsheet className="w-4 h-4" /> Import Excel
          </button>
          <button 
            onClick={() => setIsModalOpen(true)} 
            className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-xl text-sm font-medium hover:bg-primary-fixed-variant shadow-none transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" /> Add Allocation
          </button>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-none overflow-hidden mb-6">
        <div className="p-4 flex flex-col sm:flex-row justify-between gap-4">
          <div className="relative max-w-md w-full">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-outline" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-outline-variant/50 rounded-xl bg-surface-container-lowest text-on-surface placeholder:text-outline focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6"
              placeholder="Search faculty by name or employee code..."
            />
          </div>
        </div>
      </div>

        {/* Drill down cards implementation */}
        {!expandedFacId ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-6">
            {loading ? (
              <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
                Loading allocations...
              </div>
            ) : groupedAllocations.length === 0 ? (
              <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
                No allocations found.
              </div>
            ) : (
              groupedAllocations.map((group, index) => {
                const styles = [
                  { bg: 'bg-[#f4f7f6] dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', badgeBg: 'bg-[#e2f0e9] dark:bg-blue-400/20', badgeText: 'text-[#3d7a5d] dark:text-blue-200', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconColor: 'text-[#458b6e] dark:text-blue-200' },
                  { bg: 'bg-[#f8f6f0] dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', badgeBg: 'bg-[#f0e8d5] dark:bg-emerald-400/20', badgeText: 'text-[#8b6f38] dark:text-emerald-200', blob: 'from-[#f5eedc] dark:from-emerald-400/15', iconColor: 'text-[#a68645] dark:text-emerald-200' },
                  { bg: 'bg-[#f4f6f8] dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', badgeBg: 'bg-[#e0eaf3] dark:bg-purple-400/20', badgeText: 'text-[#3d5a80] dark:text-purple-200', blob: 'from-[#e4ecf4] dark:from-purple-400/15', iconColor: 'text-[#4b6d99] dark:text-purple-200' },
                  { bg: 'bg-[#f9f3f4] dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', badgeBg: 'bg-[#f3dfe2] dark:bg-rose-400/20', badgeText: 'text-[#8b404d] dark:text-rose-200', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconColor: 'text-[#a84d5d] dark:text-rose-200' },
                ];
                const style = styles[index % styles.length];

                return (
                  <div 
                    key={group.faculty.id} 
                    className={`relative overflow-hidden rounded-[2rem] transition-all duration-500 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 ${style.bg} hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)]`}
                  >
                    <div className={`absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-3xl pointer-events-none`}></div>
                    
                    <div className="relative p-8 sm:p-10 z-10 flex flex-col h-full">
                      <div className="flex justify-between items-start">
                        <div className="max-w-[65%]">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${style.badgeBg} ${style.badgeText}`}>
                            {group.allocations.length} Active {group.allocations.length === 1 ? 'Allocation' : 'Allocations'}
                          </span>
                          
                          <h3 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mt-5 mb-4 tracking-tight leading-tight">
                            {group.faculty.first_name} {group.faculty.last_name}
                          </h3>
                          
                          <p className="text-sm text-on-surface-variant font-medium mb-8 flex flex-col gap-1.5">
                            <span className="flex items-center gap-1.5"><School className="w-4 h-4 text-outline" /> {group.faculty.designation}</span>
                            <span className="flex items-center gap-1.5"><Users className="w-4 h-4 text-outline" /> Employee: {group.faculty.employee_code}</span>
                          </p>
                        </div>
                        
                        <div className={`hidden sm:flex absolute right-10 top-10 w-28 h-28 rounded-[1.5rem] bg-white dark:bg-surface-container shadow-[0_15px_35px_rgb(0,0,0,0.1)] items-center justify-center ${style.iconColor} ring-1 ring-black/5 transform rotate-3 hover:rotate-6 transition-transform duration-300 text-3xl font-bold`}>
                          {group.faculty.first_name[0]}{group.faculty.last_name[0]}
                        </div>
                      </div>
                      
                      <div className="mt-auto pt-4">
                        <button 
                          onClick={() => setExpandedFacId(group.faculty.id)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-black/5 hover:bg-black/10 text-on-surface text-sm font-bold transition-all group"
                        >
                          Explore Allocations 
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 mt-6">
            <button 
              onClick={() => setExpandedFacId(null)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-medium text-sm transition-colors"
            >
              <ArrowRight className="w-4 h-4 rotate-180" /> Back to Faculty
            </button>
            
            {(() => {
              const group = groupedAllocations.find(g => g.faculty.id === expandedFacId);
              if (!group) return null;
              
              return (
                <div className="space-y-8">
                  {/* New Header Design */}
                  <div className="bg-surface-container rounded-[1.5rem] p-6 sm:p-8 flex items-center gap-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/10 to-transparent rounded-full opacity-40 -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
                    
                    <div className="relative">
                      <div className="w-20 h-20 rounded-[1.25rem] bg-surface-container text-on-surface flex items-center justify-center text-2xl font-bold shadow-lg">
                        {group.faculty.first_name[0]}{group.faculty.last_name[0]}
                      </div>
                      <div className="absolute -bottom-2 -right-2 bg-surface-container rounded-full p-0.5">
                        <CheckCircle2 className="w-6 h-6 text-green-500 fill-green-100" />
                      </div>
                    </div>
                    
                    <div className="flex flex-col relative z-10">
                      <span className="text-[10px] font-extrabold uppercase tracking-widest text-outline mb-1">
                        Allocations for
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
                        {group.faculty.first_name} {group.faculty.last_name}
                      </h2>
                      <div className="flex items-center gap-2 mt-2 text-sm font-medium text-on-surface-variant">
                        <BookOpen className="w-4 h-4" /> Teaching {group.allocations.length} {group.allocations.length === 1 ? 'class' : 'classes'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {group.allocations.map((alloc: any, index: number) => {
                      const sub = subjects.find(s => s.id === alloc.subject_id);
                      
                      const styles = [
                        { card: 'bg-white dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconBg: 'bg-[#89a8b2] dark:bg-blue-500/30', iconColor: 'text-[#1a365d] dark:text-white', pillBg: 'bg-[#e2edf2] dark:bg-blue-400/20', pillText: 'text-[#2c5282] dark:text-blue-200' },
                        { card: 'bg-white dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', blob: 'from-[#d4ecd9] dark:from-emerald-400/15', iconBg: 'bg-[#98c9a3] dark:bg-emerald-500/30', iconColor: 'text-[#1d4d29] dark:text-white', pillBg: 'bg-[#e6f4ea] dark:bg-emerald-400/20', pillText: 'text-[#276749] dark:text-emerald-200' },
                        { card: 'bg-white dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', blob: 'from-[#fdf6e3] dark:from-purple-400/15', iconBg: 'bg-[#e0c082] dark:bg-purple-500/30', iconColor: 'text-[#5c4009] dark:text-white', pillBg: 'bg-[#fbf2d4] dark:bg-purple-400/20', pillText: 'text-[#744210] dark:text-purple-200' },
                        { card: 'bg-white dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconBg: 'bg-[#d69fa8] dark:bg-rose-500/30', iconColor: 'text-[#5d1c28] dark:text-white', pillBg: 'bg-[#fce8eb] dark:bg-rose-400/20', pillText: 'text-[#97266d] dark:text-rose-200' },
                      ];
                      const style = styles[index % styles.length];

                      return (
                        <div key={alloc.id} className={`flex flex-col p-6 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)] transition-all group relative overflow-hidden ${style.card}`}>
                          <div className={`absolute top-0 right-0 w-[250px] h-[250px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-2xl pointer-events-none`}></div>
                          
                          <div className="relative z-10 flex flex-col h-full">
                            <div className="flex justify-between items-start mb-6">
                              <div className={`w-16 h-16 rounded-[1.25rem] flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconColor} shadow-inner`}>
                                <Library className="w-8 h-8 stroke-[1.5]" />
                              </div>
                              
                              <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-surface-container/80 backdrop-blur rounded-xl p-1 shadow-none border border-outline-variant/20">
                                <button onClick={(e) => { e.stopPropagation(); deleteAllocation(alloc.id); }} className="p-1.5 text-on-surface-variant hover:text-error rounded-lg hover:bg-error-container/50 transition-colors" title="Delete">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            
                            <div className="mb-8">
                              <h4 className="text-xl font-bold text-on-surface leading-tight mb-3 line-clamp-2 pr-4">{sub?.name || "Unknown"}</h4>
                              <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wider ${style.pillBg} ${style.pillText}`}>
                                {sub?.code || 'N/A'}
                              </span>
                            </div>
                            
                            <div className="mt-auto">
                              <div className="bg-surface-container-lowest/50 rounded-2xl p-3 flex items-center gap-3 border border-outline-variant/10 group-hover:bg-surface-container group-hover:shadow-none transition-all">
                                <div className="w-8 h-8 rounded-full bg-secondary-container/50 flex items-center justify-center text-on-secondary-container">
                                  <Users className="w-4 h-4" />
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[11px] font-bold text-on-surface">{getSectionName(alloc.section_id)}</span>
                                  {alloc.batch && <span className="text-[10px] text-on-surface-variant font-medium">{alloc.batch}</span>}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Course Allocation">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Faculty Member</label>
            <SearchableSelect 
              value={newFacId} 
              onChange={(val) => setNewFacId(val)} 
              options={faculty.map(f => ({ value: f.id, label: `${f.first_name} ${f.last_name} (${f.employee_code})` }))}
              placeholder="Select Faculty"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Subjects</label>
            <MultiSearchableSelect 
              value={newSubIds} 
              onChange={(val) => setNewSubIds(val)} 
              options={subjects
                .filter(s => {
                  if (!newFacId) return true;
                  const selectedFac = faculty.find(f => f.id === newFacId);
                  return selectedFac ? s.department_id === selectedFac.department_id : true;
                })
                .map(s => ({ value: s.id, label: `${s.name} (${s.code})` }))}
              placeholder="Select Subjects"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Program</label>
            <SearchableSelect 
              value={newProgId} 
              onChange={(val) => {
                setNewProgId(val);
                setNewSemId(''); // Reset semester when program changes
                setNewSecIds([]); // Reset sections when program changes
              }} 
              options={programs.map(p => ({ value: p.id, label: p.name }))}
              placeholder="Select Program"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Semester</label>
              <SearchableSelect 
                value={newSemId} 
                onChange={(val) => {
                  setNewSemId(val);
                  setNewSecIds([]); // Reset sections when semester changes
                }} 
                disabled={!newProgId}
                options={semesters.filter(sem => sem.program_id === newProgId).map((sem) => {
                  return { value: sem.id, label: `Semester ${sem.semester_number}` };
                })}
                placeholder={newProgId ? "Select Semester" : "Select Program First"}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Sections</label>
              <MultiSearchableSelect 
                value={newSecIds} 
                onChange={(val) => setNewSecIds(val)} 
                disabled={!newSemId}
                options={sections.filter(s => s.semester_id === newSemId).map(s => ({ value: s.id, label: s.name }))}
                placeholder={newSemId ? "Select Sections" : "Select Semester First"}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Batch (Optional for Labs)</label>
            <select 
              value={newBatch}
              onChange={(e) => setNewBatch(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            >
              <option value="">All Batches (Theory/Entire Section)</option>
              <option value="Batch 1">Batch 1</option>
              <option value="Batch 2">Batch 2</option>
              <option value="Batch 3">Batch 3</option>
            </select>
          </div>
          <button type="submit" className="w-full mt-4 bg-primary text-on-primary py-2 rounded-xl">Create Allocation</button>
        </form>
      </Modal>

      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        entityName="Allocations"
        onSuccess={loadData}
      />
    </div>
  );
}
