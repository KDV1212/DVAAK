import { CASE_BRIEF } from '../data/case';
import { WITNESS_POOL } from '../data/witnesses';

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// --- 1. Распределение ролей по числу игроков ---
function assignCounts(n) {
  const investigators = n >= 7 ? 2 : 1;
  const witnessTotal = n - investigators;
  const culprits = Math.max(1, Math.round(witnessTotal * 0.3));
  return { investigators, culprits, innocents: witnessTotal - culprits };
}

// --- 2. Ground truth (что реально было) ---
function generateGroundTruth(culpritCount) {
  return {
    perpetratorCount: culpritCount,
    notableDetail: pick([
      'один из них был в красной куртке',
      'один хромал на правую ногу',
      'один был высокого роста, выше 190 см',
      'один говорил с южным акцентом',
      'у одного была рыжая борода',
      'на руке одного была заметная татуировка',
    ]),
    timeStart: pick(['около 19:30', 'около 20:00', 'около 20:30', 'около 21:00']),
    vehicleNote: pick([
      'не горел задний левый фонарь',
      'двигатель работал громко, с хрипом',
      'номерная табличка была забрызгана грязью',
      'на бампере была трещина',
    ]),
    direction: 'в сторону села Брюсово',
  };
}

// --- 3. Общая легенда преступников ---
const SHARED_LIES = [
  { location: 'бар «Уют» на окраине',        activity: 'сидели в баре, пили пиво',             story: 'Всю ночь сидели в баре «Уют», бармен нас знает. Никуда не выходили.' },
  { location: 'озеро за посёлком',            activity: 'были на рыбалке',                       story: 'Были на рыбалке на озере, вернулись поздно, улов — вот он.' },
  { location: 'дача Сергея',                  activity: 'жарили шашлыки на даче',                story: 'Были на даче у Сергея, там и заночевали. Нас видели соседи.' },
  { location: 'дом Николая',                  activity: 'смотрели телевизор, играли в карты',    story: 'Сидели дома у Николая, играли в карты. Никуда не выходили.' },
];

// --- 4. Локации → типовые «где я был» ---
const ALIBI_BY_LOCATION = {
  base:     (w) => `На территории базы ООО «A&D» — ${w.roleInLife}. Был(а) на рабочем месте примерно до 22:00.`,
  aldino:   (w) => `В селе Алдино — ${w.roleInLife}. Вечером был(а) дома / рядом с домом.`,
  road:     (w) => `На трассе — ${w.roleInLife}. Проезжал(а) мимо в вечернее время.`,
  bryusovo: (w) => `В селе Брюсово — ${w.roleInLife}. Вечером был(а) на рабочем месте.`,
};

// --- 5. Пул «красных селёдок» (личные тайны, не связанные с делом) ---
const RED_HERRINGS = [
  'Накануне у меня украли велосипед — подозреваю соседа, но заявлять не стал(а).',
  'У меня есть судимость за кражу в 2012 году, но я давно отошёл(ла) от дел.',
  'Я тайком курил(а) за гаражами, жена/муж об этом не знает.',
  'У меня был роман с замужней женщиной / женатым мужчиной, стараюсь не афишировать.',
  'Я нелегально продавал(а) самогон соседям — если узнают, будут проблемы.',
  'Я был(а) в ссоре с братом из-за наследства, но к угону это отношения не имеет.',
  'Я видел(а) странного человека у магазина, но не придал(а) значения.',
  'Я должен(на) крупную сумму денег — но не из-за этого.',
  'Я в тот вечер выпил(а) лишнего, поэтому плохо помню детали.',
  'У меня испортились отношения с начальством — боюсь, что меня уволят.',
];

// --- 6. Наблюдения, привязанные к ground truth ---
function buildFactObservations(gt) {
  return [
    { key: 'detail',   text: `Видел(а), как ${gt.notableDetail}.`,                       weight: 2 },
    { key: 'time',     text: `Слышал(а) шум двигателя ${gt.timeStart}.`,                 weight: 2 },
    { key: 'vehicle',  text: `У проехавшей машины ${gt.vehicleNote}.`,                   weight: 2 },
    { key: 'direction',text: `Машина поехала ${gt.direction}.`,                          weight: 2 },
    { key: 'count',    text: `Кажется, в машине было ${gt.perpetratorCount} человека.`,  weight: 1 },
  ];
}

// --- 7. Лист свидетеля ---
function buildWitnessSheet(w, gt, allInnocents) {
  const observations = [];
  const whatIHeard = [];

  // часть фактов — случайно
  const facts = buildFactObservations(gt);
  for (const f of facts) {
    if (Math.random() < 0.35) observations.push(f.text);
  }

  // слухи
  if (Math.random() < 0.4) {
    whatIHeard.push(pick([
      'Слышал(а), что ночью у базы кто-то глушил двигатель.',
      'Говорят, у Петровича в Алдино кто-то ночью стучался в дверь.',
      'Кто-то обмолвился, что видел УАЗ без фонаря на трассе.',
      'Соседка сказала, что около полуночи слышала мужские голоса у дороги.',
    ]));
  }

  // «теория» — субъективная версия
  const theory = pick([
    'Думаю, это кто-то из своих — слишком уверенно действовали.',
    'Похоже на молодёжь из соседнего села, у них там компания.',
    'Скорее всего, кто-то из работников базы, знал, где ключи.',
    'Не знаю, кто это был, но машина поехала уверенно, как будто по знакомой дороге.',
    'Мне кажется, это была случайная компания, просто воспользовались моментом.',
  ]);

  return {
    ...w,
    role: 'witness',
    testimony: {
      whereIWas: ALIBI_BY_LOCATION[w.defaultLocation](w),
      whatISaw: observations,
      whatIHeard,
      myTheory: theory,
      mySecret: pick(RED_HERRINGS),
      certainty: pick(['высокая', 'средняя', 'низкая']),
    },
  };
}

// --- 8. Лист преступника ---
function buildCulpritSheet(c, gt, sharedLie, otherCulprits, innocents) {
  const roleInCrime = pick(['водитель', 'взломщик', 'наблюдатель']);
  const witnessWhoCouldSee = pick(innocents);

  const whatIDidByRole = {
    водитель:       'Сел за руль, завёл двигатель ключом из вагончика, выехал с базы.',
    взломщик:       'Проник в бытовой вагончик, забрал ключ, открыл машину.',
    наблюдатель:    'Стоял на стрёме у ворот базы, следил, чтобы никто не появился.',
  };

  const weakPoints = [
    `${witnessWhoCouldSee.fio} (${witnessWhoCouldSee.roleInLife}) мог(ла) видеть тебя не там, где ты говоришь.`,
    'На твоей одежде остался запах бензина — если спросят, готовь объяснение.',
    'Ты слишком хорошо знаешь расположение базы и время смены охраны.',
  ];

  return {
    ...c,
    role: 'culprit',
    cover: {
      sharedLie: sharedLie.story,
      whereIWas: sharedLie.location,
      whatIDid: sharedLie.activity,
      personalDetail: pick([
        'Ты сидел ближе к выходу, чтобы «подышать воздухом».',
        'Ты дважды выходил «покурить» — это запомнит бармен/сосед.',
        'Ты был в компании, но не всё время рядом со всеми.',
        'Ты пришёл позже остальных, «задержался по делам».',
      ]),
    },
    truth: {
      roleInCrime,
      whatReallyHappened: whatIDidByRole[roleInCrime],
      whoElse: otherCulprits.map(o => o.fio),
      howYouGotThere: 'Ты знал(а) территорию базы и знал(а), где лежит ключ.',
    },
    weakPoints,
    whatISaw: [], // преступник не «видел» — он участник; любые детали — из легенды
  };
}

// --- 9. Лист следователя ---
function buildInvestigatorSheet(idx, gt) {
  return {
    id: `inv${idx}`,
    fio: `Следователь ${idx + 1}`,
    role: 'investigator',
    brief: CASE_BRIEF,
    knownFacts: {
      perpetratorCount: gt.perpetratorCount,
      note: `Установлено: в угоне участвовало несколько человек. Точное количество уточняется (предположительно — ${gt.perpetratorCount}).`,
    },
    hints: [
      'Обращайте внимание на противоречия в показаниях — но помните: свидетели могут путать детали.',
      'Сверяйте время и места, названные разными людьми.',
      'Проверяйте, кто и что мог знать о базе и ключах.',
      'У преступников одна общая легенда — ищите, где она не стыкуется с фактами.',
      'У каждого свидетеля есть тайна — не всякая тайна связана с угоном.',
    ],
  };
}

// --- 10. Распределение наблюдений по всем свидетелям ---
function distributeFacts(sheets, gt) {
  const facts = buildFactObservations(gt);

  for (const fact of facts) {
    const witnesses = sheets.filter(s => s.role === 'witness');
    const receivers = shuffle(witnesses).slice(0, 2 + Math.floor(Math.random() * 2));
    receivers.forEach(w => {
      if (!w.testimony.whatISaw.includes(fact.text)) {
        w.testimony.whatISaw.push(fact.text);
      }
    });
  }
}

// --- 11. Главная функция ---
export function generateGame(playerCount) {
  const { investigators, culprits, innocents } = assignCounts(playerCount);

  const selected = shuffle(WITNESS_POOL).slice(0, culprits + innocents);
  const culpritPool = shuffle(selected).slice(0, culprits);
  const innocentPool = selected.filter(w => !culpritPool.includes(w));

  const gt = generateGroundTruth(culprits);
  const sharedLie = pick(SHARED_LIES);

  const culpritSheets = culpritPool.map(c =>
    buildCulpritSheet(c, gt, sharedLie, culpritPool.filter(x => x !== c), innocentPool)
  );
  const innocentSheets = innocentPool.map(w => buildWitnessSheet(w, gt, innocentPool));

  distributeFacts([...culpritSheets, ...innocentSheets], gt);

  const investigatorSheets = Array.from({ length: investigators }, (_, i) =>
    buildInvestigatorSheet(i, gt)
  );

  const allSheets = shuffle([...investigatorSheets, ...culpritSheets, ...innocentSheets]);

  return {
    playerCount,
    players: allSheets.map((s, i) => ({ ...s, playerId: i + 1 })),
    groundTruth: gt,
    sharedLie,
  };
}
