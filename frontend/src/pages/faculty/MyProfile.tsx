import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, Building, Briefcase, Award, Calendar, FileText, CheckCircle2, RefreshCw, AlertTriangle, Edit3, X, Save } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { getFacultyProfile, updateFacultyProfile } from '../../api';

export default function MyProfile() {
  const { user } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  
  // Form State
  const [phone, setPhone] = useState('');
  const [highestQual, setHighestQual] = useState('');
  const [specializations, setSpecializations] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await getFacultyProfile();
      setProfile(data);
      setPhone(data.phone || '');
      setHighestQual(data.highest_qualification || '');
      setSpecializations((data.specializations || []).join(', '));
    } catch (err: any) {
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      const specsArray = specializations.split(',').map(s => s.trim()).filter(s => s);
      await updateFacultyProfile({
        phone: phone,
        highest_qualification: highestQual,
        specializations: specsArray
      });
      setSaveSuccess(true);
      setIsEditing(false);
      setTimeout(() => setSaveSuccess(false), 3000);
      await fetchProfile();
    } catch (err: any) {
      setError(err.message || 'Failed to save profile');
      setLoading(false);
    }
  };

  if (loading && !profile) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="flex flex-col items-center gap-4 text-primary">
          <RefreshCw className="w-8 h-8 animate-spin" />
          <p className="font-bold animate-pulse">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error && !profile) {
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
    <div className="space-y-6 pb-10 max-w-5xl mx-auto">
      <div className="flex justify-between items-start sm:items-center flex-col sm:flex-row gap-4">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">My Profile</h1>
          <p className="text-on-surface-variant mt-1">Manage your personal information and view your professional details.</p>
        </div>
        {saveSuccess && (
          <div className="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 border border-emerald-200">
            <CheckCircle2 className="w-4 h-4" /> Profile Updated
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-3xl font-bold mb-4 shadow-inner">
              {profile?.name ? profile.name.charAt(0).toUpperCase() : 'F'}
            </div>
            <h2 className="text-xl font-bold text-on-surface">{profile?.name || 'Faculty Member'}</h2>
            <p className="text-sm font-medium text-primary mt-1">{profile?.designation || 'Faculty'}</p>
            <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-1 justify-center">
              <Building className="w-3 h-3" /> {profile?.department || 'Department'}
            </p>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 relative">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">Contact Info</h3>
              {!isEditing ? (
                <button onClick={() => setIsEditing(true)} className="text-primary hover:text-primary/80 transition-colors">
                  <Edit3 className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={() => setIsEditing(false)} className="text-on-surface-variant hover:text-on-surface transition-colors">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Email</label>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-outline" />
                  <span className="text-sm text-on-surface">{profile?.email || 'Not Provided'}</span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Phone</label>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-outline shrink-0" />
                  {isEditing ? (
                    <input 
                      type="text" 
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className="text-sm bg-surface-container border border-outline-variant/50 rounded-lg px-3 py-1.5 focus:border-primary outline-none w-full"
                      placeholder="+91 98765 43210"
                    />
                  ) : (
                    <span className="text-sm text-on-surface truncate">{profile?.phone || 'Not Provided'}</span>
                  )}
                </div>
              </div>
            </div>
            {isEditing && (
              <button 
                onClick={handleSave}
                disabled={loading}
                className="w-full mt-6 bg-primary hover:bg-primary/90 text-on-primary font-bold py-2 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Changes
              </button>
            )}
          </div>
        </div>

        <div className="md:col-span-2 space-y-6">
          <div className="bg-surface-container border border-outline-variant/30 rounded-3xl overflow-hidden shadow-none">
            <div className="p-6 border-b border-outline-variant/30 bg-surface-container-low">
              <h3 className="text-lg font-bold text-on-surface flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-primary" /> Professional Details
              </h3>
              <p className="text-xs text-on-surface-variant mt-1">These fields are managed by the Department Admin.</p>
            </div>
            
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Employee ID</label>
                <div className="p-3 bg-surface-container-lowest rounded-xl border border-outline-variant/10 text-sm font-medium text-on-surface">
                  {profile?.employee_code || 'Not Assigned'}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Department</label>
                <div className="p-3 bg-surface-container-lowest rounded-xl border border-outline-variant/10 text-sm font-medium text-on-surface flex items-center gap-2 truncate">
                  <Building className="w-4 h-4 text-outline shrink-0" /> {profile?.department || 'N/A'}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Designation</label>
                <div className="p-3 bg-surface-container-lowest rounded-xl border border-outline-variant/10 text-sm font-medium text-on-surface">
                  {profile?.designation || 'Faculty'}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Joining Date</label>
                <div className="p-3 bg-surface-container-lowest rounded-xl border border-outline-variant/10 text-sm font-medium text-on-surface flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-outline shrink-0" /> {profile?.joining_date ? new Date(profile.joining_date).toLocaleDateString() : 'Unknown'}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Role</label>
                <div className="p-3 bg-surface-container-lowest rounded-xl border border-outline-variant/10 text-sm font-medium text-on-surface flex items-center gap-2">
                  <User className="w-4 h-4 text-outline shrink-0" /> Faculty
                </div>
              </div>
            </div>
          </div>

          <div className="bg-surface-container border border-outline-variant/30 rounded-3xl overflow-hidden shadow-none">
            <div className="p-6 border-b border-outline-variant/30 bg-surface-container-low flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-on-surface flex items-center gap-2">
                  <Award className="w-5 h-5 text-primary" /> Qualifications & Expertise
                </h3>
                <p className="text-xs text-on-surface-variant mt-1">Keep your expertise tags updated for better scheduling insights.</p>
              </div>
              {!isEditing ? (
                <button onClick={() => setIsEditing(true)} className="p-2 bg-surface-container-highest rounded-xl text-primary hover:text-primary/80 transition-colors border border-outline-variant/30">
                  <Edit3 className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={handleSave} className="px-4 py-2 bg-primary text-on-primary font-bold text-sm rounded-xl hover:bg-primary/90 transition-colors flex items-center gap-2">
                  {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save
                </button>
              )}
            </div>
            
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">Highest Qualification</label>
                {isEditing ? (
                  <input 
                    type="text" 
                    value={highestQual}
                    onChange={e => setHighestQual(e.target.value)}
                    className="w-full text-sm bg-surface-container-lowest border border-outline-variant/50 rounded-xl px-4 py-3 focus:border-primary outline-none font-bold"
                    placeholder="e.g. Ph.D. in Computer Science"
                  />
                ) : (
                  <div className="p-4 bg-surface-container-lowest rounded-xl border border-outline-variant/10 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-on-surface">{profile?.highest_qualification || 'Not Provided'}</h4>
                    </div>
                  </div>
                )}
              </div>
              
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">Specializations</label>
                {isEditing ? (
                  <div>
                    <input 
                      type="text" 
                      value={specializations}
                      onChange={e => setSpecializations(e.target.value)}
                      className="w-full text-sm bg-surface-container-lowest border border-outline-variant/50 rounded-xl px-4 py-3 focus:border-primary outline-none"
                      placeholder="e.g. Database Systems, Cloud Computing (comma separated)"
                    />
                    <p className="text-[10px] text-on-surface-variant mt-1.5 ml-1">Separate multiple specializations with commas.</p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {profile?.specializations && profile.specializations.length > 0 ? (
                      profile.specializations.map((spec: string, idx: number) => (
                        <span key={idx} className="px-3 py-1.5 bg-primary/10 text-primary rounded-lg text-sm font-bold">{spec}</span>
                      ))
                    ) : (
                      <span className="text-sm text-on-surface-variant">No specializations listed.</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
