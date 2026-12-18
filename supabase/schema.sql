-- «Реакцияға дейін ойлан» — Supabase schema.
-- Run once in Supabase → SQL Editor → New query → paste → Run. Safe to re-run.
--
-- Security model
--   • Teachers sign in with Supabase Auth. Only users listed in public.teachers can read or
--     change the tables; all teachers share the school's data. Nobody can register on the site:
--     the admin account is created by scripts/create-teacher.mjs, and only the admin adds other
--     teachers (Мұғалім кабинеті → Мұғалімдер, served by api/teachers.js).
--   • Students never touch the tables. They join a class with a code and then call
--     the student_* functions below with their device token. Those functions only
--     add or change the student's own records and never return other students' data.


-- ── Tables ─────────────────────────────────────────────────────────────────────

create table if not exists public.teachers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.teachers add column if not exists login text;
alter table public.teachers add column if not exists is_admin boolean not null default false;

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  code text not null unique check (code ~ '^[A-Z0-9]{4,12}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id text primary key check (char_length(id) <= 80),
  class_id uuid references public.classes (id) on delete set null,
  name text not null,
  is_demo boolean not null default false,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.device_tokens (
  token uuid primary key default gen_random_uuid(),
  student_id text not null references public.students (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.attempts (
  id text primary key check (char_length(id) <= 80),
  student_id text not null references public.students (id) on delete cascade,
  experiment_id text not null,
  is_demo boolean not null default false,
  uploaded_by uuid references public.device_tokens (token) on delete set null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.assessments (
  attempt_id text primary key references public.attempts (id) on delete cascade,
  is_demo boolean not null default false,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.scenarios (
  id text primary key check (char_length(id) <= 80),
  student_id text not null references public.students (id) on delete cascade,
  is_demo boolean not null default false,
  uploaded_by uuid references public.device_tokens (token) on delete set null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id text primary key default 'app' check (id = 'app'),
  data jsonb not null default '{}'::jsonb
);
insert into public.app_settings (id) values ('app') on conflict do nothing;

create index if not exists attempts_student_idx on public.attempts (student_id);
create index if not exists attempts_uploaded_idx on public.attempts (uploaded_by);
create index if not exists scenarios_student_idx on public.scenarios (student_id);
create index if not exists students_class_idx on public.students (class_id);
create index if not exists device_tokens_student_idx on public.device_tokens (student_id);

-- ── Teacher access ─────────────────────────────────────────────────────────────

create or replace function public.is_teacher() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.teachers where user_id = auth.uid());
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.teachers where user_id = auth.uid() and is_admin);
$$;

do $$
declare t text;
begin
  foreach t in array array['teachers','classes','students','device_tokens','attempts','assessments','scenarios','app_settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t); -- used only by scripts/create-teacher.mjs
  end loop;
  foreach t in array array['classes','students','attempts','assessments','scenarios','app_settings'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists teacher_all on public.%I', t);
    execute format('create policy teacher_all on public.%I for all to authenticated using (public.is_teacher()) with check (public.is_teacher())', t);
  end loop;
end $$;

-- ── Student functions (called with the anon key) ───────────────────────────────

create or replace function public._token_student(p_token uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare s text;
begin
  select student_id into s from public.device_tokens where token = p_token;
  if s is null then raise exception 'RL:token'; end if;
  return s;
end $$;

-- Joins a class: returns the student id and a new device token.
-- A student who joins again with the same name (e.g. on another computer) continues as the same student.
create or replace function public.student_join(p_code text, p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  c public.classes;
  n text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  s_id text;
  s_name text;
  t uuid;
begin
  if char_length(n) < 2 or char_length(n) > 80 then raise exception 'RL:name'; end if;
  select * into c from public.classes where code = upper(btrim(coalesce(p_code, '')));
  if not found then raise exception 'RL:code'; end if;
  select id, name into s_id, s_name from public.students
    where class_id = c.id and not is_demo and lower(name) = lower(n)
    order by created_at limit 1;
  if s_id is null then
    s_id := 'st_' || gen_random_uuid()::text;
    s_name := n;
    insert into public.students (id, class_id, name, data)
    values (s_id, c.id, n, jsonb_build_object(
      'id', s_id, 'name', n, 'classGroup', c.name, 'isDemo', false,
      'createdAt', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')));
  end if;
  insert into public.device_tokens (student_id) values (s_id) returning token into t;
  return jsonb_build_object('studentId', s_id, 'token', t, 'name', s_name, 'classGroup', c.name);
end $$;

-- Adds or updates one of the student's own attempts. A locked prediction and the
-- teacher-set assessment period are never overwritten.
create or replace function public.student_save_attempt(p_token uuid, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  s_id text := public._token_student(p_token);
  a_id text := p_data ->> 'id';
  old public.attempts;
  d jsonb := p_data || jsonb_build_object('isDemo', false);
begin
  if a_id is null or char_length(a_id) > 80 or (p_data ->> 'studentId') is distinct from s_id then raise exception 'RL:bad'; end if;
  if pg_column_size(p_data) > 300000 then raise exception 'RL:size'; end if;
  select * into old from public.attempts where id = a_id;
  if found then
    if old.uploaded_by is distinct from p_token then raise exception 'RL:owner'; end if;
    if old.data -> 'prediction' ->> 'lockedAt' is not null then
      d := jsonb_set(d, '{prediction}', old.data -> 'prediction');
    end if;
    d := jsonb_set(d, '{period}', coalesce(old.data -> 'period', 'null'::jsonb));
    update public.attempts set data = d, experiment_id = coalesce(d ->> 'experimentId', ''), updated_at = now() where id = a_id;
  else
    d := jsonb_set(d, '{period}', 'null'::jsonb);
    insert into public.attempts (id, student_id, experiment_id, uploaded_by, data)
    values (a_id, s_id, coalesce(d ->> 'experimentId', ''), p_token, d);
  end if;
end $$;

create or replace function public.student_delete_attempt(p_token uuid, p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._token_student(p_token);
  delete from public.attempts where id = p_id and uploaded_by = p_token;
end $$;

-- Adds or updates one of the student's own scenarios. The teacher's comment is kept.
create or replace function public.student_save_scenario(p_token uuid, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  s_id text := public._token_student(p_token);
  sc_id text := p_data ->> 'id';
  old public.scenarios;
  d jsonb := p_data || jsonb_build_object('isDemo', false);
begin
  if sc_id is null or char_length(sc_id) > 80 or (p_data ->> 'studentId') is distinct from s_id then raise exception 'RL:bad'; end if;
  if pg_column_size(p_data) > 100000 then raise exception 'RL:size'; end if;
  select * into old from public.scenarios where id = sc_id;
  if found then
    if old.uploaded_by is distinct from p_token then raise exception 'RL:owner'; end if;
    d := jsonb_set(d, '{teacherComment}', coalesce(old.data -> 'teacherComment', '""'::jsonb));
    update public.scenarios set data = d, updated_at = now() where id = sc_id;
  else
    d := jsonb_set(d, '{teacherComment}', '""'::jsonb);
    insert into public.scenarios (id, student_id, uploaded_by, data) values (sc_id, s_id, p_token, d);
  end if;
end $$;

create or replace function public.student_delete_scenario(p_token uuid, p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._token_student(p_token);
  delete from public.scenarios where id = p_id and uploaded_by = p_token;
end $$;

-- Teacher feedback for the records this device uploaded, plus the student-facing setting.
create or replace function public.student_feedback(p_token uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._token_student(p_token);
  return jsonb_build_object(
    'assessments', coalesce((
      select jsonb_agg(x.data) from public.assessments x
      join public.attempts a on a.id = x.attempt_id where a.uploaded_by = p_token), '[]'::jsonb),
    'scenarios', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'teacherComment', coalesce(s.data -> 'teacherComment', '""'::jsonb)))
      from public.scenarios s where s.uploaded_by = p_token), '[]'::jsonb),
    'showExplanation', coalesce((select (data -> 'showExplanation') from public.app_settings where id = 'app'), 'true'::jsonb)
  );
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'public._token_student(uuid)',
    'public.student_join(text, text)',
    'public.student_save_attempt(uuid, jsonb)',
    'public.student_delete_attempt(uuid, text)',
    'public.student_save_scenario(uuid, jsonb)',
    'public.student_delete_scenario(uuid, text)',
    'public.student_feedback(uuid)',
    'public.is_teacher()',
    'public.is_admin()'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.student_join(text, text) to anon, authenticated;
grant execute on function public.student_save_attempt(uuid, jsonb) to anon, authenticated;
grant execute on function public.student_delete_attempt(uuid, text) to anon, authenticated;
grant execute on function public.student_save_scenario(uuid, jsonb) to anon, authenticated;
grant execute on function public.student_delete_scenario(uuid, text) to anon, authenticated;
grant execute on function public.student_feedback(uuid) to anon, authenticated;
grant execute on function public.is_teacher() to authenticated;
grant execute on function public.is_admin() to authenticated;
