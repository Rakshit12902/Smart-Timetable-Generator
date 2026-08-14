import { Users } from 'lucide-react';

export default function Students() {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold text-on-background tracking-tight">Student Directory</h1>
        <p className="text-sm text-on-surface-variant mt-1">
          Manage individual student profiles (Future Scope).
        </p>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-12 text-center flex flex-col items-center">
        <div className="w-16 h-16 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center mb-4">
          <Users className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-on-surface mb-2">Student Profiles Coming Soon</h2>
        <p className="text-on-surface-variant max-w-md">
          Currently, students log in using shared Section credentials. This section is reserved for future implementation of individual student accounts and detailed directories.
        </p>
      </div>
    </div>
  );
}
