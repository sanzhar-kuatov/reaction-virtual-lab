import { Download, FileText, FlaskConical, PlayCircle, RotateCcw, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '@/app/AppContext';
import { EXPERIMENTS, experimentById } from '@/content/experiments';
import { confidenceLabel, rubricLevel, STAGES, verdictLabel } from '@/content/methodology';
import { Button, Card, Chip, EmptyState, PageHeader, ProgressBar, useConfirm, useToast } from '@/components/ui';
import { store, useLive } from '@/data/store';
import { totalScore } from '@/lib/assessment';
import { buildExport, downloadText, fileStamp } from '@/lib/exchange';
import { optionText } from '../workflow/shared';
import { createAttempt } from '../workflow/LabPage';
import { LOCALE, tr } from '@/i18n';

const stageName = (s: string) => (s === 'done' ? tr("Аяқталды") : STAGES.find((x) => x.id === s)?.name ?? s);
const fmt = (iso: string) => new Date(iso).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });

export function ResultsPage() {
  const { activeStudent, openProfileDialog } = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const nav = useNavigate();
  const attempts = useLive(() => (activeStudent ? store.listAttempts({ studentId: activeStudent.id }) : Promise.resolve([])), [activeStudent?.id]);
  const assessments = useLive(() => store.listAssessments(), []) ?? [];
  if (!activeStudent)
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState icon={<FlaskConical size={40} />} title={tr("Профиль таңдалмаған")} text={tr("Нәтижелерді көру үшін профиліңді таңда.")} action={<Button variant="teal" onClick={() => openProfileDialog()}>{tr("Профиль таңдау")}</Button>} />
      </div>
    );
  const list = attempts ?? [];
  const completedExps = new Set(list.filter((a) => a.stage === 'done').map((a) => a.experimentId));
  const done = list.filter((a) => a.stage === 'done').length;

  const remove = async (id: string, label: string) => {
    if (await confirm({ title: tr("Зерттеуді жою"), text: tr("«{0}» зерттеуі және оған мұғалімнің бағасы біржола жойылады. Бұл әрекетті қайтару мүмкін емес.", label), confirmLabel: tr("Жою"), danger: true })) {
      await store.deleteAttempt(id);
      toast(tr("Зерттеу жойылды"));
    }
  };
  const exportMine = async () => {
    const data = await buildExport(store, { studentId: activeStudent.id, includeDemo: activeStudent.isDemo });
    downloadText(`natizheler-${fileStamp()}.json`, JSON.stringify(data, null, 2), 'application/json');
    toast(tr("Нәтижелер JSON файлына сақталды — оны мұғаліміңе бере аласың"));
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
      <PageHeader
        eyebrow={tr("Менің нәтижелерім")}
        title={activeStudent.name}
        text={tr("Барлық зерттеулерің, бастапқы болжамдарың мен қорытындыларың осында сақталады. Жаңа зерттеу бұрынғы нәтижені өшірмейді.")}
        actions={<Button variant="secondary" onClick={exportMine} disabled={!list.length} icon={<Download size={18} />}>{tr("Нәтижелерімді экспорттау (JSON)")}</Button>}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-4"><p className="text-sm text-ink-mute">{tr("Аяқталған тәжірибелер")}</p><p className="num text-3xl font-bold text-navy">{completedExps.size} <span className="text-base text-ink-mute">/ 12</span></p><ProgressBar value={completedExps.size} max={12} label={tr("Аяқталған тәжірибелер")} /></Card>
        <Card className="p-4"><p className="text-sm text-ink-mute">{tr("Барлық зерттеулер")}</p><p className="num text-3xl font-bold text-navy">{list.length}</p><p className="text-xs text-ink-mute">{done} {tr("аяқталды ·")} {list.length - done} {tr("жалғасуда")}</p></Card>
        <Card className="p-4"><p className="text-sm text-ink-mute">{tr("Мұғалім бағалаған")}</p><p className="num text-3xl font-bold text-navy">{list.filter((a) => assessments.some((x) => x.attemptId === a.id)).length}</p></Card>
      </div>
      {!list.length ? (
        <EmptyState icon={<FlaskConical size={40} />} title={tr("Әзірге зерттеу жоқ")} text={tr("Алғашқы тәжірибені бастап, болжамыңды тексер!")} action={<Link to="/experiments" className="font-semibold text-teal-700 underline">{tr("Тәжірибелерге өту")}</Link>} />
      ) : (
        EXPERIMENTS.filter((e) => list.some((a) => a.experimentId === e.id)).map((e) => (
          <section key={e.id} className="mb-6">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">№{e.number}. {e.title}</h2>
              <Button size="sm" variant="secondary" icon={<RotateCcw size={15} />} onClick={async () => nav(`/lab/${e.id}/${await createAttempt(activeStudent.id, e.id, activeStudent.isDemo)}`)}>{tr("Жаңа зерттеу")}</Button>
            </div>
            <div className="space-y-2">
              {list.filter((a) => a.experimentId === e.id).reverse().map((a) => {
                const def = experimentById(a.experimentId)!;
                const as = assessments.find((x) => x.attemptId === a.id);
                return (
                  <Card key={a.id} className="p-4" data-testid="attempt-row">
                    <div className="flex flex-wrap items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-navy">{a.attemptNo}{tr("-зерттеу")}</strong>
                          <Chip color={a.stage === 'done' ? '#15803D' : '#B45309'}>{stageName(a.stage)}</Chip>
                          {as && <Chip color="#7C3AED">{tr("Мұғалім:")} {totalScore(as)}/10 · {rubricLevel(totalScore(as))}</Chip>}
                          <span className="text-xs text-ink-mute">{fmt(a.createdAt)}</span>
                        </div>
                        {a.prediction.lockedAt ? (
                          <p className="mt-1.5 text-sm">
                            <span className="text-ink-mute">{tr("Болжамым:")} </span>
                            {optionText(def, a.prediction.answers).map((o) => (o.part ? `${o.part}: ${o.text}` : o.text)).join('; ')}
                            <span className="text-ink-mute"> {tr("· Сенімділік:")} </span>{a.prediction.confidence} — {confidenceLabel(a.prediction.confidence ?? undefined)}
                            {a.comparison.verdict && <><span className="text-ink-mute"> · </span>{verdictLabel(a.comparison.verdict)}</>}
                          </p>
                        ) : (
                          <p className="mt-1.5 text-sm text-ink-mute">{tr("Болжам әлі бекітілмеген.")}</p>
                        )}
                        {a.justification.conclusion && a.stage === 'done' && <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{tr("Қорытынды:")} {a.justification.conclusion}</p>}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Link to={`/lab/${a.experimentId}/${a.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-navy hover:bg-navy-50">
                          <PlayCircle size={15} /> {a.stage === 'done' ? tr("Қарау") : tr("Жалғастыру")}
                        </Link>
                        <Link to={`/results/${a.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-navy hover:bg-navy-50">
                          <FileText size={15} /> {tr("Есеп")}
                        </Link>
                        <Button size="sm" variant="ghost" aria-label={tr("{0}-зерттеуді жою", a.attemptNo)} onClick={() => remove(a.id, tr("№{0}, {1}-зерттеу", e.number, a.attemptNo))} icon={<Trash2 size={15} />} />
                      </div>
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
