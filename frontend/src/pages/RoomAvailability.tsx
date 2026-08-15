import { ArrowLeft, CheckCircle2, XCircle, Wrench, Calendar, Save, RotateCcw } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fetchApi } from '../api';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIME_SLOTS = [
  '08:00 - 09:00', '09:00 - 10:00', '10:00 - 11:00', '11:15 - 12:15', 
  '12:15 - 13:15', '14:00 - 15:00', '15:00 - 16:00', '16:00 - 17:00'
];

type AvailabilityState = 'available' | 'unavailable' | 'maintenance';

export default function RoomAvailability() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [room, setRoom] = useState<any>(null);
  const [availability, setAvailability] = useState<Record<string, Record<string, AvailabilityState>>>({});
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      // Mock fetching room
      const roomData = await fetchApi(`/rooms/`);
      const me = roomData.find((r: any) => r.id === id);
      setRoom(me || { room_number: 'Unknown', type: 'Theory', capacity: 0 });

      // Initialize default availability (all available)
      const initialGrid: Record<string, Record<string, AvailabilityState>> = {};
      DAYS.forEach(day => {
        initialGrid[day] = {};
        TIME_SLOTS.forEach(slot => {
          initialGrid[day][slot] = 'available';
        });
      });
      setAvailability(initialGrid);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (day: string, slot: string) => {
    setAvailability(prev => {
      const current = prev[day][slot];
      let next: AvailabilityState = 'available';
      if (current === 'available') next = 'unavailable';
      else if (current === 'unavailable') next = 'maintenance';
      else if (current === 'maintenance') next = 'available';

      return {
        ...prev,
        [day]: {
          ...prev[day],
          [slot]: next
        }
      };
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Simulate save
      await new Promise(r => setTimeout(r, 1000));
      // await fetchApi(`/rooms/${id}/availability`, { method: 'POST', body: JSON.stringify(availability) });
      navigate('/rooms');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center">Loading availability...</div>;
  }

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <Link to="/rooms" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary/80 mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Rooms & Labs
          </Link>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">Room Availability</h1>
          <p className="text-on-surface-variant mt-1">Block out schedules for {room?.room_number} ({room?.type}).</p>
        </div>
        
        <div className="flex gap-3">
          <button 
            onClick={loadData}
            className="flex items-center gap-2 bg-surface-container text-on-surface-variant px-4 py-2 rounded-xl font-medium hover:bg-surface-container-high transition-colors"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 bg-primary text-on-primary px-4 py-2 rounded-xl font-medium hover:bg-primary/90 shadow-sm transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" /> {isSaving ? 'Saving...' : 'Save Matrix'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 mb-2 p-4 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl">
        <div className="flex items-center gap-2 text-sm font-medium text-on-surface">
          <span className="w-4 h-4 rounded bg-emerald-100 border border-emerald-300"></span> Available
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-on-surface">
          <span className="w-4 h-4 rounded bg-rose-100 border border-rose-300"></span> Unavailable (Reserved/Blocked)
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-on-surface">
          <span className="w-4 h-4 rounded bg-amber-100 border border-amber-300 flex items-center justify-center">
            <Wrench className="w-3 h-3 text-amber-600" />
          </span> Maintenance
        </div>
      </div>

      <div className="bg-surface-container border border-outline-variant/30 rounded-3xl shadow-none overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface-container-low border-b border-outline-variant/30 text-xs uppercase text-on-surface-variant font-bold tracking-wider">
              <tr>
                <th className="px-6 py-4 w-40 border-r border-outline-variant/30">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" /> Day / Time
                  </div>
                </th>
                {TIME_SLOTS.map(slot => (
                  <th key={slot} className="px-4 py-4 text-center whitespace-nowrap min-w-[120px]">{slot}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {DAYS.map(day => (
                <tr key={day} className="bg-surface-container-lowest hover:bg-surface-container-lowest/80 transition-colors">
                  <td className="px-6 py-4 font-bold text-on-surface border-r border-outline-variant/30 bg-surface-container-low/30">
                    {day}
                  </td>
                  {TIME_SLOTS.map(slot => {
                    const state = availability[day]?.[slot] || 'available';
                    
                    let bgClass = 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200';
                    let icon = <CheckCircle2 className="w-5 h-5" />;
                    let label = 'Available';
                    
                    if (state === 'unavailable') {
                      bgClass = 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200';
                      icon = <XCircle className="w-5 h-5" />;
                      label = 'Blocked';
                    } else if (state === 'maintenance') {
                      bgClass = 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200';
                      icon = <Wrench className="w-5 h-5 text-amber-700" />;
                      label = 'Maint.';
                    }

                    return (
                      <td key={slot} className="p-2 border-r border-outline-variant/10 last:border-r-0">
                        <button
                          onClick={() => handleToggle(day, slot)}
                          className={`w-full h-16 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${bgClass}`}
                          title={`Click to change availability for ${day} ${slot}`}
                        >
                          {icon}
                          <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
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
