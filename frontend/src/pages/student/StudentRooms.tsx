import { MapPin, Users, Layers, Monitor, DoorOpen } from 'lucide-react';

export default function StudentRooms() {
  const mockRooms = [
    { id: 1, number: 'CSE-101', building: 'Block B', floor: '1st Floor', capacity: 65, type: 'Classroom', features: ['Smart Board'] },
    { id: 2, number: 'CSE-204', building: 'Block B', floor: '2nd Floor', capacity: 60, type: 'Classroom', features: ['Projector'] },
    { id: 3, number: 'CSE-301', building: 'Block B', floor: '3rd Floor', capacity: 70, type: 'Classroom', features: ['Projector', 'AC'] },
    { id: 4, number: 'Computer Lab 2', building: 'Lab Complex', floor: 'Ground Floor', capacity: 35, type: 'Laboratory', features: ['Workstations', 'AC'] },
  ];

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">Rooms & Locations</h1>
        <p className="text-on-surface-variant mt-1">Directory of rooms where your classes are held.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {mockRooms.map(room => (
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

            {room.features.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {room.features.map(f => (
                  <span key={f} className="px-3 py-1.5 bg-surface-container-lowest border border-outline-variant/30 rounded-xl text-xs font-bold text-on-surface-variant">
                    {f}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
