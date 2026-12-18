// ============================================================
//  מעבדת הפרחים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מגדלים פרחים ב-6 עציצים: שותלים זרע, משקים, נותנים דשן ומדליקים מנורה בלילה.
//  מעבירים אבקה במברשת מפרח לפרח ומקבלים זרעים חדשים — צבעים מתערבבים
//  (אדום+צהוב=כתום...) וצורות חדשות מופיעות. מוכרים בשוק וממלאים הזמנות.
//  8 שלבים עם יעד ומגבלת ימים. הספר של הפרחים שגילית נשמר (g.save).
// ============================================================
(function () {
  'use strict';
  const U = GK.U;
  const DT = 1 / 60;
  const DAY = 20, LIGHT = 14;
  // צבעים כמסכת ביטים: אדום 1, צהוב 2, כחול 4. 7 = לבן, 8 = קשת
  const CNAME = { 1: 'red', 2: 'yellow', 4: 'blue', 3: 'orange', 5: 'purple', 6: 'green', 7: 'white', 8: 'rainbow' };
  const CHEX = { 1: '#ff4d5e', 2: '#ffd23f', 4: '#4d8bff', 3: '#ff9a3c', 5: '#b366ff', 6: '#4fd36b', 7: '#f7f7ff', 8: '#ff6bd6' };
  const SHAPES = ['round', 'bell', 'star', 'heart'];
  const PRICE_C = { 1: 8, 2: 8, 4: 8, 3: 14, 5: 14, 6: 14, 7: 26, 8: 42 };
  const PRICE_S = [0, 2, 8, 12];
  const TOOLS = ['water', 'fert', 'brush', 'cut', 'shovel', 'lamp'];
  const STAGE_T = [7, 9, 9];
  const LV = [null,
    { goal: 'cash', n: 30, days: 6, seeds: [[1, 0], [1, 0], [1, 0], [2, 1], [2, 1]], coins: 20 },
    { goal: 'grow', c: 3, days: 6, seeds: [[1, 0], [1, 0], [2, 0], [2, 0]], coins: 20 },
    { goal: 'orders', n: 3, days: 8, seeds: [[1, 0], [2, 1], [4, 0], [4, 1]], coins: 30 },
    { goal: 'grow2', cs: [5, 6], days: 9, seeds: [[1, 0], [2, 0], [4, 0], [4, 1]], coins: 30 },
    { goal: 'grow', s: 2, days: 9, seeds: [[1, 0], [1, 1], [2, 0], [2, 1]], coins: 30 },
    { goal: 'grow', c: 7, days: 10, seeds: [[1, 0], [2, 0], [4, 0], [4, 1], [2, 1]], coins: 40 },
    { goal: 'cash', n: 150, days: 10, seeds: [[1, 0], [2, 1], [4, 0], [5, 2]], coins: 30 },
    { goal: 'grow', c: 8, days: 18, seeds: [[2, 0], [2, 1], [4, 0], [3, 1], [4, 2], [5, 0]], coins: 50 },
  ];
  const NLV = LV.length - 1;

  const TXT = {
    he: {
      title: 'מעבדת הפרחים',
      help: ['בחר זרע מהמגש ולחץ על עציץ ריק כדי לשתול', 'השקה כשהטיפה נמוכה. בלילה צמחים גדלים רק עם המנורה', 'מברשת: לחץ על פרח ואז על פרח אחר — יתקבלו זרעים חדשים ומעורבבים!', 'מספריים: קטוף ומכור. פרח כמו בהזמנה שווה הרבה יותר', 'אדום+צהוב=כתום, אדום+כחול=סגול, צהוב+כחול=ירוק… ומה יוצא מכולם יחד?', 'מקלדת: חצים לעציץ, Q W E R T כלים, L מנורה, 1–8 זרע, רווח לפעול'],
      helpTouch: ['בחר זרע מהמגש והקש על עציץ ריק כדי לשתול', 'השקה כשהטיפה נמוכה. בלילה צמחים גדלים רק עם המנורה', 'מברשת: הקש על פרח ואז על פרח אחר — יתקבלו זרעים חדשים ומעורבבים!', 'מספריים: קטוף ומכור. פרח כמו בהזמנה שווה הרבה יותר', 'אדום+צהוב=כתום, אדום+כחול=סגול, צהוב+כחול=ירוק… ומה יוצא מכולם יחד?'],
      water: 'השקיה', fert: 'דשן', brush: 'מברשת', cut: 'קטיף', shovel: 'את', lamp: 'מנורה',
      red: 'אדום', yellow: 'צהוב', blue: 'כחול', orange: 'כתום', purple: 'סגול', green: 'ירוק', white: 'לבן', rainbow: 'קשת',
      round: 'עגול', bell: 'פעמון', star: 'כוכב', heart: 'לב',
      flower: 'פרח {c} {s}', coins: 'מטבעות', day: 'יום', dayOf: 'יום {n}/{m}', seeds: 'זרעים', buy: 'קנה', orders: 'הזמנות', noOrders: 'אין הזמנות כרגע…',
      gCash: 'הרווח {n} מטבעות', gGrow: 'גדל פרח {x}', gGrow2: 'גדל פרח {a} ופרח {b}', gOrders: 'מלא {n} הזמנות', starShape: 'בצורת כוכב',
      noMoney: 'אין מספיק מטבעות', trayFull: 'מגש הזרעים מלא', notBloom: 'עוד לא פרח', pickPollen: 'אבקה מוכנה — לחץ על פרח אחר', pollinated: 'האבקה הצליחה!', thirsty: 'צמא!',
      planted: 'נשתל!', newSeeds: '+2 זרעים חדשים', newFound: 'גילוי חדש!', sold: 'נמכר', order: 'הזמנה!', died: 'הצמח נבל…', selfSeed: 'נשר זרע',
      timeUp: 'נגמרו הימים', doneIn: 'סיימת ב-{n} ימים', night: 'לילה', mystery: 'זרע מסתורי', chooseSeed: 'בחר זרע', empty: 'ריק',
    },
    en: {
      title: 'Bloom Lab',
      help: ['Pick a seed from the tray and click an empty pot to plant', 'Water when the drop is low. At night plants grow only with the lamp', 'Brush: click a flower, then another flower — you get new mixed seeds!', 'Scissors: pick and sell. A flower that matches an order is worth much more', 'Red+yellow=orange, red+blue=purple, yellow+blue=green… and all of them together?', 'Keys: arrows pick a pot, Q W E R T tools, L lamp, 1–8 seed, Space acts'],
      helpTouch: ['Pick a seed from the tray and tap an empty pot to plant', 'Water when the drop is low. At night plants grow only with the lamp', 'Brush: tap a flower, then another flower — you get new mixed seeds!', 'Scissors: pick and sell. A flower that matches an order is worth much more', 'Red+yellow=orange, red+blue=purple, yellow+blue=green… and all of them together?'],
      water: 'Water', fert: 'Feed', brush: 'Brush', cut: 'Pick', shovel: 'Shovel', lamp: 'Lamp',
      red: 'red', yellow: 'yellow', blue: 'blue', orange: 'orange', purple: 'purple', green: 'green', white: 'white', rainbow: 'rainbow',
      round: 'round', bell: 'bell', star: 'star', heart: 'heart',
      flower: '{c} {s} flower', coins: 'Coins', day: 'Day', dayOf: 'Day {n}/{m}', seeds: 'Seeds', buy: 'Buy', orders: 'Orders', noOrders: 'No orders right now…',
      gCash: 'Earn {n} coins', gGrow: 'Grow a {x} flower', gGrow2: 'Grow a {a} and a {b} flower', gOrders: 'Fill {n} orders', starShape: 'star-shaped',
      noMoney: 'Not enough coins', trayFull: 'The seed tray is full', notBloom: 'Not in bloom yet', pickPollen: 'Pollen ready — click another flower', pollinated: 'Pollinated!', thirsty: 'Thirsty!',
      planted: 'Planted!', newSeeds: '+2 new seeds', newFound: 'New discovery!', sold: 'Sold', order: 'Order!', died: 'The plant wilted…', selfSeed: 'A seed dropped',
      timeUp: 'The days ran out', doneIn: 'Done in {n} days', night: 'Night', mystery: 'Mystery seed', chooseSeed: 'Pick a seed', empty: 'Empty',
    },
    ar: {
      title: 'مختبر الأزهار',
      help: ['اختر بذرة من الصينية وانقر على أصيص فارغ لتزرعها', 'اسقِ عندما تنخفض القطرة. في الليل تنمو النباتات بالمصباح فقط', 'الفرشاة: انقر على زهرة ثم على زهرة أخرى — تحصل على بذور ممزوجة جديدة!', 'المقص: اقطف وبِع. الزهرة المطابقة لطلب تساوي أكثر بكثير', 'أحمر+أصفر=برتقالي، أحمر+أزرق=بنفسجي، أصفر+أزرق=أخضر… وماذا لو اجتمعت كلها؟', 'المفاتيح: الأسهم للأصيص، Q W E R T للأدوات، L للمصباح، 1–8 للبذرة، المسافة للتنفيذ'],
      helpTouch: ['اختر بذرة من الصينية والمس أصيصاً فارغاً لتزرعها', 'اسقِ عندما تنخفض القطرة. في الليل تنمو النباتات بالمصباح فقط', 'الفرشاة: المس زهرة ثم زهرة أخرى — تحصل على بذور ممزوجة جديدة!', 'المقص: اقطف وبِع. الزهرة المطابقة لطلب تساوي أكثر بكثير', 'أحمر+أصفر=برتقالي، أحمر+أزرق=بنفسجي، أصفر+أزرق=أخضر… وماذا لو اجتمعت كلها؟'],
      water: 'سقي', fert: 'سماد', brush: 'فرشاة', cut: 'قطف', shovel: 'مجرفة', lamp: 'مصباح',
      red: 'حمراء', yellow: 'صفراء', blue: 'زرقاء', orange: 'برتقالية', purple: 'بنفسجية', green: 'خضراء', white: 'بيضاء', rainbow: 'قزحية',
      round: 'مستديرة', bell: 'جرسية', star: 'نجمية', heart: 'قلبية',
      flower: 'زهرة {c} {s}', coins: 'العملات', day: 'اليوم', dayOf: 'اليوم {n}/{m}', seeds: 'البذور', buy: 'اشترِ', orders: 'الطلبات', noOrders: 'لا طلبات الآن…',
      gCash: 'اربح {n} عملة', gGrow: 'ازرع زهرة {x}', gGrow2: 'ازرع زهرة {a} وزهرة {b}', gOrders: 'لبِّ {n} طلبات', starShape: 'نجمية الشكل',
      noMoney: 'العملات لا تكفي', trayFull: 'صينية البذور ممتلئة', notBloom: 'لم تزهر بعد', pickPollen: 'اللقاح جاهز — انقر على زهرة أخرى', pollinated: 'نجح التلقيح!', thirsty: 'عطشانة!',
      planted: 'زُرعت!', newSeeds: '+2 بذور جديدة', newFound: 'اكتشاف جديد!', sold: 'بيعت', order: 'طلب!', died: 'ذبلت النبتة…', selfSeed: 'سقطت بذرة',
      timeUp: 'انتهت الأيام', doneIn: 'أنهيت في {n} أيام', night: 'ليل', mystery: 'بذرة غامضة', chooseSeed: 'اختر بذرة', empty: 'فارغ',
    },
    es: {
      title: 'Laboratorio de Flores',
      help: ['Elige una semilla de la bandeja y haz clic en una maceta vacía para plantar', 'Riega cuando la gota esté baja. De noche solo crecen con la lámpara', 'Pincel: clic en una flor y luego en otra: ¡salen semillas mezcladas nuevas!', 'Tijeras: corta y vende. Una flor igual a un pedido vale mucho más', 'Rojo+amarillo=naranja, rojo+azul=morado, amarillo+azul=verde… ¿y todos juntos?', 'Teclas: flechas maceta, Q W E R T herramientas, L lámpara, 1–8 semilla, Espacio usar'],
      helpTouch: ['Elige una semilla de la bandeja y toca una maceta vacía para plantar', 'Riega cuando la gota esté baja. De noche solo crecen con la lámpara', 'Pincel: toca una flor y luego otra: ¡salen semillas mezcladas nuevas!', 'Tijeras: corta y vende. Una flor igual a un pedido vale mucho más', 'Rojo+amarillo=naranja, rojo+azul=morado, amarillo+azul=verde… ¿y todos juntos?'],
      water: 'Regar', fert: 'Abono', brush: 'Pincel', cut: 'Cortar', shovel: 'Pala', lamp: 'Lámpara',
      red: 'roja', yellow: 'amarilla', blue: 'azul', orange: 'naranja', purple: 'morada', green: 'verde', white: 'blanca', rainbow: 'arcoíris',
      round: 'redonda', bell: 'campana', star: 'estrella', heart: 'corazón',
      flower: 'flor {c} {s}', coins: 'Monedas', day: 'Día', dayOf: 'Día {n}/{m}', seeds: 'Semillas', buy: 'Comprar', orders: 'Pedidos', noOrders: 'No hay pedidos ahora…',
      gCash: 'Gana {n} monedas', gGrow: 'Cultiva una flor {x}', gGrow2: 'Cultiva una flor {a} y una {b}', gOrders: 'Cumple {n} pedidos', starShape: 'de estrella',
      noMoney: 'No tienes monedas suficientes', trayFull: 'La bandeja está llena', notBloom: 'Aún no florece', pickPollen: 'Polen listo: haz clic en otra flor', pollinated: '¡Polinizada!', thirsty: '¡Tiene sed!',
      planted: '¡Plantada!', newSeeds: '+2 semillas nuevas', newFound: '¡Nuevo descubrimiento!', sold: 'Vendida', order: '¡Pedido!', died: 'La planta se marchitó…', selfSeed: 'Cayó una semilla',
      timeUp: 'Se acabaron los días', doneIn: 'Hecho en {n} días', night: 'Noche', mystery: 'Semilla misteriosa', chooseSeed: 'Elige una semilla', empty: 'Vacía',
    },
    fr: {
      title: 'Labo des Fleurs',
      help: ['Choisis une graine dans le plateau et clique sur un pot vide pour planter', 'Arrose quand la goutte est basse. La nuit, ça pousse seulement avec la lampe', 'Pinceau : clique sur une fleur puis sur une autre — de nouvelles graines mélangées !', 'Ciseaux : cueille et vends. Une fleur qui correspond à une commande vaut bien plus', 'Rouge+jaune=orange, rouge+bleu=violet, jaune+bleu=vert… et tous ensemble ?', 'Clavier : flèches pot, Q W E R T outils, L lampe, 1–8 graine, Espace agir'],
      helpTouch: ['Choisis une graine dans le plateau et touche un pot vide pour planter', 'Arrose quand la goutte est basse. La nuit, ça pousse seulement avec la lampe', 'Pinceau : touche une fleur puis une autre — de nouvelles graines mélangées !', 'Ciseaux : cueille et vends. Une fleur qui correspond à une commande vaut bien plus', 'Rouge+jaune=orange, rouge+bleu=violet, jaune+bleu=vert… et tous ensemble ?'],
      water: 'Arroser', fert: 'Engrais', brush: 'Pinceau', cut: 'Cueillir', shovel: 'Pelle', lamp: 'Lampe',
      red: 'rouge', yellow: 'jaune', blue: 'bleue', orange: 'orange', purple: 'violette', green: 'verte', white: 'blanche', rainbow: 'arc-en-ciel',
      round: 'ronde', bell: 'clochette', star: 'étoile', heart: 'cœur',
      flower: 'fleur {c} {s}', coins: 'Pièces', day: 'Jour', dayOf: 'Jour {n}/{m}', seeds: 'Graines', buy: 'Acheter', orders: 'Commandes', noOrders: 'Pas de commande pour l’instant…',
      gCash: 'Gagne {n} pièces', gGrow: 'Fais pousser une fleur {x}', gGrow2: 'Fais pousser une fleur {a} et une {b}', gOrders: 'Remplis {n} commandes', starShape: 'en étoile',
      noMoney: 'Pas assez de pièces', trayFull: 'Le plateau est plein', notBloom: 'Pas encore en fleur', pickPollen: 'Pollen prêt — clique sur une autre fleur', pollinated: 'Pollinisée !', thirsty: 'Elle a soif !',
      planted: 'Plantée !', newSeeds: '+2 nouvelles graines', newFound: 'Nouvelle découverte !', sold: 'Vendue', order: 'Commande !', died: 'La plante a fané…', selfSeed: 'Une graine est tombée',
      timeUp: 'Plus de jours', doneIn: 'Fini en {n} jours', night: 'Nuit', mystery: 'Graine mystère', chooseSeed: 'Choisis une graine', empty: 'Vide',
    },
    pt: {
      title: 'Laboratório de Flores',
      help: ['Escolha uma semente na bandeja e clique num vaso vazio para plantar', 'Regue quando a gota estiver baixa. À noite só cresce com a lâmpada', 'Pincel: clique numa flor e depois em outra — saem sementes misturadas novas!', 'Tesoura: colha e venda. Uma flor igual a um pedido vale muito mais', 'Vermelho+amarelo=laranja, vermelho+azul=roxo, amarelo+azul=verde… e todos juntos?', 'Teclas: setas vaso, Q W E R T ferramentas, L lâmpada, 1–8 semente, Espaço usa'],
      helpTouch: ['Escolha uma semente na bandeja e toque num vaso vazio para plantar', 'Regue quando a gota estiver baixa. À noite só cresce com a lâmpada', 'Pincel: toque numa flor e depois em outra — saem sementes misturadas novas!', 'Tesoura: colha e venda. Uma flor igual a um pedido vale muito mais', 'Vermelho+amarelo=laranja, vermelho+azul=roxo, amarelo+azul=verde… e todos juntos?'],
      water: 'Regar', fert: 'Adubo', brush: 'Pincel', cut: 'Colher', shovel: 'Pá', lamp: 'Lâmpada',
      red: 'vermelha', yellow: 'amarela', blue: 'azul', orange: 'laranja', purple: 'roxa', green: 'verde', white: 'branca', rainbow: 'arco-íris',
      round: 'redonda', bell: 'sino', star: 'estrela', heart: 'coração',
      flower: 'flor {c} {s}', coins: 'Moedas', day: 'Dia', dayOf: 'Dia {n}/{m}', seeds: 'Sementes', buy: 'Comprar', orders: 'Pedidos', noOrders: 'Sem pedidos agora…',
      gCash: 'Ganhe {n} moedas', gGrow: 'Cultive uma flor {x}', gGrow2: 'Cultive uma flor {a} e uma {b}', gOrders: 'Atenda {n} pedidos', starShape: 'em estrela',
      noMoney: 'Moedas insuficientes', trayFull: 'A bandeja está cheia', notBloom: 'Ainda não floriu', pickPollen: 'Pólen pronto — clique em outra flor', pollinated: 'Polinizada!', thirsty: 'Com sede!',
      planted: 'Plantada!', newSeeds: '+2 sementes novas', newFound: 'Nova descoberta!', sold: 'Vendida', order: 'Pedido!', died: 'A planta murchou…', selfSeed: 'Caiu uma semente',
      timeUp: 'Os dias acabaram', doneIn: 'Feito em {n} dias', night: 'Noite', mystery: 'Semente misteriosa', chooseSeed: 'Escolha uma semente', empty: 'Vazio',
    },
    ru: {
      title: 'Цветочная лаборатория',
      help: ['Выбери семечко на подносе и нажми на пустой горшок, чтобы посадить', 'Поливай, когда капля низкая. Ночью растения растут только с лампой', 'Кисточка: нажми на цветок, потом на другой — получишь новые смешанные семена!', 'Ножницы: срежь и продай. Цветок как в заказе стоит гораздо дороже', 'Красный+жёлтый=оранжевый, красный+синий=фиолетовый, жёлтый+синий=зелёный… а все вместе?', 'Клавиши: стрелки — горшок, Q W E R T — инструменты, L — лампа, 1–8 — семечко, Пробел — действие'],
      helpTouch: ['Выбери семечко на подносе и коснись пустого горшка, чтобы посадить', 'Поливай, когда капля низкая. Ночью растения растут только с лампой', 'Кисточка: коснись цветка, потом другого — получишь новые смешанные семена!', 'Ножницы: срежь и продай. Цветок как в заказе стоит гораздо дороже', 'Красный+жёлтый=оранжевый, красный+синий=фиолетовый, жёлтый+синий=зелёный… а все вместе?'],
      water: 'Полить', fert: 'Подкормка', brush: 'Кисточка', cut: 'Срезать', shovel: 'Лопатка', lamp: 'Лампа',
      red: 'красный', yellow: 'жёлтый', blue: 'синий', orange: 'оранжевый', purple: 'фиолетовый', green: 'зелёный', white: 'белый', rainbow: 'радужный',
      round: 'круглый', bell: 'колокольчик', star: 'звёздочка', heart: 'сердечко',
      flower: 'цветок: {c}, {s}', coins: 'Монеты', day: 'День', dayOf: 'День {n}/{m}', seeds: 'Семена', buy: 'Купить', orders: 'Заказы', noOrders: 'Пока нет заказов…',
      gCash: 'Заработай {n} монет', gGrow: 'Вырасти {x} цветок', gGrow2: 'Вырасти {a} и {b} цветок', gOrders: 'Выполни {n} заказа', starShape: 'звёздчатый',
      noMoney: 'Не хватает монет', trayFull: 'Поднос полон', notBloom: 'Ещё не расцвёл', pickPollen: 'Пыльца готова — нажми на другой цветок', pollinated: 'Опылено!', thirsty: 'Хочет пить!',
      planted: 'Посажено!', newSeeds: '+2 новых семечка', newFound: 'Новое открытие!', sold: 'Продано', order: 'Заказ!', died: 'Растение завяло…', selfSeed: 'Упало семечко',
      timeUp: 'Дни закончились', doneIn: 'Готово за {n} дн.', night: 'Ночь', mystery: 'Загадочное семечко', chooseSeed: 'Выбери семечко', empty: 'Пусто',
    },
    de: {
      title: 'Blumenlabor',
      help: ['Wähle einen Samen aus der Schale und klicke auf einen leeren Topf', 'Gieß, wenn der Tropfen niedrig ist. Nachts wächst es nur mit der Lampe', 'Pinsel: klick eine Blume, dann eine andere — es gibt neue gemischte Samen!', 'Schere: pflücken und verkaufen. Eine Blume wie in der Bestellung bringt viel mehr', 'Rot+Gelb=Orange, Rot+Blau=Lila, Gelb+Blau=Grün… und alle zusammen?', 'Tasten: Pfeile Topf, Q W E R T Werkzeuge, L Lampe, 1–8 Samen, Leertaste benutzen'],
      helpTouch: ['Wähle einen Samen aus der Schale und tippe auf einen leeren Topf', 'Gieß, wenn der Tropfen niedrig ist. Nachts wächst es nur mit der Lampe', 'Pinsel: tipp eine Blume, dann eine andere — es gibt neue gemischte Samen!', 'Schere: pflücken und verkaufen. Eine Blume wie in der Bestellung bringt viel mehr', 'Rot+Gelb=Orange, Rot+Blau=Lila, Gelb+Blau=Grün… und alle zusammen?'],
      water: 'Gießen', fert: 'Dünger', brush: 'Pinsel', cut: 'Pflücken', shovel: 'Schaufel', lamp: 'Lampe',
      red: 'rote', yellow: 'gelbe', blue: 'blaue', orange: 'orange', purple: 'lila', green: 'grüne', white: 'weiße', rainbow: 'Regenbogen-',
      round: 'runde', bell: 'Glocken-', star: 'Stern-', heart: 'Herz-',
      flower: '{c} {s}blume', coins: 'Münzen', day: 'Tag', dayOf: 'Tag {n}/{m}', seeds: 'Samen', buy: 'Kaufen', orders: 'Bestellungen', noOrders: 'Gerade keine Bestellungen…',
      gCash: 'Verdiene {n} Münzen', gGrow: 'Züchte eine {x} Blume', gGrow2: 'Züchte eine {a} und eine {b} Blume', gOrders: 'Erfülle {n} Bestellungen', starShape: 'sternförmige',
      noMoney: 'Nicht genug Münzen', trayFull: 'Die Samenschale ist voll', notBloom: 'Blüht noch nicht', pickPollen: 'Pollen bereit — klick eine andere Blume', pollinated: 'Bestäubt!', thirsty: 'Durstig!',
      planted: 'Gepflanzt!', newSeeds: '+2 neue Samen', newFound: 'Neue Entdeckung!', sold: 'Verkauft', order: 'Bestellung!', died: 'Die Pflanze ist verwelkt…', selfSeed: 'Ein Samen fiel',
      timeUp: 'Die Tage sind um', doneIn: 'Geschafft in {n} Tagen', night: 'Nacht', mystery: 'Wundersamen', chooseSeed: 'Wähle einen Samen', empty: 'Leer',
    },
  };

  // ---------- גנטיקה ----------
  const pickOf = (a, b, R) => (R() < 0.5 ? a : b);
  function crossColor(a, b, R) {
    if (a === 8 || b === 8) return a === b ? 8 : R() < 0.5 ? 8 : (a === 8 ? b : a);
    const u = a | b;
    if (a === 7 && b === 7) return R() < 0.6 ? 8 : 7;
    if (u === 7) { if (a === 7 || b === 7) return R() < 0.35 ? 8 : R() < 0.6 ? 7 : pickOf(a, b, R); return R() < 0.55 ? 7 : pickOf(a, b, R); }
    if (a === b) return a;
    return R() < 0.65 ? u : pickOf(a, b, R);
  }
  function crossShape(a, b, R) {
    if (a === b) return R() < 0.05 ? Math.min(3, a + 1) : a;
    const lo = Math.min(a, b), hi = Math.max(a, b);
    if (lo === 0 && hi === 1) return R() < 0.4 ? 2 : pickOf(a, b, R);
    if (hi === 2) return R() < 0.3 ? 3 : pickOf(a, b, R);
    if (hi === 3) return R() < 0.5 ? 3 : lo;
    return pickOf(a, b, R);
  }
  const cross = (a, b, R = Math.random) => ({ c: crossColor(a.c, b.c, R), s: crossShape(a.s, b.s, R) });
  const gkey = gn => gn.c + ':' + gn.s;
  function chance(a, b, test) { let n = 0; for (let i = 0; i < 60; i++) if (test(cross(a, b))) n++; return n / 60; }

  // ---------- פריסה ----------
  const POT = i => ({ x: 14 + (i % 3) * 180, y: 64 + Math.floor(i / 3) * 266, w: 172, h: 258 });
  const TOOLR = i => ({ x: 568 + (i % 3) * 76, y: 64 + Math.floor(i / 3) * 66, w: 70, h: 60 });
  const SLOT = i => ({ x: 568 + (i % 4) * 56, y: 222 + Math.floor(i / 4) * 58, w: 52, h: 54 });
  const BUYR = i => ({ x: 568 + i * 76, y: 342, w: 70, h: 40 });
  const ORDR = i => ({ x: 568, y: 412 + i * 92, w: 222, h: 84 });
  const inR = (p, R) => R && p.x >= R.x && p.x <= R.x + R.w && p.y >= R.y && p.y <= R.y + R.h;
  const MAXSEED = 8;

  // ---------- מצב ----------
  function newState(g, lv, demo) {
    const L = LV[lv];
    const S = {
      lv, L, demo: !!demo, t: 0, day: 1, dayT: 0, coins: L.coins, earned: 0, filled: 0, lamp: false,
      pots: [0, 1, 2, 3, 4, 5].map(i => ({ i, p: null, pop: -9 })),
      seeds: L.seeds.map(([c, s]) => ({ c, s, known: true })), tool: 'water', seedSel: -1, pollen: null, cur: 0,
      orders: [], orderT: 6, found: {}, ended: false, errT: -9, botT: 0.6, book: g && g.load ? g.load('book', {}) : {},
    };
    return S;
  }
  const lightOn = S => S.dayT < LIGHT || S.lamp;
  const isNight = S => S.dayT >= LIGHT;
  function mkPlant(gene) { return { gene, st: 0, gr: 0, water: 70, fert: 0, dry: 0, bloomT: 0, poll: null, podT: 0, dead: false, sway: Math.random() * 6 }; }

  // ---------- פעולות ----------
  function err(g, S, key) { if (S.demo || S.t - S.errT < 0.4) return false; S.errT = S.t; g.sfx('error'); g.msg(g.t(key), 1000, '#ffb3a8'); return false; }
  const flowerName = (g, gn) => g.t('flower', { c: g.t(CNAME[gn.c]), s: g.t(SHAPES[gn.s]) });
  function addSeed(S, gn, known) { if (S.seeds.length >= MAXSEED) return false; S.seeds.push({ c: gn.c, s: gn.s, known: !!known }); return true; }
  function potCenter(i) { const R = POT(i); return [R.x + R.w / 2, R.y + R.h / 2]; }
  function plant(g, S, i, k) {
    const pot = S.pots[i], sd = S.seeds[k];
    if (!sd) return err(g, S, 'chooseSeed');
    if (pot.p) return false;
    S.seeds.splice(k, 1); S.seedSel = -1; if (S.tool === 'seed') S.tool = 'water';
    pot.p = mkPlant({ c: sd.c, s: sd.s }); pot.p.mystery = !sd.known; pot.pop = S.t;
    const [x, y] = potCenter(i);
    g.sfx('place'); g.burst(x, y + 70, { n: 10, color: ['#8a5a3a', '#6a4020'], speed: 2, life: 22 });
    return true;
  }
  function usePot(g, S, i) {
    const pot = S.pots[i], P = pot.p, [x, y] = potCenter(i);
    S.cur = i;
    if (!P) {
      if (S.tool === 'shovel' && S.seedSel < 0) return false;
      if (!S.seeds.length) return err(g, S, 'chooseSeed');
      return plant(g, S, i, S.seedSel >= 0 ? S.seedSel : 0);
    }
    pot.pop = S.t;
    if (P.st === 4) { // תרמיל זרעים
      const n = (addSeed(S, cross(P.poll.a, P.poll.b), false) ? 1 : 0) + (addSeed(S, cross(P.poll.a, P.poll.b), false) ? 1 : 0);
      if (!n) return err(g, S, 'trayFull');
      pot.p = null; g.sfx('pop'); g.sfx('coin', { p: 1.3 });
      g.float(x, y - 40, g.t('newSeeds'), { color: '#8dffa0', size: 20 });
      g.burst(x, y - 20, { n: 16, color: ['#c9a36a', '#8dffa0'], speed: 3, life: 28 });
      return true;
    }
    switch (S.tool) {
      case 'water':
        if (P.dead) return false;
        P.water = Math.min(100, P.water + 55); P.dry = 0;
        g.sfx('splash');
        for (let k = 0; k < 10; k++) g.burst(x + U.rnd(-30, 30), y + 30, { n: 1, color: '#7fd4ff', speed: 1.5, life: 24, dir: Math.PI / 2, spread: 0.6, gravity: 0.15 });
        return true;
      case 'fert':
        if (P.dead || P.st >= 3) return false;
        if (S.coins < 3) return err(g, S, 'noMoney');
        S.coins -= 3; P.fert = 14;
        g.sfx('power', { p: 1.2 }); g.burst(x, y + 50, { n: 14, color: ['#ffd166', '#8dffa0'], speed: 2.5, life: 26 });
        return true;
      case 'brush':
        if (P.dead) return false;
        if (P.st !== 3 || P.poll) return err(g, S, 'notBloom');
        if (!S.pollen || S.pollen.from === i) {
          S.pollen = { gene: P.gene, from: i };
          g.sfx('pop', { p: 1.4 }); g.burst(x, y - 50, { n: 14, color: [CHEX[P.gene.c], '#fff6a0'], speed: 2, life: 30, gravity: -0.02 });
          if (!S.demo) g.msg(g.t('pickPollen'), 1200, '#fff6a0');
          return true;
        }
        P.poll = { a: S.pollen.gene, b: P.gene }; P.podT = 3; S.pollen = null;
        g.sfx('score'); g.burst(x, y - 50, { n: 24, color: ['#fff6a0', '#ffb3e6', '#fff'], speed: 3, life: 34, gravity: -0.03 });
        if (!S.demo) g.msg(g.t('pollinated'), 1000, '#ffb3e6');
        return true;
      case 'cut':
        if (P.dead) { pot.p = null; g.sfx('break'); return true; }
        if (P.st !== 3 || P.poll) return err(g, S, 'notBloom');
        sell(g, S, i, P.gene);
        pot.p = null;
        return true;
      case 'shovel':
        pot.p = null; if (S.pollen && S.pollen.from === i) S.pollen = null;
        g.sfx('break'); g.burst(x, y + 60, { n: 16, color: ['#8a5a3a', '#4fd36b'], speed: 3, life: 26 });
        return true;
    }
    return false;
  }
  function sell(g, S, i, gene) {
    const [x, y] = potCenter(i);
    const oi = S.orders.findIndex(o => o.c === gene.c && (o.s == null || o.s === gene.s));
    let pay;
    if (oi >= 0) { pay = S.orders[oi].pay; S.orders.splice(oi, 1); S.filled++; g.sfx('win'); g.float(x, y - 70, g.t('order'), { color: '#ffd166', size: 26 }); }
    else { pay = PRICE_C[gene.c] + PRICE_S[gene.s]; g.sfx('coin'); }
    S.coins += pay; S.earned += pay;
    g.float(x, y - 40, '+' + pay, { color: '#ffd166', size: 24 });
    g.burst(x, y - 40, { n: 20, color: ['#ffd166', CHEX[gene.c]], speed: 3.5, life: 30 });
  }
  function buySeed(g, S, k) {
    const c = [1, 2, 4][k];
    if (S.coins < 6) return err(g, S, 'noMoney');
    if (S.seeds.length >= MAXSEED) return err(g, S, 'trayFull');
    S.coins -= 6; addSeed(S, { c, s: Math.random() < 0.5 ? 0 : 1 }, true);
    g.sfx('coin', { p: 0.8 });
    return true;
  }
  function setTool(g, S, tool) {
    if (tool === 'lamp') { S.lamp = !S.lamp; g.sfx(S.lamp ? 'power' : 'click'); return; }
    S.tool = tool; S.seedSel = -1; if (tool !== 'brush') S.pollen = null; g.sfx('click');
  }
  function selSeed(g, S, k) { if (!S.seeds[k]) return; S.seedSel = S.seedSel === k ? -1 : k; S.tool = S.seedSel >= 0 ? 'seed' : 'water'; g.sfx('click', { p: 1.2 }); }

  // ---------- יעדים ----------
  function goalDone(S) {
    const L = S.L;
    if (L.goal === 'cash') return S.earned >= L.n;
    if (L.goal === 'orders') return S.filled >= L.n;
    if (L.goal === 'grow2') return L.cs.every(c => Object.keys(S.found).some(k => +k.split(':')[0] === c));
    return Object.keys(S.found).some(k => { const [c, s] = k.split(':').map(Number); return (L.c == null || c === L.c) && (L.s == null || s === L.s); });
  }
  function goalText(g, S) {
    const L = S.L;
    if (L.goal === 'cash') return g.t('gCash', { n: L.n }) + '  (' + Math.min(S.earned, L.n) + '/' + L.n + ')';
    if (L.goal === 'orders') return g.t('gOrders', { n: L.n }) + '  (' + Math.min(S.filled, L.n) + '/' + L.n + ')';
    if (L.goal === 'grow2') return g.t('gGrow2', { a: g.t(CNAME[L.cs[0]]), b: g.t(CNAME[L.cs[1]]) });
    return g.t('gGrow', { x: L.c != null ? g.t(CNAME[L.c]) : g.t('starShape') });
  }
  function newOrder(S) {
    const pool = S.lv <= 3 ? [1, 2, 4] : S.lv <= 4 ? [1, 2, 4, 3, 5, 6] : [1, 2, 4, 3, 5, 6, 3, 5, 6, 7];
    const c = U.pick(pool), s = S.lv >= 5 && Math.random() < 0.35 ? U.ri(0, 1) : null;
    return { c, s, pay: Math.round((PRICE_C[c] + (s != null ? 4 : 0)) * 2.2 + 6), t: 70, max: 70 };
  }

  // ---------- סימולציה ----------
  function sim(g, S) {
    S.t += DT; S.dayT += DT;
    if (S.dayT >= DAY) { S.dayT -= DAY; S.day++; if (!S.demo) g.sfx('score', { p: 0.7 }); }
    if (S.lamp && isNight(S)) { S.lampT = (S.lampT || 0) + DT; if (S.lampT >= 2.5) { S.lampT = 0; S.coins = Math.max(0, S.coins - 1); } }
    const light = lightOn(S);
    for (const pot of S.pots) {
      const P = pot.p; if (!P) continue;
      const [x, y] = potCenter(pot.i);
      if (P.dead) continue;
      if (P.st < 4) P.water = Math.max(0, P.water - DT * (P.st === 3 ? 2.2 : 3));
      if (P.fert > 0) P.fert -= DT;
      if (P.water <= 0) { P.dry += DT; if (P.dry > 9) { P.dead = true; if (!S.demo) { g.sfx('lose'); g.msg(g.t('died'), 1200, '#ffb3a8'); } } continue; }
      if (P.st < 3) {
        if (light && P.water > 12) P.gr += DT / STAGE_T[P.st] * (P.fert > 0 ? 1.8 : 1);
        if (P.gr >= 1) {
          P.gr = 0; P.st++; pot.pop = S.t;
          g.sfx('pop', { p: 0.8 + P.st * 0.15 });
          if (P.st === 3) {
            const k = gkey(P.gene), isNew = !S.book[k];
            P.mystery = false; S.found[k] = 1;
            g.burst(x, y - 50, { n: 26, color: [CHEX[P.gene.c], '#fff'], speed: 3.5, life: 34 });
            if (isNew && !S.demo) { S.book[k] = 1; g.save('book', S.book); g.float(x, y - 90, g.t('newFound'), { color: '#ffd166', size: 22, life: 70 }); g.sfx('power'); }
          }
        }
      } else if (P.st === 3) {
        if (P.poll) { P.podT -= DT; if (P.podT <= 0) { P.st = 4; pot.pop = S.t; g.sfx('pop', { p: 0.6 }); } }
        else {
          P.bloomT += DT;
          if (P.bloomT > 42) { pot.p = null; if (S.pollen && S.pollen.from === pot.i) S.pollen = null; if (addSeed(S, P.gene, true) && !S.demo) { g.float(x, y - 30, g.t('selfSeed'), { color: '#c9e8ff', size: 18 }); } g.sfx('whoosh'); }
        }
      }
    }
    // הזמנות
    if (S.lv >= 1) {
      if ((S.orderT -= DT) <= 0 && S.orders.length < 2) { S.orders.push(newOrder(S)); S.orderT = U.rnd(14, 24); if (!S.demo) g.sfx('tick'); }
      for (let k = S.orders.length - 1; k >= 0; k--) if ((S.orders[k].t -= DT) <= 0) S.orders.splice(k, 1);
    }
  }

  // ---------- בוט ----------
  function targetTest(S) {
    const L = S.L;
    if (L.goal === 'grow') return gn => (L.c == null || gn.c === L.c) && (L.s == null || gn.s === L.s);
    if (L.goal === 'grow2') { const need = L.cs.filter(c => !Object.keys(S.found).some(k => +k.split(':')[0] === c)); return gn => need.includes(gn.c); }
    return null;
  }
  function botStep(g, S) {
    if ((S.botT -= DT) > 0) return;
    S.botT = 0.45;
    const test = targetTest(S);
    const pots = S.pots;
    // תרמילים
    for (const pot of pots) if (pot.p && pot.p.st === 4 && S.seeds.length <= MAXSEED - 2) { usePot(g, S, pot.i); return; }
    for (const pot of pots) if (pot.p && pot.p.dead) { setTool(g, S, 'shovel'); usePot(g, S, pot.i); return; }
    // השקיה
    for (const pot of pots) if (pot.p && pot.p.st < 4 && pot.p.water < 35) { if (S.tool !== 'water') setTool(g, S, 'water'); usePot(g, S, pot.i); return; }
    // מנורה בלילה
    const growing = pots.some(p => p.p && p.p.st < 3);
    if (isNight(S) !== S.lamp && (S.lamp || (growing && S.coins > 8))) { setTool(g, S, 'lamp'); return; }
    if (S.lamp && S.coins < 4) { setTool(g, S, 'lamp'); return; }
    const blooms = pots.filter(p => p.p && p.p.st === 3 && !p.p.poll);
    const bits = n => (n === 8 ? 4 : (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1));
    const keep = pot => test && (test(pot.p.gene) || (S.L.c >= 7 && bits(pot.p.gene.c) >= 2) || (S.L.s != null && pot.p.gene.s >= 1));
    // מכירה להזמנות
    for (const pot of blooms) if (S.orders.some(o => o.c === pot.p.gene.c && (o.s == null || o.s === pot.p.gene.s))) { if (!keep(pot)) { if (S.tool !== 'cut') setTool(g, S, 'cut'); usePot(g, S, pot.i); return; } }
    // האבקה לפי היעד
    if (blooms.length >= 2 && S.seeds.length <= MAXSEED - 2) {
      let best = null, bp = 0;
      for (const a of blooms) for (const b of blooms) if (a !== b) {
        const ga = a.p.gene, gb = b.p.gene;
        const p = test ? chance(ga, gb, test) * 10 + (S.L.s != null ? (ga.s !== gb.s ? 0.3 : 0) : chance(ga, gb, gn => bits(gn.c) > Math.max(bits(ga.c), bits(gb.c))) * 0.5) : 0.3;
        if (p > bp) { bp = p; best = [a, b]; }
      }
      if (best && bp > 0.1) {
        if (S.tool !== 'brush') { setTool(g, S, 'brush'); return; }
        if (!S.pollen || S.pollen.from !== best[0].i) { usePot(g, S, best[0].i); return; }
        usePot(g, S, best[1].i); return;
      }
    }
    // כסף: קוטפים פרחים שאין בהם צורך
    const needMoney = S.L.goal === 'cash' || S.L.goal === 'orders' || S.coins < 12;
    for (const pot of blooms) if (needMoney && pot.p.bloomT > (S.L.goal === 'orders' ? 20 : 3) && !keep(pot)) { if (S.tool !== 'cut') setTool(g, S, 'cut'); usePot(g, S, pot.i); return; }
    // שתילה
    const empty = pots.find(p => !p.p);
    if (empty && S.seeds.length) {
      let k = S.seeds.findIndex(s => !s.known);
      if (k < 0 && test) {
        // זרע ששייך לזוג טוב
        let bk = 0, bv = -1;
        S.seeds.forEach((s, i) => { let v = 0; for (const o of S.seeds.concat(pots.filter(p => p.p).map(p => p.p.gene))) if (o !== s) v = Math.max(v, chance(s, o, test)); if (v > bv) { bv = v; bk = i; } });
        k = bk;
      }
      if (k < 0) k = 0;
      selSeed(g, S, k); usePot(g, S, empty.i); return;
    }
    if (empty && !S.seeds.length && S.coins >= 6) {
      let k = U.ri(0, 2);
      if (test) { let bv = -1; for (let c = 0; c < 3; c++) { const gn = { c: [1, 2, 4][c], s: 0 }; let v = 0; for (const p of pots) if (p.p) v = Math.max(v, chance(gn, p.p.gene, test)); if (v > bv) { bv = v; k = c; } } }
      buySeed(g, S, k); return;
    }
    // דשן
    for (const pot of pots) if (pot.p && pot.p.st < 3 && pot.p.fert <= 0 && S.coins > 15) { if (S.tool !== 'fert') setTool(g, S, 'fert'); usePot(g, S, pot.i); return; }
  }

  // ---------- ציור ----------
  function petalShape(ctx, shape, r) {
    ctx.beginPath();
    if (shape === 0) { for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; ctx.moveTo(Math.cos(a) * r * 0.55 + Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.55 + Math.sin(a) * r * 0.45); ctx.ellipse(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.45, r * 0.32, a, 0, 6.3); } }
    else if (shape === 1) { ctx.moveTo(-r * 0.75, -r * 0.5); ctx.quadraticCurveTo(-r * 0.8, r * 0.7, -r * 0.95, r * 0.85); ctx.lineTo(-r * 0.45, r * 0.6); ctx.lineTo(0, r * 0.9); ctx.lineTo(r * 0.45, r * 0.6); ctx.lineTo(r * 0.95, r * 0.85); ctx.quadraticCurveTo(r * 0.8, r * 0.7, r * 0.75, -r * 0.5); ctx.quadraticCurveTo(0, -r * 1.05, -r * 0.75, -r * 0.5); }
    else if (shape === 2) { for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k / 10 * Math.PI * 2, rr = k % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); }
    else { ctx.moveTo(0, r * 0.85); ctx.bezierCurveTo(-r * 1.3, -r * 0.1, -r * 0.6, -r * 1.05, 0, -r * 0.4); ctx.bezierCurveTo(r * 0.6, -r * 1.05, r * 1.3, -r * 0.1, 0, r * 0.85); }
  }
  function flowerHead(ctx, gene, x, y, r, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3) * 0.08);
    if (gene.c === 8) {
      const cols = ['#ff4d5e', '#ff9a3c', '#ffd23f', '#4fd36b', '#4d8bff', '#b366ff'];
      petalShape(ctx, gene.s, r); ctx.save(); ctx.clip();
      for (let k = 0; k < 6; k++) { ctx.fillStyle = cols[k]; ctx.fillRect(-r, -r + k * r / 3, 2 * r, r / 3 + 1); }
      ctx.restore();
    } else {
      const gr = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      gr.addColorStop(0, U.shade(CHEX[gene.c], 0.45)); gr.addColorStop(1, CHEX[gene.c]);
      ctx.fillStyle = gr; petalShape(ctx, gene.s, r); ctx.fill();
    }
    ctx.strokeStyle = gene.c === 7 ? '#c8c8e0' : U.shade(CHEX[gene.c] || '#ff6bd6', -0.3); ctx.lineWidth = 1.5; petalShape(ctx, gene.s, r); ctx.stroke();
    if (gene.s !== 1) { ctx.fillStyle = '#ffcf4a'; U.circle(ctx, 0, 0, r * 0.25); ctx.fill(); ctx.fillStyle = '#e0a020'; U.circle(ctx, -r * 0.06, -r * 0.06, r * 0.08); ctx.fill(); }
    ctx.restore();
  }
  function drawPlant(ctx, P, bx, by, t, sc) {
    const sw = Math.sin(t * 1.2 + P.sway) * (P.dead ? 0 : 3);
    const wilt = P.dead ? 1 : P.water <= 0 ? Math.min(1, P.dry / 9) : 0;
    ctx.save(); ctx.translate(bx, by); ctx.scale(sc, sc);
    const stemC = P.dead ? '#8a7a4a' : wilt > 0.3 ? '#8aa04a' : '#3fa64a';
    if (P.st === 0) { ctx.fillStyle = '#6a4020'; ctx.beginPath(); ctx.ellipse(0, -4, 8, 5, 0, 0, 6.3); ctx.fill(); ctx.strokeStyle = stemC; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -6 - 10 * P.gr); ctx.stroke(); ctx.restore(); return; }
    const h = P.st === 1 ? 46 + P.gr * 20 : P.st === 2 ? 80 + P.gr * 24 : 108;
    const tipX = sw * 2 + wilt * 26, tipY = -h + wilt * h * 0.45;
    ctx.strokeStyle = stemC; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sw, -h * 0.5, tipX, tipY); ctx.stroke();
    ctx.fillStyle = P.dead ? '#9a8a5a' : '#4fc35a';
    const leaves = P.st === 1 ? 2 : 4;
    for (let k = 0; k < leaves; k++) {
      const f = 0.25 + k * 0.18, lx = sw * f * 2 + wilt * 26 * f, ly = -h * f + wilt * h * 0.45 * f, side = k % 2 ? 1 : -1;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(side * (0.9 + wilt * 0.6) + sw * 0.03);
      ctx.beginPath(); ctx.ellipse(side * 12, 0, 14, 6, 0, 0, 6.3); ctx.fill(); ctx.restore();
    }
    if (P.st === 2) { ctx.fillStyle = '#3fa64a'; ctx.beginPath(); ctx.ellipse(tipX, tipY - 6, 8, 12, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = P.mystery ? '#ddd' : CHEX[P.gene.c]; ctx.beginPath(); ctx.ellipse(tipX, tipY - 14, 4, 5 + P.gr * 3, 0, 0, 6.3); ctx.fill(); }
    if (P.st === 3) {
      ctx.globalAlpha = P.dead ? 0.5 : 1;
      flowerHead(ctx, P.gene, tipX, tipY - 6, 30 - wilt * 8, t + P.sway);
      if (P.poll) { ctx.fillStyle = 'rgba(255,246,160,.85)'; for (let k = 0; k < 6; k++) U.circle(ctx, tipX + Math.cos(t * 3 + k) * 26, tipY - 6 + Math.sin(t * 3 + k) * 26, 2.5), ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    if (P.st === 4) {
      ctx.fillStyle = '#b8893a'; ctx.beginPath(); ctx.ellipse(tipX, tipY - 8, 15, 20, 0, 0, 6.3); ctx.fill();
      ctx.strokeStyle = '#8a6020'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tipX, tipY - 28); ctx.lineTo(tipX, tipY + 12); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(tipX - 5, tipY - 14, 4, 8, 0, 0, 6.3); ctx.fill();
    }
    ctx.restore();
  }
  function drawPotBox(g, ctx, S, pot, t, labels) {
    const R = POT(pot.i), P = pot.p, cx = R.x + R.w / 2;
    const sel = labels && S.cur === pot.i;
    ctx.fillStyle = sel ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.07)'; U.rr(ctx, R.x, R.y, R.w, R.h, 16); ctx.fill();
    if (sel) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.stroke(); }
    if (S.pollen && S.pollen.from === pot.i) { ctx.strokeStyle = '#fff6a0'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); U.rr(ctx, R.x + 3, R.y + 3, R.w - 6, R.h - 6, 14); ctx.stroke(); ctx.setLineDash([]); }
    if (S.lamp && isNight(S)) { const gr = ctx.createRadialGradient(cx, R.y + 10, 5, cx, R.y + 10, 170); gr.addColorStop(0, 'rgba(255,220,140,.35)'); gr.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = gr; ctx.fillRect(R.x, R.y, R.w, R.h); ctx.fillStyle = '#ffe08a'; U.rr(ctx, cx - 22, R.y + 4, 44, 8, 4); ctx.fill(); }
    // עציץ
    const py = R.y + R.h - 64, pop = S.t - pot.pop < 0.25 ? 1 + Math.sin((S.t - pot.pop) / 0.25 * Math.PI) * 0.06 : 1;
    ctx.save(); ctx.translate(cx, py + 30); ctx.scale(pop, pop); ctx.translate(-cx, -py - 30);
    if (P) drawPlant(ctx, P, cx, py + 6, t, 1);
    ctx.fillStyle = '#c46a3a'; ctx.beginPath(); ctx.moveTo(cx - 40, py); ctx.lineTo(cx + 40, py); ctx.lineTo(cx + 30, py + 50); ctx.lineTo(cx - 30, py + 50); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d97a44'; U.rr(ctx, cx - 46, py - 8, 92, 14, 5); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(cx + 8, py + 6, 18, 42);
    if (P && P.water > 60 && !P.dead) { ctx.fillStyle = '#5a3a20'; U.rr(ctx, cx - 38, py - 6, 76, 6, 3); ctx.fill(); }
    ctx.restore();
    if (!labels) return;
    if (!P) { g.text(ctx, S.seedSel >= 0 ? '+' : g.t('empty'), cx, py - 60, { size: S.seedSel >= 0 ? 40 : 15, color: 'rgba(255,255,255,' + (S.seedSel >= 0 ? 0.6 + 0.3 * Math.sin(t * 5) : 0.3) + ')' }); return; }
    // טיפה ומד גדילה
    if (P.st < 4 && !P.dead) {
      const wx = R.x + 22, wy = R.y + 22, f = P.water / 100;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; U.rr(ctx, wx - 8, wy, 16, 70, 8); ctx.fill();
      ctx.fillStyle = f < 0.25 ? (Math.sin(t * 10) > 0 ? '#ff6b6b' : '#7fd4ff') : '#4daaf0'; U.rr(ctx, wx - 8, wy + 70 * (1 - f), 16, 70 * f, 8); ctx.fill();
      ctx.fillStyle = '#7fd4ff'; ctx.beginPath(); ctx.moveTo(wx, wy - 14); ctx.quadraticCurveTo(wx + 8, wy - 2, wx, wy + 2); ctx.quadraticCurveTo(wx - 8, wy - 2, wx, wy - 14); ctx.fill();
      if (P.st < 3) {
        ctx.fillStyle = 'rgba(0,0,0,.3)'; U.rr(ctx, R.x + R.w - 30, wy, 14, 70, 7); ctx.fill();
        const gf = (P.st + P.gr) / 3; ctx.fillStyle = P.fert > 0 ? '#ffd166' : '#5fe07a'; U.rr(ctx, R.x + R.w - 30, wy + 70 * (1 - gf), 14, 70 * gf, 7); ctx.fill();
        if (!lightOn(S)) { ctx.fillStyle = '#c0c8f0'; U.circle(ctx, R.x + R.w - 23, wy - 9, 6); ctx.fill(); ctx.fillStyle = 'rgba(30,30,60,1)'; U.circle(ctx, R.x + R.w - 20, wy - 11, 5); ctx.fill(); }
        else { ctx.fillStyle = '#ffd166'; U.circle(ctx, R.x + R.w - 23, wy - 9, 5); ctx.fill(); }
      }
    }
    if (P.st === 3 && !P.dead) g.text(ctx, flowerName(g, P.gene), cx, R.y + R.h - 8, { size: 12, color: '#fff', maxW: R.w - 10, weight: 700 });
    else if (P.mystery && P.st < 3) g.text(ctx, '?', cx, R.y + R.h - 8, { size: 14, color: '#ffd166' });
    if (P.water < 15 && P.st < 4 && !P.dead) g.text(ctx, g.t('thirsty'), cx, R.y + 40, { size: 14, color: '#ffb3a8', stroke: 'rgba(0,0,0,.5)', strokeW: 3 });
  }
  function toolIcon(ctx, tool, x, y, on, t) {
    ctx.save(); ctx.translate(x, y);
    if (tool === 'water') { ctx.fillStyle = '#4daaf0'; U.rr(ctx, -14, -6, 24, 18, 4); ctx.fill(); ctx.strokeStyle = '#4daaf0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(20, -10); ctx.stroke(); ctx.beginPath(); ctx.arc(-2, -6, 8, Math.PI, 0); ctx.lineWidth = 3; ctx.stroke(); }
    else if (tool === 'fert') { ctx.fillStyle = '#a07a4a'; U.rr(ctx, -12, -12, 24, 26, 5); ctx.fill(); ctx.fillStyle = '#8dffa0'; U.circle(ctx, 0, 2, 6); ctx.fill(); ctx.fillStyle = '#6a4a2a'; ctx.fillRect(-12, -12, 24, 5); }
    else if (tool === 'brush') { ctx.rotate(0.6); ctx.fillStyle = '#c98a4a'; ctx.fillRect(-2.5, -4, 5, 20); ctx.fillStyle = '#b0b5bd'; ctx.fillRect(-3.5, -8, 7, 5); ctx.fillStyle = '#fff6a0'; ctx.beginPath(); ctx.ellipse(0, -14, 5, 8, 0, 0, 6.3); ctx.fill(); }
    else if (tool === 'cut') { ctx.strokeStyle = '#d8dee6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(8, 8); ctx.moveTo(10, -12); ctx.lineTo(-8, 8); ctx.stroke(); ctx.strokeStyle = '#ff6b6b'; U.circle(ctx, -9, 11, 5); ctx.stroke(); U.circle(ctx, 9, 11, 5); ctx.stroke(); }
    else if (tool === 'shovel') { ctx.rotate(-0.5); ctx.fillStyle = '#9a6a3a'; ctx.fillRect(-2, -16, 4, 18); ctx.fillStyle = '#b0b5bd'; ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(8, 2); ctx.lineTo(6, 12); ctx.lineTo(0, 16); ctx.lineTo(-6, 12); ctx.fill(); }
    else { ctx.fillStyle = on ? '#ffe08a' : '#8a8f98'; ctx.beginPath(); ctx.arc(0, -2, 10, Math.PI, 0); ctx.lineTo(6, 8); ctx.lineTo(-6, 8); ctx.fill(); ctx.fillStyle = '#5a5f68'; ctx.fillRect(-5, 8, 10, 5); if (on) { ctx.strokeStyle = 'rgba(255,224,138,.6)'; ctx.lineWidth = 2; for (let k = 0; k < 5; k++) { const a = Math.PI + k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 14, -2 + Math.sin(a) * 14); ctx.lineTo(Math.cos(a) * 19, -2 + Math.sin(a) * 19); ctx.stroke(); } } }
    ctx.restore();
  }
  function seedPacket(ctx, sd, x, y, w, h, sel) {
    ctx.fillStyle = sel ? '#ffd166' : '#e9dcc0'; U.rr(ctx, x, y, w, h, 7); ctx.fill();
    ctx.fillStyle = sel ? '#e0b040' : '#cbb994'; ctx.fillRect(x, y + 6, w, 4);
    if (sd.known) { ctx.save(); ctx.translate(x + w / 2, y + h / 2 + 5); flowerHead(ctx, sd, 0, 0, 13, 0); ctx.restore(); }
    else { ctx.fillStyle = '#7a5aa8'; U.circle(ctx, x + w / 2, y + h / 2 + 5, 13); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 18px Heebo, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', x + w / 2, y + h / 2 + 6); }
  }
  function drawPanel(g, ctx, S, t) {
    TOOLS.forEach((tool, i) => {
      const R = TOOLR(i), on = tool === 'lamp' ? S.lamp : S.tool === tool;
      ctx.fillStyle = on ? 'rgba(255,209,102,.9)' : 'rgba(255,255,255,.1)'; U.rr(ctx, R.x, R.y, R.w, R.h, 12); ctx.fill();
      toolIcon(ctx, tool, R.x + R.w / 2, R.y + 24, on, t);
      g.text(ctx, g.t(tool), R.x + R.w / 2, R.y + R.h - 10, { size: 12, color: on ? '#3a2a00' : '#fff', maxW: R.w - 6 });
      if (tool === 'fert') g.text(ctx, '3', R.x + R.w - 10, R.y + 10, { size: 11, color: on ? '#3a2a00' : '#ffd166' });
    });
    g.text(ctx, g.t('seeds'), 680, 208, { size: 13, color: 'rgba(255,255,255,.7)' });
    for (let k = 0; k < MAXSEED; k++) {
      const R = SLOT(k), sd = S.seeds[k];
      if (!sd) { ctx.fillStyle = 'rgba(255,255,255,.06)'; U.rr(ctx, R.x, R.y, R.w, R.h, 7); ctx.fill(); continue; }
      seedPacket(ctx, sd, R.x, R.y, R.w, R.h, S.seedSel === k);
      g.text(ctx, String(k + 1), R.x + 8, R.y + 10, { size: 10, color: 'rgba(60,40,0,.6)' });
    }
    [1, 2, 4].forEach((c, k) => {
      const R = BUYR(k);
      ctx.fillStyle = 'rgba(255,255,255,.1)'; U.rr(ctx, R.x, R.y, R.w, R.h, 10); ctx.fill();
      ctx.fillStyle = CHEX[c]; U.circle(ctx, R.x + 16, R.y + R.h / 2, 9); ctx.fill();
      g.text(ctx, '+6', R.x + 46, R.y + R.h / 2, { size: 14, color: S.coins >= 6 ? '#ffd166' : 'rgba(255,209,102,.4)' });
    });
    g.text(ctx, g.t('orders'), 680, 398, { size: 13, color: 'rgba(255,255,255,.7)' });
    if (!S.orders.length) g.text(ctx, g.t('noOrders'), 680, 450, { size: 13, color: 'rgba(255,255,255,.45)', weight: 600 });
    S.orders.forEach((o, k) => {
      const R = ORDR(k);
      ctx.fillStyle = '#fff4dc'; U.rr(ctx, R.x, R.y, R.w, R.h, 12); ctx.fill();
      ctx.fillStyle = '#e8d6b0'; ctx.fillRect(R.x, R.y + R.h - 8, R.w * (o.t / o.max), 8);
      flowerHead(ctx, { c: o.c, s: o.s == null ? 0 : o.s }, R.x + 40, R.y + 38, 24, t);
      g.text(ctx, '+' + o.pay, R.x + 150, R.y + 30, { size: 24, color: '#c08000' });
      g.text(ctx, g.t(CNAME[o.c]) + (o.s != null ? ' · ' + g.t(SHAPES[o.s]) : ''), R.x + 150, R.y + 58, { size: 13, color: '#6a5030', maxW: 130, weight: 700 });
    });
  }
  function drawTop(g, ctx, S, t) {
    ctx.fillStyle = 'rgba(0,0,0,.3)'; U.rr(ctx, 14, 8, 776, 48, 12); ctx.fill();
    g.text(ctx, goalText(g, S), 300, 32, { size: 17, color: goalDone(S) ? '#8dffa0' : '#fff', maxW: 460 });
    const night = isNight(S);
    ctx.fillStyle = night ? '#c0c8f0' : '#ffd166'; U.circle(ctx, 600, 32, 11); ctx.fill();
    if (night) { ctx.fillStyle = '#2a2a50'; U.circle(ctx, 605, 28, 10); ctx.fill(); }
    g.text(ctx, g.t('dayOf', { n: Math.min(S.day, S.L.days), m: S.L.days }), 666, 32, { size: 15, color: S.day >= S.L.days ? '#ffb3a8' : '#fff' });
    ctx.fillStyle = '#ffd166'; U.circle(ctx, 738, 32, 10); ctx.fill(); ctx.fillStyle = '#c08000'; ctx.fillRect(736, 26, 4, 12);
    g.text(ctx, String(S.coins), 766, 32, { size: 17, color: '#ffd166' });
  }
  function drawBg(ctx, S, w, h, t) {
    const night = isNight(S) ? Math.min(1, (S.dayT - LIGHT) / 1.5, (DAY - S.dayT) / 1.5) : 0;
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, night > 0.5 ? '#1c2448' : '#bfe8ff'); gr.addColorStop(1, night > 0.5 ? '#2a3a3a' : '#e8f7e0');
    ctx.fillStyle = '#24452f'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h); ctx.restore();
    // מסגרות חלון החממה
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 6;
    for (let x = 0; x < w; x += 110) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();
    if (night > 0) { ctx.fillStyle = 'rgba(10,15,50,' + 0.45 * night + ')'; ctx.fillRect(0, 0, w, h); }
  }

  GK.register('plant-lab', {
    w: 800, h: 600, bg: '#24452f', accent: '#ff9ad6',
    levels: NLV,
    text: TXT,

    init(g) {
      const S = g.s = newState(g, g.demo ? 4 : g.level, g.demo);
      if (g.demo) {
        const genes = [{ c: 1, s: 0 }, { c: 3, s: 2 }, { c: 4, s: 1 }, { c: 6, s: 3 }, { c: 5, s: 0 }, { c: 8, s: 2 }];
        S.pots.forEach((p, i) => { p.p = mkPlant(genes[i]); p.p.st = i === 2 ? 2 : 3; p.p.gr = 0.6; p.p.water = 80; });
        S.orders = [{ c: 3, s: null, pay: 40, t: 50, max: 70 }];
      } else g.after(0.5, () => g.msg(goalText(g, S), 2200, '#ffd166'));
    },
    idle(g) { if (g.s) { g.s.t += DT; } },

    step(g) {
      const S = g.s;
      // מקלדת
      const ax = g.axisHit();
      if (ax.x) S.cur = (S.cur + 6 + (g.rtl ? -ax.x : ax.x)) % 6;
      if (ax.y) S.cur = (S.cur + 3) % 6;
      const keys = { KeyQ: 'water', KeyW: 'fert', KeyE: 'brush', KeyR: 'cut', KeyT: 'shovel', KeyL: 'lamp' };
      for (const k in keys) if (g.hit(k)) setTool(g, S, keys[k]);
      for (let k = 0; k < MAXSEED; k++) if (g.hit('Digit' + (k + 1))) selSeed(g, S, k);
      if (g.hit('Space') || g.hit('Enter')) usePot(g, S, S.cur);
      if (S.ended) return;
      sim(g, S);
      g.hud([[g.t('level'), S.lv + '/' + NLV, '#ff9ad6'], [g.t('coins'), String(S.coins), '#ffd166'], [g.t('day'), Math.min(S.day, S.L.days) + '/' + S.L.days, '#fff']]);
      if (goalDone(S)) {
        S.ended = true;
        const used = S.day, stars = used <= Math.ceil(S.L.days * 0.5) ? 3 : used <= Math.ceil(S.L.days * 0.75) ? 2 : 1;
        g.burst(280, 300, { n: 70, color: ['#ff9ad6', '#ffd166', '#8dffa0', '#7fd4ff'], speed: 6, life: 60 });
        g.after(0.8, () => g.completeLevel(stars, { text: g.t('doneIn', { n: used }) }));
      } else if (S.day > S.L.days) { S.ended = true; g.end({ result: 'lose', score: null, title: g.t('timeUp') }); }
    },

    bot(g) { botStep(g, g.s); },

    onPointer(g, type, p) {
      const S = g.s;
      if (type !== 'down') return;
      for (let i = 0; i < 6; i++) if (inR(p, POT(i))) { usePot(g, S, i); return; }
      for (let i = 0; i < TOOLS.length; i++) if (inR(p, TOOLR(i))) { setTool(g, S, TOOLS[i]); return; }
      for (let k = 0; k < MAXSEED; k++) if (inR(p, SLOT(k))) { selSeed(g, S, k); return; }
      for (let k = 0; k < 3; k++) if (inR(p, BUYR(k))) { buySeed(g, S, k); return; }
    },

    draw(g, ctx) {
      const S = g.s, t = S.t;
      drawBg(ctx, S, 800, 600, t);
      for (const pot of S.pots) drawPotBox(g, ctx, S, pot, t, !S.demo);
      if (S.demo) return;
      drawTop(g, ctx, S, t);
      drawPanel(g, ctx, S, t);
      if (S.pollen) { const gp = g.ptr; ctx.fillStyle = 'rgba(255,246,160,.9)'; for (let k = 0; k < 5; k++) { U.circle(ctx, gp.x + Math.cos(t * 4 + k) * 8, gp.y + Math.sin(t * 4 + k) * 8, 2.5); ctx.fill(); } }
    },

    cover(ctx, w, h, k) {
      const S = newState(null, 4, true);
      S.t = 2;
      const genes = [{ c: 8, s: 2 }, { c: 3, s: 0 }, { c: 5, s: 3 }];
      ctx.fillStyle = '#24452f'; ctx.fillRect(0, 0, w, h);
      const gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(191,232,255,.35)'); gr.addColorStop(1, 'rgba(232,247,224,.25)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 8;
      for (let x = 0; x < w; x += 140) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(0, 170); ctx.lineTo(w, 170); ctx.stroke();
      ctx.fillStyle = '#8a5a3a'; ctx.fillRect(0, h - 70, w, 70); ctx.fillStyle = '#a06a44'; ctx.fillRect(0, h - 76, w, 10);
      [[200, 0.95], [480, 1.25], [760, 1.0]].forEach(([x, sc], i) => {
        const P = mkPlant(genes[i]); P.st = 3; P.sway = i;
        ctx.save(); ctx.translate(x, h - 76); ctx.scale(sc * 1.9, sc * 1.9);
        drawPlant(ctx, P, 0, -48, 1 + i, 1);
        ctx.fillStyle = '#c46a3a'; ctx.beginPath(); ctx.moveTo(-40, -54); ctx.lineTo(40, -54); ctx.lineTo(30, -4); ctx.lineTo(-30, -4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#d97a44'; U.rr(ctx, -46, -62, 92, 14, 5); ctx.fill();
        ctx.restore();
      });
      ctx.fillStyle = 'rgba(255,246,160,.9)';
      for (let i = 0; i < 26; i++) { U.circle(ctx, 260 + i * 9, 150 + Math.sin(i * 0.5) * 40 - i * 1.5, 3); ctx.fill(); }
      [[90, 120, { c: 1, s: 1 }], [880, 110, { c: 6, s: 0 }], [640, 70, { c: 2, s: 2 }]].forEach(([x, y, gn]) => flowerHead(ctx, gn, x, y, 26, 1));
    },
  });
})();
