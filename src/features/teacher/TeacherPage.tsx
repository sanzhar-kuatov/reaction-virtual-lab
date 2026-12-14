import { BarChart3, ClipboardCheck, Database, Grid2x2, KeyRound, LayoutDashboard, LogOut, Settings2, Users } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/app/AppContext';
import { Button, Card, PageHeader, Tabs, TextInput } from '@/components/ui';
import { store, useLive } from '@/data/store';
import { AssessTab } from './AssessTab';
import { DataTab } from './DataTab';
import { KeysTab } from './KeysTab';
import { MatrixTab } from './MatrixTab';
import { MonitoringTab } from './MonitoringTab';
import { OverviewTab } from './OverviewTab';
import { SettingsTab } from './SettingsTab';
import { StudentsTab } from './StudentsTab';

type Tab = 'overview' | 'students' | 'matrix' | 'assess' | 'keys' | 'monitoring' | 'data' | 'settings';

function Gate() {
  const { settings, enterTeacherMode } = useApp();
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card className="p-6">
        <h1 className="text-2xl font-bold">Мұғалім кабинеті</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Мұнда оқушылардың нәтижелері, «Болжам сенімділігі матрицасы», бағалау рубрикасы және мұғалімге арналған кілт орналасқан.
        </p>
        <form
          className="mt-5 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!enterTeacherMode(pin)) setErr('PIN-код қате.');
          }}
        >
          {settings.teacherPinHash && <TextInput label="PIN-код" type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} autoComplete="off" />}
          {err && <p role="alert" className="text-sm font-medium text-red-700">{err}</p>}
          <Button type="submit" variant="primary" size="lg" className="w-full" data-testid="enter-teacher">Мұғалім режиміне кіру</Button>
        </form>
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Ескерту: бұл режим — қорғалған тіркелгі емес. Деректер осы браузерде сақталады; PIN-код кілтті оқушылардан жасыру үшін ғана қажет. Құрылғыны бөлек пайдаланыңыз.
        </p>
      </Card>
    </div>
  );
}

export function TeacherPage() {
  const { teacherMode, exitTeacherMode } = useApp();
  const [tab, setTab] = useState<Tab>('overview');
  const [demoPref, setDemoPref] = useState<boolean | null>(null);
  const data = useLive(async () => ({
    students: await store.listStudents(),
    attempts: await store.listAttempts(),
    assessments: await store.listAssessments(),
    scenarios: await store.listScenarios(),
  }), []);
  if (!teacherMode) return <Gate />;
  const base = data ?? { students: [], attempts: [], assessments: [], scenarios: [] };
  const hasDemo = base.students.some((s) => s.isDemo);
  // Нақты деректер жоқ болса, жүктелген демо деректер әдепкі бойынша көрсетіледі.
  const demo = demoPref ?? (hasDemo && !base.students.some((s) => !s.isDemo));
  const d = { ...base, demo, setDemo: setDemoPref };
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <PageHeader eyebrow="Мұғалім режимі" title="Мұғалім кабинеті" text="Сынып диагностикасы, бағалау және деректерді басқару. Статистика тек тіркелген нәтижелерден есептеледі." actions={<Button variant="secondary" onClick={exitTeacherMode} icon={<LogOut size={16} />}>Режимнен шығу</Button>} />
      {hasDemo && (
        <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900" role="note">
          <strong>Демонстрациялық деректер жүктелген.</strong> Олар ойдан шығарылған оқушылар мен жауаптар — нақты нәтиже емес. Статистикада оларды сүзгі арқылы қосуға не алып тастауға болады; «Деректер» бөлімінде толық жоюға болады.
        </div>
      )}
      <div className="mb-6">
        <Tabs<Tab>
          label="Мұғалім кабинетінің бөлімдері"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'overview', label: 'Шолу', icon: <LayoutDashboard size={16} /> },
            { id: 'students', label: 'Оқушылар', icon: <Users size={16} /> },
            { id: 'matrix', label: 'Матрица', icon: <Grid2x2 size={16} /> },
            { id: 'assess', label: 'Бағалау', icon: <ClipboardCheck size={16} /> },
            { id: 'keys', label: 'Кілт', icon: <KeyRound size={16} /> },
            { id: 'monitoring', label: 'Мониторинг', icon: <BarChart3 size={16} /> },
            { id: 'data', label: 'Деректер', icon: <Database size={16} /> },
            { id: 'settings', label: 'Баптаулар', icon: <Settings2 size={16} /> },
          ]}
        />
      </div>
      {data === undefined ? (
        <p className="text-ink-mute">Жүктелуде…</p>
      ) : (
        <>
          {tab === 'overview' && <OverviewTab {...d} />}
          {tab === 'students' && <StudentsTab {...d} />}
          {tab === 'matrix' && <MatrixTab {...d} />}
          {tab === 'assess' && <AssessTab {...d} />}
          {tab === 'keys' && <KeysTab />}
          {tab === 'monitoring' && <MonitoringTab {...d} />}
          {tab === 'data' && <DataTab {...d} />}
          {tab === 'settings' && <SettingsTab />}
        </>
      )}
    </div>
  );
}
