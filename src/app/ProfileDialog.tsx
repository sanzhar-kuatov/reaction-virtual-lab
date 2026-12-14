import { Check, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Button, Dialog, TextInput, useToast } from '@/components/ui';
import { makeStudent } from '@/data/factories';
import { store } from '@/data/store';
import { useApp } from './AppContext';

export function ProfileDialog() {
  const { profileDialogOpen, openProfileDialog, students, activeStudent, setActiveStudent } = useApp();
  const toast = useToast();
  const [name, setName] = useState('');
  const [group, setGroup] = useState('');
  const [error, setError] = useState('');
  const real = students.filter((s) => !s.isDemo);
  const demo = students.filter((s) => s.isDemo);

  const create = async () => {
    const n = name.trim();
    if (n.length < 2) {
      setError('Аты-жөніңді жаз (кемінде 2 әріп).');
      return;
    }
    if (real.some((s) => s.name.toLowerCase() === n.toLowerCase() && s.classGroup === group.trim())) {
      setError('Мұндай профиль бар. Оны тізімнен таңда.');
      return;
    }
    const st = makeStudent(n, group);
    await store.saveStudent(st);
    await setActiveStudent(st.id);
    toast(`«${st.name}» профилі құрылды`);
    setName('');
    setGroup('');
    setError('');
    openProfileDialog(false);
  };

  const pick = async (id: string) => {
    await setActiveStudent(id);
    openProfileDialog(false);
  };

  return (
    <Dialog open={profileDialogOpen} onClose={() => openProfileDialog(false)} title="Оқушы профилі">
      <p className="mb-4 text-sm text-ink-soft">
        Профиль тек осы құрылғыда, осы браузерде сақталады. Бұл — құпиясөзсіз жергілікті профиль, қорғалған тіркелгі емес.
      </p>
      {real.length > 0 && (
        <div className="mb-5">
          <h3 className="mb-2 text-sm font-semibold">Профильді таңда</h3>
          <ul className="max-h-56 space-y-1 overflow-auto">
            {real.map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => pick(s.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-line px-3 py-2 text-left hover:border-teal hover:bg-teal-50"
                >
                  <span>
                    <span className="font-semibold text-navy">{s.name}</span>
                    {s.classGroup && <span className="ml-2 text-sm text-ink-mute">{s.classGroup}</span>}
                  </span>
                  {activeStudent?.id === s.id && <Check size={18} className="text-teal-700" aria-label="таңдалған" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {demo.length > 0 && (
        <details className="mb-5 text-sm">
          <summary className="cursor-pointer font-semibold text-ink-soft">Демонстрациялық профильдер ({demo.length})</summary>
          <ul className="mt-2 space-y-1">
            {demo.map((s) => (
              <li key={s.id}>
                <button onClick={() => pick(s.id)} className="w-full rounded-md px-3 py-1.5 text-left hover:bg-slate-100">
                  {s.name} <span className="text-ink-mute">· {s.classGroup} · демо</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      <form
        className="space-y-3 rounded-xl bg-canvas p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <h3 className="text-sm font-semibold">Жаңа профиль</h3>
        <TextInput label="Аты-жөні" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" maxLength={80} />
        <TextInput label="Сынып (міндетті емес)" placeholder="мысалы, 8 «А»" value={group} onChange={(e) => setGroup(e.target.value)} maxLength={20} />
        {error && <p className="text-sm font-medium text-red-700" role="alert">{error}</p>}
        <Button type="submit" variant="teal" icon={<UserPlus size={18} />}>
          Профиль құру
        </Button>
      </form>
    </Dialog>
  );
}
