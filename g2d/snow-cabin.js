// ============================================================
//  בקתה בסופת שלג — משחק 2D של URotation (המנוע: g2d/kit.js)
//  לילה של סופה בבקתה ביער. שומרים על האח דולקת: יוצאים לחטוב עצים לפני שמד הקור מתרוקן,
//  סותמים פרצות רוח בחלונות ובקירות, מבשלים מרק ירקות בסיר, ומלטפים את החתול — עד הבוקר.
//  כל לילה קר וארוך יותר, עם יותר פרצות ומשבי רוח.
// ============================================================
(function () {
  'use strict';
  const U = GK.U;
  const DT = 1 / 60;
  const NLV = 8;
  const FLOOR = 500, WALL = 556, DOOR = 548;
  const FIRE_X = 108, CAT_X = 196, PANTRY_X = 292, STUMP_X = 662;
  const SPOTS = [{ x: 236, y: 250, kind: 'win' }, { x: 420, y: 250, kind: 'win' }, { x: 488, y: 440, kind: 'crack' }];
  const MAXLOG = 3, MAXVEG = 2, CHOPS = 4, COOK = 10;

  const TXT = {
    he: {
      title: 'בקתה בסופת שלג',
      help: ['חצים או A/D ללכת, רווח לעשות דברים', 'בחוץ: חטוב עצים בגדם והבא אותם לאח — לפני שקר לך מדי', 'החזק רווח ליד פרצת רוח כדי לסתום אותה', 'שים ירקות מהמזווה בסיר — המרק מחמם ומשביע. שרוד עד הבוקר!'],
      helpTouch: ['הקש על מקום כדי ללכת, ועל האח, המזווה, הגדם או החתול כדי לעשות דברים', 'בחוץ: חטוב עצים בגדם והבא אותם לאח — לפני שקר לך מדי', 'הקש על פרצת רוח, והילד יסתום אותה', 'שים ירקות מהמזווה בסיר — המרק מחמם ומשביע. שרוד עד הבוקר!'],
      night: 'לילה', nightN: 'לילה {n}', room: 'בקתה', body: 'חום', food: 'שובע', logs: 'עצים', veg: 'ירקות',
      keepFire: 'שמור על האח דולקת עד הבוקר!', addLog: 'האש מתלקחת!', noLogs: 'צריך עצים — חטוב בחוץ', handsFull: 'הידיים מלאות',
      potFull: 'הסיר מלא', inPot: 'ירק בסיר ({n}/3)', cooking: 'המרק מתבשל…', needFire: 'צריך אש כדי לבשל', soupReady: 'המרק מוכן!', yum: 'מרק חם! יאמי', pantryEmpty: 'המזווה ריק',
      draft: 'פרצת רוח! סתום אותה', fixed: 'סתמת את הפרצה!', coldOut: 'קר מדי! חזור פנימה', fireLow: 'האש כמעט כבתה!', gust: 'משב רוח בארובה!', purr: 'פררר…', chop: 'חטבת בול עץ!', hungry: 'אתה רעב',
      morning: 'בוקר! שרדת את הלילה', warmAvg: 'חום ממוצע בבקתה: {n}%', coldTitle: 'ברררר! קר מדי', coldText: 'סבא הגיע עם שמיכה וכוס שוקו חם. נסה את הלילה הזה שוב!',
      fire: 'אח', pantry: 'מזווה', stump: 'גדם חטיבה', cat: 'חתול', spot: 'פרצת רוח', door: 'דלת',
    },
    en: {
      title: 'Snowstorm Cabin',
      help: ['Arrows or A/D to walk, Space to do things', 'Outside: chop wood at the stump and bring it to the fireplace — before you get too cold', 'Hold Space next to a draft to seal it', 'Put pantry veggies in the pot — soup warms you and fills you up. Make it to morning!'],
      helpTouch: ['Tap a spot to walk, and tap the fireplace, pantry, stump or cat to do things', 'Outside: chop wood at the stump and bring it to the fireplace — before you get too cold', 'Tap a draft and you will seal it', 'Put pantry veggies in the pot — soup warms you and fills you up. Make it to morning!'],
      night: 'Night', nightN: 'Night {n}', room: 'Cabin', body: 'Warmth', food: 'Food', logs: 'Logs', veg: 'Veggies',
      keepFire: 'Keep the fire burning until morning!', addLog: 'The fire roars!', noLogs: 'You need logs — chop outside', handsFull: 'Your hands are full',
      potFull: 'The pot is full', inPot: 'Veggie in the pot ({n}/3)', cooking: 'The soup is cooking…', needFire: 'You need fire to cook', soupReady: 'Soup is ready!', yum: 'Hot soup! Yum', pantryEmpty: 'The pantry is empty',
      draft: 'A draft! Seal it', fixed: 'Draft sealed!', coldOut: 'Too cold! Go back inside', fireLow: 'The fire is almost out!', gust: 'A gust down the chimney!', purr: 'Purrr…', chop: 'You chopped a log!', hungry: "You're hungry",
      morning: 'Morning! You made it through the night', warmAvg: 'Average cabin warmth: {n}%', coldTitle: 'Brrrr! Too cold', coldText: 'Grandpa came with a blanket and hot cocoa. Try this night again!',
      fire: 'Fireplace', pantry: 'Pantry', stump: 'Chopping stump', cat: 'Cat', spot: 'Draft', door: 'Door',
    },
    ar: {
      title: 'كوخ العاصفة الثلجية',
      help: ['الأسهم أو A/D للمشي، المسافة للتفاعل', 'في الخارج: اقطع الحطب عند الجذع وأحضره إلى الموقد — قبل أن تبرد كثيراً', 'اضغط مطولاً على المسافة قرب تيار الهواء لسدّه', 'ضع خضار المخزن في القدر — الحساء يدفئك ويشبعك. اصمد حتى الصباح!'],
      helpTouch: ['المس مكاناً لتمشي، والمس الموقد أو المخزن أو الجذع أو القطة للتفاعل', 'في الخارج: اقطع الحطب عند الجذع وأحضره إلى الموقد — قبل أن تبرد كثيراً', 'المس تيار الهواء وسوف تسدّه', 'ضع خضار المخزن في القدر — الحساء يدفئك ويشبعك. اصمد حتى الصباح!'],
      night: 'ليلة', nightN: 'الليلة {n}', room: 'الكوخ', body: 'الدفء', food: 'الشبع', logs: 'حطب', veg: 'خضار',
      keepFire: 'أبقِ النار مشتعلة حتى الصباح!', addLog: 'النار تتأجج!', noLogs: 'تحتاج حطباً — اقطعه في الخارج', handsFull: 'يداك ممتلئتان',
      potFull: 'القدر ممتلئ', inPot: 'خضار في القدر ({n}/3)', cooking: 'الحساء يُطهى…', needFire: 'تحتاج ناراً للطهي', soupReady: 'الحساء جاهز!', yum: 'حساء ساخن! لذيذ', pantryEmpty: 'المخزن فارغ',
      draft: 'تيار هواء! سدّه', fixed: 'سددت التيار!', coldOut: 'برد شديد! عد إلى الداخل', fireLow: 'النار على وشك الانطفاء!', gust: 'هبّة ريح في المدخنة!', purr: 'خرررر…', chop: 'قطعت جذعاً!', hungry: 'أنت جائع',
      morning: 'صباح! اجتزت الليلة', warmAvg: 'متوسط دفء الكوخ: {n}%', coldTitle: 'بررر! برد شديد', coldText: 'جاء الجد ببطانية وكوب كاكاو ساخن. جرّب هذه الليلة مجدداً!',
      fire: 'الموقد', pantry: 'المخزن', stump: 'جذع التقطيع', cat: 'القطة', spot: 'تيار هواء', door: 'الباب',
    },
    es: {
      title: 'Cabaña en la Nevada',
      help: ['Flechas o A/D para caminar, Espacio para hacer cosas', 'Afuera: corta leña en el tocón y llévala a la chimenea, antes de enfriarte demasiado', 'Mantén Espacio junto a una corriente para taparla', 'Pon verduras de la despensa en la olla: la sopa te calienta y te llena. ¡Aguanta hasta la mañana!'],
      helpTouch: ['Toca un lugar para caminar, y la chimenea, despensa, tocón o gato para hacer cosas', 'Afuera: corta leña en el tocón y llévala a la chimenea, antes de enfriarte demasiado', 'Toca una corriente y la taparás', 'Pon verduras de la despensa en la olla: la sopa te calienta y te llena. ¡Aguanta hasta la mañana!'],
      night: 'Noche', nightN: 'Noche {n}', room: 'Cabaña', body: 'Calor', food: 'Comida', logs: 'Leña', veg: 'Verduras',
      keepFire: '¡Mantén el fuego encendido hasta la mañana!', addLog: '¡El fuego ruge!', noLogs: 'Necesitas leña: córtala afuera', handsFull: 'Tienes las manos llenas',
      potFull: 'La olla está llena', inPot: 'Verdura en la olla ({n}/3)', cooking: 'La sopa se cocina…', needFire: 'Necesitas fuego para cocinar', soupReady: '¡La sopa está lista!', yum: '¡Sopa caliente! Rica', pantryEmpty: 'La despensa está vacía',
      draft: '¡Una corriente! Tápala', fixed: '¡Corriente tapada!', coldOut: '¡Mucho frío! Vuelve adentro', fireLow: '¡El fuego casi se apaga!', gust: '¡Una ráfaga por la chimenea!', purr: 'Rrrrr…', chop: '¡Cortaste un tronco!', hungry: 'Tienes hambre',
      morning: '¡Mañana! Pasaste la noche', warmAvg: 'Calor medio de la cabaña: {n}%', coldTitle: '¡Brrrr! Mucho frío', coldText: 'El abuelo llegó con una manta y chocolate caliente. ¡Intenta esta noche otra vez!',
      fire: 'Chimenea', pantry: 'Despensa', stump: 'Tocón', cat: 'Gato', spot: 'Corriente', door: 'Puerta',
    },
    fr: {
      title: 'Le Chalet sous la Neige',
      help: ['Flèches ou A/D pour marcher, Espace pour agir', 'Dehors : coupe du bois sur la souche et rapporte-le à la cheminée, avant d’avoir trop froid', 'Maintiens Espace près d’un courant d’air pour le boucher', 'Mets des légumes du garde-manger dans la marmite : la soupe réchauffe et nourrit. Tiens jusqu’au matin !'],
      helpTouch: ['Touche un endroit pour marcher, et la cheminée, le garde-manger, la souche ou le chat pour agir', 'Dehors : coupe du bois sur la souche et rapporte-le à la cheminée, avant d’avoir trop froid', 'Touche un courant d’air et tu le boucheras', 'Mets des légumes du garde-manger dans la marmite : la soupe réchauffe et nourrit. Tiens jusqu’au matin !'],
      night: 'Nuit', nightN: 'Nuit {n}', room: 'Chalet', body: 'Chaleur', food: 'Faim', logs: 'Bûches', veg: 'Légumes',
      keepFire: 'Garde le feu allumé jusqu’au matin !', addLog: 'Le feu crépite !', noLogs: 'Il faut des bûches : va couper dehors', handsFull: 'Tes mains sont pleines',
      potFull: 'La marmite est pleine', inPot: 'Légume dans la marmite ({n}/3)', cooking: 'La soupe mijote…', needFire: 'Il faut du feu pour cuisiner', soupReady: 'La soupe est prête !', yum: 'Soupe chaude ! Miam', pantryEmpty: 'Le garde-manger est vide',
      draft: 'Un courant d’air ! Bouche-le', fixed: 'Courant d’air bouché !', coldOut: 'Trop froid ! Rentre', fireLow: 'Le feu va s’éteindre !', gust: 'Une rafale dans la cheminée !', purr: 'Rrrrr…', chop: 'Tu as coupé une bûche !', hungry: 'Tu as faim',
      morning: 'Le matin ! Tu as tenu toute la nuit', warmAvg: 'Chaleur moyenne du chalet : {n} %', coldTitle: 'Brrrr ! Trop froid', coldText: 'Papi est venu avec une couverture et un chocolat chaud. Réessaie cette nuit !',
      fire: 'Cheminée', pantry: 'Garde-manger', stump: 'Souche', cat: 'Chat', spot: 'Courant d’air', door: 'Porte',
    },
    pt: {
      title: 'Cabana na Nevasca',
      help: ['Setas ou A/D para andar, Espaço para fazer coisas', 'Lá fora: corte lenha no toco e leve para a lareira, antes de ficar com frio demais', 'Segure Espaço perto de uma corrente de ar para tapá-la', 'Ponha legumes da despensa na panela: a sopa aquece e alimenta. Aguente até de manhã!'],
      helpTouch: ['Toque num lugar para andar, e na lareira, despensa, toco ou gato para fazer coisas', 'Lá fora: corte lenha no toco e leve para a lareira, antes de ficar com frio demais', 'Toque numa corrente de ar e você vai tapá-la', 'Ponha legumes da despensa na panela: a sopa aquece e alimenta. Aguente até de manhã!'],
      night: 'Noite', nightN: 'Noite {n}', room: 'Cabana', body: 'Calor', food: 'Comida', logs: 'Lenha', veg: 'Legumes',
      keepFire: 'Mantenha o fogo aceso até de manhã!', addLog: 'O fogo aumenta!', noLogs: 'Precisa de lenha: corte lá fora', handsFull: 'Suas mãos estão cheias',
      potFull: 'A panela está cheia', inPot: 'Legume na panela ({n}/3)', cooking: 'A sopa está cozinhando…', needFire: 'Precisa de fogo para cozinhar', soupReady: 'A sopa está pronta!', yum: 'Sopa quente! Delícia', pantryEmpty: 'A despensa está vazia',
      draft: 'Corrente de ar! Tape', fixed: 'Corrente tapada!', coldOut: 'Frio demais! Volte para dentro', fireLow: 'O fogo está quase apagando!', gust: 'Rajada na chaminé!', purr: 'Rrrrr…', chop: 'Você cortou uma tora!', hungry: 'Você está com fome',
      morning: 'Manhã! Você passou a noite', warmAvg: 'Calor médio da cabana: {n}%', coldTitle: 'Brrrr! Frio demais', coldText: 'O vovô chegou com um cobertor e chocolate quente. Tente esta noite de novo!',
      fire: 'Lareira', pantry: 'Despensa', stump: 'Toco', cat: 'Gato', spot: 'Corrente de ar', door: 'Porta',
    },
    ru: {
      title: 'Домик в метель',
      help: ['Стрелки или A/D — идти, Пробел — действовать', 'Снаружи: руби дрова на пне и неси их к камину, пока не замёрз', 'Держи Пробел у щели, чтобы заделать её', 'Клади овощи из кладовки в котелок: суп греет и насыщает. Продержись до утра!'],
      helpTouch: ['Коснись места, чтобы идти, и камина, кладовки, пня или кота, чтобы действовать', 'Снаружи: руби дрова на пне и неси их к камину, пока не замёрз', 'Коснись щели, и ты её заделаешь', 'Клади овощи из кладовки в котелок: суп греет и насыщает. Продержись до утра!'],
      night: 'Ночь', nightN: 'Ночь {n}', room: 'Домик', body: 'Тепло', food: 'Сытость', logs: 'Дрова', veg: 'Овощи',
      keepFire: 'Пусть камин горит до утра!', addLog: 'Огонь разгорелся!', noLogs: 'Нужны дрова — наруби снаружи', handsFull: 'Руки заняты',
      potFull: 'Котелок полон', inPot: 'Овощ в котелке ({n}/3)', cooking: 'Суп варится…', needFire: 'Чтобы варить, нужен огонь', soupReady: 'Суп готов!', yum: 'Горячий суп! Вкусно', pantryEmpty: 'Кладовка пуста',
      draft: 'Сквозняк! Заделай щель', fixed: 'Щель заделана!', coldOut: 'Слишком холодно! Иди в дом', fireLow: 'Огонь почти погас!', gust: 'Ветер задул в трубу!', purr: 'Мррр…', chop: 'Ты нарубил полено!', hungry: 'Ты голоден',
      morning: 'Утро! Ты пережил ночь', warmAvg: 'Среднее тепло в домике: {n}%', coldTitle: 'Бррр! Слишком холодно', coldText: 'Дедушка пришёл с одеялом и горячим какао. Попробуй эту ночь ещё раз!',
      fire: 'Камин', pantry: 'Кладовка', stump: 'Пень', cat: 'Кот', spot: 'Щель', door: 'Дверь',
    },
    de: {
      title: 'Hütte im Schneesturm',
      help: ['Pfeile oder A/D zum Laufen, Leertaste zum Handeln', 'Draußen: Holz am Hackklotz hacken und zum Kamin bringen — bevor dir zu kalt wird', 'Halte die Leertaste an einem Luftzug, um ihn abzudichten', 'Gemüse aus der Vorratskammer in den Topf: Suppe wärmt und macht satt. Halte bis zum Morgen durch!'],
      helpTouch: ['Tippe auf eine Stelle zum Laufen und auf Kamin, Vorrat, Hackklotz oder Katze zum Handeln', 'Draußen: Holz am Hackklotz hacken und zum Kamin bringen — bevor dir zu kalt wird', 'Tippe auf einen Luftzug, dann dichtest du ihn ab', 'Gemüse aus der Vorratskammer in den Topf: Suppe wärmt und macht satt. Halte bis zum Morgen durch!'],
      night: 'Nacht', nightN: 'Nacht {n}', room: 'Hütte', body: 'Wärme', food: 'Essen', logs: 'Holz', veg: 'Gemüse',
      keepFire: 'Halte das Feuer bis zum Morgen am Brennen!', addLog: 'Das Feuer lodert!', noLogs: 'Du brauchst Holz — hack draußen welches', handsFull: 'Deine Hände sind voll',
      potFull: 'Der Topf ist voll', inPot: 'Gemüse im Topf ({n}/3)', cooking: 'Die Suppe kocht…', needFire: 'Zum Kochen brauchst du Feuer', soupReady: 'Die Suppe ist fertig!', yum: 'Heiße Suppe! Lecker', pantryEmpty: 'Der Vorrat ist leer',
      draft: 'Ein Luftzug! Dichte ihn ab', fixed: 'Luftzug abgedichtet!', coldOut: 'Zu kalt! Geh wieder rein', fireLow: 'Das Feuer geht fast aus!', gust: 'Ein Windstoß im Kamin!', purr: 'Schnurr…', chop: 'Du hast ein Scheit gehackt!', hungry: 'Du hast Hunger',
      morning: 'Morgen! Du hast die Nacht geschafft', warmAvg: 'Durchschnittliche Wärme der Hütte: {n} %', coldTitle: 'Brrrr! Zu kalt', coldText: 'Opa kam mit einer Decke und heißem Kakao. Versuch diese Nacht nochmal!',
      fire: 'Kamin', pantry: 'Vorrat', stump: 'Hackklotz', cat: 'Katze', spot: 'Luftzug', door: 'Tür',
    },
  };

  function levelCfg(L) {
    return {
      len: 90 + L * 10, burn: 1.0 + L * 0.11, outCold: 2.3 + L * 0.3, leak: 0.55 + L * 0.1,
      draftGap: Math.max(10, 32 - L * 2.8), spots: L >= 3 ? 3 : 2, veg: 4 + Math.floor(L / 3),
      gusts: L >= 5, snow: 60 + L * 25,
    };
  }
  function newState(L, demo) {
    const C = levelCfg(L);
    return {
      L, C, demo: !!demo, t: 0, clock: 0, over: false,
      p: { x: 150, tx: null, goal: null, face: 1, walk: 0, busy: 0, hold: false },
      room: 72, body: 95, food: 80, fuel: 65, logs: 0, veg: 0, pantry: C.veg,
      pot: 0, cook: 0, soup: false, drafts: SPOTS.map(() => ({ open: false, fix: 0, t: 0 })),
      nextDraft: 9, nextGust: 25, chop: 0, door: 0, cat: { purr: 0, cd: 0 },
      snow: [], blow: [], warmSum: 0, warmN: 0, warnT: 0, botT: 0.3, errT: -9,
    };
  }
  const outside = S => S.p.x > WALL;
  const openDrafts = S => S.drafts.filter(d => d.open).length;
  const fireOn = S => S.fuel > 0;

  function say(g, S, key, vars, col) {
    if (S.demo) return;
    if (col === '#ffb3a8') { if (S.t - S.errT < 0.4) return; S.errT = S.t; }
    g.msg(g.t(key, vars), 1300, col);
  }

  // ---------- המקום שהילד עומד בו ----------
  function here(S, x) {
    x = x == null ? S.p.x : x;
    if (Math.abs(x - STUMP_X) < 34) return { k: 'stump' };
    if (x < 176) return { k: 'fire' };
    if (Math.abs(x - PANTRY_X) < 30) return { k: 'pantry' };
    for (let i = 0; i < S.C.spots; i++) if (S.drafts[i].open && Math.abs(x - SPOTS[i].x) < 34) return { k: 'spot', i };
    if (Math.abs(x - CAT_X) < 24) return { k: 'cat' };
    return null;
  }
  function act(g, S) {
    const p = S.p;
    if (S.over || p.busy > 0) return false;
    const h = here(S);
    if (!h) return false;
    if (h.k === 'stump') {
      if (S.logs >= MAXLOG) { say(g, S, 'handsFull', null, '#ffb3a8'); return false; }
      p.busy = 0.28; p.face = 1; S.chop++;
      g.sfx('hit', { p: 1.2 + S.chop * 0.1 }); g.shake(1.5);
      g.burst(STUMP_X + 40, FLOOR - 40, { n: 6, color: ['#d8b080', '#fff'], speed: 3, life: 20 });
      if (S.chop >= CHOPS) { S.chop = 0; S.logs++; g.sfx('break'); g.float(STUMP_X + 40, FLOOR - 165, '+1 ' + g.t('logs'), { color: '#ffd166', size: 18 }); }
      return true;
    }
    if (h.k === 'fire') {
      if (S.logs > 0) {
        S.logs--; S.fuel = Math.min(100, S.fuel + 20); p.busy = 0.3;
        g.sfx('whoosh'); g.burst(FIRE_X, FLOOR - 60, { n: 18, color: ['#ffd166', '#ff8a3a', '#fff2a0'], speed: 3, life: 28, gravity: -0.06 });
        say(g, S, 'addLog', null, '#ffd166');
        return true;
      }
      if (S.veg > 0) {
        if (S.pot >= 3 || S.soup) { say(g, S, 'potFull', null, '#ffb3a8'); return false; }
        S.veg--; S.pot++; p.busy = 0.25; g.sfx('splash', { p: 1.3 });
        say(g, S, 'inPot', { n: S.pot }, '#c9f5b0');
        return true;
      }
      if (S.soup) {
        S.soup = false; const n = S.soupN || 1;
        S.food = Math.min(100, S.food + 20 * n); S.body = Math.min(100, S.body + 9 * n); p.busy = 0.6;
        g.sfx('coin'); g.tone({ f: 520, f2: 780, dur: 0.18, type: 'triangle', vol: 0.12, delay: 0.1 });
        g.burst(p.x, FLOOR - 70, { n: 16, color: ['#ffd166', '#ffb070', '#fff'], speed: 2.5, life: 30, gravity: -0.03 });
        say(g, S, 'yum', null, '#ffd166');
        return true;
      }
      say(g, S, 'noLogs', null, '#ffb3a8'); g.sfx('error');
      return false;
    }
    if (h.k === 'pantry') {
      if (S.pantry <= 0) { say(g, S, 'pantryEmpty', null, '#ffb3a8'); return false; }
      if (S.veg >= MAXVEG) { say(g, S, 'handsFull', null, '#ffb3a8'); return false; }
      S.pantry--; S.veg++; p.busy = 0.25; g.sfx('pop');
      return true;
    }
    if (h.k === 'spot') { fixTick(g, S, h.i, 0.3); p.busy = 0.12; return true; }
    if (h.k === 'cat') {
      if (S.cat.cd > 0) return false;
      S.cat.purr = 2.5; S.cat.cd = 6; S.body = Math.min(100, S.body + 4);
      g.tone({ f: 70, f2: 60, dur: 0.6, type: 'sine', vol: 0.15 }); say(g, S, 'purr', null, '#ffd6f0');
      g.float(CAT_X, FLOOR - 50, '♥', { color: '#ff8ab0', size: 22 });
      return true;
    }
    return false;
  }
  function fixTick(g, S, i, amt) {
    const d = S.drafts[i];
    if (!d.open) return;
    d.fix += amt;
    if (!S.demo && Math.random() < 0.25) g.sfx('tick', { p: 1.5 });
    if (d.fix >= 1) {
      d.open = false; d.fix = 0;
      g.sfx('place'); g.sfx('score');
      g.burst(SPOTS[i].x, SPOTS[i].y, { n: 18, color: ['#c98a4a', '#fff'], speed: 3, life: 26 });
      say(g, S, 'fixed', null, '#8dffa0');
    }
  }
  function goTo(S, x, goal) { if (S.over) return; S.p.tx = U.clamp(x, 34, 770); S.p.goal = goal || null; }

  // ---------- סימולציה ----------
  function sim(g, S) {
    const p = S.p, C = S.C;
    S.t += DT;
    if (S.over) return;
    S.clock += DT;
    // הליכה
    if (p.busy > 0) p.busy -= DT;
    const ax = g.axis ? g.axis() : { x: 0, y: 0 };
    let vx = 0;
    if (ax.x) { vx = ax.x; p.tx = null; p.goal = null; }
    else if (p.tx != null) {
      const dx = p.tx - p.x;
      if (Math.abs(dx) < 4) { p.x = p.tx; p.tx = null; if (p.goal) { const gl = p.goal; p.goal = null; if (gl.k === 'spot') S.autoFix = gl.i; else act(g, S); } }
      else vx = Math.sign(dx);
    }
    if (vx && p.busy <= 0) { p.x = U.clamp(p.x + vx * 3.3, 34, 770); p.face = vx; p.walk += 0.25; S.autoFix = null; }
    // סתימת פרצות: החזקת רווח, או הגעה בהקשה
    const h = here(S);
    const holding = p.hold || S.autoFix != null;
    if (holding && h && h.k === 'spot') fixTick(g, S, h.i, DT / 1.4);
    if (S.autoFix != null && !(h && h.k === 'spot')) S.autoFix = null;
    // דלת
    S.door = Math.max(0, S.door - DT * 2);
    if (Math.abs(p.x - DOOR) < 22) S.door = 1;
    // אש
    if (S.fuel > 0) { S.fuel -= DT * C.burn; if (S.fuel <= 0) { S.fuel = 0; say(g, S, 'fireLow', null, '#ffb3a8'); } }
    if (C.gusts && (S.nextGust -= DT) <= 0) {
      S.nextGust = U.rnd(28, 45);
      if (S.fuel > 0) { S.fuel = Math.max(1, S.fuel - 12); say(g, S, 'gust', null, '#c9d8ff'); if (!S.demo) g.sfx('whoosh', { p: 0.6 }); g.burst(FIRE_X, FLOOR - 70, { n: 14, color: ['#c9d8ff', '#fff'], speed: 3, life: 24 }); }
    }
    // פרצות
    if ((S.nextDraft -= DT) <= 0) {
      S.nextDraft = C.draftGap * U.rnd(0.75, 1.25);
      const free = [];
      for (let i = 0; i < C.spots; i++) if (!S.drafts[i].open) free.push(i);
      if (free.length) { const i = U.pick(free); S.drafts[i].open = true; S.drafts[i].fix = 0; say(g, S, 'draft', null, '#c9e8ff'); if (!S.demo) g.sfx('whoosh'); }
    }
    // חום הבקתה
    const heat = S.fuel > 0 ? 1.9 * Math.min(1, 0.25 + S.fuel / 60) : 0;
    const leak = C.leak + openDrafts(S) * 0.9 + S.door * 2.6;
    S.room = U.clamp(S.room + (heat - leak) * DT, 0, 100);
    // סיר
    if (S.pot > 0 && !S.soup) {
      if (S.pot >= 2 && fireOn(S)) { S.cook += DT; if (S.cook >= COOK) { S.soup = true; S.soupN = S.pot; S.pot = 0; S.cook = 0; say(g, S, 'soupReady', null, '#ffd166'); if (!S.demo) g.sfx('power'); } }
    }
    // הגוף
    S.food = Math.max(0, S.food - DT * 0.42);
    if (outside(S)) S.body -= DT * C.outCold;
    else {
      const target = Math.min(100, S.room + 15 + (p.x < 190 && fireOn(S) ? 25 : 0));
      S.body += (target - S.body) * DT * 0.12;
      if (S.room < 20) S.body -= DT * 0.6;
    }
    if (S.food <= 0) S.body -= DT * 0.8;
    S.body = U.clamp(S.body, 0, 100);
    if (S.cat.purr > 0) S.cat.purr -= DT; if (S.cat.cd > 0) S.cat.cd -= DT;
    S.warmSum += S.room; S.warmN++;
    if (!S.demo) {
      if ((S.warnT -= DT) <= 0) {
        if (outside(S) && S.body < 35) { S.warnT = 4; g.msg(g.t('coldOut'), 1200, '#ffb3a8'); g.sfx('error'); }
        else if (S.food < 12) { S.warnT = 8; g.msg(g.t('hungry'), 1200, '#ffb3a8'); }
      }
      if (S.body <= 0) S.over = 'cold';
      else if (S.clock >= C.len) S.over = 'morning';
    }
    // שלג וזרמי אוויר
    const sn = Math.round(C.snow / 60 * (1 + Math.sin(S.t * 0.4) * 0.3));
    for (let i = 0; i < Math.max(1, sn / 2); i++) S.snow.push({ x: U.rnd(-60, 820), y: -6, v: U.rnd(1.2, 2.6), s: U.rnd(1.5, 3.5), w: U.rnd(0, 6) });
    for (let i = S.snow.length - 1; i >= 0; i--) { const f = S.snow[i]; f.y += f.v; f.x += 1.2 + Math.sin(S.t * 2 + f.w) * 0.6; if (f.y > 600 || (f.x < WALL && f.x > 0 && f.y > 66)) S.snow.splice(i, 1); }
    for (let i = 0; i < C.spots; i++) if (S.drafts[i].open && Math.random() < 0.5) { const s = SPOTS[i]; S.blow.push({ x: s.x, y: s.y + U.rnd(-14, 14), vx: -U.rnd(1.5, 3.2), vy: U.rnd(-0.4, 0.8), life: 1 }); }
    for (let i = S.blow.length - 1; i >= 0; i--) { const b = S.blow[i]; b.x += b.vx; b.y += b.vy; b.life -= DT * 0.9; if (b.life <= 0) S.blow.splice(i, 1); }
  }

  // ---------- בוט: אותן פעולות כמו שחקן ----------
  function botStep(g, S) {
    const p = S.p;
    p.hold = false;
    if ((S.botT -= DT) > 0) return;
    S.botT = 0.15;
    if (S.over || p.busy > 0 || S.autoFix != null) return;
    const h = here(S), out = outside(S);
    const goAct = (x, goal) => { if (Math.abs(p.x - x) < 6) act(g, S); else goTo(S, x, goal || { k: 'act' }); };
    if (out && S.body < 40) { goTo(S, 150); return; }
    if (p.tx != null && !(out && S.logs >= MAXLOG)) return;
    if (S.logs > 0 && (S.fuel < 78 || S.logs >= MAXLOG) && !(out && S.logs < MAXLOG && S.body > 55)) { goAct(150); return; }
    const od = S.drafts.findIndex((d, i) => i < S.C.spots && d.open);
    if (od >= 0 && !out) { if (h && h.k === 'spot' && h.i === od) { p.hold = true; S.botT = 0; return; } goTo(S, SPOTS[od].x, { k: 'spot', i: od }); return; }
    if (S.soup && (S.food < 65 || S.body < 55)) { goAct(150); return; }
    if (S.fuel < 60 && S.logs < MAXLOG && S.body > 60) { goAct(STUMP_X); return; }
    if (S.veg > 0 && !S.soup && S.pot < 3) { goAct(150); return; }
    if (S.pantry > 0 && !S.soup && S.pot + S.veg < 2 + (S.food < 50 ? 1 : 0) && S.food < 75 && S.veg < MAXVEG) { goAct(PANTRY_X); return; }
    if (S.logs < MAXLOG && S.body > 80) { goAct(STUMP_X); return; }
    if (S.logs > 0) { goAct(150); return; }
    if (S.body < 90 && Math.abs(p.x - 150) > 8) goTo(S, 150);
  }

  // ---------- ציור ----------
  function drawSky(ctx, S, t) {
    const k = S.demo ? 0 : Math.max(0, (S.clock - S.C.len * 0.82) / (S.C.len * 0.18));
    const gr = ctx.createLinearGradient(0, 0, 0, 600);
    gr.addColorStop(0, mix('#0c1640', '#6a7fc8', k)); gr.addColorStop(1, mix('#2a3a78', '#f2b8a0', k));
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 28; i++) ctx.fillRect((i * 197) % 800, (i * 53) % 120, 2, 2);
    ctx.fillStyle = '#f4f0d8'; U.circle(ctx, 700, 80 + k * 200, 22); ctx.fill(); ctx.fillStyle = mix('#0c1640', '#6a7fc8', k); U.circle(ctx, 710, 74 + k * 200, 20); ctx.fill();
    // עצי אורן
    [[600, 470, 1], [760, 470, 1.3], [700, 470, 0.8], [30, 470, 0.9]].forEach(([x, y, s]) => pine(ctx, x, y, s));
  }
  function mix(a, b, k) {
    k = U.clamp(k, 0, 1);
    const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16));
    return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(',') + ')';
  }
  function pine(ctx, x, y, s) {
    ctx.fillStyle = '#5a3a2a'; ctx.fillRect(x - 6 * s, y - 20 * s, 12 * s, 20 * s);
    for (let i = 0; i < 3; i++) {
      const yy = y - 20 * s - i * 34 * s, w = (52 - i * 12) * s;
      ctx.fillStyle = '#1f5a4a'; ctx.beginPath(); ctx.moveTo(x - w, yy); ctx.lineTo(x, yy - 52 * s); ctx.lineTo(x + w, yy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#eef6ff'; ctx.beginPath(); ctx.moveTo(x - w * 0.55, yy - 22 * s); ctx.lineTo(x, yy - 52 * s); ctx.lineTo(x + w * 0.55, yy - 22 * s); ctx.quadraticCurveTo(x, yy - 30 * s, x - w * 0.55, yy - 22 * s); ctx.fill();
    }
  }
  function drawCabin(g, ctx, S, t) {
    const warm = S.room / 100;
    // קירות פנימיים
    ctx.fillStyle = mix('#3a4a6a', '#8a5a3a', warm); ctx.fillRect(0, 120, WALL, FLOOR - 120);
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2;
    for (let y = 140; y < FLOOR; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WALL, y); ctx.stroke(); }
    // אור חם מהאש
    if (S.fuel > 0) { const k = Math.min(1, S.fuel / 60); const fg = ctx.createRadialGradient(FIRE_X, FLOOR - 60, 10, FIRE_X, FLOOR - 60, 360); fg.addColorStop(0, 'rgba(255,170,80,' + (0.45 * k + Math.sin(t * 9) * 0.03) + ')'); fg.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = fg; ctx.fillRect(0, 120, WALL, FLOOR - 120); }
    // גג
    ctx.fillStyle = '#5a2a20'; ctx.beginPath(); ctx.moveTo(-20, 132); ctx.lineTo(WALL / 2, 30); ctx.lineTo(WALL + 30, 132); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f8ff'; ctx.beginPath(); ctx.moveTo(-20, 122); ctx.lineTo(WALL / 2, 22); ctx.lineTo(WALL + 30, 122); ctx.lineTo(WALL + 30, 112); ctx.quadraticCurveTo(WALL / 2, 40, -20, 112); ctx.closePath(); ctx.fill();
    // ארובה
    ctx.fillStyle = '#7a7a86'; ctx.fillRect(70, 40, 56, 80); ctx.fillStyle = '#f4f8ff'; U.rr(ctx, 64, 34, 68, 12, 6); ctx.fill();
    if (S.fuel > 0) for (let i = 0; i < 4; i++) { const ph = (t * 0.5 + i * 0.25) % 1; ctx.fillStyle = 'rgba(220,220,235,' + (0.5 - ph * 0.5) + ')'; U.circle(ctx, 98 + ph * 40 + Math.sin(t + i) * 6, 28 - ph * 40, 8 + ph * 12); ctx.fill(); }
    // רצפה
    ctx.fillStyle = '#6a4228'; ctx.fillRect(0, FLOOR, WALL, 14); ctx.fillStyle = '#4a2a1a'; ctx.fillRect(0, FLOOR + 14, WALL, 86);
    // קיר חיצוני + דלת
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(WALL - 10, 120, 14, FLOOR - 120);
    const dOpen = S.door;
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(WALL - 10, FLOOR - 120, 14, 120);
    ctx.save(); ctx.translate(WALL - 10, FLOOR - 120); ctx.scale(1 - dOpen * 0.75, 1);
    ctx.fillStyle = '#8a5a32'; ctx.fillRect(0, 0, 14 + 30 * (1 - dOpen), 120); ctx.restore();
    if (dOpen > 0) { ctx.fillStyle = 'rgba(200,225,255,' + 0.3 * dOpen + ')'; ctx.fillRect(WALL - 120, FLOOR - 120, 110, 120); }
    // חלונות
    for (let i = 0; i < 2; i++) drawWindow(ctx, S, SPOTS[i], S.drafts[i], t);
    if (S.C.spots > 2) { const d = S.drafts[2], s = SPOTS[2]; if (d.open) { ctx.strokeStyle = '#1a1010'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(s.x - 18, s.y - 8); ctx.lineTo(s.x - 4, s.y + 2); ctx.lineTo(s.x + 6, s.y - 6); ctx.lineTo(s.x + 18, s.y + 6); ctx.stroke(); fixBar(ctx, s, d); } else { ctx.fillStyle = '#b07a42'; ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(-0.08); U.rr(ctx, -24, -9, 48, 18, 3); ctx.fill(); ctx.fillStyle = '#555'; U.circle(ctx, -18, 0, 2); ctx.fill(); U.circle(ctx, 18, 0, 2); ctx.fill(); ctx.restore(); } }
    // אח
    ctx.fillStyle = '#8a8a96'; ctx.fillRect(30, FLOOR - 150, 156, 150);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; for (let y = FLOOR - 150; y < FLOOR; y += 18) for (let x = 30 + ((y / 18) % 2) * 13; x < 180; x += 26) ctx.fillRect(x, y, 24, 2);
    ctx.fillStyle = '#6a4228'; ctx.fillRect(22, FLOOR - 160, 172, 14);
    ctx.fillStyle = '#1a1010'; ctx.beginPath(); ctx.moveTo(56, FLOOR); ctx.lineTo(56, FLOOR - 80); ctx.quadraticCurveTo(FIRE_X, FLOOR - 120, 160, FLOOR - 80); ctx.lineTo(160, FLOOR); ctx.fill();
    ctx.fillStyle = '#6a3a1a'; ctx.save(); ctx.translate(FIRE_X, FLOOR - 10); ctx.rotate(0.2); ctx.fillRect(-36, -6, 72, 12); ctx.rotate(-0.4); ctx.fillRect(-36, -6, 72, 12); ctx.restore();
    if (S.fuel > 0) {
      const k = Math.min(1.25, 0.4 + S.fuel / 60);
      for (let i = 0; i < 4; i++) { const fh = (44 + Math.sin(t * 9 + i * 1.7) * 9) * k; const fx = FIRE_X - 26 + i * 17; ctx.fillStyle = ['#ff6a2a', '#ff9a3a', '#ffc04a', '#ffe27a'][i]; ctx.beginPath(); ctx.moveTo(fx - 12, FLOOR - 10); ctx.quadraticCurveTo(fx - 8, FLOOR - 10 - fh * 0.7, fx + Math.sin(t * 7 + i) * 5, FLOOR - 10 - fh); ctx.quadraticCurveTo(fx + 10, FLOOR - 10 - fh * 0.5, fx + 12, FLOOR - 10); ctx.fill(); }
    } else { ctx.fillStyle = '#ff6a3a'; for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.4 + Math.sin(t * 3 + i) * 0.3; U.circle(ctx, FIRE_X - 20 + i * 13, FLOOR - 14, 3); ctx.fill(); } ctx.globalAlpha = 1; }
    // סיר
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(FIRE_X, FLOOR - 112); ctx.lineTo(FIRE_X, FLOOR - 86); ctx.stroke();
    ctx.fillStyle = '#2a2a30'; ctx.beginPath(); ctx.arc(FIRE_X, FLOOR - 74, 20, 0, Math.PI); ctx.lineTo(FIRE_X - 20, FLOOR - 84); ctx.lineTo(FIRE_X + 20, FLOOR - 84); ctx.fill();
    if (S.pot > 0 || S.soup) { ctx.fillStyle = S.soup ? '#e8a040' : '#c9a060'; ctx.beginPath(); ctx.ellipse(FIRE_X, FLOOR - 84, 18, 4, 0, 0, 6.3); ctx.fill(); }
    if ((S.cook > 0 || S.soup)) for (let i = 0; i < 3; i++) { const ph = (t * 0.8 + i / 3) % 1; ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 - ph * 0.6) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(FIRE_X - 8 + i * 8, FLOOR - 90 - ph * 30); ctx.quadraticCurveTo(FIRE_X - 2 + i * 8, FLOOR - 100 - ph * 30, FIRE_X - 8 + i * 8, FLOOR - 110 - ph * 30); ctx.stroke(); }
    if (S.cook > 0 && !S.soup) { ctx.fillStyle = 'rgba(0,0,0,.5)'; U.rr(ctx, FIRE_X - 24, FLOOR - 140, 48, 8, 4); ctx.fill(); ctx.fillStyle = '#ffd166'; U.rr(ctx, FIRE_X - 24, FLOOR - 140, 48 * S.cook / COOK, 8, 4); ctx.fill(); }
    if (S.soup) { ctx.fillStyle = '#ffd166'; U.circle(ctx, FIRE_X + 30, FLOOR - 128, 11 + Math.sin(t * 6) * 1.5); ctx.fill(); g.text(ctx, '!', FIRE_X + 30, FLOOR - 128, { size: 16, color: '#3a1a00' }); }
    // ערמת עצים ליד האח
    ctx.fillStyle = '#7a4a26'; for (let i = 0; i < Math.min(6, Math.ceil(S.fuel / 20)); i++) { U.rr(ctx, 4 + (i % 2) * 2, FLOOR - 12 - i * 10, 22, 9, 4); ctx.fill(); }
    // מזווה
    ctx.fillStyle = '#6a4228'; ctx.fillRect(PANTRY_X - 40, FLOOR - 170, 80, 8); ctx.fillRect(PANTRY_X - 40, FLOOR - 120, 80, 8);
    for (let i = 0; i < S.C.veg; i++) { const has = i < S.pantry, row = i < 3 ? 0 : 1, col = i % 3; if (!has) continue; vegIcon(ctx, PANTRY_X - 24 + col * 24, FLOOR - 180 + row * 50, i); }
    // שטיח, מיטה וחתול
    ctx.fillStyle = '#b8443a'; ctx.beginPath(); ctx.ellipse(CAT_X + 10, FLOOR + 2, 52, 9, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#e8c44a'; ctx.beginPath(); ctx.ellipse(CAT_X + 10, FLOOR + 2, 36, 5, 0, 0, 6.3); ctx.fill();
    drawCat(ctx, S, CAT_X, FLOOR - 4, t);
    ctx.fillStyle = '#6a4228'; ctx.fillRect(338, FLOOR - 46, 120, 46); ctx.fillRect(338, FLOOR - 76, 10, 76);
    ctx.fillStyle = '#4a7ac8'; U.rr(ctx, 348, FLOOR - 56, 110, 18, 6); ctx.fill(); ctx.fillStyle = '#f4f4f4'; U.rr(ctx, 350, FLOOR - 64, 30, 14, 6); ctx.fill();
    // כפור על הקירות כשקר
    if (S.room < 40) { ctx.fillStyle = 'rgba(210,235,255,' + (40 - S.room) / 80 + ')'; ctx.fillRect(0, 120, WALL - 10, 16); ctx.fillRect(0, 120, 10, FLOOR - 120); }
  }
  function drawWindow(ctx, S, s, d, t) {
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(s.x - 40, s.y - 40, 80, 80);
    ctx.fillStyle = '#1a2a5a'; ctx.fillRect(s.x - 34, s.y - 34, 68, 68);
    ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 6; i++) U.circle(ctx, s.x - 30 + ((i * 23 + t * 30) % 60), s.y - 30 + ((i * 17 + t * 50) % 60), 1.8), ctx.fill();
    if (d.open) {
      ctx.save(); ctx.translate(s.x + 34, s.y - 34); ctx.rotate(-0.5 + Math.sin(t * 8) * 0.12); ctx.fillStyle = '#8a5a32'; ctx.fillRect(-34, 0, 34, 68); ctx.restore();
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(s.x - 3, s.y - 34, 6, 68);
      fixBar(ctx, s, d);
    } else {
      ctx.fillStyle = 'rgba(160,200,255,.18)'; ctx.fillRect(s.x - 34, s.y - 34, 68, 68);
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(s.x - 3, s.y - 34, 6, 68); ctx.fillRect(s.x - 34, s.y - 3, 68, 6);
      ctx.fillStyle = '#f4f8ff'; U.rr(ctx, s.x - 42, s.y + 36, 84, 8, 4); ctx.fill();
    }
  }
  function fixBar(ctx, s, d) {
    ctx.fillStyle = 'rgba(0,0,0,.5)'; U.rr(ctx, s.x - 30, s.y + 48, 60, 9, 4); ctx.fill();
    ctx.fillStyle = '#8dffa0'; U.rr(ctx, s.x - 30, s.y + 48, Math.max(6, 60 * d.fix), 9, 4); ctx.fill();
  }
  function vegIcon(ctx, x, y, i) {
    if (i % 3 === 0) { ctx.fillStyle = '#ff8a2a'; ctx.beginPath(); ctx.moveTo(x - 6, y - 8); ctx.lineTo(x + 6, y - 8); ctx.lineTo(x, y + 10); ctx.fill(); ctx.fillStyle = '#4fc35a'; ctx.fillRect(x - 3, y - 14, 6, 6); }
    else if (i % 3 === 1) { ctx.fillStyle = '#c99a5a'; ctx.beginPath(); ctx.ellipse(x, y, 9, 7, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.25)'; U.circle(ctx, x - 3, y - 1, 1.3); ctx.fill(); }
    else { ctx.fillStyle = '#b8406a'; U.circle(ctx, x, y + 1, 8); ctx.fill(); ctx.fillStyle = '#4fc35a'; ctx.fillRect(x - 1, y - 12, 3, 6); }
  }
  function drawCat(ctx, S, x, y, t) {
    const cold = S.room < 35, purr = S.cat.purr > 0;
    const shiver = cold ? Math.sin(t * 40) * 1.2 : 0;
    ctx.save(); ctx.translate(x + shiver, y);
    ctx.fillStyle = '#f0a04a';
    ctx.beginPath(); ctx.ellipse(0, -10, 22, 13, 0, 0, 6.3); ctx.fill();
    U.circle(ctx, 18, -18, 10); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, -25); ctx.lineTo(14, -34); ctx.lineTo(19, -27); ctx.fill(); ctx.beginPath(); ctx.moveTo(20, -27); ctx.lineTo(25, -34); ctx.lineTo(26, -24); ctx.fill();
    ctx.strokeStyle = '#f0a04a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-20, -6); ctx.quadraticCurveTo(-34, -2 + Math.sin(t * 2) * 3, -26, -18); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.strokeStyle = '#c0702a'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-8 + i * 8, -22); ctx.lineTo(-6 + i * 8, -14); ctx.stroke(); }
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.5;
    if (cold) { U.circle(ctx, 15, -19, 2); ctx.stroke(); U.circle(ctx, 22, -19, 2); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(15, -19, 2.4, 0.2, Math.PI - 0.2); ctx.stroke(); ctx.beginPath(); ctx.arc(22, -19, 2.4, 0.2, Math.PI - 0.2); ctx.stroke(); }
    ctx.fillStyle = '#ff8ab0'; U.circle(ctx, 19, -15, 1.6); ctx.fill();
    if (purr) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 2; i++) U.circle(ctx, 30 + i * 6, -30 - i * 6 - Math.sin(t * 6) * 2, 2), ctx.fill(); }
    ctx.restore();
  }
  function drawOutside(ctx, S, t) {
    ctx.fillStyle = '#e8f0ff'; ctx.beginPath(); ctx.moveTo(WALL, FLOOR + 4); for (let x = WALL; x <= 800; x += 20) ctx.lineTo(x, FLOOR + 2 + Math.sin(x * 0.05) * 4); ctx.lineTo(800, 600); ctx.lineTo(WALL, 600); ctx.fill();
    ctx.fillStyle = '#c9d8f0'; ctx.fillRect(WALL, FLOOR + 30, 244, 70);
    // גדם וגרזן
    const SX = STUMP_X + 40;
    ctx.fillStyle = '#7a4a26'; ctx.fillRect(SX - 26, FLOOR - 30, 52, 34); ctx.fillStyle = '#c99a6a'; ctx.beginPath(); ctx.ellipse(SX, FLOOR - 30, 26, 8, 0, 0, 6.3); ctx.fill();
    ctx.strokeStyle = '#a07a4a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(SX, FLOOR - 30, 14, 4, 0, 0, 6.3); ctx.stroke();
    ctx.fillStyle = '#f4f8ff'; U.rr(ctx, SX - 28, FLOOR - 40, 22, 8, 4); ctx.fill();
    for (let i = 0; i < S.chop; i++) { ctx.fillStyle = '#d8b080'; ctx.fillRect(SX - 12 + i * 10, FLOOR - 46, 6, 14); }
  }
  function drawKid(ctx, S, x, y, t, face, walk) {
    const p = S.p, out = x > WALL;
    const shiver = (S.body < 35) ? Math.sin(t * 40) * 1.4 : 0;
    ctx.save(); ctx.translate(x + shiver, y);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 16, 4, 0, 0, 6.3); ctx.fill();
    const sw = Math.sin(walk) * 5;
    ctx.fillStyle = '#3a4a7a'; ctx.fillRect(-8, -26, 6, 26 + sw * 0.3); ctx.fillRect(2, -26, 6, 26 - sw * 0.3);
    ctx.fillStyle = '#4a2a1a'; U.rr(ctx, -10, -4, 10, 6, 3); ctx.fill(); U.rr(ctx, 1, -4, 10, 6, 3); ctx.fill();
    ctx.fillStyle = out ? '#2f8a6a' : '#d8443a'; U.rr(ctx, -13, -58, 26, 34, 9); ctx.fill();
    ctx.fillStyle = '#f4f4f4'; ctx.fillRect(-13, -32, 26, 4);
    ctx.fillStyle = '#ffcf9a'; U.circle(ctx, 0, -70, 13); ctx.fill();
    ctx.fillStyle = '#3a6ac8'; ctx.beginPath(); ctx.arc(0, -74, 13.5, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#fff'; U.circle(ctx, 0, -89, 5); ctx.fill(); ctx.fillStyle = '#f4f4f4'; ctx.fillRect(-14, -76, 28, 5);
    ctx.fillStyle = '#222'; U.circle(ctx, face * 4 - 2, -68, 1.7); ctx.fill(); U.circle(ctx, face * 4 + 5, -68, 1.7); ctx.fill();
    ctx.fillStyle = S.body < 35 ? '#7ab8ff' : '#ff9a8a'; U.circle(ctx, face * 9, -63, 3); ctx.fill();
    // ידיים ומה שבידיים
    ctx.fillStyle = out ? '#2f8a6a' : '#d8443a';
    if (p.busy > 0 && out) { ctx.save(); ctx.translate(face * 10, -50); ctx.rotate(face * (-1.4 + Math.sin(p.busy * 22) * 1.2)); ctx.fillStyle = '#7a4a26'; ctx.fillRect(-2, -26, 4, 28); ctx.fillStyle = '#b0b8c2'; ctx.beginPath(); ctx.moveTo(-2, -26); ctx.lineTo(face * 12, -30); ctx.lineTo(face * 12, -18); ctx.lineTo(-2, -20); ctx.fill(); ctx.restore(); }
    for (let i = 0; i < S.logs; i++) { ctx.fillStyle = '#8a5a2a'; U.rr(ctx, -16, -46 - i * 9, 32, 8, 4); ctx.fill(); ctx.fillStyle = '#d8b080'; U.circle(ctx, 14, -42 - i * 9, 3.5); ctx.fill(); }
    for (let i = 0; i < S.veg; i++) vegIcon(ctx, -6 + i * 12, -44 - S.logs * 9, i);
    ctx.restore();
  }
  function drawSnow(ctx, S) {
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (const f of S.snow) { ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, 6.3); ctx.fill(); }
    for (const b of S.blow) { ctx.globalAlpha = b.life * 0.8; ctx.beginPath(); ctx.arc(b.x, b.y, 2, 0, 6.3); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function bar(g, ctx, x, y, w, label, v, col, icon) {
    ctx.fillStyle = 'rgba(10,14,40,.78)'; U.rr(ctx, x, y, w, 26, 13); ctx.fill();
    g.text(ctx, label, x + 40, y + 13, { size: 12, color: col, maxW: 66 });
    ctx.fillStyle = 'rgba(255,255,255,.14)'; U.rr(ctx, x + 78, y + 8, w - 90, 10, 5); ctx.fill();
    ctx.fillStyle = v < 25 && Math.sin(Date.now() / 90) > 0 ? '#ff5a5a' : col; U.rr(ctx, x + 78, y + 8, Math.max(6, (w - 90) * v / 100), 10, 5); ctx.fill();
  }
  function drawHud(g, ctx, S, t) {
    bar(g, ctx, 10, 8, 230, g.t('room'), S.room, '#ffb070');
    bar(g, ctx, 10, 38, 230, g.t('body'), S.body, '#ff7a8a');
    bar(g, ctx, 10, 68, 230, g.t('food'), S.food, '#8dd86a');
    // שעון: 20:00 עד 06:00
    const k = U.clamp(S.clock / S.C.len, 0, 1), mins = Math.floor(k * 600), hh = (20 + Math.floor(mins / 60)) % 24, mm = mins % 60;
    ctx.fillStyle = 'rgba(10,14,40,.78)'; U.rr(ctx, 640, 8, 150, 44, 14); ctx.fill();
    g.text(ctx, (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm, 715, 24, { size: 20, color: '#fff' });
    ctx.fillStyle = 'rgba(255,255,255,.15)'; U.rr(ctx, 652, 40, 126, 6, 3); ctx.fill();
    ctx.fillStyle = '#ffd166'; U.rr(ctx, 652, 40, Math.max(4, 126 * k), 6, 3); ctx.fill();
    // רמז במקום
    const h = here(S);
    if (h && !S.over) {
      const x = h.k === 'stump' ? STUMP_X : h.k === 'fire' ? FIRE_X : h.k === 'pantry' ? PANTRY_X : h.k === 'cat' ? CAT_X : SPOTS[h.i].x;
      const y = h.k === 'spot' ? SPOTS[h.i].y - 62 : h.k === 'pantry' ? FLOOR - 214 : h.k === 'fire' ? FLOOR - 186 : FLOOR - 120;
      const lbl = g.t(h.k) + (g.touch ? '' : ' — ␣');
      ctx.fillStyle = 'rgba(0,0,0,.55)'; U.rr(ctx, x - 80, y - 13, 160, 26, 10); ctx.fill();
      g.text(ctx, lbl, x, y, { size: 13, color: '#ffd166', maxW: 150 });
    }
  }
  function drawScene(g, ctx, S, t, ui) {
    drawSky(ctx, S, t);
    drawOutside(ctx, S, t);
    drawCabin(g, ctx, S, t);
    drawKid(ctx, S, S.p.x, FLOOR + 6, t, S.p.face, S.p.walk);
    drawSnow(ctx, S);
    if (outside(S) && !S.demo) { const k = 1 - S.body / 100; ctx.fillStyle = 'rgba(160,200,255,' + k * 0.35 + ')'; ctx.fillRect(0, 0, 800, 600); }
    if (ui) drawHud(g, ctx, S, t);
  }

  GK.register('snow-cabin', {
    w: 800, h: 600, bg: '#0c1640', accent: '#ffb070',
    levels: NLV,
    text: TXT,

    init(g) {
      const S = g.s = newState(g.demo ? 4 : g.level, g.demo);
      if (g.demo) { S.drafts[1].open = true; S.drafts[1].fix = 0.4; S.p.x = 300; S.pot = 2; S.cook = 4; S.fuel = 80; S.room = 80; }
      else g.after(0.4, () => g.msg(g.t('nightN', { n: g.level }) + ' — ' + g.t('keepFire'), 2400, '#ffd166'));
    },
    idle(g) {
      const S = g.s; if (!S) return;
      S.t += DT; S.p.walk += 0.1;
      for (let i = 0; i < 2; i++) S.snow.push({ x: U.rnd(-60, 820), y: -6, v: U.rnd(1.2, 2.6), s: U.rnd(1.5, 3.5), w: U.rnd(0, 6) });
      for (let i = S.snow.length - 1; i >= 0; i--) { const f = S.snow[i]; f.y += f.v; f.x += 1.2; if (f.y > 600 || (f.x < WALL && f.y > 66)) S.snow.splice(i, 1); }
    },

    step(g) {
      const S = g.s;
      if (S.ended) return;
      S.p.hold = g.key('Space') || g.key('Enter') || g.key('ArrowUp') || g.key('KeyW') || S.p.hold && GK.bot;
      if (g.hit('Space') || g.hit('Enter') || g.hit('ArrowUp') || g.hit('KeyW')) act(g, S);
      sim(g, S);
      g.hud([[g.t('night'), S.L + '/' + NLV, '#ffb070'], [g.t('logs'), String(S.logs), '#d8b080'], [g.t('veg'), S.pantry + '', '#8dd86a']]);
      if (S.over === 'morning') {
        S.ended = true;
        const avg = Math.round(S.warmSum / Math.max(1, S.warmN)), stars = avg >= 60 ? 3 : avg >= 42 ? 2 : 1;
        g.sfx('win'); g.burst(400, 200, { n: 70, color: ['#ffd166', '#ffb070', '#fff', '#8dd8ff'], speed: 6, life: 60 });
        g.msg(g.t('morning'), 1600, '#ffd166');
        g.after(1.2, () => g.completeLevel(stars, { title: g.t('morning'), text: g.t('warmAvg', { n: avg }), score: avg * 10 + S.L * 100 }));
      } else if (S.over === 'cold') {
        S.ended = true;
        g.end({ result: 'lose', score: null, title: g.t('coldTitle'), text: g.t('coldText') });
      }
    },

    bot(g) { botStep(g, g.s); },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'up') { S.p.hold = false; return; }
      if (type !== 'down' || S.over) return;
      let goal = null, x = p.x;
      for (let i = 0; i < S.C.spots; i++) { const s = SPOTS[i]; if (S.drafts[i].open && Math.abs(p.x - s.x) < 44 && Math.abs(p.y - s.y) < 50) { goal = { k: 'spot', i }; x = s.x; } }
      if (!goal) {
        if (p.x < 190 && p.y > FLOOR - 170 && p.y < FLOOR + 20) { goal = { k: 'act' }; x = 150; }
        else if (Math.abs(p.x - PANTRY_X) < 46 && p.y > FLOOR - 200 && p.y < FLOOR - 100) { goal = { k: 'act' }; x = PANTRY_X; }
        else if (Math.abs(p.x - STUMP_X - 20) < 56 && p.y > FLOOR - 80 && p.y < FLOOR + 30) { goal = { k: 'act' }; x = STUMP_X; }
        else if (Math.abs(p.x - CAT_X) < 36 && p.y > FLOOR - 50 && p.y < FLOOR + 20) { goal = { k: 'act' }; x = CAT_X; }
      }
      if (goal && Math.abs(S.p.x - x) < 6) { if (goal.k === 'spot') S.autoFix = goal.i; else act(g, S); return; }
      goTo(S, x, goal);
    },

    draw(g, ctx) { const S = g.s; drawScene(g, ctx, S, S.t, !S.demo); },

    cover(ctx, w, h, k) {
      const S = newState(4, true);
      S.drafts[0].open = true; S.drafts[0].fix = 0.5; S.p.x = 236; S.p.face = 1; S.fuel = 90; S.room = 85; S.soup = true; S.logs = 2;
      for (let i = 0; i < 160; i++) S.snow.push({ x: U.rnd(0, 800), y: U.rnd(0, 600), v: 2, s: U.rnd(1.5, 3.5), w: 0 });
      S.snow = S.snow.filter(f => !(f.x < WALL && f.y > 66));
      for (let i = 0; i < 40; i++) S.blow.push({ x: 236 - U.rnd(0, 140), y: 250 + U.rnd(-20, 30), life: U.rnd(0.2, 1) });
      ctx.save(); ctx.scale(w / 800, h / 540); ctx.translate(0, -50);
      drawScene({ t: k.t, text: k.text, touch: true }, ctx, S, 1.5, false);
      ctx.restore();
    },
  });
})();
