import React, { useState, useEffect } from 'react';
import { BookOpen, Layers, Clock, GraduationCap, ArrowRight, BookMarked, Activity, ShieldAlert, Sparkles, Building2, RefreshCw, AlertTriangle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { getFacultySubjects } from '../../api';

export default function MySubjects() {
  const { user, contextName } = useAuthStore();
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        setLoading(true);
        const data = await getFacultySubjects();
        setSubjects(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load subjects');
      } finally {
        setLoading(false);
      }
    };
    fetchSubjects();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="flex flex-col items-center gap-4 text-primary">
          <RefreshCw className="w-8 h-8 animate-spin" />
          <p className="font-bold animate-pulse">Loading subjects...</p>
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

  const totalHours = subjects.reduce((acc, s) => acc + s.lecture_hours + s.practical_hours, 0);

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">My Subjects</h1>
          <p className="text-on-surface-variant mt-1">View the subjects assigned to you for the current semester.</p>
        </div>
      </div>

      <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-6 mb-8 flex flex-wrap gap-6 items-center">
        <div className="flex items-center gap-4 border-r border-outline-variant/30 pr-6">
          <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Total Subjects</p>
            <p className="text-2xl font-bold text-on-surface">{subjects.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Total Subject Hours</p>
            <p className="text-2xl font-bold text-on-surface">{totalHours}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-6">
        {subjects.map((subject, index) => {
          const styles = [
            { bg: 'bg-[#f4f7f6] dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconBg: 'bg-[#89a8b2] dark:bg-blue-500/30', iconColor: 'text-[#1a365d] dark:text-blue-100' },
            { bg: 'bg-[#f8f6f0] dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50', blob: 'from-[#d4ecd9] dark:from-emerald-400/15', iconBg: 'bg-[#98c9a3] dark:bg-emerald-500/30', iconColor: 'text-[#1d4d29] dark:text-emerald-100' },
            { bg: 'bg-[#f4f6f8] dark:bg-gradient-to-br dark:from-purple-800/80 dark:to-purple-950/80 dark:border-purple-500/30 dark:hover:border-purple-400/50', blob: 'from-[#fdf6e3] dark:from-purple-400/15', iconBg: 'bg-[#e0c082] dark:bg-purple-500/30', iconColor: 'text-[#5c4009] dark:text-purple-100' },
            { bg: 'bg-[#f9f3f4] dark:bg-gradient-to-br dark:from-rose-800/80 dark:to-rose-950/80 dark:border-rose-500/30 dark:hover:border-rose-400/50', blob: 'from-[#f5e4e7] dark:from-rose-400/15', iconBg: 'bg-[#d69fa8] dark:bg-rose-500/30', iconColor: 'text-[#5d1c28] dark:text-rose-100' },
          ];
          const style = styles[index % styles.length];

          return (
            <div key={subject.id} className={`relative overflow-hidden rounded-[2rem] transition-all duration-500 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 ${style.bg} hover:-translate-y-1 hover:shadow-lg`}>
              <div className={`absolute top-0 right-0 w-[300px] h-[300px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-3xl pointer-events-none`}></div>
              
              <div className="relative p-8 z-10 flex flex-col h-full">
                <div className="flex justify-between items-start mb-6">
                  <div className={`w-14 h-14 rounded-[1.25rem] flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconColor} shadow-inner`}>
                    {subject.type === 'Practical' ? <Sparkles className="w-7 h-7 stroke-[1.5]" /> : <BookMarked className="w-7 h-7 stroke-[1.5]" />}
                  </div>
                  <span className="px-3 py-1 bg-surface-container-lowest/50 backdrop-blur rounded-lg text-xs font-bold border border-outline-variant/10 uppercase tracking-wider text-on-surface">
                    {subject.type}
                  </span>
                </div>
                
                <div className="mb-8">
                  <h3 className="text-2xl font-bold text-on-surface tracking-tight leading-tight mb-2 pr-4">
                    {subject.name}
                  </h3>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider bg-surface-container-lowest/50 border border-outline-variant/10 uppercase text-on-surface-variant">
                    {subject.code}
                  </span>
                </div>
                
                <div className="mt-auto grid grid-cols-2 gap-4">
                  <div className="bg-surface-container-lowest/50 rounded-2xl p-4 border border-outline-variant/10 flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> Assigned Sections</span>
                    <span className="text-sm font-bold text-on-surface">{subject.sections_count} Sections</span>
                  </div>
                  <div className="bg-surface-container-lowest/50 rounded-2xl p-4 border border-outline-variant/10 flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5"><GraduationCap className="w-3.5 h-3.5" /> Credits</span>
                    <span className="text-sm font-bold text-on-surface">{subject.credits} Credits</span>
                  </div>
                  <div className="col-span-2 bg-surface-container-lowest/50 rounded-2xl p-4 border border-outline-variant/10 flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Course Workload</span>
                    <span className="text-sm font-bold text-on-surface">{subject.lecture_hours + subject.practical_hours} Hours / Week</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="mt-8 p-6 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-3xl flex gap-4">
        <ShieldAlert className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" />
        <div>
          <h4 className="font-bold text-amber-800 dark:text-amber-300">Read-Only View</h4>
          <p className="text-sm text-amber-700/80 dark:text-amber-400/80 mt-1">
            Subject assignments are managed by the Department Admin. If you notice any discrepancies in your assigned subjects, please report a timetable issue.
          </p>
        </div>
      </div>
    </div>
  );
}
