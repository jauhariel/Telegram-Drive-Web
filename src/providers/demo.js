import fs from 'node:fs';
import zlib from 'node:zlib';
import { HttpError } from '../errors.js';
import { classifyFile, isProtectedName } from '../files.js';

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function buildGradientPng(width, height, from, to) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  let offset = 0;
  for (let y = 0; y < height; y += 1) {
    raw[offset++] = 0;
    for (let x = 0; x < width; x += 1) {
      const t = (x / width + y / height) / 2;
      const wave = Math.sin((x + y) / 18) * 12;
      raw[offset++] = Math.max(0, Math.min(255, Math.round(from[0] + (to[0] - from[0]) * t + wave)));
      raw[offset++] = Math.max(0, Math.min(255, Math.round(from[1] + (to[1] - from[1]) * t + wave)));
      raw[offset++] = Math.max(0, Math.min(255, Math.round(from[2] + (to[2] - from[2]) * t - wave)));
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function buildToneWav() {
  const sampleRate = 22050;
  const seconds = 1.2;
  const samples = Math.floor(sampleRate * seconds);
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i += 1) {
    const t = i / sampleRate;
    const envelope = Math.min(1, t * 8, (seconds - t) * 8);
    const value = Math.sin(2 * Math.PI * 440 * t) * 0.24 * envelope;
    data.writeInt16LE(Math.round(value * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

function escapePdfText(value) {
  return String(value).replace(/[\\()]/g, (match) => `\\${match}`);
}

function buildSimplePdf(title, lines) {
  const streamLines = [
    'BT',
    '/F1 22 Tf',
    '60 780 Td',
    `(${escapePdfText(title)}) Tj`,
    '/F1 11 Tf',
    '0 -36 Td',
    ...lines.flatMap((line, index) => [
      index === 0 ? '' : '0 -17 Td',
      `(${escapePdfText(line)}) Tj`,
    ]),
    'ET',
  ].filter(Boolean);
  const stream = Buffer.from(streamLines.join('\n'), 'ascii');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream.toString('ascii')}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'ascii');
}

function dateSeconds(isoDate) {
  return Math.floor(new Date(isoDate).getTime() / 1000);
}

/**
 * Local demo provider: exercises the real HTTP, SQLite directory index and UI
 * without connecting to Telegram. It is opt-in via WEB_DEMO=1.
 */
export class DemoProvider {
  constructor({ maxActiveDownloads = 0 } = {}) {
    this.name = 'demo';
    this.demo = true;
    this.maxActiveDownloads = Math.max(0, Number(maxActiveDownloads) || 0);
    this.activeDownloads = 0;
    this.demoFolders = [
      {
        channelId: '1001',
        accessHash: '0',
        title: 'Documents [TD]',
        name: 'Documents',
        username: null,
        isPublic: false,
        about: 'Telegram Drive Storage Folder\n[telegram-drive-folder]',
      },
      {
        channelId: '1002',
        accessHash: '0',
        title: 'Media [TD]',
        name: 'Media',
        username: 'demo_media',
        isPublic: true,
        about: 'Telegram Drive Storage Folder\n[telegram-drive-folder]',
      },
      {
        channelId: '1003',
        accessHash: '0',
        title: 'Projects [TD]',
        name: 'Projects',
        username: null,
        isPublic: false,
        about: 'Telegram Drive Storage Folder\n[telegram-drive-folder]',
      },
    ];
    this.records = new Map();
    this.nextMessageId = 900;
    this.nextFolderId = 1004;
    this.seed();
  }

  seed() {
    const add = (folderId, messageId, name, mimeType, content, isoDate, extra = {}) => {
      const date = dateSeconds(isoDate);
      const { kind, ext } = classifyFile(name, mimeType);
      this.records.set(`${folderId}:${messageId}`, {
        folderId,
        content,
        meta: {
          messageId,
          name,
          size: content.length,
          mimeType,
          ext,
          kind,
          createdAt: new Date(date * 1000).toISOString(),
          telegramDate: date,
          caption: null,
          documentId: `demo-${folderId}-${messageId}`,
          isProtected: isProtectedName(name, mimeType),
          ...extra,
        },
      });
    };

    const md = [
      '# Rencana Perjalanan',
      '',
      '## Hari 1',
      '- Tiba di bandara, check-in penginapan',
      '- Makan malam di sekitar kota lama',
      '',
      '## Hari 2',
      '- Menyusuri pantai dan menyimpan foto',
      '- Cadangkan semua file ke Telegram Drive',
      '',
      '> Folder ini diindeks ke SQLite sehingga isinya tetap tampil rapi.',
    ].join('\n');
    add('1001', 101, 'Rencana-Perjalanan.md', 'text/markdown', Buffer.from(md), '2026-06-01T08:30:00Z');

    add(
      '1001',
      102,
      'Invoice-2026-06.pdf',
      'application/pdf',
      buildSimplePdf('Invoice 2026-06', [
        'Telegram Drive Web - demo document',
        '',
        'Nomor: INV-2026-06-014',
        'Tanggal: 01 Juni 2026',
        'Status: Lunas',
        '',
        'Item 1  Penyimpanan Telegram       Rp 0',
        'Item 2  Hosting VPS (contoh)       Rp 0',
        '',
        'Terima kasih telah menggunakan demo.',
      ]),
      '2026-06-02T10:15:00Z',
    );

    add(
      '1001',
      103,
      'Daftar-Kontak.csv',
      'text/csv',
      Buffer.from('nama,peran,catatan\nAyu,Desain,Koordinator visual\nBima,Backend,API dan database\nCitra,Q&A,Pengujian rilis\n'),
      '2026-06-03T14:00:00Z',
    );

    add(
      '1001',
      104,
      'Arsip-Lama.zip',
      'application/zip',
      Buffer.concat([Buffer.from('PK\u0003\u0004', 'binary'), Buffer.alloc(2048, 7)]),
      '2026-05-21T09:45:00Z',
    );

    add(
      '1001',
      105,
      'Rahasia.tdenc',
      'application/octet-stream',
      Buffer.from('TDENC2 demo envelope placeholder. The web version can download it but does not decrypt TDENC2 files.'),
      '2026-06-04T11:20:00Z',
    );

    add(
      '1002',
      201,
      'Pemandangan-Senja.png',
      'image/png',
      buildGradientPng(320, 190, [255, 142, 60], [79, 70, 229]),
      '2026-06-05T17:40:00Z',
    );

    add(
      '1002',
      202,
      'Nada-Pengingat.wav',
      'audio/wav',
      buildToneWav(),
      '2026-06-06T12:05:00Z',
    );

    add(
      '1002',
      203,
      'Logo-Telegram-Drive.png',
      'image/png',
      buildGradientPng(180, 180, [34, 211, 238], [59, 130, 246]),
      '2026-06-07T08:12:00Z',
    );

    add(
      '1002',
      204,
      'Catatan-Visual.txt',
      'text/plain',
      Buffer.from('Palet warna yang dipakai di folder Media:\n- Biru langit #38BDF8\n- Indigo #6366F1\n- Oranye senja #FB923C\n'),
      '2026-06-07T09:30:00Z',
    );

    add(
      '1003',
      301,
      'README.md',
      'text/markdown',
      Buffer.from('# Proyek Contoh\n\nFolder ini mensimulasikan channel Telegram yang dipakai sebagai folder.\n\n- Impor file dari Telegram\n- Indeks tersimpan di SQLite\n- Buka dari browser lewat VPS\n'),
      '2026-06-08T07:00:00Z',
    );

    add(
      '1003',
      302,
      'config.json',
      'application/json',
      Buffer.from(JSON.stringify({ name: 'telegram-drive-web', demo: true, folders: ['Documents', 'Media', 'Projects'] }, null, 2)),
      '2026-06-08T07:10:00Z',
    );

    add(
      '1003',
      303,
      'upload.sh',
      'text/x-shellscript',
      Buffer.from('#!/usr/bin/env bash\nset -euo pipefail\ncurl -b cookies.txt -F "file=@contoh.txt" http://127.0.0.1:8787/api/folders/home/upload\n'),
      '2026-06-08T07:20:00Z',
    );

    add(
      'home',
      1,
      'Catatan-Pribadi.txt',
      'text/plain',
      Buffer.from('Ini adalah folder Saved Messages (Home).\nFile di sini disimpan sebagai pesan di Saved Messages akun Telegram kamu.\n'),
      '2026-06-09T06:30:00Z',
    );

    add(
      'home',
      2,
      'Checklist-Rilis.txt',
      'text/plain',
      Buffer.from('[x] Indeks folder ke SQLite\n[x] Tampilan grid dan daftar\n[x] Pencarian dan pratinjau\n[ ] Deploy ke VPS dengan HTTPS\n'),
      '2026-06-09T06:35:00Z',
    );

    add(
      'home',
      3,
      'Suasana-Pagi.png',
      'image/png',
      buildGradientPng(300, 180, [16, 185, 129], [14, 165, 233]),
      '2026-06-10T05:50:00Z',
    );
  }

  async init() {
    return this.status();
  }

  status() {
    return {
      demo: true,
      authorized: true,
      connected: true,
      me: {
        id: '0',
        firstName: 'Demo',
        lastName: 'User',
        username: 'demo_user',
      },
      stage: null,
      error: null,
    };
  }

  async sendCode() {
    throw new HttpError(400, 'DEMO_MODE', 'Demo mode does not connect to Telegram.');
  }

  async submitCode() {
    throw new HttpError(400, 'DEMO_MODE', 'Demo mode does not connect to Telegram.');
  }

  async submitPassword() {
    throw new HttpError(400, 'DEMO_MODE', 'Demo mode does not connect to Telegram.');
  }

  async reconnect() {
    return this.status();
  }

  async logout() {
    return this.status();
  }

  async listFolders() {
    return this.demoFolders.map((folder) => ({ ...folder }));
  }

  _record(folderId, messageId) {
    return this.records.get(`${folderId}:${Number(messageId)}`) || null;
  }

  _ensureFolder(folderId) {
    if (folderId === 'home') return { kind: 'home', id: 'home' };
    if (!this.demoFolders.some((folder) => String(folder.channelId) === String(folderId))) {
      throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    }
    return { kind: 'channel', id: String(folderId) };
  }

  async fetchMessages(folder, { limit = 50_000 } = {}) {
    const folderId = String(folder.id);
    this._ensureFolder(folderId);
    const rows = [...this.records.values()]
      .filter((record) => record.folderId === folderId)
      .sort((a, b) => b.meta.telegramDate - a.meta.telegramDate || b.meta.messageId - a.meta.messageId);
    const complete = rows.length <= limit;
    const selected = rows.slice(0, limit);
    return {
      complete,
      files: selected.map((record) => ({
        messageId: record.meta.messageId,
        ...record.meta,
        folderId,
      })),
    };
  }

  async *downloadStream(folder, messageId, { start = 0, end = null, signal } = {}) {
    const folderId = String(folder.id);
    const record = this._record(folderId, messageId);
    if (!record) throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found in the directory index.');
    if (this.maxActiveDownloads > 0 && this.activeDownloads >= this.maxActiveDownloads) {
      throw new HttpError(
        503,
        'DEMO_DOWNLOAD_SLOTS_EXHAUSTED',
        'Demo fixture download slot limit reached.',
      );
    }
    this.activeDownloads += 1;
    try {
      const content = record.content;
      const stop = end == null ? content.length - 1 : Math.min(end, content.length - 1);
      const slice = content.subarray(Math.max(0, start), stop + 1);
      const chunkSize = 64 * 1024;
      for (let offset = 0; offset < slice.length; offset += chunkSize) {
        if (signal?.aborted) return;
        yield slice.subarray(offset, Math.min(offset + chunkSize, slice.length));
      }
    } finally {
      this.activeDownloads -= 1;
    }
  }

  async uploadFile(folder, { path, name, size, mimeType, onProgress }) {
    const folderId = String(folder.id);
    this._ensureFolder(folderId);
    const content = fs.readFileSync(path);
    try {
      onProgress?.(0.5);
    } catch {
      // Progress reporting must never break an upload.
    }
    const actualSize = Number.isFinite(size) ? size : content.length;
    if (actualSize !== content.length) {
      throw new HttpError(400, 'UPLOAD_INCOMPLETE', 'Uploaded file size did not match the received bytes.');
    }
    const messageId = ++this.nextMessageId;
    const date = Math.floor(Date.now() / 1000);
    const type = mimeType || 'application/octet-stream';
    const { kind, ext } = classifyFile(name, type);
    const meta = {
      messageId,
      name,
      size: content.length,
      mimeType: type,
      ext,
      kind,
      createdAt: new Date(date * 1000).toISOString(),
      telegramDate: date,
      caption: null,
      documentId: `demo-${folderId}-${messageId}`,
      isProtected: isProtectedName(name, type),
    };
    this.records.set(`${folderId}:${messageId}`, { folderId, content, meta });
    try {
      onProgress?.(1);
    } catch {
      // Progress reporting must never break an upload.
    }
    return { ...meta, folderId };
  }

  async createFolder(name) {
    const channelId = String(this.nextFolderId++);
    const folder = {
      channelId,
      accessHash: '0',
      title: `${name} [TD]`,
      name,
      username: null,
      isPublic: false,
      about: 'Telegram Drive Storage Folder\n[telegram-drive-folder]',
    };
    this.demoFolders.push(folder);
    return folder;
  }

  async archiveFolders(folders) {
    const list = (folders || []).filter((folder) => folder && folder.kind !== 'home');
    return { archived: list.length, total: list.length, skipped: 0 };
  }

  async renameFile(folder, messageId, newName) {
    const folderId = String(folder.id);
    const record = this._record(folderId, messageId);
    if (!record) throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found in the directory index.');
    const { kind, ext } = classifyFile(newName, record.meta.mimeType);
    record.meta = {
      ...record.meta,
      name: newName,
      ext,
      kind,
      caption: newName,
      isProtected: isProtectedName(newName, record.meta.mimeType),
    };
    return { ...record.meta, folderId };
  }

  async moveFile(folder, messageId, destinationFolder) {
    const sourceId = String(folder.id);
    const destinationId = String(destinationFolder.id);
    this._ensureFolder(destinationId);
    const record = this._record(sourceId, messageId);
    if (!record) throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found in the directory index.');
    const nextMessageId = ++this.nextMessageId;
    const nextMeta = {
      ...record.meta,
      messageId: nextMessageId,
      documentId: `demo-${destinationId}-${nextMessageId}`,
    };
    this.records.set(`${destinationId}:${nextMessageId}`, {
      folderId: destinationId,
      content: record.content,
      meta: nextMeta,
    });
    this.records.delete(`${sourceId}:${Number(messageId)}`);
    return { ...nextMeta, folderId: destinationId };
  }

  async deleteFile(folder, messageId) {
    const folderId = String(folder.id);
    const key = `${folderId}:${Number(messageId)}`;
    if (!this.records.has(key)) throw new HttpError(404, 'FILE_NOT_FOUND', 'File not found in the directory index.');
    this.records.delete(key);
    return true;
  }

  async renameFolder(folder, name) {
    const folderId = String(folder.id);
    const target = this.demoFolders.find((item) => String(item.channelId) === folderId);
    if (!target) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    const displayName = String(name || '').trim();
    target.title = `${displayName} [TD]`;
    target.name = displayName;
    return { title: target.title, name: displayName };
  }

  async deleteFolder(folder) {
    const folderId = String(folder.id);
    const index = this.demoFolders.findIndex((item) => String(item.channelId) === folderId);
    if (index < 0) throw new HttpError(404, 'FOLDER_NOT_FOUND', 'Folder not found.');
    this.demoFolders.splice(index, 1);
    for (const key of [...this.records.keys()]) {
      if (key.startsWith(`${folderId}:`)) this.records.delete(key);
    }
    return true;
  }
}
