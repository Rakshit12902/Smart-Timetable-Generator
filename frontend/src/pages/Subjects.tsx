import { BookOpen, Users, Clock, Plus, Trash2, ArrowRight, Layers, Edit2, Beaker, CheckCircle2, Search, MonitorPlay, FileSpreadsheet } from 'lucide-react';
import { useState, useEffect } from 'react';
import Modal from '../components/Modal';
import ExcelImportModal from '../components/ExcelImportModal';
import { fetchApi, DEFAULT_INSTITUTION_ID } from '../api';
import { useAuthStore } from '../store/authStore';

export default function Subjects() {
  const { contextId } = useAuthStore();
  const [subjects, setSubjects] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newCredits, setNewCredits] = useState('4');
  const [newLectureHours, setNewLectureHours] = useState('3');
  const [newPracticalHours, setNewPracticalHours] = useState('0');
  const [newTutorialHours, setNewTutorialHours] = useState('1');
  const [newSemester, setNewSemester] = useState('1');
  const [newProgramId, setNewProgramId] = useState('');
  const [newType, setNewType] = useState('Theory');
  const [reqRoomType, setReqRoomType] = useState('Classroom');
  
  const [loading, setLoading] = useState(true);
  
  const departmentId = contextId; 

  useEffect(() => {
    loadSubjects();
    loadPrograms();
  }, []);

  const loadSubjects = async () => {
    try {
      const data = await fetchApi('/subjects/');
      setSubjects(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadPrograms = async () => {
    try {
      const data = await fetchApi('/programs/');
      setPrograms(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const payload: any = {
        code: newCode,
        name: newName,
        credits: parseInt(newCredits, 10),
        lecture_hours: parseInt(newLectureHours, 10),
        practical_hours: parseInt(newPracticalHours, 10),
        tutorial_hours: parseInt(newTutorialHours, 10),
        semester: parseInt(newSemester, 10),
        type: newType,
        program_id: newProgramId || null
      };

      if (departmentId) {
        payload.department_id = departmentId;
      }

      if (editingId) {
        await fetchApi(`/subjects/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await fetchApi('/subjects/', { method: 'POST', body: JSON.stringify(payload) });
      }

      setIsModalOpen(false);
      resetForm();
      loadSubjects();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this subject?")) return;
    try {
      await fetchApi(`/subjects/${id}`, { method: 'DELETE' });
      loadSubjects();
    } catch (err) {
      console.error(err);
    }
  };

  const openEdit = (subject: any) => {
    setEditingId(subject.id);
    setNewCode(subject.code);
    setNewName(subject.name);
    setNewCredits(subject.credits.toString());
    setNewLectureHours((subject.lecture_hours || 0).toString());
    setNewPracticalHours((subject.practical_hours || 0).toString());
    setNewTutorialHours((subject.tutorial_hours || 0).toString());
    setNewSemester((subject.semester || 1).toString());
    setNewProgramId(subject.program_id || '');
    setNewType(subject.type || 'Theory');
    setIsModalOpen(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setNewCode('');
    setNewName('');
    setNewCredits('4');
    setNewLectureHours('3');
    setNewPracticalHours('0');
    setNewTutorialHours('1');
    setNewSemester('1');
    setNewType('Theory');
    setReqRoomType('Classroom');
  };
  
  const filteredSubjects = subjects.filter(sub => 
    sub.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    sub.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-10 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">Subjects</h1>
          <p className="text-sm text-on-surface-variant mt-1">Manage subjects, credits, and resource requirements.</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-2 bg-surface-container-high text-on-surface px-4 py-2 rounded-xl font-medium hover:bg-surface-container-highest shadow-sm transition-all active:scale-95 border border-outline-variant/30"
          >
            <FileSpreadsheet className="w-4 h-4" /> Import Excel
          </button>
          <button 
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-xl font-medium hover:bg-primary/90 shadow-sm transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" /> Add Subject
          </button>
        </div>
      </div>

      <div className="bg-surface-container border border-outline-variant/30 rounded-2xl shadow-none overflow-hidden p-6">
        <div className="relative max-w-md w-full mb-8">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-outline" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-outline-variant/50 rounded-xl bg-surface-container-lowest text-on-surface placeholder:text-outline focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm"
            placeholder="Search subjects..."
          />
        </div>
        
        <div className="space-y-12">
          {loading ? (
            <div className="p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
              Loading subjects...
            </div>
          ) : filteredSubjects.length === 0 ? (
            <div className="p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
              No subjects found.
            </div>
          ) : (
            (() => {
              const grouped = filteredSubjects.reduce((acc, sub) => {
                const sem = sub.semester || 1;
                if (!acc[sem]) acc[sem] = [];
                acc[sem].push(sub);
                return acc;
              }, {} as Record<number, any[]>);

              return Object.keys(grouped).sort((a,b) => parseInt(a) - parseInt(b)).map(sem => (
                <div key={sem} className="space-y-4">
                  <div className="flex items-center gap-4 border-b border-outline-variant/20 pb-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
                      {sem}
                    </div>
                    <h3 className="text-xl font-bold text-on-surface">Semester {sem}</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {grouped[parseInt(sem)].map((sub: any, index: number) => {
                      const styles = [
                        { card: 'bg-[#f4f7f6] dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconBg: 'bg-[#89a8b2] dark:bg-blue-500/30', iconColor: 'text-[#1a365d] dark:text-white', pillBg: 'bg-[#e2edf2] dark:bg-blue-400/20', pillText: 'text-[#2c5282] dark:text-blue-200' },
                        { card: 'bg-[#f8f6f0] dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', blob: 'from-[#d4ecd9] dark:from-emerald-400/15', iconBg: 'bg-[#98c9a3] dark:bg-emerald-500/30', iconColor: 'text-[#1d4d29] dark:text-white', pillBg: 'bg-[#e6f4ea] dark:bg-emerald-400/20', pillText: 'text-[#276749] dark:text-emerald-200' },
                        { card: 'bg-[#f4f6f8] dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', blob: 'from-[#fdf6e3] dark:from-purple-400/15', iconBg: 'bg-[#e0c082] dark:bg-purple-500/30', iconColor: 'text-[#5c4009] dark:text-white', pillBg: 'bg-[#fbf2d4] dark:bg-purple-400/20', pillText: 'text-[#744210] dark:text-purple-200' },
                        { card: 'bg-[#f9f3f4] dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconBg: 'bg-[#d69fa8] dark:bg-rose-500/30', iconColor: 'text-[#5d1c28] dark:text-white', pillBg: 'bg-[#fce8eb] dark:bg-rose-400/20', pillText: 'text-[#97266d] dark:text-rose-200' },
                      ];
                      const style = styles[index % styles.length];

                      return (
                        <div key={sub.id} className={`flex flex-col p-6 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)] transition-all group relative overflow-hidden ${style.card}`}>
                          <div className={`absolute top-0 right-0 w-[250px] h-[250px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-2xl pointer-events-none`}></div>
                          
                          <div className="relative z-10 flex flex-col h-full">
                            <div className="flex justify-between items-start mb-6">
                              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconColor} shadow-inner`}>
                                {sub.type === 'Laboratory' ? <Beaker className="w-7 h-7 stroke-[1.5]" /> : <BookOpen className="w-7 h-7 stroke-[1.5]" />}
                              </div>
                              
                              <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-surface-container/80 backdrop-blur rounded-xl p-1 shadow-none border border-outline-variant/20">
                                <button onClick={(e) => { e.stopPropagation(); openEdit(sub); }} className="p-1.5 text-on-surface-variant hover:text-primary rounded-lg hover:bg-primary-container/50 transition-colors" title="Edit">
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button onClick={(e) => { e.stopPropagation(); handleDelete(sub.id); }} className="p-1.5 text-on-surface-variant hover:text-error rounded-lg hover:bg-error-container/50 transition-colors" title="Delete">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            
                            <div className="mb-6">
                              <h4 className="text-xl font-bold text-gray-900 dark:text-white leading-tight mb-3 line-clamp-2 pr-4">{sub.name}</h4>
                              <div className="flex gap-2">
                                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wider ${style.pillBg} ${style.pillText}`}>
                                  {sub.code}
                                </span>
                              </div>
                            </div>
                            
                            <div className="mt-auto">
                              <div className="bg-surface-container-lowest/50 rounded-2xl p-3 flex flex-col gap-2 border border-outline-variant/10 group-hover:bg-surface-container group-hover:shadow-none transition-all">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full bg-secondary-container/50 flex items-center justify-center text-on-secondary-container shrink-0">
                                    <Clock className="w-4 h-4" />
                                  </div>
                                  <span className="text-[11px] font-bold text-on-surface">{sub.credits} Credits</span>
                                </div>
                                <div className="flex items-center gap-3 pt-1 border-t border-outline-variant/10">
                                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                                    <Layers className="w-4 h-4" />
                                  </div>
                                  <span className="text-[11px] font-bold text-on-surface">L: {sub.lecture_hours} | T: {sub.tutorial_hours || 0} | P: {sub.practical_hours}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ));
            })()
          )}
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Edit Subject" : "Add New Subject"}>
        <form onSubmit={handleCreateOrUpdate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Subject Name</label>
            <input 
              required
              type="text" 
              value={newName} 
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Program</label>
            <select 
              value={newProgramId}
              onChange={(e) => setNewProgramId(e.target.value)}
              className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
            >
              <option value="">All Programs (General)</option>
              {programs.map((p: any) => (
                <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Code</label>
              <input 
                required
                type="text" 
                value={newCode} 
                onChange={(e) => setNewCode(e.target.value)}
                className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Semester</label>
              <input 
                required
                type="number" min="1" max="10"
                value={newSemester} 
                onChange={(e) => setNewSemester(e.target.value)}
                className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Type (T/P)</label>
              <select 
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
              >
                <option value="Theory">Theory (T)</option>
                <option value="Laboratory">Practical/Lab (P)</option>
              </select>
            </div>
          </div>
          
          <div className="border-t border-outline-variant/30 pt-4 mt-2">
            <h4 className="text-sm font-bold text-on-surface mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" /> Hours & Credits
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">Credits</label>
                <input 
                  required type="number" min="1" value={newCredits} 
                  onChange={(e) => setNewCredits(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">L (Lecture)</label>
                <input 
                  required type="number" min="0" value={newLectureHours} 
                  onChange={(e) => setNewLectureHours(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">T (Tutorial)</label>
                <input 
                  required type="number" min="0" value={newTutorialHours} 
                  onChange={(e) => setNewTutorialHours(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">P (Practical)</label>
                <input 
                  required type="number" min="0" value={newPracticalHours} 
                  onChange={(e) => setNewPracticalHours(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-outline-variant/30 pt-4 mt-2">
            <h4 className="text-sm font-bold text-on-surface mb-3 flex items-center gap-2">
              <MonitorPlay className="w-4 h-4" /> Resource Requirements
            </h4>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">Room Type</label>
                <select 
                  value={reqRoomType}
                  onChange={(e) => setReqRoomType(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                >
                  <option value="Classroom">Classroom</option>
                  <option value="Computer Lab">Computer Lab</option>
                  <option value="Electronics Lab">Electronics Lab</option>
                  <option value="Workshop">Workshop</option>
                </select>
              </div>
            </div>
          </div>
          
          <div className="pt-4 mt-6 border-t border-outline-variant/30 flex justify-end gap-3">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-on-surface-variant hover:bg-surface-container rounded-xl">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium bg-primary text-on-primary rounded-xl hover:bg-primary/90 shadow-sm">
              {editingId ? "Save Changes" : "Create Subject"}
            </button>
          </div>
        </form>
      </Modal>

      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        entityName="Subjects"
        onSuccess={loadSubjects}
      />
    </div>
  );
}
