/**
 * Vercel server function: teacher accounts, for the admin only.
 *
 * POST /api/teachers  (Authorization: Bearer <the admin's Supabase access token>)
 *   { action: 'list' }
 *   { action: 'create',   login, password }
 *   { action: 'password', userId, password }
 *   { action: 'delete',   userId }
 *
 * It needs two server-only environment variables in Vercel (never prefixed with VITE_):
 *   SUPABASE_URL               (same value as VITE_SUPABASE_URL)
 *   SUPABASE_SERVICE_ROLE_KEY  (the Supabase secret key)
 * The secret key stays on the server; the browser only ever sends the admin's own sign-in token.
 */
import { createClient } from '@supabase/supabase-js';

export const LOGIN_DOMAIN = 'reaction-lab.app'; // must match src/cloud/config.ts
const LOGIN_RE = /^[a-z0-9._-]{3,40}$/;
const MIN_PASSWORD = 8;

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

/** The request handler; `env` is injectable for tests. */
export async function handle(request, env = process.env) {
  if (request.method !== 'POST') return json(405, { error: 'method' });
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return json(503, { error: 'not_configured' });

  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return json(401, { error: 'auth' });
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  // Who is calling? Only a signed-in admin teacher may continue.
  const { data: who, error: whoErr } = await sb.auth.getUser(token);
  if (whoErr || !who?.user) return json(401, { error: 'auth' });
  const { data: me } = await sb.from('teachers').select('user_id, is_admin').eq('user_id', who.user.id).maybeSingle();
  if (!me?.is_admin) return json(403, { error: 'forbidden' });

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'bad_request' });
  }

  switch (body?.action) {
    case 'list': {
      const { data, error } = await sb.from('teachers').select('user_id, login, is_admin, created_at').order('created_at');
      if (error) return json(500, { error: 'server' });
      return json(200, { teachers: data, me: who.user.id });
    }
    case 'create': {
      const login = String(body.login ?? '').trim().toLowerCase();
      const password = String(body.password ?? '');
      if (!LOGIN_RE.test(login)) return json(400, { error: 'login' });
      if (password.length < MIN_PASSWORD) return json(400, { error: 'password' });
      const { data, error } = await sb.auth.admin.createUser({ email: `${login}@${LOGIN_DOMAIN}`, password, email_confirm: true });
      if (error) {
        const exists = error.status === 422 || /already/i.test(error.message);
        return json(exists ? 409 : 500, { error: exists ? 'exists' : 'server' });
      }
      const ins = await sb.from('teachers').insert({ user_id: data.user.id, login, is_admin: false });
      if (ins.error) {
        await sb.auth.admin.deleteUser(data.user.id);
        return json(500, { error: 'server' });
      }
      return json(200, { ok: true });
    }
    case 'password': {
      const password = String(body.password ?? '');
      if (password.length < MIN_PASSWORD) return json(400, { error: 'password' });
      const target = await teacherRow(sb, body.userId);
      if (!target) return json(404, { error: 'not_found' });
      const { error } = await sb.auth.admin.updateUserById(target.user_id, { password });
      if (error) return json(500, { error: 'server' });
      return json(200, { ok: true });
    }
    case 'delete': {
      const target = await teacherRow(sb, body.userId);
      if (!target) return json(404, { error: 'not_found' });
      if (target.user_id === who.user.id || target.is_admin) return json(400, { error: 'admin' });
      await sb.from('teachers').delete().eq('user_id', target.user_id);
      const { error } = await sb.auth.admin.deleteUser(target.user_id);
      if (error) return json(500, { error: 'server' });
      return json(200, { ok: true });
    }
    default:
      return json(400, { error: 'bad_request' });
  }
}

async function teacherRow(sb, userId) {
  if (typeof userId !== 'string' || !userId) return null;
  const { data } = await sb.from('teachers').select('user_id, is_admin').eq('user_id', userId).maybeSingle();
  return data ?? null;
}

export function POST(request) {
  return handle(request);
}
