import { ArrowRight, FlaskConical, GraduationCap, Presentation, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '@/app/AppContext';
import { EXPERIMENTS } from '@/content/experiments';
import { MODULES } from '@/content/modules';
import { PROJECT, RESEARCHER_RULES, SLOGAN_1, SLOGAN_2, STAGES } from '@/content/methodology';
import { Card, ProgressBar } from '@/components/ui';
import { store, useLive } from '@/data/store';
import { statusByExperiment } from '../progress';
import { tr } from '@/i18n';

function HeroIllustration() {
  return (
    <svg viewBox="0 0 420 320" className="h-auto w-full" aria-hidden="true">
      <defs>
        <linearGradient id="hg" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".5" stopColor="#E9F2F8" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity=".8" /></linearGradient>
      </defs>
      <circle cx="230" cy="150" r="130" fill="#0E9F8E" opacity=".08" />
      <path d="M 196 40 h 48 M 204 40 v 70 L 140 230 a 14 14 0 0 0 12 20 h 136 a 14 14 0 0 0 12 -20 L 236 110 V 40" fill="url(#hg)" stroke="#7B93AD" strokeWidth="3" strokeLinejoin="round" />
      <path d="M 160 196 h 120 l 22 42 a 10 10 0 0 1 -9 14 H 147 a 10 10 0 0 1 -9 -14 z" fill="#0E9F8E" opacity=".75" />
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={180 + i * 20} cy={220 - (i % 2) * 14} r={4 + (i % 3)} fill="#fff" opacity=".8" style={{ animation: `rise ${2 + i * 0.3}s linear ${-i * 0.5}s infinite` }} />)}
      <rect x="110" y="256" width="220" height="12" rx="4" fill="#CBD5E1" />
      <path d="M 100 268 h 240 l -10 40 H 110 z" fill="#26364D" />
      <rect x="180" y="278" width="80" height="22" rx="4" fill="#0F1A12" />
      <text x="252" y="295" textAnchor="end" fontFamily="ui-monospace, Consolas, monospace" fontSize="15" fill="#7CFFB2">152.40</text>
      <g transform="translate(312 64)">
        <rect width="92" height="60" rx="12" fill="#fff" stroke="#BFD0F7" />
        <text x="46" y="26" textAnchor="middle" fontSize="12" fontWeight="700" fill="#2563EB">{tr("Болжам?")}</text>
        <text x="46" y="44" textAnchor="middle" fontSize="11" fill="#64748B">1 · 2 · 3</text>
      </g>
      <g transform="translate(28 120)">
        <rect width="90" height="48" rx="12" fill="#fff" stroke="#F3D9A8" />
        <text x="45" y="29" textAnchor="middle" fontSize="12" fontWeight="700" fill="#B45309">{tr("m = ? г")}</text>
      </g>
    </svg>
  );
}

export function HomePage() {
  const { activeStudent, openProfileDialog } = useApp();
  const attempts = useLive(() => (activeStudent ? store.listAttempts({ studentId: activeStudent.id }) : Promise.resolve([])), [activeStudent?.id]) ?? [];
  const st = statusByExperiment(attempts);
  const completed = EXPERIMENTS.filter((e) => (st.get(e.id)?.completed ?? 0) > 0).length;
  const lastOpen = [...attempts].filter((a) => a.stage !== 'done').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const nextNew = EXPERIMENTS.find((e) => !st.get(e.id));
  const continueTo = lastOpen ? `/lab/${lastOpen.experimentId}/${lastOpen.id}` : nextNew ? `/lab/${nextNew.id}` : '/results';

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line bg-white">
        <div className="mx-auto grid max-w-[1440px] items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:py-16">
          <div className="animate-fade-up">
            <p className="eyebrow text-teal-700">{tr("Виртуалды химия зертханасы · 8-сынып")}</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.1] sm:text-5xl">«{PROJECT.name}»</h1>
            <p className="mt-4 max-w-2xl text-lg text-ink-soft">{tr("Болжамды тексеруге негізделген виртуалды зертхана: әр тәжірибе болжамнан басталады, бақылаумен тексеріледі, салыстырумен ой қозғап, ғылыми негізбен аяқталады.")}</p>
            <blockquote className="mt-6 border-l-4 border-teal pl-4 text-lg font-semibold text-navy">
              «{SLOGAN_1} <span className="text-teal-700">{SLOGAN_2}</span>»
            </blockquote>
            <div className="mt-8 flex flex-wrap gap-3">
              {activeStudent ? (
                <Link to={continueTo} className="inline-flex h-12 items-center gap-2 rounded-lg bg-navy px-6 font-semibold text-white hover:bg-navy-700" data-testid="continue">
                  <FlaskConical size={20} /> {attempts.length ? tr("Оқуды жалғастыру") : tr("Зерттеуді бастау")}
                </Link>
              ) : (
                <button onClick={() => openProfileDialog()} className="inline-flex h-12 items-center gap-2 rounded-lg bg-navy px-6 font-semibold text-white hover:bg-navy-700">
                  <FlaskConical size={20} /> {tr("Оқушы режимі: профиль таңдау")}
                </button>
              )}
              <Link to="/teacher" className="inline-flex h-12 items-center gap-2 rounded-lg border border-line bg-white px-6 font-semibold text-navy hover:bg-navy-50">
                <GraduationCap size={20} /> {tr("Мұғалім режимі")}
              </Link>
              <Link to="/demo" className="inline-flex h-12 items-center gap-2 rounded-lg px-4 font-semibold text-teal-700 hover:bg-teal-50">
                <Presentation size={20} /> {tr("Демонстрация")}
              </Link>
            </div>
            {activeStudent && (
              <div className="mt-6 max-w-md">
                <div className="mb-1 flex justify-between text-sm"><span className="font-semibold text-navy">{activeStudent.name}{tr(": прогресс")}</span><span className="num text-ink-mute">{completed} / 12</span></div>
                <ProgressBar value={completed} max={12} label={tr("Аяқталған тәжірибелер")} />
              </div>
            )}
          </div>
          <div className="mx-auto w-full max-w-md"><HeroIllustration /></div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6">
        <p className="eyebrow text-teal-700">{tr("Әдістеме")}</p>
        <h2 className="mt-1 text-2xl font-bold">{tr("Төрт міндетті қадам")}</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STAGES.map((s) => (
            <li key={s.id}>
              <Card className="h-full p-5" style={{ borderTop: `4px solid ${s.color}` }}>
                <span className="flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold text-white" style={{ background: s.color }}>{s.number}</span>
                <h3 className="mt-3 text-lg font-bold" style={{ color: s.color }}>{s.poster}</h3>
                <p className="mt-1 text-sm text-ink-soft">{s.prompt}</p>
              </Card>
            </li>
          ))}
        </ol>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {RESEARCHER_RULES.map((r, i) => (
            <div key={r.title} className="flex gap-3 rounded-card bg-navy-50 p-4">
              <Sparkles size={20} className="mt-0.5 shrink-0 text-teal-700" />
              <p className="text-sm"><strong className="text-navy">{i + 1}. {r.title}.</strong> {r.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow text-teal-700">{tr("12 тәжірибе · 4 модуль")}</p>
              <h2 className="mt-1 text-2xl font-bold">{tr("Зерттеу модульдері")}</h2>
            </div>
            <Link to="/experiments" className="inline-flex items-center gap-1.5 font-semibold text-teal-700 hover:underline">{tr("Барлық тәжірибелер")} <ArrowRight size={18} /></Link>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {MODULES.map((m) => {
              const exps = EXPERIMENTS.filter((e) => e.moduleId === m.id);
              const doneN = exps.filter((e) => (st.get(e.id)?.completed ?? 0) > 0).length;
              return (
                <Link key={m.id} to={`/experiments?module=${m.id}`} className="card group flex flex-col p-5 transition-shadow hover:shadow-lift">
                  <span className="eyebrow text-ink-mute">{m.number}{tr("-модуль")}</span>
                  <h3 className="mt-1 text-lg font-bold group-hover:text-teal-700">«{m.title}»</h3>
                  <p className="mt-1 text-sm text-ink-soft">{m.goal}</p>
                  <ul className="mt-3 space-y-1 text-sm">
                    {exps.map((e) => <li key={e.id} className="text-ink">№{e.number}. {e.title}</li>)}
                  </ul>
                  <div className="mt-auto pt-4">
                    <p className="mb-1 text-xs text-ink-mute">{tr("Негізгі дағды:")} {m.skill}{activeStudent && tr(" · {0}/{1} аяқталды", doneN, exps.length)}</p>
                    {activeStudent && <ProgressBar value={doneN} max={exps.length} label={tr("{0} прогресі", m.title)} />}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] gap-6 px-4 py-12 sm:px-6 lg:grid-cols-[2fr_1fr]">
        <Card className="p-6">
          <p className="eyebrow text-teal-700">{tr("Идеяның өзегі")}</p>
          <p className="mt-2 text-[15px] leading-relaxed">{PROJECT.core} {tr("Қате болжам — сәтсіздік емес, жаңалықтың басы.")}</p>
          <Link to="/about" className="mt-4 inline-flex items-center gap-1.5 font-semibold text-teal-700 hover:underline">{tr("Жоба туралы толығырақ")} <ArrowRight size={16} /></Link>
        </Card>
        <Card className="p-6">
          <p className="eyebrow text-teal-700">{tr("Авторы")}</p>
          <p className="mt-2 text-lg font-bold text-navy">{PROJECT.author}</p>
          <p className="text-sm text-ink-soft">{PROJECT.role}</p>
          <p className="mt-2 text-sm text-ink-soft">{PROJECT.school}, {PROJECT.city}</p>
          <p className="mt-2 text-xs text-ink-mute">{PROJECT.festival} · {PROJECT.category}</p>
        </Card>
      </section>
    </div>
  );
}
