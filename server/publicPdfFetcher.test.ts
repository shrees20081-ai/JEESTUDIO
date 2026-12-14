import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  assertSafePublicUrl,
  extractGoogleDriveConfirmUrl,
  fetchPublicPdfFromUrl,
  isPrivateOrReservedIp,
  parseBulkPdfUrlList,
  resolvePublicPdfDownloadUrl,
} from './publicPdfFetcher.ts';

test('resolvePublicPdfDownloadUrl converts Google Drive, Docs, Slides, Dropbox, and GitHub share links', () => {
  assert.equal(
    resolvePublicPdfDownloadUrl('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view?usp=sharing'),
    'https://drive.google.com/uc?export=download&id=1AbCdEfGhIjKlMnOp',
  );
  assert.equal(
    resolvePublicPdfDownloadUrl('https://docs.google.com/document/d/1DocIdHere/edit'),
    'https://docs.google.com/document/d/1DocIdHere/export?format=pdf',
  );
  assert.equal(
    resolvePublicPdfDownloadUrl('https://docs.google.com/presentation/d/1SlideIdHere/edit#slide=id.p'),
    'https://docs.google.com/presentation/d/1SlideIdHere/export/pdf',
  );
  assert.equal(
    resolvePublicPdfDownloadUrl('https://www.dropbox.com/s/abc123/physics.pdf?dl=0'),
    'https://www.dropbox.com/s/abc123/physics.pdf?dl=1',
  );
  assert.equal(
    resolvePublicPdfDownloadUrl('https://github.com/org/repo/blob/main/notes/electrostatics.pdf'),
    'https://raw.githubusercontent.com/org/repo/main/notes/electrostatics.pdf',
  );
});

test('parseBulkPdfUrlList supports plain URLs, Title | URL hints, deduplication, and skips invalid lines', () => {
  const result = parseBulkPdfUrlList(`
    Electrostatics Notes | https://example.com/physics/electrostatics.pdf
    https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQ/view
    https://example.com/physics/electrostatics.pdf
    not-a-valid-url
  `);

  assert.equal(result.entries.length, 2);
  assert.equal(result.entries[0].titleHint, 'Electrostatics Notes');
  assert.equal(result.entries[0].fallbackFilename, 'Electrostatics-Notes.pdf');
  assert.equal(result.entries[1].sourceUrl, 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQ/view');
  assert.equal(result.skipped.length, 2);
});

test('isPrivateOrReservedIp and assertSafePublicUrl block SSRF targets', async () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.10'), true);
  assert.equal(isPrivateOrReservedIp('8.8.8.8'), false);

  await assert.rejects(() => assertSafePublicUrl('http://127.0.0.1:3000/test.pdf'));
  await assert.rejects(() => assertSafePublicUrl('http://localhost/secret.pdf'));
  await assert.rejects(() => assertSafePublicUrl('file:///etc/passwd'));
});

test('extractGoogleDriveConfirmUrl parses Google Drive virus-warning download form', () => {
  const html = `
    <html><body>
      <form id="download-form" action="https://drive.usercontent.google.com/download" method="get">
        <input type="hidden" name="id" value="1AbC">
        <input type="hidden" name="export" value="download">
        <input type="hidden" name="confirm" value="t">
        <input type="hidden" name="uuid" value="xyz-123">
      </form>
    </body></html>
  `;
  const confirmUrl = extractGoogleDriveConfirmUrl(html, 'https://drive.google.com/uc?export=download&id=1AbC');
  assert.equal(
    confirmUrl,
    'https://drive.usercontent.google.com/download?id=1AbC&export=download&confirm=t&uuid=xyz-123',
  );
});

test('fetchPublicPdfFromUrl downloads PDF bytes, reads Content-Disposition filename, and rejects HTML responses', async () => {
  const samplePdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n', 'latin1');

  const server = http.createServer((req, res) => {
    if (req.url === '/valid.pdf') {
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="JEE Main Physics Formula Sheet.pdf"',
      });
      res.end(samplePdf);
      return;
    }
    if (req.url === '/login-wall') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<html><title>Sign in</title></html>');
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const fetched = await fetchPublicPdfFromUrl(`${baseUrl}/valid.pdf`, {
      allowPrivateNetwork: true,
    });
    assert.equal(fetched.filename, 'JEE-Main-Physics-Formula-Sheet.pdf');
    assert.equal(fetched.sizeBytes, samplePdf.length);

    await assert.rejects(
      () => fetchPublicPdfFromUrl(`${baseUrl}/login-wall`, { allowPrivateNetwork: true }),
      /HTML or sign-in page/i,
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
