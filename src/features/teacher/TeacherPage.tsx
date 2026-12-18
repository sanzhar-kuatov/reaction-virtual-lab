import { BarChart3, ClipboardCheck, Cloud, UserCog, Database, Grid2x2, KeyRound, LayoutDashboard, LogOut, RefreshCw, Settings2, Users } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '@/app/AppContext';
import { TEACHER_CLOUD } from '@/cloud/config';
import { CloudTeacherStore } from '@/cloud/teacherStore';
import { Button, PageHeader, Tabs, useToast } from '@/components/ui';
import { store, useLive } from '@/data/store';
import { AssessTab } from './AssessTab';
import { DataTab } from './DataTab';
import { KeysTab } from './KeysTab';
import { MatrixTab } from './MatrixTab';
import { MonitoringTab } from './MonitoringTab';
import { OverviewTab } from './OverviewTab';
import { SettingsTab } from './SettingsTab';
import { StudentsTab } from './StudentsTab';
import { TeachersTab } from './TeachersTab';
import { TeacherGate } from './TeacherGate';
import { LOCALE, tr } from '@/i18n';

type Tab = 'overview' | 'students' | 'matrix' | 'assess' | 'keys' | 'monitoring' | 'data' | 'settings' | 'teachers';

export function TeacherPage() {
  const { teacherMode, exitTeacherMode, teacherLoginName, teacherIsAdmin } = useApp();
  const toast = useToast();
  const [refreshing, setRefreshing] = useState(false);
  const [, setTick] = useState(0);
  const cloud = TEACHER_CLOUD && store instanceof CloudTeacherStore ? store : null;
  const refresh = async () => {
    if (!cloud) return;
    setRefreshing(true);
    try {
      await cloud.load();
      toast(tr("Деректер жаңартылды"));
    } catch (e) {
      cloud.loadError = e instanceof Error ? e.message : String(e);
      toast(tr("Серверге қосылу мүмкін болмады"), 'error');
    } finally {
      setRefreshing(false);
      setTick((x) => x + 1);
    }
  };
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
      {cloud && (
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm" role="status">
          <Cloud size={18} className="text-teal-700" aria-hidden />
          <span>{tr("Сервер · логин:")} <strong>{teacherLoginName || '…'}</strong></span>
          <span className="text-ink-mute">{cloud.loadedAt ? tr("Жаңартылды: {0}", new Date(cloud.loadedAt).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })) : ''}</span>
          <Button size="sm" variant="secondary" className="ml-auto" icon={<RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />} disabled={refreshing} onClick={refresh} data-testid="cloud-refresh">{tr("Жаңарту")}</Button>
          {cloud.loadError && <p className="w-full font-medium text-red-700" role="alert">{tr("Деректерді серверден жүктеу мүмкін болмады. Интернетті тексеріп, «Жаңарту» батырмасын басыңыз.")}</p>}
        </div>
      )}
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
            ...(cloud && teacherIsAdmin ? [{ id: 'teachers' as const, label: tr("Мұғалімдер"), icon: <UserCog size={16} /> }] : []),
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
          {tab === 'teachers' && cloud && teacherIsAdmin && <TeachersTab />}
        </>
      )}
    </div>
  );
}
