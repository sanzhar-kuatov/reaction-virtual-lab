import { ArrowLeft, ArrowRight, Lock, Maximize, Minimize, Minus, Pause, Play, Plus, RotateCcw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EXPERIMENTS } from '@/content/experiments';
import { KEYS } from '@/content/keys';
import { CONFIDENCE, SLOGAN_1, SLOGAN_2, type Confidence } from '@/content/methodology';
import { Logo } from '@/components/Logo';
import { Button, cx } from '@/components/ui';
import { E02, e02Mass, e02Reading } from '@/sim/engines/e02';
import { E02Scene } from '@/sim/scenes/E02Sim';
import { SimChart, sample } from '@/sim/SimChart';
import { useSimClock } from '@/sim/useSimClock';
import { tr } from '@/i18n';
import { LanguageSwitch } from '@/components/LanguageSwitch';

const def = EXPERIMENTS.find((e) => e.id === 'e02')!;
const OPTIONS = def.parts[0].options;
type Step = 0 | 1 | 2 | 3 | 4;
const STEP_NAMES = [tr("Сұрақ"), tr("Болжам"), tr("Жабық колба"), tr("Ашық колба"), tr("Салыстыру мен негіздеу")];

function useFullscreen() {
  const [fs, setFs] = useState(false);
  useEffect(() => {
    const on = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const toggle = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()).catch?.(() => {});
  return { fs, toggle };
}

function RunStage({ open, onDone, done }: { open: boolean; onDone: () => void; done: boolean }) {
  const clock = useSimClock({ duration: E02.duration, speed: 5, onFinish: onDone });
  const mixed = clock.status !== 'idle' || done;
  const t = done && clock.status === 'idle' ? E02.duration : clock.t;
  const before = e02Reading(0, open);
  const now = e02Reading(mixed ? t : 0, open);
  return (
    <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <E02Scene open={open} t={t} mixed={mixed} big />
      </div>
      <div className="flex flex-col gap-4">
        <div className="rounded-2xl bg-[#0F1A12] p-6 text-center">
          <p className="text-lg font-semibold text-[#7CFFB2]/80">{tr("Таразы")}</p>
          <p className="num font-mono text-7xl font-bold text-[#7CFFB2]" aria-live="polite">{now.toFixed(2)} <span className="text-3xl">{tr("г")}</span></p>
          <p className="mt-1 text-xs uppercase tracking-wider text-[#7CFFB2]/60">{tr("Модельдік деректер")}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="rounded-xl bg-white p-4 shadow-card"><p className="text-base text-ink-mute">{tr("Дейін")}</p><p className="num text-4xl font-bold text-navy">{before.toFixed(2)} {tr("г")}</p></div>
          <div className="rounded-xl bg-white p-4 shadow-card"><p className="text-base text-ink-mute">{tr("Кейін")}</p><p className="num text-4xl font-bold text-navy">{done || clock.status === 'finished' ? tr("{0} г", e02Reading(E02.duration, open).toFixed(2)) : '…'}</p></div>
        </div>
        <div className="flex flex-wrap gap-3">
          {clock.status === 'running' ? (
            <Button size="lg" variant="secondary" onClick={clock.pause} icon={<Pause size={22} />} className="text-lg">{tr("Кідірту")}</Button>
          ) : (
            <Button size="lg" variant="teal" onClick={clock.play} disabled={clock.status === 'finished' || done} icon={<Play size={22} />} className="text-lg">{clock.status === 'paused' ? tr("Жалғастыру") : tr("Араластыру")}</Button>
          )}
          <Button size="lg" variant="secondary" onClick={clock.finish} disabled={clock.status === 'finished' || done} className="text-lg">{tr("Соңына дейін")}</Button>
        </div>
        <p className="text-lg font-semibold text-navy">{open ? tr("Колбаның аузы ашық — газ сыртқа шыға алады.") : tr("Колба тығынмен тығыз жабылған — газ сыртқа шықпайды.")}</p>
      </div>
    </div>
  );
}

export function DemoPage() {
  const { fs, toggle } = useFullscreen();
  const [step, setStep] = useState<Step>(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [conf, setConf] = useState<Confidence | null>(null);
  const [locked, setLocked] = useState(false);
  const [closedDone, setClosedDone] = useState(false);
  const [openDone, setOpenDone] = useState(false);
  const [tally, setTally] = useState<Record<string, number>>({});
  const [runKey, setRunKey] = useState(0);
  const key = KEYS.e02;

  const reset = () => {
    setStep(0);
    setChoice(null);
    setConf(null);
    setLocked(false);
    setClosedDone(false);
    setOpenDone(false);
    setTally({});
    setRunKey((k) => k + 1);
  };
  const canNext = step === 0 || (step === 1 && locked) || (step === 2 && closedDone) || (step === 3 && openDone);
  const correct = choice === key.correct.main;
  const totalHall = Object.values(tally).reduce((s, x) => s + x, 0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'ArrowRight' && canNext && step < 4) setStep((s) => (s + 1) as Step);
      if (e.key === 'ArrowLeft' && step > 0) setStep((s) => (s - 1) as Step);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canNext, step]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex items-center gap-4 border-b border-line bg-white px-6 py-3">
        <Logo size={40} />
        <div className="leading-tight">
          <p className="text-lg font-bold text-navy">{tr("Реакцияға дейін ойлан")}</p>
          <p className="text-sm text-ink-mute">{tr("Демонстрация режимі · №2 «")}{def.title}»</p>
        </div>
        <ol className="mx-auto hidden items-center gap-2 lg:flex" aria-label={tr("Демонстрация қадамдары")}>
          {STEP_NAMES.map((n, i) => (
            <li key={n} className={cx('rounded-full px-3 py-1 text-sm font-semibold', i === step ? 'bg-navy text-white' : i < step ? 'bg-teal-50 text-teal-700' : 'text-ink-mute')} aria-current={i === step ? 'step' : undefined}>
              {i + 1}. {n}
            </li>
          ))}
        </ol>
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={reset} icon={<RotateCcw size={18} />}>{tr("Қайта бастау")}</Button>
          <LanguageSwitch />
          <Button variant="secondary" onClick={toggle} icon={fs ? <Minimize size={18} /> : <Maximize size={18} />} data-testid="fullscreen">{fs ? tr("Терезеге") : tr("Толық экран")}</Button>
          <Link to="/" className="inline-flex h-10 items-center gap-1 rounded-lg px-3 font-semibold text-navy hover:bg-navy-50" aria-label={tr("Демонстрациядан шығу")}><X size={20} /></Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-6 py-8">
        {step === 0 && (
          <div className="grid items-center gap-8 xl:grid-cols-[1.3fr_1fr]">
            <div className="overflow-hidden rounded-2xl border border-line bg-white"><E02Scene open={false} t={0} mixed={false} big /></div>
            <div>
              <p className="text-xl font-bold uppercase tracking-wider text-stage-predict">{tr("Болжамға сұрақ")}</p>
              <p className="mt-3 text-3xl font-semibold leading-snug text-navy">{def.question}</p>
              <div className="mt-6 flex flex-wrap gap-3">{OPTIONS.map((o) => <span key={o.id} className="rounded-xl border-2 border-navy-100 bg-white px-5 py-3 text-2xl font-bold text-navy">{o.label}</span>)}</div>
              <p className="mt-6 text-xl text-ink-soft">{tr("Жауабыңызды ойлаңыз да, карточкамен сенімділігіңізді көрсетіңіз: 1 — болжап отырмын, 2 — шамамен білемін, 3 — сенімдімін.")}</p>
              <details className="mt-6 rounded-xl bg-white p-4 shadow-card">
                <summary className="cursor-pointer text-lg font-semibold text-navy">{tr("Зал болжамын санау (міндетті емес)")}</summary>
                <div className="mt-3 space-y-2">
                  {OPTIONS.map((o) => (
                    <div key={o.id} className="flex items-center gap-3 text-lg">
                      <span className="w-40 font-semibold">{o.label}</span>
                      <button className="rounded-md border border-line p-2" aria-label={tr("{0}: азайту", o.label)} onClick={() => setTally((t) => ({ ...t, [o.id]: Math.max(0, (t[o.id] ?? 0) - 1) }))}><Minus size={18} /></button>
                      <span className="num w-10 text-center text-2xl font-bold">{tally[o.id] ?? 0}</span>
                      <button className="rounded-md border border-line p-2" aria-label={tr("{0}: арттыру", o.label)} onClick={() => setTally((t) => ({ ...t, [o.id]: (t[o.id] ?? 0) + 1 }))}><Plus size={18} /></button>
                    </div>
                  ))}
                </div>
              </details>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="mx-auto max-w-4xl">
            <p className="text-xl font-bold uppercase tracking-wider text-stage-predict">{tr("1. Болжа")}</p>
            <h1 className="mt-2 text-4xl font-bold">{tr("Жабық колбада таразының көрсеткіші қалай өзгереді?")}</h1>
            <div role="radiogroup" aria-label={tr("Болжам")} className="mt-6 grid gap-3 sm:grid-cols-3">
              {OPTIONS.map((o) => (
                <button key={o.id} role="radio" aria-checked={choice === o.id} disabled={locked} onClick={() => setChoice(o.id)}
                  className={cx('rounded-2xl border-4 px-6 py-8 text-3xl font-bold transition-all', choice === o.id ? 'border-stage-predict bg-stage-predict text-white' : 'border-line bg-white text-navy hover:border-navy-200')}>
                  {o.label}
                </button>
              ))}
            </div>
            <p className="mt-8 text-2xl font-semibold text-navy">{tr("Сенімділік:")}</p>
            <div role="radiogroup" aria-label={tr("Сенімділік")} className="mt-3 grid grid-cols-3 gap-3">
              {CONFIDENCE.map((c) => (
                <button key={c.value} role="radio" aria-checked={conf === c.value} disabled={locked} onClick={() => setConf(c.value)}
                  className={cx('rounded-2xl border-4 px-4 py-5 text-center transition-all', conf === c.value ? 'border-stage-predict bg-[#EFF4FF]' : 'border-line bg-white')}>
                  <span className="block text-5xl font-extrabold text-stage-predict">{c.value}</span>
                  <span className="text-xl font-semibold text-navy">{c.label}</span>
                </button>
              ))}
            </div>
            <Button size="lg" className="mt-8 h-16 w-full text-2xl" style={{ background: choice && conf && !locked ? '#2563EB' : undefined }} disabled={!choice || !conf || locked} onClick={() => setLocked(true)} icon={<Lock size={24} />} data-testid="demo-lock">
              {locked ? tr("Болжам бекітілді") : tr("Болжамды бекіту")}
            </Button>
            {!locked && <p className="mt-3 text-center text-lg text-ink-mute">{tr("Тәжірибе болжам мен сенімділік белгіленгеннен кейін ғана басталады.")}</p>}
          </div>
        )}

        {step === 2 && <RunStage key={`c${runKey}`} open={false} done={closedDone} onDone={() => setClosedDone(true)} />}
        {step === 3 && <RunStage key={`o${runKey}`} open done={openDone} onDone={() => setOpenDone(true)} />}

        {step === 4 && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border-4 border-stage-predict/40 bg-white p-6">
                <p className="text-lg font-bold uppercase text-stage-predict">{tr("Болжам")}</p>
                <p className="mt-2 text-3xl font-bold text-navy">{OPTIONS.find((o) => o.id === choice)?.label}</p>
                <p className="text-xl text-ink-soft">{tr("Сенімділік:")} {conf}</p>
                {totalHall > 0 && <p className="mt-3 text-lg text-ink-soft">{tr("Зал:")} {OPTIONS.map((o) => `${o.label} — ${tally[o.id] ?? 0}`).join(', ')}</p>}
              </div>
              <div className="rounded-2xl border-4 border-stage-observe/40 bg-white p-6">
                <p className="text-lg font-bold uppercase text-stage-observe">{tr("Жабық колба")}</p>
                <p className="num mt-2 text-3xl font-bold text-navy">{e02Reading(0, false).toFixed(2)} → {e02Reading(E02.duration, false).toFixed(2)} {tr("г")}</p>
                <p className="text-xl font-semibold text-teal-700">{tr("өзгермейді")}</p>
              </div>
              <div className="rounded-2xl border-4 border-stage-observe/40 bg-white p-6">
                <p className="text-lg font-bold uppercase text-stage-observe">{tr("Ашық колба")}</p>
                <p className="num mt-2 text-3xl font-bold text-navy">{e02Reading(0, true).toFixed(2)} → {e02Reading(E02.duration, true).toFixed(2)} {tr("г")}</p>
                <p className="text-xl font-semibold text-red-700">{tr("азаяды (газ ұшып кетті)")}</p>
              </div>
            </div>
            <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
              <SimChart height={260} xLabel={tr("уақыт, с")} yLabel={tr("масса, г")} xDomain={[0, E02.duration]} yDomain={[151.6, 152.6]}
                series={[{ name: tr("Жабық колба"), color: '#2563EB', points: sample((t) => e02Mass(t, false), E02.duration) }, { name: tr("Ашық колба"), color: '#B45309', points: sample((t) => e02Mass(t, true), E02.duration) }]} />
              <div className="rounded-2xl bg-navy p-8 text-white">
                <p className="text-lg font-bold uppercase tracking-wider text-teal-100">{correct ? tr("Болжам расталды") : tr("Болжам расталмады — бұл жаңалықтың басы!")}</p>
                <p className="mt-3 text-3xl font-bold leading-snug">{tr("Массаның сақталу заңы")}</p>
                <p className="mt-3 text-2xl leading-relaxed text-white/90">{key.law}</p>
                <p className="mt-4 text-xl leading-relaxed text-white/80">{tr("Жабық ыдыста газ сыртқа шықпайды — масса өзгермейді. Ашық ыдыста масса азаяды, себебі газ ауаға ұшып кетеді: масса жоғалған жоқ.")}</p>
                <p className="mt-4 text-lg text-white/70">{tr("Модельдің шегі:")} {key.modelLimit}</p>
              </div>
            </div>
            <p className="text-center text-2xl font-semibold text-navy">«{SLOGAN_1} {SLOGAN_2}»</p>
          </div>
        )}
      </main>

      <footer className="flex items-center justify-between border-t border-line bg-white px-6 py-4">
        <Button size="lg" variant="secondary" disabled={step === 0} onClick={() => setStep((s) => (s - 1) as Step)} icon={<ArrowLeft size={22} />} className="text-lg">{tr("Артқа")}</Button>
        <p className="text-base text-ink-mute">{tr("Барлық мәндер — иллюстрациялық модельдік деректер · ← → пернелері")}</p>
        <Button size="lg" disabled={!canNext || step >= 4} onClick={() => setStep((s) => (s + 1) as Step)} className="text-lg" data-testid="demo-next">
          {step === 1 && !locked ? tr("Алдымен болжамды бекітіңіз") : tr("Келесі")} <ArrowRight size={22} />
        </Button>
      </footer>
    </div>
  );
}
