import React, { useState, useEffect } from 'react';
import { Layers, GraduationCap, Users, User, ShieldAlert, ArrowRight, RefreshCw, AlertTriangle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { getFacultySections } from '../../api';

export default function MySections() {
  const { user } = useAuthStore();
  const [sections, setSections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSections = async () => {
      try {
        setLoading(true);
        const data = await getFacultySections();
        setSections(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load sections');
      } finally {
        setLoading(false);
      }
    };
    fetchSections();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="flex flex-col items-center gap-4 text-primary">
          <RefreshCw className="w-8 h-8 animate-spin" />
          <p className="font-bold animate-pulse">Loading sections...</p>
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

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">My Sections</h1>
          <p className="text-on-surface-variant mt-1">View the student sections you are teaching this semester.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sections.map((sec, index) => {
          const styles = [
            { bg: 'bg-[#f4f7f6] dark:bg-gradient-to-br dark:from-blue-800/80 dark:to-blue-950/80 dark:border-blue-500/30 dark:hover:border-blue-400/50', blob: 'from-[#e0efeb] dark:from-blue-400/15', iconBg: 'bg-[#89a8b2] dark:bg-blue-500/30', iconColor: 'text-[#1a365d] dark:text-blue-100', pillBg: 'bg-[#e2edf2] dark:bg-blue-400/20', pillText: 'text-[#2c5282] dark:text-blue-200' },
            { bg: 'bg-[#f8f6f0] dark:bg-gradient-to-br dark:from-emerald-800/80 dark:to-emerald-950/80 dark:border-emerald-500/30 dark:hover:border-emerald-400/50', blob: 'from-[#d4ecd9] dark:from-emerald-400/15', iconBg: 'bg-[#98c9a3] dark:bg-emerald-500/30', iconColor: 'text-[#1d4d29] dark:text-emerald-100', pillBg: 'bg-[#e6f4ea] dark:bg-emerald-400/20', pillText: 'text-[#276749] dark:text-emerald-200' },
          ];
          const style = styles[index % styles.length];

          return (
            <div key={sec.id} className={`relative overflow-hidden rounded-[2rem] transition-all duration-500 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-outline-variant/10 ${style.bg} hover:-translate-y-1 hover:shadow-lg`}>
              <div className={`absolute top-0 right-0 w-[300px] h-[300px] bg-gradient-to-bl ${style.blob} to-transparent rounded-full opacity-40 -translate-y-1/4 translate-x-1/4 blur-3xl pointer-events-none`}></div>
              
              <div className="relative p-8 z-10 flex flex-col h-full">
                <div className="flex justify-between items-start mb-6">
                  <div className={`w-14 h-14 rounded-[1.25rem] flex items-center justify-center shrink-0 ${style.iconBg} ${style.iconColor} shadow-inner`}>
                    <Layers className="w-7 h-7 stroke-[1.5]" />
                  </div>
                  {/* Semester not returned by basic endpoint but can be fetched if needed, omitting for now */}
                </div>
                
                <div className="mb-6">
                  <h3 className="text-3xl font-bold text-on-surface tracking-tight leading-tight mb-2 pr-4">
                    {sec.name}
                  </h3>
                </div>
                
                <div className="mt-auto space-y-4">
                  <div className="bg-surface-container-lowest/50 rounded-2xl p-4 border border-outline-variant/10 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Total Students</p>
                      <p className="text-lg font-bold text-on-surface">{sec.student_strength} Enrolled</p>
                    </div>
                  </div>
                  
                  <div className="bg-surface-container-lowest/50 rounded-2xl p-4 border border-outline-variant/10 flex flex-col gap-2">
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Subjects You Teach Here</p>
                    <ul className="space-y-1.5">
                      <li className="text-sm font-bold text-on-surface flex items-center gap-2 before:content-[''] before:w-1.5 before:h-1.5 before:bg-primary before:rounded-full">
                        {sec.subjects_taught_count} Subjects
                      </li>
                    </ul>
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
