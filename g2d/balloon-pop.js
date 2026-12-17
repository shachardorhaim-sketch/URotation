// ============================================================
//  פופ! בלונים בצבעים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  בלונים עולים מלמטה. הדובון בוני מחזיק שלט עם צבע המטרה — מפוצצים רק בלונים בצבע הזה.
//  הצבע מתחלף כל כמה שניות. רצף פיצוצים = מכפיל. בלוני קוצים — לא לגעת!
//  בלון זהב נותן בונוס, בלון קשת מפוצץ את כל בלוני המטרה. 60 שניות או מצב בלי סוף.
// ============================================================
(function () {
  const W = 800, H = 600, TAU = Math.PI * 2;
  const COLS = [
    { key: 'red', c: '#ff4d5e', d: '#c22a3a', sym: 'heart' },
    { key: 'blue', c: '#4d9dff', d: '#2a64c2', sym: 'drop' },
    { key: 'green', c: '#4fd16a', d: '#2a9a44', sym: 'leaf' },
    { key: 'yellow', c: '#ffd23f', d: '#d4a20a', sym: 'star' },
    { key: 'purple', c: '#a66bff', d: '#6e3ad0', sym: 'moon' },
    { key: 'orange', c: '#ff9a3a', d: '#d0661a', sym: 'circle' },
  ];
  const DIFF = [
    { colors: 4, sp: 1.15, every: 34, spiky: 0.06, ramp: 0.5 },
    { colors: 5, sp: 1.45, every: 28, spiky: 0.1, ramp: 0.7 },
    { colors: 6, sp: 1.8, every: 23, spiky: 0.14, ramp: 0.9 },
  ];
  const ROUND = 60, SWITCH = 7.5, CROSS_V = 8.5;
  const compact = (arr, keep) => { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; };

  const TXT = {
    he: { title: 'פופ! בלונים בצבעים', help: ['פוצצו רק בלונים בצבע שעל השלט של בוני', 'הצבע מתחלף כל כמה שניות — שימו לב!', 'רצף פיצוצים נכונים מגדיל את המכפיל', 'בלון קוצים אפור — לא לגעת! בלון זהב = בונוס, בלון קשת = פיצוץ ענק', 'עכבר: לחיצה על בלון. מקלדת: חצים להזיז את הכוונת ורווח לפוצץ'], helpTouch: ['פוצצו רק בלונים בצבע שעל השלט של בוני', 'הצבע מתחלף כל כמה שניות — שימו לב!', 'רצף פיצוצים נכונים מגדיל את המכפיל', 'בלון קוצים אפור — לא לגעת! בלון זהב = בונוס, בלון קשת = פיצוץ ענק'], modeTimed: '60 שניות', modeEndless: 'בלי סוף', red: 'אדום', blue: 'כחול', green: 'ירוק', yellow: 'צהוב', purple: 'סגול', orange: 'כתום', popOnly: 'פוצצו רק:', oops: 'אופס!', ouch: 'אאוץ׳!', gold: 'בונוס!', rainbow: 'קשת!', newColor: 'צבע חדש!', popped: 'פוצצתם {n} בלונים · הרצף הכי ארוך {m}', combo: 'x{n}', escaped: 'בלון ברח' },
    en: { title: 'Pop! Color Balloons', help: ["Pop only the balloons in the color on Bonnie the bear's sign", 'The color changes every few seconds — stay sharp!', 'A streak of right pops raises your multiplier', 'Grey spiky balloon — don’t touch! Gold = bonus, rainbow = mega pop', 'Mouse: click a balloon. Keyboard: arrows move the sight, Space pops'], helpTouch: ["Tap only the balloons in the color on Bonnie the bear's sign", 'The color changes every few seconds — stay sharp!', 'A streak of right pops raises your multiplier', 'Grey spiky balloon — don’t touch! Gold = bonus, rainbow = mega pop'], modeTimed: '60 seconds', modeEndless: 'Endless', red: 'Red', blue: 'Blue', green: 'Green', yellow: 'Yellow', purple: 'Purple', orange: 'Orange', popOnly: 'Pop only:', oops: 'Oops!', ouch: 'Ouch!', gold: 'Bonus!', rainbow: 'Rainbow!', newColor: 'New color!', popped: 'You popped {n} balloons · best streak {m}', combo: 'x{n}', escaped: 'One got away' },
    ar: { title: 'بوب! بالونات ملوّنة', help: ['فرقع فقط البالونات بلون لافتة الدبّة بوني', 'يتغيّر اللون كل بضع ثوانٍ — انتبه!', 'سلسلة فرقعات صحيحة ترفع المضاعِف', 'البالون الرمادي الشائك — لا تلمسه! الذهبي = مكافأة، وقوس قزح = فرقعة ضخمة', 'الفأرة: انقر على البالون. لوحة المفاتيح: الأسهم لتحريك المؤشر والمسافة للفرقعة'], helpTouch: ['المس فقط البالونات بلون لافتة الدبّة بوني', 'يتغيّر اللون كل بضع ثوانٍ — انتبه!', 'سلسلة فرقعات صحيحة ترفع المضاعِف', 'البالون الرمادي الشائك — لا تلمسه! الذهبي = مكافأة، وقوس قزح = فرقعة ضخمة'], modeTimed: '60 ثانية', modeEndless: 'بلا نهاية', red: 'أحمر', blue: 'أزرق', green: 'أخضر', yellow: 'أصفر', purple: 'بنفسجي', orange: 'برتقالي', popOnly: 'فرقع فقط:', oops: 'أوبس!', ouch: 'آخ!', gold: 'مكافأة!', rainbow: 'قوس قزح!', newColor: 'لون جديد!', popped: 'فرقعت {n} بالوناً · أطول سلسلة {m}', combo: 'x{n}', escaped: 'هرب بالون' },
    es: { title: '¡Pop! Globos de colores', help: ['Revienta solo los globos del color del cartel de la osita Bonnie', 'El color cambia cada pocos segundos: ¡atento!', 'Una racha de aciertos sube el multiplicador', 'Globo gris con pinchos: ¡no lo toques! Dorado = bonus, arcoíris = megaexplosión', 'Ratón: haz clic en un globo. Teclado: flechas para la mira y Espacio para reventar'], helpTouch: ['Toca solo los globos del color del cartel de la osita Bonnie', 'El color cambia cada pocos segundos: ¡atento!', 'Una racha de aciertos sube el multiplicador', 'Globo gris con pinchos: ¡no lo toques! Dorado = bonus, arcoíris = megaexplosión'], modeTimed: '60 segundos', modeEndless: 'Sin fin', red: 'Rojo', blue: 'Azul', green: 'Verde', yellow: 'Amarillo', purple: 'Morado', orange: 'Naranja', popOnly: 'Revienta solo:', oops: '¡Uy!', ouch: '¡Ay!', gold: '¡Bonus!', rainbow: '¡Arcoíris!', newColor: '¡Color nuevo!', popped: 'Reventaste {n} globos · mejor racha {m}', combo: 'x{n}', escaped: 'Se escapó uno' },
    fr: { title: 'Pop ! Ballons de couleur', help: ["Éclate seulement les ballons de la couleur de la pancarte de Bonnie l'ourse", 'La couleur change toutes les quelques secondes : reste attentif !', 'Une série de bons pops augmente le multiplicateur', 'Ballon gris à piquants : n’y touche pas ! Doré = bonus, arc-en-ciel = méga pop', 'Souris : clique sur un ballon. Clavier : flèches pour viser, Espace pour éclater'], helpTouch: ["Touche seulement les ballons de la couleur de la pancarte de Bonnie l'ourse", 'La couleur change toutes les quelques secondes : reste attentif !', 'Une série de bons pops augmente le multiplicateur', 'Ballon gris à piquants : n’y touche pas ! Doré = bonus, arc-en-ciel = méga pop'], modeTimed: '60 secondes', modeEndless: 'Sans fin', red: 'Rouge', blue: 'Bleu', green: 'Vert', yellow: 'Jaune', purple: 'Violet', orange: 'Orange', popOnly: 'Éclate seulement :', oops: 'Oups !', ouch: 'Aïe !', gold: 'Bonus !', rainbow: 'Arc-en-ciel !', newColor: 'Nouvelle couleur !', popped: 'Tu as éclaté {n} ballons · meilleure série {m}', combo: 'x{n}', escaped: 'Un ballon s’est envolé' },
    pt: { title: 'Pop! Balões coloridos', help: ['Estoure só os balões da cor da placa da ursinha Bonnie', 'A cor muda a cada poucos segundos: fique atento!', 'Uma sequência de acertos aumenta o multiplicador', 'Balão cinza com espinhos: não toque! Dourado = bônus, arco-íris = megaestouro', 'Mouse: clique num balão. Teclado: setas movem a mira e Espaço estoura'], helpTouch: ['Toque só nos balões da cor da placa da ursinha Bonnie', 'A cor muda a cada poucos segundos: fique atento!', 'Uma sequência de acertos aumenta o multiplicador', 'Balão cinza com espinhos: não toque! Dourado = bônus, arco-íris = megaestouro'], modeTimed: '60 segundos', modeEndless: 'Sem fim', red: 'Vermelho', blue: 'Azul', green: 'Verde', yellow: 'Amarelo', purple: 'Roxo', orange: 'Laranja', popOnly: 'Estoure só:', oops: 'Opa!', ouch: 'Ai!', gold: 'Bônus!', rainbow: 'Arco-íris!', newColor: 'Cor nova!', popped: 'Você estourou {n} balões · melhor sequência {m}', combo: 'x{n}', escaped: 'Um escapou' },
    ru: { title: 'Поп! Цветные шарики', help: ['Лопай только шарики того цвета, что на табличке медвежонка Бонни', 'Цвет меняется каждые несколько секунд — будь внимателен!', 'Серия верных хлопков увеличивает множитель', 'Серый колючий шарик — не трогай! Золотой — бонус, радужный — мегахлопок', 'Мышь: щёлкни по шарику. Клавиатура: стрелки двигают прицел, Пробел лопает'], helpTouch: ['Касайся только шариков того цвета, что на табличке медвежонка Бонни', 'Цвет меняется каждые несколько секунд — будь внимателен!', 'Серия верных хлопков увеличивает множитель', 'Серый колючий шарик — не трогай! Золотой — бонус, радужный — мегахлопок'], modeTimed: '60 секунд', modeEndless: 'Без конца', red: 'Красный', blue: 'Синий', green: 'Зелёный', yellow: 'Жёлтый', purple: 'Фиолетовый', orange: 'Оранжевый', popOnly: 'Лопай только:', oops: 'Ой!', ouch: 'Ай!', gold: 'Бонус!', rainbow: 'Радуга!', newColor: 'Новый цвет!', popped: 'Ты лопнул {n} шариков · лучшая серия {m}', combo: 'x{n}', escaped: 'Шарик улетел' },
    de: { title: 'Pop! Bunte Ballons', help: ['Lass nur Ballons in der Farbe auf dem Schild von Bärin Bonnie platzen', 'Die Farbe wechselt alle paar Sekunden — pass auf!', 'Eine Serie richtiger Treffer erhöht den Multiplikator', 'Grauer Stachelballon — nicht anfassen! Gold = Bonus, Regenbogen = Megaknall', 'Maus: Ballon anklicken. Tastatur: Pfeile bewegen das Visier, Leertaste lässt platzen'], helpTouch: ['Tippe nur Ballons in der Farbe auf dem Schild von Bärin Bonnie an', 'Die Farbe wechselt alle paar Sekunden — pass auf!', 'Eine Serie richtiger Treffer erhöht den Multiplikator', 'Grauer Stachelballon — nicht anfassen! Gold = Bonus, Regenbogen = Megaknall'], modeTimed: '60 Sekunden', modeEndless: 'Endlos', red: 'Rot', blue: 'Blau', green: 'Grün', yellow: 'Gelb', purple: 'Lila', orange: 'Orange', popOnly: 'Nur platzen lassen:', oops: 'Hoppla!', ouch: 'Autsch!', gold: 'Bonus!', rainbow: 'Regenbogen!', newColor: 'Neue Farbe!', popped: 'Du hast {n} Ballons platzen lassen · beste Serie {m}', combo: 'x{n}', escaped: 'Einer ist entwischt' },
  };

  // ---------- ציור ----------
  function drawSym(ctx, sym, s, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    if (sym === 'heart') { ctx.moveTo(0, s * 0.8); ctx.bezierCurveTo(-s * 1.3, 0, -s * 0.7, -s * 1.1, 0, -s * 0.35); ctx.bezierCurveTo(s * 0.7, -s * 1.1, s * 1.3, 0, 0, s * 0.8); }
    else if (sym === 'drop') { ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.9, s * 0.1, 0, s * 0.8); ctx.quadraticCurveTo(-s * 0.9, s * 0.1, 0, -s); }
    else if (sym === 'leaf') { ctx.moveTo(-s * 0.8, s * 0.6); ctx.quadraticCurveTo(-s * 0.7, -s * 0.9, s * 0.8, -s * 0.7); ctx.quadraticCurveTo(s * 0.6, s * 0.7, -s * 0.8, s * 0.6); }
    else if (sym === 'star') { for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.45 : s, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }
    else if (sym === 'moon') { ctx.arc(0, 0, s * 0.85, 0.6, TAU - 0.6); ctx.arc(s * 0.45, 0, s * 0.6, TAU - 1.2, 1.2, true); }
    else { ctx.arc(0, 0, s * 0.7, 0, TAU); }
    ctx.closePath(); ctx.fill();
  }
  function drawBalloon(ctx, b, t) {
    const r = b.r;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.sin(t * 1.6 + b.ph) * 0.08);
    // חוט
    ctx.strokeStyle = 'rgba(80,80,90,.6)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(0, r * 1.12);
    for (let i = 1; i <= 6; i++) ctx.lineTo(Math.sin(t * 3 + b.ph + i) * 4, r * 1.12 + i * 9);
    ctx.stroke();
    let c1, c2;
    if (b.kind === 'spiky') { c1 = '#8a8f9c'; c2 = '#4a4e5a'; }
    else if (b.kind === 'gold') { c1 = '#ffe680'; c2 = '#d49a0a'; }
    else if (b.kind === 'rainbow') { c1 = '#ffffff'; c2 = '#c8c8ff'; }
    else { c1 = COLS[b.col].c; c2 = COLS[b.col].d; }
    // קוצים
    if (b.kind === 'spiky') {
      ctx.fillStyle = '#3a3e4a';
      for (let i = 0; i < 14; i++) { const a = i * TAU / 14; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.12) * r * 0.85, Math.sin(a - 0.12) * r); ctx.lineTo(Math.cos(a) * r * 1.22, Math.sin(a) * r * 1.3); ctx.lineTo(Math.cos(a + 0.12) * r * 0.85, Math.sin(a + 0.12) * r); ctx.fill(); }
    }
    // גוף
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.86, r, 0, 0, TAU);
    if (b.kind === 'rainbow') {
      const rg = ctx.createLinearGradient(-r, -r, r, r);
      ['#ff4d5e', '#ff9a3a', '#ffd23f', '#4fd16a', '#4d9dff', '#a66bff'].forEach((c, i) => rg.addColorStop(i / 5, c));
      ctx.fillStyle = rg;
    } else {
      const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.1);
      gr.addColorStop(0, GK.U.shade(c1, 0.45)); gr.addColorStop(0.45, c1); gr.addColorStop(1, c2);
      ctx.fillStyle = gr;
    }
    ctx.fill();
    // קשר
    ctx.fillStyle = b.kind === 'rainbow' ? '#a66bff' : c2;
    ctx.beginPath(); ctx.moveTo(-5, r * 1.14); ctx.lineTo(5, r * 1.14); ctx.lineTo(0, r * 0.96); ctx.closePath(); ctx.fill();
    // ברק
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-r * 0.32, -r * 0.42, r * 0.16, r * 0.28, -0.5, 0, TAU); ctx.fill();
    // סמל
    if (b.kind === 'normal') { ctx.globalAlpha = 0.5; drawSym(ctx, COLS[b.col].sym, r * 0.32, '#ffffff'); ctx.globalAlpha = 1; }
    else if (b.kind === 'gold') { drawSym(ctx, 'star', r * 0.42, '#fff6c0'); }
    else if (b.kind === 'spiky') {   // פרצוף מתבייש קטן
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.05, r * 0.14, 0, TAU); ctx.arc(r * 0.25, -r * 0.05, r * 0.14, 0, TAU); ctx.fill();
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.02, r * 0.07, 0, TAU); ctx.arc(r * 0.25, -r * 0.02, r * 0.07, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.3); ctx.lineTo(-r * 0.12, -r * 0.2); ctx.moveTo(r * 0.4, -r * 0.3); ctx.lineTo(r * 0.12, -r * 0.2); ctx.stroke();
    }
    ctx.restore();
  }
  function drawBack(ctx, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#7fd0ff'); gr.addColorStop(0.7, '#d8f2ff'); gr.addColorStop(1, '#fff2d8');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // עננים
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 5; i++) {
      const x = ((i * 190 + t * 8 * (1 + i % 2)) % (W + 200)) - 100, y = 90 + (i * 67) % 160;
      ctx.beginPath(); ctx.arc(x, y, 20, 0, TAU); ctx.arc(x + 24, y - 10, 26, 0, TAU); ctx.arc(x + 52, y, 20, 0, TAU); ctx.rect(x, y, 52, 20); ctx.fill();
    }
    // גלגל ענק ברקע
    const cx = 640, cy = 420, R = 120;
    ctx.strokeStyle = 'rgba(120,110,170,.35)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + t * 0.15; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke(); }
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + t * 0.15; ctx.fillStyle = ['rgba(255,120,140,.45)', 'rgba(120,180,255,.45)', 'rgba(255,210,90,.45)'][i % 3]; GK.U.rr(ctx, cx + Math.cos(a) * R - 9, cy + Math.sin(a) * R - 4, 18, 14, 4); ctx.fill(); }
    ctx.strokeStyle = 'rgba(120,110,170,.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx - 60, H); ctx.lineTo(cx, cy); ctx.lineTo(cx + 60, H); ctx.stroke();
    // גבעות ודשא
    ctx.fillStyle = '#9fe08a'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 540 - Math.sin(x * 0.008 + 1) * 24); ctx.lineTo(W, H); ctx.fill();
    ctx.fillStyle = '#7acc6a'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 572 - Math.sin(x * 0.015) * 12); ctx.lineTo(W, H); ctx.fill();
  }
  function drawBear(ctx, x, y, target, t, mood, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s || 1, s || 1);
    const bob = Math.sin(t * 3) * 2;
    // שלט
    ctx.save(); ctx.translate(0, -30 + bob);
    ctx.fillStyle = '#8a5a3a'; ctx.fillRect(-4, 0, 8, 40);
    ctx.fillStyle = '#fff8e8'; GK.U.rr(ctx, -46, -40, 92, 52, 12); ctx.fill();
    ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 3; ctx.stroke();
    if (target != null) {
      const C = COLS[target];
      ctx.fillStyle = C.c; ctx.beginPath(); ctx.ellipse(0, -14, 15, 18, 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(0, -14); ctx.globalAlpha = 0.6; drawSym(ctx, C.sym, 6, '#ffffff'); ctx.restore();
      ctx.fillStyle = C.d; ctx.beginPath(); ctx.moveTo(-3, 4); ctx.lineTo(3, 4); ctx.lineTo(0, 1); ctx.fill();
    }
    ctx.restore();
    // ראש
    const fur = '#c88a5a';
    ctx.fillStyle = fur;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * 22, 2, 10, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, 18, 28, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f0c8a0'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * 22, 2, 5, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(0, 28, 13, 10, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a2418'; ctx.beginPath(); ctx.ellipse(0, 23, 5, 3.5, 0, 0, TAU); ctx.fill();
    if (mood === 'sad') {
      ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-14, 10); ctx.lineTo(-7, 12); ctx.moveTo(14, 10); ctx.lineTo(7, 12); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 36, 5, Math.PI + 0.3, -0.3); ctx.stroke();
    } else {
      ctx.fillStyle = '#3a2418'; ctx.beginPath(); ctx.arc(-10, 12, 3.2, 0, TAU); ctx.arc(10, 12, 3.2, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); if (mood === 'happy') ctx.arc(0, 29, 6, 0.2, Math.PI - 0.2); else ctx.arc(0, 30, 4, 0.3, Math.PI - 0.3); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,120,120,.4)'; ctx.beginPath(); ctx.arc(-17, 24, 4, 0, TAU); ctx.arc(17, 24, 4, 0, TAU); ctx.fill();
    // כפות על המקל
    ctx.fillStyle = fur; ctx.beginPath(); ctx.arc(-7, -4 + bob, 6, 0, TAU); ctx.arc(7, -4 + bob, 6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawCross(ctx, x, y, t, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.8);
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.stroke();
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22); } ctx.stroke();
    ctx.restore();
  }

  // ---------- משחק ----------
  function newState(g) {
    const D = DIFF[g.diff] || DIFF[0];
    const S = {
      D, t: 0, endless: g.mode === 'endless', left: ROUND * 60, balloons: [], pieces: [],
      target: Math.floor(Math.random() * D.colors), switchT: SWITCH * 60, warn: 0,
      combo: 0, mult: 1, bestCombo: 0, popped: 0, lives: 3, miss: 0,
      spawnT: 10, cross: { x: W / 2, y: H / 2 + 40 }, useCross: false, mood: 'ok', moodT: 0, over: 0,
    };
    return S;
  }
  function elapsed(S) { return S.t / 60; }
  function spawn(S) {
    const D = S.D, R = Math.random;
    const k = S.endless ? Math.min(1.6, elapsed(S) / 90) : elapsed(S) / ROUND;
    const r = 30 + R() * 8;
    let kind = 'normal';
    const q = R();
    if (q < D.spiky * (0.5 + k)) kind = 'spiky';
    else if (q < D.spiky * (0.5 + k) + 0.035) kind = 'gold';
    else if (q < D.spiky * (0.5 + k) + 0.055) kind = 'rainbow';
    // חצי מהבלונים הרגילים בצבע המטרה, שיהיה מה לפוצץ
    const col = R() < 0.4 ? S.target : Math.floor(R() * D.colors);
    S.balloons.push({ x: 50 + R() * (W - 100), y: H + r + 20, r, col, kind, vy: -(D.sp * (1 + k * D.ramp) * (0.8 + R() * 0.45)), ph: R() * TAU, sway: 0.5 + R() * 0.8, bx: 0 });
    S.balloons[S.balloons.length - 1].bx = S.balloons[S.balloons.length - 1].x;
  }
  function popFx(g, b, good) {
    const col = b.kind === 'spiky' ? '#8a8f9c' : b.kind === 'gold' ? '#ffd23f' : b.kind === 'rainbow' ? '#ffffff' : COLS[b.col].c;
    const S = g.s;
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + Math.random() * 0.4; S.pieces.push({ x: b.x + Math.cos(a) * b.r * 0.6, y: b.y + Math.sin(a) * b.r * 0.6, vx: Math.cos(a) * 3.4, vy: Math.sin(a) * 3.4 - 1, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 0.4, col, t: 0 }); }
    if (good) g.burst(b.x, b.y, { n: 14, color: [col, '#ffffff', '#ffd23f'], speed: 4, life: 30, shape: 'square', gravity: 0.1 });
  }
  function hurt(g, b, why) {
    const S = g.s;
    S.combo = 0; S.mult = 1; S.mood = 'sad'; S.moodT = 50;
    g.sfx('error'); g.shake(7);
    if (S.endless) { S.lives--; g.flash('#ff4d5e', 0.2); }
    else { S.left = Math.max(0, S.left - (why === 'spiky' ? 300 : 180)); g.float(b.x, b.y - 34, why === 'spiky' ? '-5s' : '-3s', { color: '#ff4d5e', size: 22 }); }
    g.float(b.x, b.y, g.t(why === 'spiky' ? 'ouch' : 'oops'), { color: '#ff4d5e', size: 24 });
  }
  function pop(g, b) {
    const S = g.s;
    if (b.dead) return;
    b.dead = true;
    if (b.kind === 'spiky') { g.sfx('hit'); popFx(g, b, false); hurt(g, b, 'spiky'); return; }
    if (b.kind === 'normal' && b.col !== S.target) { g.sfx('pop', { p: 0.6 }); popFx(g, b, false); hurt(g, b, 'wrong'); return; }
    S.combo++; S.popped++; S.bestCombo = Math.max(S.bestCombo, S.combo);
    S.mult = Math.min(5, 1 + Math.floor(S.combo / 4));
    S.mood = 'happy'; S.moodT = 30;
    let pts = 10 * S.mult;
    if (b.kind === 'gold') {
      pts = 50 * S.mult; g.sfx('coin'); g.msg(g.t('gold'), 700, '#ffd23f');
      if (S.endless) S.lives = Math.min(3, S.lives + (S.lives < 3 ? 1 : 0)); else { S.left += 180; g.float(b.x, b.y - 34, '+3s', { color: '#4fd16a', size: 22 }); }
    }
    g.score += pts;
    g.sfx('pop', { p: 0.9 + Math.min(0.6, S.combo * 0.04) });
    popFx(g, b, true);
    g.float(b.x, b.y, '+' + pts, { color: '#ffffff', size: 22 + Math.min(10, S.mult * 2) });
    if (S.combo > 0 && S.combo % 4 === 0) g.float(b.x, b.y - 30, g.t('combo', { n: S.mult }), { color: '#ffd23f', size: 26 });
    if (b.kind === 'rainbow') {   // מפוצץ את כל בלוני המטרה שעל המסך
      g.msg(g.t('rainbow'), 800, '#a66bff'); g.sfx('power'); g.flash('#ffffff', 0.25);
      let n = 0;
      for (const o of S.balloons) if (!o.dead && o.kind === 'normal' && o.col === S.target && o.y < H) { n++; g.after(0.06 * n, () => { if (!o.dead && g.s === S) { o.dead = true; S.popped++; g.score += 10 * S.mult; popFx(g, o, true); g.sfx('pop', { p: 1 + n * 0.05 }); g.float(o.x, o.y, '+' + 10 * S.mult, { color: '#fff', size: 20 }); } }); }
    }
  }
  function tryPopAt(g, x, y) {
    const S = g.s;
    let hit = null;
    for (let i = S.balloons.length - 1; i >= 0; i--) {   // הבלון העליון (מצויר אחרון) קודם
      const b = S.balloons[i];
      if (b.dead) continue;
      const dx = (x - b.x) / (b.r * 0.95), dy = (y - b.y) / (b.r * 1.1);
      if (dx * dx + dy * dy <= 1) { hit = b; break; }
    }
    if (hit) pop(g, hit);
    else g.sfx('click');
  }

  // ---------- בוט: מזיז את הכוונת לבלון המטרה הכי גבוה ומפוצץ ----------
  function botPlay(g) {
    const S = g.s, c = S.cross;
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) g.keys.delete(k);
    let best = null;
    for (const b of S.balloons) {
      if (b.dead || b.y > H - 20 || b.y < 40) continue;
      const good = b.kind === 'gold' || b.kind === 'rainbow' || (b.kind === 'normal' && b.col === S.target);
      if (!good || S.warn > 0 && b.kind === 'normal') continue;
      const sc = -b.y - Math.hypot(b.x - c.x, b.y - c.y) * 0.6;
      if (!best || sc > best.sc) best = { b, sc };
    }
    if (!best) return;
    const b = best.b, tx = b.x, ty = b.y + b.vy * 4;
    if (tx - c.x > 5) g.keys.add('ArrowRight'); else if (tx - c.x < -5) g.keys.add('ArrowLeft');
    if (ty - c.y > 5) g.keys.add('ArrowDown'); else if (ty - c.y < -5) g.keys.add('ArrowUp');
    if (Math.hypot(tx - c.x, ty - c.y) < b.r * 0.6 && S.t % 4 === 0) {
      // לא לפוצץ אם בלון קוצים מכסה מלפנים
      let blocked = false;
      for (const o of S.balloons) if (!o.dead && o !== b && o.kind === 'spiky' && Math.hypot(o.x - c.x, o.y - c.y) < o.r) blocked = true;
      if (!blocked) g.hits.add('Space');
    }
  }

  GK.register('balloon-pop', {
    w: W, h: H, bg: '#7fd0ff', accent: '#ff4d5e',
    modes: [{ id: 'timed', label: 'modeTimed' }, { id: 'endless', label: 'modeEndless' }],
    diffs: true, diffDefault: 1,
    touch: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['ArrowRight', '▶'], null, ['Space', '💥']],
    text: TXT,

    init(g) {
      g.s = newState(g);
      if (g.demo) for (let i = 0; i < 10; i++) { spawn(g.s); const b = g.s.balloons[i]; b.y = 120 + Math.random() * 420; }
      else { const S = g.s; g.after(0.15, () => { if (g.s === S) g.msg(g.t('popOnly') + ' ' + g.t(COLS[S.target].key), 1300, COLS[S.target].c); }); }
    },

    idle(g) {
      const S = g.s;
      S.t++;
      for (const b of S.balloons) { b.y += b.vy * 0.6; b.x = b.bx + Math.sin(S.t * 0.02 * b.sway + b.ph) * 18; if (b.y < -80) { b.y = H + 60; b.bx = 50 + Math.random() * (W - 100); } }
    },

    step(g) {
      const S = g.s, D = S.D, c = S.cross;
      S.t++;
      // ----- כוונת מהמקלדת -----
      const ax = g.axis();
      if (ax.x || ax.y) { S.useCross = true; c.x = Math.max(10, Math.min(W - 10, c.x + ax.x * CROSS_V)); c.y = Math.max(10, Math.min(H - 10, c.y + ax.y * CROSS_V)); }
      if (g.hit('Space') || g.hit('Enter') || g.hit('KeyZ') || g.hit('KeyX')) { S.useCross = true; tryPopAt(g, c.x, c.y); }
      // ----- צבע מטרה -----
      if (--S.switchT <= 0) {
        let n = S.target;
        while (n === S.target) n = Math.floor(Math.random() * D.colors);
        S.target = n; S.switchT = Math.max(4.5, SWITCH - elapsed(S) / 40) * 60; S.warn = 0;
        g.msg(g.t('newColor') + ' ' + g.t(COLS[n].key), 1100, COLS[n].c);
        g.sfx('start');
      }
      if (S.switchT < 90) S.warn = 1;
      if (S.switchT === 90) g.sfx('tick');
      // ----- בלונים -----
      const k = S.endless ? Math.min(1.6, elapsed(S) / 90) : elapsed(S) / ROUND;
      if (--S.spawnT <= 0) { spawn(S); S.spawnT = D.every / (1 + k * D.ramp) * (0.6 + Math.random() * 0.8); }
      for (const b of S.balloons) {
        if (b.dead) continue;
        b.y += b.vy; b.x = b.bx + Math.sin(S.t * 0.02 * b.sway + b.ph) * 18;
        if (b.y < -b.r * 2.4) {
          b.dead = true;
          if (S.endless && b.kind === 'normal' && b.col === S.target) {
            S.miss++;
            g.sfx('whoosh');
            if (S.miss >= 5) { S.miss = 0; S.lives--; S.mood = 'sad'; S.moodT = 50; g.msg(g.t('escaped'), 900, '#ff4d5e'); g.sfx('error'); }
          }
        }
      }
      compact(S.balloons, b => !b.dead);
      for (const p of S.pieces) { p.t++; p.vy += 0.25; p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.rot += p.vr; }
      compact(S.pieces, p => p.t < 50);
      if (S.moodT > 0 && --S.moodT === 0) S.mood = 'ok';
      // ----- סוף -----
      if (!S.endless) {
        S.left--;
        if (S.left === 600) { g.sfx('tick'); }
        if (S.left <= 0) { g.end({ score: g.score, text: g.t('popped', { n: S.popped, m: S.bestCombo }) }); return; }
      } else if (S.lives <= 0) { g.end({ score: g.score, text: g.t('popped', { n: S.popped, m: S.bestCombo }) }); return; }
      const b = g.getBest();
      g.hud([[g.t('score'), g.score], S.endless ? [g.t('lives'), '♥'.repeat(Math.max(0, S.lives)) || '—', '#ff4d5e'] : [g.t('time'), Math.ceil(S.left / 60), S.left < 600 ? '#ff4d5e' : null], [g.t('combo', { n: S.mult }), S.combo, '#ffd23f'], [g.t('best'), b === null ? '—' : Math.max(b, g.score)]]);
    },

    bot: botPlay,

    onPointer(g, type, p) {
      const S = g.s;
      if (p.kind !== 'touch') { S.cross.x = p.x; S.cross.y = p.y; }
      if (type === 'move' && p.kind !== 'touch') S.useCross = false;
      if (type === 'down') tryPopAt(g, p.x, p.y);
    },

    draw(g, ctx) {
      const S = g.s, t = S.t / 60;
      drawBack(ctx, t);
      for (const b of S.balloons) drawBalloon(ctx, b, t);
      for (const p of S.pieces) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = 1 - p.t / 50;
        ctx.fillStyle = p.col; ctx.beginPath(); ctx.moveTo(-6, -3); ctx.quadraticCurveTo(0, -8, 7, -2); ctx.lineTo(4, 4); ctx.quadraticCurveTo(-2, 1, -6, 3); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      // בוני והשלט
      const flick = S.warn && Math.floor(S.t / 6) % 2;
      drawBear(ctx, W / 2, 96, flick ? null : S.target, t, S.mood, 1.15);
      if (!g.demo) {
        // טבעת זמן עד החלפת הצבע
        const frac = Math.max(0, S.switchT / (Math.max(4.5, SWITCH - elapsed(S) / 40) * 60));
        ctx.strokeStyle = S.warn ? '#ff4d5e' : 'rgba(255,255,255,.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(W / 2 + 70, 50, 12, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, frac)); ctx.stroke();
        g.text(ctx, g.t(COLS[S.target].key), W / 2, 166, { size: 20, color: COLS[S.target].d, stroke: '#ffffff', strokeW: 5 });
        // זמן
        if (!S.endless) {
          const f = S.left / (ROUND * 60);
          ctx.fillStyle = 'rgba(0,0,0,.2)'; GK.U.rr(ctx, 16, H - 20, W - 32, 8, 4); ctx.fill();
          ctx.fillStyle = f < 0.17 ? '#ff4d5e' : '#4fd16a'; GK.U.rr(ctx, 16, H - 20, (W - 32) * Math.max(0, Math.min(1, f)), 8, 4); ctx.fill();
        } else {
          for (let i = 0; i < 5; i++) { ctx.fillStyle = i < S.miss ? '#ff4d5e' : 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(W - 30 - i * 18, H - 18, 6, 0, TAU); ctx.fill(); }
        }
        if (S.useCross || g.ptr.over) drawCross(ctx, S.cross.x, S.cross.y, t, COLS[S.target].c);
      }
    },

    cover(ctx, w, h) {
      ctx.save(); ctx.scale(w / W, h / H);
      drawBack(ctx, 0.3);
      const list = [[120, 300, 0, 'normal'], [220, 200, 1, 'normal'], [340, 330, 0, 'normal'], [470, 240, 3, 'normal'], [590, 340, 2, 'normal'], [700, 210, 0, 'normal'], [400, 450, 0, 'gold'], [640, 470, 4, 'spiky'], [160, 470, 0, 'rainbow'], [280, 430, 4, 'normal'], [540, 120, 0, 'normal']];
      for (const [x, y, col, kind] of list) drawBalloon(ctx, { x, y, r: 40, col, kind, ph: x }, 0.2);
      // פיצוץ
      ctx.save(); ctx.translate(340, 330);
      ctx.fillStyle = '#fff6c0';
      ctx.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 22 : 52, a = i * Math.PI / 8; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ctx.fillStyle = COLS[i % 6].c; ctx.fillRect(Math.cos(a) * 66 - 5, Math.sin(a) * 66 - 5, 10, 10); }
      ctx.restore();
      drawBear(ctx, W / 2, 100, 0, 0.2, 'happy', 1.3);
      ctx.restore();
    },
  });
})();
