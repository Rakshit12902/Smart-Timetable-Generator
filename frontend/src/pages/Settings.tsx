import { useState, useEffect } from 'react';
import { Shield, Sliders, Cpu, Save, BookOpen, Clock, Users, BookMarked } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Settings() {
  const { role, contextName } = useAuthStore();
  
  // Persisted state using localStorage
  const [solverTime, setSolverTime] = useState(() => parseInt(localStorage.getItem('solverTime') || '120'));
  const [notifications, setNotifications] = useState(() => localStorage.getItem('notifications') !== 'false');
  const [smsAlerts, setSmsAlerts] = useState(() => localStorage.getItem('smsAlerts') === 'true');

  // Save to localStorage on change
  useEffect(() => {
    localStorage.setItem('solverTime', solverTime.toString());
    localStorage.setItem('notifications', notifications.toString());
    localStorage.setItem('smsAlerts', smsAlerts.toString());
  }, [solverTime, notifications, smsAlerts]);

  // Derived user details
  const userName = contextName || (role === 'Admin' ? 'Administrator' : 'User');
  const email = role === 'Admin' 
    ? 'admin@college.edu' 
    : `${userName.toLowerCase().replace(' ', '.')}@college.edu`;

  // Dynamic stats based on role
  const renderStats = () => {
    if (role === 'Admin') {
      return (
        <>
          <div className="flex flex-col items-center w-1/2 border-r border-gray-200">
            <span className="text-xl font-black text-[#0a192f]">12</span>
            <span className="text-xs text-gray-500 font-semibold mt-1">Schedules</span>
          </div>
          <div className="flex flex-col items-center w-1/2">
            <span className="text-xl font-black text-[#0a192f]">99%</span>
            <span className="text-xs text-gray-500 font-semibold mt-1">Efficiency</span>
          </div>
        </>
      );
    } else if (role === 'Faculty') {
      return (
        <>
          <div className="flex flex-col items-center w-1/2 border-r border-gray-200">
            <span className="text-xl font-black text-[#0a192f]">18</span>
            <span className="text-xs text-gray-500 font-semibold mt-1">Weekly Hrs</span>
          </div>
          <div className="flex flex-col items-center w-1/2">
            <span className="text-xl font-black text-[#0a192f]">4</span>
            <span className="text-xs text-gray-500 font-semibold mt-1">Allocations</span>
          </div>
        </>
      );
    } else {
      return (
        <>
          <div className="flex flex-col items-center w-1/2 border-r border-gray-200">
            <span className="text-xl font-black text-[#0a192f]">32</span>
            <span className="text-xs text-gray-500 font-semibold mt-1">Total Classes</span>
          </div>
          <div className="flex flex-col items-center w-1/2">
            <span className="text-xl font-black text-[#0a192f]">5</span>
            <span className="text-xs text-gray-500 font-semibold mt-1">Subjects</span>
          </div>
        </>
      );
    }
  };

  return (
    <div className="max-w-6xl mx-auto pb-12 font-sans space-y-10">
      
      {/* Header */}
      <div className="flex items-center gap-6">
        <div className="w-20 h-20 bg-white rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] flex items-center justify-center border border-gray-100 shrink-0">
          <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center">
            {role === 'Admin' ? <Cpu className="w-6 h-6 text-blue-500" /> : <Shield className="w-6 h-6 text-blue-500" />}
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#1e293b]">
            {role === 'Admin' ? 'System Configuration' : 'My Preferences'}
          </h1>
          <p className="text-sm text-gray-500 mt-2 max-w-2xl leading-relaxed">
            {role === 'Admin' 
              ? 'Manage core intelligent engine parameters, application behaviors, and administrative preferences. Adjustments here directly impact global scheduling logic.'
              : 'Manage your personal profile, notification preferences, and application behaviors.'}
          </p>
        </div>
      </div>

      <div className={`grid grid-cols-1 gap-8 ${role === 'Admin' ? 'lg:grid-cols-3' : 'max-w-2xl'}`}>
        
        {/* Left Column (or center if no right column) */}
        <div className="space-y-6">
          
          {/* Profile Card */}
          <div className="bg-[#f8f9fb] rounded-[2rem] p-8 flex flex-col items-center text-center shadow-sm border border-gray-100">
            <div className="w-20 h-20 bg-[#0a192f] rounded-full flex items-center justify-center mb-4 shadow-lg">
              {role === 'Admin' ? <Shield className="w-8 h-8 text-white" /> : 
               role === 'Faculty' ? <Users className="w-8 h-8 text-white" /> : 
               <BookOpen className="w-8 h-8 text-white" />}
            </div>
            <h2 className="text-lg font-bold text-gray-900">{userName}</h2>
            <p className="text-sm text-gray-500 mb-6">{email}</p>
            
            <div className="flex w-full justify-between border-t border-gray-200 pt-6 mb-6">
              {renderStats()}
            </div>
            
            <button className="w-full py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-xl text-sm transition-colors">
              Edit Profile
            </button>
          </div>

          {/* App Behaviors Card */}
          <div className="bg-[#f8f9fb] rounded-[2rem] p-8 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-6">
              <Sliders className="w-5 h-5 text-[#0a192f]" />
              <h3 className="font-bold text-[#0a192f]">App Behaviors</h3>
            </div>
            
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900">In-App Notifications</p>
                  <p className="text-xs text-gray-500 mt-1">Receive alerts for<br/>system updates.</p>
                </div>
                {/* Toggle switch */}
                <button 
                  type="button"
                  onClick={() => setNotifications(!notifications)}
                  className={`w-12 h-6 rounded-full transition-colors flex items-center px-1 shrink-0 ${notifications ? 'bg-[#0a192f]' : 'bg-gray-300'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full transition-transform ${notifications ? 'translate-x-6' : 'translate-x-0'}`}></div>
                </button>
              </div>

              <div className="w-full h-px bg-gray-200"></div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900">SMS Alerts</p>
                  <p className="text-xs text-gray-500 mt-1">Receive text alerts<br/>for schedule changes.</p>
                </div>
                {/* Toggle switch */}
                <button 
                  type="button"
                  onClick={() => setSmsAlerts(!smsAlerts)}
                  className={`w-12 h-6 rounded-full transition-colors flex items-center px-1 shrink-0 ${smsAlerts ? 'bg-[#0a192f]' : 'bg-gray-300'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full transition-transform ${smsAlerts ? 'translate-x-6' : 'translate-x-0'}`}></div>
                </button>
              </div>

            </div>
          </div>
        </div>

        {/* Right Column: AI Intelligence Center (Admin Only) */}
        {role === 'Admin' && (
          <div className="lg:col-span-2 bg-[#061121] rounded-[2rem] p-8 lg:p-10 text-white relative overflow-hidden flex flex-col">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-6 mb-12 relative z-10">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Cpu className="w-6 h-6 text-blue-300" />
                  <h2 className="text-xl font-bold">AI Intelligence Center</h2>
                </div>
                <p className="text-sm text-blue-100/70 max-w-sm leading-relaxed">
                  Tune the underlying genetic algorithm parameters that drive the automated scheduling engine.
                </p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-full px-6 py-3 flex items-center gap-3 shrink-0">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                <span className="text-xs font-bold tracking-widest text-blue-100">ENGINE STATUS:<br/>ONLINE</span>
              </div>
            </div>

            <div className="bg-[#0b172a] rounded-[1.5rem] p-6 sm:p-8 border border-white/5 relative z-10 flex-1">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="font-bold text-lg mb-1">Max Solver Time Limit</h3>
                  <p className="text-sm text-blue-200/60">Determine how long the AI searches for an<br/>optimal solution.</p>
                </div>
                <div className="text-right">
                  <span className="text-xl font-black">{solverTime}</span>
                  <p className="text-xs font-medium text-blue-200/60">seconds</p>
                </div>
              </div>

              {/* Slider visual */}
              <div className="mb-4 relative">
                <div className="w-full h-3 bg-[#112240] rounded-full overflow-hidden relative">
                  <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-green-600 to-green-400 rounded-full" style={{ width: `${(solverTime/300)*100}%` }}></div>
                </div>
                <input 
                  type="range" 
                  min="30" max="300" step="10"
                  value={solverTime}
                  onChange={(e) => setSolverTime(parseInt(e.target.value))}
                  className="w-full opacity-0 absolute top-0 left-0 h-full cursor-pointer"
                />
              </div>
              <div className="flex justify-between text-xs font-semibold text-blue-200/40">
                <span>30s (Quick)</span>
                <span>300s (Deep)</span>
              </div>

              <h4 className="font-bold text-sm mt-10 mb-6">Predicted Performance Impact</h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Compute Load Card */}
                <div className="bg-[#112240] rounded-xl flex flex-col justify-between border-t border-x border-white/5 border-b-4 border-b-[#2e6b54] h-28 p-4">
                  <span className="text-xs text-blue-200/60 font-medium">Compute<br/>Load</span>
                  <span className="font-bold text-white">High</span>
                </div>
                
                {/* Memory Usage Card */}
                <div className="bg-[#112240] rounded-xl flex flex-col justify-between border-t border-x border-white/5 border-b-4 border-b-[#7d6f4b] h-28 p-4">
                  <span className="text-xs text-blue-200/60 font-medium">Memory<br/>Usage</span>
                  <span className="font-bold text-white">Medium</span>
                </div>
                
                {/* Solution Quality Card */}
                <div className="bg-[#414b66] rounded-xl flex flex-col justify-between border-t border-x border-white/10 border-b-4 border-b-transparent h-28 p-4 shadow-inner shadow-white/5">
                  <span className="text-xs text-blue-100/80 font-medium">Solution<br/>Quality</span>
                  <span className="font-bold text-white">Optimal</span>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
