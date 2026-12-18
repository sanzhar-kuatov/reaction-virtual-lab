#!/usr/bin/env node
/**
 * Creates the one teacher account on Supabase, or sets a new password for it.
 *
 *   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... node scripts/create-teacher.mjs <login>
 *
 * The password is asked for on the terminal (or taken from TEACHER_PASSWORD). Run it again with the same login to reset a forgotten
 * password. To hand the cabinet to a different login, add --replace: the old teacher login is deleted
 * (students' data stays). The service-role key is a secret: never put it in Vercel or in a VITE_ variable.
 */
import { createClient } from '@supabase/supabase-js';
import { createInterface } from 'node:readline';

const LOGIN_DOMAIN = 'reaction-lab.app'; // must match src/cloud/config.ts
const MIN = 8;

const args = process.argv.slice(2);
const replace = args.includes('--replace');
const login = args.find((a) => !a.startsWith('--'));
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

function fail(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}
if (!login || !url || !key) {
  fail('Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/create-teacher.mjs <login> [--replace]');
}
if (!/^[a-z0-9._-]{3,40}$/i.test(login) && !login.includes('@')) fail('Login: 3–40 Latin letters, digits, dot, dash or underscore (or an e-mail).');
const email = (login.includes('@') ? login : `${login}@${LOGIN_DOMAIN}`).toLowerCase();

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

const { data: teacherRows, error: tErr } = await sb.from('teachers').select('user_id');
if (tErr) fail(`Cannot read public.teachers (${tErr.message}). Did you run supabase/schema.sql in the SQL Editor?`);

const users = await allUsers();
const user = users.find((u) => u.email?.toLowerCase() === email);
const others = (teacherRows ?? []).filter((t) => t.user_id !== user?.id);
if (others.length && !replace) {
  const names = others.map((t) => users.find((u) => u.id === t.user_id)?.email ?? t.user_id).join(', ');
  fail(`A teacher account already exists (${names.replaceAll(`@${LOGIN_DOMAIN}`, '')}).\n  To reset its password run this script with that login.\n  To replace it with «${login}», add --replace.`);
}

// TEACHER_PASSWORD is for automated setups; normally the password is typed (hidden) here.
const pw = process.env.TEACHER_PASSWORD ?? (await ask(`New password for «${login}»: `, true));
const pw2 = process.env.TEACHER_PASSWORD ?? (await ask('Repeat the password: ', true));
if (pw.length < MIN) fail(`The password must have at least ${MIN} characters.`);
if (pw !== pw2) fail('The passwords do not match.');

let id = user?.id;
if (user) {
  const { error } = await sb.auth.admin.updateUserById(user.id, { password: pw, email_confirm: true });
  if (error) fail(`Supabase: ${error.message}`);
  console.log(`✔ Password updated for «${login}».`);
} else {
  const { data, error } = await sb.auth.admin.createUser({ email, password: pw, email_confirm: true });
  if (error) fail(`Supabase: ${error.message}`);
  id = data.user.id;
  console.log(`✔ Teacher account «${login}» created.`);
}

const { error: insErr } = await sb.from('teachers').upsert({ user_id: id });
if (insErr) fail(`Supabase: ${insErr.message}`);

if (others.length) {
  for (const t of others) {
    await sb.from('teachers').delete().eq('user_id', t.user_id);
    const { error } = await sb.auth.admin.deleteUser(t.user_id);
    if (error) console.warn(`! Could not delete the old login ${t.user_id}: ${error.message}`);
  }
  console.log('✔ The previous teacher login was removed.');
}
console.log(`\nSign in on the site: Мұғалім кабинеті → login «${login}» and this password.\n`);
