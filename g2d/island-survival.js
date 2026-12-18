// ============================================================
//  אי המזל — משחק 2D של URotation (המנוע: g2d/kit.js)
//  נתקעת על אי קטן עם תוכי חבר. אוספים עצים, קוקוסים, עלים, חבלי ליאנה ואבנים, דגים בחכה,
//  בונים מחסה ומדורה, ושומרים על מדי הרעב והאנרגיה ביום, בלילה ובסופות.
//  המטרה: לבנות רפסודה בשלושה שלבים (שלד, חבלים, מפרש) ולהפליג הביתה.
// ============================================================
(function () {
  'use strict';
  const U = GK.U;
  const DT = 1 / 60;
  const DAYLEN = 80, DAYPART = 55;
  const CX = 400, CY = 300, RX = 330, RY = 222;
  const REACH = 48;
  const NEED = { shelter: { wood: 8, leaf: 6 }, fire: { wood: 4, stone: 4 } };
  const RAFT = [{ wood: 14 }, { vine: 8, wood: 2 }, { leaf: 8, wood: 4 }];
  const ITEMS = ['wood', 'leaf', 'vine', 'stone', 'coco', 'fish'];
  const ICOL = { wood: '#a0683a', leaf: '#4fc35a', vine: '#2f8a4a', stone: '#9aa3ad', coco: '#8a5a2a', fish: '#7fb8e8' };
  const DIFF = [
    { hun: 0.7, en: 0.75, storm: 1.6, bite: 0.95, regrow: 45 },
    { hun: 0.9, en: 1.0, storm: 1.0, bite: 0.75, regrow: 60 },
    { hun: 1.12, en: 1.2, storm: 0.75, bite: 0.58, regrow: 75 },
  ];

  const TXT = {
    he: {
      title: 'אי המזל',
      help: ['חצים או WASD ללכת, רווח לעבוד (לחטוב, לקטוף, לדוג, לבנות)', 'Q — לאכול. דג אוכלים רק ליד מדורה דולקת', 'בנה מחסה ומדורה, ובלילה ישן במחסה. בסופה — רוץ למחסה!', 'בנה רפסודה בחוף: שלד, חבלים ומפרש — והפלג הביתה'],
      helpTouch: ['הקש על מקום כדי ללכת, ועל עץ, דקל, סלע או אתר בנייה כדי לעבוד', 'כפתור האוכל למטה. דג אוכלים רק ליד מדורה דולקת', 'בנה מחסה ומדורה, ובלילה ישן במחסה. בסופה — רוץ למחסה!', 'בנה רפסודה בחוף: שלד, חבלים ומפרש — והפלג הביתה'],
      hunger: 'רעב', energy: 'אנרגיה', day: 'יום', dayN: 'יום {n}', night: 'לילה',
      wood: 'עצים', leaf: 'עלים', vine: 'חבלים', stone: 'אבנים', coco: 'קוקוסים', fish: 'דגים',
      tree: 'עץ', palm: 'דקל', vineB: 'ליאנה', rock: 'סלעים', spot: 'מקום דיג', shelter: 'מחסה', fire: 'מדורה', raft: 'רפסודה',
      need: 'צריך: {x}', built: 'נבנה: {x}!', addWood: 'הוספת עץ למדורה', noWood: 'אין עצים', empty: 'ריק — יגדל שוב', eat: 'אכול', nothing: 'אין מה לאכול', cookFirst: 'צריך מדורה דולקת כדי לבשל דג', full: 'אתה שבע',
      cast: 'מחכה לדג…', bite: 'עכשיו!', caught: 'תפסת דג!', away: 'הדג ברח…', tooSoon: 'מוקדם מדי!',
      sleep: 'ישן עד הבוקר…', nap: 'מנוחה קצרה', stormSoon: 'סופה מתקרבת! לך למחסה', storm: 'סופה!', fireOut: 'המדורה כבתה', morning: 'בוקר טוב! יום {n}',
      raft1: 'שלד', raft2: 'חבלים', raft3: 'מפרש', sail: 'הפלג הביתה!', sailed: 'הפלגת הביתה!', escapedIn: 'ברחת מהאי ביום {n}', fainted: 'התעלפת מעייפות', faintTxt: 'התוכי קרא לדולפינים והם החזירו אותך לחוף. נסה שוב!', hungry: 'אתה רעב!', tired: 'אתה עייף!',
    },
    en: {
      title: 'Lucky Island',
      help: ['Arrows or WASD to walk, Space to work (chop, pick, fish, build)', 'Q — eat. Fish can only be eaten next to a burning fire', 'Build a shelter and a fire, and sleep in the shelter at night. Storm? Run to the shelter!', 'Build a raft on the beach: frame, ropes and sail — then sail home'],
      helpTouch: ['Tap a spot to walk, and tap a tree, palm, rock or building site to work', 'The food button is at the bottom. Fish can only be eaten next to a burning fire', 'Build a shelter and a fire, and sleep in the shelter at night. Storm? Run to the shelter!', 'Build a raft on the beach: frame, ropes and sail — then sail home'],
      hunger: 'Food', energy: 'Energy', day: 'Day', dayN: 'Day {n}', night: 'Night',
      wood: 'Wood', leaf: 'Leaves', vine: 'Ropes', stone: 'Stones', coco: 'Coconuts', fish: 'Fish',
      tree: 'Tree', palm: 'Palm', vineB: 'Vines', rock: 'Rocks', spot: 'Fishing spot', shelter: 'Shelter', fire: 'Campfire', raft: 'Raft',
      need: 'Need: {x}', built: '{x} built!', addWood: 'Wood added to the fire', noWood: 'No wood', empty: 'Empty — it will grow back', eat: 'Eat', nothing: 'Nothing to eat', cookFirst: 'You need a burning fire to cook fish', full: "You're full",
      cast: 'Waiting for a fish…', bite: 'Now!', caught: 'You caught a fish!', away: 'The fish got away…', tooSoon: 'Too soon!',
      sleep: 'Sleeping until morning…', nap: 'A short rest', stormSoon: 'A storm is coming! Go to the shelter', storm: 'Storm!', fireOut: 'The fire went out', morning: 'Good morning! Day {n}',
      raft1: 'Frame', raft2: 'Ropes', raft3: 'Sail', sail: 'Sail home!', sailed: 'You sailed home!', escapedIn: 'You left the island on day {n}', fainted: 'You fainted from tiredness', faintTxt: 'The parrot called the dolphins and they carried you back to the beach. Try again!', hungry: "You're hungry!", tired: "You're tired!",
    },
    ar: {
      title: 'جزيرة الحظ',
      help: ['الأسهم أو WASD للمشي، المسافة للعمل (قطع، قطف، صيد، بناء)', 'Q — للأكل. السمك يؤكل فقط قرب نار مشتعلة', 'ابنِ ملجأً وناراً ونَم في الملجأ ليلاً. عاصفة؟ اركض إلى الملجأ!', 'ابنِ طوفاً على الشاطئ: هيكل وحبال وشراع — ثم أبحر إلى البيت'],
      helpTouch: ['المس مكاناً لتمشي، والمس شجرة أو نخلة أو صخرة أو موقع بناء لتعمل', 'زر الأكل في الأسفل. السمك يؤكل فقط قرب نار مشتعلة', 'ابنِ ملجأً وناراً ونَم في الملجأ ليلاً. عاصفة؟ اركض إلى الملجأ!', 'ابنِ طوفاً على الشاطئ: هيكل وحبال وشراع — ثم أبحر إلى البيت'],
      hunger: 'الطعام', energy: 'الطاقة', day: 'اليوم', dayN: 'اليوم {n}', night: 'ليل',
      wood: 'خشب', leaf: 'أوراق', vine: 'حبال', stone: 'حجارة', coco: 'جوز هند', fish: 'سمك',
      tree: 'شجرة', palm: 'نخلة', vineB: 'نبات متسلق', rock: 'صخور', spot: 'مكان الصيد', shelter: 'ملجأ', fire: 'نار المخيم', raft: 'طوف',
      need: 'تحتاج: {x}', built: 'تم بناء {x}!', addWood: 'أضفت خشباً إلى النار', noWood: 'لا يوجد خشب', empty: 'فارغ — سينمو من جديد', eat: 'كُل', nothing: 'لا يوجد طعام', cookFirst: 'تحتاج ناراً مشتعلة لطهي السمك', full: 'أنت شبعان',
      cast: 'بانتظار سمكة…', bite: 'الآن!', caught: 'اصطدت سمكة!', away: 'هربت السمكة…', tooSoon: 'مبكر جداً!',
      sleep: 'نائم حتى الصباح…', nap: 'استراحة قصيرة', stormSoon: 'عاصفة قادمة! اذهب إلى الملجأ', storm: 'عاصفة!', fireOut: 'انطفأت النار', morning: 'صباح الخير! اليوم {n}',
      raft1: 'الهيكل', raft2: 'الحبال', raft3: 'الشراع', sail: 'أبحر إلى البيت!', sailed: 'أبحرت إلى البيت!', escapedIn: 'غادرت الجزيرة في اليوم {n}', fainted: 'أُغمي عليك من التعب', faintTxt: 'نادى الببغاء الدلافين فأعادتك إلى الشاطئ. حاول مجدداً!', hungry: 'أنت جائع!', tired: 'أنت متعب!',
    },
    es: {
      title: 'Isla Suerte',
      help: ['Flechas o WASD para caminar, Espacio para trabajar (talar, recoger, pescar, construir)', 'Q: comer. El pescado solo se come junto a un fuego encendido', 'Construye un refugio y un fuego, y duerme en el refugio de noche. ¿Tormenta? ¡Corre al refugio!', 'Construye una balsa en la playa: armazón, cuerdas y vela, y navega a casa'],
      helpTouch: ['Toca un lugar para caminar, y un árbol, palmera, roca u obra para trabajar', 'El botón de comida está abajo. El pescado solo se come junto a un fuego encendido', 'Construye un refugio y un fuego, y duerme en el refugio de noche. ¿Tormenta? ¡Corre al refugio!', 'Construye una balsa en la playa: armazón, cuerdas y vela, y navega a casa'],
      hunger: 'Comida', energy: 'Energía', day: 'Día', dayN: 'Día {n}', night: 'Noche',
      wood: 'Madera', leaf: 'Hojas', vine: 'Cuerdas', stone: 'Piedras', coco: 'Cocos', fish: 'Peces',
      tree: 'Árbol', palm: 'Palmera', vineB: 'Lianas', rock: 'Rocas', spot: 'Lugar de pesca', shelter: 'Refugio', fire: 'Fogata', raft: 'Balsa',
      need: 'Necesitas: {x}', built: '¡{x} construido!', addWood: 'Madera al fuego', noWood: 'No hay madera', empty: 'Vacío: volverá a crecer', eat: 'Comer', nothing: 'No hay comida', cookFirst: 'Necesitas un fuego encendido para cocinar pescado', full: 'Estás lleno',
      cast: 'Esperando un pez…', bite: '¡Ahora!', caught: '¡Pescaste un pez!', away: 'El pez se escapó…', tooSoon: '¡Demasiado pronto!',
      sleep: 'Durmiendo hasta la mañana…', nap: 'Un descanso', stormSoon: '¡Viene una tormenta! Ve al refugio', storm: '¡Tormenta!', fireOut: 'El fuego se apagó', morning: '¡Buenos días! Día {n}',
      raft1: 'Armazón', raft2: 'Cuerdas', raft3: 'Vela', sail: '¡Navegar a casa!', sailed: '¡Navegaste a casa!', escapedIn: 'Saliste de la isla el día {n}', fainted: 'Te desmayaste de cansancio', faintTxt: 'El loro llamó a los delfines y te llevaron a la playa. ¡Inténtalo otra vez!', hungry: '¡Tienes hambre!', tired: '¡Estás cansado!',
    },
    fr: {
      title: 'L’Île de la Chance',
      help: ['Flèches ou WASD pour marcher, Espace pour travailler (couper, cueillir, pêcher, bâtir)', 'Q — manger. Le poisson se mange seulement près d’un feu allumé', 'Construis un abri et un feu, et dors dans l’abri la nuit. Tempête ? Cours à l’abri !', 'Construis un radeau sur la plage : cadre, cordes et voile — puis rentre chez toi'],
      helpTouch: ['Touche un endroit pour marcher, et un arbre, palmier, rocher ou chantier pour travailler', 'Le bouton manger est en bas. Le poisson se mange seulement près d’un feu allumé', 'Construis un abri et un feu, et dors dans l’abri la nuit. Tempête ? Cours à l’abri !', 'Construis un radeau sur la plage : cadre, cordes et voile — puis rentre chez toi'],
      hunger: 'Faim', energy: 'Énergie', day: 'Jour', dayN: 'Jour {n}', night: 'Nuit',
      wood: 'Bois', leaf: 'Feuilles', vine: 'Cordes', stone: 'Pierres', coco: 'Noix de coco', fish: 'Poissons',
      tree: 'Arbre', palm: 'Palmier', vineB: 'Lianes', rock: 'Rochers', spot: 'Coin de pêche', shelter: 'Abri', fire: 'Feu de camp', raft: 'Radeau',
      need: 'Il faut : {x}', built: '{x} construit !', addWood: 'Bois ajouté au feu', noWood: 'Pas de bois', empty: 'Vide — ça repoussera', eat: 'Manger', nothing: 'Rien à manger', cookFirst: 'Il faut un feu allumé pour cuire le poisson', full: 'Tu n’as plus faim',
      cast: 'On attend un poisson…', bite: 'Maintenant !', caught: 'Tu as pêché un poisson !', away: 'Le poisson s’est échappé…', tooSoon: 'Trop tôt !',
      sleep: 'Dodo jusqu’au matin…', nap: 'Petite pause', stormSoon: 'Une tempête arrive ! Va à l’abri', storm: 'Tempête !', fireOut: 'Le feu s’est éteint', morning: 'Bonjour ! Jour {n}',
      raft1: 'Cadre', raft2: 'Cordes', raft3: 'Voile', sail: 'Rentrer à la maison !', sailed: 'Tu es rentré chez toi !', escapedIn: 'Tu as quitté l’île le jour {n}', fainted: 'Tu t’es évanoui de fatigue', faintTxt: 'Le perroquet a appelé les dauphins qui t’ont ramené à la plage. Réessaie !', hungry: 'Tu as faim !', tired: 'Tu es fatigué !',
    },
    pt: {
      title: 'Ilha da Sorte',
      help: ['Setas ou WASD para andar, Espaço para trabalhar (cortar, colher, pescar, construir)', 'Q — comer. Peixe só se come perto de uma fogueira acesa', 'Construa um abrigo e uma fogueira, e durma no abrigo à noite. Tempestade? Corra para o abrigo!', 'Construa uma jangada na praia: estrutura, cordas e vela — e navegue para casa'],
      helpTouch: ['Toque num lugar para andar, e numa árvore, palmeira, pedra ou obra para trabalhar', 'O botão de comer fica embaixo. Peixe só se come perto de uma fogueira acesa', 'Construa um abrigo e uma fogueira, e durma no abrigo à noite. Tempestade? Corra para o abrigo!', 'Construa uma jangada na praia: estrutura, cordas e vela — e navegue para casa'],
      hunger: 'Comida', energy: 'Energia', day: 'Dia', dayN: 'Dia {n}', night: 'Noite',
      wood: 'Madeira', leaf: 'Folhas', vine: 'Cordas', stone: 'Pedras', coco: 'Cocos', fish: 'Peixes',
      tree: 'Árvore', palm: 'Palmeira', vineB: 'Cipós', rock: 'Pedras', spot: 'Lugar de pesca', shelter: 'Abrigo', fire: 'Fogueira', raft: 'Jangada',
      need: 'Precisa: {x}', built: '{x} construído!', addWood: 'Madeira na fogueira', noWood: 'Sem madeira', empty: 'Vazio — vai crescer de novo', eat: 'Comer', nothing: 'Nada para comer', cookFirst: 'Precisa de fogueira acesa para assar peixe', full: 'Você está cheio',
      cast: 'Esperando um peixe…', bite: 'Agora!', caught: 'Você pescou um peixe!', away: 'O peixe fugiu…', tooSoon: 'Cedo demais!',
      sleep: 'Dormindo até de manhã…', nap: 'Um descanso', stormSoon: 'Vem uma tempestade! Vá para o abrigo', storm: 'Tempestade!', fireOut: 'A fogueira apagou', morning: 'Bom dia! Dia {n}',
      raft1: 'Estrutura', raft2: 'Cordas', raft3: 'Vela', sail: 'Navegar para casa!', sailed: 'Você navegou para casa!', escapedIn: 'Você saiu da ilha no dia {n}', fainted: 'Você desmaiou de cansaço', faintTxt: 'O papagaio chamou os golfinhos e eles te levaram à praia. Tente de novo!', hungry: 'Você está com fome!', tired: 'Você está cansado!',
    },
    ru: {
      title: 'Остров Удачи',
      help: ['Стрелки или WASD — идти, Пробел — работать (рубить, собирать, рыбачить, строить)', 'Q — поесть. Рыбу можно есть только у горящего костра', 'Построй шалаш и костёр и спи ночью в шалаше. Буря? Беги в шалаш!', 'Построй плот на пляже: каркас, верёвки и парус — и плыви домой'],
      helpTouch: ['Коснись места, чтобы идти, и дерева, пальмы, камня или стройки, чтобы работать', 'Кнопка еды внизу. Рыбу можно есть только у горящего костра', 'Построй шалаш и костёр и спи ночью в шалаше. Буря? Беги в шалаш!', 'Построй плот на пляже: каркас, верёвки и парус — и плыви домой'],
      hunger: 'Сытость', energy: 'Силы', day: 'День', dayN: 'День {n}', night: 'Ночь',
      wood: 'Дерево', leaf: 'Листья', vine: 'Верёвки', stone: 'Камни', coco: 'Кокосы', fish: 'Рыба',
      tree: 'Дерево', palm: 'Пальма', vineB: 'Лианы', rock: 'Камни', spot: 'Место для рыбалки', shelter: 'Шалаш', fire: 'Костёр', raft: 'Плот',
      need: 'Нужно: {x}', built: 'Построено: {x}!', addWood: 'Дрова в костре', noWood: 'Нет дров', empty: 'Пусто — вырастет снова', eat: 'Есть', nothing: 'Нечего есть', cookFirst: 'Чтобы пожарить рыбу, нужен горящий костёр', full: 'Ты сыт',
      cast: 'Ждём рыбу…', bite: 'Сейчас!', caught: 'Ты поймал рыбу!', away: 'Рыба уплыла…', tooSoon: 'Слишком рано!',
      sleep: 'Спим до утра…', nap: 'Короткий отдых', stormSoon: 'Надвигается буря! Иди в шалаш', storm: 'Буря!', fireOut: 'Костёр погас', morning: 'Доброе утро! День {n}',
      raft1: 'Каркас', raft2: 'Верёвки', raft3: 'Парус', sail: 'Плыть домой!', sailed: 'Ты уплыл домой!', escapedIn: 'Ты покинул остров на {n}-й день', fainted: 'Ты упал от усталости', faintTxt: 'Попугай позвал дельфинов, и они вынесли тебя на пляж. Попробуй ещё!', hungry: 'Ты голоден!', tired: 'Ты устал!',
    },
    de: {
      title: 'Glücksinsel',
      help: ['Pfeile oder WASD zum Laufen, Leertaste zum Arbeiten (hacken, pflücken, angeln, bauen)', 'Q — essen. Fisch isst man nur am brennenden Feuer', 'Bau einen Unterschlupf und ein Feuer und schlaf nachts im Unterschlupf. Sturm? Lauf hinein!', 'Bau am Strand ein Floß: Rahmen, Seile und Segel — und segle nach Hause'],
      helpTouch: ['Tippe auf eine Stelle zum Laufen und auf Baum, Palme, Fels oder Baustelle zum Arbeiten', 'Der Essen-Knopf ist unten. Fisch isst man nur am brennenden Feuer', 'Bau einen Unterschlupf und ein Feuer und schlaf nachts im Unterschlupf. Sturm? Lauf hinein!', 'Bau am Strand ein Floß: Rahmen, Seile und Segel — und segle nach Hause'],
      hunger: 'Essen', energy: 'Kraft', day: 'Tag', dayN: 'Tag {n}', night: 'Nacht',
      wood: 'Holz', leaf: 'Blätter', vine: 'Seile', stone: 'Steine', coco: 'Kokosnüsse', fish: 'Fische',
      tree: 'Baum', palm: 'Palme', vineB: 'Lianen', rock: 'Felsen', spot: 'Angelplatz', shelter: 'Unterschlupf', fire: 'Lagerfeuer', raft: 'Floß',
      need: 'Nötig: {x}', built: '{x} gebaut!', addWood: 'Holz ins Feuer gelegt', noWood: 'Kein Holz', empty: 'Leer — wächst wieder nach', eat: 'Essen', nothing: 'Nichts zu essen', cookFirst: 'Zum Fischbraten brauchst du ein brennendes Feuer', full: 'Du bist satt',
      cast: 'Warte auf einen Fisch…', bite: 'Jetzt!', caught: 'Fisch gefangen!', away: 'Der Fisch ist weg…', tooSoon: 'Zu früh!',
      sleep: 'Schlafen bis zum Morgen…', nap: 'Kurze Pause', stormSoon: 'Ein Sturm kommt! Ab in den Unterschlupf', storm: 'Sturm!', fireOut: 'Das Feuer ist aus', morning: 'Guten Morgen! Tag {n}',
      raft1: 'Rahmen', raft2: 'Seile', raft3: 'Segel', sail: 'Heimsegeln!', sailed: 'Du bist heimgesegelt!', escapedIn: 'Du hast die Insel an Tag {n} verlassen', fainted: 'Du bist vor Müdigkeit umgefallen', faintTxt: 'Der Papagei rief die Delfine, und sie brachten dich zum Strand. Versuch es nochmal!', hungry: 'Du hast Hunger!', tired: 'Du bist müde!',
    },
  };

  // ---------- האי ----------
  const inIsland = (x, y, m = 0) => ((x - CX) / (RX - m)) ** 2 + ((y - CY) / (RY - m)) ** 2 <= 1;
  function makeObjs() {
    const O = [];
    const add = (type, x, y, max) => O.push({ type, x, y, stock: max, max, regrow: 0, shake: 0, id: O.length });
    [[220, 222], [262, 340], [300, 170], [505, 178], [565, 262], [520, 372], [240, 410]].forEach(([x, y]) => add('tree', x, y, 3));
    [[150, 300], [640, 182], [628, 420], [410, 118], [178, 198]].forEach(([x, y]) => add('palm', x, y, 3));
    [[340, 196], [455, 232], [312, 452]].forEach(([x, y]) => add('vineB', x, y, 2));
    [[118, 370], [560, 478], [682, 262]].forEach(([x, y]) => add('rock', x, y, 3));
    O.push({ type: 'spot', x: 712, y: 336, id: O.length });
    O.push({ type: 'shelter', x: 330, y: 282, built: 0, id: O.length });
    O.push({ type: 'fire', x: 425, y: 312, built: 0, fuel: 0, id: O.length });
    O.push({ type: 'raft', x: 400, y: 500, built: 0, id: O.length });
    return O;
  }
  const objOf = (S, type) => S.objs.find(o => o.type === type);

  function newState(diff, demo) {
    const S = {
      diff, D: DIFF[diff], demo: !!demo, t: 0, clock: 6, day: 1, over: false,
      p: { x: 380, y: 360, tx: null, ty: null, goal: null, face: 1, walk: 0, busy: 0, busyK: null },
      hun: 85, en: 90, inv: { wood: 0, leaf: 0, vine: 0, stone: 0, coco: 1, fish: 0 },
      objs: makeObjs(), fish: null, sleep: 0, nap: 0, storm: null, nextStorm: 100 * DIFF[diff].storm, rain: [],
      parrot: { x: 360, y: 320, t: 0 }, gathered: 0, sailing: 0, warnT: 0, botT: 0.4, errT: -9, waves: 0,
    };
    return S;
  }
  const isNight = S => S.clock >= DAYPART;
  const fireOn = S => { const f = objOf(S, 'fire'); return f.built && f.fuel > 0 && !(S.storm && S.storm.on && !f.covered); };
  const nearFire = S => { const f = objOf(S, 'fire'); return fireOn(S) && U.dist(S.p.x, S.p.y, f.x, f.y) < 110; };
  const inShelter = S => { const sh = objOf(S, 'shelter'); return sh.built && U.dist(S.p.x, S.p.y, sh.x, sh.y) < 50; };

  // ---------- פעולות ----------
  function say(g, S, key, vars, col) { if (S.demo) return; if (S.t - S.errT < 0.35 && col === '#ffb3a8') return; if (col === '#ffb3a8') S.errT = S.t; g.msg(g.t(key, vars), 1300, col); }
  const needStr = (g, req, S) => Object.keys(req).map(k => Math.max(0, req[k] - S.inv[k]) + ' ' + g.t(k)).filter(s => !s.startsWith('0 ')).join(', ');
  const hasAll = (S, req) => Object.keys(req).every(k => S.inv[k] >= req[k]);
  const pay = (S, req) => { for (const k in req) S.inv[k] -= req[k]; };
  function nearest(S, x, y) {
    let best = null, bd = REACH;
    for (const o of S.objs) { const d = U.dist(x, y, o.x, o.y + (o.type === 'tree' || o.type === 'palm' ? 6 : 0)); if (d < bd + (o.type === 'raft' || o.type === 'shelter' ? 14 : 0)) { bd = d; best = o; } }
    return best;
  }
  function work(g, S, o) {
    const p = S.p;
    if (!o || p.busy > 0 || S.over || S.sleep > 0) return false;
    if (S.fish) return fishPress(g, S);
    p.face = o.x >= p.x ? 1 : -1;
    const gain = (k, n) => { S.inv[k] += n; S.gathered += n; g.float(o.x, o.y - 40, '+' + n + ' ' + g.t(k), { color: '#fff', size: 18 }); g.burst(o.x, o.y - 20, { n: 8, color: ICOL[k], speed: 2.5, life: 24 }); };
    if (o.type === 'tree' || o.type === 'palm' || o.type === 'vineB' || o.type === 'rock') {
      if (o.stock <= 0) { say(g, S, 'empty', null, '#ffb3a8'); return false; }
      const wt = o.type === 'tree' ? 0.95 : 0.6;
      p.busy = wt; p.busyK = o.type; o.shake = 0.4; S.en -= 1.4;
      g.after(wt - 0.1, () => {
        if (S.over || o.stock <= 0) return;
        o.stock--; if (o.stock <= 0) o.regrow = S.D.regrow;
        if (o.type === 'tree') { gain('wood', 1); g.sfx('hit', { p: 1.4 }); }
        else if (o.type === 'palm') { if (o.stock === o.max - 1) gain('coco', 1); else gain('leaf', 2); g.sfx('pop', { p: 0.7 }); }
        else if (o.type === 'vineB') { gain('vine', 1); g.sfx('whoosh'); }
        else { gain('stone', 1); g.sfx('break'); }
      });
      g.sfx(o.type === 'tree' ? 'hit' : 'click', { p: 1.1 });
      return true;
    }
    if (o.type === 'spot') {
      S.fish = { ph: 'wait', t: U.rnd(1.4, 3.6) }; p.busy = 0.3; p.face = 1;
      g.sfx('splash'); say(g, S, 'cast', null, '#c9e8ff');
      return true;
    }
    if (o.type === 'shelter') {
      if (!o.built) return build(g, S, o, NEED.shelter, 'shelter');
      if (isNight(S)) { S.sleep = 1; p.x = o.x; p.y = o.y + 8; say(g, S, 'sleep', null, '#c9d8ff'); g.sfx('tick'); }
      else { S.nap = 4; p.x = o.x; p.y = o.y + 8; say(g, S, 'nap', null, '#c9d8ff'); }
      return true;
    }
    if (o.type === 'fire') {
      if (!o.built) return build(g, S, o, NEED.fire, 'fire');
      if (S.inv.wood <= 0) { say(g, S, 'noWood', null, '#ffb3a8'); return false; }
      S.inv.wood--; o.fuel = Math.min(140, o.fuel + 45); p.busy = 0.3;
      g.sfx('whoosh'); g.burst(o.x, o.y - 10, { n: 16, color: ['#ffd166', '#ff8a3a', '#fff2a0'], speed: 3, life: 26, gravity: -0.05 });
      say(g, S, 'addWood', null, '#ffd166');
      return true;
    }
    if (o.type === 'raft') {
      if (o.built >= 3) { S.over = 'win'; S.sailing = 0.01; g.sfx('win'); return true; }
      return build(g, S, o, RAFT[o.built], 'raft' + (o.built + 1));
    }
    return false;
  }
  function build(g, S, o, req, nameKey) {
    if (!hasAll(S, req)) { say(g, S, 'need', { x: needStr(g, req, S) }, '#ffb3a8'); g.sfx('error'); return false; }
    pay(S, req); o.built++; S.p.busy = 0.8; S.en -= 3;
    if (o.type === 'fire') o.fuel = 60;
    g.sfx('power'); g.shake(3);
    g.burst(o.x, o.y - 10, { n: 30, color: ['#ffd166', '#fff', '#a0683a', '#4fc35a'], speed: 4, life: 34 });
    say(g, S, 'built', { x: g.t(nameKey) }, '#8dffa0');
    return true;
  }
  function fishPress(g, S) {
    const F = S.fish;
    if (!F) return false;
    if (F.ph === 'wait') { S.fish = null; say(g, S, 'tooSoon', null, '#ffb3a8'); g.sfx('error'); return true; }
    if (F.ph === 'bite') {
      S.fish = null; S.inv.fish++; S.gathered += 2; S.en -= 1;
      g.sfx('score'); g.sfx('splash'); say(g, S, 'caught', null, '#8dffa0');
      g.burst(740, 330, { n: 18, color: ['#7fb8e8', '#fff'], speed: 3.5, life: 28 });
      g.float(S.p.x, S.p.y - 50, '+1 ' + g.t('fish'), { color: '#7fd4ff', size: 20 });
      return true;
    }
    return false;
  }
  function eat(g, S) {
    if (S.over || S.sleep > 0) return false;
    if (S.hun > 92) { say(g, S, 'full', null, '#c9e8ff'); return false; }
    if (S.inv.fish > 0 && nearFire(S)) { S.inv.fish--; S.hun = Math.min(100, S.hun + 42); S.en = Math.min(100, S.en + 6); }
    else if (S.inv.coco > 0) { S.inv.coco--; S.hun = Math.min(100, S.hun + 20); }
    else { say(g, S, S.inv.fish > 0 ? 'cookFirst' : 'nothing', null, '#ffb3a8'); g.sfx('error'); return false; }
    g.sfx('pop', { p: 0.6 }); g.tone({ f: 500, f2: 700, dur: 0.1, type: 'triangle', vol: 0.12, delay: 0.1 });
    g.burst(S.p.x, S.p.y - 30, { n: 10, color: ['#fff2c0', '#ffd166'], speed: 2, life: 22 });
    return true;
  }
  function goTo(S, x, y, obj) {
    if (S.sleep > 0 || S.over) return;
    S.p.tx = U.clamp(x, 60, 740); S.p.ty = U.clamp(y, 70, 540); S.p.goal = obj || null;
    if (S.fish && !obj) S.fish = null;
  }

  // ---------- סימולציה ----------
  function sim(g, S) {
    const p = S.p, D = S.D;
    S.t += DT;
    if (S.over) { if (S.over === 'win') S.sailing += DT; return; }
    // זמן
    const speed = S.sleep > 0 ? 7 : S.nap > 0 ? 4 : 1;
    const dt = DT * speed;
    const wasNight = isNight(S);
    S.clock += dt;
    if (S.nap > 0) { S.nap -= DT; S.en = Math.min(100, S.en + 4 * dt); }
    if (S.clock >= DAYLEN) {
      S.clock -= DAYLEN; S.day++; S.sleep = 0;
      if (!S.demo) { g.msg(g.t('morning', { n: S.day }), 1600, '#ffd166'); g.sfx('start'); }
    }
    if (!wasNight && isNight(S) && !S.demo) g.sfx('tick', { p: 0.6 });
    // תנועה
    if (S.sleep <= 0 && S.nap <= 0 && p.busy <= 0 && !S.fish) {
      const ax = g.axis ? g.axis() : { x: 0, y: 0 };
      let vx = ax.x, vy = ax.y;
      if (vx || vy) { p.tx = null; p.goal = null; }
      else if (p.tx != null) {
        const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
        const arrive = p.goal ? REACH - 14 : 3;
        if (d <= arrive) { const o = p.goal; p.tx = null; p.goal = null; if (o) work(g, S, o); }
        else { vx = dx / d; vy = dy / d; }
      }
      if (vx || vy) {
        const l = Math.hypot(vx, vy), sp = 2.5 * (S.en < 20 ? 0.7 : 1);
        const nx = p.x + vx / l * sp, ny = p.y + vy / l * sp;
        if (inIsland(nx, ny, 18) || (nx > 690 && Math.abs(ny - 336) < 18 && nx < 742)) { p.x = nx; p.y = ny; }
        else if (inIsland(nx, p.y, 18)) p.x = nx; else if (inIsland(p.x, ny, 18)) p.y = ny;
        else p.tx = null;
        if (Math.abs(vx) > 0.1) p.face = vx > 0 ? 1 : -1;
        p.walk += 0.2;
      }
    }
    if (p.busy > 0) p.busy -= DT;
    // דיג
    if (S.fish) {
      const F = S.fish; F.t -= DT;
      if (F.ph === 'wait' && F.t <= 0) { F.ph = 'bite'; F.t = D.bite; if (!S.demo) { g.sfx('tick', { p: 1.6 }); g.sfx('splash'); } }
      else if (F.ph === 'bite' && F.t <= 0) { S.fish = null; say(g, S, 'away', null, '#ffb3a8'); }
    }
    // משאבים גדלים מחדש
    for (const o of S.objs) { if (o.shake > 0) o.shake -= DT; if (o.max && o.stock <= 0 && (o.regrow -= dt) <= 0) o.stock = o.max; }
    // מדורה
    const fire = objOf(S, 'fire');
    if (fire.built && fire.fuel > 0) { fire.fuel -= dt * (S.storm && S.storm.on ? 3 : 1); if (fire.fuel <= 0) { fire.fuel = 0; say(g, S, 'fireOut', null, '#ffb3a8'); } }
    // סופה
    if (!S.storm && S.day >= 2 && (S.nextStorm -= dt) <= 0) { S.storm = { on: false, t: 9 }; say(g, S, 'stormSoon', null, '#ffb3a8'); if (!S.demo) g.sfx('boom'); }
    if (S.storm) {
      S.storm.t -= dt;
      if (!S.storm.on && S.storm.t <= 0) { S.storm.on = true; S.storm.t = 18; say(g, S, 'storm', null, '#c9d8ff'); }
      else if (S.storm.on && S.storm.t <= 0) { S.storm = null; S.nextStorm = U.rnd(70, 120) * D.storm; }
      if (S.storm && S.storm.on && Math.random() < 0.006) { g.flash('#fff', 0.5); g.sfx('boom'); }
    }
    // רעב ואנרגיה
    const stormHit = S.storm && S.storm.on && !inShelter(S);
    S.hun -= dt * 0.9 * D.hun * (S.sleep > 0 ? 0.4 : 1);
    if (S.sleep > 0) S.en += dt * (S.hun > 0 ? 2.2 : -0.6);
    else {
      let d = 0.22;
      if (isNight(S) && !nearFire(S) && !inShelter(S)) d += 0.9;
      if (isNight(S) && (nearFire(S) || inShelter(S))) d -= 0.5;
      if (stormHit) d += 1.6;
      if (S.hun <= 0) d += 1.8;
      S.en -= dt * d * D.en;
    }
    S.hun = U.clamp(S.hun, 0, 100); S.en = U.clamp(S.en, 0, 100);
    if (!S.demo) {
      if ((S.warnT -= DT) <= 0 && (S.hun < 18 || S.en < 18)) { S.warnT = 6; g.msg(g.t(S.hun < 18 ? 'hungry' : 'tired'), 1200, '#ffb3a8'); g.sfx('error'); }
      if (S.en <= 0) S.over = 'faint';
    }
    // תוכי
    const pr = S.parrot; pr.t += DT;
    const tx = p.x + Math.cos(pr.t * 0.9) * 40, ty = p.y - 46 + Math.sin(pr.t * 1.7) * 10;
    pr.x += (tx - pr.x) * 0.05; pr.y += (ty - pr.y) * 0.05;
    // גשם
    if (S.storm && S.storm.on) for (let i = 0; i < 6; i++) S.rain.push({ x: U.rnd(-40, 820), y: -10, v: U.rnd(9, 13) });
    for (let i = S.rain.length - 1; i >= 0; i--) { const r = S.rain[i]; r.y += r.v; r.x -= r.v * 0.25; if (r.y > 610) S.rain.splice(i, 1); }
  }

  // ---------- בוט: אותן פעולות כמו שחקן שמקיש ----------
  function botStep(g, S) {
    if ((S.botT -= DT) > 0) return;
    S.botT = 0.25;
    const p = S.p;
    if (S.over || S.sleep > 0 || S.nap > 0 || p.busy > 0) return;
    if (S.fish) { if (S.fish.ph === 'bite' && S.fish.t < S.D.bite - 0.18) fishPress(g, S); return; }
    if (p.tx != null) return;
    const sh = objOf(S, 'shelter'), fire = objOf(S, 'fire'), raft = objOf(S, 'raft');
    const go = o => goTo(S, o.x + (o.type === 'raft' || o.type === 'shelter' || o.type === 'fire' ? 0 : -22), o.y + 18, o);
    // אוכל
    if (S.hun < 55 && S.inv.fish > 0 && fireOn(S)) { if (nearFire(S)) { eat(g, S); return; } go(fire); return; }
    if (S.hun < 50 && S.inv.coco > 0) { eat(g, S); return; }
    // סופה או לילה
    if (sh.built && ((S.storm && (S.storm.on || S.storm.t < 6)) || (isNight(S) && S.clock > DAYPART + 2))) { if (!inShelter(S)) { go(sh); return; } work(g, S, sh); return; }
    if (sh.built && !isNight(S) && S.en < 30) { if (!inShelter(S)) { go(sh); return; } work(g, S, sh); return; }
    if (fire.built && fire.fuel < 30 && S.inv.wood > 0 && (isNight(S) || S.clock > DAYPART - 12)) { go(fire); return; }
    if (raft.built >= 3) { go(raft); return; }
    // מה בונים עכשיו
    const plan = !sh.built ? ['shelter', NEED.shelter] : !fire.built ? ['fire', NEED.fire] : ['raft', RAFT[raft.built]];
    const req = Object.assign({}, plan[1]);
    if (hasAll(S, req)) { go(objOf(S, plan[0])); return; }
    // אוכל במלאי
    const wantFood = S.inv.coco < 2 && S.hun < 80;
    const src = { wood: 'tree', leaf: 'palm', vine: 'vineB', stone: 'rock', coco: 'palm' };
    const findSrc = k => {
      let best = null, bd = 1e9;
      for (const pass of [0, 1]) {
        for (const o of S.objs) if (o.type === src[k] && o.stock > 0) {
          if (k === 'coco' && o.stock < o.max) continue;
          if (k === 'leaf' && pass === 0 && o.stock === o.max) continue;
          const d = U.dist(p.x, p.y, o.x, o.y); if (d < bd) { bd = d; best = o; }
        }
        if (best || k !== 'leaf') break;
      }
      return best;
    };
    let best = null;
    if (wantFood) {
      best = findSrc('coco');
      if (!best && fire.built && !fireOn(S) && S.inv.wood > 0) { go(fire); return; }
      if (!best && fireOn(S) && S.inv.fish < 2) best = objOf(S, 'spot');
    }
    if (!best) {
      let needK = Object.keys(req).find(k => S.inv[k] < req[k]);
      if (wantFood && fire.built && !fireOn(S)) needK = 'wood';
      if (needK) best = findSrc(needK);
    }
    if (best) { if (U.dist(p.x, p.y, best.x, best.y + 6) < REACH - 4) work(g, S, best); else go(best); }
  }

  // ---------- ציור ----------
  function drawSea(ctx, S, t, w, h) {
    const gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2fa6d8'); gr.addColorStop(1, '#1f7fbf');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const x = (i * 131) % w, y = (i * 83) % h, o = Math.sin(t + i) * 6; ctx.beginPath(); ctx.moveTo(x + o, y); ctx.quadraticCurveTo(x + 10 + o, y - 5, x + 20 + o, y); ctx.stroke(); }
  }
  function drawIsland(ctx, S, t) {
    const wob = a => 1 + Math.sin(a * 5) * 0.025 + Math.sin(a * 3 + 1) * 0.03;
    const shape = (k, m) => { ctx.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, r = wob(a) * k; ctx.lineTo(CX + Math.cos(a) * (RX * r + m), CY + Math.sin(a) * (RY * r + m)); } ctx.closePath(); };
    ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + 0.15 * Math.sin(t * 1.5)) + ')'; shape(1, 14 + Math.sin(t * 1.5) * 3); ctx.fill();
    ctx.fillStyle = '#6fd0e8'; shape(1, 10); ctx.fill();
    ctx.fillStyle = '#f2dc9b'; shape(1, 0); ctx.fill();
    const gg = ctx.createRadialGradient(CX - 40, CY - 40, 30, CX, CY, RX); gg.addColorStop(0, '#7fd06a'); gg.addColorStop(1, '#4fae52');
    ctx.fillStyle = gg; shape(0.84, 0); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 30; i++) { const x = CX + Math.cos(i * 2.4) * (i * 8 % 240), y = CY + Math.sin(i * 2.4) * (i * 5 % 150); ctx.fillRect(x, y, 3, 6); }
    // רציף דיג
    ctx.fillStyle = '#9a6a3a'; ctx.fillRect(690, 326, 56, 20); ctx.fillStyle = '#7a4a2a'; for (let i = 0; i < 5; i++) ctx.fillRect(692 + i * 11, 326, 2, 20);
  }
  function drawObj(g, ctx, S, o, t) {
    const sh = o.shake > 0 ? Math.sin(t * 60) * 3 * o.shake / 0.4 : 0;
    const x = o.x + sh, y = o.y;
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(o.x, y + 14, 22, 7, 0, 0, 6.3); ctx.fill();
    if (o.type === 'tree') {
      ctx.fillStyle = '#7a4a26'; ctx.fillRect(x - 5, y - 18, 10, 30);
      if (o.stock > 0) { const k = 0.6 + 0.4 * (o.stock / o.max); ctx.fillStyle = '#2f8a3a'; U.circle(ctx, x, y - 34, 26 * k); ctx.fill(); ctx.fillStyle = '#3fa64a'; U.circle(ctx, x - 10 * k, y - 40, 16 * k); ctx.fill(); U.circle(ctx, x + 12 * k, y - 36, 15 * k); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.15)'; U.circle(ctx, x - 8, y - 46, 7 * k); ctx.fill(); }
      else { ctx.fillStyle = '#a07a4a'; ctx.beginPath(); ctx.ellipse(x, y - 18, 6, 3, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = '#6fd06a'; U.circle(ctx, x + 6, y - 22, 4 * (1 - o.regrow / S.D.regrow)); ctx.fill(); }
    } else if (o.type === 'palm') {
      ctx.strokeStyle = '#a0763a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(o.x, y + 10); ctx.quadraticCurveTo(o.x - 8, y - 20, x + 4, y - 48); ctx.stroke(); ctx.lineCap = 'butt';
      const leaves = o.stock >= 1 ? 6 : 4;
      ctx.fillStyle = '#3fae4a';
      for (let i = 0; i < leaves; i++) { const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.62 + Math.sin(t * 1.4 + i) * 0.05; ctx.save(); ctx.translate(x + 4, y - 50); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(18, 0, 22, 6, 0.25, 0, 6.3); ctx.fill(); ctx.restore(); }
      for (let i = 0; i < (o.stock === o.max ? 3 : 0); i++) { ctx.fillStyle = '#7a4a1a'; U.circle(ctx, x - 2 + i * 9, y - 44, 5.5); ctx.fill(); }
    } else if (o.type === 'vineB') {
      const k = o.stock > 0 ? 1 : 0.55;
      ctx.fillStyle = '#2f7a3a'; U.circle(ctx, x, y - 10, 20 * k); ctx.fill(); U.circle(ctx, x - 14 * k, y - 4, 14 * k); ctx.fill(); U.circle(ctx, x + 14 * k, y - 4, 14 * k); ctx.fill();
      if (o.stock > 0) { ctx.strokeStyle = '#5fc35a'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 12 + i * 12, y - 24); ctx.bezierCurveTo(x - 20 + i * 12, y - 10, x - 4 + i * 12, y - 6, x - 12 + i * 12, y + 8); ctx.stroke(); } ctx.fillStyle = '#ff7aa8'; U.circle(ctx, x + 8, y - 20, 3); ctx.fill(); }
    } else if (o.type === 'rock') {
      const n = Math.max(1, o.stock);
      for (let i = 0; i < n; i++) { const rx = x - 12 + i * 12, ry = y - 4 - (i % 2) * 6; ctx.fillStyle = '#8a929c'; ctx.beginPath(); ctx.ellipse(rx, ry, 11, 8, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = '#b0b8c2'; ctx.beginPath(); ctx.ellipse(rx - 3, ry - 3, 4, 3, 0, 0, 6.3); ctx.fill(); }
      if (o.stock <= 0) { ctx.globalAlpha = 0.4; ctx.fillStyle = '#8a929c'; ctx.beginPath(); ctx.ellipse(x, y, 10, 4, 0, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1; }
    } else if (o.type === 'spot') {
      for (let i = 0; i < 2; i++) { const ph = (t * 0.7 + i * 0.5) % 1; ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 - ph * 0.6) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(770, 336, 8 + ph * 22, 4 + ph * 9, 0, 0, 6.3); ctx.stroke(); }
      if (Math.sin(t * 0.8) > 0.92) { ctx.fillStyle = '#7fb8e8'; ctx.beginPath(); ctx.ellipse(772, 320 - Math.sin(t * 8) * 8, 9, 5, 0.6, 0, 6.3); ctx.fill(); }
    } else if (o.type === 'shelter') {
      if (!o.built) { ghost(ctx, o.x, o.y, 'shelter'); return; }
      ctx.fillStyle = '#7a4a26'; ctx.fillRect(o.x - 34, o.y - 8, 6, 22); ctx.fillRect(o.x + 28, o.y - 8, 6, 22);
      ctx.fillStyle = '#4fa64a'; ctx.beginPath(); ctx.moveTo(o.x - 46, o.y + 6); ctx.lineTo(o.x, o.y - 44); ctx.lineTo(o.x + 46, o.y + 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3a8a3a'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(o.x - 40 + i * 8, o.y + 2 - i * 9); ctx.lineTo(o.x + 40 - i * 8, o.y + 2 - i * 9); ctx.stroke(); }
      ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.moveTo(o.x - 14, o.y + 6); ctx.lineTo(o.x, o.y - 18); ctx.lineTo(o.x + 14, o.y + 6); ctx.fill();
    } else if (o.type === 'fire') {
      if (!o.built) { ghost(ctx, o.x, o.y, 'fire'); return; }
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.ellipse(o.x + Math.cos(a) * 18, o.y + 4 + Math.sin(a) * 9, 6, 4, 0, 0, 6.3); ctx.fill(); }
      ctx.fillStyle = '#7a4a26'; ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(0.4); ctx.fillRect(-14, -3, 28, 6); ctx.rotate(-0.8); ctx.fillRect(-14, -3, 28, 6); ctx.restore();
      if (o.fuel > 0 && !(S.storm && S.storm.on && !o.covered)) {
        const k = Math.min(1, 0.45 + o.fuel / 80);
        for (let i = 0; i < 3; i++) { const fh = (26 + Math.sin(t * 9 + i * 2) * 6) * k; ctx.fillStyle = ['#ff7a2a', '#ffb03a', '#ffe27a'][i]; ctx.beginPath(); ctx.moveTo(o.x - 12 + i * 4, o.y); ctx.quadraticCurveTo(o.x - 10 + i * 6, o.y - fh * (1 - i * 0.2), o.x + Math.sin(t * 7 + i) * 3, o.y - fh * (1 - i * 0.22)); ctx.quadraticCurveTo(o.x + 10 - i * 6, o.y - fh * 0.5, o.x + 12 - i * 4, o.y); ctx.fill(); }
      } else { ctx.fillStyle = 'rgba(160,160,170,.6)'; U.circle(ctx, o.x + Math.sin(t) * 3, o.y - 14 - (t * 10) % 14, 4); ctx.fill(); }
    } else if (o.type === 'raft') {
      if (!o.built) { ghost(ctx, o.x, o.y, 'raft'); return; }
      drawRaft(ctx, o.x, o.y, o.built, t);
    }
  }
  function ghost(ctx, x, y, type) {
    ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2;
    if (type === 'shelter') { ctx.beginPath(); ctx.moveTo(x - 44, y + 6); ctx.lineTo(x, y - 40); ctx.lineTo(x + 44, y + 6); ctx.closePath(); ctx.stroke(); }
    else if (type === 'fire') { ctx.beginPath(); ctx.ellipse(x, y + 4, 22, 11, 0, 0, 6.3); ctx.stroke(); }
    else { ctx.strokeRect(x - 40, y - 16, 80, 32); }
    ctx.restore();
  }
  function drawRaft(ctx, x, y, n, t) {
    ctx.fillStyle = '#a0683a';
    for (let i = 0; i < 6; i++) { U.rr(ctx, x - 42 + i * 14, y - 16, 12, 34, 5); ctx.fill(); }
    if (n >= 2) { ctx.strokeStyle = '#3a7a3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 44, y - 6); ctx.lineTo(x + 44, y - 6); ctx.moveTo(x - 44, y + 10); ctx.lineTo(x + 44, y + 10); ctx.stroke(); }
    if (n >= 3) {
      ctx.fillStyle = '#7a4a26'; ctx.fillRect(x - 3, y - 62, 6, 64);
      ctx.fillStyle = '#5fc35a'; ctx.beginPath(); ctx.moveTo(x + 3, y - 60); ctx.quadraticCurveTo(x + 36 + Math.sin(t * 2) * 4, y - 36, x + 3, y - 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3a8a3a'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  function drawKid(ctx, S, x, y, t, face, walk, sleeping) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, 12, 12, 4, 0, 0, 6.3); ctx.fill();
    if (sleeping) { ctx.fillStyle = '#ffcf9a'; U.circle(ctx, -8, 2, 8); ctx.fill(); ctx.fillStyle = '#e85a4a'; U.rr(ctx, -2, -4, 22, 14, 6); ctx.fill(); ctx.restore(); return; }
    const sw = Math.sin(walk) * 4;
    ctx.fillStyle = '#5a3a2a'; ctx.fillRect(-6, 0, 4, 12 + sw * 0.3); ctx.fillRect(2, 0, 4, 12 - sw * 0.3);
    ctx.fillStyle = '#e85a4a'; U.rr(ctx, -9, -16, 18, 18, 6); ctx.fill();
    ctx.fillStyle = '#ffcf9a'; ctx.fillRect(-12, -12 + sw * 0.4, 4, 10); ctx.fillRect(8, -12 - sw * 0.4, 4, 10);
    U.circle(ctx, 0, -26, 11); ctx.fill();
    ctx.fillStyle = '#4a2a1a'; ctx.beginPath(); ctx.arc(0, -29, 11, Math.PI, 0); ctx.fill(); ctx.fillRect(-11, -30, 4, 8);
    ctx.fillStyle = '#f2d36a'; ctx.beginPath(); ctx.ellipse(0, -36, 16, 4, 0, 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.arc(0, -36, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#222'; U.circle(ctx, face * 4 - 1, -25, 1.6); ctx.fill(); U.circle(ctx, face * 4 + 5, -25, 1.6); ctx.fill();
    ctx.strokeStyle = '#a0502a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(face * 2 + 2, -21, 3, 0.2, Math.PI - 0.2); ctx.stroke();
    if (S && S.p.busy > 0) { ctx.save(); ctx.translate(face * 12, -12); ctx.rotate(face * (-1 + Math.sin(S.p.busy * 20) * 0.9)); ctx.fillStyle = '#7a4a26'; ctx.fillRect(-2, -16, 4, 18); ctx.fillStyle = '#b0b8c2'; ctx.fillRect(-2, -18, face * 10, 7); ctx.restore(); }
    ctx.restore();
  }
  function drawParrot(ctx, x, y, t) {
    const f = Math.sin(t * 14) * 0.6;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#2fb84a'; ctx.save(); ctx.rotate(-0.5 + f); ctx.beginPath(); ctx.ellipse(-4, 0, 10, 4, 0, 0, 6.3); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#e8402f'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 6, 0, 0, 6.3); ctx.fill();
    U.circle(ctx, 6, -5, 5); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(15, -4); ctx.lineTo(10, -2); ctx.fill();
    ctx.fillStyle = '#fff'; U.circle(ctx, 7, -6, 1.8); ctx.fill(); ctx.fillStyle = '#000'; U.circle(ctx, 7.5, -6, 0.9); ctx.fill();
    ctx.fillStyle = '#2f8fd8'; ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(-16, 6); ctx.lineTo(-8, -1); ctx.fill();
    ctx.restore();
  }
  function itemIcon(ctx, k, x, y) {
    ctx.save(); ctx.translate(x, y);
    if (k === 'wood') { ctx.fillStyle = '#a0683a'; U.rr(ctx, -12, -5, 24, 10, 4); ctx.fill(); ctx.fillStyle = '#d0a070'; U.circle(ctx, 10, 0, 4); ctx.fill(); }
    else if (k === 'leaf') { ctx.fillStyle = '#4fc35a'; ctx.beginPath(); ctx.ellipse(0, 0, 12, 5, -0.5, 0, 6.3); ctx.fill(); ctx.strokeStyle = '#2f8a3a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-9, 5); ctx.lineTo(9, -5); ctx.stroke(); }
    else if (k === 'vine') { ctx.strokeStyle = '#2f8a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 5.5); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 4, 0, 5.5); ctx.stroke(); }
    else if (k === 'stone') { ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.ellipse(0, 1, 10, 7, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = '#c0c8d0'; U.circle(ctx, -3, -2, 3); ctx.fill(); }
    else if (k === 'coco') { ctx.fillStyle = '#7a4a1a'; U.circle(ctx, 0, 0, 9); ctx.fill(); ctx.fillStyle = '#3a2a1a'; U.circle(ctx, -3, -2, 1.5); ctx.fill(); U.circle(ctx, 2, -3, 1.5); ctx.fill(); }
    else { ctx.fillStyle = '#7fb8e8'; ctx.beginPath(); ctx.ellipse(-2, 0, 10, 6, 0, 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(13, -6); ctx.lineTo(13, 6); ctx.fill(); ctx.fillStyle = '#123'; U.circle(ctx, -7, -1, 1.5); ctx.fill(); }
    ctx.restore();
  }
  const EATB = { x: 690, y: 548, w: 100, h: 46 };
  function drawHud(g, ctx, S, t) {
    // מדים
    [['hunger', S.hun, '#ff9f5a'], ['energy', S.en, '#ffd166']].forEach(([k, v, c], i) => {
      const x = 12, y = 10 + i * 34;
      ctx.fillStyle = 'rgba(0,0,0,.4)'; U.rr(ctx, x, y, 210, 28, 14); ctx.fill();
      g.text(ctx, g.t(k), x + 44, y + 14, { size: 13, color: c, maxW: 72 });
      ctx.fillStyle = 'rgba(255,255,255,.15)'; U.rr(ctx, x + 84, y + 8, 116, 12, 6); ctx.fill();
      ctx.fillStyle = v < 20 && Math.sin(t * 10) > 0 ? '#ff5a5a' : c; U.rr(ctx, x + 84, y + 8, Math.max(8, 116 * v / 100), 12, 6); ctx.fill();
    });
    // שעון
    const night = isNight(S), cx = 760, cy = 34;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; U.circle(ctx, cx, cy, 26); ctx.fill();
    const a = S.clock / DAYLEN * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, 20, -Math.PI / 2, -Math.PI / 2 + DAYPART / DAYLEN * Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#5a6aa8'; ctx.beginPath(); ctx.arc(cx, cy, 20, -Math.PI / 2 + DAYPART / DAYLEN * Math.PI * 2, Math.PI * 1.5); ctx.stroke();
    ctx.fillStyle = night ? '#c9d3ff' : '#ffd166'; U.circle(ctx, cx + Math.cos(a) * 20, cy + Math.sin(a) * 20, 6); ctx.fill();
    g.text(ctx, String(S.day), cx, cy, { size: 16, color: '#fff' });
    // מלאי
    ctx.fillStyle = 'rgba(0,0,0,.42)'; U.rr(ctx, 10, 548, 668, 46, 14); ctx.fill();
    ITEMS.forEach((k, i) => {
      const x = 24 + i * 110;
      itemIcon(ctx, k, x + 12, 571);
      g.text(ctx, String(S.inv[k]), x + 42, 571, { size: 18, color: S.inv[k] ? '#fff' : 'rgba(255,255,255,.4)' });
      g.text(ctx, g.t(k), x + 76, 571, { size: 11, color: 'rgba(255,255,255,.6)', maxW: 50, weight: 600 });
    });
    const canEat = S.inv.coco > 0 || (S.inv.fish > 0 && nearFire(S));
    ctx.fillStyle = canEat ? '#ff9f5a' : 'rgba(255,255,255,.12)'; U.rr(ctx, EATB.x, EATB.y, EATB.w, EATB.h, 14); ctx.fill();
    g.text(ctx, g.t('eat') + ' (Q)', EATB.x + EATB.w / 2, EATB.y + EATB.h / 2, { size: 15, color: canEat ? '#3a1a00' : 'rgba(255,255,255,.4)', maxW: EATB.w - 8 });
  }
  function drawHint(g, ctx, S, t) {
    const p = S.p, o = nearest(S, p.x, p.y);
    if (!o || S.sleep > 0 || S.fish) return;
    let label = null, sub = null;
    if (o.type === 'shelter' || o.type === 'fire') { label = g.t(o.type); if (!o.built) sub = g.t('need', { x: needStr(g, NEED[o.type], S) || '✓' }); }
    else if (o.type === 'raft') { label = g.t('raft'); if (o.built >= 3) sub = g.t('sail'); else sub = g.t('raft' + (o.built + 1)) + ': ' + (needStr(g, RAFT[o.built], S) || '✓'); }
    else if (o.type === 'spot') label = g.t('spot');
    else { label = g.t(o.type); if (o.stock <= 0) sub = g.t('empty'); }
    const y = o.y - (o.type === 'tree' || o.type === 'palm' ? 78 : o.type === 'raft' && o.built >= 3 ? 84 : 56);
    ctx.fillStyle = 'rgba(0,0,0,.55)'; U.rr(ctx, o.x - 90, y - 14, 180, sub ? 44 : 26, 10); ctx.fill();
    g.text(ctx, label + (g.touch ? '' : ' — ␣'), o.x, y, { size: 13, color: '#ffd166' });
    if (sub) g.text(ctx, sub, o.x, y + 20, { size: 12, color: '#fff', maxW: 170, weight: 600 });
  }
  function drawFishing(g, ctx, S, t) {
    const F = S.fish; if (!F) return;
    const bx = 770, by = 336 + (F.ph === 'bite' ? Math.sin(t * 30) * 4 + 4 : Math.sin(t * 3) * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(S.p.x + 16, S.p.y - 40); ctx.quadraticCurveTo(750, 300, bx, by); ctx.stroke();
    ctx.fillStyle = '#e8402f'; U.circle(ctx, bx, by, 5); ctx.fill(); ctx.fillStyle = '#fff'; U.circle(ctx, bx, by - 3, 3); ctx.fill();
    if (F.ph === 'bite') { const s = 1 + Math.sin(t * 20) * 0.1; ctx.save(); ctx.translate(bx - 30, by - 40); ctx.scale(s, s); ctx.fillStyle = '#ffd166'; U.circle(ctx, 0, 0, 18); ctx.fill(); ctx.restore(); g.text(ctx, '!', bx - 30, by - 40, { size: 24, color: '#3a1a00' }); g.text(ctx, g.t('bite'), bx - 30, by - 72, { size: 18, color: '#ffd166', stroke: 'rgba(0,0,0,.5)' }); }
  }
  function drawNight(ctx, S, t) {
    const night = isNight(S) ? Math.min(1, (S.clock - DAYPART) / 4, (DAYLEN - S.clock) / 4) : 0;
    const storm = S.storm ? (S.storm.on ? 0.5 : Math.max(0, (9 - S.storm.t) / 9) * 0.35) : 0;
    const dark = Math.max(night * 0.72, storm);
    if (dark <= 0.01) return;
    const p = S.p, gr = ctx.createRadialGradient(p.x, p.y - 20, 40, p.x, p.y - 20, 240);
    gr.addColorStop(0, 'rgba(10,15,45,' + dark * 0.25 + ')'); gr.addColorStop(1, 'rgba(10,15,45,' + dark + ')');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 800, 600);
    if (fireOn(S)) { const f = objOf(S, 'fire'); const fg = ctx.createRadialGradient(f.x, f.y, 5, f.x, f.y, 130); fg.addColorStop(0, 'rgba(255,170,80,' + 0.45 * dark + ')'); fg.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = fg; ctx.fillRect(f.x - 140, f.y - 140, 280, 280); }
    if (night > 0.3) { ctx.fillStyle = 'rgba(255,255,255,' + 0.6 * night + ')'; for (let i = 0; i < 30; i++) ctx.fillRect((i * 173) % 800, (i * 61) % 90, 2, 2); }
  }
  function drawRain(ctx, S) {
    if (!S.rain.length) return;
    ctx.strokeStyle = 'rgba(200,220,255,.55)'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (const r of S.rain) { ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + 3, r.y - 12); }
    ctx.stroke();
  }
  function drawWorld(g, ctx, S, t, ui) {
    drawSea(ctx, S, t, 800, 600);
    drawIsland(ctx, S, t);
    const list = S.objs.slice().sort((a, b) => a.y - b.y);
    let kidDrawn = false;
    for (const o of list) {
      if (!kidDrawn && o.y > S.p.y) { drawKid(ctx, S, S.p.x, S.p.y, t, S.p.face, S.p.walk, S.sleep > 0); kidDrawn = true; }
      if (!(S.over === 'win' && o.type === 'raft')) drawObj(g, ctx, S, o, t);
    }
    if (!kidDrawn && S.over !== 'win') drawKid(ctx, S, S.p.x, S.p.y, t, S.p.face, S.p.walk, S.sleep > 0);
    if (S.over === 'win') { const r = objOf(S, 'raft'), k = Math.min(1, S.sailing / 3), x = r.x + k * 60, y = r.y + 40 + k * 120; drawRaft(ctx, x, y, 3, t); drawKid(ctx, null, x, y - 14, t, 1, 0, false); }
    drawParrot(ctx, S.parrot.x, S.parrot.y, t);
    if (S.sleep > 0) { g.text(ctx, 'Z', S.p.x + 18, S.p.y - 30 - (t * 12) % 16, { size: 18, color: '#fff' }); g.text(ctx, 'z', S.p.x + 30, S.p.y - 44 - (t * 12) % 16, { size: 13, color: '#fff' }); }
    drawFishing(g, ctx, S, t);
    drawRain(ctx, S);
    drawNight(ctx, S, t);
    if (ui) {
      if (S.p.tx != null && !S.p.goal) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(S.p.tx, S.p.ty, 10, 5, 0, 0, 6.3); ctx.stroke(); }
      drawHint(g, ctx, S, t);
    }
  }

  GK.register('island-survival', {
    w: 800, h: 600, bg: '#1f7fbf', accent: '#ffd166',
    diffs: true,
    text: TXT,

    init(g) {
      const S = g.s = newState(g.diff, g.demo);
      if (g.demo) { objOf(S, 'shelter').built = 1; const f = objOf(S, 'fire'); f.built = 1; f.fuel = 999; objOf(S, 'raft').built = 2; S.p.x = 470; S.p.y = 330; }
    },
    idle(g) { const S = g.s; if (S) { S.t += DT; S.parrot.t += DT; S.parrot.x = S.p.x + Math.cos(S.parrot.t) * 50; S.parrot.y = S.p.y - 60 + Math.sin(S.parrot.t * 2) * 10; } },

    step(g) {
      const S = g.s;
      if (g.hit('Space') || g.hit('Enter') || g.hit('KeyE')) { if (S.fish) fishPress(g, S); else work(g, S, nearest(S, S.p.x, S.p.y)); }
      if (g.hit('KeyQ')) eat(g, S);
      sim(g, S);
      g.hud([[g.t('day'), String(S.day), '#ffd166'], [g.t('raft'), objOf(S, 'raft').built + '/3', '#8dffa0']]);
      if (S.over && !S.ended) {
        S.ended = true;
        if (S.over === 'win') {
          const score = Math.max(100, 1600 - (S.day - 1) * 220 + S.gathered * 3);
          g.burst(430, 520, { n: 70, color: ['#ffd166', '#8dffa0', '#7fd4ff', '#ff8ab0'], speed: 6, life: 60 });
          g.end({ result: 'win', score, title: g.t('sailed'), text: g.t('escapedIn', { n: S.day }), delay: 2200 });
        } else g.end({ result: 'lose', score: null, title: g.t('fainted'), text: g.t('faintTxt') });
      }
    },

    bot(g) { botStep(g, g.s); },

    onPointer(g, type, p) {
      const S = g.s;
      if (type !== 'down') return;
      if (p.x >= EATB.x && p.y >= EATB.y && p.x <= EATB.x + EATB.w && p.y <= EATB.y + EATB.h) { eat(g, S); return; }
      if (S.fish) { if (!fishPress(g, S)) S.fish = null; return; }
      let tgt = null, bd = 40;
      for (const o of S.objs) { const d = U.dist(p.x, p.y, o.x, o.y - (o.type === 'tree' || o.type === 'palm' ? 26 : 4)); if (d < bd + (o.type === 'raft' || o.type === 'shelter' ? 16 : 0)) { bd = d; tgt = o; } }
      if (tgt) {
        if (U.dist(S.p.x, S.p.y, tgt.x, tgt.y) < REACH) work(g, S, tgt);
        else goTo(S, tgt.x + (tgt.type === 'spot' ? -40 : 0), tgt.y + 16, tgt);
      } else if (p.y < 545) goTo(S, p.x, p.y, null);
    },

    draw(g, ctx) {
      const S = g.s;
      drawWorld(g, ctx, S, S.t, !S.demo);
      if (!S.demo) drawHud(g, ctx, S, S.t);
    },

    cover(ctx, w, h, k) {
      const S = newState(1, true);
      objOf(S, 'shelter').built = 1; const f = objOf(S, 'fire'); f.built = 1; f.fuel = 80; objOf(S, 'raft').built = 3;
      S.p.x = 470; S.p.y = 420; S.p.face = -1; S.parrot.x = 500; S.parrot.y = 360; S.clock = 20;
      ctx.save(); ctx.scale(w / 800, h / 540); ctx.translate(0, -30);
      drawWorld({ t: k.t, text: k.text, touch: true }, ctx, S, 1.2, false);
      ctx.restore();
    },
  });
})();
