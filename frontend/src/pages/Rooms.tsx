import { Search, Plus, Edit2, Trash2, DoorOpen, MonitorPlay, Users, Building2, Monitor, Mic, BookOpen, ArrowRight, CheckCircle2, FlaskConical, FileSpreadsheet } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Modal from '../components/Modal';
import ExcelImportModal from '../components/ExcelImportModal';
import SearchableSelect from '../components/SearchableSelect';
import { fetchApi, DEFAULT_INSTITUTION_ID, DEFAULT_BUILDING_ID } from '../api';

export default function Rooms() {
  const [rooms, setRooms] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedType, setExpandedType] = useState<string | null>(null);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newCapacity, setNewCapacity] = useState('30');
  const [newType, setNewType] = useState('Theory');
  const [newDeptId, setNewDeptId] = useState('');
  const [newHasProjector, setNewHasProjector] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRooms();
    loadDepartments();
  }, []);

  const loadRooms = async () => {
    try {
      const data = await fetchApi('/rooms/');
      setRooms(data);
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
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      const payload: any = {
        room_number: newRoomNumber,
        capacity: parseInt(newCapacity, 10),
        type: newType,
        department_id: newDeptId || null,
        has_projector: newHasProjector,
        has_smart_board: false
      };

      if (editingId) {
        await fetchApi(`/rooms/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await fetchApi('/rooms/', { method: 'POST', body: JSON.stringify(payload) });
      }

      setIsModalOpen(false);
      resetForm();
      loadRooms();
    } catch (err: any) {
      const msg = (err.message || 'Failed to save room').replace(/^API call failed:\s*/i, '');
      setFormError(msg);
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this room?")) return;
    try {
      await fetchApi(`/rooms/${id}`, { method: 'DELETE' });
      loadRooms();
    } catch (err) {
      console.error(err);
    }
  };

  const openEdit = (room: any) => {
    setFormError(null);
    setEditingId(room.id);
    setNewRoomNumber(room.room_number);
    setNewCapacity(room.capacity.toString());
    setNewType(room.type);
    setNewDeptId(room.department_id || '');
    setNewHasProjector(room.has_projector);
    setIsModalOpen(true);
  };

  const resetForm = () => {
    setFormError(null);
    setEditingId(null);
    setNewRoomNumber('');
    setNewCapacity('30');
    setNewType('Theory');
    setNewDeptId('');
    setNewHasProjector(false);
  };

  const filteredRooms = rooms.filter(room => 
    room.room_number.toLowerCase().includes(searchQuery.toLowerCase()) || 
    room.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRoomGroup = (type: string) => {
    const t = (type || '').toLowerCase();
    if (t.includes('lab')) return 'Laboratory';
    if (t.includes('seminar') || t.includes('hall')) return 'Seminar';
    return 'Theory'; // Default fallback
  };

  const groupedRooms = [
    { type: 'Theory', name: 'Classrooms', desc: 'Standard lecture halls and tutorial spaces designed for theoretical instruction and group learning.', rooms: filteredRooms.filter(r => getRoomGroup(r.type) === 'Theory') },
    { type: 'Laboratory', name: 'Laboratories', desc: 'Specialized spaces equipped with instruments and technology for practical, hands-on experiments.', rooms: filteredRooms.filter(r => getRoomGroup(r.type) === 'Laboratory') },
    { type: 'Seminar', name: 'Seminar Halls', desc: 'Large auditoriums and multi-purpose halls designed for guest lectures, events, and large gatherings.', rooms: filteredRooms.filter(r => getRoomGroup(r.type) === 'Seminar') }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-background tracking-tight">Rooms & Labs</h1>
          <p className="text-sm text-on-surface-variant mt-1">Manage physical infrastructure and capacity.</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-2 bg-surface-container-high text-on-surface px-4 py-2 rounded-xl text-sm font-medium hover:bg-surface-container-highest shadow-none transition-all active:scale-95 border border-outline-variant/30"
          >
            <FileSpreadsheet className="w-4 h-4" /> Import Excel
          </button>
          <button 
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-xl text-sm font-medium hover:bg-primary-fixed-variant shadow-none transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" /> Add Room
          </button>
        </div>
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
              placeholder="Search rooms..."
            />
          </div>
        </div>
        
        {!expandedType ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-6">
            {loading ? (
              <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
                Loading rooms...
              </div>
            ) : groupedRooms.length === 0 ? (
              <div className="col-span-full p-12 text-center text-on-surface-variant bg-surface-container-lowest rounded-3xl border border-outline-variant/30 shadow-none">
                No rooms found matching your search.
              </div>
            ) : (
              groupedRooms.map((group, index) => {
                const styles = [
                  { bg: 'bg-[#f4f7f6] dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', badgeBg: 'bg-[#e2f0e9] dark:bg-blue-400/20', badgeText: 'text-[#3d7a5d] dark:text-blue-200', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconColor: 'text-[#458b6e] dark:text-blue-200' },
                  { bg: 'bg-[#f8f6f0] dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', badgeBg: 'bg-[#f0e8d5] dark:bg-emerald-400/20', badgeText: 'text-[#8b6f38] dark:text-emerald-200', blob: 'from-[#f5eedc] dark:from-emerald-400/15', iconColor: 'text-[#a68645] dark:text-emerald-200' },
                  { bg: 'bg-[#f4f6f8] dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', badgeBg: 'bg-[#e0eaf3] dark:bg-purple-400/20', badgeText: 'text-[#3d5a80] dark:text-purple-200', blob: 'from-[#e4ecf4] dark:from-purple-400/15', iconColor: 'text-[#4b6d99] dark:text-purple-200' },
                ];
                const style = styles[index % styles.length];
                
                const getIcon = (type: string) => {
                  if (type === 'Theory') return <DoorOpen className="w-12 h-12 stroke-[1.5]" />;
                  if (type === 'Laboratory') return <FlaskConical className="w-12 h-12 stroke-[1.5]" />;
                  if (type === 'Seminar') return <Users className="w-12 h-12 stroke-[1.5]" />;
                  return <DoorOpen className="w-12 h-12 stroke-[1.5]" />;
                };
  
                return (
                  <div 
                    key={group.type} 
                    className={`relative overflow-hidden rounded-[2rem] transition-all duration-500 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 ${style.bg} hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)]`}
                  >
                    <div className={`absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-3xl pointer-events-none`}></div>
                    
                    <div className="relative p-8 sm:p-10 z-10 flex flex-col h-full">
                      <div className="flex justify-between items-start">
                        <div className="max-w-[65%]">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${style.badgeBg} ${style.badgeText}`}>
                            {group.rooms.length} Active {group.rooms.length === 1 ? 'Room' : 'Rooms'}
                          </span>
                          
                          <h3 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mt-5 mb-4 tracking-tight leading-tight">
                            {group.name}
                          </h3>
                          
                          <p className="text-sm text-on-surface-variant leading-relaxed font-medium mb-8">
                            {group.desc}
                          </p>
                        </div>
                        
                        <div className={`hidden sm:flex absolute right-10 top-10 w-28 h-28 rounded-[1.5rem] bg-white dark:bg-surface-container shadow-[0_15px_35px_rgb(0,0,0,0.1)] items-center justify-center ${style.iconColor} ring-1 ring-black/5 transform rotate-3 hover:rotate-6 transition-transform duration-300`}>
                          {getIcon(group.type)}
                        </div>
                      </div>
                      
                      <div className="mt-auto pt-4">
                        <button 
                          onClick={() => setExpandedType(group.type)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-black/5 hover:bg-black/10 text-on-surface text-sm font-bold transition-all group"
                        >
                          Explore Rooms 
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
            onClick={() => setExpandedType(null)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-medium text-sm transition-colors"
          >
            <ArrowRight className="w-4 h-4 rotate-180" /> Back to Categories
          </button>
          
          {(() => {
            const group = groupedRooms.find(g => g.type === expandedType);
            if (!group) return null;
            return (
              <div className="space-y-8">
                <div className="bg-surface-container rounded-[1.5rem] p-6 sm:p-8 flex items-center gap-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/10 to-transparent rounded-full opacity-40 -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
                  
                  <div className="relative">
                    <div className="w-20 h-20 rounded-[1.25rem] bg-surface-container text-on-surface flex items-center justify-center shadow-lg">
                      {group.type === 'Theory' ? <BookOpen className="w-10 h-10 stroke-[1.5]" /> : group.type === 'Laboratory' ? <Monitor className="w-10 h-10 stroke-[1.5]" /> : <Mic className="w-10 h-10 stroke-[1.5]" />}
                    </div>
                    <div className="absolute -bottom-2 -right-2 bg-surface-container rounded-full p-0.5">
                      <CheckCircle2 className="w-6 h-6 text-green-500 fill-green-100" />
                    </div>
                  </div>
                  
                  <div className="flex flex-col relative z-10">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-outline mb-1">
                      Room Category
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
                      {group.type === 'Theory' ? 'Classrooms' : group.type === 'Laboratory' ? 'Laboratories' : 'Seminar Halls'}
                    </h2>
                    <div className="flex items-center gap-2 mt-2 text-sm font-medium text-on-surface-variant">
                      <DoorOpen className="w-4 h-4" /> {group.rooms.length} {group.rooms.length === 1 ? 'room' : 'rooms'} available
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {group.rooms.map((room, index) => {
                    const styles = [
                      { card: 'bg-white dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50 dark:text-white', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconBg: 'bg-[#89a8b2] dark:bg-blue-500/30', iconColor: 'text-[#1a365d] dark:text-white', pillBg: 'bg-[#e2edf2] dark:bg-blue-400/20', pillText: 'text-[#2c5282] dark:text-blue-200' },
                      { card: 'bg-white dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50 dark:text-white', blob: 'from-[#d4ecd9] dark:from-emerald-400/15', iconBg: 'bg-[#98c9a3] dark:bg-emerald-500/30', iconColor: 'text-[#1d4d29] dark:text-white', pillBg: 'bg-[#e6f4ea] dark:bg-emerald-400/20', pillText: 'text-[#276749] dark:text-emerald-200' },
                      { card: 'bg-white dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50 dark:text-white', blob: 'from-[#fdf6e3] dark:from-purple-400/15', iconBg: 'bg-[#e0c082] dark:bg-purple-500/30', iconColor: 'text-[#5c4009] dark:text-white', pillBg: 'bg-[#fbf2d4] dark:bg-purple-400/20', pillText: 'text-[#744210] dark:text-purple-200' },
                      { card: 'bg-white dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50 dark:text-white', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconBg: 'bg-[#d69fa8] dark:bg-rose-500/30', iconColor: 'text-[#5d1c28] dark:text-white', pillBg: 'bg-[#fce8eb] dark:bg-rose-400/20', pillText: 'text-[#97266d] dark:text-rose-200' },
                    ];
                    const style = styles[index % styles.length];

                    return (
                      <div key={room.id} className={`flex flex-col p-6 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 hover:-translate-y-1 hover:shadow-[0_20px_40px_rgb(0,0,0,0.06)] transition-all group relative overflow-hidden ${style.card}`}>
                        <div className={`absolute top-0 right-0 w-[250px] h-[250px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-2xl pointer-events-none`}></div>
                        
                        <div className="relative z-10 flex flex-col h-full">
                          <div className="flex justify-between items-start mb-6">
                            <div className={`w-16 h-16 rounded-[1.25rem] flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconColor} shadow-inner`}>
                              {group.type === 'Theory' ? <BookOpen className="w-8 h-8 stroke-[1.5]" /> : group.type === 'Laboratory' ? <Monitor className="w-8 h-8 stroke-[1.5]" /> : <Mic className="w-8 h-8 stroke-[1.5]" />}
                            </div>
                            
                            <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-surface-container/80 backdrop-blur rounded-xl p-1 shadow-none border border-outline-variant/20">
                              <button onClick={(e) => { e.stopPropagation(); openEdit(room); }} className="p-1.5 text-on-surface-variant hover:text-primary rounded-lg hover:bg-primary-container/50 transition-colors" title="Edit">
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button onClick={(e) => { e.stopPropagation(); handleDelete(room.id); }} className="p-1.5 text-on-surface-variant hover:text-error rounded-lg hover:bg-error-container/50 transition-colors" title="Delete">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          
                          <div className="mb-8">
                            <h4 className="text-xl font-bold text-on-surface leading-tight mb-3 line-clamp-1 pr-4">{room.room_number}</h4>
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-wider uppercase ${style.pillBg} ${style.pillText}`}>
                              {room.type}
                            </span>
                          </div>
                          
                          <div className="mt-auto">
                            <div className="bg-surface-container-lowest/50 rounded-2xl p-3 flex flex-col gap-2 border border-outline-variant/10 group-hover:bg-surface-container group-hover:shadow-none transition-all">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-secondary-container/50 flex items-center justify-center text-on-secondary-container shrink-0">
                                  <Users className="w-4 h-4" />
                                </div>
                                <span className="text-[11px] font-bold text-on-surface">Capacity: {room.capacity}</span>
                              </div>
                              {(room.has_projector || room.has_smart_board) && (
                                <div className="flex items-center gap-3 pt-1 border-t border-outline-variant/10">
                                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                                    <MonitorPlay className="w-4 h-4" />
                                  </div>
                                  <span className="text-[11px] font-bold text-on-surface">
                                    {room.has_projector && room.has_smart_board ? 'Projector & Smart Board' : room.has_projector ? 'Projector' : 'Smart Board'}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          <Link 
                            to={`/rooms/${room.id}/availability`}
                            className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary group/btn transition-colors border border-primary/20 mt-4"
                          >
                            <span className="text-[11px] font-bold uppercase tracking-wider">Availability Matrix</span>
                            <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-1 transition-transform" />
                          </Link>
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
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Edit Room" : "Add New Room"}>
        <form onSubmit={handleCreateOrUpdate} className="space-y-4">
          {formError && (
            <div className="p-3 bg-error/10 border border-error/20 rounded-xl text-error text-xs font-medium">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-on-surface">Room Number</label>
            <input 
              required
              type="text" 
              value={newRoomNumber} 
              onChange={(e) => setNewRoomNumber(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary"
              placeholder="e.g. 101A"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Department (Optional)</label>
            <SearchableSelect 
              value={newDeptId} 
              onChange={(val) => setNewDeptId(val)} 
              options={[
                { value: '', label: 'None (Shared Room)' },
                ...departments.map(dept => ({ value: dept.id, label: dept.name }))
              ]}
              placeholder="Select Department"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface">Type</label>
            <select 
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary"
            >
              <option value="Theory">Theory</option>
              <option value="Laboratory">Laboratory</option>
              <option value="Seminar">Seminar</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-on-surface">Capacity</label>
            <input 
              required
              type="number" 
              min="1"
              value={newCapacity} 
              onChange={(e) => setNewCapacity(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="flex items-center gap-2 mt-2">
            <input 
              type="checkbox" 
              id="projector"
              checked={newHasProjector}
              onChange={(e) => setNewHasProjector(e.target.checked)}
              className="rounded border-outline-variant/50 text-primary focus:ring-primary h-4 w-4"
            />
            <label htmlFor="projector" className="text-sm text-on-surface">Has Projector?</label>
          </div>
          <div className="pt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-on-surface-variant hover:bg-surface-container rounded-xl">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium bg-primary text-on-primary rounded-xl hover:bg-primary-fixed-variant">
              {editingId ? "Save Changes" : "Create Room"}
            </button>
          </div>
        </form>
      </Modal>

      <ExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        entityName="Rooms"
        onSuccess={loadRooms}
      />
    </div>
  );
}
