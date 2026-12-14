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
  poster: string;
  prompt: string;
  color: string;
  soft: string;
}

export const STAGES: StageInfo[] = [
  {
    id: 'predict',
    number: 1,
    name: 'Болжа',
    poster: 'БОЛЖА',
    prompt: 'Нәтиже қандай болады? «Менің болжамым ..., өйткені ...». Сенімділігім: 1 — 2 — 3.',
    color: '#2563EB',
    soft: '#EFF4FF',
  },
  {
    id: 'observe',
    number: 2,
    name: 'Бақыла',
    poster: 'БАҚЫЛА',
    prompt: 'Не өзгереді? Нені өлшеймін? Көрсеткіштерді кестеге жаз.',
    color: '#B45309',
    soft: '#FEF6E7',
  },
  {
    id: 'compare',
    number: 3,
    name: 'Салыстыр',
    poster: 'САЛЫСТЫР',
    prompt: 'Болжамым расталды ма? Қай бөлігі расталмады?',
    color: '#15803D',
    soft: '#ECF8F0',
  },
  {
    id: 'justify',
    number: 4,
    name: 'Негізде',
    poster: 'НЕГІЗДЕ',
    prompt: 'Заңдылық + менің дерегім + модельдің шектеуі.',
    color: '#7C3AED',
    soft: '#F4EFFF',
  },
];

export const stageById = (id: StageId) => STAGES.find((s) => s.id === id)!;

export type Confidence = 1 | 2 | 3;

export const CONFIDENCE: { value: Confidence; label: string }[] = [
  { value: 1, label: 'Болжап отырмын' },
  { value: 2, label: 'Шамамен білемін' },
  { value: 3, label: 'Сенімдімін' },
];

export const confidenceLabel = (c?: number) => CONFIDENCE.find((x) => x.value === c)?.label ?? '—';

export type Verdict = 'confirmed' | 'partial' | 'notConfirmed';

export const VERDICTS: { value: Verdict; label: string }[] = [
  { value: 'confirmed', label: 'Болжамым расталды' },
  { value: 'partial', label: 'Болжамым ішінара расталды' },
  { value: 'notConfirmed', label: 'Болжамым расталмады' },
];

export const verdictLabel = (v?: string) => VERDICTS.find((x) => x.value === v)?.label ?? '—';

/** «Зерттеушінің үш ережесі». */
export const RESEARCHER_RULES = [
  { title: 'Алдымен болжам — сосын тәжірибе', text: 'Болжамсыз басталған тәжірибе жай көрініске айналады.' },
  { title: 'Болжамның «себебі» болсын', text: '«Тек сезінемін» емес, «өйткені ...» деп жаз.' },
  { title: 'Қате болжам — табыс', text: 'Болжам расталмаса, сен жаңа нәрсе білдің. Тек оның себебін түсіндір.' },
];

export const SLOGAN_1 = 'Ойланбай көрілген тәжірибе — жай анимация.';
export const SLOGAN_2 = 'Болжаммен көрілген тәжірибе — зерттеу.';

/** «Қорытынды жазудың үлгісі». */
export const CONCLUSION_FIELDS = [
  { id: 'conclusion', label: 'Қорытынды (тұжырым)', starter: 'Тәжірибе ... екенін көрсетті.' },
  { id: 'data', label: 'Бақылау деректері', starter: 'Мен мынаны өлшедім/байқадым: ...' },
  { id: 'law', label: 'Химиялық заңдылық', starter: 'Бұл ... заңымен/заңдылығымен түсіндіріледі, себебі ...' },
  { id: 'comparisonText', label: 'Болжаммен салыстыру', starter: 'Менің болжамым расталды/расталмады, себебі ...' },
  { id: 'limitation', label: 'Модельдің шектеуі', starter: 'Модель ... көрсетпейді; нақты тәжірибеде ... болуы мүмкін.' },
] as const;

export type ConclusionFieldId = (typeof CONCLUSION_FIELDS)[number]['id'];

/** Rubric — «Қорытындыға кері байланыс рубрикасы». */
export type RubricCriterion = 'predict' | 'observe' | 'compare' | 'justify' | 'model';

export const RUBRIC: { id: RubricCriterion; name: string; aspect: string; levels: [string, string, string] }[] = [
  {
    id: 'predict',
    name: 'БОЛЖА',
    aspect: 'негізделген болжам',
    levels: ['Болжам жасамайды', 'Болжам жасайды, бірақ себебі жалпылама', 'Болжамды білімге сүйеніп, «өйткені ...» деп нақты негіздейді'],
  },
  {
    id: 'observe',
    name: 'БАҚЫЛА',
    aspect: 'дәл бақылау',
    levels: ['Бақылау жазбайды', 'Өзгерісті сипаттайды, бірақ өлшемсіз', 'Өзгерісті сандық көрсеткішпен дәл сипаттайды'],
  },
  {
    id: 'compare',
    name: 'САЛЫСТЫР',
    aspect: 'болжам мен нәтиже',
    levels: ['Салыстырмайды', 'Расталды-расталмады деп қана белгілейді', 'Айырмашылықты нақты көрсетіп, болжамының қай бөлігі қате екенін анықтайды'],
  },
  {
    id: 'justify',
    name: 'НЕГІЗДЕ',
    aspect: 'қорытынды',
    levels: ['Қорытынды жоқ', 'Заңдылықты атайды, дерекпен байланыстырмайды', 'Қорытындыны химиялық заңдылықпен және бақылау дерегімен байланыстырады'],
  },
  {
    id: 'model',
    name: 'МОДЕЛЬ',
    aspect: 'шектеуін түсіну',
    levels: ['Атамайды', 'Шектеуді жалпылама атайды', 'Модельдің нақты тәжірибеден айырмашылығын атайды'],
  },
];

export const RUBRIC_MAX = 10;

export function rubricLevel(total: number): string {
  if (total >= 9) return 'Зерттеуші';
  if (total >= 6) return 'Бақылаушы';
  return 'Жаңа бастаған зерттеуші';
}

/** «Болжам сенімділігі матрицасы». */
export type Quadrant = 'strong' | 'misconception' | 'weak' | 'gap';

export const QUADRANTS: Record<Quadrant, { title: string; hint: string; icon: string; color: string; soft: string }> = {
  strong: { title: 'Берік білім', hint: 'Біледі және сенеді — бекітуге болады', icon: '✅', color: '#15803D', soft: '#ECF8F0' },
  misconception: { title: 'Қате түсінік', hint: 'Қате түсінікке сенімді — басты назар!', icon: '⚠️', color: '#B91C1C', soft: '#FDECEC' },
  weak: { title: 'Әлсіз білім', hint: 'Дұрыс тапты, бірақ сенімсіз — қайталау', icon: '🔹', color: '#0369A1', soft: '#E8F4FB' },
  gap: { title: 'Білім олқылығы', hint: 'Білмейтінін біледі — түсіндіру', icon: '🔸', color: '#B45309', soft: '#FEF6E7' },
};

/** Formative self-assessment sheet (ҚМЖ). */
export const SELF_CHECK_ITEMS = [
  { id: 'reason', text: 'Болжамымды себебімен жаздым' },
  { id: 'confidence', text: 'Сенімділігімді белгіледім' },
  { id: 'measure', text: 'Модельдегі өзгерісті өлшеп жаздым' },
  { id: 'honest', text: 'Болжамымды нәтижемен адал салыстырдым' },
  { id: 'law', text: 'Қорытындыны заңдылықпен негіздедім' },
] as const;

export type SelfCheckValue = 'yes' | 'partly' | 'help';
export const SELF_CHECK_VALUES: { value: SelfCheckValue; label: string }[] = [
  { value: 'yes', label: 'Иә' },
  { value: 'partly', label: 'Жартылай' },
  { value: 'help', label: 'Көмек қажет' },
];

export type Period = 'initial' | 'mid' | 'final';
export const PERIODS: { value: Period; label: string }[] = [
  { value: 'initial', label: 'Бастапқы' },
  { value: 'mid', label: 'Аралық' },
  { value: 'final', label: 'Қорытынды' },
];
export const periodLabel = (p?: string) => PERIODS.find((x) => x.value === p)?.label ?? 'Белгіленбеген';

/** Group roles from «Бақылау парағы». */
export const ROLES = [
  { id: 'predictor', label: 'Болжаушы', duty: 'Топтың болжамдарын жинап, әрқайсысының себебін жазады' },
  { id: 'labTech', label: 'Зертханашы', duty: 'Виртуалды модельде айнымалыны өзгертіп, тәжірибені жүргізеді' },
  { id: 'measurer', label: 'Өлшеуші', duty: 'Көрсеткіштерді (уақыт, көлем, температура, масса) кестеге жазады' },
  { id: 'expert', label: 'Сарапшы', duty: 'Болжам мен нәтижені салыстырып, топтың қорытындысын негіздейді' },
] as const;

export const PROJECT = {
  name: 'Реакцияға дейін ойлан',
  fullTitle:
    '«Реакцияға дейін ойлан»: болжамды тексеруге негізделген виртуалды зертхана арқылы зерттеушілік дағдыларды дамыту',
  author: 'Биболатова Салтанат Нуралиевна',
  role: 'Химия пәнінің мұғалімі',
  school: '№228 Жалпы білім беретін мектеп',
  city: 'Алматы қаласы, Түрксіб ауданы',
  grade: '8-сынып, «Химия»',
  festival: '«Педагогикалық идеялар фестивалі»',
  category: '«Шеберлік палитрасы» (ғылыми-жаратылыстану бағытындағы пәндер — химия)',
  year: '2026',
  core:
    'Виртуалды зертхананы «көрсетілім» емес, болжамды тексеру құралы ретінде пайдалану: оқушы тәжірибенің нәтижесін алдын ала болжап, модельдің көрсеткен нәтижесімен салыстырады және айырмашылықты химиялық заңдылықпен түсіндіреді.',
  goal:
    '8-сынып оқушыларының виртуалды зертханада тәжірибе нәтижесін болжау, модельдегі өзгерісті бақылау, нәтижені бастапқы болжаммен салыстыру және қорытындыны негіздеу арқылы зерттеушілік дағдыларын дамыту, химиялық құбылыстар туралы қате түсініктерін анықтап, түзету.',
  tasks: [
    'Тәжірибе нәтижесін білімге және тұрмыстық тәжірибеге сүйеніп болжауға, болжамын себеппен негіздеуге үйрету;',
    'болжамға деген сенімділігін бағалау арқылы өз білімін саналы түрде бағалауға баулу;',
    'тәжірибедегі айнымалыны (температура, концентрация, жанасу беті, катализатор) ажыратып, оның әсерін бақылауға үйрету;',
    'модельдегі өзгерісті (түс, газ, тұнба, масса, температура, уақыт) дәл сипаттау және өлшеу дағдысын қалыптастыру;',
    'болжам мен нәтижені салыстырып, айырмашылықтың себебін химиялық заңдылықпен түсіндіруге үйрету;',
    'виртуалды модельдің мүмкіндігі мен шектеуін түсінуге жетелеу;',
    'топта бірлесіп зерттеу жүргізуге, қатеге төзімді болуға және ғылыми адалдыққа тәрбиелеу.',
  ],
  values: 'Ғылыми адалдық, сыни ойлау, қатеге төзімділік, ынтымақтастық',
};
