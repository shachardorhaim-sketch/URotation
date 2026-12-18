// ============================================================
//  מפעל המפלצונים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  בונים מפלצונים מצחיקים וידידותיים מחלקים: גוף, צבע, עיניים, קרניים, פה, רגליים ודוגמה.
//  "תתעורר!" — המפלצון קם לחיים, רוקד ומשמיע קולות מצחיקים לפי החלקים שלו.
//  מצב חופשי: בונים ושומרים מפלצונים בגלריה (g.save). מצב אתגר: מזהים מה שונה
//  במפלצון המבוקש ובונים אותו מהר ככל האפשר לפני שנגמר הזמן.
// ============================================================
(function () {
  'use strict';
  const DT = 1 / 60;
  const CATS = ['body', 'color', 'eyes', 'top', 'mouth', 'legs', 'pattern'];
  const COUNT = { body: 6, color: 8, eyes: 6, top: 6, mouth: 5, legs: 5, pattern: 4 };
  const COLORS = ['#6ad04a', '#a066ff', '#4aa8ff', '#ff7ac8', '#ff9f3a', '#ffd23f', '#2fd3c0', '#ff5a5a'];
  const TIME = [120, 100, 80];        // אתגר: שניות לפי רמת קושי
  const CHANGES = [[2, 3], [3, 4], [4, 6]];
  const DANCE = 3.4;                  // כמה זמן המפלצון רוקד
  // אזורי המסך (עולם 800×600)
  const STAGE = { x: 0, y: 0, w: 470, h: 600 };
  const GRID = { x: 482, y: 64, cw: 68, ch: 98 };
  const TABS = { x: 694, y: 64, w: 98, h: 60, gap: 3 };
  const BTN_RND = { x: 482, y: 524, w: 120, h: 64 };
  const BTN_GO = { x: 610, y: 524, w: 182, h: 64 };
  const CARD = { x: 14, y: 14, w: 150, h: 178 };
  const inR = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  const optRect = i => ({ x: GRID.x + (i % 3) * GRID.cw, y: GRID.y + Math.floor(i / 3) * GRID.ch, w: GRID.cw - 4, h: GRID.ch - 4 });
  const tabRect = i => ({ x: TABS.x, y: TABS.y + i * (TABS.h + TABS.gap), w: TABS.w, h: TABS.h });

  // שמות מצחיקים לפי כתב השפה
  const SYL = {
    he: ['בו', 'זי', 'גל', 'פו', 'קי', 'מו', 'בלו', 'רפ', 'טו', 'נה', 'שו', 'פי', 'גו', 'לו', 'זב'],
    ar: ['بو', 'زي', 'غل', 'فو', 'كي', 'مو', 'بلو', 'رف', 'تو', 'نا', 'شو', 'في'],
    ru: ['бу', 'зи', 'гл', 'по', 'ки', 'му', 'блю', 'рф', 'ту', 'на', 'шу', 'пи', 'го'],
    lat: ['bo', 'zi', 'gl', 'po', 'ki', 'mu', 'blo', 'rf', 'tu', 'na', 'sh', 'pi', 'go', 'lu', 'zz', 'wo'],
  };
  function monsterName(g, seed) {
    const R = g.seeded(seed * 977 + 13), set = SYL[g.lang] || SYL.lat;
    const n = 2 + Math.floor(R() * 2);
    let s = '';
    for (let i = 0; i < n; i++) s += set[Math.floor(R() * set.length)];
    if (set === SYL.lat || set === SYL.ru) s = s.charAt(0).toUpperCase() + s.slice(1);
    return s;
  }

  // ---------- טקסטים ----------
  const TXT = {
    he: { title: 'מפעל המפלצונים', help: ['בחר חלק בצד (גוף, צבע, עיניים...) ואז בחר את הצורה שאתה אוהב', 'לחץ "תתעורר!" — המפלצון יקום לחיים, ירקוד ויעשה קולות מצחיקים', 'מצב אתגר: בנה בדיוק את המפלצון שבתמונה לפני שנגמר הזמן', 'מקלדת: ↑↓ בוחרים חלק, ←→ מחליפים, רווח — תתעורר, R — הפתעה'], helpTouch: ['הקש על חלק בצד (גוף, צבע, עיניים...) ואז על הצורה שאתה אוהב', 'הקש "תתעורר!" — המפלצון יקום לחיים, ירקוד ויעשה קולות מצחיקים', 'מצב אתגר: בנה בדיוק את המפלצון שבתמונה לפני שנגמר הזמן'], mFree: 'בנייה חופשית', mMatch: 'אתגר התאמה', body: 'גוף', color: 'צבע', eyes: 'עיניים', top: 'ראש', mouth: 'פה', legs: 'רגליים', pattern: 'דוגמה', random: 'הפתעה', alive: 'תתעורר!', made: 'מפלצונים', matched: 'התאמות', wanted: 'בנה אותי!', perfect: 'התאמה מושלמת!', wrong: 'כמעט! {n} חלקים שונים', hello: 'היי! אני {name}!', gallery: 'הגלריה שלי', pick: 'בחר {cat}', timeUp: 'נגמר הזמן!', result: 'בנית {n} מפלצונים מדויקים' },
    en: { title: 'Monster Maker', help: ['Pick a part on the side (body, colour, eyes...), then pick a shape you like', 'Press "Come alive!" — your monster wakes up, dances and makes silly sounds', 'Challenge mode: build exactly the monster in the picture before time runs out', 'Keys: ↑↓ choose part, ←→ change it, Space — come alive, R — surprise'], helpTouch: ['Tap a part on the side (body, colour, eyes...), then tap a shape you like', 'Tap "Come alive!" — your monster wakes up, dances and makes silly sounds', 'Challenge mode: build exactly the monster in the picture before time runs out'], mFree: 'Free build', mMatch: 'Match challenge', body: 'Body', color: 'Colour', eyes: 'Eyes', top: 'Head', mouth: 'Mouth', legs: 'Legs', pattern: 'Pattern', random: 'Surprise', alive: 'Come alive!', made: 'Monsters', matched: 'Matches', wanted: 'Build me!', perfect: 'Perfect match!', wrong: 'Almost! {n} parts differ', hello: "Hi! I'm {name}!", gallery: 'My gallery', pick: 'Pick {cat}', timeUp: "Time's up!", result: 'You built {n} exact monsters' },
    ar: { title: 'مصنع الوحوش', help: ['اختر جزءاً من الجانب (الجسم، اللون، العيون...) ثم اختر الشكل الذي تحبه', 'اضغط "استيقظ!" — يستيقظ الوحش ويرقص ويُصدر أصواتاً مضحكة', 'وضع التحدي: ابنِ الوحش الذي في الصورة تماماً قبل انتهاء الوقت', 'المفاتيح: ↑↓ اختيار الجزء، ←→ تغييره، المسافة — استيقظ، R — مفاجأة'], helpTouch: ['المس جزءاً من الجانب (الجسم، اللون، العيون...) ثم المس الشكل الذي تحبه', 'المس "استيقظ!" — يستيقظ الوحش ويرقص ويُصدر أصواتاً مضحكة', 'وضع التحدي: ابنِ الوحش الذي في الصورة تماماً قبل انتهاء الوقت'], mFree: 'بناء حر', mMatch: 'تحدي المطابقة', body: 'الجسم', color: 'اللون', eyes: 'العيون', top: 'الرأس', mouth: 'الفم', legs: 'الأرجل', pattern: 'النقش', random: 'مفاجأة', alive: 'استيقظ!', made: 'الوحوش', matched: 'المطابقات', wanted: 'ابنِني!', perfect: 'مطابقة تامة!', wrong: 'تقريباً! {n} أجزاء مختلفة', hello: 'مرحباً! أنا {name}!', gallery: 'معرضي', pick: 'اختر {cat}', timeUp: 'انتهى الوقت!', result: 'بنيت {n} وحوش مطابقة' },
    es: { title: 'Fábrica de Monstruos', help: ['Elige una parte al lado (cuerpo, color, ojos...) y luego la forma que te guste', 'Pulsa "¡Cobra vida!": tu monstruo despierta, baila y hace ruidos graciosos', 'Modo reto: construye exactamente el monstruo del dibujo antes de que se acabe el tiempo', 'Teclas: ↑↓ elegir parte, ←→ cambiarla, Espacio — cobra vida, R — sorpresa'], helpTouch: ['Toca una parte al lado (cuerpo, color, ojos...) y luego la forma que te guste', 'Toca "¡Cobra vida!": tu monstruo despierta, baila y hace ruidos graciosos', 'Modo reto: construye exactamente el monstruo del dibujo antes de que se acabe el tiempo'], mFree: 'Libre', mMatch: 'Reto de copia', body: 'Cuerpo', color: 'Color', eyes: 'Ojos', top: 'Cabeza', mouth: 'Boca', legs: 'Patas', pattern: 'Diseño', random: 'Sorpresa', alive: '¡Cobra vida!', made: 'Monstruos', matched: 'Aciertos', wanted: '¡Constrúyeme!', perfect: '¡Idéntico!', wrong: '¡Casi! {n} partes distintas', hello: '¡Hola! ¡Soy {name}!', gallery: 'Mi galería', pick: 'Elige {cat}', timeUp: '¡Se acabó el tiempo!', result: 'Construiste {n} monstruos exactos' },
    fr: { title: 'L’Atelier des Monstres', help: ['Choisis une partie sur le côté (corps, couleur, yeux...), puis la forme qui te plaît', 'Appuie sur « Réveille-toi ! » : ton monstre s’anime, danse et fait des bruits rigolos', 'Mode défi : construis exactement le monstre de l’image avant la fin du temps', 'Touches : ↑↓ partie, ←→ changer, Espace — réveil, R — surprise'], helpTouch: ['Touche une partie sur le côté (corps, couleur, yeux...), puis la forme qui te plaît', 'Touche « Réveille-toi ! » : ton monstre s’anime, danse et fait des bruits rigolos', 'Mode défi : construis exactement le monstre de l’image avant la fin du temps'], mFree: 'Création libre', mMatch: 'Défi copie', body: 'Corps', color: 'Couleur', eyes: 'Yeux', top: 'Tête', mouth: 'Bouche', legs: 'Pattes', pattern: 'Motif', random: 'Surprise', alive: 'Réveille-toi !', made: 'Monstres', matched: 'Réussis', wanted: 'Construis-moi !', perfect: 'Identique !', wrong: 'Presque ! {n} parties différentes', hello: 'Salut ! Je suis {name} !', gallery: 'Ma galerie', pick: 'Choisis : {cat}', timeUp: 'Temps écoulé !', result: 'Tu as construit {n} monstres exacts' },
    pt: { title: 'Fábrica de Monstrinhos', help: ['Escolha uma parte ao lado (corpo, cor, olhos...) e depois a forma que quiser', 'Aperte "Ganhe vida!": o monstrinho acorda, dança e faz sons engraçados', 'Modo desafio: monte exatamente o monstrinho da figura antes do tempo acabar', 'Teclas: ↑↓ escolher parte, ←→ trocar, Espaço — ganhe vida, R — surpresa'], helpTouch: ['Toque numa parte ao lado (corpo, cor, olhos...) e depois na forma que quiser', 'Toque "Ganhe vida!": o monstrinho acorda, dança e faz sons engraçados', 'Modo desafio: monte exatamente o monstrinho da figura antes do tempo acabar'], mFree: 'Livre', mMatch: 'Desafio de cópia', body: 'Corpo', color: 'Cor', eyes: 'Olhos', top: 'Cabeça', mouth: 'Boca', legs: 'Pernas', pattern: 'Estampa', random: 'Surpresa', alive: 'Ganhe vida!', made: 'Monstrinhos', matched: 'Acertos', wanted: 'Me monte!', perfect: 'Idêntico!', wrong: 'Quase! {n} partes diferentes', hello: 'Oi! Eu sou {name}!', gallery: 'Minha galeria', pick: 'Escolha {cat}', timeUp: 'Acabou o tempo!', result: 'Você montou {n} monstrinhos exatos' },
    ru: { title: 'Фабрика монстриков', help: ['Выбери часть сбоку (тело, цвет, глаза...), а потом форму, которая нравится', 'Нажми «Оживи!» — монстрик проснётся, станцует и смешно пошумит', 'Режим вызова: собери точно такого монстрика, как на картинке, пока не вышло время', 'Клавиши: ↑↓ часть, ←→ сменить, Пробел — оживить, R — сюрприз'], helpTouch: ['Нажми на часть сбоку (тело, цвет, глаза...), а потом на форму', 'Нажми «Оживи!» — монстрик проснётся, станцует и смешно пошумит', 'Режим вызова: собери точно такого монстрика, как на картинке, пока не вышло время'], mFree: 'Свободно', mMatch: 'Собери копию', body: 'Тело', color: 'Цвет', eyes: 'Глаза', top: 'Голова', mouth: 'Рот', legs: 'Ноги', pattern: 'Узор', random: 'Сюрприз', alive: 'Оживи!', made: 'Монстрики', matched: 'Точные', wanted: 'Собери меня!', perfect: 'Точь-в-точь!', wrong: 'Почти! Отличий: {n}', hello: 'Привет! Я {name}!', gallery: 'Моя галерея', pick: 'Выбери: {cat}', timeUp: 'Время вышло!', result: 'Ты собрал {n} точных монстриков' },
    de: { title: 'Monsterwerkstatt', help: ['Wähle seitlich ein Teil (Körper, Farbe, Augen...) und dann die Form, die dir gefällt', 'Drück „Erwache!“ — dein Monster wird lebendig, tanzt und macht lustige Geräusche', 'Herausforderung: Bau genau das Monster vom Bild, bevor die Zeit abläuft', 'Tasten: ↑↓ Teil, ←→ ändern, Leertaste — erwache, R — Überraschung'], helpTouch: ['Tippe seitlich auf ein Teil (Körper, Farbe, Augen...) und dann auf eine Form', 'Tippe „Erwache!“ — dein Monster wird lebendig, tanzt und macht lustige Geräusche', 'Herausforderung: Bau genau das Monster vom Bild, bevor die Zeit abläuft'], mFree: 'Frei bauen', mMatch: 'Nachbau-Challenge', body: 'Körper', color: 'Farbe', eyes: 'Augen', top: 'Kopf', mouth: 'Mund', legs: 'Beine', pattern: 'Muster', random: 'Überraschung', alive: 'Erwache!', made: 'Monster', matched: 'Treffer', wanted: 'Bau mich!', perfect: 'Ganz genau!', wrong: 'Fast! {n} Teile anders', hello: 'Hallo! Ich bin {name}!', gallery: 'Meine Galerie', pick: 'Wähle {cat}', timeUp: 'Zeit um!', result: 'Du hast {n} genaue Monster gebaut' },
  };

  // ---------- המפלצון: מידות הגוף ----------
  const LEGH = [40, 26, 38, 46, 6];
  function bodyDims(b) {
    return [[96, 90], [70, 112], [80, 76], [96, 92], [118, 72], [92, 88]][b];
  }
  function bodyPath(ctx, b, w, h) {
    ctx.beginPath();
    if (b === 0) ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    else if (b === 1) ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    else if (b === 2) {
      const r = 34, x = -w, y = -h, W = w * 2, H = h * 2;
      ctx.moveTo(x + r, y); ctx.arcTo(x + W, y, x + W, y + H, r); ctx.arcTo(x + W, y + H, x, y + H, r); ctx.arcTo(x, y + H, x, y, r); ctx.arcTo(x, y, x + W, y, r); ctx.closePath();
    } else if (b === 3) {   // אגס: צר למעלה ורחב למטה
      ctx.moveTo(0, -h);
      ctx.bezierCurveTo(w * 0.75, -h, w * 0.55, -h * 0.2, w, h * 0.45);
      ctx.bezierCurveTo(w * 1.1, h * 1.05, -w * 1.1, h * 1.05, -w, h * 0.45);
      ctx.bezierCurveTo(-w * 0.55, -h * 0.2, -w * 0.75, -h, 0, -h);
      ctx.closePath();
    } else if (b === 4) ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    else {   // פרוותי: עיגול עם 14 בליטות
      const n = 14;
      for (let i = 0; i <= n; i++) {
        const a = -Math.PI / 2 + i / n * Math.PI * 2, a2 = a + Math.PI / n;
        const x1 = Math.cos(a) * w, y1 = Math.sin(a) * h, xm = Math.cos(a2) * w * 1.16, ym = Math.sin(a2) * h * 1.16, x2 = Math.cos(a + Math.PI * 2 / n) * w, y2 = Math.sin(a + Math.PI * 2 / n) * h;
        if (i === 0) ctx.moveTo(x1, y1);
        if (i < n) ctx.quadraticCurveTo(xm, ym, x2, y2);
      }
      ctx.closePath();
    }
  }

  // anim: { t, dance (0..1), blink, look:{x,y}, mouth (0..1 פתיחה), sad }
  function drawMonster(U, ctx, m, x, y, s, an) {
    an = an || {};
    const t = an.t || 0, d = an.dance || 0, col = COLORS[m.color], dark = U.shade(col, -0.35), light = U.shade(col, 0.45);
    const [w, h] = bodyDims(m.body), lh = LEGH[m.legs];
    const bounce = d ? Math.abs(Math.sin(t * 7.5)) * 26 * d : Math.sin(t * 2.2) * 2;
    const sq = d ? Math.sin(t * 15) * 0.07 * d : Math.sin(t * 2.2) * 0.015;
    const sway = d ? Math.sin(t * 3.75) * 0.16 * d * (an.sad ? 0.4 : 1) : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // צל
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(0, 0, w * (1 - bounce / 160), 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, -bounce);
    // רגליים
    drawLegs(ctx, m.legs, w, h, lh, col, dark, t, d, bounce);
    ctx.translate(0, -lh - h);
    ctx.rotate(sway);
    ctx.scale(1 + sq, 1 - sq);
    // ידיים קטנות
    for (const sg of [-1, 1]) {
      const wave = d ? Math.sin(t * 9 + (sg > 0 ? 0 : Math.PI)) * 0.9 * d : Math.sin(t * 2 + sg) * 0.08;
      const ax = sg * w * (m.body === 1 ? 0.95 : m.body === 4 ? 0.9 : 0.92), ay = h * 0.15;
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(sg * (0.5 - wave * 0.9) + (an.sad ? sg * 0.6 : 0));
      ctx.strokeStyle = dark; ctx.lineWidth = 17; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sg * 40, 30); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sg * 40, 30); ctx.stroke();
      ctx.fillStyle = col; U.circle(ctx, sg * 42, 32, 10); ctx.fill();
      ctx.restore();
    }
    // קרניים מאחורי הגוף
    const topY = m.body === 3 ? -h : -h;
    drawTop(ctx, m.top, w, topY, col, dark, t, d, true);
    // הגוף
    bodyPath(ctx, m.body, w, h);
    const gr = ctx.createRadialGradient(-w * 0.35, -h * 0.45, 4, 0, 0, Math.max(w, h) * 1.25);
    gr.addColorStop(0, light); gr.addColorStop(0.55, col); gr.addColorStop(1, dark);
    ctx.fillStyle = gr; ctx.fill();
    ctx.save(); ctx.clip();
    drawPattern(ctx, m.pattern, w, h, col, light, dark);
    ctx.restore();
    bodyPath(ctx, m.body, w, h);
    ctx.lineWidth = 5; ctx.strokeStyle = dark; ctx.stroke();
    drawTop(ctx, m.top, w, topY, col, dark, t, d, false);
    // פנים
    const faceY = m.body === 3 ? -h * 0.05 : m.body === 1 ? -h * 0.3 : -h * 0.18;
    drawEyes(U, ctx, m.eyes, w, h, faceY, t, an);
    drawMouth(U, ctx, m.mouth, faceY + (m.body === 1 ? 52 : 46), an.mouth || 0, an.sad);
    // לחיים
    ctx.fillStyle = 'rgba(255,120,150,.35)';
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sg * w * 0.55, faceY + 40, 13, 8, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  function drawLegs(ctx, L, w, h, lh, col, dark, t, d, bounce) {
    ctx.lineCap = 'round';
    if (L === 0 || L === 1) {
      const xs = L === 0 ? [-w * 0.42, w * 0.42] : [-w * 0.65, -w * 0.22, w * 0.22, w * 0.65];
      xs.forEach((lx, i) => {
        const kick = d ? Math.sin(t * 7.5 + i * Math.PI) * 10 * d : 0;
        ctx.strokeStyle = dark; ctx.lineWidth = L === 0 ? 24 : 20;
        ctx.beginPath(); ctx.moveTo(lx, -lh - 10); ctx.lineTo(lx + kick * 0.5, -6 - Math.max(0, kick)); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = L === 0 ? 18 : 14;
        ctx.beginPath(); ctx.moveTo(lx, -lh - 10); ctx.lineTo(lx + kick * 0.5, -6 - Math.max(0, kick)); ctx.stroke();
        ctx.fillStyle = dark;
        ctx.beginPath(); ctx.ellipse(lx + kick * 0.5 + (lx < 0 ? -6 : 6), -6 - Math.max(0, kick), L === 0 ? 20 : 15, 9, 0, 0, Math.PI * 2); ctx.fill();
      });
    } else if (L === 2) {   // זרועות תמנון
      for (let i = 0; i < 5; i++) {
        const lx = -w * 0.7 + i * w * 0.35, ph = t * 6 + i;
        ctx.strokeStyle = dark; ctx.lineWidth = 16;
        ctx.beginPath(); ctx.moveTo(lx, -lh - 14);
        ctx.quadraticCurveTo(lx + Math.sin(ph) * (8 + 12 * d), -lh / 2, lx + Math.sin(ph + 1) * (12 + 10 * d), -4); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(lx, -lh - 14);
        ctx.quadraticCurveTo(lx + Math.sin(ph) * (8 + 12 * d), -lh / 2, lx + Math.sin(ph + 1) * (12 + 10 * d), -4); ctx.stroke();
      }
    } else if (L === 3) {   // קפיצים
      for (const lx of [-w * 0.4, w * 0.4]) {
        const top = -lh - 10, coils = 6, stretch = 1 + (bounce / 60);
        ctx.strokeStyle = '#9aa7b4'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(lx, top);
        for (let k = 1; k <= coils * 2; k++) ctx.lineTo(lx + (k % 2 ? 12 : -12), top + (k / (coils * 2)) * (lh + 4) * Math.min(1.3, stretch));
        ctx.stroke();
        ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(lx, -4, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else {   // ריר
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, -6, w * 1.05, 14, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 4; i++) { const dx = -w * 0.6 + i * w * 0.4; ctx.beginPath(); ctx.ellipse(dx, -2 + Math.sin(t * 3 + i) * 2, 9, 12, 0, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  function drawTop(ctx, T, w, topY, col, dark, t, d, back) {
    if (T === 0) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (T === 1 && back) {   // קרניים
      for (const sg of [-1, 1]) {
        ctx.fillStyle = '#fff4d6'; ctx.strokeStyle = '#c9a66b'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(sg * w * 0.32, topY + 16); ctx.quadraticCurveTo(sg * w * 0.9, topY - 10, sg * w * 0.75, topY - 58); ctx.quadraticCurveTo(sg * w * 0.55, topY - 16, sg * w * 0.12, topY + 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (T === 2 && back) {   // משושים
      for (const sg of [-1, 1]) {
        const wob = Math.sin(t * (d ? 10 : 3) + sg) * (d ? 12 : 4);
        ctx.strokeStyle = dark; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(sg * w * 0.25, topY + 10); ctx.quadraticCurveTo(sg * w * 0.35, topY - 40, sg * w * 0.45 + wob, topY - 62); ctx.stroke();
        ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(sg * w * 0.45 + wob, topY - 64, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(sg * w * 0.45 + wob - 3, topY - 67, 4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (T === 3 && back) {   // אוזני ארנב
      for (const sg of [-1, 1]) {
        const flop = d ? Math.sin(t * 8 + sg) * 0.25 : 0;
        ctx.save(); ctx.translate(sg * w * 0.38, topY + 14); ctx.rotate(sg * 0.25 + flop);
        ctx.fillStyle = col; ctx.strokeStyle = dark; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(0, -46, 17, 50, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,170,200,.85)'; ctx.beginPath(); ctx.ellipse(0, -46, 8, 36, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    } else if (T === 4 && !back) {   // קוצים על הראש
      ctx.fillStyle = dark;
      for (let i = -2; i <= 2; i++) {
        const sx = i * w * 0.22, sy = topY + Math.abs(i) * 8 + 6;
        ctx.beginPath(); ctx.moveTo(sx - 13, sy + 4); ctx.lineTo(sx, sy - 30 + Math.abs(i) * 6); ctx.lineTo(sx + 13, sy + 4); ctx.closePath(); ctx.fill();
      }
    } else if (T === 5 && back) {   // קרן חד-קרן
      const gr = ctx.createLinearGradient(0, topY - 70, 0, topY + 10);
      gr.addColorStop(0, '#ffe3f6'); gr.addColorStop(0.5, '#ffd36b'); gr.addColorStop(1, '#ff9ad5');
      ctx.fillStyle = gr; ctx.strokeStyle = '#c86fa5'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-15, topY + 12); ctx.lineTo(0, topY - 72); ctx.lineTo(15, topY + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(200,111,165,.6)'; ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) { const yy = topY - 8 - k * 16; ctx.beginPath(); ctx.moveTo(-11 + k * 2.6, yy + 6); ctx.lineTo(11 - k * 2.6, yy); ctx.stroke(); }
    }
  }

  function drawPattern(ctx, P, w, h, col, light, dark) {
    if (P === 1) {   // נקודות
      ctx.fillStyle = 'rgba(255,255,255,.28)';
      const pts = [[-0.5, -0.5, 0.17], [0.45, -0.3, 0.13], [-0.2, 0.45, 0.2], [0.55, 0.5, 0.12], [0.05, -0.1, 0.1], [-0.7, 0.2, 0.11]];
      for (const [a, b, r] of pts) { ctx.beginPath(); ctx.arc(a * w, b * h, r * Math.max(w, h), 0, Math.PI * 2); ctx.fill(); }
    } else if (P === 2) {   // פסים
      ctx.fillStyle = 'rgba(0,0,0,.16)';
      for (let i = -3; i <= 3; i++) ctx.fillRect(-w * 1.3, i * h * 0.32 - 7, w * 2.6, 14);
    } else if (P === 3) {   // בטן
      ctx.fillStyle = U0.shade(col, 0.6);
      ctx.beginPath(); ctx.ellipse(0, h * 0.5, w * 0.58, h * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  const U0 = GK.U;

  function drawEyes(U, ctx, E, w, h, fy, t, an) {
    const blink = an.blink, lx = an.look ? an.look.x : 0, ly = an.look ? an.look.y : 0;
    const eye = (x, y, r, sleepy) => {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b1d3a'; ctx.lineWidth = 3;
      U.circle(ctx, x, y, r); ctx.fill(); ctx.stroke();
      if (blink) {
        ctx.fillStyle = '#2b1d3a'; ctx.fillRect(x - r, y - 2, r * 2, 4);
        return;
      }
      ctx.fillStyle = '#2b1d3a'; U.circle(ctx, x + lx * r * 0.35, y + ly * r * 0.35, r * 0.5); ctx.fill();
      ctx.fillStyle = '#fff'; U.circle(ctx, x + lx * r * 0.35 - r * 0.18, y + ly * r * 0.35 - r * 0.2, r * 0.17); ctx.fill();
      if (sleepy) {   // עפעף כבד
        ctx.fillStyle = U.shade(COLORS[an.col || 0], -0.1);
        ctx.beginPath(); ctx.arc(x, y, r + 1.5, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = '#2b1d3a'; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke();
      }
    };
    if (E === 0) { eye(-w * 0.32, fy, 21); eye(w * 0.32, fy, 21); }
    else if (E === 1) eye(0, fy - 4, 36);
    else if (E === 2) { eye(-w * 0.4, fy + 4, 17); eye(0, fy - 14, 19); eye(w * 0.4, fy + 4, 17); }
    else if (E === 3) {   // עיניים על גבעולים
      for (const sg of [-1, 1]) {
        const ex = sg * w * 0.3 + Math.sin(t * 4 + sg) * 5, ey = -h - 34;
        ctx.strokeStyle = '#2b1d3a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(sg * w * 0.2, -h + 12); ctx.lineTo(ex, ey); ctx.stroke();
        eye(ex, ey, 18);
      }
      ctx.fillStyle = '#2b1d3a'; ctx.beginPath(); ctx.ellipse(0, fy + 4, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
    } else if (E === 4) { eye(-w * 0.32, fy, 22, true); eye(w * 0.32, fy, 22, true); }
    else {   // הרבה עיניים קטנות
      const pts = [[-0.45, 0.05, 12], [-0.18, -0.2, 14], [0.12, 0.02, 11], [0.38, -0.18, 13], [0.5, 0.12, 9]];
      for (const [a, b, r] of pts) eye(a * w, fy + b * h, r);
    }
  }

  function drawMouth(U, ctx, M, my, open, sad) {
    ctx.strokeStyle = '#2b1d3a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    const o = Math.max(0, Math.min(1, open));
    if (sad) {
      ctx.beginPath(); ctx.arc(0, my + 14, 18, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      return;
    }
    if (M === 0) {   // חיוך
      ctx.fillStyle = '#5a1f2e';
      ctx.beginPath(); ctx.moveTo(-26, my - 4); ctx.quadraticCurveTo(0, my + 20 + o * 18, 26, my - 4); ctx.quadraticCurveTo(0, my + 6 + o * 8, -26, my - 4); ctx.fill(); ctx.stroke();
    } else if (M === 1) {   // חיוך ענק עם שיניים
      ctx.fillStyle = '#5a1f2e';
      ctx.beginPath(); ctx.moveTo(-40, my - 8); ctx.quadraticCurveTo(0, my + 36 + o * 16, 40, my - 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      for (let i = -3; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 12 + 1, my - 7); ctx.lineTo(i * 12 + 6, my + 3); ctx.lineTo(i * 12 + 11, my - 7); ctx.fill(); }
    } else if (M === 2) {   // לשון בחוץ
      ctx.beginPath(); ctx.moveTo(-22, my); ctx.quadraticCurveTo(0, my + 14, 22, my); ctx.stroke();
      ctx.fillStyle = '#ff6b8b'; ctx.strokeStyle = '#b8325a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-6, my + 6); ctx.quadraticCurveTo(-10, my + 28 + o * 10, 4, my + 30 + o * 10); ctx.quadraticCurveTo(14, my + 24, 9, my + 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (M === 3) {   // ניבים חמודים
      ctx.beginPath(); ctx.moveTo(-26, my); ctx.quadraticCurveTo(0, my + 12 + o * 10, 26, my); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b1d3a'; ctx.lineWidth = 2.5;
      for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * 14 - 6, my + 4); ctx.lineTo(sg * 14, my + 18); ctx.lineTo(sg * 14 + 6, my + 5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    } else {   // "או!"
      ctx.fillStyle = '#5a1f2e';
      ctx.beginPath(); ctx.ellipse(0, my + 6, 12 + o * 6, 15 + o * 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  // ---------- קולות מצחיקים ----------
  function pitchOf(m) { return [1, 1.25, 0.9, 0.95, 0.75, 1.1][m.body] * (m.legs === 3 ? 1.1 : 1); }
  function voice(g, m, beat) {
    const p = pitchOf(m) * (beat % 4 === 3 ? 1.33 : beat % 2 ? 1.12 : 1);
    switch (m.mouth) {
      case 0: g.tone({ type: 'triangle', f: 523 * p, f2: 660 * p, dur: 0.16, vol: 0.16 }); break;
      case 1: g.tone({ type: 'sawtooth', f: 150 * p, f2: 95 * p, dur: 0.22, vol: 0.07 }); g.noise({ f: 700, f2: 200, dur: 0.18, vol: 0.06 }); break;
      case 2: for (let i = 0; i < 4; i++) g.tone({ type: 'square', f: (330 + (i % 2) * 90) * p, dur: 0.04, vol: 0.05, delay: i * 0.045 }); break;
      case 3: g.tone({ type: 'square', f: 760 * p, f2: 420 * p, dur: 0.18, vol: 0.06 }); break;
      default: g.tone({ type: 'sine', f: 280 * p, f2: 620 * p, dur: 0.3, vol: 0.18 });
    }
    if (m.legs === 3) g.tone({ type: 'sine', f: 180, f2: 640, dur: 0.16, vol: 0.13, delay: 0.12 });
    if (m.legs === 4 && beat % 2 === 0) g.noise({ filter: 'bandpass', f: 600, f2: 250, dur: 0.12, vol: 0.12 });
    if (m.top === 2 && beat % 2) g.tone({ type: 'triangle', f: 1600, dur: 0.05, vol: 0.06, delay: 0.08 });
  }

  // ---------- מצב ----------
  const copy = m => Object.assign({}, m);
  const same = (a, b) => CATS.every(c => a[c] === b[c]);
  const diffs = (a, b) => CATS.filter(c => a[c] !== b[c]);
  function randomMonster() { const m = {}; for (const c of CATS) m[c] = Math.floor(Math.random() * COUNT[c]); return m; }
  function newTarget(g) {
    const S = g.s, [lo, hi] = CHANGES[g.diff] || CHANGES[0];
    const n = lo + Math.floor(Math.random() * (hi - lo + 1));
    const tg = copy(S.m), cats = g.shuffle(CATS.slice()).slice(0, n);
    for (const c of cats) { let v; do v = Math.floor(Math.random() * COUNT[c]); while (v === S.m[c]); tg[c] = v; }
    S.target = tg; S.tStart = S.t;
  }

  const act = {
    cat(g, i) {
      const S = g.s;
      if (S.dance > 0) return;
      i = (i + CATS.length) % CATS.length;
      if (S.cat !== i) { S.cat = i; g.sfx('move', { p: 1 + i * 0.06 }); }
    },
    opt(g, v) {
      const S = g.s, c = CATS[S.cat];
      if (S.dance > 0) return;
      v = (v + COUNT[c]) % COUNT[c];
      if (S.m[c] === v) return;
      S.m[c] = v; S.pop = 1; S.wrongT = 0;
      g.sfx('pop', { p: 0.8 + v * 0.07 });
      g.burst(235, 330, { n: 8, color: [COLORS[S.m.color], '#fff'], speed: 3, life: 22 });
    },
    random(g) {
      const S = g.s;
      if (S.dance > 0) return;
      S.m = randomMonster(); S.pop = 1; S.wrongT = 0;
      g.sfx('whoosh');
      g.burst(235, 330, { n: 26, color: COLORS, speed: 5, life: 34, shape: 'square' });
    },
    alive(g) {
      const S = g.s;
      if (S.dance > 0 || S.over) return;
      if (g.mode === 'match') {
        const dd = diffs(S.m, S.target);
        if (dd.length) {
          S.dance = 1.4; S.sad = true; S.wrong = dd; S.wrongT = 2.2;
          S.timeLeft = Math.max(0, S.timeLeft - 5);
          g.float(235, 160, '-5', { color: '#ff7b7b', size: 30 });
          g.msg(g.t('wrong', { n: dd.length }), 1300, '#ffb3a8');
          g.sfx('error'); g.shake(5);
          return;
        }
        const took = S.t - S.tStart, bonus = Math.max(0, Math.round(50 - took * 4));
        S.matched++; g.score += 100 + bonus;
        g.float(235, 150, '+' + (100 + bonus), { color: '#ffe066', size: 34 });
        g.msg(g.t('perfect'), 1200, '#9dffa8');
      } else {
        S.made++;
        S.name = monsterName(g, S.made * 31 + CATS.reduce((a, c) => a * 7 + S.m[c], 1));
        g.msg(g.t('hello', { name: S.name }), 1600, COLORS[S.m.color]);
        S.gal.unshift(copy(S.m)); if (S.gal.length > 5) S.gal.length = 5;
        if (!g.demo) g.save('gallery', S.gal);
      }
      S.dance = DANCE; S.sad = false; S.beat = 0; S.beatT = 0;
      g.sfx('power');
      g.burst(235, 300, { n: 40, color: COLORS, speed: 6, life: 46, shape: 'square' });
      g.flash('#ffffff', 0.18);
    },
  };

  function botStep(g) {
    const S = g.s;
    if (S.dance > 0 || S.over) return;
    if ((S.botT -= DT) > 0) return;
    S.botT = 0.25 + Math.random() * 0.3;
    if (g.mode === 'match') {
      const dd = diffs(S.m, S.target);
      if (!dd.length) { act.alive(g); return; }
      const ci = CATS.indexOf(dd[0]);
      if (S.cat !== ci) { act.cat(g, ci); return; }
      // לפעמים טועה בדרך, כמו ילד
      act.opt(g, Math.random() < 0.15 ? S.m[dd[0]] + 1 : S.target[dd[0]]);
    } else {
      if (Math.random() < 0.18) { act.alive(g); return; }
      if (Math.random() < 0.1) { act.random(g); return; }
      if (Math.random() < 0.4) act.cat(g, Math.floor(Math.random() * CATS.length));
      else act.opt(g, Math.floor(Math.random() * COUNT[CATS[S.cat]]));
    }
  }

  // ---------- ציור ----------
  function drawRoom(U, ctx, w, h, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#3b2468'); gr.addColorStop(1, '#5a2f7d');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // טפט עם כוכבים
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    for (let y = 20; y < h * 0.78; y += 46) for (let x = ((y / 46) % 2) * 23 + 12; x < w; x += 46) { ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); }
    // רצפה
    const fy = h * 0.8;
    const fg = ctx.createLinearGradient(0, fy, 0, h);
    fg.addColorStop(0, '#7a4a2a'); fg.addColorStop(1, '#4e2e19');
    ctx.fillStyle = fg; ctx.fillRect(0, fy, w, h - fy);
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2;
    for (let x = -40; x < w + 40; x += 60) { ctx.beginPath(); ctx.moveTo(x, fy); ctx.lineTo(x - 40, h); ctx.stroke(); }
    // זרקור
    const sp = ctx.createRadialGradient(w / 2, fy + 20, 10, w / 2, fy, w * 0.55);
    sp.addColorStop(0, 'rgba(255,240,180,.35)'); sp.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = sp; ctx.fillRect(0, 0, w, h);
    // במה עגולה
    ctx.fillStyle = '#c9476b'; ctx.beginPath(); ctx.ellipse(w / 2, fy + 34, w * 0.36, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff6f91'; ctx.beginPath(); ctx.ellipse(w / 2, fy + 28, w * 0.36, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.lineDashOffset = -t * 30;
    ctx.beginPath(); ctx.ellipse(w / 2, fy + 28, w * 0.33, 20, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }

  function button(g, ctx, r, label, col, hot, big) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.3)'; g.rr(ctx, r.x, r.y + 4, r.w, r.h, 16); ctx.fill();
    const gr = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    gr.addColorStop(0, g.shade(col, hot ? 0.35 : 0.2)); gr.addColorStop(1, g.shade(col, -0.15));
    ctx.fillStyle = gr; g.rr(ctx, r.x, r.y, r.w, r.h, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.stroke();
    g.text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, { size: big ? 25 : 19, color: '#fff', stroke: 'rgba(0,0,0,.35)', strokeW: 4, maxW: r.w - 14 });
    ctx.restore();
  }

  function drawPanel(g, ctx, S, t) {
    // רקע הפאנל
    ctx.fillStyle = '#24163f'; ctx.fillRect(472, 0, 328, 600);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(472, 0, 3, 600);
    const cat = CATS[S.cat];
    g.text(ctx, g.t('pick', { cat: g.t(cat) }), 584, 34, { size: 20, color: '#ffd166', maxW: 200 });
    // אפשרויות: המפלצון עצמו עם החלק הזה מוחלף
    for (let i = 0; i < 9; i++) {
      const r = optRect(i);
      if (i >= COUNT[cat]) continue;
      const on = S.m[cat] === i, hov = S.hover && S.hover.k === 'opt' && S.hover.i === i;
      ctx.fillStyle = on ? 'rgba(255,209,102,.28)' : hov ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.06)';
      g.rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
      if (on) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke(); }
      const mm = copy(S.m); mm[cat] = i;
      ctx.save(); g.rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.clip();
      drawMonster(g, ctx, mm, r.x + r.w / 2, r.y + r.h - 8, 0.27, { t: t + i * 0.7, col: mm.color });
      ctx.restore();
    }
    // לשוניות החלקים
    CATS.forEach((c, i) => {
      const r = tabRect(i), on = S.cat === i, hov = S.hover && S.hover.k === 'tab' && S.hover.i === i;
      const bad = S.wrongT > 0 && S.wrong && S.wrong.includes(c);
      ctx.fillStyle = on ? '#ffd166' : hov ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.09)';
      g.rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
      if (bad) { ctx.strokeStyle = 'rgba(255,90,90,' + (0.6 + Math.sin(t * 14) * 0.4) + ')'; ctx.lineWidth = 4; ctx.stroke(); }
      g.text(ctx, g.t(c), r.x + r.w / 2, r.y + r.h / 2 + 1, { size: 17, color: on ? '#2b1d3a' : '#fff', maxW: r.w - 10 });
      // נקודות: כמה אפשרויות ואיזו נבחרה
      const n = COUNT[c], dw = Math.min(9, (r.w - 16) / n);
      for (let k = 0; k < n; k++) { ctx.fillStyle = k === S.m[c] ? (on ? '#2b1d3a' : '#ffd166') : (on ? 'rgba(43,29,58,.3)' : 'rgba(255,255,255,.25)'); ctx.beginPath(); ctx.arc(r.x + r.w / 2 - (n - 1) * dw / 2 + k * dw, r.y + r.h - 9, 2.6, 0, Math.PI * 2); ctx.fill(); }
    });
    // מידע מתחת לרשת
    if (g.mode === 'match') {
      const left = Math.ceil(S.timeLeft);
      g.text(ctx, g.t('time') + ' ' + left, 584, 390, { size: 26, color: left <= 10 ? '#ff7b7b' : '#fff' });
      ctx.fillStyle = 'rgba(255,255,255,.12)'; g.rr(ctx, 494, 412, 180, 14, 7); ctx.fill();
      ctx.fillStyle = left <= 10 ? '#ff7b7b' : '#7be0c8'; g.rr(ctx, 494, 412, 180 * Math.max(0, S.timeLeft / TIME[g.diff]), 14, 7); ctx.fill();
      g.text(ctx, g.t('matched') + ': ' + S.matched, 584, 452, { size: 20, color: '#ffd166' });
    } else {
      if (S.name) g.text(ctx, S.name, 584, 400, { size: 28, color: COLORS[S.m.color], stroke: 'rgba(0,0,0,.4)', strokeW: 4 });
      g.text(ctx, g.t('made') + ': ' + S.made, 584, 446, { size: 18, color: '#cbb8ff' });
    }
    button(g, ctx, BTN_RND, '🎲 ' + g.t('random'), '#7a5cff', S.hover && S.hover.k === 'rnd', false);
    button(g, ctx, BTN_GO, g.t('alive'), '#ff5f8f', S.hover && S.hover.k === 'go', true);
  }

  function drawStage(g, ctx, S, t) {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 472, 600); ctx.clip();
    drawRoom(g, ctx, 472, 600, t);
    const look = { x: g.clamp((g.ptr.x - 235) / 300, -1, 1), y: g.clamp((g.ptr.y - 280) / 300, -1, 1) };
    const d = S.dance > 0 ? Math.min(1, S.dance * 2) : 0;
    const sc = 1 + (S.pop > 0 ? Math.sin(S.pop * Math.PI) * 0.08 : 0);
    drawMonster(g, ctx, S.m, 235, 508, sc, { t: S.t, dance: d, blink: S.blink > 0, look, mouth: d ? Math.abs(Math.sin(S.t * 7.5)) : 0, sad: S.sad && S.dance > 0, col: S.m.color });
    // תווים מעופפים בזמן הריקוד
    if (S.dance > 0 && !S.sad) for (let i = 0; i < 4; i++) {
      const a = S.t * 2 + i * 1.6, nx = 235 + Math.cos(a) * 170, ny = 240 + Math.sin(a * 1.3) * 90;
      g.text(ctx, i % 2 ? '♪' : '♫', nx, ny, { size: 30, color: ['#ffd166', '#9dffa8', '#8fd3ff', '#ff9ad5'][i], alpha: 0.85 });
    }
    if (g.mode === 'match' && S.target) {
      // כרטיס "בנה אותי"
      const r = CARD;
      ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.rotate(-0.04); ctx.translate(-r.w / 2, -r.h / 2);
      ctx.fillStyle = 'rgba(0,0,0,.3)'; g.rr(ctx, 4, 6, r.w, r.h, 12); ctx.fill();
      ctx.fillStyle = '#fff6e0'; g.rr(ctx, 0, 0, r.w, r.h, 12); ctx.fill();
      ctx.fillStyle = '#e8dcc0'; g.rr(ctx, 10, 34, r.w - 20, r.h - 44, 8); ctx.fill();
      g.text(ctx, g.t('wanted'), r.w / 2, 18, { size: 17, color: '#7a3b12', maxW: r.w - 14 });
      ctx.save(); g.rr(ctx, 10, 34, r.w - 20, r.h - 44, 8); ctx.clip();
      drawMonster(g, ctx, S.target, r.w / 2, r.h - 16, 0.4, { t: S.t + 1, col: S.target.color });
      ctx.restore();
      ctx.fillStyle = '#e04f5f'; g.circle(ctx, r.w / 2, 2, 6); ctx.fill();
      ctx.restore();
    } else if (S.gal.length) {
      // גלריה: המדף עם המפלצונים האחרונים
      g.text(ctx, g.t('gallery'), 236, 18, { size: 15, color: 'rgba(255,255,255,.7)' });
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(20, 98, 432, 10);
      ctx.fillStyle = '#6a4220'; ctx.fillRect(20, 106, 432, 4);
      S.gal.forEach((m, i) => drawMonster(g, ctx, m, 60 + i * 88, 98, 0.24, { t: S.t + i, col: m.color }));
    }
    ctx.restore();
  }

  function hitTest(g, p) {
    if (inR(p, BTN_GO)) return { k: 'go' };
    if (inR(p, BTN_RND)) return { k: 'rnd' };
    for (let i = 0; i < CATS.length; i++) if (inR(p, tabRect(i))) return { k: 'tab', i };
    const cat = CATS[g.s.cat];
    for (let i = 0; i < COUNT[cat]; i++) if (inR(p, optRect(i))) return { k: 'opt', i };
    if (p.x < 472 && p.y > 180) return { k: 'monster' };
    return null;
  }

  GK.register('monster-maker', {
    w: 800, h: 600, bg: '#2b1a4a', accent: '#ff7ac8',
    modes: [{ id: 'free', label: 'mFree' }, { id: 'match', label: 'mMatch' }],
    diffs: true, diffModes: ['match'],
    text: TXT,

    init(g) {
      const gal = g.load('gallery', []);
      const S = g.s = { m: { body: 0, color: 0, eyes: 0, top: 1, mouth: 0, legs: 0, pattern: 0 }, cat: 0, t: 0, dance: 0, sad: false, beat: 0, beatT: 0, blink: 0, pop: 0, hover: null, made: 0, matched: 0, name: '', gal: Array.isArray(gal) ? gal.filter(x => x && CATS.every(c => x[c] >= 0 && x[c] < COUNT[c])).slice(0, 5) : [], target: null, timeLeft: TIME[g.diff] || 100, tStart: 0, wrong: null, wrongT: 0, botT: 0.5, over: false };
      if (g.demo) { S.m = { body: 5, color: 1, eyes: 2, top: 2, mouth: 1, legs: 3, pattern: 1 }; S.dance = 99; return; }
      if (g.mode === 'match') { S.m = randomMonster(); newTarget(g); }
    },

    idle(g) { const S = g.s; if (S) { S.t += DT; if (S.blink > 0) S.blink -= DT; else if (Math.random() < 0.006) S.blink = 0.14; } },

    step(g) {
      const S = g.s;
      S.t += DT;
      if (S.pop > 0) S.pop = Math.max(0, S.pop - DT * 4);
      if (S.blink > 0) S.blink -= DT; else if (Math.random() < 0.006) S.blink = 0.14;
      if (S.wrongT > 0) S.wrongT -= DT;
      S.hover = !g.touch && g.ptr.over ? hitTest(g, g.ptr) : null;
      g.canvas.style.cursor = S.hover && S.hover.k !== 'monster' ? 'pointer' : 'default';
      // מקשים
      const ax = g.axisHit();
      if (ax.y) act.cat(g, S.cat + ax.y);
      if (ax.x) act.opt(g, S.m[CATS[S.cat]] + ax.x);
      for (let i = 1; i <= 7; i++) if (g.hit('Digit' + i)) act.cat(g, i - 1);
      if (g.hit('Space') || g.hit('Enter')) act.alive(g);
      if (g.hit('KeyR')) act.random(g);
      // ריקוד וקולות
      if (S.dance > 0) {
        S.dance -= DT;
        if (!S.sad && (S.beatT -= DT) <= 0) {
          S.beatT = 0.42; voice(g, S.m, S.beat++);
          g.burst(235 + g.rnd(-120, 120), 200 + g.rnd(-40, 40), { n: 4, color: COLORS, speed: 2, life: 30, shape: 'square' });
        }
        if (S.sad && S.beatT <= 0) { S.beatT = 9; g.tone({ type: 'triangle', f: 300, f2: 180, dur: 0.5, vol: 0.12 }); }
        if (S.dance <= 0) {
          S.dance = 0;
          if (g.mode === 'match' && !S.sad && !S.over) { S.m = copy(S.m); newTarget(g); g.sfx('score'); }
          S.sad = false;
        }
      }
      if (g.mode === 'match' && !S.over) {
        S.timeLeft -= DT;
        if (S.timeLeft <= 10 && Math.floor(S.timeLeft + DT) !== Math.floor(S.timeLeft) && S.timeLeft > 0) g.sfx('tick');
        if (S.timeLeft <= 0) {
          S.timeLeft = 0; S.over = true;
          g.msg(g.t('timeUp'), 1200, '#ffd166');
          g.end({ score: g.score, text: g.t('result', { n: S.matched }) });
        }
        const b = g.getBest();
        g.hud([[g.t('score'), g.score], [g.t('best'), b === null ? '—' : Math.max(b, g.score)], [g.t('time'), Math.ceil(S.timeLeft)]]);
      } else g.hud([[g.t('made'), S.made, '#ff7ac8']]);
    },

    bot(g) { botStep(g); },

    onPointer(g, type, p) {
      if (type !== 'down') return;
      const h = hitTest(g, p);
      if (!h) return;
      if (h.k === 'go') act.alive(g);
      else if (h.k === 'rnd') act.random(g);
      else if (h.k === 'tab') act.cat(g, h.i);
      else if (h.k === 'opt') act.opt(g, h.i);
      else if (h.k === 'monster' && !g.s.dance) { g.s.pop = 1; g.sfx('bounce', { p: pitchOf(g.s.m) }); g.burst(p.x, p.y, { n: 6, color: '#fff', speed: 2, life: 18 }); }
    },

    draw(g, ctx) {
      const S = g.s, t = S.t;
      drawStage(g, ctx, S, t);
      drawPanel(g, ctx, S, t);
    },

    cover(ctx, w, h, k) {
      drawRoom(k, ctx, w, h, 0.3);
      const ms = [
        { body: 3, color: 0, eyes: 1, top: 1, mouth: 1, legs: 0, pattern: 3 },
        { body: 5, color: 1, eyes: 2, top: 2, mouth: 2, legs: 3, pattern: 1 },
        { body: 1, color: 3, eyes: 3, top: 3, mouth: 0, legs: 2, pattern: 2 },
        { body: 4, color: 4, eyes: 5, top: 5, mouth: 3, legs: 1, pattern: 0 },
      ];
      drawMonster(k, ctx, ms[2], w * 0.14, h * 0.86, 0.95, { t: 0.4, dance: 1, col: 3 });
      drawMonster(k, ctx, ms[3], w * 0.86, h * 0.88, 0.9, { t: 1.1, dance: 1, col: 4, mouth: 0.6 });
      drawMonster(k, ctx, ms[0], w * 0.33, h * 0.95, 1.05, { t: 0.15, dance: 1, col: 0, mouth: 0.8, look: { x: 0.5, y: 0.2 } });
      drawMonster(k, ctx, ms[1], w * 0.62, h * 0.95, 1.1, { t: 0.3, dance: 1, col: 1, mouth: 1, look: { x: -0.4, y: 0 } });
      const notes = [[0.2, 0.2, '#ffd166'], [0.47, 0.12, '#9dffa8'], [0.75, 0.22, '#8fd3ff'], [0.9, 0.45, '#ff9ad5']];
      for (const [x, y, c] of notes) k.text(ctx, '♪', w * x, h * y, { size: 54, color: c, stroke: 'rgba(0,0,0,.3)', strokeW: 4 });
      const R = k.seeded(5);
      for (let i = 0; i < 60; i++) { ctx.fillStyle = COLORS[i % 8]; ctx.save(); ctx.translate(R() * w, R() * h * 0.6); ctx.rotate(R() * 3); ctx.fillRect(-5, -3, 10, 6); ctx.restore(); }
    },
  });
})();
