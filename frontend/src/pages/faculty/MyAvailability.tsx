import { ArrowLeft, CheckCircle2, XCircle, Star, Calendar, Save, RotateCcw, Clock } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { fetchApi } from '../../api';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIME_SLOTS = [
  '08:00 - 09:00', '09:00 - 10:00', '10:00 - 11:00', '11:15 - 12:15', 
  '12:15 - 13:15', '14:00 - 15:00', '15:00 - 16:00', '16:00 - 17:00'
];

type AvailabilityState = 'available' | 'unavailable' | 'preferred';

export default function MyAvailability() {
  const { contextId, user } = useAuthStore();
  const [availability, setAvailability] = useState<Record<string, Record<string, AvailabilityState>>>({});
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, [contextId]);

  const loadData = async () => {
    try {
      const initialGrid: Record<string, Record<string, AvailabilityState>> = {};
      DAYS.forEach(day => {
        initialGrid[day] = {};
        TIME_SLOTS.forEach(slot => {
          initialGrid[day][slot] = 'available';
        });
      });

      if (contextId) {
        const prefRes = await fetchApi(`/preferences/${contextId}`).catch(() => null);
        if (prefRes) {
          (prefRes.preferred_slots || []).forEach((s: any) => {
            if (initialGrid[s.day]) {
              const matchedSlot = TIME_SLOTS.find(ts => ts.startsWith(s.start_time));
              if (matchedSlot) initialGrid[s.day][matchedSlot] = 'preferred';
            }
          });
          (prefRes.unpreferred_slots || []).forEach((s: any) => {
            if (initialGrid[s.day]) {
              const matchedSlot = TIME_SLOTS.find(ts => ts.startsWith(s.start_time));
              if (matchedSlot) initialGrid[s.day][matchedSlot] = 'unavailable';
            }
          });
        }
      }
      setAvailability(initialGrid);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (day: string, slot: string) => {
    setAvailability(prev => {
      const currentState = prev[day][slot];
      let nextState: AvailabilityState = 'available';
      
      if (currentState === 'available') nextState = 'unavailable';
      else if (currentState === 'unavailable') nextState = 'preferred';
      else if (currentState === 'preferred') nextState = 'available';

      return {
        ...prev,
        [day]: {
          ...prev[day],
          [slot]: nextState
        }
      };
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await fetchApi('/faculty-portal/me/availability', {
        method: 'POST',
        body: JSON.stringify({ availability })
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const getCellStyles = (state: AvailabilityState) => {
    switch(state) {
      case 'available':
        return 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20 hover:bg-emerald-100 dark:hover:bg-emerald-500/20';
      case 'unavailable':
        return 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/20 hover:bg-rose-100 dark:hover:bg-rose-500/20';
      case 'preferred':
        return 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/20 hover:bg-blue-100 dark:hover:bg-blue-500/20';
    }
  };

  const getCellIcon = (state: AvailabilityState) => {
    switch(state) {
      case 'available': return <CheckCircle2 className="w-4 h-4" />;
      case 'unavailable': return <XCircle className="w-4 h-4" />;
      case 'preferred': return <Star className="w-4 h-4 fill-current" />;
    }
  };

  if (loading) return <div className="p-10 text-center">Loading availability matrix...</div>;

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">My Availability</h1>
          <p className="text-on-surface-variant mt-1">
            Indicate your preferred teaching slots and any hard constraints (unavailability).
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={loadData}
            className="flex items-center gap-2 px-4 py-2 bg-surface-container hover:bg-surface-container-high border border-outline-variant/30 text-on-surface rounded-xl text-sm font-bold transition-all shadow-none"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-5 py-2 bg-primary hover:bg-primary/90 text-on-primary rounded-xl text-sm font-bold transition-all shadow-sm disabled:opacity-50"
          >
            <Save className={`w-4 h-4 ${isSaving ? 'animate-pulse' : ''}`} /> 
            {isSaving ? 'Saving...' : 'Save Availability'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 p-4 bg-surface-container-low border border-outline-variant/30 rounded-2xl mb-8">
        <div className="flex items-center gap-2 text-sm font-medium">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          Available (Default)
        </div>
        <div className="flex items-center gap-2 text-sm font-medium">
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 text-blue-600 flex items-center justify-center">
            <Star className="w-4 h-4 fill-current" />
          </div>
          Preferred
        </div>
        <div className="flex items-center gap-2 text-sm font-medium">
          <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 flex items-center justify-center">
            <XCircle className="w-4 h-4" />
          </div>
          Unavailable (Hard Constraint)
        </div>
      </div>

      <div className="bg-surface-container rounded-3xl p-1 shadow-none border border-outline-variant/10 overflow-hidden">
        <div className="overflow-x-auto rounded-[1.5rem]">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant/10">
              <tr>
                <th className="px-6 py-4 font-extrabold text-[11px] text-outline uppercase tracking-widest text-center w-32 border-r border-outline-variant/10">
                  DAYS
                </th>
                {TIME_SLOTS.map((slot, idx) => (
                  <th key={idx} className="px-4 py-4 font-extrabold text-[11px] text-on-surface uppercase tracking-widest text-center min-w-[120px] border-r border-outline-variant/10 last:border-r-0">
                    <div className="flex items-center justify-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-outline" /> {slot}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {DAYS.map(day => (
                <tr key={day} className="hover:bg-surface-container-lowest/30 transition-colors">
                  <td className="px-6 py-6 font-black text-on-surface text-xs border-r border-outline-variant/10 text-center uppercase tracking-widest bg-surface-container-lowest/30">
                    {day.substring(0, 3)}
                  </td>
                  
                  {TIME_SLOTS.map(slot => {
                    const state = availability[day]?.[slot] || 'available';
                    return (
                      <td key={`${day}-${slot}`} className="p-2 border-r border-outline-variant/10 last:border-r-0 align-middle">
                        <button
                          onClick={() => handleToggle(day, slot)}
                          className={`w-full h-14 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1 focus:ring-offset-surface ${getCellStyles(state)}`}
                        >
                          {getCellIcon(state)}
                          <span className="text-[9px] font-bold uppercase tracking-wider">{state}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
