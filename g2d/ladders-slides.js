// ============================================================
//  סולמות ומגלשות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מרוץ קוביות על לוח של 100 משבצות בגן שעשועים: סולם מטפס למעלה, מגלשה מורידה למטה.
//  משחק מזל טהור (בלי החלטות) — כמו המקור העתיק. 2–4 משתתפים: אנשים ו/או מחשבים.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const END = 100;
  const LADDERS = { 4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92 };
  const SLIDES = { 27: 5, 40: 3, 43: 18, 54: 31, 66: 45, 76: 58, 89: 53, 99: 41 };

  // ---------- חוקים ----------
  // מזיז שחקן: מחזיר את הדרך (משבצות), ואיפה נגמר אחרי סולם/מגלשה
  function moveOf(pos, d) {
    // חוק "בדיוק": מי שעובר את 100 חוזר אחורה כמה שנשאר
    const steps = [];
    let p = pos, dir = 1;
    for (let i = 0; i < d; i++) { if (p === END) dir = -1; p += dir; steps.push(p); }
    const want = pos + d;
    let jump = null;
    if (LADDERS[p]) jump = { kind: 'ladder', to: LADDERS[p] };
    else if (SLIDES[p]) jump = { kind: 'slide', to: SLIDES[p] };
    return { steps, land: p, jump, end: jump ? jump.to : p, bounce: want > END };
  }

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // זה משחק מזל טהור: אין לו מה להחליט, ואין לו שום יתרון. מ-HumanBot הוא לוקח רק את הקצב:
  // זמן תגובה של אדם שרואה שהגיע תורו (H.reaction) לפני שהוא לוחץ על הקובייה, ולפעמים הוא "מתעכב" (נפילת קשב).
  // קשב של "אדם רגיל" (Human.SKILLS[1]); בלי HumanBot — הפסקה קבועה.
  function newMind(seed) { const HB = window.HumanBot; return HB ? new HB.Human(HB.Human.SKILLS[1], seed) : null; }

  // ---------- פריסה ----------
  const CS = 54, BX = 18, BY = 30, BS = CS * 10;
  const PANEL = { x: 574, w: 210 };
  const DIE = { x: PANEL.x + PANEL.w / 2, y: 392, s: 78 };
  const BTN = { x: PANEL.x + PANEL.w / 2, y: 496, w: 170, h: 60 };
  function cellXY(n) {
    if (n <= 0) { const q = cellXY(1); return { x: q.x, y: q.y + 8 }; }   // נקודת ההתחלה: ליד משבצת 1
    const r = Math.floor((n - 1) / 10), k = (n - 1) % 10, col = r % 2 === 0 ? k : 9 - k;
    return { x: BX + col * CS + CS / 2, y: BY + (9 - r) * CS + CS / 2 };
  }
  function slidePath(a, b) {   // נקודות על מגלשה מ-a למטה ל-b (קשת מעוקלת)
    const p = cellXY(a), q = cellXY(b), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
    const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy) || 1;
    const bend = Math.min(90, L * 0.35) * ((a + b) % 2 ? 1 : -1);
    const c1 = { x: mx - dy / L * bend, y: my + dx / L * bend };
    return u => ({ x: (1 - u) * (1 - u) * p.x + 2 * (1 - u) * u * c1.x + u * u * q.x, y: (1 - u) * (1 - u) * p.y + 2 * (1 - u) * u * c1.y + u * u * q.y });
  }
  const KIDS = [
    { shirt: '#ff7a2f', cap: '#ffd23f', name: 'orange' },
    { shirt: '#8b5cf6', cap: '#5eead4', name: 'purple' },
    { shirt: '#22b8f0', cap: '#ff5d8f', name: 'sky' },
    { shirt: '#ff5d8f', cap: '#8bd450', name: 'pink' },
  ];
  const SKIN = ['#f7c9a0', '#d9a074', '#a8714a', '#f2d3b3'];

  // ---------- ציור ----------
  function drawKid(c, x, y, k, o) {
    o = o || {};
    const K = KIDS[k], r = o.r || 14;
    c.save(); c.translate(x, y);
    if (o.rot) c.rotate(o.rot);
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, r * 1.25, r * 0.9, r * 0.28, 0, 0, TAU); c.fill();
    if (o.glow) { c.shadowColor = '#fff6b0'; c.shadowBlur = 18; }
    // גוף
    c.fillStyle = K.shirt; GK.U.rr(c, -r * 0.7, r * 0.1, r * 1.4, r * 1.1, r * 0.5); c.fill();
    c.shadowColor = 'transparent';
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-r * 0.7, r * 0.55, r * 1.4, r * 0.16);
    // ראש
    c.fillStyle = SKIN[k]; c.beginPath(); c.arc(0, -r * 0.35, r * 0.72, 0, TAU); c.fill();
    // כובע מצחייה
    c.fillStyle = K.cap; c.beginPath(); c.arc(0, -r * 0.55, r * 0.74, Math.PI, TAU); c.fill();
    GK.U.rr(c, -r * 0.1, -r * 0.62, r * 1.05, r * 0.2, r * 0.1); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -r * 1.22, r * 0.12, 0, TAU); c.fill();
    // פנים
    c.fillStyle = '#1b1b2a';
    c.beginPath(); c.arc(-r * 0.25, -r * 0.3, r * 0.09, 0, TAU); c.arc(r * 0.25, -r * 0.3, r * 0.09, 0, TAU); c.fill();
    c.strokeStyle = '#1b1b2a'; c.lineWidth = Math.max(1, r * 0.08); c.lineCap = 'round';
    c.beginPath(); if (o.sad) c.arc(0, r * 0.05, r * 0.2, Math.PI * 1.15, Math.PI * 1.85); else c.arc(0, -r * 0.15, r * 0.25, 0.25, Math.PI - 0.25); c.stroke();
    c.fillStyle = 'rgba(255,120,120,.4)'; c.beginPath(); c.arc(-r * 0.45, -r * 0.12, r * 0.12, 0, TAU); c.arc(r * 0.45, -r * 0.12, r * 0.12, 0, TAU); c.fill();
    c.restore();
  }
  function drawDie(c, x, y, s, v, o) {
    o = o || {};
    c.save(); c.translate(x, y); c.rotate(o.rot || 0);
    c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 12; c.shadowOffsetY = 5;
    GK.U.rr(c, -s / 2, -s / 2, s, s, s * 0.2);
    const gr = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, o.tint || '#e4e7ef');
    c.fillStyle = gr; c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = '#1d2433';
    const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v] || [];
    for (const [a, b] of P) { c.beginPath(); c.arc(a * s * 0.26, b * s * 0.26, s * 0.09, 0, TAU); c.fill(); }
    c.restore();
  }
  const TILE = ['#ffe9a8', '#ffd0d8', '#c9f0ff', '#d6f5c9', '#e7dcff'];
  function drawBoard(g, c, t) {
    c.save();
    c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 20; c.shadowOffsetY = 8;
    GK.U.rr(c, BX - 10, BY - 10, BS + 20, BS + 20, 20); c.fillStyle = '#5aa63c'; c.fill();
    c.restore();
    for (let n = 1; n <= END; n++) {
      const q = cellXY(n), r = Math.floor((n - 1) / 10);
      c.fillStyle = TILE[(n + r) % TILE.length];
      GK.U.rr(c, q.x - CS / 2 + 2, q.y - CS / 2 + 2, CS - 4, CS - 4, 9); c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; GK.U.rr(c, q.x - CS / 2 + 5, q.y - CS / 2 + 4, CS - 10, 8, 4); c.fill();
      g.text(c, String(n), q.x - CS / 2 + 13, q.y - CS / 2 + 13, { size: 11, weight: 800, color: 'rgba(60,50,80,.6)', align: 'center' });
    }
    // משבצת הסיום: גביע
    const f = cellXY(END);
    c.fillStyle = '#ffd23f'; GK.U.rr(c, f.x - CS / 2 + 2, f.y - CS / 2 + 2, CS - 4, CS - 4, 9); c.fill();
    g.text(c, '🏆', f.x + 4, f.y + 6, { size: 24 });
    // מגלשות
    for (const a in SLIDES) {
      const P = slidePath(+a, SLIDES[a]), hue = (+a * 47) % 360;
      for (const [w, col] of [[22, `hsl(${hue},70%,38%)`], [16, `hsl(${hue},85%,58%)`], [6, `hsl(${hue},90%,78%)`]]) {
        c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath();
        for (let i = 0; i <= 24; i++) { const p = P(i / 24); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); }
        c.stroke();
      }
      // משטח למעלה וחול למטה
      const top = P(0), bot = P(1);
      c.fillStyle = `hsl(${hue},70%,38%)`; c.beginPath(); c.arc(top.x, top.y, 9, 0, TAU); c.fill();
      c.fillStyle = 'rgba(240,210,140,.85)'; c.beginPath(); c.ellipse(bot.x, bot.y + 8, 16, 6, 0, 0, TAU); c.fill();
    }
    // סולמות
    for (const a in LADDERS) {
      const p = cellXY(+a), q = cellXY(LADDERS[a]);
      const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy), nx = -dy / L * 10, ny = dx / L * 10;
      c.lineCap = 'round';
      for (const [w, col] of [[7, '#7a4a1e'], [4, '#c98a45']]) {
        c.strokeStyle = col; c.lineWidth = w;
        c.beginPath(); c.moveTo(p.x + nx, p.y + ny); c.lineTo(q.x + nx, q.y + ny); c.moveTo(p.x - nx, p.y - ny); c.lineTo(q.x - nx, q.y - ny); c.stroke();
      }
      const rungs = Math.max(3, Math.round(L / 20));
      c.strokeStyle = '#e0a860'; c.lineWidth = 4;
      for (let i = 1; i < rungs; i++) { const u = i / rungs, x = p.x + dx * u, y = p.y + dy * u; c.beginPath(); c.moveTo(x + nx, y + ny); c.lineTo(x - nx, y - ny); c.stroke(); }
    }
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'סולמות ומגלשות', help: ['מטילים קובייה (רווח או הכפתור) והילד שלך הולך קדימה', 'נחתת בתחתית סולם? מטפסים למעלה! בראש מגלשה? ווווש — למטה', 'הראשון שמגיע בדיוק ל-100 מנצח. מספר גדול מדי — חוזרים אחורה מה שנשאר', 'זה משחק מזל: אין טריקים, רק הקובייה. בהצלחה!'], helpTouch: ['לוחצים "הטל" והילד שלך הולך קדימה', 'נחתת בתחתית סולם? מטפסים למעלה! בראש מגלשה? ווווש — למטה', 'הראשון שמגיע בדיוק ל-100 מנצח. מספר גדול מדי — חוזרים אחורה מה שנשאר', 'זה משחק מזל: אין טריקים, רק הקובייה. בהצלחה!'], you: 'אתה', roll: '🎲 הטל', yourTurn: 'התור שלך — הטל!', pTurn: 'התור של {name}', climb: 'טיפוס!', slide: 'ווווש!', bounce: 'צריך בדיוק 100 — חוזרים אחורה', mode_cpu1: 'נגד מחשב', mode_cpu3: 'נגד 3 מחשבים', mode_2p: '2 שחקנים', mode_3p: '3 שחקנים', mode_4p: '4 שחקנים', orange: 'כתום', purple: 'סגול', sky: 'תכלת', pink: 'ורוד', cpuWins: '{name} ניצח', winText: 'הגיע ראשון לגביע!', luck: 'משחק מזל', pos: 'משבצת' },
    en: { title: 'Ladders & Slides', help: ['Roll the die (Space or the button) and your kid walks forward', 'Landed at the bottom of a ladder? Climb up! At the top of a slide? Wheee — down you go', 'First to land exactly on 100 wins. Too high a number — you bounce back the rest', 'This is a game of luck: no tricks, just the die. Good luck!'], helpTouch: ['Tap "Roll" and your kid walks forward', 'Landed at the bottom of a ladder? Climb up! At the top of a slide? Wheee — down you go', 'First to land exactly on 100 wins. Too high a number — you bounce back the rest', 'This is a game of luck: no tricks, just the die. Good luck!'], you: 'You', roll: '🎲 Roll', yourTurn: 'Your turn — roll!', pTurn: "{name}'s turn", climb: 'Climb!', slide: 'Wheee!', bounce: 'Exactly 100 needed — bounce back', mode_cpu1: 'Vs computer', mode_cpu3: 'Vs 3 computers', mode_2p: '2 players', mode_3p: '3 players', mode_4p: '4 players', orange: 'Orange', purple: 'Purple', sky: 'Sky', pink: 'Pink', cpuWins: '{name} wins', winText: 'Reached the trophy first!', luck: 'Luck game', pos: 'Square' },
    ar: { title: 'سلالم وزحاليق', help: ['ارمِ النرد (المسافة أو الزر) فيتقدّم طفلك', 'نزلت عند أسفل سلّم؟ اصعد! عند أعلى زحليقة؟ ويييي — إلى الأسفل', 'أول من يصل إلى 100 بالضبط يفوز. رقم أكبر من اللازم — ترجع بالباقي', 'هذه لعبة حظ: لا حيل، فقط النرد. بالتوفيق!'], helpTouch: ['المس "ارمِ" فيتقدّم طفلك', 'نزلت عند أسفل سلّم؟ اصعد! عند أعلى زحليقة؟ ويييي — إلى الأسفل', 'أول من يصل إلى 100 بالضبط يفوز. رقم أكبر من اللازم — ترجع بالباقي', 'هذه لعبة حظ: لا حيل، فقط النرد. بالتوفيق!'], you: 'أنت', roll: '🎲 ارمِ', yourTurn: 'دورك — ارمِ!', pTurn: 'دور {name}', climb: 'تسلّق!', slide: 'ويييي!', bounce: 'يجب الوصول إلى 100 بالضبط — ارجع', mode_cpu1: 'ضد الكمبيوتر', mode_cpu3: 'ضد 3 أجهزة', mode_2p: 'لاعبان', mode_3p: '3 لاعبين', mode_4p: '4 لاعبين', orange: 'البرتقالي', purple: 'البنفسجي', sky: 'السماوي', pink: 'الوردي', cpuWins: 'فاز {name}', winText: 'وصل إلى الكأس أولاً!', luck: 'لعبة حظ', pos: 'المربع' },
    es: { title: 'Escaleras y Toboganes', help: ['Tira el dado (Espacio o el botón) y tu niño avanza', '¿Caíste al pie de una escalera? ¡Sube! ¿En lo alto de un tobogán? ¡Yujuuu, abajo!', 'Gana quien llegue justo al 100. Si te pasas, retrocedes lo que sobra', 'Es un juego de suerte: sin trucos, solo el dado. ¡Suerte!'], helpTouch: ['Toca "Tirar" y tu niño avanza', '¿Caíste al pie de una escalera? ¡Sube! ¿En lo alto de un tobogán? ¡Yujuuu, abajo!', 'Gana quien llegue justo al 100. Si te pasas, retrocedes lo que sobra', 'Es un juego de suerte: sin trucos, solo el dado. ¡Suerte!'], you: 'Tú', roll: '🎲 Tirar', yourTurn: 'Tu turno: ¡tira!', pTurn: 'Turno de {name}', climb: '¡A subir!', slide: '¡Yujuuu!', bounce: 'Hace falta 100 justo: retrocedes', mode_cpu1: 'Contra la compu', mode_cpu3: 'Contra 3 compus', mode_2p: '2 jugadores', mode_3p: '3 jugadores', mode_4p: '4 jugadores', orange: 'Naranja', purple: 'Morado', sky: 'Celeste', pink: 'Rosa', cpuWins: 'Gana {name}', winText: '¡Llegó primero al trofeo!', luck: 'Juego de suerte', pos: 'Casilla' },
    fr: { title: 'Échelles et Toboggans', help: ['Lance le dé (Espace ou le bouton) et ton enfant avance', 'Au pied d’une échelle ? Grimpe ! En haut d’un toboggan ? Youpiii — tu descends', 'Le premier à tomber pile sur 100 gagne. Trop grand ? Tu recules du reste', 'C’est un jeu de chance : pas de ruse, juste le dé. Bonne chance !'], helpTouch: ['Touche « Lancer » et ton enfant avance', 'Au pied d’une échelle ? Grimpe ! En haut d’un toboggan ? Youpiii — tu descends', 'Le premier à tomber pile sur 100 gagne. Trop grand ? Tu recules du reste', 'C’est un jeu de chance : pas de ruse, juste le dé. Bonne chance !'], you: 'Toi', roll: '🎲 Lancer', yourTurn: 'À toi — lance !', pTurn: 'Au tour de {name}', climb: 'On grimpe !', slide: 'Youpiii !', bounce: 'Il faut pile 100 — tu recules', mode_cpu1: "Contre l'ordi", mode_cpu3: 'Contre 3 ordis', mode_2p: '2 joueurs', mode_3p: '3 joueurs', mode_4p: '4 joueurs', orange: 'Orange', purple: 'Violet', sky: 'Ciel', pink: 'Rose', cpuWins: '{name} gagne', winText: 'Premier arrivé au trophée !', luck: 'Jeu de chance', pos: 'Case' },
    pt: { title: 'Escadas e Escorregadores', help: ['Role o dado (Espaço ou o botão) e sua criança anda para a frente', 'Caiu no pé de uma escada? Suba! No alto de um escorregador? Uhuuu — lá embaixo', 'Vence quem cair exatamente no 100. Passou? Volte o que sobrar', 'É um jogo de sorte: sem truques, só o dado. Boa sorte!'], helpTouch: ['Toque em "Rolar" e sua criança anda para a frente', 'Caiu no pé de uma escada? Suba! No alto de um escorregador? Uhuuu — lá embaixo', 'Vence quem cair exatamente no 100. Passou? Volte o que sobrar', 'É um jogo de sorte: sem truques, só o dado. Boa sorte!'], you: 'Você', roll: '🎲 Rolar', yourTurn: 'Sua vez — role!', pTurn: 'Vez de {name}', climb: 'Subindo!', slide: 'Uhuuu!', bounce: 'Precisa ser 100 exato — volte', mode_cpu1: 'Contra o computador', mode_cpu3: 'Contra 3 computadores', mode_2p: '2 jogadores', mode_3p: '3 jogadores', mode_4p: '4 jogadores', orange: 'Laranja', purple: 'Roxo', sky: 'Azul-céu', pink: 'Rosa', cpuWins: '{name} venceu', winText: 'Chegou primeiro ao troféu!', luck: 'Jogo de sorte', pos: 'Casa' },
    ru: { title: 'Лесенки и горки', help: ['Брось кубик (Пробел или кнопка) — и твой герой шагает вперёд', 'Попал к подножию лесенки? Лезь вверх! На верх горки? Ух — вниз!', 'Побеждает тот, кто ровно встанет на 100. Выпало больше — отступаешь назад', 'Это игра на удачу: никаких хитростей, только кубик. Удачи!'], helpTouch: ['Нажми «Бросок» — и твой герой шагает вперёд', 'Попал к подножию лесенки? Лезь вверх! На верх горки? Ух — вниз!', 'Побеждает тот, кто ровно встанет на 100. Выпало больше — отступаешь назад', 'Это игра на удачу: никаких хитростей, только кубик. Удачи!'], you: 'Ты', roll: '🎲 Бросок', yourTurn: 'Твой ход — бросай!', pTurn: 'Ходит {name}', climb: 'Вверх!', slide: 'Ух!', bounce: 'Нужно ровно 100 — назад', mode_cpu1: 'Против компьютера', mode_cpu3: 'Против 3 компьютеров', mode_2p: '2 игрока', mode_3p: '3 игрока', mode_4p: '4 игрока', orange: 'Оранжевый', purple: 'Фиолетовый', sky: 'Голубой', pink: 'Розовый', cpuWins: '{name} победил', winText: 'Первым добрался до кубка!', luck: 'Игра на удачу', pos: 'Клетка' },
    de: { title: 'Leitern und Rutschen', help: ['Würfle (Leertaste oder Knopf) und dein Kind läuft vorwärts', 'Unten an einer Leiter gelandet? Hinauf! Oben auf einer Rutsche? Juhuu — hinunter', 'Wer genau auf 100 landet, gewinnt. Zu viel gewürfelt? Dann geht es den Rest zurück', 'Ein reines Glücksspiel: keine Tricks, nur der Würfel. Viel Glück!'], helpTouch: ['Tippe auf „Würfeln“ und dein Kind läuft vorwärts', 'Unten an einer Leiter gelandet? Hinauf! Oben auf einer Rutsche? Juhuu — hinunter', 'Wer genau auf 100 landet, gewinnt. Zu viel gewürfelt? Dann geht es den Rest zurück', 'Ein reines Glücksspiel: keine Tricks, nur der Würfel. Viel Glück!'], you: 'Du', roll: '🎲 Würfeln', yourTurn: 'Du bist dran — würfle!', pTurn: '{name} ist dran', climb: 'Hinauf!', slide: 'Juhuu!', bounce: 'Genau 100 nötig — zurück', mode_cpu1: 'Gegen Computer', mode_cpu3: 'Gegen 3 Computer', mode_2p: '2 Spieler', mode_3p: '3 Spieler', mode_4p: '4 Spieler', orange: 'Orange', purple: 'Lila', sky: 'Himmelblau', pink: 'Pink', cpuWins: '{name} gewinnt', winText: 'Als Erster beim Pokal!', luck: 'Glücksspiel', pos: 'Feld' },
  };

  // ---------- מהלך המשחק ----------
  const MODES = [{ id: 'cpu1', label: 'mode_cpu1' }, { id: 'cpu3', label: 'mode_cpu3' }, { id: '2p', label: 'mode_2p' }, { id: '3p', label: 'mode_3p' }, { id: '4p', label: 'mode_4p' }];
  const countOf = m => ({ cpu1: 2, cpu3: 4, '2p': 2, '3p': 3, '4p': 4 }[m] || 2);
  const isCpu = (g, k) => (g.mode === 'cpu1' || g.mode === 'cpu3') && k > 0;
  const colorName = (g, k) => g.t(KIDS[k].name);
  const nameOf = (g, k) => (g.mode === 'cpu1' || g.mode === 'cpu3') && !k ? g.t('you') : colorName(g, k);

  function hud(g) {
    const S = g.s;
    g.hud(S.pos.map((p, k) => [nameOf(g, k), String(p), KIDS[k].shirt]).concat([['🎲', g.t('luck')]]));
  }
  function startTurn(g, k) { const S = g.s; S.turn = k; S.phase = 'roll'; S.cpuT = 0; }
  function roll(g) {
    const S = g.s;
    if (S.phase !== 'roll') return;
    S.die = 1 + Math.floor(Math.random() * 6);
    S.phase = 'rolling'; S.rollT = S.t + 0.5;
    g.sfx('whoosh');
  }
  function afterRoll(g) {
    const S = g.s, k = S.turn, mv = moveOf(S.pos[k], S.die);
    g.sfx('place', { p: 1.3 });
    const pts = [cellXY(S.pos[k])].concat(mv.steps.map(cellXY));
    S.anim = { k, pts, t0: S.t, hop: 0.17, mv, stage: 'walk' };
    S.phase = 'anim';
    if (mv.bounce && !g.demo) g.msg(g.t('bounce'), 1100, '#ffe08a');
  }
  function stepAnim(g) {
    const S = g.s, a = S.anim;
    if (!a) return;
    if (a.stage === 'walk') {
      const e = (S.t - a.t0) / a.hop, n = Math.floor(e);
      if (n !== a.last && n < a.pts.length - 1) { a.last = n; g.sfx('tick', { p: 1 + n * 0.06 }); }
      if (e >= a.pts.length - 1) {
        const land = cellXY(a.mv.land);
        S.pos[a.k] = a.mv.land;
        if (a.mv.jump) {
          a.stage = a.mv.jump.kind; a.t0 = S.t;
          a.dur = a.mv.jump.kind === 'ladder' ? 0.25 + Math.abs(a.mv.jump.to - a.mv.land) * 0.025 : 0.9;
          if (a.stage === 'ladder') { g.sfx('power'); g.float(land.x, land.y - 30, g.t('climb'), { color: '#fff3a0', size: 22 }); }
          else { g.sfx('whoosh'); g.noise({ filter: 'bandpass', f: 2400, f2: 400, dur: 0.8, vol: 0.12 }); g.float(land.x, land.y - 30, g.t('slide'), { color: '#ffd0f0', size: 22 }); }
        } else finishMove(g);
      }
    } else if (S.t - a.t0 >= a.dur) {
      S.pos[a.k] = a.mv.end;
      const q = cellXY(a.mv.end);
      if (a.stage === 'ladder') g.burst(q.x, q.y, { n: 18, color: ['#fff3a0', '#ffffff', KIDS[a.k].cap], speed: 3, life: 30, size: 4 });
      else { g.burst(q.x, q.y + 10, { n: 16, color: ['#f0d28c', '#e2b866'], speed: 2.5, life: 26, size: 4, gravity: 0.15 }); g.shake(3); g.sfx('bounce'); }
      finishMove(g);
    }
  }
  function finishMove(g) {
    const S = g.s, a = S.anim;
    S.anim = null;
    if (S.pos[a.k] === END) return win(g, a.k);
    S.phase = 'wait'; S.endAt = S.t + 0.35;
  }
  function win(g, k) {
    const S = g.s;
    S.over = true; S.phase = 'over'; S.winner = k;
    if (g.demo) return;
    const f = cellXY(END);
    for (let i = 0; i < 40; i++) g.after(i * 0.03, () => g.burst(f.x + (Math.random() - 0.5) * 300, f.y + Math.random() * 200, { n: 6, color: ['#ffd23f', '#ff5d8f', '#22b8f0', '#8bd450', '#ffffff'], speed: 3, life: 50, size: 5 }));
    if (g.mode === 'cpu1' || g.mode === 'cpu3') {
      if (k === 0) g.end({ result: 'win', score: null, text: g.t('winText') });
      else g.end({ result: 'lose', score: null, title: g.t('cpuWins', { name: nameOf(g, k) }), text: g.t('luck') + ' 🎲' });
    } else { S.wins[k] = (S.wins[k] || 0) + 1; g.end({ winner: nameOf(g, k), score: null, text: g.t('winText') }); }
  }
  const canAct = g => { const S = g.s; return g.state === 'play' && !S.over && !isCpu(g, S.turn) && S.phase === 'roll'; };

  // ---------- ציור של השחקנים ----------
  function drawPlayers(g, c, S) {
    const a = S.anim, t = S.t;
    const at = {};
    S.pos.forEach((p, k) => { if (!(a && a.k === k)) (at[p] = at[p] || []).push(k); });
    for (const p in at) {
      const ks = at[p], q = cellXY(+p);
      ks.forEach((k, j) => {
        const off = ks.length > 1 ? (j - (ks.length - 1) / 2) * 14 : 0;
        const bob = k === S.turn && S.phase === 'roll' ? -Math.abs(Math.sin(t * 5)) * 5 : 0;
        drawKid(c, q.x + off, q.y - 4 + bob + (ks.length > 1 ? (j % 2) * 6 : 0), k, { r: +p === 0 ? 12 : 14 });
      });
    }
    if (a) {
      let x, y, rot = 0;
      if (a.stage === 'walk') {
        const e = (S.t - a.t0) / a.hop, n = Math.min(a.pts.length - 2, Math.floor(e)), f = Math.min(1, e - n);
        const p0 = a.pts[Math.max(0, n)], p1 = a.pts[Math.min(a.pts.length - 1, n + 1)];
        x = p0.x + (p1.x - p0.x) * f; y = p0.y + (p1.y - p0.y) * f - Math.sin(f * Math.PI) * 16 - 4;
      } else if (a.stage === 'ladder') {
        const e = Math.min(1, (S.t - a.t0) / a.dur), p0 = cellXY(a.mv.land), p1 = cellXY(a.mv.end);
        x = p0.x + (p1.x - p0.x) * e + Math.sin(e * 30) * 2; y = p0.y + (p1.y - p0.y) * e - 4;
      } else {
        const e = GK.U.ease.in(Math.min(1, (S.t - a.t0) / a.dur)), P = slidePath(a.mv.land, a.mv.end), p = P(e), p2 = P(Math.min(1, e + 0.03));
        x = p.x; y = p.y - 6; rot = Math.atan2(p2.y - p.y, p2.x - p.x) * 0.3;
      }
      drawKid(c, x, y, a.k, { r: 16, glow: true, rot });
    }
  }
  function drawPanel(g, c, S) {
    const x0 = PANEL.x, w = PANEL.w;
    c.fillStyle = 'rgba(28,52,96,.72)'; GK.U.rr(c, x0, 20, w, 560, 18); c.fill();
    S.pos.forEach((p, k) => {
      const y = 56 + k * 62, on = k === S.turn && !S.over;
      GK.U.rr(c, x0 + 8, y - 25, w - 16, 52, 14); c.fillStyle = on ? KIDS[k].shirt : 'rgba(255,255,255,.08)'; c.fill();
      drawKid(c, x0 + 32, y + 2, k, { r: 13 });
      g.text(c, nameOf(g, k), x0 + 112, y - 8, { size: 16, color: '#fff', maxW: 120 });
      c.fillStyle = 'rgba(0,0,0,.25)'; GK.U.rr(c, x0 + 58, y + 7, 128, 8, 4); c.fill();
      c.fillStyle = on ? '#fff' : KIDS[k].shirt; GK.U.rr(c, x0 + 58, y + 7, Math.max(8, 128 * p / END), 8, 4); c.fill();
    });
    const k = S.turn;
    if (S.phase === 'rolling') drawDie(c, DIE.x + Math.sin(S.t * 40) * 5, DIE.y - Math.abs(Math.sin(S.t * 18)) * 16, DIE.s, 1 + Math.floor((S.t * 20) % 6), { rot: (S.rollT - S.t) * 10 });
    else if (S.die) drawDie(c, DIE.x, DIE.y, DIE.s, S.die, {});
    if (canAct(g)) {
      const b = BTN, pulse = 1 + 0.04 * Math.sin(S.t * 5);
      c.save(); c.translate(b.x, b.y); c.scale(pulse, pulse);
      c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 12; c.shadowOffsetY = 4;
      GK.U.rr(c, -b.w / 2, -b.h / 2, b.w, b.h, 16); c.fillStyle = KIDS[k].cap; c.fill(); c.restore();
      g.text(c, g.t('roll'), b.x, b.y + 1, { size: 24, color: '#1b1b2a' });
    }
    if (!S.over) g.text(c, g.t(isCpu(g, k) || g.mode !== 'cpu1' && g.mode !== 'cpu3' ? 'pTurn' : 'yourTurn', { name: nameOf(g, k) }), x0 + w / 2, 558, { size: 16, color: '#fff', maxW: w - 16 });
  }
  function drawSky(c, t) {
    const sky = c.createLinearGradient(0, 0, 0, 600);
    sky.addColorStop(0, '#8fd8ff'); sky.addColorStop(1, '#d9f4ff');
    c.fillStyle = sky; c.fillRect(0, 0, 800, 600);
    c.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 4; i++) { const x = ((i * 230 + t * 8) % 900) - 50, y = 40 + (i % 2) * 300; c.beginPath(); c.arc(x, y, 22, 0, TAU); c.arc(x + 24, y - 8, 26, 0, TAU); c.arc(x + 50, y, 20, 0, TAU); c.fill(); }
  }

  GK.register('ladders-slides', {
    w: 800, h: 600, bg: '#8fd8ff', accent: '#ff7a2f',
    modes: MODES,
    text: TEXT,

    setup(g) { g.s = { wins: {} }; },

    init(g) {
      const wins = g.s && g.s.wins ? g.s.wins : {};
      const n = countOf(g.mode || 'cpu1');
      const S = g.s = { wins, pos: new Array(n).fill(0), t: 0, turn: 0, phase: 'roll', die: 0, anim: null, over: false, endAt: 0, minds: {} };
      if (g.demo) { S.pos = n > 2 ? [23, 47, 12, 61] : [23, 47]; S.die = 5; S.phase = 'show'; return; }
      startTurn(g, 0);
      hud(g);
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      if (S.phase === 'rolling' && S.t >= S.rollT) afterRoll(g);
      stepAnim(g);
      if (S.phase === 'wait' && S.t >= S.endAt) startTurn(g, (S.turn + 1) % S.pos.length);
      if (S.phase === 'roll' && isCpu(g, S.turn) && !S.over) {
        if (!S.cpuT) { if (!S.minds[S.turn]) S.minds[S.turn] = newMind(); const H = S.minds[S.turn]; S.cpuT = S.t + (H ? H.reaction(false) + 0.3 : 0.6); }
        else if (S.t >= S.cpuT) { S.cpuT = 0; roll(g); }
      }
      if (canAct(g) && (g.hit('Space') || g.hit('Enter') || g.hit('ArrowUp') || g.hit('ArrowRight'))) roll(g);
      hud(g);
    },

    bot(g) { const S = g.s; if (canAct(g)) { S.botT = (S.botT || 0) + 1; if (S.botT > 18) { S.botT = 0; roll(g); } } },

    onPointer(g, type, p) { if (type === 'down' && g.s && canAct(g)) roll(g); },

    draw(g, ctx) {
      const S = g.s;
      drawSky(ctx, S.t);
      drawBoard(g, ctx, S.t);
      drawPlayers(g, ctx, S);
      drawPanel(g, ctx, S);
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / 800, h / 600); drawSky(ctx, 3); ctx.restore();
      ctx.save();
      ctx.translate(w * 0.36, h * 0.52); ctx.rotate(-0.1); ctx.scale(0.88, 0.88); ctx.translate(-(BX + BS / 2), -(BY + BS / 2));
      drawBoard(k, ctx, 0);
      const fake = { pos: [33, 61, 45, 88], anim: null, t: 0, turn: 9, phase: 'show' };
      drawPlayers(k, ctx, fake);
      ctx.restore();
      // ילד גולש במגלשה גדולה
      ctx.lineCap = 'round';
      const P = u => ({ x: w * 0.68 + u * w * 0.26, y: h * 0.16 + Math.pow(u, 1.4) * h * 0.66 });
      for (const [lw, col] of [[56, '#c2185b'], [42, '#ff5d8f'], [16, '#ffc1d8']]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); for (let i = 0; i <= 20; i++) { const p = P(i / 20); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); } ctx.stroke(); }
      drawKid(ctx, P(0.45).x, P(0.45).y - 30, 2, { r: 46, rot: 0.35, glow: true });
      drawDie(ctx, w * 0.9, h * 0.15, 84, 6, { rot: 0.25 });
    },

    dev: { moveOf, LADDERS, SLIDES, END },
  });
})();
