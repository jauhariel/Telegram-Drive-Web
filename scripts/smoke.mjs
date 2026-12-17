// End-to-end smoke journey through the HTTP server, SQLite directory store and
// demo Telegram fixture. The demo provider is a controlled fixture; live
// Telegram credentials are not exercised by this check.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverEntry = path.join(webRoot, 'server.mjs');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

async function waitForExit(child, timeoutMs = 10_000) {
  const started = Date.now();
  while (child.exitCode === null && Date.now() - started < timeoutMs) {
    await sleep(100);
  }
  return child.exitCode;
}

async function waitForHealth(baseUrl, child, timeoutMs = 12_000) {
  const started = Date.now();
  let lastError = null;
  while (Date.now() - started < timeoutMs) {
    if (child.exitCode !== null) {
      throw new Error(`Server exited early with code ${child.exitCode}`);
    }
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) return await response.json();
    } catch (error) {
      lastError = error;
    }
    await sleep(120);
  }
  throw new Error(`Server did not become ready: ${lastError?.message || 'timeout'}`);
}

function readZipEntries(buffer) {
  let eocd = -1;
  for (let index = buffer.length - 22; index >= 0; index -= 1) {
    if (buffer.readUInt32LE(index) === 0x06054b50) {
      eocd = index;
      break;
    }
  }
  assert.ok(eocd >= 0, 'ZIP end-of-central-directory record not found');
  const count = buffer.readUInt16LE(eocd + 10);
  let pointer = buffer.readUInt32LE(eocd + 16);
  const entries = [];
  for (let index = 0; index < count; index += 1) {
    assert.equal(buffer.readUInt32LE(pointer), 0x02014b50, 'invalid ZIP central directory signature');
    const method = buffer.readUInt16LE(pointer + 10);
    const crc = buffer.readUInt32LE(pointer + 16);
    const compressedSize = buffer.readUInt32LE(pointer + 20);
    const uncompressedSize = buffer.readUInt32LE(pointer + 24);
    const nameLength = buffer.readUInt16LE(pointer + 28);
    const extraLength = buffer.readUInt16LE(pointer + 30);
    const commentLength = buffer.readUInt16LE(pointer + 32);
    const localOffset = buffer.readUInt32LE(pointer + 42);
    const name = buffer
      .subarray(pointer + 46, pointer + 46 + nameLength)
      .toString('utf8');
    assert.equal(buffer.readUInt32LE(localOffset), 0x04034b50, 'invalid ZIP local header signature');
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const data = buffer.subarray(dataStart, dataStart + compressedSize);
    entries.push({ name, method, crc, compressedSize, uncompressedSize, data });
    pointer += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function startServer({ port, dataDir, extraEnv = {} }) {
  const child = spawn(process.execPath, [serverEntry], {
    cwd: webRoot,
    env: {
      ...process.env,
      WEB_DEMO: '1',
      HOST: '127.0.0.1',
      PORT: String(port),
      DATA_DIR: dataDir,
      LOG_LEVEL: 'silent',
      COOKIE_SECURE: 'false',
      // Isolate E2E checks from any local .env Turnstile keys; the dedicated
      // captcha check below supplies its own controlled fixture config.
      TURNSTILE_SITE_KEY: '',
      TURNSTILE_SECRET_KEY: '',
      TURNSTILE_VERIFY_URL: '',
      // Model Telegram's small concurrent file-download queue so a leaked
      // stream is visible as failed follow-up range requests.
      DEMO_DOWNLOAD_SLOTS: '2',
      ...extraEnv,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (chunk) => {
    output += chunk.toString();
  });
  child.stderr.on('data', (chunk) => {
    output += chunk.toString();
  });
  return {
    child,
    output: () => output,
    async stop() {
      if (child.exitCode !== null) return;
      child.kill();
      const started = Date.now();
      while (child.exitCode === null && Date.now() - started < 4000) {
        await sleep(50);
      }
      if (child.exitCode === null) child.kill('SIGKILL');
    },
  };
}

class Session {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = new Map();
  }

  captureCookie(response) {
    const headers = typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [response.headers.get('set-cookie')].filter(Boolean);
    for (const header of headers) {
      for (const part of String(header).split(/,(?=\s*[A-Za-z0-9_\-]+=)/)) {
        const cookie = part.split(';')[0].trim();
        const index = cookie.indexOf('=');
        if (index <= 0) continue;
        this.cookies.set(cookie.slice(0, index), cookie.slice(index + 1));
      }
    }
  }

  async request(route, options = {}) {
    const headers = { ...(options.headers || {}) };
    const cookieHeader = [...this.cookies.entries()]
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
    if (cookieHeader) headers.Cookie = cookieHeader;
    let body = options.body;
    if (body !== undefined && !(body instanceof FormData) && typeof body !== 'string') {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const response = await fetch(`${this.baseUrl}${route}`, {
      method: options.method || 'GET',
      headers,
      body,
      redirect: 'manual',
    });
    this.captureCookie(response);
    return response;
  }

  async json(route, options = {}) {
    const response = await this.request(route, options);
    const payload = await response.json().catch(() => null);
    return { response, payload };
  }

  async expectJson(route, expectedStatus, options = {}) {
    const { response, payload } = await this.json(route, options);
    assert.equal(
      response.status,
      expectedStatus,
      `${options.method || 'GET'} ${route}: expected ${expectedStatus}, got ${response.status} (${JSON.stringify(payload)})`,
    );
    return payload;
  }
}

let checks = 0;
function pass(label) {
  checks += 1;
  console.log(`  ok  ${label}`);
}

async function runJourney(baseUrl) {
  const session = new Session(baseUrl);

  let response = await session.request('/');
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Telegram Drive Web/);
  assert.match(html, /id="auth-language-select"/);
  assert.match(html, /id="settings-btn"/);
  assert.match(html, /id="logout-btn"/);
  assert.doesNotMatch(
    html,
    /id="(?:language-select|sync-all-btn|archive-folders-btn|backup-btn|theme-toggle-btn|disconnect-telegram-btn)"/,
  );
  assert.ok(response.headers.get('content-security-policy')?.includes("default-src 'self'"));
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  const i18nAsset = await session.request('/i18n.js');
  assert.equal(i18nAsset.status, 200);
  assert.match(await i18nAsset.text(), /TRANSLATIONS/);
  pass('serves the hardened SPA shell and localization assets');

  const health = await (await session.request('/api/health')).json();
  assert.equal(health.status, 'ok');
  assert.equal(health.demoMode, true);
  pass('health endpoint reports demo mode');

  let payload = await session.expectJson('/api/auth/status', 200);
  assert.equal(payload.requiresSetup, true);
  assert.equal(payload.authenticated, false);
  await session.expectJson('/api/status', 401);
  pass('setup state and protected APIs are gated');

  await session.expectJson('/api/auth/setup', 400, { method: 'POST', body: { password: 'short' } });
  await session.expectJson('/api/auth/setup', 200, {
    method: 'POST',
    body: { password: 'smoke-password-123' },
  });
  await session.expectJson('/api/auth/setup', 409, {
    method: 'POST',
    body: { password: 'another-password-456' },
  });
  payload = await session.expectJson('/api/auth/status', 200);
  assert.equal(payload.authenticated, true);
  pass('admin password setup creates a session and cannot be repeated');

  await session.expectJson('/api/auth/logout', 200, { method: 'POST' });
  await session.expectJson('/api/status', 401);
  await session.expectJson('/api/auth/login', 401, { method: 'POST', body: { password: 'wrong-password' } });
  await session.expectJson('/api/auth/login', 200, { method: 'POST', body: { password: 'smoke-password-123' } });
  pass('login rejects wrong passwords and accepts the admin password');

  payload = await session.expectJson('/api/folders/discover', 200, { method: 'POST' });
  assert.equal(payload.folders.length, 4);
  assert.deepEqual(
    payload.folders.map((folder) => folder.id),
    ['home', '1001', '1002', '1003'],
  );
  assert.equal(payload.folders[0].kind, 'home');
  assert.equal(payload.folders[1].name, 'Documents');
  pass('folder discovery indexes Saved Messages and Drive channels');

  payload = await session.expectJson('/api/sync?wait=1', 200, { method: 'POST' });
  assert.equal(payload.syncing, false);
  assert.equal(payload.all.completed, 4);
  assert.ok(payload.folders.every((folder) => folder.state === 'idle'));
  pass('full sync indexes every folder through the controlled Telegram fixture');

  payload = await session.expectJson('/api/status', 200);
  assert.ok(Array.isArray(payload.stats.kinds));
  assert.ok(payload.stats.kinds.some((item) => item.kind === 'pdf' && item.files > 0));
  pass('status stats include a file type breakdown');

  payload = await session.expectJson('/api/overview', 200);
  assert.equal(payload.folders.length, 4);
  const documentsOverview = payload.folders.find((folder) => folder.id === '1001');
  assert.equal(documentsOverview.name, 'Documents');
  assert.equal(documentsOverview.fileCount, 5);
  assert.ok(payload.folders.every((folder) => !('recentFiles' in folder)));
  pass('folder overview lists folders with counts and no file previews');

  payload = await session.expectJson('/api/folders/1001/files?sort=name&order=asc', 200);
  assert.equal(payload.total, 5);
  assert.deepEqual(
    payload.items.map((file) => file.name),
    [
      'Arsip-Lama.zip',
      'Daftar-Kontak.csv',
      'Invoice-2026-06.pdf',
      'Rahasia.tdenc',
      'Rencana-Perjalanan.md',
    ],
  );
  assert.equal(payload.items.find((file) => file.name === 'Rahasia.tdenc').isProtected, true);
  pass('persisted directory listing is sorted and marks protected files');

  payload = await session.expectJson('/api/folders/1002/files?search=pemandangan', 200);
  assert.equal(payload.total, 1);
  assert.equal(payload.items[0].kind, 'image');
  pass('folder search filters indexed files');

  payload = await session.expectJson('/api/search?q=invoice&folder=all', 200);
  assert.equal(payload.total, 1);
  assert.equal(payload.items[0].folderName, 'Documents');
  pass('global search spans folders and includes the folder name');

  response = await session.request('/api/files/1001/102/download');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-disposition') || '', /^attachment;/);
  assert.equal(response.headers.get('content-type'), 'application/pdf');
  const pdf = Buffer.from(await response.arrayBuffer());
  assert.equal(pdf.subarray(0, 8).toString('ascii'), '%PDF-1.4');
  pass('download streams as an attachment');

  response = await session.request('/api/files/1001/102/raw', { headers: { Range: 'bytes=0-7' } });
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('content-range'), `bytes 0-7/${pdf.length}`);
  assert.equal(Buffer.from(await response.arrayBuffer()).toString('ascii'), '%PDF-1.4');
  pass('raw preview supports byte ranges');

  for (let attempt = 0; attempt < 4; attempt += 1) {
    response = await session.request('/api/files/1001/102/raw', {
      headers: { Range: 'bytes=0-7' },
    });
    assert.equal(
      response.status,
      206,
      `repeated range preview ${attempt + 1} failed with ${response.status}`,
    );
    assert.equal(Buffer.from(await response.arrayBuffer()).toString('ascii'), '%PDF-1.4');
  }
  pass('completed range previews release their download slot for repeated opens');

  response = await session.request('/api/files/1002/201/raw');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/png');
  assert.equal(response.headers.get('x-frame-options'), null);
  assert.match(response.headers.get('content-security-policy') || '', /frame-ancestors 'self'/);
  pass('inline previews allow same-origin framing without cross-origin embedding');

  response = await session.request('/api/files/1001/102/raw', { headers: { Range: 'bytes=99999-' } });
  assert.equal(response.status, 416);
  pass('out-of-range preview returns 416');

  const archiveItems = encodeURIComponent(
    JSON.stringify([
      { folderId: '1001', id: 102 },
      { folderId: '1001', id: 101 },
    ]),
  );
  response = await session.request('/api/downloads/archive', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `items=${archiveItems}`,
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/zip');
  assert.match(response.headers.get('content-disposition') || '', /^attachment;.*\.zip/i);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  const zipEntries = readZipEntries(Buffer.from(await response.arrayBuffer()));
  assert.deepEqual(
    zipEntries.map((entry) => entry.name),
    ['Invoice-2026-06.pdf', 'Rencana-Perjalanan.md'],
  );
  assert.ok(zipEntries.every((entry) => entry.method === 0 && entry.crc !== 0));
  assert.equal(zipEntries[0].data.subarray(0, 8).toString('ascii'), '%PDF-1.4');
  assert.match(zipEntries[1].data.toString('utf8'), /Rencana Perjalanan/);
  await session.expectJson('/api/downloads/archive', 400, { method: 'POST', body: { items: [] } });
  await session.expectJson('/api/downloads/archive', 404, {
    method: 'POST',
    body: { items: [{ folderId: '1001', id: 999999 }] },
  });
  pass('multi-file ZIP downloads stream valid archives and validate selections');

  let sharePayload = await session.expectJson('/api/files/1001/102/share', 201, {
    method: 'POST',
    body: {},
  });
  assert.ok(sharePayload.share.url.startsWith(baseUrl));
  const shareToken = decodeURIComponent(new URL(sharePayload.share.url).pathname.split('/').pop());
  const publicSession = new Session(baseUrl);
  const publicMeta = await publicSession.expectJson(`/api/public/share/${shareToken}`, 200);
  assert.equal(publicMeta.name, 'Invoice-2026-06.pdf');
  assert.equal(publicMeta.requiresPassword, false);
  const sharePage = await publicSession.request(`/s/${shareToken}`);
  assert.equal(sharePage.status, 200);
  assert.match(await sharePage.text(), /share\.js/);
  const publicDownload = await publicSession.request(`/api/public/share/${shareToken}/download`);
  assert.equal(publicDownload.status, 200);
  const publicPdf = Buffer.from(await publicDownload.arrayBuffer());
  assert.equal(publicPdf.subarray(0, 8).toString('ascii'), '%PDF-1.4');
  const publicRange = await publicSession.request(`/api/public/share/${shareToken}/raw`, {
    headers: { Range: 'bytes=0-7' },
  });
  assert.equal(publicRange.status, 206);
  assert.equal(Buffer.from(await publicRange.arrayBuffer()).toString('ascii'), '%PDF-1.4');
  const listedShares = await session.expectJson('/api/files/1001/102/shares', 200);
  assert.equal(listedShares.shares.length, 1);
  assert.equal(listedShares.shares[0].url, sharePayload.share.url);
  payload = await session.expectJson('/api/shares', 200);
  assert.ok(
    payload.shares.some(
      (share) => share.id === sharePayload.share.id && share.url === sharePayload.share.url,
    ),
  );
  await session.expectJson(`/api/shares/${sharePayload.share.id}`, 200, { method: 'DELETE' });
  payload = await session.expectJson('/api/shares', 200);
  assert.ok(!payload.shares.some((share) => share.id === sharePayload.share.id));
  await publicSession.expectJson(`/api/public/share/${shareToken}`, 410);
  pass('public share links serve files without admin login and can be revoked');

  sharePayload = await session.expectJson('/api/files/1001/102/share', 201, {
    method: 'POST',
    body: { password: 'share-secret', expiresInSeconds: 3600 },
  });
  const passwordToken = decodeURIComponent(
    new URL(sharePayload.share.url).pathname.split('/').pop(),
  );
  const passwordSession = new Session(baseUrl);
  const lockedMeta = await passwordSession.expectJson(`/api/public/share/${passwordToken}`, 200);
  assert.equal(lockedMeta.requiresPassword, true);
  assert.equal(lockedMeta.name, undefined);
  await passwordSession.expectJson(`/api/public/share/${passwordToken}/download`, 401);
  await passwordSession.expectJson(`/api/public/share/${passwordToken}/unlock`, 401, {
    method: 'POST',
    body: { password: 'wrong-password' },
  });
  const unlockedMeta = await passwordSession.expectJson(
    `/api/public/share/${passwordToken}/unlock`,
    200,
    { method: 'POST', body: { password: 'share-secret' } },
  );
  assert.equal(unlockedMeta.requiresPassword, false);
  assert.equal(unlockedMeta.name, 'Invoice-2026-06.pdf');
  const unlockedDownload = await passwordSession.request(
    `/api/public/share/${passwordToken}/download`,
  );
  assert.equal(unlockedDownload.status, 200);
  const otherVisitor = new Session(baseUrl);
  await otherVisitor.expectJson(`/api/public/share/${passwordToken}/download`, 401);
  await session.expectJson(`/api/shares/${sharePayload.share.id}`, 200, { method: 'DELETE' });
  pass('password-protected share links require unlock before download');

  sharePayload = await session.expectJson('/api/files/1001/102/share', 201, {
    method: 'POST',
    body: { expiresInSeconds: 1 },
  });
  const expiryToken = decodeURIComponent(new URL(sharePayload.share.url).pathname.split('/').pop());
  await sleep(1200);
  await new Session(baseUrl).expectJson(`/api/public/share/${expiryToken}`, 410);
  await session.expectJson(`/api/shares/${sharePayload.share.id}`, 200, { method: 'DELETE' });
  pass('expired share links stop working');

  const form = new FormData();
  form.append('file', new Blob(['hello smoke upload\n'], { type: 'text/plain' }), 'Smoke Upload.txt');
  const uploadProgressId = 'smoke-upload-progress-1';
  payload = await session.expectJson('/api/folders/home/upload', 201, {
    method: 'POST',
    body: form,
    headers: { 'X-Upload-Id': uploadProgressId },
  });
  assert.equal(payload.file.name, 'Smoke Upload.txt');
  assert.equal(payload.file.kind, 'text');
  const uploadedId = payload.file.id;
  assert.ok(Number.isInteger(uploadedId) && uploadedId > 0);
  const uploadProgress = await session.expectJson(
    `/api/uploads/${uploadProgressId}/progress`,
    200,
  );
  assert.equal(uploadProgress.phase, 'done');
  assert.equal(uploadProgress.ratio, 1);
  pass('multipart upload persists a new file and reports Telegram progress');

  payload = await session.expectJson(`/api/files/home/${uploadedId}`, 200, {
    method: 'PATCH',
    body: { name: 'Smoke Renamed.txt' },
  });
  assert.equal(payload.file.name, 'Smoke Renamed.txt');
  payload = await session.expectJson('/api/folders/home/files?search=Smoke', 200);
  assert.equal(payload.total, 1);
  pass('rename updates the indexed file');

  payload = await session.expectJson(`/api/files/home/${uploadedId}`, 200, { method: 'DELETE' });
  assert.equal(payload.ok, true);
  payload = await session.expectJson('/api/folders/home/files?search=Smoke', 200);
  assert.equal(payload.total, 0);
  pass('delete removes the file from the directory');

  const chunkPartOne = Buffer.from('chunked upload part one\n');
  const chunkPartTwo = Buffer.from('chunked upload part two\n');
  const chunkTotal = chunkPartOne.length + chunkPartTwo.length;
  const chunkUploadId = 'smoke-chunked-upload-1';
  const chunkHeaders = (index) => ({
    'X-Upload-Id': chunkUploadId,
    'X-Chunk-Index': String(index),
    'X-Chunk-Count': '2',
    'X-File-Size': String(chunkTotal),
    'X-File-Name': encodeURIComponent('Chunked Upload.txt'),
    'X-File-Type': encodeURIComponent('text/plain'),
  });
  let chunkForm = new FormData();
  chunkForm.append(
    'file',
    new Blob([chunkPartOne], { type: 'application/octet-stream' }),
    'chunk-0.part',
  );
  payload = await session.expectJson('/api/folders/home/upload/chunk', 202, {
    method: 'POST',
    body: chunkForm,
    headers: chunkHeaders(0),
  });
  assert.equal(payload.ok, true);
  chunkForm = new FormData();
  chunkForm.append(
    'file',
    new Blob([chunkPartTwo], { type: 'application/octet-stream' }),
    'chunk-1.part',
  );
  payload = await session.expectJson('/api/folders/home/upload/chunk', 202, {
    method: 'POST',
    body: chunkForm,
    headers: chunkHeaders(1),
  });
  assert.equal(payload.processing, true);
  let chunkProgress = null;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    await sleep(30);
    const result = await session.json(`/api/uploads/${chunkUploadId}/progress`);
    assert.equal(result.response.status, 200);
    chunkProgress = result.payload;
    if (chunkProgress.phase === 'done' || chunkProgress.phase === 'error') break;
  }
  assert.equal(chunkProgress.phase, 'done');
  assert.equal(chunkProgress.result.name, 'Chunked Upload.txt');
  const chunkedFileId = chunkProgress.result.id;
  const chunkedRaw = await session.request(`/api/files/home/${chunkedFileId}/raw`);
  assert.equal(chunkedRaw.status, 200);
  assert.equal(
    Buffer.from(await chunkedRaw.arrayBuffer()).toString('utf8'),
    chunkPartOne.toString('utf8') + chunkPartTwo.toString('utf8'),
  );
  await session.expectJson(`/api/files/home/${chunkedFileId}`, 200, { method: 'DELETE' });
  chunkForm = new FormData();
  chunkForm.append(
    'file',
    new Blob([chunkPartOne], { type: 'application/octet-stream' }),
    'chunk-1.part',
  );
  await session.expectJson('/api/folders/home/upload/chunk', 404, {
    method: 'POST',
    body: chunkForm,
    headers: { ...chunkHeaders(1), 'X-Upload-Id': 'smoke-chunked-missing' },
  });
  pass('chunked uploads reassemble and process uploads asynchronously');

  payload = await session.expectJson('/api/folders', 201, {
    method: 'POST',
    body: { name: 'Smoke Folder' },
  });
  const folderId = payload.folder.id;
  await session.expectJson(`/api/folders/${folderId}/sync?wait=1`, 200, { method: 'POST' });
  assert.ok(payload.folder.name === 'Smoke Folder');
  payload = await session.expectJson('/api/folders', 200);
  assert.ok(payload.folders.some((folder) => folder.id === folderId));

  payload = await session.expectJson(`/api/folders/${folderId}`, 200, {
    method: 'PATCH',
    body: { name: 'Smoke Renamed Folder' },
  });
  assert.equal(payload.folder.name, 'Smoke Renamed Folder');
  assert.match(payload.folder.title, /^Smoke Renamed Folder \[TD\]$/);
  await session.expectJson('/api/folders/home', 400, {
    method: 'PATCH',
    body: { name: 'Home Baru' },
  });
  await session.expectJson(`/api/folders/${folderId}`, 400, {
    method: 'PATCH',
    body: { name: '' },
  });
  payload = await session.expectJson('/api/folders/discover', 200, { method: 'POST' });
  assert.equal(payload.folders.find((folder) => folder.id === folderId).name, 'Smoke Renamed Folder');
  pass('folder rename updates the Telegram fixture and index while Saved Messages stays fixed');

  const childPayload = await session.expectJson('/api/folders', 201, {
    method: 'POST',
    body: { name: 'Smoke Child', parentId: folderId },
  });
  const childFolderId = childPayload.folder.id;
  assert.equal(childPayload.folder.parentId, folderId);
  await session.expectJson('/api/folders', 404, {
    method: 'POST',
    body: { name: 'Missing Parent', parentId: 'does-not-exist' },
  });
  payload = await session.expectJson('/api/overview', 200);
  const childOverview = payload.folders.find((folder) => folder.id === childFolderId);
  assert.equal(childOverview.parentId, folderId);

  payload = await session.expectJson(`/api/folders/${childFolderId}/move`, 200, {
    method: 'POST',
    body: { parentId: null },
  });
  assert.ok(payload.folder.parentId === null);
  payload = await session.expectJson(`/api/folders/${childFolderId}/move`, 200, {
    method: 'POST',
    body: { parentId: folderId },
  });
  assert.equal(payload.folder.parentId, folderId);
  await session.expectJson(`/api/folders/${folderId}/move`, 400, {
    method: 'POST',
    body: { parentId: childFolderId },
  });
  await session.expectJson('/api/folders/home/move', 400, {
    method: 'POST',
    body: { parentId: null },
  });
  pass('nested subfolders persist and can be moved without creating cycles');

  payload = await session.expectJson('/api/files/1001/101/move', 200, {
    method: 'POST',
    body: { destinationFolderId: '1002' },
  });
  assert.equal(payload.file.folderId, '1002');
  assert.equal(payload.file.name, 'Rencana-Perjalanan.md');
  const movedFileId = payload.file.id;
  await session.expectJson(`/api/files/1002/${movedFileId}/move`, 400, {
    method: 'POST',
    body: { destinationFolderId: '1002' },
  });
  payload = await session.expectJson(`/api/files/1002/${movedFileId}/move`, 200, {
    method: 'POST',
    body: { destinationFolderId: '1001' },
  });
  assert.equal(payload.file.folderId, '1001');
  assert.equal(payload.file.name, 'Rencana-Perjalanan.md');
  pass('files can be moved between folders through the Telegram fixture');

  const archived = await session.expectJson('/api/folders/archive', 200, { method: 'POST' });
  assert.equal(archived.total, 5);
  assert.equal(archived.archived, 5);
  pass('archive-all endpoint archives every channel folder through fixture');

  await session.expectJson(`/api/folders/${folderId}`, 200, { method: 'DELETE' });
  payload = await session.expectJson('/api/folders', 200);
  assert.ok(!payload.folders.some((folder) => folder.id === folderId));
  const movedChild = payload.folders.find((folder) => folder.id === childFolderId);
  assert.equal(movedChild.parentId, null);
  await session.expectJson(`/api/folders/${childFolderId}`, 200, { method: 'DELETE' });
  pass('create and delete folder update Telegram fixture and reparent subfolders');

  await session.expectJson('/api/folders', 403, {
    method: 'POST',
    body: { name: 'Cross Origin' },
    headers: { Origin: 'https://evil.example' },
  });
  pass('cross-origin state changes are refused');

  const backupShare = await session.expectJson('/api/files/1001/102/share', 201, {
    method: 'POST',
    body: {},
  });
  backupShareUrl = backupShare.share.url;
  response = await session.request('/api/backup/download');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-disposition') || '', /^attachment;.*\.tdbackup/i);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  backupBuffer = Buffer.from(await response.arrayBuffer());
  assert.ok(backupBuffer.length > 500);
  pass('admin backup download exports the database and secret key');

  const otherSession = new Session(baseUrl);
  await otherSession.expectJson('/api/auth/login', 200, {
    method: 'POST',
    body: { password: 'smoke-password-123' },
  });
  await session.expectJson('/api/auth/logout-others', 200, { method: 'POST' });
  await otherSession.expectJson('/api/status', 401);
  await session.expectJson('/api/auth/password', 401, {
    method: 'POST',
    body: { currentPassword: 'wrong-password', newPassword: 'new-password-456' },
  });
  await session.expectJson('/api/auth/password', 200, {
    method: 'POST',
    body: { currentPassword: 'smoke-password-123', newPassword: 'new-password-456' },
  });
  await new Session(baseUrl).expectJson('/api/auth/login', 401, {
    method: 'POST',
    body: { password: 'smoke-password-123' },
  });
  const newPasswordSession = new Session(baseUrl);
  await newPasswordSession.expectJson('/api/auth/login', 200, {
    method: 'POST',
    body: { password: 'new-password-456' },
  });
  await session.expectJson('/api/auth/password', 200, {
    method: 'POST',
    body: { currentPassword: 'new-password-456', newPassword: 'smoke-password-123' },
  });
  await newPasswordSession.expectJson('/api/status', 401);
  pass('admin password changes invalidate other sessions and can be restored');

  await session.expectJson('/api/auth/logout', 200, { method: 'POST' });
  await session.expectJson('/api/status', 401);
  await session.expectJson('/api/backup/download', 401);
  const deniedForm = new FormData();
  deniedForm.append('file', new Blob(['not a backup']), 'denied.tdbackup');
  await session.expectJson('/api/backup/restore', 401, { method: 'POST', body: deniedForm });
  pass('logout invalidates the browser session and guards backup endpoints');
}

let firstServer = null;
let secondServer = null;
let thirdServer = null;
let fourthServer = null;
let fifthServer = null;
let turnstileMock = null;
let tempDir = null;
let restoreDir = null;
let turnstileDir = null;
let backupBuffer = null;
let backupShareUrl = null;

try {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'telegram-drive-web-smoke-'));
  const port = await freePort();
  firstServer = startServer({ port, dataDir: tempDir });
  const health = await waitForHealth(`http://127.0.0.1:${port}`, firstServer.child);
  assert.equal(health.status, 'ok');
  await runJourney(`http://127.0.0.1:${port}`);
  await firstServer.stop();
  firstServer = null;

  // Restart against the same data directory to prove the SQLite directory
  // survives process restarts without contacting Telegram again.
  const port2 = await freePort();
  secondServer = startServer({ port: port2, dataDir: tempDir });
  await waitForHealth(`http://127.0.0.1:${port2}`, secondServer.child);
  const session = new Session(`http://127.0.0.1:${port2}`);
  await session.expectJson('/api/auth/status', 200);
  await session.expectJson('/api/auth/login', 200, {
    method: 'POST',
    body: { password: 'smoke-password-123' },
  });
  const folders = await session.expectJson('/api/folders', 200);
  assert.deepEqual(
    folders.folders.map((folder) => folder.id),
    ['home', '1001', '1002', '1003'],
  );
  const files = await session.expectJson('/api/folders/1001/files', 200);
  assert.equal(files.total, 5);
  pass('directory index and admin auth persist across server restart');
  await secondServer.stop();
  secondServer = null;

  // Import the backup into a fresh, not-yet-configured server and prove it
  // applies on startup (the import restarts the server process).
  assert.ok(backupBuffer && backupShareUrl);
  restoreDir = fs.mkdtempSync(path.join(os.tmpdir(), 'telegram-drive-web-restore-'));
  const port3 = await freePort();
  thirdServer = startServer({ port: port3, dataDir: restoreDir });
  await waitForHealth(`http://127.0.0.1:${port3}`, thirdServer.child);
  const freshSession = new Session(`http://127.0.0.1:${port3}`);
  const freshStatus = await freshSession.expectJson('/api/auth/status', 200);
  assert.equal(freshStatus.requiresSetup, true);

  const badForm = new FormData();
  badForm.append('file', new Blob(['not a backup'], { type: 'application/octet-stream' }), 'bad.tdbackup');
  const badResult = await freshSession.json('/api/backup/restore', { method: 'POST', body: badForm });
  assert.equal(badResult.response.status, 400);
  assert.equal(badResult.payload.code, 'INVALID_BACKUP');

  const restoreForm = new FormData();
  restoreForm.append(
    'file',
    new Blob([backupBuffer], { type: 'application/octet-stream' }),
    'telegram-drive-backup.tdbackup',
  );
  const restorePayload = await freshSession.expectJson('/api/backup/restore', 200, {
    method: 'POST',
    body: restoreForm,
  });
  assert.equal(restorePayload.ok, true);
  assert.equal(restorePayload.restarting, true);
  assert.ok(restorePayload.instanceId);
  const exitCode = await waitForExit(thirdServer.child);
  assert.equal(exitCode, 0, `restore server exited with ${exitCode}: ${thirdServer.output()}`);
  thirdServer = null;
  pass('fresh server rejects invalid backups and accepts a backup import before restarting');

  const port4 = await freePort();
  fourthServer = startServer({ port: port4, dataDir: restoreDir });
  await waitForHealth(`http://127.0.0.1:${port4}`, fourthServer.child);
  const restoredSession = new Session(`http://127.0.0.1:${port4}`);
  const restoredStatus = await restoredSession.expectJson('/api/auth/status', 200);
  assert.equal(restoredStatus.requiresSetup, false);
  await restoredSession.expectJson('/api/auth/login', 401, {
    method: 'POST',
    body: { password: 'wrong-password' },
  });
  await restoredSession.expectJson('/api/auth/login', 200, {
    method: 'POST',
    body: { password: 'smoke-password-123' },
  });
  const restoredFolders = await restoredSession.expectJson('/api/folders', 200);
  assert.deepEqual(
    restoredFolders.folders.map((folder) => folder.id),
    ['home', '1001', '1002', '1003'],
  );
  const restoredFiles = await restoredSession.expectJson('/api/folders/1001/files', 200);
  assert.equal(restoredFiles.total, 5);
  const restoredShares = await restoredSession.expectJson('/api/files/1001/102/shares', 200);
  const originalSharePath = new URL(backupShareUrl).pathname;
  assert.ok(
    restoredShares.shares.some((share) => share.url && new URL(share.url).pathname === originalSharePath),
  );
  const restoredToken = decodeURIComponent(new URL(backupShareUrl).pathname.split('/').pop());
  const restoredPublic = new Session(`http://127.0.0.1:${port4}`);
  const restoredMeta = await restoredPublic.expectJson(`/api/public/share/${restoredToken}`, 200);
  assert.equal(restoredMeta.name, 'Invoice-2026-06.pdf');
  pass('restored backup preserves admin login, index, share links, and secret key');

  // Cloudflare Turnstile is exercised through a controlled local siteverify
  // fixture: the external Cloudflare boundary is not called in E2E checks.
  const verifyRequests = [];
  turnstileMock = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      const params = new URLSearchParams(body);
      const entry = {
        secret: params.get('secret'),
        response: params.get('response'),
        remoteip: params.get('remoteip'),
        contentType: String(req.headers['content-type'] || ''),
      };
      verifyRequests.push(entry);
      res.setHeader('Content-Type', 'application/json');
      if (entry.response === 'server-error-token') {
        res.statusCode = 500;
        res.end(JSON.stringify({ success: false }));
        return;
      }
      if (entry.secret !== 'turnstile-test-secret') {
        res.end(JSON.stringify({ success: false, 'error-codes': ['invalid-input-secret'] }));
        return;
      }
      const success = entry.response === 'valid-token';
      res.end(
        JSON.stringify(
          success
            ? { success: true }
            : { success: false, 'error-codes': ['invalid-input-response'] },
        ),
      );
    });
  });
  await new Promise((resolve) => turnstileMock.listen(0, '127.0.0.1', resolve));
  const verifyUrl = `http://127.0.0.1:${turnstileMock.address().port}/siteverify`;
  turnstileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'telegram-drive-web-turnstile-'));
  const port5 = await freePort();
  fifthServer = startServer({
    port: port5,
    dataDir: turnstileDir,
    extraEnv: {
      TURNSTILE_SITE_KEY: 'turnstile-test-site',
      TURNSTILE_SECRET_KEY: 'turnstile-test-secret',
      TURNSTILE_VERIFY_URL: verifyUrl,
    },
  });
  const base5 = `http://127.0.0.1:${port5}`;
  await waitForHealth(base5, fifthServer.child);
  const captchaSession = new Session(base5);
  const captchaStatus = await captchaSession.expectJson('/api/auth/status', 200);
  assert.deepEqual(captchaStatus.turnstile, {
    enabled: true,
    siteKey: 'turnstile-test-site',
  });
  const cspResponse = await captchaSession.request('/');
  assert.ok(
    (cspResponse.headers.get('content-security-policy') || '').includes(
      'https://challenges.cloudflare.com',
    ),
  );

  let captchaResult = await captchaSession.json('/api/auth/setup', {
    method: 'POST',
    body: { password: 'captcha-password-123' },
  });
  assert.equal(captchaResult.response.status, 400);
  assert.equal(captchaResult.payload.code, 'CAPTCHA_REQUIRED');

  captchaResult = await captchaSession.json('/api/auth/setup', {
    method: 'POST',
    body: { password: 'captcha-password-123', turnstileToken: 'bad-token' },
  });
  assert.equal(captchaResult.response.status, 400);
  assert.equal(captchaResult.payload.code, 'CAPTCHA_FAILED');

  captchaResult = await captchaSession.json('/api/auth/setup', {
    method: 'POST',
    body: { password: 'captcha-password-123', turnstileToken: 'server-error-token' },
  });
  assert.equal(captchaResult.response.status, 502);
  assert.equal(captchaResult.payload.code, 'CAPTCHA_UNAVAILABLE');

  const afterFailedSetup = await captchaSession.expectJson('/api/auth/status', 200);
  assert.equal(afterFailedSetup.requiresSetup, true);

  await captchaSession.expectJson('/api/auth/setup', 200, {
    method: 'POST',
    body: { password: 'captcha-password-123', turnstileToken: 'valid-token' },
  });
  await captchaSession.expectJson('/api/auth/logout', 200, { method: 'POST' });

  captchaResult = await captchaSession.json('/api/auth/login', {
    method: 'POST',
    body: { password: 'captcha-password-123' },
  });
  assert.equal(captchaResult.response.status, 400);
  assert.equal(captchaResult.payload.code, 'CAPTCHA_REQUIRED');

  await captchaSession.expectJson('/api/auth/login', 401, {
    method: 'POST',
    body: { password: 'wrong-password', turnstileToken: 'valid-token' },
  });
  await captchaSession.expectJson('/api/auth/login', 200, {
    method: 'POST',
    body: { password: 'captcha-password-123', turnstileToken: 'valid-token' },
  });
  assert.ok(verifyRequests.length >= 5);
  assert.ok(verifyRequests.every((entry) => entry.secret === 'turnstile-test-secret'));
  assert.ok(
    verifyRequests.every((entry) => entry.contentType.includes('application/x-www-form-urlencoded')),
  );
  assert.ok(verifyRequests.some((entry) => entry.response === 'valid-token'));
  assert.ok(verifyRequests.some((entry) => entry.remoteip));
  pass('Cloudflare Turnstile gates admin setup and login through a controlled siteverify fixture');

  console.log(`\nTelegram Drive Web smoke: ${checks} checks passed`);
} catch (error) {
  console.error('\nSmoke check failed:', error?.stack || error);
  if (firstServer) console.error('First server output:\n', firstServer.output());
  if (secondServer) console.error('Second server output:\n', secondServer.output());
  if (thirdServer) console.error('Third server output:\n', thirdServer.output());
  if (fourthServer) console.error('Fourth server output:\n', fourthServer.output());
  if (fifthServer) console.error('Fifth server output:\n', fifthServer.output());
  process.exitCode = 1;
} finally {
  if (firstServer) await firstServer.stop();
  if (secondServer) await secondServer.stop();
  if (thirdServer) await thirdServer.stop();
  if (fourthServer) await fourthServer.stop();
  if (fifthServer) await fifthServer.stop();
  if (turnstileMock) {
    await new Promise((resolve) => {
      turnstileMock.close(resolve);
      turnstileMock.closeAllConnections?.();
    });
    turnstileMock = null;
  }
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
  if (restoreDir) fs.rmSync(restoreDir, { recursive: true, force: true });
  if (turnstileDir) fs.rmSync(turnstileDir, { recursive: true, force: true });
}
