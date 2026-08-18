import React, { useState, useEffect } from 'react';
import { BookOpen, CalendarDays, Clock, Users, ArrowRight, Activity, MapPin, RefreshCw, AlertTriangle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { getFacultyDashboard } from '../../api';
import { Link } from 'react-router-dom';

export default function FacultyDashboard() {
  const { contextName, user } = useAuthStore();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await getFacultyDashboard();
        setData(res);
      } catch (err: any) {
        setError(err.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="flex flex-col items-center gap-4 text-primary">
          <RefreshCw className="w-8 h-8 animate-spin" />
          <p className="font-bold animate-pulse">Loading dashboard...</p>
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

  if (!data || !data.faculty) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-surface-container p-6 rounded-2xl text-center text-on-surface-variant">
          No dashboard data available for this profile.
        </div>
      </div>
    );
  }

  const { faculty, stats, next_class } = data;

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">Welcome, {faculty.name}</h1>
          <p className="text-on-surface-variant mt-1">{faculty.department} | {faculty.designation}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { title: "Today's Classes", value: stats.today_classes, icon: CalendarDays, color: 'text-blue-600', bg: 'bg-blue-100' },
          { title: "Weekly Hours", value: stats.weekly_hours, icon: Clock, color: 'text-emerald-600', bg: 'bg-emerald-100' },
          { title: "Assigned Subjects", value: stats.assigned_subjects, icon: BookOpen, color: 'text-purple-600', bg: 'bg-purple-100' },
          { title: "Free Periods", value: stats.free_periods, icon: Activity, color: 'text-amber-600', bg: 'bg-amber-100' },
        ].map((stat, i) => (
          <div key={i} className="bg-surface-container-lowest border border-outline-variant/30 p-6 rounded-3xl flex flex-col hover:shadow-sm transition-all group">
            <div className={`w-12 h-12 rounded-2xl ${stat.bg} ${stat.color} flex items-center justify-center mb-4`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <h3 className="text-3xl font-bold text-on-surface mb-1">{stat.value}</h3>
            <p className="text-sm font-medium text-on-surface-variant">{stat.title}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-surface-container border border-outline-variant/30 rounded-3xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/10 to-transparent rounded-full opacity-40 -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
            <div className="relative z-10 flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-primary text-on-primary rounded-xl flex items-center justify-center shadow-lg">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-on-surface">Next Class</h3>
                <p className="text-sm text-on-surface-variant">
                  {next_class ? 'Coming up today' : 'No more classes today'}
                </p>
              </div>
            </div>
            
            {next_class ? (
              <div className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/30 flex flex-col sm:flex-row gap-6 relative z-10">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-1 bg-emerald-100 text-emerald-800 rounded text-xs font-bold uppercase tracking-wider">{next_class.type}</span>
                    <span className="text-sm font-bold text-on-surface-variant">{next_class.start_time} – {next_class.end_time}</span>
                  </div>
                  <h4 className="text-2xl font-bold text-on-surface">{next_class.subject_name}</h4>
                  <p className="text-on-surface-variant mt-1 flex items-center gap-2">
                    <Users className="w-4 h-4" /> {next_class.section_name} ({next_class.students_count} Students)
                  </p>
                </div>
                <div className="sm:w-48 bg-surface-container rounded-xl p-4 flex flex-col justify-center border border-outline-variant/10 shrink-0">
                  <MapPin className="w-6 h-6 text-primary mb-2" />
                  <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Room</span>
                  <span className="text-xl font-bold text-on-surface">{next_class.room_name}</span>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center bg-surface-container-lowest rounded-2xl border border-outline-variant/30 text-on-surface-variant relative z-10">
                You are all caught up for the day! Enjoy your free time.
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6">
            <h3 className="text-lg font-bold text-on-surface mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <Link to="/availability" className="w-full flex items-center justify-between p-4 rounded-2xl bg-surface-container hover:bg-surface-container-high transition-colors group border border-outline-variant/10">
                <span className="font-medium text-on-surface text-sm">Update Availability</span>
                <ArrowRight className="w-4 h-4 text-outline group-hover:text-primary group-hover:translate-x-1 transition-all" />
              </Link>
              <Link to="/requests/change" className="w-full flex items-center justify-between p-4 rounded-2xl bg-surface-container hover:bg-surface-container-high transition-colors group border border-outline-variant/10">
                <span className="font-medium text-on-surface text-sm">Request Class Swap</span>
                <ArrowRight className="w-4 h-4 text-outline group-hover:text-primary group-hover:translate-x-1 transition-all" />
              </Link>
              <Link to="/settings" className="w-full flex items-center justify-between p-4 rounded-2xl bg-surface-container hover:bg-surface-container-high transition-colors group border border-outline-variant/10">
                <span className="font-medium text-on-surface text-sm">Settings & Theme</span>
                <ArrowRight className="w-4 h-4 text-outline group-hover:text-primary group-hover:translate-x-1 transition-all" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
