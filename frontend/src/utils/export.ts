import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface PDFHeaderConfig {
  institutionName: string;
  title: string;
  subtitle: string;
  department: string;
  academicSession: string;
  footerNotes: string;
  themeColor?: 'navy' | 'indigo' | 'emerald';
}

const THEME_COLORS = {
  navy: { primary: [10, 25, 47], accent: [59, 130, 246], labBg: [243, 232, 255], theoryBg: [239, 246, 255] },
  indigo: { primary: [49, 46, 129], accent: [99, 102, 241], labBg: [254, 243, 199], theoryBg: [238, 242, 255] },
  emerald: { primary: [6, 78, 59], accent: [16, 185, 129], labBg: [254, 243, 199], theoryBg: [236, 253, 245] },
};

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const times = [
  { start: '09:00', end: '10:00', type: 'class' },
  { start: '10:00', end: '11:00', type: 'class' },
  { start: '11:00', end: '11:10', type: 'break', label: '10m Break' },
  { start: '11:10', end: '12:10', type: 'class' },
  { start: '12:10', end: '13:10', type: 'class' },
  { start: '13:10', end: '14:00', type: 'break', label: 'Lunch Break' },
  { start: '14:00', end: '15:00', type: 'class' },
  { start: '15:00', end: '16:00', type: 'class' },
];

export const exportCustomPDF = (
  timetableData: any[],
  headerConfig: PDFHeaderConfig,
  viewMode: 'Section' | 'Faculty' | 'Room' | 'Overview',
  targetName: string
) => {
  const doc = new jsPDF('landscape');
  const theme = THEME_COLORS[headerConfig.themeColor || 'navy'];

  // Top Header Banner
  doc.setFillColor(theme.primary[0], theme.primary[1], theme.primary[2]);
  doc.rect(0, 0, 297, 28, 'F');

  // Institution Name & Title
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(headerConfig.institutionName || 'Smart University', 14, 12);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(headerConfig.title || 'Official Academic Class Timetable', 14, 19);

  // Right-aligned Metadata (Session / Date)
  doc.setFontSize(9);
  doc.text(`Academic Session: ${headerConfig.academicSession || '2026-2027'}`, 283, 12, { align: 'right' });
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 283, 19, { align: 'right' });

  // Subheader Bar
  doc.setTextColor(51, 65, 85);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  const viewLabel = `${viewMode} Timetable: ${targetName || 'All Overview'}`;
  doc.text(viewLabel, 14, 36);

  if (headerConfig.department) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Department: ${headerConfig.department}`, 283, 36, { align: 'right' });
  }

  // Construct Table Head & Body
  const head = [['DAYS', ...times.map(t => `${t.start} - ${t.end}`)]];
  const body: any[] = [];

  days.forEach(day => {
    const row: any[] = [day];
    times.forEach(time => {
      if (time.type === 'break') {
        row.push({ content: time.label, styles: { halign: 'center', fillColor: [241, 245, 249], textColor: [100, 116, 139] } });
      } else {
        const slotEntries = timetableData.filter(e => 
          e.day_of_week === day && e.start_time.startsWith(time.start)
        );

        if (slotEntries.length > 0) {
          const entry = slotEntries[0];
          const isLab = entry.is_lab || (entry.subject_type && entry.subject_type.toLowerCase().includes('lab')) || (entry.room_type && entry.room_type.toLowerCase().includes('lab'));
          
          let txt = `${entry.subject || entry.subject_code || 'Subject'}\nRm: ${entry.room || 'TBD'}`;
          if (viewMode !== 'Faculty' && entry.faculty) txt += `\nFac: ${entry.faculty}`;
          if (viewMode !== 'Section' && entry.section) txt += `\nSec: ${entry.section}`;

          row.push({
            content: isLab ? `[LAB 2H]\n${txt}` : txt,
            styles: {
              fillColor: isLab ? theme.labBg : theme.theoryBg,
              textColor: isLab ? [107, 33, 168] : [30, 58, 138],
              fontStyle: isLab ? 'bold' : 'normal'
            }
          });
        } else {
          row.push({ content: 'Free', styles: { halign: 'center', textColor: [148, 163, 184] } });
        }
      }
    });
    body.push(row);
  });

  autoTable(doc, {
    head,
    body,
    startY: 42,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 3, overflow: 'linebreak' },
    headStyles: { 
      fillColor: [theme.primary[0], theme.primary[1], theme.primary[2]], 
      textColor: [255, 255, 255], 
      halign: 'center', 
      fontStyle: 'bold' 
    },
    columnStyles: {
      0: { cellWidth: 22, fontStyle: 'bold', halign: 'center', fillColor: [248, 250, 252] }
    }
  });

  // Footer Disclaimer / Notes Box
  const finalY = (doc as any).lastAutoTable?.finalY || 160;
  if (headerConfig.footerNotes && finalY < 190) {
    doc.setFillColor(248, 250, 252);
    doc.rect(14, finalY + 6, 269, 14, 'F');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'italic');
    doc.text(`Note: ${headerConfig.footerNotes}`, 18, finalY + 15);
  }

  doc.save(`Timetable_${viewMode}_${targetName || 'Overview'}.pdf`);
};

export const exportMasterBatchPDF = (
  sections: any[],
  allTimetableData: any[],
  headerConfig: PDFHeaderConfig
) => {
  if (!sections || sections.length === 0) return;
  const doc = new jsPDF('landscape');
  const theme = THEME_COLORS[headerConfig.themeColor || 'navy'];

  sections.forEach((sec, idx) => {
    if (idx > 0) doc.addPage('landscape');

    // Header
    doc.setFillColor(theme.primary[0], theme.primary[1], theme.primary[2]);
    doc.rect(0, 0, 297, 28, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(headerConfig.institutionName || 'Smart University', 14, 12);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`MASTER TIMETABLE COMPILATION — Section: ${sec.name}`, 14, 19);

    doc.setFontSize(9);
    doc.text(`Academic Session: ${headerConfig.academicSession || '2026-2027'}`, 283, 12, { align: 'right' });
    doc.text(`Page ${idx + 1} of ${sections.length}`, 283, 19, { align: 'right' });

    // Table Data for this section
    const secData = allTimetableData.filter(e => e.section_id === sec.id || e.section === sec.name);
    const head = [['DAYS', ...times.map(t => `${t.start} - ${t.end}`)]];
    const body: any[] = [];

    days.forEach(day => {
      const row: any[] = [day];
      times.forEach(time => {
        if (time.type === 'break') {
          row.push({ content: time.label, styles: { halign: 'center', fillColor: [241, 245, 249], textColor: [100, 116, 139] } });
        } else {
          const slotEntries = secData.filter(e => 
            e.day_of_week === day && e.start_time.startsWith(time.start)
          );

          if (slotEntries.length > 0) {
            const entry = slotEntries[0];
            const isLab = entry.is_lab || (entry.subject_type && entry.subject_type.toLowerCase().includes('lab'));
            let txt = `${entry.subject || 'Subject'}\nRm: ${entry.room || 'TBD'}\nFac: ${entry.faculty || 'Faculty'}`;
            row.push({
              content: isLab ? `[LAB 2H]\n${txt}` : txt,
              styles: {
                fillColor: isLab ? theme.labBg : theme.theoryBg,
                textColor: isLab ? [107, 33, 168] : [30, 58, 138],
                fontStyle: isLab ? 'bold' : 'normal'
              }
            });
          } else {
            row.push({ content: 'Free', styles: { halign: 'center', textColor: [148, 163, 184] } });
          }
        }
      });
      body.push(row);
    });

    autoTable(doc, {
      head,
      body,
      startY: 34,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.5, overflow: 'linebreak' },
      headStyles: { fillColor: [theme.primary[0], theme.primary[1], theme.primary[2]], halign: 'center' },
      columnStyles: { 0: { cellWidth: 22, fontStyle: 'bold', halign: 'center', fillColor: [248, 250, 252] } }
    });
  });

  doc.save(`Master_University_Timetable_Compilation.pdf`);
};

export const exportToICalFile = (timetableEntries: any[], filename: string) => {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Smart Timetable Generator//NONSGML v2.0//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${filename}`
  ];

  const DAYS_MAP: Record<string, number> = {
    'Monday': 0, 'Tuesday': 1, 'Wednesday': 2, 'Thursday': 3, 'Friday': 4, 'Saturday': 5, 'Sunday': 6
  };

  const now = new Date();
  const currentDay = now.getDay();
  const distanceToMonday = (currentDay === 0 ? -6 : 1) - currentDay;
  const monday = new Date(now);
  monday.setDate(now.getDate() + distanceToMonday);

  timetableEntries.forEach((entry, idx) => {
    const dayOffset = DAYS_MAP[entry.day_of_week] || 0;
    const eventDate = new Date(monday);
    eventDate.setDate(monday.getDate() + dayOffset);

    const [startH, startM] = (entry.start_time || '09:00').split(':').map(Number);
    const [endH, endM] = (entry.end_time || '10:00').split(':').map(Number);

    const dtStart = new Date(eventDate.setHours(startH, startM, 0, 0));
    const dtEnd = new Date(eventDate.setHours(endH, endM, 0, 0));

    const formatDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    lines.push(
      "BEGIN:VEVENT",
      `UID:ics-event-${idx}-${dtStart.getTime()}@smarttimetable.local`,
      `DTSTAMP:${formatDate(new Date())}`,
      `DTSTART:${formatDate(dtStart)}`,
      `DTEND:${formatDate(dtEnd)}`,
      `SUMMARY:${entry.subject_code || ''} ${entry.subject || 'Class'}`,
      `DESCRIPTION:Faculty: ${entry.faculty || 'N/A'}\\nSection: ${entry.section || 'N/A'}`,
      `LOCATION:Room ${entry.room || 'TBD'}`,
      "RRULE:FREQ=WEEKLY",
      "END:VEVENT"
    );
  });

  lines.push("END:VCALENDAR");

  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
