import { Check, CloudUpload, HardDrive, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CLOUD, rlCode, supabase, TEACHER_CLOUD } from '@/cloud/config';
import { onSyncChange, pendingCount, setToken, syncError, tokenFor } from '@/cloud/studentSync';
import { Button, Dialog, TextInput, useToast } from '@/components/ui';
import { makeStudent } from '@/data/factories';
import { nowIso } from '@/data/ids';
import { store } from '@/data/store';
import { useApp } from './AppContext';
import { tr } from '@/i18n';

export function ProfileDialog() {
  const { profileDialogOpen, openProfileDialog, students, activeStudent, setActiveStudent } = useApp();
  const toast = useToast();
  const [name, setName] = useState('');
  const [group, setGroup] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const joinMode = CLOUD && !TEACHER_CLOUD;
  const [, bump] = useState(0);
  useEffect(() => (joinMode ? onSyncChange(() => bump((x) => x + 1)) : undefined), [joinMode]);
  const real = students.filter((s) => !s.isDemo);
  const demo = students.filter((s) => s.isDemo);

  const create = async () => {
    const n = name.trim();
    if (n.length < 2) {
      setError(tr("Аты-жөніңді жаз (кемінде 2 әріп)."));
      return;
    }
    if (joinMode) return join(n);
    if (real.some((s) => s.name.toLowerCase() === n.toLowerCase() && s.classGroup === group.trim())) {
      setError(tr("Мұндай профиль бар. Оны тізімнен таңда."));
      return;
    }
    const st = makeStudent(n, group);
    await store.saveStudent(st);
    await setActiveStudent(st.id);
    toast(tr("«{0}» профилі құрылды", st.name));
    setName('');
    setGroup('');
    setError('');
    openProfileDialog(false);
  };

  /** Server mode: joins the class with the teacher's code; the profile is linked to the server. */
  const join = async (n: string) => {
    const c = code.replace(/[\s-]/g, '').toUpperCase();
    if (c.length < 4) return setError(tr("Мұғалім берген сынып кодын жаз."));
    setBusy(true);
    setError('');
    try {
      const r = await supabase().rpc('student_join', { p_code: c, p_name: n });
      if (r.error) {
        const k = rlCode(r.error);
        return setError(k === 'code' ? tr("Мұндай сынып коды жоқ. Кодты мұғалімнен қайта сұра.") : k === 'name' ? tr("Аты-жөніңді жаз (кемінде 2 әріп).") : tr("Серверге қосылу мүмкін болмады. Интернетті тексер де, қайталап көр."));
      }
      const j = r.data as { studentId: string; token: string; name: string; classGroup: string };
      const existing = students.find((s) => s.id === j.studentId);
      if (!existing) await store.saveStudent({ id: j.studentId, name: j.name, classGroup: j.classGroup, createdAt: nowIso(), isDemo: false });
      setToken(j.studentId, j.token);
      await setActiveStudent(j.studentId);
      toast(tr("«{0}» профилі «{1}» сыныбына қосылды", j.name, j.classGroup));
      setName('');
      setCode('');
      openProfileDialog(false);
    } catch {
      setError(tr("Серверге қосылу мүмкін болмады. Интернетті тексер де, қайталап көр."));
    } finally {
      setBusy(false);
    }
  };

  const pick = async (id: string) => {
    await setActiveStudent(id);
    openProfileDialog(false);
  };

  return (
    <Dialog open={profileDialogOpen} onClose={() => openProfileDialog(false)} title={tr("Оқушы профилі")}>
      <p className="mb-4 text-sm text-ink-soft">
        {joinMode
          ? tr("Жұмысың осы құрылғыда сақталады және интернет болғанда мұғалімге автоматты түрде жіберіледі. Басқа оқушылардың нәтижелерін ешкім көре алмайды.")
          : tr("Профиль тек осы құрылғыда, осы браузерде сақталады. Бұл — құпиясөзсіз жергілікті профиль, қорғалған тіркелгі емес.")}
      </p>
      {joinMode && (pendingCount() > 0 || syncError()) && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900" role="status">
          {tr("Мұғалімге әлі жіберілмеген өзгерістер: {0}. Интернет қосылғанда өздігінен жіберіледі.", pendingCount())}
        </p>
      )}
      {real.length > 0 && (
        <div className="mb-5">
          <h3 className="mb-2 text-sm font-semibold">{tr("Профильді таңда")}</h3>
          <ul className="max-h-56 space-y-1 overflow-auto">
            {real.map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => pick(s.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-line px-3 py-2 text-left hover:border-teal hover:bg-teal-50"
                >
                  <span>
                    <span className="font-semibold text-navy">{s.name}</span>
                    {s.classGroup && <span className="ml-2 text-sm text-ink-mute">{s.classGroup}</span>}
                    {joinMode && (tokenFor(s.id)
                      ? <CloudUpload size={15} className="ml-2 inline text-teal-700" aria-label={tr("мұғалімге жіберіледі")} />
                      : <span className="ml-2 inline-flex items-center gap-1 text-xs text-ink-mute"><HardDrive size={13} aria-hidden />{tr("тек осы құрылғыда")}</span>)}
                  </span>
                  {activeStudent?.id === s.id && <Check size={18} className="text-teal-700" aria-label={tr("таңдалған")} />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {demo.length > 0 && (
        <details className="mb-5 text-sm">
          <summary className="cursor-pointer font-semibold text-ink-soft">{tr("Демонстрациялық профильдер (")}{demo.length})</summary>
          <ul className="mt-2 space-y-1">
            {demo.map((s) => (
              <li key={s.id}>
                <button onClick={() => pick(s.id)} className="w-full rounded-md px-3 py-1.5 text-left hover:bg-slate-100">
                  {s.name} <span className="text-ink-mute">· {s.classGroup} {tr("· демо")}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <form
        className="space-y-3 rounded-xl bg-canvas p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <h3 className="text-sm font-semibold">{tr("Жаңа профиль")}</h3>
        <TextInput label={tr("Аты-жөні")} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" maxLength={80} />
        {joinMode ? (
          <TextInput label={tr("Сынып коды")} hint={tr("Кодты мұғалім береді, мысалы K7Q4PX")} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={14} data-testid="class-code" />
        ) : (
          <TextInput label={tr("Сынып (міндетті емес)")} placeholder={tr("мысалы, 8 «А»")} value={group} onChange={(e) => setGroup(e.target.value)} maxLength={20} />
        )}
        {error && <p className="text-sm font-medium text-red-700" role="alert">{error}</p>}
        <Button type="submit" variant="teal" icon={<UserPlus size={18} />} disabled={busy}>
          {joinMode ? (busy ? tr("Қосылуда…") : tr("Сыныпқа қосылу")) : tr("Профиль құру")}
        </Button>
      </form>
    </Dialog>
  );
}
