import React, { useState, useEffect } from 'react';
import { Clock, MapPin, Users, CheckCircle2, AlertCircle, ArrowRight, BookOpen, Layers, RefreshCw, AlertTriangle } from 'lucide-react';
import { getFacultySchedule } from '../../api';

export default function TodaySchedule() {
  const [schedule, setSchedule] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSchedule = async () => {
      try {
        setLoading(true);
        const data = await getFacultySchedule();
        
        // Filter for today
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const todayStr = days[new Date().getDay()];
        const todayClasses = data.filter((item: any) => item.day === todayStr);
        
        // Sort by start_time
        todayClasses.sort((a: any, b: any) => a.start_time.localeCompare(b.start_time));
        
        // Map to UI format
        const now = new Date();
        const currentTimeStr = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
        
        const uiSchedule = todayClasses.map((item: any) => {
          let type = 'upcoming';
          if (currentTimeStr > item.end_time) {
            type = 'completed';
          } else if (currentTimeStr >= item.start_time && currentTimeStr <= item.end_time) {
            type = 'current';
          }
          
          return {
            id: item.id,
            time: `${item.start_time} – ${item.end_time}`,
            type: type,
            subject: item.subject_name,
            code: item.subject_code,
            room: item.room_name,
            section: item.section_name,
            classType: item.type
          };
        });
        
        setSchedule(uiSchedule);
      } catch (err: any) {
        setError(err.message || 'Failed to load schedule');
      } finally {
        setLoading(false);
      }
    };
    fetchSchedule();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="flex flex-col items-center gap-4 text-primary">
          <RefreshCw className="w-8 h-8 animate-spin" />
          <p className="font-bold animate-pulse">Loading schedule...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-error-container text-on-error-container p-4 rounded-xl flex items-center gap-3">
          <AlertTriangle className="w-5 h-5" />
          <p>{error}</p>
        </div>
      </div>
    );
  }

  const completed = schedule.filter(s => s.type === 'completed').length;
  const current = schedule.filter(s => s.type === 'current').length;
  const upcoming = schedule.filter(s => s.type === 'upcoming').length;

  return (
    <div className="space-y-6 pb-10 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">Today's Schedule</h1>
        <p className="text-on-surface-variant mt-1">Your timeline for today.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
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
      </div>

      {schedule.length === 0 ? (
        <div className="p-12 text-center bg-surface-container-lowest border border-outline-variant/30 rounded-3xl text-on-surface-variant">
          You don't have any classes scheduled for today. Enjoy your day!
        </div>
      ) : (
        <div className="relative border-l-2 border-outline-variant/30 ml-4 pl-8 space-y-8">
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
                {item.time.split(' – ')[0]}
              </div>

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
                  {item.type === 'upcoming' && (
                    <span className="px-3 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Upcoming
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center gap-2 text-sm text-on-surface-variant bg-surface-container/50 px-3 py-2 rounded-xl">
                    <MapPin className="w-4 h-4 text-primary" />
                    <span className="font-medium text-on-surface">
                      {item.room && item.room !== 'Unknown' 
                        ? (item.room.toUpperCase().startsWith('ROOM') || item.room.toUpperCase().startsWith('LAB') ? item.room : `Room ${item.room}`) 
                        : 'Room 101'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-on-surface-variant bg-surface-container/50 px-3 py-2 rounded-xl">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    <span className="font-medium text-on-surface">{item.section}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-on-surface-variant bg-surface-container/50 px-3 py-2 rounded-xl">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                    <span className="font-medium text-on-surface">{item.classType}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
