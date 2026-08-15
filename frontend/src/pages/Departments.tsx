import { Building2, Search, Plus, MoreVertical, Edit2, Trash2, ArrowRight, BookOpen, Clock, Users, GraduationCap } from 'lucide-react';
import { useState, useEffect } from 'react';
import Modal from '../components/Modal';
import { fetchApi, DEFAULT_INSTITUTION_ID } from '../api';
import { useAuthStore } from '../store/authStore';
import DepartmentManagement from './DepartmentManagement';

export default function Departments() {
  const { role } = useAuthStore();
  
  if (role === 'SuperAdmin') {
    return <DepartmentManagement />;
  }

  const [departments, setDepartments] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newHod, setNewHod] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    try {
      const data = await fetchApi('/departments/');
      setDepartments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: newName,
        code: newCode,
        hod: newHod,
        institution_id: DEFAULT_INSTITUTION_ID
      };

      if (editingId) {
        await fetchApi(`/departments/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await fetchApi('/departments/', { method: 'POST', body: JSON.stringify(payload) });
      }

      setIsModalOpen(false);
      resetForm();
      loadDepartments();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this department?")) return;
    try {
      await fetchApi(`/departments/${id}`, { method: 'DELETE' });
      loadDepartments();
    } catch (err) {
      console.error(err);
    }
  };

  const openEdit = (dept: any) => {
    setEditingId(dept.id);
    setNewName(dept.name);
    setNewCode(dept.code);
    setNewHod(dept.hod || '');
    setIsModalOpen(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setNewName('');
    setNewCode('');
    setNewHod('');
  };

  const filteredDepartments = departments.filter(dept => 
    dept.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    dept.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-background tracking-tight">Academic Departments</h1>
          <p className="text-sm text-on-surface-variant mt-1">Manage departments, programs, and head of departments.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-xl text-sm font-medium hover:bg-primary-fixed-variant shadow-none transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" /> Add Department
        </button>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-none overflow-hidden">
        <div className="p-4 border-b border-outline-variant/30 flex flex-col sm:flex-row justify-between gap-4">
          <div className="relative max-w-md w-full">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-outline" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-outline-variant/50 rounded-xl bg-surface-container-lowest text-on-surface placeholder:text-outline focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6"
              placeholder="Search departments..."
            />
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-6">
          {loading ? (
            <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
              Loading departments...
            </div>
          ) : filteredDepartments.length === 0 ? (
            <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
              No departments found matching your search.
            </div>
          ) : (
            filteredDepartments.map((dept, index) => {
              const styles = [
                { bg: 'bg-[#f4f7f6] dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', badgeBg: 'bg-[#e2f0e9] dark:bg-blue-400/20', badgeText: 'text-[#3d7a5d] dark:text-blue-200', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconColor: 'text-[#458b6e] dark:text-blue-200' },
                { bg: 'bg-[#f8f6f0] dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', badgeBg: 'bg-[#f0e8d5] dark:bg-emerald-400/20', badgeText: 'text-[#8b6f38] dark:text-emerald-200', blob: 'from-[#f5eedc] dark:from-emerald-400/15', iconColor: 'text-[#a68645] dark:text-emerald-200' },
                { bg: 'bg-[#f4f6f8] dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', badgeBg: 'bg-[#e0eaf3] dark:bg-purple-400/20', badgeText: 'text-[#3d5a80] dark:text-purple-200', blob: 'from-[#e4ecf4] dark:from-purple-400/15', iconColor: 'text-[#4b6d99] dark:text-purple-200' },
                { bg: 'bg-[#f9f3f4] dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', badgeBg: 'bg-[#f3dfe2] dark:bg-rose-400/20', badgeText: 'text-[#8b404d] dark:text-rose-200', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconColor: 'text-[#a84d5d] dark:text-rose-200' },
              ];
              const style = styles[index % styles.length];

              return (
                <div 
                  key={dept.id} 
                  className={`relative overflow-hidden rounded-[2rem] transition-all duration-500 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 ${style.bg} hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)] group`}
                >
                  <div className={`absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-3xl pointer-events-none`}></div>
                  
                  <div className="relative p-8 sm:p-10 z-10 flex flex-col h-full">
                    <div className="flex justify-between items-start">
                      <div className="max-w-[65%]">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${style.badgeBg} ${style.badgeText}`}>
                          {dept.code}
                        </span>
                        
                        <h3 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mt-5 mb-4 tracking-tight leading-tight">
                          {dept.name}
                        </h3>
                        
                        <div className="flex flex-col gap-2 mt-4 text-sm text-on-surface-variant font-medium">
                          {dept.hod && (
                            <span className="flex items-center gap-2">
                              <Users className="w-4 h-4 text-outline" />
                              HOD: {dept.hod}
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex flex-col gap-2 items-end">
                        <div className={`hidden sm:flex w-24 h-24 rounded-[1.25rem] bg-white dark:bg-surface-container shadow-[0_15px_35px_rgb(0,0,0,0.1)] items-center justify-center ${style.iconColor} ring-1 ring-black/5 transform rotate-3 group-hover:rotate-6 transition-transform duration-300`}>
                          <Building2 className="w-10 h-10 stroke-[1.5]" />
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-auto pt-8 flex gap-3">
                      <button 
                        onClick={() => openEdit(dept)}
                        className="inline-flex items-center justify-center p-3 rounded-2xl bg-black/5 hover:bg-black/10 text-gray-900 dark:text-on-surface transition-all"
                        title="Edit Department"
                      >
                        <Edit2 className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => handleDelete(dept.id)}
                        className="inline-flex items-center justify-center p-3 rounded-2xl bg-black/5 hover:bg-error/10 text-gray-900 dark:text-on-surface hover:text-error transition-all"
                        title="Delete Department"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Edit Department" : "Add New Department"}>
        <form onSubmit={handleCreateOrUpdate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-on-surface">Department Name</label>
            <input 
              required
              type="text" 
              value={newName} 
              onChange={(e) => setNewName(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary"
              placeholder="e.g. Computer Science"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface">Department Code</label>
            <input 
              required
              type="text" 
              value={newCode} 
              onChange={(e) => setNewCode(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary"
              placeholder="e.g. CS"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface">Head of Department (HOD)</label>
            <input 
              type="text" 
              value={newHod} 
              onChange={(e) => setNewHod(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary"
              placeholder="e.g. Dr. Amit Sharma"
            />
          </div>
          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-on-surface-variant hover:bg-surface-container rounded-xl">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium bg-primary text-on-primary rounded-xl hover:bg-primary-fixed-variant">
              {editingId ? "Save Changes" : "Create Department"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
