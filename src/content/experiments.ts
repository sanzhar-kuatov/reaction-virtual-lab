import type { ExperimentDefinition, ExperimentId } from './types';
import { tr } from '@/i18n';

/**
 * The 12 experiment scenarios.
 * Questions, option texts, variables and observation tasks are copied verbatim from
 * «Тәжірибе сценарийлері және болжам парағы — Реакцияға дейін ойлан» (section 5).
 * Teacher keys live separately in ./keys.ts.
 */

/**
 * The 12 experiment scenarios.
 * Questions, option texts, variables and observation tasks are copied verbatim from
 * «Тәжірибе сценарийлері және болжам парағы — Реакцияға дейін ойлан» (section 5).
 * Teacher keys live separately in ./keys.ts.
 */

const PHYS_CHEM = [
  { id: 'phys', label: tr("физикалық") },
  { id: 'chem', label: tr("химиялық") },
];
const MASS_OPTIONS = [
  { id: 'dec', label: tr("азаяды") },
  { id: 'inc', label: tr("артады") },
  { id: 'same', label: tr("өзгермейді") },
];
/** Stored as-is in student records (canonical Kazakh values); translated only when displayed. */
const SIGNS_E01 = [
  "түстің өзгеруі",
  "газ бөлінуі",
  "жарық пен жылу",
  "жаңа зат пайда болды",
  "бастапқы затты қайтаруға болады",
];

export const EXPERIMENTS: ExperimentDefinition[] = [
  {
    id: 'e01',
    number: 1,
    moduleId: 'm1',
    level: 'A',
    title: tr("Жаңа зат түзіле ме?"),
    topic: tr("Физикалық және химиялық құбылыстар"),
    shortDescription: tr("Төрт құбылысты бақылап, қайсысында жаңа зат түзілетінін белгілер арқылы ажыратамыз."),
    question:
      tr("Төрт құбылысты бақылаймыз: А) мұздың еруі; Ә) қағаздың жануы; Б) қанттың суда еруі; В) темір шегенің таттануы. Қайсысында жаңа зат түзіледі?"),
    optionsText: tr("Әр құбылыс үшін таңда: «физикалық» немесе «химиялық»."),
    parts: [
      { id: 'a', label: tr("А) мұздың еруі"), options: PHYS_CHEM },
      { id: 'ae', label: tr("Ә) қағаздың жануы"), options: PHYS_CHEM },
      { id: 'b', label: tr("Б) қанттың суда еруі"), options: PHYS_CHEM },
      { id: 'v', label: tr("В) темір шегенің таттануы"), options: PHYS_CHEM },
    ],
    variablesText:
      tr("Бақылаймыз: түстің өзгеруі, газ, жарық пен жылу, жаңа заттың пайда болуы, бастапқы затты қайтару мүмкіндігі."),
    observationText: tr("Әр құбылыс үшін: не байқадым? Жаңа зат түзілгенін дәлелдейтін белгі бар ма?"),
    observationFields: [
      { id: 'a_signs', label: tr("Байқалған белгілер"), kind: 'multi', options: SIGNS_E01, group: tr("А) мұздың еруі"), optional: true },
      { id: 'a_note', label: tr("Не байқадым?"), kind: 'text', group: tr("А) мұздың еруі") },
      { id: 'ae_signs', label: tr("Байқалған белгілер"), kind: 'multi', options: SIGNS_E01, group: tr("Ә) қағаздың жануы"), optional: true },
      { id: 'ae_note', label: tr("Не байқадым?"), kind: 'text', group: tr("Ә) қағаздың жануы") },
      { id: 'b_signs', label: tr("Байқалған белгілер"), kind: 'multi', options: SIGNS_E01, group: tr("Б) қанттың суда еруі"), optional: true },
      { id: 'b_note', label: tr("Не байқадым?"), kind: 'text', group: tr("Б) қанттың суда еруі") },
      { id: 'v_signs', label: tr("Байқалған белгілер"), kind: 'multi', options: SIGNS_E01, group: tr("В) темір шегенің таттануы"), optional: true },
      { id: 'v_note', label: tr("Не байқадым?"), kind: 'text', group: tr("В) темір шегенің таттануы") },
    ],
  },
  {
    id: 'e02',
    number: 2,
    moduleId: 'm1',
    level: 'A',
    title: tr("Жабық колбадағы таразы"),
    topic: tr("Массаның сақталу заңы"),
    shortDescription: tr("Жабық және ашық колбада газ бөлінетін реакцияның массасын таразымен өлшейміз."),
    question:
      tr("Тығыз жабылған колбада ас содасы мен сірке суын араластырамыз, газ бөлінеді. Колба таразының үстінде тұр. Таразының көрсеткіші қалай өзгереді?"),
    optionsText: tr("□ азаяды   □ артады   □ өзгермейді"),
    parts: [{ id: 'main', options: MASS_OPTIONS }],
    variablesText:
      tr("Өзгертеміз: колбаның аузы жабық / ашық. Тұрақты: заттардың массасы. Өлшейміз: реакцияға дейінгі және кейінгі масса."),
    observationText: tr("Жабық колба: дейін ____ г, кейін ____ г. Ашық колба: дейін ____ г, кейін ____ г."),
    observationFields: [
      { id: 'closed_before', label: tr("Дейін"), kind: 'number', unit: tr("г"), group: tr("Жабық колба") },
      { id: 'closed_after', label: tr("Кейін"), kind: 'number', unit: tr("г"), group: tr("Жабық колба") },
      { id: 'open_before', label: tr("Дейін"), kind: 'number', unit: tr("г"), group: tr("Ашық колба") },
      { id: 'open_after', label: tr("Кейін"), kind: 'number', unit: tr("г"), group: tr("Ашық колба") },
    ],
  },
  {
    id: 'e03',
    number: 3,
    moduleId: 'm1',
    level: 'B',
    title: tr("Темір жүні жанғанда"),
    topic: tr("Массаның сақталу заңы, жану"),
    shortDescription: tr("Таразыдағы темір жүнінің және қағаздың жанғанға дейінгі және кейінгі массасын салыстырамыз."),
    question:
      tr("Таразыға темір жүнін (жұқа темір талшықтары) қойып, оны жағамыз. Жанып біткен соң таразының көрсеткіші қалай өзгереді?"),
    optionsText: tr("□ азаяды   □ артады   □ өзгермейді"),
    parts: [{ id: 'main', options: MASS_OPTIONS }],
    variablesText: tr("Өлшейміз: жанғанға дейінгі және кейінгі масса. Салыстырамыз: қағаздың жануымен."),
    observationText: tr("Дейін ____ г, кейін ____ г. Өнімнің түсі мен сыртқы түрі: ____"),
    observationFields: [
      { id: 'fe_before', label: tr("Дейін"), kind: 'number', unit: tr("г"), group: tr("Темір жүні") },
      { id: 'fe_after', label: tr("Кейін"), kind: 'number', unit: tr("г"), group: tr("Темір жүні") },
      { id: 'fe_look', label: tr("Өнімнің түсі мен сыртқы түрі"), kind: 'text', group: tr("Темір жүні") },
      { id: 'paper_before', label: tr("Дейін"), kind: 'number', unit: tr("г"), group: tr("Салыстыру: қағаз") },
      { id: 'paper_after', label: tr("Кейін"), kind: 'number', unit: tr("г"), group: tr("Салыстыру: қағаз") },
    ],
    virtualOnly: true,
  },
  {
    id: 'e04',
    number: 4,
    moduleId: 'm1',
    level: 'B',
    title: tr("Артық қалатын зат"),
    topic: tr("Химиялық теңдеу, зат мөлшері"),
    shortDescription: tr("Бөлшектер моделінде молекулаларды әрекеттестіріп, қай зат артық қалатынын санаймыз."),
    question:
      tr("Ыдыста 4 сутек молекуласы (H₂) және 3 оттек молекуласы (O₂) бар. Олар 2H₂ + O₂ → 2H₂O теңдеуі бойынша әрекеттеседі. Реакциядан кейін ыдыста не болады?"),
    optionsText: tr("□ тек су   □ су және артық сутек   □ су және артық оттек"),
    parts: [
      {
        id: 'main',
        options: [
          { id: 'water', label: tr("тек су") },
          { id: 'h2', label: tr("су және артық сутек") },
          { id: 'o2', label: tr("су және артық оттек") },
        ],
      },
    ],
    variablesText:
      tr("Өзгертеміз: бастапқы молекулалар саны. Бақылаймыз: түзілген су молекулалары және артық қалған молекулалар саны (бөлшектер моделі)."),
    observationText: tr("Түзілген H₂O: ____ молекула. Артық қалды: ____"),
    observationFields: [
      { id: 'water', label: tr("Түзілген H₂O"), kind: 'number', unit: tr("молекула"), group: '4 H₂ + 3 O₂' },
      { id: 'left_h2', label: tr("Артық қалды: H₂"), kind: 'number', unit: tr("молекула"), group: '4 H₂ + 3 O₂' },
      { id: 'left_o2', label: tr("Артық қалды: O₂"), kind: 'number', unit: tr("молекула"), group: '4 H₂ + 3 O₂' },
      { id: 'other', label: tr("Басқа бастапқы сандармен тексердім (не өзгертіп, не байқадым)"), kind: 'text', group: tr("Айнымалыны өзгерту"), optional: true },
    ],
    virtualOnly: true,
  },
  {
    id: 'e05',
    number: 5,
    moduleId: 'm2',
    level: 'A',
    title: tr("Жылы ма, суық па?"),
    topic: tr("Реакция жылдамдығы: температура"),
    shortDescription: tr("Мырыштың қышқылмен әрекеттесуін 20 °C және 40 °C-та салыстырып, бөлінген газ көлемін өлшейміз."),
    question:
      tr("Бірдей мырыш түйіршіктерін бірдей концентрациядағы тұз қышқылына саламыз. Бір колба 20 °C, екіншісі 40 °C. Қай колбада сутек тезірек бөлінеді?"),
    optionsText: tr("□ 20 °C   □ 40 °C   □ айырмашылық жоқ"),
    parts: [
      {
        id: 'main',
        options: [
          { id: 't20', label: '20 °C' },
          { id: 't40', label: '40 °C' },
          { id: 'same', label: tr("айырмашылық жоқ") },
        ],
      },
    ],
    variablesText:
      tr("Өзгертеміз: температура. Тұрақты: мырыштың массасы мен түрі, қышқылдың көлемі мен концентрациясы. Өлшейміз: 60 секундта бөлінген газдың көлемі."),
    observationText: tr("Газ көлемі (мл): 20 °C — ____; 40 °C — ____"),
    observationFields: [
      { id: 'c20_10', label: tr("10 с"), kind: 'number', unit: tr("мл"), group: '20 °C', optional: true },
      { id: 'c20_20', label: tr("20 с"), kind: 'number', unit: tr("мл"), group: '20 °C', optional: true },
      { id: 'c20_30', label: tr("30 с"), kind: 'number', unit: tr("мл"), group: '20 °C', optional: true },
      { id: 'c20_60', label: tr("60 с"), kind: 'number', unit: tr("мл"), group: '20 °C' },
      { id: 'c40_10', label: tr("10 с"), kind: 'number', unit: tr("мл"), group: '40 °C', optional: true },
      { id: 'c40_20', label: tr("20 с"), kind: 'number', unit: tr("мл"), group: '40 °C', optional: true },
      { id: 'c40_30', label: tr("30 с"), kind: 'number', unit: tr("мл"), group: '40 °C', optional: true },
      { id: 'c40_60', label: tr("60 с"), kind: 'number', unit: tr("мл"), group: '40 °C' },
    ],
  },
  {
    id: 'e06',
    number: 6,
    moduleId: 'm2',
    level: 'B',
    title: tr("Кесек пе, ұнтақ па?"),
    topic: tr("Реакция жылдамдығы: жанасу беті"),
    shortDescription: tr("Бор кесегі мен бор ұнтағының қышқылмен әрекеттесу жылдамдығын және газдың жалпы көлемін салыстырамыз."),
    question:
      tr("Бірдей массадағы бор (кальций карбонаты) кесегін және бор ұнтағын тұз қышқылының бірдей көлеміне (қышқыл артық) саламыз. 1) Қайсысында газ тезірек бөлінеді? 2) Реакция аяқталғанда қайсысында газ көбірек бөлінеді?"),
    optionsText: tr("1) □ кесек  □ ұнтақ  □ бірдей.   2) □ кесек  □ ұнтақ  □ бірдей"),
    parts: [
      {
        id: 'speed',
        label: tr("1) Қайсысында газ тезірек бөлінеді?"),
        options: [
          { id: 'lump', label: tr("кесек") },
          { id: 'powder', label: tr("ұнтақ") },
          { id: 'same', label: tr("бірдей") },
        ],
      },
      {
        id: 'total',
        label: tr("2) Реакция аяқталғанда қайсысында газ көбірек бөлінеді?"),
        options: [
          { id: 'lump', label: tr("кесек") },
          { id: 'powder', label: tr("ұнтақ") },
          { id: 'same', label: tr("бірдей") },
        ],
      },
    ],
    variablesText:
      tr("Өзгертеміз: бордың пішіні (жанасу беті). Тұрақты: бордың массасы, қышқылдың көлемі мен концентрациясы, температура. Өлшейміз: газ көлемі уақыт бойынша."),
    observationText: tr("Газ көлемі (мл) 30 с / 60 с / соңында: кесек — __ / __ / __; ұнтақ — __ / __ / __"),
    observationFields: [
      { id: 'lump_30', label: tr("30 с"), kind: 'number', unit: tr("мл"), group: tr("Кесек") },
      { id: 'lump_60', label: tr("60 с"), kind: 'number', unit: tr("мл"), group: tr("Кесек") },
      { id: 'lump_end', label: tr("Соңында"), kind: 'number', unit: tr("мл"), group: tr("Кесек") },
      { id: 'powder_30', label: tr("30 с"), kind: 'number', unit: tr("мл"), group: tr("Ұнтақ") },
      { id: 'powder_60', label: tr("60 с"), kind: 'number', unit: tr("мл"), group: tr("Ұнтақ") },
      { id: 'powder_end', label: tr("Соңында"), kind: 'number', unit: tr("мл"), group: tr("Ұнтақ") },
    ],
  },
  {
    id: 'e07',
    number: 7,
    moduleId: 'm2',
    level: 'A',
    title: tr("Қою ма, сұйық па?"),
    topic: tr("Реакция жылдамдығы: концентрация"),
    shortDescription: tr("Магний таспасының сұйылтылған және концентрациясы жоғары қышқылда еру уақытын өлшейміз."),
    question:
      tr("Бірдей магний таспаларын концентрациясы әртүрлі тұз қышқылына саламыз: біреуі сұйылтылған, екіншісі концентрациясы жоғарырақ. Қай жағдайда реакция тезірек жүреді?"),
    optionsText: tr("□ сұйылтылған   □ концентрациясы жоғары   □ айырмашылық жоқ"),
    parts: [
      {
        id: 'main',
        options: [
          { id: 'dilute', label: tr("сұйылтылған") },
          { id: 'conc', label: tr("концентрациясы жоғары") },
          { id: 'same', label: tr("айырмашылық жоқ") },
        ],
      },
    ],
    variablesText:
      tr("Өзгертеміз: қышқыл концентрациясы. Тұрақты: магнийдің массасы, қышқылдың көлемі, температура. Өлшейміз: магний толық еріп біткенге дейінгі уақыт."),
    observationText: tr("Уақыт (с): сұйылтылған — ____; концентрациясы жоғары — ____"),
    observationFields: [
      { id: 'time_dilute', label: tr("Сұйылтылған"), kind: 'number', unit: tr("с"), group: tr("Магний толық еріген уақыт") },
      { id: 'time_conc', label: tr("Концентрациясы жоғары"), kind: 'number', unit: tr("с"), group: tr("Магний толық еріген уақыт") },
    ],
    virtualOnly: true,
  },
  {
    id: 'e08',
    number: 8,
    moduleId: 'm2',
    level: 'C',
    title: tr("Катализатор қайда кетті?"),
    topic: tr("Катализаторлар"),
    shortDescription: tr("MnO₂-мен және онсыз оттектің бөлінуін салыстырып, катализатордың массасын реакциядан кейін өлшейміз."),
    question:
      tr("Сутек асқын тотығының ерітіндісіне аздап марганец(IV) оксидін (MnO₂) қосамыз. Оттек тез бөліне бастайды. Реакция аяқталған соң MnO₂-нің массасы қалай өзгереді?"),
    optionsText: tr("□ азаяды (жұмсалды)   □ артады   □ өзгермейді"),
    parts: [
      {
        id: 'main',
        options: [
          { id: 'dec', label: tr("азаяды (жұмсалды)") },
          { id: 'inc', label: tr("артады") },
          { id: 'same', label: tr("өзгермейді") },
        ],
      },
    ],
    variablesText:
      tr("Салыстырамыз: MnO₂-сіз және MnO₂-мен. Өлшейміз: оттектің бөліну жылдамдығы; MnO₂-нің реакцияға дейінгі және кейінгі массасы (сүзіп, кептіргеннен кейін)."),
    observationText: tr("MnO₂-сіз: ____. MnO₂-мен: ____. MnO₂ массасы: дейін ____ г, кейін ____ г."),
    observationFields: [
      { id: 'o2_without', label: tr("MnO₂-сіз: 30 с ішінде бөлінген оттек"), kind: 'number', unit: tr("мл"), group: tr("Оттектің бөлінуі") },
      { id: 'o2_with', label: tr("MnO₂-мен: 30 с ішінде бөлінген оттек"), kind: 'number', unit: tr("мл"), group: tr("Оттектің бөлінуі") },
      { id: 'splint', label: tr("Бықсып тұрған шырпы сынағы: не байқадым?"), kind: 'text', group: tr("Оттектің бөлінуі"), optional: true },
      { id: 'mno2_before', label: tr("Дейін"), kind: 'number', unit: tr("г"), group: tr("MnO₂ массасы") },
      { id: 'mno2_after', label: tr("Кейін (сүзіп, кептіргеннен кейін)"), kind: 'number', unit: tr("г"), group: tr("MnO₂ массасы") },
    ],
  },
  {
    id: 'e09',
    number: 9,
    moduleId: 'm3',
    level: 'B',
    title: tr("Қышқылды сұйылтсақ"),
    topic: tr("Ерітінділер, орта, индикаторлар"),
    shortDescription: tr("Сірке суының ерітіндісіне біртіндеп су қосып, pH-тың қалай өзгеретінін өлшейміз."),
    question:
      tr("Стақандағы сірке суының ерітіндісіне біртіндеп су қосамыз. Ерітіндінің pH мәні қалай өзгереді? Көп су қосса, ерітінді сілтілік бола ма?"),
    optionsText: tr("□ pH азаяды   □ pH 7-ге жақындайды, бірақ 7-ден аспайды   □ pH 7-ден асып, сілтілік болады"),
    parts: [
      {
        id: 'main',
        options: [
          { id: 'dec', label: tr("pH азаяды") },
          { id: 'approach', label: tr("pH 7-ге жақындайды, бірақ 7-ден аспайды") },
          { id: 'over', label: tr("pH 7-ден асып, сілтілік болады") },
        ],
      },
    ],
    variablesText: tr("Өзгертеміз: қосылған судың көлемі. Өлшейміз: pH (виртуалды pH-метр немесе индикатор түсі)."),
    observationText: tr("Су көлемі және pH: 0 мл — ____; 100 мл — ____; 500 мл — ____"),
    observationFields: [
      { id: 'ph_0', label: tr("0 мл"), kind: 'number', unit: 'pH', group: tr("Қосылған су көлемі") },
      { id: 'ph_100', label: tr("100 мл"), kind: 'number', unit: 'pH', group: tr("Қосылған су көлемі") },
      { id: 'ph_500', label: tr("500 мл"), kind: 'number', unit: 'pH', group: tr("Қосылған су көлемі") },
      { id: 'ph_extreme', label: tr("Өте көп сұйылтқанда не байқадым?"), kind: 'text', group: tr("Ойша тәжірибе"), optional: true },
    ],
  },
  {
    id: 'e10',
    number: 10,
    moduleId: 'm3',
    level: 'C',
    title: tr("Газдалған су жылыда"),
    topic: tr("Ерігіштік және температура"),
    shortDescription: tr("Суық және жылы газдалған судан бөлінетін газды, сондай-ақ қант пен тұздың ерігіштігін салыстырамыз."),
    question:
      tr("Екі бөтелке газдалған суды ашамыз: біреуі тоңазытқыштан алынған (суық), екіншісі жылы бөлмеде тұрған. Қайсысынан газ көбірек және тезірек бөлінеді? Ал ас тұзы мен қант суық суда ма, жылы суда ма жақсы ериді?"),
    optionsText: tr("Газ: □ суық  □ жылы  □ бірдей.   Қант: □ суық  □ жылы  □ бірдей"),
    parts: [
      {
        id: 'gas',
        label: tr("Газ"),
        options: [
          { id: 'cold', label: tr("суық") },
          { id: 'warm', label: tr("жылы") },
          { id: 'same', label: tr("бірдей") },
        ],
      },
      {
        id: 'sugar',
        label: tr("Қант"),
        options: [
          { id: 'cold', label: tr("суық") },
          { id: 'warm', label: tr("жылы") },
          { id: 'same', label: tr("бірдей") },
        ],
      },
    ],
    variablesText: tr("Өзгертеміз: температура. Салыстырамыз: газдың және қатты заттың ерігіштігі."),
    observationText: tr("Газдың бөлінуі: суық — ____; жылы — ____. Қанттың еруі: суық — ____; жылы — ____"),
    observationFields: [
      { id: 'gas_cold', label: tr("Суық: 60 с ішінде бөлінген газ"), kind: 'number', unit: tr("мл"), group: tr("Газдың бөлінуі") },
      { id: 'gas_warm', label: tr("Жылы: 60 с ішінде бөлінген газ"), kind: 'number', unit: tr("мл"), group: tr("Газдың бөлінуі") },
      { id: 'sugar_cold', label: tr("Суық су: ерігіштігі"), kind: 'number', unit: tr("г/100 г су"), group: tr("Қанттың еруі") },
      { id: 'sugar_warm', label: tr("Жылы су: ерігіштігі"), kind: 'number', unit: tr("г/100 г су"), group: tr("Қанттың еруі") },
      { id: 'salt_cold', label: tr("Суық су: ерігіштігі"), kind: 'number', unit: tr("г/100 г су"), group: tr("Ас тұзының еруі"), optional: true },
      { id: 'salt_warm', label: tr("Жылы су: ерігіштігі"), kind: 'number', unit: tr("г/100 г су"), group: tr("Ас тұзының еруі"), optional: true },
    ],
  },
  {
    id: 'e11',
    number: 11,
    moduleId: 'm4',
    level: 'B',
    title: tr("Темір шеге көк ерітіндіде"),
    topic: tr("Металдардың белсенділік қатары"),
    shortDescription: tr("Темірді мыс тұзына, мысты темір тұзына салып, қай стақанда өзгеріс болатынын бақылаймыз."),
    question:
      tr("1-стақан: мыс(II) сульфатының көк ерітіндісіне темір шеге саламыз. 2-стақан: темір(II) сульфатының ерітіндісіне мыс сым саламыз. Қай стақанда өзгеріс байқалады?"),
    optionsText: tr("□ тек 1-стақанда   □ тек 2-стақанда   □ екеуінде де   □ ешқайсысында"),
    parts: [
      {
        id: 'main',
        options: [
          { id: 'b1', label: tr("тек 1-стақанда") },
          { id: 'b2', label: tr("тек 2-стақанда") },
          { id: 'both', label: tr("екеуінде де") },
          { id: 'none', label: tr("ешқайсысында") },
        ],
      },
    ],
    variablesText: tr("Өзгертеміз: металл мен тұздың жұбы. Бақылаймыз: металдың бетіндегі өзгеріс, ерітіндінің түсі."),
    observationText: tr("1-стақан: шегенің беті ____, ерітінді түсі ____. 2-стақан: ____"),
    observationFields: [
      { id: 'b1_surface', label: tr("Шегенің беті"), kind: 'text', group: tr("1-стақан: Fe + CuSO₄") },
      { id: 'b1_color', label: tr("Ерітінді түсі"), kind: 'text', group: tr("1-стақан: Fe + CuSO₄") },
      { id: 'b2_note', label: tr("Не байқадым?"), kind: 'text', group: tr("2-стақан: Cu + FeSO₄") },
    ],
  },
  {
    id: 'e12',
    number: 12,
    moduleId: 'm4',
    level: 'C',
    title: tr("Реакция жылу бөле ме?"),
    topic: tr("Экзо- және эндотермиялық реакциялар"),
    shortDescription: tr("Екі реакцияның температурасын виртуалды термометрмен өлшеп, жылу бөлінетінін не сіңірілетінін анықтаймыз."),
    question:
      tr("Екі тәжірибе: А) магний таспасы тұз қышқылында ериді; Ә) ас содасы мен лимон қышқылының ерітінділері араластырылады. Әр жағдайда ерітіндінің температурасы қалай өзгереді?"),
    optionsText: tr("А: □ артады  □ төмендейді  □ өзгермейді.   Ә: □ артады  □ төмендейді  □ өзгермейді"),
    parts: [
      {
        id: 'a',
        label: tr("А) магний + тұз қышқылы"),
        options: [
          { id: 'up', label: tr("артады") },
          { id: 'down', label: tr("төмендейді") },
          { id: 'same', label: tr("өзгермейді") },
        ],
      },
      {
        id: 'ae',
        label: tr("Ә) ас содасы + лимон қышқылы"),
        options: [
          { id: 'up', label: tr("артады") },
          { id: 'down', label: tr("төмендейді") },
          { id: 'same', label: tr("өзгермейді") },
        ],
      },
    ],
    variablesText: tr("Өлшейміз: реакцияға дейінгі және кейінгі температура (виртуалды термометр)."),
    observationText: tr("А: дейін ____ °C, кейін ____ °C. Ә: дейін ____ °C, кейін ____ °C."),
    observationFields: [
      { id: 'a_before', label: tr("Дейін"), kind: 'number', unit: '°C', group: tr("А) магний + тұз қышқылы") },
      { id: 'a_after', label: tr("Кейін"), kind: 'number', unit: '°C', group: tr("А) магний + тұз қышқылы") },
      { id: 'ae_before', label: tr("Дейін"), kind: 'number', unit: '°C', group: tr("Ә) ас содасы + лимон қышқылы") },
      { id: 'ae_after', label: tr("Кейін"), kind: 'number', unit: '°C', group: tr("Ә) ас содасы + лимон қышқылы") },
    ],
  },
];

export const experimentById = (id: string): ExperimentDefinition | undefined =>
  EXPERIMENTS.find((e) => e.id === id);

export const isExperimentId = (id: string | undefined): id is ExperimentId =>
  !!id && EXPERIMENTS.some((e) => e.id === id);
