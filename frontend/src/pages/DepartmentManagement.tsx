import React, { useState, useEffect } from 'react';
import { 
  Building2, Plus, Search, MoreVertical, Edit2, ShieldCheck, 
  Trash2, UserPlus, Users, ArrowLeft, Building, MapPin, 
  Clock, Calendar, AlertTriangle
} from 'lucide-react';

import { getDepartments, createDepartment, updateDepartment, deleteDepartment } from '../api';

/* Mock Data as per plan
const mockDepartments = [
  {
    id: 1,
    code: 'CSE',
    name: 'Computer Science & Engineering',
    hod: 'Dr. XYZ',
    admin: 'Mr. ABC',
    email: 'cse@college.edu',
    building: 'Block A',
    status: 'ACTIVE',
    created: '2025-01-15',
    updated: '2026-08-14'
  },
  {
    id: 2,
    code: 'ECE',
    name: 'Electronics & Communication',
    hod: 'Dr. John Doe',
    admin: 'Not Assigned',
    email: 'ece@college.edu',
    building: 'Block B',
    status: 'ACTIVE',
    created: '2025-02-10',
    updated: '2026-08-10'
  },
  {
    id: 3,
    code: 'ME',
    name: 'Mechanical Engineering',
    hod: 'Not Assigned',
    admin: 'Mr. PQR',
    email: 'me@college.edu',
    building: 'Block C',
    status: 'INACTIVE',
    created: '2025-03-22',
    updated: '2026-08-12'
  }
];
*/

export default function DepartmentManagement() {
  const [view, setView] = useState<'list' | 'detail' | 'create'>('list');
  const [selectedDept, setSelectedDept] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deptStats, setDeptStats] = useState<any>(null);

  useEffect(() => {
    fetchDepts();
  }, []);

  const fetchDepts = async () => {
    try {
      setLoading(true);
      const data = await getDepartments();
      setDepartments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const renderList = () => {
    const filteredDepts = departments.filter(d => 
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      d.code.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">Department Management</h1>
          <p className="text-sm text-on-surface-variant">Oversee all academic departments and their leadership.</p>
        </div>
        <button 
          onClick={handleCreateClick}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-xl font-medium hover:bg-primary/90 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Create Department
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 overflow-hidden">
        <div className="p-4 border-b border-outline-variant/30 flex justify-between items-center bg-surface-container-low/30">
          <div className="relative max-w-sm w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
            <input 
              type="text" 
              placeholder="Search departments..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-surface-container rounded-xl text-sm border border-outline-variant/30 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 outline-none transition-all text-on-surface"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-6">
          {loading ? (
            <div className="col-span-full p-12 text-center text-on-surface-variant">Loading departments...</div>
          ) : filteredDepts.length === 0 ? (
            <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
              No departments found.
            </div>
          ) : (
            filteredDepts.map((dept, index) => {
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
                  className={`relative overflow-hidden rounded-[2rem] transition-all duration-500 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 ${style.bg} hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)] group cursor-pointer`}
                  onClick={async () => {
                    setSelectedDept(dept);
                    setView('detail');
                    setDeptStats(null);
                    try {
                      const { getDepartmentStats } = await import('../api');
                      const stats = await getDepartmentStats(dept.id);
                      setDeptStats(stats);
                    } catch (e) {
                      console.error('Failed to load stats', e);
                    }
                  }}
                >
                  <div className={`absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-60 -translate-y-1/2 translate-x-1/3 blur-3xl pointer-events-none`}></div>
                  
                  <div className="relative p-8 z-10 flex flex-col h-full">
                    <div className="flex justify-start items-start mb-6">
                      <div className={`w-14 h-14 rounded-[1.25rem] bg-white/60 dark:bg-black/20 flex items-center justify-center shrink-0 ${style.iconColor} shadow-sm backdrop-blur-md border border-white/20 dark:border-white/5`}>
                        <Building2 className="w-7 h-7 stroke-[1.5]" />
                      </div>
                    </div>

                    <div className="mb-8">
                      <h3 className="text-2xl font-bold tracking-tight mb-2 pr-4 text-gray-900 dark:text-white leading-tight">
                        {dept.name}
                      </h3>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider bg-black/5 dark:bg-white/10 uppercase text-gray-700 dark:text-gray-300">
                          {dept.code}
                        </span>
                      </div>
                    </div>

                    <div className="mt-auto space-y-3">
                      <div className="bg-white/40 dark:bg-black/20 backdrop-blur-sm rounded-2xl p-4 border border-white/20 dark:border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold bg-white/60 dark:bg-white/10 ${style.iconColor}`}>
                            {dept.code.charAt(0)}
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-0.5">Head of Dept</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-white truncate max-w-[180px]" title={dept.hod || 'Not Assigned'}>{dept.hod || 'Not Assigned'}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end pt-2">
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity translate-x-4 group-hover:translate-x-0 duration-300">
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleEditClick(dept); }}
                            className="inline-flex items-center justify-center p-2 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/20 text-gray-700 dark:text-gray-300 transition-colors"
                            title="Edit Department"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleDelete(dept.id); }}
                            className="inline-flex items-center justify-center p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-colors"
                            title="Delete Department"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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
    </div>
  );
  };

  const [formData, setFormData] = useState({ id: '', code: '', name: '', is_active: true, description: '', hod: '', hod_name: '' });
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditing && formData.id) {
        await updateDepartment(formData.id, {
          code: formData.code,
          name: formData.name,
          hod: formData.hod,
          hod_name: formData.hod_name,
          is_active: formData.is_active,
          institution_id: "11111111-1111-1111-1111-111111111111" // Hardcoded for Phase 1 as per plan
        });
      } else {
        await createDepartment({
          code: formData.code,
          name: formData.name,
          hod: formData.hod,
          hod_name: formData.hod_name,
          is_active: formData.is_active,
          institution_id: "11111111-1111-1111-1111-111111111111" // Hardcoded for Phase 1 as per plan
        });
      }
      setView('list');
      fetchDepts();
    } catch(err) {
      console.error(err);
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this department?")) return;
    try {
      setIsDeleting(id);
      await deleteDepartment(id);
      fetchDepts();
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeleting(null);
    }
  };

  const handleEditClick = (dept: any) => {
    setFormData({
      id: dept.id,
      code: dept.code,
      name: dept.name,
      hod: dept.hod || '',
      hod_name: '',
      is_active: dept.is_active,
      description: dept.description || ''
    });
    setIsEditing(true);
    setView('create');
  };

  const handleCreateClick = () => {
    setFormData({ id: '', code: '', name: '', hod: '', hod_name: '', is_active: true, description: '' });
    setIsEditing(false);
    setView('create');
  };

  const renderForm = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center gap-4 border-b border-outline-variant/30 pb-4">
        <button onClick={() => setView('list')} className="p-2 hover:bg-surface-container rounded-xl text-on-surface-variant transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-on-surface">Create Department</h1>
          <p className="text-sm text-on-surface-variant">Add a new department to the system.</p>
        </div>
      </div>
      
      <form onSubmit={handleCreate} className="max-w-2xl bg-surface-container rounded-2xl p-6 border border-outline-variant/30 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-on-surface">Department Code</label>
            <input 
              required
              type="text" 
              placeholder="e.g. CSE"
              value={formData.code}
              onChange={(e) => setFormData({...formData, code: e.target.value})}
              className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-on-surface"
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-semibold text-on-surface">Department Name</label>
            <input 
              required
              type="text" 
              placeholder="e.g. Computer Science"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-on-surface"
            />
          </div>
          
          <div className="col-span-1 md:col-span-2 space-y-2">
            <label className="text-sm font-semibold text-on-surface flex items-center gap-2">
               HOD Email (Auto-provisions Dept Admin Account)
            </label>
            <input 
              type="email" 
              placeholder="e.g. hod.cse@college.edu"
              value={formData.hod}
              onChange={(e) => setFormData({...formData, hod: e.target.value})}
              className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-on-surface"
            />
            <p className="text-xs text-on-surface-variant">An email will be sent with a setup code to this address.</p>
          </div>

          <div className="col-span-1 md:col-span-2 space-y-2">
            <label className="text-sm font-semibold text-on-surface flex items-center gap-2">
               HOD Profile Name
            </label>
            <input 
              type="text" 
              placeholder="e.g. Dr. Alan Turing"
              value={formData.hod_name}
              onChange={(e) => setFormData({...formData, hod_name: e.target.value})}
              className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-on-surface"
            />
          </div>
        </div>

          <div className="col-span-1 md:col-span-2 space-y-2">
          <label className="text-sm font-semibold text-on-surface">Description (Optional)</label>
          <textarea 
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            className="w-full px-4 py-2 bg-surface-container-low border border-outline-variant/50 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-on-surface resize-none"
          />
        </div>



        <div className="flex justify-end gap-3 pt-4">
          <button type="button" onClick={() => setView('list')} className="px-5 py-2 rounded-xl text-sm font-medium text-on-surface-variant hover:bg-surface-container-highest transition-colors">
            Cancel
          </button>
          <button type="submit" className="px-5 py-2 rounded-xl text-sm font-medium bg-primary text-on-primary hover:bg-primary/90 transition-colors shadow-sm">
            Create Department
          </button>
        </div>
      </form>
    </div>
  );

  const renderDetail = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center gap-4 border-b border-outline-variant/30 pb-4">
        <button onClick={() => setView('list')} className="p-2 hover:bg-surface-container rounded-xl text-on-surface-variant transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-on-surface">{selectedDept.name}</h1>
            <h1 className="text-2xl font-bold text-on-surface">{selectedDept.name}</h1>
          </div>
          <p className="text-sm text-on-surface-variant flex items-center gap-2 mt-1">
            <Building className="w-4 h-4" /> {selectedDept.code} • {selectedDept.email}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-surface-container rounded-2xl p-6 border border-outline-variant/30">
            <h3 className="text-lg font-bold text-on-surface mb-4">Leadership & Assignments</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/30 sm:col-span-2">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2 text-on-surface-variant">
                    <UserPlus className="w-4 h-4" />
                    <span className="text-sm font-semibold">Head of Department (Administrator)</span>
                  </div>
                  <button className="text-primary text-xs font-semibold hover:underline" onClick={() => { setView('create'); setIsEditing(true); setFormData({ id: selectedDept.id, code: selectedDept.code, name: selectedDept.name, hod: selectedDept.hod || '', hod_name: '', is_active: true, description: '' }); }}>Change</button>
                </div>
                <p className="text-lg font-bold text-on-surface">{selectedDept.hod || 'Not Assigned'}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-surface-container rounded-2xl p-6 border border-outline-variant/30">
            <h3 className="text-lg font-bold text-on-surface mb-4">Overview</h3>
            <ul className="space-y-4">
              <li className="flex justify-between items-center text-sm">
                <span className="text-on-surface-variant flex items-center gap-2"><Users className="w-4 h-4" /> Faculty Count</span>
                <span className="font-bold text-on-surface">{deptStats ? deptStats.faculty_count : 'Loading...'}</span>
              </li>
              <li className="flex justify-between items-center text-sm">
                <span className="text-on-surface-variant flex items-center gap-2"><Building2 className="w-4 h-4" /> Programs</span>
                <span className="font-bold text-on-surface">{deptStats ? deptStats.program_count : 'Loading...'}</span>
              </li>
              <li className="flex justify-between items-center text-sm">
                <span className="text-on-surface-variant flex items-center gap-2"><Building className="w-4 h-4" /> Rooms & Labs</span>
                <span className="font-bold text-on-surface">{deptStats ? deptStats.room_count : 'Loading...'}</span>
              </li>
            </ul>
          </div>

          <div className="bg-surface-container rounded-2xl p-6 border border-outline-variant/30 text-sm">
            <div className="flex justify-between items-center mb-3">
              <span className="text-on-surface-variant flex items-center gap-2"><Clock className="w-4 h-4" /> Created</span>
              <span className="font-medium text-on-surface">{new Date(selectedDept.created_at).toLocaleDateString()}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-on-surface-variant flex items-center gap-2"><Calendar className="w-4 h-4" /> Last Updated</span>
              <span className="font-medium text-on-surface">{new Date(selectedDept.updated_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full">
      {view === 'list' && renderList()}
      {view === 'detail' && renderDetail()}
      {view === 'create' && renderForm()}
    </div>
  );
}
