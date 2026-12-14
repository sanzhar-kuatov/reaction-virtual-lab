import { ArrowLeft, CircleUserRound, Cloud, CloudOff, Eye, Lock, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '@/app/AppContext';
import { experimentById, isExperimentId } from '@/content/experiments';
import { moduleById } from '@/content/modules';
import { stageById, type StageId } from '@/content/methodology';
import { SIMS } from '@/content/registry';
import type { ExperimentDefinition, ExperimentId } from '@/content/types';
import { makeAttempt } from '@/data/factories';
import { store } from '@/data/store';
import type { Attempt } from '@/data/types';
import { Button, Card, Chip, EmptyState, LevelChip } from '@/components/ui';
import { ComparePanel } from './ComparePanel';
import { DonePanel } from './DonePanel';
import { JustifyPanel } from './JustifyPanel';
import { ObservePanel } from './ObservePanel';
import { PredictPanel } from './PredictPanel';
import { Stepper } from './Stepper';
import { useAttemptEditor } from './useAttemptEditor';
import { tr } from '@/i18n';

/** Creates a new attempt for the active student and returns its id. */
/** Creates a new attempt for the active student and returns its id. */
export async function createAttempt(studentId: string, experimentId: ExperimentId, isDemo = false) {
  const existing = await store.listAttempts({ studentId, experimentId });
  const no = existing.reduce((m, a) => Math.max(m, a.attemptNo), 0) + 1;
  const a = makeAttempt(studentId, experimentId, no, isDemo);
  await store.saveAttempt(a);
  return a.id;
}

function NeedProfile() {
  const { openProfileDialog } = useApp();
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <EmptyState
        icon={<CircleUserRound size={40} />}
        title={tr("Алдымен профиль таңда")}
        text={tr("Зерттеу нәтижелерің (болжам, бақылау, қорытынды) сенің профиліңе сақталады.")}
        action={
          <Button variant="teal" onClick={() => openProfileDialog()}>
            {tr("Профиль таңдау немесе құру")}
          </Button>
        }
      />
    </div>
  );
}

/** /lab/:expId — resume the unfinished attempt or start a new one. */
/** /lab/:expId — resume the unfinished attempt or start a new one. */
export function LabEntry() {
  const { expId } = useParams();
  const { activeStudent, ready } = useApp();
  const nav = useNavigate();
  const started = useRef(false);
  useEffect(() => {
    if (!ready || !activeStudent || !isExperimentId(expId) || started.current) return;
    started.current = true;
    (async () => {
      const list = await store.listAttempts({ studentId: activeStudent.id, experimentId: expId });
      const open = [...list].reverse().find((a) => a.stage !== 'done');
      const id = open ? open.id : await createAttempt(activeStudent.id, expId, activeStudent.isDemo);
      nav(`/lab/${expId}/${id}`, { replace: true });
    })();
  }, [ready, activeStudent, expId, nav]);
  if (!isExperimentId(expId)) return <Navigate to="/experiments" replace />;
  if (ready && !activeStudent) return <NeedProfile />;
  return <div className="p-10 text-center text-ink-mute">{tr("Зертхана дайындалуда…")}</div>;
}

function InfoPanel({ def, attempt }: { def: ExperimentDefinition; attempt: Attempt }) {
  const m = moduleById(def.moduleId);
  const locked = !!attempt.prediction.lockedAt;
  return (
    <div className="space-y-4">
      <Card className="p-4">
        <p className="eyebrow text-teal-700">
          {m.number}{tr("-модуль ·")} {m.title}
        </p>
        <h1 className="mt-1 text-xl font-bold leading-snug">
          №{def.number}. {def.title}
        </h1>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <LevelChip level={def.level} />
          <Chip>{def.topic}</Chip>
        </div>
        {def.virtualOnly && (
          <p className="mt-3 flex gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
            <ShieldAlert size={16} className="shrink-0" />
            {tr("Қауіпсіздік: бұл тәжірибе тек виртуалды түрде немесе мұғалімнің демонстрациясы ретінде жүргізіледі.")}
          </p>
        )}
      </Card>
      <Card className="border-l-4 border-l-stage-predict p-4">
        <p className="eyebrow mb-1 text-stage-predict">{tr("Болжамға сұрақ")}</p>
        <p className="text-[15px] leading-relaxed" data-testid="question">
          {def.question}
        </p>
      </Card>
      {locked && (
        <Card className="p-4">
          <p className="eyebrow mb-1 text-stage-observe">{tr("Айнымалылар")}</p>
          <p className="text-sm leading-relaxed">{def.variablesText}</p>
          <p className="eyebrow mb-1 mt-3 text-stage-observe">{tr("Бақылау тапсырмасы")}</p>
          <p className="text-sm leading-relaxed">{def.observationText}</p>
        </Card>
      )}
      <Card className="p-4">
        <p className="eyebrow mb-1 text-navy-400">{tr("Модельдің шегі")}</p>
        <p className="text-sm text-ink-soft">{tr("Модель нені көрсетпейді? Нақты тәжірибеде не басқаша болуы мүмкін? — «Негізде» кезеңінде жауап бер.")}</p>
      </Card>
      <p className="px-1 text-xs text-ink-mute">
        {tr("Модельдегі барлық сандар — иллюстрациялық модельдік деректер, нақты зертханадағы өлшем емес.")}
      </p>
    </div>
  );
}

function LockedModel({ def }: { def: ExperimentDefinition }) {
  const s = stageById('predict');
  return (
    <div className="flex h-full min-h-[360px] flex-col items-center justify-center rounded-card border-2 border-dashed border-[#BFD0F7] bg-[#F7F9FF] px-6 py-12 text-center" data-testid="model-locked">
      <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-card" style={{ background: s.color }}>
        <Lock size={30} />
      </span>
      <h2 className="text-xl font-bold">{tr("Модель әзірге жабық")}</h2>
      <p className="mt-2 max-w-md text-ink-soft">
        {tr("Виртуалды тәжірибе болжам толық жазылып, сенімділік белгіленгеннен кейін ғана іске қосылады. Бұл — әдістің басты шарты.")}
      </p>
      <p className="mt-4 max-w-md text-sm font-semibold text-navy">{tr("«Ойланбай көрілген тәжірибе — жай анимация. Болжаммен көрілген тәжірибе — зерттеу.»")}</p>
      <p className="mt-6 text-xs text-ink-mute">№{def.number}. {def.title}</p>
    </div>
  );
}

export function LabPage() {
  const { expId, attemptId } = useParams();
  const { activeStudent, ready, teacherMode } = useApp();
  const nav = useNavigate();
  const { attempt, update, saving, flush } = useAttemptEditor(attemptId);
  const [view, setView] = useState<StageId | 'done' | null>(null);

  useEffect(() => {
    if (attempt && view === null) setView(attempt.stage);
  }, [attempt, view]);
  useEffect(() => { setView(null); }, [attemptId]);

  const record = useCallback(
    (id: string, v: string | string[]) => update((a) => ({ ...a, observation: { ...a.observation, measurements: { ...a.observation.measurements, [id]: v } } })),
    [update],
  );
  const logRun = useCallback(
    (label: string) => update((a) => ({ ...a, observation: { ...a.observation, runs: [...a.observation.runs, { label, at: new Date().toISOString() }] } }), true),
    [update],
  );

  if (!isExperimentId(expId)) return <Navigate to="/experiments" replace />;
  const def = experimentById(expId)!;
  if (attempt === undefined || !ready) return <div className="p-10 text-center text-ink-mute">{tr("Жүктелуде…")}</div>;
  if (attempt === null || attempt.experimentId !== expId)
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState title={tr("Зерттеу табылмады")} text={tr("Бұл зерттеу жойылған немесе басқа құрылғыда жасалған болуы мүмкін.")} action={<Link className="font-semibold text-teal-700 underline" to="/experiments">{tr("Тәжірибелер тізіміне оралу")}</Link>} />
      </div>
    );
  const owner = activeStudent?.id === attempt.studentId;
  if (!owner && !teacherMode) return <NeedProfileOrOwner />;

  const Sim = SIMS[def.id];
  const locked = !!attempt.prediction.lockedAt;
  const current = view ?? attempt.stage;
  const finished = attempt.stage === 'done';
  const readOnly = finished || !owner;

  const newAttempt = async () => {
    await flush();
    const id = await createAttempt(attempt.studentId, def.id, attempt.isDemo);
    nav(`/lab/${def.id}/${id}`);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link to="/experiments" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-navy">
          <ArrowLeft size={16} /> {tr("Тәжірибелер")}
        </Link>
        <span className="text-sm text-ink-mute">
          · {attempt.attemptNo}{tr("-зерттеу")}{!owner && tr(" · мұғалімнің қарауы (тек оқу)")}
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-ink-mute" aria-live="polite">
          {saving === 'error' ? <CloudOff size={14} className="text-red-700" /> : <Cloud size={14} />}
          {saving === 'pending' ? tr("Сақталуда…") : saving === 'error' ? tr("Сақталмады") : tr("Барлық өзгеріс сақталды")}
        </span>
      </div>
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">
          <Stepper current={attempt.stage} viewing={current} onSelect={(s) => setView(s)} />
        </div>
        {finished && (
          <Button variant={current === 'done' ? 'primary' : 'secondary'} onClick={() => setView('done')} icon={<Eye size={16} />}>
            {tr("Қорытынды бет")}
          </Button>
        )}
      </div>

      {current === 'done' ? (
        <DonePanel def={def} attempt={attempt} update={update} onNewAttempt={newAttempt} />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[300px_minmax(0,1fr)_400px]">
          <aside className="order-1 min-w-0 lg:col-span-2 xl:col-span-1" aria-label={tr("Тәжірибе туралы")}>
            <InfoPanel def={def} attempt={attempt} />
          </aside>
          <section className="order-2 min-w-0" aria-label={tr("Виртуалды зертхана")}>
            {locked ? (
              <Card className="p-3 sm:p-4">
                <Sim measurements={attempt.observation.measurements} record={readOnly ? () => {} : record} logRun={readOnly ? () => {} : logRun} />
              </Card>
            ) : (
              <LockedModel def={def} />
            )}
          </section>
          <section className="order-3 min-w-0" aria-label={tr("Зерттеу парағы")}>
            <Card className="p-4 sm:p-5">
              {current === 'predict' && <PredictPanel def={def} attempt={attempt} update={update} onLocked={() => setView('observe')} />}
              {current === 'observe' && <ObservePanel def={def} attempt={attempt} update={update} readOnly={readOnly} onNext={() => setView('compare')} />}
              {current === 'compare' && <ComparePanel def={def} attempt={attempt} update={update} readOnly={readOnly} onNext={() => setView('justify')} />}
              {current === 'justify' && <JustifyPanel attempt={attempt} update={update} readOnly={readOnly} onDone={() => setView('done')} />}
            </Card>
          </section>
        </div>
      )}
    </div>
  );
}

function NeedProfileOrOwner() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <EmptyState
        icon={<CircleUserRound size={40} />}
        title={tr("Бұл зерттеу басқа оқушыға тиесілі")}
        text={tr("Өз профиліңді таңда немесе «Менің нәтижелерім» бөліміне өт.")}
        action={<Link className="font-semibold text-teal-700 underline" to="/results">{tr("Менің нәтижелерім")}</Link>}
      />
    </div>
  );
}
