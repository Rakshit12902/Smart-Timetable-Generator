import { AlertCircle, Send, FileWarning, CalendarDays } from 'lucide-react';
import { useState } from 'react';

export default function ReportIssue() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState('');

  const mockClasses = [
    { id: 1, label: 'Monday 10:00-11:00 (DBMS) CSE-A' },
    { id: 2, label: 'Tuesday 11:15-12:15 (DBMS Lab) CSE-A1' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      setSuccess('Issue reported successfully. The Department Admin has been notified.');
      (e.target as HTMLFormElement).reset();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setSuccess(''), 5000);
    }
  };

  return (
    <div className="space-y-6 pb-10 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-on-surface tracking-tight">Report Timetable Issue</h1>
        <p className="text-on-surface-variant mt-1">
          Notify the Department Admin about any conflicts or errors in your timetable.
        </p>
      </div>

      {success && (
        <div className="p-4 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-2xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{success}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-surface-container border border-outline-variant/30 rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-4 mb-2 pb-6 border-b border-outline-variant/30">
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <FileWarning className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-on-surface">Issue Details</h2>
            <p className="text-xs text-on-surface-variant">Please provide as much context as possible.</p>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-on-surface mb-2">Issue Type</label>
            <select required className="w-full px-4 py-3 bg-surface-container-lowest border border-outline-variant/30 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none font-medium text-sm">
              <option value="">Select an issue type...</option>
              <option value="Incorrect Room">Incorrect Room Assigned</option>
              <option value="Time Conflict">Time Conflict (Double Booked)</option>
              <option value="Availability Ignore">Availability Constraints Ignored</option>
              <option value="Missing Subject">Missing Subject / Section</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-on-surface mb-2 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-outline" /> Affected Class (Optional)
            </label>
            <select className="w-full px-4 py-3 bg-surface-container-lowest border border-outline-variant/30 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none font-medium text-sm text-on-surface-variant">
              <option value="">General Issue (Not specific to one class)</option>
              {mockClasses.map(c => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-on-surface mb-2">Description</label>
            <textarea 
              required
              rows={5}
              placeholder="E.g., The assigned room (CSE-204) is already occupied by another department during this time slot."
              className="w-full px-4 py-3 bg-surface-container-lowest border border-outline-variant/30 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none font-medium text-sm resize-none"
            ></textarea>
          </div>

          <div>
            <label className="block text-sm font-bold text-on-surface mb-2">Priority</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="priority" value="Low" className="text-primary focus:ring-primary" />
                <span className="text-sm font-medium text-on-surface">Low</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="priority" value="Medium" defaultChecked className="text-primary focus:ring-primary" />
                <span className="text-sm font-medium text-on-surface">Medium</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="priority" value="High" className="text-primary focus:ring-primary" />
                <span className="text-sm font-medium text-on-surface">High (Urgent block)</span>
              </label>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-outline-variant/30">
          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3 bg-primary hover:bg-primary/90 text-on-primary rounded-xl font-bold text-sm transition-all shadow-sm disabled:opacity-50"
          >
            <Send className={`w-4 h-4 ${isSubmitting ? 'animate-pulse' : ''}`} /> 
            {isSubmitting ? 'Submitting...' : 'Submit Issue Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
