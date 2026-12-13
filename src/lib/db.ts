// Stockage local (SQLite) : les lettres vivent d'abord sur le téléphone.
import * as SQLite from 'expo-sqlite';
import { uuid } from './id';
import { DEFAULT_SETTINGS, DEFAULT_STYLE, TRASH_DAYS, type Letter, type LetterPatch, type LetterStyle, type Settings } from './types';

type Row = {
  id: string; number: number; text: string; paper: string; ink: string; flower: string;
  finish: string | null; machine: string | null; scale: number | null; photo: string | null;
  created_at: number; updated_at: number; deleted_at: number | null;
};

const COLUMNS: Record<string, string> = {
  text: 'text', paper: 'paper', ink: 'ink', flower: 'flower', finish: 'finish', machine: 'machine', scale: 'scale', photo: 'photo',
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function db() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const d = await SQLite.openDatabaseAsync('ruban.db');
      await d.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS letters (
          id TEXT PRIMARY KEY NOT NULL,
          number INTEGER NOT NULL,
          text TEXT NOT NULL DEFAULT '',
          paper TEXT NOT NULL,
          ink TEXT NOT NULL,
          flower TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL,
          deleted_at INTEGER
        );
        CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      `);
      // Migration phase 2 : nouvelles colonnes
      const cols = await d.getAllAsync<{ name: string }>('PRAGMA table_info(letters)');
      const have = new Set(cols.map((c) => c.name));
      const add: [string, string][] = [
        ['finish', "TEXT NOT NULL DEFAULT 'original'"],
        ['machine', "TEXT NOT NULL DEFAULT 'anthracite'"],
        ['scale', 'REAL NOT NULL DEFAULT 1'],
        ['photo', 'TEXT'],
      ];
      for (const [name, type] of add) {
        if (!have.has(name)) await d.execAsync(`ALTER TABLE letters ADD COLUMN ${name} ${type}`);
      }
      return d;
    })();
  }
  return dbPromise;
}

const toLetter = (r: Row): Letter => ({
  id: r.id, number: r.number, text: r.text,
  paper: r.paper as Letter['paper'], ink: r.ink as Letter['ink'], flower: r.flower as Letter['flower'],
  finish: (r.finish ?? DEFAULT_STYLE.finish) as Letter['finish'],
  machine: (r.machine ?? DEFAULT_STYLE.machine) as Letter['machine'],
  scale: r.scale ?? 1, photo: r.photo,
  createdAt: r.created_at, updatedAt: r.updated_at, deletedAt: r.deleted_at,
});

export async function listLetters(): Promise<Letter[]> {
  const rows = await (await db()).getAllAsync<Row>(
    'SELECT * FROM letters WHERE deleted_at IS NULL ORDER BY created_at DESC');
  return rows.map(toLetter);
}

export async function listTrash(): Promise<Letter[]> {
  const rows = await (await db()).getAllAsync<Row>(
    'SELECT * FROM letters WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC');
  return rows.map(toLetter);
}

export async function getLetter(id: string): Promise<Letter | null> {
  const row = await (await db()).getFirstAsync<Row>('SELECT * FROM letters WHERE id = ?', id);
  return row ? toLetter(row) : null;
}

export async function createLetter(style: LetterStyle): Promise<Letter> {
  const d = await db();
  const max = await d.getFirstAsync<{ n: number | null }>('SELECT MAX(number) AS n FROM letters');
  const now = Date.now();
  const letter: Letter = { id: uuid(), number: (max?.n ?? 0) + 1, text: '', ...style, photo: null,
    createdAt: now, updatedAt: now, deletedAt: null };
  await d.runAsync(
    `INSERT INTO letters (id, number, text, paper, ink, flower, finish, machine, scale, photo, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    letter.id, letter.number, '', letter.paper, letter.ink, letter.flower, letter.finish, letter.machine,
    letter.scale, null, now, now);
  return letter;
}

export async function updateLetter(id: string, patch: LetterPatch): Promise<void> {
  const keys = (Object.keys(patch) as (keyof LetterPatch)[]).filter((k) => COLUMNS[k]);
  if (!keys.length) return;
  const sets = keys.map((k) => `${COLUMNS[k]} = ?`).join(', ');
  await (await db()).runAsync(
    `UPDATE letters SET ${sets}, updated_at = ? WHERE id = ?`,
    ...keys.map((k) => (patch[k] ?? null) as string | number | null), Date.now(), id);
}

/** Met à la corbeille. */
export async function trashLetter(id: string): Promise<void> {
  await (await db()).runAsync('UPDATE letters SET deleted_at = ? WHERE id = ?', Date.now(), id);
}

export async function restoreLetter(id: string): Promise<void> {
  await (await db()).runAsync('UPDATE letters SET deleted_at = NULL WHERE id = ?', id);
}

/** Supprime définitivement. */
export async function purgeLetter(id: string): Promise<void> {
  await (await db()).runAsync('DELETE FROM letters WHERE id = ?', id);
}

/** Efface les lettres restées plus de 30 jours dans la corbeille. Renvoie leurs photos à supprimer. */
export async function purgeOldTrash(): Promise<string[]> {
  const d = await db();
  const limit = Date.now() - TRASH_DAYS * 24 * 3600 * 1000;
  const old = await d.getAllAsync<{ photo: string | null }>(
    'SELECT photo FROM letters WHERE deleted_at IS NOT NULL AND deleted_at < ?', limit);
  await d.runAsync('DELETE FROM letters WHERE deleted_at IS NOT NULL AND deleted_at < ?', limit);
  return old.map((o) => o.photo).filter((p): p is string => !!p);
}

export async function getSettings(): Promise<Settings> {
  const rows = await (await db()).getAllAsync<{ key: string; value: string }>('SELECT * FROM settings');
  const s: Settings = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    if (r.key in s) (s as Record<string, unknown>)[r.key] = JSON.parse(r.value);
  }
  s.defaults = { ...DEFAULT_STYLE, ...s.defaults };
  return s;
}

export async function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]): Promise<void> {
  await (await db()).runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key, JSON.stringify(value));
}

/** Toutes les lettres (corbeille comprise), pour la copie de secours. */
export async function exportAll(): Promise<Letter[]> {
  const rows = await (await db()).getAllAsync<Row>('SELECT * FROM letters');
  return rows.map(toLetter);
}

/** Ajoute ou remplace des lettres depuis une copie de secours. */
export async function importAll(letters: Letter[]) {
  const d = await db();
  for (const l of letters) {
    await d.runAsync(
      `INSERT OR REPLACE INTO letters (id, number, text, paper, ink, flower, finish, machine, scale, photo, created_at, updated_at, deleted_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      l.id, l.number, l.text, l.paper, l.ink, l.flower, l.finish ?? 'original', l.machine ?? 'anthracite', l.scale ?? 1,
      null, l.createdAt, l.updatedAt, l.deletedAt);
  }
}
