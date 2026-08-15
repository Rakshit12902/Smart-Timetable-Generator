import { Mail, Briefcase, GraduationCap, Building2 } from 'lucide-react';

export default function StudentFaculty() {
  const mockFaculty = [
    { id: 1, name: 'Dr. Rahul Sharma', designation: 'Assistant Professor', subject: 'Database Management Systems', email: 'rahul.s@college.edu', initials: 'RS', color: 'bg-emerald-100 text-emerald-700' },
    { id: 2, name: 'Prof. Sanjay Verma', designation: 'Associate Professor', subject: 'Operating Systems', email: 'sanjay.v@college.edu', initials: 'SV', color: 'bg-blue-100 text-blue-700' },
    { id: 3, name: 'Dr. Amit Patel', designation: 'Professor', subject: 'Artificial Intelligence', email: 'amit.p@college.edu', initials: 'AP', color: 'bg-purple-100 text-purple-700' },
    { id: 4, name: 'Prof. Neha Desai', designation: 'Assistant Professor', subject: 'Python Lab', email: 'neha.d@college.edu', initials: 'ND', color: 'bg-rose-100 text-rose-700' },
  ];

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">My Faculty</h1>
        <p className="text-on-surface-variant mt-1">Directory of professors teaching your section this semester.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {mockFaculty.map(faculty => (
          <div key={faculty.id} className="bg-surface-container border border-outline-variant/30 rounded-[2rem] p-6 relative overflow-hidden group hover:shadow-md transition-all">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary/5 to-transparent rounded-full opacity-0 group-hover:opacity-100 transition-opacity blur-2xl pointer-events-none"></div>
            
            <div className="flex items-center gap-4 mb-6">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-black shadow-inner ${faculty.color}`}>
                {faculty.initials}
              </div>
              <div>
                <h3 className="text-xl font-bold text-on-surface">{faculty.name}</h3>
                <p className="text-sm font-medium text-primary mt-0.5">{faculty.designation}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex items-center gap-3">
                <Briefcase className="w-5 h-5 text-outline shrink-0" />
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">Teaches</p>
                  <p className="text-sm font-bold text-on-surface">{faculty.subject}</p>
                </div>
              </div>

              <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center gap-3 text-sm text-on-surface">
                  <Mail className="w-4 h-4 text-outline shrink-0" />
                  <a href={`mailto:${faculty.email}`} className="font-medium hover:text-primary transition-colors">{faculty.email}</a>
                </div>
                <div className="flex items-center gap-3 text-sm text-on-surface">
                  <Building2 className="w-4 h-4 text-outline shrink-0" />
                  <span className="font-medium">Computer Science Dept</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
