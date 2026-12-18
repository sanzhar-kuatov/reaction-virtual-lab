import { Database, Download, FileUp, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { useApp } from '@/app/AppContext';
import { Button, Card, useConfirm, useToast } from '@/components/ui';
import { seedDemo } from '@/data/demoSeed';
import { store } from '@/data/store';
import { attemptsCsv } from '@/lib/csv';
import { applyImport, buildExport, downloadText, fileStamp, parseImport, type ImportSummary } from '@/lib/exchange';
import type { TeacherData } from './types';
import { TEACHER_CLOUD } from '@/cloud/config';
import { LOCALE, tr } from '@/i18n';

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
    toast(tr("Резервтік көшірме сақталды"));
  };
  const sum = (s: ImportSummary) => tr("оқушы: +{0} (біріктірілді {1}); зерттеу: +{2}, жаңартылды {3}, өткізілді {4}; баға: {5}; сценарий: {6}", s.studentsAdded, s.studentsMerged, s.attemptsAdded, s.attemptsUpdated, s.attemptsSkipped, s.assessments, s.scenarios);
  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const out: typeof report = [];
    for (const f of Array.from(files)) {
      try {
        if (f.size > 20 * 1024 * 1024) throw new Error(tr("Файл тым үлкен (20 МБ-тан асады)."));
        const r = parseImport(await f.text());
        if (!r.ok) out.push({ file: f.name, ok: false, text: r.error });
        else out.push({ file: f.name, ok: true, text: sum(await applyImport(store, r.data)) });
      } catch (e) {
        out.push({ file: f.name, ok: false, text: e instanceof Error ? e.message : tr("Белгісіз қате") });
      }
    }
    setReport(out);
    setBusy(false);
    if (fileRef.current) fileRef.current.value = '';
    toast(out.every((x) => x.ok) ? tr("Импорт аяқталды") : tr("Кейбір файлдар импортталмады"), out.every((x) => x.ok) ? 'success' : 'error');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5">
        <h2 className="text-lg font-bold">{tr("Экспорт")}</h2>
        <p className="mt-1 text-sm text-ink-soft">{TEACHER_CLOUD ? tr("Деректер серверде сақталады. Қосымша қауіпсіздік үшін мезгіл-мезгіл JSON көшірме жасап, оны сенімді жерде сақтаңыз.") : tr("Деректер тек осы браузерде сақталады. Браузер деректерін тазаласа, нәтижелер жоғалады — тұрақты резервтік көшірме жасаңыз.")}</p>
        <p className="mt-2 text-xs text-ink-mute">{tr("Соңғы резервтік көшірме:")} {settings.lastBackupAt ? new Date(settings.lastBackupAt).toLocaleString(LOCALE) : tr("жасалмаған")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => exportAll(false)} icon={<Download size={17} />} disabled={!students.some((s) => !s.isDemo)}>{tr("Толық JSON көшірме")}</Button>
          {hasDemo && <Button variant="secondary" onClick={() => exportAll(true)} icon={<Download size={17} />}>{tr("JSON (демомен бірге)")}</Button>}
          <Button variant="secondary" disabled={!attempts.length} icon={<Download size={17} />} onClick={() => downloadText(`zertteuler-${fileStamp()}.csv`, attemptsCsv(attempts, students, assessments), 'text/csv;charset=utf-8')}>{tr("Зерттеулер CSV (Excel)")}</Button>
        </div>
        <p className="mt-3 text-xs text-ink-mute">{tr("Файлдарда оқушылардың аты-жөні бар — оларды қауіпсіз жерде сақтаңыз.")}</p>
      </Card>
      <Card className="p-5">
        <h2 className="text-lg font-bold">{tr("Импорт (сыныптың нәтижелерін жинау)")}</h2>
        <p className="mt-1 text-sm text-ink-soft">{tr("Оқушылар «Менің нәтижелерім» бөлімінен экспорттаған JSON файлдарын бір мезетте бірнешеуін таңдауға болады. Бар деректер өшірілмейді, бекітілген болжамдар өзгертілмейді.")}{TEACHER_CLOUD && <> {tr("Импортталған деректер серверге жазылады — бұрынғы құрылғылардағы нәтижелерді осылай көшіруге болады.")}</>}</p>
        <input ref={fileRef} type="file" accept="application/json,.json" multiple className="sr-only" id="import-file" aria-label={tr("JSON файлдарды импорттау")} onChange={(e) => onFiles(e.target.files)} data-testid="import-input" />
        <Button className="mt-3" variant="teal" disabled={busy} onClick={() => fileRef.current?.click()} icon={<FileUp size={17} />}>{busy ? tr("Импортталуда…") : tr("JSON файлдарды таңдау")}</Button>
        {report.length > 0 && (
          <ul className="mt-3 space-y-1.5 text-sm" role="status">
            {report.map((r, i) => <li key={i} className={r.ok ? 'text-green-800' : 'text-red-700'}><strong>{r.file}:</strong> {r.text}</li>)}
          </ul>
        )}
      </Card>
      <Card className="p-5">
        <h2 className="text-lg font-bold">{tr("Демонстрациялық деректер")}</h2>
        <p className="mt-1 text-sm text-ink-soft">{tr("Кабинеттің мүмкіндіктерін көрсету үшін ойдан шығарылған 12 оқушының жауаптары. Олар барлық жерде «демо» деп белгіленеді және нақты нәтиже ретінде көрсетілмейді.")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" disabled={hasDemo || busy} icon={<Database size={17} />} onClick={async () => { setBusy(true); try { await seedDemo(store); toast(tr("Демонстрациялық деректер жүктелді")); } catch { toast(tr("Демо деректерді жүктеу мүмкін болмады"), 'error'); } finally { setBusy(false); } }}>{tr("Демо деректерді жүктеу")}</Button>
          <Button variant="secondary" disabled={!hasDemo || busy} icon={<Trash2 size={17} />} onClick={async () => { if (await confirm({ title: tr("Демо деректерді жою"), text: tr("Тек «демо» белгісі бар оқушылар мен нәтижелер жойылады. Нақты деректерге әсер етпейді."), confirmLabel: tr("Жою"), danger: true })) { try { await store.clearDemo(); toast(tr("Демо деректер жойылды")); } catch { toast(tr("Серверге қосылу мүмкін болмады"), 'error'); } } }}>{tr("Демо деректерді жою")}</Button>
        </div>
      </Card>
      <Card className="border-red-200 p-5">
        <h2 className="text-lg font-bold text-red-800">{tr("Барлық деректерді жою")}</h2>
        <p className="mt-1 text-sm text-ink-soft">{TEACHER_CLOUD ? tr("Сервердегі барлық оқушы, зерттеу, баға және сценарий біржола жойылады. Сыныптар мен кодтар сақталады.") : tr("Осы құрылғыдағы барлық оқушы, зерттеу, баға және сценарий біржола жойылады.")}</p>
        <Button className="mt-3" variant="danger" icon={<Trash2 size={17} />} onClick={async () => {
          if (!(await confirm({ title: tr("Барлық деректерді жою?"), text: tr("Бұл әрекетті қайтару мүмкін емес. Алдымен JSON резервтік көшірме жасаңыз."), confirmLabel: tr("Иә, жалғастыру"), danger: true }))) return;
          if (!(await confirm({ title: tr("Соңғы растау"), text: tr("{0} оқушы және {1} зерттеу жойылады. Шынымен жою керек пе?", students.length, attempts.length), confirmLabel: tr("Біржола жою"), danger: true }))) return;
          try {
            await store.clearAll();
            toast(tr("Барлық деректер жойылды"));
          } catch {
            toast(tr("Серверге қосылу мүмкін болмады"), 'error');
          }
        }}>{tr("Барлығын жою")}</Button>
      </Card>
    </div>
  );
}
