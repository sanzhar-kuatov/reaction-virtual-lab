import { FileText, Eye, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { experimentById } from '@/content/experiments';
import { PERIODS, type Period } from '@/content/methodology';
import { Button, Card, EmptyState, Segmented, TextInput, useConfirm, useToast } from '@/components/ui';
import { makeStudent } from '@/data/factories';
import { store } from '@/data/store';
import { quadrantOf } from '@/lib/diagnostics';
import { QUADRANTS } from '@/content/methodology';
import { classesOf, type TeacherData } from './types';

export function StudentsTab({ students, attempts }: TeacherData) {
  const confirm = useConfirm();
  const toast = useToast();
  const [cls, setCls] = useState('all');
  const [open, setOpen] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [group, setGroup] = useState('');
  const list = students.filter((s) => cls === 'all' || s.classGroup === cls);

  const add = async () => {
    if (name.trim().length < 2) return toast('Оқушының атын жазыңыз', 'error');
    await store.saveStudent(makeStudent(name, group));
    setName('');
    toast('Оқушы қосылды');
  };
  const del = async (id: string, n: string, count: number) => {
    if (await confirm({ title: 'Оқушыны жою', text: `«${n}» профилі және оның ${count} зерттеуі, бағалары мен сценарийлері біржола жойылады. Алдымен JSON резервтік көшірме жасауды ұсынамыз.`, confirmLabel: 'Біржола жою', danger: true })) {
      await store.deleteStudent(id);
      toast('Оқушы жойылды');
    }
  };
  const setPeriod = async (attemptId: string, p: Period | null) => {
    const a = await store.getAttempt(attemptId);
    if (a) await store.saveAttempt({ ...a, period: p });
  };

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <form className="grid gap-3 sm:grid-cols-[1fr_200px_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); void add(); }}>
          <TextInput label="Жаңа оқушы: аты-жөні" value={name} onChange={(e) => setName(e.target.value)} />
          <TextInput label="Сынып" value={group} onChange={(e) => setGroup(e.target.value)} placeholder="8 «А»" />
          <Button type="submit" variant="teal" icon={<UserPlus size={18} />}>Қосу</Button>
        </form>
      </Card>
      {classesOf(students).length > 0 && <Segmented label="Сынып сүзгісі" value={cls} onChange={setCls} options={[{ value: 'all', label: 'Барлық сынып' }, ...classesOf(students).map((c) => ({ value: c, label: c }))]} />}
      {list.length === 0 ? (
        <EmptyState title="Оқушы жоқ" text="Оқушылар өз профилін осы құрылғыда құрады немесе олардың нәтижелерін «Деректер» бөлімінде импорттауға болады." />
      ) : (
        list.map((s) => {
          const mine = attempts.filter((a) => a.studentId === s.id);
          return (
            <Card key={s.id} className="p-4">
              <div className="flex flex-wrap items-center gap-3">
                <button className="flex-1 text-left" onClick={() => setOpen(open === s.id ? null : s.id)} aria-expanded={open === s.id}>
                  <span className="font-bold text-navy">{s.name}</span>
                  <span className="ml-2 text-sm text-ink-mute">{s.classGroup || 'сыныпсыз'} · {mine.length} зерттеу · {mine.filter((a) => a.stage === 'done').length} аяқталды</span>
                  {s.isDemo && <span className="ml-2 rounded bg-amber-100 px-1.5 text-xs font-semibold text-amber-800">демо</span>}
                </button>
                <Button size="sm" variant="ghost" aria-label={`${s.name} жою`} icon={<Trash2 size={16} />} onClick={() => del(s.id, s.name, mine.length)} />
              </div>
              {open === s.id && (
                <div className="mt-3 overflow-x-auto">
                  {mine.length === 0 ? <p className="text-sm text-ink-mute">Зерттеу жоқ.</p> : (
                    <table className="w-full min-w-[720px] text-sm">
                      <thead><tr className="text-left text-ink-mute"><th className="py-1.5">Тәжірибе</th><th>Зерттеу</th><th>Кезең</th><th>Сенімділік</th><th>Матрица</th><th>Бағалау кезеңі</th><th /></tr></thead>
                      <tbody>
                        {mine.map((a) => {
                          const q = quadrantOf(a);
                          return (
                            <tr key={a.id} className="border-t border-line">
                              <td className="py-1.5">№{experimentById(a.experimentId)!.number}. {experimentById(a.experimentId)!.title}</td>
                              <td>{a.attemptNo}</td>
                              <td>{a.stage === 'done' ? 'аяқталды' : a.stage}</td>
                              <td>{a.prediction.confidence ?? '—'}</td>
                              <td>{q ? <span style={{ color: QUADRANTS[q].color }} className="font-semibold">{QUADRANTS[q].title}</span> : '—'}</td>
                              <td>
                                <select className="rounded-md border border-line px-1.5 py-1 text-xs" aria-label="Бағалау кезеңі" value={a.period ?? ''} onChange={(e) => setPeriod(a.id, (e.target.value || null) as Period | null)}>
                                  <option value="">—</option>
                                  {PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                                </select>
                              </td>
                              <td className="whitespace-nowrap text-right">
                                <Link to={`/lab/${a.experimentId}/${a.id}`} className="mr-2 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"><Eye size={14} /> Қарау</Link>
                                <Link to={`/results/${a.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"><FileText size={14} /> Есеп</Link>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </Card>
          );
        })
      )}
    </div>
  );
}
