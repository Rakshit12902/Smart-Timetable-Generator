import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Building2, 
  GraduationCap, 
  Users, 
  CalendarDays,
  Settings,
  DoorOpen,
  BookOpen,
  Library,
  Layers,
  LogOut,
  Sliders,
  ArrowLeftRight
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Sidebar() {
  const location = useLocation();
  const { role, contextName, logout } = useAuthStore();

  const getNavItems = () => {
    if (role === 'Student') {
      return [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
        { icon: CalendarDays, label: 'My Timetable', path: '/timetable' },
        { icon: Settings, label: 'Settings', path: '/settings' },
      ];
    } else if (role === 'Faculty') {
      return [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
        { icon: CalendarDays, label: 'My Timetable', path: '/timetable' },
        { icon: Sliders, label: 'Preferences', path: '/preferences' },
        { icon: ArrowLeftRight, label: 'Class Swaps', path: '/swaps' },
        { icon: Settings, label: 'Settings', path: '/settings' },
      ];
    } else {
      return [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
        { icon: Building2, label: 'Departments', path: '/departments' },
        { icon: GraduationCap, label: 'Programs', path: '/programs' },
        { icon: BookOpen, label: 'Subjects', path: '/subjects' },
        { icon: Library, label: 'Semesters', path: '/semesters' },
        { icon: DoorOpen, label: 'Rooms & Labs', path: '/rooms' },
        { icon: Users, label: 'Faculty', path: '/faculty' },
        { icon: Layers, label: 'Allocations', path: '/allocations' },
        { icon: CalendarDays, label: 'Timetable', path: '/timetable' },
        { icon: ArrowLeftRight, label: 'Class Swaps', path: '/swaps' },
        { icon: Settings, label: 'Settings', path: '/settings' },
      ];
    }
  };

  const navItems = getNavItems();

  return (
    <aside className="fixed inset-y-0 left-0 w-64 bg-surface-container border-r border-outline-variant/30 flex flex-col transition-transform duration-300 z-20">
      <div className="h-16 flex items-center px-6 border-b border-outline-variant/30">
        <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center mr-3 shadow-md">
          <span className="text-on-primary font-bold text-sm">S</span>
        </div>
        <span className="text-lg font-bold text-on-surface tracking-tight">Smart Timetable</span>
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                isActive 
                  ? 'bg-primary/10 text-primary font-medium' 
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <item.icon className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-outline group-hover:text-on-surface-variant'}`} />
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-outline-variant/30 flex justify-between items-center">
        <div className="flex items-center gap-3 px-2 py-2 rounded-xl transition-colors min-w-0">
          <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center flex-shrink-0">
            <span className="text-on-primary-container font-medium text-sm">
              {role === 'Admin' ? 'A' : role.charAt(0)}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-on-surface truncate">
              {role === 'Admin' ? 'Admin User' : contextName}
            </p>
            <p className="text-xs text-on-surface-variant truncate">{role}</p>
          </div>
        </div>
        
        <Link 
          to="/login" 
          onClick={logout}
          className="p-2 text-outline hover:text-error hover:bg-error-container/20 rounded-lg transition-colors flex-shrink-0"
          title="Logout"
        >
          <LogOut className="w-5 h-5" />
        </Link>
      </div>
    </aside>
  );
}
