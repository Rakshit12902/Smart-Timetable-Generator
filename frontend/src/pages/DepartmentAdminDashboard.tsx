import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, Building, BookOpen, Layers, 
  DoorOpen, CalendarCheck, AlertTriangle, FileText,
  UserPlus, Settings, PlayCircle, RefreshCw
} from 'lucide-react';
import { getAdminStats, getAdminRecentActivity } from '../api';
import { useAuthStore } from '../store/authStore';

export default function DepartmentAdminDashboard() {
  const { contextName, contextId } = useAuthStore();
  const [stats, setStats] = useState({
    faculty: 0,
    subjects: 0,
    sections: 0,
    rooms: 0,
    labs: 0,
    activeTimetables: 0,
    draftTimetables: 0,
    hardConflicts: 0,
    softConflicts: 0
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [lastImportResult, setLastImportResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [statsData, activityData] = await Promise.all([
          getAdminStats().catch(() => ({
            faculty: 0,
            subjects: 0,
            sections: 0,
            rooms: 0,
            labs: 0,
            activeTimetables: 0,
            draftTimetables: 0,
            hardConflicts: 0,
            softConflicts: 0
          })),
          getAdminRecentActivity().catch(() => [])
        ]);
        setStats(statsData || {
          faculty: 0,
          subjects: 0,
          sections: 0,
          rooms: 0,
          labs: 0,
          activeTimetables: 0,
          draftTimetables: 0,
          hardConflicts: 0,
          softConflicts: 0
        });
        setRecentActivity(Array.isArray(activityData) ? activityData : []);
      } catch (err: any) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Load last import result scoped strictly to active department
    const deptKey = contextId ? `lastImportResult_${contextId}` : 'lastImportResult';
    const savedImport = localStorage.getItem(deptKey);
    if (savedImport) {
      try {
        const parsed = JSON.parse(savedImport);
        if (!contextId || parsed.departmentId === contextId) {
          setLastImportResult(parsed);
        } else {
          setLastImportResult(null);
        }
      } catch (e) {
        setLastImportResult(null);
      }
    } else {
      setLastImportResult(null);
    }
  }, [contextId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="flex flex-col items-center gap-4 text-primary">
          <RefreshCw className="w-8 h-8 animate-spin" />
          <p className="font-bold animate-pulse">Loading department data...</p>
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
    <div className="space-y-8 max-w-7xl mx-auto pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">{contextName || "Department"} Dashboard</h1>
          <p className="text-on-surface-variant mt-1">Manage your academic resources, faculty, and timetables.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/constraints" className="flex items-center gap-2 px-4 py-2 bg-surface-container border border-outline-variant/30 text-on-surface rounded-xl hover:bg-surface-container-low transition-colors font-medium">
            <Settings className="w-4 h-4" />
            Time & Constraints
          </Link>
          <Link to="/timetable" className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-xl font-medium hover:bg-primary/90 transition-colors shadow-sm">
            <PlayCircle className="w-4 h-4" />
            Generate Timetable
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-bold text-on-surface mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {[
            { label: 'Add Faculty', icon: UserPlus, color: 'text-primary', bg: 'bg-primary/10 hover:bg-primary/20', path: '/faculty' },
            { label: 'Add Subject', icon: BookOpen, color: 'text-tertiary', bg: 'bg-tertiary/10 hover:bg-tertiary/20', path: '/subjects' },
            { label: 'Add Room', icon: DoorOpen, color: 'text-emerald-500', bg: 'bg-emerald-500/10 hover:bg-emerald-500/20', path: '/rooms' },
            { label: 'Add Lab', icon: Building, color: 'text-blue-500', bg: 'bg-blue-500/10 hover:bg-blue-500/20', path: '/rooms' },
            { label: 'Add Section', icon: Layers, color: 'text-purple-500', bg: 'bg-purple-500/10 hover:bg-purple-500/20', path: '/programs' },
            { label: 'Conflicts', icon: AlertTriangle, color: 'text-error', bg: 'bg-error/10 hover:bg-error/20', path: '/timetable' },
          ].map((action, idx) => (
            <Link to={action.path} key={idx} className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-outline-variant/10 transition-all shadow-none group ${action.bg}`}>
              <action.icon className={`w-6 h-6 ${action.color} group-hover:scale-110 transition-transform`} />
              <span className="text-xs font-bold text-on-surface-variant">{action.label}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Stats Column */}
        <div className="lg:col-span-2 space-y-8">
          <div>
            <h2 className="text-lg font-bold text-on-surface mb-4">Academic Overview</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 flex items-center gap-4 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="w-12 h-12 rounded-xl bg-primary/20 text-primary flex items-center justify-center shrink-0 relative z-10">
                  <Users className="w-6 h-6" />
                </div>
                <div className="relative z-10">
                  <p className="text-sm font-semibold text-on-surface-variant">Total Faculty</p>
                  <p className="text-2xl font-black text-on-surface">{stats.faculty}</p>
                </div>
              </div>

              <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 flex items-center gap-4 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-tertiary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="w-12 h-12 rounded-xl bg-tertiary/20 text-tertiary flex items-center justify-center shrink-0 relative z-10">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div className="relative z-10">
                  <p className="text-sm font-semibold text-on-surface-variant">Subjects Offered</p>
                  <p className="text-2xl font-black text-on-surface">{stats.subjects}</p>
                </div>
              </div>

              <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 flex items-center gap-4 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="w-12 h-12 rounded-xl bg-purple-500/20 text-purple-500 flex items-center justify-center shrink-0 relative z-10">
                  <Layers className="w-6 h-6" />
                </div>
                <div className="relative z-10">
                  <p className="text-sm font-semibold text-on-surface-variant">Student Sections</p>
                  <p className="text-2xl font-black text-on-surface">{stats.sections}</p>
                </div>
              </div>

              <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 flex items-center gap-4 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0 relative z-10">
                  <DoorOpen className="w-6 h-6" />
                </div>
                <div className="relative z-10">
                  <p className="text-sm font-semibold text-on-surface-variant">Rooms & Labs</p>
                  <p className="text-2xl font-black text-on-surface">{stats.rooms + stats.labs}</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-on-surface">Recent Timetable Activity</h2>
              <button className="text-sm text-primary font-medium hover:underline">View All</button>
            </div>
            
            <div className="bg-surface-container rounded-3xl p-2 border border-outline-variant/30">
              {recentActivity.length === 0 ? (
                <div className="p-4 text-center text-on-surface-variant text-sm">No recent activity found.</div>
              ) : (
                recentActivity.map((act, index) => (
                  <div key={act.id || index} className="flex items-center justify-between p-4 hover:bg-surface-container-high transition-colors rounded-2xl">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-surface-container-lowest ${
                        act.type === 'create' ? 'text-emerald-500' :
                        act.type === 'update' ? 'text-blue-500' :
                        'text-tertiary'
                      }`}>
                        <CalendarCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-on-surface">{act.dept}</p>
                        <p className="text-xs text-on-surface-variant">{act.action}</p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-outline">{act.time}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {lastImportResult && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-on-surface">Recent Import Activity</h2>
                <span className="text-xs text-on-surface-variant font-medium">
                  {new Date(lastImportResult.timestamp).toLocaleString()}
                </span>
              </div>
              <div className="bg-surface-container rounded-3xl p-6 border border-outline-variant/30">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/20 text-primary flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-on-surface">{lastImportResult.entity} Import</h3>
                    <p className="text-sm text-on-surface-variant">Bulk data operation</p>
                  </div>
                </div>
                
                <div className="flex gap-4 mb-4">
                  <div className="flex-1 bg-surface-container-lowest p-3 rounded-xl border border-outline-variant/20 text-center">
                    <p className="text-xl font-bold text-emerald-500">{lastImportResult.inserted}</p>
                    <p className="text-[10px] uppercase font-bold text-on-surface-variant">Inserted</p>
                  </div>
                  <div className="flex-1 bg-surface-container-lowest p-3 rounded-xl border border-outline-variant/20 text-center">
                    <p className="text-xl font-bold text-blue-500">{lastImportResult.updated}</p>
                    <p className="text-[10px] uppercase font-bold text-on-surface-variant">Updated</p>
                  </div>
                  <div className="flex-1 bg-surface-container-lowest p-3 rounded-xl border border-outline-variant/20 text-center">
                    <p className="text-xl font-bold text-rose-500">{lastImportResult.errors?.length || 0}</p>
                    <p className="text-[10px] uppercase font-bold text-on-surface-variant">Errors</p>
                  </div>
                </div>

                {lastImportResult.errors && lastImportResult.errors.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-outline-variant/20">
                    <h4 className="text-xs font-bold text-on-surface mb-2 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-error" /> Error Summary
                    </h4>
                    <ul className="text-xs text-error space-y-1 max-h-24 overflow-y-auto custom-scrollbar bg-error/5 p-2 rounded-lg">
                      {lastImportResult.errors.map((err: string, i: number) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar - Status */}
        <div className="space-y-6">
          <div className="bg-surface-container rounded-3xl p-6 border border-outline-variant/30">
            <h2 className="text-lg font-bold text-on-surface mb-6">Status Overview</h2>
            
            <div className="space-y-6">
              <div>
                <div className="flex justify-between items-end mb-2">
                  <span className="text-sm font-semibold text-on-surface-variant">Timetables</span>
                  <span className="text-2xl font-black text-on-surface">{stats.activeTimetables + stats.draftTimetables}</span>
                </div>
                <div className="flex gap-2">
                  <div className="h-2 rounded-full bg-emerald-500/20 w-1/3 relative overflow-hidden group">
                     <div className="absolute inset-0 bg-emerald-500" style={{ width: '100%' }}></div>
                  </div>
                  <div className="h-2 rounded-full bg-amber-500/20 w-2/3 relative overflow-hidden group">
                     <div className="absolute inset-0 bg-amber-500" style={{ width: '100%' }}></div>
                  </div>
                </div>
                <div className="flex gap-4 mt-2 text-xs font-medium text-on-surface-variant">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span>{stats.activeTimetables} Active</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500"></span>{stats.draftTimetables} Draft</span>
                </div>
              </div>

              <div className="pt-6 border-t border-outline-variant/30">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-sm font-semibold text-on-surface-variant">Unresolved Conflicts</span>
                  <span className="text-2xl font-black text-on-surface">{stats.hardConflicts + stats.softConflicts}</span>
                </div>
                
                <div className="space-y-3 mt-4">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-error/10 border border-error/20">
                    <div className="flex items-center gap-2 text-error">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="text-sm font-bold">Hard Conflicts</span>
                    </div>
                    <span className="text-lg font-black text-error">{stats.hardConflicts}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="text-sm font-bold">Soft Conflicts</span>
                    </div>
                    <span className="text-lg font-black text-amber-600 dark:text-amber-400">{stats.softConflicts}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-gradient-to-br from-primary to-tertiary rounded-3xl p-6 text-on-primary relative overflow-hidden">
            <div className="absolute -right-6 -top-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <h3 className="font-bold text-lg mb-2">System Health</h3>
              <p className="text-sm text-on-primary/80 mb-4">
                {stats.faculty > 0 && stats.subjects > 0 
                  ? "All systems operational. Timetable generation is ready."
                  : "Missing core academic data. Please add faculty and subjects."}
              </p>
              <div className="w-full bg-white/20 rounded-full h-2 mb-2">
                <div className="bg-white h-2 rounded-full" style={{ width: stats.faculty > 0 && stats.subjects > 0 ? '100%' : '30%' }}></div>
              </div>
              <p className="text-xs text-on-primary/60 font-medium">
                {stats.faculty > 0 && stats.subjects > 0 ? "100% Ready" : "Setup Incomplete"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
