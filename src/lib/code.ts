// Code d'accès de la version web : seule une empreinte salée (PBKDF2) est gardée, jamais le code lui-même.
export type CodeHash = { salt: string; hash: string };

export const CODE_LENGTH = 4;

const hex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');

async function derive(code: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 150_000 }, key, 256);
  return hex(bits);
}

export async function hashCode(code: string): Promise<CodeHash> {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await derive(code, salt) };
}

export async function checkCode(code: string, h: CodeHash): Promise<boolean> {
  const got = await derive(code, h.salt);
  let diff = got.length ^ h.hash.length;
  for (let i = 0; i < got.length && i < h.hash.length; i++) diff |= got.charCodeAt(i) ^ h.hash.charCodeAt(i);
  return diff === 0;
}

export const isCodeHash = (v: unknown): v is CodeHash =>
  !!v && typeof v === 'object' && /^[0-9a-f]{32}$/.test((v as CodeHash).salt) && /^[0-9a-f]{64}$/.test((v as CodeHash).hash);
