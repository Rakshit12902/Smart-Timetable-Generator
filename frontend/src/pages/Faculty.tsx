import { Users, Mail, Phone, Briefcase, Plus, MoreVertical, Edit2, Trash2, ArrowRight, Building2, UserCircle, BookOpen, CheckCircle2, Search, Cpu, Code, PenTool, Microscope, Atom, UserCheck, ShieldAlert, FileSpreadsheet } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Modal from '../components/Modal';
import ExcelImportModal from '../components/ExcelImportModal';
import SearchableSelect from '../components/SearchableSelect';
import { fetchApi, DEFAULT_INSTITUTION_ID } from '../api';
import { useAuthStore } from '../store/authStore';

export default function Faculty() {
  const { contextId } = useAuthStore();
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newDesignation, setNewDesignation] = useState('Professor');
  const [maxWeeklyLoad, setMaxWeeklyLoad] = useState('20');
  const [maxConsecutive, setMaxConsecutive] = useState('3');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [filterSemester, setFilterSemester] = useState<string>('');
  
  const [loading, setLoading] = useState(true);

  // Real department context from Auth
  const departmentId = contextId;


  useEffect(() => {
    loadFaculty();
    loadSubjects();
  }, []);

  const loadFaculty = async () => {
    try {
      const data = await fetchApi('/faculty/');
      // Ideally filter by departmentId
      setFacultyList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  
  const loadSubjects = async () => {
    try {
      const data = await fetchApi('/subjects/');
      setSubjects(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const payload: any = {
        employee_code: newCode,
        first_name: newFirstName,
        last_name: newLastName,
        email: newEmail,
        designation: newDesignation,
        subject_ids: selectedSubjectIds,
        max_weekly_load: parseInt(maxWeeklyLoad, 10),
        max_consecutive_classes: parseInt(maxConsecutive, 10)
      };
      if (departmentId) {
        payload.department_id = departmentId;
      }

      if (editingId) {
        await fetchApi(`/faculty/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await fetchApi('/faculty/', { method: 'POST', body: JSON.stringify(payload) });
      }

      setIsModalOpen(false);
      resetForm();
      loadFaculty();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this faculty member?")) return;
    try {
      await fetchApi(`/faculty/${id}`, { method: 'DELETE' });
      loadFaculty();
    } catch (err) {
      console.error(err);
    }
  };

  const openEdit = (faculty: any) => {
    setEditingId(faculty.id);
    setNewFirstName(faculty.first_name);
    setNewLastName(faculty.last_name);
    setNewEmail(faculty.email || '');
    setNewCode(faculty.employee_code);
    setNewDesignation(faculty.designation);
    setSelectedSubjectIds(faculty.subject_ids || []);
    setMaxWeeklyLoad((faculty.max_weekly_load || 20).toString());
    setMaxConsecutive((faculty.max_consecutive_classes || 3).toString());
    setIsModalOpen(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setNewFirstName('');
    setNewLastName('');
    setNewEmail('');
    setNewCode('');
    setNewDesignation('Professor');
    setMaxWeeklyLoad('20');
    setMaxConsecutive('3');
    setSelectedSubjectIds([]);
    setFilterSemester('');
  };

  const handleSubjectToggle = (subjectId: string) => {
    if (selectedSubjectIds.includes(subjectId)) {
      setSelectedSubjectIds(selectedSubjectIds.filter(id => id !== subjectId));
    } else {
      setSelectedSubjectIds([...selectedSubjectIds, subjectId]);
    }
  };

  const filteredFaculty = facultyList.filter(fac => 
    `${fac.first_name} ${fac.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) || 
    fac.employee_code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-10 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">Faculty Directory</h1>
          <p className="text-sm text-on-surface-variant mt-1">Manage teaching staff, subjects, and scheduling limits.</p>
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
            <Plus className="w-4 h-4" /> Add Faculty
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
            placeholder="Search faculty by name or code..."
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {loading ? (
            <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
              Loading faculty...
            </div>
          ) : filteredFaculty.length === 0 ? (
            <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
              No faculty found matching your search.
            </div>
          ) : (
            filteredFaculty.map((faculty, index) => {
              const styles = [
                { card: 'bg-[#f4f7f6] dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconBg: 'bg-[#89a8b2] dark:bg-blue-500/30', iconColor: 'text-[#1a365d] dark:text-white', pillBg: 'bg-[#e2edf2] dark:bg-blue-400/20', pillText: 'text-[#2c5282] dark:text-blue-200' },
                { card: 'bg-[#f8f6f0] dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', blob: 'from-[#d4ecd9] dark:from-emerald-400/15', iconBg: 'bg-[#98c9a3] dark:bg-emerald-500/30', iconColor: 'text-[#1d4d29] dark:text-white', pillBg: 'bg-[#e6f4ea] dark:bg-emerald-400/20', pillText: 'text-[#276749] dark:text-emerald-200' },
                { card: 'bg-[#f4f6f8] dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', blob: 'from-[#fdf6e3] dark:from-purple-400/15', iconBg: 'bg-[#e0c082] dark:bg-purple-500/30', iconColor: 'text-[#5c4009] dark:text-white', pillBg: 'bg-[#fbf2d4] dark:bg-purple-400/20', pillText: 'text-[#744210] dark:text-purple-200' },
                { card: 'bg-[#f9f3f4] dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconBg: 'bg-[#d69fa8] dark:bg-rose-500/30', iconColor: 'text-[#5d1c28] dark:text-white', pillBg: 'bg-[#fce8eb] dark:bg-rose-400/20', pillText: 'text-[#97266d] dark:text-rose-200' },
              ];
              const style = styles[index % styles.length];

              return (
                <div key={faculty.id} className={`flex flex-col p-6 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)] transition-all group relative overflow-hidden ${style.card}`}>
                  <div className={`absolute top-0 right-0 w-[250px] h-[250px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-2xl pointer-events-none`}></div>
                  
                  <div className="relative z-10 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-6">
                      <div className={`w-14 h-14 rounded-[1.25rem] flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconColor} shadow-inner text-xl font-bold uppercase`}>
                        {faculty.first_name[0]}{faculty.last_name[0]}
                      </div>
                      
                      <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-surface-container/80 backdrop-blur rounded-xl p-1 shadow-none border border-outline-variant/20">
                        <button onClick={(e) => { e.stopPropagation(); openEdit(faculty); }} className="p-1.5 text-on-surface-variant hover:text-primary rounded-lg hover:bg-primary-container/50 transition-colors" title="Edit">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleDelete(faculty.id); }} className="p-1.5 text-on-surface-variant hover:text-error rounded-lg hover:bg-error-container/50 transition-colors" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    
                    <div className="mb-6">
                      <h4 className="text-xl font-bold text-gray-900 dark:text-white leading-tight mb-2 pr-4">{faculty.first_name} {faculty.last_name}</h4>
                      <div className="flex flex-wrap gap-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider ${style.pillBg} ${style.pillText}`}>
                          {faculty.employee_code}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider bg-surface-container-high text-on-surface-variant border border-outline-variant/20">
                          {faculty.designation}
                        </span>
                      </div>
                    </div>
                    
                    <div className="mt-auto space-y-2">
                      <div className="bg-surface-container-lowest/50 rounded-xl p-3 flex flex-col gap-2 border border-outline-variant/10 group-hover:bg-surface-container transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-full bg-secondary-container/50 flex items-center justify-center text-on-secondary-container shrink-0">
                            <BookOpen className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-[11px] font-bold text-on-surface line-clamp-1" title={faculty.subject_ids?.map((id: string) => subjects.find(s => s.id === id)?.name).join(", ")}>
                            {faculty.subject_ids?.length > 0 
                              ? faculty.subject_ids.map((id: string) => subjects.find(s => s.id === id)?.name || "Unknown").join(", ")
                              : <span className="italic text-outline">No subjects assigned</span>}
                          </span>
                        </div>
                      </div>

                      <div className="bg-surface-container-lowest/50 rounded-xl p-3 flex flex-col gap-2 border border-outline-variant/10 group-hover:bg-surface-container transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-full bg-primary-container/30 flex items-center justify-center text-primary shrink-0">
                            <ShieldAlert className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex justify-between w-full">
                            <span className="text-[10px] font-bold text-on-surface-variant uppercase">Max Load</span>
                            <span className="text-[11px] font-bold text-on-surface">{faculty.max_weekly_load || 20} hrs/wk</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 border-t border-outline-variant/10 pt-1">
                          <div className="w-7 h-7 rounded-full bg-error-container/30 flex items-center justify-center text-error shrink-0">
                            <ShieldAlert className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex justify-between w-full">
                            <span className="text-[10px] font-bold text-on-surface-variant uppercase">Max Consec</span>
                            <span className="text-[11px] font-bold text-on-surface">{faculty.max_consecutive_classes || 3} classes</span>
                          </div>
                        </div>
                      </div>

                      <Link 
                        to={`/faculty/${faculty.id}/availability`}
                        className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary group/btn transition-colors border border-primary/20"
                      >
                        <span className="text-[11px] font-bold uppercase tracking-wider">Availability Matrix</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-1 transition-transform" />
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Edit Faculty" : "Add New Faculty"}>
        <form onSubmit={handleCreateOrUpdate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">First Name</label>
              <input 
                required
                type="text" 
                value={newFirstName} 
                onChange={(e) => setNewFirstName(e.target.value)}
                className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Last Name</label>
              <input 
                required
                type="text" 
                value={newLastName} 
                onChange={(e) => setNewLastName(e.target.value)}
                className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Employee Code</label>
              <input 
                required
                type="text" 
                value={newCode} 
                onChange={(e) => setNewCode(e.target.value)}
                className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                placeholder="e.g. FAC001"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Email (For Login)</label>
              <input 
                type="email" 
                value={newEmail} 
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                placeholder="Required for portal access"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Designation</label>
            <select 
              value={newDesignation}
              onChange={(e) => setNewDesignation(e.target.value)}
              className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
            >
              <option value="Professor">Professor</option>
              <option value="Associate Professor">Associate Professor</option>
              <option value="Assistant Professor">Assistant Professor</option>
              <option value="Lecturer">Lecturer</option>
              <option value="Teaching Assistant">Teaching Assistant</option>
            </select>
          </div>
          
          <div className="border-t border-outline-variant/30 pt-4 mt-2">
            <h4 className="text-sm font-bold text-on-surface mb-3 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" /> Timetable Constraints
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">Max Weekly Load (Hours)</label>
                <input 
                  required type="number" min="1" value={maxWeeklyLoad} 
                  onChange={(e) => setMaxWeeklyLoad(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">Max Consecutive Classes</label>
                <input 
                  required type="number" min="1" max="10" value={maxConsecutive} 
                  onChange={(e) => setMaxConsecutive(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                />
              </div>
            </div>
          </div>
          
          <div className="border-t border-outline-variant/30 pt-4 mt-2">
            <div className="flex justify-between items-end mb-2">
              <label className="block text-sm font-medium text-on-surface">Subjects Taught (Select Multiple)</label>
              <select 
                value={filterSemester}
                onChange={(e) => setFilterSemester(e.target.value)}
                className="w-1/3 rounded-xl border border-outline-variant/50 py-1 px-2 text-xs text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
              >
                <option value="">All Semesters</option>
                {[1,2,3,4,5,6,7,8].map(sem => (
                  <option key={sem} value={sem.toString()}>Semester {sem}</option>
                ))}
              </select>
            </div>
            <div className="max-h-40 overflow-y-auto border border-outline-variant/50 rounded-xl bg-surface-container-lowest p-2 space-y-1 custom-scrollbar">
              {subjects.filter(s => !filterSemester || s.semester === parseInt(filterSemester, 10)).length === 0 ? (
                <div className="text-sm text-outline p-2 italic text-center">No subjects available</div>
              ) : (
                subjects
                  .filter(s => !filterSemester || s.semester === parseInt(filterSemester, 10))
                  .map((subject) => (
                    <label key={subject.id} className="flex items-center justify-between p-2 hover:bg-surface-container/50 rounded-lg cursor-pointer transition-colors">
                      <div className="flex items-center gap-3">
                        <input 
                          type="checkbox"
                          checked={selectedSubjectIds.includes(subject.id)}
                          onChange={() => handleSubjectToggle(subject.id)}
                          className="w-4 h-4 rounded border-outline-variant/50 text-primary focus:ring-primary accent-primary"
                        />
                        <span className="text-sm font-medium text-on-surface">{subject.name} ({subject.code})</span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-secondary-container/50 text-on-secondary-container font-bold uppercase">Sem {subject.semester}</span>
                    </label>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 mt-6 border-t border-outline-variant/30 flex justify-end gap-3">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-on-surface-variant hover:bg-surface-container rounded-xl">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium bg-primary text-on-primary rounded-xl hover:bg-primary/90 shadow-sm">
              {editingId ? "Save Changes" : "Create Faculty"}
            </button>
          </div>
        </form>
      </Modal>

      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        entityName="Faculty"
        onSuccess={loadFaculty}
      />
    </div>
  );
}
