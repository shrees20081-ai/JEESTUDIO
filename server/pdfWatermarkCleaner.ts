import zlib from 'node:zlib';
import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFRef,
  PDFStream,
  PDFString,
  PDFHexString,
} from 'pdf-lib';

export interface WatermarkRemovalStats {
  pagesProcessed: number;
  annotationsRemoved: number;
  ocgLayersDisabled: number;
  xobjectsStripped: number;
  streamBlocksRemoved: number;
  summary: string;
}

export interface CleanPdfResult {
  cleanedBuffer: Buffer;
  stats: WatermarkRemovalStats;
}

const DEFAULT_WATERMARK_KEYWORDS = [
  'watermark',
  'confidential',
  'do not distribute',
  'sample copy',
  'demo copy',
  'draft only',
  't.me/',
  'telegram.me/',
  'downloaded from',
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function parsePageRangeSelection(rawRange: string, totalPages: number): Set<number> {
  const all = new Set<number>();
  for (let i = 0; i < totalPages; i++) all.add(i);
  const trimmed = rawRange.trim().toLowerCase();
  if (!trimmed || trimmed === 'all') return all;

  const selected = new Set<number>();
  for (const part of trimmed.split(',')) {
    const seg = part.trim();
    if (!seg) continue;
    const rangeMatch = seg.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Math.max(1, Number(rangeMatch[1]));
      const end = Math.min(totalPages, Number(rangeMatch[2]));
      for (let p = start; p <= end; p++) selected.add(p - 1);
      continue;
    }
    const single = Number(seg);
    if (Number.isInteger(single) && single >= 1 && single <= totalPages) {
      selected.add(single - 1);
    }
  }
  return selected.size > 0 ? selected : all;
}

function decodeHexBytesToText(hexRaw: string): string {
  const cleanHex = hexRaw.replace(/\s+/g, '');
  if (!cleanHex || cleanHex.length < 2) return '';
  const padded = cleanHex.length % 2 === 1 ? `${cleanHex}0` : cleanHex;
  const buf = Buffer.from(padded, 'hex');
  // Handle UTF-16BE BOM or 16-bit ASCII-like glyph spacing (00 XX) if detected
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    let out = '';
    for (let i = 2; i + 1 < buf.length; i += 2) {
      out += String.fromCharCode((buf[i] << 8) | buf[i + 1]);
    }
    return out;
  }
  if (buf.length >= 4 && buf.length % 2 === 0 && buf[0] === 0x00 && buf[2] === 0x00) {
    let out = '';
    for (let i = 0; i + 1 < buf.length; i += 2) {
      const code = (buf[i] << 8) | buf[i + 1];
      if (code >= 32 && code <= 126) out += String.fromCharCode(code);
    }
    if (out.trim()) return out;
  }
  return buf.toString('latin1').replace(/[\x00-\x08\x0b-\x1f]/g, ' ');
}

function decodePdfStringLiterals(streamSegment: string): string {
  const pieces: string[] = [];
  let i = 0;
  while (i < streamSegment.length) {
    const ch = streamSegment[i];
    if (ch === '(') {
      let depth = 1;
      i++;
      let current = '';
      while (i < streamSegment.length && depth > 0) {
        const cur = streamSegment[i];
        if (cur === '\\' && i + 1 < streamSegment.length) {
          const next = streamSegment[i + 1];
          if (next === 'n') current += '\n';
          else if (next === 'r' || next === 't') current += ' ';
          else current += next;
          i += 2;
          continue;
        }
        if (cur === '(') depth++;
        else if (cur === ')') {
          depth--;
          if (depth === 0) {
            i++;
            break;
          }
        }
        current += cur;
        i++;
      }
      if (current) pieces.push(current);
      continue;
    }

    // Handle <hex> PDF string literals while skipping << dictionary delimiters >>
    if (ch === '<') {
      if (streamSegment[i + 1] === '<') {
        i += 2;
        continue;
      }
      const endIdx = streamSegment.indexOf('>', i + 1);
      if (endIdx > i) {
        const inner = streamSegment.slice(i + 1, endIdx);
        if (/^[0-9a-fA-F\s]+$/.test(inner)) {
          const decoded = decodeHexBytesToText(inner);
          if (decoded.trim()) pieces.push(decoded);
        }
        i = endIdx + 1;
        continue;
      }
    }

    i++;
  }
  return pieces.join('').replace(/\s+/g, ' ').trim();
}

function hasDiagonalRotationMatrix(block: string): boolean {
  const matrixRegex =
    /(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(?:Tm|cm)\b/g;
  let match: RegExpExecArray | null;
  while ((match = matrixRegex.exec(block)) !== null) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    const c = Number(match[3]);
    const d = Number(match[4]);
    if (
      Number.isFinite(a) &&
      Number.isFinite(b) &&
      Number.isFinite(c) &&
      Number.isFinite(d) &&
      Math.abs(b) > 0.08 &&
      Math.abs(c) > 0.08
    ) {
      return true;
    }
  }
  return false;
}

function hasLightGrayColor(block: string): boolean {
  const rgbRegex = /(0?\.\d+|1(?:\.0+)?)\s+(0?\.\d+|1(?:\.0+)?)\s+(0?\.\d+|1(?:\.0+)?)\s+(?:rg|RG)\b/g;
  let match: RegExpExecArray | null;
  while ((match = rgbRegex.exec(block)) !== null) {
    const r = Number(match[1]);
    const g = Number(match[2]);
    const b = Number(match[3]);
    if (r >= 0.7 && g >= 0.7 && b >= 0.7) {
      return true;
    }
  }
  const grayRegex = /(0?\.\d+|1(?:\.0+)?)\s+(?:g|G)\b/g;
  while ((match = grayRegex.exec(block)) !== null) {
    const val = Number(match[1]);
    if (val >= 0.7) return true;
  }
  return false;
}

function matchesTerms(text: string, terms: string[]): boolean {
  if (!text) return false;
  const lower = text.toLowerCase();
  return terms.some((term) => term.length >= 3 && lower.includes(term.toLowerCase()));
}

export interface StreamCleanOptions {
  lowOpacityGsNames: Set<string>;
  watermarkXObjectNames: Set<string>;
  watermarkOcgProps: Set<string>;
  targetTerms: string[];
}

function replaceBtEtBlocks(
  streamText: string,
  replacer: (block: string, precedingWindow: string) => string,
): string {
  let out = '';
  let cursor = 0;
  const len = streamText.length;

  const isDelimBeforeBt = (idx: number): boolean => {
    if (idx === 0) return true;
    const prev = streamText[idx - 1];
    return /[\s\[\]\(\)<>/{}qQ]/.test(prev) || prev === '*';
  };

  const isDelimAfterBt = (idx: number): boolean => {
    if (idx + 2 >= len) return true;
    const next = streamText[idx + 2];
    return /[\s/<(\[0-9.-]/.test(next);
  };

  const isDelimBeforeEt = (idx: number): boolean => {
    if (idx === 0) return true;
    const prev = streamText[idx - 1];
    return /[\s\]\)>*0-9a-zA-Z]/.test(prev);
  };

  const isDelimAfterEt = (idx: number): boolean => {
    if (idx + 2 >= len) return true;
    const next = streamText[idx + 2];
    return /[\sQ/</\[]/.test(next) || next === 'B';
  };

  let i = 0;
  while (i < len) {
    // Skip literal strings outside BT..ET
    if (streamText[i] === '(') {
      let depth = 1;
      i++;
      while (i < len && depth > 0) {
        if (streamText[i] === '\\') {
          i += 2;
          continue;
        }
        if (streamText[i] === '(') depth++;
        else if (streamText[i] === ')') depth--;
        i++;
      }
      continue;
    }

    if (
      streamText[i] === 'B' &&
      streamText[i + 1] === 'T' &&
      isDelimBeforeBt(i) &&
      isDelimAfterBt(i)
    ) {
      const btStart = i;
      let j = i + 2;
      let etEnd = -1;
      while (j < len) {
        if (streamText[j] === '(') {
          let depth = 1;
          j++;
          while (j < len && depth > 0) {
            if (streamText[j] === '\\') {
              j += 2;
              continue;
            }
            if (streamText[j] === '(') depth++;
            else if (streamText[j] === ')') depth--;
            j++;
          }
          continue;
        }
        if (
          streamText[j] === 'E' &&
          streamText[j + 1] === 'T' &&
          isDelimBeforeEt(j) &&
          isDelimAfterEt(j)
        ) {
          etEnd = j + 2;
          break;
        }
        j++;
      }

      if (etEnd > btStart) {
        out += streamText.slice(cursor, btStart);
        const block = streamText.slice(btStart, etEnd);
        const precedingWindow = streamText.slice(Math.max(0, btStart - 220), btStart);
        out += replacer(block, precedingWindow);
        cursor = etEnd;
        i = etEnd;
        continue;
      }
    }

    i++;
  }

  out += streamText.slice(cursor);
  return out;
}

export function cleanPdfContentStream(
  rawContent: string,
  options: StreamCleanOptions,
): { cleaned: string; removedCount: number } {
  let content = rawContent;
  let removedCount = 0;

  // 1. Strip marked-content watermark/artifact blocks (/Watermark, /Background, or flagged /OC)
  const bdcEmcRegex = /\/([A-Za-z0-9_.-]+)(?:\s+<<[\s\S]*?>>|\s+\/[A-Za-z0-9_.-]+)?\s+BDC\b[\s\S]*?\bEMC\b/g;
  content = content.replace(bdcEmcRegex, (fullMatch, tagName: string) => {
    const lowerHeader = fullMatch.slice(0, 160).toLowerCase();
    const isTaggedWatermark =
      tagName === 'Watermark' ||
      tagName === 'Background' ||
      lowerHeader.includes('/subtype /watermark') ||
      lowerHeader.includes('/subtype/watermark') ||
      options.watermarkOcgProps.has(tagName);
    if (isTaggedWatermark) {
      removedCount++;
      return '';
    }
    return fullMatch;
  });

  // 2. Strip flagged Form/Image XObject /Name Do invocations
  for (const xName of options.watermarkXObjectNames) {
    const xObjRegex = new RegExp(`\\/${escapeRegExp(xName)}\\s+Do\\b`, 'g');
    content = content.replace(xObjRegex, () => {
      removedCount++;
      return '';
    });
  }

  // 3. Strip watermark BT ... ET text blocks (target terms, watermark keywords, low-opacity diagonal/light-gray text)
  content = replaceBtEtBlocks(content, (block, precedingContext) => {
    const text = decodePdfStringLiterals(block);
    const combinedCheckWindow = `${precedingContext}\n${block}`;

    const hitsTarget = matchesTerms(text, options.targetTerms);
    const isDiagonal = hasDiagonalRotationMatrix(combinedCheckWindow);
    const isLight = hasLightGrayColor(combinedCheckWindow);

    let usesLowOpacityGs = false;
    for (const gsName of options.lowOpacityGsNames) {
      if (new RegExp(`\\/${escapeRegExp(gsName)}\\s+gs\\b`).test(combinedCheckWindow)) {
        usesLowOpacityGs = true;
        break;
      }
    }

    const isLargeFont = /\/\S+\s+(?:[2-9]\d|\d{3,})(?:\.\d+)?\s+Tf\b/.test(block);

    if (
      hitsTarget ||
      (isDiagonal && (isLight || usesLowOpacityGs || isLargeFont)) ||
      (usesLowOpacityGs && isLargeFont && text.length > 0 && text.length < 140)
    ) {
      removedCount++;
      return '';
    }
    return block;
  });

  // 4. Clean empty save/restore state wrappers left over from Do/BT removal
  content = content.replace(/\bq\s*(?:(?:[\d.-]+\s+){6}cm\s*)?Q\b/g, '');

  return { cleaned: content, removedCount };
}

function decodeStreamBytes(stream: PDFStream): Buffer | null {
  try {
    if (stream instanceof PDFRawStream) {
      const decoded = decodePDFRawStream(stream);
      return Buffer.from(decoded.decode());
    }
    const raw = stream.getContents();
    return Buffer.from(raw);
  } catch {
    try {
      const raw = (stream as unknown as { contents?: Uint8Array }).contents;
      if (!raw) return null;
      try {
        return zlib.inflateSync(Buffer.from(raw));
      } catch {
        return Buffer.from(raw);
      }
    } catch {
      return null;
    }
  }
}

function replaceStreamWithCleanedText(
  pdfDoc: PDFDocument,
  streamRef: PDFRef,
  cleanedText: string,
): void {
  const compressed = zlib.deflateSync(Buffer.from(cleanedText, 'latin1'));
  const dict = pdfDoc.context.obj({
    Length: compressed.length,
    Filter: PDFName.of('FlateDecode'),
  });
  const newStream = PDFRawStream.of(dict, compressed);
  pdfDoc.context.assign(streamRef, newStream);
}

function getDictString(dict: PDFDict, key: string): string {
  const val = dict.get(PDFName.of(key));
  if (val instanceof PDFString || val instanceof PDFHexString) {
    return val.decodeText();
  }
  return '';
}

export async function removePdfWatermarksProgrammatically(params: {
  pdfBuffer: Buffer;
  targetTerms?: string[];
  pageRange?: string;
}): Promise<CleanPdfResult> {
  const { pdfBuffer, targetTerms = [], pageRange = '' } = params;
  const pdfDoc = await PDFDocument.load(pdfBuffer, {
    ignoreEncryption: true,
    updateMetadata: false,
  });

  const combinedTerms = Array.from(
    new Set(
      [...DEFAULT_WATERMARK_KEYWORDS, ...targetTerms.map((t) => t.trim()).filter((t) => t.length >= 3)],
    ),
  );

  const pages = pdfDoc.getPages();
  const selectedPages = parsePageRangeSelection(pageRange, pages.length);

  let annotationsRemoved = 0;
  let ocgLayersDisabled = 0;
  let xobjectsStripped = 0;
  let streamBlocksRemoved = 0;

  // Pass 1: Detect & disable watermark Optional Content Groups (OCGs)
  const watermarkOcgRefs = new Set<string>();
  const ocProps = pdfDoc.catalog.lookupMaybe(PDFName.of('OCProperties'), PDFDict);
  if (ocProps) {
    const ocgsArray = ocProps.lookupMaybe(PDFName.of('OCGs'), PDFArray);
    const defaultConfig = ocProps.lookupMaybe(PDFName.of('D'), PDFDict);
    const onArray = defaultConfig?.lookupMaybe(PDFName.of('ON'), PDFArray);
    const offArray = defaultConfig?.lookupMaybe(PDFName.of('OFF'), PDFArray);

    if (ocgsArray) {
      for (let i = 0; i < ocgsArray.size(); i++) {
        const ref = ocgsArray.get(i);
        const layerDict = pdfDoc.context.lookupMaybe(ref, PDFDict);
        if (!layerDict) continue;
        const name = getDictString(layerDict, 'Name').toLowerCase();
        const isWatermarkLayer =
          name.includes('watermark') ||
          name.includes('stamp') ||
          name.includes('draft') ||
          name.includes('confidential') ||
          name.includes('background') ||
          name.includes('sample') ||
          combinedTerms.some((t) => name.includes(t.toLowerCase()));

        if (isWatermarkLayer && ref instanceof PDFRef) {
          watermarkOcgRefs.add(ref.toString());
          ocgLayersDisabled++;
          if (onArray) {
            for (let j = onArray.size() - 1; j >= 0; j--) {
              if (onArray.get(j).toString() === ref.toString()) {
                onArray.remove(j);
              }
            }
          }
          if (offArray) {
            offArray.push(ref);
          } else if (defaultConfig) {
            defaultConfig.set(PDFName.of('OFF'), pdfDoc.context.obj([ref]));
          }
        }
      }
    }
  }

  // Pass 2: Pre-scan Form XObjects across pages to catch repeating/rotated/low-opacity watermark forms
  const xObjPageCount = new Map<string, number>();
  const xObjRefs = new Map<string, PDFRef>();
  for (let pIdx = 0; pIdx < pages.length; pIdx++) {
    const resources = pages[pIdx].node.Resources();
    const xObjectDict = resources?.lookupMaybe(PDFName.of('XObject'), PDFDict);
    if (!xObjectDict) continue;
    const seenOnPage = new Set<string>();
    for (const [, val] of xObjectDict.entries()) {
      if (val instanceof PDFRef) {
        const refKey = val.toString();
        xObjRefs.set(refKey, val);
        if (!seenOnPage.has(refKey)) {
          seenOnPage.add(refKey);
          xObjPageCount.set(refKey, (xObjPageCount.get(refKey) || 0) + 1);
        }
      }
    }
  }

  const flaggedXObjRefs = new Set<string>();
  for (const [refKey, ref] of xObjRefs.entries()) {
    const obj = pdfDoc.context.lookup(ref);
    if (!(obj instanceof PDFRawStream || obj instanceof PDFStream)) continue;
    const dict = obj.dict;
    const subtype = dict.get(PDFName.of('Subtype'))?.toString();
    const ocRef = dict.get(PDFName.of('OC'));
    if (ocRef instanceof PDFRef && watermarkOcgRefs.has(ocRef.toString())) {
      flaggedXObjRefs.add(refKey);
      continue;
    }

    const pieceInfo = dict.lookupMaybe(PDFName.of('PieceInfo'), PDFDict);
    const hasAcrobatWatermarkMeta =
      Boolean(pieceInfo?.get(PDFName.of('ADBE_CompoundType'))) &&
      pieceInfo?.lookupMaybe(PDFName.of('ADBE_CompoundType'), PDFDict)?.toString().includes('Watermark');

    if (hasAcrobatWatermarkMeta) {
      flaggedXObjRefs.add(refKey);
      continue;
    }

    if (subtype === '/Form') {
      const decoded = decodeStreamBytes(obj);
      if (!decoded) continue;
      const formText = decoded.toString('latin1');
      const extractedText = decodePdfStringLiterals(formText);
      const count = xObjPageCount.get(refKey) || 1;
      const repeatsAcrossPages = pages.length >= 3 && count >= Math.ceil(pages.length * 0.6);

      const xObjRes = dict.lookupMaybe(PDFName.of('Resources'), PDFDict);
      const extGs = xObjRes?.lookupMaybe(PDFName.of('ExtGState'), PDFDict);
      let hasTransparentGs = false;
      if (extGs) {
        for (const [, gsVal] of extGs.entries()) {
          const gsDict = pdfDoc.context.lookupMaybe(gsVal, PDFDict);
          if (!gsDict) continue;
          const ca = Number(gsDict.get(PDFName.of('ca'))?.toString());
          const CA = Number(gsDict.get(PDFName.of('CA'))?.toString());
          if ((Number.isFinite(ca) && ca < 0.72) || (Number.isFinite(CA) && CA < 0.72)) {
            hasTransparentGs = true;
          }
        }
      }

      if (
        matchesTerms(extractedText, combinedTerms) ||
        (repeatsAcrossPages &&
          (hasTransparentGs ||
            hasDiagonalRotationMatrix(formText) ||
            (hasLightGrayColor(formText) && extractedText.length > 0 && extractedText.length < 180)))
      ) {
        flaggedXObjRefs.add(refKey);
      }
    }
  }

  for (const refKey of flaggedXObjRefs) {
    const ref = xObjRefs.get(refKey);
    if (ref) {
      replaceStreamWithCleanedText(pdfDoc, ref, '');
      xobjectsStripped++;
    }
  }

  // Pass 3 & 4: Clean each selected page's annotations & content streams
  for (let pIdx = 0; pIdx < pages.length; pIdx++) {
    if (!selectedPages.has(pIdx)) continue;
    const page = pages[pIdx];

    // Strip watermark/stamp annotations
    const annots = page.node.Annots();
    if (annots) {
      for (let i = annots.size() - 1; i >= 0; i--) {
        const annotDict = pdfDoc.context.lookupMaybe(annots.get(i), PDFDict);
        if (!annotDict) continue;
        const subtype = annotDict.get(PDFName.of('Subtype'))?.toString() || '';
        const contentsText = getDictString(annotDict, 'Contents');
        const actionDict = annotDict.lookupMaybe(PDFName.of('A'), PDFDict);
        const uri = actionDict ? getDictString(actionDict, 'URI') : '';

        const isWatermarkAnnot =
          subtype === '/Watermark' ||
          subtype === '/Stamp' ||
          matchesTerms(contentsText, combinedTerms) ||
          matchesTerms(uri, combinedTerms);

        if (isWatermarkAnnot) {
          annots.remove(i);
          annotationsRemoved++;
        }
      }
    }

    // Collect low-opacity ExtGState names, watermark XObject names, and watermark OCG property names on this page
    const resources = page.node.Resources();
    const lowOpacityGsNames = new Set<string>();
    const watermarkXObjectNames = new Set<string>();
    const watermarkOcgProps = new Set<string>();

    const extGsDict = resources?.lookupMaybe(PDFName.of('ExtGState'), PDFDict);
    if (extGsDict) {
      for (const [key, val] of extGsDict.entries()) {
        const gsDict = pdfDoc.context.lookupMaybe(val, PDFDict);
        if (!gsDict) continue;
        const ca = Number(gsDict.get(PDFName.of('ca'))?.toString());
        const CA = Number(gsDict.get(PDFName.of('CA'))?.toString());
        if ((Number.isFinite(ca) && ca < 0.72) || (Number.isFinite(CA) && CA < 0.72)) {
          lowOpacityGsNames.add(key.decodeText());
        }
      }
    }

    const xObjDict = resources?.lookupMaybe(PDFName.of('XObject'), PDFDict);
    if (xObjDict) {
      for (const [key, val] of xObjDict.entries()) {
        const nameStr = key.decodeText();
        const lowerName = nameStr.toLowerCase();
        if (
          (val instanceof PDFRef && flaggedXObjRefs.has(val.toString())) ||
          lowerName.includes('watermark') ||
          lowerName.includes('stamp') ||
          lowerName.includes('bgwm')
        ) {
          watermarkXObjectNames.add(nameStr);
        }
      }
    }

    const propsDict = resources?.lookupMaybe(PDFName.of('Properties'), PDFDict);
    if (propsDict) {
      for (const [key, val] of propsDict.entries()) {
        if (val instanceof PDFRef && watermarkOcgRefs.has(val.toString())) {
          watermarkOcgProps.add(key.decodeText());
        }
      }
    }

    const contentRefs = getPageContentStreamRefs(pdfDoc, page);
    for (const ref of contentRefs) {
      const streamObj = pdfDoc.context.lookup(ref);
      if (!(streamObj instanceof PDFRawStream || streamObj instanceof PDFStream)) continue;
      const decoded = decodeStreamBytes(streamObj);
      if (!decoded) continue;

      const textStream = decoded.toString('latin1');
      const { cleaned, removedCount } = cleanPdfContentStream(textStream, {
        lowOpacityGsNames,
        watermarkXObjectNames,
        watermarkOcgProps,
        targetTerms: combinedTerms,
      });

      if (removedCount > 0) {
        streamBlocksRemoved += removedCount;
        replaceStreamWithCleanedText(pdfDoc, ref, cleaned);
      }
    }
  }

  const savedBytes = await pdfDoc.save({ useObjectStreams: true });
  const cleanedBuffer = Buffer.from(savedBytes);

  const summaryParts: string[] = [];
  if (annotationsRemoved > 0) summaryParts.push(`${annotationsRemoved} stamp/watermark annotation(s)`);
  if (ocgLayersDisabled > 0) summaryParts.push(`${ocgLayersDisabled} watermark layer(s)`);
  if (xobjectsStripped > 0) summaryParts.push(`${xobjectsStripped} overlay XObject(s)`);
  if (streamBlocksRemoved > 0) summaryParts.push(`${streamBlocksRemoved} inline watermark block(s)`);

  const summary =
    summaryParts.length > 0
      ? `Removed ${summaryParts.join(', ')} across ${selectedPages.size} page(s).`
      : `Scanned ${selectedPages.size} page(s) and re-packed clean PDF stream cleanly.`;

  return {
    cleanedBuffer,
    stats: {
      pagesProcessed: selectedPages.size,
      annotationsRemoved,
      ocgLayersDisabled,
      xobjectsStripped,
      streamBlocksRemoved,
      summary,
    },
  };
}

function getPageContentStreamRefs(
  pdfDoc: PDFDocument,
  page: ReturnType<PDFDocument['getPages']>[number],
): PDFRef[] {
  const rawContents = page.node.get(PDFName.of('Contents'));
  const refs: PDFRef[] = [];
  if (!rawContents) return refs;

  if (rawContents instanceof PDFRef) {
    const lookedUp = pdfDoc.context.lookup(rawContents);
    if (lookedUp instanceof PDFArray) {
      for (let i = 0; i < lookedUp.size(); i++) {
        const item = lookedUp.get(i);
        if (item instanceof PDFRef) refs.push(item);
      }
      return refs;
    }
    refs.push(rawContents);
    return refs;
  }

  if (rawContents instanceof PDFArray) {
    for (let i = 0; i < rawContents.size(); i++) {
      const item = rawContents.get(i);
      if (item instanceof PDFRef) refs.push(item);
    }
  }
  return refs;
}

export async function extractPdfSampleAndText(
  pdfBuffer: Buffer,
  maxPages = 5,
): Promise<{ samplePdfBuffer: Buffer; extractedText: string; totalPages: number }> {
  const sourceDoc = await PDFDocument.load(pdfBuffer, {
    ignoreEncryption: true,
    updateMetadata: false,
  });
  const totalPages = sourceDoc.getPageCount();
  const limitPages = Math.min(maxPages, totalPages);

  // Extract readable text snippets from first N pages for fast fallback prompts
  const textSnippets: string[] = [];
  const docTitle = sourceDoc.getTitle();
  const docAuthor = sourceDoc.getAuthor();
  const docSubject = sourceDoc.getSubject();
  if (docTitle) textSnippets.push(`PDF Title: ${docTitle}`);
  if (docAuthor) textSnippets.push(`PDF Author: ${docAuthor}`);
  if (docSubject) textSnippets.push(`PDF Subject: ${docSubject}`);

  const pages = sourceDoc.getPages();
  for (let i = 0; i < limitPages; i++) {
    const refs = getPageContentStreamRefs(sourceDoc, pages[i]);
    for (const ref of refs) {
      const obj = sourceDoc.context.lookup(ref);
      if (!(obj instanceof PDFRawStream || obj instanceof PDFStream)) continue;
      const decoded = decodeStreamBytes(obj);
      if (!decoded) continue;
      const str = decodePdfStringLiterals(decoded.toString('latin1'));
      if (str) textSnippets.push(str);
    }
  }

  let samplePdfBuffer = pdfBuffer;
  if (totalPages > limitPages || pdfBuffer.length > 4 * 1024 * 1024) {
    const sampleDoc = await PDFDocument.create();
    const indices = Array.from({ length: limitPages }, (_, idx) => idx);
    const copied = await sampleDoc.copyPages(sourceDoc, indices);
    for (const p of copied) sampleDoc.addPage(p);
    samplePdfBuffer = Buffer.from(await sampleDoc.save());
  }

  const extractedText = textSnippets.join('\n').replace(/\s+/g, ' ').trim().slice(0, 12000);
  return { samplePdfBuffer, extractedText, totalPages };
}
