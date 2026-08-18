import React, { useState, useEffect } from 'react';
import { Search, Filter, ShieldAlert, Download, Clock, Trash2, AlertTriangle, X } from 'lucide-react';
import { getAuditLogs, fetchApi } from '../api';

export default function AuditLogs() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [departments, setDepartments] = useState<string[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchLogsAndDepts = async () => {
    try {
      setLoading(true);
      const [logsData, deptsData] = await Promise.all([
        getAuditLogs().catch(() => []),
        fetchApi('/departments/').catch(() => [])
      ]);
      setLogs(Array.isArray(logsData) ? logsData : []);

      // Build dynamic list of active departments
      const deptSet = new Set<string>();
      if (Array.isArray(deptsData)) {
        deptsData.forEach((d: any) => {
          if (d.name) deptSet.add(d.name);
          if (d.code) deptSet.add(d.code);
        });
      }
      if (Array.isArray(logsData)) {
        logsData.forEach((l: any) => {
          if (l.dept && l.dept !== 'System') deptSet.add(l.dept);
        });
      }
      setDepartments(Array.from(deptSet).filter(Boolean));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogsAndDepts();
  }, []);

  const handleDeleteSingle = async (logId: number) => {
    try {
      await fetchApi(`/analytics/audit-logs/${logId}`, { method: 'DELETE' });
      setLogs(prev => prev.filter(l => l.id !== logId));
    } catch (err: any) {
      alert(err.message || 'Failed to delete log entry');
    }
  };

  const handleClearAll = async () => {
    try {
      setDeleting(true);
      await fetchApi('/analytics/audit-logs', { method: 'DELETE' });
      setLogs([]);
      setShowClearConfirm(false);
    } catch (err: any) {
      alert(err.message || 'Failed to clear audit logs');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCSV = () => {
    if (filteredLogs.length === 0) return;
    const headers = ["ID", "User", "Role", "Department", "Action", "Target", "Time"];
    const csvRows = [headers.join(",")];
    filteredLogs.forEach(l => {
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
    const term = searchTerm.toLowerCase();
    const matchesSearch = !searchTerm || (
      (log.user && log.user.toLowerCase().includes(term)) ||
      (log.action && log.action.toLowerCase().includes(term)) ||
      (log.dept && log.dept.toLowerCase().includes(term)) ||
      (log.target && log.target.toLowerCase().includes(term))
    );
    const matchesDept = selectedDept === 'All Departments' || 
      log.dept === selectedDept || 
      (log.dept && log.dept.toLowerCase() === selectedDept.toLowerCase());
      
    return matchesSearch && matchesDept;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-surface flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-primary" />
            System Audit Logs
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">Track and manage actions performed by administrators, faculty, and system engines.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {logs.length > 0 && (
            <button 
              onClick={() => setShowClearConfirm(true)} 
              className="flex items-center gap-2 px-4 py-2 bg-error-container/20 border border-error/30 text-error rounded-xl font-medium hover:bg-error-container/40 transition-colors text-sm shadow-sm"
            >
              <Trash2 className="w-4 h-4" /> Clear All Logs
            </button>
          )}
          <button 
            onClick={handleExportCSV} 
            disabled={filteredLogs.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-surface-container border border-outline-variant/30 text-on-surface rounded-xl font-medium hover:bg-surface-container-high transition-colors text-sm shadow-sm disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-outline" /> Export Logs
          </button>
        </div>
      </div>

      {/* Confirmation Modal for Clear All Logs */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-surface-container rounded-2xl border border-outline-variant/30 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-error">
                <AlertTriangle className="w-6 h-6" />
                <h3 className="text-lg font-bold text-on-surface">Clear Audit Logs?</h3>
              </div>
              <button onClick={() => setShowClearConfirm(false)} className="text-outline hover:text-on-surface p-1 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-on-surface-variant">
              Are you sure you want to delete all audit logs? This action will permanently remove the logged activity history and cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button 
                onClick={() => setShowClearConfirm(false)} 
                disabled={deleting}
                className="px-4 py-2 bg-surface-container-high text-on-surface rounded-xl text-sm font-semibold hover:bg-surface-container-highest transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleClearAll} 
                disabled={deleting}
                className="px-5 py-2 bg-error text-on-error rounded-xl text-sm font-bold hover:bg-error/90 transition-colors shadow-sm disabled:opacity-50"
              >
                {deleting ? 'Clearing...' : 'Yes, Clear All'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters Bar */}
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
          <div className="flex gap-2 w-full sm:w-auto items-center">
            <Filter className="w-4 h-4 text-outline" />
            <select 
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="px-3 py-2 bg-surface-container rounded-xl text-sm border border-outline-variant/30 outline-none text-on-surface font-medium cursor-pointer w-full sm:w-auto"
            >
              <option value="All Departments">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container/30 text-on-surface-variant text-xs uppercase tracking-wider border-b border-outline-variant/30">
                <th className="px-6 py-4 font-bold">Time</th>
                <th className="px-6 py-4 font-bold">User</th>
                <th className="px-6 py-4 font-bold">Context</th>
                <th className="px-6 py-4 font-bold">Action</th>
                <th className="px-6 py-4 font-bold">Target Entity</th>
                <th className="px-6 py-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-on-surface-variant">Loading logs...</td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-on-surface-variant">No matching audit logs found.</td>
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
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDeleteSingle(log.id)}
                        className="p-1.5 text-outline hover:text-error hover:bg-error-container/20 rounded-lg transition-colors"
                        title="Delete this log"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-outline-variant/30 bg-surface-container-low/30 flex justify-between items-center text-sm text-on-surface-variant">
          <span>Showing {filteredLogs.length} of {logs.length} logs</span>
        </div>
      </div>
    </div>
  );
}
