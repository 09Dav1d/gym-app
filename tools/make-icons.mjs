// Erzeugt die App-Icons (PNG) ohne zusätzliche Bibliotheken.
// Aufruf:  node tools/make-icons.mjs
//
// Wie es funktioniert:
//  1. Für jedes Pixel wird berechnet, ob es in einer Form liegt
//     (abgerundete Rechtecke = Hantel). Für glatte Kanten wird jedes Pixel
//     4×4-mal abgetastet ("Supersampling") und der Mittelwert genommen.
//  2. Die Pixel werden als PNG gespeichert: Kopf + IHDR (Größe) +
//     IDAT (zlib-komprimierte Pixel) + IEND. CRC = Prüfsumme pro Block.

import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const BLUE = [0, 122, 255];   // iOS-Systemblau #007AFF
const WHITE = [255, 255, 255];

// Abgerundetes Rechteck: Mittelpunkt (cx, cy), halbe Breite/Höhe, Radius
function inRoundRect(x, y, cx, cy, hw, hh, r) {
  const dx = Math.max(Math.abs(x - cx) - (hw - r), 0);
  const dy = Math.max(Math.abs(y - cy) - (hh - r), 0);
  return dx * dx + dy * dy <= r * r;
}

// Hantel in Einheitskoordinaten (0..1), leicht schräg gestellt
function inDumbbell(u, v) {
  const a = -Math.PI / 4;                       // 45° Drehung
  const x = 0.5 + (u - 0.5) * Math.cos(a) - (v - 0.5) * Math.sin(a);
  const y = 0.5 + (u - 0.5) * Math.sin(a) + (v - 0.5) * Math.cos(a);
  return (
    inRoundRect(x, y, 0.5, 0.5, 0.20, 0.035, 0.03) ||   // Stange
    inRoundRect(x, y, 0.27, 0.5, 0.045, 0.17, 0.03) ||  // innere Scheiben
    inRoundRect(x, y, 0.73, 0.5, 0.045, 0.17, 0.03) ||
    inRoundRect(x, y, 0.19, 0.5, 0.035, 0.12, 0.025) || // äußere Scheiben
    inRoundRect(x, y, 0.81, 0.5, 0.035, 0.12, 0.025)
  );
}

function render(size, scale) {
  const S = 4;                                   // 4×4 Abtastpunkte pro Pixel
  const rows = [];
  for (let py = 0; py < size; py++) {
    const row = [0];                             // Filter-Byte 0 pro Zeile
    for (let px = 0; px < size; px++) {
      let hit = 0;
      for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
        // scale < 1 verkleinert die Hantel (Sicherheitsabstand bei "maskable")
        const u = 0.5 + ((px + (sx + 0.5) / S) / size - 0.5) / scale;
        const v = 0.5 + ((py + (sy + 0.5) / S) / size - 0.5) / scale;
        if (inDumbbell(u, v)) hit++;
      }
      const t = hit / (S * S);
      for (let c = 0; c < 3; c++) row.push(Math.round(BLUE[c] * (1 - t) + WHITE[c] * t));
    }
    rows.push(Buffer.from(row));
  }
  return png(size, Buffer.concat(rows));
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const b of buf) {
    c = (crc ^ b) & 0xff;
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

function png(size, raw) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2;            // 8 Bit, RGB (ohne Transparenz – iOS mag das)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = new URL('../app/icons/', import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL('apple-touch-icon.png', out), render(180, 1));
writeFileSync(new URL('icon-192.png', out), render(192, 1));
writeFileSync(new URL('icon-512.png', out), render(512, 1));
writeFileSync(new URL('icon-maskable-512.png', out), render(512, 0.8));
console.log('Icons erzeugt in app/icons/');
