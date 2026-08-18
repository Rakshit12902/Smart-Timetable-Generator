import React, { useState } from 'react';
import { Upload, X, FileSpreadsheet, Download, AlertCircle, CheckCircle2 } from 'lucide-react';
import { fetchApi, downloadSampleExcel } from '../api';
import { useAuthStore } from '../store/authStore';

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  entityName: string;
  onSuccess: () => void;
}

export default function ExcelImportModal({ isOpen, onClose, entityName, onSuccess }: ExcelImportModalProps) {
  const { contextId } = useAuthStore();
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<'replace' | 'upsert'>('upsert');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`http://localhost:8000/api/v1/admin/import_excel?mode=${mode}&target_entity=${entityName}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || 'Upload failed');
      }

      const data = await response.json();
      const entitySummary = data.summary[entityName];
      setResult(entitySummary);
      
      // Store in localStorage for dashboard indicator (scoped to active department)
      const storageKey = contextId ? `lastImportResult_${contextId}` : 'lastImportResult';
      localStorage.setItem(storageKey, JSON.stringify({
        entity: entityName,
        departmentId: contextId,
        inserted: entitySummary.inserted || 0,
        updated: entitySummary.updated || 0,
        errors: entitySummary.errors || [],
        timestamp: new Date().toISOString()
      }));
      // Clear legacy unscoped key so it never leaks
      localStorage.removeItem('lastImportResult');
      
      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setResult(null);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose}></div>
      <div className="relative bg-surface-container w-full max-w-lg rounded-2xl shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant/30">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-on-surface">Import {entityName}</h2>
          </div>
          <button onClick={handleClose} className="p-2 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {!result ? (
            <div className="space-y-6">
              <div className="flex justify-between items-center text-sm">
                <p className="text-on-surface-variant">Upload an Excel file to bulk import data.</p>
                <button 
                  type="button"
                  onClick={async (e) => {
                    e.preventDefault();
                    try {
                      await downloadSampleExcel(entityName);
                    } catch (err) {
                      console.error("Download failed:", err);
                      alert("Failed to download sample file. Please check your permissions.");
                    }
                  }} 
                  className="flex items-center gap-1 text-primary hover:underline font-medium bg-transparent border-none cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download Sample
                </button>
              </div>

              <div className="border-2 border-dashed border-outline-variant/50 rounded-xl p-8 text-center hover:border-primary/50 transition-colors bg-surface-container-lowest">
                <input
                  type="file"
                  id="excel-upload"
                  className="hidden"
                  accept=".xlsx, .xls"
                  onChange={handleFileChange}
                />
                <label htmlFor="excel-upload" className="cursor-pointer flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                    <Upload className="w-6 h-6 text-primary" />
                  </div>
                  <span className="text-sm font-medium text-on-surface mb-1">
                    {file ? file.name : 'Click to upload Excel file'}
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    {file ? `${(file.size / 1024).toFixed(2)} KB` : 'XLSX, XLS files only'}
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-on-surface mb-2">Import Mode</label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as any)}
                  className="w-full px-3 py-2 bg-surface-container-lowest border border-outline-variant/50 rounded-xl text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                >
                  <option value="upsert">Upsert (Update existing, Insert new)</option>
                  <option value="replace">Replace (Overwrite fields)</option>
                </select>
              </div>

              {error && (
                <div className="p-4 rounded-xl bg-error-container/20 border border-error/20 flex gap-3 text-sm text-error">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 text-sm font-medium text-on-surface-variant bg-surface-container-low hover:bg-surface-container-high rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={!file || loading}
                  className="px-4 py-2 text-sm font-medium text-on-primary bg-primary hover:bg-primary/90 rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {loading ? 'Uploading...' : 'Import Data'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col items-center justify-center text-center py-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                </div>
                <h3 className="text-xl font-bold text-on-surface mb-2">Import Successful</h3>
                <p className="text-sm text-on-surface-variant">The data has been successfully imported into the system.</p>
              </div>

              <div className="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/30 flex justify-around">
                <div className="text-center">
                  <p className="text-2xl font-bold text-emerald-500">{result.inserted}</p>
                  <p className="text-xs text-on-surface-variant font-medium uppercase tracking-wider">Inserted</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-500">{result.updated}</p>
                  <p className="text-xs text-on-surface-variant font-medium uppercase tracking-wider">Updated</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-rose-500">{result.errors?.length || 0}</p>
                  <p className="text-xs text-on-surface-variant font-medium uppercase tracking-wider">Errors</p>
                </div>
              </div>

              {result.errors && result.errors.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-bold text-on-surface mb-2">Errors</h4>
                  <ul className="text-sm text-rose-400 space-y-1 max-h-32 overflow-y-auto">
                    {result.errors.map((err: string, idx: number) => (
                      <li key={idx} className="bg-rose-500/10 px-2 py-1 rounded">
                        {err}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex justify-center mt-6">
                <button
                  onClick={handleClose}
                  className="px-6 py-2 text-sm font-medium text-on-surface bg-surface-container-high hover:bg-surface-container-highest rounded-xl transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
