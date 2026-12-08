import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { config } from '../config.js';
import { db } from '../db.js';

const ALLOWED = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

function sniff(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  if (buf.length >= 6 && buf.toString('ascii', 0, 3) === 'GIF') return 'image/gif';
  return null;
}

export function imageSize(buf, mime) {
  try {
    if (mime === 'image/png') return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    if (mime === 'image/gif') return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    if (mime === 'image/jpeg') {
      let i = 2;
      while (i < buf.length) {
        if (buf[i] !== 0xff) { i++; continue; }
        const marker = buf[i + 1];
        const len = buf.readUInt16BE(i + 2);
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
        }
        i += 2 + len;
      }
    }
    if (mime === 'image/webp') {
      const chunk = buf.toString('ascii', 12, 16);
      if (chunk === 'VP8X') {
        const w = 1 + buf.readUIntLE(24, 3);
        const h = 1 + buf.readUIntLE(27, 3);
        return { width: w, height: h };
      }
      if (chunk === 'VP8 ') {
        return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
      }
      if (chunk === 'VP8L') {
        const bits = buf.readUInt32LE(21);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
    }
  } catch { /* ignore */ }
  return { width: 0, height: 0 };
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, config.uploadsDir),
  filename: (_req, file, cb) => {
    const ext = ALLOWED.get(file.mimetype) || path.extname(file.originalname).toLowerCase() || '.img';
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: config.maxUploadBytes, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) return cb(new Error('Недопустимый тип файла. Разрешены JPG, PNG, WebP, GIF.'));
    cb(null, true);
  },
});

// После загрузки проверяем реальную сигнатуру и сохраняем размеры.
export function validateAndRegisterImage(file) {
  const full = path.join(config.uploadsDir, file.filename);
  const buf = fs.readFileSync(full);
  const real = sniff(buf);
  if (!real || real !== file.mimetype) {
    fs.unlinkSync(full);
    throw new Error('Содержимое файла не похоже на изображение.');
  }
  const { width, height } = imageSize(buf, real);
  db.prepare('INSERT OR REPLACE INTO image_meta(filename, width, height) VALUES(?, ?, ?)').run(file.filename, width, height);
  return { filename: file.filename, width, height };
}

export function imageMeta(filename) {
  if (!filename) return { width: 0, height: 0 };
  return db.prepare('SELECT width, height FROM image_meta WHERE filename = ?').get(filename) || { width: 0, height: 0 };
}

export function deleteImageFile(filename) {
  if (!filename) return;
  const safe = path.basename(filename);
  const full = path.join(config.uploadsDir, safe);
  if (full.startsWith(config.uploadsDir) && fs.existsSync(full)) fs.unlinkSync(full);
  db.prepare('DELETE FROM image_meta WHERE filename = ?').run(safe);
}
