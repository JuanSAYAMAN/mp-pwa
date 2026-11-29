import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';

function createCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) c = 0xedb88320 ^ (c >>> 1);
      else c = c >>> 1;
    }
    table[n] = c;
  }
  return table;
}

const crcTable = createCrcTable();

function crc32(buf) {
  let crc = -1;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ -1) >>> 0;
}

function createChunk(type, data) {
  const len = data.length;
  const chunk = Buffer.alloc(4 + 4 + len + 4);
  chunk.writeUInt32BE(len, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);
  const typeAndData = chunk.subarray(4, 8 + len);
  chunk.writeUInt32BE(crc32(typeAndData), 8 + len);
  return chunk;
}

function generatePng(width, height, isMaskable = false) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;
  const ihdrChunk = createChunk('IHDR', ihdrData);

  // Scanlines (RGBA, 1 byte filter per line + width * 4)
  const lineSize = 1 + width * 4;
  const rawData = Buffer.alloc(height * lineSize);

  const cx = width / 2;
  const cy = height * 0.46;
  const maxR = width * 0.32;

  for (let y = 0; y < height; y++) {
    const lineStart = y * lineSize;
    rawData[lineStart] = 0; // Filter None

    for (let x = 0; x < width; x++) {
      const pxOffset = lineStart + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Default background: #09090B
      let r = 9, g = 9, b = 11, a = 255;

      // Outer ring
      if (dist >= maxR - 4 && dist <= maxR) {
        r = 63; g = 63; b = 70;
      } else if (dist < maxR - 4 && dist > maxR * 0.4) {
        // Lens section with angle colors: Red (#E70006), Blue (#1C469B), Green (#63B21F)
        const angle = Math.atan2(dy, dx); // -pi to pi
        if (angle >= -Math.PI && angle < -Math.PI / 3) {
          // Blue sector
          r = 28; g = 70; b = 155;
        } else if (angle >= -Math.PI / 3 && angle < Math.PI / 3) {
          // Red sector
          r = 231; g = 0; b = 6;
        } else {
          // Green sector
          r = 99; g = 178; b = 31;
        }
      } else if (dist <= maxR * 0.4 && dist > maxR * 0.15) {
        // Dark lens core
        r = 18; g = 18; b = 22;
      } else if (dist <= maxR * 0.15) {
        // Lens shine
        r = 240; g = 240; b = 245;
      }

      // Brand Red recording light at top right
      const redLightDist = Math.sqrt(Math.pow(x - (cx + maxR * 0.8), 2) + Math.pow(y - (cy - maxR * 0.7), 2));
      if (redLightDist <= width * 0.035) {
        r = 231; g = 0; b = 6;
      }

      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const idatChunk = createChunk('IDAT', compressed);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const outDir = path.resolve('public');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), generatePng(192, 192));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), generatePng(512, 512));
fs.writeFileSync(path.join(outDir, 'pwa-maskable-512x512.png'), generatePng(512, 512, true));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), generatePng(180, 180));

console.log('Successfully generated PWA PNG icons!');
