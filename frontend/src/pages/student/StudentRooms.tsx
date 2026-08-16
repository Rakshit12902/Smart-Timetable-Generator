import { MapPin, Users, Layers, Monitor, DoorOpen, RefreshCw, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { fetchApi } from '../../api';

export default function StudentRooms() {
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadRooms = async () => {
      try {
        setLoading(true);
        const [tt, allRooms] = await Promise.all([
          fetchApi('/timetable/'),
          fetchApi('/rooms/')
        ]);
        
        // Find unique rooms scheduled for this section
        const uniqueRoomIds = new Set(tt.filter((t: any) => t.room_id).map((t: any) => t.room_id));
        
        const myRooms = allRooms
          .filter((r: any) => uniqueRoomIds.has(r.id))
          .map((r: any) => ({
            id: r.id,
            number: r.room_number,
            building: r.building || 'Main Block',
            floor: r.floor || 'Ground',
            capacity: r.capacity || 40,
            type: r.room_type === 'LAB' || r.room_number.toLowerCase().includes('lab') ? 'Laboratory' : 'Classroom',
            features: r.features || []
          }));
          
        setRooms(myRooms);
      } catch (err: any) {
        setError(err.message || 'Failed to load rooms');
        console.error("Failed to load rooms:", err);
      } finally {
        setLoading(false);
      }
    };
    
    loadRooms();
  }, []);

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">Rooms & Locations</h1>
        <p className="text-on-surface-variant mt-1">Directory of rooms where your classes are held.</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5" /> {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
          <RefreshCw className="w-8 h-8 animate-spin text-primary mb-4" />
          <p>Loading locations...</p>
        </div>
      ) : rooms.length === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-12 text-center text-on-surface-variant">
          <div className="w-16 h-16 bg-surface-container-low rounded-full flex items-center justify-center mx-auto mb-4">
            <DoorOpen className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-xl font-bold text-on-surface mb-2">No Rooms Assigned</h3>
          <p>You haven't been assigned to any rooms yet. Check back when your timetable is published.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
          {rooms.map(room => (
            <div key={room.id} className="bg-surface-container border border-outline-variant/30 rounded-[2rem] p-6 relative overflow-hidden group hover:shadow-md transition-all">
              <div className="flex items-center gap-4 mb-6">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner shrink-0 ${
                  room.type === 'Laboratory' ? 'bg-amber-100 text-amber-600' : 'bg-primary/10 text-primary'
                }`}>
                  {room.type === 'Laboratory' ? <Monitor className="w-7 h-7 stroke-[1.5]" /> : <DoorOpen className="w-7 h-7 stroke-[1.5]" />}
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-on-surface">{room.number}</h3>
                  <span className="inline-flex items-center px-2.5 py-0.5 mt-1 rounded-md text-[10px] font-extrabold tracking-wider bg-surface-container-lowest border border-outline-variant/10 uppercase text-on-surface-variant">
                    {room.type}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
                <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> Building</span>
                  <span className="text-sm font-bold text-on-surface truncate">{room.building}</span>
                </div>
                <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> Floor</span>
                  <span className="text-sm font-bold text-on-surface truncate">{room.floor}</span>
                </div>
                <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex flex-col gap-1 col-span-2 sm:col-span-1">
                  <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Capacity</span>
                  <span className="text-sm font-bold text-on-surface">{room.capacity} seats</span>
                </div>
              </div>

              {room.features && room.features.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {room.features.map((f: string) => (
                    <span key={f} className="px-3 py-1.5 bg-surface-container-lowest border border-outline-variant/30 rounded-xl text-xs font-bold text-on-surface-variant">
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
