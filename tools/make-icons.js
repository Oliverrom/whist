// Generates icon-192.png and icon-512.png (green felt, cream card, black spade). Run: node tools/make-icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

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
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t)));
const goldAt = (x, y) => { // diagonal gold gradient like the in-app logo
  const t = (x + y) / 2;
  return t < 0.5 ? mix([246, 223, 146], [217, 172, 74], t * 2) : mix([217, 172, 74], [168, 122, 38], (t - 0.5) * 2);
};

// Gold-rimmed green coin with a gold spade, on full-bleed green (works as a maskable icon).
function pixel(x, y) { // x,y in 0..1
  const bgTop = [30, 90, 60], bgBot = [12, 43, 29];
  const d = Math.hypot(x - 0.5, y - 0.5);
  if (d > 0.40) return mix(bgTop, bgBot, y);
  if (d > 0.355) return goldAt(x, y);
  // spade = upside-down heart curve (x²+y²-1)³ - x²y³ <= 0, plus a flared stem
  const S = 0.145;
  const sx = (x - 0.5) / S, sy = (y - 0.445) / S;
  const body = (sx * sx + sy * sy - 1) ** 3 - sx * sx * sy ** 3 <= 0;
  const stem = sy >= 0.6 && sy < 1.75 && Math.abs(sx) < 0.06 + (sy - 0.6) * 0.5;
  if (body || stem) return goldAt(x, y);
  return mix([40, 112, 74], [15, 51, 34], (y - 0.15) / 0.7);
}

function png(size) {
  const ss = 3; // supersampling
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let acc = [0, 0, 0];
      for (let i = 0; i < ss; i++) for (let j = 0; j < ss; j++) {
        const p = pixel((x + (i + 0.5) / ss) / size, (y + (j + 0.5) / ss) / size);
        acc = acc.map((v, k) => v + p[k]);
      }
      const o = y * (size * 3 + 1) + 1 + x * 3;
      acc.forEach((v, k) => (raw[o + k] = Math.round(v / (ss * ss))));
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const s of [192, 512]) fs.writeFileSync(path.join(__dirname, '..', `icon-${s}.png`), png(s));
console.log('icons written');
