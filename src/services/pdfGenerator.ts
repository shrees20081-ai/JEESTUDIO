import { StudyMaterial } from '../types';
import { apiUrl } from '../utils/apiUrl';

export function isSafeHttpUrl(url: string | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function deliverMaterialDownload(material: StudyMaterial): Promise<void> {
  if (material.hasAttachedPdf) {
    try {
      const resp = await fetch(apiUrl(`/api/materials/${encodeURIComponent(material.id)}/pdf`));
      if (resp.ok) {
        const blob = await resp.blob();
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = material.filename || 'jeestudio-material.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
        return;
      }
    } catch (err) {
      console.error('Could not fetch attached PDF, checking external link / fallback:', err);
    }
  }

  if (isSafeHttpUrl(material.externalUrl)) {
    const link = document.createElement('a');
    link.href = material.externalUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  await generateAndDownloadMaterialPdf(material);
}

export async function generateAndDownloadMaterialPdf(material: StudyMaterial): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const docPdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = docPdf.internal.pageSize.getWidth();
  const pageHeight = docPdf.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;

  const drawHeaderAndFooter = (pageNum: number, totalPages: number) => {
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(9);
    docPdf.setTextColor(234, 88, 12);
    docPdf.text('JEESTUDIO · JEE MAIN & ADVANCED STUDY ARCHIVE', margin, 32);

    docPdf.setFont('helvetica', 'normal');
    docPdf.setTextColor(87, 83, 78);
    docPdf.text(`${material.subject} · ${material.materialType}`, pageWidth - margin, 32, {
      align: 'right',
    });

    docPdf.setDrawColor(254, 215, 170);
    docPdf.line(margin, 42, pageWidth - margin, 42);

    docPdf.line(margin, pageHeight - 40, pageWidth - margin, pageHeight - 40);
    docPdf.setFontSize(8.5);
    docPdf.setTextColor(87, 83, 78);
    docPdf.text(`${material.title}`, margin, pageHeight - 24);
    docPdf.text(`Page ${pageNum} of ${totalPages}`, pageWidth - margin, pageHeight - 24, {
      align: 'right',
    });
  };

  const totalPages = material.previewPages.length + 1;

  // Cover / Overview Page
  drawHeaderAndFooter(1, totalPages);

  let y = 78;
  docPdf.setFont('helvetica', 'normal');
  docPdf.setFontSize(10);
  docPdf.setTextColor(194, 65, 12);
  docPdf.text(
    `${material.materialType.toUpperCase()}  |  ${material.subject.toUpperCase()}  |  ${material.examTrack.toUpperCase()}  |  ${material.editionOrYear}`,
    margin,
    y,
  );

  y += 28;
  docPdf.setFont('helvetica', 'bold');
  docPdf.setFontSize(20);
  docPdf.setTextColor(28, 25, 23);
  const titleLines = docPdf.splitTextToSize(material.title, maxWidth) as string[];
  docPdf.text(titleLines, margin, y);
  y += titleLines.length * 24 + 8;

  docPdf.setFont('helvetica', 'normal');
  docPdf.setFontSize(11);
  docPdf.setTextColor(87, 83, 78);
  docPdf.text(`Author / Source: ${material.authorOrSource}`, margin, y);
  y += 26;

  docPdf.setFontSize(11);
  docPdf.setTextColor(28, 25, 23);
  const summaryLines = docPdf.splitTextToSize(material.summary, maxWidth) as string[];
  docPdf.text(summaryLines, margin, y);
  y += summaryLines.length * 16 + 22;

  docPdf.setFont('helvetica', 'bold');
  docPdf.setFontSize(11);
  docPdf.setTextColor(234, 88, 12);
  docPdf.text('INCLUDED CHAPTERS & REVISION SCOPE', margin, y);
  y += 18;

  docPdf.setFont('helvetica', 'normal');
  docPdf.setFontSize(10.5);
  docPdf.setTextColor(28, 25, 23);
  material.topics.forEach((topic, index) => {
    if (y > pageHeight - 70) return;
    const lines = docPdf.splitTextToSize(`${index + 1}. ${topic}`, maxWidth - 10) as string[];
    docPdf.text(lines, margin + 6, y);
    y += lines.length * 15 + 4;
  });

  // Content Pages
  material.previewPages.forEach((sheet, idx) => {
    docPdf.addPage();
    drawHeaderAndFooter(idx + 2, totalPages);

    let py = 74;
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(14);
    docPdf.setTextColor(28, 25, 23);
    const headLines = docPdf.splitTextToSize(sheet.heading, maxWidth) as string[];
    docPdf.text(headLines, margin, py);
    py += headLines.length * 18 + 14;

    if (sheet.keyPoints.length > 0) {
      docPdf.setFont('helvetica', 'bold');
      docPdf.setFontSize(10);
      docPdf.setTextColor(87, 83, 78);
      docPdf.text('KEY CONCEPTS & EXAM NOTES', margin, py);
      py += 16;

      docPdf.setFont('helvetica', 'normal');
      docPdf.setFontSize(10.5);
      docPdf.setTextColor(28, 25, 23);
      sheet.keyPoints.forEach((point) => {
        if (py > pageHeight - 90) return;
        const lines = docPdf.splitTextToSize(`- ${point}`, maxWidth - 10) as string[];
        docPdf.text(lines, margin + 6, py);
        py += lines.length * 15 + 5;
      });
      py += 10;
    }

    if (sheet.formulas.length > 0) {
      docPdf.setFont('helvetica', 'bold');
      docPdf.setFontSize(10);
      docPdf.setTextColor(234, 88, 12);
      docPdf.text('CHAPTERS / FORMULAS', margin, py);
      py += 16;

      docPdf.setFont('courier', 'normal');
      docPdf.setFontSize(10);
      docPdf.setTextColor(28, 25, 23);
      sheet.formulas.forEach((formula) => {
        if (py > pageHeight - 90) return;
        const lines = docPdf.splitTextToSize(formula, maxWidth - 20) as string[];
        docPdf.setFillColor(255, 247, 237);
        docPdf.rect(margin, py - 11, maxWidth, lines.length * 14 + 8, 'F');
        docPdf.text(lines, margin + 10, py + 1);
        py += lines.length * 14 + 14;
      });
      py += 8;
    }

    if (sheet.sampleProblem && py < pageHeight - 120) {
      docPdf.setFont('helvetica', 'bold');
      docPdf.setFontSize(10);
      docPdf.setTextColor(9, 9, 11);
      docPdf.text('SOLVED PRACTICE PROBLEM', margin, py);
      py += 16;

      docPdf.setFont('helvetica', 'normal');
      docPdf.setFontSize(10);
      const qLines = docPdf.splitTextToSize(`Problem: ${sheet.sampleProblem.prompt}`, maxWidth) as string[];
      docPdf.text(qLines, margin, py);
      py += qLines.length * 14 + 10;

      docPdf.setTextColor(82, 82, 91);
      const solLines = docPdf.splitTextToSize(
        `Solution: ${sheet.sampleProblem.solution}`,
        maxWidth,
      ) as string[];
      docPdf.text(solLines, margin, py);
    }
  });

  docPdf.save(material.filename);
}
