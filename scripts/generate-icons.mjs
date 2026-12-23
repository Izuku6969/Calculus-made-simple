/**
 * Generates crisp Calculus Studio PNG icons (32, 128, 256, 512) and a valid
 * multi-resolution Windows `.ico` file with zero external native dependencies.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsDir = path.resolve(__dirname, '../apps/desktop/src-tauri/icons');
fs.mkdirSync(iconsDir, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let j = 0; j < 8; j++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function renderIconRGBA(size) {
  const buf = Buffer.alloc(size * size * 4);
  const radius = size * 0.22;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      // Rounded square SDF
      const cx = x + 0.5 - size / 2;
      const cy = y + 0.5 - size / 2;
      const hx = size / 2 - radius;
      const hy = size / 2 - radius;
      const dx = Math.max(Math.abs(cx) - hx, 0);
      const dy = Math.max(Math.abs(cy) - hy, 0);
      const dist = Math.hypot(dx, dy) - radius;

      if (dist > 0.7) {
        buf[idx + 3] = 0;
        continue;
      }

      const alpha = Math.max(0, Math.min(1, 0.7 - dist));
      const u = x / (size - 1);
      const v = y / (size - 1);

      // Rich studio gradient: royal blue -> cyan -> emerald
      let r = 24 + u * 10 - v * 12;
      let g = 88 + u * 96 + (1 - v) * 45;
      let b = 225 - u * 55;

      // Subtle inner sheen
      const sheen = Math.max(0, 1 - Math.hypot(u - 0.3, v - 0.2) * 1.45);
      r += sheen * 36;
      g += sheen * 42;
      b += sheen * 28;

      // Draw a crisp stylized integral S-curve (∫) in white
      const nx = (x / size - 0.5) * 2;
      const ny = (y / size - 0.5) * 2;

      // Center vertical stem + top & bottom hooks
      const curveX = 0.22 * Math.sin(ny * 2.15) - 0.02 * ny;
      const inYRange = Math.abs(ny) < 0.68;
      let dCurve = Math.abs(nx - curveX);

      // Slight horizontal flare at top and bottom caps
      if (ny < -0.52 && ny > -0.72) {
        const capDist = Math.hypot(nx - 0.24, ny + 0.56) - 0.09;
        dCurve = Math.min(dCurve, Math.abs(capDist));
      }
      if (ny > 0.52 && ny < 0.72) {
        const capDist = Math.hypot(nx + 0.24, ny - 0.56) - 0.09;
        dCurve = Math.min(dCurve, Math.abs(capDist));
      }

      const strokeW = 0.105;
      const glyph = inYRange && dCurve < strokeW ? Math.max(0, Math.min(1, (strokeW - dCurve) * 28)) : 0;

      // Tiny glowing wave dot accent
      const dotDist = Math.hypot(nx - 0.34, ny - 0.18);
      const dot = dotDist < 0.085 ? 1 : 0;

      r = r * (1 - glyph) + 255 * glyph;
      g = g * (1 - glyph) + 255 * glyph;
      b = b * (1 - glyph) + 255 * glyph;

      if (dot) {
        r = 251;
        g = 191;
        b = 36;
      }

      buf[idx] = Math.max(0, Math.min(255, Math.round(r)));
      buf[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      buf[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      buf[idx + 3] = Math.round(alpha * 255);
    }
  }
  return buf;
}

function encodePNG(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0; // filter none
    rgba.copy(raw, rowStart + 1, y * size * 4, (y + 1) * size * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function encodeICO(pngEntries) {
  // ICO header (6 bytes) + N directory entries (16 bytes each) + PNG payloads
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = icon
  header.writeUInt16LE(pngEntries.length, 4);

  const dir = Buffer.alloc(pngEntries.length * 16);
  let offset = 6 + dir.length;
  pngEntries.forEach((entry, i) => {
    const base = i * 16;
    dir[base] = entry.size >= 256 ? 0 : entry.size;
    dir[base + 1] = entry.size >= 256 ? 0 : entry.size;
    dir[base + 2] = 0;
    dir[base + 3] = 0;
    dir.writeUInt16LE(1, base + 4); // planes
    dir.writeUInt16LE(32, base + 6); // bpp
    dir.writeUInt32LE(entry.png.length, base + 8);
    dir.writeUInt32LE(offset, base + 12);
    offset += entry.png.length;
  });

  return Buffer.concat([header, dir, ...pngEntries.map((e) => e.png)]);
}

const sizes = [
  { size: 32, file: '32x32.png' },
  { size: 128, file: '128x128.png' },
  { size: 256, file: '128x128@2x.png' },
  { size: 512, file: 'icon.png' },
];

const icoEntries = [];
for (const { size, file } of sizes) {
  const png = encodePNG(size, renderIconRGBA(size));
  fs.writeFileSync(path.join(iconsDir, file), png);
  if (size <= 256) icoEntries.push({ size, png });
}

fs.writeFileSync(path.join(iconsDir, 'icon.ico'), encodeICO(icoEntries));
console.log('Generated Calculus Studio icons in', iconsDir);
