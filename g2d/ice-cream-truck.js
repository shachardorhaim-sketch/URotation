// ============================================================
//  משאית הגלידה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  15 ימי קיץ. בבוקר קונים גיגיות גלידה ושדרוגים, ואז נוסעים במפת העיר ובוחרים
//  איפה לחנות: בית הספר בהפסקה, המשרדים בצהריים, החוף והבריכה כשחם, הפארק אחר
//  הצהריים. בכל מקום אוהבים טעמים אחרים, והקהל משתנה לפי השעה ומזג האוויר.
//  כשחונים: גביע או כוס, כדורים בטעמים הנכונים, תוספת — ומגישים לילד שהזמין.
//  הכסף, המלאי והשדרוגים נשמרים (g.save) מיום ליום.
// ============================================================
(function () {
  'use strict';
  const DT = 1 / 60;
  const DAYS = 15;
  const HOUR = 15;                 // שניות אמיתיות לכל שעה (9:00–18:00)
  const FL = ['vanilla', 'chocolate', 'strawberry', 'mint', 'mango', 'lemon', 'blueberry', 'bubblegum'];
  const FCOL = { vanilla: '#fff1c9', chocolate: '#7a4a2a', strawberry: '#ff8fb1', mint: '#8fe3b8', mango: '#ffb347', lemon: '#fff06b', blueberry: '#8f7bff', bubblegum: '#7fd6ff' };
  const FUNLOCK = { vanilla: 1, chocolate: 1, strawberry: 1, mint: 1, mango: 3, lemon: 5, blueberry: 7, bubblegum: 9 };
  const TUB = 12;                  // מחיר גיגית
  const RATE = 0.3;                // לקוחות לשנייה כשהמקום מלא
  const UPG = [
    { id: 'sprinkles', cost: 30, day: 2 }, { id: 'freezer', cost: 80, day: 3 }, { id: 'cherry', cost: 40, day: 4 },
    { id: 'umbrella', cost: 45, day: 4 }, { id: 'bigTubs', cost: 70, day: 5 }, { id: 'jingle', cost: 60, day: 6 }, { id: 'engine', cost: 50, day: 6 },
  ];
  const TARGET = [0, 50, 90, 85, 60, 115, 120, 130, 100, 125, 140, 135, 130, 105, 145, 150];
  const WEATHER = ['sunny', 'hot', 'cloudy'];
  const WMULT = { sunny: 1, hot: 1.3, cloudy: 0.7 };
  // מפת העיר: צמתים בגריד 3×3 ומקומות על חלק מהם
  const NODES = [[110, 150], [400, 150], [690, 150], [110, 330], [400, 330], [690, 330], [110, 505], [400, 505], [690, 505]];
  const LOCS = [
    { id: 'home', n: 3, fav: [], peaks: [] },
    { id: 'school', n: 0, fav: ['chocolate', 'bubblegum', 'strawberry'], peaks: [[10.5, 0.8, 1], [13.5, 0.5, 0.7]] },
    { id: 'office', n: 2, fav: ['vanilla', 'chocolate', 'lemon'], peaks: [[12.5, 0.8, 1]] },
    { id: 'park', n: 4, fav: ['vanilla', 'mint', 'chocolate'], peaks: [[16, 1.4, 1], [11, 1, 0.45]] },
    { id: 'playground', n: 6, fav: ['bubblegum', 'strawberry', 'vanilla'], peaks: [[10, 1, 0.8], [17, 1, 0.9]] },
    { id: 'beach', n: 8, fav: ['mango', 'lemon', 'strawberry'], peaks: [[14, 2, 1.1]] },
    { id: 'pool', n: 5, fav: ['lemon', 'blueberry', 'mint'], peaks: [[14.5, 2.2, 0.9]] },
  ];
  const EDGES = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8]];
  const LOOKS = [['#ffdbc4', '#5a3825', '#ff8a3d'], ['#c68642', '#1b1b1b', '#7a5cff'], ['#f1c27d', '#e6c27a', '#2fbf8f'], ['#8d5524', '#2b1b10', '#ff5d8f'], ['#ffe0bd', '#b5541c', '#3fa0ff'], ['#e0ac69', '#3b2a1a', '#ffd23f'], ['#ffdbc4', '#1b1b1b', '#56c271']];
  // אזורי מסך ההגשה
  const R_CONE = { x: 16, y: 372, w: 96, h: 104 }, R_CUP = { x: 16, y: 484, w: 96, h: 104 };
  const tubR = i => ({ x: 122 + i * 88, y: 372, w: 82, h: 104 });
  const R_SPR = { x: 656, y: 372, w: 64, h: 104 }, R_CHE = { x: 726, y: 372, w: 64, h: 104 };
  const R_BUILD = { x: 122, y: 486, w: 390, h: 104 }, R_TRASH = { x: 520, y: 486, w: 76, h: 104 }, R_DRIVE = { x: 604, y: 486, w: 186, h: 104 };
  const QX = [398, 318, 238, 158];
  const inR = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  const dist = (a, b, c, d) => Math.hypot(c - a, d - b);

  const T8 = (he, en, ar, es, fr, pt, ru, de) => ({ he, en, ar, es, fr, pt, ru, de });
  const W = {
    title: T8('משאית הגלידה', 'Ice Cream Truck', 'شاحنة الآيس كريم', 'El Camión de Helados', 'Le Camion de Glaces', 'O Caminhão de Sorvete', 'Фургон мороженого', 'Der Eiswagen'),
    day: T8('יום', 'Day', 'اليوم', 'Día', 'Jour', 'Dia', 'День', 'Tag'),
    money: T8('הכנסות', 'Earned', 'الدخل', 'Ganado', 'Gagné', 'Ganho', 'Выручка', 'Verdient'),
    clock: T8('שעה', 'Time', 'الساعة', 'Hora', 'Heure', 'Hora', 'Время', 'Uhrzeit'),
    shopTitle: T8('בוקר במפעל הגלידה', 'Morning at the factory', 'صباح في المصنع', 'Mañana en la fábrica', 'Matin à l’usine', 'Manhã na fábrica', 'Утро на фабрике', 'Morgen in der Fabrik'),
    forecast: T8('תחזית', 'Forecast', 'الطقس', 'Pronóstico', 'Météo', 'Previsão', 'Прогноз', 'Wetter'),
    sunny: T8('שמשי', 'Sunny', 'مشمس', 'Soleado', 'Ensoleillé', 'Ensolarado', 'Солнечно', 'Sonnig'),
    hot: T8('חם מאוד!', 'Very hot!', 'حار جداً!', '¡Mucho calor!', 'Très chaud !', 'Muito quente!', 'Жара!', 'Sehr heiß!'),
    cloudy: T8('מעונן', 'Cloudy', 'غائم', 'Nublado', 'Nuageux', 'Nublado', 'Облачно', 'Bewölkt'),
    target: T8('יעד: {n}', 'Target: {n}', 'الهدف: {n}', 'Meta: {n}', 'Objectif : {n}', 'Meta: {n}', 'Цель: {n}', 'Ziel: {n}'),
    bank: T8('בקופה: {n}', 'Savings: {n}', 'المدخرات: {n}', 'Ahorros: {n}', 'Économies : {n}', 'Economias: {n}', 'Копилка: {n}', 'Erspartes: {n}'),
    freezer: T8('המקפיא ({n}/{m})', 'Freezer ({n}/{m})', 'الثلاجة ({n}/{m})', 'Congelador ({n}/{m})', 'Congélateur ({n}/{m})', 'Freezer ({n}/{m})', 'Морозилка ({n}/{m})', 'Gefrierfach ({n}/{m})'),
    buyTubs: T8('קנה גיגית: {n} מטבעות', 'Buy a tub: {n} coins', 'اشترِ علبة: {n}', 'Comprar tarrina: {n}', 'Acheter un bac : {n}', 'Comprar pote: {n}', 'Купить ведёрко: {n}', 'Wanne kaufen: {n}'),
    upgrades: T8('שדרוגים', 'Upgrades', 'التحسينات', 'Mejoras', 'Améliorations', 'Melhorias', 'Улучшения', 'Upgrades'),
    startDay: T8('צאו לדרך!', 'Hit the road!', 'انطلق!', '¡A la calle!', 'En route !', 'Pé na estrada!', 'В путь!', 'Los geht’s!'),
    owned: T8('✓', '✓', '✓', '✓', '✓', '✓', '✓', '✓'),
    fromDay: T8('מיום {n}', 'Day {n}', 'من اليوم {n}', 'Día {n}', 'Jour {n}', 'Dia {n}', 'С дня {n}', 'Ab Tag {n}'),
    noMoney: T8('אין מספיק כסף', 'Not enough money', 'المال لا يكفي', 'No alcanza el dinero', 'Pas assez d’argent', 'Dinheiro insuficiente', 'Не хватает денег', 'Nicht genug Geld'),
    slotsFull: T8('המקפיא מלא — אין מקום לטעם חדש', 'The freezer is full — no room for a new flavour', 'الثلاجة ممتلئة', 'El congelador está lleno', 'Le congélateur est plein', 'O freezer está cheio', 'Морозилка полная', 'Das Gefrierfach ist voll'),
    drive: T8('🚚 לנסוע', '🚚 Drive', '🚚 قُد', '🚚 Conducir', '🚚 Rouler', '🚚 Dirigir', '🚚 Ехать', '🚚 Fahren'),
    trash: T8('לפח', 'Bin', 'سلة', 'Tirar', 'Jeter', 'Lixo', 'В мусор', 'Weg'),
    chooseSpot: T8('איפה לחנות? לחץ על מקום במפה', 'Where to park? Click a place on the map', 'أين تتوقف؟ انقر على مكان في الخريطة', '¿Dónde aparcar? Haz clic en un lugar', 'Où se garer ? Clique sur un lieu', 'Onde estacionar? Clique num lugar', 'Где встать? Нажми на место на карте', 'Wo parken? Klick auf einen Ort'),
    chooseSpotT: T8('איפה לחנות? הקש על מקום במפה', 'Where to park? Tap a place on the map', 'أين تتوقف؟ المس مكاناً في الخريطة', '¿Dónde aparcar? Toca un lugar', 'Où se garer ? Touche un lieu', 'Onde estacionar? Toque num lugar', 'Где встать? Нажми на место на карте', 'Wo parken? Tippe auf einen Ort'),
    loc_home: T8('המפעל', 'Factory', 'المصنع', 'Fábrica', 'Usine', 'Fábrica', 'Фабрика', 'Fabrik'),
    loc_school: T8('בית הספר', 'School', 'المدرسة', 'Escuela', 'École', 'Escola', 'Школа', 'Schule'),
    loc_office: T8('המשרדים', 'Offices', 'المكاتب', 'Oficinas', 'Bureaux', 'Escritórios', 'Офисы', 'Büros'),
    loc_park: T8('הפארק', 'Park', 'الحديقة', 'Parque', 'Parc', 'Parque', 'Парк', 'Park'),
    loc_playground: T8('גן המשחקים', 'Playground', 'الملعب', 'Juegos', 'Aire de jeux', 'Parquinho', 'Детская площадка', 'Spielplatz'),
    loc_beach: T8('החוף', 'Beach', 'الشاطئ', 'Playa', 'Plage', 'Praia', 'Пляж', 'Strand'),
    loc_pool: T8('הבריכה', 'Pool', 'المسبح', 'Piscina', 'Piscine', 'Piscina', 'Бассейн', 'Freibad'),
    fl_vanilla: T8('וניל', 'Vanilla', 'فانيليا', 'Vainilla', 'Vanille', 'Baunilha', 'Ваниль', 'Vanille'),
    fl_chocolate: T8('שוקולד', 'Chocolate', 'شوكولاتة', 'Chocolate', 'Chocolat', 'Chocolate', 'Шоколад', 'Schoko'),
    fl_strawberry: T8('תות', 'Strawberry', 'فراولة', 'Fresa', 'Fraise', 'Morango', 'Клубника', 'Erdbeere'),
    fl_mint: T8('מנטה', 'Mint', 'نعناع', 'Menta', 'Menthe', 'Menta', 'Мята', 'Minze'),
    fl_mango: T8('מנגו', 'Mango', 'مانجو', 'Mango', 'Mangue', 'Manga', 'Манго', 'Mango'),
    fl_lemon: T8('לימון', 'Lemon', 'ليمون', 'Limón', 'Citron', 'Limão', 'Лимон', 'Zitrone'),
    fl_blueberry: T8('אוכמניות', 'Blueberry', 'توت أزرق', 'Arándano', 'Myrtille', 'Mirtilo', 'Черника', 'Blaubeere'),
    fl_bubblegum: T8('מסטיק', 'Bubblegum', 'علكة', 'Chicle', 'Chewing-gum', 'Chiclete', 'Жвачка', 'Kaugummi'),
    up_sprinkles: T8('סוכריות צבעוניות', 'Sprinkles', 'حلوى ملونة', 'Chispitas', 'Vermicelles', 'Granulado', 'Посыпка', 'Streusel'),
    up_sprinklesD: T8('תוספת +2 בכל הזמנה', '+2 topping on orders', 'إضافة +2 للطلبات', 'Extra de +2', 'Garniture +2', 'Cobertura +2', 'Добавка +2', 'Topping +2'),
    up_cherry: T8('דובדבנים', 'Cherries', 'كرز', 'Cerezas', 'Cerises', 'Cerejas', 'Вишенки', 'Kirschen'),
    up_cherryD: T8('עוד תוספת שאוהבים', 'Another popular topping', 'إضافة محبوبة أخرى', 'Otro extra popular', 'Une autre garniture', 'Outra cobertura', 'Ещё одна добавка', 'Noch ein Topping'),
    up_freezer: T8('מקפיא גדול', 'Big freezer', 'ثلاجة كبيرة', 'Congelador grande', 'Grand congélateur', 'Freezer grande', 'Большая морозилка', 'Großes Gefrierfach'),
    up_freezerD: T8('6 טעמים במקום 4', '6 flavours instead of 4', '6 نكهات بدل 4', '6 sabores en vez de 4', '6 parfums au lieu de 4', '6 sabores em vez de 4', '6 вкусов вместо 4', '6 statt 4 Sorten'),
    up_umbrella: T8('שמשייה', 'Sun umbrella', 'مظلة', 'Sombrilla', 'Parasol', 'Guarda-sol', 'Зонтик', 'Sonnenschirm'),
    up_umbrellaD: T8('מחכים בסבלנות', 'Customers wait longer', 'الزبائن ينتظرون أكثر', 'Esperan más', 'Les clients attendent plus', 'Esperam mais', 'Ждут дольше', 'Kunden warten länger'),
    up_bigTubs: T8('גיגיות ענק', 'Giant tubs', 'علب عملاقة', 'Tarrinas gigantes', 'Bacs géants', 'Potes gigantes', 'Огромные ведёрки', 'Riesenwannen'),
    up_bigTubsD: T8('20 כדורים בגיגית', '20 scoops per tub', '20 كرة في العلبة', '20 bolas por tarrina', '20 boules par bac', '20 bolas por pote', '20 шариков в ведёрке', '20 Kugeln pro Wanne'),
    up_jingle: T8('מנגינה חזקה', 'Loud jingle', 'لحن عالٍ', 'Melodía fuerte', 'Musique forte', 'Música alta', 'Громкая мелодия', 'Laute Melodie'),
    up_jingleD: T8('יותר לקוחות', 'More customers', 'زبائن أكثر', 'Más clientes', 'Plus de clients', 'Mais clientes', 'Больше покупателей', 'Mehr Kunden'),
    up_engine: T8('מנוע מהיר', 'Fast engine', 'محرك سريع', 'Motor rápido', 'Moteur rapide', 'Motor rápido', 'Быстрый мотор', 'Schneller Motor'),
    up_engineD: T8('נוסעים מהר יותר', 'Drive faster', 'قيادة أسرع', 'Conduces más rápido', 'Rouler plus vite', 'Dirigir mais rápido', 'Ехать быстрее', 'Schneller fahren'),
    wrong: T8('אף אחד לא הזמין את זה!', 'Nobody ordered that!', 'لم يطلب أحد هذا!', '¡Nadie pidió eso!', 'Personne n’a commandé ça !', 'Ninguém pediu isso!', 'Никто такое не заказывал!', 'Das hat keiner bestellt!'),
    notMine: T8('זו לא ההזמנה שלי!', "That's not my order!", 'هذا ليس طلبي!', '¡Ese no es mi pedido!', 'Ce n’est pas ma commande !', 'Esse não é meu pedido!', 'Это не мой заказ!', 'Das ist nicht meine Bestellung!'),
    noScoop: T8('נגמר ה{f}!', 'Out of {f}!', 'نفد {f}!', '¡Se acabó {f}!', 'Plus de {f} !', 'Acabou {f}!', '{f} закончилось!', '{f} ist alle!'),
    pickCone: T8('קודם גביע או כוס', 'First a cone or a cup', 'أولاً بسكويتة أو كوب', 'Primero cono o vaso', 'D’abord cornet ou pot', 'Primeiro casquinha ou copo', 'Сначала рожок или стаканчик', 'Erst Waffel oder Becher'),
    tooMany: T8('מקסימום 3 כדורים', 'Max 3 scoops', '3 كرات كحد أقصى', 'Máximo 3 bolas', '3 boules maximum', 'No máximo 3 bolas', 'Не больше 3 шариков', 'Höchstens 3 Kugeln'),
    left: T8('לקוח הלך…', 'A customer left…', 'غادر زبون…', 'Un cliente se fue…', 'Un client est parti…', 'Um cliente foi embora…', 'Покупатель ушёл…', 'Ein Kunde ist gegangen…'),
    closing: T8('18:00 — סוף היום!', '6 PM — the day is over!', '6 مساءً — انتهى اليوم!', '18:00: ¡fin del día!', '18 h — la journée est finie !', '18h — fim do dia!', '18:00 — день окончен!', '18 Uhr — Feierabend!'),
    earned: T8('הרווחת {n} מתוך {m}', 'You earned {n} of {m}', 'ربحت {n} من {m}', 'Ganaste {n} de {m}', 'Tu as gagné {n} sur {m}', 'Você ganhou {n} de {m}', 'Заработано {n} из {m}', 'Verdient: {n} von {m}'),
    dayDone: T8('יום {n} הצליח!', 'Day {n} done!', 'نجح اليوم {n}!', '¡Día {n} logrado!', 'Jour {n} réussi !', 'Dia {n} concluído!', 'День {n} удался!', 'Tag {n} geschafft!'),
    dayFail: T8('לא הגעת ליעד', 'You missed the target', 'لم تصل إلى الهدف', 'No llegaste a la meta', 'Objectif manqué', 'Você não bateu a meta', 'Цель не достигнута', 'Ziel verfehlt'),
    loves: T8('אוהבים:', 'Loves:', 'يحبون:', 'Les gusta:', 'Aiment :', 'Adoram:', 'Любят:', 'Mögen:'),
    gift: T8('סבתא שלחה גיגית במתנה!', 'Grandma sent a free tub!', 'أرسلت الجدة علبة مجاناً!', '¡La abuela envió una tarrina gratis!', 'Mamie a offert un bac !', 'A vovó mandou um pote grátis!', 'Бабушка прислала ведёрко!', 'Oma hat eine Wanne geschenkt!'),
    driving: T8('נוסעים…', 'Driving…', 'في الطريق…', 'Conduciendo…', 'En route…', 'Dirigindo…', 'Едем…', 'Unterwegs…'),
    help: {
      he: ['בבוקר: קנה גיגיות טעמים (כל מקום אוהב טעמים אחרים) ושדרוגים', 'במפה: לחץ על מקום כדי לנסוע. המספר האדום = כמה אנשים יש שם עכשיו', 'כשחונים: גביע או כוס ← כדורים בטעמים ← תוספת ← לחץ על הילד שהזמין', 'מקשים: Q גביע, W כוס, 1–6 טעמים, E/R תוספות, רווח הגשה, X פח, D נסיעה', 'הגע ליעד ההכנסות עד 18:00!'],
      en: ['Morning: buy flavour tubs (each place loves different flavours) and upgrades', 'On the map: click a place to drive there. The red number = how many people are there now', 'Parked: cone or cup → scoops of the right flavours → topping → click the kid who ordered', 'Keys: Q cone, W cup, 1–6 flavours, E/R toppings, Space serve, X bin, D drive', 'Reach the earnings target by 6 PM!'],
      ar: ['صباحاً: اشترِ علب النكهات (كل مكان يحب نكهات مختلفة) والتحسينات', 'في الخريطة: انقر على مكان لتذهب إليه. الرقم الأحمر = عدد الناس هناك الآن', 'عند التوقف: بسكويتة أو كوب ← كرات بالنكهات الصحيحة ← إضافة ← انقر على الطفل', 'المفاتيح: Q بسكويتة، W كوب، 1–6 نكهات، E/R إضافات، المسافة تقديم، X سلة، D قيادة', 'حقق هدف الدخل قبل الساعة 6 مساءً!'],
      es: ['Por la mañana: compra tarrinas de sabores (cada lugar prefiere otros) y mejoras', 'En el mapa: haz clic en un lugar para ir. El número rojo = cuánta gente hay ahora', 'Aparcado: cono o vaso → bolas de los sabores pedidos → extra → clic en el niño', 'Teclas: Q cono, W vaso, 1–6 sabores, E/R extras, Espacio servir, X tirar, D conducir', '¡Alcanza la meta antes de las 18:00!'],
      fr: ['Le matin : achète des bacs de parfums (chaque lieu a ses préférés) et des améliorations', 'Sur la carte : clique sur un lieu pour y aller. Le chiffre rouge = le nombre de gens là-bas', 'Garé : cornet ou pot → boules des bons parfums → garniture → clique sur l’enfant', 'Touches : Q cornet, W pot, 1–6 parfums, E/R garnitures, Espace servir, X jeter, D rouler', 'Atteins l’objectif avant 18 h !'],
      pt: ['De manhã: compre potes de sabores (cada lugar prefere outros) e melhorias', 'No mapa: clique num lugar para ir. O número vermelho = quantas pessoas há lá agora', 'Estacionado: casquinha ou copo → bolas dos sabores certos → cobertura → clique na criança', 'Teclas: Q casquinha, W copo, 1–6 sabores, E/R coberturas, Espaço servir, X lixo, D dirigir', 'Bata a meta até as 18h!'],
      ru: ['Утром: покупай ведёрки вкусов (в каждом месте любят свои) и улучшения', 'На карте: нажми на место, чтобы поехать. Красное число = сколько там сейчас людей', 'На месте: рожок или стаканчик → шарики нужных вкусов → добавка → нажми на ребёнка', 'Клавиши: Q рожок, W стаканчик, 1–6 вкусы, E/R добавки, Пробел подать, X мусор, D ехать', 'Набери цель до 18:00!'],
      de: ['Morgens: Eissorten-Wannen (jeder Ort mag andere) und Upgrades kaufen', 'Auf der Karte: Ort anklicken, um hinzufahren. Die rote Zahl = wie viele Leute gerade dort sind', 'Geparkt: Waffel oder Becher → Kugeln der richtigen Sorten → Topping → das Kind anklicken', 'Tasten: Q Waffel, W Becher, 1–6 Sorten, E/R Toppings, Leertaste servieren, X weg, D fahren', 'Erreiche das Ziel bis 18 Uhr!'],
    },
    helpTouch: {
      he: ['בבוקר: קנה גיגיות טעמים (כל מקום אוהב טעמים אחרים) ושדרוגים', 'במפה: הקש על מקום כדי לנסוע. המספר האדום = כמה אנשים יש שם עכשיו', 'כשחונים: גביע או כוס ← כדורים בטעמים ← תוספת ← הקש על הילד שהזמין', 'הגע ליעד ההכנסות עד 18:00!'],
      en: ['Morning: buy flavour tubs (each place loves different flavours) and upgrades', 'On the map: tap a place to drive there. The red number = how many people are there now', 'Parked: cone or cup → scoops of the right flavours → topping → tap the kid who ordered', 'Reach the earnings target by 6 PM!'],
      ar: ['صباحاً: اشترِ علب النكهات والتحسينات', 'في الخريطة: المس مكاناً لتذهب إليه. الرقم الأحمر = عدد الناس هناك', 'عند التوقف: بسكويتة أو كوب ← كرات ← إضافة ← المس الطفل', 'حقق هدف الدخل قبل 6 مساءً!'],
      es: ['Por la mañana: compra tarrinas de sabores y mejoras', 'En el mapa: toca un lugar para ir. El número rojo = cuánta gente hay', 'Aparcado: cono o vaso → bolas → extra → toca al niño', '¡Alcanza la meta antes de las 18:00!'],
      fr: ['Le matin : achète des bacs de parfums et des améliorations', 'Sur la carte : touche un lieu pour y aller. Le chiffre rouge = le nombre de gens', 'Garé : cornet ou pot → boules → garniture → touche l’enfant', 'Atteins l’objectif avant 18 h !'],
      pt: ['De manhã: compre potes de sabores e melhorias', 'No mapa: toque num lugar para ir. O número vermelho = quantas pessoas há', 'Estacionado: casquinha ou copo → bolas → cobertura → toque na criança', 'Bata a meta até as 18h!'],
      ru: ['Утром: покупай ведёрки вкусов и улучшения', 'На карте: нажми на место, чтобы поехать. Красное число = сколько там людей', 'На месте: рожок или стаканчик → шарики → добавка → нажми на ребёнка', 'Набери цель до 18:00!'],
      de: ['Morgens: Eissorten-Wannen und Upgrades kaufen', 'Auf der Karte: Ort antippen, um hinzufahren. Die rote Zahl = wie viele Leute dort sind', 'Geparkt: Waffel oder Becher → Kugeln → Topping → das Kind antippen', 'Erreiche das Ziel bis 18 Uhr!'],
    },
  };
  const TXT = {};
  for (const L of ['he', 'en', 'ar', 'es', 'fr', 'pt', 'ru', 'de']) { TXT[L] = {}; for (const k in W) TXT[L][k] = W[k][L]; }

  // ---------- נתונים ----------
  const weatherOf = d => WEATHER[[0, 0, 1, 0, 2, 1, 0, 1, 2, 0, 1, 1, 0, 2, 1, 1][d] || 0];
  function demand(loc, h) {
    let v = 0.08;
    for (const [p, w, a] of loc.peaks) v = Math.max(v, a * Math.exp(-Math.pow((h - p) / w, 2)));
    return v;
  }
  const slots = S => (S.up.freezer ? 6 : 4);
  const tubSize = S => (S.up.bigTubs ? 20 : 12);
  const stocked = S => FL.filter(f => (S.stock[f] || 0) > 0);
  const favMult = (S, loc) => loc.fav.length ? 0.45 + 0.55 * loc.fav.filter(f => (S.stock[f] || 0) > 0).length / loc.fav.length : 0;
  const crowd = (S, loc, h) => demand(loc, h) * WMULT[S.weather] * favMult(S, loc);
  const hourNow = S => 9 + S.clock / HOUR;
  function loadProg(g) {
    const p = g.load('prog', null);
    const ok = p && typeof p.bank === 'number' && p.stock && p.up;
    return ok ? p : { bank: 40, stock: {}, up: {} };
  }
  const saveProg = (g, S) => { if (!g.demo && !S.demo) g.save('prog', { bank: S.bank, stock: S.stock, up: S.up }); };

  // ---------- הזמנות ----------
  function newOrder(S, loc) {
    const st = stocked(S).filter(f => S.stock[f] > 0);
    if (!st.length) return null;
    const favs = loc.fav.filter(f => st.includes(f));
    const maxS = S.day <= 1 ? 1 : S.day <= 4 ? 2 : 3;
    const n = 1 + Math.floor(Math.random() * maxS);
    const scoops = [];
    for (let i = 0; i < n; i++) scoops.push(favs.length && Math.random() < 0.7 ? favs[Math.floor(Math.random() * favs.length)] : st[Math.floor(Math.random() * st.length)]);
    const tops = [];
    if (S.up.sprinkles) tops.push('sprinkles');
    if (S.up.cherry) tops.push('cherry');
    const top = tops.length && Math.random() < 0.45 ? tops[Math.floor(Math.random() * tops.length)] : null;
    return { cup: Math.random() < 0.45, scoops, top };
  }
  const priceOf = o => o.scoops.length * 3 + 1 + (o.top ? 2 : 0);
  function sameOrder(a, b) {
    if (!a || !b || a.cup !== b.cup || (a.top || null) !== (b.top || null) || a.scoops.length !== b.scoops.length) return false;
    const x = a.scoops.slice().sort().join(), y = b.scoops.slice().sort().join();
    return x === y;
  }

  // ---------- פעולות ----------
  const act = {
    buyTub(g, f) {
      const S = g.s;
      if (S.phase !== 'shop' || FUNLOCK[f] > S.day) return;
      const have = stocked(S);
      if (!have.includes(f) && have.length >= slots(S)) { g.msg(g.t('slotsFull'), 1200, '#ffb3a8'); g.sfx('error'); return; }
      if (S.bank < TUB) { g.msg(g.t('noMoney'), 900, '#ffb3a8'); g.sfx('error'); return; }
      S.bank -= TUB; S.stock[f] = (S.stock[f] || 0) + tubSize(S);
      g.sfx('coin'); saveProg(g, S);
      S.pop['tub' + f] = 1;
    },
    buyUp(g, id) {
      const S = g.s, u = UPG.find(x => x.id === id);
      if (S.phase !== 'shop' || !u || S.up[id] || u.day > S.day) return;
      if (S.bank < u.cost) { g.msg(g.t('noMoney'), 900, '#ffb3a8'); g.sfx('error'); return; }
      S.bank -= u.cost; S.up[id] = 1;
      g.sfx('power'); saveProg(g, S);
      S.pop['up' + id] = 1;
    },
    start(g) {
      const S = g.s;
      if (S.phase !== 'shop') return;
      S.phase = 'map'; S.clock = 0; S.at = 0;
      g.sfx('start');
      g.msg(g.t(g.touch ? 'chooseSpotT' : 'chooseSpot'), 1600, '#fff');
    },
    driveTo(g, li) {
      const S = g.s;
      if (S.phase !== 'map' && S.phase !== 'serve') return;
      if (li === S.at && S.phase === 'map' && li !== 0) { S.phase = 'serve'; S.cust = []; S.spawnT = 0.5; return; }
      if (li === S.at) return;
      const path = roadPath(LOCS[S.at].n, LOCS[li].n);
      S.phase = 'drive'; S.drive = { path, i: 0, to: li, x: NODES[path[0]][0], y: NODES[path[0]][1] };
      S.cust = []; S.build = null;
      jingle(g);
    },
    toMap(g) { const S = g.s; if (S.phase === 'serve') { S.phase = 'map'; S.cust = []; S.build = null; g.sfx('whoosh'); } },
    cone(g, cup) {
      const S = g.s;
      if (S.phase !== 'serve') return;
      if (S.build && S.build.scoops.length) { S.build.cup = cup; g.sfx('click'); return; }
      S.build = { cup, scoops: [], top: null };
      g.sfx('place', { p: cup ? 1.1 : 0.9 });
    },
    scoop(g, f) {
      const S = g.s;
      if (S.phase !== 'serve' || !f) return;
      if (!S.build) { g.msg(g.t('pickCone'), 900, '#ffe066'); g.sfx('error'); return; }
      if ((S.stock[f] || 0) <= 0) { g.msg(g.t('noScoop', { f: g.t('fl_' + f) }), 900, '#ffb3a8'); g.sfx('error'); return; }
      if (S.build.scoops.length >= 3) { g.msg(g.t('tooMany'), 800, '#ffe066'); g.sfx('error'); return; }
      S.build.scoops.push(f); S.stock[f]--;
      g.sfx('pop', { p: 0.8 + S.build.scoops.length * 0.15 });
      S.pop.build = 1;
    },
    top(g, t) {
      const S = g.s;
      if (S.phase !== 'serve' || !S.up[t]) return;
      if (!S.build || !S.build.scoops.length) { g.msg(g.t('pickCone'), 900, '#ffe066'); g.sfx('error'); return; }
      S.build.top = t; g.sfx('tick'); S.pop.build = 1;
    },
    trash(g) {
      const S = g.s;
      if (!S.build) return;
      S.build = null; g.sfx('break', { p: 0.8 });
      g.burst(R_TRASH.x + 38, R_TRASH.y + 40, { n: 10, color: ['#fff1c9', '#ff8fb1'], speed: 2, life: 22 });
    },
    serve(g, c) {
      const S = g.s;
      if (S.phase !== 'serve' || !S.build || !S.build.scoops.length) return;
      if (!c) c = S.cust.find(x => x.st === 1 && sameOrder(x.o, S.build));
      if (!c) { g.msg(g.t('wrong'), 900, '#ffb3a8'); g.sfx('error'); return; }
      if (!sameOrder(c.o, S.build)) { c.frown = 0.8; g.msg(g.t('notMine'), 900, '#ffb3a8'); g.sfx('error'); return; }
      const tip = Math.round(3 * Math.max(0, c.pat / c.max));
      const pay = priceOf(c.o) + tip;
      S.money += pay; S.served++;
      c.st = 2; c.t = 0; c.happy = 1; c.got = S.build;
      S.build = null;
      g.sfx('coin', { p: 1 + Math.min(0.4, tip * 0.1) });
      g.float(c.x, 150, '+' + pay, { color: '#ffe066', size: 28 });
      g.burst(c.x, 200, { n: 16, color: ['#ffe066', '#fff', '#ff8fb1'], speed: 3, life: 30 });
    },
  };
  function jingle(g) {
    [784, 659, 784, 880, 784, 659].forEach((f, i) => g.tone({ type: 'triangle', f, dur: 0.12, vol: 0.09, delay: i * 0.13 }));
  }
  function roadPath(a, b) {
    const prev = new Map([[a, -1]]), q = [a];
    while (q.length) { const n = q.shift(); if (n === b) break; for (const [x, y] of EDGES) { const m = x === n ? y : y === n ? x : -1; if (m >= 0 && !prev.has(m)) { prev.set(m, n); q.push(m); } } }
    const path = [b];
    while (path[0] !== a) path.unshift(prev.get(path[0]));
    return path;
  }

  // ---------- בוט ----------
  function botStep(g) {
    const S = g.s;
    if ((S.botT -= DT) > 0) return;
    S.botT = 0.3 + Math.random() * 0.25;
    if (S.phase === 'shop') {
      // שדרוגים שימושיים כשיש עודף, ואז מלאי לטעמים שהמקומות אוהבים
      for (const u of UPG) if (!S.up[u.id] && u.day <= S.day && S.bank >= u.cost + 45) { act.buyUp(g, u.id); return; }
      const want = FL.filter(f => FUNLOCK[f] <= S.day).sort((a, b) => score(b) - score(a));
      function score(f) { let s = 0; for (const l of LOCS) if (l.fav.includes(f)) s += 1; return s + (S.stock[f] || 0) * -0.05 + (f === 'vanilla' || f === 'chocolate' ? 0.6 : 0); }
      const keep = want.slice(0, slots(S));
      for (const f of keep) if ((S.stock[f] || 0) < 10 && S.bank >= TUB && (stocked(S).includes(f) || stocked(S).length < slots(S))) { act.buyTub(g, f); return; }
      act.start(g);
      return;
    }
    if (S.phase === 'map') {
      const h = hourNow(S) + 0.25;
      let best = 1, bv = -1;
      for (let i = 1; i < LOCS.length; i++) { const v = crowd(S, LOCS[i], h) - (i === S.at ? 0 : 0.08); if (v > bv) { bv = v; best = i; } }
      act.driveTo(g, best);
      return;
    }
    if (S.phase !== 'serve') return;
    // אולי כדאי לעבור מקום
    const h = hourNow(S);
    const here = crowd(S, LOCS[S.at], h);
    let bestOther = 0;
    for (let i = 1; i < LOCS.length; i++) if (i !== S.at) bestOther = Math.max(bestOther, crowd(S, LOCS[i], h + 0.3));
    if (!S.cust.some(c => c.st <= 1) && !S.build && bestOther > here + 0.35) { act.toMap(g); return; }
    const c = S.cust.find(x => x.st === 1);
    if (!c) return;
    const o = c.o, b = S.build;
    if (o.scoops.some(f => (S.stock[f] || 0) <= 0) && (!b || !sameOrder(b, o))) {
      // אין מספיק מלאי — נותנים לו ללכת ומשרתים את הבא
      const other = S.cust.find(x => x.st === 1 && !x.o.scoops.some(f => (S.stock[f] || 0) <= 0));
      if (!other) return;
    }
    if (!b) { act.cone(g, o.cup); return; }
    if (b.cup !== o.cup) { act.cone(g, o.cup); return; }
    const need = o.scoops.slice();
    for (const f of b.scoops) { const i = need.indexOf(f); if (i >= 0) need.splice(i, 1); else { act.trash(g); return; } }
    if (need.length) { if (Math.random() < 0.06) act.scoop(g, stocked(S)[0]); else act.scoop(g, need[0]); return; }
    if (o.top && b.top !== o.top) { act.top(g, o.top); return; }
    act.serve(g, c);
  }

  // ---------- ציור: חלקים ----------
  function drawScoop(g, ctx, x, y, r, f) {
    const c = FCOL[f];
    ctx.fillStyle = g.shade(c, -0.18); g.circle(ctx, x, y + r * 0.15, r); ctx.fill();
    ctx.fillStyle = c; g.circle(ctx, x, y, r); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; g.circle(ctx, x - r * 0.35, y - r * 0.35, r * 0.28); ctx.fill();
    // שוליים "מטפטפים"
    ctx.fillStyle = c;
    for (let i = -2; i <= 2; i++) { g.circle(ctx, x + i * r * 0.42, y + r * 0.72, r * 0.26); ctx.fill(); }
    if (f === 'chocolate') { ctx.fillStyle = 'rgba(255,255,255,.12)'; g.circle(ctx, x + r * 0.3, y - r * 0.1, r * 0.15); ctx.fill(); }
    if (f === 'mint') { ctx.fillStyle = '#3a2a1a'; for (const [a, b] of [[-0.3, 0.1], [0.25, -0.25], [0.1, 0.35]]) { ctx.fillRect(x + a * r, y + b * r, r * 0.14, r * 0.1); } }
  }
  function drawCone(g, ctx, o, x, y, s) {
    // x,y = תחתית; s = גודל כדור
    const r = s;
    if (o.cup) {
      ctx.fillStyle = '#ff6f91'; ctx.beginPath(); ctx.moveTo(x - r * 1.15, y - r * 1.4); ctx.lineTo(x + r * 1.15, y - r * 1.4); ctx.lineTo(x + r * 0.85, y); ctx.lineTo(x - r * 0.85, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = -1; i <= 1; i++) ctx.fillRect(x + i * r * 0.6 - r * 0.08, y - r * 1.3, r * 0.16, r * 1.2);
    } else {
      ctx.fillStyle = '#e3a857'; ctx.beginPath(); ctx.moveTo(x - r * 0.95, y - r * 1.9); ctx.lineTo(x + r * 0.95, y - r * 1.9); ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.moveTo(x - r * 0.95, y - r * 1.9); ctx.lineTo(x + r * 0.95, y - r * 1.9); ctx.lineTo(x, y); ctx.closePath(); ctx.clip();
      ctx.strokeStyle = '#b97a2e'; ctx.lineWidth = Math.max(1, r * 0.1);
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * r * 0.5 - r, y - r * 2); ctx.lineTo(x + i * r * 0.5 + r, y); ctx.moveTo(x + i * r * 0.5 + r, y - r * 2); ctx.lineTo(x + i * r * 0.5 - r, y); ctx.stroke(); }
      ctx.restore();
    }
    const base = o.cup ? y - r * 1.4 : y - r * 1.9;
    o.scoops.forEach((f, i) => drawScoop(g, ctx, x, base - r * 0.45 - i * r * 1.2, r, f));
    const topY = base - r * 0.45 - (o.scoops.length - 1) * r * 1.2;
    if (o.scoops.length && o.top === 'cherry') { ctx.fillStyle = '#d9203a'; g.circle(ctx, x, topY - r * 1.05, r * 0.32); ctx.fill(); ctx.strokeStyle = '#3f7a2a'; ctx.lineWidth = Math.max(1, r * 0.08); ctx.beginPath(); ctx.moveTo(x, topY - r * 1.3); ctx.quadraticCurveTo(x + r * 0.2, topY - r * 1.7, x + r * 0.45, topY - r * 1.75); ctx.stroke(); }
    if (o.scoops.length && o.top === 'sprinkles') { const cs = ['#ff5a5a', '#4aa8ff', '#ffd23f', '#56c271', '#fff']; for (let i = 0; i < 9; i++) { ctx.fillStyle = cs[i % 5]; ctx.save(); ctx.translate(x + Math.cos(i * 2.4) * r * 0.6, topY - r * 0.3 + Math.sin(i * 1.7) * r * 0.45); ctx.rotate(i); ctx.fillRect(-r * 0.13, -r * 0.04, r * 0.26, r * 0.08); ctx.restore(); } }
  }
  function drawKidC(g, ctx, c, t) {
    const [skin, hair, shirt] = LOOKS[c.look], x = c.x, y = 330;
    const hop = c.happy > 0 ? Math.abs(Math.sin(t * 10)) * 10 : c.st === 0 || c.st === 2 ? Math.abs(Math.sin(t * 12)) * 3 : 0;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x, y, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(x, y - hop);
    ctx.fillStyle = '#34495e'; g.rr(ctx, -12, -34, 10, 34, 4); ctx.fill(); g.rr(ctx, 2, -34, 10, 34, 4); ctx.fill();
    ctx.fillStyle = shirt; g.rr(ctx, -17, -78, 34, 48, 12); ctx.fill();
    ctx.fillStyle = skin; g.circle(ctx, 0, -96, 19); ctx.fill();
    ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(0, -101, 19.5, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    const mood = c.frown > 0 ? -1 : c.happy > 0 ? 1 : c.st === 1 && c.pat / c.max < 0.3 ? -1 : 0;
    ctx.fillStyle = '#2b1d10'; g.circle(ctx, -6, -97, 2.4); ctx.fill(); g.circle(ctx, 6, -97, 2.4); ctx.fill();
    ctx.strokeStyle = '#2b1d10'; ctx.lineWidth = 2;
    ctx.beginPath();
    if (mood > 0) ctx.arc(0, -90, 6, 0.1, Math.PI - 0.1); else if (mood < 0) ctx.arc(0, -82, 6, Math.PI + 0.3, -0.3); else { ctx.moveTo(-5, -87); ctx.lineTo(5, -87); }
    ctx.stroke();
    if (c.got) drawCone(g, ctx, c.got, 22, -50, 7);
    ctx.restore();
  }
  function drawBubble(g, ctx, c, t) {
    const x = c.x, y = 140, o = c.o, front = c.qi === 0;
    const w = 74, h = 100;
    ctx.save(); ctx.translate(x, y); if (!front) ctx.scale(0.8, 0.8);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; g.rr(ctx, -w / 2 + 3, -h / 2 + 4, w, h, 14); ctx.fill();
    ctx.fillStyle = '#fff'; g.rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, h / 2 - 1); ctx.lineTo(0, h / 2 + 12); ctx.lineTo(8, h / 2 - 1); ctx.fill();
    drawCone(g, ctx, o, 0, h / 2 - 10, 11);
    // סבלנות
    const p = Math.max(0, c.pat / c.max);
    ctx.fillStyle = '#eee'; g.rr(ctx, -w / 2 + 8, -h / 2 + 6, w - 16, 6, 3); ctx.fill();
    ctx.fillStyle = p > 0.5 ? '#4cd964' : p > 0.25 ? '#ffb020' : '#ff4d4d'; g.rr(ctx, -w / 2 + 8, -h / 2 + 6, (w - 16) * p, 6, 3); ctx.fill();
    ctx.restore();
  }
  function drawTruckSide(g, ctx, x, y, s, t) {
    // x,y = פינה שמאלית-עליונה של הגוף, s = קנה מידה
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(160, 206, 170, 14, 0, 0, Math.PI * 2); ctx.fill();
    // גוף
    ctx.fillStyle = '#f7f7fb'; g.rr(ctx, 0, 0, 300, 190, 22); ctx.fill();
    ctx.fillStyle = '#ff8fb1'; ctx.fillRect(0, 150, 300, 22);
    ctx.fillStyle = '#7fd6ff'; ctx.fillRect(0, 172, 300, 10);
    // תא נהג
    ctx.fillStyle = '#f7f7fb'; g.rr(ctx, 280, 60, 70, 130, 18); ctx.fill();
    ctx.fillStyle = '#9fd8ff'; g.rr(ctx, 296, 74, 44, 46, 8); ctx.fill();
    ctx.fillStyle = '#ff8fb1'; ctx.fillRect(280, 150, 70, 22);
    // חלון ההגשה עם סוכך
    ctx.fillStyle = '#5a3a6a'; g.rr(ctx, 30, 36, 200, 92, 10); ctx.fill();
    ctx.fillStyle = '#ffe9c4'; g.rr(ctx, 36, 42, 188, 80, 8); ctx.fill();
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#ff5d8f'; ctx.beginPath(); ctx.moveTo(18 + i * 28, 24); ctx.lineTo(46 + i * 28, 24); ctx.lineTo(46 + i * 28, 40); ctx.quadraticCurveTo(32 + i * 28, 50, 18 + i * 28, 40); ctx.closePath(); ctx.fill(); }
    // מוכר/ת הגלידה בחלון
    ctx.fillStyle = '#f1c9a5'; g.circle(ctx, 180, 88, 20); ctx.fill();
    ctx.fillStyle = '#fff'; g.rr(ctx, 160, 60, 40, 14, 6); ctx.fill(); ctx.fillRect(166, 50, 28, 14);
    ctx.fillStyle = '#2b1d10'; g.circle(ctx, 173, 88, 2.4); ctx.fill(); g.circle(ctx, 187, 88, 2.4); ctx.fill();
    ctx.strokeStyle = '#2b1d10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(180, 94, 6, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.fillStyle = '#7fd6ff'; g.rr(ctx, 160, 108, 40, 14, 4); ctx.fill();
    // גלידה ענקית על הגג
    ctx.save(); ctx.translate(130, -2); ctx.rotate(Math.sin(t * 2) * 0.05);
    drawCone(g, ctx, { cup: false, scoops: ['strawberry', 'vanilla'], top: 'cherry' }, 0, 0, 22);
    ctx.restore();
    // גלגלים
    for (const wx of [70, 290]) { ctx.fillStyle = '#2b2b33'; g.circle(ctx, wx, 192, 26); ctx.fill(); ctx.fillStyle = '#b8c4cf'; g.circle(ctx, wx, 192, 11); ctx.fill(); }
    ctx.restore();
  }
  function drawBackdrop(g, ctx, id, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, 340);
    sky.addColorStop(0, '#6ec6ff'); sky.addColorStop(1, '#d6f0ff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 800, 360);
    ctx.fillStyle = '#ffe36b'; g.circle(ctx, 90, 60, 30); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, y] of [[260, 50], [560, 36]]) { ctx.beginPath(); ctx.arc(x, y, 18, 0, 7); ctx.arc(x + 22, y - 8, 22, 0, 7); ctx.arc(x + 46, y, 16, 0, 7); ctx.fill(); }
    if (id === 'beach') {
      ctx.fillStyle = '#2fa8e0'; ctx.fillRect(0, 210, 800, 60);
      ctx.fillStyle = 'rgba(255,255,255,.6)'; for (let x = 0; x < 800; x += 40) ctx.fillRect(x + Math.sin(t + x) * 6, 222 + (x % 3) * 12, 20, 3);
      ctx.fillStyle = '#f5d98b'; ctx.fillRect(0, 262, 800, 100);
      ctx.fillStyle = '#ff5d8f'; ctx.beginPath(); ctx.arc(60, 250, 50, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#6b4226'; ctx.fillRect(58, 250, 4, 80);
    } else if (id === 'pool') {
      ctx.fillStyle = '#e8eef3'; ctx.fillRect(0, 240, 800, 120);
      ctx.fillStyle = '#4fc3f7'; g.rr(ctx, 20, 220, 300, 60, 8); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let x = 30; x < 310; x += 30) ctx.fillRect(x + Math.sin(t * 2 + x) * 4, 240, 14, 3);
      ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(30, 250); ctx.lineTo(310, 250); ctx.stroke();
    } else {
      ctx.fillStyle = id === 'park' || id === 'playground' ? '#7bc96f' : '#cfd8dc'; ctx.fillRect(0, 250, 800, 110);
      ctx.fillStyle = '#9aa5ad'; ctx.fillRect(0, 320, 800, 40);
      if (id === 'school') { ctx.fillStyle = '#d9714a'; ctx.fillRect(10, 110, 360, 150); ctx.fillStyle = '#b8583a'; ctx.fillRect(0, 100, 380, 16); ctx.fillStyle = '#bfe3ff'; for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) ctx.fillRect(26 + i * 70, 130 + j * 60, 40, 36); ctx.fillStyle = '#fff'; g.circle(ctx, 190, 80, 18); ctx.fill(); }
      else if (id === 'office') { for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#7d8fa3', '#91a3b6', '#6c7e92'][i]; ctx.fillRect(10 + i * 130, 60 + i * 30, 120, 200 - i * 30); ctx.fillStyle = '#d7ecff'; for (let a = 0; a < 3; a++) for (let b = 0; b < 5 - i; b++) ctx.fillRect(22 + i * 130 + a * 36, 74 + i * 30 + b * 34, 24, 22); } }
      else { // פארק / גן משחקים
        for (const [x, s] of [[40, 1], [150, 0.8], [310, 1.1]]) { ctx.fillStyle = '#6b4226'; ctx.fillRect(x - 6 * s, 200, 12 * s, 60); ctx.fillStyle = '#3f9966'; g.circle(ctx, x, 180, 46 * s); ctx.fill(); ctx.fillStyle = '#4cae72'; g.circle(ctx, x - 14 * s, 168, 26 * s); ctx.fill(); }
        if (id === 'playground') { ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(200, 260); ctx.lineTo(230, 170); ctx.lineTo(260, 260); ctx.stroke(); ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(240, 180); ctx.quadraticCurveTo(300, 200, 330, 262); ctx.stroke(); }
      }
    }
  }
  function panelBtn(g, ctx, r, col, hot, on) {
    ctx.fillStyle = 'rgba(0,0,0,.3)'; g.rr(ctx, r.x, r.y + 3, r.w, r.h, 12); ctx.fill();
    ctx.fillStyle = on ? g.shade(col, 0.25) : hot ? g.shade(col, 0.12) : col; g.rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    if (on) { ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3; ctx.stroke(); }
  }
  function drawServe(g, ctx, S, t) {
    const loc = LOCS[S.at];
    drawBackdrop(g, ctx, loc.id, t);
    drawTruckSide(g, ctx, 448, 116, 1, t);
    for (const c of S.cust) drawKidC(g, ctx, c, t);
    for (const c of S.cust) if (c.st === 1) drawBubble(g, ctx, c, t);
    if (S.hover && S.hover.k === 'cust') { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(S.hover.c.x, 280, 34, 62, 0, 0, Math.PI * 2); ctx.stroke(); }
    // הדלפק בתוך המשאית
    const pg = ctx.createLinearGradient(0, 360, 0, 600);
    pg.addColorStop(0, '#5b6b7a'); pg.addColorStop(1, '#3f4b57');
    ctx.fillStyle = pg; ctx.fillRect(0, 360, 800, 240);
    ctx.fillStyle = '#ff8fb1'; ctx.fillRect(0, 358, 800, 6);
    const hk = S.hover && S.hover.k;
    panelBtn(g, ctx, R_CONE, '#8a6a4a', hk === 'cone', S.build && !S.build.cup);
    drawCone(g, ctx, { cup: false, scoops: [] }, R_CONE.x + 48, R_CONE.y + 92, 22);
    g.text(ctx, 'Q', R_CONE.x + 14, R_CONE.y + 14, { size: 12, color: 'rgba(255,255,255,.6)' });
    panelBtn(g, ctx, R_CUP, '#8a6a4a', hk === 'cup', S.build && S.build.cup);
    drawCone(g, ctx, { cup: true, scoops: [] }, R_CUP.x + 48, R_CUP.y + 80, 24);
    g.text(ctx, 'W', R_CUP.x + 14, R_CUP.y + 14, { size: 12, color: 'rgba(255,255,255,.6)' });
    const fl = S.slotsF;
    for (let i = 0; i < 6; i++) {
      const r = tubR(i), f = fl[i];
      if (i >= 4 && !S.up.freezer) { ctx.fillStyle = 'rgba(0,0,0,.18)'; g.rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill(); g.text(ctx, '🔒', r.x + r.w / 2, r.y + r.h / 2, { size: 22, alpha: 0.5 }); continue; }
      panelBtn(g, ctx, r, '#6d8091', hk === 'tub' && S.hover.i === i, false);
      if (!f) continue;
      const n = S.stock[f] || 0, pop = S.pop['tub' + f] || 0;
      ctx.fillStyle = '#cfd8dc'; g.rr(ctx, r.x + 10, r.y + 40, r.w - 20, 46, 8); ctx.fill();
      ctx.fillStyle = n > 0 ? FCOL[f] : '#9aa5ad';
      ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + 42, (r.w - 20) / 2, 14 + pop * 4, 0, 0, Math.PI * 2); ctx.fill();
      if (n > 0) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(r.x + r.w / 2 - 8, r.y + 36, 10, 4, 0, 0, Math.PI * 2); ctx.fill(); }
      g.text(ctx, g.t('fl_' + f), r.x + r.w / 2, r.y + 16, { size: 13, color: '#fff', maxW: r.w - 8 });
      g.text(ctx, String(n), r.x + r.w / 2, r.y + 72, { size: 18, color: n > 3 ? '#2b2b33' : '#d9203a' });
      g.text(ctx, String(i + 1), r.x + 10, r.y + r.h - 10, { size: 11, color: 'rgba(255,255,255,.55)' });
    }
    // תוספות
    for (const [r, id, key] of [[R_SPR, 'sprinkles', 'E'], [R_CHE, 'cherry', 'R']]) {
      panelBtn(g, ctx, r, S.up[id] ? '#7a5c8a' : '#4a5662', hk === id, S.build && S.build.top === id);
      if (!S.up[id]) { g.text(ctx, '🔒', r.x + r.w / 2, r.y + r.h / 2, { size: 20, alpha: 0.45 }); continue; }
      if (id === 'cherry') { ctx.fillStyle = '#d9203a'; g.circle(ctx, r.x + 26, r.y + 56, 9); ctx.fill(); g.circle(ctx, r.x + 40, r.y + 60, 9); ctx.fill(); ctx.strokeStyle = '#3f7a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r.x + 26, r.y + 48); ctx.lineTo(r.x + 34, r.y + 32); ctx.lineTo(r.x + 40, r.y + 52); ctx.stroke(); }
      else { const cs = ['#ff5a5a', '#4aa8ff', '#ffd23f', '#56c271', '#fff']; for (let i = 0; i < 14; i++) { ctx.fillStyle = cs[i % 5]; ctx.fillRect(r.x + 14 + (i * 37) % 36, r.y + 34 + (i * 23) % 40, 8, 3); } }
      g.text(ctx, key, r.x + 10, r.y + r.h - 10, { size: 11, color: 'rgba(255,255,255,.55)' });
    }
    // מה שבונים עכשיו
    ctx.fillStyle = 'rgba(255,255,255,.08)'; g.rr(ctx, R_BUILD.x, R_BUILD.y, R_BUILD.w, R_BUILD.h, 14); ctx.fill();
    if (hk === 'build') { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.stroke(); }
    if (S.build) {
      const sc = 1 + (S.pop.build || 0) * 0.12;
      ctx.save(); ctx.translate(R_BUILD.x + R_BUILD.w / 2, R_BUILD.y + R_BUILD.h - 6); ctx.scale(sc, sc);
      drawCone(g, ctx, S.build, 0, 0, 13);
      ctx.restore();
    }
    panelBtn(g, ctx, R_TRASH, '#8a4a4a', hk === 'trash', false);
    ctx.fillStyle = '#cfd8dc'; g.rr(ctx, R_TRASH.x + 22, R_TRASH.y + 30, 32, 40, 4); ctx.fill(); ctx.fillRect(R_TRASH.x + 18, R_TRASH.y + 24, 40, 6);
    g.text(ctx, g.t('trash'), R_TRASH.x + R_TRASH.w / 2, R_TRASH.y + 88, { size: 13, color: '#fff', maxW: 70 });
    panelBtn(g, ctx, R_DRIVE, '#2f8fd8', hk === 'drive', false);
    g.text(ctx, g.t('drive'), R_DRIVE.x + R_DRIVE.w / 2, R_DRIVE.y + 38, { size: 22, color: '#fff', maxW: R_DRIVE.w - 16 });
    g.text(ctx, g.t('loc_' + loc.id), R_DRIVE.x + R_DRIVE.w / 2, R_DRIVE.y + 74, { size: 15, color: 'rgba(255,255,255,.75)', maxW: R_DRIVE.w - 16 });
  }

  // ---------- המפה ----------
  function locRect(l) { const [x, y] = NODES[l.n]; return { x: x - 62, y: y - 94, w: 124, h: 78 }; }
  function drawMap(g, ctx, S, t) {
    ctx.fillStyle = '#8fd17a'; ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 60; i++) { ctx.fillRect((i * 137) % 800, (i * 71) % 600, 3, 3); }
    // ים
    ctx.fillStyle = '#4fb8ea'; ctx.beginPath(); ctx.moveTo(560, 600); ctx.quadraticCurveTo(700, 520, 800, 540); ctx.lineTo(800, 600); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f5d98b'; ctx.beginPath(); ctx.moveTo(520, 600); ctx.quadraticCurveTo(680, 500, 800, 520); ctx.lineTo(800, 545); ctx.quadraticCurveTo(700, 525, 560, 600); ctx.closePath(); ctx.fill();
    // כבישים
    ctx.lineCap = 'round';
    for (const [a, b] of EDGES) { const [x1, y1] = NODES[a], [x2, y2] = NODES[b]; ctx.strokeStyle = '#6b7784'; ctx.lineWidth = 30; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    ctx.setLineDash([14, 12]);
    for (const [a, b] of EDGES) { const [x1, y1] = NODES[a], [x2, y2] = NODES[b]; ctx.strokeStyle = '#fff3a8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    ctx.setLineDash([]);
    const h = hourNow(S);
    LOCS.forEach((l, i) => drawPlace(g, ctx, S, l, i, h, t));
    // המשאית
    let tx, ty, ang = 0;
    if (S.phase === 'drive') { tx = S.drive.x; ty = S.drive.y; ang = S.drive.ang || 0; } else { [tx, ty] = NODES[LOCS[S.at].n]; }
    ctx.save(); ctx.translate(tx, ty); ctx.rotate(ang);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; g.rr(ctx, -22, -11, 48, 26, 6); ctx.fill();
    ctx.fillStyle = '#f7f7fb'; g.rr(ctx, -24, -14, 44, 28, 6); ctx.fill();
    ctx.fillStyle = '#ff8fb1'; ctx.fillRect(-24, 8, 44, 6);
    ctx.fillStyle = '#9fd8ff'; g.rr(ctx, 12, -11, 8, 22, 3); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.translate(tx, ty - 22); drawCone(g, ctx, { cup: false, scoops: ['strawberry'], top: null }, 0, 0, 7); ctx.restore();
    if (S.phase === 'drive') g.text(ctx, g.t('driving'), tx, ty + 30, { size: 14, color: '#fff', stroke: 'rgba(0,0,0,.5)', strokeW: 4 });
    // שעון ומזג אוויר
    ctx.fillStyle = 'rgba(0,0,0,.45)'; g.rr(ctx, 10, 10, 150, 44, 12); ctx.fill();
    const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10;
    g.text(ctx, hh + ':' + String(mm).padStart(2, '0'), 64, 32, { size: 24, color: '#fff' });
    g.text(ctx, S.weather === 'hot' ? '🔥' : S.weather === 'cloudy' ? '☁️' : '☀️', 134, 32, { size: 22 });
  }
  function drawPlace(g, ctx, S, l, i, h, t) {
    const [x, y] = NODES[l.n], r = locRect(l), hov = S.hover && S.hover.k === 'loc' && S.hover.i === i, here = S.at === i;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; g.rr(ctx, r.x + 4, r.y + 5, r.w, r.h, 14); ctx.fill();
    ctx.fillStyle = hov ? '#fffbe8' : '#fff'; g.rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill();
    if (here) { ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 4; ctx.stroke(); }
    // סמל קטן
    const ix = r.x + 22, iy = r.y + 24;
    const icon = { home: '🏭', school: '🏫', office: '🏢', park: '🌳', playground: '🛝', beach: '🏖️', pool: '🏊' }[l.id];
    g.text(ctx, icon, ix, iy, { size: 22 });
    g.text(ctx, g.t('loc_' + l.id), r.x + r.w / 2 + 14, r.y + 22, { size: 14, color: '#2b2b33', maxW: r.w - 44 });
    if (l.id === 'home') return;
    // כמה אנשים עכשיו
    const c = crowd(S, l, h), n = Math.round(c * 10);
    ctx.fillStyle = n >= 7 ? '#ff4d4d' : n >= 4 ? '#ff9a3a' : '#9aa5ad';
    g.rr(ctx, r.x + 8, r.y + 42, 34, 28, 10); ctx.fill();
    g.text(ctx, String(n), r.x + 25, r.y + 57, { size: 17, color: '#fff' });
    l.fav.forEach((f, k) => { ctx.fillStyle = FCOL[f]; g.circle(ctx, r.x + 60 + k * 20, r.y + 56, 8); ctx.fill(); ctx.strokeStyle = (S.stock[f] || 0) > 0 ? '#2b2b33' : 'rgba(0,0,0,.15)'; ctx.lineWidth = 2; ctx.stroke(); if (!((S.stock[f] || 0) > 0)) { ctx.strokeStyle = '#d9203a'; ctx.beginPath(); ctx.moveTo(r.x + 54 + k * 20, r.y + 50); ctx.lineTo(r.x + 66 + k * 20, r.y + 62); ctx.stroke(); } });
  }

  // ---------- חנות הבוקר ----------
  const SH = { tubs: i => ({ x: 24 + (i % 4) * 128, y: 150 + Math.floor(i / 4) * 116, w: 118, h: 104 }), up: i => ({ x: 548, y: 112 + i * 62, w: 236, h: 56 }), go: { x: 150, y: 520, w: 260, h: 64 } };
  function drawShop(g, ctx, S, t) {
    const bg = ctx.createLinearGradient(0, 0, 0, 600);
    bg.addColorStop(0, '#ffd6e5'); bg.addColorStop(1, '#ffeef5');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = 'rgba(255,143,177,.25)'; for (let x = 0; x < 800; x += 40) ctx.fillRect(x, 0, 20, 600);
    g.text(ctx, g.t('shopTitle') + ' · ' + g.t('day') + ' ' + S.day, 270, 32, { size: 24, color: '#7a2a4a', maxW: 500 });
    const wIcon = S.weather === 'hot' ? '🔥' : S.weather === 'cloudy' ? '☁️' : '☀️';
    g.text(ctx, g.t('forecast') + ': ' + wIcon + ' ' + g.t(S.weather), 140, 72, { size: 17, color: '#5a2a4a', maxW: 250 });
    g.text(ctx, g.t('target', { n: TARGET[S.day] }), 380, 72, { size: 17, color: '#5a2a4a' });
    g.text(ctx, g.t('bank', { n: S.bank }), 270, 108, { size: 22, color: '#2f8f4a' });
    const used = stocked(S).length;
    g.text(ctx, g.t('freezer', { n: used, m: slots(S) }) + ' · ' + g.t('buyTubs', { n: TUB }), 270, 136, { size: 14, color: '#7a2a4a', maxW: 500 });
    FL.forEach((f, i) => {
      const r = SH.tubs(i), lock = FUNLOCK[f] > S.day, hov = S.hover && S.hover.k === 'tub' && S.hover.f === f, pop = S.pop['tub' + f] || 0;
      ctx.fillStyle = 'rgba(0,0,0,.12)'; g.rr(ctx, r.x, r.y + 4, r.w, r.h, 14); ctx.fill();
      ctx.fillStyle = lock ? '#e9dfe4' : hov ? '#fff' : '#fff8fb'; g.rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill();
      if (lock) { g.text(ctx, '🔒 ' + g.t('fromDay', { n: FUNLOCK[f] }), r.x + r.w / 2, r.y + r.h / 2, { size: 14, color: '#8a7a84', maxW: r.w - 10 }); return; }
      drawScoop(g, ctx, r.x + r.w / 2, r.y + 46 - pop * 6, 22 + pop * 4, f);
      g.text(ctx, g.t('fl_' + f), r.x + r.w / 2, r.y + 16, { size: 14, color: '#5a2a4a', maxW: r.w - 10 });
      const n = S.stock[f] || 0;
      g.text(ctx, n ? '× ' + n : '+', r.x + r.w / 2, r.y + 88, { size: 17, color: n ? '#2b2b33' : '#c0587a' });
    });
    g.text(ctx, g.t('upgrades'), 666, 92, { size: 18, color: '#7a2a4a' });
    UPG.forEach((u, i) => {
      const r = SH.up(i), own = S.up[u.id], lock = u.day > S.day, hov = S.hover && S.hover.k === 'up' && S.hover.id === u.id, pop = S.pop['up' + u.id] || 0;
      ctx.fillStyle = own ? '#d8f5df' : lock ? '#e9dfe4' : hov ? '#fff' : '#fff8fb'; g.rr(ctx, r.x - pop * 3, r.y - pop * 3, r.w + pop * 6, r.h + pop * 6, 12); ctx.fill();
      g.text(ctx, g.t('up_' + u.id), r.x + r.w / 2 - 26, r.y + 18, { size: 15, color: lock ? '#8a7a84' : '#3a1a2a', maxW: r.w - 70 });
      g.text(ctx, g.t('up_' + u.id + 'D'), r.x + r.w / 2 - 26, r.y + 39, { size: 11.5, color: '#7a6a74', maxW: r.w - 70 });
      g.text(ctx, own ? g.t('owned') : lock ? '🔒' + u.day : String(u.cost), r.x + r.w - 30, r.y + r.h / 2, { size: own ? 22 : 17, color: own ? '#2f8f4a' : S.bank >= u.cost ? '#c0587a' : '#9a8a94' });
    });
    const r = SH.go, hov = S.hover && S.hover.k === 'go';
    ctx.fillStyle = 'rgba(0,0,0,.2)'; g.rr(ctx, r.x, r.y + 4, r.w, r.h, 18); ctx.fill();
    ctx.fillStyle = hov ? '#ff7ca3' : '#ff5d8f'; g.rr(ctx, r.x, r.y, r.w, r.h, 18); ctx.fill();
    g.text(ctx, '🚚 ' + g.t('startDay'), r.x + r.w / 2, r.y + r.h / 2, { size: 24, color: '#fff', maxW: r.w - 20 });
    drawTruckSide(g, ctx, 405, 476, 0.36, t);
  }

  function hitTest(g, S, p) {
    if (S.phase === 'shop') {
      for (let i = 0; i < FL.length; i++) if (inR(p, SH.tubs(i))) return { k: 'tub', f: FL[i] };
      for (let i = 0; i < UPG.length; i++) if (inR(p, SH.up(i))) return { k: 'up', id: UPG[i].id };
      if (inR(p, SH.go)) return { k: 'go' };
      return null;
    }
    if (S.phase === 'map') { for (let i = 0; i < LOCS.length; i++) if (inR(p, locRect(LOCS[i]))) return { k: 'loc', i }; return null; }
    if (S.phase !== 'serve') return null;
    if (inR(p, R_CONE)) return { k: 'cone' };
    if (inR(p, R_CUP)) return { k: 'cup' };
    for (let i = 0; i < 6; i++) if (inR(p, tubR(i))) return { k: 'tub', i };
    if (inR(p, R_SPR)) return { k: 'sprinkles' };
    if (inR(p, R_CHE)) return { k: 'cherry' };
    if (inR(p, R_BUILD)) return { k: 'build' };
    if (inR(p, R_TRASH)) return { k: 'trash' };
    if (inR(p, R_DRIVE)) return { k: 'drive' };
    if (p.y < 350) for (const c of S.cust) if (c.st === 1 && Math.abs(c.x - p.x) < 40 && p.y > 80) return { k: 'cust', c };
    return null;
  }
  function doHit(g, h) {
    const S = g.s;
    if (!h) return;
    switch (h.k) {
      case 'tub': if (S.phase === 'shop') act.buyTub(g, h.f); else act.scoop(g, S.slotsF[h.i]); break;
      case 'up': act.buyUp(g, h.id); break;
      case 'go': act.start(g); break;
      case 'loc': act.driveTo(g, h.i); break;
      case 'cone': act.cone(g, false); break;
      case 'cup': act.cone(g, true); break;
      case 'sprinkles': case 'cherry': act.top(g, h.k); break;
      case 'build': act.serve(g, null); break;
      case 'trash': act.trash(g); break;
      case 'drive': act.toMap(g); break;
      case 'cust': act.serve(g, h.c); break;
    }
  }

  function endDay(g) {
    const S = g.s;
    if (S.phase === 'end') return;
    S.phase = 'end'; S.endT = 1.2; S.cust = []; S.build = null;
    S.bank += S.money; saveProg(g, S);
    g.msg(g.t('closing'), 1400, '#ffe066');
  }

  GK.register('ice-cream-truck', {
    w: 800, h: 600, bg: '#ffd6e5', accent: '#ff5d8f',
    levels: DAYS,
    text: TXT,

    init(g) {
      const prog = loadProg(g), day = g.demo ? 6 : g.level;
      const S = g.s = { day, demo: !!g.demo, bank: prog.bank, stock: Object.assign({}, prog.stock), up: Object.assign({}, prog.up), weather: weatherOf(day),
        phase: 'shop', clock: 0, at: 0, drive: null, cust: [], spawnT: 1, build: null, money: 0, served: 0, lost: 0, t: 0, pop: {}, hover: null, endT: 0, botT: 0.4, slotsF: [] };
      for (const f of FL) if (!(S.stock[f] > 0)) delete S.stock[f];
      // אם אין כסף ואין גלידה — סבתא עוזרת
      if (!g.demo && S.bank < TUB && !stocked(S).length) { S.stock.vanilla = 12; S.giftMsg = true; }
      if (g.demo) {
        S.stock = { vanilla: 9, chocolate: 7, strawberry: 5, mango: 8 }; S.up = { sprinkles: 1, cherry: 1 }; S.phase = 'serve'; S.at = 5; S.clock = 5 * HOUR;
        S.cust = [0, 1, 2].map(i => ({ x: QX[i], tx: QX[i], qi: i, st: 1, look: i + 2, o: [{ cup: false, scoops: ['strawberry', 'vanilla'], top: 'cherry' }, { cup: true, scoops: ['mango'], top: 'sprinkles' }, { cup: false, scoops: ['chocolate'], top: null }][i], pat: 10 - i * 3, max: 12, t: 0, frown: 0, happy: 0 }));
        S.build = { cup: false, scoops: ['strawberry'], top: null };
      }
      S.slotsF = stocked(S).slice(0, 6);
    },

    idle(g) { if (g.s) g.s.t += DT; },

    step(g) {
      const S = g.s;
      S.t += DT;
      for (const k in S.pop) if (S.pop[k] > 0) S.pop[k] = Math.max(0, S.pop[k] - DT * 4);
      if (S.giftMsg) { S.giftMsg = false; g.msg(g.t('gift'), 1800, '#9dffa8'); saveProg(g, S); }
      S.hover = !g.touch && g.ptr.over ? hitTest(g, S, g.ptr) : null;
      g.canvas.style.cursor = S.hover ? 'pointer' : 'default';
      // סדר הגיגיות: טעמים חדשים מצטרפים לסוף, טעם שנגמר נשאר עד שחוזרים למפה
      for (const f of stocked(S)) if (!S.slotsF.includes(f)) { const e = S.slotsF.findIndex(x => !x || !(S.stock[x] > 0)); if (e >= 0 && S.phase !== 'serve') S.slotsF[e] = f; else if (S.slotsF.length < 6) S.slotsF.push(f); }
      if (S.phase !== 'serve') S.slotsF = S.slotsF.filter(f => S.stock[f] > 0);
      // מקשים
      if (S.phase === 'shop' && (g.hit('Enter') || g.hit('Space'))) act.start(g);
      if (S.phase === 'serve') {
        if (g.hit('KeyQ')) act.cone(g, false);
        if (g.hit('KeyW')) act.cone(g, true);
        for (let i = 1; i <= 6; i++) if (g.hit('Digit' + i)) act.scoop(g, S.slotsF[i - 1]);
        if (g.hit('KeyE')) act.top(g, 'sprinkles');
        if (g.hit('KeyR')) act.top(g, 'cherry');
        if (g.hit('Space') || g.hit('Enter')) act.serve(g, null);
        if (g.hit('KeyX') || g.hit('Backspace')) act.trash(g);
        if (g.hit('KeyD')) act.toMap(g);
      } else if (S.phase === 'map') {
        for (let i = 1; i <= 6; i++) if (g.hit('Digit' + i)) act.driveTo(g, i);
      }
      if (S.phase === 'shop' || S.phase === 'end') {
        if (S.phase === 'end' && (S.endT -= DT) <= 0 && g.state === 'play') {
          const tg = TARGET[S.day], text = g.t('earned', { n: S.money, m: tg });
          if (S.money >= tg) g.completeLevel(S.money >= tg * 1.5 ? 3 : S.money >= tg * 1.2 ? 2 : 1, { text, title: g.t('dayDone', { n: S.day }) });
          else g.end({ result: 'lose', score: null, text, title: g.t('dayFail') });
        }
        hud(g, S);
        return;
      }
      // השעון רץ במפה, בנסיעה ובהגשה
      S.clock += DT;
      if (S.clock >= 9 * HOUR) { endDay(g); hud(g, S); return; }
      if (S.phase === 'drive') {
        const D = S.drive, sp = (S.up.engine ? 230 : 165) * DT;
        let left = sp;
        while (left > 0 && D.i < D.path.length - 1) {
          const [nx, ny] = NODES[D.path[D.i + 1]], dx = nx - D.x, dy = ny - D.y, d = Math.hypot(dx, dy);
          D.ang = Math.atan2(dy, dx);
          if (d <= left) { D.x = nx; D.y = ny; D.i++; left -= d; } else { D.x += dx / d * left; D.y += dy / d * left; left = 0; }
        }
        if (D.i >= D.path.length - 1) {
          S.at = D.to; S.drive = null;
          if (S.at === 0) S.phase = 'map';
          else { S.phase = 'serve'; S.cust = []; S.spawnT = 0.6; g.sfx('score'); }
        }
      } else if (S.phase === 'serve') {
        const loc = LOCS[S.at], rate = RATE * crowd(S, loc, hourNow(S)) * (S.up.jingle ? 1.3 : 1);
        if ((S.spawnT -= DT) <= 0) {
          S.spawnT = 0.25;
          const inQ = S.cust.filter(c => c.st <= 1).length;
          if (inQ < 4 && Math.random() < rate * 0.25) {
            const o = newOrder(S, loc);
            if (o) {
              const max = (S.up.umbrella ? 19 : 14) + (S.day <= 2 ? 3 : 0);
              S.cust.push({ x: -40, tx: QX[inQ], qi: inQ, st: 0, look: Math.floor(Math.random() * LOOKS.length), o, pat: max, max, t: 0, frown: 0, happy: 0, got: null });
              g.tone({ type: 'triangle', f: 988, dur: 0.08, vol: 0.06 });
            }
          }
        }
        // תור
        let qi = 0;
        for (const c of S.cust) if (c.st <= 1) { c.qi = qi; c.tx = QX[qi]; qi++; }
        for (const c of S.cust) {
          c.t += DT;
          if (c.frown > 0) c.frown -= DT;
          if (c.happy > 0) c.happy -= DT * 0.7;
          if (c.st === 0) { c.x += Math.min(6, (c.tx - c.x) * 0.1 + 2); if (c.x >= c.tx - 2) { c.x = c.tx; c.st = 1; } }
          else if (c.st === 1) {
            c.x += (c.tx - c.x) * 0.15;
            c.pat -= DT;
            if (c.pat <= 0) { c.st = 3; c.t = 0; S.lost++; g.msg(g.t('left'), 800, '#ffb3a8'); g.tone({ type: 'triangle', f: 330, f2: 220, dur: 0.3, vol: 0.1 }); }
          } else if (c.t > (c.st === 2 ? 0.7 : 0)) c.x -= 4.5;
        }
        S.cust = S.cust.filter(c => c.x > -60);
      }
      hud(g, S);
    },

    bot(g) { botStep(g); },

    onPointer(g, type, p) {
      if (type !== 'down') return;
      doHit(g, hitTest(g, g.s, p));
    },

    draw(g, ctx) {
      const S = g.s, t = S.t;
      if (S.phase === 'shop') drawShop(g, ctx, S, t);
      else if (S.phase === 'serve') drawServe(g, ctx, S, t);
      else drawMap(g, ctx, S, t);
      if (S.phase === 'map' && !S.drive) {
        ctx.fillStyle = 'rgba(0,0,0,.45)'; g.rr(ctx, 210, 560, 380, 32, 12); ctx.fill();
        g.text(ctx, g.t(g.touch ? 'chooseSpotT' : 'chooseSpot'), 400, 576, { size: 15, color: '#fff', maxW: 370 });
      }
    },

    cover(ctx, w, h, k) {
      const sx = w / 800;
      ctx.save(); ctx.scale(sx, sx);
      drawBackdrop(k, ctx, 'beach', 0.5);
      ctx.fillStyle = '#f5d98b'; ctx.fillRect(0, 360, 800, h / sx);
      ctx.restore();
      drawTruckSide(k, ctx, w * 0.42, h * 0.24, 1.45, 0.3);
      const kids = [{ x: w * 0.12, look: 0, got: { cup: false, scoops: ['strawberry', 'vanilla'], top: 'cherry' } }, { x: w * 0.25, look: 1, got: { cup: true, scoops: ['mango', 'blueberry', 'mint'], top: 'sprinkles' } }, { x: w * 0.36, look: 4, got: null }];
      for (const c of kids) { ctx.save(); ctx.translate(0, h * 0.95 - 330); ctx.translate(c.x, 330); ctx.scale(1.45, 1.45); ctx.translate(-c.x, -330); drawKidC(k, ctx, { x: c.x, look: c.look, st: 1, pat: 9, max: 10, frown: 0, happy: c.got ? 1 : 0, got: c.got }, 0.15); ctx.restore(); }
    },
  });

  function hud(g, S) {
    const tg = TARGET[S.day];
    if (S.phase === 'shop') { g.hud([[g.t('day'), S.day + '/' + DAYS, '#ff5d8f'], ['💰', S.bank, '#ffd166']]); return; }
    const h = hourNow(S), hh = Math.floor(h), mm = Math.floor((h - hh) * 6) * 10;
    g.hud([[g.t('day'), S.day + '/' + DAYS, '#ff5d8f'], [g.t('money'), S.money + '/' + tg, S.money >= tg ? '#4cd964' : '#ffd166'], [g.t('clock'), Math.min(18, hh) + ':' + String(hh >= 18 ? 0 : mm).padStart(2, '0')]]);
  }
})();
