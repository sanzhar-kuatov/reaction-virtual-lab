import { Copy, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { check, supabase } from '@/cloud/config';
import { Button, Card, TextInput, useConfirm, useToast } from '@/components/ui';
import type { StudentProfile } from '@/data/types';
import { tr } from '@/i18n';

interface ClassRow {
  id: string;
  name: string;
  code: string;
}

/** No 0/O, 1/I/L: codes are copied from the board by hand. */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
function makeCode(len = 6) {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

/** Server mode: classes and the join codes students type on their own devices. */
export function ClassesCard({ students }: { students: StudentProfile[] }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState<ClassRow[] | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = check(await supabase().from('classes').select('id, name, code').order('name'));
      setRows((data ?? []) as ClassRow[]);
    } catch {
      setErr(tr("Сыныптар тізімін жүктеу мүмкін болмады."));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const add = async () => {
    const n = name.trim();
    if (!n) return setErr(tr("Сынып атауын жазыңыз, мысалы 8 «Б»."));
    if (rows?.some((r) => r.name.toLowerCase() === n.toLowerCase())) return setErr(tr("Мұндай сынып бар."));
    setBusy(true);
    setErr('');
    try {
      for (let i = 0; ; i++) {
        const r = await supabase().from('classes').insert({ name: n, code: makeCode() });
        if (!r.error) break;
        if (r.error.code !== '23505' || i > 4) throw r.error; // 23505: code already taken → try another
      }
      setName('');
      toast(tr("Сынып құрылды"));
      await load();
    } catch {
      setErr(tr("Сыныпты сақтау мүмкін болмады. Интернетті тексеріңіз."));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c: ClassRow) => {
    const ok = await confirm({
      title: tr("Сыныпты жою"),
      text: tr("«{0}» сыныбы мен оның коды жойылады: бұл кодпен енді ешкім қосыла алмайды. Оқушылар мен олардың нәтижелері сақталады.", c.name),
      confirmLabel: tr("Жою"),
      danger: true,
    });
    if (!ok) return;
    try {
      check(await supabase().from('classes').delete().eq('id', c.id));
      toast(tr("Сынып жойылды"));
      await load();
    } catch {
      toast(tr("Сыныпты жою мүмкін болмады"), 'error');
    }
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast(tr("Код көшірілді"));
    } catch {
      /* clipboard unavailable: the code is selectable */
    }
  };

  return (
    <Card className="p-4">
      <h2 className="text-lg font-bold">{tr("Сыныптар және қосылу кодтары")}</h2>
      <p className="mt-1 text-sm text-ink-soft">{tr("Оқушы өз құрылғысында «Профиль таңдау» → аты-жөні және сынып коды арқылы қосылады. Содан кейін оның жұмысы осы кабинетке автоматты түрде келеді.")}</p>
      {rows === null && !err && <p className="mt-3 text-sm text-ink-mute">{tr("Жүктелуде…")}</p>}
      {rows && rows.length === 0 && <p className="mt-3 text-sm text-ink-mute">{tr("Әзірге сынып жоқ. Төменде алғашқы сыныпты құрыңыз.")}</p>}
      {rows && rows.length > 0 && (
        <ul className="mt-3 divide-y divide-line rounded-xl border border-line" data-testid="class-list">
          {rows.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 px-3 py-2">
              <span className="min-w-[6rem] font-semibold text-navy">{c.name}</span>
              <span className="select-all rounded-md bg-navy-50 px-2 py-0.5 font-mono text-lg font-bold tracking-widest text-navy" data-testid="class-code-value">{c.code}</span>
              <span className="text-xs text-ink-mute">{tr("оқушы: {0}", students.filter((s) => !s.isDemo && s.classGroup === c.name).length)}</span>
              <span className="ml-auto flex gap-1">
                <Button size="sm" variant="ghost" icon={<Copy size={15} />} onClick={() => copy(c.code)} aria-label={tr("«{0}» кодын көшіру", c.name)}>{tr("Көшіру")}</Button>
                <Button size="sm" variant="ghost" icon={<Trash2 size={15} />} onClick={() => remove(c)} aria-label={tr("«{0}» сыныбын жою", c.name)} />
              </span>
            </li>
          ))}
        </ul>
      )}
      <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void add(); }}>
        <TextInput label={tr("Жаңа сынып")} placeholder={tr("8 «А»")} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="w-48" />
        <Button type="submit" variant="teal" icon={<Plus size={16} />} disabled={busy}>{tr("Сынып құру")}</Button>
      </form>
      {err && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{err}</p>}
    </Card>
  );
}
