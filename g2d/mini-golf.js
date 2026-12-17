// ============================================================
//  גולף בגינה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מיני גולף מלמעלה: 9 גומות עם קירות, מדרונות, חול, מים, טחנות רוח מסתובבות ובלוקים שזזים.
//  גוררים אחורה ומשחררים (או חצים + רווח). מכות מול פאר, ועד 4 שחקנים על אותו מכשיר.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const BR = 8, WALL = 5, VMAX = 17, PULL = 150, SUB = 4;
  const PCOL = ['#ff5a5a', '#4fa3ff', '#ffd23f', '#b46bff'];
  const rect = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
  const diamond = (x, y, r) => [[x, y - r], [x + r, y], [x, y + r], [x - r, y]];

  // ----- הגומות -----
  const HOLES = [
    { par: 2, tee: [180, 300], cup: [620, 300], outer: rect(110, 190, 690, 410), blocks: [diamond(400, 300, 34)], path: [[400, 236], [620, 300]] },
    { par: 3, tee: [180, 150], cup: [640, 480], outer: [[80, 80], [280, 80], [280, 390], [720, 390], [720, 570], [80, 570]], sand: [[96, 474, 110, 80]], blocks: [diamond(470, 480, 26)], path: [[200, 460], [400, 430], [640, 480]] },
    { par: 3, tee: [130, 300], cup: [670, 300], outer: rect(60, 200, 740, 400), blocks: [rect(370, 200, 430, 250), rect(370, 350, 430, 400)], mills: [{ x: 400, y: 300, len: 46, sp: 0.03 }], path: [[340, 300], [470, 300], [670, 300]] },
    { par: 3, tee: [150, 490], cup: [650, 160], outer: rect(80, 90, 720, 560), water: [[260, 200, 280, 240]], blocks: [diamond(400, 505, 26)], path: [[160, 150], [650, 160]] },
    { par: 3, tee: [160, 200], cup: [640, 200], outer: rect(80, 110, 720, 530), slopes: [{ r: [290, 110, 220, 420], dx: 0, dy: 0.06 }], sand: [[330, 450, 140, 70]], path: [[400, 150], [640, 200]] },
    { par: 4, tee: [120, 148], cup: [680, 498], outer: rect(60, 70, 740, 575), blocks: [rect(60, 225, 580, 245), rect(220, 400, 740, 420)],
      sliders: [{ x: 400, y: 148, w: 40, h: 56, ax: 0, ay: 1, range: 46, sp: 0.035 }, { x: 400, y: 322, w: 60, h: 40, ax: 1, ay: 0, range: 150, sp: 0.025 }, { x: 420, y: 498, w: 40, h: 56, ax: 0, ay: 1, range: 46, sp: 0.04 }],
      path: [[660, 148], [660, 322], [140, 322], [140, 498], [680, 498]] },
    { par: 3, tee: [120, 300], cup: [680, 300], outer: rect(60, 170, 740, 430), blocks: [rect(270, 170, 310, 240), rect(270, 360, 310, 430), rect(490, 170, 530, 240), rect(490, 360, 530, 430)],
      mills: [{ x: 290, y: 300, len: 52, sp: 0.032 }, { x: 510, y: 300, len: 52, sp: -0.04 }], path: [[250, 300], [400, 300], [560, 300], [680, 300]] },
    { par: 3, tee: [170, 450], cup: [620, 200], outer: rect(70, 80, 730, 570), water: [[420, 80, 70, 190], [420, 330, 70, 240], [540, 400, 190, 170]], blocks: [diamond(240, 250, 25)], path: [[380, 300], [530, 300], [620, 200]] },
    { par: 4, tee: [160, 140], cup: [640, 140], outer: rect(60, 70, 740, 575), blocks: [rect(260, 70, 540, 400)], water: [[60, 300, 70, 80]], sand: [[150, 505, 80, 60]],
      slopes: [{ r: [540, 240, 200, 160], dx: 0, dy: 0.05 }], mills: [{ x: 400, y: 488, len: 60, sp: 0.03 }], path: [[170, 470], [640, 470], [640, 140]] },
  ];
  const TOTAL_PAR = HOLES.reduce((a, h) => a + h.par, 0);

  const TEXT = {
    he: { title: 'גולף בגינה', help: ['גרור אחורה מהכדור ושחרר — כמו רוגטקה. ככל שגוררים יותר, חזק יותר', 'במקלדת: ← → לכוון, ↑ ↓ לכוח, רווח לחבוט', 'היזהר ממים (מכת עונשין), חול מאט, מדרון מושך, וטחנות רוח מסתובבות', '9 גומות. כמה שפחות מכות! עד 4 שחקנים בתורות'], helpTouch: ['גרור אחורה מהכדור ושחרר — כמו רוגטקה. ככל שגוררים יותר, חזק יותר', 'היזהר ממים (מכת עונשין), חול מאט, מדרון מושך, וטחנות רוח מסתובבות', '9 גומות. כמה שפחות מכות! עד 4 שחקנים בתורות'], pl1: 'שחקן אחד', pl2: '2 שחקנים', pl3: '3 שחקנים', pl4: '4 שחקנים', hole: 'גומה', par: 'פאר', strokes: 'מכות', total: 'סה"כ', hio: 'גומה במכה אחת!', eagle: 'נשר!', birdie: 'ציפור!', parW: 'פאר', bogey: 'מכה מעל', dbl: 'נכנס!', picked: 'מספיק לגומה הזו', splash: 'פלופ! מכת עונשין', vsPar: '{n} מול הפאר', turn: 'התור של {name}', card: 'כרטיס ניקוד', pName: 'שחקן {n}' },
    en: { title: 'Garden Golf', help: ['Drag back from the ball and let go — like a slingshot. Pull further for more power', 'Keyboard: ← → to aim, ↑ ↓ for power, Space to putt', 'Watch out for water (penalty stroke), sand slows you, slopes pull, windmills spin', '9 holes. As few strokes as possible! Up to 4 players taking turns'], helpTouch: ['Drag back from the ball and let go — like a slingshot. Pull further for more power', 'Watch out for water (penalty stroke), sand slows you, slopes pull, windmills spin', '9 holes. As few strokes as possible! Up to 4 players taking turns'], pl1: '1 player', pl2: '2 players', pl3: '3 players', pl4: '4 players', hole: 'Hole', par: 'Par', strokes: 'Strokes', total: 'Total', hio: 'Hole in one!', eagle: 'Eagle!', birdie: 'Birdie!', parW: 'Par', bogey: 'Bogey', dbl: 'In!', picked: 'Enough for this hole', splash: 'Splash! Penalty stroke', vsPar: '{n} vs par', turn: "{name}'s turn", card: 'Scorecard', pName: 'Player {n}' },
    ar: { title: 'غولف الحديقة', help: ['اسحب للخلف من الكرة ثم اترك — مثل المقلاع. كلما سحبت أكثر كانت أقوى', 'لوحة المفاتيح: ← → للتصويب، ↑ ↓ للقوة، المسافة للضرب', 'احذر الماء (ضربة جزاء)، الرمل يبطئ، المنحدر يسحب، وطواحين الهواء تدور', '9 حفر. بأقل عدد من الضربات! حتى 4 لاعبين بالتناوب'], helpTouch: ['اسحب للخلف من الكرة ثم اترك — مثل المقلاع. كلما سحبت أكثر كانت أقوى', 'احذر الماء (ضربة جزاء)، الرمل يبطئ، المنحدر يسحب، وطواحين الهواء تدور', '9 حفر. بأقل عدد من الضربات! حتى 4 لاعبين بالتناوب'], pl1: 'لاعب واحد', pl2: 'لاعبان', pl3: '3 لاعبين', pl4: '4 لاعبين', hole: 'الحفرة', par: 'المعدل', strokes: 'الضربات', total: 'المجموع', hio: 'من ضربة واحدة!', eagle: 'نسر!', birdie: 'عصفور!', parW: 'المعدل', bogey: 'ضربة زائدة', dbl: 'دخلت!', picked: 'يكفي لهذه الحفرة', splash: 'بلوب! ضربة جزاء', vsPar: '{n} مقابل المعدل', turn: 'دور {name}', card: 'بطاقة النتائج', pName: 'اللاعب {n}' },
    es: { title: 'Golf del Jardín', help: ['Arrastra hacia atrás desde la bola y suelta, como un tirachinas. Más lejos, más fuerza', 'Teclado: ← → para apuntar, ↑ ↓ fuerza, Espacio para golpear', 'Cuidado con el agua (golpe de castigo); la arena frena, las cuestas empujan y los molinos giran', '9 hoyos. ¡Los menos golpes posibles! Hasta 4 jugadores por turnos'], helpTouch: ['Arrastra hacia atrás desde la bola y suelta, como un tirachinas. Más lejos, más fuerza', 'Cuidado con el agua (golpe de castigo); la arena frena, las cuestas empujan y los molinos giran', '9 hoyos. ¡Los menos golpes posibles! Hasta 4 jugadores'], pl1: '1 jugador', pl2: '2 jugadores', pl3: '3 jugadores', pl4: '4 jugadores', hole: 'Hoyo', par: 'Par', strokes: 'Golpes', total: 'Total', hio: '¡Hoyo en uno!', eagle: '¡Águila!', birdie: '¡Birdie!', parW: 'Par', bogey: 'Bogey', dbl: '¡Dentro!', picked: 'Basta para este hoyo', splash: '¡Plaf! Golpe de castigo', vsPar: '{n} respecto al par', turn: 'Turno de {name}', card: 'Tarjeta', pName: 'Jugador {n}' },
    fr: { title: 'Golf du Jardin', help: ['Tire en arrière depuis la balle et relâche, comme un lance-pierre. Plus loin = plus fort', 'Clavier : ← → pour viser, ↑ ↓ pour la force, Espace pour frapper', 'Attention à l’eau (coup de pénalité) ; le sable freine, les pentes tirent, les moulins tournent', '9 trous. Le moins de coups possible ! Jusqu’à 4 joueurs à tour de rôle'], helpTouch: ['Tire en arrière depuis la balle et relâche, comme un lance-pierre. Plus loin = plus fort', 'Attention à l’eau (coup de pénalité) ; le sable freine, les pentes tirent, les moulins tournent', '9 trous. Le moins de coups possible ! Jusqu’à 4 joueurs'], pl1: '1 joueur', pl2: '2 joueurs', pl3: '3 joueurs', pl4: '4 joueurs', hole: 'Trou', par: 'Par', strokes: 'Coups', total: 'Total', hio: 'Trou en un !', eagle: 'Eagle !', birdie: 'Birdie !', parW: 'Par', bogey: 'Bogey', dbl: 'Dedans !', picked: 'Assez pour ce trou', splash: 'Plouf ! Coup de pénalité', vsPar: '{n} par rapport au par', turn: 'Au tour de {name}', card: 'Carte de score', pName: 'Joueur {n}' },
    pt: { title: 'Golfe no Jardim', help: ['Arraste para trás a partir da bola e solte, como um estilingue. Mais longe, mais força', 'Teclado: ← → para mirar, ↑ ↓ força, Espaço para tacar', 'Cuidado com a água (tacada de penalidade); areia freia, ladeiras puxam e moinhos giram', '9 buracos. O mínimo de tacadas! Até 4 jogadores revezando'], helpTouch: ['Arraste para trás a partir da bola e solte, como um estilingue. Mais longe, mais força', 'Cuidado com a água (tacada de penalidade); areia freia, ladeiras puxam e moinhos giram', '9 buracos. O mínimo de tacadas! Até 4 jogadores'], pl1: '1 jogador', pl2: '2 jogadores', pl3: '3 jogadores', pl4: '4 jogadores', hole: 'Buraco', par: 'Par', strokes: 'Tacadas', total: 'Total', hio: 'Buraco em uma!', eagle: 'Eagle!', birdie: 'Birdie!', parW: 'Par', bogey: 'Bogey', dbl: 'Entrou!', picked: 'Chega neste buraco', splash: 'Splash! Tacada de penalidade', vsPar: '{n} em relação ao par', turn: 'Vez de {name}', card: 'Cartão', pName: 'Jogador {n}' },
    ru: { title: 'Садовый гольф', help: ['Тяни назад от мяча и отпускай, как рогатку. Дальше тянешь — сильнее удар', 'Клавиатура: ← → целиться, ↑ ↓ сила, пробел — удар', 'Осторожно с водой (штрафной удар); песок тормозит, склоны тянут, мельницы крутятся', '9 лунок. Как можно меньше ударов! До 4 игроков по очереди'], helpTouch: ['Тяни назад от мяча и отпускай, как рогатку. Дальше тянешь — сильнее удар', 'Осторожно с водой (штрафной удар); песок тормозит, склоны тянут, мельницы крутятся', '9 лунок. Как можно меньше ударов! До 4 игроков'], pl1: '1 игрок', pl2: '2 игрока', pl3: '3 игрока', pl4: '4 игрока', hole: 'Лунка', par: 'Пар', strokes: 'Удары', total: 'Итого', hio: 'С одного удара!', eagle: 'Игл!', birdie: 'Бёрди!', parW: 'Пар', bogey: 'Боги', dbl: 'Есть!', picked: 'Хватит для этой лунки', splash: 'Плюх! Штрафной удар', vsPar: '{n} к пару', turn: 'Ходит {name}', card: 'Карточка', pName: 'Игрок {n}' },
    de: { title: 'Gartengolf', help: ['Vom Ball nach hinten ziehen und loslassen — wie eine Schleuder. Weiter ziehen = mehr Kraft', 'Tastatur: ← → zielen, ↑ ↓ Kraft, Leertaste schlagen', 'Vorsicht vor Wasser (Strafschlag); Sand bremst, Hänge ziehen, Windmühlen drehen sich', '9 Löcher. So wenige Schläge wie möglich! Bis zu 4 Spieler abwechselnd'], helpTouch: ['Vom Ball nach hinten ziehen und loslassen — wie eine Schleuder. Weiter ziehen = mehr Kraft', 'Vorsicht vor Wasser (Strafschlag); Sand bremst, Hänge ziehen, Windmühlen drehen sich', '9 Löcher. So wenige Schläge wie möglich! Bis zu 4 Spieler'], pl1: '1 Spieler', pl2: '2 Spieler', pl3: '3 Spieler', pl4: '4 Spieler', hole: 'Loch', par: 'Par', strokes: 'Schläge', total: 'Gesamt', hio: 'Hole in One!', eagle: 'Eagle!', birdie: 'Birdie!', parW: 'Par', bogey: 'Bogey', dbl: 'Drin!', picked: 'Genug für dieses Loch', splash: 'Platsch! Strafschlag', vsPar: '{n} zum Par', turn: '{name} ist dran', card: 'Scorekarte', pName: 'Spieler {n}' },
  };

  // ================= גיאומטריה =================
  const segsOf = poly => poly.map((p, i) => [p[0], p[1], poly[(i + 1) % poly.length][0], poly[(i + 1) % poly.length][1]]);
  function inPoly(poly, x, y) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  const inRect = (r, x, y, pad) => x > r[0] + (pad || 0) && x < r[0] + r[2] - (pad || 0) && y > r[1] + (pad || 0) && y < r[1] + r[3] - (pad || 0);
  function segX(a, b, c, d) {
    const d1 = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const d2 = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    const d3 = (d[0] - c[0]) * (a[1] - c[1]) - (d[1] - c[1]) * (a[0] - c[0]);
    const d4 = (d[0] - c[0]) * (b[1] - c[1]) - (d[1] - c[1]) * (b[0] - c[0]);
    return d1 * d2 < 0 && d3 * d4 < 0;
  }
  // כדור מול קטע עם עובי. (vx,vy) מהירות הקטע בנקודת המגע, אם הוא זז
  function hitSeg(b, ax, ay, bx, by, rad, e, mv) {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    let t = L2 > 0 ? ((b.x - ax) * dx + (b.y - ay) * dy) / L2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = ax + dx * t, qy = ay + dy * t;
    let nx = b.x - qx, ny = b.y - qy;
    const rr = BR + rad, d2 = nx * nx + ny * ny;
    if (d2 >= rr * rr) return false;
    const d = Math.sqrt(d2);
    if (d > 1e-6) { nx /= d; ny /= d; } else { nx = 0; ny = -1; }
    b.x = qx + nx * rr; b.y = qy + ny * rr;
    const sv = mv ? mv(qx, qy) : null;
    const rvx = b.vx - (sv ? sv[0] : 0), rvy = b.vy - (sv ? sv[1] : 0);
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      const ox = rvx - (1 + e) * vn * nx, oy = rvy - (1 + e) * vn * ny;
      b.vx = ox + (sv ? sv[0] : 0); b.vy = oy + (sv ? sv[1] : 0);
      b.bump = Math.max(b.bump, -vn);
    }
    return true;
  }

  // ================= מצב =================
  const nPlayers = g => +(g.mode || 1) || 1;
  const holeDef = S => HOLES[S.hole];
  function millArms(m, ang) {
    const out = [];
    for (let k = 0; k < 2; k++) { const a = ang * Math.sign(m.sp) + k * Math.PI / 2, c = Math.cos(a) * m.len, s = Math.sin(a) * m.len; out.push([m.x - c, m.y - s, m.x + c, m.y + s]); }
    return out;
  }
  function sliderPos(sl, t) { const o = Math.sin(t * sl.sp * 60) * sl.range; return { x: sl.x + sl.ax * o, y: sl.y + sl.ay * o, vx: sl.ax * Math.cos(t * sl.sp * 60) * sl.range * sl.sp, vy: sl.ay * Math.cos(t * sl.sp * 60) * sl.range * sl.sp }; }

  function startHole(g, idx) {
    const S = g.s;
    S.hole = idx; S.cur = 0;
    const h = holeDef(S);
    S.walls = [];
    for (const s of segsOf(h.outer)) S.walls.push(s);
    for (const b of h.blocks || []) for (const s of segsOf(b)) S.walls.push(s);
    startTurn(g);
  }
  function startTurn(g) {
    const S = g.s, h = holeDef(S);
    S.ball = { x: h.tee[0], y: h.tee[1], vx: 0, vy: 0, bump: 0, sink: 0, z: 1 };
    S.last = { x: h.tee[0], y: h.tee[1] };
    S.strokes = 0; S.rest = true; S.restN = 99; S.phase = 'aim'; S.drag = null; S.splashT = -9; S.trail = [];
    S.kAng = Math.atan2(h.cup[1] - h.tee[1], h.cup[0] - h.tee[0]); S.kPow = 0.45; S.kUsed = false;
    S.botWait = 0;
    if (g.demo) return;
    if (nPlayers(g) > 1) g.msg(g.t('turn', { name: g.t('pName', { n: S.cur + 1 }) }), 1000, PCOL[S.cur]);
    else g.msg(g.t('hole') + ' ' + (S.hole + 1) + ' · ' + g.t('par') + ' ' + h.par, 1100);
  }
  function shoot(g, ang, pow) {
    const S = g.s;
    if (S.phase !== 'aim' || !S.rest || pow < 0.04) return;
    pow = Math.min(1, pow);
    S.last = { x: S.ball.x, y: S.ball.y };
    S.ball.vx = Math.cos(ang) * pow * VMAX; S.ball.vy = Math.sin(ang) * pow * VMAX;
    S.rest = false; S.restN = 0; S.strokes++; S.phase = 'roll';
    g.sfx('hit', { p: 1.6 + pow * 0.4 });
    g.tone({ type: 'triangle', f: 520 + pow * 300, dur: 0.06, vol: 0.12 });
  }
  function finishTurn(g, sunk) {
    const S = g.s, h = holeDef(S);
    const cap = h.par + 4, n = sunk ? S.strokes : cap;
    S.cards[S.cur][S.hole] = n;
    S.phase = 'done'; S.trail = [];
    if (sunk) {
      const d = n - h.par;
      const word = n === 1 ? 'hio' : d <= -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'parW' : d === 1 ? 'bogey' : 'dbl';
      g.msg(g.t(word), 1300, d < 0 ? '#ffe27a' : '#ffffff');
      if (d < 0) { g.sfx('power'); g.burst(h.cup[0], h.cup[1], { n: 50, color: ['#ffe27a', PCOL[S.cur], '#ffffff', '#7be07b'], speed: 6, life: 60, gravity: 0.05 }); }
      else { g.sfx('score'); g.burst(h.cup[0], h.cup[1], { n: 22, color: [PCOL[S.cur], '#ffffff'], speed: 3, life: 40, gravity: 0.03 }); }
      if (nPlayers(g) === 1 && S.cur === 0) g.score = totalOf(S, 0);
    } else { g.msg(g.t('picked'), 1100, '#ffd2a8'); g.sfx('error'); }
    g.after(1.5, () => {
      if (S.cur + 1 < nPlayers(g)) { S.cur++; startTurn(g); return; }
      S.phase = 'card'; S.cardT = g.time;
      g.after(S.hole + 1 < HOLES.length ? 2.2 : 2.6, () => {
        if (S.hole + 1 < HOLES.length) { startHole(g, S.hole + 1); return; }
        endGame(g);
      });
    });
  }
  const totalOf = (S, p) => S.cards[p].reduce((a, v) => a + (v || 0), 0);
  function endGame(g) {
    const S = g.s, n = nPlayers(g);
    S.over = true;
    if (n === 1) {
      const tot = totalOf(S, 0), d = tot - TOTAL_PAR;
      g.end({ result: d <= 0 ? 'win' : 'lose', title: d <= 0 ? g.t('youWin') : g.t('gameOver'), score: tot, scoreLabel: g.t('strokes'), text: g.t('vsPar', { n: (d > 0 ? '+' : '') + d }) });
      return;
    }
    const tots = S.cards.map((c, i) => totalOf(S, i)), lo = Math.min(...tots), winners = tots.map((v, i) => (v === lo ? i : -1)).filter(i => i >= 0);
    const text = tots.map((v, i) => g.t('pName', { n: i + 1 }) + ': ' + v).join(' · ');
    if (winners.length > 1) g.end({ result: 'draw', score: null, text });
    else g.end({ winner: g.t('pName', { n: winners[0] + 1 }), score: null, text });
  }

  // ----- פיזיקה של צעד אחד -----
  function physics(g) {
    const S = g.s, h = holeDef(S), b = S.ball, t = g.time;
    if (S.phase === 'sink' || S.phase === 'splash' || S.phase === 'done' || S.phase === 'card') return;
    const onSand = (h.sand || []).some(r => inRect(r, b.x, b.y));
    for (const sl of h.slopes || []) if (inRect(sl.r, b.x, b.y)) { b.vx += sl.dx; b.vy += sl.dy; }
    // משיכה קטנה של הגומה
    const cdx = h.cup[0] - b.x, cdy = h.cup[1] - b.y, cd = Math.hypot(cdx, cdy);
    if (cd < 18 && cd > 0.5) { b.vx += cdx / cd * 0.07; b.vy += cdy / cd * 0.07; }
    b.bump = 0;
    const millsNow = (h.mills || []).map(m => ({ m, arms: millArms(m, t * 60 * Math.abs(m.sp)) }));
    const slNow = (h.sliders || []).map(sl => { const p = sliderPos(sl, t); return { sl, p, segs: segsOf(rect(p.x - sl.w / 2, p.y - sl.h / 2, p.x + sl.w / 2, p.y + sl.h / 2)) }; });
    for (let i = 0; i < SUB; i++) {
      b.x += b.vx / SUB; b.y += b.vy / SUB;
      for (const s of S.walls) hitSeg(b, s[0], s[1], s[2], s[3], WALL, 0.72);
      for (const M of millsNow) {
        const w = M.m.sp;
        const mv = (qx, qy) => [-(qy - M.m.y) * w, (qx - M.m.x) * w];
        for (const a of M.arms) hitSeg(b, a[0], a[1], a[2], a[3], 4, 0.8, mv);
        hitSeg(b, M.m.x, M.m.y, M.m.x, M.m.y, 11, 0.6);
      }
      for (const L of slNow) { const mv = () => [L.p.vx, L.p.vy]; for (const s of L.segs) hitSeg(b, s[0], s[1], s[2], s[3], 3, 0.75, mv); }
    }
    if (b.bump > 1.2) { g.sfx('bounce', { p: 1.6 }); }
    // חיכוך
    const fr = onSand ? 0.9 : 0.975;
    b.vx *= fr; b.vy *= fr;
    let sp = Math.hypot(b.vx, b.vy);
    if (sp > 0) { const nsp = Math.max(0, sp - 0.018); b.vx *= nsp / sp; b.vy *= nsp / sp; sp = nsp; }
    if (sp > 0.6) { S.trail.push([b.x, b.y]); if (S.trail.length > 14) S.trail.shift(); } else if (S.trail.length) S.trail.shift();
    // בתוך הגומה?
    if (cd < 10) {
      if (sp < 6.5) { S.phase = 'sink'; S.sinkT = t; b.vx = b.vy = 0; g.sfx('coin'); g.tone({ type: 'triangle', f: 330, f2: 180, dur: 0.18, vol: 0.2, delay: 0.08 }); g.after(0.45, () => finishTurn(g, true)); return; }
      if (!S.lip) { S.lip = true; const a = g.rnd(-0.6, 0.6), c = Math.cos(a), s2 = Math.sin(a); const vx = b.vx * c - b.vy * s2, vy = b.vx * s2 + b.vy * c; b.vx = vx * 0.8; b.vy = vy * 0.8; g.sfx('tick'); }
    } else S.lip = false;
    // מים
    if ((h.water || []).some(r => inRect(r, b.x, b.y, 3))) {
      S.phase = 'splash'; S.splashT = t; S.strokes++;
      g.burst(b.x, b.y, { n: 26, color: ['#9fd8ff', '#ffffff', '#4fa3ff'], speed: 3, life: 36, gravity: 0.08 });
      g.sfx('splash'); g.msg(g.t('splash'), 1100, '#9fd8ff');
      g.after(0.9, () => { b.x = S.last.x; b.y = S.last.y; b.vx = b.vy = 0; S.rest = true; S.restN = 99; S.trail = []; afterRest(g); });
      return;
    }
    // יצא מהמגרש (לא אמור לקרות) — חזרה בלי עונש
    if (!inPoly(h.outer, b.x, b.y) || (h.blocks || []).some(p => inPoly(p, b.x, b.y))) { b.x = S.last.x; b.y = S.last.y; b.vx = b.vy = 0; }
    // עצירה
    if (sp < 0.12) { if (++S.restN >= 18) { b.vx = b.vy = 0; if (!S.rest) { S.rest = true; afterRest(g); } } }
    else { S.restN = 0; S.rest = false; }
  }
  function afterRest(g) {
    const S = g.s, h = holeDef(S);
    if (S.phase === 'roll' || S.phase === 'splash') {
      if (S.strokes >= h.par + 4) { finishTurn(g, false); return; }
      S.phase = 'aim';
      S.kAng = Math.atan2(h.cup[1] - S.ball.y, h.cup[0] - S.ball.x);
    }
  }

  // ----- בוט: מכוון לנקודת הדרך הרחוקה שרואים אותה -----
  function visible(S, a, b) {
    const h = holeDef(S);
    for (const s of S.walls) if (segX(a, b, [s[0], s[1]], [s[2], s[3]])) return false;
    for (const r of h.water || []) for (const s of segsOf(rect(r[0], r[1], r[0] + r[2], r[1] + r[3]))) if (segX(a, b, [s[0], s[1]], [s[2], s[3]])) return false;
    return true;
  }
  function botAim(g) {
    const S = g.s, h = holeDef(S), b = S.ball, pts = (h.path || []).concat([h.cup]);
    let tgt = h.cup;
    for (let i = pts.length - 1; i >= 0; i--) if (visible(S, [b.x, b.y], pts[i])) { tgt = pts[i]; break; }
    const d = Math.hypot(tgt[0] - b.x, tgt[1] - b.y);
    const isCup = tgt === h.cup;
    return { ang: Math.atan2(tgt[1] - b.y, tgt[0] - b.x) + g.rnd(-0.06, 0.06), pow: Math.min(1, (isCup ? d / 330 + 0.08 : d / 400 + 0.18)) * g.rnd(0.9, 1.08) };
  }

  // ================= ציור =================
  // הגינה סביב המסלול לא זזה: מציירים אותה פעם אחת לבד ומדביקים
  let gardenCv = null;
  function drawGarden(g, ctx, t) {
    if (!gardenCv && typeof document !== 'undefined') {
      try {
        const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
        const cx = c.getContext('2d'); cx.scale(2, 2); paintGarden(cx);
        gardenCv = c;
      } catch (e) { gardenCv = false; }
    }
    if (gardenCv) ctx.drawImage(gardenCv, 0, 0, W, H);
    else paintGarden(ctx);
  }
  function paintGarden(ctx) {
    const t = 0;
    ctx.fillStyle = '#2f6b3a'; ctx.fillRect(0, 0, W, H);
    const r = GK.U.seeded(5);
    for (let i = 0; i < 260; i++) { ctx.fillStyle = i % 2 ? '#3a7d45' : '#285e33'; ctx.fillRect(r() * W, r() * H, 3, 7); }
    for (let i = 0; i < 40; i++) {
      const x = r() * W, y = r() * H, c = ['#ff7eb6', '#ffe066', '#ffffff', '#b28dff'][i % 4];
      ctx.fillStyle = c;
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + t * 0.2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 12; i++) {
      const x = r() * W, y = r() * H, s = 18 + r() * 16;
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.arc(x + 4, y + 5, s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b8a3e'; ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#40a852'; ctx.beginPath(); ctx.arc(x - s * 0.3, y - s * 0.3, s * 0.55, 0, Math.PI * 2); ctx.fill();
    }
  }
  function polyPath(ctx, poly) { ctx.beginPath(); poly.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }
  function drawHole(g, ctx, h, t, opts) {
    // משטח
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    polyPath(ctx, h.outer); ctx.fillStyle = '#5cc95f'; ctx.fill();
    ctx.restore();
    ctx.save(); polyPath(ctx, h.outer); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    for (let x = -600; x < W + 600; x += 44) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 22, 0); ctx.lineTo(x + 22 + 600, 600); ctx.lineTo(x + 600, 600); ctx.fill(); }
    // מדרונות
    for (const sl of h.slopes || []) {
      const [x, y, w, hh] = sl.r;
      ctx.fillStyle = 'rgba(30,90,40,.28)'; ctx.fillRect(x, y, w, hh);
      const ang = Math.atan2(sl.dy, sl.dx), off = (t * 30) % 40;
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, hh); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 3;
      for (let i = -1; i < hh / 40 + 1; i++) for (let j = 0; j < w / 50; j++) {
        const cx = x + 25 + j * 50, cy = y + i * 40 + off;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang - Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(0, 5); ctx.lineTo(9, -4); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    // חול
    for (const r of h.sand || []) {
      g.rr(ctx, r[0], r[1], r[2], r[3], 22); ctx.fillStyle = '#f2d9a0'; ctx.fill();
      ctx.strokeStyle = '#d9b874'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#d9bd80';
      const rr = GK.U.seeded(r[0] + r[1]);
      for (let i = 0; i < r[2] * r[3] / 120; i++) ctx.fillRect(r[0] + 6 + rr() * (r[2] - 12), r[1] + 6 + rr() * (r[3] - 12), 2, 2);
    }
    // מים
    for (const r of h.water || []) {
      g.rr(ctx, r[0], r[1], r[2], r[3], 14);
      const wg = ctx.createLinearGradient(r[0], r[1], r[0], r[1] + r[3]);
      wg.addColorStop(0, '#5bb8ff'); wg.addColorStop(1, '#2a74d1');
      ctx.fillStyle = wg; ctx.fill();
      ctx.strokeStyle = '#a7dcff'; ctx.lineWidth = 3; ctx.stroke();
      ctx.save(); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
      for (let y = r[1] + 14; y < r[1] + r[3]; y += 22) {
        ctx.beginPath();
        for (let x = r[0]; x <= r[0] + r[2]; x += 8) ctx.lineTo(x, y + Math.sin(x * 0.08 + t * 2 + y) * 3);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    // מקום החבטה
    ctx.fillStyle = 'rgba(255,255,255,.22)'; g.rr(ctx, h.tee[0] - 18, h.tee[1] - 18, 36, 36, 8); ctx.fill();
    // גומה ודגל
    const [cx, cy] = h.cup;
    ctx.fillStyle = '#e9f7e9'; ctx.beginPath(); ctx.ellipse(cx, cy, 14, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16211a'; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e3b33'; ctx.beginPath(); ctx.arc(cx, cy + 2, 8, 0, Math.PI * 2); ctx.fill();
    if (!opts || !opts.noFlag) {
      ctx.strokeStyle = '#eee'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 2, cy - 52); ctx.stroke();
      const wv = Math.sin(t * 5) * 4;
      ctx.fillStyle = (opts && opts.flag) || '#ff4d4d';
      ctx.beginPath(); ctx.moveTo(cx + 2, cy - 52); ctx.quadraticCurveTo(cx + 16, cy - 46 + wv, cx + 30, cy - 44 + wv); ctx.lineTo(cx + 2, cy - 34); ctx.fill();
    }
    // קירות
    const wallStroke = poly => {
      polyPath(ctx, poly);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#6b3f22'; ctx.lineWidth = WALL * 2 + 4; ctx.stroke();
      ctx.strokeStyle = '#b87a47'; ctx.lineWidth = WALL * 2 - 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,230,190,.5)'; ctx.lineWidth = 2; ctx.stroke();
    };
    wallStroke(h.outer);
    for (const b of h.blocks || []) {
      // ערוגה: שיחים ופרחים בתוך מסגרת עץ (נשמרת בציור מוכן, כי היא לא זזה)
      const xs = b.map(p => p[0]), ys = b.map(p => p[1]);
      const x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
      let bc = bedCache.get(b);
      if (bc === undefined && typeof document !== 'undefined') {
        try { const c = document.createElement('canvas'); c.width = (x2 - x1 + 4) * 2; c.height = (y2 - y1 + 4) * 2; const cx = c.getContext('2d'); cx.scale(2, 2); cx.translate(2 - x1, 2 - y1); paintBed(g, cx, b, x1, x2, y1, y2); bc = c; } catch (e) { bc = null; }
        bedCache.set(b, bc);
      }
      if (bc) ctx.drawImage(bc, x1 - 2, y1 - 2, x2 - x1 + 4, y2 - y1 + 4); else paintBed(g, ctx, b, x1, x2, y1, y2);
      wallStroke(b);
    }
  }
  const bedCache = new Map();
  function paintBed(g, ctx, b, x1, x2, y1, y2) {
    {
      polyPath(ctx, b); ctx.fillStyle = '#3d8a44'; ctx.fill();
      ctx.save(); polyPath(ctx, b); ctx.clip();
      const rr = GK.U.seeded(Math.round(x1 * 7 + y1));
      for (let y = y1 + 6; y < y2 + 10; y += 16) for (let x = x1 + ((y / 16) % 2) * 8; x < x2 + 10; x += 16) {
        ctx.fillStyle = rr() < 0.5 ? '#348039' : '#4a9c50'; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
      }
      const nf = Math.max(1, Math.floor((x2 - x1) * (y2 - y1) / 1800));
      for (let i = 0; i < nf; i++) {
        const fx = nf === 1 ? (x1 + x2) / 2 : x1 + 10 + rr() * (x2 - x1 - 20), fy = nf === 1 ? (y1 + y2) / 2 : y1 + 10 + rr() * (y2 - y1 - 20);
        ctx.fillStyle = ['#ff7eb6', '#ffe066', '#ffffff', '#b28dff', '#ff9f43'][i % 5];
        for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 4.5, fy + Math.sin(a) * 4.5, 3.6, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }
  function drawMovers(g, ctx, h, t) {
    for (const sl of h.sliders || []) {
      const p = sliderPos(sl, t), x = p.x - sl.w / 2, y = p.y - sl.h / 2;
      ctx.fillStyle = 'rgba(0,0,0,.25)'; g.rr(ctx, x + 4, y + 5, sl.w, sl.h, 8); ctx.fill();
      g.rr(ctx, x, y, sl.w, sl.h, 8); ctx.fillStyle = '#ffb703'; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#fb8500';
      for (let k = -sl.h; k < sl.w + sl.h; k += 14) { ctx.beginPath(); ctx.moveTo(x + k, y); ctx.lineTo(x + k + 7, y); ctx.lineTo(x + k + 7 - sl.h, y + sl.h); ctx.lineTo(x + k - sl.h, y + sl.h); ctx.fill(); }
      ctx.restore();
      ctx.strokeStyle = '#8a4b00'; ctx.lineWidth = 2; g.rr(ctx, x, y, sl.w, sl.h, 8); ctx.stroke();
    }
    for (const m of h.mills || []) {
      const arms = millArms(m, t * 60 * Math.abs(m.sp));
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(m.x + 4, m.y + 5, 16, 0, Math.PI * 2); ctx.fill();
      const cols = ['#ff5a5a', '#4fa3ff', '#ffd23f', '#7be07b'];
      let k = 0;
      for (const a of arms) for (const end of [[a[0], a[1]], [a[2], a[3]]]) {
        const ang = Math.atan2(end[1] - m.y, end[0] - m.x);
        ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(ang);
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(10, -3 + 4, m.len - 8, 10);
        ctx.fillStyle = '#5a3a22'; ctx.fillRect(8, -2.5, m.len - 6, 5);
        ctx.fillStyle = cols[k++ % 4]; g.rr(ctx, m.len * 0.35, -1, m.len * 0.65, 11, 3); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#f4f1e8'; ctx.beginPath(); ctx.arc(m.x, m.y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.arc(m.x, m.y, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  function drawGolfBall(ctx, x, y, col, scale) {
    const r = BR * (scale == null ? 1 : scale);
    if (r <= 0.3) return;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x + 2.5, y + 3.5, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, col); gr.addColorStop(1, GK.U.shade(col, -0.4));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.stroke();
  }
  function drawAim(g, ctx, b, ang, pow, drag) {
    const c = pow < 0.5 ? '#7be07b' : pow < 0.8 ? '#ffd23f' : '#ff6b5a';
    const len = 26 + pow * 130, ex = b.x + Math.cos(ang) * len, ey = b.y + Math.sin(ang) * len;
    ctx.save();
    ctx.setLineDash([2, 9]); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + Math.cos(ang) * (len + 70), b.y + Math.sin(ang) * (len + 70)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = c; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(b.x + Math.cos(ang) * 12, b.y + Math.sin(ang) * 12); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(ex + Math.cos(ang) * 12, ey + Math.sin(ang) * 12); ctx.lineTo(ex + Math.cos(ang + 2.4) * 12, ey + Math.sin(ang + 2.4) * 12); ctx.lineTo(ex + Math.cos(ang - 2.4) * 12, ey + Math.sin(ang - 2.4) * 12); ctx.fill();
    if (drag) {
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(drag.x, drag.y); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(drag.x, drag.y, 10, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  function drawCard(g, ctx, S, n) {
    const rows = n, cw = 46, x0 = 400 - (cw * 11 + 70) / 2, y0 = 300 - (rows + 2) * 22;
    const wdt = cw * 11 + 70, hgt = (rows + 2) * 44 + 10;
    ctx.fillStyle = 'rgba(12,30,18,.97)'; g.rr(ctx, x0 - 10, y0 - 50, wdt + 20, hgt + 60, 18); ctx.fill();
    ctx.strokeStyle = '#7be07b'; ctx.lineWidth = 2; ctx.stroke();
    g.text(ctx, g.t('card'), 400, y0 - 24, { size: 26, weight: 900, color: '#7be07b' });
    const colX = i => x0 + 70 + i * cw + cw / 2;
    for (let i = 0; i < 9; i++) g.text(ctx, String(i + 1), colX(i), y0 + 16, { size: 16, weight: 800, color: '#cfe9cf', dir: 'ltr' });
    g.text(ctx, '∑', colX(9.5), y0 + 16, { size: 18, weight: 900, color: '#cfe9cf' });
    g.text(ctx, g.t('par'), x0 + 34, y0 + 52, { size: 15, weight: 800, color: '#cfe9cf', maxW: 64 });
    HOLES.forEach((hh, i) => g.text(ctx, String(hh.par), colX(i), y0 + 52, { size: 16, weight: 700, color: '#cfe9cf', dir: 'ltr' }));
    g.text(ctx, String(TOTAL_PAR), colX(9.5), y0 + 52, { size: 16, weight: 800, color: '#cfe9cf', dir: 'ltr' });
    for (let p = 0; p < rows; p++) {
      const y = y0 + 88 + p * 44;
      ctx.fillStyle = PCOL[p]; ctx.beginPath(); ctx.arc(x0 + 34, y, 12, 0, Math.PI * 2); ctx.fill();
      g.text(ctx, String(p + 1), x0 + 34, y + 1, { size: 14, weight: 900, color: '#10301a', dir: 'ltr' });
      for (let i = 0; i < 9; i++) {
        const v = S.cards[p][i];
        if (v == null) continue;
        const d = v - HOLES[i].par;
        if (d < 0) { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(colX(i), y, 14, 0, Math.PI * 2); ctx.stroke(); }
        g.text(ctx, String(v), colX(i), y + 1, { size: 18, weight: 800, color: d < 0 ? '#ffe27a' : d > 1 ? '#ffb0a0' : '#ffffff', dir: 'ltr' });
      }
      g.text(ctx, String(totalOf(S, p)), colX(9.5), y + 1, { size: 20, weight: 900, color: PCOL[p], dir: 'ltr' });
    }
  }

  GK.register('mini-golf', {
    w: W, h: H, bg: '#2f6b3a', accent: '#7be07b',
    modes: [{ id: '1', label: 'pl1' }, { id: '2', label: 'pl2' }, { id: '3', label: 'pl3' }, { id: '4', label: 'pl4' }],
    lowerIsBetter: true,
    text: TEXT,

    init(g) {
      const n = nPlayers(g);
      g.s = { hole: 0, cur: 0, cards: Array.from({ length: n }, () => Array(HOLES.length).fill(null)), over: false, phase: 'aim', walls: [], ball: null, trail: [] };
      startHole(g, 0);
      if (g.demo) g.s.phase = 'demo';
    },

    step(g) {
      const S = g.s, h = holeDef(S);
      if (S.phase === 'aim' && S.rest) {
        const ax = (g.key('ArrowLeft') || g.key('KeyA') ? -1 : 0) + (g.key('ArrowRight') || g.key('KeyD') ? 1 : 0);
        const ay = (g.key('ArrowUp') || g.key('KeyW') ? 1 : 0) - (g.key('ArrowDown') || g.key('KeyS') ? 1 : 0);
        if (ax || ay) S.kUsed = true;
        S.kAng += ax * (g.key('ShiftLeft') || g.key('ShiftRight') ? 0.008 : 0.03);
        S.kPow = Math.max(0.05, Math.min(1, S.kPow + ay * 0.012));
        if (g.hit('Space') || g.hit('Enter')) shoot(g, S.kAng, S.kPow);
      }
      physics(g);
      const p = S.cur, n = nPlayers(g);
      const rel = S.cards[p].reduce((a, v, i) => a + (v == null ? 0 : v - HOLES[i].par), 0);
      g.hud([[g.t('hole'), (S.hole + 1) + '/9'], [g.t('par'), h.par], [n > 1 ? g.t('pName', { n: p + 1 }) : g.t('strokes'), S.strokes, PCOL[p]], [g.t('total'), (rel > 0 ? '+' : '') + rel]]);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (S.phase !== 'aim' || !S.rest) { if (type === 'up') S.drag = null; return; }
      if (type === 'down') S.drag = { sx: p.x, sy: p.y, x: p.x, y: p.y, id: p.id };
      else if (type === 'move' && S.drag && S.drag.id === p.id) { S.drag.x = p.x; S.drag.y = p.y; }
      else if (type === 'up' && S.drag) {
        const d = S.drag; S.drag = null;
        const dx = d.sx - p.x, dy = d.sy - p.y, len = Math.hypot(dx, dy);
        if (len > 8) shoot(g, Math.atan2(dy, dx), len / PULL);
      }
    },

    // בוט לבדיקות: מחכה רגע, מכוון לנקודת דרך שרואים ומשחרר — דרך אותה פונקציית חבטה
    bot(g) {
      const S = g.s;
      if (S.phase !== 'aim' || !S.rest) { S.botWait = 0; return; }
      if (++S.botWait < 30) return;
      S.botWait = 0;
      const a = botAim(g);
      S.kAng = a.ang; S.kPow = a.pow;
      shoot(g, a.ang, a.pow);
    },

    draw(g, ctx) {
      const S = g.s, h = holeDef(S), t = g.demo ? performance.now() / 1000 : g.time;
      drawGarden(g, ctx, t);
      drawHole(g, ctx, h, t, { flag: PCOL[S.cur] });
      drawMovers(g, ctx, h, t);
      const b = S.ball;
      // שובל
      S.trail.forEach((p, i) => { ctx.globalAlpha = i / S.trail.length * 0.35; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], BR * (0.4 + i / S.trail.length * 0.5), 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;
      let scale = 1;
      if (S.phase === 'sink') { const k = Math.min(1, (g.time - S.sinkT) / 0.35); scale = 1 - k; b.x += (h.cup[0] - b.x) * 0.3; b.y += (h.cup[1] - b.y) * 0.3; }
      if (S.phase === 'splash') scale = Math.max(0, 1 - (g.time - S.splashT) * 3);
      if (S.phase !== 'done' && S.phase !== 'card') drawGolfBall(ctx, b.x, b.y, PCOL[S.cur], scale);
      if (S.phase === 'aim' && S.rest && !g.demo) {
        if (S.drag) {
          const dx = S.drag.sx - S.drag.x, dy = S.drag.sy - S.drag.y, len = Math.hypot(dx, dy);
          if (len > 8) drawAim(g, ctx, b, Math.atan2(dy, dx), Math.min(1, len / PULL), { x: b.x - dx, y: b.y - dy });
        } else if (S.kUsed || !g.touch) {
          ctx.globalAlpha = S.kUsed ? 1 : 0.45; drawAim(g, ctx, b, S.kAng, S.kPow, null); ctx.globalAlpha = 1;
        }
        // טבעת מסביב לכדור
        ctx.strokeStyle = PCOL[S.cur]; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 + Math.sin(t * 6) * 0.3;
        ctx.beginPath(); ctx.arc(b.x, b.y, BR + 7, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      }
      // פס מידע
      ctx.fillStyle = 'rgba(10,30,15,.6)'; g.rr(ctx, 8, 8, 250, 34, 12); ctx.fill();
      ctx.fillStyle = PCOL[S.cur]; ctx.beginPath(); ctx.arc(28, 25, 8, 0, Math.PI * 2); ctx.fill();
      g.text(ctx, g.t('hole') + ' ' + (S.hole + 1) + ' · ' + g.t('par') + ' ' + h.par + ' · ' + g.t('strokes') + ' ' + S.strokes, 146, 26, { size: 15, weight: 800, color: '#fff', maxW: 210 });
      if (S.phase === 'card') drawCard(g, ctx, S, nPlayers(g));
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / W, h / H);
      drawGarden(k, ctx, 0);
      const hole = HOLES[8];
      drawHole(k, ctx, hole, 1.3, { flag: '#ff5a5a' });
      drawMovers(k, ctx, hole, 0.7);
      const pts = [[160, 140], [170, 300], [200, 470], [320, 520], [470, 540], [610, 500], [640, 330], [640, 170]];
      ctx.setLineDash([3, 10]); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); pts.slice(0, 7).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); ctx.setLineDash([]);
      drawGolfBall(ctx, 640, 210, '#ff5a5a', 1.7);
      drawGolfBall(ctx, 330, 520, '#4fa3ff', 1.5);
      drawGolfBall(ctx, 150, 200, '#ffd23f', 1.5);
      // מחבט
      ctx.save(); ctx.translate(735, 470); ctx.rotate(-0.5);
      ctx.fillStyle = '#d0d4dc'; ctx.fillRect(-4, -150, 8, 170); ctx.fillStyle = '#333'; ctx.fillRect(-6, -160, 12, 50);
      ctx.fillStyle = '#9aa3b2'; k.rr(ctx, -40, 14, 50, 18, 6); ctx.fill();
      ctx.restore();
      ctx.restore();
    },
  });
})();
