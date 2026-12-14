import { StudyMaterial } from '../types';

export type PyqSessionType = 'January' | 'April' | 'Advanced' | 'Other';

export interface ParsedPyqMeta {
  year: number;
  session: PyqSessionType;
  sessionRank: number;
  shiftOrder: number;
}

function stripUploadIsoDate(value: string): string {
  return value.replace(/\b20\d{2}-\d{2}-\d{2}\b/g, ' ').trim();
}

export function extractPyqMeta(material: Pick<
  StudyMaterial,
  'pyqYear' | 'pyqSession' | 'pyqShiftOrder' | 'editionOrYear' | 'title' | 'examTrack'
>): ParsedPyqMeta {
  const titleText = material.title || '';
  const cleanedEdition = stripUploadIsoDate(material.editionOrYear || '');
  const primaryText = `${titleText} ${cleanedEdition}`.trim();
  const fallbackCombined = `${primaryText} ${material.editionOrYear || ''}`.trim();

  let year = typeof material.pyqYear === 'number' && material.pyqYear > 1990 ? material.pyqYear : 0;
  if (!year) {
    const titleYearMatch = titleText.match(/\b(20\d{2})\b/);
    const editionYearMatch = cleanedEdition.match(/\b(20\d{2})\b/);
    const anyYearMatch = fallbackCombined.match(/\b(20\d{2})\b/);
    const picked = titleYearMatch?.[1] || editionYearMatch?.[1] || anyYearMatch?.[1];
    if (picked) {
      year = Number(picked);
    }
  }

  let session: PyqSessionType = material.pyqSession || 'Other';
  if (session === 'Other') {
    if (/\bjan(?:uary)?\b/i.test(primaryText)) {
      session = 'January';
    } else if (/\bapr(?:il)?\b/i.test(primaryText)) {
      session = 'April';
    } else if (/\badv(?:anced)?\b/i.test(primaryText) || material.examTrack === 'JEE Advanced') {
      session = 'Advanced';
    }
  }

  const sessionRank =
    session === 'January'
      ? 1
      : session === 'April'
        ? 2
        : session === 'Advanced'
          ? 3
          : 4;

  let shiftOrder =
    typeof material.pyqShiftOrder === 'number' && Number.isFinite(material.pyqShiftOrder)
      ? material.pyqShiftOrder
      : 99;
  if (shiftOrder === 99) {
    const shiftMatch =
      primaryText.match(/\bshift\s*[-:]?\s*(\d+)\b/i) ||
      primaryText.match(/\bpaper\s*[-:]?\s*(\d+)\b/i);
    if (shiftMatch) {
      shiftOrder = Number(shiftMatch[1]);
    } else if (/\bmorning\b/i.test(primaryText)) {
      shiftOrder = 1;
    } else if (/\bevening\b/i.test(primaryText)) {
      shiftOrder = 2;
    } else if (/shifts?\s*1\s*&\s*2/i.test(primaryText)) {
      shiftOrder = 1;
    }
  }

  return {
    year,
    session,
    sessionRank,
    shiftOrder,
  };
}

export function comparePyqMaterials(a: StudyMaterial, b: StudyMaterial): number {
  const metaA = extractPyqMeta(a);
  const metaB = extractPyqMeta(b);

  if (metaA.year !== metaB.year) {
    return metaB.year - metaA.year;
  }

  if (metaA.sessionRank !== metaB.sessionRank) {
    return metaA.sessionRank - metaB.sessionRank;
  }

  if (metaA.shiftOrder !== metaB.shiftOrder) {
    return metaA.shiftOrder - metaB.shiftOrder;
  }

  return a.title.localeCompare(b.title);
}

export function sortPyqMaterials(items: StudyMaterial[]): StudyMaterial[] {
  return [...items].sort(comparePyqMaterials);
}

export function getAvailablePyqYears(items: StudyMaterial[]): number[] {
  const years = new Set<number>();
  items.forEach((item) => {
    const meta = extractPyqMeta(item);
    if (meta.year > 0) years.add(meta.year);
  });
  return Array.from(years).sort((a, b) => b - a);
}
