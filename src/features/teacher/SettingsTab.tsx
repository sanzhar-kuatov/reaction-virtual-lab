import { useState } from 'react';
import { useApp } from '@/app/AppContext';
import { Button, Card, TextInput, useToast } from '@/components/ui';
import { store } from '@/data/store';
import { CLOUD } from '@/cloud/config';
import { MIN_PASSWORD_LENGTH, passwordProblem } from '@/lib/teacherAuth';
import { RecoveryCodeCard } from './TeacherGate';
import { tr } from '@/i18n';

export function SettingsTab() {
  const { settings, changeTeacherPassword, changeCloudPassword, teacherLoginName } = useApp();
  const toast = useToast();
  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [newCode, setNewCode] = useState('');

  const change = async () => {
    const p = passwordProblem(pw, pw2);
    if (p) return setErr(p === 'short' ? tr("Құпиясөз кемінде {0} таңбадан тұруы керек.", MIN_PASSWORD_LENGTH) : tr("Құпиясөздер сәйкес келмейді."));
    setBusy(true);
    if (CLOUD) {
      const r = await changeCloudPassword(cur, pw).catch(() => ({ ok: false as const, reason: 'network' as const }));
      setBusy(false);
      if (!r.ok) return setErr(r.reason === 'wrong' ? tr("Қазіргі құпиясөз қате.") : tr("Серверге қосылу мүмкін болмады. Интернетті тексеріңіз."));
      setErr('');
      setCur('');
      setPw('');
      setPw2('');
      toast(tr("Құпиясөз өзгертілді"));
      return;
    }
    const r = await changeTeacherPassword(cur, pw);
    setBusy(false);
    if (!r.ok) return setErr(tr("Қазіргі құпиясөз қате."));
    setErr('');
    setCur('');
    setPw('');
    setPw2('');
    setNewCode(r.recoveryCode!);
    toast(tr("Құпиясөз өзгертілді"));
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5">
        <h2 className="text-lg font-bold">{tr("Оқушыға ғылыми түсіндірмені көрсету")}</h2>
        <p className="mt-1 text-sm text-ink-soft">{tr("Қосулы болса, оқушы «Негізде» кезеңін аяқтағаннан кейін ғана ғылыми түсіндірмені (нәтиже, заңдылық, модельдің шегі) көреді. «Бағытталған қате түсінік» және кілт оқушыға ешқашан көрсетілмейді.")}</p>
        <label className="mt-3 inline-flex items-center gap-2 font-semibold text-navy">
          <input type="checkbox" className="h-5 w-5 accent-[#0A7C70]" checked={settings.showExplanation} onChange={(e) => store.saveSettings({ showExplanation: e.target.checked })} />
          {tr("Аяқтағаннан кейін түсіндірмені көрсету")}
        </label>
      </Card>
      <Card className="p-5">
        <h2 className="text-lg font-bold">{tr("Мұғалім құпиясөзі")}</h2>
        {newCode ? (
          <div className="mt-3">
            <RecoveryCodeCard code={newCode} onDone={() => setNewCode('')} doneLabel={tr("Дайын")} />
          </div>
        ) : (
          <>
            {CLOUD ? (
              <p className="mt-1 text-sm text-ink-soft">{tr("Логин: {0}. Бұл құпиясөз кез келген құрылғыдан кіру үшін қолданылады. Әрекетсіз 30 минуттан кейін немесе бетті жапқанда кабинеттен автоматты түрде шығасыз.", teacherLoginName || '…')}</p>
            ) : (
              <p className="mt-1 text-sm text-ink-soft">{tr("Кабинет құпиясөзсіз ашылмайды. Әрекетсіз 30 минуттан кейін немесе бетті жапқанда кабинеттен автоматты түрде шығасыз. Құпиясөзді өзгерткенде жаңа қалпына келтіру коды беріледі.")}</p>
            )}
            <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); void change(); }}>
              <TextInput label={tr("Қазіргі құпиясөз")} type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
              <TextInput label={tr("Жаңа құпиясөз")} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" hint={tr("Кемінде {0} таңба", MIN_PASSWORD_LENGTH)} />
              <TextInput label={tr("Құпиясөзді қайталаңыз")} type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
              {err && <p role="alert" className="text-sm font-medium text-red-700">{err}</p>}
              <Button type="submit" disabled={busy || !cur}>{tr("Құпиясөзді өзгерту")}</Button>
            </form>
          </>
        )}
      </Card>
    </div>
  );
}
