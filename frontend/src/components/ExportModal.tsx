import { useState } from 'react';
import { X, Download, Calendar, Copy, Check, FileText, Sliders } from 'lucide-react';
import { exportCustomPDF, exportMasterBatchPDF, exportToICalFile, type PDFHeaderConfig } from '../utils/export';
import SearchableSelect from './SearchableSelect';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  sections: any[];
  facultyList: any[];
  roomsList: any[];
  timetableData: any[];
  programs?: any[];
  semesters?: any[];
}

export default function ExportModal({
  isOpen,
  onClose,
  sections,
  facultyList,
  roomsList,
  timetableData,
  programs = [],
  semesters = []
}: ExportModalProps) {
  const [activeTab, setActiveTab] = useState<'Section' | 'Faculty' | 'Room' | 'Master'>('Section');
  const [selectedId, setSelectedId] = useState<string>('');
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Admin Customization Form State
  const [headerConfig, setHeaderConfig] = useState<PDFHeaderConfig>({
    institutionName: localStorage.getItem('pdf_inst_name') || 'Smart University',
    title: localStorage.getItem('pdf_title') || 'Official Class Timetable',
    subtitle: localStorage.getItem('pdf_subtitle') || 'Academic Session 2026 - 2027',
    department: localStorage.getItem('pdf_dept') || 'School of Engineering & Technology',
    academicSession: '2026-2027',
    footerNotes: localStorage.getItem('pdf_footer') || 'Approved by Academic Affairs Controller. Timetable is subject to official changes.',
    themeColor: (localStorage.getItem('pdf_theme') as any) || 'navy'
  });

  if (!isOpen) return null;

  const saveConfigToStorage = (newConfig: PDFHeaderConfig) => {
    setHeaderConfig(newConfig);
    localStorage.setItem('pdf_inst_name', newConfig.institutionName);
    localStorage.setItem('pdf_title', newConfig.title);
    localStorage.setItem('pdf_subtitle', newConfig.subtitle);
    localStorage.setItem('pdf_dept', newConfig.department);
    localStorage.setItem('pdf_footer', newConfig.footerNotes);
    localStorage.setItem('pdf_theme', newConfig.themeColor || 'navy');
  };

  const getFilteredData = () => {
    if (activeTab === 'Master') return timetableData;
    if (!selectedId) return [];

    return timetableData.filter(e => {
      if (activeTab === 'Section') return e.section_id === selectedId;
      if (activeTab === 'Faculty') return e.faculty_id === selectedId;
      if (activeTab === 'Room') return e.room_id === selectedId;
      return true;
    });
  };

  const getTargetName = () => {
    if (activeTab === 'Section') {
      const s = sections.find(x => x.id === selectedId);
      return s ? s.name : 'Section';
    }
    if (activeTab === 'Faculty') {
      const f = facultyList.find(x => x.id === selectedId);
      return f ? `${f.first_name} ${f.last_name}` : 'Faculty';
    }
    if (activeTab === 'Room') {
      const r = roomsList.find(x => x.id === selectedId);
      return r ? r.room_number : 'Room';
    }
    return 'All Overview';
  };

  const handleDownloadPDF = () => {
    if (activeTab === 'Master') {
      const enrichedSections = [...sections]
        .filter(sec => {
          // Check if it matches selected program and semester
          if (selectedSemesterId && sec.semester_id !== selectedSemesterId) return false;
          if (selectedProgramId) {
            const sem = semesters.find(s => s.id === sec.semester_id);
            if (!sem || sem.program_id !== selectedProgramId) return false;
          }
          // Only include if it has timetable data
          return timetableData.some(e => e.section_id === sec.id);
        })
        .map(sec => {
          const sem = semesters.find(s => s.id === sec.semester_id);
          return {
            ...sec,
            displayName: sem ? `${sec.name} (Semester ${sem.semester_number})` : sec.name,
            semester_number: sem ? sem.semester_number : 999
          };
        }).sort((a, b) => {
          if (a.semester_number !== b.semester_number) return a.semester_number - b.semester_number;
          return a.name.localeCompare(b.name);
        });
      exportMasterBatchPDF(enrichedSections, timetableData, headerConfig);
    } else {
      const data = getFilteredData();
      exportCustomPDF(data, headerConfig, activeTab, getTargetName());
    }
  };

  const handleDownloadICal = () => {
    const data = getFilteredData();
    exportToICalFile(data, `Timetable_${activeTab}_${getTargetName()}`);
  };

  const handleCopyFeedUrl = () => {
    const baseUrl = window.location.origin;
    let feedPath = '';
    if (activeTab === 'Faculty' && selectedId) {
      feedPath = `${baseUrl}/api/v1/timetable/ical/faculty/${selectedId}`;
    } else if (activeTab === 'Section' && selectedId) {
      feedPath = `${baseUrl}/api/v1/timetable/ical/section/${selectedId}`;
    } else {
      feedPath = `${baseUrl}/api/v1/timetable/ical/section/${sections[0]?.id || ''}`;
    }
    navigator.clipboard.writeText(feedPath);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
      <div className="bg-gradient-to-br from-surface-container to-surface-container-lowest rounded-[2rem] shadow-2xl border border-outline-variant/20 w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-5 bg-[#0a192f] text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary-light">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Print-Ready PDF & Calendar Export</h2>
              <p className="text-xs text-gray-300">Customize headers & download high-resolution PDFs or iCal feeds</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Target View Selector */}
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-outline mb-2">Export Scope / View</label>
            <div className="grid grid-cols-4 gap-2 bg-surface-container-lowest p-1.5 rounded-xl border border-outline-variant/15">
              {(['Section', 'Faculty', 'Room', 'Master'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => {
                    setActiveTab(tab);
                    setSelectedId('');
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                    activeTab === tab
                      ? 'bg-primary text-white shadow-none'
                      : 'text-on-surface-variant hover:bg-gradient-to-br from-surface-container to-surface-container-lowest hover:text-on-surface'
                  }`}
                >
                  {tab === 'Master' ? 'Master Batch PDF' : `${tab} View`}
                </button>
              ))}
            </div>
          </div>

          {/* Filtering & Target Selection */}
          {(activeTab === 'Section' || activeTab === 'Master') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-outline mb-1.5">
                  Filter by Program
                </label>
                <SearchableSelect
                  value={selectedProgramId}
                  onChange={(val) => {
                    setSelectedProgramId(val);
                    setSelectedSemesterId('');
                    setSelectedId('');
                  }}
                  options={[
                    { value: '', label: 'All Programs' },
                    ...programs.map(p => ({ value: p.id, label: p.name }))
                  ]}
                  placeholder="Filter by Program..."
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-outline mb-1.5">
                  Filter by Semester
                </label>
                <SearchableSelect
                  value={selectedSemesterId}
                  onChange={(val) => {
                    setSelectedSemesterId(val);
                    setSelectedId('');
                  }}
                  disabled={!selectedProgramId}
                  options={[
                    { value: '', label: 'All Semesters' },
                    ...semesters.filter(s => s.program_id === selectedProgramId).map(s => ({ value: s.id, label: `Sem ${s.semester_number}` }))
                  ]}
                  placeholder="Filter by Semester..."
                />
              </div>
            </div>
          )}

          {activeTab !== 'Master' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-outline mb-1.5">
                  Select Specific {activeTab}
                </label>
                <SearchableSelect
                  value={selectedId}
                  onChange={(val) => setSelectedId(val)}
                  options={[
                    { value: '', label: `All ${activeTab}s` },
                    ...(activeTab === 'Section' ? sections.filter(s => !selectedSemesterId || s.semester_id === selectedSemesterId).map(s => ({ value: s.id, label: `${s.name} (Students: ${s.student_strength})` })) : []),
                    ...(activeTab === 'Faculty' ? facultyList.map(f => ({ value: f.id, label: `${f.first_name} ${f.last_name} (${f.designation || 'Faculty'})` })) : []),
                    ...(activeTab === 'Room' ? roomsList.map(r => ({ value: r.id, label: `Room ${r.room_number} (${r.type})` })) : [])
                  ]}
                  placeholder={`Search or select ${activeTab}...`}
                />
              </div>
            </div>
          )}

          {/* Admin Customization Panel */}
          <div className="bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant/20 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-on-surface pb-2 border-b border-outline-variant/10">
              <Sliders className="w-4 h-4 text-primary" /> Admin PDF Header & Document Settings
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Institution Name</label>
                <input
                  type="text"
                  value={headerConfig.institutionName}
                  onChange={(e) => saveConfigToStorage({ ...headerConfig, institutionName: e.target.value })}
                  placeholder="e.g. National Institute of Technology"
                  className="w-full px-3 py-2 bg-gradient-to-br from-surface-container to-surface-container-lowest border border-outline-variant/20 rounded-lg text-xs font-medium focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Document Header Title</label>
                <input
                  type="text"
                  value={headerConfig.title}
                  onChange={(e) => saveConfigToStorage({ ...headerConfig, title: e.target.value })}
                  placeholder="e.g. Official Class Timetable"
                  className="w-full px-3 py-2 bg-gradient-to-br from-surface-container to-surface-container-lowest border border-outline-variant/20 rounded-lg text-xs font-medium focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Department / Campus Label</label>
                <input
                  type="text"
                  value={headerConfig.department}
                  onChange={(e) => saveConfigToStorage({ ...headerConfig, department: e.target.value })}
                  placeholder="e.g. School of Engineering & Technology"
                  className="w-full px-3 py-2 bg-gradient-to-br from-surface-container to-surface-container-lowest border border-outline-variant/20 rounded-lg text-xs font-medium focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">PDF Header Theme Color</label>
                <select
                  value={headerConfig.themeColor || 'navy'}
                  onChange={(e) => saveConfigToStorage({ ...headerConfig, themeColor: e.target.value as any })}
                  className="w-full px-3 py-2 bg-gradient-to-br from-surface-container to-surface-container-lowest border border-outline-variant/20 rounded-lg text-xs font-medium focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  <option value="navy">Navy Executive (Classic)</option>
                  <option value="indigo">Indigo Modern</option>
                  <option value="emerald">Emerald Forest</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-700 uppercase mb-1">Custom Footer Disclaimer / Notes</label>
              <textarea
                rows={2}
                value={headerConfig.footerNotes}
                onChange={(e) => saveConfigToStorage({ ...headerConfig, footerNotes: e.target.value })}
                placeholder="e.g. Approved by Academic Affairs Controller. Timetable is subject to minor changes."
                className="w-full px-3 py-2 bg-gradient-to-br from-surface-container to-surface-container-lowest border border-outline-variant/20 rounded-lg text-xs font-medium focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Modal Footer / Actions */}
        <div className="px-6 py-4 bg-surface-container-lowest border-t border-outline-variant/15 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            onClick={handleCopyFeedUrl}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-surface-container to-surface-container-lowest border border-outline-variant/20 rounded-xl text-xs font-bold text-gray-700 hover:bg-gradient-to-br from-surface-container to-surface-container-lowest transition-all shadow-none"
          >
            {copiedUrl ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-on-surface-variant" />}
            {copiedUrl ? 'Copied iCal Feed URL!' : 'Copy iCal Subscription Feed'}
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadICal}
              className="flex items-center gap-2 px-4 py-2.5 bg-secondary/10 text-secondary hover:bg-secondary/20 rounded-xl text-xs font-bold transition-all"
            >
              <Calendar className="w-4 h-4" /> Download .ics File
            </button>

            <button
              onClick={handleDownloadPDF}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white hover:bg-primary-dark rounded-xl text-xs font-bold transition-all shadow-none"
            >
              <Download className="w-4 h-4" /> Download Print PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
