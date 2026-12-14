import { tr } from '@/i18n';
/**
 * Methodology content, from «Педагогикалық идея» and the scenario pack
 * («Болжам парағы», «Бақылау парағы», matrix, rubric).
 */

/**
 * Methodology content, from «Педагогикалық идея» and the scenario pack
 * («Болжам парағы», «Бақылау парағы», matrix, rubric).
 */

export type StageId = 'predict' | 'observe' | 'compare' | 'justify';

export interface StageInfo {
  id: StageId;
  number: number;
  name: string;
  /** Upper-case poster label. */
  /** Upper-case poster label. */
  poster: string;
  prompt: string;
  color: string;
  soft: string;
}

export const STAGES: StageInfo[] = [
  {
    id: 'predict',
    number: 1,
    name: tr("Болжа"),
    poster: tr("БОЛЖА"),
    prompt: tr("Нәтиже қандай болады? «Менің болжамым ..., өйткені ...». Сенімділігім: 1 — 2 — 3."),
    color: '#2563EB',
    soft: '#EFF4FF',
  },
  {
    id: 'observe',
    number: 2,
    name: tr("Бақыла"),
    poster: tr("БАҚЫЛА"),
    prompt: tr("Не өзгереді? Нені өлшеймін? Көрсеткіштерді кестеге жаз."),
    color: '#B45309',
    soft: '#FEF6E7',
  },
  {
    id: 'compare',
    number: 3,
    name: tr("Салыстыр"),
    poster: tr("САЛЫСТЫР"),
    prompt: tr("Болжамым расталды ма? Қай бөлігі расталмады?"),
    color: '#15803D',
    soft: '#ECF8F0',
  },
  {
    id: 'justify',
    number: 4,
    name: tr("Негізде"),
    poster: tr("НЕГІЗДЕ"),
    prompt: tr("Заңдылық + менің дерегім + модельдің шектеуі."),
    color: '#7C3AED',
    soft: '#F4EFFF',
  },
];

export const stageById = (id: StageId) => STAGES.find((s) => s.id === id)!;

export type Confidence = 1 | 2 | 3;

export const CONFIDENCE: { value: Confidence; label: string }[] = [
  { value: 1, label: tr("Болжап отырмын") },
  { value: 2, label: tr("Шамамен білемін") },
  { value: 3, label: tr("Сенімдімін") },
];

export const confidenceLabel = (c?: number) => CONFIDENCE.find((x) => x.value === c)?.label ?? '—';

export type Verdict = 'confirmed' | 'partial' | 'notConfirmed';

export const VERDICTS: { value: Verdict; label: string }[] = [
  { value: 'confirmed', label: tr("Болжамым расталды") },
  { value: 'partial', label: tr("Болжамым ішінара расталды") },
  { value: 'notConfirmed', label: tr("Болжамым расталмады") },
];

export const verdictLabel = (v?: string) => VERDICTS.find((x) => x.value === v)?.label ?? '—';

/** «Зерттеушінің үш ережесі». */
/** «Зерттеушінің үш ережесі». */
export const RESEARCHER_RULES = [
  { title: tr("Алдымен болжам — сосын тәжірибе"), text: tr("Болжамсыз басталған тәжірибе жай көрініске айналады.") },
  { title: tr("Болжамның «себебі» болсын"), text: tr("«Тек сезінемін» емес, «өйткені ...» деп жаз.") },
  { title: tr("Қате болжам — табыс"), text: tr("Болжам расталмаса, сен жаңа нәрсе білдің. Тек оның себебін түсіндір.") },
];

export const SLOGAN_1 = tr("Ойланбай көрілген тәжірибе — жай анимация.");
export const SLOGAN_2 = tr("Болжаммен көрілген тәжірибе — зерттеу.");

/** «Қорытынды жазудың үлгісі». */
/** «Қорытынды жазудың үлгісі». */
export const CONCLUSION_FIELDS = [
  { id: 'conclusion', label: tr("Қорытынды (тұжырым)"), starter: tr("Тәжірибе ... екенін көрсетті.") },
  { id: 'data', label: tr("Бақылау деректері"), starter: tr("Мен мынаны өлшедім/байқадым: ...") },
  { id: 'law', label: tr("Химиялық заңдылық"), starter: tr("Бұл ... заңымен/заңдылығымен түсіндіріледі, себебі ...") },
  { id: 'comparisonText', label: tr("Болжаммен салыстыру"), starter: tr("Менің болжамым расталды/расталмады, себебі ...") },
  { id: 'limitation', label: tr("Модельдің шектеуі"), starter: tr("Модель ... көрсетпейді; нақты тәжірибеде ... болуы мүмкін.") },
] as const;

export type ConclusionFieldId = (typeof CONCLUSION_FIELDS)[number]['id'];

/** Rubric — «Қорытындыға кері байланыс рубрикасы». */
/** Rubric — «Қорытындыға кері байланыс рубрикасы». */
export type RubricCriterion = 'predict' | 'observe' | 'compare' | 'justify' | 'model';

export const RUBRIC: { id: RubricCriterion; name: string; aspect: string; levels: [string, string, string] }[] = [
  {
    id: 'predict',
    name: tr("БОЛЖА"),
    aspect: tr("негізделген болжам"),
    levels: [tr("Болжам жасамайды"), tr("Болжам жасайды, бірақ себебі жалпылама"), tr("Болжамды білімге сүйеніп, «өйткені ...» деп нақты негіздейді")],
  },
  {
    id: 'observe',
    name: tr("БАҚЫЛА"),
    aspect: tr("дәл бақылау"),
    levels: [tr("Бақылау жазбайды"), tr("Өзгерісті сипаттайды, бірақ өлшемсіз"), tr("Өзгерісті сандық көрсеткішпен дәл сипаттайды")],
  },
  {
    id: 'compare',
    name: tr("САЛЫСТЫР"),
    aspect: tr("болжам мен нәтиже"),
    levels: [tr("Салыстырмайды"), tr("Расталды-расталмады деп қана белгілейді"), tr("Айырмашылықты нақты көрсетіп, болжамының қай бөлігі қате екенін анықтайды")],
  },
  {
    id: 'justify',
    name: tr("НЕГІЗДЕ"),
    aspect: tr("қорытынды"),
    levels: [tr("Қорытынды жоқ"), tr("Заңдылықты атайды, дерекпен байланыстырмайды"), tr("Қорытындыны химиялық заңдылықпен және бақылау дерегімен байланыстырады")],
  },
  {
    id: 'model',
    name: tr("МОДЕЛЬ"),
    aspect: tr("шектеуін түсіну"),
    levels: [tr("Атамайды"), tr("Шектеуді жалпылама атайды"), tr("Модельдің нақты тәжірибеден айырмашылығын атайды")],
  },
];

export const RUBRIC_MAX = 10;

export function rubricLevel(total: number): string {
  if (total >= 9) return tr("Зерттеуші");
  if (total >= 6) return tr("Бақылаушы");
  return tr("Жаңа бастаған зерттеуші");
}

/** «Болжам сенімділігі матрицасы». */
/** «Болжам сенімділігі матрицасы». */
export type Quadrant = 'strong' | 'misconception' | 'weak' | 'gap';

export const QUADRANTS: Record<Quadrant, { title: string; hint: string; icon: string; color: string; soft: string }> = {
  strong: { title: tr("Берік білім"), hint: tr("Біледі және сенеді — бекітуге болады"), icon: '✅', color: '#15803D', soft: '#ECF8F0' },
  misconception: { title: tr("Қате түсінік"), hint: tr("Қате түсінікке сенімді — басты назар!"), icon: '⚠️', color: '#B91C1C', soft: '#FDECEC' },
  weak: { title: tr("Әлсіз білім"), hint: tr("Дұрыс тапты, бірақ сенімсіз — қайталау"), icon: '🔹', color: '#0369A1', soft: '#E8F4FB' },
  gap: { title: tr("Білім олқылығы"), hint: tr("Білмейтінін біледі — түсіндіру"), icon: '🔸', color: '#B45309', soft: '#FEF6E7' },
};

/** Formative self-assessment sheet (ҚМЖ). */
/** Formative self-assessment sheet (ҚМЖ). */
export const SELF_CHECK_ITEMS = [
  { id: 'reason', text: tr("Болжамымды себебімен жаздым") },
  { id: 'confidence', text: tr("Сенімділігімді белгіледім") },
  { id: 'measure', text: tr("Модельдегі өзгерісті өлшеп жаздым") },
  { id: 'honest', text: tr("Болжамымды нәтижемен адал салыстырдым") },
  { id: 'law', text: tr("Қорытындыны заңдылықпен негіздедім") },
] as const;

export type SelfCheckValue = 'yes' | 'partly' | 'help';
export const SELF_CHECK_VALUES: { value: SelfCheckValue; label: string }[] = [
  { value: 'yes', label: tr("Иә") },
  { value: 'partly', label: tr("Жартылай") },
  { value: 'help', label: tr("Көмек қажет") },
];

export type Period = 'initial' | 'mid' | 'final';
export const PERIODS: { value: Period; label: string }[] = [
  { value: 'initial', label: tr("Бастапқы") },
  { value: 'mid', label: tr("Аралық") },
  { value: 'final', label: tr("Қорытынды") },
];
export const periodLabel = (p?: string) => PERIODS.find((x) => x.value === p)?.label ?? tr("Белгіленбеген");

/** Group roles from «Бақылау парағы». */
/** Group roles from «Бақылау парағы». */
export const ROLES = [
  { id: 'predictor', label: tr("Болжаушы"), duty: tr("Топтың болжамдарын жинап, әрқайсысының себебін жазады") },
  { id: 'labTech', label: tr("Зертханашы"), duty: tr("Виртуалды модельде айнымалыны өзгертіп, тәжірибені жүргізеді") },
  { id: 'measurer', label: tr("Өлшеуші"), duty: tr("Көрсеткіштерді (уақыт, көлем, температура, масса) кестеге жазады") },
  { id: 'expert', label: tr("Сарапшы"), duty: tr("Болжам мен нәтижені салыстырып, топтың қорытындысын негіздейді") },
] as const;

export const PROJECT = {
  name: tr("Реакцияға дейін ойлан"),
  fullTitle:
    tr("«Реакцияға дейін ойлан»: болжамды тексеруге негізделген виртуалды зертхана арқылы зерттеушілік дағдыларды дамыту"),
  author: tr("Биболатова Салтанат Нуралиевна"),
  role: tr("Химия пәнінің мұғалімі"),
  school: tr("№228 Жалпы білім беретін мектеп"),
  city: tr("Алматы қаласы, Түрксіб ауданы"),
  grade: tr("8-сынып, «Химия»"),
  festival: tr("«Педагогикалық идеялар фестивалі»"),
  category: tr("«Шеберлік палитрасы» (ғылыми-жаратылыстану бағытындағы пәндер — химия)"),
  year: '2026',
  core:
    tr("Виртуалды зертхананы «көрсетілім» емес, болжамды тексеру құралы ретінде пайдалану: оқушы тәжірибенің нәтижесін алдын ала болжап, модельдің көрсеткен нәтижесімен салыстырады және айырмашылықты химиялық заңдылықпен түсіндіреді."),
  goal:
    tr("8-сынып оқушыларының виртуалды зертханада тәжірибе нәтижесін болжау, модельдегі өзгерісті бақылау, нәтижені бастапқы болжаммен салыстыру және қорытындыны негіздеу арқылы зерттеушілік дағдыларын дамыту, химиялық құбылыстар туралы қате түсініктерін анықтап, түзету."),
  tasks: [
    tr("Тәжірибе нәтижесін білімге және тұрмыстық тәжірибеге сүйеніп болжауға, болжамын себеппен негіздеуге үйрету;"),
    tr("болжамға деген сенімділігін бағалау арқылы өз білімін саналы түрде бағалауға баулу;"),
    tr("тәжірибедегі айнымалыны (температура, концентрация, жанасу беті, катализатор) ажыратып, оның әсерін бақылауға үйрету;"),
    tr("модельдегі өзгерісті (түс, газ, тұнба, масса, температура, уақыт) дәл сипаттау және өлшеу дағдысын қалыптастыру;"),
    tr("болжам мен нәтижені салыстырып, айырмашылықтың себебін химиялық заңдылықпен түсіндіруге үйрету;"),
    tr("виртуалды модельдің мүмкіндігі мен шектеуін түсінуге жетелеу;"),
    tr("топта бірлесіп зерттеу жүргізуге, қатеге төзімді болуға және ғылыми адалдыққа тәрбиелеу."),
  ],
  values: tr("Ғылыми адалдық, сыни ойлау, қатеге төзімділік, ынтымақтастық"),
};
