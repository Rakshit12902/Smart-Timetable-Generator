import { Clock, ShieldAlert, Zap, SlidersHorizontal, Settings2, Plus, Trash2, ArrowRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { fetchApi } from '../api';

export default function Constraints() {
  const [activeTab, setActiveTab] = useState<'time' | 'soft' | 'hard'>('time');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [globalStartTime, setGlobalStartTime] = useState('08:00');
  const [defaultClassDuration, setDefaultClassDuration] = useState(60);
  
  const [blocks, setBlocks] = useState([
    { id: 1, name: 'Period 1', type: 'Class', durationMinutes: 60 },
    { id: 2, name: 'Period 2', type: 'Class', durationMinutes: 60 },
    { id: 3, name: 'Period 3', type: 'Class', durationMinutes: 60 },
    { id: 4, name: 'Short Break', type: 'Break', durationMinutes: 15 },
    { id: 5, name: 'Period 4', type: 'Class', durationMinutes: 60 },
    { id: 6, name: 'Lunch Break', type: 'Break', durationMinutes: 60 },
    { id: 7, name: 'Period 5', type: 'Class', durationMinutes: 60 },
    { id: 8, name: 'Period 6', type: 'Class', durationMinutes: 60 },
  ]);

  const [draggedId, setDraggedId] = useState<number | null>(null);

  // Helper to calculate absolute start/end times from blocks
  const calculateTimeSlots = () => {
    let currentTotalMinutes = parseInt(globalStartTime.split(':')[0]) * 60 + parseInt(globalStartTime.split(':')[1]);
    
    return blocks.map(block => {
      const startH = Math.floor(currentTotalMinutes / 60).toString().padStart(2, '0');
      const startM = (currentTotalMinutes % 60).toString().padStart(2, '0');
      const start = `${startH}:${startM}`;
      
      currentTotalMinutes += block.durationMinutes;
      
      const endH = Math.floor(currentTotalMinutes / 60).toString().padStart(2, '0');
      const endM = (currentTotalMinutes % 60).toString().padStart(2, '0');
      const end = `${endH}:${endM}`;
      
      return {
        id: block.id,
        name: block.name,
        type: block.type,
        start,
        end
      };
    });
  };

  const calculatedTimeSlots = calculateTimeSlots();

  const [softConstraints, setSoftConstraints] = useState([
    { id: 1, name: 'Minimize Faculty Gaps', desc: 'Avoid scheduling a faculty member with large gaps between classes on the same day.', weight: 'High' },
    { id: 2, name: 'Minimize Student Gaps', desc: 'Ensure students have a continuous schedule with minimal free periods.', weight: 'High' },
    { id: 3, name: 'Balance Daily Workload', desc: 'Distribute classes evenly across the week for students and faculty.', weight: 'Medium' },
    { id: 4, name: 'Prefer Department Rooms', desc: 'Schedule classes in rooms belonging to the same department when possible.', weight: 'Low' },
  ]);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetchApi('/departments/me/settings');
        if (response && response.timeSlots && response.timeSlots.length > 0) {
          const firstSlot = response.timeSlots[0];
          setGlobalStartTime(firstSlot.start);
          
          const parsedBlocks = response.timeSlots.map((ts: any) => {
            const startMins = parseInt(ts.start.split(':')[0]) * 60 + parseInt(ts.start.split(':')[1]);
            const endMins = parseInt(ts.end.split(':')[0]) * 60 + parseInt(ts.end.split(':')[1]);
            return {
              id: ts.id,
              name: ts.name,
              type: ts.type,
              durationMinutes: endMins - startMins
            };
          });
          setBlocks(parsedBlocks);
          
          // Optionally estimate defaultClassDuration from first class
          const firstClass = parsedBlocks.find((b: any) => b.type === 'Class');
          if (firstClass) setDefaultClassDuration(firstClass.durationMinutes);
        }
        if (response && response.softConstraints) {
          setSoftConstraints(response.softConstraints);
        }
      } catch (err) {
        console.error('Failed to load constraints settings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await fetchApi('/departments/me/settings', {
        method: 'PUT',
        body: JSON.stringify({ timeSlots: calculateTimeSlots(), softConstraints })
      });
      alert('Settings saved successfully!');
    } catch (err) {
      console.error('Failed to save settings:', err);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const hardConstraints = [
    { name: 'No Double Booking (Faculty)', desc: 'A faculty member cannot teach two classes at the same time.' },
    { name: 'No Double Booking (Room)', desc: 'A room cannot host two classes at the same time.' },
    { name: 'No Double Booking (Student)', desc: 'A student section cannot have two classes at the same time.' },
    { name: 'Room Capacity Limit', desc: 'The number of students in a class cannot exceed the room capacity.' },
    { name: 'Equipment Requirement', desc: 'Classes requiring specific equipment must be assigned to rooms with that equipment.' },
    { name: 'Faculty Availability', desc: 'Classes cannot be scheduled during a faculty member’s marked unavailable times.' },
  ];

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">Time & Constraints</h1>
        <p className="text-on-surface-variant mt-1">Configure time slots and the rules for the generation engine.</p>
      </div>

      <div className="flex justify-between items-center">
        <div className="flex gap-2 p-1.5 bg-surface-container-low border border-outline-variant/30 rounded-2xl w-fit">
          <button 
            onClick={() => setActiveTab('time')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === 'time' ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            <Clock className="w-4 h-4" /> Time Slots
          </button>
          <button 
            onClick={() => setActiveTab('soft')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === 'soft' ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" /> Soft Constraints
          </button>
          <button 
            onClick={() => setActiveTab('hard')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === 'hard' ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            <ShieldAlert className="w-4 h-4" /> Hard Constraints (Locked)
          </button>
        </div>
        <button
          onClick={handleSaveSettings}
          disabled={saving || loading}
          className="flex items-center gap-2 px-6 py-2.5 bg-primary text-on-primary rounded-xl font-bold hover:bg-primary/90 transition-all disabled:opacity-50"
        >
          <Settings2 className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {activeTab === 'time' && (
        <div className="bg-surface-container border border-outline-variant/30 rounded-3xl overflow-hidden shadow-none animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-surface-container-low/50">
            <div>
              <h3 className="text-xl font-bold text-on-surface">Daily Schedule Structure</h3>
              <p className="text-sm text-on-surface-variant">Define the periods and breaks for a standard day.</p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => {
                  const newId = blocks.length > 0 ? Math.max(...blocks.map(s => s.id)) + 1 : 1;
                  setBlocks([...blocks, { id: newId, name: `Period ${newId}`, type: 'Class', durationMinutes: defaultClassDuration }]);
                }}
                className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-xl text-sm font-bold hover:bg-primary/20 transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Class
              </button>
              <button 
                onClick={() => {
                  const newId = blocks.length > 0 ? Math.max(...blocks.map(s => s.id)) + 1 : 1;
                  setBlocks([...blocks, { id: newId, name: `Break`, type: 'Break', durationMinutes: 15 }]);
                }}
                className="flex items-center gap-2 bg-secondary/10 text-secondary-dark px-4 py-2 rounded-xl text-sm font-bold hover:bg-secondary/20 transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Break
              </button>
            </div>
          </div>
          
          <div className="p-6">
            <div className="flex gap-6 mb-6">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">Start Time of Day</label>
                <input 
                  type="time" 
                  value={globalStartTime} 
                  onChange={(e) => setGlobalStartTime(e.target.value)}
                  className="rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">Default Class Duration (mins)</label>
                <input 
                  type="number" 
                  min="5"
                  value={defaultClassDuration} 
                  onChange={(e) => {
                    const newDuration = parseInt(e.target.value) || 60;
                    setDefaultClassDuration(newDuration);
                    setBlocks(blocks.map(b => b.type === 'Class' ? { ...b, durationMinutes: newDuration } : b));
                  }}
                  className="rounded-xl border border-outline-variant/50 py-2 px-3 text-on-surface bg-surface-container-lowest focus:ring-1 focus:ring-primary outline-none w-32"
                />
              </div>
            </div>

            <div className="space-y-3 max-w-4xl">
              {calculatedTimeSlots.map((slot, idx) => {
                const block = blocks[idx];
                return (
                <div 
                  key={slot.id} 
                  draggable
                  onDragStart={(e) => {
                    setDraggedId(slot.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggedId === null || draggedId === slot.id) return;
                    
                    const draggedIndex = blocks.findIndex(b => b.id === draggedId);
                    const targetIndex = idx;
                    
                    if (draggedIndex === -1 || targetIndex === -1) return;
                    
                    const newBlocks = [...blocks];
                    const [draggedItem] = newBlocks.splice(draggedIndex, 1);
                    newBlocks.splice(targetIndex, 0, draggedItem);
                    
                    setBlocks(newBlocks);
                    setDraggedId(null);
                  }}
                  onDragEnd={() => setDraggedId(null)}
                  className={`flex items-center gap-4 p-4 rounded-2xl border transition-all cursor-grab active:cursor-grabbing ${draggedId === slot.id ? 'opacity-50 scale-[0.98]' : ''} ${slot.type === 'Break' ? 'bg-secondary-container/30 border-secondary/20' : 'bg-surface-container-lowest border-outline-variant/30 hover:border-outline-variant hover:shadow-md'}`}
                >
                  <div className="w-8 h-12 rounded-xl flex items-center justify-center text-outline/50 shrink-0 cursor-grab active:cursor-grabbing">
                    <div className="flex flex-col gap-1">
                      <div className="w-1 h-1 rounded-full bg-current"></div>
                      <div className="w-1 h-1 rounded-full bg-current"></div>
                      <div className="w-1 h-1 rounded-full bg-current"></div>
                    </div>
                  </div>
                  <div className="w-8 h-12 rounded-xl bg-surface-container flex items-center justify-center font-bold text-on-surface shadow-inner shrink-0">
                    {idx + 1}
                  </div>
                  <div className="flex-1 grid grid-cols-4 gap-4">
                    <div>
                      <input type="text" value={block.name} onChange={(e) => {
                        const newBlocks = [...blocks];
                        newBlocks[idx].name = e.target.value;
                        setBlocks(newBlocks);
                      }} className="w-full bg-transparent border-none focus:ring-0 text-sm font-bold text-on-surface p-0" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <input type="number" min="5" value={block.durationMinutes} onChange={(e) => {
                          const newBlocks = [...blocks];
                          newBlocks[idx].durationMinutes = parseInt(e.target.value) || 0;
                          setBlocks(newBlocks);
                        }} className="w-16 bg-transparent border-b border-outline-variant/30 focus:border-primary focus:ring-0 text-sm font-medium text-on-surface p-0 text-center" />
                        <span className="text-xs text-on-surface-variant">mins</span>
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center text-sm font-medium text-on-surface-variant">
                      <Clock className="w-4 h-4 mr-2 opacity-50" />
                      {slot.start} - {slot.end}
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <select 
                      value={block.type}
                      onChange={(e) => {
                        const newBlocks = [...blocks];
                        newBlocks[idx].type = e.target.value;
                        if (e.target.value === 'Break') {
                          newBlocks[idx].durationMinutes = 15;
                        } else {
                          newBlocks[idx].durationMinutes = defaultClassDuration;
                        }
                        setBlocks(newBlocks);
                      }}
                      className={`px-3 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider border-none focus:ring-0 ${slot.type === 'Break' ? 'bg-secondary/20 text-secondary-dark' : 'bg-primary/10 text-primary'}`}
                    >
                      <option value="Class">Class</option>
                      <option value="Break">Break</option>
                    </select>
                    <button 
                      onClick={() => {
                        setBlocks(blocks.filter(b => b.id !== slot.id));
                      }}
                      className="p-1.5 text-on-surface-variant hover:text-error rounded-lg hover:bg-error-container/50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'soft' && (
        <div className="bg-surface-container border border-outline-variant/30 rounded-3xl overflow-hidden shadow-none animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-surface-container-low/50">
            <div>
              <h3 className="text-xl font-bold text-on-surface">Optimization Preferences</h3>
              <p className="text-sm text-on-surface-variant">The generator will try to satisfy these rules, but may break them to resolve hard conflicts.</p>
            </div>
          </div>
          
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {softConstraints.map(sc => (
              <div key={sc.id} className="bg-surface-container-lowest border border-outline-variant/30 p-6 rounded-2xl flex flex-col hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all group">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary-container/50 flex items-center justify-center text-primary">
                    <Settings2 className="w-5 h-5" />
                  </div>
                  <select 
                    value={sc.weight}
                    onChange={(e) => {
                      const newSc = softConstraints.map(c => 
                        c.id === sc.id ? { ...c, weight: e.target.value } : c
                      );
                      setSoftConstraints(newSc);
                    }}
                    className={`text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg border-0 ring-1 ring-inset ${
                      sc.weight === 'High' ? 'bg-rose-50 text-rose-700 ring-rose-200 focus:ring-rose-500' :
                      sc.weight === 'Medium' ? 'bg-amber-50 text-amber-700 ring-amber-200 focus:ring-amber-500' :
                      'bg-emerald-50 text-emerald-700 ring-emerald-200 focus:ring-emerald-500'
                    }`}
                  >
                    <option value="High">High Priority</option>
                    <option value="Medium">Medium Priority</option>
                    <option value="Low">Low Priority</option>
                  </select>
                </div>
                <h4 className="font-bold text-on-surface text-lg mb-2">{sc.name}</h4>
                <p className="text-sm text-on-surface-variant flex-1">{sc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'hard' && (
        <div className="bg-surface-container border border-outline-variant/30 rounded-3xl overflow-hidden shadow-none animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="p-6 border-b border-outline-variant/30 bg-rose-500/5">
            <h3 className="text-xl font-bold text-rose-700 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5" /> Immutable Rules
            </h3>
            <p className="text-sm text-rose-700/70 mt-1">These constraints are hardcoded into the generator algorithm and can never be broken under any circumstances.</p>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {hardConstraints.map((hc, idx) => (
                <div key={idx} className="flex gap-4 p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30">
                  <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600 shrink-0 shadow-inner">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-on-surface text-sm">{hc.name}</h4>
                    <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">{hc.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
