import React, { useState, useEffect } from 'react';
import { BookOpen, Activity, AlertCircle, Layers, RefreshCw, AlertTriangle, Calendar, FlaskConical, GraduationCap } from 'lucide-react';
import { getFacultyWorkload } from '../../api';

export default function MyWorkload() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const workloadData = await getFacultyWorkload();
        setData(workloadData);
      } catch (err: any) {
        setError(err.message || 'Failed to load workload data');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="flex flex-col items-center gap-4 text-primary">
          <RefreshCw className="w-8 h-8 animate-spin" />
          <p className="font-bold animate-pulse">Loading workload...</p>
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

  const totalHours = data?.weekly_hours || 0;
  const maxHours = data?.max_weekly_hours || 18;
  const minHours = data?.min_weekly_hours || 12;
  const percentage = data?.utilization_pct !== undefined ? data.utilization_pct : Math.min(100, Math.round((totalHours / maxHours) * 100));

  let statusClass = "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
  let statusText = "Optimal Workload";
  let barColor = "bg-emerald-500";
  
  if (totalHours < minHours) {
    statusClass = "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20";
    statusText = "Underloaded (< Minimum)";
    barColor = "bg-blue-500";
  } else if (totalHours > maxHours) {
    statusClass = "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20";
    statusText = "Overloaded (> Limit)";
    barColor = "bg-rose-500";
  } else if (totalHours === maxHours) {
    statusClass = "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20";
    statusText = "At Maximum Capacity";
    barColor = "bg-amber-500";
  }

  return (
    <div className="space-y-8 pb-12 max-w-5xl mx-auto animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">My Teaching Workload</h1>
        <p className="text-on-surface-variant mt-1">Review live weekly teaching allocations, limits, and subject distribution.</p>
      </div>

      <div className="bg-surface-container border border-outline-variant/30 rounded-[2rem] overflow-hidden shadow-none">
        {/* Main Banner */}
        <div className="p-8 sm:p-10 text-center relative overflow-hidden bg-surface-container-low border-b border-outline-variant/30">
          <div className="absolute top-0 left-0 w-64 h-64 bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-64 h-64 bg-gradient-to-tl from-secondary/10 to-transparent rounded-full blur-3xl"></div>
          
          <h2 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Live Assigned Weekly Load</h2>
          
          <div className="flex items-end justify-center gap-2 mb-4">
            <span className="text-7xl font-black text-on-surface tracking-tighter leading-none">{totalHours}</span>
            <span className="text-xl font-bold text-on-surface-variant mb-2">/ {maxHours} hrs</span>
          </div>
          
          <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold border ${statusClass}`}>
            <Activity className="w-4 h-4" /> {statusText}
          </div>
        </div>
        
        {/* Progress & Quick Stats */}
        <div className="p-8 sm:p-10 space-y-8">
          <div>
            <div className="flex justify-between items-end mb-2">
              <span className="text-sm font-bold text-on-surface">Weekly Utilization</span>
              <span className="text-sm font-bold text-on-surface">{percentage}%</span>
            </div>
            <div className="w-full h-3.5 bg-surface-container-highest rounded-full overflow-hidden border border-outline-variant/10">
              <div 
                className={`h-full ${barColor} rounded-full transition-all duration-1000 ease-out`}
                style={{ width: `${Math.min(100, percentage)}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-xs text-on-surface-variant mt-2 font-medium">
              <span>Min Target: {minHours} hrs/week</span>
              <span className="flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> Department Max: {maxHours} hrs/week</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-outline-variant/30">
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center mb-2">
                <BookOpen className="w-5 h-5" />
              </div>
              <p className="text-2xl font-black text-on-surface">{data?.total_classes || 0}</p>
              <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mt-0.5">Total Classes</p>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-2">
                <GraduationCap className="w-5 h-5" />
              </div>
              <p className="text-2xl font-black text-on-surface">{data?.lecture_hours || 0}</p>
              <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mt-0.5">Lecture Hours</p>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center mb-2">
                <FlaskConical className="w-5 h-5" />
              </div>
              <p className="text-2xl font-black text-on-surface">{data?.practical_hours || 0}</p>
              <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mt-0.5">Lab / Practical</p>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-2">
                <Layers className="w-5 h-5" />
              </div>
              <p className="text-2xl font-black text-on-surface">{data?.free_periods || 0}</p>
              <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mt-0.5">Free Periods</p>
            </div>
          </div>
        </div>
      </div>

      {/* Daily Class Distribution */}
      {data?.daily_breakdown && (
        <div className="bg-surface-container border border-outline-variant/30 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Calendar className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-on-surface">Daily Distribution</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            {Object.entries(data.daily_breakdown).map(([day, hours]: [string, any]) => (
              <div key={day} className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-3.5 text-center">
                <p className="text-xs font-bold text-on-surface-variant uppercase mb-1">{day.slice(0, 3)}</p>
                <p className="text-2xl font-black text-on-surface">{hours}</p>
                <p className="text-[10px] text-on-surface-variant font-medium mt-0.5">hrs</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Subject-Wise Breakdown Table */}
      {data?.subject_breakdown && data.subject_breakdown.length > 0 && (
        <div className="bg-surface-container border border-outline-variant/30 rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-outline-variant/30 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-on-surface">Subject-Wise Teaching Load</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-container-low border-b border-outline-variant/30 text-on-surface-variant text-xs uppercase font-bold">
                <tr>
                  <th className="px-6 py-4">Code</th>
                  <th className="px-6 py-4">Subject Name</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Credits</th>
                  <th className="px-6 py-4">Sections</th>
                  <th className="px-6 py-4 text-right">Weekly Hrs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {data.subject_breakdown.map((s: any, idx: number) => (
                  <tr key={idx} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-primary">{s.subject_code}</td>
                    <td className="px-6 py-4 font-medium text-on-surface">{s.subject_name}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        s.type?.toLowerCase() === 'practical' ? 'bg-purple-500/10 text-purple-600' : 'bg-blue-500/10 text-blue-600'
                      }`}>
                        {s.type || 'Theory'}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-on-surface-variant">{s.credits}</td>
                    <td className="px-6 py-4 font-medium text-on-surface-variant">{s.sections_count} Section(s)</td>
                    <td className="px-6 py-4 text-right font-black text-on-surface">{s.weekly_hours} hrs</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
