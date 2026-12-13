// Sons de frappe et retours tactiles.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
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
type SoundName = keyof typeof SOURCES;

const POOL = 3; // plusieurs lecteurs par son pour les frappes rapides
let pools: Record<SoundName, AudioPlayer[]> | null = null;
const cursor: Partial<Record<SoundName, number>> = {};

let soundOn = true;
let hapticsOn = true;
let bellOn = true;

export function configureFeedback(opts: { sound: boolean; haptics: boolean; bell: boolean }) {
  soundOn = opts.sound;
  hapticsOn = opts.haptics;
  bellOn = opts.bell;
}

export async function initSounds() {
  if (pools) return;
  try {
    await setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' });
  } catch {}
  const p = {} as Record<SoundName, AudioPlayer[]>;
  (Object.keys(SOURCES) as SoundName[]).forEach((name) => {
    const count = name.startsWith('key') || name === 'space' || name === 'back' ? POOL : 1;
    p[name] = Array.from({ length: count }, () => {
      const pl = createAudioPlayer(SOURCES[name]);
      pl.volume = name === 'bell' ? 0.45 : name === 'return' ? 0.6 : 0.7;
      return pl;
    });
  });
  pools = p;
}

function play(name: SoundName) {
  if (!soundOn || !pools) return;
  const list = pools[name];
  const i = ((cursor[name] ?? -1) + 1) % list.length;
  cursor[name] = i;
  const pl = list[i];
  try {
    pl.seekTo(0);
    pl.play();
  } catch {}
}

function tap(style: Haptics.ImpactFeedbackStyle) {
  if (!hapticsOn || Platform.OS === 'web') return;
  Haptics.impactAsync(style).catch(() => {});
}

/** Fond sonore : disponible dans la version web pour l'instant. */
export const CAN_AMBIANCE = false;
export function setAmbiance(_kind: Ambiance) {}

const KEYS = ['key1', 'key2', 'key3', 'key4', 'key5', 'key6'] as const;
let keyVariant = 0;
export const feedback = {
  /** pan : position du chariot, de -1 (gauche) à 1 (droite) ; utilisé par la version web. */
  key(_pan = 0) {
    keyVariant = (keyVariant + 1 + ((Math.random() * 4) | 0)) % KEYS.length; // jamais deux fois le même son
    play(KEYS[keyVariant]);
    tap(Haptics.ImpactFeedbackStyle.Light);
  },
  space() {
    play('space');
    tap(Haptics.ImpactFeedbackStyle.Soft);
  },
  back() {
    play('back');
    tap(Haptics.ImpactFeedbackStyle.Soft);
  },
  bell() {
    if (bellOn) play('bell');
  },
  carriageReturn() {
    play('return');
    tap(Haptics.ImpactFeedbackStyle.Medium);
  },
  select() {
    if (hapticsOn && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
  },
};
