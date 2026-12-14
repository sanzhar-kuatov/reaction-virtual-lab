import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { store, useLive } from '@/data/store';
import { DEFAULT_SETTINGS, type Settings, type StudentProfile } from '@/data/types';
import { createAuth, LOCK_MS, MAX_FAILED, SESSION_IDLE_MS, verifyPassword, verifyRecovery } from '@/lib/teacherAuth';

export type LoginResult = { ok: true } | { ok: false; reason: 'wrong' | 'locked' | 'noAuth'; lockedUntil?: string | null; left?: number };

interface AppState {
  settings: Settings;
  ready: boolean;
  students: StudentProfile[];
  activeStudent: StudentProfile | null;
  setActiveStudent: (id: string | null) => Promise<void>;
  /** True only after a successful password check in this tab (expires after inactivity). */
  teacherMode: boolean;
  /** First-time setup; returns the one-time recovery code. Refused if a password already exists. */
  setupTeacher: (password: string) => Promise<string>;
  loginTeacher: (password: string) => Promise<LoginResult>;
  /** Uses the recovery code to set a new password; returns a new recovery code. */
  recoverTeacher: (code: string, newPassword: string) => Promise<LoginResult & { recoveryCode?: string }>;
  changeTeacherPassword: (current: string, next: string) => Promise<LoginResult & { recoveryCode?: string }>;
  /** Starts the session after the teacher has seen the recovery code. */
  confirmRecoverySaved: () => void;
  exitTeacherMode: () => void;
  profileDialogOpen: boolean;
  openProfileDialog: (open?: boolean) => void;
}

const Ctx = createContext<AppState | null>(null);
const SESSION_KEY = 'reaction-lab.teacherSession';

const readSession = () => {
  try {
    const v = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null') as { exp: number } | null;
    return !!v && v.exp > Date.now();
  } catch {
    return false;
  }
};
const writeSession = () => sessionStorage.setItem(SESSION_KEY, JSON.stringify({ exp: Date.now() + SESSION_IDLE_MS }));

export function AppProvider({ children }: { children: ReactNode }) {
  const settings = useLive(() => store.getSettings(), []);
  const students = useLive(() => store.listStudents(), []);
  const [teacherMode, setTeacherMode] = useState(readSession);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const verified = useRef(false);

  const s = settings ?? DEFAULT_SETTINGS;
  const activeStudent = useMemo(() => students?.find((x) => x.id === s.activeStudentId) ?? null, [students, s.activeStudentId]);

  const setActiveStudent = useCallback(async (id: string | null) => {
    await store.saveSettings({ activeStudentId: id });
  }, []);

  const start = useCallback(() => {
    writeSession();
    setTeacherMode(true);
  }, []);
  const exitTeacherMode = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    verified.current = false;
    setTeacherMode(false);
  }, []);

  // Session ends after SESSION_IDLE_MS without activity.
  useEffect(() => {
    if (!teacherMode) return;
    let last = 0;
    const touch = () => {
      const now = Date.now();
      if (now - last > 15_000) {
        last = now;
        writeSession();
      }
    };
    const events = ['pointerdown', 'keydown', 'scroll'] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const timer = window.setInterval(() => {
      if (!readSession()) exitTeacherMode();
    }, 20_000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch));
      window.clearInterval(timer);
    };
  }, [teacherMode, exitTeacherMode]);

  const lockState = async (): Promise<LoginResult | null> => {
    const cur = await store.getSettings();
    if (!cur.teacherAuth) return { ok: false, reason: 'noAuth' };
    if (cur.lockedUntil && new Date(cur.lockedUntil).getTime() > Date.now()) return { ok: false, reason: 'locked', lockedUntil: cur.lockedUntil };
    return null;
  };
  const fail = async (): Promise<LoginResult> => {
    const cur = await store.getSettings();
    const n = (cur.lockedUntil && new Date(cur.lockedUntil).getTime() <= Date.now() ? 0 : cur.failedLogins) + 1;
    if (n >= MAX_FAILED) {
      const lockedUntil = new Date(Date.now() + LOCK_MS).toISOString();
      await store.saveSettings({ failedLogins: 0, lockedUntil });
      return { ok: false, reason: 'locked', lockedUntil };
    }
    await store.saveSettings({ failedLogins: n, lockedUntil: null });
    return { ok: false, reason: 'wrong', left: MAX_FAILED - n };
  };

  const setupTeacher = useCallback(async (password: string) => {
    const cur = await store.getSettings();
    if (cur.teacherAuth) throw new Error('already set');
    const { auth, recoveryCode } = await createAuth(password);
    await store.saveSettings({ teacherAuth: auth, failedLogins: 0, lockedUntil: null });
    verified.current = true;
    return recoveryCode;
  }, []);

  const loginTeacher = useCallback(async (password: string): Promise<LoginResult> => {
    const blocked = await lockState();
    if (blocked) return blocked;
    const cur = await store.getSettings();
    if (!(await verifyPassword(cur.teacherAuth!, password))) return fail();
    await store.saveSettings({ failedLogins: 0, lockedUntil: null });
    verified.current = true;
    start();
    return { ok: true };
  }, [start]); // eslint-disable-line react-hooks/exhaustive-deps

  const recoverTeacher = useCallback(async (code: string, newPassword: string) => {
    const blocked = await lockState();
    if (blocked) return blocked;
    const cur = await store.getSettings();
    if (!(await verifyRecovery(cur.teacherAuth!, code))) return fail();
    const { auth, recoveryCode } = await createAuth(newPassword);
    await store.saveSettings({ teacherAuth: auth, failedLogins: 0, lockedUntil: null });
    verified.current = true;
    return { ok: true as const, recoveryCode };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const changeTeacherPassword = useCallback(async (current: string, next: string) => {
    const cur = await store.getSettings();
    if (!cur.teacherAuth || !(await verifyPassword(cur.teacherAuth, current))) return { ok: false as const, reason: 'wrong' as const };
    const { auth, recoveryCode } = await createAuth(next);
    await store.saveSettings({ teacherAuth: auth });
    return { ok: true as const, recoveryCode };
  }, []);

  const confirmRecoverySaved = useCallback(() => {
    if (verified.current) start();
  }, [start]);

  const value: AppState = {
    settings: s,
    ready: settings !== undefined && students !== undefined,
    students: students ?? [],
    activeStudent,
    setActiveStudent,
    teacherMode,
    setupTeacher,
    loginTeacher,
    recoverTeacher,
    changeTeacherPassword,
    confirmRecoverySaved,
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
