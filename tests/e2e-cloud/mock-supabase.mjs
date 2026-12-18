/**
 * A small stand-in for a Supabase project, for end-to-end tests only.
 * Real Postgres (PGlite) runs supabase/schema.sql; this server answers the subset of the
 * PostgREST (/rest/v1) and GoTrue (/auth/v1) HTTP APIs that the app and
 * scripts/create-teacher.mjs use. Row-level security and grants are enforced by Postgres,
 * exactly as on Supabase: anon key → role anon, teacher token → role authenticated,
 * service-role key → role service_role.
 *
 *   node tests/e2e-cloud/mock-supabase.mjs [port]
 */
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const PORT = Number(process.argv[2] ?? 54329);
export const ANON_KEY = 'test-anon-key';
export const SERVICE_KEY = 'test-service-role-key';
const here = dirname(fileURLToPath(import.meta.url));

const db = new PGlite();
await db.exec(`
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant execute on function auth.uid() to anon, authenticated, service_role;
`);
await db.exec(readFileSync(join(here, '../../supabase/schema.sql'), 'utf8'));

/** GoTrue users: email → { id, email, password } ; tokens: access token → user id */
const users = new Map();
const tokens = new Map();

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function issue(user) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const access = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, email: user.email, role: 'authenticated', aud: 'authenticated', exp })}.${randomUUID().replaceAll('-', '')}`;
  tokens.set(access, user.id);
  return { access_token: access, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: randomUUID(), user: publicUser(user) };
}
const publicUser = (u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: new Date().toISOString(), app_metadata: { provider: 'email' }, user_metadata: {}, created_at: u.createdAt });

const PK = { assessments: 'attempt_id', teachers: 'user_id', device_tokens: 'token' };
const TABLES = new Set(['teachers', 'classes', 'students', 'device_tokens', 'attempts', 'assessments', 'scenarios', 'app_settings']);
const ident = (s) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw Object.assign(new Error(`bad identifier ${s}`), { status: 400 });
  return `"${s}"`;
};

let queue = Promise.resolve();
const serial = (fn) => (queue = queue.then(fn, fn));

/** Runs `fn` in a transaction as the role of this request (like PostgREST). */
function asRole(role, sub, fn) {
  return serial(() =>
    db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [sub ?? '']);
      await tx.exec(`set local role ${role}`);
      return fn(tx);
    }),
  );
}

function pgError(e) {
  const code = e.code ?? 'XX000';
  const status = e.status ?? (code === '42501' ? 403 : code === '23505' ? 409 : 400);
  return { status, body: { code, message: e.message, details: e.detail ?? null, hint: e.hint ?? null } };
}

function filters(params, start) {
  const where = [];
  const values = [];
  for (const [k, v] of params) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k)) continue;
    const m = /^(eq|neq)\.(.*)$/s.exec(v);
    if (!m) continue;
    values.push(m[2]);
    where.push(`${ident(k)}::text ${m[1] === 'eq' ? '=' : '<>'} $${start + values.length}`);
  }
  return { where: where.length ? ` where ${where.join(' and ')}` : '', values };
}

async function rest(req, url, body, role, sub) {
  const path = url.pathname.replace(/^\/rest\/v1\//, '');
  const p = url.searchParams;
  if (path.startsWith('rpc/')) {
    const fn = path.slice(4);
    const args = body ?? {};
    const names = Object.keys(args);
    const sql = `select to_jsonb(${ident('public')}.${ident(fn)}(${names.map((n, i) => `${ident(n)} => $${i + 1}`).join(', ')})) as r`;
    const vals = names.map((n) => (typeof args[n] === 'object' && args[n] !== null ? JSON.stringify(args[n]) : args[n]));
    const rows = await asRole(role, sub, (tx) => tx.query(sql, vals));
    const r = rows.rows[0]?.r;
    return r === null || r === undefined ? { status: 204 } : { status: 200, body: r };
  }
  if (!TABLES.has(path)) return { status: 404, body: { message: 'not found' } };
  const t = `public.${ident(path)}`;
  if (req.method === 'GET') {
    const cols = (p.get('select') ?? '*') === '*' ? '*' : p.get('select').split(',').map(ident).join(', ');
    const f = filters(p, 0);
    const order = p.get('order') ? ` order by ${p.get('order').split(',').map((o) => { const [c, d] = o.split('.'); return `${ident(c)} ${d === 'desc' ? 'desc' : 'asc'}`; }).join(', ')}` : '';
    const lim = p.get('limit') ? ` limit ${Number(p.get('limit'))}` : '';
    const off = p.get('offset') ? ` offset ${Number(p.get('offset'))}` : '';
    const rows = await asRole(role, sub, (tx) => tx.query(`select ${cols} from ${t}${f.where}${order}${lim}${off}`, f.values));
    return { status: 200, body: rows.rows };
  }
  if (req.method === 'POST') {
    const rows = [body].flat();
    if (!rows.length) return { status: 201 };
    const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    const merge = /resolution=merge-duplicates/.test(req.headers.prefer ?? '');
    const pk = PK[path] ?? 'id';
    const list = cols.map(ident).join(', ');
    const sql = `insert into ${t} (${list}) select ${list} from json_populate_recordset(null::${t}, $1::json)` +
      (merge ? ` on conflict (${ident(pk)}) do update set ${cols.filter((c) => c !== pk).map((c) => `${ident(c)} = excluded.${ident(c)}`).join(', ') || `${ident(pk)} = excluded.${ident(pk)}`}` : '');
    await asRole(role, sub, (tx) => tx.query(sql, [JSON.stringify(rows)]));
    return { status: 201 };
  }
  if (req.method === 'DELETE') {
    const f = filters(p, 0);
    if (!f.where) return { status: 400, body: { message: 'DELETE requires a filter' } };
    await asRole(role, sub, (tx) => tx.query(`delete from ${t}${f.where}`, f.values));
    return { status: 204 };
  }
  if (req.method === 'PATCH') {
    const f = filters(p, 1);
    const cols = Object.keys(body ?? {});
    const sets = cols.map((c) => `${ident(c)} = r.${ident(c)}`).join(', ');
    await asRole(role, sub, (tx) => tx.query(`update ${t} set ${sets} from json_populate_record(null::${t}, $1::json) r${f.where}`, [JSON.stringify(body), ...f.values]));
    return { status: 204 };
  }
  return { status: 405 };
}

async function auth(req, url, body, bearer) {
  const path = url.pathname.replace(/^\/auth\/v1/, '');
  if (path === '/token' && url.searchParams.get('grant_type') === 'password') {
    const u = users.get(String(body?.email ?? '').toLowerCase());
    if (!u || u.password !== body?.password) return { status: 400, body: { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' } };
    return { status: 200, body: issue(u) };
  }
  if (path === '/user') {
    const id = tokens.get(bearer);
    const u = [...users.values()].find((x) => x.id === id);
    if (!u) return { status: 401, body: { code: 401, msg: 'invalid JWT' } };
    if (req.method === 'PUT') {
      if (body?.password) u.password = body.password;
    }
    return { status: 200, body: publicUser(u) };
  }
  if (path === '/logout') {
    tokens.delete(bearer);
    return { status: 204 };
  }
  // Admin API (service-role key only)
  if (path.startsWith('/admin/users')) {
    if (bearer !== SERVICE_KEY) return { status: 401, body: { msg: 'not admin' } };
    const id = path.split('/')[3];
    if (req.method === 'GET') return { status: 200, body: { users: [...users.values()].map(publicUser), aud: 'authenticated' } };
    if (req.method === 'POST') {
      const email = String(body.email).toLowerCase();
      if (users.has(email)) return { status: 422, body: { msg: 'User already registered' } };
      const u = { id: randomUUID(), email, password: body.password, createdAt: new Date().toISOString() };
      users.set(email, u);
      await serial(() => db.query('insert into auth.users values ($1)', [u.id]));
      return { status: 200, body: publicUser(u) };
    }
    const u = [...users.values()].find((x) => x.id === id);
    if (!u) return { status: 404, body: { msg: 'User not found' } };
    if (req.method === 'PUT') {
      if (body.password) u.password = body.password;
      return { status: 200, body: publicUser(u) };
    }
    if (req.method === 'DELETE') {
      users.delete(u.email);
      await serial(() => db.query('delete from auth.users where id = $1', [u.id]));
      return { status: 200, body: {} };
    }
  }
  return { status: 404, body: { msg: `no route ${path}` } };
}

const server = createServer(async (req, res) => {
  const cors = {
    'Access-Control-Allow-Origin': req.headers.origin ?? '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': req.headers['access-control-request-headers'] ?? '*',
    'Access-Control-Max-Age': '600',
  };
  if (req.method === 'OPTIONS') {
    res.writeHead(204, cors).end();
    return;
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  const body = raw ? JSON.parse(raw) : undefined;
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const bearer = (req.headers.authorization ?? '').replace(/^Bearer /i, '');
  const apikey = req.headers.apikey;
  let out;
  try {
    if (url.pathname === '/__reset') {
      out = { status: 204 };
    } else if (apikey !== ANON_KEY && apikey !== SERVICE_KEY) {
      out = { status: 401, body: { message: 'Invalid API key' } };
    } else if (url.pathname.startsWith('/auth/v1')) {
      out = await auth(req, url, body, bearer);
    } else if (url.pathname.startsWith('/rest/v1/')) {
      const role = bearer === SERVICE_KEY ? 'service_role' : tokens.has(bearer) ? 'authenticated' : 'anon';
      out = await rest(req, url, body, role, tokens.get(bearer));
    } else {
      out = { status: 404 };
    }
  } catch (e) {
    out = pgError(e);
  }
  res.writeHead(out.status, { ...cors, ...(out.body !== undefined ? { 'Content-Type': 'application/json' } : {}) });
  res.end(out.body !== undefined ? JSON.stringify(out.body) : undefined);
});
server.listen(PORT, () => console.log(`mock supabase on http://localhost:${PORT}`));
