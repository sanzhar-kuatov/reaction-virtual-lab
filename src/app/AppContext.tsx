import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { store, useLive } from '@/data/store';
import { DEFAULT_SETTINGS, type Settings, type StudentProfile } from '@/data/types';

/**
 * Not a security mechanism: a simple local hash so the PIN is not stored in plain text.
 * Anyone with access to the browser profile can read or reset local data.
 */
export function hashPin(pin: string): string {
  let h = 0x811c9dc5;
  const s = `reaction-lab:${pin}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

interface AppState {
  settings: Settings;
  ready: boolean;
  students: StudentProfile[];
  activeStudent: StudentProfile | null;
  setActiveStudent: (id: string | null) => Promise<void>;
  teacherMode: boolean;
  enterTeacherMode: (pin?: string) => boolean;
  exitTeacherMode: () => void;
  profileDialogOpen: boolean;
  openProfileDialog: (open?: boolean) => void;
}

const Ctx = createContext<AppState | null>(null);
const TEACHER_KEY = 'reaction-lab.teacherMode';

export function AppProvider({ children }: { children: ReactNode }) {
  const settings = useLive(() => store.getSettings(), []);
  const students = useLive(() => store.listStudents(), []);
  const [teacherMode, setTeacherMode] = useState(() => sessionStorage.getItem(TEACHER_KEY) === '1');
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);

  const s = settings ?? DEFAULT_SETTINGS;
  const activeStudent = useMemo(() => students?.find((x) => x.id === s.activeStudentId) ?? null, [students, s.activeStudentId]);

  const setActiveStudent = useCallback(async (id: string | null) => {
    await store.saveSettings({ activeStudentId: id });
  }, []);

  const enterTeacherMode = useCallback(
    (pin?: string) => {
      if (s.teacherPinHash && hashPin(pin ?? '') !== s.teacherPinHash) return false;
      sessionStorage.setItem(TEACHER_KEY, '1');
      setTeacherMode(true);
      return true;
    },
    [s.teacherPinHash],
  );
  const exitTeacherMode = useCallback(() => {
    sessionStorage.removeItem(TEACHER_KEY);
    setTeacherMode(false);
  }, []);

  const value: AppState = {
    settings: s,
    ready: settings !== undefined && students !== undefined,
    students: students ?? [],
    activeStudent,
    setActiveStudent,
    teacherMode,
    enterTeacherMode,
    exitTeacherMode,
    profileDialogOpen,
    openProfileDialog: (open = true) => setProfileDialogOpen(open),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside AppProvider');
  return v;
}
