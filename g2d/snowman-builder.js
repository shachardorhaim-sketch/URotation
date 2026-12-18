// ============================================================
//  בונים בובת שלג — משחק 2D של URotation (המנוע: g2d/kit.js)
//  חצר מושלגת במבט מלמעלה. מגלגלים כדורי שלג (הם גדלים כשעוברים על שלג טרי ומשאירים
//  שביל של דשא), דוחפים אותם לעיגול הבנייה — גדול, בינוני, קטן — ואז מביאים קישוטים
//  לפי הכרטיס על לוח המודעות: גזר, פחם, צעיף, כובע... השמש עולה, ואם היא מגיעה
//  לצהריים לפני שבובת השלג מוכנה — הכול נמס. 15 שלבים עם כוכבים לפי הזמן שנשאר.
// ============================================================
(function () {
  'use strict';
  const DT = 1 / 60;
  const LEVELS = 15;
  const C = 20, COLS = 40, ROWS = 27, TOP = 60;   // משבצות שלג: החצר בין y=60 ל-600
  const KID_R = 14;
  const SIZE = { S: [14, 24], M: [24, 36], L: [36, 99] };
  const AIM = { S: 19, M: 30, L: 42 };
  const MAX_R = 54;
  const BOARD = { x: 6, y: 66, w: 176, h: 196 };
  const BTN_NEW = { x: 44, y: 556, r: 30 }, BTN_X = { x: 112, y: 556, r: 26 };
  const ITEMS = ['coal', 'carrot', 'buttons', 'arms', 'tophat', 'beanie', 'bucket', 'scarfR', 'scarfB'];
  const HATS = ['tophat', 'beanie', 'bucket'], SCARVES = ['scarfR', 'scarfB'];
  const classOf = r => (r < SIZE.S[0] ? null : r < SIZE.M[0] ? 'S' : r < SIZE.L[0] ? 'M' : 'L');
  const dist = (a, b, c, d) => Math.hypot(c - a, d - b);

  const TXT = {
    he: { title: 'בונים בובת שלג', help: ['חצים או WASD — ללכת. נכנסים בכדור שלג כדי לגלגל אותו', 'רווח — כדור שלג חדש. על שלג טרי הכדור גדל!', 'דחוף לעיגול: קודם גדול, אחר כך בינוני, ואז קטן (המסגרת ירוקה כשהגודל נכון)', 'הבא את הקישוטים מהכרטיס. X — להניח חפץ או לפרק כדור', 'מהר! כשהשמש מגיעה לצהריים הכול נמס'], helpTouch: ['החזק על החצר כדי ללכת לשם, או השתמש בחצים. נכנסים בכדור כדי לגלגל', '❄ — כדור שלג חדש. על שלג טרי הכדור גדל!', 'דחוף לעיגול: קודם גדול, אחר כך בינוני, ואז קטן (המסגרת ירוקה כשהגודל נכון)', 'הבא את הקישוטים מהכרטיס. ✋ — להניח חפץ או לפרק כדור', 'מהר! כשהשמש מגיעה לצהריים הכול נמס'], order: 'ההזמנה', tooBig: 'גדול מדי!', tooSmall: 'קטן מדי — גלגל עוד!', notOnCard: 'זה לא בכרטיס!', buildFirst: 'קודם בונים את בובת השלג!', noSnow: 'אין פה שלג', melted: 'השמש המיסה הכול…', done: 'בובת השלג התעוררה!', hasHat: 'כבר יש כובע', hasScarf: 'כבר יש צעיף', left: 'נשאר', lvN: 'שלב {n}', next: 'עכשיו: כדור {s}', sz_S: 'קטן', sz_M: 'בינוני', sz_L: 'גדול', decor: 'עכשיו: קישוטים!' },
    en: { title: 'Snowman Builder', help: ['Arrows or WASD — walk. Walk into a snowball to roll it', 'Space — new snowball. On fresh snow it grows!', 'Push into the circle: big first, then medium, then small (the outline turns green when the size is right)', 'Bring the decorations on the card. X — drop an item or break a ball', 'Hurry! When the sun reaches noon, everything melts'], helpTouch: ['Hold on the yard to walk there, or use the arrows. Walk into a ball to roll it', '❄ — new snowball. On fresh snow it grows!', 'Push into the circle: big first, then medium, then small (the outline turns green when the size is right)', 'Bring the decorations on the card. ✋ — drop an item or break a ball', 'Hurry! When the sun reaches noon, everything melts'], order: 'Order', tooBig: 'Too big!', tooSmall: 'Too small — roll it more!', notOnCard: "That's not on the card!", buildFirst: 'Build the snowman first!', noSnow: 'No snow here', melted: 'The sun melted everything…', done: 'The snowman came alive!', hasHat: 'Already has a hat', hasScarf: 'Already has a scarf', left: 'Left', lvN: 'Level {n}', next: 'Now: a {s} ball', sz_S: 'small', sz_M: 'medium', sz_L: 'big', decor: 'Now: decorations!' },
    ar: { title: 'رجل الثلج', help: ['الأسهم أو WASD — للمشي. ادخل في كرة الثلج لتدحرجها', 'المسافة — كرة ثلج جديدة. على الثلج الطازج تكبر!', 'ادفعها إلى الدائرة: الكبيرة أولاً ثم المتوسطة ثم الصغيرة (يصبح الإطار أخضر عندما يكون الحجم صحيحاً)', 'أحضر الزينة التي في البطاقة. X — ضع الشيء أو فكّك الكرة', 'أسرع! عندما تصل الشمس إلى الظهر يذوب كل شيء'], helpTouch: ['اضغط مطولاً على الساحة لتمشي إليها، أو استخدم الأسهم', '❄ — كرة ثلج جديدة. على الثلج الطازج تكبر!', 'ادفعها إلى الدائرة: الكبيرة أولاً ثم المتوسطة ثم الصغيرة', 'أحضر الزينة التي في البطاقة. ✋ — ضع الشيء أو فكّك الكرة', 'أسرع! عندما تصل الشمس إلى الظهر يذوب كل شيء'], order: 'الطلب', tooBig: 'كبيرة جداً!', tooSmall: 'صغيرة جداً — دحرجها أكثر!', notOnCard: 'هذا ليس في البطاقة!', buildFirst: 'ابنِ رجل الثلج أولاً!', noSnow: 'لا يوجد ثلج هنا', melted: 'الشمس أذابت كل شيء…', done: 'رجل الثلج استيقظ!', hasHat: 'لديه قبعة بالفعل', hasScarf: 'لديه وشاح بالفعل', left: 'بقي', lvN: 'المرحلة {n}', next: 'الآن: كرة {s}', sz_S: 'صغيرة', sz_M: 'متوسطة', sz_L: 'كبيرة', decor: 'الآن: الزينة!' },
    es: { title: 'Muñeco de Nieve', help: ['Flechas o WASD — caminar. Choca con una bola para rodarla', 'Espacio — bola nueva. ¡Sobre nieve fresca crece!', 'Empújala al círculo: primero grande, luego mediana y luego pequeña (el borde se pone verde con el tamaño correcto)', 'Trae los adornos de la tarjeta. X — soltar objeto o romper bola', '¡Rápido! Cuando el sol llega al mediodía, todo se derrite'], helpTouch: ['Mantén pulsado el patio para caminar allí, o usa las flechas', '❄ — bola nueva. ¡Sobre nieve fresca crece!', 'Empújala al círculo: primero grande, luego mediana y luego pequeña', 'Trae los adornos de la tarjeta. ✋ — soltar objeto o romper bola', '¡Rápido! Cuando el sol llega al mediodía, todo se derrite'], order: 'Pedido', tooBig: '¡Demasiado grande!', tooSmall: 'Muy pequeña: ¡rueda más!', notOnCard: '¡Eso no está en la tarjeta!', buildFirst: '¡Primero arma el muñeco!', noSnow: 'Aquí no hay nieve', melted: 'El sol lo derritió todo…', done: '¡El muñeco cobró vida!', hasHat: 'Ya tiene gorro', hasScarf: 'Ya tiene bufanda', left: 'Quedan', lvN: 'Nivel {n}', next: 'Ahora: bola {s}', sz_S: 'pequeña', sz_M: 'mediana', sz_L: 'grande', decor: '¡Ahora: adornos!' },
    fr: { title: 'Le Bonhomme de Neige', help: ['Flèches ou WASD — marcher. Fonce dans une boule pour la rouler', 'Espace — nouvelle boule. Sur la neige fraîche, elle grossit !', 'Pousse-la dans le cercle : la grosse, puis la moyenne, puis la petite (le contour devient vert à la bonne taille)', 'Apporte les décorations de la carte. X — poser un objet ou casser une boule', 'Vite ! Quand le soleil atteint midi, tout fond'], helpTouch: ['Reste appuyé sur la cour pour y marcher, ou utilise les flèches', '❄ — nouvelle boule. Sur la neige fraîche, elle grossit !', 'Pousse-la dans le cercle : la grosse, puis la moyenne, puis la petite', 'Apporte les décorations de la carte. ✋ — poser un objet ou casser une boule', 'Vite ! Quand le soleil atteint midi, tout fond'], order: 'Commande', tooBig: 'Trop grosse !', tooSmall: 'Trop petite — roule encore !', notOnCard: 'Ce n’est pas sur la carte !', buildFirst: 'Construis d’abord le bonhomme !', noSnow: 'Pas de neige ici', melted: 'Le soleil a tout fait fondre…', done: 'Le bonhomme s’est réveillé !', hasHat: 'Il a déjà un chapeau', hasScarf: 'Il a déjà une écharpe', left: 'Reste', lvN: 'Niveau {n}', next: 'Maintenant : boule {s}', sz_S: 'petite', sz_M: 'moyenne', sz_L: 'grosse', decor: 'Maintenant : les décorations !' },
    pt: { title: 'Boneco de Neve', help: ['Setas ou WASD — andar. Encoste numa bola para rolá-la', 'Espaço — bola nova. Na neve fresca ela cresce!', 'Empurre para o círculo: primeiro a grande, depois a média e depois a pequena (o contorno fica verde no tamanho certo)', 'Traga os enfeites do cartão. X — largar objeto ou desfazer bola', 'Rápido! Quando o sol chega ao meio-dia, tudo derrete'], helpTouch: ['Segure no quintal para andar até lá, ou use as setas', '❄ — bola nova. Na neve fresca ela cresce!', 'Empurre para o círculo: primeiro a grande, depois a média e depois a pequena', 'Traga os enfeites do cartão. ✋ — largar objeto ou desfazer bola', 'Rápido! Quando o sol chega ao meio-dia, tudo derrete'], order: 'Pedido', tooBig: 'Grande demais!', tooSmall: 'Pequena demais — role mais!', notOnCard: 'Isso não está no cartão!', buildFirst: 'Primeiro monte o boneco!', noSnow: 'Aqui não tem neve', melted: 'O sol derreteu tudo…', done: 'O boneco ganhou vida!', hasHat: 'Já tem chapéu', hasScarf: 'Já tem cachecol', left: 'Faltam', lvN: 'Fase {n}', next: 'Agora: bola {s}', sz_S: 'pequena', sz_M: 'média', sz_L: 'grande', decor: 'Agora: enfeites!' },
    ru: { title: 'Снеговик', help: ['Стрелки или WASD — ходить. Толкай снежный ком, чтобы катить', 'Пробел — новый ком. На свежем снегу он растёт!', 'Закати в круг: сначала большой, потом средний, потом маленький (обводка зелёная, если размер верный)', 'Принеси украшения с карточки. X — положить вещь или разбить ком', 'Скорее! Когда солнце дойдёт до полудня, всё растает'], helpTouch: ['Держи палец на дворе, чтобы идти туда, или жми стрелки', '❄ — новый ком. На свежем снегу он растёт!', 'Закати в круг: сначала большой, потом средний, потом маленький', 'Принеси украшения с карточки. ✋ — положить вещь или разбить ком', 'Скорее! Когда солнце дойдёт до полудня, всё растает'], order: 'Заказ', tooBig: 'Слишком большой!', tooSmall: 'Маловат — покатай ещё!', notOnCard: 'Этого нет на карточке!', buildFirst: 'Сначала слепи снеговика!', noSnow: 'Здесь нет снега', melted: 'Солнце всё растопило…', done: 'Снеговик ожил!', hasHat: 'Шапка уже есть', hasScarf: 'Шарф уже есть', left: 'Осталось', lvN: 'Уровень {n}', next: 'Теперь: {s} ком', sz_S: 'маленький', sz_M: 'средний', sz_L: 'большой', decor: 'Теперь: украшения!' },
    de: { title: 'Schneemann bauen', help: ['Pfeile oder WASD — laufen. Lauf gegen eine Kugel, um sie zu rollen', 'Leertaste — neue Schneekugel. Auf frischem Schnee wächst sie!', 'Schieb sie in den Kreis: erst groß, dann mittel, dann klein (der Rand wird grün, wenn die Größe stimmt)', 'Bring die Deko von der Karte. X — Ding ablegen oder Kugel zerbrechen', 'Schnell! Wenn die Sonne Mittag erreicht, schmilzt alles'], helpTouch: ['Halte auf den Hof, um dorthin zu laufen, oder nutze die Pfeile', '❄ — neue Schneekugel. Auf frischem Schnee wächst sie!', 'Schieb sie in den Kreis: erst groß, dann mittel, dann klein', 'Bring die Deko von der Karte. ✋ — Ding ablegen oder Kugel zerbrechen', 'Schnell! Wenn die Sonne Mittag erreicht, schmilzt alles'], order: 'Bestellung', tooBig: 'Zu groß!', tooSmall: 'Zu klein — roll weiter!', notOnCard: 'Das steht nicht auf der Karte!', buildFirst: 'Bau zuerst den Schneemann!', noSnow: 'Hier liegt kein Schnee', melted: 'Die Sonne hat alles geschmolzen…', done: 'Der Schneemann ist erwacht!', hasHat: 'Hat schon einen Hut', hasScarf: 'Hat schon einen Schal', left: 'Übrig', lvN: 'Level {n}', next: 'Jetzt: {s} Kugel', sz_S: 'kleine', sz_M: 'mittlere', sz_L: 'große', decor: 'Jetzt: Deko!' },
  };

  // ---------- בניית שלב ----------
  function makeLevel(n) {
    const R = GK.U.seeded(n * 7919 + 101);
    const balls = n <= 2 ? ['L', 'S'] : n === 3 ? ['L', 'M'] : ['L', 'M', 'S'];
    // קישוטים: תמיד עיניים, ואחר כך עוד לפי השלב
    const pool = ['carrot', 'buttons', 'arms', HATS[Math.floor(R() * 3)], SCARVES[Math.floor(R() * 2)]];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const nItems = Math.min(1 + Math.ceil(n / 2), 6);
    const items = ['coal', ...pool.slice(0, nItems - 1)];
    const extra = [];
    const nExtra = Math.min(Math.floor((n - 1) / 3), 3);
    const others = ITEMS.filter(x => !items.includes(x));
    for (let i = 0; i < nExtra && others.length; i++) extra.push(others.splice(Math.floor(R() * others.length), 1)[0]);
    const time = Math.max(110, 170 - n * 4) + balls.length * 10;
    const patchy = n >= 4;
    const nTrees = Math.min(3 + Math.floor(n / 3), 7);
    const spot = { x: 420 + Math.round((R() - 0.5) * 160), y: 330 + Math.round((R() - 0.5) * 120) };
    return { R, balls, items, extra, time, patchy, nTrees, spot };
  }

  function buildYard(g, n) {
    const L = makeLevel(n), R = L.R;
    const S = g.s;
    S.order = { balls: L.balls, items: L.items };
    S.spot = L.spot; S.timeMax = L.time;
    S.snow = new Float32Array(COLS * ROWS); S.base = new Float32Array(COLS * ROWS);
    // שלג: מלא בשלבים הראשונים, כתמים בהמשך
    const blobs = [];
    if (L.patchy) for (let i = 0; i < 6 + Math.floor(n / 3); i++) blobs.push({ x: 200 + R() * 580, y: 90 + R() * 490, r: 90 + R() * 80 });
    for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) {
      const x = cx * C + C / 2, y = TOP + cy * C + C / 2;
      let s = 1;
      if (L.patchy) { s = 0.24; for (const b of blobs) { const d = dist(x, y, b.x, b.y); if (d < b.r) s = Math.max(s, Math.min(1, (b.r - d) / 40 + 0.2)); } }
      if (x < BOARD.x + BOARD.w + 10 && y < BOARD.y + BOARD.h + 10) s = 0.2;
      s *= 0.85 + R() * 0.15;
      S.snow[cy * COLS + cx] = S.base[cy * COLS + cx] = s;
    }
    // עצים
    S.trees = [];
    for (let tries = 0; S.trees.length < L.nTrees && tries < 400; tries++) {
      const x = 40 + R() * 720, y = 110 + R() * 460;
      if (dist(x, y, S.spot.x, S.spot.y) < 130) continue;
      if (x < BOARD.x + BOARD.w + 40 && y < BOARD.y + BOARD.h + 40) continue;
      if (x < 160 && y > 500) continue;
      if (S.trees.some(t => dist(x, y, t.x, t.y) < 90)) continue;
      S.trees.push({ x, y, r: 20, s: 0.85 + R() * 0.35 });
    }
    // קישוטים בחצר
    S.items = [];
    for (const type of [...L.items, ...L.extra]) placeItem(g, type, R);
    S.kid = { x: S.spot.x - 120, y: S.spot.y + 60, vx: 0, vy: 0, face: 0, carry: null, step: 0 };
    if (blocked(S, S.kid.x, S.kid.y, KID_R)) { S.kid.x = S.spot.x; S.kid.y = S.spot.y + 90; }
  }
  function placeItem(g, type, R) {
    const S = g.s;
    for (let tries = 0; tries < 300; tries++) {
      const x = 220 + (R ? R() : Math.random()) * 550, y = 100 + (R ? R() : Math.random()) * 470;
      if (dist(x, y, S.spot.x, S.spot.y) < 100) continue;
      if (blocked(S, x, y, 16) || S.items.some(it => dist(x, y, it.x, it.y) < 60)) continue;
      S.items.push({ x, y, type, ph: Math.random() * 6 });
      return;
    }
    S.items.push({ x: 700, y: 520, type, ph: 0 });
  }

  // ---------- התנגשויות ----------
  function blocked(S, x, y, r, skipStack) {
    if (x < r + 4 || x > 796 - r || y < TOP + r * 0.6 || y > 596 - r * 0.4) return true;
    if (x + r > BOARD.x && x - r < BOARD.x + BOARD.w && y + r * 0.5 > BOARD.y && y - r * 0.5 < BOARD.y + BOARD.h) return true;
    for (const t of S.trees) if (dist(x, y, t.x, t.y) < r + t.r) return true;
    if (!skipStack && S.stack.length && dist(x, y, S.spot.x, S.spot.y) < r + S.stack[0] * 0.95) return true;
    return false;
  }
  const cellAt = (x, y) => { const cx = Math.floor(x / C), cy = Math.floor((y - TOP) / C); return cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS ? cy * COLS + cx : -1; };
  const snowAt = (S, x, y) => { const i = cellAt(x, y); return i < 0 ? 0 : S.snow[i]; };

  // ---------- פעולות השחקן ----------
  function touching(S) {
    const k = S.kid;
    let best = null, bd = 1e9;
    for (const b of S.balls) { const d = dist(k.x, k.y, b.x, b.y) - b.r - KID_R; if (d < 10 && d < bd) { bd = d; best = b; } }
    return best;
  }
  const act = {
    newBall(g) {
      const S = g.s, k = S.kid;
      if (S.phase !== 'play') return;
      if (S.balls.length >= 4) { g.sfx('error'); return; }
      const fx = Math.cos(k.face), fy = Math.sin(k.face), x = k.x + fx * (KID_R + 16), y = k.y + fy * (KID_R + 16);
      if (snowAt(S, x, y) < 0.3) { g.msg(g.t('noSnow'), 900, '#cfe8ff'); g.sfx('error'); return; }
      if (blocked(S, x, y, 12) || S.balls.some(b => dist(x, y, b.x, b.y) < b.r + 14)) { g.sfx('error'); return; }
      S.balls.push({ x, y, r: 12, rot: 0, moved: 0, wob: 0, cell: -1, cs: 0 });
      g.sfx('pop', { p: 0.7 });
      g.burst(x, y - 8, { n: 10, color: ['#fff', '#dff1ff'], speed: 2, life: 22 });
    },
    drop(g) {
      const S = g.s, k = S.kid;
      if (S.phase !== 'play') return;
      const b = touching(S);
      if (b) {   // מפרקים כדור: השלג חוזר לקרקע
        S.balls.splice(S.balls.indexOf(b), 1);
        const i = cellAt(b.x, b.y);
        if (i >= 0) S.snow[i] = Math.min(1, S.snow[i] + 0.6);
        S.snowDirty = true;
        g.burst(b.x, b.y - b.r * 0.8, { n: 26, color: ['#fff', '#e5f3ff', '#cfe6ff'], speed: 3 + b.r / 12, life: 34 });
        g.sfx('break', { p: 0.6 });
        return;
      }
      if (k.carry) {
        S.items.push({ x: k.x + Math.cos(k.face) * 24, y: k.y + Math.sin(k.face) * 24, type: k.carry, ph: 0, cool: 1 });
        k.carry = null; g.sfx('place');
      }
    },
  };

  function tryDecorate(g) {
    const S = g.s, k = S.kid, it = k.carry;
    if (!it || !S.stack.length) return;
    if (dist(k.x, k.y, S.spot.x, S.spot.y) > S.stack[0] + KID_R + 16) return;
    if (S.stack.length < S.order.balls.length) { if (S.warnT <= 0) { g.msg(g.t('buildFirst'), 1000, '#cfe8ff'); S.warnT = 1.5; } return; }
    const top = S.spot;
    if (!S.order.items.includes(it)) {
      g.msg(g.t('notOnCard'), 1000, '#ffb3a8'); g.sfx('error');
      S.items.push({ x: k.x - Math.cos(k.face) * 34, y: k.y - Math.sin(k.face) * 34, type: it, ph: 0, cool: 1.5 });
      k.carry = null;
      return;
    }
    S.decor.push(it); k.carry = null;
    g.sfx('score', { p: 1 + S.decor.length * 0.06 });
    g.burst(top.x, top.y - 120, { n: 18, color: ['#ffd166', '#fff', '#8fd3ff'], speed: 3, life: 30 });
    if (S.decor.length >= S.order.items.length) win(g);
  }

  function placeBall(g, b) {
    const S = g.s, need = S.order.balls[S.stack.length], cl = classOf(b.r);
    if (cl === need) {
      S.balls.splice(S.balls.indexOf(b), 1);
      S.stack.push(b.r); S.lift = 1;
      g.sfx('place', { p: 0.8 + S.stack.length * 0.15 });
      g.sfx('pop');
      g.shake(3);
      g.burst(S.spot.x, S.spot.y - 30, { n: 20, color: ['#fff', '#dff1ff'], speed: 3, life: 30 });
      if (S.stack.length === S.order.balls.length) g.msg(g.t('decor'), 1300, '#ffd166');
      else g.msg(g.t('next', { s: g.t('sz_' + S.order.balls[S.stack.length]) }), 1100, '#cfe8ff');
      return;
    }
    // דוחה את הכדור החוצה
    const big = cl && (cl === 'L' || (cl === 'M' && need === 'S'));
    if (S.warnT <= 0) { g.msg(g.t(big ? 'tooBig' : 'tooSmall'), 1000, '#ffb3a8'); g.sfx('bounce'); S.warnT = 1.2; }
    const dx = b.x - S.spot.x, dy = b.y - S.spot.y, d = Math.hypot(dx, dy) || 1;
    const want = (S.stack.length ? S.stack[0] : 26) + b.r + 14;
    const nx = S.spot.x + dx / d * want, ny = S.spot.y + dy / d * want;
    if (!blocked(S, nx, ny, b.r)) { b.x = nx; b.y = ny; }
    b.wob = 1;
  }

  function win(g) {
    const S = g.s;
    if (S.phase !== 'play') return;
    S.phase = 'won'; S.endT = 2.4;
    g.sfx('win'); g.flash('#ffffff', 0.25);
    g.msg(g.t('done'), 1800, '#9dffa8');
    for (let i = 0; i < 4; i++) g.after(i * 0.25, () => g.burst(S.spot.x + g.rnd(-60, 60), S.spot.y - 140, { n: 26, color: ['#ff5a5a', '#ffd166', '#4aa8ff', '#9dffa8', '#fff'], speed: 5, life: 50, shape: 'square' }));
  }

  // ---------- תנועה ----------
  function moveKid(g, inx, iny) {
    const S = g.s, k = S.kid;
    const m = Math.hypot(inx, iny);
    if (m > 1) { inx /= m; iny /= m; }
    const pushing = touching(S);
    const spd = 180 / (1 + (pushing ? pushing.r / 70 : 0)) * (k.carry ? 0.92 : 1);
    k.vx += (inx * spd - k.vx) * 0.3; k.vy += (iny * spd - k.vy) * 0.3;
    if (m > 0.1) { k.face = Math.atan2(iny, inx); k.step += DT * 10; }
    const ox = k.x, oy = k.y;
    let nx = k.x + k.vx * DT, ny = k.y + k.vy * DT;
    if (!blocked(S, nx, k.y, KID_R)) k.x = nx; else k.vx *= 0.3;
    if (!blocked(S, k.x, ny, KID_R)) k.y = ny; else k.vy *= 0.3;
    // דחיפת כדורים
    for (const b of S.balls) {
      const dx = b.x - k.x, dy = b.y - k.y, d = Math.hypot(dx, dy) || 0.01, minD = KID_R + b.r * 0.92;
      if (d >= minD) continue;
      const push = minD - d, ux = dx / d, uy = dy / d;
      const bx = b.x + ux * push, by = b.y + uy * push;
      // נכנס לעיגול הבנייה?
      const zone = S.stack.length ? S.stack[0] * 0.95 + b.r : 26;
      if (S.stack.length < S.order.balls.length && dist(bx, by, S.spot.x, S.spot.y) < zone) { placeBall(g, b); if (!S.balls.includes(b)) continue; }
      if (!blocked(S, bx, by, b.r) && !S.balls.some(o => o !== b && dist(bx, by, o.x, o.y) < o.r + b.r)) {
        const moved = Math.hypot(bx - b.x, by - b.y);
        b.x = bx; b.y = by; b.rot += moved / Math.max(8, b.r);
        roll(g, b, moved);
      } else { k.x -= ux * push; k.y -= uy * push; k.vx *= 0.5; k.vy *= 0.5; }
    }
    S.moved += Math.hypot(k.x - ox, k.y - oy);
    // הרמת קישוטים
    if (!k.carry) for (let i = 0; i < S.items.length; i++) {
      const it = S.items[i];
      if (it.cool > 0) continue;
      if (dist(k.x, k.y, it.x, it.y) < KID_R + 16) { k.carry = it.type; S.items.splice(i, 1); g.sfx('coin', { p: 0.9 }); break; }
    }
    tryDecorate(g);
  }
  function roll(g, b, d) {
    const S = g.s, i = cellAt(b.x, b.y);
    if (i < 0) return;
    if (i !== b.cell) {   // נכנסים למשבצת חדשה: לוקחים ממנה את השלג פעם אחת ומשאירים שביל
      b.cell = i; b.cs = S.snow[i];
      const rr = Math.max(1, Math.round(b.r * 0.45 / C));
      const cx0 = i % COLS, cy0 = Math.floor(i / COLS);
      for (let yy = -rr; yy <= rr; yy++) for (let xx = -rr; xx <= rr; xx++) {
        const cx = cx0 + xx, cy = cy0 + yy;
        if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS || xx * xx + yy * yy > rr * rr + 1) continue;
        const j = cy * COLS + cx;
        S.snow[j] = Math.max(0, S.snow[j] - (xx || yy ? 0.35 : 0.6));
      }
      S.snowDirty = true;
    }
    if (b.cs > 0.12 && b.r < MAX_R) {
      b.r = Math.min(MAX_R, Math.sqrt(b.r * b.r + d * b.cs * 2.1));
      if ((S.crunchT -= d) <= 0) { S.crunchT = 26; g.noise({ filter: 'bandpass', f: 1500 + Math.random() * 500, f2: 700, dur: 0.07, vol: 0.06, q: 1.2 }); }
    }
  }

  // ---------- בוט: מגלגל, מכוון לעיגול ומביא קישוטים ----------
  function botStep(g) {
    const S = g.s, k = S.kid, B = S.bot;
    B.last = B.in; B.in = { x: 0, y: 0 };
    if (S.phase !== 'play') return;
    if ((B.cool -= DT) > 0) return;
    // נתקע? זז קצת הצידה
    if (B.jig > 0) { B.jig -= DT; B.in = { x: Math.cos(B.jigA), y: Math.sin(B.jigA) }; return; }
    B.stuck = Math.hypot(k.x - B.lx, k.y - B.ly) < 0.6 ? B.stuck + DT : 0;
    B.lx = k.x; B.ly = k.y;
    if (B.stuck > 0.8) { B.stuck = 0; B.jig = 0.5; B.jigA = Math.random() * 6.28; B.wp = null; return; }
    const walk = (x, y) => { const dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy) || 1; B.in = { x: dx / d, y: dy / d }; return d; };
    if (S.stack.length < S.order.balls.length) {
      const need = S.order.balls[S.stack.length], [lo, hi] = SIZE[need];
      let b = S.balls.filter(x => x.r < hi).sort((a, c) => dist(k.x, k.y, a.x, a.y) - dist(k.x, k.y, c.x, c.y))[0];
      const tooBig = S.balls.find(x => x.r >= hi && dist(k.x, k.y, x.x, x.y) < x.r + KID_R + 8);
      if (tooBig && !b) { act.drop(g); B.cool = 0.2; return; }
      if (!b) {
        if (S.balls.length >= 4) { const far = S.balls[0]; if (walk(far.x, far.y) < far.r + KID_R + 6) { act.drop(g); B.cool = 0.2; } return; }
        { const fx = k.x + Math.cos(k.face) * 30, fy = k.y + Math.sin(k.face) * 30; if (snowAt(S, fx, fy) > 0.5 && clearPath(S, fx, fy, fx + Math.cos(k.face) * 120, fy + Math.sin(k.face) * 120, 30)) { act.newBall(g); B.cool = 0.25; B.dir = k.face; return; } }
        // מחפשים שלג טרי
        if (!B.snowP || snowAt(S, B.snowP.x, B.snowP.y) < 0.5 || dist(k.x, k.y, B.snowP.x, B.snowP.y) < 12) B.snowP = freshSpot(S, k.x, k.y, 60, 260, 30);
        if (B.snowP) walk(B.snowP.x, B.snowP.y);
        return;
      }
      const aim = Math.min(AIM[need], hi - 3);
      // הכדור לא זז כמה זמן? עוקפים את המכשול דרך נקודה בצד
      if (B.ball !== b) B.fails = 0;
      if (B.ball === b && Math.hypot(b.x - B.bx, b.y - B.by) < 0.5) { const dd = dist(k.x, k.y, b.x, b.y); if (dd < b.r + KID_R + 4 && (B.last.x * (b.x - k.x) + B.last.y * (b.y - k.y)) / dd > 0.75) B.still += DT; } else B.still = 0;
      B.ball = b; B.bx = b.x; B.by = b.y;
      // תקוע לגמרי ליד עץ: מפרקים ומתחילים כדור חדש
      if (B.fails >= 3) {
        if (walk(b.x, b.y) < b.r + KID_R + 8) { act.drop(g); B.fails = 0; B.cool = 0.3; }
        return;
      }
      if (B.still > 1.2) { B.still = 0; B.fails++; const a = Math.atan2(340 - b.y, 480 - b.x) + (Math.random() - 0.5) * 2.4; B.detour = { x: g.clamp(b.x + Math.cos(a) * 120, 220, 760), y: g.clamp(b.y + Math.sin(a) * 120, 110, 560) }; B.detT = 2.5; B.wp = null; }
      if (B.detour && (B.detT -= DT) > 0 && dist(b.x, b.y, B.detour.x, B.detour.y) > 30) { push(S, b, B.detour.x, B.detour.y, walk); return; }
      B.detour = null;
      if (b.r < Math.max(lo + 1, aim - 1)) {
        if (!B.wp || B.wpBall !== b || dist(b.x, b.y, B.wp.x, B.wp.y) < 30 || snowAt(S, B.wp.x, B.wp.y) < 0.3 || (B.wpT -= DT) <= 0) { B.wp = freshSpot(S, b.x, b.y, 160, 380, b.r, B.dir) || { x: 300 + Math.random() * 400, y: 150 + Math.random() * 380 }; B.wpBall = b; B.wpT = 6; B.dir = Math.atan2(B.wp.y - b.y, B.wp.x - b.x); }
        push(S, b, B.wp.x, B.wp.y, walk);
      } else {
        // הדרך לעיגול חסומה? דרך נקודת ביניים פנויה
        if (B.via && (dist(b.x, b.y, B.via.x, B.via.y) < 30 || B.viaBall !== b)) B.via = null;
        if (!B.via && !clearPath(S, b.x, b.y, S.spot.x, S.spot.y, b.r)) {
          let best = null, bl = 1e9;
          for (let i = 0; i < 60; i++) {
            const x = 220 + Math.random() * 560, y = 100 + Math.random() * 470;
            if (!clearPath(S, b.x, b.y, x, y, b.r) || !clearPath(S, x, y, S.spot.x, S.spot.y, b.r)) continue;
            const l = dist(b.x, b.y, x, y) + dist(x, y, S.spot.x, S.spot.y);
            if (l < bl) { bl = l; best = { x, y }; }
          }
          B.via = best; B.viaBall = b;
        }
        if (B.via) push(S, b, B.via.x, B.via.y, walk); else push(S, b, S.spot.x, S.spot.y, walk);
      }
      return;
    }
    // קישוטים
    if (k.carry) {
      if (!S.order.items.includes(k.carry) || S.decor.includes(k.carry)) { act.drop(g); B.cool = 0.3; return; }
      walk(S.spot.x + (k.x < S.spot.x ? -1 : 1) * (S.stack[0] + 10), S.spot.y + 10);
      return;
    }
    const want = S.items.filter(it => S.order.items.includes(it.type) && !S.decor.includes(it.type) && !(it.cool > 0)).sort((a, c) => dist(k.x, k.y, a.x, a.y) - dist(k.x, k.y, c.x, c.y))[0];
    if (want) walk(want.x, want.y);
  }
  function clearPath(S, x0, y0, x1, y1, r) {
    const n = Math.ceil(dist(x0, y0, x1, y1) / 15);
    for (let i = 1; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      if (dist(x, y, x1, y1) < r + 30 && x1 === S.spot.x && y1 === S.spot.y) break;
      if (blocked(S, x, y, r + 4, true)) return false;
    }
    return true;
  }
  function freshSpot(S, x0, y0, rMin, rMax, br, dir) {
    let best = null, bs = -1;
    for (let i = 0; i < 40; i++) {
      const a = dir != null && i < 30 ? dir + (Math.random() - 0.5) * 1.6 : Math.random() * 6.283, r = rMin + Math.random() * (rMax - rMin), x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r;
      if (blocked(S, x, y, (br || 14) + 10)) continue;
      if (dist(x, y, S.spot.x, S.spot.y) < 90) continue;
      if (!clearPath(S, x0, y0, x, y, (br || 14) + 6)) continue;
      const s = snowAt(S, x, y) + snowAt(S, (x + x0) / 2, (y + y0) / 2) * 0.6;
      if (s > bs) { bs = s; best = { x, y }; }
    }
    return best;
  }
  function push(S, b, tx, ty, walk) {
    const k = S.kid;
    const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const bx = b.x - ux * (b.r + KID_R + 3), by = b.y - uy * (b.r + KID_R + 3);
    const ahead = (k.x - b.x) * ux + (k.y - b.y) * uy;
    const off = dist(k.x, k.y, bx, by);
    if (off < 12) { const cx = (bx - k.x) / 12, cy = (by - k.y) / 12; const m = Math.hypot(ux + cx, uy + cy) || 1; S.bot.in = { x: (ux + cx) / m, y: (uy + cy) / m }; return; }
    if (ahead > -b.r * 0.5) {   // לעקוף את הכדור מהצד
      const px = -uy, py = ux, side = ((k.x - b.x) * px + (k.y - b.y) * py) >= 0 ? 1 : -1;
      const R = b.r + KID_R + 14;
      walk(b.x + px * side * R - ux * R * 0.6, b.y + py * side * R - uy * R * 0.6);
    } else walk(bx, by);
  }

  // ---------- ציור ----------
  function paintSnow(ctx, S) {
    ctx.fillStyle = '#6f8a5a'; ctx.fillRect(0, TOP, 800, 600 - TOP);
    const pass = (th, col, rk) => {
      ctx.fillStyle = col; ctx.beginPath();
      for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) {
        if (S.snow[cy * COLS + cx] < th) continue;
        const x = cx * C + C / 2, y = TOP + cy * C + C / 2;
        ctx.moveTo(x + C * rk, y); ctx.arc(x, y, C * rk, 0, Math.PI * 2);
      }
      ctx.fill();
    };
    pass(0.12, '#a3b8a3', 0.78); pass(0.3, '#c4d4de', 0.76); pass(0.55, '#e2edf7', 0.74); pass(0.8, '#f8fbff', 0.72);
  }
  function drawGround(g, ctx, S, t) {
    let cv = S.snowCv;
    if (cv === undefined) { try { cv = document.createElement('canvas'); cv.width = 800; cv.height = 600; if (!cv.getContext('2d')) cv = null; } catch (e) { cv = null; } S.snowCv = cv; S.snowDirty = true; }
    if (cv) {
      if (S.snowDirty && (!S.painted || (S.snowAge = (S.snowAge || 0) + 1) >= 4)) { S.snowAge = 0; S.painted = true; S.snowDirty = false; paintSnow(cv.getContext('2d'), S); }
      ctx.drawImage(cv, 0, TOP, 800, 600 - TOP, 0, TOP, 800, 600 - TOP);
    } else paintSnow(ctx, S);
    // ניצוצות קטנים על השלג
    ctx.fillStyle = 'rgba(160,200,255,.55)';
    for (let i = 0; i < 70; i++) { const x = (i * 137.5) % 800, y = TOP + ((i * 263.1) % (600 - TOP)); if (snowAt(S, x, y) > 0.6 && Math.sin(t * 2 + i) > 0.6) ctx.fillRect(x, y, 2, 2); }
  }
  function drawSky(g, ctx, S) {
    const p = S.timeMax ? Math.min(1, S.time / S.timeMax) : 0.3;
    const gr = ctx.createLinearGradient(0, 0, 0, TOP);
    gr.addColorStop(0, g.shade('#7ab6ff', p * 0.2)); gr.addColorStop(1, '#cfe6ff');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 800, TOP);
    // מסלול השמש והתקדמות
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.moveTo(220, 44); ctx.lineTo(780, 44); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,150,60,.5)'; ctx.fillRect(220, 41, 560 * p, 6);
    // שעון צהריים
    ctx.fillStyle = '#ff8a3a'; g.rr(ctx, 768, 30, 24, 28, 6); ctx.fill();
    g.text(ctx, '12', 780, 44, { size: 13, color: '#fff' });
    const sx = 220 + 560 * p, sy = 30;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 34);
    glow.addColorStop(0, 'rgba(255,230,120,.9)'); glow.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - 40, 0, 80, TOP);
    ctx.fillStyle = p > 0.8 ? '#ff9a3a' : '#ffd23f'; g.circle(ctx, sx, sy, 15); ctx.fill();
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + S.t; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * 19, sy + Math.sin(a) * 19); ctx.lineTo(sx + Math.cos(a) * 25, sy + Math.sin(a) * 25); ctx.stroke(); }
    // עננים
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const [x, y, r] of [[60, 22, 14], [80, 18, 18], [102, 24, 12], [400, 16, 10], [418, 12, 14], [436, 18, 9]]) { ctx.beginPath(); ctx.arc(x + Math.sin(S.t * 0.2) * 10, y, r, 0, Math.PI * 2); ctx.fill(); }
  }
  function drawTree(g, ctx, tr) {
    const { x, y } = tr, s = tr.s;
    ctx.fillStyle = 'rgba(40,60,90,.25)'; ctx.beginPath(); ctx.ellipse(x + 6, y + 4, 26 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b4226'; ctx.fillRect(x - 5 * s, y - 16 * s, 10 * s, 18 * s);
    for (let i = 0; i < 3; i++) {
      const w = (34 - i * 8) * s, yy = y - 12 * s - i * 22 * s;
      ctx.fillStyle = ['#2f7a4d', '#36885a', '#3f9966'][i];
      ctx.beginPath(); ctx.moveTo(x - w, yy); ctx.lineTo(x, yy - 34 * s); ctx.lineTo(x + w, yy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4f9ff';
      ctx.beginPath(); ctx.moveTo(x - w * 0.45, yy - 18 * s); ctx.lineTo(x, yy - 34 * s); ctx.lineTo(x + w * 0.45, yy - 18 * s); ctx.quadraticCurveTo(x, yy - 12 * s, x - w * 0.45, yy - 18 * s); ctx.fill();
    }
  }
  function drawBall(g, ctx, x, y, r, rot, ring) {
    ctx.fillStyle = 'rgba(60,90,130,.25)'; ctx.beginPath(); ctx.ellipse(x, y + 2, r * 0.95, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    const cy = y - r * 0.8;
    const gr = ctx.createRadialGradient(x - r * 0.35, cy - r * 0.4, r * 0.1, x, cy, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.7, '#e8f2fb'); gr.addColorStop(1, '#b6cde0');
    ctx.fillStyle = gr; g.circle(ctx, x, cy, r); ctx.fill();
    // סימני גלגול
    ctx.strokeStyle = 'rgba(150,180,205,.5)'; ctx.lineWidth = Math.max(1.5, r * 0.06);
    for (let i = 0; i < 3; i++) { const a = rot + i * 2.1; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45, r * 0.2, 0, Math.PI * 1.2); ctx.stroke(); }
    if (ring) { ctx.strokeStyle = ring; ctx.lineWidth = 3.5; ctx.setLineDash([7, 5]); g.circle(ctx, x, cy, r + 5); ctx.stroke(); ctx.setLineDash([]); }
  }
  // בובת שלג עומדת: radii מלמטה למעלה, decor = רשימת קישוטים
  function drawSnowman(g, ctx, x, y, radii, decor, o) {
    o = o || {};
    const t = o.t || 0, alive = o.alive || 0, melt = o.melt || 0;
    ctx.save();
    ctx.translate(x, y);
    if (melt) ctx.scale(1 + melt * 0.3, 1 - melt * 0.55);
    const hop = alive ? Math.abs(Math.sin(t * 6)) * 14 * alive : 0;
    ctx.fillStyle = 'rgba(60,90,130,.25)'; ctx.beginPath(); ctx.ellipse(0, 2, (radii[0] || 20) * 1.05, (radii[0] || 20) * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    if (melt) { ctx.fillStyle = 'rgba(160,200,235,.6)'; ctx.beginPath(); ctx.ellipse(0, 4, (radii[0] || 20) * (1.2 + melt), (radii[0] || 20) * 0.5, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.translate(0, -hop);
    const cs = [];
    let yy = 0;
    radii.forEach((r, i) => { const c = i === 0 ? -r * 0.85 : yy - r * 0.8; cs.push({ y: c, r }); yy = c - r * 0.55; });
    const has = d => decor.includes(d);
    const mid = cs.length >= 3 ? cs[1] : cs[0], head = cs.length >= 2 ? cs[cs.length - 1] : null;
    // ידיים מאחור
    if (has('arms') && mid) for (const sg of [-1, 1]) {
      const wave = alive ? Math.sin(t * 9 + sg) * 0.5 : 0;
      ctx.save(); ctx.translate(sg * mid.r * 0.85, mid.y - mid.r * 0.2); ctx.rotate(sg * (-0.5 + wave));
      ctx.strokeStyle = '#6b4226'; ctx.lineWidth = Math.max(2, mid.r * 0.09); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sg * mid.r * 1.2, 0); ctx.moveTo(sg * mid.r * 0.85, 0); ctx.lineTo(sg * mid.r * 1.1, -mid.r * 0.25); ctx.stroke();
      ctx.restore();
    }
    for (const c of cs) {
      const gr = ctx.createRadialGradient(-c.r * 0.35, c.y - c.r * 0.4, c.r * 0.1, 0, c.y, c.r);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.7, '#e8f2fb'); gr.addColorStop(1, '#b6cde0');
      ctx.fillStyle = gr; g.circle(ctx, 0, c.y, c.r); ctx.fill();
    }
    if (has('buttons') && mid) { ctx.fillStyle = '#2b2b33'; for (let i = -1; i <= 1; i++) { g.circle(ctx, 0, mid.y + i * mid.r * 0.38, Math.max(1.8, mid.r * 0.08)); ctx.fill(); } }
    if (head) {
      const hr = head.r, hy = head.y;
      if (has('scarfR') || has('scarfB')) {
        const col = has('scarfR') ? '#e63946' : '#3a7bd5';
        ctx.fillStyle = col; g.rr(ctx, -hr * 0.95, hy + hr * 0.62, hr * 1.9, hr * 0.38, hr * 0.18); ctx.fill();
        const fl = alive ? Math.sin(t * 8) * 0.2 : 0;
        ctx.save(); ctx.translate(hr * 0.5, hy + hr * 0.85); ctx.rotate(0.25 + fl);
        g.rr(ctx, 0, 0, hr * 0.32, hr * 0.9, hr * 0.1); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 1; i < 4; i++) ctx.fillRect(0, i * hr * 0.2, hr * 0.32, hr * 0.06);
        ctx.restore();
      }
      if (has('coal')) {
        ctx.fillStyle = '#2b2b33';
        for (const sg of [-1, 1]) { g.circle(ctx, sg * hr * 0.32, hy - hr * 0.18, Math.max(1.6, hr * 0.11)); ctx.fill(); }
        const smile = alive ? 0.12 : 0;
        for (let i = -2; i <= 2; i++) { g.circle(ctx, i * hr * 0.17, hy + hr * (0.38 + smile) - Math.abs(i) * hr * (0.06 + smile * 0.4), Math.max(1.2, hr * 0.06)); ctx.fill(); }
      }
      if (has('carrot')) {
        ctx.fillStyle = '#ff8a1f';
        ctx.beginPath(); ctx.moveTo(-hr * 0.06, hy - hr * 0.02); ctx.lineTo(hr * 0.75, hy + hr * 0.1); ctx.lineTo(-hr * 0.06, hy + hr * 0.2); ctx.closePath(); ctx.fill();
      }
      if (has('tophat')) {
        ctx.fillStyle = '#222'; g.rr(ctx, -hr * 0.85, hy - hr * 0.95, hr * 1.7, hr * 0.2, hr * 0.08); ctx.fill();
        g.rr(ctx, -hr * 0.55, hy - hr * 1.75, hr * 1.1, hr * 0.85, hr * 0.08); ctx.fill();
        ctx.fillStyle = '#c0392b'; ctx.fillRect(-hr * 0.55, hy - hr * 1.12, hr * 1.1, hr * 0.16);
      } else if (has('beanie')) {
        ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(0, hy - hr * 0.5, hr * 0.78, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fff'; g.rr(ctx, -hr * 0.85, hy - hr * 0.62, hr * 1.7, hr * 0.25, hr * 0.1); ctx.fill();
        g.circle(ctx, 0, hy - hr * 1.32, hr * 0.22); ctx.fill();
      } else if (has('bucket')) {
        ctx.fillStyle = '#8796a4';
        ctx.beginPath(); ctx.moveTo(-hr * 0.7, hy - hr * 0.62); ctx.lineTo(-hr * 0.5, hy - hr * 1.5); ctx.lineTo(hr * 0.5, hy - hr * 1.5); ctx.lineTo(hr * 0.7, hy - hr * 0.62); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#a9b6c2'; ctx.fillRect(-hr * 0.55, hy - hr * 1.3, hr * 1.1, hr * 0.12);
      }
    }
    ctx.restore();
  }
  function drawItem(g, ctx, type, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    switch (type) {
      case 'coal': ctx.fillStyle = '#2b2b33'; for (const [a, b] of [[-7, 2], [6, 0], [0, -7], [-1, 6]]) { g.circle(ctx, a, b, 5); ctx.fill(); } break;
      case 'carrot': ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.moveTo(-14, -5); ctx.lineTo(14, 0); ctx.lineTo(-14, 5); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#3f9966'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-20, -6); ctx.moveTo(-14, 0); ctx.lineTo(-20, 5); ctx.stroke(); break;
      case 'buttons': ctx.fillStyle = '#2b2b33'; for (let i = -1; i <= 1; i++) { g.circle(ctx, i * 9, 0, 4.5); ctx.fill(); } ctx.fillStyle = '#666'; for (let i = -1; i <= 1; i++) { ctx.fillRect(i * 9 - 1, -1, 2, 2); } break;
      case 'arms': ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-16, 6); ctx.lineTo(16, -6); ctx.moveTo(4, -2); ctx.lineTo(10, -12); ctx.moveTo(-6, 3); ctx.lineTo(-12, -6); ctx.stroke(); break;
      case 'tophat': ctx.fillStyle = '#222'; ctx.fillRect(-14, 4, 28, 5); ctx.fillRect(-9, -14, 18, 19); ctx.fillStyle = '#c0392b'; ctx.fillRect(-9, 0, 18, 4); break;
      case 'beanie': ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(0, 4, 13, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-14, 2, 28, 6); g.circle(ctx, 0, -11, 4.5); ctx.fill(); break;
      case 'bucket': ctx.fillStyle = '#8796a4'; ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(-9, -10); ctx.lineTo(9, -10); ctx.lineTo(12, 8); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#5c6873'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -10, 10, Math.PI, 0); ctx.stroke(); break;
      default: {   // צעיף
        ctx.fillStyle = type === 'scarfR' ? '#e63946' : '#3a7bd5';
        ctx.beginPath(); ctx.moveTo(-16, -6); ctx.quadraticCurveTo(0, 2, 16, -6); ctx.lineTo(16, 0); ctx.quadraticCurveTo(0, 8, -16, 0); ctx.closePath(); ctx.fill();
        ctx.fillRect(6, -2, 6, 16);
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(6, 6, 6, 2); ctx.fillRect(6, 10, 6, 2);
      }
    }
    ctx.restore();
  }
  function drawKid(g, ctx, k, t) {
    const x = k.x, y = k.y, walk = Math.sin(k.step) * 4, moving = Math.hypot(k.vx, k.vy) > 20;
    ctx.fillStyle = 'rgba(60,90,130,.28)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
    // מגפיים
    ctx.fillStyle = '#4a2f1f';
    g.rr(ctx, x - 9, y - 6 + (moving ? walk * 0.5 : 0), 8, 7, 3); ctx.fill();
    g.rr(ctx, x + 1, y - 6 - (moving ? walk * 0.5 : 0), 8, 7, 3); ctx.fill();
    // מעיל
    ctx.fillStyle = '#2f8fd8'; g.rr(ctx, x - 12, y - 30, 24, 26, 9); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(x - 12, y - 18, 24, 4);
    // ראש
    ctx.fillStyle = '#ffd7b5'; g.circle(ctx, x, y - 38, 11); ctx.fill();
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(x, y - 40, 11.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; g.circle(ctx, x, y - 53, 4); ctx.fill();
    const fx = Math.cos(k.face) * 3, fy = Math.sin(k.face) * 2;
    if (Math.sin(k.face) > -0.5) { ctx.fillStyle = '#222'; g.circle(ctx, x - 4 + fx, y - 36 + fy, 1.8); ctx.fill(); g.circle(ctx, x + 4 + fx, y - 36 + fy, 1.8); ctx.fill(); ctx.fillStyle = '#ff9aa2'; g.circle(ctx, x + fx * 0.5 - 7, y - 32, 2); ctx.fill(); g.circle(ctx, x + fx * 0.5 + 7, y - 32, 2); ctx.fill(); }
    // כפפות
    ctx.fillStyle = '#e63946';
    g.circle(ctx, x - 13 + Math.cos(k.face) * 5, y - 18 + Math.sin(k.face) * 3, 4); ctx.fill();
    g.circle(ctx, x + 13 + Math.cos(k.face) * 5, y - 18 + Math.sin(k.face) * 3, 4); ctx.fill();
    if (k.carry) {
      ctx.fillStyle = 'rgba(255,255,255,.75)'; g.circle(ctx, x, y - 74, 16); ctx.fill();
      drawItem(g, ctx, k.carry, x, y - 74 + Math.sin(t * 5) * 2, 0.9);
    }
  }
  function drawBoard(g, ctx, S, t) {
    const b = BOARD;
    ctx.fillStyle = '#6b4226'; ctx.fillRect(b.x + 20, b.y + b.h - 10, 10, 18); ctx.fillRect(b.x + b.w - 30, b.y + b.h - 10, 10, 18);
    ctx.fillStyle = '#a0683a'; g.rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.fillStyle = '#f4f9ff'; g.rr(ctx, b.x - 2, b.y - 4, b.w + 4, 12, 6); ctx.fill();
    ctx.fillStyle = '#fffaf0'; g.rr(ctx, b.x + 8, b.y + 12, b.w - 16, b.h - 22, 6); ctx.fill();
    g.text(ctx, g.t('order'), b.x + b.w / 2, b.y + 26, { size: 16, color: '#7a3b12', maxW: b.w - 20 });
    const radii = S.order.balls.map(c => AIM[c] * 0.55);
    drawSnowman(g, ctx, b.x + b.w / 2, b.y + 140, radii, S.order.items, { t });
    // התקדמות: כדורים וקישוטים
    const n = S.order.balls.length + S.order.items.length;
    const list = [...S.order.balls.map((c, i) => ({ ball: c, ok: S.stack.length > i })), ...S.order.items.map(it => ({ it, ok: S.decor.includes(it) }))];
    const cw = Math.min(26, (b.w - 20) / n);
    list.forEach((e, i) => {
      const x = b.x + b.w / 2 - (n - 1) * cw / 2 + i * cw, y = b.y + b.h - 24;
      ctx.fillStyle = e.ok ? 'rgba(76,217,100,.35)' : 'rgba(0,0,0,.06)'; g.circle(ctx, x, y, cw * 0.46); ctx.fill();
      if (e.ball) { ctx.fillStyle = '#dbe9f5'; g.circle(ctx, x, y, { S: 4, M: 6.5, L: 9 }[e.ball]); ctx.fill(); ctx.strokeStyle = '#9ab3c8'; ctx.lineWidth = 1.2; ctx.stroke(); }
      else drawItem(g, ctx, e.it, x, y, 0.55);
      if (e.ok) g.text(ctx, '✓', x + cw * 0.3, y - cw * 0.3, { size: 14, color: '#22a447' });
    });
  }
  function roundBtn(g, ctx, b, label, col, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; g.circle(ctx, b.x, b.y + 3, b.r); ctx.fill();
    ctx.fillStyle = col; g.circle(ctx, b.x, b.y, b.r); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2.5; ctx.stroke();
    g.text(ctx, label, b.x, b.y + 1, { size: b.r * 0.95, color: '#fff' });
    ctx.globalAlpha = 1;
  }
  function drawWorld(g, ctx, S, t) {
    drawSky(g, ctx, S);
    drawGround(g, ctx, S, t);
    // עיגול הבנייה
    const sp = S.spot;
    ctx.strokeStyle = 'rgba(80,130,200,' + (0.55 + Math.sin(t * 3) * 0.2) + ')'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 20;
    ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 52, 26, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    drawBoard(g, ctx, S, t);
    // הכול לפי עומק
    const list = [];
    for (const tr of S.trees) list.push({ y: tr.y, f: () => drawTree(g, ctx, tr) });
    for (const it of S.items) list.push({ y: it.y, f: () => { ctx.fillStyle = 'rgba(60,90,130,.22)'; ctx.beginPath(); ctx.ellipse(it.x, it.y + 6, 14, 5, 0, 0, Math.PI * 2); ctx.fill(); drawItem(g, ctx, it.type, it.x, it.y - 6 + Math.sin(t * 3 + it.ph) * 2, 1); } });
    const need = S.stack.length < S.order.balls.length ? S.order.balls[S.stack.length] : null;
    for (const b of S.balls) {
      const cl = classOf(b.r);
      const ring = !need ? null : cl === need ? '#2fcf6a' : (cl && 'SML'.indexOf(cl) > 'SML'.indexOf(need)) ? '#ff5a5a' : '#ffb020';
      list.push({ y: b.y, f: () => drawBall(g, ctx, b.x, b.y, b.r * (1 + (b.wob > 0 ? Math.sin(b.wob * 20) * b.wob * 0.06 : 0)), b.rot, ring) });
    }
    if (S.stack.length) list.push({ y: sp.y, f: () => drawSnowman(g, ctx, sp.x, sp.y, S.stack, S.decor, { t, alive: S.phase === 'won' ? 1 : 0, melt: S.phase === 'melt' ? Math.min(1, S.endT0 - S.endT) : 0 }) });
    list.push({ y: S.kid.y, f: () => drawKid(g, ctx, S.kid, t) });
    list.sort((a, b) => a.y - b.y).forEach(e => e.f());
    // פתיתי שלג
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 40; i++) { const x = (i * 97 + Math.sin(t + i) * 20 + t * 12) % 800, y = TOP + ((i * 61 + t * (30 + i % 5 * 8)) % (600 - TOP)); g.circle(ctx, x, y, 1.6 + (i % 3) * 0.6); ctx.fill(); }
    roundBtn(g, ctx, BTN_NEW, '❄', '#4aa8ff', 0.92);
    roundBtn(g, ctx, BTN_X, '✋', '#ff8a5c', 0.92);
  }

  GK.register('snowman-builder', {
    w: 800, h: 600, bg: '#cfe6ff', accent: '#4aa8ff',
    levels: LEVELS,
    touch: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['ArrowRight', '▶'], null, ['Space', '❄'], ['KeyX', '✋']],
    text: TXT,

    init(g) {
      const lv = g.demo ? 6 : g.level;
      g.s = { t: 0, time: 0, timeMax: 100, phase: 'play', balls: [], stack: [], decor: [], items: [], trees: [], warnT: 0, crunchT: 0, moved: 0, endT: 0, endT0: 0, walkTo: null,
        bot: { in: { x: 0, y: 0 }, cool: 0, stuck: 0, lx: 0, ly: 0, jig: 0, jigA: 0, wp: null, wpBall: null, wpT: 0, snowP: null, ball: null, bx: 0, by: 0, still: 0, detour: null, detT: 0, dir: null, fails: 0, via: null, viaBall: null, last: { x: 0, y: 0 } } };
      buildYard(g, lv);
      const S = g.s;
      if (g.demo) {   // רקע התפריט: בובה כמעט מוכנה וכדור באמצע הדרך
        S.stack = [44, 30]; S.decor = ['scarfR'];
        S.balls.push({ x: S.spot.x + 150, y: S.spot.y + 80, r: 22, rot: 0, moved: 0, wob: 0 });
        S.kid.x = S.spot.x + 120; S.kid.y = S.spot.y + 100; S.kid.carry = 'carrot'; S.time = 30;
      }
    },

    idle(g) { if (g.s) g.s.t += DT; },

    step(g) {
      const S = g.s, k = S.kid;
      S.t += DT;
      if (S.warnT > 0) S.warnT -= DT;
      for (const b of S.balls) if (b.wob > 0) b.wob = Math.max(0, b.wob - DT * 2);
      for (const it of S.items) if (it.cool > 0) it.cool -= DT;
      if (S.lift > 0) S.lift -= DT * 3;
      if (S.phase === 'play') {
        S.time += DT;
        // השלג חוזר לאט (שלג יורד)
        if (g.frame % 30 === 0) for (let i = 0; i < S.snow.length; i++) if (S.snow[i] < S.base[i]) { S.snow[i] = Math.min(S.base[i], S.snow[i] + 0.008); S.snowDirty = true; }
        // קלט: מקשים, אחרת אצבע/עכבר מוחזקים, אחרת הבוט
        let ax = g.axis();
        if (!ax.x && !ax.y && S.walkTo && g.ptr.down) {
          S.walkTo.x = g.ptr.x; S.walkTo.y = g.ptr.y;
          const dx = S.walkTo.x - k.x, dy = S.walkTo.y - (k.y - 20), d = Math.hypot(dx, dy);
          ax = d > 8 ? { x: dx / d, y: dy / d } : { x: 0, y: 0 };
        } else if (!g.ptr.down) S.walkTo = null;
        if (!ax.x && !ax.y && GK.bot) ax = S.bot.in;
        moveKid(g, ax.x, ax.y);
        if (g.hit('Space') || g.hit('Enter')) act.newBall(g);
        if (g.hit('KeyX')) act.drop(g);
        const left = S.timeMax - S.time;
        if (left <= 10 && Math.floor(left) !== Math.floor(left + DT)) g.sfx('tick');
        if (left <= 0) {
          S.phase = 'melt'; S.endT = S.endT0 = 1.8;
          g.msg(g.t('melted'), 1600, '#ffd166');
          g.sfx('lose');
        }
      } else if (S.phase === 'won') {
        if ((S.endT -= DT) <= 0 && g.state === 'play') {
          const p = (S.timeMax - S.time) / S.timeMax;
          g.completeLevel(p > 0.45 ? 3 : p > 0.2 ? 2 : 1, { text: g.t('left') + ': ' + Math.ceil(S.timeMax - S.time) + 's' });
        }
      } else if (S.phase === 'melt') {
        for (const b of S.balls) b.r = Math.max(4, b.r - DT * 8);
        if ((S.endT -= DT) <= 0 && g.state === 'play') g.end({ result: 'lose', score: null, title: g.t('melted') });
      }
      g.hud([[g.t('level'), g.level + '/' + LEVELS, '#4aa8ff'], [g.t('time'), Math.max(0, Math.ceil(S.timeMax - S.time)), S.timeMax - S.time < 15 ? '#ff7b7b' : '#ffd166']]);
    },

    bot(g) { botStep(g); },

    onPointer(g, type, p) {
      const S = g.s;
      if (type !== 'down') return;
      if (dist(p.x, p.y, BTN_NEW.x, BTN_NEW.y) < BTN_NEW.r + 4) { act.newBall(g); return; }
      if (dist(p.x, p.y, BTN_X.x, BTN_X.y) < BTN_X.r + 4) { act.drop(g); return; }
      S.walkTo = { x: p.x, y: p.y };
    },

    draw(g, ctx) { drawWorld(g, ctx, g.s, g.s.t); },

    cover(ctx, w, h, k) {
      const sx = w / 800, sy = h / 600;
      const S = { snowCv: null, t: 0.4, time: 40, timeMax: 120, snow: new Float32Array(COLS * ROWS).fill(1), stack: [], trees: [] };
      for (let i = 0; i < 10; i++) { S.snow[15 * COLS + i] = 0.35; S.snow[16 * COLS + i] = 0.2; S.snow[17 * COLS + i] = 0.4; }
      ctx.save(); ctx.scale(sx, sy);
      drawSky(k, ctx, S);
      drawGround(k, ctx, S, 0.4);
      ctx.restore();
      drawTree(k, ctx, { x: w * 0.1, y: h * 0.45, s: 1.6 });
      drawTree(k, ctx, { x: w * 0.92, y: h * 0.5, s: 1.8 });
      drawTree(k, ctx, { x: w * 0.78, y: h * 0.32, s: 1.1 });
      drawBall(k, ctx, w * 0.27, h * 0.62, 70, 0.8, null);
      drawSnowman(k, ctx, w * 0.56, h * 0.93, [118, 84, 60], ['coal', 'carrot', 'buttons', 'arms', 'tophat', 'scarfR'], { t: 0.13, alive: 1 });
      ctx.save(); ctx.translate(w * 0.33, h * 0.95); ctx.scale(2.6, 2.6); drawKid(k, ctx, { x: 0, y: 0, vx: 60, vy: 0, face: -0.2, step: 1, carry: 'beanie' }, 0); ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      const R = k.seeded(3);
      for (let i = 0; i < 70; i++) { k.circle(ctx, R() * w, R() * h, 1.5 + R() * 3); ctx.fill(); }
    },
  });
})();
