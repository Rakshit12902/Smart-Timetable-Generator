import { Users, Mail, Phone, Briefcase, Plus, MoreVertical, Edit2, Trash2, ArrowRight, Building2, UserCircle, BookOpen, CheckCircle2, Microscope, Atom, Cpu, Code, PenTool, Search, ChevronDown } from 'lucide-react';
import { useState, useEffect } from 'react';
import Modal from '../components/Modal';
import SearchableSelect from '../components/SearchableSelect';
import { fetchApi, DEFAULT_INSTITUTION_ID } from '../api';

export default function Faculty() {
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedDeptId, setExpandedDeptId] = useState<string | null>(null);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newDesignation, setNewDesignation] = useState('Professor');
  const [newDeptId, setNewDeptId] = useState('');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [filterSemester, setFilterSemester] = useState<string>('');
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFaculty();
    loadDepartments();
    loadSubjects();
  }, []);

  const loadFaculty = async () => {
    try {
      const data = await fetchApi('/faculty/');
      setFacultyList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  
  const loadDepartments = async () => {
    try {
      const data = await fetchApi('/departments/');
      setDepartments(data);
      if (data.length > 0 && !newDeptId) {
        setNewDeptId(data[0].id);
      }
    } catch (err) {
      console.error(err);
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
    if (!newDeptId) {
      alert("Please select a department first.");
      return;
    }
    
    try {
      const payload = {
        employee_code: newCode,
        first_name: newFirstName,
        last_name: newLastName,
        email: newEmail,
        designation: newDesignation,
        institution_id: DEFAULT_INSTITUTION_ID,
        department_id: newDeptId,
        subject_ids: selectedSubjectIds
      };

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
    setNewDeptId(faculty.department_id);
    setSelectedSubjectIds(faculty.subject_ids || []);
    setIsModalOpen(true);
  };

  const resetForm = () => {
    setEditingId(null);
    setNewFirstName('');
    setNewLastName('');
    setNewEmail('');
    setNewCode('');
    setNewDesignation('Professor');
    setSelectedSubjectIds([]);
    setFilterSemester('');
    if (departments.length > 0) {
      setNewDeptId(departments[0].id);
    }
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

  const groupedFaculty = departments.map(dept => ({
    department: dept,
    faculty: filteredFaculty.filter(f => f.department_id === dept.id)
  })).filter(group => group.faculty.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-background tracking-tight">Faculty Directory</h1>
          <p className="text-sm text-on-surface-variant mt-1">Manage teaching staff, their subjects, and constraints.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-xl text-sm font-medium hover:bg-primary-fixed-variant shadow-none transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" /> Add Faculty
        </button>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl shadow-none overflow-hidden">
        <div className="p-4 border-b border-outline-variant/30 flex flex-col sm:flex-row justify-between gap-4 bg-surface-container-low/50">
          <div className="relative max-w-md w-full">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-on-surface-variant" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border-none rounded-xl bg-surface shadow-none ring-1 ring-inset ring-outline-variant/30 text-on-surface placeholder:text-on-surface-variant focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6"
              placeholder="Search faculty by name or code..."
            />
          </div>
        </div>
      </div>
        
      {!expandedDeptId ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {loading ? (
            <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
              Loading faculty...
            </div>
          ) : groupedFaculty.length === 0 ? (
            <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
              No faculty found matching your search.
            </div>
          ) : (
            groupedFaculty.map((group, index) => {
              const styles = [
                { bg: 'bg-[#f4f7f6] dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', badgeBg: 'bg-[#e2f0e9] dark:bg-blue-400/20', badgeText: 'text-[#3d7a5d] dark:text-blue-200', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconColor: 'text-[#458b6e] dark:text-blue-200' },
                { bg: 'bg-[#f8f6f0] dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', badgeBg: 'bg-[#f0e8d5] dark:bg-emerald-400/20', badgeText: 'text-[#8b6f38] dark:text-emerald-200', blob: 'from-[#f5eedc] dark:from-emerald-400/15', iconColor: 'text-[#a68645] dark:text-emerald-200' },
                { bg: 'bg-[#f4f6f8] dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', badgeBg: 'bg-[#e0eaf3] dark:bg-purple-400/20', badgeText: 'text-[#3d5a80] dark:text-purple-200', blob: 'from-[#e4ecf4] dark:from-purple-400/15', iconColor: 'text-[#4b6d99] dark:text-purple-200' },
                { bg: 'bg-[#f9f3f4] dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', badgeBg: 'bg-[#f3dfe2] dark:bg-rose-400/20', badgeText: 'text-[#8b404d] dark:text-rose-200', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconColor: 'text-[#a84d5d] dark:text-rose-200' },
              ];
              const style = styles[index % styles.length];
              
              const getDesc = (name: string) => {
                const lower = name.toLowerCase();
                if (lower.includes('computer') || lower.includes('software')) return "Architecting the future through innovation, code, and intelligent systems. Develop the skills to build tomorrow's technology.";
                if (lower.includes('math')) return "Unlocking the universal language of logic, patterns, and structure. Develop deep analytical and problem-solving capabilities.";
                if (lower.includes('bio')) return "Exploring the complexities of life from molecular structures to ecosystems. Pushing the boundaries of medical and natural sciences.";
                if (lower.includes('chem')) return "Investigating the fundamental building blocks of matter and their interactions. Shaping the future of materials and medicine.";
                if (lower.includes('mechanic')) return "Designing and building the physical machines that power our modern world. From robotics to sustainable energy systems.";
                return "Advancing knowledge and fostering innovation through excellence in academic pursuit and collaborative research.";
              };
              
              const getIcon = (name: string) => {
                const lower = name.toLowerCase();
                if (lower.includes('computer')) return <Cpu className="w-12 h-12 stroke-[1.5]" />;
                if (lower.includes('software')) return <Code className="w-12 h-12 stroke-[1.5]" />;
                if (lower.includes('math')) return <PenTool className="w-12 h-12 stroke-[1.5]" />;
                if (lower.includes('bio')) return <Microscope className="w-12 h-12 stroke-[1.5]" />;
                if (lower.includes('chem')) return <Atom className="w-12 h-12 stroke-[1.5]" />;
                return <Building2 className="w-12 h-12 stroke-[1.5]" />;
              };

              return (
                <div 
                  key={group.department.id} 
                  className={`relative overflow-hidden rounded-[2rem] transition-all duration-500 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 ${style.bg} hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)]`}
                >
                  <div className={`absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-3xl pointer-events-none`}></div>
                  
                  <div className="relative p-8 sm:p-10 z-10 flex flex-col h-full">
                    <div className="flex justify-between items-start">
                      <div className="max-w-[65%]">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${style.badgeBg} ${style.badgeText}`}>
                          {group.faculty.length} Active {group.faculty.length === 1 ? 'Member' : 'Members'}
                        </span>
                        
                        <h3 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mt-5 mb-4 tracking-tight leading-tight">
                          {group.department.name}
                        </h3>
                        
                        <p className="text-sm text-on-surface-variant leading-relaxed font-medium mb-8">
                          {getDesc(group.department.name)}
                        </p>
                      </div>
                      
                      <div className={`hidden sm:flex absolute right-10 top-10 w-28 h-28 rounded-[1.5rem] bg-white dark:bg-surface-container shadow-[0_15px_35px_rgb(0,0,0,0.1)] items-center justify-center ${style.iconColor} ring-1 ring-black/5 transform rotate-3 hover:rotate-6 transition-transform duration-300`}>
                        {getIcon(group.department.name)}
                      </div>
                    </div>
                    
                    <div className="mt-auto pt-4">
                      <button 
                        onClick={() => setExpandedDeptId(group.department.id)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-black/5 hover:bg-black/10 text-on-surface text-sm font-bold transition-all group"
                      >
                        Explore Faculty 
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
            onClick={() => setExpandedDeptId(null)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-medium text-sm transition-colors"
          >
            <ArrowRight className="w-4 h-4 rotate-180" /> Back to Departments
          </button>
          
          {(() => {
            const group = groupedFaculty.find(g => g.department.id === expandedDeptId);
            if (!group) return null;
            return (
              <div className="space-y-8">
                <div className="bg-surface-container rounded-[1.5rem] p-6 sm:p-8 flex items-center gap-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/10 to-transparent rounded-full opacity-40 -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
                  
                  <div className="relative">
                    <div className="w-20 h-20 rounded-[1.25rem] bg-surface-container text-on-surface flex items-center justify-center shadow-lg">
                      <UserCircle className="w-10 h-10 stroke-[1.5]" />
                    </div>
                    <div className="absolute -bottom-2 -right-2 bg-surface-container rounded-full p-0.5">
                      <CheckCircle2 className="w-6 h-6 text-green-500 fill-green-100" />
                    </div>
                  </div>
                  
                  <div className="flex flex-col relative z-10">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-outline mb-1">
                      Department Faculty
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
                      {group.department.name}
                    </h2>
                    <div className="flex items-center gap-2 mt-2 text-sm font-medium text-on-surface-variant">
                      <Users className="w-4 h-4" /> {group.faculty.length} {group.faculty.length === 1 ? 'member' : 'members'}
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {group.faculty.map((faculty, index) => {
                    const styles = [
                      { card: 'bg-white dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconBg: 'bg-[#89a8b2] dark:bg-blue-500/30', iconColor: 'text-[#1a365d] dark:text-white', pillBg: 'bg-[#e2edf2] dark:bg-blue-400/20', pillText: 'text-[#2c5282] dark:text-blue-200' },
                      { card: 'bg-white dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', blob: 'from-[#d4ecd9] dark:from-emerald-400/15', iconBg: 'bg-[#98c9a3] dark:bg-emerald-500/30', iconColor: 'text-[#1d4d29] dark:text-white', pillBg: 'bg-[#e6f4ea] dark:bg-emerald-400/20', pillText: 'text-[#276749] dark:text-emerald-200' },
                      { card: 'bg-white dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', blob: 'from-[#fdf6e3] dark:from-purple-400/15', iconBg: 'bg-[#e0c082] dark:bg-purple-500/30', iconColor: 'text-[#5c4009] dark:text-white', pillBg: 'bg-[#fbf2d4] dark:bg-purple-400/20', pillText: 'text-[#744210] dark:text-purple-200' },
                      { card: 'bg-white dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconBg: 'bg-[#d69fa8] dark:bg-rose-500/30', iconColor: 'text-[#5d1c28] dark:text-white', pillBg: 'bg-[#fce8eb] dark:bg-rose-400/20', pillText: 'text-[#97266d] dark:text-rose-200' },
                    ];
                    const style = styles[index % styles.length];

                    return (
                      <div key={faculty.id} className={`flex flex-col p-6 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)] transition-all group relative overflow-hidden ${style.card}`}>
                        <div className={`absolute top-0 right-0 w-[250px] h-[250px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-2xl pointer-events-none`}></div>
                        
                        <div className="relative z-10 flex flex-col h-full">
                          <div className="flex justify-between items-start mb-6">
                            <div className={`w-16 h-16 rounded-[1.25rem] flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconColor} shadow-inner text-2xl font-bold`}>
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
                          
                          <div className="mb-8">
                            <h4 className="text-xl font-bold text-gray-900 dark:text-white leading-tight mb-3 pr-4">{faculty.first_name} {faculty.last_name}</h4>
                            <div className="flex gap-2">
                              <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wider ${style.pillBg} ${style.pillText}`}>
                                {faculty.employee_code}
                              </span>
                              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wider bg-surface-container-high text-on-surface-variant">
                                {faculty.designation}
                              </span>
                            </div>
                          </div>
                          
                          <div className="mt-auto">
                            <div className="bg-surface-container-lowest/50 rounded-2xl p-3 flex flex-col gap-2 border border-outline-variant/10 group-hover:bg-surface-container group-hover:shadow-none transition-all">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-secondary-container/50 flex items-center justify-center text-on-secondary-container shrink-0">
                                  <BookOpen className="w-4 h-4" />
                                </div>
                                <span className="text-[11px] font-bold text-on-surface line-clamp-2" title={faculty.subject_ids?.map((id: string) => subjects.find(s => s.id === id)?.name).join(", ")}>
                                  {faculty.subject_ids?.length > 0 
                                    ? faculty.subject_ids.map((id: string) => subjects.find(s => s.id === id)?.name || "Unknown").join(", ")
                                    : <span className="italic text-outline">No subjects assigned</span>}
                                </span>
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Edit Faculty" : "Add New Faculty"}>
        <form onSubmit={handleCreateOrUpdate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-on-surface">First Name</label>
              <input 
                required
                type="text" 
                value={newFirstName} 
                onChange={(e) => setNewFirstName(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-on-surface">Last Name</label>
              <input 
                required
                type="text" 
                value={newLastName} 
                onChange={(e) => setNewLastName(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-on-surface">Employee Code</label>
              <input 
                required
                type="text" 
                value={newCode} 
                onChange={(e) => setNewCode(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary"
                placeholder="e.g. FAC001"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-on-surface">Email (For Login)</label>
              <input 
                type="email" 
                value={newEmail} 
                onChange={(e) => setNewEmail(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary"
                placeholder="Required for portal access"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Designation</label>
            <SearchableSelect 
              value={newDesignation} 
              onChange={(val) => setNewDesignation(val)} 
              options={[
                { value: 'Professor', label: 'Professor' },
                { value: 'Associate Professor', label: 'Associate Professor' },
                { value: 'Assistant Professor', label: 'Assistant Professor' },
                { value: 'Lecturer', label: 'Lecturer' },
                { value: 'Teaching Assistant', label: 'Teaching Assistant' },
              ]}
              placeholder="Select Designation"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Department</label>
            <SearchableSelect 
              value={newDeptId} 
              onChange={(val) => setNewDeptId(val)} 
              options={departments.map(d => ({ value: d.id, label: d.name }))}
              placeholder="Select Department"
            />
          </div>
          
          <div>
            <div className="flex justify-between items-end mb-2">
              <label className="block text-sm font-medium text-on-surface">Subjects Taught (Select Multiple)</label>
              <SearchableSelect 
                value={filterSemester}
                onChange={(val) => setFilterSemester(val)}
                options={[
                  { value: '', label: 'All Semesters' },
                  ...[1,2,3,4,5,6,7,8,9,10].map(sem => ({ value: sem.toString(), label: `Semester ${sem}` }))
                ]}
                className="w-1/3"
                placeholder="All Semesters"
              />
            </div>
            <div className="max-h-40 overflow-y-auto border border-outline-variant/50 rounded-xl bg-surface-container-lowest p-2 space-y-1">
              {subjects.filter(s => (s.department_id === newDeptId || !newDeptId) && (!filterSemester || s.semester === parseInt(filterSemester, 10))).length === 0 ? (
                <div className="text-sm text-outline p-2">No subjects available for this selection</div>
              ) : (
                subjects
                  .filter(s => (s.department_id === newDeptId || !newDeptId) && (!filterSemester || s.semester === parseInt(filterSemester, 10)))
                  .map((subject) => (
                    <label key={subject.id} className="flex items-center justify-between p-2 hover:bg-surface-container/50 rounded-lg cursor-pointer">
                      <div className="flex items-center gap-2">
                        <input 
                          type="checkbox"
                          checked={selectedSubjectIds.includes(subject.id)}
                          onChange={() => handleSubjectToggle(subject.id)}
                          className="rounded border-outline-variant/50 text-primary focus:ring-primary"
                        />
                        <span className="text-sm text-on-surface">{subject.name} ({subject.code})</span>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container">Sem {subject.semester}</span>
                    </label>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-on-surface-variant hover:bg-surface-container rounded-xl">
              Cancel
            </button>
            <button type="submit" disabled={!newDeptId} className="px-4 py-2 text-sm font-medium bg-primary text-on-primary rounded-xl hover:bg-primary-fixed-variant disabled:opacity-50">
              {editingId ? "Save Changes" : "Create Faculty"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
