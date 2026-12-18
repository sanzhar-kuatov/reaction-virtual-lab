import { KeyRound, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/cloud/config';
import { Button, Card, TextInput, useConfirm, useToast } from '@/components/ui';
import { LOCALE, tr } from '@/i18n';

interface TeacherRow {
  user_id: string;
  login: string | null;
  is_admin: boolean;
  created_at: string;
}

const MIN = 8;
const LOGIN_RE = /^[a-z0-9._-]{3,40}$/;

/** Calls the admin-only server function (api/teachers.js) with the admin's own sign-in token. */
async function api<T>(body: Record<string, unknown>): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const { data } = await supabase().auth.getSession();
    const r = await fetch('/api/teachers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token ?? ''}` },
      body: JSON.stringify(body),
    });
    const j = (await r.json().catch(() => ({}))) as T & { error?: string };
    return r.ok ? { ok: true, data: j } : { ok: false, error: j.error ?? (r.status === 404 ? 'not_configured' : 'server') };
  } catch {
    return { ok: false, error: 'network' };
  }
}

const errorText = (e: string) =>
  ({
    login: tr("Логин: 3–40 латын әрпі, сан, нүкте, сызықша немесе астын сызу."),
    password: tr("Құпиясөз кемінде {0} таңбадан тұруы керек.", MIN),
    exists: tr("Мұндай логин бар. Басқа логин таңдаңыз."),
    forbidden: tr("Бұл әрекет тек әкімшіге рұқсат етілген."),
    admin: tr("Әкімші тіркелгісін жою мүмкін емес."),
    not_configured: tr("Серверлік функция бапталмаған: Vercel-де SUPABASE_URL және SUPABASE_SERVICE_ROLE_KEY айнымалыларын қосып, қайта жариялаңыз (docs/SUPABASE_SETUP.md)."),
    network: tr("Серверге қосылу мүмкін болмады. Интернетті тексеріңіз."),
  })[e] ?? tr("Сервер қатесі. Кейінірек қайталап көріңіз.");

/** Admin only: teacher accounts. Teachers cannot register themselves; the admin creates them here. */
export function TeachersTab() {
  const toast = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState<TeacherRow[] | null>(null);
  const [me, setMe] = useState('');
  const [loadErr, setLoadErr] = useState('');
  const [login, setLogin] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [resetPw, setResetPw] = useState('');
  const [resetErr, setResetErr] = useState('');

  const load = useCallback(async () => {
    const r = await api<{ teachers: TeacherRow[]; me: string }>({ action: 'list' });
    if (!r.ok) return setLoadErr(errorText(r.error));
    setLoadErr('');
    setRows(r.data.teachers);
    setMe(r.data.me);
  }, []);
  useEffect(() => void load(), [load]);

  const create = async () => {
    const l = login.trim().toLowerCase();
    if (!LOGIN_RE.test(l)) return setErr(errorText('login'));
    if (pw.length < MIN) return setErr(errorText('password'));
    if (pw !== pw2) return setErr(tr("Құпиясөздер сәйкес келмейді."));
    setBusy(true);
    const r = await api({ action: 'create', login: l, password: pw });
    setBusy(false);
    if (!r.ok) return setErr(errorText(r.error));
    setErr('');
    setLogin('');
    setPw('');
    setPw2('');
    toast(tr("«{0}» мұғалім тіркелгісі құрылды", l));
    await load();
  };

  const reset = async (t: TeacherRow) => {
    if (resetPw.length < MIN) return setResetErr(errorText('password'));
    setBusy(true);
    const r = await api({ action: 'password', userId: t.user_id, password: resetPw });
    setBusy(false);
    if (!r.ok) return setResetErr(errorText(r.error));
    setResetFor(null);
    setResetPw('');
    setResetErr('');
    toast(tr("«{0}» құпиясөзі өзгертілді", t.login ?? ''));
  };

  const remove = async (t: TeacherRow) => {
    const ok = await confirm({
      title: tr("Мұғалім тіркелгісін жою"),
      text: tr("«{0}» бұдан былай кабинетке кіре алмайды. Оқушылардың деректері мен бағалар сақталады.", t.login ?? ''),
      confirmLabel: tr("Жою"),
      danger: true,
    });
    if (!ok) return;
    const r = await api({ action: 'delete', userId: t.user_id });
    if (!r.ok) return toast(errorText(r.error), 'error');
    toast(tr("Мұғалім тіркелгісі жойылды"));
    await load();
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <Card className="p-5">
        <h2 className="text-lg font-bold">{tr("Мұғалімдер")}</h2>
        <p className="mt-1 text-sm text-ink-soft">{tr("Сайтта өз бетімен тіркелу мүмкін емес: мұғалім тіркелгісін тек әкімші құрады. Барлық мұғалім мектептің ортақ деректерін көреді (сыныптар, нәтижелер, бағалар).")}</p>
        {loadErr && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{loadErr}</p>}
        {!rows && !loadErr && <p className="mt-3 text-sm text-ink-mute">{tr("Жүктелуде…")}</p>}
        {rows && (
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line" data-testid="teacher-list">
            {rows.map((t) => (
              <li key={t.user_id} className="px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-navy">{t.login ?? '—'}</span>
                  {t.is_admin && <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700"><ShieldCheck size={13} aria-hidden />{tr("әкімші")}</span>}
                  {t.user_id === me && <span className="text-xs text-ink-mute">{tr("(сіз)")}</span>}
                  <span className="text-xs text-ink-mute">{new Date(t.created_at).toLocaleDateString(LOCALE)}</span>
                  <span className="ml-auto flex gap-1">
                    <Button size="sm" variant="ghost" icon={<KeyRound size={15} />} onClick={() => { setResetFor(resetFor === t.user_id ? null : t.user_id); setResetPw(''); setResetErr(''); }} aria-expanded={resetFor === t.user_id}>{tr("Құпиясөз")}</Button>
                    {!t.is_admin && <Button size="sm" variant="ghost" icon={<Trash2 size={15} />} onClick={() => remove(t)} aria-label={tr("«{0}» тіркелгісін жою", t.login ?? '')} />}
                  </span>
                </div>
                {resetFor === t.user_id && (
                  <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void reset(t); }}>
                    <TextInput label={tr("Жаңа құпиясөз: {0}", t.login ?? '')} type="password" value={resetPw} onChange={(e) => setResetPw(e.target.value)} autoComplete="new-password" hint={tr("Кемінде {0} таңба", MIN)} className="w-64" />
                    <Button type="submit" size="sm" disabled={busy || !resetPw}>{tr("Сақтау")}</Button>
                    {resetErr && <p role="alert" className="w-full text-sm font-medium text-red-700">{resetErr}</p>}
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="p-5">
        <h2 className="text-lg font-bold">{tr("Жаңа мұғалім")}</h2>
        <p className="mt-1 text-sm text-ink-soft">{tr("Логин мен алғашқы құпиясөзді мұғалімге жеке беріңіз. Мұғалім кейін оны «Баптаулар» бөлімінде өзгерте алады.")}</p>
        <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); void create(); }}>
          <TextInput label={tr("Логин")} value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="aigul" hint={tr("Латын әріптері, сандар, «.», «-», «_»")} data-testid="new-teacher-login" />
          <TextInput label={tr("Құпиясөз")} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" hint={tr("Кемінде {0} таңба", MIN)} data-testid="new-teacher-password" />
          <TextInput label={tr("Құпиясөзді қайталаңыз")} type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" data-testid="new-teacher-password2" />
          {err && <p role="alert" className="text-sm font-medium text-red-700">{err}</p>}
          <Button type="submit" variant="teal" icon={<UserPlus size={17} />} disabled={busy}>{tr("Тіркелгі құру")}</Button>
        </form>
      </Card>
    </div>
  );
}
