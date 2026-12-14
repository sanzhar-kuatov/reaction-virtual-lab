import { MODULES } from '@/content/modules';
import { PROJECT, QUADRANTS, RUBRIC, STAGES } from '@/content/methodology';
import { Card, PageHeader } from '@/components/ui';
import { tr } from '@/i18n';

const REFS = [
  'White R., Gunstone R. Probing Understanding. – London: Falmer Press, 1992.',
  'Posner G.J., Strike K.A., Hewson P.W., Gertzog W.A. Accommodation of a Scientific Conception: Toward a Theory of Conceptual Change // Science Education. – 1982. – Vol. 66, No. 2.',
  'de Jong T., Linn M.C., Zacharia Z.C. Physical and Virtual Laboratories in Science and Engineering Education // Science. – 2013. – Vol. 340.',
  'Wieman C.E., Adams W.K., Perkins K.K. PhET: Simulations That Enhance Learning // Science. – 2008. – Vol. 322.',
  'Hasan S., Bagayoko D., Kelley E.L. Misconceptions and the Certainty of Response Index (CRI) // Physics Education. – 1999. – Vol. 34, No. 5.',
  'Johnstone A.H. Why is Science Difficult to Learn? Things are Seldom What They Seem // Journal of Computer Assisted Learning. – 1991. – Vol. 7, No. 2.',
  tr("Выготский Л.С. Мышление и речь. – М.: Лабиринт, 1999."),
  tr("Негізгі орта білім беру деңгейінің 7–9-сыныптарына арналған «Химия» пәнінен үлгілік оқу бағдарламасы. – Астана: ҚР Оқу-ағарту министрлігі."),
  'PhET Interactive Simulations (University of Colorado Boulder); ChemCollective Virtual Lab (Carnegie Mellon University).',
];

export function AboutPage() {
  return (
    <div className="mx-auto max-w-[1100px] space-y-6 px-4 py-8 sm:px-6">
      <PageHeader eyebrow={tr("Жоба туралы")} title={`«${PROJECT.name}»`} text={PROJECT.fullTitle} />
      <div className="grid gap-5 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-lg font-bold">{tr("Автор")}</h2>
          <p className="mt-2 font-semibold text-navy">{PROJECT.author}</p>
          <p className="text-sm text-ink-soft">{PROJECT.role}, {PROJECT.grade}</p>
          <p className="text-sm text-ink-soft">{PROJECT.school}, {PROJECT.city}</p>
        </Card>
        <Card className="p-5">
          <h2 className="text-lg font-bold">{tr("Фестиваль")}</h2>
          <p className="mt-2 text-sm">{PROJECT.festival}, {PROJECT.year}</p>
          <p className="text-sm text-ink-soft">{tr("Бағыты:")} {PROJECT.category}</p>
          <p className="mt-2 text-sm text-ink-soft">{tr("Құндылықтар:")} {PROJECT.values}</p>
        </Card>
      </div>
      <Card className="p-5">
        <h2 className="text-lg font-bold">{tr("Мақсаты")}</h2>
        <p className="mt-2 text-[15px] leading-relaxed">{PROJECT.goal}</p>
        <h3 className="mt-4 font-bold">{tr("Міндеттері")}</h3>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-[15px]">{PROJECT.tasks.map((t) => <li key={t}>{t}</li>)}</ul>
      </Card>
      <Card className="p-5">
        <h2 className="text-lg font-bold">{tr("Әдістеме: Болжа – Бақыла – Салыстыр – Негізде")}</h2>
        <p className="mt-2 text-[15px]">{tr("Идея Р. Уайт пен Р. Ганстоунның «Болжа – Бақыла – Түсіндір» (Predict – Observe – Explain) тәсілін виртуалды зертханамен және болжамға сенімділікті бағалаумен біріктіреді. Модель болжам толық жазылғаннан кейін ғана іске қосылады; болжамның дұрыстығы бағаланбайды.")}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">{STAGES.map((s) => <div key={s.id} className="rounded-lg p-3" style={{ background: s.soft }}><p className="font-bold" style={{ color: s.color }}>{s.number}. {s.poster}</p><p className="text-xs text-ink-soft">{s.prompt}</p></div>)}</div>
        <h3 className="mt-5 font-bold">{tr("Болжам сенімділігі матрицасы")}</h3>
        <p className="text-sm text-ink-soft">{tr("С. Хасанның жауапқа сенімділік индексіне сүйенеді: сенімсіз қате — білімнің жетіспеуі, сенімді қате — тұрақты қате түсінік.")}</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">{Object.values(QUADRANTS).map((q) => <div key={q.title} className="rounded-lg p-3 text-sm" style={{ background: q.soft }}><strong style={{ color: q.color }}>{q.icon} {q.title}</strong> — {q.hint}</div>)}</div>
        <h3 className="mt-5 font-bold">{tr("Зерттеушілік дағдыларды бағалау")}</h3>
        <p className="text-sm text-ink-soft">{tr("Рубрика бес критерийден тұрады (")}{RUBRIC.map((r) => r.name).join(', ')}{tr("), әрқайсысы 0–2 балл, барлығы 10 балл.")}</p>
      </Card>
      <Card className="p-5">
        <h2 className="text-lg font-bold">{tr("Модульдер")}</h2>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">{MODULES.map((m) => <li key={m.id} className="text-sm"><strong>{m.number}. «{m.title}»</strong> — {m.goal}{tr(". Дағды:")} {m.skill}.</li>)}<li className="text-sm"><strong>{tr("5. «Менің сценарийім»")}</strong> {tr("— өз тәжірибе сценарийін құрастыру. Дағды: зерттеуді жоспарлау.")}</li></ul>
      </Card>
      <Card className="border-l-4 border-l-amber-500 p-5">
        <h2 className="text-lg font-bold">{tr("Виртуалды зертхананың шектеулері")}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px]">
          <li>{tr("Модельдегі барлық сандар — иллюстрациялық модельдік деректер; олар нақты зертханадағы өлшемдер емес. Қабылданған болжамдар «docs/SIMULATION_ASSUMPTIONS.md» құжатында сипатталған.")}</li>
          <li>{tr("Виртуалды тәжірибе нақты тәжірибенің орнын толық баспайды: мүмкіндігінше қауіпсіз нақты демонстрация (мысалы, жабық колбадағы масса) қатар жүргізіледі.")}</li>
          <li>{tr("№3, №4 және №7 тәжірибелері тек виртуалды түрде немесе мұғалімнің демонстрациясы ретінде жүргізіледі. Қолданба нақты зертханада қайталауға арналған нұсқаулық, мөлшер немесе концентрация бермейді.")}</li>
          <li>{tr("Модельдерде уақыт жылдамдатылуы, жылу шығыны, көбік, қысым сияқты әсерлер жеңілдетілуі мүмкін — сондықтан әр тәжірибеден кейін «Модель нені көрсетпейді?» деген сұрақ қойылады.")}</li>
          <li>{tr("Деректер тек осы құрылғының браузерінде сақталады. Бұл — қорғалған көпқолданушылық жүйе емес.")}</li>
        </ul>
      </Card>
      <Card className="p-5">
        <h2 className="text-lg font-bold">{tr("Дереккөздер")}</h2>
        <p className="mt-1 text-sm text-ink-soft">{tr("Мазмұн авторлық материалдардан алынған: «Педагогикалық идея», «Тәжірибе сценарийлері және болжам парағы», «Тезистер», «Қорғау сөзі», «Аңдатпа». Ғылыми-әдістемелік негіз:")}</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{REFS.map((r) => <li key={r}>{r}</li>)}</ol>
      </Card>
    </div>
  );
}
