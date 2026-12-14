import { ArrowRight, BookOpenCheck, FileText, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EXPERIMENTS } from '@/content/experiments';
import { KEYS } from '@/content/keys';
import { SELF_CHECK_ITEMS, SELF_CHECK_VALUES } from '@/content/methodology';
import type { ExperimentDefinition } from '@/content/types';
import type { Attempt } from '@/data/types';
import { Button, Card, cx } from '@/components/ui';
import { useApp } from '@/app/AppContext';
import { tr } from '@/i18n';

export function ScientificExplanation({ def }: { def: ExperimentDefinition }) {
  const key = KEYS[def.id];
  return (
    <Card className="border-l-4 border-l-stage-justify p-5" data-testid="explanation">
      <p className="eyebrow mb-1 flex items-center gap-1.5 text-stage-justify">
        <BookOpenCheck size={15} /> {tr("Ғылыми түсіндірме")}
      </p>
      <p className="text-[15px] leading-relaxed text-ink">{key.explanation}</p>
      <div className="mt-3 rounded-lg bg-[#F4EFFF] px-3 py-2 text-sm">
        <span className="font-semibold text-stage-justify">{tr("Заңдылық:")} </span>
        {key.law}
      </div>
      <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
        <span className="font-semibold text-navy">{tr("Модельдің шегі:")} </span>
        {key.modelLimit}
      </div>
      <p className="mt-3 text-xs text-ink-mute">
        {tr("Өз қорытындыңды осы түсіндірмемен салыстыр. Болжамыңның дұрыс не қате болуы бағаға әсер етпейді — бағаланатыны негіздеу мен салыстырудың сапасы.")}
      </p>
    </Card>
  );
}

export function DonePanel({ def, attempt, update, onNewAttempt }: { def: ExperimentDefinition; attempt: Attempt; update: (fn: (a: Attempt) => Attempt, immediate?: boolean) => Promise<void>; onNewAttempt: () => void }) {
  const { settings } = useApp();
  const next = EXPERIMENTS.find((e) => e.number === def.number + 1);
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Card className="bg-gradient-to-br from-navy to-navy-600 p-6 text-white">
        <p className="eyebrow text-teal-100">{tr("Зерттеу аяқталды")}</p>
        <h2 className="mt-1 text-2xl font-bold text-white">
          №{def.number}. {def.title} — {attempt.attemptNo}{tr("-зерттеу")}
        </h2>
        <p className="mt-2 max-w-2xl text-white/85">
          {tr("Сен болжадың, бақыладың, салыстырдың және негіздедің. Нәтижең «Менің нәтижелерім» бөлімінде сақталды.")}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to={`/results/${attempt.id}`} className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 font-semibold text-navy hover:bg-navy-50">
            <FileText size={18} /> {tr("Зерттеу есебі")}
          </Link>
          <Button variant="teal" onClick={onNewAttempt} icon={<RotateCcw size={18} />} data-testid="new-attempt">
            {tr("Қайта зерттеу (жаңа болжам)")}
          </Button>
          {next && (
            <Link to={`/lab/${next.id}`} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/40 px-4 font-semibold text-white hover:bg-white/10">
              {tr("Келесі: №")}{next.number} <ArrowRight size={18} />
            </Link>
          )}
        </div>
      </Card>

      {settings.showExplanation ? (
        <ScientificExplanation def={def} />
      ) : (
        <Card className="p-5 text-sm text-ink-soft">{tr("Ғылыми түсіндірмені мұғалімің сабақта талқылайды.")}</Card>
      )}

      <Card className="p-5">
        <h3 className="text-lg font-bold">{tr("Өзімді бағалаймын")}</h3>
        <p className="mb-3 text-sm text-ink-soft">{tr("Қалыптастырушы бағалау парағы — өзіңе адал жауап бер.")}</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="text-left text-ink-mute">
                <th className="py-2 font-semibold">{tr("Оқушы әрекеті")}</th>
                {SELF_CHECK_VALUES.map((v) => (
                  <th key={v.value} className="py-2 text-center font-semibold">
                    {v.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SELF_CHECK_ITEMS.map((item) => (
                <tr key={item.id} className="border-t border-line">
                  <td className="py-2 pr-2">{item.text}</td>
                  {SELF_CHECK_VALUES.map((v) => (
                    <td key={v.value} className="py-2 text-center">
                      <input
                        type="radio"
                        className={cx('h-4 w-4 accent-[#0E9F8E]')}
                        name={`sc-${item.id}`}
                        aria-label={`${item.text}: ${v.label}`}
                        checked={attempt.selfCheck[item.id] === v.value}
                        onChange={() => update((a) => ({ ...a, selfCheck: { ...a.selfCheck, [item.id]: v.value } }), true)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
