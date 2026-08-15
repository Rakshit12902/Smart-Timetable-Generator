import { Clock, MapPin, Users, CheckCircle2, AlertCircle, ArrowRight, BookOpen, Layers } from 'lucide-react';

export default function TodaySchedule() {
  const schedule = [
    { id: 1, time: '08:00 – 09:00', type: 'completed', subject: 'Database Management Systems', code: 'CS301', room: 'CSE-204', section: 'CSE-A', students: 62 },
    { id: 2, time: '09:00 – 10:00', type: 'free', label: 'Free Period' },
    { id: 3, time: '10:00 – 11:00', type: 'current', subject: 'Operating Systems', code: 'CS303', room: 'CSE-204', section: 'CSE-B', students: 58 },
    { id: 4, time: '11:00 – 11:15', type: 'break', label: 'Short Break' },
    { id: 5, time: '11:15 – 12:15', type: 'upcoming', subject: 'DBMS Lab', code: 'CS301-P', room: 'Computer Lab 2', section: 'CSE-A1', students: 30 },
    { id: 6, time: '12:15 – 13:15', type: 'break', label: 'Lunch Break' },
    { id: 7, time: '13:15 – 14:15', type: 'upcoming', subject: 'Artificial Intelligence', code: 'AI401', room: 'CSE-301', section: 'CSE-A', students: 65 },
  ];

  return (
    <div className="space-y-6 pb-10 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">Today's Schedule</h1>
        <p className="text-on-surface-variant mt-1">Your timeline for today.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
        <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Completed</p>
            <p className="text-xl font-bold text-on-surface">1</p>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 flex items-center gap-3 ring-1 ring-primary/20 shadow-[0_0_15px_rgba(var(--primary-rgb),0.1)]">
          <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 animate-pulse">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-primary uppercase tracking-wider mb-0.5">Current</p>
            <p className="text-xl font-bold text-on-surface">1</p>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <ArrowRight className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Upcoming</p>
            <p className="text-xl font-bold text-on-surface">2</p>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Free Periods</p>
            <p className="text-xl font-bold text-on-surface">1</p>
          </div>
        </div>
      </div>

      <div className="relative border-l-2 border-outline-variant/30 ml-4 pl-8 space-y-8">
        {schedule.map((item, idx) => (
          <div key={item.id} className="relative">
            {/* Timeline dot */}
            <div className={`absolute -left-[41px] w-5 h-5 rounded-full border-4 border-surface-container-lowest flex items-center justify-center
              ${item.type === 'completed' ? 'bg-emerald-500' : 
                item.type === 'current' ? 'bg-primary ring-4 ring-primary/20' : 
                item.type === 'upcoming' ? 'bg-blue-500' : 'bg-outline-variant/50'}`}
            ></div>

            {/* Time label */}
            <div className="absolute -left-28 top-0 text-sm font-bold text-on-surface-variant w-16 text-right">
              {item.time.split(' – ')[0]}
            </div>

            {item.type === 'free' || item.type === 'break' ? (
              <div className="py-2">
                <span className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider border
                  ${item.type === 'break' ? 'bg-secondary/10 text-secondary border-secondary/20' : 'bg-amber-50 text-amber-600 border-amber-200'}`}>
                  {item.label}
                </span>
              </div>
            ) : (
              <div className={`bg-surface-container-lowest border rounded-2xl p-6 transition-all hover:shadow-md
                ${item.type === 'current' ? 'border-primary ring-1 ring-primary/20 shadow-sm' : 'border-outline-variant/30 hover:border-outline-variant'}`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-on-surface mb-1">{item.subject}</h3>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider bg-surface-container border border-outline-variant/10 uppercase text-on-surface-variant">
                      {item.code}
                    </span>
                  </div>
                  {item.type === 'current' && (
                    <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-[10px] font-extrabold uppercase tracking-wider animate-pulse flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span> Ongoing
                    </span>
                  )}
                  {item.type === 'completed' && (
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Done
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4 text-outline" />
                    </div>
                    <div>
                      <p className="text-[9px] font-bold text-on-surface-variant uppercase tracking-wider">Room</p>
                      <p className="text-sm font-bold text-on-surface">{item.room}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4 text-outline" />
                    </div>
                    <div>
                      <p className="text-[9px] font-bold text-on-surface-variant uppercase tracking-wider">Section</p>
                      <p className="text-sm font-bold text-on-surface">{item.section}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4 text-outline" />
                    </div>
                    <div>
                      <p className="text-[9px] font-bold text-on-surface-variant uppercase tracking-wider">Students</p>
                      <p className="text-sm font-bold text-on-surface">{item.students}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
