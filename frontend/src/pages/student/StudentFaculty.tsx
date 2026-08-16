import { Mail, Briefcase, Building2, User, RefreshCw, AlertCircle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useState, useEffect } from 'react';
import { fetchApi } from '../../api';

export default function StudentFaculty() {
  const [faculty, setFaculty] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadFaculty = async () => {
      try {
        setLoading(true);
        const [allocs, facs, subs] = await Promise.all([
          fetchApi('/allocations/'),
          fetchApi('/faculty/'),
          fetchApi('/subjects/')
        ]);
        
        // Find unique faculty allocated to this section
        const uniqueFacultyIds = new Set(allocs.map((a: any) => a.faculty_id));
        
        const colors = [
          'bg-emerald-100 text-emerald-700',
          'bg-blue-100 text-blue-700',
          'bg-purple-100 text-purple-700',
          'bg-rose-100 text-rose-700',
          'bg-cyan-100 text-cyan-700',
          'bg-amber-100 text-amber-700'
        ];
        
        const myFaculty = facs
          .filter((f: any) => uniqueFacultyIds.has(f.id))
          .map((f: any, idx: number) => {
            // Find all subjects this faculty teaches to this section
            const facAllocs = allocs.filter((a: any) => a.faculty_id === f.id);
            const subjectsTaught = facAllocs.map((a: any) => {
              const sub = subs.find((s: any) => s.id === a.subject_id);
              return sub ? sub.name : 'Unknown Subject';
            }).join(', ');
            
            return {
              id: f.id,
              name: `${f.first_name} ${f.last_name}`,
              designation: f.designation || 'Faculty',
              subject: subjectsTaught || 'Assigned',
              email: f.email || `${f.first_name.toLowerCase()}@college.edu`,
              initials: `${f.first_name.charAt(0)}${f.last_name.charAt(0)}`,
              color: colors[idx % colors.length]
            };
          });
          
        setFaculty(myFaculty);
      } catch (err: any) {
        setError(err.message || 'Failed to load faculty');
        console.error("Failed to load faculty:", err);
      } finally {
        setLoading(false);
      }
    };
    
    loadFaculty();
  }, []);

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">My Faculty</h1>
        <p className="text-on-surface-variant mt-1">Directory of professors teaching your section this semester.</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5" /> {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant">
          <RefreshCw className="w-8 h-8 animate-spin text-primary mb-4" />
          <p>Loading your faculty directory...</p>
        </div>
      ) : faculty.length === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-12 text-center text-on-surface-variant">
          <div className="w-16 h-16 bg-surface-container-low rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-xl font-bold text-on-surface mb-2">No Faculty Assigned</h3>
          <p>No faculty members have been assigned to your section yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {faculty.map(fac => (
            <div key={fac.id} className="bg-surface-container border border-outline-variant/30 rounded-[2rem] p-6 relative overflow-hidden group hover:shadow-md transition-all">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary/5 to-transparent rounded-full opacity-0 group-hover:opacity-100 transition-opacity blur-2xl pointer-events-none"></div>
              
              <div className="flex items-center gap-4 mb-6">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-black shadow-inner ${fac.color}`}>
                  {fac.initials}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-on-surface">{fac.name}</h3>
                  <p className="text-sm font-medium text-primary mt-0.5">{fac.designation}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex items-center gap-3">
                  <Briefcase className="w-5 h-5 text-outline shrink-0" />
                  <div>
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Teaches</p>
                    <p className="text-sm font-bold text-on-surface line-clamp-2" title={fac.subject}>{fac.subject}</p>
                  </div>
                </div>

                <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex flex-col gap-3">
                  <div className="flex items-center gap-3 text-sm text-on-surface">
                    <Mail className="w-4 h-4 text-outline shrink-0" />
                    <a href={`mailto:${fac.email}`} className="font-medium hover:text-primary transition-colors truncate" title={fac.email}>{fac.email}</a>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-on-surface">
                    <Building2 className="w-4 h-4 text-outline shrink-0" />
                    <span className="font-medium">Faculty Member</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
