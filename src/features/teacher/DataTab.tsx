import { Database, Download, FileUp, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { useApp } from '@/app/AppContext';
import { Button, Card, useConfirm, useToast } from '@/components/ui';
import { seedDemo } from '@/data/demoSeed';
import { store } from '@/data/store';
import { attemptsCsv } from '@/lib/csv';
import { applyImport, buildExport, downloadText, fileStamp, parseImport, type ImportSummary } from '@/lib/exchange';
import type { TeacherData } from './types';

export function DataTab({ students, attempts, assessments }: TeacherData) {
  const { settings } = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<{ file: string; ok: boolean; text: string }[]>([]);
  const hasDemo = students.some((s) => s.isDemo);

  const exportAll = async (includeDemo: boolean) => {
    const data = await buildExport(store, { includeDemo });
    downloadText(`reaktsiya-backup-${fileStamp()}.json`, JSON.stringify(data, null, 2), 'application/json');
    await store.saveSettings({ lastBackupAt: new Date().toISOString() });
    toast('Резервтік көшірме сақталды');
  };
  const sum = (s: ImportSummary) => `оқушы: +${s.studentsAdded} (біріктірілді ${s.studentsMerged}); зерттеу: +${s.attemptsAdded}, жаңартылды ${s.attemptsUpdated}, өткізілді ${s.attemptsSkipped}; баға: ${s.assessments}; сценарий: ${s.scenarios}`;
  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const out: typeof report = [];
    for (const f of Array.from(files)) {
      try {
        if (f.size > 20 * 1024 * 1024) throw new Error('Файл тым үлкен (20 МБ-тан асады).');
        const r = parseImport(await f.text());
        if (!r.ok) out.push({ file: f.name, ok: false, text: r.error });
        else out.push({ file: f.name, ok: true, text: sum(await applyImport(store, r.data)) });
      } catch (e) {
        out.push({ file: f.name, ok: false, text: e instanceof Error ? e.message : 'Белгісіз қате' });
      }
    }
    setReport(out);
    setBusy(false);
    if (fileRef.current) fileRef.current.value = '';
    toast(out.every((x) => x.ok) ? 'Импорт аяқталды' : 'Кейбір файлдар импортталмады', out.every((x) => x.ok) ? 'success' : 'error');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5">
        <h2 className="text-lg font-bold">Экспорт</h2>
        <p className="mt-1 text-sm text-ink-soft">Деректер тек осы браузерде сақталады. Браузер деректерін тазаласа, нәтижелер жоғалады — тұрақты резервтік көшірме жасаңыз.</p>
        <p className="mt-2 text-xs text-ink-mute">Соңғы резервтік көшірме: {settings.lastBackupAt ? new Date(settings.lastBackupAt).toLocaleString('kk-KZ') : 'жасалмаған'}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => exportAll(false)} icon={<Download size={17} />} disabled={!students.some((s) => !s.isDemo)}>Толық JSON көшірме</Button>
          {hasDemo && <Button variant="secondary" onClick={() => exportAll(true)} icon={<Download size={17} />}>JSON (демомен бірге)</Button>}
          <Button variant="secondary" disabled={!attempts.length} icon={<Download size={17} />} onClick={() => downloadText(`zertteuler-${fileStamp()}.csv`, attemptsCsv(attempts, students, assessments), 'text/csv;charset=utf-8')}>Зерттеулер CSV (Excel)</Button>
        </div>
        <p className="mt-3 text-xs text-ink-mute">Файлдарда оқушылардың аты-жөні бар — оларды қауіпсіз жерде сақтаңыз.</p>
      </Card>
      <Card className="p-5">
        <h2 className="text-lg font-bold">Импорт (сыныптың нәтижелерін жинау)</h2>
        <p className="mt-1 text-sm text-ink-soft">Оқушылар «Менің нәтижелерім» бөлімінен экспорттаған JSON файлдарын бір мезетте бірнешеуін таңдауға болады. Бар деректер өшірілмейді, бекітілген болжамдар өзгертілмейді.</p>
        <input ref={fileRef} type="file" accept="application/json,.json" multiple className="sr-only" id="import-file" aria-label="JSON файлдарды импорттау" onChange={(e) => onFiles(e.target.files)} data-testid="import-input" />
        <Button className="mt-3" variant="teal" disabled={busy} onClick={() => fileRef.current?.click()} icon={<FileUp size={17} />}>{busy ? 'Импортталуда…' : 'JSON файлдарды таңдау'}</Button>
        {report.length > 0 && (
          <ul className="mt-3 space-y-1.5 text-sm" role="status">
            {report.map((r, i) => <li key={i} className={r.ok ? 'text-green-800' : 'text-red-700'}><strong>{r.file}:</strong> {r.text}</li>)}
          </ul>
        )}
      </Card>
      <Card className="p-5">
        <h2 className="text-lg font-bold">Демонстрациялық деректер</h2>
        <p className="mt-1 text-sm text-ink-soft">Кабинеттің мүмкіндіктерін көрсету үшін ойдан шығарылған 12 оқушының жауаптары. Олар барлық жерде «демо» деп белгіленеді және нақты нәтиже ретінде көрсетілмейді.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" disabled={hasDemo || busy} icon={<Database size={17} />} onClick={async () => { setBusy(true); try { await seedDemo(store); toast('Демонстрациялық деректер жүктелді'); } catch { toast('Демо деректерді жүктеу мүмкін болмады', 'error'); } finally { setBusy(false); } }}>Демо деректерді жүктеу</Button>
          <Button variant="secondary" disabled={!hasDemo || busy} icon={<Trash2 size={17} />} onClick={async () => { if (await confirm({ title: 'Демо деректерді жою', text: 'Тек «демо» белгісі бар оқушылар мен нәтижелер жойылады. Нақты деректерге әсер етпейді.', confirmLabel: 'Жою', danger: true })) { await store.clearDemo(); toast('Демо деректер жойылды'); } }}>Демо деректерді жою</Button>
        </div>
      </Card>
      <Card className="border-red-200 p-5">
        <h2 className="text-lg font-bold text-red-800">Барлық деректерді жою</h2>
        <p className="mt-1 text-sm text-ink-soft">Осы құрылғыдағы барлық оқушы, зерттеу, баға және сценарий біржола жойылады.</p>
        <Button className="mt-3" variant="danger" icon={<Trash2 size={17} />} onClick={async () => {
          if (!(await confirm({ title: 'Барлық деректерді жою?', text: 'Бұл әрекетті қайтару мүмкін емес. Алдымен JSON резервтік көшірме жасаңыз.', confirmLabel: 'Иә, жалғастыру', danger: true }))) return;
          if (!(await confirm({ title: 'Соңғы растау', text: `${students.length} оқушы және ${attempts.length} зерттеу жойылады. Шынымен жою керек пе?`, confirmLabel: 'Біржола жою', danger: true }))) return;
          await store.clearAll();
          toast('Барлық деректер жойылды');
        }}>Барлығын жою</Button>
      </Card>
    </div>
  );
}
