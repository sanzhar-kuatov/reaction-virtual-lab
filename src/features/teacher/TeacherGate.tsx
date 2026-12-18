import { KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useApp, type LoginResult } from '@/app/AppContext';
import { Button, Card, TextInput } from '@/components/ui';
import { CLOUD } from '@/cloud/config';
import { MIN_PASSWORD_LENGTH, passwordProblem } from '@/lib/teacherAuth';
import { tr } from '@/i18n';

type Mode = 'login' | 'recover' | 'code';

const lockText = (until?: string | null) => {
  const min = until ? Math.max(1, Math.ceil((new Date(until).getTime() - Date.now()) / 60000)) : 5;
  return tr("Тым көп қате әрекет. Кіру {0} минутқа бұғатталды.", min);
};
const failText = (r: LoginResult, what: 'password' | 'code') => {
  if (r.ok) return '';
  if (r.reason === 'locked') return lockText(r.lockedUntil);
  return tr("{0} Қалған әрекет: {1}.", what === 'password' ? tr("Құпиясөз қате.") : tr("Қалпына келтіру коды қате."), r.left ?? 0);
};
const problemText = (p: string | null) =>
  p === 'short' ? tr("Құпиясөз кемінде {0} таңбадан тұруы керек.", MIN_PASSWORD_LENGTH) : p === 'mismatch' ? tr("Құпиясөздер сәйкес келмейді.") : '';

/** Shows the one-time recovery code; the session starts only after the teacher confirms saving it. */
export function RecoveryCodeCard({ code, onDone, doneLabel = tr("Кодты сақтадым — кабинетке кіру") }: { code: string; onDone: () => void; doneLabel?: string }) {
  const [saved, setSaved] = useState(false);
  return (
    <div className="space-y-4" data-testid="recovery-code-card">
      <p className="text-sm text-ink-soft">
        {tr("Бұл —")} <strong>{tr("қалпына келтіру коды")}</strong>{tr(". Құпиясөзді ұмытсаңыз, жаңа құпиясөзді тек осы кодпен орнатуға болады. Код тек бір рет көрсетіледі: оны жазып алып, оқушыларға көрінбейтін жерде сақтаңыз.")}
      </p>
      <p className="select-all rounded-xl border-2 border-dashed border-navy-200 bg-navy-50 py-4 text-center font-mono text-2xl font-bold tracking-wider text-navy" data-testid="recovery-code">
        {code}
      </p>
      <label className="flex items-center gap-2 text-sm font-semibold text-navy">
        <input type="checkbox" className="h-5 w-5" checked={saved} onChange={(e) => setSaved(e.target.checked)} data-testid="recovery-saved" />
        {tr("Кодты жазып алдым")}
      </label>
      <Button size="lg" className="w-full" disabled={!saved} onClick={onDone} data-testid="recovery-continue">
        {doneLabel}
      </Button>
    </div>
  );
}

/** Server mode: one teacher account (login + password) that works from any device. */
function CloudTeacherLogin() {
  const { cloudLogin } = useApp();
  const [login, setLogin] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const r = await cloudLogin(login, pw);
      if (r.ok) return;
      setPw('');
      setErr(
        r.reason === 'notTeacher' ? tr("Бұл тіркелгіге мұғалім кабинетіне кіру рұқсаты жоқ.")
          : r.reason === 'locked' ? tr("Тым көп әрекет. Бірнеше минуттан кейін қайталап көріңіз.")
            : r.reason === 'network' ? tr("Серверге қосылу мүмкін болмады. Интернетті тексеріңіз.")
              : tr("Логин немесе құпиясөз қате."),
      );
    } catch {
      setErr(tr("Серверге қосылу мүмкін болмады. Интернетті тексеріңіз."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card className="p-6">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-white"><LockKeyhole size={26} /></div>
        <h1 className="text-2xl font-bold">{tr("Мұғалім кабинеті")}</h1>
        <p className="mt-2 text-sm text-ink-soft">{tr("Мұғалімнің логині мен құпиясөзін енгізіңіз. Кабинет кез келген құрылғыдан ашылады; сынып деректері серверде сақталады.")}</p>
        <form className="mt-5 space-y-3" onSubmit={submit}>
          <TextInput label={tr("Логин")} value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus data-testid="teacher-login" />
          <TextInput label={tr("Құпиясөз")} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" data-testid="teacher-password" />
          {err && <p role="alert" className="text-sm font-medium text-red-700">{err}</p>}
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy || !login.trim() || !pw} data-testid="enter-teacher">{busy ? tr("Тексерілуде…") : tr("Кіру")}</Button>
        </form>
        <p className="mt-5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-ink-soft">
          {tr("Құпиясөз ұмытылса, оны жобаны орнатқан адам серверде қайта орнатады (README, «Supabase» бөлімі). Ортақ компьютерде жұмыс соңында «Режимнен шығу» батырмасын басыңыз; бетті жапқанда немесе 30 минут әрекетсіз болғанда кабинет өзі жабылады.")}
        </p>
      </Card>
    </div>
  );
}

export function TeacherGate() {
  return CLOUD ? <CloudTeacherLogin /> : <LocalTeacherGate />;
}

function LocalTeacherGate() {
  const { ready, settings, setupTeacher, loginTeacher, recoverTeacher, confirmRecoverySaved } = useApp();
  const [mode, setMode] = useState<Mode>('login');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [code, setCode] = useState('');
  const [newCode, setNewCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const hasAuth = !!settings.teacherAuth;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const onSetup = (e: FormEvent) => {
    e.preventDefault();
    const p = passwordProblem(pw, pw2);
    if (p) return setErr(problemText(p));
    void run(async () => {
      setNewCode(await setupTeacher(pw));
      setMode('code');
      setPw('');
      setPw2('');
    });
  };
  const onLogin = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const r = await loginTeacher(pw);
      if (!r.ok) setErr(failText(r, 'password'));
      setPw('');
    });
  };
  const onRecover = (e: FormEvent) => {
    e.preventDefault();
    const p = passwordProblem(pw, pw2);
    if (p) return setErr(problemText(p));
    void run(async () => {
      const r = await recoverTeacher(code, pw);
      if (!r.ok) return setErr(failText(r, 'code'));
      setNewCode(r.recoveryCode!);
      setMode('code');
      setPw('');
      setPw2('');
      setCode('');
    });
  };

  if (!ready) return <p className="px-4 py-16 text-center text-ink-mute">{tr("Жүктелуде…")}</p>;

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card className="p-6">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-white">
          {mode === 'code' ? <ShieldCheck size={26} /> : hasAuth ? <LockKeyhole size={26} /> : <KeyRound size={26} />}
        </div>
        {mode === 'code' ? (
          <>
            <h1 className="mb-3 text-2xl font-bold">{tr("Құпиясөз орнатылды")}</h1>
            <RecoveryCodeCard code={newCode} onDone={confirmRecoverySaved} />
          </>
        ) : !hasAuth ? (
          <>
            <h1 className="text-2xl font-bold">{tr("Мұғалім құпиясөзін орнату")}</h1>
            <p className="mt-2 text-sm text-ink-soft">
              {tr("Мұғалім кабинетінде оқушылардың нәтижелері, кілт және бағалар бар. Бұл құрылғыда кабинетке тек құпиясөзді білетін мұғалім кіре алады. Құпиясөзді оқушылар құрылғыны пайдаланбай тұрып орнатыңыз.")}
            </p>
            <form className="mt-5 space-y-3" onSubmit={onSetup}>
              <TextInput label={tr("Жаңа құпиясөз")} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" hint={tr("Кемінде {0} таңба", MIN_PASSWORD_LENGTH)} data-testid="teacher-new-password" />
              <TextInput label={tr("Құпиясөзді қайталаңыз")} type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" data-testid="teacher-new-password2" />
              {err && <p role="alert" className="text-sm font-medium text-red-700">{err}</p>}
              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy} data-testid="teacher-setup">{tr("Құпиясөзді орнату")}</Button>
            </form>
          </>
        ) : mode === 'login' ? (
          <>
            <h1 className="text-2xl font-bold">{tr("Мұғалім кабинеті")}</h1>
            <p className="mt-2 text-sm text-ink-soft">{tr("Кабинетке кіру үшін мұғалімнің құпиясөзін енгізіңіз.")}</p>
            <form className="mt-5 space-y-3" onSubmit={onLogin}>
              <TextInput label={tr("Құпиясөз")} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" autoFocus data-testid="teacher-password" />
              {err && <p role="alert" className="text-sm font-medium text-red-700">{err}</p>}
              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy || !pw} data-testid="enter-teacher">{tr("Кіру")}</Button>
            </form>
            <button className="mt-4 text-sm font-semibold text-teal-700 underline" onClick={() => { setMode('recover'); setErr(''); setPw(''); }}>
              {tr("Құпиясөзді ұмыттым")}
            </button>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold">{tr("Құпиясөзді қалпына келтіру")}</h1>
            <p className="mt-2 text-sm text-ink-soft">{tr("Құпиясөзді орнатқанда берілген қалпына келтіру кодын және жаңа құпиясөзді енгізіңіз.")}</p>
            <form className="mt-5 space-y-3" onSubmit={onRecover}>
              <TextInput label={tr("Қалпына келтіру коды")} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" placeholder="XXXX-XXXX-XXXX-XXXX" />
              <TextInput label={tr("Жаңа құпиясөз")} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" hint={tr("Кемінде {0} таңба", MIN_PASSWORD_LENGTH)} />
              <TextInput label={tr("Құпиясөзді қайталаңыз")} type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
              {err && <p role="alert" className="text-sm font-medium text-red-700">{err}</p>}
              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy || !code}>{tr("Жаңа құпиясөзді орнату")}</Button>
            </form>
            <button className="mt-4 text-sm font-semibold text-teal-700 underline" onClick={() => { setMode('login'); setErr(''); }}>
              {tr("Кіру бетіне оралу")}
            </button>
            <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-ink-soft">
              {tr("Код та жоғалса: кабинетті ашудың жалғыз жолы — браузердегі осы сайттың деректерін толық тазалау. Бұл барлық оқушы нәтижелерін де жояды, сондықтан JSON резервтік көшірмені тұрақты жасаңыз.")}
            </p>
          </>
        )}
        <p className="mt-5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {tr("Деректер осы браузерде сақталады. Құпиясөз кабинетті оқушылардан қорғайды, бірақ сервері бар толық тіркелгі жүйесін алмастырмайды.")}
        </p>
      </Card>
    </div>
  );
}
