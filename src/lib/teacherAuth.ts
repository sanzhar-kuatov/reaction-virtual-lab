/**
 * Teacher access on a shared device.
 *
 * The password is never stored: only a salted PBKDF2-SHA-256 hash (Web Crypto). A one-time
 * recovery code (also stored only as a hash) lets the teacher set a new password.
 * Repeated wrong attempts lock the form for a while. The teacher session ends when the tab is
 * closed, on «Шығу», or after a period of inactivity.
 *
 * Limitation: everything runs in the browser. Someone with developer tools and full access to the
 * browser profile can still read or wipe local data; real protection needs a server (docs/BACKEND_OPTION.md).
 */
export interface TeacherAuth {
  salt: string;
  hash: string;
  iterations: number;
  recoverySalt: string;
  recoveryHash: string;
  createdAt: string;
}

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_FAILED = 5;
export const LOCK_MS = 5 * 60 * 1000;
export const SESSION_IDLE_MS = 30 * 60 * 1000;
const ITERATIONS = 210_000;

const toHex = (buf: ArrayBuffer | Uint8Array) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string) => new Uint8Array(hex.match(/.{2}/g)!.map((h) => parseInt(h, 16)));

export function randomHex(bytes = 16) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return toHex(a);
}

export async function derive(secret: string, saltHex: string, iterations = ITERATIONS): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations }, key, 256);
  return toHex(bits);
}

/** Constant-time comparison of two hex strings. */
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Readable recovery code: 4 groups of 4 characters without look-alike letters. */
export function makeRecoveryCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  const chars = [...a].map((x) => alphabet[x % alphabet.length]).join('');
  return chars.match(/.{4}/g)!.join('-');
}
const normCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');

export function passwordProblem(pw: string, confirm: string): string | null {
  if (pw.length < MIN_PASSWORD_LENGTH) return 'short';
  if (pw !== confirm) return 'mismatch';
  return null;
}

export async function createAuth(password: string, iterations = ITERATIONS): Promise<{ auth: TeacherAuth; recoveryCode: string }> {
  const salt = randomHex();
  const recoverySalt = randomHex();
  const recoveryCode = makeRecoveryCode();
  return {
    recoveryCode,
    auth: {
      salt,
      hash: await derive(password, salt, iterations),
      iterations,
      recoverySalt,
      recoveryHash: await derive(normCode(recoveryCode), recoverySalt, iterations),
      createdAt: new Date().toISOString(),
    },
  };
}

export async function verifyPassword(auth: TeacherAuth, password: string) {
  return same(await derive(password, auth.salt, auth.iterations), auth.hash);
}

export async function verifyRecovery(auth: TeacherAuth, code: string) {
  return same(await derive(normCode(code), auth.recoverySalt, auth.iterations), auth.recoveryHash);
}
