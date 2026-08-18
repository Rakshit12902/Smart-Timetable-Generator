import React, { useState, useEffect } from 'react';
import { Search, Filter, ShieldAlert, Download, Clock } from 'lucide-react';
import { getAuditLogs } from '../api';

export default function AuditLogs() {
  const [searchTerm, setSearchTerm] = useState('');
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await getAuditLogs();
        setLogs(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const handleExportCSV = () => {
    if (logs.length === 0) return;
    const headers = ["ID", "User", "Role", "Department", "Action", "Target", "Time"];
    const csvRows = [headers.join(",")];
    logs.forEach(l => {
      csvRows.push([
        `"${l.id}"`,
        `"${l.user || ''}"`,
        `"${l.role || ''}"`,
        `"${l.dept || ''}"`,
        `"${l.action || ''}"`,
        `"${l.target || ''}"`,
        `"${l.time || ''}"`
      ].join(","));
    });
    const blob = new Blob([csvRows.join("\n")], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit_logs_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const filteredLogs = logs.filter(log => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (log.user && log.user.toLowerCase().includes(term)) ||
      (log.action && log.action.toLowerCase().includes(term)) ||
      (log.dept && log.dept.toLowerCase().includes(term)) ||
      (log.target && log.target.toLowerCase().includes(term))
    );
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-surface flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-primary" />
            System Audit Logs
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">Track actions performed by department administrators and HODs.</p>
        </div>
        <button onClick={handleExportCSV} className="flex items-center gap-2 px-4 py-2 bg-surface-container border border-outline-variant/30 text-on-surface rounded-xl font-medium hover:bg-surface-container-high transition-colors text-sm shadow-sm">
          <Download className="w-4 h-4 text-outline" /> Export Logs
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 overflow-hidden">
        <div className="p-4 border-b border-outline-variant/30 flex flex-col sm:flex-row gap-4 justify-between items-center bg-surface-container-low/30">
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
            <input 
              type="text" 
              placeholder="Search by user, action, or target..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-surface-container rounded-xl text-sm border border-outline-variant/30 focus:border-primary/50 focus:ring-2 focus:ring-primary/20 outline-none transition-all text-on-surface"
            />
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <select className="px-3 py-2 bg-surface-container rounded-xl text-sm border border-outline-variant/30 outline-none text-on-surface w-full sm:w-auto">
              <option>All Departments</option>
              <option>CSE</option>
              <option>ECE</option>
              <option>ME</option>
            </select>
            <button className="p-2 bg-surface-container border border-outline-variant/30 rounded-xl hover:bg-surface-container-high transition-colors text-on-surface">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container/30 text-on-surface-variant text-xs uppercase tracking-wider border-b border-outline-variant/30">
                <th className="px-6 py-4 font-bold">Time</th>
                <th className="px-6 py-4 font-bold">User</th>
                <th className="px-6 py-4 font-bold">Context</th>
                <th className="px-6 py-4 font-bold">Action</th>
                <th className="px-6 py-4 font-bold">Target Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-on-surface-variant">Loading logs...</td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-on-surface-variant">No matching audit logs found.</td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="border-b border-outline-variant/10 hover:bg-surface-container-low/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-on-surface-variant group-hover:text-primary transition-colors">
                        <Clock className="w-4 h-4" />
                        {log.time}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-on-surface">{log.user}</p>
                      <p className="text-xs text-on-surface-variant">{log.role}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-surface-container-highest text-on-surface-variant">
                        {log.dept}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-on-surface">
                      {log.action}
                    </td>
                    <td className="px-6 py-4 text-sm text-on-surface-variant">
                      {log.target}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-outline-variant/30 bg-surface-container-low/30 flex justify-between items-center text-sm text-on-surface-variant">
          <span>Showing 5 of 248 logs</span>
          <div className="flex gap-1">
            <button className="px-3 py-1 rounded-md bg-surface-container hover:bg-surface-container-high transition-colors">Prev</button>
            <button className="px-3 py-1 rounded-md bg-surface-container hover:bg-surface-container-high transition-colors">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
