// ============================================================
//  ששש! הספרייה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  את/ה הספרנ/ית. הילדים ליד השולחנות מתחילים לפטפט ואחר כך לצחוק בקול, ספרים
//  נופלים מהמדפים, הטלפון מצלצל, סבא נוחר, החלון נפתח, והתוכי בורח מהכלוב!
//  לוחצים על מה שרועש: הספרנ/ית הולכ/ת לשם ומשתיק/ה, מרים/ה ספרים ומחזיר/ה
//  למדף בצבע הנכון, ותופס/ת את התוכי ברשת. אם מד הרעש מתמלא — הספרנית הראשית
//  כועסת. 12 שלבים, כל שלב עד שהספרייה נסגרת, וכוכבים לפי כמה שקט היה.
// ============================================================
(function () {
  'use strict';
  const DT = 1 / 60;
  const LEVELS = 12;
  const SHELF_COL = ['#e05252', '#3f7fd8', '#3bb26b'];
  const SHELVES = [{ x: 28, w: 190, c: 0 }, { x: 236, w: 190, c: 1 }, { x: 582, w: 190, c: 2 }];
  const WINDOW = { x: 446, y: 46, w: 116, h: 92 };
  const TABLES = [{ x: 250, y: 290 }, { x: 550, y: 290 }, { x: 250, y: 455 }, { x: 550, y: 455 }];
  const TW = 170, TH = 54;
  const DESK = { x: 24, y: 506, w: 150, h: 70 };
  const CHAIR = { x: 704, y: 470, w: 76, h: 86 };
  const CAGE = { x: 735, y: 245 };
  const LIB_R = 16, REACH = 64;
  const KIDLOOKS = [
    { skin: '#ffdbc4', hair: '#5a3825', shirt: '#ff8a3d' }, { skin: '#c68642', hair: '#1b1b1b', shirt: '#7a5cff' },
    { skin: '#f1c27d', hair: '#e6c27a', shirt: '#2fbf8f' }, { skin: '#8d5524', hair: '#2b1b10', shirt: '#ff5d8f' },
    { skin: '#ffe0bd', hair: '#b5541c', shirt: '#3fa0ff' }, { skin: '#e0ac69', hair: '#3b2a1a', shirt: '#ffd23f' },
    { skin: '#ffdbc4', hair: '#1b1b1b', shirt: '#56c271' }, { skin: '#c68642', hair: '#7a4a1e', shirt: '#e85d75' },
  ];
  const rectHit = (p, r, pad) => p.x >= r.x - (pad || 0) && p.x <= r.x + r.w + (pad || 0) && p.y >= r.y - (pad || 0) && p.y <= r.y + r.h + (pad || 0);
  const dist = (a, b, c, d) => Math.hypot(c - a, d - b);
  const tableRect = t => ({ x: t.x - TW / 2, y: t.y - TH / 2, w: TW, h: TH });

  const TXT = {
    he: { title: 'ששש! הספרייה', help: ['לחץ על מה שרועש — הספרנית תלך לשם ותשתיק', 'ילדים מפטפטים? ששש! טלפון מצלצל? לענות! סבא נוחר? להעיר בעדינות', 'ספר על הרצפה: לחץ עליו ואחר כך על המדף בצבע שלו', 'התוכי ברח? לחץ עליו כדי לרדוף אחריו עם הרשת', 'אל תתן למד הרעש להתמלא עד שהספרייה נסגרת! (גם חצים + רווח)'], helpTouch: ['הקש על מה שרועש — הספרנית תלך לשם ותשתיק', 'ילדים מפטפטים? ששש! טלפון מצלצל? לענות! סבא נוחר? להעיר בעדינות', 'ספר על הרצפה: הקש עליו ואחר כך על המדף בצבע שלו', 'התוכי ברח? הקש עליו כדי לרדוף אחריו עם הרשת', 'אל תתן למד הרעש להתמלא עד שהספרייה נסגרת!'], shh: 'ששש!', noise: 'רעש', caught: 'נתפסת!', tooLoud: 'רועש מדי בספרייה!', closing: 'הספרייה נסגרת — כל הכבוד!', full: 'הידיים מלאות!', hello: 'הלו? ספרייה!', parrot: 'התוכי ברח!', window: 'סגרתי את החלון', wake: 'סבא, ששש…', put: 'חזר למדף!', peak: 'הרעש הכי גבוה: {n}%', open: 'הספרייה פתוחה!' },
    en: { title: 'Shhh! The Library', help: ['Click whatever is noisy — the librarian walks there and hushes it', 'Kids chatting? Shhh! Phone ringing? Answer! Grandpa snoring? Wake him gently', 'Book on the floor: click it, then click the shelf of its colour', 'Parrot escaped? Click it to chase it with the net', "Don't let the noise meter fill before closing time! (arrows + Space work too)"], helpTouch: ['Tap whatever is noisy — the librarian walks there and hushes it', 'Kids chatting? Shhh! Phone ringing? Answer! Grandpa snoring? Wake him gently', 'Book on the floor: tap it, then tap the shelf of its colour', 'Parrot escaped? Tap it to chase it with the net', "Don't let the noise meter fill before closing time!"], shh: 'Shhh!', noise: 'Noise', caught: 'Got you!', tooLoud: 'Too noisy in the library!', closing: 'Closing time — well done!', full: 'Hands full!', hello: 'Hello? Library!', parrot: 'The parrot escaped!', window: 'Window closed', wake: 'Grandpa, shhh…', put: 'Back on the shelf!', peak: 'Loudest moment: {n}%', open: 'The library is open!' },
    ar: { title: 'هسس! المكتبة', help: ['انقر على كل ما يُحدث ضجة — يمشي أمين المكتبة إليه ويُسكته', 'أطفال يثرثرون؟ هسس! هاتف يرن؟ أجب! الجد يشخر؟ أيقظه بلطف', 'كتاب على الأرض: انقر عليه ثم على الرف الذي بلونه', 'هرب الببغاء؟ انقر عليه لتلاحقه بالشبكة', 'لا تدع مقياس الضجة يمتلئ قبل الإغلاق! (الأسهم والمسافة تعمل أيضاً)'], helpTouch: ['المس كل ما يُحدث ضجة — يمشي أمين المكتبة إليه ويُسكته', 'أطفال يثرثرون؟ هسس! هاتف يرن؟ أجب! الجد يشخر؟ أيقظه بلطف', 'كتاب على الأرض: المسه ثم المس الرف الذي بلونه', 'هرب الببغاء؟ المسه لتلاحقه بالشبكة', 'لا تدع مقياس الضجة يمتلئ قبل الإغلاق!'], shh: 'هسس!', noise: 'الضجة', caught: 'أمسكتك!', tooLoud: 'ضجة كبيرة في المكتبة!', closing: 'وقت الإغلاق — أحسنت!', full: 'يداي ممتلئتان!', hello: 'ألو؟ المكتبة!', parrot: 'هرب الببغاء!', window: 'أغلقت النافذة', wake: 'يا جدي، هسس…', put: 'عاد إلى الرف!', peak: 'أعلى ضجة: {n}%', open: 'المكتبة مفتوحة!' },
    es: { title: '¡Shhh! La Biblioteca', help: ['Haz clic en lo que haga ruido: el bibliotecario va allí y lo calla', '¿Niños charlando? ¡Shhh! ¿Suena el teléfono? ¡Contesta! ¿El abuelo ronca? Despiértalo con cuidado', 'Libro en el suelo: haz clic en él y luego en la estantería de su color', '¿Se escapó el loro? Haz clic en él para perseguirlo con la red', '¡Que el medidor de ruido no se llene antes del cierre! (también flechas + Espacio)'], helpTouch: ['Toca lo que haga ruido: el bibliotecario va allí y lo calla', '¿Niños charlando? ¡Shhh! ¿Suena el teléfono? ¡Contesta! ¿El abuelo ronca? Despiértalo con cuidado', 'Libro en el suelo: tócalo y luego toca la estantería de su color', '¿Se escapó el loro? Tócalo para perseguirlo con la red', '¡Que el medidor de ruido no se llene antes del cierre!'], shh: '¡Shhh!', noise: 'Ruido', caught: '¡Te atrapé!', tooLoud: '¡Demasiado ruido en la biblioteca!', closing: 'Hora de cerrar: ¡bien hecho!', full: '¡Manos llenas!', hello: '¿Hola? ¡Biblioteca!', parrot: '¡Se escapó el loro!', window: 'Ventana cerrada', wake: 'Abuelo, shhh…', put: '¡De vuelta en su sitio!', peak: 'Momento más ruidoso: {n}%', open: '¡La biblioteca está abierta!' },
    fr: { title: 'Chut ! La Bibliothèque', help: ['Clique sur ce qui fait du bruit : le bibliothécaire y va et fait chut', 'Des enfants bavardent ? Chut ! Le téléphone sonne ? Réponds ! Papi ronfle ? Réveille-le doucement', 'Un livre par terre : clique dessus puis sur l’étagère de sa couleur', 'Le perroquet s’est échappé ? Clique dessus pour le poursuivre avec le filet', 'Le bruit ne doit pas remplir la jauge avant la fermeture ! (flèches + Espace aussi)'], helpTouch: ['Touche ce qui fait du bruit : le bibliothécaire y va et fait chut', 'Des enfants bavardent ? Chut ! Le téléphone sonne ? Réponds ! Papi ronfle ? Réveille-le doucement', 'Un livre par terre : touche-le puis l’étagère de sa couleur', 'Le perroquet s’est échappé ? Touche-le pour le poursuivre avec le filet', 'Le bruit ne doit pas remplir la jauge avant la fermeture !'], shh: 'Chut !', noise: 'Bruit', caught: 'Attrapé !', tooLoud: 'Trop de bruit à la bibliothèque !', closing: 'C’est l’heure de fermer — bravo !', full: 'Les mains pleines !', hello: 'Allô ? Bibliothèque !', parrot: 'Le perroquet s’est échappé !', window: 'Fenêtre fermée', wake: 'Papi, chut…', put: 'Rangé !', peak: 'Moment le plus bruyant : {n} %', open: 'La bibliothèque est ouverte !' },
    pt: { title: 'Shhh! A Biblioteca', help: ['Clique no que fizer barulho: o bibliotecário vai até lá e pede silêncio', 'Crianças conversando? Shhh! Telefone tocando? Atenda! Vovô roncando? Acorde-o com jeitinho', 'Livro no chão: clique nele e depois na estante da mesma cor', 'O papagaio fugiu? Clique nele para persegui-lo com a rede', 'Não deixe o medidor de barulho encher antes de fechar! (setas + Espaço também)'], helpTouch: ['Toque no que fizer barulho: o bibliotecário vai até lá e pede silêncio', 'Crianças conversando? Shhh! Telefone tocando? Atenda! Vovô roncando? Acorde-o com jeitinho', 'Livro no chão: toque nele e depois na estante da mesma cor', 'O papagaio fugiu? Toque nele para persegui-lo com a rede', 'Não deixe o medidor de barulho encher antes de fechar!'], shh: 'Shhh!', noise: 'Barulho', caught: 'Peguei!', tooLoud: 'Barulho demais na biblioteca!', closing: 'Hora de fechar — muito bem!', full: 'Mãos cheias!', hello: 'Alô? Biblioteca!', parrot: 'O papagaio fugiu!', window: 'Janela fechada', wake: 'Vovô, shhh…', put: 'De volta à estante!', peak: 'Momento mais barulhento: {n}%', open: 'A biblioteca está aberta!' },
    ru: { title: 'Тсс! Библиотека', help: ['Нажимай на всё, что шумит: библиотекарь подойдёт и успокоит', 'Дети болтают? Тсс! Звонит телефон? Ответь! Дедушка храпит? Разбуди его тихонько', 'Книга на полу: нажми на неё, а потом на полку того же цвета', 'Попугай сбежал? Нажми на него, чтобы поймать сачком', 'Не дай шумомеру заполниться до закрытия! (стрелки + Пробел тоже работают)'], helpTouch: ['Нажимай на всё, что шумит: библиотекарь подойдёт и успокоит', 'Дети болтают? Тсс! Звонит телефон? Ответь! Дедушка храпит? Разбуди его тихонько', 'Книга на полу: нажми на неё, а потом на полку того же цвета', 'Попугай сбежал? Нажми на него, чтобы поймать сачком', 'Не дай шумомеру заполниться до закрытия!'], shh: 'Тсс!', noise: 'Шум', caught: 'Попался!', tooLoud: 'В библиотеке слишком шумно!', closing: 'Библиотека закрывается — молодец!', full: 'Руки заняты!', hello: 'Алло? Библиотека!', parrot: 'Попугай сбежал!', window: 'Окно закрыто', wake: 'Дедушка, тсс…', put: 'На место!', peak: 'Самый шумный момент: {n}%', open: 'Библиотека открыта!' },
    de: { title: 'Pssst! Die Bibliothek', help: ['Klick auf alles, was laut ist — die Bibliothekarin geht hin und macht pssst', 'Kinder quatschen? Pssst! Telefon klingelt? Rangehen! Opa schnarcht? Sanft wecken', 'Buch auf dem Boden: anklicken, dann das Regal in seiner Farbe', 'Papagei entwischt? Klick ihn an, um ihn mit dem Netz zu jagen', 'Lass das Lärm-Messgerät nicht volllaufen, bis geschlossen wird! (auch Pfeile + Leertaste)'], helpTouch: ['Tippe auf alles, was laut ist — die Bibliothekarin geht hin und macht pssst', 'Kinder quatschen? Pssst! Telefon klingelt? Rangehen! Opa schnarcht? Sanft wecken', 'Buch auf dem Boden: antippen, dann das Regal in seiner Farbe', 'Papagei entwischt? Tippe ihn an, um ihn mit dem Netz zu jagen', 'Lass das Lärm-Messgerät nicht volllaufen, bis geschlossen wird!'], shh: 'Pssst!', noise: 'Lärm', caught: 'Erwischt!', tooLoud: 'Zu laut in der Bibliothek!', closing: 'Feierabend — super gemacht!', full: 'Hände voll!', hello: 'Hallo? Bibliothek!', parrot: 'Der Papagei ist entwischt!', window: 'Fenster zu', wake: 'Opa, pssst…', put: 'Zurück ins Regal!', peak: 'Lautester Moment: {n} %', open: 'Die Bibliothek ist offen!' },
  };

  // ---------- הגדרות שלב ----------
  function levelCfg(n) {
    return {
      kids: Math.min(7, 2 + Math.floor(n * 0.45)),
      chat: 0.04 + n * 0.0055,        // סיכוי לשנייה שילד מתחיל לפטפט
      loudAfter: Math.max(3, 5.2 - n * 0.15),
      books: n >= 2, bookRate: n >= 2 ? 0.04 + n * 0.005 : 0,
      phone: n >= 3, parrot: n >= 4, grandpa: n >= 6, window: n >= 8,
      time: 55 + n * 3,
    };
  }
  function seats() {
    const out = [];
    TABLES.forEach((t, ti) => { out.push({ x: t.x - 46, y: t.y - TH / 2 - 4, t: ti }); out.push({ x: t.x + 46, y: t.y - TH / 2 - 4, t: ti }); });
    return out;
  }

  // ---------- הליכה: קו ישר, ואם שולחן בדרך — דרך מעבר ----------
  function blockedAt(x, y) {
    if (y < 176 || y > 588 || x < 18 || x > 782) return true;
    for (const t of TABLES) if (rectHit({ x, y }, tableRect(t), LIB_R - 4)) return true;
    if (rectHit({ x, y }, DESK, LIB_R - 6) || rectHit({ x, y }, CHAIR, LIB_R - 6)) return true;
    return false;
  }
  function clearLine(x0, y0, x1, y1) {
    const n = Math.ceil(dist(x0, y0, x1, y1) / 10);
    for (let i = 1; i < n; i++) if (blockedAt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
    return true;
  }
  function route(x0, y0, x1, y1) {
    if (clearLine(x0, y0, x1, y1)) return [{ x: x1, y: y1 }];
    let best = null, bl = 1e9;
    for (const ax of [100, 400, 690]) for (const ay of [200, 372, 540, y0, y1]) {
      const pts = [{ x: ax, y: y0 }, { x: ax, y: ay }, { x: x1, y: ay }, { x: x1, y: y1 }];
      let ok = true, l = 0, px = x0, py = y0;
      for (const p of pts) { if (blockedAt(p.x, p.y) && !(p.x === x1 && p.y === y1)) { ok = false; break; } if (!clearLine(px, py, p.x, p.y)) { ok = false; break; } l += dist(px, py, p.x, p.y); px = p.x; py = p.y; }
      if (ok && l < bl) { bl = l; best = pts; }
    }
    return best || [{ x: x1, y: y1 }];
  }

  // ---------- יעדים: לכל דבר נקודת גישה ----------
  function approach(S, tg) {
    switch (tg.k) {
      case 'kid': return { x: tg.o.x, y: tg.o.y - 44 };
      case 'book': return { x: tg.o.x, y: tg.o.y };
      case 'shelf': { const sh = SHELVES[tg.i]; return { x: sh.x + sh.w / 2, y: 188 }; }
      case 'phone': return { x: DESK.x + DESK.w + 22, y: DESK.y + 30 };
      case 'grandpa': return { x: CHAIR.x - 22, y: CHAIR.y + 46 };
      case 'window': return { x: WINDOW.x + WINDOW.w / 2, y: 188 };
      case 'parrot': return { x: S.parrot.x, y: g_clampY(S.parrot.y + 40) };
      default: return { x: tg.x, y: tg.y };
    }
  }

  const act = {
    go(g, tg) {
      const S = g.s, L = S.lib;
      if (S.phase !== 'play') return;
      if (tg.k === 'shelf' && !L.carry.length) return;
      if (tg.k === 'book' && L.carry.length >= 3) { g.msg(g.t('full'), 800, '#ffd166'); g.sfx('error'); return; }
      L.task = tg;
      const a = approach(S, tg);
      L.path = route(L.x, L.y, a.x, a.y);
      L.pathT = 0;
      g.sfx('tick');
      S.marker = { x: tg.k === 'floor' ? tg.x : a.x, y: tg.k === 'floor' ? tg.y : a.y, t: 0.5 };
    },
    interact(g) {   // רווח: הדבר הקרוב ביותר
      const S = g.s, L = S.lib;
      const opts = targets(S);
      let best = null, bd = 1e9;
      for (const tg of opts) { const a = approach(S, tg), d = dist(L.x, L.y, a.x, a.y); if (d < bd) { bd = d; best = tg; } }
      if (best && bd < REACH + 20) { L.task = best; L.path = [{ x: L.x, y: L.y }]; }
    },
  };
  // כל מה שאפשר לעשות כרגע
  function targets(S) {
    const out = [];
    for (const k of S.kids) if (k.st === 'chat' || k.st === 'loud') out.push({ k: 'kid', o: k });
    for (const b of S.books) out.push({ k: 'book', o: b });
    if (S.lib.carry.length) SHELVES.forEach((sh, i) => { if (S.lib.carry.some(b => b.c === sh.c)) out.push({ k: 'shelf', i }); });
    if (S.phone.ring) out.push({ k: 'phone' });
    if (S.grandpa.on && S.grandpa.snore > 0) out.push({ k: 'grandpa' });
    if (S.win.open) out.push({ k: 'window' });
    if (S.parrot.out && !(S.parrot.caught > 0)) out.push({ k: 'parrot' });
    return out;
  }

  function doTask(g) {
    const S = g.s, L = S.lib, tg = L.task;
    L.task = null; L.path = null;
    switch (tg.k) {
      case 'kid': {
        let n = 0;
        for (const k of S.kids) if ((k.st === 'chat' || k.st === 'loud') && dist(L.x, L.y, k.x, k.y - 10) < REACH + 46) { k.st = 'quiet'; k.t = 0; k.calm = 6 + Math.random() * 4; n++; k.blush = 1; }
        if (n) { shh(g, L.x, L.y - 60); g.score += 10 * n; }
        break;
      }
      case 'book': {
        const i = S.books.indexOf(tg.o);
        if (i < 0) break;
        if (L.carry.length >= 3) { g.msg(g.t('full'), 800, '#ffd166'); break; }
        S.books.splice(i, 1); L.carry.push(tg.o);
        g.sfx('pop', { p: 0.9 }); g.score += 2;
        break;
      }
      case 'shelf': {
        const sh = SHELVES[tg.i], back = L.carry.filter(b => b.c === sh.c);
        if (!back.length) break;
        L.carry = L.carry.filter(b => b.c !== sh.c);
        g.score += 15 * back.length;
        g.float(sh.x + sh.w / 2, 150, '+' + 15 * back.length, { color: '#ffe066' });
        g.msg(g.t('put'), 700, SHELF_COL[sh.c]);
        g.sfx('score');
        g.burst(sh.x + sh.w / 2, 140, { n: 14, color: [SHELF_COL[sh.c], '#fff'], speed: 2.5, life: 26 });
        break;
      }
      case 'phone':
        if (S.phone.ring) { S.phone.ring = false; S.phone.next = 9 + Math.random() * 10; S.phone.talk = 1.6; g.float(L.x, L.y - 70, g.t('hello'), { color: '#fff', size: 18 }); g.sfx('click'); g.score += 10; }
        break;
      case 'grandpa':
        if (S.grandpa.snore > 0) { S.grandpa.snore = 0; S.grandpa.next = 10 + Math.random() * 8; S.grandpa.wake = 1.5; g.float(L.x, L.y - 70, g.t('wake'), { color: '#fff', size: 18 }); shh(g, L.x, L.y - 60, true); g.score += 10; }
        break;
      case 'window':
        if (S.win.open) { S.win.open = false; S.win.next = 12 + Math.random() * 10; g.sfx('place', { p: 0.7 }); g.msg(g.t('window'), 700, '#cfe8ff'); g.score += 10; }
        break;
      case 'parrot':
        if (S.parrot.out && dist(L.x, L.y - 40, S.parrot.x, S.parrot.y) < 80) catchParrot(g);
        else if (S.parrot.out) act.go(g, tg);   // התוכי זז — ממשיכים לרדוף
        break;
    }
  }
  function shh(g, x, y, soft) {
    g.float(x, y, g.t('shh'), { color: '#bfe3ff', size: soft ? 20 : 26 });
    g.noise({ filter: 'highpass', f: 3800, f2: 2600, dur: soft ? 0.3 : 0.45, vol: 0.12 });
  }
  function catchParrot(g) {
    const S = g.s, P = S.parrot;
    P.out = false; P.caught = 0.8; P.next = 18 + Math.random() * 12;
    g.msg(g.t('caught'), 900, '#9dffa8');
    g.sfx('power'); g.score += 40;
    g.burst(P.x, P.y, { n: 22, color: ['#3bb26b', '#e05252', '#ffd23f'], speed: 3.5, life: 30 });
  }

  // ---------- עדכון מקורות הרעש ----------
  function stepNoise(g) {
    const S = g.s, cfg = S.cfg;
    let noise = 0;
    for (const k of S.kids) {
      k.t += DT; if (k.blush > 0) k.blush -= DT;
      if (k.st === 'quiet') {
        if (k.calm > 0) k.calm -= DT;
        else if (Math.random() < cfg.chat * DT) { k.st = 'chat'; k.t = 0; g.tone({ type: 'triangle', f: 700 + Math.random() * 200, dur: 0.05, vol: 0.05 }); }
      } else if (k.st === 'chat') {
        noise += 0.9;
        if (k.t > cfg.loudAfter) { k.st = 'loud'; k.t = 0; g.sfx('pop', { p: 1.4 }); }
        // השכן ליד אותו שולחן מצטרף
        const nb = S.kids.find(o => o !== k && o.seat.t === k.seat.t && o.st === 'quiet' && o.calm <= 0);
        if (nb && k.t > 1.6 && Math.random() < DT * 0.6) { nb.st = 'chat'; nb.t = 0; }
        if (Math.random() < DT * 2.2) g.tone({ type: 'square', f: 420 + Math.random() * 300, dur: 0.04, vol: 0.025 });
      } else if (k.st === 'loud') {
        noise += 2.6;
        if (Math.random() < DT * 3) g.tone({ type: 'triangle', f: 600 + Math.random() * 500, f2: 900, dur: 0.07, vol: 0.05 });
        if (cfg.books && Math.random() < DT * 0.05) dropBook(g, k.x + g.rnd(-30, 30), k.seat.y + 70);
      }
    }
    // ספרים נופלים מהמדפים
    if (cfg.books && Math.random() < cfg.bookRate * DT && S.books.length < 7) {
      const sh = SHELVES[Math.floor(Math.random() * 3)];
      dropBook(g, sh.x + 20 + Math.random() * (sh.w - 40), 200 + Math.random() * 30, sh.c);
    }
    noise += S.books.length * 0.15;
    // טלפון
    const ph = S.phone;
    if (cfg.phone) {
      if (ph.talk > 0) ph.talk -= DT;
      if (!ph.ring && (ph.next -= DT) <= 0) ph.ring = true;
      if (ph.ring) { noise += 1.8; if (g.frame % 24 === 0) g.tone({ type: 'square', f: 1250, dur: 0.08, vol: 0.04 }); if (g.frame % 24 === 6) g.tone({ type: 'square', f: 1050, dur: 0.08, vol: 0.04 }); }
    }
    // סבא
    const gp = S.grandpa;
    if (cfg.grandpa) {
      if (gp.wake > 0) gp.wake -= DT;
      if (gp.snore <= 0 && (gp.next -= DT) <= 0) gp.snore = 0.01;
      if (gp.snore > 0) {
        gp.snore = Math.min(1, gp.snore + DT / 12);
        noise += 0.5 + gp.snore * 2;
        if (g.frame % 110 === 0) g.tone({ type: 'sawtooth', f: 90, f2: 60, dur: 0.6, vol: 0.03 + gp.snore * 0.04 });
      }
    }
    // חלון
    const w = S.win;
    if (cfg.window) {
      if (!w.open && (w.next -= DT) <= 0) { w.open = true; g.sfx('whoosh'); }
      if (w.open) { noise += 1.4; if (g.frame % 40 === 0) g.tone({ type: 'sine', f: 2200 + Math.random() * 600, f2: 2600, dur: 0.07, vol: 0.03 }); }
    }
    // תוכי
    const P = S.parrot;
    if (cfg.parrot) {
      if (P.caught > 0) P.caught = Math.max(0, P.caught - DT);
      if (!P.out && (P.next -= DT) <= 0) {
        P.out = true; P.x = CAGE.x; P.y = CAGE.y; P.tx = 400; P.ty = 260; P.perch = 0;
        g.msg(g.t('parrot'), 1100, '#9dffa8'); g.sfx('jump');
      }
      if (P.out) {
        noise += 2.4;
        if (P.perch > 0) { P.perch -= DT; P.vx *= 0.8; P.vy *= 0.8; }
        else {
          const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy) || 1, sp = 150 + S.level * 6;
          P.vx += (dx / d * sp - P.vx) * 0.05; P.vy += (dy / d * sp - P.vy) * 0.05;
          if (d < 24) {
            if (Math.random() < 0.4) { P.perch = 1.6 + Math.random() * 1.4; }
            P.tx = 60 + Math.random() * 680; P.ty = Math.random() < 0.35 ? 136 : 210 + Math.random() * 340;
          }
        }
        P.x += P.vx * DT; P.y += P.vy * DT;
        P.face = P.vx < 0 ? -1 : 1;
        if (Math.random() < DT * 1.3) g.tone({ type: 'square', f: 1600, f2: 900, dur: 0.12, vol: 0.05 });
      }
    }
    return noise;
  }
  function dropBook(g, x, y, c) {
    const S = g.s;
    if (S.books.length >= 7) return;
    c = c == null ? Math.floor(Math.random() * 3) : c;
    x = g.clamp(x, 30, 770); y = g.clamp(y, 196, 580);
    for (let i = 0; i < 10 && blockedAt(x, y); i++) { y += 22; if (y > 580) y = 200; }
    S.books.push({ x, y, c, rot: (Math.random() - 0.5) * 1.2, fall: 0.35 });
    g.sfx('bounce', { p: 0.8 });
    g.burst(x, y, { n: 6, color: '#d9c7a5', speed: 1.5, life: 18 });
  }

  // ---------- בוט: הולך לדבר הרועש ביותר ----------
  function botStep(g) {
    const S = g.s, L = S.lib;
    if (S.phase !== 'play') return;
    if ((S.botT -= DT) > 0) return;
    S.botT = 0.35 + Math.random() * 0.25;
    const urg = tg => {
      switch (tg.k) {
        case 'parrot': return 8;
        case 'kid': return tg.o.st === 'loud' ? 7 + tg.o.t : 4 + tg.o.t * 0.5;
        case 'grandpa': return 2 + S.grandpa.snore * 4;
        case 'phone': return 4.5;
        case 'window': return 3.5;
        case 'shelf': return L.carry.length >= 2 ? 3.2 : 1.5;
        case 'book': return 2;
        default: return 0;
      }
    };
    const all = targets(S);
    if (!all.length) return;
    let best = null, bs = -1e9;
    for (const tg of all) { const a = approach(S, tg), s = urg(tg) - dist(L.x, L.y, a.x, a.y) / 160; if (s > bs) { bs = s; best = tg; } }
    const cur = L.task;
    if (cur && cur.k === best.k && cur.o === best.o && cur.i === best.i && cur.k !== 'parrot') return;
    if (cur && cur.k !== 'floor' && urg(best) < urg(cur) + 1.5 && cur.k !== 'parrot') return;
    act.go(g, best);
  }

  function hitTest(S, p) {
    if (S.parrot.out && dist(p.x, p.y, S.parrot.x, S.parrot.y) < 40) return { k: 'parrot' };
    for (const k of S.kids) if ((k.st === 'chat' || k.st === 'loud') && p.x > k.x - 30 && p.x < k.x + 30 && p.y > k.y - 80 && p.y < k.y + 30) return { k: 'kid', o: k };
    for (const b of S.books) if (dist(p.x, p.y, b.x, b.y) < 26) return { k: 'book', o: b };
    if (S.phone.ring && rectHit(p, DESK, 10)) return { k: 'phone' };
    if (S.grandpa.on && S.grandpa.snore > 0 && rectHit(p, CHAIR, 16)) return { k: 'grandpa' };
    if (S.win.open && rectHit(p, WINDOW, 10)) return { k: 'window' };
    for (let i = 0; i < SHELVES.length; i++) { const sh = SHELVES[i]; if (p.x > sh.x && p.x < sh.x + sh.w && p.y < 175 && p.y > 30) return { k: 'shelf', i }; }
    for (const k of S.kids) if (p.x > k.x - 30 && p.x < k.x + 30 && p.y > k.y - 80 && p.y < k.y + 30) return { k: 'kid', o: k };
    return { k: 'floor', x: g_clampX(p.x), y: Math.max(186, Math.min(585, p.y)) };
  }
  const g_clampX = x => Math.max(24, Math.min(776, x));
  const g_clampY = y => Math.max(186, Math.min(585, y));

  // ---------- ציור ----------
  function drawRoom(g, ctx, S, t) {
    // קיר
    const wg = ctx.createLinearGradient(0, 0, 0, 170);
    wg.addColorStop(0, '#6b4a8a'); wg.addColorStop(1, '#8a64a8');
    ctx.fillStyle = wg; ctx.fillRect(0, 0, 800, 170);
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    for (let x = 0; x < 800; x += 40) ctx.fillRect(x, 0, 2, 170);
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(0, 160, 800, 14);
    // רצפה
    const fg = ctx.createLinearGradient(0, 174, 0, 600);
    fg.addColorStop(0, '#c48a52'); fg.addColorStop(1, '#a8703e');
    ctx.fillStyle = fg; ctx.fillRect(0, 174, 800, 426);
    ctx.strokeStyle = 'rgba(80,40,10,.18)'; ctx.lineWidth = 2;
    for (let y = 200; y < 600; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(800, y); ctx.stroke(); }
    for (let y = 174, r = 0; y < 600; y += 34, r++) for (let x = (r % 2) * 60; x < 800; x += 120) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 34); ctx.stroke(); }
    // שטיח
    ctx.fillStyle = '#7a3b5c'; g.rr(ctx, 130, 220, 540, 330, 30); ctx.fill();
    ctx.strokeStyle = '#e9b44c'; ctx.lineWidth = 4; g.rr(ctx, 142, 232, 516, 306, 24); ctx.stroke();
    // מדפים
    for (const sh of SHELVES) drawShelf(g, ctx, sh, t);
    drawWindow(g, ctx, S, t);
  }
  function drawShelf(g, ctx, sh, t) {
    const x = sh.x, w = sh.w, col = SHELF_COL[sh.c];
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x - 4, 20, w + 8, 146);
    ctx.fillStyle = '#7a5232'; ctx.fillRect(x, 26, w, 136);
    ctx.fillStyle = col; ctx.fillRect(x - 4, 14, w + 8, 10);
    const R = g.seeded(sh.c * 31 + 7);
    for (let row = 0; row < 3; row++) {
      const by = 32 + row * 44;
      ctx.fillStyle = '#4a2f18'; ctx.fillRect(x, by + 38, w, 6);
      let bx = x + 4;
      while (bx < x + w - 10) {
        const bw = 8 + Math.floor(R() * 8), bh = 26 + Math.floor(R() * 10), same = R() < 0.7;
        const c = same ? g.shade(col, (R() - 0.5) * 0.5) : ['#e9b44c', '#8a64a8', '#f2e8d5', '#55606e'][Math.floor(R() * 4)];
        ctx.fillStyle = c; ctx.fillRect(bx, by + 38 - bh, bw, bh);
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(bx + 1, by + 42 - bh, bw - 2, 2);
        bx += bw + 1;
      }
    }
  }
  function drawWindow(g, ctx, S, t) {
    const w = WINDOW, open = S.win.open;
    ctx.fillStyle = '#5a3a1e'; g.rr(ctx, w.x - 6, w.y - 6, w.w + 12, w.h + 12, 6); ctx.fill();
    const sky = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
    sky.addColorStop(0, '#8fd3ff'); sky.addColorStop(1, '#d8f1ff');
    ctx.fillStyle = sky; ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = '#7bc96f'; ctx.beginPath(); ctx.ellipse(w.x + 30, w.y + w.h, 40, 26, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#5fb35a'; ctx.beginPath(); ctx.ellipse(w.x + 90, w.y + w.h, 46, 20, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; for (const [cx, cy] of [[w.x + 30, w.y + 22], [w.x + 82, w.y + 34]]) { ctx.beginPath(); ctx.arc(cx, cy, 8, 0, 7); ctx.arc(cx + 10, cy - 3, 9, 0, 7); ctx.arc(cx + 20, cy, 7, 0, 7); ctx.fill(); }
    if (open) {
      // הכנפיים פתוחות ומתנפנפות, ציפורים מבחוץ
      const fl = Math.sin(t * 8) * 6;
      ctx.fillStyle = 'rgba(200,230,255,.6)'; ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.lineTo(w.x - 26 - fl, w.y + 8); ctx.lineTo(w.x - 26 - fl, w.y + w.h + 8); ctx.lineTo(w.x, w.y + w.h); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w.x + w.w, w.y); ctx.lineTo(w.x + w.w + 26 + fl, w.y + 8); ctx.lineTo(w.x + w.w + 26 + fl, w.y + w.h + 8); ctx.lineTo(w.x + w.w, w.y + w.h); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) { const bx = w.x + 30 + i * 40 + Math.sin(t * 2 + i) * 10, by = w.y + 50 + Math.cos(t * 3 + i) * 6; ctx.beginPath(); ctx.moveTo(bx - 6, by); ctx.quadraticCurveTo(bx - 3, by - 5 - Math.sin(t * 14) * 2, bx, by); ctx.quadraticCurveTo(bx + 3, by - 5 - Math.sin(t * 14) * 2, bx + 6, by); ctx.stroke(); }
      noiseWaves(ctx, w.x + w.w / 2, w.y + w.h + 18, t, 0.8, '#cfe8ff');
    } else {
      ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(w.x + w.w / 2, w.y); ctx.lineTo(w.x + w.w / 2, w.y + w.h); ctx.moveTo(w.x, w.y + w.h / 2); ctx.lineTo(w.x + w.w, w.y + w.h / 2); ctx.stroke();
    }
  }
  function noiseWaves(ctx, x, y, t, amt, col) {
    ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ph = (t * 2 + i / 3) % 1, r = 12 + ph * 26 * (0.6 + amt * 0.5);
      ctx.globalAlpha = (1 - ph) * 0.8; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r, -Math.PI * 0.85, -Math.PI * 0.55); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r, -Math.PI * 0.45, -Math.PI * 0.15); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function drawTable(g, ctx, tb) {
    const r = tableRect(tb);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; g.rr(ctx, r.x + 6, r.y + 10, r.w, r.h, 8); ctx.fill();
    ctx.fillStyle = '#6b4226'; ctx.fillRect(r.x + 10, r.y + r.h - 4, 8, 22); ctx.fillRect(r.x + r.w - 18, r.y + r.h - 4, 8, 22);
    ctx.fillStyle = '#9a6234'; g.rr(ctx, r.x, r.y + 8, r.w, r.h, 8); ctx.fill();
    ctx.fillStyle = '#b8783f'; g.rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    // ספרים פתוחים ומנורה
    for (const sx of [-46, 46]) {
      ctx.fillStyle = '#f7f1e3'; ctx.save(); ctx.translate(tb.x + sx, tb.y - 2);
      ctx.beginPath(); ctx.moveTo(-18, -8); ctx.lineTo(0, -5); ctx.lineTo(18, -8); ctx.lineTo(18, 8); ctx.lineTo(0, 10); ctx.lineTo(-18, 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#c9bca0'; ctx.lineWidth = 1; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-15, i * 3); ctx.lineTo(-3, i * 3 + 1); ctx.moveTo(3, i * 3 + 1); ctx.lineTo(15, i * 3); ctx.stroke(); }
      ctx.restore();
    }
    ctx.fillStyle = '#2f8f6a'; ctx.beginPath(); ctx.ellipse(tb.x, tb.y - 14, 14, 7, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.ellipse(tb.x, tb.y - 14, 12, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#444'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tb.x, tb.y - 14); ctx.lineTo(tb.x, tb.y + 6); ctx.stroke();
  }
  function drawKid(g, ctx, k, t) {
    const L = k.look, x = k.x, y = k.y, st = k.st;
    const bob = st === 'loud' ? Math.abs(Math.sin(t * 12)) * 5 : st === 'chat' ? Math.sin(t * 8) * 1.5 : 0;
    // כיסא
    ctx.fillStyle = '#7a4a26'; g.rr(ctx, x - 18, y - 30, 36, 34, 6); ctx.fill();
    ctx.save(); ctx.translate(x, y - bob);
    ctx.fillStyle = L.shirt; g.rr(ctx, -15, -30, 30, 30, 10); ctx.fill();
    const lean = st === 'chat' ? (k.seat.x < TABLES[k.seat.t].x ? 4 : -4) : 0;
    ctx.fillStyle = L.skin; g.circle(ctx, lean, -42, 15); ctx.fill();
    ctx.fillStyle = L.hair; ctx.beginPath(); ctx.arc(lean, -46, 15.5, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    // פנים
    ctx.fillStyle = '#2b1d10';
    if (st === 'quiet') {
      ctx.fillRect(lean - 7, -40, 5, 2); ctx.fillRect(lean + 2, -40, 5, 2);   // קוראים: עיניים למטה
      if (k.blush > 0) { ctx.fillStyle = 'rgba(255,100,120,.45)'; g.circle(ctx, lean - 8, -35, 3.5); ctx.fill(); g.circle(ctx, lean + 8, -35, 3.5); ctx.fill(); }
    } else {
      g.circle(ctx, lean - 5, -43, 2.4); ctx.fill(); g.circle(ctx, lean + 5, -43, 2.4); ctx.fill();
      ctx.fillStyle = '#7a1f2e';
      if (st === 'loud') { ctx.beginPath(); ctx.ellipse(lean, -33, 6, 5 + Math.abs(Math.sin(t * 12)) * 2, 0, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.beginPath(); ctx.ellipse(lean, -34, 4, 2 + Math.abs(Math.sin(t * 9)) * 2, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
    if (st === 'chat' || st === 'loud') {
      const big = st === 'loud';
      const bx = x + (k.seat.x < TABLES[k.seat.t].x ? -22 : 22), by = y - 86;
      ctx.fillStyle = big ? '#ffe066' : '#fff';
      g.rr(ctx, bx - (big ? 26 : 22), by - 15, big ? 52 : 44, 28, 12); ctx.fill();
      ctx.beginPath(); ctx.moveTo(bx - 4, by + 12); ctx.lineTo(x, y - 62); ctx.lineTo(bx + 6, by + 12); ctx.fill();
      ctx.strokeStyle = big ? '#d9480f' : '#555'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      if (big) { g.text(ctx, '!!', bx, by, { size: 20, color: '#d9480f' }); }
      else { ctx.beginPath(); for (let i = 0; i < 3; i++) { const sx = bx - 14 + i * 10; ctx.moveTo(sx, by + 2); ctx.quadraticCurveTo(sx + 2.5, by - 6 - Math.sin(t * 10 + i) * 2, sx + 5, by + 2); } ctx.stroke(); }
      noiseWaves(ctx, x, y - 50, t + k.ph, big ? 1 : 0.3, big ? '#ffb020' : 'rgba(255,255,255,.8)');
    }
  }
  function drawLibrarian(g, ctx, L, t) {
    const x = L.x, y = L.y, walk = L.moving ? Math.sin(t * 14) * 3 : 0;
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2a4a'; g.rr(ctx, x - 9, y - 10 + walk, 7, 12, 3); ctx.fill(); g.rr(ctx, x + 2, y - 10 - walk, 7, 12, 3); ctx.fill();
    ctx.fillStyle = '#2f7a6a'; g.rr(ctx, x - 14, y - 42, 28, 34, 10); ctx.fill();
    ctx.fillStyle = '#e9b44c'; ctx.fillRect(x - 2, y - 40, 4, 30);
    ctx.fillStyle = '#f1c9a5'; g.circle(ctx, x, y - 52, 13); ctx.fill();
    ctx.fillStyle = '#6b3e26'; ctx.beginPath(); ctx.arc(x, y - 55, 13.5, Math.PI, 0); ctx.fill(); g.circle(ctx, x, y - 69, 7); ctx.fill();
    ctx.strokeStyle = '#2b1d10'; ctx.lineWidth = 1.8; g.circle(ctx, x - 5, y - 51, 4.2); ctx.stroke(); g.circle(ctx, x + 5, y - 51, 4.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 1, y - 51); ctx.lineTo(x + 1, y - 51); ctx.stroke();
    ctx.fillStyle = '#2b1d10'; g.circle(ctx, x - 5, y - 51, 1.5); ctx.fill(); g.circle(ctx, x + 5, y - 51, 1.5); ctx.fill();
    if (L.shush > 0) {   // אצבע על השפתיים
      ctx.fillStyle = '#f1c9a5'; ctx.fillRect(x - 1.5, y - 48, 3, 9);
    } else { ctx.strokeStyle = '#7a1f2e'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y - 46, 3.5, 0.2, Math.PI - 0.2); ctx.stroke(); }
    // ספרים בידיים
    L.carry.forEach((b, i) => { ctx.fillStyle = SHELF_COL[b.c]; g.rr(ctx, x - 13, y - 24 - i * 7, 26, 7, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x - 11, y - 22 - i * 7, 22, 1.5); });
    if (L.task && L.task.k === 'parrot') {   // רשת
      ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 12, y - 30); ctx.lineTo(x + 30, y - 66); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; g.circle(ctx, x + 34, y - 76, 12); ctx.stroke();
      ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(x + 34 + i * 6, y - 87); ctx.lineTo(x + 34 + i * 6, y - 65); } ctx.stroke();
    }
  }
  function drawBook(g, ctx, b) {
    ctx.save(); ctx.translate(b.x, b.y - (b.fall > 0 ? b.fall * 60 : 0)); ctx.rotate(b.rot);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(-12, -6, 26, 16);
    ctx.fillStyle = SHELF_COL[b.c]; g.rr(ctx, -14, -9, 26, 16, 2); ctx.fill();
    ctx.fillStyle = '#f7f1e3'; ctx.fillRect(-12, 4, 22, 3);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-9, -5, 14, 2);
    ctx.restore();
  }
  function drawDesk(g, ctx, S, t) {
    const d = DESK;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; g.rr(ctx, d.x + 6, d.y + 10, d.w, d.h, 8); ctx.fill();
    ctx.fillStyle = '#7a4a26'; g.rr(ctx, d.x, d.y + 14, d.w, d.h - 6, 8); ctx.fill();
    ctx.fillStyle = '#a0683a'; g.rr(ctx, d.x, d.y, d.w, 30, 8); ctx.fill();
    // טלפון
    const ring = S.phone.ring, sh = ring ? Math.sin(t * 50) * 2 : 0;
    ctx.save(); ctx.translate(d.x + 40 + sh, d.y + 12);
    ctx.fillStyle = '#e05252'; g.rr(ctx, -16, -6, 32, 16, 5); ctx.fill();
    ctx.fillStyle = '#b83a3a'; g.rr(ctx, -18, -14 - (ring ? Math.abs(Math.sin(t * 25)) * 4 : 0), 36, 8, 4); ctx.fill();
    ctx.fillStyle = '#fff'; g.circle(ctx, 0, 2, 4); ctx.fill();
    ctx.restore();
    if (ring) noiseWaves(ctx, d.x + 40, d.y - 6, t, 0.8, '#ff8a8a');
    // פעמון וערימת ספרים
    ctx.fillStyle = '#e9b44c'; ctx.beginPath(); ctx.arc(d.x + 110, d.y + 16, 9, Math.PI, 0); ctx.fill(); ctx.fillRect(d.x + 99, d.y + 16, 22, 3);
    ctx.fillStyle = '#3f7fd8'; ctx.fillRect(d.x + 70, d.y + 4, 22, 6); ctx.fillStyle = '#3bb26b'; ctx.fillRect(d.x + 72, d.y - 2, 20, 6);
  }
  function drawGrandpa(g, ctx, S, t) {
    const c = CHAIR, gp = S.grandpa;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; g.rr(ctx, c.x + 4, c.y + 10, c.w, c.h, 14); ctx.fill();
    ctx.fillStyle = '#8a2f4a'; g.rr(ctx, c.x, c.y, c.w, c.h, 14); ctx.fill();
    ctx.fillStyle = '#a63e5e'; g.rr(ctx, c.x + 8, c.y + 18, c.w - 16, c.h - 22, 10); ctx.fill();
    if (!gp.on) return;
    const x = c.x + c.w / 2, y = c.y + 50, sleep = gp.snore > 0, breathe = sleep ? Math.sin(t * 2.4) * 2 : 0;
    ctx.fillStyle = '#6a7d9a'; g.rr(ctx, x - 16, y - 18 - breathe, 32, 30, 10); ctx.fill();
    ctx.fillStyle = '#f1c9a5'; g.circle(ctx, x, y - 30 - breathe, 13); ctx.fill();
    ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.arc(x - 12, y - 32 - breathe, 5, 0, 7); ctx.arc(x + 12, y - 32 - breathe, 5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2b1d10'; ctx.lineWidth = 1.8;
    if (sleep) { ctx.beginPath(); ctx.moveTo(x - 7, y - 31 - breathe); ctx.lineTo(x - 2, y - 31 - breathe); ctx.moveTo(x + 2, y - 31 - breathe); ctx.lineTo(x + 7, y - 31 - breathe); ctx.stroke(); ctx.fillStyle = '#7a1f2e'; g.circle(ctx, x, y - 24 - breathe, 2 + gp.snore * 2); ctx.fill(); }
    else { g.circle(ctx, x - 4.5, y - 31, 3.5); ctx.stroke(); g.circle(ctx, x + 4.5, y - 31, 3.5); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 25, 3, 0.2, Math.PI - 0.2); ctx.stroke(); }
    ctx.fillStyle = '#f7f1e3'; g.rr(ctx, x - 14, y - 6, 28, 14, 2); ctx.fill();
    if (sleep) for (let i = 0; i < 3; i++) { const ph = (t * 0.7 + i / 3) % 1; g.text(ctx, 'Z', x + 16 + ph * 24, y - 44 - ph * 40, { size: 12 + ph * 10 + gp.snore * 6, color: '#cfe8ff', alpha: 1 - ph, stroke: 'rgba(0,0,0,.35)', strokeW: 3 }); }
  }
  function drawCage(g, ctx, S, t) {
    const x = CAGE.x, y = CAGE.y;
    ctx.fillStyle = '#6b4226'; ctx.fillRect(x - 4, y + 30, 8, 140); ctx.fillRect(x - 24, y + 166, 48, 8);
    ctx.fillStyle = 'rgba(255,230,160,.12)'; ctx.beginPath(); ctx.arc(x, y, 34, Math.PI, 0); ctx.lineTo(x + 34, y + 34); ctx.lineTo(x - 34, y + 34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e9b44c'; ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * 10, y + 34); ctx.lineTo(x + i * 10, y - Math.sqrt(Math.max(0, 34 * 34 - (i * 10) * (i * 10)))); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(x, y, 34, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#c99a3a'; ctx.fillRect(x - 36, y + 32, 72, 6);
    if (S.parrot.out) { ctx.strokeStyle = '#e9b44c'; ctx.beginPath(); ctx.moveTo(x + 4, y + 30); ctx.lineTo(x + 26, y + 12); ctx.stroke(); }
    else if (S.cfg.parrot) drawParrot(g, ctx, x, y + 18, 1, t, false, 0.8);
  }
  function drawParrot(g, ctx, x, y, face, t, flying, s) {
    s = s || 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(face * s, s);
    const flap = flying ? Math.sin(t * 22) : 0;
    ctx.fillStyle = '#3bb26b'; ctx.beginPath(); ctx.ellipse(0, 0, 13, 17, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2f8fd8'; ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(-14, 32); ctx.lineTo(-2, 16); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-8, 12); ctx.lineTo(-6, 34); ctx.lineTo(0, 14); ctx.fill();
    ctx.fillStyle = '#2a9a5a'; ctx.beginPath(); ctx.ellipse(-4, -2 - flap * 10, 8, 14, -0.6 - flap * 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e05252'; g.circle(ctx, 6, -14, 10); ctx.fill();
    ctx.fillStyle = '#fff'; g.circle(ctx, 9, -16, 4); ctx.fill(); ctx.fillStyle = '#111'; g.circle(ctx, 10, -16, 2); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(14, -14); ctx.quadraticCurveTo(24, -10, 15, -4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawMeter(g, ctx, S, t) {
    const x = 250, y = 4, w = 300, h = 14, v = S.meter / 100;
    ctx.fillStyle = 'rgba(0,0,0,.45)'; g.rr(ctx, x - 70, y - 2, w + 80, h + 6, 9); ctx.fill();
    g.text(ctx, g.t('noise'), x - 36, y + h / 2 + 1, { size: 12, color: '#fff', maxW: 64 });
    const gr = ctx.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, '#4cd964'); gr.addColorStop(0.55, '#ffd23f'); gr.addColorStop(1, '#ff4d4d');
    ctx.fillStyle = 'rgba(255,255,255,.15)'; g.rr(ctx, x, y + 1, w, h, 7); ctx.fill();
    ctx.save(); g.rr(ctx, x, y + 1, w, h, 7); ctx.clip();
    ctx.fillStyle = gr; ctx.fillRect(x, y + 1, w * v, h);
    ctx.restore();
    if (v > 0.75 && Math.sin(t * 16) > 0) { ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 2; g.rr(ctx, x - 1, y, w + 2, h + 2, 8); ctx.stroke(); }
  }

  function drawScene(g, ctx, S, t) {
    drawRoom(g, ctx, S, t);
    drawCage(g, ctx, S, t);
    // לפי עומק: ילדים מאחורי השולחנות
    const list = [];
    TABLES.forEach(tb => list.push({ y: tb.y + TH / 2, f: () => drawTable(g, ctx, tb) }));
    for (const k of S.kids) list.push({ y: k.y - 1, f: () => drawKid(g, ctx, k, t) });
    list.push({ y: DESK.y + DESK.h, f: () => drawDesk(g, ctx, S, t) });
    list.push({ y: CHAIR.y + CHAIR.h, f: () => drawGrandpa(g, ctx, S, t) });
    for (const b of S.books) list.push({ y: b.y, f: () => drawBook(g, ctx, b) });
    list.push({ y: S.lib.y, f: () => drawLibrarian(g, ctx, S.lib, t) });
    list.sort((a, b) => a.y - b.y).forEach(e => e.f());
    if (S.marker && S.marker.t > 0) { ctx.strokeStyle = 'rgba(255,255,255,' + S.marker.t * 1.6 + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(S.marker.x, S.marker.y, 18 * (1.4 - S.marker.t), 8 * (1.4 - S.marker.t), 0, 0, Math.PI * 2); ctx.stroke(); }
    const P = S.parrot;
    if (P.out) { drawParrot(g, ctx, P.x, P.y, P.face || 1, t, P.perch <= 0, 1); noiseWaves(ctx, P.x, P.y - 24, t, 1, '#9dffa8'); }
    // הבזק אדום כשהמד גבוה
    if (S.meter > 75) { ctx.fillStyle = 'rgba(255,60,60,' + ((S.meter - 75) / 25 * 0.18 * (0.6 + Math.sin(t * 10) * 0.4)) + ')'; ctx.fillRect(0, 0, 800, 600); }
    drawMeter(g, ctx, S, t);
  }

  GK.register('quiet-library', {
    w: 800, h: 600, bg: '#3a2850', accent: '#9dd9ff',
    levels: LEVELS,
    text: TXT,

    init(g) {
      const n = g.demo ? 7 : g.level, cfg = levelCfg(n);
      const S = g.s = { level: n, cfg, t: 0, time: 0, meter: 0, peak: 0, phase: 'play', endT: 0, botT: 0.5, marker: null,
        lib: { x: 210, y: 545, task: null, path: null, carry: [], moving: false, shush: 0 },
        kids: [], books: [],
        phone: { ring: false, next: 8 + Math.random() * 8, talk: 0 },
        grandpa: { on: cfg.grandpa, snore: 0, next: 6 + Math.random() * 8, wake: 0 },
        win: { open: false, next: 10 + Math.random() * 10 },
        parrot: { out: false, caught: 0, next: 12 + Math.random() * 8, x: CAGE.x, y: CAGE.y, vx: 0, vy: 0, tx: 0, ty: 0, perch: 0, face: 1 } };
      const ss = g.shuffle(seats()).slice(0, cfg.kids).sort((a, b) => a.y - b.y || a.x - b.x);
      ss.forEach((s, i) => S.kids.push({ seat: s, x: s.x, y: s.y, look: KIDLOOKS[i % KIDLOOKS.length], st: 'quiet', t: 0, calm: 2 + Math.random() * 4, ph: Math.random(), blush: 0 }));
      if (g.demo) {
        S.kids[0].st = 'loud'; S.kids[1].st = 'chat'; S.phone.ring = true; S.books.push({ x: 360, y: 220, c: 1, rot: 0.3, fall: 0 }, { x: 640, y: 540, c: 0, rot: -0.4, fall: 0 });
        S.meter = 55; S.lib.x = 400; S.lib.y = 380;
      }
    },

    idle(g) { if (g.s) g.s.t += DT; },

    step(g) {
      const S = g.s, L = S.lib;
      S.t += DT;
      if (S.marker) S.marker.t -= DT;
      if (L.shush > 0) L.shush -= DT;
      for (const b of S.books) if (b.fall > 0) b.fall = Math.max(0, b.fall - DT * 2);
      if (S.phase === 'play') {
        S.time += DT;
        // תנועה: מקשים מבטלים את המשימה
        const ax = g.axis();
        let mx = 0, my = 0;
        if (ax.x || ax.y) { L.task = null; L.path = null; mx = ax.x; my = ax.y; }
        else if (L.path && L.path.length) {
          const p = L.path[0], dx = p.x - L.x, dy = p.y - L.y, d = Math.hypot(dx, dy);
          if (d < 6) { L.path.shift(); }
          else { mx = dx / d; my = dy / d; }
          // רודפים אחרי התוכי: מעדכנים את היעד
          if (L.task && L.task.k === 'parrot' && (L.pathT += DT) > 0.4) { L.pathT = 0; const a = approach(S, L.task); L.path = route(L.x, L.y, a.x, a.y); }
        }
        const m = Math.hypot(mx, my), sp = 255;
        L.moving = m > 0.1;
        if (m > 0.1) {
          const nx = L.x + mx / m * sp * DT, ny = L.y + my / m * sp * DT;
          if (!blockedAt(nx, L.y)) L.x = nx;
          if (!blockedAt(L.x, ny)) L.y = ny;
        }
        // הגענו? (או קרובים מספיק)
        if (L.task) {
          const a = approach(S, L.task);
          const near = L.task.k === 'parrot' ? dist(L.x, L.y - 40, S.parrot.x, S.parrot.y) < 80 : dist(L.x, L.y, a.x, a.y) < (L.task.k === 'kid' ? REACH : 26);
          if (near) { if (L.task.k === 'kid' || L.task.k === 'grandpa') L.shush = 0.7; doTask(g); }
          else if (!L.path || !L.path.length) { L.path = route(L.x, L.y, a.x, a.y); }
          if (L.task && L.task.k === 'parrot' && !S.parrot.out) L.task = null;
        }
        if (g.hit('Space') || g.hit('Enter')) act.interact(g);
        // רעש
        const noise = stepNoise(g);
        S.meter = g.clamp(S.meter + (noise * 2.9 - 5.5) * DT, 0, 100);
        S.peak = Math.max(S.peak, S.meter);
        const left = S.cfg.time - S.time;
        if (S.meter >= 100) {
          S.phase = 'lose'; S.endT = 1.6;
          g.msg(g.t('tooLoud'), 1800, '#ff8a8a'); g.shake(10); g.flash('#ff3b3b', 0.35);
          g.noise({ filter: 'highpass', f: 3000, f2: 1800, dur: 1.2, vol: 0.2 });
        } else if (left <= 0) {
          S.phase = 'win'; S.endT = 1.4;
          g.msg(g.t('closing'), 1600, '#9dffa8');
          for (const k of S.kids) k.st = 'quiet';
          S.phone.ring = false; S.win.open = false; S.grandpa.snore = 0;
          if (S.parrot.out) catchParrot(g);
        }
        if (left <= 10 && left > 0 && Math.floor(left) !== Math.floor(left + DT)) g.sfx('tick');
      } else if ((S.endT -= DT) <= 0 && g.state === 'play') {
        const txt = g.t('peak', { n: Math.round(S.peak) });
        if (S.phase === 'win') g.completeLevel(S.peak < 55 ? 3 : S.peak < 80 ? 2 : 1, { text: txt });
        else g.end({ result: 'lose', score: null, title: g.t('tooLoud'), text: txt });
      }
      g.hud([[g.t('level'), S.level + '/' + LEVELS, '#9dd9ff'], [g.t('time'), Math.max(0, Math.ceil(S.cfg.time - S.time))], [g.t('score'), g.score, '#ffd166']]);
    },

    bot(g) { botStep(g); },

    onPointer(g, type, p) {
      if (type !== 'down' || g.s.phase !== 'play') return;
      act.go(g, hitTest(g.s, p));
    },

    draw(g, ctx) { drawScene(g, ctx, g.s, g.s.t); },

    cover(ctx, w, h, k) {
      const S = { t: 1.2, meter: 62, cfg: { parrot: true }, win: { open: true }, phone: { ring: true }, grandpa: { on: true, snore: 0.8 }, parrot: { out: true, x: 470, y: 250, face: -1, perch: 0 },
        lib: { x: 330, y: 400, carry: [{ c: 0 }, { c: 2 }], task: { k: 'parrot' }, moving: true, shush: 0 }, books: [{ x: 160, y: 380, c: 1, rot: 0.4, fall: 0 }, { x: 640, y: 420, c: 0, rot: -0.3, fall: 0 }], marker: null, kids: [] };
      const ss = seats();
      [[0, 'loud'], [1, 'chat'], [2, 'chat'], [3, 'quiet'], [5, 'loud'], [6, 'quiet'], [7, 'chat']].forEach(([i, st], j) => S.kids.push({ seat: ss[i], x: ss[i].x, y: ss[i].y, look: KIDLOOKS[j], st, t: 0, ph: j * 0.3, blush: 0 }));
      ctx.save(); ctx.scale(w / 800, h / 570);
      ctx.translate(0, -30);
      drawScene(k, ctx, S, 1.2);
      ctx.restore();
      k.text(ctx, k.t('shh'), w * 0.36, h * 0.42, { size: 56, color: '#bfe3ff', stroke: 'rgba(40,20,70,.7)', strokeW: 8 });
    },
  });
})();
