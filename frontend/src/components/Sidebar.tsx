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
  ArrowLeftRight,
  ClipboardList,
  Crown
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Sidebar() {
  const location = useLocation();
  const { role, contextName, logout } = useAuthStore();

  const getNavSections = () => {
    if (role === 'Student') {
      return [
        {
          title: 'MY SCHEDULE',
          items: [
            { icon: LayoutDashboard, label: "Today's Schedule", path: '/dashboard' },
            { icon: CalendarDays, label: 'Weekly Timetable', path: '/timetable' },
          ]
        },
        {
          title: 'ACADEMICS',
          items: [
            { icon: BookOpen, label: 'My Subjects', path: '/student/subjects' },
            { icon: Users, label: 'My Faculty', path: '/student/faculty' },
          ]
        },
        {
          title: 'CAMPUS',
          items: [
            { icon: DoorOpen, label: 'Rooms & Locations', path: '/student/rooms' },
          ]
        },
        {
          title: 'SYSTEM',
          items: [
            { icon: Settings, label: 'Settings', path: '/settings' },
          ]
        }
      ];
    } else if (role === 'Faculty') {
      return [
        {
          title: 'MAIN',
          items: [
            { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
            { icon: Users, label: 'My Profile', path: '/my-profile' },
          ]
        },
        {
          title: 'MY TEACHING',
          items: [
            { icon: BookOpen, label: 'My Subjects', path: '/my-subjects' },
            { icon: Layers, label: 'My Sections', path: '/my-sections' },
            { icon: ClipboardList, label: 'My Workload', path: '/my-workload' },
          ]
        },
        {
          title: 'MY SCHEDULE',
          items: [
            { icon: CalendarDays, label: 'Today\'s Classes', path: '/today' },
            { icon: CalendarDays, label: 'Weekly Timetable', path: '/timetable' },
          ]
        },
        {
          title: 'INPUTS',
          items: [
            { icon: Sliders, label: 'Availability', path: '/availability' },
            { icon: Settings, label: 'Preferences', path: '/preferences' },
          ]
        },
        {
          title: 'REQUESTS & ISSUES',
          items: [
            { icon: ArrowLeftRight, label: 'Change Requests', path: '/requests/change' },
            { icon: ClipboardList, label: 'Report Issue', path: '/requests/issue' },
            { icon: BookOpen, label: 'My Requests', path: '/requests' },
          ]
        },
        {
          title: 'UPDATES',
          items: [
            { icon: BookOpen, label: 'Announcements', path: '/announcements' },
          ]
        }
      ];
    } else if (role === 'SuperAdmin') {
      return [{
        title: '',
        items: [
          { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
          { icon: Building2, label: 'Departments', path: '/departments' },
          { icon: ClipboardList, label: 'Audit Logs', path: '/audit-logs' },
          { icon: Settings, label: 'Settings', path: '/settings' },
        ]
      }];
    } else {
      // Department Admin
      return [
        {
          title: 'MAIN',
          items: [
            { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
            { icon: Building2, label: 'Department Profile', path: '/department-profile' },
          ]
        },
        {
          title: 'ACADEMIC',
          items: [
            { icon: GraduationCap, label: 'Programs', path: '/programs' },
            { icon: Library, label: 'Semesters', path: '/semesters' },
            { icon: BookOpen, label: 'Subjects', path: '/subjects' },
            { icon: Layers, label: 'Sections & Batches', path: '/sections' },
          ]
        },
        {
          title: 'PEOPLE & RESOURCES',
          items: [
            { icon: Users, label: 'Faculty', path: '/faculty' },
            { icon: DoorOpen, label: 'Rooms & Labs', path: '/rooms' },
          ]
        },
        {
          title: 'SCHEDULING',
          items: [
            { icon: Sliders, label: 'Course Allocations', path: '/allocations' },
            { icon: ClipboardList, label: 'Time & Constraints', path: '/constraints' },
            { icon: CalendarDays, label: 'Timetable & Editor', path: '/timetable' },
            { icon: ArrowLeftRight, label: 'Swap Requests', path: '/requests/change' },
          ]
        },
        {
          title: 'SYSTEM',
          items: [
            { icon: Settings, label: 'Settings', path: '/settings' },
          ]
        }
      ];
    }
  };

  const navSections = getNavSections();

  return (
    <aside className="fixed inset-y-0 left-0 w-64 bg-surface-container border-r border-outline-variant/30 flex flex-col transition-transform duration-300 z-20">
      <div className="h-16 flex items-center px-6 border-b border-outline-variant/30">
        <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center mr-3 shadow-none">
          <span className="text-on-primary font-bold text-sm">S</span>
        </div>
        <span className="text-lg font-bold text-on-surface tracking-tight">Smart Timetable</span>
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
        {navSections.map((section, idx) => (
          <div key={idx} className="space-y-1">
            {section.title && (
              <h3 className="px-3 text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-2">
                {section.title}
              </h3>
            )}
            {section.items.map((item) => {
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
        ))}
      </div>

      <div className="p-4 border-t border-outline-variant/30 flex justify-between items-center">
        <div className="flex items-center gap-3 px-2 py-2 rounded-xl transition-colors min-w-0">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${role === 'SuperAdmin' ? 'bg-amber-500/20 text-amber-500' : 'bg-primary-container text-on-primary-container'}`}>
            {role === 'SuperAdmin' ? <Crown className="w-4 h-4" /> : (
              <span className="font-medium text-sm">
                {role === 'Admin' ? 'A' : (role ? role.charAt(0) : '?')}
              </span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-on-surface truncate">
              {role === 'Admin' ? 'Admin User' : (role === 'SuperAdmin' ? 'Super Admin' : (contextName || 'User'))}
            </p>
            <p className="text-xs text-on-surface-variant truncate">{role === 'SuperAdmin' ? 'System Override' : (role || 'Guest')}</p>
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
