// ============================================================
//  הדרקון הקטן — משחק 2D של URotation (המנוע: g2d/kit.js)
//  פאזל פלטפורמות על משבצות: דרקון תינוק יורק כדורי אש קטנים שממיסים קרח.
//  חברים קפואים בתוך קוביות קרח — ממיסים את הקוביה ומשחררים אותם.
//  קרח רגיל נשאר במקום, קוביות קרח נופלות ואפשר לדחוף אותן, קרח עבה צריך שתי יריות.
//  הדרקון עולה מדרגה אחת, לא קופץ. 25 שלבים, כוכבים לפי מספר היריות. Z = ביטול, R = מההתחלה.
// ============================================================
(function () {
  const COLS = 16, ROWS = 12, T = 50, W = COLS * T, H = ROWS * T, TAU = Math.PI * 2;
  // # אבן · I קרח קבוע · T קרח עבה · C קוביית קרח (נופלת, נדחפת) · F חבר קפוא · D הדרקון
  const LV = [
    { par: 1, sol: 'F', m: ['................', '................', '................', '................', '................', '................', '................', '................', '................', '..D.........F...', '################', '################'] },
    { par: 2, sol: 'FF', m: ['................', '................', '................', '................', '................', '................', '................', '................', '.......I........', '..D....I....F...', '################', '################'] },
    { par: 1, sol: 'RRRRRRRF', m: ['................', '................', '................', '................', '................', '.............F..', '.........#######', '........########', '.......#########', '..D...##########', '################', '################'] },
    { par: 2, sol: 'RRRRRUU', m: ['................', '................', '................', '................', '####....F#######', '######..I#######', '................', '................', '................', '...D............', '################', '################'] },
    { par: 3, sol: 'FFF', m: ['................', '................', '................', '................', '................', '................', '................', '................', '......T.........', '..D...T......F..', '################', '################'] },
    { par: 1, sol: 'RRRRRRRRF', m: ['................', '................', '................', '................', '................', '................', '................', '...........F....', '..........######', '..D..C....######', '################', '################'] },
    { par: 1, sol: 'RRRRRRRRRRRRF', m: ['................', '................', '................', '................', '...............F', '..............##', '.............###', '............####', '..D.C......#####', '#######.########', '#######.########', '################'] },
    { par: 2, sol: 'RRRRFF', m: ['................', '................', '................', '................', '................', '................', '........F.......', '........I.......', '......#.#.......', '..D..##.#.......', '################', '################'] },
    { par: 2, sol: 'RRRFRRRRRRF', m: ['................', '................', '................', '................', '................', '................', '................', '.............F..', '......I....#####', '..D...I...I#####', '################', '################'] },
    { par: 1, sol: 'RRRRF', m: ['................', '................', '................', '................', '................', '................', '................', '.........F......', '......#..I......', '..D..##.....#...', '#########.######', '#########.######'] },
    { par: 2, sol: 'RRLULRRRRRRRRF', m: ['................', '################', '####C###########', '####I###########', '................', '................', '................', '...........F....', '..........######', '..D.......######', '################', '################'] },
    { par: 3, sol: 'RRRRRRRRFLLLLLLLUU', m: ['................', '................', '................', '................', '................', '................', '....F...........', '....I......F....', '..........###...', '..D......####...', '################', '################'] },
    { par: 3, sol: 'RRRRRRRLUULRRRF', m: ['................', '................', '................', '................', '................', '................', '................', '.........C..F...', '.........T######', '..D#......######', '################', '################'] },
    { par: 2, sol: 'RRRRRRRRFLLLRF', m: ['................', '................', '................', '................', '................', '................', '................', '............F...', '..........######', '..D..F....######', '################', '################'] },
    { par: 2, sol: 'RRLULRRRRRRRRRRRF', m: ['################', '####C###########', '####I###########', '................', '................', '...............F', '.............###', '............####', '..D........#####', '#########.######', '#########.######', '################'] },
    { par: 2, sol: 'RRRRRRRRLULRRRF', m: ['................', '................', '................', '................', '................', '..........C.....', '..........I..F..', '...........#####', '...........#####', '..D..C....######', '################', '################'] },
    { par: 2, sol: 'RRFRRRRRRRRRF', m: ['................', '................', '................', '................', '................', '.......C.......F', '.......I.....###', '....#.......####', '..D##......#####', '#######.########', '#######.########', '################'] },
    { par: 2, sol: 'RRRFRRRRRRRF', m: ['................', '................', '................', '................', '................', '........C.......', '........C.......', '........I.......', '..D..#.....#.F..', '########.#######', '########.#######', '################'] },
    { par: 3, sol: 'RFFRRRRRRRF', m: ['................', '................', '................', '................', '................', '................', '................', '............F...', '....T.....######', '..D.T.C...######', '################', '################'] },
    { par: 1, sol: 'RRRRRF', m: ['................', '................', '................', '................', '................', '.........F......', '.......#.I......', '......##........', '..DC..##........', '#########.######', '#########.######', '#########.######'] },
    { par: 3, sol: 'RRRRRRRRRRLFUU', m: ['################', '###########C####', '###########F####', '###########I####', '................', '......F.........', '.....#I.........', '....##..........', '.D.###..........', '######.#########', '######.#########', '######.#########'] },
    { par: 5, sol: 'RRRRRFFFFLLLRF', m: ['................', '................', '................', '................', '................', '................', '................', '........F....T.F', '.......###...###', '..D.F..###...###', '################', '################'] },
    { par: 3, sol: 'RRRRRRRRLUULRRRF', m: ['................', '################', '##########C#####', '##########T#####', '................', '................', '................', '............F...', '...........#####', '..D........#####', '################', '################'] },
    { par: 5, sol: 'RRRRRRRRRLLRFUUUU', m: ['................', '................', '................', '................', '................', '..........F.....', '..........T.....', '..........F.....', '..........C.....', '..D.......F.....', '################', '################'] },
    { par: 7, sol: 'RRRLULRRRRRRLFRRFRRRLFRFFF', m: ['####F###########', '####C###########', '####I###########', '................', '................', '................', '..........F.....', '..........I..T..', '.D.......##..T.F', '#######.########', '#######.########', '################'] },
  ];
  const NL = LV.length;
  const FRIENDS = ['penguin', 'bunny', 'fox', 'owl', 'seal'];

  // ---------- לוגיקה (משותפת למשחק, לבוט ולבדיקות) ----------
  function parse(n) {
    const m = LV[n - 1].m, grid = [], objs = [];
    let d = null, id = 0, fk = 0;
    for (let y = 0; y < ROWS; y++) {
      let row = '';
      for (let x = 0; x < COLS; x++) {
        const c = m[y][x] || '.';
        if (c === 'D') { d = { x, y, f: 1 }; row += '.'; }
        else if (c === 'C' || c === 'F') { objs.push({ id: id++, t: c, x, y, k: c === 'F' ? fk++ % FRIENDS.length : 0 }); row += '.'; }
        else row += c;
      }
      grid.push(row.split(''));
    }
    const L = { grid, objs, d, fires: 0, moves: 0, freed: 0, total: objs.filter(o => o.t === 'F').length, lost: false, fell: false };
    gravity(L);
    return L;
  }
  const clone = L => ({ grid: L.grid.map(r => r.slice()), objs: L.objs.map(o => Object.assign({}, o)), d: Object.assign({}, L.d), fires: L.fires, moves: L.moves, freed: L.freed, total: L.total, lost: L.lost, fell: L.fell });
  const objAt = (L, x, y) => L.objs.find(o => o.x === x && o.y === y);
  function solid(L, x, y) {
    if (x < 0 || x >= COLS || y < 0) return true;
    if (y >= ROWS) return false;
    if (L.grid[y][x] !== '.') return true;
    if (objAt(L, x, y)) return true;
    return L.d.x === x && L.d.y === y;
  }
  // כוח המשיכה: כל מה שאין מתחתיו כלום יורד משבצת, שוב ושוב עד שהכול יציב
  function gravity(L, falls) {
    for (let guard = 0; guard < 40; guard++) {
      let moved = false;
      const order = L.objs.slice().sort((a, b) => b.y - a.y);
      for (const o of order) {
        if (o.y >= ROWS) continue;
        if (!solid(L, o.x, o.y + 1)) { o.y++; moved = true; if (falls) falls.add(o.id); }
      }
      if (L.d.y < ROWS && !solid(L, L.d.x, L.d.y + 1)) { L.d.y++; moved = true; }
      const out = L.objs.filter(o => o.y >= ROWS);
      if (out.length) { if (out.some(o => o.t === 'F')) L.lost = true; L.objs = L.objs.filter(o => o.y < ROWS); }
      if (L.d.y >= ROWS) L.fell = true;
      if (!moved || L.fell) break;
    }
  }
  // צעד ימינה/שמאלה: פנייה, הליכה, דחיפת קוביה או טיפוס של מדרגה אחת
  function walk(L, dir) {
    const d = L.d;
    if (d.f !== dir) { d.f = dir; return 'turn'; }
    const nx = d.x + dir;
    if (nx < 0 || nx >= COLS) return 'bump';
    if (!solid(L, nx, d.y)) { d.x = nx; L.moves++; gravity(L); return 'walk'; }
    const o = objAt(L, nx, d.y);
    if (o && nx + dir >= 0 && nx + dir < COLS && !solid(L, nx + dir, d.y)) { o.x += dir; d.x = nx; L.moves++; gravity(L); return 'push'; }
    if (!solid(L, d.x, d.y - 1) && !solid(L, nx, d.y - 1)) { d.x = nx; d.y--; L.moves++; gravity(L); return 'climb'; }
    return 'bump';
  }
  // לאן יגיע כדור האש (dx,dy): המשבצת הראשונה שאינה ריקה
  function fireTarget(L, dx, dy) {
    let x = L.d.x + dx, y = L.d.y + dy;
    while (x >= 0 && x < COLS && y >= 0 && y < ROWS) {
      if (solid(L, x, y)) return { x, y };
      x += dx; y += dy;
    }
    return { x, y, out: true };
  }
  function applyFire(L, tg) {
    L.fires++;
    if (tg.out) return 'miss';
    const c = L.grid[tg.y][tg.x];
    if (c === 'I') { L.grid[tg.y][tg.x] = '.'; gravity(L); return 'melt'; }
    if (c === 'T') { L.grid[tg.y][tg.x] = 't'; return 'crack'; }
    if (c === 't') { L.grid[tg.y][tg.x] = '.'; gravity(L); return 'melt'; }
    const o = objAt(L, tg.x, tg.y);
    if (o) { L.objs = L.objs.filter(q => q !== o); if (o.t === 'F') { L.freed++; gravity(L); return 'free'; } gravity(L); return 'melt'; }
    return 'stone';
  }
  const ACT = { L: L => walk(L, -1), R: L => walk(L, 1), F: L => applyFire(L, fireTarget(L, L.d.f, 0)), U: L => applyFire(L, fireTarget(L, 0, -1)) };
  const key = L => L.d.x + ',' + L.d.y + ',' + L.d.f + '|' + L.grid.map(r => r.join('')).join('') + '|' + L.objs.map(o => o.t + o.x + ',' + o.y).sort().join(';');
  const won = L => L.freed === L.total && !L.lost && !L.fell;
  // פתרון בחיפוש לרוחב (לבוט ולבדיקת השלבים). costFire: כמה "עולה" ירייה
  function solve(L0, limit, minFire) {
    limit = limit || 120000;
    const start = clone(L0);
    const seen = new Map(); seen.set(key(start), 0);
    let dq = [{ L: start, p: '' }], dq2 = [];
    let n = 0;
    while (dq.length || dq2.length) {
      if (!dq.length) { dq = dq2; dq2 = []; }
      const cur = dq.shift();
      if (won(cur.L)) return cur.p;
      if (++n > limit) return null;
      for (const a of 'LRFU') {
        const L = clone(cur.L);
        const r = ACT[a](L);
        if (L.lost || L.fell || r === 'bump' || r === 'miss' || r === 'stone') continue;
        const k = key(L);
        if (seen.has(k)) continue;
        seen.set(k, 1);
        const node = { L, p: cur.p + a };
        if (minFire && (a === 'F' || a === 'U')) dq2.push(node); else dq.push(node);
      }
    }
    return null;
  }

  // ---------- ציור ----------
  function drawStone(ctx, x, y, snowTop) {
    const px = x * T, py = y * T;
    const gr = ctx.createLinearGradient(px, py, px, py + T);
    gr.addColorStop(0, '#6a7a96'); gr.addColorStop(1, '#46526a');
    ctx.fillStyle = gr; ctx.fillRect(px, py, T, T);
    ctx.strokeStyle = 'rgba(20,28,44,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py + T * 0.5); ctx.lineTo(px + T, py + T * 0.5);
    const o = (x + y) % 2 ? T * 0.3 : T * 0.7;
    ctx.moveTo(px + o, py); ctx.lineTo(px + o, py + T * 0.5); ctx.moveTo(px + T - o, py + T * 0.5); ctx.lineTo(px + T - o, py + T); ctx.stroke();
    if (snowTop) {
      ctx.fillStyle = '#f4fbff';
      ctx.beginPath(); ctx.moveTo(px, py + 8);
      for (let i = 0; i <= 5; i++) ctx.lineTo(px + i * T / 5, py + 7 + ((i * 7 + x * 3) % 5));
      ctx.lineTo(px + T, py - 1); ctx.lineTo(px, py - 1); ctx.closePath(); ctx.fill();
    }
  }
  function iceBox(ctx, px, py, kind, t) {
    const s = 3;
    const gr = ctx.createLinearGradient(px, py, px + T, py + T);
    if (kind === 'T' || kind === 't') { gr.addColorStop(0, 'rgba(120,170,255,.95)'); gr.addColorStop(1, 'rgba(50,90,200,.95)'); }
    else if (kind === 'C') { gr.addColorStop(0, 'rgba(210,248,255,.92)'); gr.addColorStop(1, 'rgba(110,200,240,.92)'); }
    else { gr.addColorStop(0, 'rgba(180,236,255,.9)'); gr.addColorStop(1, 'rgba(90,180,230,.9)'); }
    ctx.fillStyle = gr; GK.U.rr(ctx, px + s, py + s, T - s * 2, T - s * 2, kind === 'C' || kind === 'F' ? 10 : 5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.moveTo(px + 9, py + 10); ctx.lineTo(px + 22, py + 10); ctx.lineTo(px + 9, py + 24); ctx.closePath(); ctx.fill();
    if (kind === 'C') { ctx.fillStyle = 'rgba(255,255,255,.7)'; for (const [a, b] of [[34, 34], [38, 16], [16, 38]]) { ctx.beginPath(); ctx.arc(px + a, py + b, 2, 0, TAU); ctx.fill(); } }
    if (kind === 't') { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + 25, py + 6); ctx.lineTo(px + 20, py + 20); ctx.lineTo(px + 30, py + 28); ctx.lineTo(px + 24, py + 44); ctx.moveTo(px + 20, py + 20); ctx.lineTo(px + 8, py + 26); ctx.stroke(); }
    if (kind === 'T') { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; GK.U.rr(ctx, px + 9, py + 9, T - 18, T - 18, 4); ctx.stroke(); }
  }
  function drawCritter(ctx, cx, cy, k, t, happy) {
    const kind = FRIENDS[k];
    ctx.save(); ctx.translate(cx, cy);
    const eye = (ex, ey) => {
      if (happy) { ctx.strokeStyle = '#1a1a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ex, ey + 1, 2.6, Math.PI, 0); ctx.stroke(); }
      else { ctx.fillStyle = '#1a1a2a'; ctx.beginPath(); ctx.arc(ex, ey, 2.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 0.8, ey - 0.8, 0.8, 0, TAU); ctx.fill(); }
    };
    if (kind === 'penguin') {
      ctx.fillStyle = '#2a3448'; ctx.beginPath(); ctx.ellipse(0, 3, 13, 15, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 6, 9, 11, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffb030'; ctx.beginPath(); ctx.moveTo(-3, -2); ctx.lineTo(3, -2); ctx.lineTo(0, 2); ctx.fill();
      eye(-4, -5); eye(4, -5);
    } else if (kind === 'bunny') {
      ctx.fillStyle = '#f2e6ee';
      ctx.beginPath(); ctx.ellipse(-5, -14, 3.5, 9, -0.2, 0, TAU); ctx.ellipse(5, -14, 3.5, 9, 0.2, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 2, 12, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffb0c8'; ctx.beginPath(); ctx.arc(0, 4, 2, 0, TAU); ctx.fill();
      eye(-4, -1); eye(4, -1);
    } else if (kind === 'fox') {
      ctx.fillStyle = '#ff8a3a';
      ctx.beginPath(); ctx.moveTo(-11, -6); ctx.lineTo(-8, -16); ctx.lineTo(-2, -8); ctx.fill(); ctx.beginPath(); ctx.moveTo(11, -6); ctx.lineTo(8, -16); ctx.lineTo(2, -8); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 1, 12, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 6, 7, 5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2a1a1a'; ctx.beginPath(); ctx.arc(0, 3, 1.8, 0, TAU); ctx.fill();
      eye(-4, -3); eye(4, -3);
    } else if (kind === 'owl') {
      ctx.fillStyle = '#a07850'; ctx.beginPath(); ctx.ellipse(0, 2, 12, 14, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(-8, -16); ctx.lineTo(-3, -10); ctx.fill(); ctx.beginPath(); ctx.moveTo(10, -8); ctx.lineTo(8, -16); ctx.lineTo(3, -10); ctx.fill();
      ctx.fillStyle = '#f4e4c8'; ctx.beginPath(); ctx.arc(-5, -3, 5, 0, TAU); ctx.arc(5, -3, 5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffb030'; ctx.beginPath(); ctx.moveTo(-2, 2); ctx.lineTo(2, 2); ctx.lineTo(0, 5); ctx.fill();
      eye(-5, -3); eye(5, -3);
    } else {
      ctx.fillStyle = '#c8d4e0'; ctx.beginPath(); ctx.ellipse(0, 3, 14, 12, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2a2a3a'; ctx.beginPath(); ctx.arc(0, 2, 2, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8a96a8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-3, 4); ctx.lineTo(-10, 3); ctx.moveTo(3, 4); ctx.lineTo(10, 3); ctx.stroke();
      eye(-5, -3); eye(5, -3);
    }
    ctx.fillStyle = 'rgba(255,120,150,.45)'; ctx.beginPath(); ctx.arc(-8, 3, 2.5, 0, TAU); ctx.arc(8, 3, 2.5, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawDragon(ctx, x, y, f, t, o) {
    ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
    const bob = o.walk ? Math.abs(Math.sin(t * 14)) * -3 : Math.sin(t * 3) * 1;
    ctx.translate(0, bob);
    // זנב
    ctx.fillStyle = '#e8743a'; ctx.beginPath(); ctx.moveTo(-10, 12); ctx.quadraticCurveTo(-24, 14, -24, 2); ctx.quadraticCurveTo(-20, 10, -8, 6); ctx.fill();
    ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(-24, 2); ctx.lineTo(-28, -3); ctx.lineTo(-21, -1); ctx.fill();
    // כנף
    const fl = Math.sin(t * (o.walk ? 18 : 5)) * 0.25;
    ctx.save(); ctx.translate(-4, -4); ctx.rotate(-0.4 + fl);
    ctx.fillStyle = '#ffb07a'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -14); ctx.lineTo(-10, -4); ctx.lineTo(-16, -2); ctx.closePath(); ctx.fill();
    ctx.restore();
    // רגליים
    ctx.fillStyle = '#d8622a'; ctx.beginPath(); ctx.ellipse(-6, 20, 6, 4, 0, 0, TAU); ctx.ellipse(8, 20, 6, 4, 0, 0, TAU); ctx.fill();
    // גוף
    const bg = ctx.createRadialGradient(-2, 0, 2, 0, 6, 18);
    bg.addColorStop(0, '#ffa060'); bg.addColorStop(1, '#e8743a');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 8, 14, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffe29a'; ctx.beginPath(); ctx.ellipse(4, 11, 8, 9, 0, 0, TAU); ctx.fill();
    // ראש
    ctx.fillStyle = '#f0803e'; ctx.beginPath(); ctx.ellipse(6, -9, 14, 12, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(16, -5, 8, 6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd24a';
    ctx.beginPath(); ctx.moveTo(-2, -18); ctx.lineTo(-4, -27); ctx.lineTo(3, -20); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -20); ctx.lineTo(7, -29); ctx.lineTo(11, -20); ctx.fill();
    ctx.fillStyle = '#7a2a10'; ctx.beginPath(); ctx.arc(20, -7, 1.3, 0, TAU); ctx.arc(17, -7, 1.3, 0, TAU); ctx.fill();
    if (o.fire > 0) { ctx.fillStyle = '#7a2a10'; ctx.beginPath(); ctx.ellipse(18, -1, 5, 3.5, 0, 0, TAU); ctx.fill(); }
    else { ctx.strokeStyle = '#7a2a10'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(15, -3, 4, 0.3, Math.PI - 0.6); ctx.stroke(); }
    const blink = (t * 60 % 220) < 7;
    if (blink) { ctx.strokeStyle = '#2a1408'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, -11); ctx.lineTo(12, -11); ctx.stroke(); }
    else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(8, -12, 5.5, 6.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2a1408'; ctx.beginPath(); ctx.arc(9.5 + (o.lookUp ? 0 : 0.5), -12 - (o.lookUp ? 2.5 : 0), 3.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(8.5, -14, 1.2, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,90,90,.35)'; ctx.beginPath(); ctx.arc(4, -4, 3, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawFireball(ctx, x, y, t) {
    const gr = ctx.createRadialGradient(x, y, 1, x, y, 16);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, '#ffe066'); gr.addColorStop(0.7, '#ff7a2a'); gr.addColorStop(1, 'rgba(255,60,20,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 16 + Math.sin(t * 40) * 2, 0, TAU); ctx.fill();
  }
  function drawBackdrop(ctx, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#2a2f6a'); gr.addColorStop(0.55, '#7a5aa8'); gr.addColorStop(1, '#f0a8b8');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // הרים מושלגים
    ctx.fillStyle = 'rgba(210,220,255,.35)';
    ctx.beginPath(); ctx.moveTo(0, 420); ctx.lineTo(120, 260); ctx.lineTo(230, 380); ctx.lineTo(360, 220); ctx.lineTo(500, 400); ctx.lineTo(620, 250); ctx.lineTo(800, 390); ctx.lineTo(800, H); ctx.lineTo(0, H); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for (const [x, y] of [[120, 260], [360, 220], [620, 250]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 26, y + 34); ctx.lineTo(x + 26, y + 34); ctx.fill(); }
    // פתיתי שלג
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 40; i++) { const x = (i * 97 + t * 12 * (1 + i % 3)) % W, y = (i * 53 + t * 25 * (1 + (i % 2))) % H; ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3), 0, TAU); ctx.fill(); }
  }

  // ---------- זרימת המשחק ----------
  function snap(S) {
    S.dv = { x: S.L.d.x, y: S.L.d.y };
    S.vis = {}; for (const o of S.L.objs) S.vis[o.id] = { x: o.x, y: o.y };
  }
  function newState(g) {
    const n = Math.min(NL, g.level || 1);
    const L = parse(n);
    const S = { t: 0, n, L, hist: [], dv: null, vis: {}, shot: null, busy: 0, done: 0, walkT: 0, fireT: 0, rep: 0, plan: null, freedFx: [], hold: 0, ptrDir: 0 };
    snap(S);
    return S;
  }
  function push(S) { S.hist.push(clone(S.L)); if (S.hist.length > 300) S.hist.shift(); }
  function undo(g) {
    const S = g.s;
    if (!S.hist.length || S.done) { g.sfx('error'); return; }
    S.L = S.hist.pop(); S.shot = null; S.q = null; snap(S); S.plan = null;
    g.sfx('whoosh');
  }
  function restart(g) {
    const S = g.s;
    if (S.done) return;
    push(S); S.L = parse(S.n); S.shot = null; snap(S); S.plan = null;
    g.sfx('whoosh'); g.msg(g.t('restarted'), 700);
  }
  const animating = S => {
    if (S.shot) return true;
    if (Math.abs(S.dv.x - S.L.d.x) > 0.01 || Math.abs(S.dv.y - S.L.d.y) > 0.01) return true;
    for (const o of S.L.objs) { const v = S.vis[o.id]; if (v && (Math.abs(v.x - o.x) > 0.01 || Math.abs(v.y - o.y) > 0.01)) return true; }
    return false;
  };
  function act(g, a) {
    const S = g.s;
    if (S.done || animating(S)) return false;
    if (a === 'L' || a === 'R') {
      const before = clone(S.L);
      const r = walk(S.L, a === 'L' ? -1 : 1);
      if (r === 'bump') { g.sfx('tick', { p: 0.6 }); return true; }
      S.hist.push(before); if (S.hist.length > 300) S.hist.shift();
      if (r === 'push') g.sfx('place', { p: 0.8 });
      else if (r === 'climb') g.sfx('jump', { p: 1.2 });
      else if (r === 'walk') g.sfx('move', { p: 0.9 });
      else g.sfx('click', { p: 0.8 });
      S.walkT = 12;
      afterMove(g);
      return true;
    }
    // ירייה: הכדור עף, וההשפעה קורית כשהוא מגיע
    const up = a === 'U';
    const tg = fireTarget(S.L, up ? 0 : S.L.d.f, up ? -1 : 0);
    push(S);
    S.shot = { x: S.L.d.x + (up ? 0 : S.L.d.f * 0.5), y: S.L.d.y - (up ? 0.5 : 0.1), dx: up ? 0 : S.L.d.f, dy: up ? -1 : 0, tg };
    S.fireT = 14; S.lookUp = up;
    g.sfx('shoot', { p: 1.3 }); g.noise({ filter: 'bandpass', f: 600, f2: 1800, dur: 0.18, vol: 0.12 });
    return true;
  }
  function shotLand(g) {
    const S = g.s, tg = S.shot.tg;
    S.shot = null;
    const victim = !tg.out && objAt(S.L, tg.x, tg.y);
    const r = applyFire(S.L, tg);
    const cx = tg.x * T + T / 2, cy = tg.y * T + T / 2;
    if (r === 'melt' || r === 'free') {
      g.sfx('splash'); g.sfx('break', { p: 1.3 });
      g.burst(cx, cy, { n: 18, color: ['#bff3ff', '#ffffff', '#7ad8ff'], speed: 3.2, life: 30, gravity: 0.15 });
      g.burst(cx, cy - 10, { n: 8, color: ['rgba(255,255,255,.6)'], speed: 1.2, life: 40, gravity: -0.04, size: 9 });
    } else if (r === 'crack') { g.sfx('break', { p: 0.8 }); g.burst(cx, cy, { n: 10, color: ['#bfd8ff', '#ffffff'], speed: 2.5, life: 22 }); g.shake(3); }
    else { g.burst(cx, cy, { n: 10, color: ['#ffb040', '#ff6a2a', '#ffe066'], speed: 2.5, life: 20 }); g.sfx('bounce', { p: 0.7 }); }
    if (r === 'free' && victim) {
      S.freedFx.push({ x: cx, y: cy, k: victim.k, t: 0 });
      g.sfx('power'); g.float(cx, cy - 30, g.t('freed'), { color: '#ffe066', size: 22 });
    }
    // מה שהתחיל ליפול ממשיך באנימציה (vis נשאר במקום הקודם)
    for (const o of S.L.objs) if (!S.vis[o.id]) S.vis[o.id] = { x: o.x, y: o.y };
    afterMove(g);
  }
  function afterMove(g) {
    const S = g.s, L = S.L;
    if (L.fell || L.lost) {
      g.sfx('error'); g.msg(g.t(L.fell ? 'oopsFall' : 'oopsLost'), 1300, '#ffb0b0');
      S.L = S.hist.pop() || parse(S.n); snap(S);
      return;
    }
    if (won(L) && !S.done) { S.done = 1; }
  }

  // ---------- בוט: פותר את השלב ומבצע את הפתרון צעד אחר צעד ----------
  function botPlay(g) {
    const S = g.s;
    if (S.done || animating(S)) return;
    if (S.t % 11) return;
    if (!S.plan || !S.plan.length) {
      const fresh = !S.L.fires && !S.L.moves && S.L.d.f === 1;
      const p = fresh && !S.usedSol ? LV[S.n - 1].sol : solve(S.L, 60000);
      S.usedSol = true;
      S.plan = p ? p.split('') : ['L', 'R', 'F'][Math.floor(Math.random() * 3)].split('');
    }
    const a = S.plan.shift();
    act(g, a);
  }

  const TX = {
    he: { title: 'הדרקון הקטן', help: ['חצים / AD — הליכה (טיפוס של מדרגה אחת) · אפשר לדחוף קוביות קרח', 'רווח / X — כדור אש קדימה · חץ למעלה / W — כדור אש למעלה', 'שחרר את כל החברים הקפואים! קוביות נופלות כשאין מתחתן כלום', 'קרח עבה צריך שתי יריות · אל תמיס את המדרגות שאתה צריך', 'Z — ביטול צעד · R — מההתחלה · כוכבים לפי מספר היריות'], helpTouch: ['◀ ▶ — הליכה (טיפוס של מדרגה אחת) · אפשר לדחוף קוביות קרח', '🔥 — כדור אש קדימה · ⤒ — כדור אש למעלה · ↶ — ביטול', 'אפשר גם להקיש על משבצת ליד הדרקון, או על הדרקון כדי לירות', 'שחרר את כל החברים הקפואים! קרח עבה צריך שתי יריות'], fires: 'יריות', par: 'יעד', friends: 'חברים', freed: 'חופשי!', restarted: 'מתחילים מחדש', oopsFall: 'אופס! נפלת — חזרנו צעד אחורה', oopsLost: 'אופס! חבר נפל למטה — חזרנו צעד אחורה', doneText: 'שחררת את כולם ב-{n} יריות (יעד: {p})', hintKeys: 'Z ביטול · R מההתחלה' },
    en: { title: 'Dragon Melt', help: ['Arrows / AD — walk (climbs one step) · you can push ice cubes', 'Space / X — fireball forward · Up / W — fireball up', 'Free all the frozen friends! Cubes fall when nothing is under them', 'Thick ice needs two shots · don’t melt the steps you need', 'Z — undo · R — restart · stars for fewer shots'], helpTouch: ['◀ ▶ — walk (climbs one step) · you can push ice cubes', '🔥 — fireball forward · ⤒ — fireball up · ↶ — undo', 'You can also tap a tile next to the dragon, or the dragon to shoot', 'Free all the frozen friends! Thick ice needs two shots'], fires: 'Shots', par: 'Goal', friends: 'Friends', freed: 'Free!', restarted: 'Starting over', oopsFall: 'Oops! You fell — one step back', oopsLost: 'Oops! A friend fell away — one step back', doneText: 'You freed everyone in {n} shots (goal: {p})', hintKeys: 'Z undo · R restart' },
    ar: { title: 'التنين الصغير', help: ['الأسهم / AD — مشي (يصعد درجة واحدة) · يمكنك دفع مكعبات الجليد', 'المسافة / X — كرة نار للأمام · السهم للأعلى / W — كرة نار للأعلى', 'حرّر كل الأصدقاء المتجمدين! المكعبات تسقط إذا لم يكن تحتها شيء', 'الجليد السميك يحتاج طلقتين · لا تُذب الدرجات التي تحتاجها', 'Z — تراجع · R — من البداية · النجوم حسب عدد الطلقات'], helpTouch: ['◀ ▶ — مشي (يصعد درجة واحدة) · يمكنك دفع مكعبات الجليد', '🔥 — كرة نار للأمام · ⤒ — للأعلى · ↶ — تراجع', 'يمكنك أيضاً لمس مربع بجانب التنين، أو التنين نفسه للإطلاق', 'حرّر كل الأصدقاء المتجمدين! الجليد السميك يحتاج طلقتين'], fires: 'الطلقات', par: 'الهدف', friends: 'الأصدقاء', freed: 'تحرّر!', restarted: 'نبدأ من جديد', oopsFall: 'أوه! سقطت — رجعنا خطوة', oopsLost: 'أوه! سقط صديق — رجعنا خطوة', doneText: 'حرّرت الجميع في {n} طلقة (الهدف: {p})', hintKeys: 'Z تراجع · R من البداية' },
    es: { title: 'Dragón Derretidor', help: ['Flechas / AD: camina (sube un escalón) · puedes empujar cubos de hielo', 'Espacio / X: bola de fuego adelante · Arriba / W: hacia arriba', '¡Libera a todos los amigos congelados! Los cubos caen si no hay nada debajo', 'El hielo grueso necesita dos disparos · no derritas los escalones que necesitas', 'Z: deshacer · R: reiniciar · estrellas por usar pocos disparos'], helpTouch: ['◀ ▶: camina (sube un escalón) · puedes empujar cubos de hielo', '🔥: bola de fuego adelante · ⤒: hacia arriba · ↶: deshacer', 'También puedes tocar una casilla junto al dragón, o al dragón para disparar', '¡Libera a todos los amigos! El hielo grueso necesita dos disparos'], fires: 'Disparos', par: 'Meta', friends: 'Amigos', freed: '¡Libre!', restarted: 'Empezamos de nuevo', oopsFall: '¡Uy! Te caíste: un paso atrás', oopsLost: '¡Uy! Un amigo se cayó: un paso atrás', doneText: 'Liberaste a todos con {n} disparos (meta: {p})', hintKeys: 'Z deshacer · R reiniciar' },
    fr: { title: 'Petit Dragon Fondant', help: ['Flèches / AD : marche (monte une marche) · tu peux pousser les cubes', 'Espace / X : boule de feu devant · Haut / W : vers le haut', 'Libère tous les amis gelés ! Les cubes tombent s’il n’y a rien dessous', 'La glace épaisse demande deux tirs · ne fais pas fondre tes marches', 'Z : annuler · R : recommencer · étoiles pour peu de tirs'], helpTouch: ['◀ ▶ : marche (monte une marche) · tu peux pousser les cubes', '🔥 : boule de feu devant · ⤒ : vers le haut · ↶ : annuler', 'Tu peux aussi toucher une case près du dragon, ou le dragon pour tirer', 'Libère tous les amis gelés ! La glace épaisse demande deux tirs'], fires: 'Tirs', par: 'Objectif', friends: 'Amis', freed: 'Libre !', restarted: 'On recommence', oopsFall: 'Oups ! Tu es tombé : un pas en arrière', oopsLost: 'Oups ! Un ami est tombé : un pas en arrière', doneText: 'Tous libérés en {n} tirs (objectif : {p})', hintKeys: 'Z annuler · R recommencer' },
    pt: { title: 'Dragãozinho do Gelo', help: ['Setas / AD: andar (sobe um degrau) · dá para empurrar cubos de gelo', 'Espaço / X: bola de fogo para frente · Cima / W: para cima', 'Liberte todos os amigos congelados! Cubos caem se não houver nada embaixo', 'Gelo grosso precisa de dois tiros · não derreta os degraus que você precisa', 'Z: desfazer · R: recomeçar · estrelas por usar poucos tiros'], helpTouch: ['◀ ▶: andar (sobe um degrau) · dá para empurrar cubos de gelo', '🔥: bola de fogo para frente · ⤒: para cima · ↶: desfazer', 'Também dá para tocar numa casa ao lado do dragão, ou no dragão para atirar', 'Liberte todos os amigos! Gelo grosso precisa de dois tiros'], fires: 'Tiros', par: 'Meta', friends: 'Amigos', freed: 'Livre!', restarted: 'Começando de novo', oopsFall: 'Ops! Você caiu: um passo atrás', oopsLost: 'Ops! Um amigo caiu: um passo atrás', doneText: 'Você libertou todos com {n} tiros (meta: {p})', hintKeys: 'Z desfazer · R recomeçar' },
    ru: { title: 'Дракончик и лёд', help: ['Стрелки / AD — ходьба (забирается на ступеньку) · кубы льда можно толкать', 'Пробел / X — огненный шар вперёд · Вверх / W — вверх', 'Освободи всех замёрзших друзей! Кубы падают, если под ними пусто', 'Толстому льду нужно два выстрела · не растопи нужные ступеньки', 'Z — отменить · R — заново · звёзды за меньше выстрелов'], helpTouch: ['◀ ▶ — ходьба (на одну ступеньку) · кубы льда можно толкать', '🔥 — шар вперёд · ⤒ — вверх · ↶ — отменить', 'Можно нажать на клетку рядом с драконом или на самого дракона', 'Освободи всех друзей! Толстому льду нужно два выстрела'], fires: 'Выстрелы', par: 'Цель', friends: 'Друзья', freed: 'Свободен!', restarted: 'Начинаем заново', oopsFall: 'Ой! Ты упал — шаг назад', oopsLost: 'Ой! Друг упал вниз — шаг назад', doneText: 'Все свободны за {n} выстрелов (цель: {p})', hintKeys: 'Z отменить · R заново' },
    de: { title: 'Drachenschmelze', help: ['Pfeile / AD — laufen (eine Stufe hoch) · Eiswürfel kann man schieben', 'Leertaste / X — Feuerball nach vorn · Hoch / W — nach oben', 'Befreie alle eingefrorenen Freunde! Würfel fallen, wenn nichts darunter ist', 'Dickes Eis braucht zwei Schüsse · schmilz nicht die Stufen, die du brauchst', 'Z — rückgängig · R — neu starten · Sterne für wenige Schüsse'], helpTouch: ['◀ ▶ — laufen (eine Stufe hoch) · Eiswürfel kann man schieben', '🔥 — Feuerball nach vorn · ⤒ — nach oben · ↶ — rückgängig', 'Du kannst auch ein Feld neben dem Drachen tippen oder den Drachen zum Schießen', 'Befreie alle Freunde! Dickes Eis braucht zwei Schüsse'], fires: 'Schüsse', par: 'Ziel', friends: 'Freunde', freed: 'Frei!', restarted: 'Neuer Versuch', oopsFall: 'Hoppla! Runtergefallen — ein Schritt zurück', oopsLost: 'Hoppla! Ein Freund ist gefallen — ein Schritt zurück', doneText: 'Alle befreit mit {n} Schüssen (Ziel: {p})', hintKeys: 'Z rückgängig · R neu' },
  };

  GK.register('dragon-melt', {
    w: W, h: H, bg: '#2a2f6a', accent: '#ff9a4a',
    levels: NL,
    touch: [['ArrowLeft', '◀'], ['ArrowRight', '▶'], null, ['ArrowUp', '⤒'], ['Space', '🔥'], null, ['KeyZ', '↶']],
    text: TX,

    init(g) { g.s = newState(g); if (!g.demo) g.after(0.1, () => g.msg(g.t('level') + ' ' + g.s.n, 1000, '#ffd8a0')); },
    idle(g) { if (g.s) g.s.t++; },
    onKey(g, e) {
      const S = g.s;
      if (!S || e.repeat) return;
      const c = e.code;
      if (c === 'KeyZ' || c === 'Backspace' || c === 'KeyU') undo(g);
      else if (c === 'KeyR') restart(g);
    },

    step(g) {
      const S = g.s;
      S.t++;
      // אנימציות: הדרקון והקוביות זזים בעדינות אל המקום הלוגי
      const sp = 0.2;
      const toward = (v, tx, ty, fall) => {
        const dx = tx - v.x, dy = ty - v.y;
        const s2 = dy > 0 && fall ? 0.26 : sp;
        v.x += Math.abs(dx) < s2 ? dx : Math.sign(dx) * s2;
        v.y += Math.abs(dy) < s2 ? dy : Math.sign(dy) * s2;
        if (dy > 0 && Math.abs(dy) < s2 + 0.001) return true;
        return false;
      };
      if (toward(S.dv, S.L.d.x, S.L.d.y, true)) g.sfx('place', { p: 1.1 });
      for (const o of S.L.objs) { const v = S.vis[o.id] || (S.vis[o.id] = { x: o.x, y: o.y }); if (toward(v, o.x, o.y, true)) { g.sfx('place', { p: 0.7 }); g.burst(o.x * T + T / 2, o.y * T + T, { n: 5, color: '#e8f8ff', speed: 1.5, life: 14, dir: -Math.PI / 2, spread: 2.4 }); } }
      if (S.walkT > 0) S.walkT--;
      if (S.fireT > 0) S.fireT--;
      // כדור האש בתעופה
      if (S.shot) {
        const sh = S.shot;
        sh.x += sh.dx * 0.45; sh.y += sh.dy * 0.45;
        if (S.t % 2 === 0) g.burst(sh.x * T + T / 2, sh.y * T + T / 2, { n: 2, color: ['#ffe066', '#ff7a2a'], speed: 1, life: 14, gravity: -0.03, size: 5 });
        const tx = sh.tg.x, ty = sh.tg.y;
        const arrived = sh.dx ? (sh.dx > 0 ? sh.x >= tx - 0.5 : sh.x <= tx + 0.5) : sh.y <= ty + 0.5;
        if (arrived || sh.x < -1 || sh.x > COLS || sh.y < -1) shotLand(g);
      }
      // חברים משוחררים קופצים ומתרחקים
      for (const f of S.freedFx) f.t++;
      S.freedFx = S.freedFx.filter(f => f.t < 120);
      // קלט (עם חזרה כשמחזיקים)
      const hitL = g.hit('ArrowLeft') || g.hit('KeyA'), hitR = g.hit('ArrowRight') || g.hit('KeyD');
      const want = hitL ? 'L' : hitR ? 'R' : (g.hit('Space') || g.hit('KeyX') || g.hit('Enter')) ? 'F' : (g.hit('ArrowUp') || g.hit('KeyW')) ? 'U' : null;
      if (want) S.q = want;
      if (!S.done && !animating(S)) {
        const holdL = g.key('ArrowLeft') || g.key('KeyA') || S.ptrDir < 0, holdR = g.key('ArrowRight') || g.key('KeyD') || S.ptrDir > 0;
        if (S.q) { act(g, S.q); S.q = null; S.rep = 14; }
        else if (holdL || holdR) { if (--S.rep <= 0) { act(g, holdL ? 'L' : 'R'); S.rep = 5; } }
      }
      // סוף השלב
      if (S.done && !animating(S)) {
        if (S.done === 1) { g.sfx('win'); g.burst(S.L.d.x * T + T / 2, S.L.d.y * T, { n: 40, color: ['#ffe066', '#ff9a4a', '#bff3ff', '#ffffff'], speed: 5, life: 45 }); }
        if (++S.done > 70) {
          const p = LV[S.n - 1].par, f = S.L.fires;
          const stars = f <= p ? 3 : f <= p + 2 ? 2 : 1;
          g.completeLevel(stars, { text: g.t('doneText', { n: f, p }) });
          return;
        }
      }
      g.hud([[g.t('level'), S.n], [g.t('friends'), S.L.freed + '/' + S.L.total], [g.t('fires'), S.L.fires], [g.t('par'), LV[S.n - 1].par]]);
    },

    bot: botPlay,

    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      if (type === 'up') { S.ptrDir = 0; return; }
      if (type !== 'down') return;
      const tx = Math.floor(p.x / T), ty = Math.floor(p.y / T), d = S.L.d;
      if (tx === d.x && ty === d.y) S.q = 'F';
      else if (tx === d.x && ty < d.y) S.q = 'U';
      else if (tx < d.x) { S.q = 'L'; S.ptrDir = -1; }
      else if (tx > d.x) { S.q = 'R'; S.ptrDir = 1; }
    },
    onPause(g) { if (g.s) g.s.ptrDir = 0; },

    draw(g, ctx) {
      const S = g.s, L = S.L, t = S.t / 60;
      drawBackdrop(ctx, t);
      // אבנים וקרח קבוע
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const c = L.grid[y][x];
        if (c === '#') drawStone(ctx, x, y, y === 0 || L.grid[y - 1][x] !== '#');
      }
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const c = L.grid[y][x];
        if (c === 'I' || c === 'T' || c === 't') iceBox(ctx, x * T, y * T, c, t);
      }
      // קוביות וחברים קפואים
      for (const o of L.objs) {
        const v = S.vis[o.id] || o, px = v.x * T, py = v.y * T;
        if (o.t === 'F') {
          ctx.save(); ctx.globalAlpha = 0.95; drawCritter(ctx, px + T / 2, py + T / 2 + 2, o.k, t, false); ctx.restore();
          ctx.globalAlpha = 0.75; iceBox(ctx, px, py, 'F', t); ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(px + T - 10, py + 10, 3 + Math.sin(t * 5 + o.id) * 1.2, 0, TAU); ctx.fill();
        } else iceBox(ctx, px, py, 'C', t);
      }
      // חברים שהשתחררו קופצים לשמחה
      for (const f of S.freedFx) {
        const k = f.t / 120, hop = Math.abs(Math.sin(f.t * 0.2)) * 22 * (1 - k);
        ctx.globalAlpha = Math.min(1, (1 - k) * 2);
        drawCritter(ctx, f.x + (f.t * 0.6) * (f.k % 2 ? 1 : -1), f.y - hop - k * 40, f.k, t, true);
        ctx.globalAlpha = 1;
      }
      // הדרקון
      drawDragon(ctx, S.dv.x * T + T / 2, S.dv.y * T + T / 2 - 4, L.d.f, t, { walk: S.walkT > 0, fire: S.fireT, lookUp: S.lookUp && S.fireT > 0 });
      if (S.shot) drawFireball(ctx, S.shot.x * T + T / 2, S.shot.y * T + T / 2, t);
      // רמז מקשים קטן
      if (!g.demo && !g.touch && S.t < 400) g.text(ctx, g.t('hintKeys'), W - 12, 16, { size: 13, align: 'right', color: 'rgba(255,255,255,.6)', weight: 600 });
      if (S.done) {
        const k = Math.min(1, S.done / 30);
        g.text(ctx, '🎉', S.L.d.x * T + T / 2, S.L.d.y * T - 30 - k * 20, { size: 30, alpha: k });
      }
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / W, w / W); ctx.translate(0, -(H - h * W / w) * 0.75);
      drawBackdrop(ctx, 0.5);
      const m = ['................', '................', '................', '................', '................', '...........F....', '..........C#....', '.....I...###....', '...D.I..####..F.', '#########...####', '################', '################'];
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (m[y][x] === '#') drawStone(ctx, x, y, y === 0 || m[y - 1][x] !== '#');
      iceBox(ctx, 5 * T, 7 * T, 'I', 0); iceBox(ctx, 5 * T, 8 * T, 'T', 0);
      iceBox(ctx, 10 * T, 6 * T, 'C', 0);
      for (const [x, y, kk] of [[11, 5, 0], [14, 8, 2]]) { drawCritter(ctx, x * T + T / 2, y * T + T / 2 + 2, kk, 0, false); ctx.globalAlpha = 0.75; iceBox(ctx, x * T, y * T, 'F', 0); ctx.globalAlpha = 1; }
      drawCritter(ctx, 8 * T, 6 * T + 10, 1, 0, true);
      drawCritter(ctx, 7 * T + 10, 8 * T - 4, 3, 0, true);
      ctx.save(); ctx.translate(3 * T + T / 2, 8 * T + T / 2 - 8); ctx.scale(1.7, 1.7);
      drawDragon(ctx, 0, 0, 1, 0.2, { fire: 1 });
      ctx.restore();
      drawFireball(ctx, 4 * T + 34, 8 * T + 6, 0.1);
      for (let i = 1; i < 5; i++) { ctx.globalAlpha = 0.5 - i * 0.1; drawFireball(ctx, 4 * T + 34 - i * 14, 8 * T + 6, 0.1 + i); }
      ctx.globalAlpha = 1;
      ctx.restore();
    },
  });
  GK.games['dragon-melt']._t = { LV, parse, solve, clone, ACT, won, key };
})();
