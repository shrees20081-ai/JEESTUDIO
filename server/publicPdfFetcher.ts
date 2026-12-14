import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';

export const MAX_PUBLIC_PDF_FETCH_BYTES = 60 * 1024 * 1024; // 60 MB inspection limit
export const MAX_BULK_URLS_PER_BATCH = 100;

export interface ParsedBulkUrlEntry {
  sourceUrl: string;
  titleHint: string;
  fallbackFilename: string;
}

export interface BulkUrlParseResult {
  entries: ParsedBulkUrlEntry[];
  skipped: { name: string; reason: string }[];
}

export interface FetchedPublicPdf {
  buffer: Buffer;
  filename: string;
  finalUrl: string;
  resolvedDownloadUrl: string;
  sizeBytes: number;
}

export function sanitizeRemotePdfFilename(rawName: string): string {
  const base = path.posix.basename(String(rawName || 'study-material.pdf').replace(/\\/g, '/'));
  const decoded = (() => {
    try {
      return decodeURIComponent(base);
    } catch {
      return base;
    }
  })();
  const withoutExt = decoded.replace(/\.pdf$/i, '');
  const safeStem =
    withoutExt
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 120) || 'study-material';
  return `${safeStem}.pdf`;
}

export function deriveFilenameFromUrl(rawUrl: string, titleHint?: string): string {
  if (titleHint && titleHint.trim().length >= 2) {
    return sanitizeRemotePdfFilename(titleHint.trim());
  }
  try {
    const parsed = new URL(rawUrl);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1] || '';
    const isGenericShareSegment =
      !last ||
      last === 'view' ||
      last === 'edit' ||
      last === 'preview' ||
      last === 'uc' ||
      last === 'open' ||
      last === 'download';
    if (!isGenericShareSegment) {
      return sanitizeRemotePdfFilename(last);
    }
    const driveMatch = parsed.pathname.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
    const idParam = parsed.searchParams.get('id');
    const id = driveMatch?.[1] || idParam;
    if (id) {
      return sanitizeRemotePdfFilename(`jee-pdf-${id.slice(0, 16)}`);
    }
  } catch {
    // Fall back to default filename
  }
  return 'jee-study-material.pdf';
}

export function resolvePublicPdfDownloadUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return trimmed;
  }

  const host = parsed.hostname.toLowerCase();

  // Google Drive: /file/d/<id>/view -> uc?export=download&id=<id>
  if (host === 'drive.google.com') {
    const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    const fileId = fileMatch?.[1] || parsed.searchParams.get('id');
    if (fileId) {
      const out = new URL('https://drive.google.com/uc');
      out.searchParams.set('export', 'download');
      out.searchParams.set('id', fileId);
      return out.toString();
    }
  }

  // Google Docs / Slides / Sheets -> PDF export
  if (host === 'docs.google.com') {
    const docMatch = parsed.pathname.match(/^\/(document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/);
    if (docMatch) {
      const [, kind, docId] = docMatch;
      if (kind === 'presentation') {
        return `https://docs.google.com/presentation/d/${docId}/export/pdf`;
      }
      return `https://docs.google.com/${kind}/d/${docId}/export?format=pdf`;
    }
  }

  // Dropbox share links -> force dl=1
  if (host === 'www.dropbox.com' || host === 'dropbox.com') {
    parsed.searchParams.delete('raw');
    parsed.searchParams.set('dl', '1');
    return parsed.toString();
  }

  // GitHub blob URL -> raw.githubusercontent.com
  if (host === 'github.com') {
    const blobMatch = parsed.pathname.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+)$/);
    if (blobMatch) {
      const [, owner, repo, rest] = blobMatch;
      return `https://raw.githubusercontent.com/${owner}/${repo}/${rest}`;
    }
  }

  // OneDrive direct download parameter
  if (host === 'onedrive.live.com' || host.endsWith('.sharepoint.com')) {
    if (!parsed.searchParams.has('download')) {
      parsed.searchParams.set('download', '1');
    }
    return parsed.toString();
  }

  return parsed.toString();
}

export function isPrivateOrReservedIp(ipRaw: string): boolean {
  const ip = ipRaw.trim().toLowerCase();
  if (!ip) return true;

  if (ip.startsWith('::ffff:')) {
    return isPrivateOrReservedIp(ip.slice('::ffff:'.length));
  }

  const ipv4Type = net.isIPv4(ip);
  if (ipv4Type) {
    const parts = ip.split('.').map((n) => Number(n));
    if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a === 127) return true; // Loopback 127.0.0.0/8
    if (a === 169 && b === 254) return true; // Link-local / Cloud metadata 169.254.0.0/16
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 192 && b === 0 && parts[2] === 0) return true;
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    if (ip === '::' || ip === '::1') return true;
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // Unique local fc00::/7
    if (ip.startsWith('fe8') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb')) {
      return true; // Link-local fe80::/10
    }
    if (ip.startsWith('ff')) return true; // Multicast
    return false;
  }

  return true;
}

export async function assertSafePublicUrl(
  rawUrl: string,
  options?: { allowPrivateNetwork?: boolean },
): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid PDF URL.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('PDF link must start with https:// or http://.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed.');
  }

  if (options?.allowPrivateNetwork) {
    return parsed;
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw new Error(`Blocked internal/private hostname "${host}". Provide a public PDF link.`);
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error(`Blocked private or reserved IP address "${host}".`);
    }
    return parsed;
  }

  let resolvedAddresses: { address: string }[];
  try {
    resolvedAddresses = await dns.lookup(host, { all: true });
  } catch {
    throw new Error(`Could not resolve domain "${host}". Check the URL and try again.`);
  }

  if (!resolvedAddresses || resolvedAddresses.length === 0) {
    throw new Error(`Domain "${host}" returned no network addresses.`);
  }

  for (const addr of resolvedAddresses) {
    if (isPrivateOrReservedIp(addr.address)) {
      throw new Error(`Domain "${host}" resolves to a private or restricted IP address.`);
    }
  }

  return parsed;
}

export function parseBulkPdfUrlList(rawText: string): BulkUrlParseResult {
  const entries: ParsedBulkUrlEntry[] = [];
  const skipped: { name: string; reason: string }[] = [];
  const seenUrls = new Set<string>();

  const rawLines = String(rawText || '').split(/\r?\n/);

  for (const rawLine of rawLines) {
    const trimmedLine = rawLine.trim();
    if (!trimmedLine) continue;

    // Support either "Title Hint | https://..." or plain URL(s) on a line
    const pipeIdx = trimmedLine.indexOf('|');
    const chunks =
      pipeIdx > 0 && /https?:\/\//i.test(trimmedLine.slice(pipeIdx + 1))
        ? [trimmedLine]
        : trimmedLine.split(/,\s*(?=https?:\/\/)/i);

    for (const chunk of chunks) {
      const piece = chunk.trim();
      if (!piece) continue;

      let titleHint = '';
      let urlCandidate = piece;

      const chunkPipe = piece.indexOf('|');
      if (chunkPipe > 0 && /https?:\/\//i.test(piece.slice(chunkPipe + 1))) {
        titleHint = piece.slice(0, chunkPipe).trim().slice(0, 120);
        urlCandidate = piece.slice(chunkPipe + 1).trim();
      }

      if (!/^https?:\/\/[^\s]+$/i.test(urlCandidate)) {
        skipped.push({
          name: piece.slice(0, 80),
          reason: 'Not a valid http:// or https:// URL',
        });
        continue;
      }

      let parsed: URL;
      try {
        parsed = new URL(urlCandidate);
      } catch {
        skipped.push({
          name: urlCandidate.slice(0, 80),
          reason: 'Malformed URL',
        });
        continue;
      }

      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        skipped.push({
          name: urlCandidate.slice(0, 80),
          reason: 'Only http/https URLs are supported',
        });
        continue;
      }

      const normalizedKey = parsed.toString();
      if (seenUrls.has(normalizedKey)) {
        skipped.push({
          name: urlCandidate.slice(0, 80),
          reason: 'Duplicate URL in list',
        });
        continue;
      }

      if (entries.length >= MAX_BULK_URLS_PER_BATCH) {
        skipped.push({
          name: urlCandidate.slice(0, 80),
          reason: `Exceeds ${MAX_BULK_URLS_PER_BATCH} PDF links per batch limit`,
        });
        continue;
      }

      seenUrls.add(normalizedKey);
      entries.push({
        sourceUrl: normalizedKey,
        titleHint,
        fallbackFilename: deriveFilenameFromUrl(normalizedKey, titleHint),
      });
    }
  }

  return { entries, skipped };
}

function extractFilenameFromContentDisposition(headerValue: string | null): string | null {
  if (!headerValue) return null;
  const utf8Match = headerValue.match(/filename\*\s*=\s*(?:UTF-8''|utf-8'')([^;]+)/i);
  if (utf8Match?.[1]) {
    const cleaned = utf8Match[1].trim().replace(/^["']|["']$/g, '');
    if (cleaned) return sanitizeRemotePdfFilename(cleaned);
  }
  const plainMatch = headerValue.match(/filename\s*=\s*"([^"]+)"|filename\s*=\s*([^;\s]+)/i);
  const raw = plainMatch?.[1] || plainMatch?.[2];
  if (raw?.trim()) {
    return sanitizeRemotePdfFilename(raw.trim());
  }
  return null;
}

function decodeBasicHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&#x3d;/gi, '=')
    .replace(/&#61;/g, '=')
    .replace(/&quot;/g, '"');
}

export function extractGoogleDriveConfirmUrl(html: string, baseUrl: string): string | null {
  if (!html) return null;

  // Pattern 1: <form id="download-form" action="https://drive.usercontent.google.com/download" ...> with hidden inputs
  const formMatch = html.match(/<form[^>]*action=["']([^"']*download[^"']*)["'][^>]*>([\s\S]*?)<\/form>/i);
  if (formMatch?.[1]) {
    try {
      const actionUrl = new URL(decodeBasicHtmlEntities(formMatch[1]), baseUrl);
      const inputsBody = formMatch[2] || '';
      const inputRegex = /<input[^>]+>/gi;
      let inputTag: RegExpExecArray | null;
      while ((inputTag = inputRegex.exec(inputsBody)) !== null) {
        const tag = inputTag[0];
        const nameMatch = tag.match(/name=["']([^"']+)["']/i);
        const valMatch = tag.match(/value=["']([^"']*)["']/i);
        if (nameMatch?.[1]) {
          actionUrl.searchParams.set(nameMatch[1], decodeBasicHtmlEntities(valMatch?.[1] || ''));
        }
      }
      if (actionUrl.searchParams.has('confirm') || actionUrl.searchParams.has('id')) {
        return actionUrl.toString();
      }
    } catch {
      // Ignore malformed form
    }
  }

  // Pattern 2: Direct confirm link in href
  const hrefMatch = html.match(/href=["']([^"']*(?:confirm=|export=download)[^"']*)["']/i);
  if (hrefMatch?.[1]) {
    try {
      return new URL(decodeBasicHtmlEntities(hrefMatch[1]), baseUrl).toString();
    } catch {
      // Ignore malformed URL
    }
  }

  return null;
}

async function readResponseWithSizeCap(
  response: globalThis.Response,
  maxBytes: number,
): Promise<Buffer> {
  const declaredLen = Number(response.headers.get('content-length') || '0');
  if (Number.isFinite(declaredLen) && declaredLen > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    throw new Error(`Remote PDF exceeds the ${maxMb} MB inspection limit.`);
  }

  if (!response.body) {
    const buf = Buffer.from(await response.arrayBuffer());
    if (buf.length > maxBytes) {
      const maxMb = Math.round(maxBytes / (1024 * 1024));
      throw new Error(`Remote PDF exceeds the ${maxMb} MB inspection limit.`);
    }
    return buf;
  }

  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value && value.byteLength > 0) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        const maxMb = Math.round(maxBytes / (1024 * 1024));
        throw new Error(`Remote PDF exceeds the ${maxMb} MB inspection limit.`);
      }
      chunks.push(Buffer.from(value));
    }
  }

  return Buffer.concat(chunks, total);
}

async function fetchWithValidatedRedirects(
  startUrl: string,
  options: { allowPrivateNetwork?: boolean; timeoutMs: number },
): Promise<{ response: globalThis.Response; finalUrl: string }> {
  let currentUrl = startUrl;
  const maxRedirects = 6;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    await assertSafePublicUrl(currentUrl, {
      allowPrivateNetwork: options.allowPrivateNetwork,
    });

    const resp = await fetch(currentUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(options.timeoutMs),
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; JEESTUDIO-CatalogBot/1.0)',
        Accept: 'application/pdf,application/octet-stream,text/html;q=0.8,*/*;q=0.5',
      },
    });

    if (resp.status >= 300 && resp.status < 400) {
      const location = resp.headers.get('location');
      await resp.body?.cancel().catch(() => undefined);
      if (!location) {
        throw new Error(`Remote server returned redirect HTTP ${resp.status} without Location.`);
      }
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    return { response: resp, finalUrl: currentUrl };
  }

  throw new Error('Too many redirects while downloading public PDF.');
}

export async function fetchPublicPdfFromUrl(
  rawUrl: string,
  options?: {
    titleHint?: string;
    maxBytes?: number;
    timeoutMs?: number;
    allowPrivateNetwork?: boolean;
  },
): Promise<FetchedPublicPdf> {
  const maxBytes = options?.maxBytes ?? MAX_PUBLIC_PDF_FETCH_BYTES;
  const timeoutMs = options?.timeoutMs ?? 45_000;
  const allowPrivateNetwork = options?.allowPrivateNetwork ?? false;

  const resolvedDownloadUrl = resolvePublicPdfDownloadUrl(rawUrl);

  let { response, finalUrl } = await fetchWithValidatedRedirects(resolvedDownloadUrl, {
    allowPrivateNetwork,
    timeoutMs,
  });

  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        `Access denied (HTTP ${response.status}). Make sure the PDF link sharing is set to "Anyone with the link" (public).`,
      );
    }
    if (response.status === 404) {
      throw new Error('Public PDF link returned 404 Not Found. Verify the file still exists.');
    }
    throw new Error(`Failed to fetch public PDF (HTTP ${response.status}).`);
  }

  let bodyBuffer = await readResponseWithSizeCap(response, maxBytes);
  let headerSlice = bodyBuffer.subarray(0, Math.min(bodyBuffer.length, 1024)).toString('latin1');

  // If Google Drive returned a virus-scan confirmation page, extract and follow confirm URL
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const isGoogleDriveInterstitial =
    !headerSlice.includes('%PDF-') &&
    contentType.includes('text/html') &&
    (finalUrl.includes('drive.google.com') || finalUrl.includes('drive.usercontent.google.com'));

  if (isGoogleDriveInterstitial) {
    const html = bodyBuffer.toString('utf8');
    const confirmUrl = extractGoogleDriveConfirmUrl(html, finalUrl);
    if (confirmUrl) {
      const confirmed = await fetchWithValidatedRedirects(confirmUrl, {
        allowPrivateNetwork,
        timeoutMs,
      });
      response = confirmed.response;
      finalUrl = confirmed.finalUrl;
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        throw new Error(`Failed to download Google Drive PDF after confirmation (HTTP ${response.status}).`);
      }
      bodyBuffer = await readResponseWithSizeCap(response, maxBytes);
      headerSlice = bodyBuffer.subarray(0, Math.min(bodyBuffer.length, 1024)).toString('latin1');
    }
  }

  if (bodyBuffer.length === 0) {
    throw new Error('Public PDF URL returned an empty file (0 bytes).');
  }

  if (!headerSlice.includes('%PDF-')) {
    const finalHost = (() => {
      try {
        return new URL(finalUrl).hostname.toLowerCase();
      } catch {
        return '';
      }
    })();
    if (finalHost.includes('accounts.google.com') || contentType.includes('text/html')) {
      throw new Error(
        'This URL returned an HTML or sign-in page instead of a public PDF. Set link sharing to "Anyone with the link" or use a direct PDF URL.',
      );
    }
    throw new Error('Downloaded file is not a valid PDF document (%PDF- header missing).');
  }

  const cdFilename = extractFilenameFromContentDisposition(
    response.headers.get('content-disposition'),
  );
  const filename = cdFilename || deriveFilenameFromUrl(rawUrl, options?.titleHint);

  return {
    buffer: bodyBuffer,
    filename,
    finalUrl,
    resolvedDownloadUrl,
    sizeBytes: bodyBuffer.length,
  };
}
