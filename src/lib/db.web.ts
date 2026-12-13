// Version web (appli installée depuis Safari) : même interface que db.ts, stockée dans IndexedDB.
import { uuid } from './id';
import { DEFAULT_SETTINGS, DEFAULT_STYLE, TRASH_DAYS, type Letter, type LetterPatch, type LetterStyle, type Settings } from './types';

const DB_NAME = 'ruban';
const LETTERS = 'letters';
const SETTINGS = 'settings';

let dbp: Promise<IDBDatabase> | null = null;

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}

function open(): Promise<IDBDatabase> {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains(LETTERS)) d.createObjectStore(LETTERS, { keyPath: 'id' });
      if (!d.objectStoreNames.contains(SETTINGS)) d.createObjectStore(SETTINGS);
    };
    r.onsuccess = async () => {
      const d = r.result;
      await migrateFromLocalStorage(d).catch(() => {});
      resolve(d);
    };
    r.onerror = () => reject(r.error);
  });
  // Demande au navigateur de ne pas effacer ces données en cas de manque de place.
  globalThis.navigator?.storage?.persist?.().catch(() => {});
  return dbp;
}

/** Reprend les lettres de l'ancien stockage (localStorage), une seule fois. */
async function migrateFromLocalStorage(d: IDBDatabase) {
  const ls = globalThis.localStorage;
  const raw = ls?.getItem('ruban.letters');
  const rawS = ls?.getItem('ruban.settings');
  if (!raw && !rawS) return;
  const tx = d.transaction([LETTERS, SETTINGS], 'readwrite');
  for (const l of JSON.parse(raw ?? '[]') as Letter[]) tx.objectStore(LETTERS).put({ ...DEFAULT_STYLE, ...l, photo: l.photo ?? null });
  const s = JSON.parse(rawS ?? '{}') as Record<string, unknown>;
  for (const k of Object.keys(s)) tx.objectStore(SETTINGS).put(s[k], k);
  await new Promise<void>((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
  ls?.removeItem('ruban.letters');
  ls?.removeItem('ruban.settings');
}

async function store(name: string, mode: IDBTransactionMode = 'readonly') {
  return (await open()).transaction(name, mode).objectStore(name);
}

const all = async () => (await req((await store(LETTERS)).getAll())) as Letter[];

export async function listLetters() {
  return (await all()).filter((l) => !l.deletedAt).sort((a, b) => b.createdAt - a.createdAt);
}
export async function listTrash() {
  return (await all()).filter((l) => l.deletedAt).sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
}
export async function getLetter(id: string) {
  const l = (await req((await store(LETTERS)).get(id))) as Letter | undefined;
  return l ? { ...DEFAULT_STYLE, ...l } : null;
}
export async function createLetter(style: LetterStyle) {
  const now = Date.now();
  const number = (await all()).reduce((m, l) => Math.max(m, l.number), 0) + 1;
  const letter: Letter = { id: uuid(), number, text: '', ...style, photo: null, createdAt: now, updatedAt: now, deletedAt: null };
  await req((await store(LETTERS, 'readwrite')).put(letter));
  return letter;
}
async function change(id: string, fn: (l: Letter) => Letter) {
  const l = await getLetter(id);
  if (l) await req((await store(LETTERS, 'readwrite')).put(fn(l)));
}
export async function updateLetter(id: string, patch: LetterPatch) {
  await change(id, (l) => ({ ...l, ...patch, updatedAt: Date.now() }));
}
export async function trashLetter(id: string) {
  await change(id, (l) => ({ ...l, deletedAt: Date.now() }));
}
export async function restoreLetter(id: string) {
  await change(id, (l) => ({ ...l, deletedAt: null }));
}
export async function purgeLetter(id: string) {
  await req((await store(LETTERS, 'readwrite')).delete(id));
}
export async function purgeOldTrash(): Promise<string[]> {
  const limit = Date.now() - TRASH_DAYS * 24 * 3600 * 1000;
  for (const l of await all()) if (l.deletedAt && l.deletedAt < limit) await purgeLetter(l.id);
  return [];
}
export async function getSettings(): Promise<Settings> {
  const st = await store(SETTINGS);
  const keys = (await req(st.getAllKeys())) as string[];
  const vals = await req(st.getAll());
  const s = { ...DEFAULT_SETTINGS } as Record<string, unknown>;
  keys.forEach((k, i) => { if (k in s) s[k] = vals[i]; });
  const out = s as Settings;
  out.defaults = { ...DEFAULT_STYLE, ...out.defaults };
  return out;
}
export async function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  await req((await store(SETTINGS, 'readwrite')).put(value, key));
}

/** Toutes les lettres (corbeille comprise), pour la copie de secours. */
export async function exportAll(): Promise<Letter[]> {
  return all();
}

/** Ajoute ou remplace des lettres depuis une copie de secours. */
export async function importAll(letters: Letter[]) {
  const st = await store(LETTERS, 'readwrite');
  for (const l of letters) st.put(l); // déjà vérifiées par sanitizeLetter
  await new Promise<void>((res, rej) => { st.transaction.oncomplete = () => res(); st.transaction.onerror = () => rej(st.transaction.error); });
}
