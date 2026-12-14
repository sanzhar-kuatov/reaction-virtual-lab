import { Download } from 'lucide-react';
import { periodLabel } from '@/content/methodology';
import { Button, Card } from '@/components/ui';
import { monitoringCsv } from '@/lib/csv';
import { monitoring } from '@/lib/diagnostics';
import { downloadText, fileStamp } from '@/lib/exchange';
import { DemoToggle } from './OverviewTab';
import type { TeacherData } from './types';
import { tr } from '@/i18n';

export function MonitoringTab({ attempts, assessments, demo, setDemo }: TeacherData) {
  const at = attempts.filter((a) => demo || !a.isDemo);
  const map = new Map(assessments.map((x) => [x.attemptId, x.scores]));
  const rows = monitoring(at, map);
  const lines: [string, keyof (typeof rows)[number]][] = [
    [tr("Болжамын себеппен негіздеген оқушылар (%)"), 'reasoned'],
    [tr("Модельдегі өзгерісті сандық көрсеткішпен сипаттаған оқушылар (%)"), 'quantitative'],
    [tr("Болжам мен нәтижені дұрыс салыстырған оқушылар (%)"), 'compared'],
    [tr("Қорытындыны заңдылықпен негіздеген оқушылар (%)"), 'lawBased'],
    [tr("«Сенімді қате» аймағындағы болжамдар үлесі (%)"), 'confidentWrong'],
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <DemoToggle value={demo} onChange={setDemo} />
        <Button size="sm" variant="secondary" icon={<Download size={15} />} onClick={() => downloadText(`monitoring-${fileStamp()}.csv`, monitoringCsv(rows), 'text/csv;charset=utf-8')}>CSV</Button>
      </div>
      <Card className="overflow-x-auto p-5">
        <h2 className="text-lg font-bold">{tr("Нәтижелерді тіркеу кестесі")}</h2>
        <p className="mb-3 text-sm text-ink-soft">{tr("Нәтижелілік оқу жылында үш рет — бастапқы, аралық және қорытынды кезеңде — анықталады. Кезеңді әр зерттеуге «Оқушылар» бөлімінде белгілеңіз.")}</p>
        <table className="w-full min-w-[640px] text-sm">
          <thead><tr className="text-left text-ink-mute"><th className="py-2">{tr("Көрсеткіш")}</th>{rows.map((r) => <th key={r.period} className="py-2 text-center">{periodLabel(r.period)} <span className="font-normal">(n={r.n})</span></th>)}</tr></thead>
          <tbody>{lines.map(([label, k]) => <tr key={k} className="border-t border-line"><td className="py-2 pr-3">{label}</td>{rows.map((r) => <td key={r.period} className="num py-2 text-center font-semibold">{r.n ? `${r[k]}%` : '—'}</td>)}</tr>)}</tbody>
        </table>
        <p className="mt-3 text-xs text-ink-mute">{tr("Есептеу тек аяқталған зерттеулерден жүргізіледі. Мұғалімнің рубрика бағасы бар болса, ол қолданылады (2 балл = критерий орындалды); жоқ болса — жазбаның толықтығы бойынша шамамен бағаланады, ал «заңдылықпен негіздеу» тек мұғалім бағасынан саналады. «Сенімді қате» үлесінің азаюы — қате түсініктердің түзелгенінің ең айқын көрсеткіші.")}</p>
      </Card>
    </div>
  );
}
