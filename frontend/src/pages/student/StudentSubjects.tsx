import { BookOpen, BookMarked, Clock, Sparkles, User, Hash } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function StudentSubjects() {
  const { contextName } = useAuthStore();

  const mockSubjects = [
    { id: 1, code: 'CS301', name: 'Database Management Systems', type: 'Theory', faculty: 'Dr. Sharma', credits: 4, hours: 4 },
    { id: 2, code: 'CS303', name: 'Operating Systems', type: 'Theory', faculty: 'Prof. Verma', credits: 4, hours: 4 },
    { id: 3, code: 'AI401', name: 'Artificial Intelligence', type: 'Theory', faculty: 'Dr. Amit', credits: 3, hours: 3 },
    { id: 4, code: 'CS301-P', name: 'DBMS Lab', type: 'Practical', faculty: 'Prof. Desai', credits: 2, hours: 2 },
    { id: 5, code: 'PY-201', name: 'Python Lab', type: 'Practical', faculty: 'Prof. Desai', credits: 2, hours: 2 },
  ];

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">My Subjects</h1>
        <p className="text-on-surface-variant mt-1">Subjects assigned to your section ({contextName || 'CSE-A'}) this semester.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {mockSubjects.map((subject, index) => {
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
              
              <div className="relative p-6 sm:p-8 z-10 flex flex-col h-full">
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
                
                <div className="mt-auto space-y-4">
                  <div className="bg-surface-container-lowest/50 rounded-2xl p-4 border border-outline-variant/10 flex items-center gap-3">
                    <User className="w-4 h-4 text-outline" />
                    <div>
                      <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Assigned Faculty</p>
                      <p className="text-sm font-bold text-on-surface">{subject.faculty}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-surface-container-lowest/50 rounded-2xl p-4 border border-outline-variant/10 flex flex-col gap-1">
                      <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5"><Hash className="w-3.5 h-3.5" /> Credits</span>
                      <span className="text-sm font-bold text-on-surface">{subject.credits}</span>
                    </div>
                    <div className="bg-surface-container-lowest/50 rounded-2xl p-4 border border-outline-variant/10 flex flex-col gap-1">
                      <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Workload</span>
                      <span className="text-sm font-bold text-on-surface">{subject.hours} hrs/wk</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
