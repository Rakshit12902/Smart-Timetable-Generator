import { GraduationCap, Clock, Layers, Search, Plus, Trash2, Edit2, BookOpen, FileSpreadsheet } from 'lucide-react';
import { useState, useEffect } from 'react';
import Modal from '../components/Modal';
import ExcelImportModal from '../components/ExcelImportModal';
import { fetchApi, DEFAULT_INSTITUTION_ID } from '../api';
import { useAuthStore } from '../store/authStore';

export default function Programs() {
  const { contextId } = useAuthStore();
  const [programs, setPrograms] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newDuration, setNewDuration] = useState('4');
  const [newTotalSemesters, setNewTotalSemesters] = useState('8');
  const [loading, setLoading] = useState(true);

  // Use actual department id from auth context
  const departmentId = contextId; 

  useEffect(() => {
    loadPrograms();
  }, []);

  const loadPrograms = async () => {
    try {
      const data = await fetchApi('/programs/');
      // Filter for the current department (mocking logic here for UI purposes)
      // If we had a real department context, we'd only fetch or filter those.
      setPrograms(data); 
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
        duration_years: parseInt(newDuration, 10),
        total_semesters: parseInt(newTotalSemesters, 10),
        department_id: departmentId
      };

      if (editingId) {
        await fetchApi(`/programs/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await fetchApi('/programs/', { method: 'POST', body: JSON.stringify(payload) });
      }

      setIsModalOpen(false);
      resetForm();
      loadPrograms();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this program?")) return;
    try {
      await fetchApi(`/programs/${id}`, { method: 'DELETE' });
      loadPrograms();
    } catch (err) {
      console.error(err);
    }
  };

  const openEdit = (prog: any) => {
    setEditingId(prog.id);
    setNewName(prog.name);
    setNewCode(prog.code || '');
    setNewDuration(prog.duration_years.toString());
    setNewTotalSemesters((prog.total_semesters || 8).toString());
    setIsModalOpen(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setNewName('');
    setNewCode('');
    setNewDuration('4');
    setNewTotalSemesters('8');
  };

  const filteredPrograms = programs.filter(prog => 
    prog.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (prog.code && prog.code.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-8 pb-10 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">Academic Programs</h1>
          <p className="text-on-surface-variant mt-1">Manage degree programs, durations, and semesters for your department.</p>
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
            <Plus className="w-4 h-4" /> Add Program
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
            placeholder="Search programs..."
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {loading ? (
            <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
              Loading programs...
            </div>
          ) : filteredPrograms.length === 0 ? (
            <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
              No programs found. Try a different search or add a new program.
            </div>
          ) : (
            filteredPrograms.map((prog, index) => {
              const styles = [
                { card: 'bg-white dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconBg: 'bg-[#89a8b2] dark:bg-blue-500/30', iconColor: 'text-[#1a365d] dark:text-white', pillBg: 'bg-[#e2edf2] dark:bg-blue-400/20', pillText: 'text-[#2c5282] dark:text-blue-200' },
                { card: 'bg-white dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', blob: 'from-[#d4ecd9] dark:from-emerald-400/15', iconBg: 'bg-[#98c9a3] dark:bg-emerald-500/30', iconColor: 'text-[#1d4d29] dark:text-white', pillBg: 'bg-[#e6f4ea] dark:bg-emerald-400/20', pillText: 'text-[#276749] dark:text-emerald-200' },
                { card: 'bg-white dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', blob: 'from-[#fdf6e3] dark:from-purple-400/15', iconBg: 'bg-[#e0c082] dark:bg-purple-500/30', iconColor: 'text-[#5c4009] dark:text-white', pillBg: 'bg-[#fbf2d4] dark:bg-purple-400/20', pillText: 'text-[#744210] dark:text-purple-200' },
                { card: 'bg-white dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconBg: 'bg-[#d69fa8] dark:bg-rose-500/30', iconColor: 'text-[#5d1c28] dark:text-white', pillBg: 'bg-[#fce8eb] dark:bg-rose-400/20', pillText: 'text-[#97266d] dark:text-rose-200' },
              ];
              const style = styles[index % styles.length];

              return (
                <div key={prog.id} className={`flex flex-col p-6 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)] transition-all group relative overflow-hidden ${style.card}`}>
                  <div className={`absolute top-0 right-0 w-[250px] h-[250px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-2xl pointer-events-none`}></div>
                  
                  <div className="relative z-10 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-6">
                      <div className={`w-16 h-16 rounded-[1.25rem] flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconColor} shadow-inner`}>
                        <BookOpen className="w-8 h-8 stroke-[1.5]" />
                      </div>
                      
                      <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-surface-container/80 backdrop-blur rounded-xl p-1 shadow-none border border-outline-variant/20">
                        <button onClick={(e) => { e.stopPropagation(); openEdit(prog); }} className="p-1.5 text-on-surface-variant hover:text-primary rounded-lg hover:bg-primary-container/50 transition-colors" title="Edit">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleDelete(prog.id); }} className="p-1.5 text-on-surface-variant hover:text-error rounded-lg hover:bg-error-container/50 transition-colors" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    
                    <div className="mb-8">
                      <h4 className="text-xl font-bold text-on-surface leading-tight mb-3 line-clamp-2 pr-4">{prog.name}</h4>
                      {prog.code && (
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wider uppercase ${style.pillBg} ${style.pillText}`}>
                          {prog.code}
                        </span>
                      )}
                    </div>
                    
                    <div className="mt-auto">
                      <div className="bg-surface-container-lowest/50 rounded-2xl p-3 flex flex-col gap-2 border border-outline-variant/10 group-hover:bg-surface-container group-hover:shadow-none transition-all">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-secondary-container/50 flex items-center justify-center text-on-secondary-container shrink-0">
                            <Clock className="w-4 h-4" />
                          </div>
                          <span className="text-[11px] font-bold text-on-surface">{prog.duration_years} {prog.duration_years === 1 ? 'Year' : 'Years'} Duration</span>
                        </div>
                        <div className="flex items-center gap-3 pt-1 border-t border-outline-variant/10">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                            <Layers className="w-4 h-4" />
                          </div>
                          <span className="text-[11px] font-bold text-on-surface">{prog.total_semesters} Total Semesters</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? "Edit Program" : "Add New Program"}
      >
        <form onSubmit={handleCreateOrUpdate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Program Name *</label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              placeholder="e.g. Bachelor of Technology in CSE"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Program Code</label>
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              placeholder="e.g. BTECH-CSE"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Duration (Years) *</label>
              <input
                type="number"
                min="1"
                required
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
                className="w-full px-3 py-2 bg-surface-container border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-on-surface mb-1">Total Semesters *</label>
              <input
                type="number"
                min="1"
                required
                value={newTotalSemesters}
                onChange={(e) => setNewTotalSemesters(e.target.value)}
                className="w-full px-3 py-2 bg-surface-container border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-outline-variant/30">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-on-surface-variant bg-surface-container hover:bg-surface-container-high rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-on-primary bg-primary hover:bg-primary/90 rounded-xl transition-colors"
            >
              {editingId ? 'Save Changes' : 'Create Program'}
            </button>
          </div>
        </form>
      </Modal>

      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        entityName="Programs"
        onSuccess={loadPrograms}
      />
    </div>
  );
}
