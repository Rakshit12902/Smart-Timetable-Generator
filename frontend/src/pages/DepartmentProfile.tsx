import React, { useState, useEffect } from 'react';
import { 
  Building2, ShieldCheck, Mail, Phone, MapPin, CheckCircle2, Clock, Users, Edit2, Save, X
} from 'lucide-react';
import { getDepartment, updateDepartment } from '../api';
import { useAuthStore } from '../store/authStore';

export default function DepartmentProfile() {
  const { contextId } = useAuthStore();

  const [departmentData, setDepartmentData] = useState<any>({
    name: 'Loading...',
    code: '',
    hod: ''
  });

  const [error, setError] = useState<string | null>(null);

  // Profile Edit State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileSettings, setProfileSettings] = useState({
    phone: '',
    location: ''
  });

  // Operational Settings State
  const [isEditingSettings, setIsEditingSettings] = useState(false);
  const [workingDays, setWorkingDays] = useState(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
  const [settings, setSettings] = useState({
    startTime: '08:00',
    endTime: '17:00',
    periodDuration: 60,
    breakDuration: 15
  });

  const allDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const toggleDay = (day: string) => {
    if (!isEditingSettings) return;
    setWorkingDays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  useEffect(() => {
    const fetchDept = async () => {
      if (!contextId) {
        setDepartmentData({ name: 'Not Assigned', code: 'N/A', hod: 'N/A' });
        setError('No context ID found. You are not assigned to a department.');
        return;
      }
      try {
        const data = await getDepartment(contextId);
        setDepartmentData({
          name: data.name,
          code: data.code,
          hod: data.hod || 'Not Assigned',
          hodName: data.hod_name || 'System Administrator'
        });
        
        if (data.settings) {
          if (data.settings.phone) setProfileSettings(prev => ({ ...prev, phone: data.settings.phone }));
          if (data.settings.location) setProfileSettings(prev => ({ ...prev, location: data.settings.location }));
          
          if (data.settings.workingDays) setWorkingDays(data.settings.workingDays);
          if (data.settings.timetable) {
            setSettings({
              startTime: data.settings.timetable.startTime || '08:00',
              endTime: data.settings.timetable.endTime || '17:00',
              periodDuration: data.settings.timetable.periodDuration || 60,
              breakDuration: data.settings.timetable.breakDuration || 15
            });
          }
        }
      } catch (err: any) {
        console.error("Failed to load department", err);
        setDepartmentData({ name: 'Unassigned or Not Found', code: 'N/A', hod: 'N/A', hodName: 'Unknown' });
        setError('Failed to load department details.');
      }
    };
    fetchDept();
  }, [contextId]);

  const handleSaveAllSettings = async () => {
    if (!contextId) return;

    try {
      await updateDepartment(contextId, {
        code: departmentData.code,
        name: departmentData.name,
        hod: departmentData.hod,
        settings: {
          phone: profileSettings.phone,
          location: profileSettings.location,
          workingDays,
          timetable: settings
        },
        institution_id: "11111111-1111-1111-1111-111111111111"
      });
      setIsEditingSettings(false);
      setIsEditingProfile(false);
    } catch (err: any) {
      console.error(err);
      alert("Failed to save settings");
    }
  };

  const handleSaveSettingsClick = () => {
    if (!isEditingSettings) {
      setIsEditingSettings(true);
      return;
    }
    handleSaveAllSettings();
  };

  const handleSaveProfileClick = () => {
    if (!isEditingProfile) {
      setIsEditingProfile(true);
      return;
    }
    handleSaveAllSettings();
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-on-surface tracking-tight mb-2">Department Profile</h1>
        <p className="text-on-surface-variant">View department information and configure operational settings.</p>
      </div>

      {error && (
        <div className="bg-error-container text-on-error-container p-4 rounded-xl text-sm font-medium border border-error/50">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Department Info Card */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-surface-container-low rounded-3xl p-8 border border-outline-variant/30 relative overflow-hidden shadow-sm h-full group">
            {/* Background Blob */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none transition-all group-hover:bg-primary/10"></div>
            
            <div className="flex justify-between items-start mb-6 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-inner">
                <Building2 className="w-6 h-6" />
              </div>
              
              <button 
                onClick={handleSaveProfileClick}
                className={`p-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2 ${
                  isEditingProfile 
                    ? 'bg-primary text-on-primary hover:bg-primary/90' 
                    : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'
                }`}
              >
                {isEditingProfile ? <><Save className="w-4 h-4" /> Save</> : <><Edit2 className="w-4 h-4" /> Edit</>}
              </button>
            </div>
            
            <h2 className="text-2xl font-bold text-on-surface leading-tight mb-2 relative z-10 pr-4">{departmentData.name}</h2>
            <span className="inline-flex px-3 py-1 bg-surface-container-high border border-outline-variant/50 rounded-lg text-xs font-bold text-primary tracking-wider uppercase mb-8 relative z-10">
              {departmentData.code}
            </span>
            
            <div className="space-y-6 relative z-10">
              
              {/* HOD */}
              <div className="flex items-start gap-4">
                <ShieldCheck className="w-5 h-5 text-primary mt-1 shrink-0" />
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">HOD</p>
                  <p className="font-semibold text-on-surface text-sm">{departmentData.hodName}</p>
                </div>
              </div>

              {/* Department Admin */}
              <div className="flex items-start gap-4">
                <Users className="w-5 h-5 text-secondary mt-1 shrink-0" />
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Department Admin</p>
                  <p className="font-semibold text-on-surface text-sm">System Administrator</p>
                </div>
              </div>

              <div className="h-px bg-outline-variant/30 w-full my-2"></div>

              {/* Email */}
              <div className="flex items-center gap-4">
                <Mail className="w-4 h-4 text-on-surface-variant shrink-0" />
                <p className="text-sm font-medium text-on-surface truncate">{departmentData.hod}</p>
              </div>

              {/* Phone */}
              <div className="flex items-center gap-4">
                <Phone className="w-4 h-4 text-on-surface-variant shrink-0" />
                {isEditingProfile ? (
                  <input 
                    type="text" 
                    value={profileSettings.phone}
                    onChange={(e) => setProfileSettings({...profileSettings, phone: e.target.value})}
                    placeholder="+1 234 567 8900"
                    className="flex-1 bg-surface-container-highest border border-outline-variant/50 rounded-lg px-3 py-1.5 text-sm text-on-surface focus:outline-none focus:border-primary/50"
                  />
                ) : (
                  <p className="text-sm font-medium text-on-surface">{profileSettings.phone || 'Not set'}</p>
                )}
              </div>

              {/* Location */}
              <div className="flex items-center gap-4">
                <MapPin className="w-4 h-4 text-on-surface-variant shrink-0" />
                {isEditingProfile ? (
                  <input 
                    type="text" 
                    value={profileSettings.location}
                    onChange={(e) => setProfileSettings({...profileSettings, location: e.target.value})}
                    placeholder="e.g. Block A, Room 101"
                    className="flex-1 bg-surface-container-highest border border-outline-variant/50 rounded-lg px-3 py-1.5 text-sm text-on-surface focus:outline-none focus:border-primary/50"
                  />
                ) : (
                  <p className="text-sm font-medium text-on-surface">{profileSettings.location || 'Not set'}</p>
                )}
              </div>

            </div>
          </div>
        </div>

        {/* Right Column: Operational Settings */}
        <div className="lg:col-span-8 flex flex-col">
          <div className="bg-surface-container-low rounded-3xl p-8 border border-outline-variant/30 h-full shadow-sm group">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-tertiary/10 border border-tertiary/20 flex items-center justify-center text-tertiary shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-on-surface">Operational Settings</h2>
                  <p className="text-sm text-on-surface-variant mt-0.5">Configure rules for timetable generation.</p>
                </div>
              </div>
              <button 
                onClick={handleSaveSettingsClick}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
                  isEditingSettings 
                    ? 'bg-primary text-on-primary hover:bg-primary/90' 
                    : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'
                }`}
              >
                {isEditingSettings ? <><Save className="w-4 h-4" /> Save Rules</> : <><Edit2 className="w-4 h-4" /> Edit Rules</>}
              </button>
            </div>

            <div className="space-y-8">
              
              {/* Working Days */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-4 h-4 text-on-surface-variant" />
                  <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">Working Days</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {allDays.map(day => {
                    const isSelected = workingDays.includes(day);
                    return (
                      <button
                        key={day}
                        onClick={() => toggleDay(day)}
                        disabled={!isEditingSettings}
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                          isSelected 
                            ? 'bg-primary/20 text-primary border border-primary/30' 
                            : 'bg-surface-container text-on-surface-variant border border-outline-variant/30 hover:bg-surface-container-high'
                        } ${!isEditingSettings && 'opacity-80 cursor-default hover:bg-surface-container'}`}
                      >
                        {day}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Timetable Structure */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-4 h-4 text-on-surface-variant" />
                  <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">Timetable Structure</h3>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface-variant">Start Time</label>
                    <input 
                      type="time" 
                      disabled={!isEditingSettings}
                      value={settings.startTime}
                      onChange={(e) => setSettings({...settings, startTime: e.target.value})}
                      className="w-full bg-surface-container border border-outline-variant/50 rounded-xl px-4 py-3 text-sm text-on-surface focus:outline-none focus:border-primary/50 disabled:opacity-70 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface-variant">End Time</label>
                    <input 
                      type="time" 
                      disabled={!isEditingSettings}
                      value={settings.endTime}
                      onChange={(e) => setSettings({...settings, endTime: e.target.value})}
                      className="w-full bg-surface-container border border-outline-variant/50 rounded-xl px-4 py-3 text-sm text-on-surface focus:outline-none focus:border-primary/50 disabled:opacity-70 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface-variant">Period Duration (mins)</label>
                    <input 
                      type="number" 
                      disabled={!isEditingSettings}
                      value={settings.periodDuration}
                      onChange={(e) => setSettings({...settings, periodDuration: parseInt(e.target.value) || 0})}
                      className="w-full bg-surface-container border border-outline-variant/50 rounded-xl px-4 py-3 text-sm text-on-surface focus:outline-none focus:border-primary/50 disabled:opacity-70 disabled:cursor-not-allowed"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface-variant">Break Duration (mins)</label>
                    <input 
                      type="number" 
                      disabled={!isEditingSettings}
                      value={settings.breakDuration}
                      onChange={(e) => setSettings({...settings, breakDuration: parseInt(e.target.value) || 0})}
                      className="w-full bg-surface-container border border-outline-variant/50 rounded-xl px-4 py-3 text-sm text-on-surface focus:outline-none focus:border-primary/50 disabled:opacity-70 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>

              {/* Warning Note */}
              <div className="bg-tertiary/10 border border-tertiary/20 rounded-2xl p-4 flex gap-3">
                <p className="text-sm text-tertiary leading-relaxed">
                  <span className="font-semibold text-tertiary">Note:</span> Changing these settings after generating a timetable will clear the currently drafted timetable.
                </p>
              </div>

            </div>
          </div>
        </div>
        
      </div>
    </div>
  );
}
