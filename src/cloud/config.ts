import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Server mode is on when the build has both Supabase settings (see docs/SUPABASE_SETUP.md).
 * Without them the app works exactly as before: everything stays in this browser.
 */
const URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
export const CLOUD = !!URL && !!KEY;

/** Set in this tab only while the teacher is signed in to the server. */
export const TEACHER_FLAG = 'reaction-lab.cloudTeacher';
const readFlag = () => {
  try {
    return globalThis.sessionStorage?.getItem(TEACHER_FLAG) === '1';
  } catch {
    return false;
  }
};
/** True when this page was loaded as the signed-in teacher (decided once, at start-up). */
export const TEACHER_CLOUD = CLOUD && readFlag();

/** Teachers type a short login; Supabase Auth needs an e-mail, so a login without «@» gets this domain. */
export const LOGIN_DOMAIN = 'reaction-lab.app';
export const loginToEmail = (login: string) => {
  const l = login.trim().toLowerCase();
  return l.includes('@') ? l : `${l}@${LOGIN_DOMAIN}`;
};
export const emailToLogin = (email: string | undefined) => (email ?? '').replace(`@${LOGIN_DOMAIN}`, '');

let client: SupabaseClient | null = null;
/** The Supabase client. The teacher's session lives in sessionStorage, so it ends when the tab is closed. */
export function supabase(): SupabaseClient {
  if (!CLOUD) throw new Error('Supabase is not configured');
  client ??= createClient(URL, KEY, {
    auth: {
      storage: globalThis.sessionStorage,
      storageKey: 'reaction-lab.auth',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}

/** Errors raised on purpose by the student_* functions start with «RL:». */
export const rlCode = (e: unknown): string | null => {
  const m = (e as { message?: string } | null)?.message ?? '';
  const x = /RL:(\w+)/.exec(m);
  return x ? x[1] : null;
};

export class CloudError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CloudError';
  }
}

export function check<T extends { error: { message: string } | null }>(r: T): T {
  if (r.error) throw new CloudError(r.error.message);
  return r;
}
