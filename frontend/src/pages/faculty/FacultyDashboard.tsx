import { BookOpen, CalendarDays, Clock, Users, ArrowRight, Activity, MapPin } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function FacultyDashboard() {
  const { contextName, user } = useAuthStore();

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">Welcome, {user?.name || 'Dr. Rahul Sharma'}</h1>
          <p className="text-on-surface-variant mt-1">{contextName} | Assistant Professor</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { title: "Today's Classes", value: '3', icon: CalendarDays, color: 'text-blue-600', bg: 'bg-blue-100' },
          { title: "Weekly Hours", value: '16', icon: Clock, color: 'text-emerald-600', bg: 'bg-emerald-100' },
          { title: "Assigned Subjects", value: '4', icon: BookOpen, color: 'text-purple-600', bg: 'bg-purple-100' },
          { title: "Free Periods", value: '8', icon: Activity, color: 'text-amber-600', bg: 'bg-amber-100' },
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
                <p className="text-sm text-on-surface-variant">Starting in 45 minutes</p>
              </div>
            </div>
            
            <div className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/30 flex flex-col sm:flex-row gap-6 relative z-10">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2 py-1 bg-emerald-100 text-emerald-800 rounded text-xs font-bold uppercase tracking-wider">Theory</span>
                  <span className="text-sm font-bold text-on-surface-variant">10:00 AM – 11:00 AM</span>
                </div>
                <h4 className="text-2xl font-bold text-on-surface">Database Management Systems</h4>
                <p className="text-on-surface-variant mt-1 flex items-center gap-2">
                  <Users className="w-4 h-4" /> Section CSE-A (62 Students)
                </p>
              </div>
              <div className="sm:w-48 bg-surface-container rounded-xl p-4 flex flex-col justify-center border border-outline-variant/10 shrink-0">
                <MapPin className="w-6 h-6 text-primary mb-2" />
                <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Room</span>
                <span className="text-xl font-bold text-on-surface">CSE-204</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6">
            <h3 className="text-lg font-bold text-on-surface mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button className="w-full flex items-center justify-between p-4 rounded-2xl bg-surface-container hover:bg-surface-container-high transition-colors group border border-outline-variant/10">
                <span className="font-medium text-on-surface text-sm">Update Availability</span>
                <ArrowRight className="w-4 h-4 text-outline group-hover:text-primary group-hover:translate-x-1 transition-all" />
              </button>
              <button className="w-full flex items-center justify-between p-4 rounded-2xl bg-surface-container hover:bg-surface-container-high transition-colors group border border-outline-variant/10">
                <span className="font-medium text-on-surface text-sm">Set Preferences</span>
                <ArrowRight className="w-4 h-4 text-outline group-hover:text-primary group-hover:translate-x-1 transition-all" />
              </button>
              <button className="w-full flex items-center justify-between p-4 rounded-2xl bg-surface-container hover:bg-surface-container-high transition-colors group border border-outline-variant/10">
                <span className="font-medium text-on-surface text-sm">Report Timetable Issue</span>
                <ArrowRight className="w-4 h-4 text-outline group-hover:text-primary group-hover:translate-x-1 transition-all" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
