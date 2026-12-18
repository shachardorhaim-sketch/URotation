// ============================================================
//  העיירה הקטנה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  בונים עיירה על לוח משבצות: כבישים, בתים, חנויות, פארקים, מגדלי מים, טורבינות רוח ובית ספר.
//  כל בניין צריך כביש שמחובר לכניסה לעיר. בתים צריכים גם מים (בטווח של מגדל) וחשמל (כל טורבינה מספיקה ל-10).
//  תושבים שמחים מגדילים את הבית שלהם. 6 פרקים עם יעדים ומגבלת ימים, כוכבים לפי המהירות.
// ============================================================
(function () {
  'use strict';
  const U = GK.U;
  const DT = 1 / 60;
  const T = 46, COLS = 12, ROWS = 11, MX = 12, MY = 82;
  const TBX = 578, TBY = 82;
  const DAY = 2.5;
  const ER = 5;   // השורה של הכניסה לעיר
  const TOOLS = ['road', 'house', 'shop', 'park', 'water', 'power', 'school', 'doze'];
  const COST = { road: 5, house: 30, shop: 45, park: 20, water: 60, power: 90, school: 70, doze: 0 };
  const UPKEEP = { power: 3, water: 2, park: 1, school: 3 };
  const NEED_POW = { house: 1, shop: 2, school: 2 };
  const RANGE = { water: 3.2, park: 2.5, shop: 3.5, school: 3.5, power: 2 };
  const CH = [null,
    { pop: 15, days: 30, money: 300, river: 0, lake: 0, trees: 9, rocks: 2 },
    { pop: 30, hap: 55, days: 42, money: 340, river: 1, lake: 0, trees: 11, rocks: 3 },
    { pop: 45, shops: 2, days: 60, money: 320, river: 0, lake: 1, trees: 12, rocks: 4 },
    { pop: 60, hap: 65, days: 70, money: 320, river: 1, lake: 1, trees: 13, rocks: 4 },
    { pop: 80, cash: 400, days: 80, money: 300, river: 1, lake: 0, trees: 14, rocks: 5 },
    { pop: 100, hap: 70, days: 95, money: 360, river: 1, lake: 1, trees: 15, rocks: 5 },
  ];
  const NCH = CH.length - 1;
  const unlocked = (tool, ch) => tool !== 'school' || ch >= 3;

  // ---------- טקסטים ----------
  const TXT = {
    he: {
      title: 'העיירה הקטנה',
      help: ['בחר כלי בצד ולחץ על המפה כדי לבנות. גרור כדי לסלול כביש ארוך', 'כל בניין צריך כביש שמחובר לכניסה לעיר. בתים צריכים גם מים וחשמל', 'פארקים, חנויות ובית ספר משמחים את התושבים, וכך הבתים גדלים', 'הגע ליעד של הפרק לפני שנגמרים הימים', 'מקלדת: חצים לזוז, 1–8 לבחור כלי, רווח לבנות, F מהירות'],
      helpTouch: ['בחר כלי בצד והקש על המפה כדי לבנות. גרור כדי לסלול כביש ארוך', 'כל בניין צריך כביש שמחובר לכניסה לעיר. בתים צריכים גם מים וחשמל', 'פארקים, חנויות ובית ספר משמחים את התושבים, וכך הבתים גדלים', 'הגע ליעד של הפרק לפני שנגמרים הימים'],
      road: 'כביש', house: 'בית', shop: 'חנות', park: 'פארק', water: 'מגדל מים', power: 'טורבינת רוח', school: 'בית ספר', doze: 'הריסה',
      roadD: 'מחבר בניינים לכניסה לעיר. על מים — גשר (25)', houseD: 'כאן גרים התושבים. צריך כביש, מים וחשמל', shopD: 'מרוויחה כסף כשיש מספיק תושבים בסביבה, ומשמחת אותם', parkD: 'משמח את הבתים הקרובים', waterD: 'נותן מים לכל הבניינים בעיגול שלו', powerD: 'חשמל ל-10 בתים. קצת רועשת לשכנים', schoolD: 'משמח מאוד את המשפחות בסביבה', dozeD: 'מפנה עצים, סלעים ובניינים',
      pop: 'תושבים', hap: 'שמחה', money: 'כסף', powerH: 'חשמל', dayOf: 'יום {n}/{m}', chapter: 'פרק {n}', shops: 'חנויות פעילות', cash: 'כסף',
      noMoney: 'אין מספיק כסף', cantBuild: 'אי אפשר לבנות כאן', needRoad: 'אין כביש לעיר', needWater: 'אין מים', needPower: 'אין חשמל', needCust: 'מעט מדי לקוחות',
      residents: 'תושבים {n}/{m}', happy: 'שמחה {n}%', working: 'עובד!', cost: 'מחיר {n}', upkeep: 'אחזקה {n} ליום', free: 'חינם',
      timeUp: 'נגמרו הימים', bankrupt: 'הקופה ריקה', doneIn: 'סיימת ב-{n} ימים', newUnlock: 'חדש: בית ספר!', goalLine: 'היעד:',
    },
    en: {
      title: 'Tiny Town',
      help: ['Pick a tool on the side and click the map to build. Drag to lay a long road', 'Every building needs a road linked to the town entrance. Houses also need water and power', 'Parks, shops and a school make residents happy, and happy houses grow', 'Reach the chapter goal before the days run out', 'Keys: arrows move, 1–8 pick a tool, Space builds, F speed'],
      helpTouch: ['Pick a tool on the side and tap the map to build. Drag to lay a long road', 'Every building needs a road linked to the town entrance. Houses also need water and power', 'Parks, shops and a school make residents happy, and happy houses grow', 'Reach the chapter goal before the days run out'],
      road: 'Road', house: 'House', shop: 'Shop', park: 'Park', water: 'Water tower', power: 'Wind turbine', school: 'School', doze: 'Clear',
      roadD: 'Links buildings to the entrance. On water it is a bridge (25)', houseD: 'Residents live here. Needs a road, water and power', shopD: 'Earns money when enough residents live nearby, and cheers them up', parkD: 'Makes nearby houses happier', waterD: 'Gives water to every building in its circle', powerD: 'Power for 10 houses. A little noisy for neighbours', schoolD: 'Makes nearby families very happy', dozeD: 'Clears trees, rocks and buildings',
      pop: 'Residents', hap: 'Happiness', money: 'Money', powerH: 'Power', dayOf: 'Day {n}/{m}', chapter: 'Chapter {n}', shops: 'Busy shops', cash: 'Money',
      noMoney: 'Not enough money', cantBuild: "Can't build here", needRoad: 'No road to town', needWater: 'No water', needPower: 'No power', needCust: 'Too few customers',
      residents: 'Residents {n}/{m}', happy: 'Happiness {n}%', working: 'Working!', cost: 'Cost {n}', upkeep: 'Upkeep {n}/day', free: 'Free',
      timeUp: 'The days ran out', bankrupt: 'The town is broke', doneIn: 'Done in {n} days', newUnlock: 'New: school!', goalLine: 'Goal:',
    },
    ar: {
      title: 'البلدة الصغيرة',
      help: ['اختر أداة من الجانب وانقر على الخريطة للبناء. اسحب لتمد طريقاً طويلاً', 'كل مبنى يحتاج طريقاً متصلاً بمدخل البلدة. البيوت تحتاج أيضاً ماءً وكهرباء', 'الحدائق والمتاجر والمدرسة تُسعد السكان، والبيوت السعيدة تكبر', 'حقق هدف الفصل قبل أن تنتهي الأيام', 'المفاتيح: الأسهم للتحرك، 1–8 للأداة، المسافة للبناء، F للسرعة'],
      helpTouch: ['اختر أداة من الجانب والمس الخريطة للبناء. اسحب لتمد طريقاً طويلاً', 'كل مبنى يحتاج طريقاً متصلاً بمدخل البلدة. البيوت تحتاج أيضاً ماءً وكهرباء', 'الحدائق والمتاجر والمدرسة تُسعد السكان، والبيوت السعيدة تكبر', 'حقق هدف الفصل قبل أن تنتهي الأيام'],
      road: 'طريق', house: 'بيت', shop: 'متجر', park: 'حديقة', water: 'برج ماء', power: 'توربين رياح', school: 'مدرسة', doze: 'إزالة',
      roadD: 'يربط المباني بالمدخل. فوق الماء يصبح جسراً (25)', houseD: 'هنا يسكن الناس. يحتاج طريقاً وماءً وكهرباء', shopD: 'يربح المال إذا سكن قربه ناس كفاية، ويُسعدهم', parkD: 'يُسعد البيوت القريبة', waterD: 'يعطي الماء لكل مبنى داخل دائرته', powerD: 'كهرباء لعشرة بيوت. مزعج قليلاً للجيران', schoolD: 'يُسعد العائلات القريبة كثيراً', dozeD: 'يزيل الأشجار والصخور والمباني',
      pop: 'السكان', hap: 'السعادة', money: 'المال', powerH: 'الكهرباء', dayOf: 'اليوم {n}/{m}', chapter: 'الفصل {n}', shops: 'متاجر نشطة', cash: 'المال',
      noMoney: 'المال لا يكفي', cantBuild: 'لا يمكن البناء هنا', needRoad: 'لا طريق إلى البلدة', needWater: 'لا يوجد ماء', needPower: 'لا توجد كهرباء', needCust: 'الزبائن قليلون',
      residents: 'السكان {n}/{m}', happy: 'السعادة {n}%', working: 'يعمل!', cost: 'السعر {n}', upkeep: 'صيانة {n} يومياً', free: 'مجاناً',
      timeUp: 'انتهت الأيام', bankrupt: 'خزينة البلدة فارغة', doneIn: 'أنهيت في {n} يوماً', newUnlock: 'جديد: مدرسة!', goalLine: 'الهدف:',
    },
    es: {
      title: 'Pueblito',
      help: ['Elige una herramienta al lado y haz clic en el mapa para construir. Arrastra para una calle larga', 'Cada edificio necesita una calle unida a la entrada. Las casas también necesitan agua y luz', 'Parques, tiendas y una escuela alegran a los vecinos, y las casas felices crecen', 'Cumple la meta del capítulo antes de que se acaben los días', 'Teclas: flechas mover, 1–8 herramienta, Espacio construir, F velocidad'],
      helpTouch: ['Elige una herramienta al lado y toca el mapa para construir. Arrastra para una calle larga', 'Cada edificio necesita una calle unida a la entrada. Las casas también necesitan agua y luz', 'Parques, tiendas y una escuela alegran a los vecinos, y las casas felices crecen', 'Cumple la meta del capítulo antes de que se acaben los días'],
      road: 'Calle', house: 'Casa', shop: 'Tienda', park: 'Parque', water: 'Torre de agua', power: 'Molino eólico', school: 'Escuela', doze: 'Despejar',
      roadD: 'Une los edificios a la entrada. Sobre el agua es un puente (25)', houseD: 'Aquí viven los vecinos. Necesita calle, agua y luz', shopD: 'Gana dinero si viven bastantes vecinos cerca, y los alegra', parkD: 'Alegra a las casas cercanas', waterD: 'Da agua a todo edificio dentro de su círculo', powerD: 'Luz para 10 casas. Algo ruidoso para los vecinos', schoolD: 'Alegra mucho a las familias cercanas', dozeD: 'Quita árboles, rocas y edificios',
      pop: 'Vecinos', hap: 'Alegría', money: 'Dinero', powerH: 'Luz', dayOf: 'Día {n}/{m}', chapter: 'Capítulo {n}', shops: 'Tiendas activas', cash: 'Dinero',
      noMoney: 'No tienes dinero suficiente', cantBuild: 'Aquí no se puede construir', needRoad: 'Sin calle al pueblo', needWater: 'Sin agua', needPower: 'Sin luz', needCust: 'Pocos clientes',
      residents: 'Vecinos {n}/{m}', happy: 'Alegría {n}%', working: '¡Funciona!', cost: 'Precio {n}', upkeep: 'Gasto {n}/día', free: 'Gratis',
      timeUp: 'Se acabaron los días', bankrupt: 'El pueblo no tiene dinero', doneIn: 'Hecho en {n} días', newUnlock: '¡Nuevo: escuela!', goalLine: 'Meta:',
    },
    fr: {
      title: 'Petite Ville',
      help: ['Choisis un outil sur le côté et clique sur la carte pour construire. Glisse pour une longue route', "Chaque bâtiment a besoin d'une route reliée à l'entrée. Les maisons ont aussi besoin d'eau et d'électricité", 'Parcs, boutiques et école rendent les habitants heureux, et les maisons heureuses grandissent', "Atteins l'objectif du chapitre avant la fin des jours", 'Clavier : flèches pour bouger, 1–8 outil, Espace construire, F vitesse'],
      helpTouch: ['Choisis un outil sur le côté et touche la carte pour construire. Glisse pour une longue route', "Chaque bâtiment a besoin d'une route reliée à l'entrée. Les maisons ont aussi besoin d'eau et d'électricité", 'Parcs, boutiques et école rendent les habitants heureux, et les maisons heureuses grandissent', "Atteins l'objectif du chapitre avant la fin des jours"],
      road: 'Route', house: 'Maison', shop: 'Boutique', park: 'Parc', water: "Château d'eau", power: 'Éolienne', school: 'École', doze: 'Raser',
      roadD: "Relie les bâtiments à l'entrée. Sur l'eau, c'est un pont (25)", houseD: "Les habitants vivent ici. Il faut route, eau et électricité", shopD: 'Gagne de l’argent si assez d’habitants vivent près, et les réjouit', parkD: 'Rend les maisons proches plus heureuses', waterD: "Donne de l'eau à tout bâtiment dans son cercle", powerD: 'Électricité pour 10 maisons. Un peu bruyante', schoolD: 'Rend les familles proches très heureuses', dozeD: 'Enlève arbres, rochers et bâtiments',
      pop: 'Habitants', hap: 'Bonheur', money: 'Argent', powerH: 'Électricité', dayOf: 'Jour {n}/{m}', chapter: 'Chapitre {n}', shops: 'Boutiques actives', cash: 'Argent',
      noMoney: "Pas assez d'argent", cantBuild: 'Impossible de construire ici', needRoad: 'Pas de route vers la ville', needWater: "Pas d'eau", needPower: "Pas d'électricité", needCust: 'Trop peu de clients',
      residents: 'Habitants {n}/{m}', happy: 'Bonheur {n}%', working: 'Ça marche !', cost: 'Prix {n}', upkeep: 'Entretien {n}/jour', free: 'Gratuit',
      timeUp: 'Plus de jours', bankrupt: 'La ville est fauchée', doneIn: 'Fini en {n} jours', newUnlock: 'Nouveau : école !', goalLine: 'Objectif :',
    },
    pt: {
      title: 'Cidadezinha',
      help: ['Escolha uma ferramenta ao lado e clique no mapa para construir. Arraste para uma rua longa', 'Todo prédio precisa de uma rua ligada à entrada. As casas também precisam de água e luz', 'Parques, lojas e uma escola deixam os moradores felizes, e casas felizes crescem', 'Cumpra a meta do capítulo antes de os dias acabarem', 'Teclas: setas movem, 1–8 ferramenta, Espaço constrói, F velocidade'],
      helpTouch: ['Escolha uma ferramenta ao lado e toque no mapa para construir. Arraste para uma rua longa', 'Todo prédio precisa de uma rua ligada à entrada. As casas também precisam de água e luz', 'Parques, lojas e uma escola deixam os moradores felizes, e casas felizes crescem', 'Cumpra a meta do capítulo antes de os dias acabarem'],
      road: 'Rua', house: 'Casa', shop: 'Loja', park: 'Parque', water: "Caixa-d'água", power: 'Turbina eólica', school: 'Escola', doze: 'Limpar',
      roadD: 'Liga os prédios à entrada. Sobre a água vira ponte (25)', houseD: 'Aqui moram os moradores. Precisa de rua, água e luz', shopD: 'Ganha dinheiro se houver moradores perto, e os alegra', parkD: 'Deixa as casas próximas mais felizes', waterD: 'Dá água a todo prédio dentro do círculo', powerD: 'Luz para 10 casas. Um pouco barulhenta', schoolD: 'Deixa as famílias próximas muito felizes', dozeD: 'Tira árvores, pedras e prédios',
      pop: 'Moradores', hap: 'Alegria', money: 'Dinheiro', powerH: 'Luz', dayOf: 'Dia {n}/{m}', chapter: 'Capítulo {n}', shops: 'Lojas ativas', cash: 'Dinheiro',
      noMoney: 'Dinheiro insuficiente', cantBuild: 'Não dá para construir aqui', needRoad: 'Sem rua até a cidade', needWater: 'Sem água', needPower: 'Sem luz', needCust: 'Poucos clientes',
      residents: 'Moradores {n}/{m}', happy: 'Alegria {n}%', working: 'Funcionando!', cost: 'Preço {n}', upkeep: 'Manutenção {n}/dia', free: 'Grátis',
      timeUp: 'Os dias acabaram', bankrupt: 'A cidade ficou sem dinheiro', doneIn: 'Feito em {n} dias', newUnlock: 'Novo: escola!', goalLine: 'Meta:',
    },
    ru: {
      title: 'Городок',
      help: ['Выбери инструмент сбоку и нажми на карту, чтобы строить. Тяни, чтобы проложить длинную дорогу', 'Каждому зданию нужна дорога к въезду в город. Домам нужны ещё вода и электричество', 'Парки, магазины и школа радуют жителей, а довольные дома растут', 'Выполни цель главы, пока не кончились дни', 'Клавиши: стрелки — двигаться, 1–8 — инструмент, Пробел — строить, F — скорость'],
      helpTouch: ['Выбери инструмент сбоку и коснись карты, чтобы строить. Веди пальцем для длинной дороги', 'Каждому зданию нужна дорога к въезду в город. Домам нужны ещё вода и электричество', 'Парки, магазины и школа радуют жителей, а довольные дома растут', 'Выполни цель главы, пока не кончились дни'],
      road: 'Дорога', house: 'Дом', shop: 'Магазин', park: 'Парк', water: 'Водонапорная башня', power: 'Ветряк', school: 'Школа', doze: 'Снести',
      roadD: 'Соединяет здания с въездом. Над водой — мост (25)', houseD: 'Здесь живут жители. Нужны дорога, вода и свет', shopD: 'Приносит деньги, если рядом живёт много людей, и радует их', parkD: 'Радует ближайшие дома', waterD: 'Даёт воду всем зданиям в своём круге', powerD: 'Свет для 10 домов. Немного шумит', schoolD: 'Очень радует семьи рядом', dozeD: 'Убирает деревья, камни и здания',
      pop: 'Жители', hap: 'Радость', money: 'Деньги', powerH: 'Свет', dayOf: 'День {n}/{m}', chapter: 'Глава {n}', shops: 'Работают магазины', cash: 'Деньги',
      noMoney: 'Не хватает денег', cantBuild: 'Здесь нельзя строить', needRoad: 'Нет дороги в город', needWater: 'Нет воды', needPower: 'Нет света', needCust: 'Мало покупателей',
      residents: 'Жители {n}/{m}', happy: 'Радость {n}%', working: 'Работает!', cost: 'Цена {n}', upkeep: 'Содержание {n}/день', free: 'Бесплатно',
      timeUp: 'Дни закончились', bankrupt: 'В казне пусто', doneIn: 'Готово за {n} дн.', newUnlock: 'Новое: школа!', goalLine: 'Цель:',
    },
    de: {
      title: 'Kleinstadt',
      help: ['Wähle seitlich ein Werkzeug und klicke auf die Karte, um zu bauen. Ziehen für lange Straßen', 'Jedes Gebäude braucht eine Straße zur Stadteinfahrt. Häuser brauchen auch Wasser und Strom', 'Parks, Läden und eine Schule machen Bewohner froh, und frohe Häuser wachsen', 'Schaff das Kapitelziel, bevor die Tage um sind', 'Tasten: Pfeile bewegen, 1–8 Werkzeug, Leertaste bauen, F Tempo'],
      helpTouch: ['Wähle seitlich ein Werkzeug und tippe auf die Karte, um zu bauen. Ziehen für lange Straßen', 'Jedes Gebäude braucht eine Straße zur Stadteinfahrt. Häuser brauchen auch Wasser und Strom', 'Parks, Läden und eine Schule machen Bewohner froh, und frohe Häuser wachsen', 'Schaff das Kapitelziel, bevor die Tage um sind'],
      road: 'Straße', house: 'Haus', shop: 'Laden', park: 'Park', water: 'Wasserturm', power: 'Windrad', school: 'Schule', doze: 'Abreißen',
      roadD: 'Verbindet Gebäude mit der Einfahrt. Über Wasser eine Brücke (25)', houseD: 'Hier wohnen die Leute. Braucht Straße, Wasser und Strom', shopD: 'Verdient Geld, wenn genug Leute in der Nähe wohnen, und freut sie', parkD: 'Macht Häuser in der Nähe froher', waterD: 'Gibt jedem Gebäude im Kreis Wasser', powerD: 'Strom für 10 Häuser. Etwas laut für Nachbarn', schoolD: 'Macht Familien in der Nähe sehr froh', dozeD: 'Entfernt Bäume, Felsen und Gebäude',
      pop: 'Bewohner', hap: 'Freude', money: 'Geld', powerH: 'Strom', dayOf: 'Tag {n}/{m}', chapter: 'Kapitel {n}', shops: 'Aktive Läden', cash: 'Geld',
      noMoney: 'Nicht genug Geld', cantBuild: 'Hier kann man nicht bauen', needRoad: 'Keine Straße zur Stadt', needWater: 'Kein Wasser', needPower: 'Kein Strom', needCust: 'Zu wenig Kunden',
      residents: 'Bewohner {n}/{m}', happy: 'Freude {n}%', working: 'Läuft!', cost: 'Preis {n}', upkeep: 'Unterhalt {n}/Tag', free: 'Gratis',
      timeUp: 'Die Tage sind um', bankrupt: 'Die Stadtkasse ist leer', doneIn: 'Geschafft in {n} Tagen', newUnlock: 'Neu: Schule!', goalLine: 'Ziel:',
    },
  };

  // ---------- מפה ----------
  const inMap = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function genMap(ch) {
    const C = CH[ch], R = U.seeded(7310 + ch * 97);
    const m = [];
    for (let y = 0; y < ROWS; y++) { const row = []; for (let x = 0; x < COLS; x++) row.push({ k: 'grass', v: R() }); m.push(row); }
    const free = (x, y) => inMap(x, y) && m[y][x].k === 'grass' && !(y === ER && x < 3);
    if (C.river) {
      let x = 6 + Math.floor(R() * 3);
      for (let y = 0; y < ROWS; y++) {
        m[y][x].k = 'water';
        if (R() < 0.35 && y < ROWS - 1) { const nx = U.clamp(x + (R() < 0.5 ? -1 : 1), 5, 9); m[y][nx].k = 'water'; x = nx; }
      }
    }
    if (C.lake) {
      const lx = 1 + Math.floor(R() * 3), ly = R() < 0.5 ? 1 : 8;
      for (let y = ly; y < ly + 2; y++) for (let x = lx; x < lx + 2 + (R() < 0.5 ? 1 : 0); x++) m[y][x].k = 'water';
    }
    let n = 0, guard = 0;
    while (n < C.trees && guard++ < 400) {
      const cx = Math.floor(R() * COLS), cy = Math.floor(R() * ROWS);
      for (let i = 0; i < 3 && n < C.trees; i++) { const x = cx + Math.floor(R() * 3) - 1, y = cy + Math.floor(R() * 3) - 1; if (free(x, y)) { m[y][x].k = 'tree'; n++; } }
    }
    n = 0; guard = 0;
    while (n < C.rocks && guard++ < 200) { const x = Math.floor(R() * COLS), y = Math.floor(R() * ROWS); if (free(x, y)) { m[y][x].k = 'rock'; n++; } }
    m[ER][0] = { k: 'road', fixed: true, v: 0 };
    return m;
  }

  // ---------- חישוב העיר ----------
  const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) <= r + 0.01;
  const capFor = h => (h >= 75 ? 8 : h >= 50 ? 6 : 4);
  function recalc(S) {
    const m = S.map, conn = new Set(), q = [[0, ER]];
    conn.add(ER * COLS);
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of N4) {
        const nx = x + dx, ny = y + dy, id = ny * COLS + nx;
        if (inMap(nx, ny) && !conn.has(id) && (m[ny][nx].k === 'road' || m[ny][nx].k === 'bridge')) { conn.add(id); q.push([nx, ny]); }
      }
    }
    S.conn = conn;
    const B = S.blds;
    for (const b of B) b.road = N4.some(([dx, dy]) => conn.has((b.y + dy) * COLS + (b.x + dx)) && inMap(b.x + dx, b.y + dy));
    const towers = B.filter(b => b.type === 'water' && b.road), plants = B.filter(b => b.type === 'power' && b.road);
    S.supply = plants.length * 10; S.demand = 0;
    let left = S.supply;
    for (const b of B) {
      b.wat = towers.some(t => near(t, b, RANGE.water));
      const need = NEED_POW[b.type] || 0;
      if (need) { S.demand += need; if (b.road && left >= need) { b.pow = true; left -= need; } else b.pow = false; } else b.pow = true;
    }
    for (const b of B) if (b.type === 'house') {
      let h = 42, parks = 0;
      for (const o of B) {
        if (o === b || !o.road) continue;
        if (o.type === 'park' && parks < 2 && near(o, b, RANGE.park)) { h += 17; parks++; }
      }
      if (B.some(o => o.type === 'shop' && o.work && near(o, b, RANGE.shop))) h += 12;
      if (B.some(o => o.type === 'school' && o.work && near(o, b, RANGE.school))) h += 22;
      if (B.some(o => o.type === 'power' && near(o, b, RANGE.power))) h -= 22;
      b.hap = U.clamp(h, 5, 100);
      b.work = b.road && b.wat && b.pow;
      b.cap = capFor(b.hap);
    }
    for (const b of B) {
      if (b.type === 'shop') { b.cust = B.reduce((s, o) => s + (o.type === 'house' && near(o, b, 4) ? o.res : 0), 0); b.work = b.road && b.pow && b.cust >= 6; }
      else if (b.type === 'school') b.work = b.road && b.pow && b.wat;
      else if (b.type !== 'house') b.work = b.road;
    }
    let pop = 0, hs = 0;
    for (const b of B) if (b.type === 'house') { pop += b.res; hs += b.hap * b.res; }
    S.pop = pop; S.hap = pop ? Math.round(hs / pop) : 0;
    S.shopsOK = B.filter(b => b.type === 'shop' && b.work).length;
  }
  function goalsMet(S) {
    const C = CH[S.ch];
    return S.pop >= C.pop && (!C.hap || S.hap >= C.hap) && (!C.shops || S.shopsOK >= C.shops) && (!C.cash || S.money >= C.cash);
  }

  // ---------- פעולות (גם השחקן וגם הבוט) ----------
  const QUIET = { sfx() {}, tone() {}, noise() {}, burst() {}, float() {}, msg() {}, shake() {}, t: k => k };
  function err(g, S, key) { if (S.quiet) return false; if (S.t - S.errT < 0.4) return false; S.errT = S.t; g.sfx('error'); g.msg(g.t(key), 1000, '#ffb3a8'); return false; }
  function bldAt(S, x, y) { const c = S.map[y][x]; return c.k === 'b' ? c.b : null; }
  function build(g, S, tool, x, y) {
    if (!inMap(x, y)) return false;
    const c = S.map[y][x], px = MX + x * T + T / 2, py = MY + y * T + T / 2;
    if (!unlocked(tool, S.ch)) return err(g, S, 'locked');
    if (tool === 'doze') {
      if (c.fixed || c.k === 'grass' || c.k === 'water') return false;
      const cost = c.k === 'tree' ? 3 : c.k === 'rock' ? 10 : 0;
      if (S.money < cost) return err(g, S, 'noMoney');
      S.money -= cost;
      if (c.k === 'b') { const b = c.b; S.money += Math.floor(COST[b.type] / 2); S.blds.splice(S.blds.indexOf(b), 1); }
      const was = c.k;
      c.k = was === 'bridge' ? 'water' : 'grass'; delete c.b;
      if (!S.quiet) { g.sfx('break'); g.burst(px, py, { n: 14, color: was === 'tree' ? ['#3f8f3a', '#6a4a2a'] : ['#c9b79c', '#8a7a66', '#ddd'], speed: 2.5, life: 30 }); }
      recalc(S); return true;
    }
    if (tool === 'road') {
      if (c.k !== 'grass' && c.k !== 'water') return false;
      const cost = c.k === 'water' ? 25 : COST.road;
      if (S.money < cost) return err(g, S, 'noMoney');
      S.money -= cost; c.k = c.k === 'water' ? 'bridge' : 'road'; c.pop = S.t;
      if (!S.quiet) { g.sfx('place', { p: 1.3 }); g.burst(px, py, { n: 6, color: ['#9aa3ad', '#d6dbe0'], speed: 1.5, life: 20, gravity: 0 }); }
      recalc(S); return true;
    }
    if (c.k !== 'grass') return err(g, S, 'cantBuild');
    if (S.money < COST[tool]) return err(g, S, 'noMoney');
    S.money -= COST[tool];
    const b = { type: tool, x, y, id: S.nextId++, res: 0, hap: 50, cap: 4, road: false, wat: false, pow: false, work: false, born: S.t, grow: 0, hue: Math.floor((x * 7 + y * 13 + S.nextId * 5) % 6) };
    c.k = 'b'; c.b = b; S.blds.push(b);
    recalc(S);
    if (!S.quiet) {
      g.sfx('place'); g.tone({ f: 520, f2: 780, dur: 0.12, type: 'triangle', vol: 0.12, delay: 0.05 });
      g.burst(px, py + 10, { n: 16, color: ['#ffd166', '#fff', '#a8e6a1'], speed: 3, life: 30 });
      g.float(px, py - 20, '-' + COST[tool], { color: '#ffd166', size: 18 });
    }
    return true;
  }

  // ---------- עדכון ----------
  function simStep(g, S, dt) {
    S.t += dt;
    S.dayT += dt;
    // תושבים נכנסים ויוצאים
    for (const b of S.blds) {
      b.grow += dt;
      if (b.type !== 'house') continue;
      const target = b.work ? b.cap : 0;
      if (b.res < target && b.grow > 1.1) { b.res++; b.grow = 0; b.bump = S.t; S.dirty = true; }
      else if (b.res > target && b.grow > 1.6) { b.res--; b.grow = 0; S.dirty = true; }
    }
    if (S.dirty) { S.dirty = false; recalc(S); }
    if (S.dayT >= DAY) {
      S.dayT -= DAY; S.day++;
      const tax = Math.round(S.pop * (0.8 + S.hap / 100));
      let inc = tax, up = 0;
      for (const b of S.blds) { if (b.type === 'shop' && b.work) inc += 10; up += UPKEEP[b.type] || 0; }
      S.money += inc - up; S.lastInc = inc - up;
      if (!S.quiet && inc - up) { g.float(140, 52, (inc - up >= 0 ? '+' : '') + (inc - up), { color: inc - up >= 0 ? '#8dffa0' : '#ff9a8a', size: 20 }); if (inc - up > 0) g.sfx('coin', { p: 0.9 }); }
      recalc(S);
    }
    // מכוניות קטנות
    const want = Math.min(10, Math.floor(S.pop / 10) + (S.conn.size > 3 ? 1 : 0));
    while (S.cars.length < want) { const ids = [...S.conn]; const id = ids[Math.floor(Math.random() * ids.length)]; S.cars.push({ x: id % COLS, y: Math.floor(id / COLS), px: id % COLS, py: Math.floor(id / COLS), f: 1, c: U.pick(['#e8402f', '#2f8fd8', '#f0c02a', '#fff', '#8e5bd8']) }); }
    if (S.cars.length > want) S.cars.length = want;
    for (const car of S.cars) {
      car.f += dt * 1.6;
      if (car.f >= 1) {
        car.f = 0; car.px = car.x; car.py = car.y;
        const opts = N4.map(([dx, dy]) => [car.x + dx, car.y + dy]).filter(([x, y]) => S.conn.has(y * COLS + x) && inMap(x, y));
        if (!S.conn.has(car.y * COLS + car.x) || !opts.length) { car.f = 1; continue; }
        const fw = opts.filter(([x, y]) => x !== car.lx || y !== car.ly);
        const [nx, ny] = (fw.length ? fw : opts)[Math.floor(Math.random() * (fw.length ? fw.length : opts.length))];
        car.lx = car.x; car.ly = car.y; car.x = nx; car.y = ny;
      }
    }
  }

  // ---------- הבוט: בונה עיר הגיונית דרך אותן פעולות ----------
  function botStep(g, S) {
    if ((S.botT -= DT * S.speed) > 0) return;
    S.botT = S.botGap;
    const C = CH[S.ch], m = S.map;
    const grassFree = (x, y) => inMap(x, y) && m[y][x].k === 'grass';
    const roadAdj = (x, y) => N4.some(([dx, dy]) => S.conn.has((y + dy) * COLS + x + dx) && inMap(x + dx, y + dy));
    const plan = (x, y) => y === ER || x % 3 === 1;
    const spots = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (grassFree(x, y) && roadAdj(x, y) && !plan(x, y)) spots.push({ x, y });
    const houses = S.blds.filter(b => b.type === 'house');
    const towers = S.blds.filter(b => b.type === 'water');
    const watered = p => towers.some(t => near(t, p, RANGE.water));
    const do_ = (tool, p) => { S.botCursor = p; return build(g, S, tool, p.x, p.y); };
    // מים
    if (S.money >= COST.water && (towers.length === 0 || (houses.some(h => !h.wat) || spots.filter(watered).length < 2) && towers.length < 4)) {
      let best = null, bs = -1;
      for (const p of spots) {
        let sc = 0;
        for (const q of spots) if (q !== p && !watered(q) && near(p, q, RANGE.water)) sc += 1;
        for (const h of houses) if (!h.wat && near(p, h, RANGE.water)) sc += 3;
        if (sc > bs) { bs = sc; best = p; }
      }
      if (best && bs >= 3) { do_('water', best); return; }
    }
    // חשמל
    if (S.money >= COST.power && S.demand + 2 > S.supply) {
      let best = null, bs = -1e9;
      for (const p of spots) { let sc = 0; for (const h of houses) sc -= near(p, h, RANGE.power) ? 5 : 0; for (const q of spots) if (watered(q) && near(p, q, 1.5)) sc -= 1; if (sc > bs) { bs = sc; best = p; } }
      if (best) { do_('power', best); return; }
    }
    // בית ספר
    const needHap = C.hap && S.hap < C.hap + 3;
    if (unlocked('school', S.ch) && S.money >= COST.school + 20 && houses.length >= 5 && S.blds.filter(b => b.type === 'school').length < (needHap ? Math.ceil(houses.length / 7) : 1) && S.supply - S.demand >= 2) {
      const best = spots.filter(watered).sort((a, b) => houses.filter(h => near(h, b, RANGE.school)).length - houses.filter(h => near(h, a, RANGE.school)).length)[0];
      if (best) { do_('school', best); return; }
    }
    // חנויות
    const wantShops = Math.max(C.shops || 0, Math.floor(houses.length / 5));
    if (S.money >= COST.shop + 10 && S.blds.filter(b => b.type === 'shop').length < wantShops && S.supply - S.demand >= 2) {
      const best = spots.sort((a, b) => houses.filter(h => near(h, b, 4)).length - houses.filter(h => near(h, a, 4)).length)[0];
      if (best && houses.filter(h => near(h, best, 4)).length >= 2) { do_('shop', best); return; }
    }
    // פארקים כשהשמחה נמוכה
    const sad = houses.filter(h => h.hap < 70 && h.work);
    if (S.money >= COST.park + 25 && sad.length >= (needHap ? 1 : 2) && S.blds.filter(b => b.type === 'park').length < houses.length / (needHap ? 1.2 : 2.5)) {
      let best = null, bs = 0;
      for (const p of spots) { const sc = sad.filter(h => near(h, p, RANGE.park)).length - (watered(p) ? 0.5 : 0); if (sc > bs) { bs = sc; best = p; } }
      if (best && bs >= (needHap ? 1 : 2)) { do_('park', best); return; }
    }
    if (needHap && S.pop >= C.pop) return;
    // בתים
    if (S.money >= COST.house && S.supply - S.demand >= 1) {
      const p = spots.filter(watered).sort((a, b) => Math.abs(a.y - ER) + a.x * 0.3 - Math.abs(b.y - ER) - b.x * 0.3)[0];
      if (p) { do_('house', p); return; }
    }
    // כבישים: שדרה לאורך שורת הכניסה ורחובות כל 3 עמודות
    if (S.money >= COST.road + 30 || (spots.length < 3 && S.money >= 25)) {
      let best = null, bd = 1e9;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const k = m[y][x].k;
        if (!plan(x, y) || (k !== 'grass' && k !== 'water' && k !== 'tree' && k !== 'rock')) continue;
        if (!roadAdj(x, y)) continue;
        const d = Math.abs(x - 1) + Math.abs(y - ER) * 0.8 + (k === 'water' ? 3 : 0) + (k === 'tree' ? 1 : 0) + (k === 'rock' ? 2 : 0);
        if (d < bd) { bd = d; best = { x, y, k }; }
      }
      if (best) { if (best.k === 'tree' || best.k === 'rock') do_('doze', best); else do_('road', best); }
    }
  }

  // ---------- ציור ----------
  const ROOF = ['#e8574a', '#3f7fd8', '#e89a2f', '#8e5bd8', '#2fa58a', '#d94f7a'];
  function tileXY(x, y) { return [MX + x * T, MY + y * T]; }
  function drawGround(ctx, S, t) {
    const m = S.map;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const [px, py] = tileXY(x, y), c = m[y][x];
      ctx.fillStyle = (x + y) % 2 ? '#7cc45e' : '#83cb64';
      ctx.fillRect(px, py, T, T);
      if (c.v > 0.75 && c.k === 'grass') { ctx.fillStyle = '#6fb552'; ctx.fillRect(px + 10 + c.v * 20, py + 12, 3, 6); ctx.fillRect(px + 30 - c.v * 10, py + 30, 3, 5); }
      if (c.v > 0.92 && c.k === 'grass') { ctx.fillStyle = '#fff6a8'; U.circle(ctx, px + 34, py + 14, 2.5); ctx.fill(); }
    }
    // מים
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = m[y][x];
      if (c.k !== 'water' && c.k !== 'bridge') continue;
      const [px, py] = tileXY(x, y);
      ctx.fillStyle = '#4aa8de'; ctx.fillRect(px, py, T, T);
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) { const yy = py + 14 + i * 18, o = Math.sin(t * 2 + x + y + i) * 4; ctx.beginPath(); ctx.moveTo(px + 8 + o, yy); ctx.quadraticCurveTo(px + 16 + o, yy - 4, px + 24 + o, yy); ctx.stroke(); }
      for (const [dx, dy] of N4) { const nx = x + dx, ny = y + dy; if (inMap(nx, ny) && m[ny][nx].k !== 'water' && m[ny][nx].k !== 'bridge') { ctx.fillStyle = '#e6d39a'; if (dx === 1) ctx.fillRect(px + T - 4, py, 4, T); if (dx === -1) ctx.fillRect(px, py, 4, T); if (dy === 1) ctx.fillRect(px, py + T - 4, T, 4); if (dy === -1) ctx.fillRect(px, py, T, 4); } }
    }
  }
  function roadAt(m, x, y) { return inMap(x, y) && (m[y][x].k === 'road' || m[y][x].k === 'bridge'); }
  function drawRoads(ctx, S) {
    const m = S.map;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = m[y][x];
      if (c.k !== 'road' && c.k !== 'bridge') continue;
      const [px, py] = tileXY(x, y), cx = px + T / 2, cy = py + T / 2, w = 30;
      const L = roadAt(m, x - 1, y) || (x === 0 && y === ER), R = roadAt(m, x + 1, y), Up = roadAt(m, x, y - 1), D = roadAt(m, x, y + 1);
      if (c.k === 'bridge') { ctx.fillStyle = '#a0703c'; ctx.fillRect(px + 4, py + 4, T - 8, T - 8); ctx.fillStyle = '#7a5028'; for (let i = 0; i < 4; i++) ctx.fillRect(px + 6 + i * 10, py + 4, 3, T - 8); }
      ctx.fillStyle = c.k === 'bridge' ? 'rgba(80,86,96,.85)' : '#5d6470';
      ctx.fillRect(cx - w / 2, cy - w / 2, w, w);
      if (L) ctx.fillRect(px, cy - w / 2, T / 2, w);
      if (R) ctx.fillRect(cx, cy - w / 2, T / 2, w);
      if (Up) ctx.fillRect(cx - w / 2, py, w, T / 2);
      if (D) ctx.fillRect(cx - w / 2, cy, w, T / 2);
      ctx.strokeStyle = '#f4f1c9'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
      ctx.beginPath();
      if (L || R) { ctx.moveTo(L ? px : cx, cy); ctx.lineTo(R ? px + T : cx, cy); }
      if (Up || D) { ctx.moveTo(cx, Up ? py : cy); ctx.lineTo(cx, D ? py + T : cy); }
      ctx.stroke(); ctx.setLineDash([]);
      if (c.fixed) {
        ctx.fillStyle = '#3a8f4a'; U.rr(ctx, px + 2, py - 2, 26, 16, 3); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(px + 8, py + 6); ctx.lineTo(px + 20, py + 6); ctx.lineTo(px + 20, py + 2); ctx.lineTo(px + 26, py + 6); ctx.lineTo(px + 20, py + 10); ctx.lineTo(px + 20, py + 7); ctx.fill();
      }
    }
  }
  function drawTree(ctx, px, py, v, t) {
    const sw = Math.sin(t * 1.5 + v * 9) * 1.5;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(px + 24, py + 38, 14, 5, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#7a4f2a'; ctx.fillRect(px + 21, py + 24, 6, 14);
    ctx.fillStyle = '#2f8a3a'; U.circle(ctx, px + 24 + sw, py + 20, 13); ctx.fill();
    ctx.fillStyle = '#3fa64a'; U.circle(ctx, px + 19 + sw, py + 16, 8); ctx.fill(); U.circle(ctx, px + 29 + sw, py + 18, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.2)'; U.circle(ctx, px + 20 + sw, py + 12, 4); ctx.fill();
  }
  function drawRock(ctx, px, py) {
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(px + 23, py + 36, 15, 5, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#8a8f98'; ctx.beginPath(); ctx.moveTo(px + 8, py + 36); ctx.lineTo(px + 14, py + 18); ctx.lineTo(px + 26, py + 12); ctx.lineTo(px + 38, py + 22); ctx.lineTo(px + 40, py + 36); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b0b5bd'; ctx.beginPath(); ctx.moveTo(px + 15, py + 20); ctx.lineTo(px + 26, py + 14); ctx.lineTo(px + 24, py + 26); ctx.closePath(); ctx.fill();
  }
  function lit(S) { const ph = (S.t / (DAY * 3)) % 1; return ph > 0.62 && ph < 0.95; }
  function nightA(S) { const ph = (S.t / (DAY * 3)) % 1; return ph < 0.55 ? 0 : ph < 0.65 ? (ph - 0.55) * 3 : ph < 0.88 ? 0.3 : ph < 0.98 ? (0.98 - ph) * 3 : 0; }
  function drawHouse(ctx, px, py, tier, roof, light, sc) {
    const cx = px + T / 2;
    ctx.save(); ctx.translate(cx, py + T - 6); ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, 2, 20, 5, 0, 0, 6.3); ctx.fill();
    const w = tier === 2 ? 34 : tier === 1 ? 32 : 28, h = tier === 2 ? 30 : tier === 1 ? 20 : 16;
    ctx.fillStyle = '#fbeedd'; ctx.fillRect(-w / 2, -h, w, h);
    ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(w / 2 - 6, -h, 6, h);
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(-w / 2 - 4, -h); ctx.lineTo(0, -h - 15); ctx.lineTo(w / 2 + 4, -h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.moveTo(-w / 2 - 4, -h); ctx.lineTo(0, -h - 15); ctx.lineTo(-2, -h); ctx.closePath(); ctx.fill();
    if (tier >= 1) { ctx.fillStyle = '#8a5a3a'; ctx.fillRect(w / 4, -h - 14, 5, 9); }
    ctx.fillStyle = '#9a6a3a'; ctx.fillRect(-4, -11, 8, 11);
    ctx.fillStyle = light ? '#ffe27a' : '#7fc7f0';
    ctx.fillRect(-w / 2 + 4, -h + 4, 7, 6); ctx.fillRect(w / 2 - 11, -h + 4, 7, 6);
    if (tier === 2) { ctx.fillRect(-w / 2 + 4, -h + 15, 7, 6); ctx.fillRect(w / 2 - 11, -h + 15, 7, 6); ctx.fillStyle = '#ff7aa8'; for (let i = 0; i < 4; i++) { U.circle(ctx, -w / 2 + 2 + i * 4, -1, 2); ctx.fill(); } }
    ctx.restore();
  }
  function drawShop(ctx, px, py, work, light) {
    const x = px + 5, y = py + 12, w = T - 10, h = 28;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(px + T / 2, py + T - 4, 20, 5, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#f3e3c3'; ctx.fillRect(x, y, w, h);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e8402f'; ctx.fillRect(x - 2 + i * (w + 4) / 6, y - 4, (w + 4) / 6, 9); }
    ctx.fillStyle = light ? '#ffe27a' : '#9fd8f2'; ctx.fillRect(x + 4, y + 10, 14, 12);
    ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x + w - 14, y + 10, 10, 18);
    if (work) { ctx.fillStyle = '#ffd166'; U.circle(ctx, x + w - 3, y - 7, 5); ctx.fill(); ctx.fillStyle = '#b07a00'; ctx.fillRect(x + w - 4, y - 10, 2, 6); }
  }
  function drawPark(ctx, px, py, t) {
    ctx.fillStyle = '#5fbf55'; U.rr(ctx, px + 3, py + 3, T - 6, T - 6, 8); ctx.fill();
    ctx.strokeStyle = '#e6d39a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px + 6, py + T - 10); ctx.quadraticCurveTo(px + T / 2, py + T / 2, px + T - 6, py + 12); ctx.stroke();
    ctx.fillStyle = '#7fd4f0'; U.circle(ctx, px + 30, py + 30, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; U.circle(ctx, px + 30, py + 27 - Math.abs(Math.sin(t * 3)) * 4, 2); ctx.fill();
    ctx.fillStyle = '#2f8a3a'; U.circle(ctx, px + 14, py + 15, 8); ctx.fill();
    ctx.fillStyle = '#ff6fa0'; U.circle(ctx, px + 10, py + 33, 2.5); ctx.fill(); ctx.fillStyle = '#ffd166'; U.circle(ctx, px + 16, py + 37, 2.5); ctx.fill();
  }
  function drawTower(ctx, px, py, t) {
    const cx = px + T / 2;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(cx, py + T - 4, 16, 4, 0, 0, 6.3); ctx.fill();
    ctx.strokeStyle = '#6b7380'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 10, py + T - 4); ctx.lineTo(cx - 6, py + 20); ctx.moveTo(cx + 10, py + T - 4); ctx.lineTo(cx + 6, py + 20); ctx.moveTo(cx - 8, py + 32); ctx.lineTo(cx + 8, py + 32); ctx.stroke();
    const gr = ctx.createLinearGradient(cx - 14, 0, cx + 14, 0); gr.addColorStop(0, '#5ec0ef'); gr.addColorStop(1, '#2f84c8');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, py + 14, 15, 11, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx, py + 8 + Math.sin(t * 2) * 1); ctx.quadraticCurveTo(cx + 5, py + 15, cx, py + 18); ctx.quadraticCurveTo(cx - 5, py + 15, cx, py + 8); ctx.fill();
  }
  function drawTurbine(ctx, px, py, t, on) {
    const cx = px + T / 2, hy = py + 12;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(cx, py + T - 4, 10, 3, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#e9eef3'; ctx.beginPath(); ctx.moveTo(cx - 4, py + T - 4); ctx.lineTo(cx - 1.5, hy); ctx.lineTo(cx + 1.5, hy); ctx.lineTo(cx + 4, py + T - 4); ctx.fill();
    ctx.save(); ctx.translate(cx, hy); ctx.rotate(on ? t * 5 : 0.3);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#b8c2cc'; ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI * 2 / 3); ctx.beginPath(); ctx.ellipse(0, -10, 3, 11, 0, 0, 6.3); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = '#ffd166'; U.circle(ctx, cx, hy, 3); ctx.fill();
  }
  function drawSchool(ctx, px, py, light) {
    const x = px + 3, y = py + 16, w = T - 6, h = 26;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(px + T / 2, py + T - 3, 22, 5, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#d9653b'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#b84a26'; ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(px + T / 2, y - 12); ctx.lineTo(x + w + 3, y); ctx.fill();
    ctx.fillStyle = '#ffd166'; U.circle(ctx, px + T / 2, y - 4, 3.5); ctx.fill();
    ctx.fillStyle = light ? '#ffe27a' : '#bfe6f7'; for (let i = 0; i < 3; i++) ctx.fillRect(x + 4 + i * 12, y + 6, 8, 7);
    ctx.fillStyle = '#fff'; ctx.fillRect(px + T / 2 - 4, y + 15, 8, 11);
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + w - 2, y - 2); ctx.lineTo(x + w - 2, y - 16); ctx.stroke();
    ctx.fillStyle = '#4fd1c5'; ctx.fillRect(x + w - 2, y - 16, 9, 6);
  }
  function needIcon(ctx, kind, x, y, t) {
    const bob = Math.sin(t * 4) * 2;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#e8402f'; ctx.lineWidth = 2;
    U.circle(ctx, x, y + bob, 9); ctx.fill(); ctx.stroke();
    if (kind === 'water') { ctx.fillStyle = '#2f8fd8'; ctx.beginPath(); ctx.moveTo(x, y - 6 + bob); ctx.quadraticCurveTo(x + 6, y + 2 + bob, x, y + 5 + bob); ctx.quadraticCurveTo(x - 6, y + 2 + bob, x, y - 6 + bob); ctx.fill(); }
    else if (kind === 'power') { ctx.fillStyle = '#f0b400'; ctx.beginPath(); ctx.moveTo(x + 2, y - 7 + bob); ctx.lineTo(x - 4, y + 1 + bob); ctx.lineTo(x, y + 1 + bob); ctx.lineTo(x - 2, y + 7 + bob); ctx.lineTo(x + 4, y - 1 + bob); ctx.lineTo(x, y - 1 + bob); ctx.fill(); }
    else if (kind === 'road') { ctx.fillStyle = '#5d6470'; ctx.fillRect(x - 6, y - 3 + bob, 12, 6); ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y - 0.5 + bob, 6, 1); }
    else { ctx.fillStyle = '#e8402f'; ctx.font = '900 12px Heebo, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', x, y + 1 + bob); }
  }
  function drawBuilding(ctx, S, b, t, showNeeds) {
    const [px, py] = tileXY(b.x, b.y), age = S.t - b.born;
    const sc = age < 0.35 ? U.ease.back(Math.min(1, age / 0.35)) : 1;
    const bump = b.bump && S.t - b.bump < 0.25 ? 1 + Math.sin((S.t - b.bump) / 0.25 * Math.PI) * 0.08 : 1;
    const L = lit(S) && b.work;
    ctx.save();
    if (sc !== 1 || bump !== 1) { ctx.translate(px + T / 2, py + T); ctx.scale(sc * bump, sc * bump); ctx.translate(-px - T / 2, -py - T); }
    if (b.type === 'house') drawHouse(ctx, px, py, b.cap >= 8 && b.res >= 7 ? 2 : b.cap >= 6 && b.res >= 5 ? 1 : 0, ROOF[b.hue], L, 1);
    else if (b.type === 'shop') drawShop(ctx, px, py, b.work, L);
    else if (b.type === 'park') drawPark(ctx, px, py, t);
    else if (b.type === 'water') drawTower(ctx, px, py, t);
    else if (b.type === 'power') drawTurbine(ctx, px, py, t, b.work);
    else if (b.type === 'school') drawSchool(ctx, px, py, L);
    ctx.restore();
    if (showNeeds && age > 1.2) {
      const need = !b.road ? 'road' : b.type === 'house' && !b.wat ? 'water' : (NEED_POW[b.type] && !b.pow) ? 'power' : b.type === 'school' && !b.wat ? 'water' : b.type === 'shop' && !b.work ? 'cust' : null;
      if (need) needIcon(ctx, need, px + T - 8, py + 6, t + b.id);
      else if (b.type === 'house' && b.res > 0) {
        ctx.fillStyle = b.hap >= 75 ? '#3fd16b' : b.hap >= 50 ? '#ffd166' : '#ff8a6a';
        U.circle(ctx, px + T - 7, py + 7, 5); ctx.fill();
      }
    }
  }
  function drawCars(ctx, S) {
    for (const c of S.cars) {
      const f = U.ease.inOut(Math.min(1, c.f)), x = U.lerp(c.px, c.x, f), y = U.lerp(c.py, c.y, f);
      const px = MX + x * T + T / 2, py = MY + y * T + T / 2, horiz = c.x !== c.px;
      ctx.save(); ctx.translate(px, py); if (!horiz) ctx.rotate(Math.PI / 2);
      ctx.fillStyle = c.c; U.rr(ctx, -7, -4, 14, 8, 3); ctx.fill();
      ctx.fillStyle = 'rgba(120,190,240,.9)'; ctx.fillRect(-2, -3, 4, 6);
      ctx.restore();
    }
  }
  function wrap(ctx, s, size, maxW, weight) {
    ctx.font = (weight || 600) + ' ' + size + 'px Heebo, Arial, sans-serif';
    const words = String(s).split(' '), lines = []; let cur = '';
    for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width <= maxW || !cur) cur = tt; else { lines.push(cur); cur = w; } }
    if (cur) lines.push(cur);
    return lines;
  }
  function toolIcon(ctx, tool, cx, cy, t) {
    const px = cx - T / 2, py = cy - T / 2 - 4;
    if (tool === 'road') { ctx.fillStyle = '#5d6470'; ctx.fillRect(cx - 18, cy - 9, 36, 18); ctx.fillStyle = '#f4f1c9'; for (let i = 0; i < 3; i++) ctx.fillRect(cx - 15 + i * 12, cy - 1, 7, 2); }
    else if (tool === 'house') drawHouse(ctx, px, py, 1, '#e8574a', false, 0.9);
    else if (tool === 'shop') drawShop(ctx, px, py - 2, true, false);
    else if (tool === 'park') { ctx.save(); ctx.translate(cx, cy); ctx.scale(0.8, 0.8); drawPark(ctx, -T / 2, -T / 2, t); ctx.restore(); }
    else if (tool === 'water') drawTower(ctx, px, py, t);
    else if (tool === 'power') drawTurbine(ctx, px, py, t, true);
    else if (tool === 'school') drawSchool(ctx, px, py - 2, false);
    else { ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.5); ctx.fillStyle = '#ffd166'; ctx.fillRect(-4, -16, 8, 22); ctx.fillStyle = '#9aa3ad'; U.rr(ctx, -12, 4, 24, 12, 3); ctx.fill(); ctx.restore(); }
  }
  const toolRect = i => ({ x: TBX + (i % 2) * 108, y: TBY + Math.floor(i / 2) * 76, w: 102, h: 70 });
  const SPEED_R = { x: 728, y: 14, w: 60, h: 54 };
  function drawToolbar(g, ctx, S, t) {
    TOOLS.forEach((tool, i) => {
      const R = toolRect(i), on = S.tool === tool, lock = !unlocked(tool, S.ch);
      ctx.fillStyle = on ? 'rgba(255,209,102,.95)' : 'rgba(255,255,255,.12)';
      U.rr(ctx, R.x, R.y, R.w, R.h, 12); ctx.fill();
      if (on) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.save(); if (lock) ctx.globalAlpha = 0.35;
      toolIcon(ctx, tool, R.x + R.w / 2, R.y + 28, t);
      ctx.restore();
      g.text(ctx, lock ? '🔒' : g.t(tool), R.x + R.w / 2, R.y + 58, { size: 13, color: on ? '#3a2a00' : '#fff', maxW: R.w - 8, weight: 800 });
      g.text(ctx, String(i + 1), R.x + 10, R.y + 11, { size: 11, color: on ? '#7a5a00' : 'rgba(255,255,255,.5)' });
    });
    // לוח מידע
    const P = { x: TBX, y: 392, w: 210, h: 198 };
    ctx.fillStyle = 'rgba(0,0,0,.3)'; U.rr(ctx, P.x, P.y, P.w, P.h, 12); ctx.fill();
    const cur = S.cur, b = cur && inMap(cur.x, cur.y) ? bldAt(S, cur.x, cur.y) : null;
    const cx = P.x + P.w / 2;
    if (b) {
      g.text(ctx, g.t(b.type), cx, P.y + 22, { size: 18, color: '#ffd166' });
      const lines = [];
      if (b.type === 'house') { lines.push([g.t('residents', { n: b.res, m: b.cap }), '#fff']); lines.push([g.t('happy', { n: Math.round(b.hap) }), b.hap >= 75 ? '#8dffa0' : b.hap >= 50 ? '#ffe08a' : '#ffb3a8']); }
      if (b.type === 'shop') lines.push([g.t('pop') + ': ' + (b.cust || 0) + '/6', '#fff']);
      if (!b.road) lines.push([g.t('needRoad'), '#ffb3a8']);
      else if ((b.type === 'house' || b.type === 'school') && !b.wat) lines.push([g.t('needWater'), '#ffb3a8']);
      else if (NEED_POW[b.type] && !b.pow) lines.push([g.t('needPower'), '#ffb3a8']);
      else if (b.type === 'shop' && !b.work) lines.push([g.t('needCust'), '#ffb3a8']);
      else lines.push([g.t('working'), '#8dffa0']);
      if (UPKEEP[b.type]) lines.push([g.t('upkeep', { n: UPKEEP[b.type] }), 'rgba(255,255,255,.7)']);
      lines.forEach((l, i) => g.text(ctx, l[0], cx, P.y + 56 + i * 28, { size: 15, color: l[1], maxW: P.w - 14, weight: 700 }));
    } else {
      const tool = S.tool;
      g.text(ctx, g.t(tool), cx, P.y + 22, { size: 18, color: '#ffd166' });
      const ls = wrap(ctx, g.t(tool + 'D'), 14, P.w - 20, 600);
      ls.slice(0, 4).forEach((l, i) => g.text(ctx, l, cx, P.y + 52 + i * 21, { size: 14, color: '#e8f0ff', weight: 600 }));
      g.text(ctx, COST[tool] ? g.t('cost', { n: COST[tool] }) : g.t('free'), cx, P.y + 148, { size: 16, color: S.money >= COST[tool] ? '#8dffa0' : '#ffb3a8' });
      if (UPKEEP[tool]) g.text(ctx, g.t('upkeep', { n: UPKEEP[tool] }), cx, P.y + 174, { size: 13, color: 'rgba(255,255,255,.7)', weight: 600 });
    }
  }
  function drawTop(g, ctx, S, t) {
    ctx.fillStyle = 'rgba(0,0,0,.28)'; U.rr(ctx, 12, 10, 708, 62, 12); ctx.fill();
    const C = CH[S.ch];
    g.text(ctx, g.t('chapter', { n: S.ch }), 74, 28, { size: 16, color: '#ffd166' });
    g.text(ctx, g.t('dayOf', { n: Math.min(S.day, C.days), m: C.days }), 74, 52, { size: 15, color: S.day > C.days * 0.8 ? '#ffb3a8' : '#fff', weight: 700 });
    const goals = [['pop', S.pop, C.pop, '']];
    if (C.hap) goals.push(['hap', S.hap, C.hap, '%']);
    if (C.shops) goals.push(['shops', S.shopsOK, C.shops, '']);
    if (C.cash) goals.push(['cash', S.money, C.cash, '']);
    const gw = 560 / goals.length;
    goals.forEach((gg, i) => {
      const x = 150 + i * gw, done = gg[1] >= gg[2], f = U.clamp(gg[1] / gg[2], 0, 1);
      g.text(ctx, (i === 0 ? g.t('goalLine') + ' ' : '') + g.t(gg[0]) + ' ' + Math.max(0, Math.round(gg[1])) + gg[3] + ' / ' + gg[2] + gg[3], x + gw / 2 - 6, 28, { size: 14, color: done ? '#8dffa0' : '#fff', maxW: gw - 14, weight: 700 });
      ctx.fillStyle = 'rgba(255,255,255,.15)'; U.rr(ctx, x + 4, 44, gw - 20, 14, 7); ctx.fill();
      ctx.fillStyle = done ? '#3fd16b' : '#ffd166'; U.rr(ctx, x + 4, 44, Math.max(14, (gw - 20) * f), 14, 7); ctx.fill();
    });
    // מהירות
    const R = SPEED_R, fast = S.speed > 1;
    ctx.fillStyle = fast ? '#ffd166' : 'rgba(255,255,255,.14)'; U.rr(ctx, R.x, R.y, R.w, R.h, 12); ctx.fill();
    ctx.fillStyle = fast ? '#3a2a00' : '#fff';
    for (let i = 0; i < (fast ? 2 : 1); i++) { const ox = R.x + R.w / 2 + (fast ? (i ? 6 : -10) : -4); ctx.beginPath(); ctx.moveTo(ox - 6, R.y + 16); ctx.lineTo(ox + 8, R.y + 27); ctx.lineTo(ox - 6, R.y + 38); ctx.fill(); }
    g.text(ctx, fast ? '×3' : '×1', R.x + R.w / 2, R.y + 46, { size: 11, color: fast ? '#3a2a00' : 'rgba(255,255,255,.7)' });
  }
  function drawPreview(g, ctx, S, t) {
    const c = S.cur;
    if (!c || !inMap(c.x, c.y)) return;
    const [px, py] = tileXY(c.x, c.y), tool = S.tool, cell = S.map[c.y][c.x];
    let ok;
    if (tool === 'road') ok = cell.k === 'grass' || cell.k === 'water';
    else if (tool === 'doze') ok = !cell.fixed && cell.k !== 'grass' && cell.k !== 'water';
    else ok = cell.k === 'grass' && unlocked(tool, S.ch);
    if (RANGE[tool] && ok) {
      ctx.fillStyle = tool === 'power' ? 'rgba(255,120,90,.13)' : tool === 'water' ? 'rgba(80,170,255,.16)' : 'rgba(255,230,120,.14)';
      ctx.strokeStyle = tool === 'power' ? 'rgba(255,120,90,.6)' : tool === 'water' ? 'rgba(120,200,255,.8)' : 'rgba(255,230,120,.7)';
      ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      U.circle(ctx, px + T / 2, py + T / 2, (RANGE[tool] + 0.5) * T); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    }
    if (ok && tool !== 'road' && tool !== 'doze') { ctx.save(); ctx.globalAlpha = 0.6; drawBuilding(ctx, S, { type: tool, x: c.x, y: c.y, born: -9, res: 0, cap: 4, hue: 0, work: true }, t, false); ctx.restore(); }
    ctx.strokeStyle = ok ? 'rgba(255,255,255,.95)' : 'rgba(255,90,80,.95)'; ctx.lineWidth = 3;
    U.rr(ctx, px + 2, py + 2, T - 4, T - 4, 7); ctx.stroke();
  }

  // ---------- התחלת פרק ----------
  function newState(g, ch, quiet) {
    const S = {
      ch, map: genMap(ch), blds: [], nextId: 1, money: CH[ch].money, day: 1, dayT: 0, t: 0, speed: 1,
      tool: 'road', cur: null, drag: null, conn: new Set(), cars: [], pop: 0, hap: 0, supply: 0, demand: 0, shopsOK: 0, lastInc: 0,
      errT: -9, botT: 0.5, botGap: 0.32, quiet: !!quiet, ended: false,
    };
    recalc(S);
    return S;
  }
  function showcase(ch, steps) {
    const S = newState(QUIET, ch, true);
    S.money = 2000;
    for (let i = 0; i < steps; i++) { botStep(QUIET, S); simStep(QUIET, S, DT * 3); if (S.money < 200) S.money += 50; }
    S.speed = 1;
    return S;
  }

  GK.register('tiny-town', {
    w: 800, h: 600, bg: '#2a5a3a', accent: '#ffd166',
    levels: NCH,
    text: TXT,

    init(g) {
      if (g.demo) { g.s = showcase(4, 1600); g.s.demo = true; return; }
      g.s = newState(g, g.level, false);
      g.s.cur = { x: 2, y: ER };
      if (g.level === 3) g.after(0.8, () => { g.msg(g.t('newUnlock'), 1800, '#ffd166'); g.sfx('power'); });
    },

    idle(g) { const S = g.s; if (S && S.demo) { simStep(QUIET, S, DT); if (S.money < 100) S.money += 100; } },

    step(g) {
      const S = g.s, C = CH[S.ch];
      // מקלדת
      const ax = g.axisHit();
      if (ax.x || ax.y) {
        if (!S.cur) S.cur = { x: 2, y: ER };
        S.cur = { x: U.clamp(S.cur.x + ax.x, 0, COLS - 1), y: U.clamp(S.cur.y + ax.y, 0, ROWS - 1) };
        S.kbd = true;
        if (g.key('Space') && (S.tool === 'road' || S.tool === 'doze')) build(g, S, S.tool, S.cur.x, S.cur.y);
      }
      for (let i = 0; i < TOOLS.length; i++) if (g.hit('Digit' + (i + 1))) { S.tool = TOOLS[i]; g.sfx('click'); }
      if ((g.hit('Space') || g.hit('Enter')) && S.cur) build(g, S, S.tool, S.cur.x, S.cur.y);
      if (g.hit('KeyF')) { S.speed = S.speed > 1 ? 1 : 3; g.sfx('click'); }
      if (S.ended) return;
      const n = S.speed;
      for (let i = 0; i < n; i++) simStep(g, S, DT);
      g.hud([[g.t('level'), S.ch + '/' + NCH, '#ffd166'], [g.t('money'), String(S.money), S.money < 0 ? '#ff8a7a' : '#8dffa0'], [g.t('pop'), String(S.pop), '#7fd4ff'], [g.t('hap'), S.hap + '%', S.hap >= 70 ? '#8dffa0' : '#ffe08a'], [g.t('powerH'), S.demand + '/' + S.supply, S.demand > S.supply ? '#ff8a7a' : '#fff']]);
      if (goalsMet(S)) {
        S.ended = true;
        const used = S.day, stars = used <= C.days * 0.5 ? 3 : used <= C.days * 0.75 ? 2 : 1;
        g.burst(MX + COLS * T / 2, MY + ROWS * T / 2, { n: 60, color: ['#ffd166', '#8dffa0', '#7fd4ff', '#ff8ab0'], speed: 6, life: 60 });
        g.after(0.6, () => g.completeLevel(stars, { text: g.t('doneIn', { n: used }) }));
      } else if (S.day > C.days) { S.ended = true; g.end({ result: 'lose', score: null, title: g.t('timeUp') }); }
      else if (S.money < -60) { S.ended = true; g.end({ result: 'lose', score: null, title: g.t('bankrupt') }); }
    },

    bot(g) { const S = g.s; if (!S.ended) botStep(g, S); if (S.speed === 1 && g.frame > 60) S.speed = 3; },

    onPointer(g, type, p) {
      const S = g.s;
      const tx = Math.floor((p.x - MX) / T), ty = Math.floor((p.y - MY) / T);
      const onMap = inMap(tx, ty) && p.x >= MX && p.y >= MY;
      if (type === 'move') {
        if (onMap) { if (!S.cur || S.cur.x !== tx || S.cur.y !== ty) { S.cur = { x: tx, y: ty }; if (p.down && S.drag && (S.tool === 'road' || S.tool === 'doze')) build(g, S, S.tool, tx, ty); } }
        else if (!S.kbd && !p.down) S.cur = null;
        return;
      }
      if (type === 'up') { S.drag = null; return; }
      if (type !== 'down') return;
      S.kbd = false;
      const R = SPEED_R;
      if (p.x >= R.x && p.x <= R.x + R.w && p.y >= R.y && p.y <= R.y + R.h) { S.speed = S.speed > 1 ? 1 : 3; g.sfx('click'); return; }
      for (let i = 0; i < TOOLS.length; i++) { const r = toolRect(i); if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { if (!unlocked(TOOLS[i], S.ch)) { err(g, S, 'locked'); return; } S.tool = TOOLS[i]; g.sfx('click'); return; } }
      if (onMap) { S.cur = { x: tx, y: ty }; S.drag = true; build(g, S, S.tool, tx, ty); }
    },

    draw(g, ctx) {
      const S = g.s, t = S.t;
      ctx.fillStyle = '#2a5a3a'; ctx.fillRect(0, 0, 800, 600);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; U.rr(ctx, MX - 4, MY - 4, COLS * T + 8, ROWS * T + 8, 10); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.rect(MX, MY, COLS * T, ROWS * T); ctx.clip();
      drawGround(ctx, S, t);
      drawRoads(ctx, S);
      drawCars(ctx, S);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const c = S.map[y][x], [px, py] = tileXY(x, y);
        if (c.k === 'tree') drawTree(ctx, px, py, c.v, t);
        else if (c.k === 'rock') drawRock(ctx, px, py);
        else if (c.k === 'b') drawBuilding(ctx, S, c.b, t, !S.demo);
      }
      const na = nightA(S);
      if (na > 0) {
        ctx.fillStyle = 'rgba(20,30,80,' + na + ')'; ctx.fillRect(MX, MY, COLS * T, ROWS * T);
        if (lit(S)) for (const b of S.blds) if (b.work && b.type !== 'park') { const [px, py] = tileXY(b.x, b.y); const gr = ctx.createRadialGradient(px + T / 2, py + T / 2, 2, px + T / 2, py + T / 2, 30); gr.addColorStop(0, 'rgba(255,220,120,.35)'); gr.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = gr; ctx.fillRect(px - 10, py - 10, T + 20, T + 20); }
      }
      if (!S.demo) drawPreview(g, ctx, S, t);
      ctx.restore();
      if (S.demo) return;
      drawTop(g, ctx, S, t);
      drawToolbar(g, ctx, S, t);
    },

    cover(ctx, w, h, k) {
      const S = showcase(4, 2600);
      S.t = 1; for (const b of S.blds) { b.born = -9; b.bump = 0; }
      ctx.fillStyle = '#2a5a3a'; ctx.fillRect(0, 0, w, h);
      ctx.save();
      const sc = Math.max(w / (COLS * T), h / (ROWS * T)) * 1.02;
      ctx.translate(w / 2, h / 2); ctx.scale(sc, sc); ctx.translate(-(MX + COLS * T / 2), -(MY + ROWS * T / 2));
      drawGround(ctx, S, 1); drawRoads(ctx, S); drawCars(ctx, S);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const c = S.map[y][x], [px, py] = tileXY(x, y);
        if (c.k === 'tree') drawTree(ctx, px, py, c.v, 1);
        else if (c.k === 'rock') drawRock(ctx, px, py);
        else if (c.k === 'b') drawBuilding(ctx, S, c.b, 1, false);
      }
      ctx.restore();
      const gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,200,.18)'); gr.addColorStop(1, 'rgba(0,0,0,.12)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    },
  });
})();
