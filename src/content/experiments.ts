import type { ExperimentDefinition, ExperimentId } from './types';

/**
 * The 12 experiment scenarios.
 * Questions, option texts, variables and observation tasks are copied verbatim from
 * «Тәжірибе сценарийлері және болжам парағы — Реакцияға дейін ойлан» (section 5).
 * Teacher keys live separately in ./keys.ts.
 */

const PHYS_CHEM = [
  { id: 'phys', label: 'физикалық' },
  { id: 'chem', label: 'химиялық' },
];
const MASS_OPTIONS = [
  { id: 'dec', label: 'азаяды' },
  { id: 'inc', label: 'артады' },
  { id: 'same', label: 'өзгермейді' },
];
const SIGNS_E01 = [
  'түстің өзгеруі',
  'газ бөлінуі',
  'жарық пен жылу',
  'жаңа зат пайда болды',
  'бастапқы затты қайтаруға болады',
];

export const EXPERIMENTS: ExperimentDefinition[] = [
  {
    id: 'e01',
    number: 1,
    moduleId: 'm1',
    level: 'A',
    title: 'Жаңа зат түзіле ме?',
    topic: 'Физикалық және химиялық құбылыстар',
    shortDescription: 'Төрт құбылысты бақылап, қайсысында жаңа зат түзілетінін белгілер арқылы ажыратамыз.',
    question:
      'Төрт құбылысты бақылаймыз: А) мұздың еруі; Ә) қағаздың жануы; Б) қанттың суда еруі; В) темір шегенің таттануы. Қайсысында жаңа зат түзіледі?',
    optionsText: 'Әр құбылыс үшін таңда: «физикалық» немесе «химиялық».',
    parts: [
      { id: 'a', label: 'А) мұздың еруі', options: PHYS_CHEM },
      { id: 'ae', label: 'Ә) қағаздың жануы', options: PHYS_CHEM },
      { id: 'b', label: 'Б) қанттың суда еруі', options: PHYS_CHEM },
      { id: 'v', label: 'В) темір шегенің таттануы', options: PHYS_CHEM },
    ],
    variablesText:
      'Бақылаймыз: түстің өзгеруі, газ, жарық пен жылу, жаңа заттың пайда болуы, бастапқы затты қайтару мүмкіндігі.',
    observationText: 'Әр құбылыс үшін: не байқадым? Жаңа зат түзілгенін дәлелдейтін белгі бар ма?',
    observationFields: [
      { id: 'a_signs', label: 'Байқалған белгілер', kind: 'multi', options: SIGNS_E01, group: 'А) мұздың еруі', optional: true },
      { id: 'a_note', label: 'Не байқадым?', kind: 'text', group: 'А) мұздың еруі' },
      { id: 'ae_signs', label: 'Байқалған белгілер', kind: 'multi', options: SIGNS_E01, group: 'Ә) қағаздың жануы', optional: true },
      { id: 'ae_note', label: 'Не байқадым?', kind: 'text', group: 'Ә) қағаздың жануы' },
      { id: 'b_signs', label: 'Байқалған белгілер', kind: 'multi', options: SIGNS_E01, group: 'Б) қанттың суда еруі', optional: true },
      { id: 'b_note', label: 'Не байқадым?', kind: 'text', group: 'Б) қанттың суда еруі' },
      { id: 'v_signs', label: 'Байқалған белгілер', kind: 'multi', options: SIGNS_E01, group: 'В) темір шегенің таттануы', optional: true },
      { id: 'v_note', label: 'Не байқадым?', kind: 'text', group: 'В) темір шегенің таттануы' },
    ],
  },
  {
    id: 'e02',
    number: 2,
    moduleId: 'm1',
    level: 'A',
    title: 'Жабық колбадағы таразы',
    topic: 'Массаның сақталу заңы',
    shortDescription: 'Жабық және ашық колбада газ бөлінетін реакцияның массасын таразымен өлшейміз.',
    question:
      'Тығыз жабылған колбада ас содасы мен сірке суын араластырамыз, газ бөлінеді. Колба таразының үстінде тұр. Таразының көрсеткіші қалай өзгереді?',
    optionsText: '□ азаяды   □ артады   □ өзгермейді',
    parts: [{ id: 'main', options: MASS_OPTIONS }],
    variablesText:
      'Өзгертеміз: колбаның аузы жабық / ашық. Тұрақты: заттардың массасы. Өлшейміз: реакцияға дейінгі және кейінгі масса.',
    observationText: 'Жабық колба: дейін ____ г, кейін ____ г. Ашық колба: дейін ____ г, кейін ____ г.',
    observationFields: [
      { id: 'closed_before', label: 'Дейін', kind: 'number', unit: 'г', group: 'Жабық колба' },
      { id: 'closed_after', label: 'Кейін', kind: 'number', unit: 'г', group: 'Жабық колба' },
      { id: 'open_before', label: 'Дейін', kind: 'number', unit: 'г', group: 'Ашық колба' },
      { id: 'open_after', label: 'Кейін', kind: 'number', unit: 'г', group: 'Ашық колба' },
    ],
  },
  {
    id: 'e03',
    number: 3,
    moduleId: 'm1',
    level: 'B',
    title: 'Темір жүні жанғанда',
    topic: 'Массаның сақталу заңы, жану',
    shortDescription: 'Таразыдағы темір жүнінің және қағаздың жанғанға дейінгі және кейінгі массасын салыстырамыз.',
    question:
      'Таразыға темір жүнін (жұқа темір талшықтары) қойып, оны жағамыз. Жанып біткен соң таразының көрсеткіші қалай өзгереді?',
    optionsText: '□ азаяды   □ артады   □ өзгермейді',
    parts: [{ id: 'main', options: MASS_OPTIONS }],
    variablesText: 'Өлшейміз: жанғанға дейінгі және кейінгі масса. Салыстырамыз: қағаздың жануымен.',
    observationText: 'Дейін ____ г, кейін ____ г. Өнімнің түсі мен сыртқы түрі: ____',
    observationFields: [
      { id: 'fe_before', label: 'Дейін', kind: 'number', unit: 'г', group: 'Темір жүні' },
      { id: 'fe_after', label: 'Кейін', kind: 'number', unit: 'г', group: 'Темір жүні' },
      { id: 'fe_look', label: 'Өнімнің түсі мен сыртқы түрі', kind: 'text', group: 'Темір жүні' },
      { id: 'paper_before', label: 'Дейін', kind: 'number', unit: 'г', group: 'Салыстыру: қағаз' },
      { id: 'paper_after', label: 'Кейін', kind: 'number', unit: 'г', group: 'Салыстыру: қағаз' },
    ],
    virtualOnly: true,
  },
  {
    id: 'e04',
    number: 4,
    moduleId: 'm1',
    level: 'B',
    title: 'Артық қалатын зат',
    topic: 'Химиялық теңдеу, зат мөлшері',
    shortDescription: 'Бөлшектер моделінде молекулаларды әрекеттестіріп, қай зат артық қалатынын санаймыз.',
    question:
      'Ыдыста 4 сутек молекуласы (H₂) және 3 оттек молекуласы (O₂) бар. Олар 2H₂ + O₂ → 2H₂O теңдеуі бойынша әрекеттеседі. Реакциядан кейін ыдыста не болады?',
    optionsText: '□ тек су   □ су және артық сутек   □ су және артық оттек',
    parts: [
      {
        id: 'main',
        options: [
          { id: 'water', label: 'тек су' },
          { id: 'h2', label: 'су және артық сутек' },
          { id: 'o2', label: 'су және артық оттек' },
        ],
      },
    ],
    variablesText:
      'Өзгертеміз: бастапқы молекулалар саны. Бақылаймыз: түзілген су молекулалары және артық қалған молекулалар саны (бөлшектер моделі).',
    observationText: 'Түзілген H₂O: ____ молекула. Артық қалды: ____',
    observationFields: [
      { id: 'water', label: 'Түзілген H₂O', kind: 'number', unit: 'молекула', group: '4 H₂ + 3 O₂' },
      { id: 'left_h2', label: 'Артық қалды: H₂', kind: 'number', unit: 'молекула', group: '4 H₂ + 3 O₂' },
      { id: 'left_o2', label: 'Артық қалды: O₂', kind: 'number', unit: 'молекула', group: '4 H₂ + 3 O₂' },
      { id: 'other', label: 'Басқа бастапқы сандармен тексердім (не өзгертіп, не байқадым)', kind: 'text', group: 'Айнымалыны өзгерту', optional: true },
    ],
    virtualOnly: true,
  },
  {
    id: 'e05',
    number: 5,
    moduleId: 'm2',
    level: 'A',
    title: 'Жылы ма, суық па?',
    topic: 'Реакция жылдамдығы: температура',
    shortDescription: 'Мырыштың қышқылмен әрекеттесуін 20 °C және 40 °C-та салыстырып, бөлінген газ көлемін өлшейміз.',
    question:
      'Бірдей мырыш түйіршіктерін бірдей концентрациядағы тұз қышқылына саламыз. Бір колба 20 °C, екіншісі 40 °C. Қай колбада сутек тезірек бөлінеді?',
    optionsText: '□ 20 °C   □ 40 °C   □ айырмашылық жоқ',
    parts: [
      {
        id: 'main',
        options: [
          { id: 't20', label: '20 °C' },
          { id: 't40', label: '40 °C' },
          { id: 'same', label: 'айырмашылық жоқ' },
        ],
      },
    ],
    variablesText:
      'Өзгертеміз: температура. Тұрақты: мырыштың массасы мен түрі, қышқылдың көлемі мен концентрациясы. Өлшейміз: 60 секундта бөлінген газдың көлемі.',
    observationText: 'Газ көлемі (мл): 20 °C — ____; 40 °C — ____',
    observationFields: [
      { id: 'c20_10', label: '10 с', kind: 'number', unit: 'мл', group: '20 °C', optional: true },
      { id: 'c20_20', label: '20 с', kind: 'number', unit: 'мл', group: '20 °C', optional: true },
      { id: 'c20_30', label: '30 с', kind: 'number', unit: 'мл', group: '20 °C', optional: true },
      { id: 'c20_60', label: '60 с', kind: 'number', unit: 'мл', group: '20 °C' },
      { id: 'c40_10', label: '10 с', kind: 'number', unit: 'мл', group: '40 °C', optional: true },
      { id: 'c40_20', label: '20 с', kind: 'number', unit: 'мл', group: '40 °C', optional: true },
      { id: 'c40_30', label: '30 с', kind: 'number', unit: 'мл', group: '40 °C', optional: true },
      { id: 'c40_60', label: '60 с', kind: 'number', unit: 'мл', group: '40 °C' },
    ],
  },
  {
    id: 'e06',
    number: 6,
    moduleId: 'm2',
    level: 'B',
    title: 'Кесек пе, ұнтақ па?',
    topic: 'Реакция жылдамдығы: жанасу беті',
    shortDescription: 'Бор кесегі мен бор ұнтағының қышқылмен әрекеттесу жылдамдығын және газдың жалпы көлемін салыстырамыз.',
    question:
      'Бірдей массадағы бор (кальций карбонаты) кесегін және бор ұнтағын тұз қышқылының бірдей көлеміне (қышқыл артық) саламыз. 1) Қайсысында газ тезірек бөлінеді? 2) Реакция аяқталғанда қайсысында газ көбірек бөлінеді?',
    optionsText: '1) □ кесек  □ ұнтақ  □ бірдей.   2) □ кесек  □ ұнтақ  □ бірдей',
    parts: [
      {
        id: 'speed',
        label: '1) Қайсысында газ тезірек бөлінеді?',
        options: [
          { id: 'lump', label: 'кесек' },
          { id: 'powder', label: 'ұнтақ' },
          { id: 'same', label: 'бірдей' },
        ],
      },
      {
        id: 'total',
        label: '2) Реакция аяқталғанда қайсысында газ көбірек бөлінеді?',
        options: [
          { id: 'lump', label: 'кесек' },
          { id: 'powder', label: 'ұнтақ' },
          { id: 'same', label: 'бірдей' },
        ],
      },
    ],
    variablesText:
      'Өзгертеміз: бордың пішіні (жанасу беті). Тұрақты: бордың массасы, қышқылдың көлемі мен концентрациясы, температура. Өлшейміз: газ көлемі уақыт бойынша.',
    observationText: 'Газ көлемі (мл) 30 с / 60 с / соңында: кесек — __ / __ / __; ұнтақ — __ / __ / __',
    observationFields: [
      { id: 'lump_30', label: '30 с', kind: 'number', unit: 'мл', group: 'Кесек' },
      { id: 'lump_60', label: '60 с', kind: 'number', unit: 'мл', group: 'Кесек' },
      { id: 'lump_end', label: 'Соңында', kind: 'number', unit: 'мл', group: 'Кесек' },
      { id: 'powder_30', label: '30 с', kind: 'number', unit: 'мл', group: 'Ұнтақ' },
      { id: 'powder_60', label: '60 с', kind: 'number', unit: 'мл', group: 'Ұнтақ' },
      { id: 'powder_end', label: 'Соңында', kind: 'number', unit: 'мл', group: 'Ұнтақ' },
    ],
  },
  {
    id: 'e07',
    number: 7,
    moduleId: 'm2',
    level: 'A',
    title: 'Қою ма, сұйық па?',
    topic: 'Реакция жылдамдығы: концентрация',
    shortDescription: 'Магний таспасының сұйылтылған және концентрациясы жоғары қышқылда еру уақытын өлшейміз.',
    question:
      'Бірдей магний таспаларын концентрациясы әртүрлі тұз қышқылына саламыз: біреуі сұйылтылған, екіншісі концентрациясы жоғарырақ. Қай жағдайда реакция тезірек жүреді?',
    optionsText: '□ сұйылтылған   □ концентрациясы жоғары   □ айырмашылық жоқ',
    parts: [
      {
        id: 'main',
        options: [
          { id: 'dilute', label: 'сұйылтылған' },
          { id: 'conc', label: 'концентрациясы жоғары' },
          { id: 'same', label: 'айырмашылық жоқ' },
        ],
      },
    ],
    variablesText:
      'Өзгертеміз: қышқыл концентрациясы. Тұрақты: магнийдің массасы, қышқылдың көлемі, температура. Өлшейміз: магний толық еріп біткенге дейінгі уақыт.',
    observationText: 'Уақыт (с): сұйылтылған — ____; концентрациясы жоғары — ____',
    observationFields: [
      { id: 'time_dilute', label: 'Сұйылтылған', kind: 'number', unit: 'с', group: 'Магний толық еріген уақыт' },
      { id: 'time_conc', label: 'Концентрациясы жоғары', kind: 'number', unit: 'с', group: 'Магний толық еріген уақыт' },
    ],
    virtualOnly: true,
  },
  {
    id: 'e08',
    number: 8,
    moduleId: 'm2',
    level: 'C',
    title: 'Катализатор қайда кетті?',
    topic: 'Катализаторлар',
    shortDescription: 'MnO₂-мен және онсыз оттектің бөлінуін салыстырып, катализатордың массасын реакциядан кейін өлшейміз.',
    question:
      'Сутек асқын тотығының ерітіндісіне аздап марганец(IV) оксидін (MnO₂) қосамыз. Оттек тез бөліне бастайды. Реакция аяқталған соң MnO₂-нің массасы қалай өзгереді?',
    optionsText: '□ азаяды (жұмсалды)   □ артады   □ өзгермейді',
    parts: [
      {
        id: 'main',
        options: [
          { id: 'dec', label: 'азаяды (жұмсалды)' },
          { id: 'inc', label: 'артады' },
          { id: 'same', label: 'өзгермейді' },
        ],
      },
    ],
    variablesText:
      'Салыстырамыз: MnO₂-сіз және MnO₂-мен. Өлшейміз: оттектің бөліну жылдамдығы; MnO₂-нің реакцияға дейінгі және кейінгі массасы (сүзіп, кептіргеннен кейін).',
    observationText: 'MnO₂-сіз: ____. MnO₂-мен: ____. MnO₂ массасы: дейін ____ г, кейін ____ г.',
    observationFields: [
      { id: 'o2_without', label: 'MnO₂-сіз: 30 с ішінде бөлінген оттек', kind: 'number', unit: 'мл', group: 'Оттектің бөлінуі' },
      { id: 'o2_with', label: 'MnO₂-мен: 30 с ішінде бөлінген оттек', kind: 'number', unit: 'мл', group: 'Оттектің бөлінуі' },
      { id: 'splint', label: 'Бықсып тұрған шырпы сынағы: не байқадым?', kind: 'text', group: 'Оттектің бөлінуі', optional: true },
      { id: 'mno2_before', label: 'Дейін', kind: 'number', unit: 'г', group: 'MnO₂ массасы' },
      { id: 'mno2_after', label: 'Кейін (сүзіп, кептіргеннен кейін)', kind: 'number', unit: 'г', group: 'MnO₂ массасы' },
    ],
  },
  {
    id: 'e09',
    number: 9,
    moduleId: 'm3',
    level: 'B',
    title: 'Қышқылды сұйылтсақ',
    topic: 'Ерітінділер, орта, индикаторлар',
    shortDescription: 'Сірке суының ерітіндісіне біртіндеп су қосып, pH-тың қалай өзгеретінін өлшейміз.',
    question:
      'Стақандағы сірке суының ерітіндісіне біртіндеп су қосамыз. Ерітіндінің pH мәні қалай өзгереді? Көп су қосса, ерітінді сілтілік бола ма?',
    optionsText: '□ pH азаяды   □ pH 7-ге жақындайды, бірақ 7-ден аспайды   □ pH 7-ден асып, сілтілік болады',
    parts: [
      {
        id: 'main',
        options: [
          { id: 'dec', label: 'pH азаяды' },
          { id: 'approach', label: 'pH 7-ге жақындайды, бірақ 7-ден аспайды' },
          { id: 'over', label: 'pH 7-ден асып, сілтілік болады' },
        ],
      },
    ],
    variablesText: 'Өзгертеміз: қосылған судың көлемі. Өлшейміз: pH (виртуалды pH-метр немесе индикатор түсі).',
    observationText: 'Су көлемі және pH: 0 мл — ____; 100 мл — ____; 500 мл — ____',
    observationFields: [
      { id: 'ph_0', label: '0 мл', kind: 'number', unit: 'pH', group: 'Қосылған су көлемі' },
      { id: 'ph_100', label: '100 мл', kind: 'number', unit: 'pH', group: 'Қосылған су көлемі' },
      { id: 'ph_500', label: '500 мл', kind: 'number', unit: 'pH', group: 'Қосылған су көлемі' },
      { id: 'ph_extreme', label: 'Өте көп сұйылтқанда не байқадым?', kind: 'text', group: 'Ойша тәжірибе', optional: true },
    ],
  },
  {
    id: 'e10',
    number: 10,
    moduleId: 'm3',
    level: 'C',
    title: 'Газдалған су жылыда',
    topic: 'Ерігіштік және температура',
    shortDescription: 'Суық және жылы газдалған судан бөлінетін газды, сондай-ақ қант пен тұздың ерігіштігін салыстырамыз.',
    question:
      'Екі бөтелке газдалған суды ашамыз: біреуі тоңазытқыштан алынған (суық), екіншісі жылы бөлмеде тұрған. Қайсысынан газ көбірек және тезірек бөлінеді? Ал ас тұзы мен қант суық суда ма, жылы суда ма жақсы ериді?',
    optionsText: 'Газ: □ суық  □ жылы  □ бірдей.   Қант: □ суық  □ жылы  □ бірдей',
    parts: [
      {
        id: 'gas',
        label: 'Газ',
        options: [
          { id: 'cold', label: 'суық' },
          { id: 'warm', label: 'жылы' },
          { id: 'same', label: 'бірдей' },
        ],
      },
      {
        id: 'sugar',
        label: 'Қант',
        options: [
          { id: 'cold', label: 'суық' },
          { id: 'warm', label: 'жылы' },
          { id: 'same', label: 'бірдей' },
        ],
      },
    ],
    variablesText: 'Өзгертеміз: температура. Салыстырамыз: газдың және қатты заттың ерігіштігі.',
    observationText: 'Газдың бөлінуі: суық — ____; жылы — ____. Қанттың еруі: суық — ____; жылы — ____',
    observationFields: [
      { id: 'gas_cold', label: 'Суық: 60 с ішінде бөлінген газ', kind: 'number', unit: 'мл', group: 'Газдың бөлінуі' },
      { id: 'gas_warm', label: 'Жылы: 60 с ішінде бөлінген газ', kind: 'number', unit: 'мл', group: 'Газдың бөлінуі' },
      { id: 'sugar_cold', label: 'Суық су: ерігіштігі', kind: 'number', unit: 'г/100 г су', group: 'Қанттың еруі' },
      { id: 'sugar_warm', label: 'Жылы су: ерігіштігі', kind: 'number', unit: 'г/100 г су', group: 'Қанттың еруі' },
      { id: 'salt_cold', label: 'Суық су: ерігіштігі', kind: 'number', unit: 'г/100 г су', group: 'Ас тұзының еруі', optional: true },
      { id: 'salt_warm', label: 'Жылы су: ерігіштігі', kind: 'number', unit: 'г/100 г су', group: 'Ас тұзының еруі', optional: true },
    ],
  },
  {
    id: 'e11',
    number: 11,
    moduleId: 'm4',
    level: 'B',
    title: 'Темір шеге көк ерітіндіде',
    topic: 'Металдардың белсенділік қатары',
    shortDescription: 'Темірді мыс тұзына, мысты темір тұзына салып, қай стақанда өзгеріс болатынын бақылаймыз.',
    question:
      '1-стақан: мыс(II) сульфатының көк ерітіндісіне темір шеге саламыз. 2-стақан: темір(II) сульфатының ерітіндісіне мыс сым саламыз. Қай стақанда өзгеріс байқалады?',
    optionsText: '□ тек 1-стақанда   □ тек 2-стақанда   □ екеуінде де   □ ешқайсысында',
    parts: [
      {
        id: 'main',
        options: [
          { id: 'b1', label: 'тек 1-стақанда' },
          { id: 'b2', label: 'тек 2-стақанда' },
          { id: 'both', label: 'екеуінде де' },
          { id: 'none', label: 'ешқайсысында' },
        ],
      },
    ],
    variablesText: 'Өзгертеміз: металл мен тұздың жұбы. Бақылаймыз: металдың бетіндегі өзгеріс, ерітіндінің түсі.',
    observationText: '1-стақан: шегенің беті ____, ерітінді түсі ____. 2-стақан: ____',
    observationFields: [
      { id: 'b1_surface', label: 'Шегенің беті', kind: 'text', group: '1-стақан: Fe + CuSO₄' },
      { id: 'b1_color', label: 'Ерітінді түсі', kind: 'text', group: '1-стақан: Fe + CuSO₄' },
      { id: 'b2_note', label: 'Не байқадым?', kind: 'text', group: '2-стақан: Cu + FeSO₄' },
    ],
  },
  {
    id: 'e12',
    number: 12,
    moduleId: 'm4',
    level: 'C',
    title: 'Реакция жылу бөле ме?',
    topic: 'Экзо- және эндотермиялық реакциялар',
    shortDescription: 'Екі реакцияның температурасын виртуалды термометрмен өлшеп, жылу бөлінетінін не сіңірілетінін анықтаймыз.',
    question:
      'Екі тәжірибе: А) магний таспасы тұз қышқылында ериді; Ә) ас содасы мен лимон қышқылының ерітінділері араластырылады. Әр жағдайда ерітіндінің температурасы қалай өзгереді?',
    optionsText: 'А: □ артады  □ төмендейді  □ өзгермейді.   Ә: □ артады  □ төмендейді  □ өзгермейді',
    parts: [
      {
        id: 'a',
        label: 'А) магний + тұз қышқылы',
        options: [
          { id: 'up', label: 'артады' },
          { id: 'down', label: 'төмендейді' },
          { id: 'same', label: 'өзгермейді' },
        ],
      },
      {
        id: 'ae',
        label: 'Ә) ас содасы + лимон қышқылы',
        options: [
          { id: 'up', label: 'артады' },
          { id: 'down', label: 'төмендейді' },
          { id: 'same', label: 'өзгермейді' },
        ],
      },
    ],
    variablesText: 'Өлшейміз: реакцияға дейінгі және кейінгі температура (виртуалды термометр).',
    observationText: 'А: дейін ____ °C, кейін ____ °C. Ә: дейін ____ °C, кейін ____ °C.',
    observationFields: [
      { id: 'a_before', label: 'Дейін', kind: 'number', unit: '°C', group: 'А) магний + тұз қышқылы' },
      { id: 'a_after', label: 'Кейін', kind: 'number', unit: '°C', group: 'А) магний + тұз қышқылы' },
      { id: 'ae_before', label: 'Дейін', kind: 'number', unit: '°C', group: 'Ә) ас содасы + лимон қышқылы' },
      { id: 'ae_after', label: 'Кейін', kind: 'number', unit: '°C', group: 'Ә) ас содасы + лимон қышқылы' },
    ],
  },
];

export const experimentById = (id: string): ExperimentDefinition | undefined =>
  EXPERIMENTS.find((e) => e.id === id);

export const isExperimentId = (id: string | undefined): id is ExperimentId =>
  !!id && EXPERIMENTS.some((e) => e.id === id);
