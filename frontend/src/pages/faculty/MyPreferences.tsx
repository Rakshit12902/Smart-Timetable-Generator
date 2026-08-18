import { Sliders, Sun, Moon, MapPin, Settings2, Save } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { fetchApi } from '../../api';

export default function MyPreferences() {
  const { contextId } = useAuthStore();
  const [isSaving, setIsSaving] = useState(false);
  const [preferences, setPreferences] = useState({
    preferredTime: 'morning',
    avoidFirst: false,
    avoidLast: true,
    avoidConsecutive: true,
    preferredRoom: 'Classroom',
  });

  useEffect(() => {
    if (contextId) {
      fetchApi(`/preferences/${contextId}`).then(res => {
        if (res) {
          setPreferences(prev => ({
            ...prev,
            avoidConsecutive: res.max_consecutive_hours <= 2
          }));
        }
      }).catch(console.error);
    }
  }, [contextId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contextId) return;
    setIsSaving(true);
    try {
      await fetchApi(`/preferences/${contextId}`, {
        method: 'PUT',
        body: JSON.stringify({
          max_daily_hours: preferences.avoidLast ? 4 : 5,
          max_consecutive_hours: preferences.avoidConsecutive ? 2 : 3,
          preferred_slots: [],
          unpreferred_slots: []
        })
      });
    } catch (error) {
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-10 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">Teaching Preferences</h1>
        <p className="text-on-surface-variant mt-1">
          Set soft constraints for the timetable generator to optimize your schedule.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        <div className="bg-surface-container border border-outline-variant/30 rounded-3xl p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-primary/10 to-transparent rounded-full opacity-40 -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
          
          <h2 className="text-xl font-bold text-on-surface flex items-center gap-2 mb-6">
            <Settings2 className="w-6 h-6 text-primary" /> General Preferences
          </h2>
          
          <div className="space-y-8 relative z-10">
            {/* Preferred Time block */}
            <div>
              <label className="block text-sm font-bold text-on-surface mb-3">Preferred Teaching Time</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className={`cursor-pointer rounded-2xl p-4 border flex flex-col items-center gap-3 transition-all ${
                  preferences.preferredTime === 'morning' 
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20' 
                    : 'border-outline-variant/30 hover:border-outline hover:bg-surface-container-high'
                }`}>
                  <input type="radio" name="preferredTime" value="morning" className="sr-only" 
                    checked={preferences.preferredTime === 'morning'}
                    onChange={(e) => setPreferences({...preferences, preferredTime: e.target.value})}
                  />
                  <Sun className={`w-8 h-8 ${preferences.preferredTime === 'morning' ? 'text-primary' : 'text-outline'}`} />
                  <span className={`font-bold text-sm ${preferences.preferredTime === 'morning' ? 'text-primary' : 'text-on-surface-variant'}`}>Morning Preferred</span>
                </label>
                
                <label className={`cursor-pointer rounded-2xl p-4 border flex flex-col items-center gap-3 transition-all ${
                  preferences.preferredTime === 'afternoon' 
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20' 
                    : 'border-outline-variant/30 hover:border-outline hover:bg-surface-container-high'
                }`}>
                  <input type="radio" name="preferredTime" value="afternoon" className="sr-only" 
                    checked={preferences.preferredTime === 'afternoon'}
                    onChange={(e) => setPreferences({...preferences, preferredTime: e.target.value})}
                  />
                  <Sun className={`w-8 h-8 ${preferences.preferredTime === 'afternoon' ? 'text-primary' : 'text-outline'} fill-current`} />
                  <span className={`font-bold text-sm ${preferences.preferredTime === 'afternoon' ? 'text-primary' : 'text-on-surface-variant'}`}>Afternoon Preferred</span>
                </label>

                <label className={`cursor-pointer rounded-2xl p-4 border flex flex-col items-center gap-3 transition-all ${
                  preferences.preferredTime === 'evening' 
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20' 
                    : 'border-outline-variant/30 hover:border-outline hover:bg-surface-container-high'
                }`}>
                  <input type="radio" name="preferredTime" value="evening" className="sr-only" 
                    checked={preferences.preferredTime === 'evening'}
                    onChange={(e) => setPreferences({...preferences, preferredTime: e.target.value})}
                  />
                  <Moon className={`w-8 h-8 ${preferences.preferredTime === 'evening' ? 'text-primary' : 'text-outline'}`} />
                  <span className={`font-bold text-sm ${preferences.preferredTime === 'evening' ? 'text-primary' : 'text-on-surface-variant'}`}>Evening Preferred</span>
                </label>
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-4">
              <label className="block text-sm font-bold text-on-surface mb-3">Timetable Structure</label>
              
              <label className="flex items-center justify-between p-4 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl cursor-pointer hover:bg-surface-container-high transition-colors">
                <div>
                  <h4 className="font-bold text-on-surface text-sm">Avoid First Period</h4>
                  <p className="text-xs text-on-surface-variant">Try not to schedule classes in the 8:00 AM slot</p>
                </div>
                <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                  <input type="checkbox" name="toggle" id="toggle1" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 border-surface-container appearance-none cursor-pointer z-10 transition-transform checked:translate-x-6 checked:border-primary" 
                    checked={preferences.avoidFirst}
                    onChange={(e) => setPreferences({...preferences, avoidFirst: e.target.checked})}
                  />
                  <label htmlFor="toggle1" className="toggle-label block overflow-hidden h-6 rounded-full bg-surface-container-highest cursor-pointer"></label>
                </div>
              </label>

              <label className="flex items-center justify-between p-4 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl cursor-pointer hover:bg-surface-container-high transition-colors">
                <div>
                  <h4 className="font-bold text-on-surface text-sm">Avoid Last Period</h4>
                  <p className="text-xs text-on-surface-variant">Try not to schedule classes in the 4:00 PM slot</p>
                </div>
                <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                  <input type="checkbox" name="toggle" id="toggle2" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 border-surface-container appearance-none cursor-pointer z-10 transition-transform checked:translate-x-6 checked:border-primary" 
                    checked={preferences.avoidLast}
                    onChange={(e) => setPreferences({...preferences, avoidLast: e.target.checked})}
                  />
                  <label htmlFor="toggle2" className="toggle-label block overflow-hidden h-6 rounded-full bg-surface-container-highest cursor-pointer"></label>
                </div>
              </label>

              <label className="flex items-center justify-between p-4 bg-surface-container-lowest border border-outline-variant/30 rounded-2xl cursor-pointer hover:bg-surface-container-high transition-colors">
                <div>
                  <h4 className="font-bold text-on-surface text-sm">Avoid Consecutive Classes</h4>
                  <p className="text-xs text-on-surface-variant">Try to leave a free period between classes</p>
                </div>
                <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                  <input type="checkbox" name="toggle" id="toggle3" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 border-surface-container appearance-none cursor-pointer z-10 transition-transform checked:translate-x-6 checked:border-primary" 
                    checked={preferences.avoidConsecutive}
                    onChange={(e) => setPreferences({...preferences, avoidConsecutive: e.target.checked})}
                  />
                  <label htmlFor="toggle3" className="toggle-label block overflow-hidden h-6 rounded-full bg-surface-container-highest cursor-pointer"></label>
                </div>
              </label>
            </div>
            
            {/* Preferred Room Type */}
            <div>
              <label className="block text-sm font-bold text-on-surface mb-3 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-outline" /> Preferred Room Feature
              </label>
              <select 
                value={preferences.preferredRoom}
                onChange={(e) => setPreferences({...preferences, preferredRoom: e.target.value})}
                className="w-full sm:w-1/2 px-4 py-3 bg-surface-container-lowest border border-outline-variant/30 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none font-medium text-sm"
              >
                <option value="Any">No Preference</option>
                <option value="Projector">Room with Projector</option>
                <option value="Smart Board">Room with Smart Board</option>
                <option value="Seminar Hall">Seminar Hall</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" className="px-5 py-2.5 rounded-xl font-bold text-sm text-on-surface-variant hover:bg-surface-container transition-colors border border-transparent">
            Discard Changes
          </button>
          <button 
            type="submit" 
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-2.5 bg-primary hover:bg-primary/90 text-on-primary rounded-xl font-bold text-sm transition-all shadow-sm disabled:opacity-50"
          >
            <Save className={`w-4 h-4 ${isSaving ? 'animate-pulse' : ''}`} /> 
            {isSaving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
}
