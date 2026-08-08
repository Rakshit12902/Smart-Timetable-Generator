import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const exportTimetableToPDF = (timetableData: any[], role: string, contextName: string) => {
  const doc = new jsPDF('landscape');
  
  // Title
  doc.setFontSize(18);
  doc.text(`College Timetable - ${role} View`, 14, 22);
  if (contextName) {
    doc.setFontSize(14);
    doc.text(`Name: ${contextName}`, 14, 30);
  }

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

  const head = [['DAYS', ...times.map(t => `${t.start} - ${t.end}`)]];
  const body: any[] = [];

  days.forEach(day => {
    const row: any[] = [day];
    
    times.forEach(time => {
      if (time.type === 'break') {
        row.push({ content: time.label, styles: { halign: 'center', fillColor: [240, 240, 240] } });
      } else {
        const slotEntries = timetableData.filter(e => 
          e.day_of_week === day && e.start_time.startsWith(time.start)
        );

        if (slotEntries.length > 0) {
          const cellContent = slotEntries.map(e => {
            let txt = `${e.subject} (Rm: ${e.room})`;
            if (role !== 'Faculty') txt += `\nFac: ${e.faculty}`;
            if (role !== 'Student') txt += `\nSec: ${e.section}`;
            return txt;
          }).join('\n\n');
          row.push(cellContent);
        } else {
          row.push('Empty');
        }
      }
    });
    body.push(row);
  });

  autoTable(doc, {
    head,
    body,
    startY: 40,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [63, 81, 181], halign: 'center' },
    columnStyles: {
      0: { cellWidth: 20, fontStyle: 'bold', halign: 'center' }
    }
  });

  doc.save(`Timetable_${role}_${contextName || 'Overview'}.pdf`);
};
