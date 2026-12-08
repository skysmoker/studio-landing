// Генерирует PNG-иконки и OG-изображение без нативных зависимостей (ручная сборка PNG).
// Запуск: node scripts/gen-icons.js
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '..', 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const BG = [14, 16, 20];
const ACCENT = [125, 140, 240];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function drawIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const r = size * 0.22;
  const cx1 = size * 0.43, cy1 = size * 0.5, cRad = size * 0.115;
  const dotX = size * 0.68, dotY = size * 0.6, dotR = size * 0.06;
  const stroke = size * 0.055;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let color = [0, 0, 0, 0];
      // скруглённый квадрат
      const dx = Math.max(r - x, x - (size - r), 0);
      const dy = Math.max(r - y, y - (size - r), 0);
      if (dx * dx + dy * dy <= r * r) {
        let c = BG.slice();
        // круг в "P"
        const d = Math.hypot(x - cx1, y - cy1);
        if (Math.abs(d - cRad) < stroke) c = ACCENT;
        // вертикальная стойка P
        if (x > size * 0.3 - stroke / 2 && x < size * 0.3 + stroke / 2 && y > size * 0.3 && y < size * 0.74) c = ACCENT;
        // точка
        if (Math.hypot(x - dotX, y - dotY) < dotR) c = ACCENT;
        color = [c[0], c[1], c[2], 255];
      }
      const i = (y * size + x) * 4;
      buf[i] = color[0]; buf[i + 1] = color[1]; buf[i + 2] = color[2]; buf[i + 3] = color[3];
    }
  }
  return buf;
}

for (const [name, size] of [['favicon-16.png', 16], ['favicon-32.png', 32], ['apple-touch-icon.png', 180], ['favicon-192.png', 192], ['favicon-512.png', 512]]) {
  fs.writeFileSync(path.join(outDir, name), encodePng(size, size, drawIcon(size)));
  console.log('wrote', name);
}

// OG-изображение 1200x630 с градиентом и знаком
function drawOg() {
  const W = 1200, H = 630;
  const buf = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = x / W;
      const glow = Math.max(0, 1 - Math.hypot((x - W * 0.82) / W, (y - H * 0.18) / H) * 1.7);
      const r = Math.round(14 + 28 * glow + 6 * t);
      const g = Math.round(16 + 22 * glow + 4 * t);
      const b = Math.round(20 + 60 * glow + 10 * t);
      const i = (y * W + x) * 4;
      buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255;
    }
  }
  // Знак: P из линий
  const px = 100, py = 200, ph = 230, pw = 160, sw = 16;
  for (let y = py; y < py + ph; y++) {
    for (let x = px; x < px + sw; x++) setPx(buf, W, x, y, ACCENT);
  }
  // округлый "живот" P
  const ccx = px + sw + 70, ccy = py + 70, rad = 70;
  for (let y = py; y < py + 150; y++) {
    for (let x = px; x < ccx + rad; x++) {
      const d = Math.hypot(x - ccx, y - ccy);
      if (Math.abs(d - rad) < sw / 2 && y < ccy) setPx(buf, W, x, y, ACCENT);
      if (x >= px + sw && x <= ccx && Math.abs(y - (py + 70 + rad)) < sw / 2) setPx(buf, W, x, y, ACCENT);
    }
  }
  return encodePng(W, H, buf);
}
function setPx(buf, W, x, y, c) {
  const i = (y * W + x) * 4;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = 255;
}
fs.writeFileSync(path.join(outDir, 'og-image.png'), drawOg());
console.log('wrote og-image.png');
