import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { fetchApi } from '../api';
import { ArrowLeftRight, Check, X, RefreshCw, AlertCircle, Zap, Info, ChevronRight } from 'lucide-react';

export default function SwapRequests() {
  const { role, contextId } = useAuthStore();
  const [requests, setRequests] = useState<any[]>([]);
  // My timetable entries (from /faculty-portal/me/schedule)
  const [myTimetable, setMyTimetable] = useState<any[]>([]);
  // Full institution timetable for matching colleagues (from /timetable/?all=true or admin view)
  const [fullTimetable, setFullTimetable] = useState<any[]>([]);
  const [facultyMap, setFacultyMap] = useState<Record<string, any>>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form state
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
    setError('');
    try {
      const query = (role === 'Faculty' && contextId) ? `?faculty_id=${contextId}` : '';
      const [reqs, myTT, allTT, facs] = await Promise.all([
        fetchApi(`/swaps/${query}`).catch(() => []),
        (role === 'Faculty' && contextId) ? fetchApi('/faculty-portal/me/schedule').catch(() => []) : Promise.resolve([]),
        fetchApi('/timetable/').catch(() => []),
        fetchApi('/faculty/').catch(() => [])
      ]);
      setRequests(Array.isArray(reqs) ? reqs : []);
      setMyTimetable(Array.isArray(myTT) ? myTT : []);
      setFullTimetable(Array.isArray(allTT) ? allTT : []);
      // Build a quick lookup map id -> faculty info
      const fMap: Record<string, any> = {};
      (facs || []).forEach((f: any) => { fMap[f.id] = f; });
      setFacultyMap(fMap);
    } catch (err: any) {
      console.error(err);
      setError('Failed to load swap requests.');
    } finally {
      setLoading(false);
    }
  };

  // ─── Smart Derived State ──────────────────────────────────────────────────
  const selectedSource = myTimetable.find(c => c.id === sourceEntryId);

  // Eligible colleagues: someone in fullTimetable who teaches same section on same day (but different time/subject)
  const eligibleEntries: any[] = selectedSource
    ? fullTimetable.filter(e =>
        e.faculty_id &&
        e.faculty_id !== contextId &&
        e.section_id === selectedSource.section_id &&
        e.day_of_week === selectedSource.day_of_week
      )
    : [];

  // Unique colleague ids from those entries
  const eligibleColleagueIds = Array.from(new Set(eligibleEntries.map(e => e.faculty_id)));

  // Target colleague's matching entries (classes on same section + day)
  const colleagueEntries = eligibleEntries.filter(e => e.faculty_id === targetFacultyId);

  // Auto-select if there's exactly one match
  const autoTargetEntry = colleagueEntries.length === 1 ? colleagueEntries[0] : null;
  const effectiveTargetEntryId = autoTargetEntry ? autoTargetEntry.id : targetEntryId;
  const selectedTargetEntry = autoTargetEntry || colleagueEntries.find(c => c.id === targetEntryId);

  const handleSourceChange = (entryId: string) => {
    setSourceEntryId(entryId);
    setTargetFacultyId('');
    setTargetEntryId('');
  };

  const handleColleagueChange = (facultyId: string) => {
    setTargetFacultyId(facultyId);
    setTargetEntryId('');
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTargetEntryId) {
      setError('Please select the colleague\'s class to swap.');
      return;
    }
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
          target_entry_id: effectiveTargetEntryId
        })
      });

      if (!result.valid) {
        setError(`Conflicts detected: ${Array.isArray(result.conflicts) ? result.conflicts.join(', ') : result.conflicts}`);
      } else {
        setSuccess('Swap request submitted successfully! Waiting for admin approval.');
        setShowForm(false);
        setSourceEntryId('');
        setTargetFacultyId('');
        setTargetEntryId('');
        loadData();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to submit swap request.');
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

  const canSubmit = sourceEntryId && targetFacultyId && effectiveTargetEntryId;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">Class Swaps</h1>
          <p className="text-on-surface-variant mt-1">Request peer-to-peer class exchanges with auto-matched colleagues.</p>
        </div>
        {role === 'Faculty' && !showForm && (
          <button
            onClick={() => { setShowForm(true); setError(''); setSuccess(''); }}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-on-surface rounded-xl font-bold shadow-none hover:bg-primary/90 transition-colors"
          >
            <ArrowLeftRight className="w-5 h-5" /> Initiate Swap
          </button>
        )}
      </div>

      {/* Alerts */}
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

      {/* Smart Swap Form */}
      {showForm && role === 'Faculty' && (
        <div className="bg-surface-container border border-outline-variant/30 rounded-2xl overflow-hidden mb-4">
          {/* Form Header */}
          <div className="flex justify-between items-center px-6 py-4 bg-surface-container-low border-b border-outline-variant/30">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold text-on-surface">New Swap Request</h2>
            </div>
            <button onClick={() => setShowForm(false)} className="p-1.5 text-gray-400 hover:text-on-surface hover:bg-surface-container-highest rounded-lg transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleCreateRequest}>
            <div className="p-6 space-y-6">

              {/* Info Banner */}
              <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-800">
                <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>Select <strong>your class</strong>. The system will automatically find colleagues teaching the <strong>same section on the same day</strong> — no searching needed.</span>
              </div>

              {/* Step 1: My Class */}
              <div>
                <label className="block text-sm font-semibold text-on-surface mb-2">
                  <span className="inline-flex items-center justify-center w-5 h-5 bg-primary text-on-primary rounded-full text-xs font-black mr-2">1</span>
                  Your class to hand off
                </label>
                <select
                  required
                  value={sourceEntryId}
                  onChange={e => handleSourceChange(e.target.value)}
                  className="w-full px-4 py-3 border border-outline-variant/30 bg-surface-container-lowest text-on-surface rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">— Select one of your scheduled classes —</option>
                  {myTimetable.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.day_of_week} · {c.start_time}–{c.end_time} · {c.subject} · Sec {c.section} · Room {c.room}
                    </option>
                  ))}
                </select>
                {myTimetable.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> No classes assigned to you yet.</p>
                )}
              </div>

              {/* Step 2: Auto-matched colleague */}
              {sourceEntryId && (
                <div>
                  <label className="block text-sm font-semibold text-on-surface mb-2">
                    <span className="inline-flex items-center justify-center w-5 h-5 bg-primary text-on-primary rounded-full text-xs font-black mr-2">2</span>
                    Choose a colleague <span className="text-on-surface-variant font-normal ml-1">(teaches same section on {selectedSource?.day_of_week})</span>
                  </label>

                  {eligibleColleagueIds.length === 0 ? (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      No colleagues teach <strong>{selectedSource?.section}</strong> on <strong>{selectedSource?.day_of_week}</strong>. Try selecting a different class.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {eligibleColleagueIds.map(fid => {
                        const f = facultyMap[fid];
                        const fEntries = eligibleEntries.filter(e => e.faculty_id === fid);
                        const isSelected = targetFacultyId === fid;
                        return (
                          <button
                            key={fid}
                            type="button"
                            onClick={() => handleColleagueChange(fid)}
                            className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                              isSelected
                                ? 'border-primary bg-primary/5 shadow-sm'
                                : 'border-outline-variant/30 bg-surface-container-lowest hover:border-primary/40 hover:bg-surface-container-low'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-black shrink-0 ${isSelected ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface'}`}>
                                {f ? `${f.first_name?.[0] || ''}${f.last_name?.[0] || ''}` : '?'}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-on-surface text-sm truncate">
                                  {f ? `${f.first_name} ${f.last_name}` : fid.slice(0, 8)}
                                </p>
                                <p className="text-xs text-on-surface-variant">{f?.designation || 'Faculty'}</p>
                              </div>
                              {isSelected && <Check className="w-4 h-4 text-primary ml-auto shrink-0" />}
                            </div>

                            {/* Their class snippet */}
                            {fEntries.map(fe => (
                              <div key={fe.id} className="mt-3 pt-2 border-t border-outline-variant/20 text-xs text-on-surface-variant">
                                <span className="font-semibold text-on-surface">{fe.subject}</span>
                                <span className="mx-1">·</span>{fe.start_time}–{fe.end_time}
                                <span className="mx-1">·</span>Room {fe.room}
                              </div>
                            ))}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: If multiple target entries, let user pick */}
              {targetFacultyId && colleagueEntries.length > 1 && (
                <div>
                  <label className="block text-sm font-semibold text-on-surface mb-2">
                    <span className="inline-flex items-center justify-center w-5 h-5 bg-primary text-on-primary rounded-full text-xs font-black mr-2">3</span>
                    Which of their classes to take?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {colleagueEntries.map(fe => (
                      <button
                        key={fe.id}
                        type="button"
                        onClick={() => setTargetEntryId(fe.id)}
                        className={`p-4 rounded-xl border-2 text-left transition-all ${
                          targetEntryId === fe.id
                            ? 'border-primary bg-primary/5'
                            : 'border-outline-variant/30 bg-surface-container-lowest hover:border-primary/40'
                        }`}
                      >
                        <p className="font-semibold text-on-surface text-sm">{fe.subject}</p>
                        <p className="text-xs text-on-surface-variant mt-1">{fe.day_of_week} · {fe.start_time}–{fe.end_time} · Sec {fe.section} · Room {fe.room}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Swap Preview Card */}
              {selectedSource && targetFacultyId && selectedTargetEntry && (
                <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-surface-container border-b border-outline-variant/30">
                    <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Swap Preview</p>
                  </div>
                  <div className="flex items-stretch">
                    <div className="flex-1 p-4">
                      <p className="text-[10px] font-bold text-on-surface-variant uppercase mb-2">You Give Away</p>
                      <p className="font-bold text-on-surface">{selectedSource.subject}</p>
                      <p className="text-xs text-on-surface-variant mt-1">{selectedSource.day_of_week} · {selectedSource.start_time}–{selectedSource.end_time}</p>
                      <p className="text-xs text-on-surface-variant">Sec {selectedSource.section} · Room {selectedSource.room}</p>
                    </div>
                    <div className="flex items-center px-3 text-primary">
                      <ArrowLeftRight className="w-5 h-5" />
                    </div>
                    <div className="flex-1 p-4 border-l border-outline-variant/20">
                      <p className="text-[10px] font-bold text-on-surface-variant uppercase mb-2">You Take Over</p>
                      <p className="font-bold text-on-surface">{selectedTargetEntry.subject}</p>
                      <p className="text-xs text-on-surface-variant mt-1">{selectedTargetEntry.day_of_week} · {selectedTargetEntry.start_time}–{selectedTargetEntry.end_time}</p>
                      <p className="text-xs text-on-surface-variant">Sec {selectedTargetEntry.section} · Room {selectedTargetEntry.room}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Form Footer */}
            <div className="flex justify-end gap-3 px-6 py-4 bg-surface-container-low border-t border-outline-variant/30">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-5 py-2.5 text-on-surface-variant font-semibold hover:bg-surface-container-highest rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !canSubmit}
                className="px-6 py-2.5 bg-primary text-on-primary font-bold rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
                Submit Swap Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Requests Table */}
      <div className="bg-surface-container rounded-2xl shadow-none border border-outline-variant/30 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-on-surface-variant flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" /> Loading requests...
          </div>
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
              <thead className="bg-surface-container-low border-b border-outline-variant/30 text-on-surface-variant font-semibold text-xs uppercase">
                <tr>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Requester</th>
                  <th className="px-6 py-4">Gives Class</th>
                  <th className="px-4 py-4 text-center text-primary">⇄</th>
                  <th className="px-6 py-4">Target Colleague</th>
                  <th className="px-6 py-4">Takes Class</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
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
                      <div className="font-medium text-on-surface">{req.source_subject}</div>
                      <div className="text-xs text-on-surface-variant">{req.source_day} @ {req.source_time}</div>
                    </td>
                    <td className="px-4 py-4 text-center text-on-surface-variant">
                      <ArrowLeftRight className="w-4 h-4 mx-auto" />
                    </td>
                    <td className="px-6 py-4 font-medium text-on-surface">
                      {req.target_name}
                      {req.target_faculty_id === contextId && <span className="ml-2 text-xs text-primary font-bold">(You)</span>}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-on-surface">{req.target_subject}</div>
                      <div className="text-xs text-on-surface-variant">{req.target_day} @ {req.target_time}</div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {req.status === 'PENDING' && (role === 'Admin' || role === 'SuperAdmin') ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleAction(req.id, 'approve')}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors border border-transparent hover:border-green-200"
                            title="Approve Swap"
                          >
                            <Check className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => handleAction(req.id, 'reject')}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-200"
                            title="Reject Swap"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-xs font-medium">—</span>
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
