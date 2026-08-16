import React, { useState, useEffect } from 'react';
import { Clock, BookOpen, Activity, AlertCircle, Layers, RefreshCw, AlertTriangle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { getFacultyDashboard } from '../../api';

export default function MyWorkload() {
  const { user } = useAuthStore();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const dashboardData = await getFacultyDashboard();
        setData(dashboardData);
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

  const maxHours = 18; // Default limit
  const totalHours = data?.weekly_hours || 0;
  const percentage = Math.min((totalHours / maxHours) * 100, 100);

  let statusClass = "text-emerald-600 dark:text-emerald-400";
  let statusText = "Normal Workload";
  let barColor = "bg-emerald-500";
  
  if (totalHours < 8) {
    statusClass = "text-blue-600 dark:text-blue-400";
    statusText = "Underloaded";
    barColor = "bg-blue-500";
  } else if (totalHours > 16) {
    statusClass = "text-rose-600 dark:text-rose-400";
    statusText = "Near Maximum / Overloaded";
    barColor = "bg-rose-500";
  }

  return (
    <div className="space-y-6 pb-10 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">My Workload</h1>
        <p className="text-on-surface-variant mt-1">Review your weekly teaching hours and limits.</p>
      </div>

      <div className="bg-surface-container border border-outline-variant/30 rounded-[2rem] overflow-hidden shadow-none mt-6">
        <div className="p-8 sm:p-10 text-center relative overflow-hidden bg-surface-container-low border-b border-outline-variant/30">
          <div className="absolute top-0 left-0 w-64 h-64 bg-gradient-to-br from-primary/5 to-transparent rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-64 h-64 bg-gradient-to-tl from-secondary/5 to-transparent rounded-full blur-3xl"></div>
          
          <h2 className="text-sm font-bold text-on-surface-variant uppercase tracking-widest mb-4">Current Weekly Load</h2>
          
          <div className="flex items-end justify-center gap-2 mb-4">
            <span className="text-7xl font-black text-on-surface tracking-tighter leading-none">{totalHours}</span>
            <span className="text-xl font-bold text-on-surface-variant mb-2">/ {maxHours} hrs</span>
          </div>
          
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border border-current/20 ${statusClass} bg-current/10`}>
            <Activity className="w-4 h-4" /> {statusText}
          </div>
        </div>
        
        <div className="p-8 sm:p-10 space-y-8">
          <div>
            <div className="flex justify-between items-end mb-2">
              <span className="text-sm font-bold text-on-surface">Capacity Utilization</span>
              <span className="text-sm font-bold text-on-surface">{percentage.toFixed(0)}%</span>
            </div>
            <div className="w-full h-4 bg-surface-container-highest rounded-full overflow-hidden border border-outline-variant/10">
              <div 
                className={`h-full ${barColor} rounded-full transition-all duration-1000 ease-out`}
                style={{ width: `${percentage}%` }}
              ></div>
            </div>
            <p className="text-xs text-on-surface-variant mt-2 font-medium flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> Department limit is set to {maxHours} hours/week for your designation.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-outline-variant/30">
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Total Assigned Classes</p>
                <p className="text-xl font-bold text-on-surface">{data?.total_classes || 0}</p>
              </div>
            </div>
            <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                <Layers className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Free Periods</p>
                <p className="text-xl font-bold text-on-surface">{data?.free_periods || 0}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
