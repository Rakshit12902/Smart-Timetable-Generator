import { useState, useEffect } from 'react';
import { Shield, Sliders, Cpu, Save, BookOpen, Clock, Users, BookMarked } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import SuperAdminSettings from './SuperAdminSettings';

export default function Settings() {
  const { role, contextName, user } = useAuthStore();
  
  if (role === 'SuperAdmin') {
    return <SuperAdminSettings />;
  }
  
  // Persisted state using localStorage
  const [solverTime, setSolverTime] = useState(() => parseInt(localStorage.getItem('solverTime') || '120'));
  const [notifications, setNotifications] = useState(() => localStorage.getItem('notifications') !== 'false');
  const [smsAlerts, setSmsAlerts] = useState(() => localStorage.getItem('smsAlerts') === 'true');
  const [themePref, setThemePref] = useState<'system'|'light'|'dark'>(() => (localStorage.getItem('themePref') as any) || 'system');

  // Save to localStorage on change
  useEffect(() => {
    localStorage.setItem('solverTime', solverTime.toString());
    localStorage.setItem('notifications', notifications.toString());
    localStorage.setItem('smsAlerts', smsAlerts.toString());
    localStorage.setItem('themePref', themePref);
    
    // Apply theme attribute to HTML
    const root = document.documentElement;
    if (themePref === 'dark') {
      root.setAttribute('data-theme', 'dark');
      root.classList.add('dark');
      root.classList.remove('light');
    } else if (themePref === 'light') {
      root.removeAttribute('data-theme');
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
      root.classList.remove('light', 'dark');
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        root.setAttribute('data-theme', 'dark');
        root.classList.add('dark');
      } else {
        root.removeAttribute('data-theme');
        root.classList.add('light');
      }
    }
  }, [solverTime, notifications, smsAlerts, themePref]);

  // Derived user details
  const userName = user ? `${user.firstName} ${user.lastName}` : (contextName || 'Administrator');
  const email = user?.email || 'admin@college.edu';

  // Dynamic stats based on role
  const renderStats = () => {
    if (role === 'Admin') {
      return (
        <>
          <div className="flex flex-col items-center w-1/2 border-r border-outline-variant/30">
            <span className="text-xl font-black text-on-surface">12</span>
            <span className="text-xs text-on-surface-variant font-semibold mt-1">Schedules</span>
          </div>
          <div className="flex flex-col items-center w-1/2">
            <span className="text-xl font-black text-on-surface">99%</span>
            <span className="text-xs text-on-surface-variant font-semibold mt-1">Efficiency</span>
          </div>
        </>
      );
    } else if (role === 'Faculty') {
      return (
        <>
          <div className="flex flex-col items-center w-1/2 border-r border-outline-variant/30">
            <span className="text-xl font-black text-on-surface">18</span>
            <span className="text-xs text-on-surface-variant font-semibold mt-1">Weekly Hrs</span>
          </div>
          <div className="flex flex-col items-center w-1/2">
            <span className="text-xl font-black text-on-surface">4</span>
            <span className="text-xs text-on-surface-variant font-semibold mt-1">Allocations</span>
          </div>
        </>
      );
    } else {
      return (
        <>
          <div className="flex flex-col items-center w-1/2 border-r border-outline-variant/30">
            <span className="text-xl font-black text-on-surface">32</span>
            <span className="text-xs text-on-surface-variant font-semibold mt-1">Total Classes</span>
          </div>
          <div className="flex flex-col items-center w-1/2">
            <span className="text-xl font-black text-on-surface">5</span>
            <span className="text-xs text-on-surface-variant font-semibold mt-1">Subjects</span>
          </div>
        </>
      );
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-12 font-sans space-y-10">
      
      {/* Header */}
      <div className="flex items-center gap-6">
        <div className="w-20 h-20 bg-surface-container rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] flex items-center justify-center border border-outline-variant/30 shrink-0">
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
            {role === 'Admin' ? <Cpu className="w-6 h-6 text-primary" /> : <Shield className="w-6 h-6 text-primary" />}
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-on-surface">
            {role === 'Admin' ? 'System Configuration' : 'My Preferences'}
          </h1>
          <p className="text-sm text-on-surface-variant mt-2 max-w-2xl leading-relaxed">
            {role === 'Admin' 
              ? 'Manage core intelligent engine parameters, application behaviors, and administrative preferences. Adjustments here directly impact global scheduling logic.'
              : 'Manage your personal profile, notification preferences, and application behaviors.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column (or center if no right column) */}
        <div className="space-y-6">
          
          {/* Profile Card */}
          <div className="bg-surface-container rounded-[2rem] p-8 flex flex-col items-center text-center shadow-none border border-outline-variant/30">
            <div className="w-20 h-20 bg-surface-container rounded-full flex items-center justify-center mb-4 shadow-lg">
              {role === 'Admin' ? <Shield className="w-8 h-8 text-on-surface" /> : 
               role === 'Faculty' ? <Users className="w-8 h-8 text-on-surface" /> : 
               <BookOpen className="w-8 h-8 text-on-surface" />}
            </div>
            <h2 className="text-lg font-bold text-on-surface">{userName}</h2>
            <p className="text-sm text-on-surface-variant mb-6">{email}</p>
            
            <div className="flex w-full justify-between border-t border-outline-variant/30 pt-6 mb-6">
              {renderStats()}
            </div>
            
            <button className="w-full py-3 bg-primary/10 hover:bg-primary/20 text-primary font-bold rounded-xl text-sm transition-colors">
              Edit Profile
            </button>
          </div>

          {/* App Behaviors Card */}
          <div className="bg-surface-container rounded-[2rem] p-8 shadow-none border border-outline-variant/30">
            <div className="flex items-center gap-3 mb-6">
              <Sliders className="w-5 h-5 text-on-surface" />
              <h3 className="font-bold text-on-surface">App Behaviors</h3>
            </div>
            
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-on-surface">In-App Notifications</p>
                  <p className="text-xs text-on-surface-variant mt-1">Receive alerts for<br/>system updates.</p>
                </div>
                {/* Toggle switch */}
                <button 
                  type="button"
                  onClick={() => setNotifications(!notifications)}
                  className={`w-12 h-6 rounded-full transition-colors flex items-center px-1 shrink-0 ${notifications ? 'bg-primary' : 'bg-outline/30 dark:bg-white/20'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full transition-transform shadow-sm ${notifications ? 'translate-x-6' : 'translate-x-0'}`}></div>
                </button>
              </div>

              <div className="w-full h-px bg-outline-variant/30"></div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-on-surface">SMS Alerts</p>
                  <p className="text-xs text-on-surface-variant mt-1">Receive text alerts<br/>for schedule changes.</p>
                </div>
                {/* Toggle switch */}
                <button 
                  type="button"
                  onClick={() => setSmsAlerts(!smsAlerts)}
                  className={`w-12 h-6 rounded-full transition-colors flex items-center px-1 shrink-0 ${smsAlerts ? 'bg-primary' : 'bg-outline/30 dark:bg-white/20'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full transition-transform shadow-sm ${smsAlerts ? 'translate-x-6' : 'translate-x-0'}`}></div>
                </button>
              </div>

            </div>
          </div>
        </div>

        {/* Right Column: Appearance & Theme */}
        <div className="lg:col-span-2 bg-surface-container rounded-[2rem] p-8 lg:p-10 text-on-surface relative overflow-hidden flex flex-col border border-outline-variant/30 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-6 mb-12 relative z-10">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                    <Sliders className="w-5 h-5 text-primary" />
                  </div>
                  <h2 className="text-xl font-bold text-on-surface">Appearance & Theme</h2>
                </div>
                <p className="text-sm text-on-surface-variant max-w-sm leading-relaxed">
                  Customize the look and feel of your application. Choose a theme that best suits your environment and preferences.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 relative z-10 flex-1">
              {/* System Theme Card */}
              <button 
                onClick={() => setThemePref('system')}
                className={`group relative flex flex-col items-start p-6 rounded-[1.5rem] border transition-all duration-300 overflow-hidden ${themePref === 'system' ? 'bg-primary/10 border-primary shadow-[0_0_30px_rgba(59,130,246,0.15)]' : 'bg-surface-container-highest/50 border-outline-variant/30 hover:border-outline/50 hover:bg-surface-container-highest'}`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-6 transition-colors ${themePref === 'system' ? 'bg-primary text-white shadow-lg shadow-primary/30' : 'bg-surface-container text-on-surface group-hover:text-white'}`}>
                  <Cpu className="w-6 h-6" />
                </div>
                <h3 className={`font-bold text-lg mb-2 transition-colors ${themePref === 'system' ? 'text-primary' : 'text-on-surface'}`}>System Default</h3>
                <p className="text-sm text-on-surface-variant text-left leading-relaxed">Matches your active device color scheme seamlessly.</p>
                {themePref === 'system' && (
                  <div className="absolute top-6 right-6 w-3 h-3 rounded-full bg-primary animate-pulse"></div>
                )}
              </button>

              {/* Dark Theme Card */}
              <button 
                onClick={() => setThemePref('dark')}
                className={`group relative flex flex-col items-start p-6 rounded-[1.5rem] border transition-all duration-300 overflow-hidden ${themePref === 'dark' ? 'bg-blue-900/20 border-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.2)]' : 'bg-surface-container-highest/50 border-outline-variant/30 hover:border-outline/50'}`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-6 transition-colors ${themePref === 'dark' ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30' : 'bg-surface-variant text-on-surface group-hover:text-white'}`}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>
                </div>
                <h3 className={`font-bold text-lg mb-2 transition-colors ${themePref === 'dark' ? 'text-blue-400' : 'text-on-surface'}`}>Dark Mode</h3>
                <p className="text-sm text-on-surface-variant text-left leading-relaxed">Deep, immersive interface optimized for reduced eye strain.</p>
                {themePref === 'dark' && (
                  <div className="absolute top-6 right-6 w-3 h-3 rounded-full bg-blue-500 animate-pulse"></div>
                )}
              </button>

              {/* Light Theme Card */}
              <button 
                onClick={() => setThemePref('light')}
                className={`group relative flex flex-col items-start p-6 rounded-[1.5rem] border transition-all duration-300 overflow-hidden ${themePref === 'light' ? 'bg-orange-500/10 border-orange-500 shadow-[0_0_30px_rgba(249,115,22,0.15)]' : 'bg-surface-container-highest/50 border-outline-variant/30 hover:border-outline/50'}`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-6 transition-colors ${themePref === 'light' ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' : 'bg-surface-variant text-on-surface group-hover:text-slate-900'}`}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>
                </div>
                <h3 className={`font-bold text-lg mb-2 transition-colors ${themePref === 'light' ? 'text-orange-600' : 'text-on-surface'}`}>Light Mode</h3>
                <p className="text-sm text-slate-500 text-left leading-relaxed">Bright, crisp interface with maximum contrast and readability.</p>
                {themePref === 'light' && (
                  <div className="absolute top-6 right-6 w-3 h-3 rounded-full bg-orange-500 animate-pulse"></div>
                )}
              </button>
            </div>
        </div>

      </div>
    </div>
  );
}
