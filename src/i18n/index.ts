/**
 * Interface language: Kazakh (source text, default) or Russian.
 *
 * Every visible string is written in Kazakh and wrapped in tr(). Russian translations live in
 * ./ru/*.ts, keyed by a short hash of the Kazakh text (see hashText). A missing translation
 * falls back to Kazakh; tests/unit/i18n.test.ts fails if any tr() string has no Russian entry.
 *
 * The language is read once at start-up; switching it saves the choice and reloads the page,
 * so module-level constants (content, labels) are always in one language.
 */
import { RU } from './ru';

export type Lang = 'kk' | 'ru';
export const LANGS: { value: Lang; short: string; label: string }[] = [
  { value: 'kk', short: 'ҚАЗ', label: 'Қазақша' },
  { value: 'ru', short: 'РУС', label: 'Русский' },
];
const KEY = 'reaction-lab.lang';

function initialLang(): Lang {
  try {
    const v = globalThis.localStorage?.getItem(KEY);
    if (v === 'kk' || v === 'ru') return v;
  } catch {
    /* storage unavailable */
  }
  return 'kk';
}

export const LANG: Lang = initialLang();
export const LOCALE = LANG === 'ru' ? 'ru-RU' : 'kk-KZ';

/** FNV-1a 32-bit, base 36 — the dictionary key of a Kazakh source string. */
export function hashText(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

export function translate(kk: string, lang: Lang): string {
  return lang === 'ru' ? (RU[hashText(kk)] ?? kk) : kk;
}

/** Translate a Kazakh source string; {0}, {1}… are replaced by the extra arguments. */
export function tr(kk: string, ...args: unknown[]): string {
  const s = translate(kk, LANG);
  return args.length ? s.replace(/\{(\d+)\}/g, (m, i: string) => (Number(i) < args.length ? String(args[Number(i)]) : m)) : s;
}

/** Translate a stored Kazakh value (data, not a literal in the code), e.g. a saved checklist option. */
export function trValue(kk: string): string {
  return translate(kk, LANG);
}

/** Pending work (e.g. unsaved edits) to finish before the page reloads for a language change. */
const beforeReload = new Set<() => Promise<void>>();
export function onBeforeLangReload(fn: () => Promise<void>) {
  beforeReload.add(fn);
  return () => {
    beforeReload.delete(fn);
  };
}

export async function setLang(lang: Lang) {
  if (lang === LANG) return;
  await Promise.allSettled([...beforeReload].map((fn) => fn()));
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    /* ignore */
  }
  window.location.reload();
}
