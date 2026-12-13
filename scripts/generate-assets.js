// Génère les assets originaux de l'appli : texture de papier (PNG) et sons de frappe (WAV).
// Tout est procédural : aucun fichier tiers. Lancer : node scripts/generate-assets.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

let seed = 1337;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

// ---------- PNG ----------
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
function writePNG(file, w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]));
}

// Bruit de valeur tileable
function tileNoise(size, cell) {
  const g = []; const n = size / cell;
  for (let i = 0; i < n * n; i++) g.push(rand());
  const at = (x, y) => g[((y % n + n) % n) * n + ((x % n + n) % n)];
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = sm(fx - x0), ty = sm(fy - y0);
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx;
    return a + (b - a) * ty;
  };
}

function paperTexture() {
  const S = 256, buf = Buffer.alloc(S * S * 4);
  const big = tileNoise(S, 64), mid = tileNoise(S, 16), small = tileNoise(S, 4);
  const field = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    field[y * S + x] = 0.5 * big(x, y) + 0.3 * mid(x, y) + 0.2 * small(x, y) + (rand() - 0.5) * 0.35;
  }
  // fibres : petits segments courbes
  for (let f = 0; f < 170; f++) {
    let x = rand() * S, y = rand() * S, a = rand() * Math.PI * 2;
    const len = 6 + rand() * 22, dark = rand() < 0.6;
    for (let s = 0; s < len; s++) {
      a += (rand() - 0.5) * 0.5; x += Math.cos(a); y += Math.sin(a);
      const i = ((Math.floor(y) % S + S) % S) * S + ((Math.floor(x) % S + S) % S);
      field[i] += dark ? 0.22 : -0.22;
    }
  }
  // petites impuretés (points d'encre et de fibre)
  for (let k = 0; k < 18; k++) {
    const cx = Math.floor(rand() * S), cy = Math.floor(rand() * S), big = rand() < 0.08;
    for (let dy = -1; dy <= (big ? 1 : 0); dy++) for (let dx = -1; dx <= (big ? 1 : 0); dx++) {
      if (!big && (dx || dy) && rand() < 0.6) continue;
      field[((cy + dy + S) % S) * S + ((cx + dx + S) % S)] += 2.2;
    }
  }
  for (let i = 0; i < S * S; i++) {
    const v = field[i] - 0.5; // >0 : plus sombre, <0 : plus clair
    if (v >= 0) { buf[i * 4] = 92; buf[i * 4 + 1] = 70; buf[i * 4 + 2] = 44; }
    else { buf[i * 4] = 255; buf[i * 4 + 1] = 252; buf[i * 4 + 2] = 240; }
    buf[i * 4 + 3] = Math.min(235, Math.round(Math.abs(v) * (v > 1 ? 60 : 40)));
  }
  writePNG(path.join(__dirname, '../assets/textures/paper.png'), S, S, buf);
}

// ---------- WAV ----------
// Synthèse physique simplifiée d'une machine à écrire : chaque son est la somme de chocs (bruit filtré très court)
// et de résonances amorties (barre de caractère, rouleau, bâti), passée dans une petite acoustique de pièce.
const SR = 44100;
function writeWAV(file, samples) {
  const peak = samples.reduce((m, s) => Math.max(m, Math.abs(s)), 0) || 1;
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.round((s / peak) * 0.9 * 32767), i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, data]));
}
const buffer = (sec) => new Float32Array(Math.round(sec * SR));
const r = (a, b) => a + (b - a) * rand();

/** Filtre biquad (RBJ) : 'lp', 'hp' ou 'bp'. */
function filter(x, type, f, q = 0.707) {
  const w = (2 * Math.PI * f) / SR, cs = Math.cos(w), a = Math.sin(w) / (2 * q);
  let b0, b1, b2;
  if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; }
  else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; }
  else { b0 = a; b1 = 0; b2 = -a; }
  const a0 = 1 + a, a1 = -2 * cs / a0, a2 = (1 - a) / a0;
  b0 /= a0; b1 /= a0; b2 /= a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}
/** Choc : bruit filtré, attaque instantanée, déclin exponentiel. */
function hit(out, t0, { gain = 1, type = 'hp', f = 1000, q = 0.7, decay = 0.001 }) {
  const len = Math.round(decay * 7 * SR), b = new Float32Array(len);
  for (let i = 0; i < len; i++) b[i] = (rand() * 2 - 1) * Math.exp(-i / (decay * SR));
  filter(b, type, f, q);
  const s = Math.round(t0 * SR);
  for (let i = 0; i < len && s + i < out.length; i++) out[s + i] += b[i] * gain;
}
/** Résonance amortie ; drop > 0 : la hauteur chute au moment du choc (rouleau en caoutchouc). */
function ring(out, t0, f, gain, decay, drop = 0) {
  const s = Math.round(t0 * SR), len = Math.round(decay * 7 * SR);
  let ph = 0;
  for (let i = 0; i < len && s + i < out.length; i++) {
    const t = i / SR;
    ph += (2 * Math.PI * f * (1 + drop * Math.exp(-t / 0.004))) / SR;
    out[s + i] += Math.sin(ph) * gain * (1 - Math.exp(-t / 0.0002)) * Math.exp(-t / decay);
  }
}
/** Petite pièce : quelques réflexions précoces puis une queue diffuse, mélangées au son sec. */
function room(dry, mix = 0.12) {
  const taps = [[0.0031, 0.5], [0.0053, 0.36], [0.0079, 0.26], [0.0112, 0.18]];
  const tail = new Float32Array(Math.round(0.11 * SR));
  for (let i = 0; i < tail.length; i++) tail[i] = (rand() * 2 - 1) * 0.12 * Math.exp(-i / (0.028 * SR));
  filter(tail, 'lp', 4500);
  const t0 = Math.round(0.012 * SR);
  const wet = new Float32Array(dry.length);
  for (let i = 0; i < dry.length; i++) {
    const v = dry[i];
    if (!v) continue;
    for (const [d, g] of taps) { const j = i + Math.round(d * SR); if (j < wet.length) wet[j] += v * g; }
    for (let k = 0; k < tail.length && i + t0 + k < wet.length; k++) wet[i + t0 + k] += v * tail[k];
  }
  filter(wet, 'lp', 6000);
  for (let i = 0; i < dry.length; i++) dry[i] += wet[i] * mix;
  return dry;
}
function fadeOut(out, ms = 10) {
  const n = Math.round((ms / 1000) * SR);
  for (let i = 0; i < n; i++) out[out.length - 1 - i] *= i / n;
  return out;
}

/** Frappe : touche, barre qui claque sur le rouleau, chariot qui avance d'un cran, barre qui retombe. */
function keySound() {
  const out = buffer(0.17), t = 0.003, metal = r(2050, 2350);
  hit(out, 0, { gain: 0.1, type: 'bp', f: r(1800, 2600), q: 1.2, decay: 0.0012 }); // doigt sur la touche
  hit(out, t, { gain: 1, type: 'hp', f: r(900, 1400), decay: r(0.0007, 0.0011) }); // claquement
  hit(out, t, { gain: 0.8, type: 'bp', f: r(2800, 3800), q: 1.4, decay: r(0.0018, 0.0026) });
  hit(out, t, { gain: 0.9, type: 'lp', f: r(420, 520), decay: r(0.0025, 0.0035) }); // le rouleau encaisse
  ring(out, t, r(150, 185), 0.2, r(0.007, 0.01), 0.35);
  ring(out, t, r(620, 780), 0.12, r(0.005, 0.008)); // corps
  [[1, 0.07, 0.018], [1.63, 0.05, 0.012], [2.41, 0.035, 0.009]].forEach(([k, g, d]) => ring(out, t, metal * k, g, d));
  const te = t + r(0.016, 0.022); // échappement
  hit(out, te, { gain: 0.3, type: 'bp', f: r(4800, 6000), q: 2, decay: 0.0008 });
  ring(out, te, r(4200, 4700), 0.04, 0.005);
  const tr = r(0.055, 0.075); // la barre retombe sur son feutre
  ring(out, tr, r(260, 320), 0.09, 0.008, 0.2);
  hit(out, tr + 0.002, { gain: 0.07, type: 'bp', f: 2000, q: 1, decay: 0.001 });
  return room(fadeOut(out), 0.1);
}
function spaceSound() {
  const out = buffer(0.16);
  hit(out, 0, { gain: 0.6, type: 'lp', f: 2600, decay: 0.0025 });
  hit(out, 0.001, { gain: 0.9, type: 'lp', f: 380, decay: 0.005 }); // la grande barre
  ring(out, 0.001, r(100, 120), 0.25, 0.012, 0.3);
  ring(out, 0.001, r(380, 450), 0.14, 0.01);
  hit(out, 0.019, { gain: 0.3, type: 'bp', f: 5200, q: 2, decay: 0.0008 });
  ring(out, 0.07, 210, 0.12, 0.01, 0.2);
  hit(out, 0.072, { gain: 0.06, type: 'bp', f: 1800, decay: 0.001 });
  return room(fadeOut(out), 0.1);
}
function backSound() {
  const out = buffer(0.12);
  hit(out, 0, { gain: 0.6, type: 'bp', f: 2600, q: 1.4, decay: 0.0015 });
  hit(out, 0, { gain: 0.6, type: 'lp', f: 450, decay: 0.003 });
  ring(out, 0, 170, 0.18, 0.009, 0.3);
  hit(out, 0.012, { gain: 0.35, type: 'bp', f: 5000, q: 2, decay: 0.0008 }); // cliquet
  ring(out, 0.012, 1900, 0.05, 0.02);
  return room(fadeOut(out), 0.1);
}
function bellSound() {
  const out = buffer(1.8), f = 2640;
  hit(out, 0, { gain: 0.3, type: 'bp', f: 6000, q: 1.5, decay: 0.0007 }); // le marteau
  // partiels d'une petite cloche d'acier ; deux modes voisins font « chanter » la note
  [[1, 1, 0.9], [1.0016, 0.55, 0.75], [2.32, 0.28, 0.33], [4.25, 0.11, 0.14], [0.51, 0.04, 0.4]].forEach(([k, g, d]) => ring(out, 0.0005, f * k, g, d));
  return room(fadeOut(out, 60), 0.08);
}
/** Retour chariot : levier, interligne à cliquet, chariot qui glisse, butée de marge. */
function returnSound() {
  const out = buffer(0.62);
  hit(out, 0, { gain: 0.55, type: 'bp', f: 2400, q: 1.2, decay: 0.002 });
  ring(out, 0, 1750, 0.08, 0.03); ring(out, 0, 2900, 0.05, 0.02);
  [0.012, 0.024, 0.036].forEach((t, k) => { hit(out, t, { gain: 0.55 - k * 0.08, type: 'bp', f: 4200, q: 1.8, decay: 0.0009 }); ring(out, t, 300, 0.05, 0.006); });
  // glissement : frottement à hauteur variable, roulement et crémaillère qui cliquette de plus en plus vite
  const s0 = Math.round(0.05 * SR), len = Math.round(0.31 * SR), slide = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const x = i / len;
    slide[i] = (rand() * 2 - 1) * Math.sin(Math.PI * Math.min(1, x * 1.15)) * (1 - 0.35 * (0.5 + 0.5 * Math.sin((2 * Math.PI * 180 * i) / SR)));
  }
  filter(filter(slide, 'bp', 1100, 1.6), 'hp', 500);
  for (let i = 0; i < len; i++) out[s0 + i] += slide[i] * 0.24;
  for (let t = 0.06, gap = 0.014; t < 0.36; t += gap, gap = Math.max(0.006, gap * 0.94)) hit(out, t, { gain: r(0.05, 0.1), type: 'bp', f: 5500, q: 2, decay: 0.0006 });
  // butée
  hit(out, 0.37, { gain: 1, type: 'hp', f: 700, decay: 0.0012 });
  hit(out, 0.37, { gain: 1, type: 'lp', f: 300, decay: 0.008 });
  ring(out, 0.37, 105, 0.45, 0.035, 0.3);
  [[1150, 0.12, 0.06], [1930, 0.09, 0.045], [2750, 0.06, 0.03]].forEach(([fr, g, d]) => ring(out, 0.37, fr, g, d));
  hit(out, 0.395, { gain: 0.25, type: 'bp', f: 3000, decay: 0.001 }); ring(out, 0.395, 120, 0.25, 0.02);
  return room(fadeOut(out, 30), 0.14);
}

paperTexture();
const dir = path.join(__dirname, '../assets/sounds');
for (const f of fs.readdirSync(dir)) if (f.endsWith('.wav')) fs.unlinkSync(path.join(dir, f));
for (let v = 1; v <= 6; v++) writeWAV(path.join(dir, `key${v}.wav`), keySound());
writeWAV(path.join(dir, 'space.wav'), spaceSound());
writeWAV(path.join(dir, 'back.wav'), backSound());
writeWAV(path.join(dir, 'bell.wav'), bellSound());
writeWAV(path.join(dir, 'return.wav'), returnSound());
console.log('Assets générés.');
