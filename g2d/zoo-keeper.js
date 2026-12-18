// ============================================================
//  שומר גן החיות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  גן חיות קטן עם 6 מתחמים. השומר הולך בשביל: מאכיל, מנקה קקי ומשחק עם החיות.
//  מבקרים נכנסים, עוברים בין המתחמים, ושמחים כשהחיות שמחות. כל יום (שלב) יש יעד של
//  מבקרים מרוצים. בכסף בונים מתחמים לחיות חדשות שנפתחות עם הימים. הגן נשמר (g.save).
// ============================================================
(function () {
  'use strict';
  const DT = 1 / 60;
  const DAYS = 12;
  const DAYLEN = 100;                         // שניות ביום (9:00–17:00)
  const PX = [24, 282, 540], PW = 236, PH = 180, TOPY = 66, BOTY = 356;
  const PATHY = 300, LANE = [280, 318];
  const KEEPER_SP = 230;
  // סוגי חיות: מחיר, יום פתיחה, כוכבי משיכה, קצב רעב, צבע קרקע
  const AN = {
    rabbit:   { cost: 30,  day: 1, star: 1, hunger: 1 / 55, food: '🥕', n: 2, size: 0.8, ground: '#9fd479' },
    penguin:  { cost: 50,  day: 1, star: 2, hunger: 1 / 50, food: '🐟', n: 2, size: 0.85, ground: '#e4f2fb' },
    monkey:   { cost: 70,  day: 2, star: 2, hunger: 1 / 48, food: '🍌', n: 2, size: 0.9, ground: '#7cc46a' },
    giraffe:  { cost: 95,  day: 3, star: 3, hunger: 1 / 46, food: '🌿', n: 1, size: 1, ground: '#e8d58f' },
    lion:     { cost: 120, day: 5, star: 3, hunger: 1 / 44, food: '🍖', n: 1, size: 1, ground: '#e2c77e' },
    elephant: { cost: 150, day: 7, star: 4, hunger: 1 / 40, food: '🍉', n: 1, size: 1, ground: '#b9a27a' },
    panda:    { cost: 180, day: 9, star: 4, hunger: 1 / 42, food: '🎋', n: 1, size: 1, ground: '#8ccf7a' },
  };
  const ORDER = ['rabbit', 'penguin', 'monkey', 'giraffe', 'lion', 'elephant', 'panda'];
  const FEED = 2;                             // מחיר מנת אוכל
  const TICKET = 2;
  const TARGET = [0, 8, 10, 13, 16, 20, 22, 26, 29, 31, 33, 35, 37];
  const LOOKS = [['#ffdbc4', '#5a3825', '#ff8a3d'], ['#c68642', '#1b1b1b', '#7a5cff'], ['#f1c27d', '#e6c27a', '#2fbf8f'], ['#8d5524', '#2b1b10', '#ff5d8f'], ['#ffe0bd', '#b5541c', '#3fa0ff'], ['#e0ac69', '#3b2a1a', '#ffd23f']];

  const plotRect = i => ({ x: PX[i % 3], y: i < 3 ? TOPY : BOTY, w: PW, h: PH });
  const doorX = i => PX[i % 3] + PW / 2;
  const inR = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

  const TXT = {
    he: { title: 'שומר גן החיות', help: ['לחץ על בועה מעל מתחם: 🍖 האכלה, ⚽ משחק, ולחץ על קקי כדי לנקות', 'השומר הולך לשם בעצמו. חיות שבעות, נקיות ושמחות = מבקרים מרוצים', 'לחץ על מתחם ריק כדי לבנות בית לחיה חדשה (חיות חדשות נפתחות כל כמה ימים)', 'מקשים: ←→ הליכה, ↑↓ בחירת מתחם, רווח פעולה, Esc סגירת תפריט', 'לחץ על השלט של מתחם כדי לשדרג אותו (יותר מבקרים, חיות רגועות יותר)', 'הגע ליעד המבקרים המרוצים עד סוף היום!'], helpTouch: ['הקש על בועה מעל מתחם: 🍖 האכלה, ⚽ משחק, והקש על קקי כדי לנקות', 'השומר הולך לשם בעצמו. חיות שבעות, נקיות ושמחות = מבקרים מרוצים', 'הקש על מתחם ריק כדי לבנות בית לחיה חדשה', 'הקש על השלט של מתחם כדי לשדרג אותו (יותר מבקרים, חיות רגועות יותר)', 'הגע ליעד המבקרים המרוצים עד סוף היום!'],
      up: 'שדרג', rel: 'העבר לגן גדול', lvl: 'רמה {n}', maxed: 'רמה מקסימלית!', upgraded: 'המתחם שודרג!', bye: 'ה{a} עברו לגן חיות גדול 👋', day: 'יום', happy: 'מרוצים', money: 'כסף', clock: 'שעה', build: 'בנה מתחם', close: 'סגור', noMoney: 'אין מספיק כסף', newAnimal: 'ברוכים הבאים ל{a}!', fromDay: 'מיום {n}', closing: '17:00 — הגן נסגר!', dayDone: 'יום {n} הצליח!', dayFail: 'לא הגעת ליעד', result: '{n} מבקרים מרוצים מתוך {m} (יעד {t})', busy: 'השומר עסוק — עד 4 משימות', open: 'הגן פתוח! 🦒', star: 'משיכה', empty: 'מגרש ריק', jobsT: 'משימות:', noFood: 'אין כסף לאוכל!', unlock: 'חיה חדשה במחסן: {a}!',
      rabbit: 'ארנבים', penguin: 'פינגווינים', monkey: 'קופים', giraffe: 'ג׳ירפה', lion: 'אריה', elephant: 'פיל', panda: 'פנדה', a_rabbit: 'ארנבים', a_penguin: 'פינגווינים', a_monkey: 'קופים', a_giraffe: 'ג׳ירפה', a_lion: 'אריה', a_elephant: 'פיל', a_panda: 'פנדה' },
    en: { title: 'Zoo Keeper', help: ['Click a bubble above a pen: 🍖 feed, ⚽ play — and click poop to clean it', 'The keeper walks there. Fed, clean, happy animals = happy visitors', 'Click an empty plot to build a home for a new animal (new animals unlock every few days)', 'Keys: ←→ walk, ↑↓ pick a pen, Space act, Esc close menu', 'Click a pen’s sign to upgrade it (more visitors, calmer animals)', 'Reach the happy-visitor goal by closing time!'], helpTouch: ['Tap a bubble above a pen: 🍖 feed, ⚽ play — and tap poop to clean it', 'The keeper walks there. Fed, clean, happy animals = happy visitors', 'Tap an empty plot to build a home for a new animal', 'Tap a pen’s sign to upgrade it (more visitors, calmer animals)', 'Reach the happy-visitor goal by closing time!'],
      up: 'Upgrade', rel: 'Move to a big zoo', lvl: 'Level {n}', maxed: 'Max level!', upgraded: 'Pen upgraded!', bye: 'The {a} moved to a big zoo 👋', day: 'Day', happy: 'Happy', money: 'Money', clock: 'Time', build: 'Build a pen', close: 'Close', noMoney: 'Not enough money', newAnimal: 'Welcome, {a}!', fromDay: 'Day {n}', closing: '5 PM — the zoo is closing!', dayDone: 'Day {n} done!', dayFail: 'You missed the goal', result: '{n} happy visitors out of {m} (goal {t})', busy: 'The keeper is busy — 4 jobs max', open: 'The zoo is open! 🦒', star: 'Appeal', empty: 'Empty plot', jobsT: 'Jobs:', noFood: 'No money for food!', unlock: 'New animal available: {a}!',
      rabbit: 'Rabbits', penguin: 'Penguins', monkey: 'Monkeys', giraffe: 'Giraffe', lion: 'Lion', elephant: 'Elephant', panda: 'Panda', a_rabbit: 'rabbits', a_penguin: 'penguins', a_monkey: 'monkeys', a_giraffe: 'giraffe', a_lion: 'lion', a_elephant: 'elephant', a_panda: 'panda' },
    ar: { title: 'حارس حديقة الحيوان', help: ['انقر على الفقاعة فوق الحظيرة: 🍖 إطعام، ⚽ لعب، وانقر على الفضلات لتنظيفها', 'الحارس يذهب إلى هناك. حيوانات شبعانة ونظيفة وسعيدة = زوار سعداء', 'انقر على أرض فارغة لتبني بيتاً لحيوان جديد', 'المفاتيح: ←→ مشي، ↑↓ اختيار حظيرة، المسافة تنفيذ، Esc إغلاق', 'انقر على لافتة الحظيرة لتحسينها (زوار أكثر وحيوانات أهدأ)', 'حقق هدف الزوار السعداء قبل الإغلاق!'], helpTouch: ['المس الفقاعة فوق الحظيرة: 🍖 إطعام، ⚽ لعب، والمس الفضلات لتنظيفها', 'الحارس يذهب إلى هناك. حيوانات سعيدة = زوار سعداء', 'المس أرضاً فارغة لتبني بيتاً لحيوان جديد', 'المس لافتة الحظيرة لتحسينها (زوار أكثر وحيوانات أهدأ)', 'حقق هدف الزوار السعداء قبل الإغلاق!'],
      up: 'تحسين', rel: 'انقل لحديقة كبيرة', lvl: 'المستوى {n}', maxed: 'أعلى مستوى!', upgraded: 'تم تحسين الحظيرة!', bye: 'انتقل {a} إلى حديقة كبيرة 👋', day: 'اليوم', happy: 'سعداء', money: 'المال', clock: 'الساعة', build: 'ابنِ حظيرة', close: 'إغلاق', noMoney: 'المال لا يكفي', newAnimal: 'أهلاً بـ{a}!', fromDay: 'من اليوم {n}', closing: '5 مساءً — الحديقة تُغلق!', dayDone: 'نجح اليوم {n}!', dayFail: 'لم تصل إلى الهدف', result: '{n} زائر سعيد من {m} (الهدف {t})', busy: 'الحارس مشغول — 4 مهام كحد أقصى', open: 'الحديقة مفتوحة! 🦒', star: 'جاذبية', empty: 'أرض فارغة', jobsT: 'المهام:', noFood: 'لا يوجد مال للطعام!', unlock: 'حيوان جديد متاح: {a}!',
      rabbit: 'أرانب', penguin: 'بطاريق', monkey: 'قرود', giraffe: 'زرافة', lion: 'أسد', elephant: 'فيل', panda: 'باندا', a_rabbit: 'الأرانب', a_penguin: 'البطاريق', a_monkey: 'القرود', a_giraffe: 'الزرافة', a_lion: 'الأسد', a_elephant: 'الفيل', a_panda: 'الباندا' },
    es: { title: 'Cuidador del Zoo', help: ['Haz clic en la burbuja sobre un recinto: 🍖 comer, ⚽ jugar, y clic en la caca para limpiar', 'El cuidador va solo. Animales comidos, limpios y felices = visitantes felices', 'Clic en un terreno vacío para construir la casa de un animal nuevo', 'Teclas: ←→ caminar, ↑↓ elegir recinto, Espacio actuar, Esc cerrar', 'Haz clic en el cartel de un recinto para mejorarlo (más visitantes, animales más tranquilos)', '¡Alcanza la meta de visitantes felices antes del cierre!'], helpTouch: ['Toca la burbuja sobre un recinto: 🍖 comer, ⚽ jugar, y toca la caca para limpiar', 'El cuidador va solo. Animales felices = visitantes felices', 'Toca un terreno vacío para construir la casa de un animal nuevo', 'Toca el cartel de un recinto para mejorarlo (más visitantes, animales más tranquilos)', '¡Alcanza la meta antes del cierre!'],
      up: 'Mejorar', rel: 'Mudar a un zoo grande', lvl: 'Nivel {n}', maxed: '¡Nivel máximo!', upgraded: '¡Recinto mejorado!', bye: 'Los {a} se mudaron a un zoo grande 👋', day: 'Día', happy: 'Felices', money: 'Dinero', clock: 'Hora', build: 'Construir recinto', close: 'Cerrar', noMoney: 'No alcanza el dinero', newAnimal: '¡Bienvenidos, {a}!', fromDay: 'Día {n}', closing: '17:00: ¡el zoo cierra!', dayDone: '¡Día {n} logrado!', dayFail: 'No llegaste a la meta', result: '{n} visitantes felices de {m} (meta {t})', busy: 'El cuidador está ocupado: máx. 4 tareas', open: '¡El zoo está abierto! 🦒', star: 'Atractivo', empty: 'Terreno vacío', jobsT: 'Tareas:', noFood: '¡No hay dinero para comida!', unlock: 'Nuevo animal disponible: {a}!',
      rabbit: 'Conejos', penguin: 'Pingüinos', monkey: 'Monos', giraffe: 'Jirafa', lion: 'León', elephant: 'Elefante', panda: 'Panda', a_rabbit: 'conejos', a_penguin: 'pingüinos', a_monkey: 'monos', a_giraffe: 'jirafa', a_lion: 'león', a_elephant: 'elefante', a_panda: 'panda' },
    fr: { title: 'Gardien de Zoo', help: ['Clique sur la bulle au-dessus d’un enclos : 🍖 nourrir, ⚽ jouer, et clique sur le caca pour nettoyer', 'Le gardien y va tout seul. Animaux nourris, propres et contents = visiteurs contents', 'Clique sur un terrain vide pour construire la maison d’un nouvel animal', 'Touches : ←→ marcher, ↑↓ choisir l’enclos, Espace agir, Échap fermer', 'Clique sur le panneau d’un enclos pour l’améliorer (plus de visiteurs, animaux plus calmes)', 'Atteins l’objectif de visiteurs contents avant la fermeture !'], helpTouch: ['Touche la bulle au-dessus d’un enclos : 🍖 nourrir, ⚽ jouer, et touche le caca pour nettoyer', 'Le gardien y va tout seul. Animaux contents = visiteurs contents', 'Touche un terrain vide pour construire la maison d’un nouvel animal', 'Touche le panneau d’un enclos pour l’améliorer (plus de visiteurs, animaux plus calmes)', 'Atteins l’objectif avant la fermeture !'],
      up: 'Améliorer', rel: 'Envoyer dans un grand zoo', lvl: 'Niveau {n}', maxed: 'Niveau max !', upgraded: 'Enclos amélioré !', bye: 'Les {a} sont partis dans un grand zoo 👋', day: 'Jour', happy: 'Contents', money: 'Argent', clock: 'Heure', build: 'Construire un enclos', close: 'Fermer', noMoney: 'Pas assez d’argent', newAnimal: 'Bienvenue aux {a} !', fromDay: 'Jour {n}', closing: '17 h — le zoo ferme !', dayDone: 'Jour {n} réussi !', dayFail: 'Objectif manqué', result: '{n} visiteurs contents sur {m} (objectif {t})', busy: 'Le gardien est occupé — 4 tâches max', open: 'Le zoo est ouvert ! 🦒', star: 'Attrait', empty: 'Terrain vide', jobsT: 'Tâches :', noFood: 'Pas d’argent pour la nourriture !', unlock: 'Nouvel animal disponible : {a} !',
      rabbit: 'Lapins', penguin: 'Manchots', monkey: 'Singes', giraffe: 'Girafe', lion: 'Lion', elephant: 'Éléphant', panda: 'Panda', a_rabbit: 'lapins', a_penguin: 'manchots', a_monkey: 'singes', a_giraffe: 'girafe', a_lion: 'lion', a_elephant: 'éléphant', a_panda: 'panda' },
    pt: { title: 'Tratador do Zoo', help: ['Clique na bolha sobre um recinto: 🍖 alimentar, ⚽ brincar, e clique no cocô para limpar', 'O tratador vai sozinho. Animais alimentados, limpos e felizes = visitantes felizes', 'Clique num terreno vazio para construir a casa de um animal novo', 'Teclas: ←→ andar, ↑↓ escolher recinto, Espaço agir, Esc fechar', 'Clique na placa de um recinto para melhorá-lo (mais visitantes, animais mais calmos)', 'Bata a meta de visitantes felizes antes de fechar!'], helpTouch: ['Toque na bolha sobre um recinto: 🍖 alimentar, ⚽ brincar, e toque no cocô para limpar', 'O tratador vai sozinho. Animais felizes = visitantes felizes', 'Toque num terreno vazio para construir a casa de um animal novo', 'Toque na placa de um recinto para melhorá-lo (mais visitantes, animais mais calmos)', 'Bata a meta antes de fechar!'],
      up: 'Melhorar', rel: 'Mudar para um zoo grande', lvl: 'Nível {n}', maxed: 'Nível máximo!', upgraded: 'Recinto melhorado!', bye: 'Os {a} foram para um zoo grande 👋', day: 'Dia', happy: 'Felizes', money: 'Dinheiro', clock: 'Hora', build: 'Construir recinto', close: 'Fechar', noMoney: 'Dinheiro insuficiente', newAnimal: 'Bem-vindos, {a}!', fromDay: 'Dia {n}', closing: '17h — o zoo vai fechar!', dayDone: 'Dia {n} concluído!', dayFail: 'Você não bateu a meta', result: '{n} visitantes felizes de {m} (meta {t})', busy: 'O tratador está ocupado — máx. 4 tarefas', open: 'O zoo está aberto! 🦒', star: 'Atração', empty: 'Terreno vazio', jobsT: 'Tarefas:', noFood: 'Sem dinheiro para comida!', unlock: 'Novo animal disponível: {a}!',
      rabbit: 'Coelhos', penguin: 'Pinguins', monkey: 'Macacos', giraffe: 'Girafa', lion: 'Leão', elephant: 'Elefante', panda: 'Panda', a_rabbit: 'coelhos', a_penguin: 'pinguins', a_monkey: 'macacos', a_giraffe: 'girafa', a_lion: 'leão', a_elephant: 'elefante', a_panda: 'panda' },
    ru: { title: 'Смотритель зоопарка', help: ['Нажми на облачко над вольером: 🍖 покормить, ⚽ поиграть, а на какашку — убрать', 'Смотритель сам туда пойдёт. Сытые, чистые, весёлые звери = довольные посетители', 'Нажми на пустой участок, чтобы построить дом для нового зверя', 'Клавиши: ←→ идти, ↑↓ выбрать вольер, Пробел действие, Esc закрыть', 'Нажми на табличку вольера, чтобы улучшить его (больше посетителей, звери спокойнее)', 'Набери цель довольных посетителей до закрытия!'], helpTouch: ['Нажми на облачко над вольером: 🍖 покормить, ⚽ поиграть, а на какашку — убрать', 'Смотритель сам туда пойдёт. Весёлые звери = довольные посетители', 'Нажми на пустой участок, чтобы построить дом для нового зверя', 'Нажми на табличку вольера, чтобы улучшить его (больше посетителей, звери спокойнее)', 'Набери цель до закрытия!'],
      up: 'Улучшить', rel: 'В большой зоопарк', lvl: 'Уровень {n}', maxed: 'Максимальный уровень!', upgraded: 'Вольер улучшен!', bye: '{a} переехали в большой зоопарк 👋', day: 'День', happy: 'Довольны', money: 'Деньги', clock: 'Время', build: 'Построить вольер', close: 'Закрыть', noMoney: 'Не хватает денег', newAnimal: 'Добро пожаловать: {a}!', fromDay: 'С дня {n}', closing: '17:00 — зоопарк закрывается!', dayDone: 'День {n} удался!', dayFail: 'Цель не достигнута', result: 'Довольных: {n} из {m} (цель {t})', busy: 'Смотритель занят — не больше 4 дел', open: 'Зоопарк открыт! 🦒', star: 'Интерес', empty: 'Пустой участок', jobsT: 'Дела:', noFood: 'Нет денег на корм!', unlock: 'Новый зверь: {a}!',
      rabbit: 'Кролики', penguin: 'Пингвины', monkey: 'Обезьянки', giraffe: 'Жираф', lion: 'Лев', elephant: 'Слон', panda: 'Панда', a_rabbit: 'кролики', a_penguin: 'пингвины', a_monkey: 'обезьянки', a_giraffe: 'жираф', a_lion: 'лев', a_elephant: 'слон', a_panda: 'панда' },
    de: { title: 'Zoowärter', help: ['Klick auf die Blase über einem Gehege: 🍖 füttern, ⚽ spielen — und klick auf Kacka zum Saubermachen', 'Der Wärter geht selbst hin. Satte, saubere, fröhliche Tiere = zufriedene Besucher', 'Klick auf ein leeres Grundstück, um ein Zuhause für ein neues Tier zu bauen', 'Tasten: ←→ gehen, ↑↓ Gehege wählen, Leertaste handeln, Esc schließen', 'Klick auf das Schild eines Geheges, um es auszubauen (mehr Besucher, ruhigere Tiere)', 'Erreiche das Ziel an zufriedenen Besuchern bis Feierabend!'], helpTouch: ['Tippe auf die Blase über einem Gehege: 🍖 füttern, ⚽ spielen — und tippe auf Kacka zum Saubermachen', 'Der Wärter geht selbst hin. Fröhliche Tiere = zufriedene Besucher', 'Tippe auf ein leeres Grundstück, um ein Zuhause für ein neues Tier zu bauen', 'Tippe auf das Schild eines Geheges, um es auszubauen (mehr Besucher, ruhigere Tiere)', 'Erreiche das Ziel bis Feierabend!'],
      up: 'Ausbauen', rel: 'In einen großen Zoo', lvl: 'Stufe {n}', maxed: 'Höchste Stufe!', upgraded: 'Gehege ausgebaut!', bye: 'Die {a} sind in einen großen Zoo gezogen 👋', day: 'Tag', happy: 'Zufrieden', money: 'Geld', clock: 'Uhrzeit', build: 'Gehege bauen', close: 'Schließen', noMoney: 'Nicht genug Geld', newAnimal: 'Willkommen, {a}!', fromDay: 'Ab Tag {n}', closing: '17 Uhr — der Zoo schließt!', dayDone: 'Tag {n} geschafft!', dayFail: 'Ziel verfehlt', result: '{n} zufriedene Besucher von {m} (Ziel {t})', busy: 'Der Wärter ist beschäftigt — höchstens 4 Aufgaben', open: 'Der Zoo hat geöffnet! 🦒', star: 'Reiz', empty: 'Leeres Grundstück', jobsT: 'Aufgaben:', noFood: 'Kein Geld für Futter!', unlock: 'Neues Tier verfügbar: {a}!',
      rabbit: 'Hasen', penguin: 'Pinguine', monkey: 'Affen', giraffe: 'Giraffe', lion: 'Löwe', elephant: 'Elefant', panda: 'Panda', a_rabbit: 'Hasen', a_penguin: 'Pinguine', a_monkey: 'Affen', a_giraffe: 'Giraffe', a_lion: 'Löwe', a_elephant: 'Elefant', a_panda: 'Panda' },
  };

  // ---------- מצב ----------
  function loadProg(g) {
    const p = g.load('zoo', null);
    if (p && typeof p.money === 'number' && Array.isArray(p.plots) && p.plots.length === 6) return p;
    return { money: 60, plots: ['rabbit', null, null, null, null, null], lv: [1, 1, 1, 1, 1, 1] };
  }
  const saveProg = (g, S) => { if (!S.demo) g.save('zoo', { money: S.money, plots: S.plots.map(p => (p ? p.type : null)), lv: S.plots.map(p => (p ? p.lvl : 1)) }); };
  function makePlot(i, type, fresh, lvl) {
    if (!type) return null;
    const A = AN[type], r = plotRect(i), animals = [];
    for (let k = 0; k < A.n; k++) animals.push({ x: r.x + 60 + k * 90 + Math.random() * 30, y: r.y + 110 + Math.random() * 40, tx: 0, ty: 0, wait: Math.random() * 2, face: 1, hop: 0, ph: Math.random() * 6 });
    for (const a of animals) { a.tx = a.x; a.ty = a.y; }
    return { type, lvl: Math.max(1, Math.min(3, lvl || 1)), food: fresh ? 1 : 0.85, fun: fresh ? 1 : 0.8, poops: [], poopT: 8 + Math.random() * 8, animals, build: fresh ? 1.5 : 0, eat: 0, play: 0, happyT: 0 };
  }
  const mood = p => !p || p.build > 0 ? 0 : Math.max(0, Math.min(1, p.food * 0.45 + p.fun * 0.25 + (1 - Math.min(4, p.poops.length) / 4) * 0.3));
  const starOf = p => AN[p.type].star + p.lvl - 1;
  const stars = S => S.plots.reduce((s, p) => s + (p && p.build <= 0 ? starOf(p) : 0), 0);
  const upCost = p => AN[p.type].cost * p.lvl;
  const hourNow = S => 9 + 8 * Math.min(1, S.clock / DAYLEN);

  // ---------- משימות ----------
  function addJob(g, i, kind, pi) {
    const S = g.s, p = S.plots[i];
    if (!p || p.build > 0) return false;
    if (S.jobs.some(j => j.i === i && j.kind === kind)) return true;
    if (S.jobs.length >= 4) { g.msg(g.t('busy'), 900, '#ffcf8a'); g.sfx('error'); return false; }
    S.jobs.push({ i, kind });
    g.sfx('click');
    return true;
  }
  function urgent(p) {
    if (!p || p.build > 0) return null;
    const c = [];
    if (p.food < 0.7) c.push(['feed', p.food]);
    if (p.poops.length) c.push(['clean', 1 - p.poops.length * 0.22]);
    if (p.fun < 0.7) c.push(['play', p.fun + 0.05]);
    c.sort((a, b) => a[1] - b[1]);
    return c.length ? c[0][0] : null;
  }
  function doJob(g, j) {
    const S = g.s, p = S.plots[j.i];
    if (!p) return;
    const x = doorX(j.i), y = j.i < 3 ? TOPY + PH - 30 : BOTY + 40;
    if (j.kind === 'feed') {
      if (S.money < FEED) { g.msg(g.t('noFood'), 900, '#ffb3a8'); g.sfx('error'); return; }
      S.money -= FEED; S.spent += FEED; p.food = 1; p.eat = 3;
      g.sfx('pop'); g.float(x, y, AN[p.type].food, { size: 26 });
    } else if (j.kind === 'clean') {
      if (!p.poops.length) return;
      for (const q of p.poops) g.burst(q.x, q.y, { n: 6, color: ['#8b5a2b', '#fff'], speed: 2, life: 18 });
      p.poops = []; g.sfx('whoosh'); g.float(x, y, '✨', { size: 24 });
    } else if (j.kind === 'play') {
      p.fun = 1; p.play = 3; g.sfx('bounce'); g.float(x, y, '⚽', { size: 24 });
    }
    p.happyT = 1.5;
    S.score += 5;
    g.tone({ type: 'triangle', f: 660, f2: 990, dur: 0.12, vol: 0.06 });
  }

  // ---------- בנייה ----------
  function openBuild(g, i) {
    const S = g.s;
    if (S.plots[i]) return;
    S.menu = { i, sel: Math.max(0, ORDER.findIndex(a => AN[a].day <= S.day && AN[a].cost <= S.money)) };
    g.sfx('click');
  }
  function buy(g, type) {
    const S = g.s, m = S.menu;
    if (!m) return;
    const A = AN[type];
    if (A.day > S.day) { g.sfx('error'); return; }
    if (S.money < A.cost) { g.msg(g.t('noMoney'), 900, '#ffb3a8'); g.sfx('error'); return; }
    S.money -= A.cost; S.spent += A.cost;
    S.plots[m.i] = makePlot(m.i, type, true);
    S.menu = null;
    g.sfx('power'); g.shake(4, 200);
    const r = plotRect(m.i);
    g.burst(r.x + PW / 2, r.y + PH / 2, { n: 30, color: ['#ffe066', '#fff', '#9dffa8'], speed: 4, life: 40 });
    g.after(1500, () => { if (S.plots[m.i] && S.plots[m.i].type === type) { g.msg(g.t('newAnimal', { a: g.t('a_' + type) }), 1400, '#9dffa8'); g.sfx('win'); } });
    saveProg(g, S);
  }
  const MENU = { x: 140, y: 120, w: 520, h: 360 };
  const menuCard = k => ({ x: MENU.x + 20 + (k % 4) * 122, y: MENU.y + 64 + Math.floor(k / 4) * 132, w: 112, h: 122 });
  const MENU_X = { x: MENU.x + MENU.w - 44, y: MENU.y + 10, w: 34, h: 34 };
  const PEN = { x: 210, y: 150, w: 380, h: 300 };
  const PEN_X = { x: PEN.x + PEN.w - 44, y: PEN.y + 10, w: 34, h: 34 };
  const PEN_B = [{ x: PEN.x + 24, y: PEN.y + 214, w: 160, h: 64 }, { x: PEN.x + 196, y: PEN.y + 214, w: 160, h: 64 }];
  function openPen(g, i) { const S = g.s, p = S.plots[i]; if (!p || p.build > 0) return; S.pen = { i, sel: 0 }; g.sfx('click'); }
  function upgrade(g) {
    const S = g.s, i = S.pen && S.pen.i, p = S.plots[i];
    if (!p) return;
    if (p.lvl >= 3) { g.msg(g.t('maxed'), 900, '#ffe066'); g.sfx('error'); return; }
    const c = upCost(p);
    if (S.money < c) { g.msg(g.t('noMoney'), 900, '#ffb3a8'); g.sfx('error'); return; }
    S.money -= c; S.spent += c; p.lvl++; p.food = 1; p.fun = 1; p.happyT = 1.5;
    S.pen = null;
    const r = plotRect(i);
    g.burst(r.x + PW / 2, r.y + PH / 2, { n: 34, color: ['#ffe066', '#fff', '#ffb020'], speed: 4, life: 40 });
    g.msg(g.t('upgraded'), 1200, '#ffe066'); g.sfx('power'); saveProg(g, S);
  }
  function release(g) {
    const S = g.s, i = S.pen && S.pen.i, p = S.plots[i];
    if (!p) return;
    const back = Math.round(AN[p.type].cost * p.lvl / 2);
    S.money += back; S.plots[i] = null; S.pen = null;
    S.jobs = S.jobs.filter(j => j.i !== i);
    g.msg(g.t('bye', { a: g.t('a_' + p.type) }) + ' +' + back, 1500, '#9dffa8'); g.sfx('whoosh'); saveProg(g, S);
  }

  // ---------- ציור חיות ----------
  function drawAnimal(g, ctx, type, x, y, s, face, t, st) {
    // st: {hop, sad, eat}
    ctx.save(); ctx.translate(x, y - (st.hop || 0)); ctx.scale(face * s, s);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, (st.hop || 0) / s, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
    const leg = Math.sin(t * 10) * (st.walk ? 3 : 0);
    const eye = (ex, ey, r) => { ctx.fillStyle = '#1b1b22'; g.circle(ctx, ex, ey, r || 2.6); ctx.fill(); ctx.fillStyle = '#fff'; g.circle(ctx, ex + 0.8, ey - 0.9, (r || 2.6) * 0.35); ctx.fill(); };
    const smile = (mx, my, w) => { ctx.strokeStyle = '#1b1b22'; ctx.lineWidth = 1.6; ctx.beginPath(); if (st.sad) ctx.arc(mx, my + w * 0.9, w, Math.PI + 0.5, -0.5); else ctx.arc(mx, my, w, 0.3, Math.PI - 0.3); ctx.stroke(); };
    if (type === 'rabbit') {
      ctx.fillStyle = '#f2f2f5'; ctx.beginPath(); ctx.ellipse(-4, -14, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
      g.circle(ctx, -19, -16, 6); ctx.fill();
      ctx.fillStyle = '#f2f2f5'; g.circle(ctx, 10, -24, 10); ctx.fill();
      const ear = st.sad ? 0.9 : 0.15;
      for (const dx of [4, 10]) { ctx.save(); ctx.translate(dx, -32); ctx.rotate(-ear + dx * 0.02); ctx.fillStyle = '#f2f2f5'; ctx.beginPath(); ctx.ellipse(0, -10, 4, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffb3c7'; ctx.beginPath(); ctx.ellipse(0, -10, 2, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      eye(14, -26, 2.2); ctx.fillStyle = '#ff8fb1'; g.circle(ctx, 19.5, -22, 1.8); ctx.fill();
      ctx.fillStyle = '#e4e4ea'; ctx.fillRect(-14, -4 + leg * 0.3, 7, 5); ctx.fillRect(2, -4 - leg * 0.3, 7, 5);
    } else if (type === 'penguin') {
      ctx.fillStyle = '#ff9f1c'; ctx.fillRect(-8, -3 + leg * 0.4, 7, 4); ctx.fillRect(2, -3 - leg * 0.4, 7, 4);
      ctx.fillStyle = '#23283a'; ctx.beginPath(); ctx.ellipse(0, -22, 14, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(3, -19, 9, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#23283a'; ctx.save(); ctx.translate(-10, -24); ctx.rotate(0.3 + Math.sin(t * 6) * (st.hop ? 0.5 : 0.1)); ctx.beginPath(); ctx.ellipse(0, 6, 4, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      eye(6, -33, 2.2);
      ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.moveTo(10, -31); ctx.lineTo(18, -29); ctx.lineTo(10, -27); ctx.fill();
    } else if (type === 'monkey') {
      ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-12, -14); ctx.bezierCurveTo(-30, -14, -30, -40, -18, -38); ctx.stroke();
      ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.ellipse(-2, -18, 12, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-10, -8 + leg * 0.3, 6, 8); ctx.fillRect(2, -8 - leg * 0.3, 6, 8);
      const arm = st.hop ? -1.2 : 0.4;
      ctx.save(); ctx.translate(6, -24); ctx.rotate(arm); ctx.fillRect(-2, 0, 5, 16); ctx.restore();
      g.circle(ctx, 4, -38, 12); ctx.fill();
      ctx.fillStyle = '#e8c39a'; g.circle(ctx, -7, -40, 4.5); ctx.fill(); g.circle(ctx, 15, -40, 4.5); ctx.fill();
      ctx.beginPath(); ctx.ellipse(7, -35, 8, 7, 0, 0, Math.PI * 2); ctx.fill();
      eye(4, -40, 2); eye(10, -40, 2); smile(7, -34, 3.5);
    } else if (type === 'giraffe') {
      ctx.fillStyle = '#e9b949';
      for (const lx of [-14, -6, 8, 15]) ctx.fillRect(lx, -24 + (lx > 0 ? leg : -leg) * 0.3, 5, 24);
      ctx.beginPath(); ctx.ellipse(0, -30, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(14, -34); ctx.rotate(st.eat ? 0.5 : -0.2 + Math.sin(t * 1.5) * 0.05);
      ctx.fillRect(-5, -44, 10, 46);
      ctx.fillStyle = '#e9b949'; ctx.beginPath(); ctx.ellipse(6, -48, 12, 7, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-2, -62, 3, 9); ctx.fillRect(4, -62, 3, 9); g.circle(ctx, -0.5, -62, 2.4); ctx.fill(); g.circle(ctx, 5.5, -62, 2.4); ctx.fill();
      ctx.fillStyle = '#b5742a'; for (const [a, b] of [[0, -10], [-1, -28], [1, -38]]) { g.circle(ctx, a, b, 3); ctx.fill(); }
      ctx.save(); ctx.translate(6, -48); eye(2, -2, 2.2); ctx.restore();
      ctx.restore();
      ctx.fillStyle = '#b5742a'; for (const [a, b] of [[-12, -32], [-2, -27], [8, -33], [-6, -36], [14, -28]]) { g.circle(ctx, a, b, 3.4); ctx.fill(); }
    } else if (type === 'lion') {
      ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-20, -20); ctx.quadraticCurveTo(-34, -24, -32, -36); ctx.stroke();
      ctx.fillStyle = '#8a4a1a'; g.circle(ctx, -32, -37, 4); ctx.fill();
      ctx.fillStyle = '#e8b04e';
      for (const lx of [-16, -8, 6, 13]) ctx.fillRect(lx, -14 + (lx > 0 ? leg : -leg) * 0.3, 6, 14);
      ctx.beginPath(); ctx.ellipse(-2, -20, 22, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b8601e'; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.circle(ctx, 18 + Math.cos(a) * 12, -32 + Math.sin(a) * 12, 7); ctx.fill(); }
      ctx.fillStyle = '#e8b04e'; g.circle(ctx, 18, -32, 11); ctx.fill();
      eye(15, -35, 2.2); eye(22, -35, 2.2);
      ctx.fillStyle = '#6b3a1a'; g.circle(ctx, 19, -29, 2.5); ctx.fill(); smile(19, -27, 3);
    } else if (type === 'elephant') {
      ctx.fillStyle = '#9aa4b1';
      for (const lx of [-20, -8, 8, 18]) g.rr(ctx, lx - 1, -18 + (lx > 0 ? leg : -leg) * 0.2, 10, 18, 3), ctx.fill();
      ctx.beginPath(); ctx.ellipse(-2, -30, 28, 20, 0, 0, Math.PI * 2); ctx.fill();
      g.circle(ctx, 24, -36, 15); ctx.fill();
      ctx.strokeStyle = '#9aa4b1'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(34, -32);
      if (st.hop) ctx.quadraticCurveTo(48, -40, 46, -60); else ctx.quadraticCurveTo(44, -22, 40, -12);
      ctx.stroke(); ctx.lineCap = 'butt';
      ctx.fillStyle = '#87919e'; ctx.beginPath(); ctx.ellipse(14, -36, 9, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(32, -28); ctx.lineTo(38, -24); ctx.lineTo(31, -24); ctx.fill();
      eye(28, -40, 2.4);
      ctx.strokeStyle = '#6f7884'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-30, -28); ctx.lineTo(-36, -18); ctx.stroke();
    } else if (type === 'panda') {
      ctx.fillStyle = '#23232b';
      ctx.fillRect(-14, -12 + leg * 0.3, 9, 12); ctx.fillRect(4, -12 - leg * 0.3, 9, 12);
      ctx.fillStyle = '#f4f4f4'; ctx.beginPath(); ctx.ellipse(-2, -22, 20, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#23232b'; ctx.beginPath(); ctx.ellipse(4, -24, 7, 11, 0.3, 0, Math.PI * 2); ctx.fill();
      g.circle(ctx, 8, -46, 5); ctx.fill(); g.circle(ctx, 22, -46, 5); ctx.fill();
      ctx.fillStyle = '#f4f4f4'; g.circle(ctx, 15, -36, 13); ctx.fill();
      ctx.fillStyle = '#23232b'; ctx.beginPath(); ctx.ellipse(11, -37, 4, 5, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(20, -37, 4, 5, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; g.circle(ctx, 11.5, -37.5, 1.5); ctx.fill(); g.circle(ctx, 20.5, -37.5, 1.5); ctx.fill();
      ctx.fillStyle = '#23232b'; g.circle(ctx, 16, -31, 2); ctx.fill(); smile(16, -29, 2.6);
      if (st.eat) { ctx.fillStyle = '#5fae3f'; ctx.fillRect(22, -36, 4, 22); ctx.fillStyle = '#7fd05a'; ctx.beginPath(); ctx.ellipse(28, -36, 6, 3, -0.5, 0, Math.PI * 2); ctx.fill(); }
    }
    if (st.sad) { ctx.fillStyle = 'rgba(120,140,170,.85)'; ctx.save(); ctx.scale(face, 1); ctx.beginPath(); ctx.arc(0, -66, 9, 0, 7); ctx.arc(10, -70, 11, 0, 7); ctx.arc(20, -66, 8, 0, 7); ctx.fill(); ctx.restore(); }
    ctx.restore();
  }
  function drawHabitat(g, ctx, i, p, t) {
    const r = plotRect(i), top = i < 3;
    if (!p) {
      ctx.fillStyle = '#b6d98a'; g.rr(ctx, r.x, r.y, r.w, r.h, 16); ctx.fill();
      ctx.strokeStyle = 'rgba(90,120,50,.5)'; ctx.setLineDash([10, 8]); ctx.lineWidth = 3; g.rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 12); ctx.stroke(); ctx.setLineDash([]);
      return;
    }
    const A = AN[p.type];
    ctx.fillStyle = A.ground; g.rr(ctx, r.x, r.y, r.w, r.h, 16); ctx.fill();
    ctx.save(); g.rr(ctx, r.x, r.y, r.w, r.h, 16); ctx.clip();
    const T = p.type;
    if (T === 'penguin') {
      ctx.fillStyle = '#5bc0eb'; ctx.beginPath(); ctx.ellipse(r.x + 160, r.y + 70, 60, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 4; k++) ctx.fillRect(r.x + 125 + k * 18 + Math.sin(t * 2 + k) * 4, r.y + 64 + (k % 2) * 10, 10, 2);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + 60); ctx.lineTo(r.x + 50, r.y + 20); ctx.lineTo(r.x + 90, r.y + 60); ctx.fill();
    } else if (T === 'monkey' || T === 'panda') {
      for (const [a, b, s] of [[30, 40, 1], [200, 30, 0.8]]) { ctx.fillStyle = '#6b4226'; ctx.fillRect(r.x + a - 5, r.y + b, 10, 60); ctx.fillStyle = T === 'panda' ? '#4fa83a' : '#2f8a4a'; g.circle(ctx, r.x + a, r.y + b, 28 * s); ctx.fill(); }
      if (T === 'monkey') { ctx.strokeStyle = '#a0763a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(r.x + 30, r.y + 50); ctx.quadraticCurveTo(r.x + 115, r.y + 95, r.x + 200, r.y + 45); ctx.stroke(); }
      else { ctx.fillStyle = '#5fae3f'; for (let k = 0; k < 7; k++) ctx.fillRect(r.x + 90 + k * 9, r.y + 10 + (k % 3) * 6, 4, 60); }
    } else if (T === 'giraffe' || T === 'lion') {
      ctx.fillStyle = '#6b4226'; ctx.fillRect(r.x + 196, r.y + 30, 8, 50);
      ctx.fillStyle = '#5c9e3a'; ctx.beginPath(); ctx.ellipse(r.x + 200, r.y + 30, 34, 14, 0, 0, Math.PI * 2); ctx.fill();
      if (T === 'lion') { ctx.fillStyle = '#a89a8a'; ctx.beginPath(); ctx.ellipse(r.x + 50, r.y + 55, 40, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#bdb0a0'; ctx.beginPath(); ctx.ellipse(r.x + 44, r.y + 48, 26, 14, 0, 0, Math.PI * 2); ctx.fill(); }
    } else if (T === 'elephant') {
      ctx.fillStyle = '#7a6040'; ctx.beginPath(); ctx.ellipse(r.x + 70, r.y + 60, 52, 26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8d7250'; ctx.beginPath(); ctx.ellipse(r.x + 64, r.y + 56, 30, 12, 0, 0, Math.PI * 2); ctx.fill();
    } else if (T === 'rabbit') {
      ctx.fillStyle = '#7a5a3a'; ctx.beginPath(); ctx.ellipse(r.x + 190, r.y + 60, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.ellipse(r.x + 190, r.y + 64, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff8fb1'; for (const [a, b] of [[30, 40], [60, 30], [110, 50]]) { g.circle(ctx, r.x + a, r.y + b, 4); ctx.fill(); }
    }
    // שדרוג: פרחים ומזרקה
    if (p.lvl >= 2) { const fc = ['#ff6b9d', '#ffd23f', '#fff', '#a78bfa']; for (let k = 0; k < 9; k++) { ctx.fillStyle = fc[k % 4]; g.circle(ctx, r.x + 14 + k * 26, r.y + PH - 10 - (k % 2) * 4, 4); ctx.fill(); } }
    if (p.lvl >= 3) { ctx.fillStyle = '#a9b8c6'; ctx.beginPath(); ctx.ellipse(r.x + PW - 40, r.y + PH - 40, 22, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#6ec6ff'; ctx.beginPath(); ctx.ellipse(r.x + PW - 40, r.y + PH - 41, 16, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(160,220,255,.9)'; for (let k = 0; k < 3; k++) { g.circle(ctx, r.x + PW - 40 + (k - 1) * 6, r.y + PH - 52 - Math.abs(Math.sin(t * 4 + k)) * 12, 2.5); ctx.fill(); } }
    // קקי
    for (const q of p.poops) drawPoop(g, ctx, q.x, q.y, 1);
    // בנייה
    if (p.build > 0) {
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(r.x, r.y, r.w, r.h);
      g.text(ctx, '🔨', r.x + PW / 2 + Math.sin(t * 20) * 6, r.y + PH / 2, { size: 40 });
    } else {
      const sad = mood(p) < 0.42, walking = [];
      const list = p.animals.slice().sort((a, b) => a.y - b.y);
      for (const a of list) drawAnimal(g, ctx, T, a.x, a.y, AN[T].size, a.face, t + a.ph, { hop: a.hop, sad, eat: p.eat > 0, walk: Math.hypot(a.tx - a.x, a.ty - a.y) > 2 });
      if (p.play > 0) { ctx.fillStyle = '#fff'; const bx = r.x + PW / 2 + Math.sin(t * 4) * 50, by = r.y + 110 - Math.abs(Math.sin(t * 8)) * 30; g.circle(ctx, bx, by, 8); ctx.fill(); ctx.fillStyle = '#ff5a5a'; g.circle(ctx, bx, by, 4); ctx.fill(); }
      void walking;
    }
    ctx.restore();
    // גדר
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 5; g.rr(ctx, r.x, r.y, r.w, r.h, 16); ctx.stroke();
    ctx.strokeStyle = '#c08a4a'; ctx.lineWidth = 2; g.rr(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 12); ctx.stroke();
    // שער לכיוון השביל
    const gy = top ? r.y + r.h : r.y;
    ctx.fillStyle = A.ground; ctx.fillRect(r.x + PW / 2 - 22, gy - 4, 44, 8);
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(r.x + PW / 2 - 26, gy - 8, 6, 16); ctx.fillRect(r.x + PW / 2 + 20, gy - 8, 6, 16);
  }
  function drawPoop(g, ctx, x, y, s) {
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath(); ctx.ellipse(x, y, 9 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y - 4 * s, 6.5 * s, 3.5 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 1, y - 7.5 * s, 3.5 * s, 2.6 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; g.circle(ctx, x - 2 * s, y - 5 * s, 1.4 * s); ctx.fill();
  }
  function signRect(i) { const r = plotRect(i); return { x: r.x + 8, y: r.y + 8, w: 108, h: 26 }; }
  function bubbleOf(i, k) { const r = plotRect(i); return { x: r.x + r.w - 40 - k * 40, y: r.y + 8, w: 34, h: 34 }; }
  function needsOf(p) { const n = []; if (!p || p.build > 0) return n; if (p.food < 0.55) n.push('feed'); if (p.fun < 0.5) n.push('play'); return n; }
  function drawPlotUI(g, ctx, S, i, t) {
    const p = S.plots[i], r = plotRect(i), hov = S.hover;
    if (!p) {
      const h = hov && hov.k === 'plot' && hov.i === i;
      ctx.fillStyle = h ? '#ffffff' : 'rgba(255,255,255,.75)'; g.rr(ctx, r.x + PW / 2 - 70, r.y + PH / 2 - 28, 140, 56, 16); ctx.fill();
      g.text(ctx, '＋ ' + g.t('build'), r.x + PW / 2, r.y + PH / 2, { size: 16, color: '#3a6a2a', maxW: 130 });
      return;
    }
    if (p.build > 0) return;
    const sg = signRect(i), m = mood(p);
    ctx.fillStyle = 'rgba(255,255,255,.88)'; g.rr(ctx, sg.x, sg.y, sg.w, sg.h, 10); ctx.fill();
    g.text(ctx, g.t(p.type), sg.x + 46, sg.y + 13, { size: 13, color: '#3a2a1a', maxW: 76 });
    g.text(ctx, m > 0.7 ? '😊' : m > 0.42 ? '😐' : '😢', sg.x + 96, sg.y + 13, { size: 16 });
    if (p.lvl > 1) g.text(ctx, '⭐'.repeat(p.lvl - 1), sg.x + sg.w + 4 + (p.lvl - 1) * 7, sg.y + 13, { size: 12 });
    if (hov && hov.k === 'sign' && hov.i === i) { ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 2.5; g.rr(ctx, sg.x, sg.y, sg.w, sg.h, 10); ctx.stroke(); }
    // פסי צרכים
    const bars = [[p.food, '#ff9f43'], [1 - Math.min(4, p.poops.length) / 4, '#54a0ff'], [p.fun, '#ff6b9d']];
    bars.forEach(([v, c], k) => { ctx.fillStyle = 'rgba(0,0,0,.2)'; g.rr(ctx, sg.x, sg.y + 30 + k * 7, sg.w, 5, 2); ctx.fill(); ctx.fillStyle = c; g.rr(ctx, sg.x, sg.y + 30 + k * 7, sg.w * Math.max(0, v), 5, 2); ctx.fill(); });
    const needs = needsOf(p);
    needs.forEach((n, k) => {
      const b = bubbleOf(i, k), queued = S.jobs.some(j => j.i === i && j.kind === n), bob = queued ? 0 : Math.sin(t * 5 + i) * 3;
      const h = hov && hov.k === 'need' && hov.i === i && hov.n === n;
      ctx.fillStyle = queued ? 'rgba(200,255,200,.95)' : h ? '#fffbe0' : '#fff'; g.rr(ctx, b.x, b.y + bob, b.w, b.h, 12); ctx.fill();
      ctx.strokeStyle = queued ? '#4cd964' : n === 'feed' && p.food < 0.3 ? '#ff4d4d' : '#ffb020'; ctx.lineWidth = 2.5; ctx.stroke();
      g.text(ctx, n === 'feed' ? AN[p.type].food : '⚽', b.x + b.w / 2, b.y + b.h / 2 + bob, { size: 19 });
    });
    if (S.jobs.some(j => j.i === i && j.kind === 'clean')) for (const q of p.poops) { ctx.strokeStyle = '#4cd964'; ctx.lineWidth = 2; g.circle(ctx, q.x, q.y - 3, 13); ctx.stroke(); }
    if (p.happyT > 0) g.text(ctx, '❤', r.x + PW / 2, r.y + 40 - (1.5 - p.happyT) * 20, { size: 22, alpha: Math.min(1, p.happyT) });
  }

  // ---------- אנשים ----------
  function drawPerson(g, ctx, x, y, look, t, walk, keeper, item) {
    const [skin, hair, shirt] = look;
    const sw = walk ? Math.sin(t * 12) * 4 : 0;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = keeper ? '#5a6a3a' : '#34495e'; ctx.fillRect(x - 7, y - 16 + sw * 0.3, 6, 16); ctx.fillRect(x + 1, y - 16 - sw * 0.3, 6, 16);
    ctx.fillStyle = keeper ? '#7a8a4a' : shirt; g.rr(ctx, x - 10, y - 38, 20, 24, 7); ctx.fill();
    ctx.fillStyle = skin; g.circle(ctx, x, y - 46, 10); ctx.fill();
    ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(x, y - 48, 10.5, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    if (keeper) { ctx.fillStyle = '#c8a050'; ctx.beginPath(); ctx.ellipse(x, y - 54, 16, 5, 0, 0, Math.PI * 2); ctx.fill(); g.rr(ctx, x - 9, y - 64, 18, 11, 5); ctx.fill(); ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x - 9, y - 57, 18, 3); }
    ctx.fillStyle = '#1b1b22'; g.circle(ctx, x - 3.5, y - 46, 1.6); ctx.fill(); g.circle(ctx, x + 3.5, y - 46, 1.6); ctx.fill();
    if (item) g.text(ctx, item, x + 14, y - 30, { size: 16 });
  }

  // ---------- בוט ----------
  function botStep(g) {
    const S = g.s;
    if ((S.botT -= DT) > 0) return;
    S.botT = 0.45 + Math.random() * 0.35;
    if (S.menu) {
      const opts = ORDER.filter(a => AN[a].day <= S.day && AN[a].cost <= S.money);
      const have = new Set(S.plots.filter(Boolean).map(p => p.type));
      const pick = opts.filter(a => !have.has(a)).pop() || opts.pop();
      if (pick) buy(g, pick); else S.menu = null;
      return;
    }
    if (S.pen) { if (S.pen.act === 'rel') release(g); else upgrade(g); S.pen = null; return; }
    // בנייה כשיש כסף פנוי
    const empty = S.plots.findIndex(p => !p);
    if (empty < 0 && S.clock < DAYLEN * 0.6) {
      const have = new Set(S.plots.map(p => p.type));
      const nu = ORDER.filter(a => AN[a].day <= S.day && !have.has(a) && S.money >= AN[a].cost + 60);
      if (nu.length && S.plots.every(p => p.build <= 0)) { let lo = 0; S.plots.forEach((p, i) => { if (starOf(p) < starOf(S.plots[lo])) lo = i; }); openPen(g, lo); if (S.pen) S.pen.act = 'rel'; return; }
      let best = -1; S.plots.forEach((p, i) => { if (p.build <= 0 && p.lvl < 3 && S.money >= upCost(p) + 40 && (best < 0 || upCost(p) < upCost(S.plots[best]))) best = i; });
      if (best >= 0) { openPen(g, best); if (S.pen) S.pen.act = 'up'; return; }
    }
    if (empty >= 0 && S.clock < DAYLEN * 0.6) {
      const have = new Set(S.plots.filter(Boolean).map(p => p.type));
      const want = ORDER.filter(a => AN[a].day <= S.day && !have.has(a) && S.money >= AN[a].cost + 12);
      if (want.length) { openBuild(g, empty); return; }
    }
    if (S.jobs.length >= 2) return;
    let best = null, bv = 9;
    S.plots.forEach((p, i) => {
      if (!p || p.build > 0) return;
      const opts = [['feed', p.food < 0.5 ? p.food : 9], ['clean', p.poops.length >= 2 ? 0.7 - p.poops.length * 0.15 : 9], ['play', p.fun < 0.45 ? p.fun + 0.1 : 9]];
      for (const [k, v] of opts) if (v < bv && !S.jobs.some(j => j.i === i && j.kind === k)) { bv = v; best = [i, k]; }
    });
    if (best) addJob(g, best[0], best[1]);
  }

  // ---------- קלט ----------
  function hitTest(S, p) {
    if (S.pen) {
      if (inR(p, PEN_X) || !inR(p, PEN)) return { k: 'pclose' };
      if (inR(p, PEN_B[0])) return { k: 'pup' };
      if (inR(p, PEN_B[1])) return { k: 'prel' };
      return null;
    }
    if (S.menu) {
      if (inR(p, MENU_X)) return { k: 'mclose' };
      for (let k = 0; k < ORDER.length; k++) if (inR(p, menuCard(k))) return { k: 'mcard', a: ORDER[k], idx: k };
      if (!inR(p, MENU)) return { k: 'mclose' };
      return null;
    }
    for (let i = 0; i < 6; i++) {
      const pl = S.plots[i];
      if (!pl) { if (inR(p, plotRect(i))) return { k: 'plot', i }; continue; }
      if (pl.build <= 0 && inR(p, signRect(i))) return { k: 'sign', i };
      const ns = needsOf(pl);
      for (let k = 0; k < ns.length; k++) { const b = bubbleOf(i, k); if (inR(p, { x: b.x - 4, y: b.y - 4, w: b.w + 8, h: b.h + 8 })) return { k: 'need', i, n: ns[k] }; }
      for (const q of pl.poops) if (Math.hypot(q.x - p.x, q.y - 4 - p.y) < 20) return { k: 'poop', i };
      if (inR(p, plotRect(i))) return { k: 'pen', i };
    }
    if (p.y > TOPY + PH && p.y < BOTY) return { k: 'path', x: p.x };
    return null;
  }
  function doHit(g, h) {
    const S = g.s;
    if (!h) return;
    if (h.k === 'pclose') { S.pen = null; g.sfx('click'); }
    else if (h.k === 'pup') upgrade(g);
    else if (h.k === 'prel') release(g);
    else if (h.k === 'sign') openPen(g, h.i);
    else if (h.k === 'mclose') { S.menu = null; g.sfx('click'); }
    else if (h.k === 'mcard') { S.menu.sel = h.idx; buy(g, h.a); }
    else if (h.k === 'plot') openBuild(g, h.i);
    else if (h.k === 'need') addJob(g, h.i, h.n);
    else if (h.k === 'poop') addJob(g, h.i, 'clean');
    else if (h.k === 'pen') { const u = urgent(S.plots[h.i]); if (u) addJob(g, h.i, u); else { S.plots[h.i].animals.forEach(a => (a.hop = 8)); g.sfx('pop', { p: 1.4 }); } }
    else if (h.k === 'path') { S.jobs = []; S.walkTo = Math.max(30, Math.min(770, h.x)); }
  }

  GK.register('zoo-keeper', {
    w: 800, h: 600, bg: '#7cc46a', accent: '#ffb020',
    levels: DAYS,
    text: TXT,

    init(g) {
      const prog = loadProg(g), demo = !!g.demo, day = demo ? 9 : g.level;
      let plots = prog.plots.slice();
      if (demo) plots = ['rabbit', 'giraffe', 'penguin', 'monkey', null, 'elephant'];
      const S = g.s = { day, demo, money: demo ? 120 : prog.money, plots: plots.map((tp, i) => makePlot(i, tp && AN[tp] ? tp : null, false, (prog.lv || [])[i])), pen: null,
        clock: 0, jobs: [], keeper: { x: 60, y: PATHY, face: 1, act: 0, job: null, sel: 0 }, walkTo: null, visitors: [], spawnT: 1, happy: 0, total: 0, spent: 0, score: 0,
        menu: null, hover: null, t: 0, ended: false, botT: 0.6, endT: 0 };
      if (demo) {
        S.plots[0].food = 0.3; S.plots[3].fun = 0.3; S.plots[1].poops = [{ x: PX[1] + 80, y: TOPY + 150 }];
        for (let k = 0; k < 7; k++) S.visitors.push({ x: 60 + k * 105, y: LANE[k % 2], look: LOOKS[k % LOOKS.length], h: 0.6, stop: 0, seen: {}, t: k, done: false });
        S.keeper.x = 400;
      }
      if (!demo) {
        const nu = ORDER.filter(a => AN[a].day === day);
        if (nu.length && day > 1) g.after(900, () => g.msg(g.t('unlock', { a: g.t(nu[0]) }), 1800, '#ffe066'));
        else g.after(500, () => g.msg(g.t('open'), 1200, '#fff'));
      }
    },

    idle(g) { if (g.s) g.s.t += DT; },

    step(g) {
      const S = g.s, K = S.keeper;
      S.t += DT;
      S.hover = !g.touch && g.ptr.over ? hitTest(S, g.ptr) : null;
      g.canvas.style.cursor = S.hover && S.hover.k !== 'path' ? 'pointer' : 'default';
      if (S.ended) {
        if ((S.endT -= DT) <= 0 && g.state === 'play' && !S.done) {
          S.done = true;
          const tg = TARGET[S.day], text = g.t('result', { n: S.happy, m: S.total, t: tg });
          if (S.happy >= tg) g.completeLevel(S.happy >= tg * 1.4 ? 3 : S.happy >= tg * 1.2 ? 2 : 1, { title: g.t('dayDone', { n: S.day }), text });
          else g.end({ result: 'lose', score: null, title: g.t('dayFail'), text });
        }
        hud(g, S); return;
      }
      if (S.pen) {
        if (g.hit('Escape')) S.pen = null;
        else {
          const ax = g.axisHit();
          if (ax.x) S.pen.sel = 1 - S.pen.sel;
          if (g.hit('Space') || g.hit('Enter')) { if (S.pen.sel === 0) upgrade(g); else release(g); }
        }
      }
      // תפריט בנייה
      else if (S.menu) {
        const avail = ORDER.map((a, k) => k);
        if (g.hit('Escape')) S.menu = null;
        else {
          const ax = g.axisHit();
          if (ax.x) S.menu.sel = (S.menu.sel + (ax.x > 0 ? 1 : -1) + avail.length) % avail.length;
          if (ax.y) S.menu.sel = (S.menu.sel + (ax.y > 0 ? 4 : -4) + avail.length * 4) % avail.length;
          if (g.hit('Space') || g.hit('Enter')) buy(g, ORDER[S.menu.sel]);
        }
      }
      S.clock += DT;
      if (S.clock >= DAYLEN) {
        S.ended = true; S.endT = 1.6; S.menu = null; S.pen = null; S.jobs = [];
        S.money += 0; saveProg(g, S);
        g.msg(g.t('closing'), 1500, '#ffe066'); g.sfx('score');
        hud(g, S); return;
      }
      // שומר: מקשים
      if (!S.menu && !S.pen) {
        const ax = g.axis();
        if (ax.x) { S.jobs = []; K.job = null; S.walkTo = null; K.x = Math.max(30, Math.min(770, K.x + ax.x * KEEPER_SP * DT)); K.face = ax.x > 0 ? 1 : -1; K.walking = true; }
        if (g.hit('ArrowUp') || g.hit('KeyW')) K.sel = 0;
        if (g.hit('ArrowDown') || g.hit('KeyS')) K.sel = 1;
        if (g.hit('KeyU')) openPen(g, Math.max(0, Math.min(2, Math.floor((K.x - 12) / 258))) + K.sel * 3);
        if (g.hit('Space') || g.hit('Enter')) {
          const col = Math.max(0, Math.min(2, Math.floor((K.x - 12) / 258))), i = col + K.sel * 3, p = S.plots[i];
          if (!p) openBuild(g, i);
          else { const u = urgent(p); if (u) addJob(g, i, u); else openPen(g, i); }
        }
      }
      // שומר: משימות
      K.walking = K.walking && g.axis().x !== 0;
      if (K.act > 0) {
        K.act -= DT;
        if (K.act <= 0 && K.job) { doJob(g, K.job); S.jobs.shift(); K.job = null; }
      } else if (S.jobs.length) {
        const j = S.jobs[0];
        if (!S.plots[j.i]) S.jobs.shift();
        else {
          const tx = doorX(j.i), dx = tx - K.x;
          if (Math.abs(dx) < 4) { K.x = tx; K.job = j; K.act = j.kind === 'clean' ? 1.1 : 0.9; K.face = j.i < 3 ? 1 : -1; }
          else { K.x += Math.sign(dx) * Math.min(Math.abs(dx), KEEPER_SP * DT); K.face = Math.sign(dx); K.walking = true; }
        }
      } else if (S.walkTo != null) {
        const dx = S.walkTo - K.x;
        if (Math.abs(dx) < 4) S.walkTo = null; else { K.x += Math.sign(dx) * Math.min(Math.abs(dx), KEEPER_SP * DT); K.face = Math.sign(dx); K.walking = true; }
      }
      K.y = PATHY + (K.act > 0 ? (K.job && K.job.i < 3 ? -26 : 26) : 0);
      // חיות
      const hourF = 0.8 + 0.035 * S.day;
      S.plots.forEach((p, i) => {
        if (!p) return;
        if (p.build > 0) { p.build -= DT; return; }
        const A = AN[p.type], r = plotRect(i);
        const calm = 1 - 0.2 * (p.lvl - 1);
        p.food = Math.max(0, p.food - A.hunger * hourF * calm * DT);
        p.fun = Math.max(0, p.fun - DT / 62 * hourF * calm);
        if (p.eat > 0) p.eat -= DT;
        if (p.play > 0) p.play -= DT;
        if (p.happyT > 0) p.happyT -= DT;
        if ((p.poopT -= DT) <= 0) {
          p.poopT = (16 + Math.random() * 10) / hourF;
          if (p.poops.length < 5) { const a = p.animals[Math.floor(Math.random() * p.animals.length)]; p.poops.push({ x: Math.max(r.x + 20, Math.min(r.x + PW - 20, a.x - a.face * 22)), y: Math.max(r.y + 60, Math.min(r.y + PH - 14, a.y)) }); }
        }
        const m = mood(p);
        for (const a of p.animals) {
          if (a.hop > 0) a.hop = Math.max(0, a.hop - DT * 30);
          const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy), sp = (m < 0.42 ? 18 : 34) * DT;
          if (d > 2) { a.x += dx / d * Math.min(d, sp); a.y += dy / d * Math.min(d, sp); if (Math.abs(dx) > 1) a.face = dx > 0 ? 1 : -1; }
          else if ((a.wait -= DT) <= 0) { a.wait = 1 + Math.random() * 3; a.tx = r.x + 40 + Math.random() * (PW - 80); a.ty = r.y + 80 + Math.random() * (PH - 92); if (m > 0.75 && Math.random() < 0.4) a.hop = 10; }
          if (p.play > 0 && Math.random() < 0.03) a.hop = 12;
        }
      });
      // מבקרים
      const st = stars(S);
      if ((S.spawnT -= DT) <= 0 && S.clock < DAYLEN - 14) {
        const rate = Math.min(0.7, 0.1 + 0.035 * st);
        S.spawnT = (0.6 + Math.random() * 0.8) / rate;
        if (st > 0) { S.visitors.push({ x: -10, y: LANE[Math.random() < 0.5 ? 0 : 1], look: LOOKS[Math.floor(Math.random() * LOOKS.length)], h: 0.5, stop: 0, seen: {}, t: Math.random() * 5, done: false }); S.money += TICKET; S.total++; g.tone({ type: 'sine', f: 1180, dur: 0.06, vol: 0.04 }); }
      }
      for (const v of S.visitors) {
        v.t += DT;
        if (v.stop > 0) { v.stop -= DT; continue; }
        v.x += 46 * DT;
        for (let i = 0; i < 6; i++) {
          const p = S.plots[i], dx = Math.abs(v.x - doorX(i));
          if (dx < 3 && !v.seen[i] && p && p.build <= 0) {
            v.seen[i] = 1; v.stop = Math.max(v.stop, 1.3);
            const m = mood(p);
            v.h = Math.max(0, Math.min(1, v.h + (m - 0.55) * 0.5 + starOf(p) * 0.03));
            v.face = m > 0.6 ? 1 : m < 0.42 ? -1 : 0; v.faceT = 1.6;
          }
        }
        // מבקר עובר לצד השני של השביל באמצע
        if (!v.crossed && v.x > 400) { v.crossed = true; v.ty = v.y === LANE[0] ? LANE[1] : LANE[0]; }
        if (v.ty != null) { v.y += Math.sign(v.ty - v.y) * Math.min(Math.abs(v.ty - v.y), 40 * DT); }
        if (v.faceT > 0) v.faceT -= DT;
        if (v.x > 815 && !v.done) {
          v.done = true;
          if (v.h >= 0.58) { S.happy++; const tip = 1 + Math.round(v.h * 2); S.money += tip; S.score += 10 + tip; g.float(770, v.y - 40, '😊 +' + tip, { color: '#9dffa8', size: 20 }); g.sfx('coin', { p: 1.2 }); }
          else g.float(770, v.y - 40, '😕', { size: 20 });
        }
      }
      S.visitors = S.visitors.filter(v => !v.done);
      hud(g, S);
    },

    bot(g) { botStep(g); },

    onPointer(g, type, p) {
      if (type !== 'down' || g.s.ended) return;
      doHit(g, hitTest(g.s, p));
    },

    draw(g, ctx) {
      const S = g.s, t = S.t, K = S.keeper;
      drawWorld(g, ctx, S, t);
      for (let i = 0; i < 6; i++) drawPlotUI(g, ctx, S, i, t);
      // אנשים לפי עומק
      const people = S.visitors.map(v => ({ y: v.y, f: () => { drawPerson(g, ctx, v.x, v.y, v.look, v.t, v.stop <= 0, false, null); if (v.faceT > 0 && v.face) g.text(ctx, v.face > 0 ? '😍' : '😕', v.x, v.y - 70, { size: 16 }); } }));
      const carry = K.job ? (K.job.kind === 'feed' ? AN[S.plots[K.job.i] ? S.plots[K.job.i].type : 'rabbit'].food : K.job.kind === 'clean' ? '🧹' : '⚽') : S.jobs.length ? (S.jobs[0].kind === 'feed' && S.plots[S.jobs[0].i] ? AN[S.plots[S.jobs[0].i].type].food : S.jobs[0].kind === 'clean' ? '🧹' : '⚽') : null;
      people.push({ y: K.y, f: () => drawPerson(g, ctx, K.x, K.y, ['#f1c27d', '#3b2a1a'], t, K.walking || K.act > 0, true, carry) });
      people.sort((a, b) => a.y - b.y).forEach(o => o.f());
      if (K.act > 0) { ctx.fillStyle = 'rgba(0,0,0,.3)'; g.rr(ctx, K.x - 20, K.y - 84, 40, 6, 3); ctx.fill(); ctx.fillStyle = '#4cd964'; g.rr(ctx, K.x - 20, K.y - 84, 40 * (1 - K.act / 1.1), 6, 3); ctx.fill(); }
      // בחירת מתחם במקלדת
      if (!g.touch && !S.menu && !S.pen) {
        const col = Math.max(0, Math.min(2, Math.floor((K.x - 12) / 258))), r = plotRect(col + K.sel * 3);
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); g.rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 18); ctx.stroke(); ctx.setLineDash([]);
      }
      drawJobs(g, ctx, S);
      if (S.menu) drawMenu(g, ctx, S);
      if (S.pen) drawPen(g, ctx, S);
    },

    cover(ctx, w, h, k) {
      const S = { t: 1, day: 9, money: 0, plots: [], jobs: [{ i: 1, kind: 'feed' }], keeper: { x: 400, y: PATHY - 26, sel: 0 }, visitors: [], hover: null, menu: null };
      ['lion', 'giraffe', 'penguin', 'monkey', 'elephant', 'panda'].forEach((tp, i) => { S.plots[i] = makePlot(i, tp, false); });
      const fix = [[[90, 150], [150, 150]], [[118, 150]], [[70, 150], [140, 160]], [[80, 140], [160, 150]], [[118, 140]], [[118, 150]]];
      S.plots.forEach((p, i) => { const r = plotRect(i); p.animals.forEach((a, j) => { const f = fix[i][j] || fix[i][0]; a.x = r.x + f[0]; a.y = r.y + f[1]; a.face = j % 2 ? -1 : 1; a.hop = 0; }); p.food = 0.9; p.fun = 0.9; });
      S.plots[0].animals[0].face = 1;
      ctx.save(); ctx.scale(w / 800, h / 556); ctx.translate(0, -44);
      drawWorld(k, ctx, S, 1);
      const vs = [[180, LANE[0], 0], [250, LANE[1], 1], [560, LANE[0], 2], [640, LANE[1], 4], [700, LANE[0], 5]];
      for (const [x, y, l] of vs) drawPerson(k, ctx, x, y, LOOKS[l], 0, false, false, null);
      drawPerson(k, ctx, 410, PATHY - 6, ['#f1c27d', '#3b2a1a'], 0, false, true, '🍌');
      ctx.restore();
    },
  });

  function drawWorld(g, ctx, S, t) {
    ctx.fillStyle = '#7cc46a'; ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = 'rgba(255,255,255,.07)'; for (let k = 0; k < 90; k++) ctx.fillRect((k * 151) % 800, (k * 97) % 600, 4, 2);
    // שביל
    ctx.fillStyle = '#e8d2a6'; ctx.fillRect(0, TOPY + PH + 10, 800, BOTY - TOPY - PH - 20);
    ctx.fillStyle = 'rgba(160,120,70,.18)'; for (let x = 0; x < 800; x += 34) { ctx.beginPath(); ctx.ellipse(x + 14, PATHY + ((x / 34) % 2 ? 18 : -14), 10, 4, 0, 0, Math.PI * 2); ctx.fill(); }
    // שער כניסה ויציאה
    for (const [x, c] of [[0, '#ff7a59'], [786, '#59a5ff']]) { ctx.fillStyle = c; ctx.fillRect(x, TOPY + PH + 4, 14, 14); ctx.fillRect(x, BOTY - 18, 14, 14); }
    for (let i = 0; i < 6; i++) drawHabitat(g, ctx, i, S.plots[i], t);
    // פרחים ושיחים בתחתית
    ctx.fillStyle = '#5aa84a'; for (let x = 10; x < 800; x += 46) { g.circle(ctx, x, 566, 16); ctx.fill(); }
    const fc = ['#ff6b9d', '#ffd23f', '#fff', '#a78bfa'];
    for (let k = 0; k < 18; k++) { ctx.fillStyle = fc[k % 4]; g.circle(ctx, 20 + k * 45, 560 + (k % 3) * 8, 4); ctx.fill(); }
  }
  function drawJobs(g, ctx, S) {
    if (!S.jobs.length) return;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; g.rr(ctx, 10, 552, 50 + S.jobs.length * 40, 40, 12); ctx.fill();
    g.text(ctx, '📋', 32, 572, { size: 18 });
    S.jobs.forEach((j, k) => {
      const p = S.plots[j.i], ic = j.kind === 'feed' && p ? AN[p.type].food : j.kind === 'clean' ? '🧹' : '⚽';
      ctx.fillStyle = k === 0 ? '#fff6cf' : 'rgba(255,255,255,.8)'; g.rr(ctx, 54 + k * 40, 556, 34, 32, 8); ctx.fill();
      g.text(ctx, ic, 71 + k * 40, 572, { size: 17 });
    });
  }
  function drawMenu(g, ctx, S) {
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; g.rr(ctx, MENU.x + 4, MENU.y + 6, MENU.w, MENU.h, 22); ctx.fill();
    ctx.fillStyle = '#fff8ec'; g.rr(ctx, MENU.x, MENU.y, MENU.w, MENU.h, 22); ctx.fill();
    g.text(ctx, g.t('build') + ' · 💰' + S.money, MENU.x + MENU.w / 2, MENU.y + 32, { size: 22, color: '#5a3a1a', maxW: MENU.w - 100 });
    ctx.fillStyle = S.hover && S.hover.k === 'mclose' ? '#ffd6d6' : '#f2e4d0'; g.rr(ctx, MENU_X.x, MENU_X.y, MENU_X.w, MENU_X.h, 10); ctx.fill();
    g.text(ctx, '✕', MENU_X.x + 17, MENU_X.y + 17, { size: 18, color: '#7a4a2a' });
    ORDER.forEach((a, k) => {
      const r = menuCard(k), A = AN[a], lock = A.day > S.day, poor = S.money < A.cost, sel = S.menu.sel === k, hov = S.hover && S.hover.k === 'mcard' && S.hover.a === a;
      ctx.fillStyle = lock ? '#e2dcd2' : hov ? '#fffdf5' : '#ffffff'; g.rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill();
      if (sel && !g.touch) { ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 3; ctx.stroke(); }
      if (lock) { g.text(ctx, '🔒', r.x + r.w / 2, r.y + 44, { size: 26, alpha: 0.6 }); g.text(ctx, g.t('fromDay', { n: A.day }), r.x + r.w / 2, r.y + 90, { size: 13, color: '#8a7a6a', maxW: r.w - 8 }); return; }
      ctx.fillStyle = A.ground; g.rr(ctx, r.x + 8, r.y + 8, r.w - 16, 62, 10); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.rect(r.x + 8, r.y + 8, r.w - 16, 62); ctx.clip();
      drawAnimal(g, ctx, a, r.x + r.w / 2 - (a === 'elephant' ? 8 : 0), r.y + 66, a === 'giraffe' ? 0.75 : a === 'elephant' ? 0.85 : 1, 1, S.t, { hop: 0 });
      ctx.restore();
      g.text(ctx, g.t(a), r.x + r.w / 2, r.y + 84, { size: 14, color: '#3a2a1a', maxW: r.w - 8 });
      g.text(ctx, '💰' + A.cost + '  ' + '⭐'.repeat(A.star), r.x + r.w / 2, r.y + 106, { size: 12, color: poor ? '#c0392b' : '#2f8f4a', maxW: r.w - 6 });
    });
  }
  function drawPen(g, ctx, S) {
    const p = S.plots[S.pen.i];
    if (!p) { S.pen = null; return; }
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; g.rr(ctx, PEN.x + 4, PEN.y + 6, PEN.w, PEN.h, 22); ctx.fill();
    ctx.fillStyle = '#fff8ec'; g.rr(ctx, PEN.x, PEN.y, PEN.w, PEN.h, 22); ctx.fill();
    g.text(ctx, g.t(p.type) + ' · ' + g.t('lvl', { n: p.lvl }), PEN.x + PEN.w / 2, PEN.y + 32, { size: 22, color: '#5a3a1a', maxW: PEN.w - 100 });
    ctx.fillStyle = S.hover && S.hover.k === 'pclose' ? '#ffd6d6' : '#f2e4d0'; g.rr(ctx, PEN_X.x, PEN_X.y, PEN_X.w, PEN_X.h, 10); ctx.fill();
    g.text(ctx, '✕', PEN_X.x + 17, PEN_X.y + 17, { size: 18, color: '#7a4a2a' });
    ctx.fillStyle = AN[p.type].ground; g.rr(ctx, PEN.x + 90, PEN.y + 60, 200, 110, 16); ctx.fill();
    drawAnimal(g, ctx, p.type, PEN.x + PEN.w / 2, PEN.y + 158, p.type === 'giraffe' ? 1.1 : 1.4, 1, S.t, { hop: Math.abs(Math.sin(S.t * 4)) * 6 });
    g.text(ctx, '⭐'.repeat(starOf(p)), PEN.x + PEN.w / 2, PEN.y + 190, { size: 16 });
    const max = p.lvl >= 3, c = upCost(p), back = Math.round(AN[p.type].cost * p.lvl / 2);
    PEN_B.forEach((b, k) => {
      const hov = S.hover && S.hover.k === (k ? 'prel' : 'pup'), sel = S.pen.sel === k && !g.touch;
      const col = k ? '#8fb3d9' : max ? '#cfc6b8' : S.money >= c ? '#ffb020' : '#e8c890';
      ctx.fillStyle = hov ? g.shade(col, 0.12) : col; g.rr(ctx, b.x, b.y, b.w, b.h, 14); ctx.fill();
      if (sel) { ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 3; ctx.stroke(); }
      g.text(ctx, k ? '🚚 ' + g.t('rel') : '⬆ ' + g.t('up'), b.x + b.w / 2, b.y + 22, { size: 15, color: '#3a2a1a', maxW: b.w - 12 });
      g.text(ctx, k ? '+💰' + back : max ? g.t('maxed') : '💰' + c + ' → ⭐+1', b.x + b.w / 2, b.y + 46, { size: 14, color: k ? '#1f4f7a' : S.money >= c || max ? '#5a3a1a' : '#c0392b', maxW: b.w - 12 });
    });
  }
  function hud(g, S) {
    const h = hourNow(S), hh = Math.floor(h), mm = Math.floor((h - hh) * 6) * 10, tg = TARGET[S.day];
    g.hud([[g.t('day'), S.day + '/' + DAYS, '#ffb020'], [g.t('happy'), S.happy + '/' + tg, S.happy >= tg ? '#4cd964' : '#fff'], ['💰', S.money, '#ffd166'], [g.t('clock'), hh + ':' + String(mm).padStart(2, '0')]]);
    g.score = S.score;
  }
})();
