// Ruban : fabrique les ambiances (pluie, feu) hors du fil principal, pour que l'écran ne fige jamais.
// Reçoit 'pluie' ou 'feu', renvoie 12 secondes qui bouclent sans couture (Float32Array transférée, sans copie).
'use strict';
const SR = 32000, LOOP = 12, FADE = 1;

/** Filtre biquad sur place : 'lp', 'hp' ou 'bp'. */
function biquad(x, type, f, q = 0.707) {
  const w = (2 * Math.PI * f) / SR, cs = Math.cos(w), a = Math.sin(w) / (2 * q), a0 = 1 + a;
  const b0 = (type === 'lp' ? (1 - cs) / 2 : type === 'hp' ? (1 + cs) / 2 : a) / a0;
  const b1 = (type === 'lp' ? 1 - cs : type === 'hp' ? -(1 + cs) : 0) / a0;
  const b2 = type === 'bp' ? -a / a0 : b0, a1 = (-2 * cs) / a0, a2 = (1 - a) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}
/** Instants d'un processus de Poisson (événements au hasard, `rate` par seconde). */
function events(n, rate, rnd, each) {
  for (let t = Math.max(1, Math.round((-Math.log(1 - rnd()) * SR) / rate)); t < n; t += Math.max(1, Math.round((-Math.log(1 - rnd()) * SR) / rate))) each(t);
}
/** Houle lente qui revient exactement à son point de départ à chaque boucle. */
const swell = (i, k, phase = 0) => Math.sin((2 * Math.PI * k * i) / (LOOP * SR) + phase);

/** Pluie douce : nappe, milliers de gouttes, quelques « plic » sur la vitre, grondement lointain. */
function rain(n, noise, rnd) {
  const bed = new Float32Array(n), drops = new Float32Array(n), low = new Float32Array(n), out = new Float32Array(n);
  for (let i = 0; i < n; i++) bed[i] = noise();
  biquad(biquad(bed, 'hp', 350), 'lp', 5200);
  events(n, 180, rnd, (t) => {
    const a = 0.05 + rnd() ** 3 * 0.6, len = Math.round(SR * (0.001 + rnd() * 0.003));
    for (let k = 0; k < len && t + k < n; k++) drops[t + k] += noise() * a * Math.exp((-4 * k) / len);
  });
  biquad(drops, 'bp', 3400, 0.8);
  events(n, 2.5, rnd, (t) => {
    const f = 1800 + rnd() * 2800, tau = SR * (0.006 + rnd() * 0.02), a = 0.03 + rnd() * 0.07;
    for (let k = 0, ph = 0; k < tau * 5 && t + k < n; k++) {
      ph += (2 * Math.PI * f * (1 + (0.25 * k) / (tau * 5))) / SR; // la goutte « monte » un peu
      drops[t + k] += a * Math.sin(ph) * Math.exp(-k / tau) * (1 - Math.exp(-k / 8));
    }
  });
  for (let i = 0, b = 0; i < n; i++) low[i] = b = 0.995 * b + noise() * 0.02;
  biquad(low, 'lp', 160);
  for (let i = 0; i < n; i++) out[i] = bed[i] * 0.16 * (1 + 0.18 * swell(i, 2) + 0.1 * swell(i, 5, 1)) + drops[i] + low[i] * 0.6;
  return out;
}

/** Feu de cheminée : souffle des flammes, crépitements en grappes, quelques braises qui éclatent. */
function fire(n, noise, rnd) {
  const roar = new Float32Array(n), crackle = new Float32Array(n), pops = new Float32Array(n), out = new Float32Array(n);
  for (let i = 0, b = 0; i < n; i++) roar[i] = b = 0.99 * b + noise() * 0.05;
  biquad(roar, 'lp', 380);
  events(n, 7, rnd, (t) => {
    for (let k = 0, at = t, count = 1 + Math.floor(rnd() * 5); k < count; k++, at += Math.round(SR * (0.001 + rnd() * 0.011))) {
      const a = 0.05 + rnd() ** 4 * 0.95, len = Math.round(SR * (0.0003 + rnd() * 0.0009));
      for (let j = 0; j < len && at + j < n; j++) crackle[at + j] += noise() * a * Math.exp((-3 * j) / len);
    }
  });
  biquad(crackle, 'hp', 1500);
  events(n, 0.35, rnd, (t) => {
    const tau = SR * (0.006 + rnd() * 0.014), a = 0.4 + rnd() * 0.4;
    for (let k = 0, ph = 0; k < tau * 6 && t + k < n; k++) {
      ph += (2 * Math.PI * 140) / SR;
      pops[t + k] += (noise() * 0.8 + Math.sin(ph) * 0.5) * a * Math.exp(-k / tau);
    }
  });
  biquad(pops, 'bp', 1200, 0.7);
  for (let i = 0; i < n; i++) {
    const breath = 1 + 0.25 * swell(i, 3) + 0.15 * swell(i, 7, 2);
    out[i] = roar[i] * 1.6 * breath + crackle[i] * 0.55 + pops[i];
  }
  return out;
}

/** LOOP secondes qui bouclent sans couture (fondu enchaîné de la fin sur le début), normalisées. */
function render(synth) {
  let seed = 20261213;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const noise = () => rnd() * 2 - 1;
  const n = LOOP * SR, f = FADE * SR;
  const x = synth(n + f, noise, rnd);
  const out = new Float32Array(n);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    out[i] = i < f ? x[i] * Math.sqrt(i / f) + x[n + i] * Math.sqrt(1 - i / f) : x[i];
    peak = Math.max(peak, Math.abs(out[i]));
  }
  for (let i = 0; i < n; i++) out[i] *= 0.85 / (peak || 1);
  return out;
}

self.onmessage = (e) => {
  const kind = e.data;
  if (kind !== 'pluie' && kind !== 'feu') return;
  const out = render(kind === 'pluie' ? rain : fire);
  self.postMessage({ kind, sr: SR, out }, [out.buffer]);
};
