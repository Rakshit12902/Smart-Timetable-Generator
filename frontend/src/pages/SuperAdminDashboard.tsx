import React, { useState, useEffect } from 'react';
import { Building2, ShieldCheck, Settings2, Clock, AlertTriangle } from 'lucide-react';
import { getSuperAdminStats, getSuperAdminRecentActivity } from '../api';

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState({
    totalDepartments: 0,
    active: 0,
    inactive: 0,
    departmentAdmins: 0,
    setupPending: 0
  });

  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [statsData, activityData] = await Promise.all([
          getSuperAdminStats().catch(() => ({
            totalDepartments: 0,
            active: 0,
            inactive: 0,
            departmentAdmins: 0,
            setupPending: 0
          })),
          getSuperAdminRecentActivity().catch(() => [])
        ]);
        setStats(statsData || {
          totalDepartments: 0,
          active: 0,
          inactive: 0,
          departmentAdmins: 0,
          setupPending: 0
        });
        setRecentActivity(Array.isArray(activityData) ? activityData : []);
      } catch (err: any) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  /* Mock Data as per plan
  const mockStats = {
    totalDepartments: 8,
    active: 7,
    inactive: 1,
    departmentAdmins: 8,
    setupPending: 2
  };

  const mockRecentActivity = [
    { id: 1, dept: 'CSE', action: 'Updated', time: '10 mins ago', type: 'update' },
    { id: 2, dept: 'ECE', action: 'Created', time: '1 hour ago', type: 'create' },
    { id: 3, dept: 'ME', action: 'Admin Changed', time: '2 hours ago', type: 'admin' },
    { id: 4, dept: 'CE', action: 'Deactivated', time: '1 day ago', type: 'status' },
  ];
  */

  if (loading) {
    return <div className="p-6 text-center text-on-surface-variant">Loading dashboard...</div>;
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
    <div className="p-6 sm:p-10 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-on-surface tracking-tight">System Overview</h1>
          <p className="text-on-surface-variant mt-1 text-sm">Global institutional metrics and department statuses.</p>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 flex items-center gap-4 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="w-12 h-12 rounded-xl bg-primary/20 text-primary flex items-center justify-center shrink-0 relative z-10">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-semibold text-on-surface-variant">Total Departments</p>
            <p className="text-2xl font-black text-on-surface">{stats.totalDepartments}</p>
          </div>
        </div>
        
        <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 flex items-center gap-4 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0 relative z-10">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-semibold text-on-surface-variant">Active Departments</p>
            <p className="text-2xl font-black text-on-surface">{stats.active}</p>
          </div>
        </div>

        <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 flex items-center gap-4 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-error/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="w-12 h-12 rounded-xl bg-error/20 text-error flex items-center justify-center shrink-0 relative z-10">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-semibold text-on-surface-variant">Inactive</p>
            <p className="text-2xl font-black text-on-surface">{stats.inactive}</p>
          </div>
        </div>

        <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 flex items-center gap-4 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-tertiary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="w-12 h-12 rounded-xl bg-tertiary/20 text-tertiary flex items-center justify-center shrink-0 relative z-10">
            <Settings2 className="w-6 h-6" />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-semibold text-on-surface-variant">Setup Pending</p>
            <p className="text-2xl font-black text-on-surface">{stats.setupPending}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <div className="bg-surface-container rounded-3xl p-6 border border-outline-variant/30">
          <h2 className="text-lg font-bold text-on-surface mb-6 flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Recent Activity
          </h2>
          <div className="space-y-4">
            {recentActivity.map((act) => (
              <div key={act.id} className="flex items-center justify-between p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/20 hover:border-outline-variant/40 transition-colors">
                <div className="flex flex-col">
                  <span className="font-bold text-sm text-on-surface">{act.dept}</span>
                  <span className="text-xs text-on-surface-variant">{act.action}</span>
                </div>
                <span className="text-xs font-medium text-outline">{act.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* System Health */}
        <div className="bg-surface-container rounded-3xl p-6 border border-outline-variant/30">
          <h2 className="text-lg font-bold text-on-surface mb-6 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-500" />
            System Alerts
          </h2>
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/20 flex gap-3 items-center justify-center text-on-surface-variant h-32">
              <p className="text-sm">No active system alerts.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
