import { CheckCircle2, CircleDashed, PlayCircle, ShieldAlert } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '@/app/AppContext';
import { EXPERIMENTS } from '@/content/experiments';
import { LEVEL_LABEL, MODULES } from '@/content/modules';
import { Card, EmptyState, LevelChip, PageHeader, ProgressBar, Segmented } from '@/components/ui';
import { store, useLive } from '@/data/store';
import { statusByExperiment } from '../progress';
import { tr } from '@/i18n';

export function CataloguePage() {
  const [params, setParams] = useSearchParams();
  const mod = params.get('module') ?? 'all';
  const level = params.get('level') ?? 'all';
  const { activeStudent } = useApp();
  const attempts = useLive(() => (activeStudent ? store.listAttempts({ studentId: activeStudent.id }) : Promise.resolve([])), [activeStudent?.id]) ?? [];
  const st = statusByExperiment(attempts);
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v === 'all') p.delete(k);
    else p.set(k, v);
    setParams(p, { replace: true });
  };
  const list = EXPERIMENTS.filter((e) => (mod === 'all' || e.moduleId === mod) && (level === 'all' || e.level === level));
  const completed = EXPERIMENTS.filter((e) => (st.get(e.id)?.completed ?? 0) > 0).length;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <PageHeader eyebrow={tr("Тәжірибелер")} title={tr("12 тәжірибе сценарийі")} text={tr("Әр тәжірибе төрт қадаммен жүргізіледі: Болжа → Бақыла → Салыстыр → Негізде. Модель болжам бекітілгеннен кейін ғана ашылады.")} />
      {activeStudent && (
        <Card className="mb-6 flex flex-wrap items-center gap-4 p-4">
          <span className="text-sm font-semibold text-navy">{activeStudent.name}: {completed} {tr("/ 12 тәжірибе аяқталды")}</span>
          <div className="min-w-[200px] flex-1"><ProgressBar value={completed} max={12} label={tr("Жалпы прогресс")} /></div>
        </Card>
      )}
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <Segmented label={tr("Модуль сүзгісі")} value={mod} onChange={(v) => set('module', v)} options={[{ value: 'all', label: tr("Барлық модульдер") }, ...MODULES.map((m) => ({ value: m.id, label: `${m.number}. ${m.title}` }))]} />
        <Segmented label={tr("Деңгей сүзгісі")} value={level} onChange={(v) => set('level', v)} options={[{ value: 'all', label: tr("Барлық деңгей") }, ...(['A', 'B', 'C'] as const).map((l) => ({ value: l, label: `${l} · ${LEVEL_LABEL[l]}` }))]} />
      </div>
      {list.length === 0 ? (
        <EmptyState title={tr("Сүзгіге сай тәжірибе жоқ")} text={tr("Басқа модульді немесе деңгейді таңдап көр.")} />
      ) : (
        MODULES.filter((m) => list.some((e) => e.moduleId === m.id)).map((m) => (
          <section key={m.id} className="mb-8">
            <h2 className="mb-3 text-lg font-bold">{m.number}{tr("-модуль. «")}{m.title}» <span className="text-sm font-normal text-ink-mute">— {m.goal}</span></h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {list.filter((e) => e.moduleId === m.id).map((e) => {
                const s = st.get(e.id);
                const href = s?.open ? `/lab/${e.id}/${s.open.id}` : `/lab/${e.id}`;
                return (
                  <Card key={e.id} className="flex flex-col p-5" data-testid={`exp-card-${e.id}`}>
                    <div className="flex items-start justify-between gap-2">
                      <span className="num text-3xl font-extrabold text-navy-400">№{e.number}</span>
                      <LevelChip level={e.level} />
                    </div>
                    <h3 className="mt-2 text-lg font-bold leading-snug">{e.title}</h3>
                    <p className="mt-1 text-sm text-ink-soft">{e.shortDescription}</p>
                    <p className="mt-2 text-xs text-ink-mute">{e.topic}</p>
                    {e.virtualOnly && <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-red-700"><ShieldAlert size={14} /> {tr("Тек виртуалды")}</p>}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        {s?.status === 'inProgress' ? <><PlayCircle size={15} className="text-amber-600" /> {tr("Жалғасуда")}</> : s?.completed ? <><CheckCircle2 size={15} className="text-teal-700" /> {tr("Аяқталды (")}{s.completed})</> : <><CircleDashed size={15} className="text-ink-mute" /> {tr("Басталмаған")}</>}
                      </span>
                      <Link to={s?.completed && !s.open ? `/lab/${e.id}` : href} className="inline-flex h-9 items-center rounded-lg bg-navy px-3 text-sm font-semibold text-white hover:bg-navy-700">
                        {s?.open ? tr("Жалғастыру") : s?.completed ? tr("Қайта зерттеу") : tr("Бастау")}
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
