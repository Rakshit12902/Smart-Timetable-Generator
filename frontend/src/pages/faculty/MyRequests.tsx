import { Clock, CheckCircle2, XCircle, FileWarning, ArrowLeftRight, Filter, RefreshCw, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { fetchApi } from '../../api';
import { useAuthStore } from '../../store/authStore';

export default function MyRequests() {
  const [filter, setFilter] = useState('All');
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const { contextId } = useAuthStore();

  useEffect(() => {
    const loadRequests = async () => {
      try {
        setLoading(true);
        // Fetch swap requests for this faculty
        const swaps = await fetchApi(`/swaps/?faculty_id=${contextId}`);
        
        // Format them for the table
        const formattedRequests = swaps.map((s: any) => ({
          id: s.id.substring(0, 8),
          type: 'Timetable Change (Swap)',
          date: new Date(s.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
          desc: `Swap ${s.source_subject || 'Class'} (${s.source_day || ''} ${s.source_time || ''}) with ${s.target_subject || 'Class'} (${s.target_day || ''} ${s.target_time || ''})`,
          status: s.status === 'PENDING' ? 'Pending' : s.status === 'APPROVED' ? 'Approved' : 'Rejected',
          rawStatus: s.status
        }));
        
        setRequests(formattedRequests);
      } catch (err: any) {
        setError(err.message || 'Failed to load requests');
      } finally {
        setLoading(false);
      }
    };
    
    loadRequests();
  }, [contextId]);

  const filteredRequests = requests.filter(r => {
    if (filter === 'All') return true;
    if (filter === 'Pending') return r.status === 'Pending' || r.status === 'Under Review';
    if (filter === 'Resolved') return r.status === 'Approved' || r.status === 'Resolved' || r.status === 'Rejected';
    return true;
  });

  const getStatusStyle = (status: string) => {
    switch(status) {
      case 'Approved':
      case 'Resolved':
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'Pending':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'Under Review':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Rejected':
        return 'bg-rose-100 text-rose-700 border-rose-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'Approved':
      case 'Resolved':
        return <CheckCircle2 className="w-3.5 h-3.5" />;
      case 'Pending':
      case 'Under Review':
        return <Clock className="w-3.5 h-3.5" />;
      case 'Rejected':
        return <XCircle className="w-3.5 h-3.5" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 pb-10 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">My Requests</h1>
          <p className="text-on-surface-variant mt-1">Track the status of your reported issues and change requests.</p>
        </div>
        <div className="flex items-center gap-2 bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-1 shadow-sm">
          {['All', 'Pending', 'Resolved'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                filter === f 
                  ? 'bg-primary text-on-primary shadow-sm' 
                  : 'text-on-surface hover:bg-surface-container'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 p-4 bg-red-50 text-red-700 rounded-xl border border-red-200">
          <AlertCircle className="w-5 h-5 flex-shrink-0" /> {error}
        </div>
      )}

      <div className="bg-surface-container rounded-[2rem] p-1 shadow-none border border-outline-variant/10 overflow-hidden">
        <div className="overflow-x-auto rounded-[1.75rem]">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant/10">
              <tr>
                <th className="px-6 py-4 font-extrabold text-[11px] text-outline uppercase tracking-widest">ID</th>
                <th className="px-6 py-4 font-extrabold text-[11px] text-outline uppercase tracking-widest">Type</th>
                <th className="px-6 py-4 font-extrabold text-[11px] text-outline uppercase tracking-widest">Date</th>
                <th className="px-6 py-4 font-extrabold text-[11px] text-outline uppercase tracking-widest">Description</th>
                <th className="px-6 py-4 font-extrabold text-[11px] text-outline uppercase tracking-widest text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10 bg-surface-container-lowest/30">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-on-surface-variant">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-6 h-6 animate-spin text-primary" />
                      <p>Loading requests...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredRequests.map((req) => (
                <tr key={req.id} className="hover:bg-surface-container-lowest/60 transition-colors">
                  <td className="px-6 py-4 font-bold text-xs text-on-surface-variant uppercase">REQ-{req.id}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {req.type.includes('Issue') ? <FileWarning className="w-4 h-4 text-amber-500" /> : <ArrowLeftRight className="w-4 h-4 text-blue-500" />}
                      <span className="font-bold text-sm text-on-surface">{req.type}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-on-surface-variant">{req.date}</td>
                  <td className="px-6 py-4 text-sm font-medium text-on-surface max-w-md truncate" title={req.desc}>{req.desc}</td>
                  <td className="px-6 py-4 text-right">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${getStatusStyle(req.status)}`}>
                      {getStatusIcon(req.status)} {req.status}
                    </span>
                  </td>
                </tr>
              ))}
              
              {!loading && filteredRequests.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-on-surface-variant">
                    No requests found matching the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
