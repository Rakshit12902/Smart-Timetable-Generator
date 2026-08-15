import { Megaphone, Calendar } from 'lucide-react';

export default function Announcements() {
  const mockAnnouncements = [
    { id: 1, title: 'Mid-Semester Examination Schedule', date: '20 August 2026', content: 'All faculty are requested to submit question papers by 18 August. Please ensure strict confidentiality.', priority: 'High' },
    { id: 2, title: 'Faculty Meeting', date: '15 August 2026', content: 'A mandatory faculty meeting will be held in the Seminar Hall at 3:00 PM to discuss the upcoming tech fest.', priority: 'Medium' },
    { id: 3, title: 'Timetable Adjustments', date: '10 August 2026', content: 'The AI Lab for section CSE-A has been temporarily moved to Computer Lab 3 for this week only due to maintenance.', priority: 'Low' },
  ];

  return (
    <div className="space-y-6 pb-10 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">Announcements</h1>
        <p className="text-on-surface-variant mt-1">Important updates and notices from the Department.</p>
      </div>

      <div className="space-y-4">
        {mockAnnouncements.map(ann => (
          <div key={ann.id} className="bg-surface-container border border-outline-variant/30 rounded-3xl p-6 relative overflow-hidden transition-all hover:shadow-md">
            <div className={`absolute top-0 left-0 w-2 h-full ${
              ann.priority === 'High' ? 'bg-rose-500' :
              ann.priority === 'Medium' ? 'bg-amber-500' : 'bg-blue-500'
            }`}></div>
            
            <div className="flex items-start gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                ann.priority === 'High' ? 'bg-rose-100 text-rose-600' :
                ann.priority === 'Medium' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'
              }`}>
                <Megaphone className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xl font-bold text-on-surface">{ann.title}</h3>
                  <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> {ann.date}
                  </span>
                </div>
                <p className="text-sm font-medium text-on-surface-variant leading-relaxed">
                  {ann.content}
                </p>
                <div className="mt-4 flex gap-3">
                  <button className="px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg text-xs font-bold transition-colors">
                    Mark as Read
                  </button>
                  {ann.priority === 'High' && (
                    <button className="px-4 py-2 bg-surface-container-lowest hover:bg-surface-container-high border border-outline-variant/30 text-on-surface rounded-lg text-xs font-bold transition-colors">
                      Acknowledge
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
