import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { fetchApi } from '../api';
import { ArrowLeftRight, Check, X, RefreshCw, AlertCircle } from 'lucide-react';

export default function SwapRequests() {
  const { role, contextId } = useAuthStore();
  const [requests, setRequests] = useState<any[]>([]);
  const [timetable, setTimetable] = useState<any[]>([]);
  const [facultyList, setFacultyList] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Form state for creating a new request
  const [showForm, setShowForm] = useState(false);
  const [sourceEntryId, setSourceEntryId] = useState('');
  const [targetFacultyId, setTargetFacultyId] = useState('');
  const [targetEntryId, setTargetEntryId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [role, contextId]);

  const loadData = async () => {
    setLoading(true);
    try {
      // If Faculty, fetch only their requests. If Admin, fetch all requests.
      const query = role === 'Faculty' ? `?faculty_id=${contextId}` : '';
      const [reqs, tt, facs] = await Promise.all([
        fetchApi(`/swaps/${query}`),
        fetchApi('/timetable/?all=true'),
        fetchApi('/faculty/')
      ]);
      setRequests(reqs);
      setTimetable(tt);
      setFacultyList(facs);
    } catch (err: any) {
      console.error(err);
      setError("Failed to load swap requests.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    
    try {
      const result = await fetchApi('/swaps/request', {
        method: 'POST',
        body: JSON.stringify({
          requester_faculty_id: contextId,
          target_faculty_id: targetFacultyId,
          source_entry_id: sourceEntryId,
          target_entry_id: targetEntryId
        })
      });
      
      if (!result.valid) {
        setError(`Conflicts detected: ${result.conflicts.join(', ')}`);
      } else {
        setSuccess("Swap request submitted successfully!");
        setShowForm(false);
        loadData(); // Refresh list
      }
    } catch (err: any) {
      setError(err.message || "Failed to submit swap request.");
    } finally {
      setSubmitting(false);
    }
  };
  
  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    setError('');
    setSuccess('');
    try {
      await fetchApi(`/swaps/${id}/${action}`, { method: 'PUT' });
      setSuccess(`Request ${action}d successfully.`);
      loadData();
    } catch (err: any) {
      setError(err.message || `Failed to ${action} request.`);
    }
  };

  // Helper filters for the form
  // Dynamic filtering for valid target colleagues and classes
  const myClasses = timetable.filter(e => e.faculty_id === contextId);
  const selectedSourceEntry = myClasses.find(c => c.id === sourceEntryId);
  
  const targetClasses = timetable.filter(e => {
    if (e.faculty_id !== targetFacultyId) return false;
    if (!selectedSourceEntry) return true; // Show all if no source selected (though technically dropdown is disabled)
    return e.day_of_week === selectedSourceEntry.day_of_week && e.section_id === selectedSourceEntry.section_id;
  });

  const validTargetFacultyIds = new Set<string>();
  
  if (selectedSourceEntry) {
    // Find all timetable entries on the same day and same section
    timetable.forEach(entry => {
      if (
        entry.id !== selectedSourceEntry.id &&
        entry.day_of_week === selectedSourceEntry.day_of_week &&
        entry.section_id === selectedSourceEntry.section_id &&
        entry.faculty_id !== contextId
      ) {
        validTargetFacultyIds.add(entry.faculty_id);
      }
    });
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">Class Swaps</h1>
          <p className="text-on-surface-variant mt-1">Manage peer-to-peer timetable exchange requests.</p>
        </div>
        
        {role === 'Faculty' && !showForm && (
          <button 
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-on-surface rounded-xl font-bold shadow-none hover:bg-primary/90"
          >
            <ArrowLeftRight className="w-5 h-5" /> Initiate Swap
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 text-red-700 rounded-xl border border-red-200">
          <AlertCircle className="w-5 h-5 flex-shrink-0" /> {error}
        </div>
      )}
      
      {success && (
        <div className="flex items-center gap-2 p-4 bg-green-50 text-green-700 rounded-xl border border-green-200">
          <Check className="w-5 h-5 flex-shrink-0" /> {success}
        </div>
      )}

      {showForm && role === 'Faculty' && (
        <div className="bg-surface-container p-6 rounded-2xl shadow-none border border-outline-variant/30 mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-on-surface">New Swap Request</h2>
            <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-on-surface-variant"><X className="w-5 h-5"/></button>
          </div>
          
          <form onSubmit={handleCreateRequest} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Step 1: Select My Class */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">1. Your Class to Give</label>
                <select 
                  required
                  value={sourceEntryId}
                  onChange={e => {
                    setSourceEntryId(e.target.value);
                    setTargetFacultyId('');
                    setTargetEntryId('');
                  }}
                  className="w-full px-4 py-2 border border-outline-variant/20 bg-surface-container-lowest text-on-surface rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">-- Select your class --</option>
                  {myClasses.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.day_of_week} {c.start_time} - {c.subject} (Room {c.room})
                    </option>
                  ))}
                </select>
              </div>
              
              {/* Step 2: Select Target Faculty */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">2. Target Colleague</label>
                <select 
                  required
                  disabled={!sourceEntryId || validTargetFacultyIds.size === 0}
                  value={targetFacultyId}
                  onChange={e => { setTargetFacultyId(e.target.value); setTargetEntryId(''); }}
                  className="w-full px-4 py-2 border border-outline-variant/20 bg-surface-container-lowest text-on-surface rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-surface-container-low disabled:text-gray-400"
                >
                  <option value="">
                    {!sourceEntryId ? '-- Select class first --' : 
                     validTargetFacultyIds.size === 0 ? 'No eligible colleagues' : 
                     '-- Select Colleague --'}
                  </option>
                  {facultyList
                    .filter(f => validTargetFacultyIds.has(f.id))
                    .map(f => (
                      <option key={f.id} value={f.id}>
                        {f.first_name} {f.last_name}
                      </option>
                    ))}
                </select>
              </div>

              {/* Step 3: Select Target Class */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">3. Their Class to Take</label>
                <select 
                  required
                  disabled={!targetFacultyId}
                  value={targetEntryId}
                  onChange={e => setTargetEntryId(e.target.value)}
                  className="w-full px-4 py-2 border border-outline-variant/20 bg-surface-container-lowest text-on-surface rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-surface-container-low disabled:text-gray-400"
                >
                  <option value="">-- Select their class --</option>
                  {targetClasses.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.day_of_week} {c.start_time} - {c.subject} (Room {c.room})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 pt-4 border-t">
              <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 text-on-surface-variant font-medium hover:bg-surface-container-low rounded-xl transition-colors">Cancel</button>
              <button type="submit" disabled={submitting} className="px-5 py-2 bg-primary text-on-surface font-medium rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2">
                {submitting && <RefreshCw className="w-4 h-4 animate-spin" />} Submit Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Requests Table */}
      <div className="bg-surface-container rounded-2xl shadow-none border border-outline-variant/30 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-on-surface-variant">Loading requests...</div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-surface-container-low rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
              <ArrowLeftRight className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-on-surface mb-2">No Swap Requests</h3>
            <p className="text-on-surface-variant">There are no pending or past swap requests to display.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-container-low border-b border-outline-variant/30 text-on-surface-variant font-semibold">
                <tr>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Requester</th>
                  <th className="px-6 py-4">Gives Class</th>
                  <th className="px-6 py-4">Target Colleague</th>
                  <th className="px-6 py-4">Takes Class</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 divide-gray-100">
                {requests.map(req => (
                  <tr key={req.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        req.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                        req.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {req.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-on-surface">
                      {req.requester_name}
                      {req.requester_faculty_id === contextId && <span className="ml-2 text-xs text-primary font-bold">(You)</span>}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium">{req.source_subject}</div>
                      <div className="text-xs text-on-surface-variant">{req.source_day} @ {req.source_time}</div>
                    </td>
                    <td className="px-6 py-4 font-medium text-on-surface">
                      {req.target_name}
                      {req.target_faculty_id === contextId && <span className="ml-2 text-xs text-primary font-bold">(You)</span>}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium">{req.target_subject}</div>
                      <div className="text-xs text-on-surface-variant">{req.target_day} @ {req.target_time}</div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {req.status === 'PENDING' && (role === 'Admin' || role === 'SuperAdmin') ? (
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => handleAction(req.id, 'approve')} className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors border border-transparent hover:border-green-200" title="Approve Swap">
                            <Check className="w-5 h-5" />
                          </button>
                          <button onClick={() => handleAction(req.id, 'reject')} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-200" title="Reject Swap">
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs font-medium">None</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
