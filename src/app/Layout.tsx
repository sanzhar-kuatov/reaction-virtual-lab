import { CircleUserRound, FlaskConical, GraduationCap, Menu, Presentation, WifiOff, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button, cx, useToast } from '@/components/ui';
import { CloudError } from '@/cloud/config';
import { Logo } from '@/components/Logo';
import { useApp } from './AppContext';
import { ProfileDialog } from './ProfileDialog';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { PROJECT } from '@/content/methodology';
import { tr } from '@/i18n';

const NAV = [
  { to: '/', label: tr("Басты бет"), end: true },
  { to: '/experiments', label: tr("Тәжірибелер") },
  { to: '/results', label: tr("Менің нәтижелерім") },
  { to: '/my-scenario', label: tr("Менің сценарийім") },
  { to: '/teacher', label: tr("Мұғалім кабинеті") },
  { to: '/about', label: tr("Жоба туралы") },
];

function useOnline() {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();
  if (!needRefresh) return null;
  return (
    <div className="fixed bottom-4 left-4 z-50 flex max-w-sm items-center gap-3 rounded-xl bg-navy px-4 py-3 text-sm text-white shadow-lift no-print" role="alert">
      <span>{tr("Қолданбаның жаңа нұсқасы дайын.")}</span>
      <Button size="sm" variant="teal" onClick={() => updateServiceWorker(true)}>
        {tr("Жаңарту")}
      </Button>
      <button className="text-white/70 hover:text-white" onClick={() => setNeedRefresh(false)} aria-label={tr("Кейінірек")}>
        <X size={16} />
      </button>
    </div>
  );
}

export function Layout({ children }: { children?: ReactNode }) {
  const { activeStudent, openProfileDialog, teacherMode } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const online = useOnline();
  const loc = useLocation();
  const toast = useToast();
  // Teacher in server mode: a change the server refused (e.g. no internet) must not fail silently.
  useEffect(() => {
    const onReject = (e: PromiseRejectionEvent) => {
      if (e.reason instanceof CloudError) toast(tr("Өзгеріс серверге сақталмады. Интернетті тексеріп, қайталап көріңіз."), 'error');
    };
    window.addEventListener('unhandledrejection', onReject);
    return () => window.removeEventListener('unhandledrejection', onReject);
  }, [toast]);
  useEffect(() => { setMenuOpen(false); }, [loc.pathname]);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2">
        {tr("Негізгі мазмұнға өту")}
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur no-print">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 sm:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label={tr("Басты бет")}>
            <Logo size={34} />
            <span className="hidden leading-tight sm:block xl:hidden 2xl:block">
              <span className="block text-[15px] font-bold text-navy">{PROJECT.name}</span>
              <span className="block text-[11px] font-medium text-ink-mute">{tr("Виртуалды химия зертханасы")}</span>
            </span>
          </Link>
          <nav aria-label={tr("Негізгі мәзір")} className="ml-2 hidden flex-1 items-center gap-0.5 xl:flex">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  cx('whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors', isActive ? 'bg-navy-50 text-navy' : 'text-ink-soft hover:text-navy')
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <LanguageSwitch className="hidden sm:inline-flex" />
            {!online && (
              <span className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 sm:inline-flex" role="status">
                <WifiOff size={14} /> {tr("Офлайн режим")}
              </span>
            )}
            {teacherMode && (
              <span className="hidden items-center gap-1 rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-800 md:inline-flex xl:hidden 2xl:inline-flex">
                <GraduationCap size={14} /> {tr("Мұғалім режимі")}
              </span>
            )}
            <Link to="/demo" className="hidden h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-navy hover:bg-navy-50 lg:inline-flex" aria-label={tr("Демонстрация режимі")} title={tr("Демонстрация режимі")}>
              <Presentation size={16} /> <span className="xl:hidden 2xl:inline">{tr("Демонстрация")}</span>
            </Link>
            <button
              onClick={() => openProfileDialog()}
              className="inline-flex h-9 max-w-[200px] items-center gap-2 rounded-lg bg-navy px-3 text-sm font-semibold text-white hover:bg-navy-700"
              data-testid="profile-button"
            >
              <CircleUserRound size={18} className="shrink-0" />
              <span className="truncate">{activeStudent ? activeStudent.name : tr("Профиль таңдау")}</span>
            </button>
            <button className="rounded-lg p-2 text-navy hover:bg-navy-50 xl:hidden" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen} aria-label={tr("Мәзір")}>
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav aria-label={tr("Мобильді мәзір")} className="border-t border-line bg-white px-4 py-3 xl:hidden">
            <ul className="grid gap-1 sm:grid-cols-2">
              {[...NAV, { to: '/demo', label: tr("Демонстрация режимі") }].map((n) => (
                <li key={n.to}>
                  <NavLink
                    to={n.to}
                    end={'end' in n ? n.end : false}
                    className={({ isActive }) => cx('block rounded-lg px-3 py-2.5 font-semibold', isActive ? 'bg-navy-50 text-navy' : 'text-ink-soft')}
                  >
                    {n.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <LanguageSwitch className="mt-3 sm:hidden" />
          </nav>
        )}
      </header>
      <main id="main" className="flex-1">
        {children ?? <Outlet />}
      </main>
      <footer className="border-t border-line bg-white no-print">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-6 text-sm text-ink-mute sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="flex items-center gap-2">
            <FlaskConical size={16} className="text-teal-700" />
            «{PROJECT.name}» · {PROJECT.author} · {PROJECT.school}, {PROJECT.city}
          </p>
          <p>
            {PROJECT.festival}, {PROJECT.year}
          </p>
        </div>
      </footer>
      <ProfileDialog />
      <UpdatePrompt />
    </div>
  );
}
