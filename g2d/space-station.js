// ============================================================
//  תחנת נובה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מחזיקים תחנת חלל קטנה 30 יום: מדליקים ומכבים חדרים (גן חמצן, מטבח, חדר כיף)
//  כדי לאזן חשמל, חמצן, אוכל ומצב רוח של הצוות. השמש מסתתרת חלק מכל יום,
//  דברים מתקלקלים (מקישים כדי לתקן), מטאורים מגיעים (מקישים כדי לפוצץ),
//  וכל 3 ימים חללית אספקה צריכה לעגון בתזמון נכון ומביאה חלק לשדרוג.
// ============================================================
(function () {
  'use strict';
  const U = GK.U;
  const DT = 1 / 60;
  const DAY = 10, SUN = 6.5, DAYS = 30;
  const MODS = ['solar', 'garden', 'kitchen', 'fun', 'quarters', 'workshop'];
  const TOGGLE = { garden: 1, kitchen: 1, fun: 1 };
  const DRAW = { garden: 2.5, kitchen: 2.2, fun: 1.8 };
  const COL = { solar: '#ffd166', garden: '#5fd47a', kitchen: '#ff9f5a', fun: '#d68bff', quarters: '#7fb8ff', workshop: '#b8c2cc' };
  const DIFF = [
    { use: 0.8, brk: 17, taps: 4, zone: 24 },
    { use: 1.0, brk: 12.5, taps: 5, zone: 18 },
    { use: 1.18, brk: 9.5, taps: 6, zone: 14 },
  ];
  const UPG = ['solarUp', 'battery', 'greenUp', 'chef', 'robot', 'shield', 'comfy'];
  const ROOM = i => ({ x: 120 + (i % 3) * 192, y: 92 + Math.floor(i / 3) * 158, w: 180, h: 146 });
  const DOCKB = { x: 640, y: 500, w: 146, h: 72 };

  const TXT = {
    he: {
      title: 'תחנת נובה',
      help: ['שמור על התחנה 30 יום: חשמל, חמצן, אוכל ומצב רוח', 'לחץ על חדר כדי להדליק או לכבות אותו. כל חדר דולק צורך חשמל', 'בצל של כדור הארץ אין שמש — שמור חשמל בסוללה', 'חדר מקולקל? לחץ עליו כמה פעמים כדי לתקן. מטאור? לחץ עליו!', 'כל 3 ימים מגיעה חללית: לחץ "עגינה" כשהיא מול הפתח', 'מקלדת: 1–6 חדרים, רווח עגינה'],
      helpTouch: ['שמור על התחנה 30 יום: חשמל, חמצן, אוכל ומצב רוח', 'הקש על חדר כדי להדליק או לכבות אותו. כל חדר דולק צורך חשמל', 'בצל של כדור הארץ אין שמש — שמור חשמל בסוללה', 'חדר מקולקל? הקש עליו כמה פעמים כדי לתקן. מטאור? הקש עליו!', 'כל 3 ימים מגיעה חללית: הקש "עגינה" כשהיא מול הפתח'],
      solar: 'לוחות שמש', garden: 'גן חמצן', kitchen: 'מטבח', fun: 'חדר כיף', quarters: 'חדרי שינה', workshop: 'סדנה',
      pow: 'חשמל', o2: 'חמצן', food: 'אוכל', mood: 'מצב רוח', day: 'יום', sun: 'שמש', shade: 'צל',
      on: 'דולק', off: 'כבוי', broken: 'תקלה! הקש', leak: 'דליפה!', fixed: 'תוקן!', alarm: 'תקלה ב{n}!',
      shipComing: 'חללית אספקה בדרך!', dock: 'עגינה', docked: 'עגינה מושלמת!', missed: 'פספוס! נסה שוב', shipLeft: 'החללית המשיכה הלאה',
      meteors: 'גשם מטאורים! הקש עליהם', hit: 'פגיעה! דליפה', tokens: 'חלקים: {n}', pick: 'בחר שדרוג', upHint: 'יש חלק לשדרוג — לחץ על הסדנה',
      solarUp: 'לוחות גדולים', solarUpD: 'יותר חשמל מהשמש', battery: 'סוללה ענקית', batteryD: 'אפשר לשמור יותר חשמל',
      greenUp: 'גן חסכוני', greenUpD: 'הגן צורך פחות חשמל', chef: 'שף רובוט', chefD: 'המטבח מכין יותר אוכל',
      robot: 'רובוט תיקונים', robotD: 'תיקון בפחות הקשות', shield: 'מגן מטאורים', shieldD: 'פחות מטאורים', comfy: 'כריות רכות', comfyD: 'מצב הרוח יורד לאט',
      lostO2: 'נגמר החמצן — הצוות טס הביתה בקפסולה', lostFood: 'נגמר האוכל — הצוות טס הביתה בקפסולה', lostMood: 'הצוות עצוב מדי וטס הביתה', survived: 'שרדת 30 יום בחלל!', homeTitle: 'הצוות חזר לכדור הארץ', dayN: 'יום {n}',
    },
    en: {
      title: 'Nova Station',
      help: ['Keep the station going for 30 days: power, oxygen, food and mood', 'Click a room to switch it on or off. Every room that is on uses power', 'In Earth’s shadow there is no sun — save power in the battery', 'Broken room? Click it a few times to fix it. Meteor? Click it!', 'Every 3 days a supply ship comes: press "Dock" when it is under the hatch', 'Keys: 1–6 rooms, Space docks'],
      helpTouch: ['Keep the station going for 30 days: power, oxygen, food and mood', 'Tap a room to switch it on or off. Every room that is on uses power', 'In Earth’s shadow there is no sun — save power in the battery', 'Broken room? Tap it a few times to fix it. Meteor? Tap it!', 'Every 3 days a supply ship comes: tap "Dock" when it is under the hatch'],
      solar: 'Solar panels', garden: 'Oxygen garden', kitchen: 'Kitchen', fun: 'Fun room', quarters: 'Bunks', workshop: 'Workshop',
      pow: 'Power', o2: 'Oxygen', food: 'Food', mood: 'Mood', day: 'Day', sun: 'Sun', shade: 'Shadow',
      on: 'On', off: 'Off', broken: 'Broken! Tap', leak: 'Leak!', fixed: 'Fixed!', alarm: '{n} broke down!',
      shipComing: 'Supply ship on the way!', dock: 'Dock', docked: 'Perfect docking!', missed: 'Missed! Try again', shipLeft: 'The ship flew on',
      meteors: 'Meteor shower! Tap them', hit: 'Hit! A leak', tokens: 'Parts: {n}', pick: 'Pick an upgrade', upHint: 'You have a part — click the workshop',
      solarUp: 'Big panels', solarUpD: 'More power from the sun', battery: 'Huge battery', batteryD: 'Store more power',
      greenUp: 'Thrifty garden', greenUpD: 'The garden uses less power', chef: 'Robot chef', chefD: 'The kitchen makes more food',
      robot: 'Fix-it robot', robotD: 'Repairs take fewer taps', shield: 'Meteor shield', shieldD: 'Fewer meteors', comfy: 'Soft pillows', comfyD: 'Mood drops more slowly',
      lostO2: 'Out of oxygen — the crew flew home in the capsule', lostFood: 'Out of food — the crew flew home in the capsule', lostMood: 'The crew got too sad and flew home', survived: 'You survived 30 days in space!', homeTitle: 'The crew went back to Earth', dayN: 'Day {n}',
    },
    ar: {
      title: 'محطة نوفا',
      help: ['حافظ على المحطة 30 يوماً: الكهرباء والأكسجين والطعام والمزاج', 'انقر على غرفة لتشغيلها أو إطفائها. كل غرفة تعمل تستهلك كهرباء', 'في ظل الأرض لا توجد شمس — وفّر الكهرباء في البطارية', 'غرفة معطلة؟ انقر عليها عدة مرات لإصلاحها. نيزك؟ انقر عليه!', 'كل 3 أيام تصل سفينة إمداد: اضغط "التحام" عندما تكون تحت الفتحة', 'المفاتيح: 1–6 للغرف، المسافة للالتحام'],
      helpTouch: ['حافظ على المحطة 30 يوماً: الكهرباء والأكسجين والطعام والمزاج', 'المس غرفة لتشغيلها أو إطفائها. كل غرفة تعمل تستهلك كهرباء', 'في ظل الأرض لا توجد شمس — وفّر الكهرباء في البطارية', 'غرفة معطلة؟ المسها عدة مرات لإصلاحها. نيزك؟ المسه!', 'كل 3 أيام تصل سفينة إمداد: المس "التحام" عندما تكون تحت الفتحة'],
      solar: 'ألواح شمسية', garden: 'حديقة الأكسجين', kitchen: 'المطبخ', fun: 'غرفة المرح', quarters: 'الأسرّة', workshop: 'الورشة',
      pow: 'الكهرباء', o2: 'الأكسجين', food: 'الطعام', mood: 'المزاج', day: 'اليوم', sun: 'شمس', shade: 'ظل',
      on: 'يعمل', off: 'مطفأ', broken: 'عطل! المس', leak: 'تسرّب!', fixed: 'تم الإصلاح!', alarm: 'عطل في {n}!',
      shipComing: 'سفينة إمداد في الطريق!', dock: 'التحام', docked: 'التحام ممتاز!', missed: 'أخطأت! حاول مجدداً', shipLeft: 'السفينة تابعت طريقها',
      meteors: 'مطر نيازك! المسها', hit: 'إصابة! تسرّب', tokens: 'قطع: {n}', pick: 'اختر تحسيناً', upHint: 'لديك قطعة — انقر على الورشة',
      solarUp: 'ألواح كبيرة', solarUpD: 'كهرباء أكثر من الشمس', battery: 'بطارية ضخمة', batteryD: 'تخزين كهرباء أكثر',
      greenUp: 'حديقة موفّرة', greenUpD: 'الحديقة تستهلك كهرباء أقل', chef: 'طاهٍ آلي', chefD: 'المطبخ يصنع طعاماً أكثر',
      robot: 'روبوت إصلاح', robotD: 'الإصلاح بلمسات أقل', shield: 'درع النيازك', shieldD: 'نيازك أقل', comfy: 'وسائد ناعمة', comfyD: 'المزاج ينخفض ببطء',
      lostO2: 'نفد الأكسجين — عاد الطاقم إلى البيت بالكبسولة', lostFood: 'نفد الطعام — عاد الطاقم إلى البيت بالكبسولة', lostMood: 'حزن الطاقم كثيراً وعاد إلى البيت', survived: 'صمدت 30 يوماً في الفضاء!', homeTitle: 'عاد الطاقم إلى الأرض', dayN: 'اليوم {n}',
    },
    es: {
      title: 'Estación Nova',
      help: ['Mantén la estación 30 días: energía, oxígeno, comida y ánimo', 'Haz clic en una sala para encenderla o apagarla. Cada sala encendida gasta energía', 'En la sombra de la Tierra no hay sol: guarda energía en la batería', '¿Sala rota? Haz clic varias veces para arreglarla. ¿Meteorito? ¡Haz clic!', 'Cada 3 días llega una nave: pulsa "Acoplar" cuando esté bajo la escotilla', 'Teclas: 1–6 salas, Espacio acoplar'],
      helpTouch: ['Mantén la estación 30 días: energía, oxígeno, comida y ánimo', 'Toca una sala para encenderla o apagarla. Cada sala encendida gasta energía', 'En la sombra de la Tierra no hay sol: guarda energía en la batería', '¿Sala rota? Tócala varias veces para arreglarla. ¿Meteorito? ¡Tócalo!', 'Cada 3 días llega una nave: toca "Acoplar" cuando esté bajo la escotilla'],
      solar: 'Paneles solares', garden: 'Jardín de oxígeno', kitchen: 'Cocina', fun: 'Sala de juegos', quarters: 'Literas', workshop: 'Taller',
      pow: 'Energía', o2: 'Oxígeno', food: 'Comida', mood: 'Ánimo', day: 'Día', sun: 'Sol', shade: 'Sombra',
      on: 'Encendida', off: 'Apagada', broken: '¡Rota! Toca', leak: '¡Fuga!', fixed: '¡Arreglado!', alarm: '¡Se rompió {n}!',
      shipComing: '¡Nave de suministros en camino!', dock: 'Acoplar', docked: '¡Acople perfecto!', missed: '¡Fallaste! Otra vez', shipLeft: 'La nave siguió su viaje',
      meteors: '¡Lluvia de meteoritos! Tócalos', hit: '¡Impacto! Una fuga', tokens: 'Piezas: {n}', pick: 'Elige una mejora', upHint: 'Tienes una pieza: haz clic en el taller',
      solarUp: 'Paneles grandes', solarUpD: 'Más energía del sol', battery: 'Batería enorme', batteryD: 'Guarda más energía',
      greenUp: 'Jardín ahorrador', greenUpD: 'El jardín gasta menos', chef: 'Chef robot', chefD: 'La cocina hace más comida',
      robot: 'Robot reparador', robotD: 'Menos toques para reparar', shield: 'Escudo', shieldD: 'Menos meteoritos', comfy: 'Cojines suaves', comfyD: 'El ánimo baja más lento',
      lostO2: 'Sin oxígeno: la tripulación volvió a casa en la cápsula', lostFood: 'Sin comida: la tripulación volvió a casa en la cápsula', lostMood: 'La tripulación se puso muy triste y volvió a casa', survived: '¡Aguantaste 30 días en el espacio!', homeTitle: 'La tripulación volvió a la Tierra', dayN: 'Día {n}',
    },
    fr: {
      title: 'Station Nova',
      help: ['Fais tenir la station 30 jours : énergie, oxygène, nourriture et moral', 'Clique sur une salle pour l’allumer ou l’éteindre. Chaque salle allumée consomme', 'Dans l’ombre de la Terre, pas de soleil : garde de l’énergie dans la batterie', 'Salle en panne ? Clique plusieurs fois pour réparer. Météore ? Clique dessus !', 'Tous les 3 jours, un vaisseau arrive : appuie sur « Amarrer » quand il est sous le sas', 'Clavier : 1–6 salles, Espace amarrer'],
      helpTouch: ['Fais tenir la station 30 jours : énergie, oxygène, nourriture et moral', 'Touche une salle pour l’allumer ou l’éteindre. Chaque salle allumée consomme', 'Dans l’ombre de la Terre, pas de soleil : garde de l’énergie dans la batterie', 'Salle en panne ? Touche-la plusieurs fois. Météore ? Touche-le !', 'Tous les 3 jours, un vaisseau arrive : touche « Amarrer » quand il est sous le sas'],
      solar: 'Panneaux solaires', garden: 'Jardin à oxygène', kitchen: 'Cuisine', fun: 'Salle de jeux', quarters: 'Couchettes', workshop: 'Atelier',
      pow: 'Énergie', o2: 'Oxygène', food: 'Nourriture', mood: 'Moral', day: 'Jour', sun: 'Soleil', shade: 'Ombre',
      on: 'Allumé', off: 'Éteint', broken: 'Panne ! Touche', leak: 'Fuite !', fixed: 'Réparé !', alarm: 'Panne : {n} !',
      shipComing: 'Vaisseau de ravitaillement en route !', dock: 'Amarrer', docked: 'Amarrage parfait !', missed: 'Raté ! Réessaie', shipLeft: 'Le vaisseau est reparti',
      meteors: 'Pluie de météores ! Touche-les', hit: 'Touché ! Une fuite', tokens: 'Pièces : {n}', pick: 'Choisis une amélioration', upHint: 'Tu as une pièce : clique sur l’atelier',
      solarUp: 'Grands panneaux', solarUpD: 'Plus d’énergie solaire', battery: 'Énorme batterie', batteryD: 'Stocke plus d’énergie',
      greenUp: 'Jardin économe', greenUpD: 'Le jardin consomme moins', chef: 'Chef robot', chefD: 'La cuisine fait plus de nourriture',
      robot: 'Robot réparateur', robotD: 'Moins de touches pour réparer', shield: 'Bouclier', shieldD: 'Moins de météores', comfy: 'Coussins moelleux', comfyD: 'Le moral baisse plus lentement',
      lostO2: 'Plus d’oxygène : l’équipage est rentré en capsule', lostFood: 'Plus de nourriture : l’équipage est rentré en capsule', lostMood: 'L’équipage était trop triste et est rentré', survived: 'Tu as tenu 30 jours dans l’espace !', homeTitle: 'L’équipage est rentré sur Terre', dayN: 'Jour {n}',
    },
    pt: {
      title: 'Estação Nova',
      help: ['Mantenha a estação por 30 dias: energia, oxigênio, comida e humor', 'Clique numa sala para ligar ou desligar. Cada sala ligada gasta energia', 'Na sombra da Terra não há sol: guarde energia na bateria', 'Sala quebrada? Clique várias vezes para consertar. Meteoro? Clique nele!', 'A cada 3 dias chega uma nave: aperte "Acoplar" quando ela estiver sob a escotilha', 'Teclas: 1–6 salas, Espaço acopla'],
      helpTouch: ['Mantenha a estação por 30 dias: energia, oxigênio, comida e humor', 'Toque numa sala para ligar ou desligar. Cada sala ligada gasta energia', 'Na sombra da Terra não há sol: guarde energia na bateria', 'Sala quebrada? Toque várias vezes para consertar. Meteoro? Toque nele!', 'A cada 3 dias chega uma nave: toque em "Acoplar" quando ela estiver sob a escotilha'],
      solar: 'Painéis solares', garden: 'Jardim de oxigênio', kitchen: 'Cozinha', fun: 'Sala de jogos', quarters: 'Beliches', workshop: 'Oficina',
      pow: 'Energia', o2: 'Oxigênio', food: 'Comida', mood: 'Humor', day: 'Dia', sun: 'Sol', shade: 'Sombra',
      on: 'Ligada', off: 'Desligada', broken: 'Quebrou! Toque', leak: 'Vazamento!', fixed: 'Consertado!', alarm: '{n} quebrou!',
      shipComing: 'Nave de suprimentos a caminho!', dock: 'Acoplar', docked: 'Acoplagem perfeita!', missed: 'Errou! De novo', shipLeft: 'A nave foi embora',
      meteors: 'Chuva de meteoros! Toque neles', hit: 'Impacto! Um vazamento', tokens: 'Peças: {n}', pick: 'Escolha uma melhoria', upHint: 'Você tem uma peça: clique na oficina',
      solarUp: 'Painéis grandes', solarUpD: 'Mais energia do sol', battery: 'Bateria enorme', batteryD: 'Guarda mais energia',
      greenUp: 'Jardim econômico', greenUpD: 'O jardim gasta menos', chef: 'Chef robô', chefD: 'A cozinha faz mais comida',
      robot: 'Robô consertador', robotD: 'Menos toques para consertar', shield: 'Escudo', shieldD: 'Menos meteoros', comfy: 'Almofadas macias', comfyD: 'O humor cai mais devagar',
      lostO2: 'Acabou o oxigênio: a tripulação voltou na cápsula', lostFood: 'Acabou a comida: a tripulação voltou na cápsula', lostMood: 'A tripulação ficou triste demais e voltou', survived: 'Você aguentou 30 dias no espaço!', homeTitle: 'A tripulação voltou à Terra', dayN: 'Dia {n}',
    },
    ru: {
      title: 'Станция «Нова»',
      help: ['Продержи станцию 30 дней: энергия, кислород, еда и настроение', 'Нажми на отсек, чтобы включить или выключить. Включённый отсек тратит энергию', 'В тени Земли нет солнца — копи энергию в батарее', 'Сломался отсек? Нажми на него несколько раз. Метеорит? Нажми на него!', 'Каждые 3 дня прилетает корабль: жми «Стыковка», когда он под люком', 'Клавиши: 1–6 отсеки, Пробел стыковка'],
      helpTouch: ['Продержи станцию 30 дней: энергия, кислород, еда и настроение', 'Коснись отсека, чтобы включить или выключить. Включённый отсек тратит энергию', 'В тени Земли нет солнца — копи энергию в батарее', 'Сломался отсек? Коснись его несколько раз. Метеорит? Коснись его!', 'Каждые 3 дня прилетает корабль: жми «Стыковка», когда он под люком'],
      solar: 'Солнечные панели', garden: 'Кислородный сад', kitchen: 'Кухня', fun: 'Игровая', quarters: 'Койки', workshop: 'Мастерская',
      pow: 'Энергия', o2: 'Кислород', food: 'Еда', mood: 'Настроение', day: 'День', sun: 'Солнце', shade: 'Тень',
      on: 'Вкл', off: 'Выкл', broken: 'Поломка! Жми', leak: 'Утечка!', fixed: 'Починено!', alarm: 'Сломалось: {n}!',
      shipComing: 'Летит грузовой корабль!', dock: 'Стыковка', docked: 'Идеальная стыковка!', missed: 'Мимо! Ещё раз', shipLeft: 'Корабль улетел дальше',
      meteors: 'Метеоритный дождь! Жми на них', hit: 'Попадание! Утечка', tokens: 'Детали: {n}', pick: 'Выбери улучшение', upHint: 'Есть деталь — нажми на мастерскую',
      solarUp: 'Большие панели', solarUpD: 'Больше энергии от солнца', battery: 'Огромная батарея', batteryD: 'Хранит больше энергии',
      greenUp: 'Экономный сад', greenUpD: 'Сад тратит меньше', chef: 'Робот-повар', chefD: 'Кухня готовит больше еды',
      robot: 'Робот-ремонтник', robotD: 'Чинить быстрее', shield: 'Щит', shieldD: 'Меньше метеоритов', comfy: 'Мягкие подушки', comfyD: 'Настроение падает медленнее',
      lostO2: 'Кончился кислород — экипаж улетел домой в капсуле', lostFood: 'Кончилась еда — экипаж улетел домой в капсуле', lostMood: 'Экипажу стало грустно, и он улетел домой', survived: 'Ты продержался 30 дней в космосе!', homeTitle: 'Экипаж вернулся на Землю', dayN: 'День {n}',
    },
    de: {
      title: 'Station Nova',
      help: ['Halte die Station 30 Tage lang am Laufen: Strom, Sauerstoff, Essen und Laune', 'Klicke auf einen Raum, um ihn ein- oder auszuschalten. Jeder Raum braucht Strom', 'Im Erdschatten gibt es keine Sonne — spar Strom in der Batterie', 'Raum kaputt? Klick mehrmals darauf. Meteor? Klick ihn an!', 'Alle 3 Tage kommt ein Versorgungsschiff: drück „Andocken“, wenn es unter der Luke ist', 'Tasten: 1–6 Räume, Leertaste andocken'],
      helpTouch: ['Halte die Station 30 Tage lang am Laufen: Strom, Sauerstoff, Essen und Laune', 'Tippe auf einen Raum, um ihn ein- oder auszuschalten. Jeder Raum braucht Strom', 'Im Erdschatten gibt es keine Sonne — spar Strom in der Batterie', 'Raum kaputt? Tipp mehrmals darauf. Meteor? Tipp ihn an!', 'Alle 3 Tage kommt ein Versorgungsschiff: tipp „Andocken“, wenn es unter der Luke ist'],
      solar: 'Solarzellen', garden: 'Sauerstoffgarten', kitchen: 'Küche', fun: 'Spielraum', quarters: 'Kojen', workshop: 'Werkstatt',
      pow: 'Strom', o2: 'Sauerstoff', food: 'Essen', mood: 'Laune', day: 'Tag', sun: 'Sonne', shade: 'Schatten',
      on: 'An', off: 'Aus', broken: 'Kaputt! Tippen', leak: 'Leck!', fixed: 'Repariert!', alarm: '{n} ist kaputt!',
      shipComing: 'Versorgungsschiff unterwegs!', dock: 'Andocken', docked: 'Perfekt angedockt!', missed: 'Daneben! Nochmal', shipLeft: 'Das Schiff ist weitergeflogen',
      meteors: 'Meteorschauer! Tipp sie an', hit: 'Treffer! Ein Leck', tokens: 'Teile: {n}', pick: 'Wähle ein Upgrade', upHint: 'Du hast ein Teil — klick auf die Werkstatt',
      solarUp: 'Große Paneele', solarUpD: 'Mehr Strom von der Sonne', battery: 'Riesenbatterie', batteryD: 'Speichert mehr Strom',
      greenUp: 'Sparsamer Garten', greenUpD: 'Der Garten braucht weniger', chef: 'Roboterkoch', chefD: 'Die Küche macht mehr Essen',
      robot: 'Reparaturroboter', robotD: 'Weniger Tippen beim Reparieren', shield: 'Meteorschild', shieldD: 'Weniger Meteore', comfy: 'Weiche Kissen', comfyD: 'Die Laune sinkt langsamer',
      lostO2: 'Kein Sauerstoff mehr — die Crew flog in der Kapsel heim', lostFood: 'Kein Essen mehr — die Crew flog in der Kapsel heim', lostMood: 'Die Crew war zu traurig und flog heim', survived: 'Du hast 30 Tage im All geschafft!', homeTitle: 'Die Crew ist zur Erde zurück', dayN: 'Tag {n}',
    },
  };

  // ---------- מצב ----------
  function newState(diff, demo) {
    const S = {
      diff, D: DIFF[diff], demo: !!demo, t: 0, day: 1, dayT: 0, over: false,
      r: { pow: 70, o2: 85, food: 80, mood: 85 }, cap: 100,
      mods: MODS.map((id, i) => ({ id, i, on: id === 'solar' || id === 'garden', broken: false, leak: false, fix: 0, pop: -9, shake: 0 })),
      up: {}, tokens: 0, choice: null,
      nextBreak: 9, meteors: [], shower: null, nextShower: DAY * 3.6,
      ship: null, nextShip: DAY * 2.4,
      crew: [0, 1, 2, 3].map(i => ({ x: 200 + i * 120, y: 200, tx: 200 + i * 120, ty: 200, room: i, hue: ['#ff8a5a', '#5ab0ff', '#7be07b', '#ffd166'][i], ph: i * 1.7, wait: 0 })),
      stars: Array.from({ length: 90 }, (_, i) => ({ x: (i * 97.13) % 800, y: (i * 53.7) % 600, s: 0.5 + ((i * 7) % 5) / 3, tw: i })),
      sel: -1, botT: 0.5, errT: -9, lowT: 0,
    };
    return S;
  }
  const sunny = S => S.dayT < SUN;
  const modOf = (S, id) => S.mods[MODS.indexOf(id)];
  const working = m => !m.broken && (m.on || !TOGGLE[m.id]);
  const tapsNeed = S => (S.up.robot ? 3 : S.D.taps);

  // ---------- פעולות ----------
  function say(g, S, key, vars, col) { if (!S.demo) g.msg(g.t(key, vars), 1300, col); }
  function tapRoom(g, S, i) {
    const m = S.mods[i];
    if (!m || S.over) return false;
    const R = ROOM(i);
    m.pop = S.t;
    if (m.broken) {
      m.fix++; m.shake = 0.2;
      g.sfx('hit', { p: 1.3 + m.fix * 0.08 });
      g.burst(R.x + R.w / 2 + U.rnd(-30, 30), R.y + R.h / 2 + U.rnd(-20, 20), { n: 8, color: ['#ffd166', '#fff', '#ff9f5a'], speed: 3, life: 18 });
      if (m.fix >= tapsNeed(S)) {
        m.broken = false; m.leak = false; m.fix = 0;
        g.sfx('power'); g.float(R.x + R.w / 2, R.y + 30, g.t('fixed'), { color: '#8dffa0', size: 22 });
        g.burst(R.x + R.w / 2, R.y + R.h / 2, { n: 24, color: ['#8dffa0', '#fff'], speed: 4, life: 30 });
      }
      return true;
    }
    if (m.id === 'workshop') { if (S.tokens > 0) openChoice(g, S); else { g.sfx('click'); } return true; }
    if (!TOGGLE[m.id]) { g.sfx('click'); return false; }
    m.on = !m.on;
    g.sfx(m.on ? 'pop' : 'click', { p: m.on ? 1.1 : 0.8 });
    if (m.on) g.burst(R.x + R.w / 2, R.y + 20, { n: 10, color: [COL[m.id], '#fff'], speed: 2.5, life: 24 });
    return true;
  }
  function openChoice(g, S) {
    const left = UPG.filter(u => !S.up[u]);
    if (!left.length) { S.tokens = 0; return; }
    U.shuffle(left);
    S.choice = left.slice(0, Math.min(3, left.length));
    g.sfx('power');
  }
  function pickUpg(g, S, k) {
    if (!S.choice || !S.choice[k]) return;
    const id = S.choice[k];
    S.up[id] = 1; S.tokens--; S.choice = null;
    if (id === 'battery') S.cap = 150;
    g.sfx('win'); g.flash('#ffd166', 0.25);
    g.float(400, 300, g.t(id), { color: '#ffd166', size: 30, life: 70 });
  }
  function dock(g, S) {
    const sh = S.ship;
    if (!sh || sh.ph !== 'align') return false;
    if (Math.abs(sh.x - 400) <= S.D.zone) {
      sh.ph = 'docked'; sh.t = 0; sh.x = 400;
      g.sfx('score'); g.tone({ f: 300, f2: 600, dur: 0.3, type: 'triangle', vol: 0.15, delay: 0.1 });
      say(g, S, 'docked', null, '#8dffa0');
      g.burst(400, 470, { n: 30, color: ['#8dffa0', '#7fd4ff', '#fff'], speed: 4, life: 36 });
    } else {
      sh.tries--; g.sfx('error'); g.shake(4);
      if (sh.tries <= 0) { sh.ph = 'leave'; sh.t = 0; say(g, S, 'shipLeft', null, '#ffb3a8'); }
      else say(g, S, 'missed', null, '#ffb3a8');
    }
    return true;
  }
  function zap(g, S, x, y) {
    let best = null, bd = 34;
    for (const m of S.meteors) { const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; best = m; } }
    if (!best) return false;
    S.meteors.splice(S.meteors.indexOf(best), 1);
    g.sfx('laser'); g.sfx('break', { p: 1.2 });
    g.burst(best.x, best.y, { n: 18, color: ['#ffb36b', '#ffd166', '#a08070'], speed: 3.5, life: 26, gravity: 0 });
    g.float(best.x, best.y - 10, '+1', { color: '#ffd166', size: 18 });
    S.zapped = (S.zapped || 0) + 1;
    return true;
  }
  function breakMod(g, S, m, leak) {
    if (m.broken) return;
    m.broken = true; m.leak = !!leak; m.fix = 0; m.shake = 0.4;
    if (!S.demo) { g.sfx('error'); g.shake(5); g.flash('#ff4d4d', 0.18); g.msg(leak ? g.t('leak') : g.t('alarm', { n: g.t(m.id) }), 1300, '#ffb3a8'); }
    const R = ROOM(m.i);
    g.burst(R.x + R.w / 2, R.y + R.h / 2, { n: 16, color: ['#ffd166', '#ff7a5a', '#fff'], speed: 4, life: 22 });
  }

  // ---------- סימולציה ----------
  function sim(g, S) {
    if (S.over || S.choice) return;
    const D = S.D, r = S.r;
    S.t += DT; S.dayT += DT;
    if (S.dayT >= DAY) {
      S.dayT -= DAY; S.day++;
      if (!S.demo) { g.sfx('score', { p: 0.8 }); g.float(400, 70, g.t('dayN', { n: S.day }), { color: '#fff', size: 26, life: 70 }); }
      if (S.day > DAYS && !S.demo) { S.over = 'win'; return; }
    }
    const solar = modOf(S, 'solar');
    let gen = !solar.broken && sunny(S) ? 6.1 * (S.up.solarUp ? 1.3 : 1) : 0;
    let use = 0;
    for (const m of S.mods) if (TOGGLE[m.id] && m.on && !m.broken) use += DRAW[m.id] * (m.id === 'garden' && S.up.greenUp ? 0.65 : 1);
    if (r.pow <= 0 && use > gen) {   // אין חשמל: החדרים לא עובדים
      r.pow = 0;
    }
    const powered = r.pow > 0.5 || gen >= use;
    r.pow = U.clamp(r.pow + (gen - use) * DT, 0, S.cap);
    const act = id => { const m = modOf(S, id); return powered && m.on && !m.broken; };
    const leaks = S.mods.filter(m => m.leak).length, brokenN = S.mods.filter(m => m.broken).length;
    const k = D.use * (1 + (S.day - 1) * 0.012);
    r.o2 += ((act('garden') ? 3.4 : 0) - 1.9 * k - leaks * 2.6) * DT;
    r.food += ((act('kitchen') ? 2.7 * (S.up.chef ? 1.35 : 1) : 0) - 1.25 * k) * DT;
    const night = !sunny(S);
    r.mood += ((act('fun') ? 3.1 : 0) + (night && !modOf(S, 'quarters').broken ? 0.5 : 0) - (0.95 * k + brokenN * 0.35 + (r.food < 25 ? 0.6 : 0) + (r.o2 < 25 ? 0.6 : 0)) * (S.up.comfy && !act('fun') ? 0.8 : 1)) * DT;
    for (const key of ['o2', 'food', 'mood']) r[key] = U.clamp(r[key], 0, 100);
    if (!S.demo) {
      if (r.o2 <= 0) S.over = 'o2'; else if (r.food <= 0) S.over = 'food'; else if (r.mood <= 0) S.over = 'mood';
      const low = Math.min(r.o2, r.food, r.mood);
      if (low < 20 && (S.lowT -= DT) <= 0) { S.lowT = 1.2; g.tone({ f: 880, dur: 0.08, type: 'square', vol: 0.05 }); }
    }
    // תקלות
    if ((S.nextBreak -= DT) <= 0) {
      S.nextBreak = D.brk * U.rnd(0.7, 1.3) * (S.day < 3 ? 1.5 : 1);
      const cand = S.mods.filter(m => !m.broken && m.id !== 'workshop' && m.id !== 'quarters');
      if (cand.length) { const m = U.pick(cand); breakMod(g, S, m, Math.random() < 0.3 && m.id !== 'solar'); }
    }
    // מטאורים
    if (S.day >= 3 && (S.nextShower -= DT) <= 0 && !S.shower) {
      S.shower = { n: Math.round((5 + Math.min(6, S.day / 4)) * (S.up.shield ? 0.5 : 1) * (0.8 + S.diff * 0.2)), t: 0 };
      S.nextShower = DAY * U.rnd(2.2, 3.2);
      if (!S.demo) { g.msg(g.t('meteors'), 1500, '#ffb36b'); g.sfx('whoosh'); }
    }
    if (S.shower) {
      S.shower.t -= DT;
      if (S.shower.t <= 0 && S.shower.n > 0) {
        S.shower.n--; S.shower.t = U.rnd(0.5, 1.1);
        const tr = ROOM(U.ri(0, 5)), sx = Math.random() < 0.5 ? -30 : 830, sy = U.rnd(-30, 120);
        const tx = tr.x + tr.w / 2 + U.rnd(-40, 40), ty = tr.y + tr.h / 2;
        const sp = 2.4 + S.diff * 0.35, d = Math.hypot(tx - sx, ty - sy);
        S.meteors.push({ x: sx, y: sy, vx: (tx - sx) / d * sp, vy: (ty - sy) / d * sp, tx, ty, room: ROOM, rot: 0, r: U.rnd(11, 16) });
      }
      if (S.shower.n <= 0 && !S.meteors.length) S.shower = null;
    }
    for (let i = S.meteors.length - 1; i >= 0; i--) {
      const m = S.meteors[i];
      m.x += m.vx; m.y += m.vy; m.rot += 0.1;
      if (Math.hypot(m.x - m.tx, m.y - m.ty) < 6) {
        S.meteors.splice(i, 1);
        const hit = S.mods.find(mm => { const R = ROOM(mm.i); return m.tx >= R.x && m.tx <= R.x + R.w && m.ty >= R.y && m.ty <= R.y + R.h; });
        g.burst(m.x, m.y, { n: 20, color: ['#ffb36b', '#888', '#ffd166'], speed: 4, life: 28 });
        g.sfx('boom'); g.shake(8);
        if (hit && hit.id !== 'workshop') breakMod(g, S, hit, hit.id !== 'solar');
        else S.r.mood -= 5;
      }
    }
    // חללית אספקה
    if (!S.ship && (S.nextShip -= DT) <= 0) {
      S.ship = { ph: 'come', x: 900, y: 520, t: 0, tries: 2, sp: 1.6 + S.diff * 0.45 + S.day * 0.015 };
      S.nextShip = DAY * 3;
      if (!S.demo) { g.msg(g.t('shipComing'), 1500, '#7fd4ff'); g.sfx('start'); }
    }
    const sh = S.ship;
    if (sh) {
      sh.t += DT;
      if (sh.ph === 'come') { sh.x -= 5; if (sh.x <= 560) { sh.ph = 'align'; sh.t = 0; sh.base = sh.x; } }
      else if (sh.ph === 'align') { sh.x = 400 + Math.cos(sh.t * sh.sp) * 160; if (sh.t > 14) { sh.ph = 'leave'; sh.t = 0; say(g, S, 'shipLeft', null, '#ffb3a8'); } }
      else if (sh.ph === 'docked') {
        if (sh.t > 1.4 && !sh.gave) {
          sh.gave = true;
          r.food = Math.min(100, r.food + 30); r.o2 = Math.min(100, r.o2 + 25); r.mood = Math.min(100, r.mood + 10);
          S.tokens++;
          if (!S.demo) { g.float(400, 420, '+30 ' + g.t('food'), { color: '#ff9f5a', size: 20 }); g.float(400, 390, '+25 ' + g.t('o2'), { color: '#7fd4ff', size: 20 }); g.sfx('coin'); g.after(0.6, () => { if (S.tokens > 0 && !S.choice && !S.over) openChoice(g, S); }); }
        }
        if (sh.t > 2.4) { sh.ph = 'leave'; sh.t = 0; }
      } else if (sh.ph === 'leave') { sh.x -= 6; sh.y += Math.sin(sh.t * 3) * 0.3; if (sh.x < -140) S.ship = null; }
    }
    // הצוות
    for (const c of S.crew) {
      c.ph += DT;
      if ((c.wait -= DT) <= 0) {
        c.wait = U.rnd(2.5, 5);
        const opts = S.mods.filter(m => m.broken || working(m));
        const m = opts.find(mm => mm.broken && !S.crew.some(o => o !== c && o.room === mm.i)) || U.pick(opts);
        c.room = m.i; const R = ROOM(m.i);
        c.tx = R.x + U.rnd(30, R.w - 30); c.ty = R.y + R.h - 34;
      }
      c.x += (c.tx - c.x) * 0.03; c.y += (c.ty - c.y) * 0.03;
    }
    for (const m of S.mods) if (m.shake > 0) m.shake -= DT;
  }

  // ---------- בוט ----------
  function botStep(g, S) {
    if ((S.botT -= DT) > 0) return;
    S.botT = 0.22;
    if (S.choice) { pickUpg(g, S, 0); return; }
    if (S.meteors.length) { const m = S.meteors.reduce((a, b) => (Math.hypot(a.x - a.tx, a.y - a.ty) < Math.hypot(b.x - b.tx, b.y - b.ty) ? a : b)); if (Math.hypot(m.x - m.tx, m.y - m.ty) < 260) { zap(g, S, m.x + U.rnd(-6, 6), m.y + U.rnd(-6, 6)); return; } }
    const br = S.mods.find(m => m.broken && (m.leak || m.id === 'solar')) || S.mods.find(m => m.broken);
    if (br) { tapRoom(g, S, br.i); return; }
    if (S.ship && S.ship.ph === 'align' && Math.abs(S.ship.x - 400) < S.D.zone * 0.6) { dock(g, S); return; }
    if (S.tokens > 0) { tapRoom(g, S, MODS.indexOf('workshop')); return; }
    const r = S.r, want = {};
    const pw = r.pow + (sunny(S) ? 20 : 0);
    want.garden = r.o2 < 35 || (r.o2 < 88 && pw > 18);
    want.kitchen = r.food < 30 || (r.food < 85 && pw > 28);
    want.fun = r.mood < 30 || (r.mood < 80 && pw > 45);
    if (r.pow < 8 && !sunny(S)) { if (r.mood > 25) want.fun = false; if (r.food > 25) want.kitchen = false; }
    for (const id of ['garden', 'kitchen', 'fun']) { const m = modOf(S, id); if (m.on !== want[id]) { tapRoom(g, S, m.i); return; } }
  }

  // ---------- ציור ----------
  function drawSpace(ctx, S, t, w, h) {
    const gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a0f2e'); gr.addColorStop(1, '#1a1446');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    for (const s of S.stars) { ctx.globalAlpha = 0.5 + Math.sin(t * 2 + s.tw) * 0.3; ctx.fillStyle = '#fff'; ctx.fillRect((s.x - t * s.s * 3 + 1600) % 800 * w / 800, s.y * h / 600, s.s, s.s); }
    ctx.globalAlpha = 1;
    // כדור הארץ למטה
    const ex = w * 0.5, ey = h + 520 * h / 600, er = 640 * h / 600;
    const eg = ctx.createRadialGradient(ex - 120, ey - er + 60, 40, ex, ey, er);
    eg.addColorStop(0, '#5fc3ff'); eg.addColorStop(0.6, '#2a6fc4'); eg.addColorStop(1, '#173d7a');
    ctx.fillStyle = eg; U.circle(ctx, ex, ey, er); ctx.fill();
    ctx.fillStyle = 'rgba(90,200,110,.7)';
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.22 + Math.sin(t * 0.02) * 0.05; ctx.beginPath(); ctx.ellipse(ex + Math.cos(a) * (er - 30), ey + Math.sin(a) * (er - 30), 60, 18, a + Math.PI / 2, 0, 6.3); ctx.fill(); }
    ctx.strokeStyle = 'rgba(140,210,255,.5)'; ctx.lineWidth = 8; U.circle(ctx, ex, ey, er + 4); ctx.stroke();
  }
  function shadeOverlay(ctx, S) {
    if (sunny(S)) { const k = S.dayT < 0.8 ? 1 - S.dayT / 0.8 : 0; if (k) { ctx.fillStyle = 'rgba(0,0,30,' + 0.35 * k + ')'; ctx.fillRect(0, 0, 800, 600); } return; }
    const p = (S.dayT - SUN) / (DAY - SUN), k = Math.min(1, p * 4, (1 - p) * 4);
    ctx.fillStyle = 'rgba(0,0,30,' + 0.35 * k + ')'; ctx.fillRect(0, 0, 800, 600);
  }
  function drawWings(ctx, S, t) {
    const solar = modOf(S, 'solar'), sun = sunny(S);
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? 8 : 704, y0 = 120;
      ctx.fillStyle = '#9aa3ad'; ctx.fillRect(side < 0 ? 96 : 696, 200, 18, 10);
      for (let i = 0; i < 3; i++) {
        const y = y0 + i * 92;
        const g2 = ctx.createLinearGradient(x0, y, x0 + 88, y + 80);
        g2.addColorStop(0, solar.broken ? '#4a3a4a' : '#2a4fb8'); g2.addColorStop(1, solar.broken ? '#2a1a2a' : sun ? '#5f8fff' : '#1a2f78');
        ctx.fillStyle = g2; ctx.fillRect(x0, y, 88, 80);
        ctx.strokeStyle = '#c9d3e0'; ctx.lineWidth = 2; ctx.strokeRect(x0, y, 88, 80);
        ctx.strokeStyle = 'rgba(200,220,255,.35)'; ctx.lineWidth = 1;
        for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x0 + k * 22, y); ctx.lineTo(x0 + k * 22, y + 80); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(x0, y + 40); ctx.lineTo(x0 + 88, y + 40); ctx.stroke();
        if (sun && !solar.broken) { ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.15 * Math.sin(t * 2 + i + side)) + ')'; ctx.beginPath(); ctx.moveTo(x0 + 10, y + 6); ctx.lineTo(x0 + 30, y + 6); ctx.lineTo(x0 + 8, y + 40); ctx.fill(); }
      }
    }
  }
  function astronaut(ctx, x, y, col, t, scale, sad) {
    ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 3); ctx.scale(scale, scale); ctx.rotate(Math.sin(t * 1.3) * 0.12);
    ctx.fillStyle = '#eef3f8'; U.rr(ctx, -11, -2, 22, 22, 8); ctx.fill();
    ctx.fillStyle = col; ctx.fillRect(-11, 8, 22, 4);
    ctx.fillStyle = '#eef3f8'; U.circle(ctx, 0, -12, 13); ctx.fill();
    ctx.fillStyle = '#1f2a44'; U.rr(ctx, -9, -19, 18, 13, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; U.rr(ctx, -6, -17, 5, 4, 2); ctx.fill();
    ctx.fillStyle = '#fff'; U.circle(ctx, -3, -12, 1.6); ctx.fill(); U.circle(ctx, 3, -12, 1.6); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.3; ctx.beginPath();
    if (sad) ctx.arc(0, -6.5, 2.5, Math.PI + 0.3, -0.3); else ctx.arc(0, -10, 2.5, 0.3, Math.PI - 0.3);
    ctx.stroke();
    ctx.fillStyle = '#eef3f8'; ctx.fillRect(-15, 0, 5, 10); ctx.fillRect(10, 0, 5, 10);
    ctx.restore();
  }
  function roomArt(ctx, m, R, t, S) {
    const cx = R.x + R.w / 2, cy = R.y + R.h / 2 + 8, live = working(m);
    if (m.id === 'solar') {
      ctx.fillStyle = '#2a3350'; U.rr(ctx, cx - 50, cy - 24, 100, 46, 8); ctx.fill();
      const sun = sunny(S) && !m.broken;
      for (let i = 0; i < 8; i++) { const v = sun ? 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i)) : 0.15; ctx.fillStyle = 'rgba(255,209,102,' + v + ')'; ctx.fillRect(cx - 42 + i * 11, cy + 6 - v * 22, 8, v * 22); }
      ctx.fillStyle = sun ? '#ffd166' : '#556'; U.circle(ctx, cx + 54, cy - 30, 10); ctx.fill();
    } else if (m.id === 'garden') {
      for (let i = 0; i < 4; i++) {
        const px = cx - 54 + i * 36, sw = live ? Math.sin(t * 2 + i) * 4 : 0;
        ctx.fillStyle = '#7a5030'; ctx.fillRect(px - 10, cy + 14, 20, 12);
        ctx.strokeStyle = live ? '#4fd16b' : '#6a8a5a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(px, cy + 14); ctx.quadraticCurveTo(px + sw, cy - 6, px + sw * 1.5, cy - 18); ctx.stroke();
        ctx.fillStyle = live ? '#5fe07a' : '#7a9a6a'; ctx.beginPath(); ctx.ellipse(px + sw - 6, cy - 4, 7, 4, -0.5, 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.ellipse(px + sw + 6, cy - 10, 7, 4, 0.5, 0, 6.3); ctx.fill();
        if (live) { ctx.strokeStyle = 'rgba(180,230,255,.7)'; ctx.lineWidth = 1.5; const by = cy - 20 - ((t * 25 + i * 17) % 40); U.circle(ctx, px + Math.sin(t + i) * 5, by, 3); ctx.stroke(); }
      }
    } else if (m.id === 'kitchen') {
      ctx.fillStyle = '#8a95a3'; ctx.fillRect(cx - 50, cy + 4, 100, 22);
      ctx.fillStyle = '#5a6470'; U.rr(ctx, cx - 30, cy - 18, 40, 24, 6); ctx.fill();
      ctx.fillStyle = live ? '#ff9f5a' : '#776'; ctx.beginPath(); ctx.ellipse(cx - 10, cy - 18, 20, 5, 0, 0, 6.3); ctx.fill();
      if (live) for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; const yy = cy - 28 - ((t * 20 + i * 10) % 24); ctx.beginPath(); ctx.moveTo(cx - 18 + i * 8, yy); ctx.quadraticCurveTo(cx - 14 + i * 8, yy - 5, cx - 18 + i * 8, yy - 10); ctx.stroke(); }
      ctx.fillStyle = '#ffd166'; U.circle(ctx, cx + 34, cy - 4, 7); ctx.fill(); ctx.fillStyle = '#ff6b6b'; U.circle(ctx, cx + 24, cy - 1, 5); ctx.fill();
    } else if (m.id === 'fun') {
      ctx.fillStyle = '#2a2040'; U.rr(ctx, cx - 46, cy - 26, 60, 42, 6); ctx.fill();
      ctx.fillStyle = live ? 'hsl(' + ((t * 120) % 360) + ',80%,60%)' : '#333'; ctx.fillRect(cx - 40, cy - 20, 48, 28);
      if (live) { ctx.fillStyle = '#fff'; U.circle(ctx, cx - 16 + Math.sin(t * 4) * 14, cy - 6 + Math.cos(t * 5) * 6, 4); ctx.fill(); }
      ctx.fillStyle = '#d68bff'; U.circle(ctx, cx + 36, cy, 14); ctx.fill();
      if (live) for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#ff6b9a', '#ffd166', '#7fd4ff', '#8dffa0', '#fff'][i]; ctx.fillRect(cx + 36 + Math.cos(t * 2 + i * 1.3) * 26, cy - 30 + Math.sin(t * 3 + i) * 10, 4, 4); }
    } else if (m.id === 'quarters') {
      for (let i = 0; i < 2; i++) { ctx.fillStyle = '#4a5a7a'; U.rr(ctx, cx - 60 + i * 64, cy - 6, 56, 26, 6); ctx.fill(); ctx.fillStyle = '#9fc3ff'; U.rr(ctx, cx - 56 + i * 64, cy - 4, 18, 12, 5); ctx.fill(); }
      if (!sunny(S)) { ctx.fillStyle = '#fff'; g2Text(ctx, 'z', cx + 30, cy - 24 - (t * 10) % 12, 14); g2Text(ctx, 'Z', cx + 40, cy - 34 - (t * 10) % 12, 18); }
    } else {
      ctx.fillStyle = '#6a7380'; ctx.fillRect(cx - 50, cy + 6, 100, 18);
      ctx.save(); ctx.translate(cx - 20, cy - 8); ctx.rotate(t * 0.8); ctx.fillStyle = '#b8c2cc';
      for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-3, -14, 6, 6); }
      U.circle(ctx, 0, 0, 10); ctx.fill(); ctx.fillStyle = '#6a7380'; U.circle(ctx, 0, 0, 4); ctx.fill(); ctx.restore();
      for (let i = 0; i < Math.min(S.tokens, 4); i++) { ctx.fillStyle = '#ffd166'; ctx.save(); ctx.translate(cx + 26 + i * 12, cy - 4 + Math.sin(t * 3 + i) * 3); ctx.rotate(0.5); ctx.fillRect(-5, -5, 10, 10); ctx.restore(); }
    }
  }
  function g2Text(ctx, s, x, y, size) { ctx.font = '800 ' + size + 'px Heebo, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
  function drawStation(g, ctx, S, t, labels) {
    // גוף התחנה
    ctx.fillStyle = '#3a4560'; U.rr(ctx, 108, 80, 584, 330, 26); ctx.fill();
    ctx.strokeStyle = '#7a8aa8'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#56627e'; ctx.fillRect(388, 408, 24, 34);
    ctx.fillStyle = '#7a8aa8'; U.rr(ctx, 368, 436, 64, 14, 6); ctx.fill();
    for (const m of S.mods) {
      const R = ROOM(m.i), sh = m.shake > 0 ? Math.sin(S.t * 80) * 3 * m.shake / 0.4 : 0;
      const live = working(m), pop = S.t - m.pop < 0.2 ? 1 + 0.05 * Math.sin((S.t - m.pop) / 0.2 * Math.PI) : 1;
      ctx.save(); ctx.translate(R.x + R.w / 2 + sh, R.y + R.h / 2); ctx.scale(pop, pop); ctx.translate(-R.x - R.w / 2, -R.y - R.h / 2);
      const bg = ctx.createLinearGradient(0, R.y, 0, R.y + R.h);
      bg.addColorStop(0, m.broken ? '#5a2a3a' : live ? '#26324f' : '#1c2236'); bg.addColorStop(1, m.broken ? '#3a1a26' : live ? '#1a2540' : '#141a2a');
      ctx.fillStyle = bg; U.rr(ctx, R.x, R.y, R.w, R.h, 16); ctx.fill();
      ctx.strokeStyle = m.broken ? (Math.sin(S.t * 10) > 0 ? '#ff5a5a' : '#a03a3a') : live ? COL[m.id] : '#44506a'; ctx.lineWidth = live || m.broken ? 3 : 2; ctx.stroke();
      ctx.save(); if (!live && !m.broken) ctx.globalAlpha = 0.55; roomArt(ctx, m, R, t, S); ctx.restore();
      if (labels) {
        g.text(ctx, g.t(m.id), R.x + R.w / 2, R.y + 18, { size: 15, color: live ? COL[m.id] : '#9aa6bf', maxW: R.w - 50 });
        g.text(ctx, String(m.i + 1), R.x + 14, R.y + 16, { size: 12, color: 'rgba(255,255,255,.45)' });
        if (TOGGLE[m.id] && !m.broken) {
          const on = m.on; ctx.fillStyle = on ? '#3fd16b' : '#5a6580'; U.rr(ctx, R.x + R.w - 44, R.y + 8, 34, 18, 9); ctx.fill();
          ctx.fillStyle = '#fff'; U.circle(ctx, R.x + R.w - (on ? 19 : 35), R.y + 17, 7); ctx.fill();
        }
        if (m.broken) {
          const n = tapsNeed(S);
          g.text(ctx, m.leak ? g.t('leak') : g.t('broken'), R.x + R.w / 2, R.y + R.h - 34, { size: 15, color: '#ffb3a8', stroke: 'rgba(0,0,0,.6)', strokeW: 4 });
          for (let i = 0; i < n; i++) { ctx.fillStyle = i < m.fix ? '#8dffa0' : 'rgba(255,255,255,.25)'; U.rr(ctx, R.x + R.w / 2 - n * 9 + i * 18, R.y + R.h - 18, 14, 8, 4); ctx.fill(); }
          if (m.leak) for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(200,230,255,.6)'; const p = (S.t * 1.5 + i / 3) % 1; U.circle(ctx, R.x + R.w - 20 + p * 30, R.y + 40 - p * 30, 3 + p * 4); ctx.fill(); }
          // מפתח ברגים
          ctx.save(); ctx.translate(R.x + 28, R.y + R.h - 30); ctx.rotate(Math.sin(S.t * 8) * 0.4); ctx.fillStyle = '#ffd166'; ctx.fillRect(-3, -14, 6, 20); U.circle(ctx, 0, -16, 6); ctx.fill(); ctx.fillStyle = '#5a2a3a'; ctx.fillRect(-2, -22, 4, 6); ctx.restore();
        } else if (S.sel === m.i) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); U.rr(ctx, R.x - 4, R.y - 4, R.w + 8, R.h + 8, 18); ctx.stroke(); ctx.setLineDash([]); }
        if (m.id === 'workshop' && S.tokens > 0) { const b = 1 + Math.sin(S.t * 6) * 0.08; ctx.save(); ctx.translate(R.x + R.w / 2, R.y + R.h - 22); ctx.scale(b, b); ctx.fillStyle = '#ffd166'; U.rr(ctx, -50, -12, 100, 24, 12); ctx.fill(); ctx.restore(); g.text(ctx, g.t('tokens', { n: S.tokens }), R.x + R.w / 2, R.y + R.h - 22, { size: 14, color: '#3a2a00' }); }
      }
      ctx.restore();
    }
    for (const c of S.crew) astronaut(ctx, c.x, c.y, c.hue, c.ph, 0.9, S.r.mood < 30);
  }
  function drawShip(g, ctx, S, t, labels) {
    const sh = S.ship;
    // פתח העגינה ואזור היעד
    if (sh && sh.ph === 'align' && labels) {
      ctx.fillStyle = 'rgba(80,255,140,.18)'; ctx.fillRect(400 - S.D.zone - 40, 470, (S.D.zone + 40) * 2, 110);
      ctx.strokeStyle = 'rgba(80,255,140,.8)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(400, 450); ctx.lineTo(400, 590); ctx.stroke(); ctx.setLineDash([]);
    }
    if (!sh) return;
    const x = sh.x, y = sh.ph === 'docked' ? 482 : sh.y + Math.sin(sh.t * 3) * 3;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#e9eef3'; U.rr(ctx, -50, -18, 100, 40, 18); ctx.fill();
    ctx.fillStyle = '#ff8a5a'; ctx.fillRect(-50, -2, 100, 7);
    ctx.fillStyle = '#7fd4ff'; U.circle(ctx, -24, -2, 8); ctx.fill(); U.circle(ctx, 2, -2, 8); ctx.fill();
    ctx.fillStyle = '#9aa3ad'; ctx.fillRect(-12, -30, 24, 12);
    ctx.fillStyle = '#c9d3e0'; ctx.beginPath(); ctx.moveTo(46, -10); ctx.lineTo(70, -24); ctx.lineTo(70, 24); ctx.lineTo(46, 14); ctx.fill();
    if (sh.ph !== 'docked') { ctx.fillStyle = 'rgba(255,180,90,' + (0.6 + Math.random() * 0.4) + ')'; ctx.beginPath(); ctx.moveTo(70, -10); ctx.lineTo(86 + Math.random() * 10, 0); ctx.lineTo(70, 10); ctx.fill(); }
    ctx.restore();
    if (sh.ph === 'docked' && sh.t > 0.4 && sh.t < 1.6) { const p = (sh.t - 0.4) / 1.2; for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#ff9f5a', '#7fd4ff', '#ffd166'][i]; U.rr(ctx, 380 + i * 14 - 14, 470 - p * 40 - i * 8, 12, 12, 2); ctx.fill(); } }
  }
  function drawBars(g, ctx, S) {
    const items = [['pow', '#ffd166', S.r.pow / S.cap], ['o2', '#7fd4ff', S.r.o2 / 100], ['food', '#ff9f5a', S.r.food / 100], ['mood', '#d68bff', S.r.mood / 100]];
    items.forEach(([k, c, f], i) => {
      const x = 14 + i * 196, y = 12, w = 184;
      ctx.fillStyle = 'rgba(0,0,0,.45)'; U.rr(ctx, x, y, w, 52, 12); ctx.fill();
      g.text(ctx, g.t(k), x + w / 2, y + 14, { size: 13, color: c });
      ctx.fillStyle = 'rgba(255,255,255,.12)'; U.rr(ctx, x + 10, y + 28, w - 20, 14, 7); ctx.fill();
      const low = f < 0.2 && k !== 'pow';
      ctx.fillStyle = low && Math.sin(S.t * 10) > 0 ? '#ff5a5a' : c; U.rr(ctx, x + 10, y + 28, Math.max(10, (w - 20) * U.clamp(f, 0, 1)), 14, 7); ctx.fill();
    });
    // שמש / צל
    const sun = sunny(S), x = 14, y = 70;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; U.rr(ctx, x, y, 92, 30, 15); ctx.fill();
    ctx.fillStyle = sun ? '#ffd166' : '#8a94b8'; U.circle(ctx, x + 16, y + 15, 9); ctx.fill();
    if (!sun) { ctx.fillStyle = 'rgba(0,0,0,.45)'; U.circle(ctx, x + 20, y + 12, 9); ctx.fill(); }
    g.text(ctx, g.t(sun ? 'sun' : 'shade'), x + 56, y + 15, { size: 13, color: sun ? '#ffd166' : '#c0c8e8' });
    const p = sun ? 1 - S.dayT / SUN : 1 - (S.dayT - SUN) / (DAY - SUN);
    ctx.fillStyle = sun ? '#ffd166' : '#8a94b8'; ctx.fillRect(x + 8, y + 26, 76 * p, 3);
  }
  function drawDockBtn(g, ctx, S) {
    const R = DOCKB, sh = S.ship, act = sh && sh.ph === 'align';
    ctx.fillStyle = act ? (Math.abs(sh.x - 400) <= S.D.zone ? '#3fd16b' : '#2f8fd8') : 'rgba(255,255,255,.1)';
    U.rr(ctx, R.x, R.y, R.w, R.h, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 2; ctx.stroke();
    g.text(ctx, g.t('dock'), R.x + R.w / 2, R.y + R.h / 2 - 6, { size: 20, color: act ? '#fff' : 'rgba(255,255,255,.35)' });
    if (act) for (let i = 0; i < sh.tries; i++) { ctx.fillStyle = '#fff'; U.circle(ctx, R.x + R.w / 2 - 8 + i * 16, R.y + R.h - 12, 4); ctx.fill(); }
  }
  function drawMeteors(ctx, S) {
    for (const m of S.meteors) {
      ctx.strokeStyle = 'rgba(255,170,90,.35)'; ctx.lineWidth = m.r; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 12, m.y - m.vy * 12); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.rot);
      ctx.fillStyle = '#8a6a5a'; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, rr = m.r * (0.8 + ((i * 37) % 5) / 12); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.fill();
      ctx.fillStyle = '#6a4a3a'; U.circle(ctx, -3, -2, m.r * 0.3); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,90,90,.8)'; ctx.lineWidth = 2; U.circle(ctx, m.x, m.y, m.r + 8 + Math.sin(S.t * 10) * 2); ctx.stroke();
    }
  }
  function drawChoice(g, ctx, S) {
    ctx.fillStyle = 'rgba(5,8,20,.72)'; ctx.fillRect(0, 0, 800, 600);
    g.text(ctx, g.t('pick'), 400, 120, { size: 32, color: '#ffd166' });
    S.choice.forEach((id, i) => {
      const x = 400 + (i - (S.choice.length - 1) / 2) * 230 - 100, y = 170;
      ctx.fillStyle = '#26324f'; U.rr(ctx, x, y, 200, 230, 18); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#ffd166'; ctx.save(); ctx.translate(x + 100, y + 62); ctx.rotate(S.t); for (let k = 0; k < 8; k++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-4, -26, 8, 10); } U.circle(ctx, 0, 0, 18); ctx.fill(); ctx.restore();
      g.text(ctx, g.t(id), x + 100, y + 128, { size: 19, color: '#fff', maxW: 186 });
      g.text(ctx, g.t(id + 'D'), x + 100, y + 164, { size: 14, color: '#c8d4f0', maxW: 186, weight: 600 });
      g.text(ctx, String(i + 1), x + 100, y + 206, { size: 14, color: 'rgba(255,255,255,.4)' });
    });
  }
  const choiceRect = (S, i) => ({ x: 400 + (i - (S.choice.length - 1) / 2) * 230 - 100, y: 170, w: 200, h: 230 });
  const inR = (p, R) => p.x >= R.x && p.x <= R.x + R.w && p.y >= R.y && p.y <= R.y + R.h;

  GK.register('space-station', {
    w: 800, h: 600, bg: '#0a0f2e', accent: '#7fd4ff',
    diffs: true,
    text: TXT,

    init(g) {
      const S = g.s = newState(g.diff, g.demo);
      if (g.demo) { S.mods[2].on = true; S.mods[3].on = true; S.ship = { ph: 'align', x: 470, y: 520, t: 1, tries: 2, sp: 1 }; S.nextShip = 999; S.nextBreak = 999; }
    },
    idle(g) { const S = g.s; if (S) { S.t += DT; S.dayT = (S.dayT + DT) % DAY; for (const c of S.crew) { c.ph += DT; } if (S.ship) { S.ship.t += DT; S.ship.x = 400 + Math.cos(S.ship.t) * 120; } } },

    step(g) {
      const S = g.s;
      // מקלדת
      if (S.choice) { for (let i = 0; i < 3; i++) if (g.hit('Digit' + (i + 1))) pickUpg(g, S, i); }
      else {
        for (let i = 0; i < 6; i++) if (g.hit('Digit' + (i + 1))) { S.sel = i; tapRoom(g, S, i); }
        if (g.hit('Space') || g.hit('Enter') || g.hit('KeyD')) { if (!dock(g, S) && S.meteors.length) { const m = S.meteors[0]; zap(g, S, m.x, m.y); } }
      }
      const was = S.day;
      sim(g, S);
      g.hud([[g.t('day'), Math.min(S.day, DAYS) + '/' + DAYS, '#7fd4ff'], [g.t('pow'), Math.round(S.r.pow) + '', '#ffd166']]);
      if (S.over && !S.ended) {
        S.ended = true;
        if (S.over === 'win') {
          const score = 3000 + Math.round(S.r.o2 + S.r.food + S.r.mood) + (S.zapped || 0) * 5;
          g.burst(400, 250, { n: 80, color: ['#ffd166', '#7fd4ff', '#8dffa0', '#d68bff'], speed: 7, life: 70 });
          g.end({ result: 'win', score, text: g.t('survived') });
        } else {
          g.end({ result: 'lose', score: (Math.min(S.day, DAYS) - 1) * 100, title: g.t('homeTitle'), text: g.t(S.over === 'o2' ? 'lostO2' : S.over === 'food' ? 'lostFood' : 'lostMood') });
        }
      }
      if (S.day !== was && S.tokens > 0 && !S.choice && S.day % 2 === 0) say(g, S, 'upHint', null, '#ffd166');
    },

    bot(g) { botStep(g, g.s); },

    onPointer(g, type, p) {
      const S = g.s;
      if (type !== 'down') return;
      if (S.choice) { S.choice.forEach((id, i) => { if (inR(p, choiceRect(S, i))) pickUpg(g, S, i); }); return; }
      if (zap(g, S, p.x, p.y)) return;
      if (inR(p, DOCKB)) { if (!dock(g, S)) g.sfx('click'); return; }
      if (S.ship && S.ship.ph === 'align' && p.y > 450) { dock(g, S); return; }
      for (let i = 0; i < 6; i++) if (inR(p, ROOM(i))) { S.sel = -1; tapRoom(g, S, i); return; }
    },

    draw(g, ctx) {
      const S = g.s, t = S.t;
      drawSpace(ctx, S, t, 800, 600);
      drawWings(ctx, S, t);
      drawStation(g, ctx, S, t, true);
      drawShip(g, ctx, S, t, !S.demo);
      drawMeteors(ctx, S);
      shadeOverlay(ctx, S);
      if (S.demo) return;
      drawBars(g, ctx, S);
      drawDockBtn(g, ctx, S);
      if (S.choice) drawChoice(g, ctx, S);
    },

    cover(ctx, w, h, k) {
      const S = newState(1, true);
      S.mods[2].on = true; S.mods[3].on = true; S.mods[1].broken = true; S.mods[1].fix = 2;
      S.t = 1.3; S.dayT = 2;
      S.crew.forEach((c, i) => { const R = ROOM([0, 2, 3, 4][i]); c.x = R.x + 60 + i * 10; c.y = R.y + R.h - 36; c.ph = i; });
      S.ship = { ph: 'come', x: 560, y: 515, t: 0.5 };
      S.meteors = [{ x: 700, y: 120, vx: -2, vy: 1.2, tx: 0, ty: 0, rot: 0.4, r: 15 }, { x: 610, y: 80, vx: -2, vy: 1.4, tx: 0, ty: 0, rot: 1, r: 11 }];
      ctx.save(); ctx.scale(w / 800, h / 540); ctx.translate(0, -36);
      drawSpace(ctx, S, S.t, 800, 600);
      drawWings(ctx, S, S.t);
      const fake = { t: key => (TXT.he[key] || key), text: k.text };
      drawStation(fake, ctx, S, S.t, false);
      drawShip(fake, ctx, S, S.t, false);
      drawMeteors(ctx, S);
      ctx.restore();
    },
  });
})();
