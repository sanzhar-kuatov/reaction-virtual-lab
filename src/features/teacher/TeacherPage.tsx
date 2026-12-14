import { BarChart3, ClipboardCheck, Database, Grid2x2, KeyRound, LayoutDashboard, LogOut, Settings2, Users } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/app/AppContext';
import { Button, PageHeader, Tabs } from '@/components/ui';
import { store, useLive } from '@/data/store';
import { AssessTab } from './AssessTab';
import { DataTab } from './DataTab';
import { KeysTab } from './KeysTab';
import { MatrixTab } from './MatrixTab';
import { MonitoringTab } from './MonitoringTab';
import { OverviewTab } from './OverviewTab';
import { SettingsTab } from './SettingsTab';
import { StudentsTab } from './StudentsTab';
import { TeacherGate } from './TeacherGate';
import { tr } from '@/i18n';

type Tab = 'overview' | 'students' | 'matrix' | 'assess' | 'keys' | 'monitoring' | 'data' | 'settings';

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
  if (!teacherMode) return <TeacherGate />;
  const base = data ?? { students: [], attempts: [], assessments: [], scenarios: [] };
  const hasDemo = base.students.some((s) => s.isDemo);
  // Нақты деректер жоқ болса, жүктелген демо деректер әдепкі бойынша көрсетіледі.
  const demo = demoPref ?? (hasDemo && !base.students.some((s) => !s.isDemo));
  const d = { ...base, demo, setDemo: setDemoPref };
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
      <PageHeader eyebrow={tr("Мұғалім режимі")} title={tr("Мұғалім кабинеті")} text={tr("Сынып диагностикасы, бағалау және деректерді басқару. Статистика тек тіркелген нәтижелерден есептеледі.")} actions={<Button variant="secondary" onClick={exitTeacherMode} icon={<LogOut size={16} />}>{tr("Режимнен шығу")}</Button>} />
      {hasDemo && (
        <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900" role="note">
          <strong>{tr("Демонстрациялық деректер жүктелген.")}</strong> {tr("Олар ойдан шығарылған оқушылар мен жауаптар — нақты нәтиже емес. Статистикада оларды сүзгі арқылы қосуға не алып тастауға болады; «Деректер» бөлімінде толық жоюға болады.")}
        </div>
      )}
      <div className="mb-6">
        <Tabs<Tab>
          label={tr("Мұғалім кабинетінің бөлімдері")}
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'overview', label: tr("Шолу"), icon: <LayoutDashboard size={16} /> },
            { id: 'students', label: tr("Оқушылар"), icon: <Users size={16} /> },
            { id: 'matrix', label: tr("Матрица"), icon: <Grid2x2 size={16} /> },
            { id: 'assess', label: tr("Бағалау"), icon: <ClipboardCheck size={16} /> },
            { id: 'keys', label: tr("Кілт"), icon: <KeyRound size={16} /> },
            { id: 'monitoring', label: tr("Мониторинг"), icon: <BarChart3 size={16} /> },
            { id: 'data', label: tr("Деректер"), icon: <Database size={16} /> },
            { id: 'settings', label: tr("Баптаулар"), icon: <Settings2 size={16} /> },
          ]}
        />
      </div>
      {data === undefined ? (
        <p className="text-ink-mute">{tr("Жүктелуде…")}</p>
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
