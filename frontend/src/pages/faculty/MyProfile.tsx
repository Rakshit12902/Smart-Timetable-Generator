import { User, Mail, Phone, Building, Briefcase, Award, Calendar, FileText } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function MyProfile() {
  const { user, contextName } = useAuthStore();

  return (
    <div className="space-y-6 pb-10 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">My Profile</h1>
        <p className="text-on-surface-variant mt-1">Manage your personal information and view your professional details.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6 flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-3xl font-bold mb-4 shadow-inner">
              {user?.name ? user.name.charAt(0) : 'R'}
            </div>
            <h2 className="text-xl font-bold text-on-surface">{user?.name || 'Dr. Rahul Sharma'}</h2>
            <p className="text-sm font-medium text-primary mt-1">Assistant Professor</p>
            <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-1">
              <Building className="w-3 h-3" /> {contextName}
            </p>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-3xl p-6">
            <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider mb-4">Contact Info</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Email</label>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-outline" />
                  <span className="text-sm text-on-surface">{user?.email || 'rahul.s@college.edu'}</span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Phone</label>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-outline" />
                  <input 
                    type="text" 
                    defaultValue="+91 98765 43210" 
                    className="text-sm bg-transparent border-b border-outline-variant/50 focus:border-primary outline-none py-1"
                  />
                </div>
              </div>
            </div>
            <button className="w-full mt-6 bg-surface-container hover:bg-surface-container-high text-on-surface font-medium py-2 rounded-xl text-sm transition-colors">
              Update Contact Info
            </button>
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
                  FAC-2023-042
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Department</label>
                <div className="p-3 bg-surface-container-lowest rounded-xl border border-outline-variant/10 text-sm font-medium text-on-surface flex items-center gap-2">
                  <Building className="w-4 h-4 text-outline" /> {contextName}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Designation</label>
                <div className="p-3 bg-surface-container-lowest rounded-xl border border-outline-variant/10 text-sm font-medium text-on-surface">
                  Assistant Professor
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Joining Date</label>
                <div className="p-3 bg-surface-container-lowest rounded-xl border border-outline-variant/10 text-sm font-medium text-on-surface flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-outline" /> 12 August 2023
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1">Role</label>
                <div className="p-3 bg-surface-container-lowest rounded-xl border border-outline-variant/10 text-sm font-medium text-on-surface flex items-center gap-2">
                  <User className="w-4 h-4 text-outline" /> Faculty
                </div>
              </div>
            </div>
          </div>

          <div className="bg-surface-container border border-outline-variant/30 rounded-3xl overflow-hidden shadow-none">
            <div className="p-6 border-b border-outline-variant/30 bg-surface-container-low">
              <h3 className="text-lg font-bold text-on-surface flex items-center gap-2">
                <Award className="w-5 h-5 text-primary" /> Qualifications & Expertise
              </h3>
            </div>
            
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">Specializations</label>
                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1.5 bg-primary/10 text-primary rounded-lg text-sm font-bold">Database Systems</span>
                  <span className="px-3 py-1.5 bg-primary/10 text-primary rounded-lg text-sm font-bold">Cloud Computing</span>
                  <span className="px-3 py-1.5 bg-primary/10 text-primary rounded-lg text-sm font-bold">Distributed Systems</span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-2">Highest Qualification</label>
                <div className="p-4 bg-surface-container-lowest rounded-xl border border-outline-variant/10 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-on-surface">Ph.D. in Computer Science</h4>
                    <p className="text-xs text-on-surface-variant">Indian Institute of Technology</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
