import React, { useState } from 'react';
import { User, Settings, Save, Lock, Image as ImageIcon } from 'lucide-react';
import { fetchApi } from '../api';
import { useAuthStore } from '../store/authStore';

export default function SuperAdminSettings() {
  const { user, updateUser } = useAuthStore();
  const [profileName, setProfileName] = useState(user?.firstName ? `${user.firstName} ${user.lastName}` : (user?.first_name ? `${user.first_name} ${user.last_name}` : 'Super Admin'));
  const [profileEmail, setProfileEmail] = useState(user?.email || 'rakshitkatiyar808@gmail.com');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saveStatus, setSaveStatus] = useState<{type: 'success' | 'error', msg: string} | null>(null);

  const handleSaveAccount = async () => {
    setSaveStatus({type: 'success', msg: 'Saving account details...'});
    try {
      if (profileName || profileEmail) {
        const parts = profileName.trim().split(' ');
        const firstName = parts[0] || 'Super';
        const lastName = parts.slice(1).join(' ') || 'Admin';
        const res = await fetchApi('/auth/me/profile', {
            method: 'PUT',
            body: JSON.stringify({ first_name: firstName, last_name: lastName, email: profileEmail })
        });
        if (res?.user) {
          updateUser(res.user);
        } else {
          updateUser({ first_name: firstName, last_name: lastName, firstName, lastName, email: profileEmail });
        }
      }

      if (currentPassword && newPassword) {
        if (newPassword !== confirmPassword) {
            setSaveStatus({type: 'error', msg: 'New passwords do not match'});
            return;
        }
        await fetchApi('/auth/me/password', {
            method: 'PUT',
            body: JSON.stringify({ current_password: currentPassword, new_password: newPassword })
        });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }

      setSaveStatus({type: 'success', msg: 'Account settings saved successfully!'});
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (err: any) {
        setSaveStatus({type: 'error', msg: err.message || 'Failed to save settings'});
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-on-surface tracking-tight">Super Admin Settings</h1>
          <p className="text-on-surface-variant mt-1 text-sm">Manage your account configurations.</p>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6 relative">
        {saveStatus && (
            <div className={`absolute top-4 right-4 border px-4 py-2 rounded-xl text-sm font-medium animate-in fade-in zoom-in-95 ${saveStatus.type === 'error' ? 'bg-red-500/20 text-red-500 border-red-500/30' : 'bg-primary/20 text-primary border-primary/30'}`}>
                {saveStatus.msg}
            </div>
        )}
          <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
            <section>
              <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider mb-4 border-b border-outline-variant/30 pb-2 flex items-center gap-2">
                <User className="w-4 h-4" /> Profile Information
              </h3>
              <div className="grid grid-cols-2 gap-4 max-w-2xl">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">Full Name</label>
                  <input type="text" value={profileName} onChange={(e) => setProfileName(e.target.value)} className="w-full px-3 py-2 bg-surface-container border border-outline-variant/30 rounded-xl text-sm focus:border-primary outline-none" />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">Email Address</label>
                  <input type="email" value={profileEmail} onChange={(e) => setProfileEmail(e.target.value)} className="w-full px-3 py-2 bg-surface-container border border-outline-variant/30 rounded-xl text-sm focus:border-primary outline-none opacity-50 cursor-not-allowed" disabled />
                </div>
              </div>
            </section>

            <section>
              <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider mb-4 border-b border-outline-variant/30 pb-2 flex items-center gap-2">
                <Lock className="w-4 h-4" /> Security
              </h3>
              <div className="grid grid-cols-2 gap-4 max-w-2xl">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">Current Password</label>
                  <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="••••••••" className="w-full px-3 py-2 bg-surface-container border border-outline-variant/30 rounded-xl text-sm focus:border-primary outline-none" />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">New Password</label>
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" className="w-full px-3 py-2 bg-surface-container border border-outline-variant/30 rounded-xl text-sm focus:border-primary outline-none" />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">Confirm New Password</label>
                  <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" className="w-full px-3 py-2 bg-surface-container border border-outline-variant/30 rounded-xl text-sm focus:border-primary outline-none" />
                </div>
              </div>
            </section>

            <section>
              <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider mb-4 border-b border-outline-variant/30 pb-2 flex items-center gap-2">
                <Settings className="w-4 h-4" /> Appearance & Theme
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button 
                  type="button"
                  onClick={() => {
                    localStorage.setItem('themePref', 'system');
                    const root = document.documentElement;
                    root.classList.remove('light', 'dark');
                    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
                      root.setAttribute('data-theme', 'dark');
                      root.classList.add('dark');
                    } else {
                      root.removeAttribute('data-theme');
                      root.classList.add('light');
                    }
                    setSaveStatus({type: 'success', msg: 'Theme set to System Default'});
                    setTimeout(() => setSaveStatus(null), 2000);
                  }}
                  className="flex flex-col items-start p-4 rounded-xl border border-outline-variant/30 bg-surface-container hover:border-primary transition-all text-left"
                >
                  <span className="font-bold text-sm text-on-surface mb-1">System Default</span>
                  <span className="text-xs text-on-surface-variant">Matches OS setting</span>
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    localStorage.setItem('themePref', 'dark');
                    const root = document.documentElement;
                    root.setAttribute('data-theme', 'dark');
                    root.classList.add('dark');
                    root.classList.remove('light');
                    setSaveStatus({type: 'success', msg: 'Dark theme activated'});
                    setTimeout(() => setSaveStatus(null), 2000);
                  }}
                  className="flex flex-col items-start p-4 rounded-xl border border-outline-variant/30 bg-surface-container hover:border-primary transition-all text-left"
                >
                  <span className="font-bold text-sm text-on-surface mb-1">Dark Mode</span>
                  <span className="text-xs text-on-surface-variant">Deep dark interface</span>
                </button>
                <button 
                  type="button"
                  onClick={() => {
                    localStorage.setItem('themePref', 'light');
                    const root = document.documentElement;
                    root.removeAttribute('data-theme');
                    root.classList.add('light');
                    root.classList.remove('dark');
                    setSaveStatus({type: 'success', msg: 'Light theme activated'});
                    setTimeout(() => setSaveStatus(null), 2000);
                  }}
                  className="flex flex-col items-start p-4 rounded-xl border border-outline-variant/30 bg-surface-container hover:border-primary transition-all text-left"
                >
                  <span className="font-bold text-sm text-on-surface mb-1">Light Mode</span>
                  <span className="text-xs text-on-surface-variant">Clean bright interface</span>
                </button>
              </div>
            </section>

            <div className="flex justify-end pt-4 border-t border-outline-variant/30">
              <button onClick={handleSaveAccount} className="flex items-center gap-2 px-6 py-2 bg-primary text-on-primary rounded-xl font-bold hover:bg-primary/90 transition-colors shadow-sm text-sm">
                <Save className="w-4 h-4" /> Save Changes
              </button>
            </div>
          </div>
      </div>
    </div>
  );
}
