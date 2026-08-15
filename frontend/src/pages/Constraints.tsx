import { Clock, ShieldAlert, Zap, SlidersHorizontal, Settings2, Plus, Trash2, ArrowRight } from 'lucide-react';
import { useState } from 'react';

export default function Constraints() {
  const [activeTab, setActiveTab] = useState<'time' | 'soft' | 'hard'>('time');

  const [timeSlots, setTimeSlots] = useState([
    { id: 1, name: 'Period 1', start: '08:00', end: '09:00', type: 'Class' },
    { id: 2, name: 'Period 2', start: '09:00', end: '10:00', type: 'Class' },
    { id: 3, name: 'Period 3', start: '10:00', end: '11:00', type: 'Class' },
    { id: 4, name: 'Short Break', start: '11:00', end: '11:15', type: 'Break' },
    { id: 5, name: 'Period 4', start: '11:15', end: '12:15', type: 'Class' },
    { id: 6, name: 'Lunch Break', start: '12:15', end: '13:15', type: 'Break' },
    { id: 7, name: 'Period 5', start: '13:15', end: '14:15', type: 'Class' },
    { id: 8, name: 'Period 6', start: '14:15', end: '15:15', type: 'Class' },
  ]);

  const [softConstraints, setSoftConstraints] = useState([
    { id: 1, name: 'Minimize Faculty Gaps', desc: 'Avoid scheduling a faculty member with large gaps between classes on the same day.', weight: 'High' },
    { id: 2, name: 'Minimize Student Gaps', desc: 'Ensure students have a continuous schedule with minimal free periods.', weight: 'High' },
    { id: 3, name: 'Balance Daily Workload', desc: 'Distribute classes evenly across the week for students and faculty.', weight: 'Medium' },
    { id: 4, name: 'Prefer Department Rooms', desc: 'Schedule classes in rooms belonging to the same department when possible.', weight: 'Low' },
  ]);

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

      {activeTab === 'time' && (
        <div className="bg-surface-container border border-outline-variant/30 rounded-3xl overflow-hidden shadow-none animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-surface-container-low/50">
            <div>
              <h3 className="text-xl font-bold text-on-surface">Daily Schedule Structure</h3>
              <p className="text-sm text-on-surface-variant">Define the periods and breaks for a standard day.</p>
            </div>
            <button className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-xl text-sm font-bold hover:bg-primary/20 transition-colors">
              <Plus className="w-4 h-4" /> Add Slot
            </button>
          </div>
          
          <div className="p-6">
            <div className="space-y-3 max-w-3xl">
              {timeSlots.map((slot, idx) => (
                <div key={slot.id} className={`flex items-center gap-4 p-4 rounded-2xl border transition-all ${slot.type === 'Break' ? 'bg-secondary-container/30 border-secondary/20' : 'bg-surface-container-lowest border-outline-variant/30 hover:border-outline-variant'}`}>
                  <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center font-bold text-on-surface shadow-inner shrink-0">
                    {idx + 1}
                  </div>
                  <div className="flex-1 grid grid-cols-3 gap-4">
                    <div>
                      <input type="text" value={slot.name} readOnly className="w-full bg-transparent border-none focus:ring-0 text-sm font-bold text-on-surface p-0" />
                    </div>
                    <div>
                      <input type="time" value={slot.start} readOnly className="w-full bg-transparent border-none focus:ring-0 text-sm font-medium text-on-surface-variant p-0" />
                    </div>
                    <div>
                      <input type="time" value={slot.end} readOnly className="w-full bg-transparent border-none focus:ring-0 text-sm font-medium text-on-surface-variant p-0" />
                    </div>
                  </div>
                  <div className="shrink-0">
                    <span className={`px-3 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider ${slot.type === 'Break' ? 'bg-secondary/20 text-secondary-dark' : 'bg-primary/10 text-primary'}`}>
                      {slot.type}
                    </span>
                  </div>
                </div>
              ))}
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
                    onChange={() => {}}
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
