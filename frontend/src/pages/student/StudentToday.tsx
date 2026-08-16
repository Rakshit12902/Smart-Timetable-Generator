import { Clock, CheckCircle2, AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useState, useEffect } from 'react';
import { fetchApi } from '../../api';

export default function StudentToday() {
  const { contextName } = useAuthStore();
  
  const [schedule, setSchedule] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [completed, setCompleted] = useState(0);
  const [current, setCurrent] = useState(0);
  const [upcoming, setUpcoming] = useState(0);
  const [free, setFree] = useState(0);
  const [dayName, setDayName] = useState('');

  useEffect(() => {
    loadToday();
    
    // Refresh every minute to update current/completed status
    const interval = setInterval(loadToday, 60000);
    return () => clearInterval(interval);
  }, []);

  const loadToday = async () => {
    try {
      // Don't show loading spinner for background refreshes
      if (schedule.length === 0) setLoading(true);
      
      const tt = await fetchApi('/timetable/');
      
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const now = new Date();
      const currentDay = days[now.getDay()];
      
      setDayName(currentDay);
      
      const currentTime = now.getHours() * 60 + now.getMinutes();

      // filter for today
      let todaysClasses = tt.filter((e: any) => e.day_of_week === currentDay);
      
      // sort by start time
      todaysClasses.sort((a: any, b: any) => {
        const [ah, am] = a.start_time.split(':').map(Number);
        const [bh, bm] = b.start_time.split(':').map(Number);
        return (ah * 60 + am) - (bh * 60 + bm);
      });
      
      let comp = 0, curr = 0, upc = 0;
      
      const formatted = todaysClasses.map((cls: any) => {
        const [sh, sm] = cls.start_time.split(':').map(Number);
        const [eh, em] = cls.end_time.split(':').map(Number);
        
        const startMins = sh * 60 + sm;
        const endMins = eh * 60 + em;
        
        let type = 'upcoming';
        if (currentTime >= endMins) {
          type = 'completed';
          comp++;
        } else if (currentTime >= startMins && currentTime < endMins) {
          type = 'current';
          curr++;
        } else {
          upc++;
        }
        
        return {
          id: cls.id,
          time: `${cls.start_time} - ${cls.end_time}`,
          type,
          subject: cls.subject,
          room: cls.room,
          faculty: cls.faculty
        };
      });
      
      setSchedule(formatted);
      setCompleted(comp);
      setCurrent(curr);
      setUpcoming(upc);
      
      // Assume an 8 period day max
      setFree(Math.max(0, 8 - formatted.length));
      
    } catch (err: any) {
      setError(err.message || 'Failed to load schedule');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-10 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">Today's Schedule</h1>
        <p className="text-on-surface-variant mt-1">Section {contextName || 'Unknown'} • {dayName}</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5" /> {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
          <RefreshCw className="w-8 h-8 animate-spin text-primary mb-4" />
          <p>Loading your schedule...</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
            <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Completed</p>
                <p className="text-xl font-bold text-on-surface">{completed}</p>
              </div>
            </div>
            <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 flex items-center gap-3 ring-1 ring-primary/20 shadow-[0_0_15px_rgba(var(--primary-rgb),0.1)]">
              <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 animate-pulse">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-primary uppercase tracking-wider mb-0.5">Current</p>
                <p className="text-xl font-bold text-on-surface">{current}</p>
              </div>
            </div>
            <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                <ArrowRight className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Upcoming</p>
                <p className="text-xl font-bold text-on-surface">{upcoming}</p>
              </div>
            </div>
            <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/30 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Free / Breaks</p>
                <p className="text-xl font-bold text-on-surface">{free}</p>
              </div>
            </div>
          </div>

          {schedule.length === 0 ? (
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-12 text-center text-on-surface-variant">
              <div className="w-16 h-16 bg-surface-container-low rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-on-surface mb-2">No Classes Today</h3>
              <p>You have a completely free day. Enjoy your time off!</p>
            </div>
          ) : (
            <div className="relative border-l-2 border-outline-variant/30 ml-4 pl-8 space-y-8 mt-10">
              {schedule.map((item) => (
                <div key={item.id} className="relative">
                  {/* Timeline dot */}
                  <div className={`absolute -left-[41px] w-5 h-5 rounded-full border-4 border-surface-container-lowest flex items-center justify-center
                    ${item.type === 'completed' ? 'bg-emerald-500' : 
                      item.type === 'current' ? 'bg-primary ring-4 ring-primary/20' : 
                      item.type === 'upcoming' ? 'bg-blue-500' : 'bg-outline-variant/50'}`}
                  ></div>

                  {/* Time label */}
                  <div className="absolute -left-28 top-0 text-sm font-bold text-on-surface-variant w-16 text-right">
                    {item.time.split(' - ')[0]}
                  </div>

                  <div className={`bg-surface-container-lowest border rounded-2xl p-6 transition-all hover:shadow-md
                    ${item.type === 'current' ? 'border-primary ring-1 ring-primary/20 shadow-sm' : 'border-outline-variant/30 hover:border-outline-variant'}`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-on-surface mb-1">{item.subject}</h3>
                        <div className="flex items-center gap-2 mt-2">
                           <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider bg-surface-container border border-outline-variant/10 uppercase text-on-surface-variant">
                             {item.room}
                           </span>
                        </div>
                      </div>
                      {item.type === 'current' && (
                        <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-[10px] font-extrabold uppercase tracking-wider animate-pulse flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 bg-primary rounded-full"></span> Ongoing
                        </span>
                      )}
                      {item.type === 'completed' && (
                        <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Done
                        </span>
                      )}
                    </div>
                    
                    <div className="pt-4 border-t border-outline-variant/10 flex items-center justify-between text-sm">
                      <div className="flex items-center gap-4 text-on-surface-variant font-medium">
                        <span className="flex items-center gap-1.5 bg-surface-container px-3 py-1.5 rounded-lg border border-outline-variant/10">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span> {item.faculty}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-on-surface-variant/70">{item.time}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
