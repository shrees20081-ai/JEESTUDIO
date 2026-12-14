import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { SqliteStudentStore } from './sqliteStore.ts';
import {
  createStudentSessionToken,
  isValidStudentEmail,
  isValidStudentMobile,
  verifyStudentSessionToken,
} from './studentSessionCore.ts';

test('SqliteStudentStore persists students, downloads, bookmarks, and requests in .sqlite3 file', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jeestudio-sqlite-'));
  const dbPath = path.join(tmpDir, 'test-users.sqlite3');

  const store = new SqliteStudentStore(dbPath);
  try {
    const created = store.upsertStudent({
      uid: 'stu-test-01',
      displayName: 'Shree Test',
      email: 'Shree@Example.com',
      mobileNumber: '9822494723',
      studentClass: '12th',
      city: 'Beed',
      authProvider: 'password',
      passwordConfigured: true,
      passwordSaltHex: 'aa11',
      passwordHashHex: 'bb22',
      profileCompleted: true,
    });

    assert.equal(created.uid, 'stu-test-01');
    assert.equal(created.profileCompleted, true);
    assert.equal(created.city, 'Beed');

    // Case-insensitive email lookup
    const byEmail = store.getStudentByEmail('shree@example.com');
    assert.ok(byEmail);
    assert.equal(byEmail.uid, 'stu-test-01');

    // Downloads & bookmarks
    const downloads = store.recordDownload({
      downloadId: 'dl-1',
      userId: 'stu-test-01',
      materialId: 'hc-verma-1-2',
      materialTitle: 'Concepts of Physics Vol. 1 & 2',
      materialType: 'JEE Books',
      subject: 'Physics',
      examTrack: 'Both',
      downloadedAtMs: 1700000000000,
    });
    assert.equal(downloads.length, 1);

    const bmOn = store.toggleBookmark({
      bookmarkId: 'bm-hc-verma-1-2',
      userId: 'stu-test-01',
      materialId: 'hc-verma-1-2',
      materialTitle: 'Concepts of Physics Vol. 1 & 2',
      materialType: 'JEE Books',
      subject: 'Physics',
      examTrack: 'Both',
      savedAtMs: 1700000001000,
    });
    assert.equal(bmOn.bookmarked, true);
    assert.equal(bmOn.bookmarks.length, 1);

    const bmOff = store.toggleBookmark({
      bookmarkId: 'bm-hc-verma-1-2',
      userId: 'stu-test-01',
      materialId: 'hc-verma-1-2',
      materialTitle: 'Concepts of Physics Vol. 1 & 2',
      materialType: 'JEE Books',
      subject: 'Physics',
      examTrack: 'Both',
      savedAtMs: 1700000002000,
    });
    assert.equal(bmOff.bookmarked, false);
    assert.equal(bmOff.bookmarks.length, 0);

    const list = store.listAllStudentsWithDownloads();
    assert.equal(list.length, 1);
    assert.equal('passwordHashHex' in list[0], false);
    assert.equal(list[0].downloads.length, 1);

    assert.equal(fs.existsSync(dbPath), true);
  } finally {
    store.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('createStudentSessionToken and verifyStudentSessionToken round-trip and reject tampering', () => {
  const secret = 'test-secret-key';
  const token = createStudentSessionToken('stu-123', 'a@b.com', secret);
  const verified = verifyStudentSessionToken(token, secret);
  assert.ok(verified);
  assert.equal(verified.sub, 'stu-123');
  assert.equal(verified.email, 'a@b.com');

  const tampered = `${token.slice(0, -2)}xx`;
  assert.equal(verifyStudentSessionToken(tampered, secret), null);
  assert.equal(isValidStudentEmail('shree@gmail.com'), true);
  assert.equal(isValidStudentEmail('bad'), false);
  assert.equal(isValidStudentMobile('9822494723'), true);
  assert.equal(isValidStudentMobile('123'), false);
});
