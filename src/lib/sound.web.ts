// Sons, version web : Web Audio (latence faible, frappes qui se chevauchent), légère variation à chaque frappe,
// et fonds sonores (pluie, feu de cheminée) générés sur le téléphone : aucun fichier à télécharger.
import { Asset } from 'expo-asset';
import type { Ambiance } from './types';

const SOURCES = {
  key1: require('../../assets/sounds/key1.wav'),
  key2: require('../../assets/sounds/key2.wav'),
  key3: require('../../assets/sounds/key3.wav'),
  key4: require('../../assets/sounds/key4.wav'),
  key5: require('../../assets/sounds/key5.wav'),
  key6: require('../../assets/sounds/key6.wav'),
  space: require('../../assets/sounds/space.wav'),
  back: require('../../assets/sounds/back.wav'),
  bell: require('../../assets/sounds/bell.wav'),
  return: require('../../assets/sounds/return.wav'),
};
type Name = keyof typeof SOURCES;
const KEYS = ['key1', 'key2', 'key3', 'key4', 'key5', 'key6'] as const;
const VOLUME: Partial<Record<Name, number>> = { space: 0.7, back: 0.6, bell: 0.4, return: 0.65 };
const AMBIANCE_VOLUME = { pluie: 0.32, feu: 0.42 };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buffers: Partial<Record<Name, AudioBuffer>> = {};
let soundOn = true;
let bellOn = true;

export function configureFeedback(o: { sound: boolean; haptics: boolean; bell: boolean }) {
  soundOn = o.sound;
  bellOn = o.bell;
}

function audio() {
  if (ctx || typeof window === 'undefined') return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  // iPhone : jouer même en mode silencieux, comme une vraie machine
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
  ctx = new AC({ latencyHint: 'interactive' });
  master = ctx.createGain();
  master.connect(ctx.destination);
  // Safari n'autorise le son qu'après un geste : on relance à chaque toucher tant qu'il est suspendu.
  const wake = () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); };
  for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend().catch(() => {}); else wake(); });
  return ctx;
}

export async function initSounds() {
  const c = audio();
  if (!c) return;
  await Promise.all((Object.keys(SOURCES) as Name[]).map(async (n) => {
    try {
      const data = await (await fetch(Asset.fromModule(SOURCES[n]).uri)).arrayBuffer();
      buffers[n] = await c.decodeAudioData(data);
    } catch { /* son manquant : on se tait */ }
  }));
}

function play(name: Name, pan = 0, sweep = 0) {
  const c = ctx, b = buffers[name];
  if (!soundOn || !c || !master || !b || c.state !== 'running') return;
  const src = c.createBufferSource();
  src.buffer = b;
  src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.05; // aucune frappe identique
  const g = c.createGain();
  g.gain.value = (VOLUME[name] ?? 0.75) * (0.85 + Math.random() * 0.15);
  src.connect(g);
  if (c.createStereoPanner && (pan || sweep)) {
    const p = c.createStereoPanner();
    p.pan.setValueAtTime(pan, c.currentTime);
    if (sweep) p.pan.linearRampToValueAtTime(pan + sweep, c.currentTime + 0.37); // le chariot traverse
    g.connect(p).connect(master);
  } else g.connect(master);
  src.start();
}

let keyVariant = 0;
export const feedback = {
  key(pan = 0) {
    keyVariant = (keyVariant + 1 + ((Math.random() * 4) | 0)) % KEYS.length;
    play(KEYS[keyVariant], pan * 0.25);
  },
  space() { play('space'); },
  back() { play('back'); },
  bell() { if (bellOn) play('bell', 0.2); },
  carriageReturn() { play('return', 0.3, -0.6); },
  select() {},
};

// ---------- fonds sonores ----------
export const CAN_AMBIANCE = true;
let current: { kind: Ambiance; src: AudioBufferSourceNode; gain: GainNode } | null = null;
const made: Partial<Record<Ambiance, AudioBuffer>> = {};
let wanted: Ambiance = 'aucune';
let worker: Worker | null = null;

// Pluie et feu sont fabriqués par un worker (public/ambiance-worker.js) : le calcul ne fige jamais l'écran.
function maker(c: AudioContext) {
  const w = new Worker('/ambiance-worker.js');
  w.onmessage = (e: MessageEvent<{ kind: 'pluie' | 'feu'; sr: number; out: Float32Array<ArrayBuffer> }>) => {
    const { kind, sr, out } = e.data;
    const b = c.createBuffer(1, out.length, sr);
    b.copyToChannel(out, 0);
    made[kind] = b;
    if (wanted === kind && current?.kind !== kind) loop(c, kind, b);
  };
  return w;
}

function loop(c: AudioContext, kind: 'pluie' | 'feu', buffer: AudioBuffer) {
  if (!master) return;
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0, c.currentTime);
  gain.gain.setTargetAtTime(AMBIANCE_VOLUME[kind], c.currentTime, 0.8); // fondu d'entrée
  src.connect(gain).connect(master);
  src.start();
  current = { kind, src, gain };
}

export function setAmbiance(kind: Ambiance) {
  const c = audio();
  if (!c || !master || current?.kind === kind) return;
  const asked = wanted;
  wanted = kind;
  if (current) {
    const old = current;
    old.gain.gain.setTargetAtTime(0, c.currentTime, 0.4);
    setTimeout(() => { try { old.src.stop(); } catch { /* déjà arrêté */ } }, 2500);
    current = null;
  }
  if (kind === 'aucune') return;
  const ready = made[kind];
  if (ready) loop(c, kind, ready);
  else if (asked !== kind) (worker ??= maker(c)).postMessage(kind);
}
