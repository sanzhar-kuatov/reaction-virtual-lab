#!/usr/bin/env node
/**
 * Creates the ADMIN teacher account on Supabase, or sets a new password for it.
 *
 *   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... node scripts/create-teacher.mjs <login>
 *
 * The password is asked for on the terminal (or taken from TEACHER_PASSWORD). Run it again with the
 * same login to reset a forgotten password. The admin then adds the other teachers in the site itself
 * (Мұғалім кабинеті → Мұғалімдер); nobody can register on the site.
 * Run this on your own computer: the service-role (secret) key must never be in a VITE_ variable.
 */
import { createClient } from '@supabase/supabase-js';
import { createInterface } from 'node:readline';

const LOGIN_DOMAIN = 'reaction-lab.app'; // must match src/cloud/config.ts
const MIN = 8;

const args = process.argv.slice(2);
const login = args.find((a) => !a.startsWith('--'));
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

function fail(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}
if (!login || !url || !key) {
  fail('Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/create-teacher.mjs <login>');
}
const name = login.trim().toLowerCase();
if (!/^[a-z0-9._-]{3,40}$/.test(name)) fail('Login: 3–40 Latin letters, digits, dot, dash or underscore.');
const email = `${name}@${LOGIN_DOMAIN}`;

function ask(question, hidden) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => rl.output.write(s.startsWith(question) ? s : s.replace(/[^\r\n]/g, '•'));
    }
    rl.question(question, (a) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(a);
    });
  });
}

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function allUsers() {
  const out = [];
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) fail(`Supabase: ${error.message}`);
    out.push(...data.users);
    if (data.users.length < 1000) return out;
  }
}

const { error: tErr } = await sb.from('teachers').select('user_id, login, is_admin').limit(1);
if (tErr) fail(`Cannot read public.teachers (${tErr.message}). Run the latest supabase/schema.sql in the SQL Editor first.`);

const users = await allUsers();
const user = users.find((u) => u.email?.toLowerCase() === email);

// TEACHER_PASSWORD is for automated setups; normally the password is typed (hidden) here.
const pw = process.env.TEACHER_PASSWORD ?? (await ask(`New password for «${name}»: `, true));
const pw2 = process.env.TEACHER_PASSWORD ?? (await ask('Repeat the password: ', true));
if (pw.length < MIN) fail(`The password must have at least ${MIN} characters.`);
if (pw !== pw2) fail('The passwords do not match.');

let id = user?.id;
if (user) {
  const { error } = await sb.auth.admin.updateUserById(user.id, { password: pw, email_confirm: true });
  if (error) fail(`Supabase: ${error.message}`);
  console.log(`✔ Password updated for «${name}».`);
} else {
  const { data, error } = await sb.auth.admin.createUser({ email, password: pw, email_confirm: true });
  if (error) fail(`Supabase: ${error.message}`);
  id = data.user.id;
  console.log(`✔ Admin account «${name}» created.`);
}

const { error: insErr } = await sb.from('teachers').upsert({ user_id: id, login: name, is_admin: true });
if (insErr) fail(`Supabase: ${insErr.message}`);
console.log(`✔ «${name}» is the admin: they can add teachers in Мұғалім кабинеті → Мұғалімдер.`);
console.log(`\nSign in on the site: Мұғалім кабинеті → login «${name}» and this password.\n`);
