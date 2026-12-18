// ============================================================
//  מלך הפיורד — משחק 2D של URotation (המנוע: g2d/kit.js)
//  "טבלוט" / הנפטאפל (משחק לוח ויקינגי עתיק, נחלת הכלל) על לוח 9×9:
//  המגינים מלווים את המלך לאחת מ-4 הפינות (הנמלים), והפושטים מנסים לתפוס אותו (ליד הכס — מ-4 צדדים, רחוק — בין שניים).
//  כל הכלים זזים כמו צריח (כמה משבצות בקו ישר). כלי נתפס כשהוא "סנדוויץ'" בין שני אויבים.
//  נגד המחשב (בכל צד) או 2 שחקנים.
// ============================================================
(function () {
  'use strict';
  const N = 9, NSQ = 81, TAU = Math.PI * 2, WIN = 100000;
  const ATT = 1, DEF = 2, KING = 3;     // ערכי משבצת; "מי בתור" הוא ATT או DEF
  const THRONE = 40, CORNERS = [0, 8, 72, 80];
  const LIMIT = 200;                    // 200 מסעים בלי הכרעה — תיקו
  const isCorner = sq => sq === 0 || sq === 8 || sq === 72 || sq === 80;
  const DIRS = [-N, N, -1, 1];
  // המשבצת הבאה בכיוון d (או -1 מחוץ ללוח)
  const step = (sq, d) => { const t = sq + d; if (t < 0 || t >= NSQ) return -1; if ((d === 1 || d === -1) && ((t / N) | 0) !== ((sq / N) | 0)) return -1; return t; };
  const side = p => (p === ATT ? ATT : p ? DEF : 0);

  function newPos() {
    const b = new Int8Array(NSQ);
    const A = [3, 4, 5, 13, 27, 36, 45, 37, 35, 44, 53, 43, 75, 76, 77, 67];
    const D = [22, 31, 49, 58, 38, 39, 41, 42];
    for (const s of A) b[s] = ATT;
    for (const s of D) b[s] = DEF;
    b[THRONE] = KING;
    return { b, king: THRONE, turn: ATT, ply: 0, win: 0, hist: [] };
  }
  function genMoves(P) {
    const b = P.b, me = P.turn, out = [];
    for (let s = 0; s < NSQ; s++) {
      if (side(b[s]) !== me) continue;
      const king = b[s] === KING;
      for (const d of DIRS) {
        let t = step(s, d);
        while (t >= 0 && !b[t]) {
          if (king || (!isCorner(t) && t !== THRONE)) out.push(s * NSQ + t);
          t = step(t, d);
        }
      }
    }
    return out;
  }
  // האם המשבצת c "עוינת" לכלי שנתפס (עוזרת למי שזז, mover)
  function hostile(b, c, mover) {
    if (isCorner(c)) return true;
    if (c === THRONE && !b[THRONE]) return true;
    return side(b[c]) === mover;
  }
  function play(P, m) {
    const b = P.b, from = (m / NSQ) | 0, to = m % NSQ, p = b[from], me = P.turn, caps = [];
    b[from] = 0; b[to] = p;
    if (p === KING) P.king = to;
    for (const d of DIRS) {
      const a = step(to, d);
      if (a < 0) continue;
      const e = b[a];
      if (!e || side(e) === me || e === KING) continue;
      const c = step(a, d);
      if (c >= 0 && hostile(b, c, me)) { caps.push(a, e); b[a] = 0; }
    }
    let win = 0;
    if (p === KING && isCorner(to)) win = DEF;
    else if (me === ATT && kingCaught(P, to)) win = ATT;
    P.hist.push(caps, P.win);
    P.win = win;
    P.turn = 3 - me; P.ply++;
    return caps;
  }
  function undo(P, m) {
    const b = P.b, from = (m / NSQ) | 0, to = m % NSQ, p = b[to];
    P.turn = 3 - P.turn; P.ply--;
    P.win = P.hist.pop();
    const caps = P.hist.pop();
    for (let i = 0; i < caps.length; i += 2) b[caps[i]] = caps[i + 1];
    b[to] = 0; b[from] = p;
    if (p === KING) P.king = from;
  }
  // המלך על הכס או לידו: צריך להקיף אותו מ-4 צדדים (פושטים או הכס הריק). בשאר הלוח הוא נתפס כמו כל כלי — בין שני פושטים
  const nearThrone = k => k === THRONE || k === THRONE - 1 || k === THRONE + 1 || k === THRONE - N || k === THRONE + N;
  function kingCaught(P, to) {
    if (nearThrone(P.king)) return kingSurrounded(P);
    for (const d of DIRS) {
      if (step(P.king, d) !== to) continue;
      const o = step(P.king, -d);
      if (o >= 0 && (P.b[o] === ATT || isCorner(o) || (o === THRONE && !P.b[o]))) return true;
    }
    return false;
  }
  function kingSurrounded(P) {
    let n = 0;
    for (const d of DIRS) {
      const a = step(P.king, d);
      if (a < 0) return false;
      if (P.b[a] === ATT || (a === THRONE && !P.b[a])) n++;
    }
    return n === 4;
  }
  // לאן המלך מגיע: פינות במסע אחד, ומשבצות שמהן יש פינה במסע אחד
  function kingRoutes(P) {
    const b = P.b, k = P.king;
    const cornersFrom = s => {
      let n = 0;
      for (const d of DIRS) { let t = step(s, d); while (t >= 0 && (!b[t] || t === k)) { if (isCorner(t)) n++; t = step(t, d); } }
      return n;
    };
    const open1 = cornersFrom(k);
    let paths2 = 0, reach = 0;
    for (const d of DIRS) {
      let t = step(k, d);
      while (t >= 0 && !b[t]) { reach++; if (!isCorner(t) && cornersFrom(t)) paths2++; t = step(t, d); }
    }
    return { open1, paths2, reach };
  }
  // הערכת מצב מנקודת המבט של מי שתורו
  const GUARD = [10, 16, 64, 70, 1, 9, 7, 17, 63, 73, 71, 79];   // משבצות ליד הפינות שבהן פושט חוסם
  function evaluate(P) {
    const b = P.b;
    let nd = 0, na = 0, guard = 0;
    for (let s = 0; s < NSQ; s++) { if (b[s] === DEF) nd++; else if (b[s] === ATT) na++; }
    for (const s of GUARD) if (b[s] === ATT) guard++;
    const R = kingRoutes(P);
    let adj = 0;
    for (const d of DIRS) { const a = step(P.king, d); if (a >= 0 && b[a] === ATT) adj++; }
    const kr = (P.king / N) | 0, kc = P.king % N, edge = Math.min(kr, kc, 8 - kr, 8 - kc);
    let f = 34 * nd - 20 * na + 40 * R.open1 + 14 * R.paths2 + 2 * R.reach - 22 * adj - 9 * edge - 10 * guard;
    if (P.turn === ATT && R.open1 >= 2) f += 900;   // שני נתיבים פתוחים לפינה: אפשר לחסום רק אחד
    return P.turn === DEF ? f : -f;
  }
  // מסעים "חדים": אכילה, מלך שבורח לפינה, הקפת המלך — נמצאים בלי לשחק את כל המסעים
  function sharpMoves(P, all) {
    const b = P.b, me = P.turn, hot = new Uint8Array(NSQ);
    for (let a = 0; a < NSQ; a++) {
      const e = b[a];
      if (!e || side(e) === me || e === KING) continue;
      for (const d of DIRS) { const c = step(a, d), o = step(a, -d); if (c >= 0 && o >= 0 && !b[o] && hostile(b, c, me)) hot[o] = 1; }
    }
    if (me === ATT) {
      if (nearThrone(P.king)) {
        let n = 0, free = -1;
        for (const d of DIRS) { const a = step(P.king, d); if (a < 0) { n = -9; break; } if (b[a] === ATT || (a === THRONE && !b[a])) n++; else if (!b[a]) free = a; }
        if (n === 3 && free >= 0) hot[free] = 1;
      } else for (const d of DIRS) {
        const a = step(P.king, d), o = step(P.king, -d);
        if (a >= 0 && o >= 0 && !b[a] && (b[o] === ATT || isCorner(o) || (o === THRONE && !b[o]))) hot[a] = 1;
      }
    }
    const out = [];
    for (const m of all || genMoves(P)) {
      const from = (m / NSQ) | 0, to = m % NSQ;
      if (hot[to] || (b[from] === KING && isCorner(to))) out.push(m);
    }
    return out;
  }

  // ---------- חיפוש אלפא-בטא קטן עם "שקט" של מסע חד אחד בעלים ----------
  function overScore(P, ply) {
    if (P.win) return P.win === P.turn ? WIN - ply : -(WIN - ply);
    if (P.ply >= LIMIT) return 0;
    return null;
  }
  function leaf(P, ply, C) {
    let best = evaluate(P) + (C.noise ? (C.rnd() - 0.5) * C.noise : 0);
    let sh = sharpMoves(P);
    if (ply === 1 && C.sees) sh = sh.filter(x => C.sees(x));
    for (const m of sh) {
      play(P, m);
      const v = P.win ? WIN - ply - 1 : -evaluate(P);
      undo(P, m);
      if (v > best) best = v;
    }
    return best;
  }
  function negamax(P, d, a, b, ply, C) {
    C.nodes++;
    const o = overScore(P, ply);
    if (o !== null) return o;
    if (d <= 0 || C.nodes > C.max) return leaf(P, ply, C);
    let ms = genMoves(P);
    if (!ms.length) return -(WIN - ply);
    if (ply === 1 && C.sees) { const sh = new Set(sharpMoves(P, ms)); ms = ms.filter(x => !sh.has(x) || C.sees(x)); }
    ms = order(P, ms);
    let best = -1e9;
    for (const m of ms) {
      play(P, m);
      const v = -negamax(P, d - 1, -b, -a, ply + 1, C);
      undo(P, m);
      if (v > best) best = v;
      if (v > a) a = v;
      if (a >= b) break;
    }
    return best;
  }
  function order(P, ms) {
    const sh = new Set(sharpMoves(P, ms));
    return ms.filter(m => sh.has(m)).concat(ms.filter(m => !sh.has(m)));
  }

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא "בן אדם" (HumanBot.Human, הכישרון לפי HumanBot.Human.SKILLS): קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // זמן מחשבה: H.ponder(מספר המסעים החוקיים) — יותר אפשרויות = יותר זמן; אף פעם לא מיד.
  // מה הוא רואה: כל כלי שלו הוא "מגלה" אחרי זמן אקראי — בממוצע H.glance כפול view של הרמה, ויותר ככל שהוא רחוק
  // מהמקום שבו הוא מסתכל (המסע האחרון של השחקן והמסע האחרון שלו); הוא מזיז רק כלים שגילה עד שסיים לחשוב.
  // מסע חד של השחקן (אכילה, בריחה של המלך, הקפה) הוא מגלה ככה עם look של הרמה; חד שלא גילה — לא קיים בשבילו.
  // ככה הוא משאיר כלי בסכנה או פותח למלך דרך כמו אדם שלא שם לב, ולא במסעים אקראיים.
  // רמות (נבדקו מול "ילד" = Human(0.6) עם אסטרטגיה של בינוני, ראה tools/b2b/vk-sim.js): depth = כמה מסעים קדימה,
  // noise = עין לא מדויקת (כלי של מגן שווה בערך 34).
  const LEVELS = [
    { depth: 1, noise: 100, view: 1.4, look: 3, max: 5000 },
    { depth: 2, noise: 22, view: 0.6, look: 0.75, max: 25000 },
    { depth: 2, noise: 15, view: 0.45, look: 0.45, max: 40000 },
  ];
  const QUICK = { base: 0.2, max: 0.9 };
  const dist = (a, b) => Math.max(Math.abs(((a / N) | 0) - ((b / N) | 0)), Math.abs((a % N) - (b % N)));
  function hashU(a, b, c) {
    let x = Math.imul(a ^ Math.imul(b + 1, 0x9E3779B1) ^ Math.imul(c + 1, 0x85EBCA77), 0x27D4EB2F);
    x ^= x >>> 15; x = Math.imul(x, 0x2C1B3C6D); x ^= x >>> 13;
    return (x >>> 0) / 4294967296;
  }
  function fallbackHuman(skill) {
    const lerp = (a, b, t) => a + (b - a) * t;
    return { skill, glance: lerp(2.2, 0.6, skill), uniform: Math.random, exponential: m => -m * Math.log(Math.max(1e-6, 1 - Math.random())), ponder: n => Math.min(2.8, 0.7 + 0.3 * Math.log2((n || 1) + 1)) };
  }
  function newMind(skill, seed) { return { H: window.HumanBot ? new HumanBot.Human(skill, seed) : fallbackHuman(skill), own: -1 }; }
  function cpuThink(P, mind, last, L) {
    const H = mind.H, all = genMoves(P);
    const T = all.length > 1 ? H.ponder(all.length, { max: 3 }) : H.ponder(1, QUICK);
    if (all.length <= 1) return { move: all.length ? all[0] : -1, wait: T };
    const focus = [last, mind.own].filter(x => x >= 0);
    const far = sq => Math.max(1, focus.length ? Math.min(...focus.map(f => dist(sq, f))) : 2);
    // הכלים שגילה עד שסיים לחשוב (תמיד לפחות אחד). המלך תמיד מול העיניים שלו
    const pieces = [...new Set(all.map(m => (m / NSQ) | 0))];
    const looks = pieces.map(s => ({ s, t: P.b[s] === KING ? 0 : H.exponential(H.glance * L.view * far(s)) }));
    looks.sort((x, y) => x.t - y.t);
    const seenP = new Set(looks.filter((x, i) => i === 0 || x.t <= T).map(x => x.s));
    // מסע חד שלו (אכילה, בריחה, הקפה) הוא תמיד בודק — אבל רק של כלים שגילה
    const root = all.filter(m => seenP.has((m / NSQ) | 0));
    const seed = (H.uniform() * 4294967296) >>> 0;
    const C = { nodes: 0, max: L.max, noise: L.noise, rnd: () => H.uniform(), rm: -1 };
    C.sees = x => hashU(seed, C.rm, x) >= Math.exp(-T / (H.glance * L.look * Math.max(1, dist(x % NSQ, C.rm % NSQ))));
    let best = root[0], bv = -1e9;
    for (const m of order(P, root)) {
      C.rm = m;
      play(P, m);
      const v = -negamax(P, L.depth - 1, -1e9, -bv, 1, C);
      undo(P, m);
      if (v > bv) { bv = v; best = m; }
      if (bv >= WIN / 2) break;
    }
    mind.own = best % NSQ;
    return { move: best, wait: T };
  }

  // ---------- פריסה ----------
  const W = 800, H = 600, SQ = 60, BX = 26, BY = 30;
  const cx = sq => BX + (sq % N) * SQ + SQ / 2, cy = sq => BY + ((sq / N) | 0) * SQ + SQ / 2;
  const sqAt = (x, y) => { const c = Math.floor((x - BX) / SQ), r = Math.floor((y - BY) / SQ); return c < 0 || c >= N || r < 0 || r >= N ? -1 : r * N + c; };

  // ---------- ציור ----------
  function drawSea(ctx, w, h, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2a6f97'); gr.addColorStop(1, '#123b5c');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const y = (i * 47 + 20) % h, off = Math.sin(t + i) * 12;
      ctx.beginPath();
      for (let x = -20; x < w + 20; x += 40) ctx.quadraticCurveTo(x + 10 + off, y - 6, x + 20 + off, y), ctx.quadraticCurveTo(x + 30 + off, y + 6, x + 40 + off, y);
      ctx.stroke();
    }
  }
  function drawBoard(ctx, bx, by, sq, t) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    GK.U.rr(ctx, bx - 12, by - 12, sq * N + 24, sq * N + 24, 14);
    ctx.fillStyle = '#5a3418'; ctx.fill();
    ctx.restore();
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = bx + c * sq, y = by + r * sq;
      ctx.fillStyle = (r + c) % 2 ? '#c8955a' : '#d9a96c';
      ctx.fillRect(x, y, sq, sq);
      ctx.strokeStyle = 'rgba(90,50,20,.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y + sq * 0.33); ctx.lineTo(x + sq, y + sq * 0.33); ctx.moveTo(x, y + sq * 0.66); ctx.lineTo(x + sq, y + sq * 0.66); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(60,30,10,.5)'; ctx.lineWidth = 1.5;
    for (let i = 0; i <= N; i++) { ctx.beginPath(); ctx.moveTo(bx + i * sq, by); ctx.lineTo(bx + i * sq, by + N * sq); ctx.moveTo(bx, by + i * sq); ctx.lineTo(bx + N * sq, by + i * sq); ctx.stroke(); }
    // כס המלך
    const tx = bx + 4 * sq, ty = by + 4 * sq;
    ctx.fillStyle = '#8e2b3a'; ctx.fillRect(tx + 3, ty + 3, sq - 6, sq - 6);
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.strokeRect(tx + 7, ty + 7, sq - 14, sq - 14);
    // נמלים בפינות: מים, רציף ודגל
    for (const k of CORNERS) {
      const x = bx + (k % N) * sq, y = by + ((k / N) | 0) * sq;
      const wg = ctx.createLinearGradient(x, y, x + sq, y + sq);
      wg.addColorStop(0, '#5cc4e8'); wg.addColorStop(1, '#2f8fbf');
      ctx.fillStyle = wg; ctx.fillRect(x, y, sq, sq);
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + sq / 2, y + sq / 2, 8 + i * 9 + (t * 8) % 9, 0.3, 1.4); ctx.stroke(); }
      ctx.fillStyle = '#6b3d1c'; ctx.fillRect(x + sq * 0.46, y + 8, 4, sq - 20);
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath(); ctx.moveTo(x + sq * 0.46 + 4, y + 9); ctx.lineTo(x + sq * 0.46 + 22 + Math.sin(t * 4) * 2, y + 15); ctx.lineTo(x + sq * 0.46 + 4, y + 21); ctx.fill();
    }
  }
  // כלי: עיגול עם פרצוף ויקינגי חמוד. kind = ATT / DEF / KING, mood: 0 רגיל, 1 שמח, 2 מופתע
  function drawPiece(ctx, x, y, R, kind, o) {
    o = o || {};
    ctx.save();
    ctx.translate(x, y - (o.lift || 0) * 12);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    if (o.rot) ctx.rotate(o.rot);
    const s = o.scale || 1;
    ctx.scale(s * R / 24, s * R / 24);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(2, 18 + (o.lift || 0) * 12, 22, 8, 0, 0, TAU); ctx.fill();
    const base = kind === ATT ? ['#ff8c69', '#c2362b', '#6e1712'] : kind === DEF ? ['#8fd0ff', '#2f7fd1', '#163f73'] : ['#fff2b3', '#f2b631', '#8a5a00'];
    const gr = ctx.createRadialGradient(-7, -8, 2, 0, 0, 24);
    gr.addColorStop(0, base[0]); gr.addColorStop(0.7, base[1]); gr.addColorStop(1, base[2]);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fill();
    ctx.strokeStyle = base[2]; ctx.lineWidth = 2; ctx.stroke();
    // פרצוף
    ctx.fillStyle = '#ffe0c2'; ctx.beginPath(); ctx.ellipse(0, 3, 13, 12, 0, 0, TAU); ctx.fill();
    if (kind === KING || kind === DEF) {
      // זקן
      ctx.fillStyle = kind === KING ? '#d9822b' : '#b5651d';
      ctx.beginPath(); ctx.moveTo(-12, 4); ctx.quadraticCurveTo(-11, 20, 0, 22); ctx.quadraticCurveTo(11, 20, 12, 4); ctx.quadraticCurveTo(0, 12, -12, 4); ctx.fill();
    }
    ctx.fillStyle = '#20140c';
    if (o.mood === 1) { ctx.strokeStyle = '#20140c'; ctx.lineWidth = 2; for (const ex of [-5, 5]) { ctx.beginPath(); ctx.arc(ex, 1, 2.6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
    else { const er = o.mood === 2 ? 2.6 : 1.9; for (const ex of [-5, 5]) { ctx.beginPath(); ctx.arc(ex, 1, er, 0, TAU); ctx.fill(); } }
    if (kind === ATT) { ctx.strokeStyle = '#20140c'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 8, 4, 0.2, Math.PI - 0.2); ctx.stroke(); }
    // קסדה / כתר
    if (kind === KING) {
      ctx.fillStyle = '#ffd34d'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-13, -6); ctx.lineTo(-14, -20); ctx.lineTo(-7, -13); ctx.lineTo(0, -23); ctx.lineTo(7, -13); ctx.lineTo(14, -20); ctx.lineTo(13, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e0435a'; ctx.beginPath(); ctx.arc(0, -11, 2.6, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = kind === ATT ? '#8d97a6' : '#c7d0dc';
      ctx.beginPath(); ctx.arc(0, -5, 14, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = kind === ATT ? '#5f6a78' : '#97a3b3'; ctx.fillRect(-14, -6, 28, 3);
      // קרניים (קריקטורה)
      ctx.fillStyle = '#fff4dc'; ctx.strokeStyle = '#9b8a6a'; ctx.lineWidth = 1;
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 12, -11); ctx.quadraticCurveTo(sx * 22, -14, sx * 20, -24); ctx.quadraticCurveTo(sx * 17, -16, sx * 9, -15); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(-9, -12, 6, 3, -0.6, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'מלך הפיורד', help: ['המגינים (כחולים) מלווים את המלך לאחת מ-4 הפינות — הנמלים', 'הפושטים (אדומים) תופסים את המלך: על הכס וליד הכס — מ-4 צדדים, ובשאר הלוח — בין שני פושטים', 'כל כלי זז כמה משבצות בקו ישר, כמו צריח, בלי לקפוץ', 'כלי שנתקע בין שני אויבים (או אויב ופינה) — נתפס', 'רק המלך עומד על הכס ובפינות. לחץ על כלי ואז על משבצת (מקלדת: חצים ורווח)'], helpTouch: ['המגינים (כחולים) מלווים את המלך לאחת מ-4 הפינות — הנמלים', 'הפושטים (אדומים) תופסים את המלך: על הכס וליד הכס — מ-4 צדדים, ובשאר הלוח — בין שני פושטים', 'כל כלי זז כמה משבצות בקו ישר, כמו צריח, בלי לקפוץ', 'כלי שנתקע בין שני אויבים (או אויב ופינה) — נתפס', 'רק המלך עומד על הכס ובפינות. גע בכלי ואז במשבצת'], m_def: 'אני המגינים', m_att: 'אני הפושטים', att: 'הפושטים', def: 'המגינים', yourTurn: 'התור שלך', thinking: 'המחשב חושב…', attTurn: 'תור הפושטים', defTurn: 'תור המגינים', escaped: 'המלך הגיע לנמל!', kingTaken: 'המלך נתפס!', noMoves: 'אין לו מסעים', drawLimit: '200 מסעים בלי הכרעה — תיקו', you: 'אתה', pieces: 'כלים', moves: 'מסעים', kingRoad: 'דרך פתוחה לנמל!' },
    en: { title: 'Fjord King', help: ['Defenders (blue) escort the king to one of the 4 corner harbours', 'Raiders (red) catch the king: on or next to the throne from all 4 sides, elsewhere between two raiders', 'Every piece slides any number of squares in a straight line, like a rook — no jumping', 'A piece caught between two enemies (or an enemy and a corner) is captured', 'Only the king may stand on the throne or the corners. Click a piece, then a square (keys: arrows and Space)'], helpTouch: ['Defenders (blue) escort the king to one of the 4 corner harbours', 'Raiders (red) catch the king: on or next to the throne from all 4 sides, elsewhere between two raiders', 'Every piece slides any number of squares in a straight line, like a rook — no jumping', 'A piece caught between two enemies (or an enemy and a corner) is captured', 'Only the king may stand on the throne or the corners. Tap a piece, then a square'], m_def: "I'm the defenders", m_att: "I'm the raiders", att: 'Raiders', def: 'Defenders', yourTurn: 'Your turn', thinking: 'The computer is thinking…', attTurn: "Raiders' turn", defTurn: "Defenders' turn", escaped: 'The king reached a harbour!', kingTaken: 'The king is caught!', noMoves: 'No moves left', drawLimit: '200 moves with no winner — draw', you: 'You', pieces: 'Pieces', moves: 'Moves', kingRoad: 'Open road to a harbour!' },
    ar: { title: 'ملك المضيق', help: ['المدافعون (الأزرق) يرافقون الملك إلى أحد الموانئ الأربعة في الزوايا', 'المغيرون (الأحمر) يأسرون الملك: على العرش وبجانبه من الجهات الأربع، وفي باقي اللوح بين مغيرَين', 'كل قطعة تنزلق عدة مربعات في خط مستقيم مثل الرخ، دون قفز', 'القطعة العالقة بين عدوّين (أو عدو وزاوية) تُؤسر', 'الملك وحده يقف على العرش وفي الزوايا. انقر على قطعة ثم على مربع (الأسهم والمسافة)'], helpTouch: ['المدافعون (الأزرق) يرافقون الملك إلى أحد الموانئ الأربعة في الزوايا', 'المغيرون (الأحمر) يأسرون الملك: على العرش وبجانبه من الجهات الأربع، وفي باقي اللوح بين مغيرَين', 'كل قطعة تنزلق عدة مربعات في خط مستقيم مثل الرخ، دون قفز', 'القطعة العالقة بين عدوّين (أو عدو وزاوية) تُؤسر', 'الملك وحده يقف على العرش وفي الزوايا. المس قطعة ثم مربعاً'], m_def: 'أنا المدافعون', m_att: 'أنا المغيرون', att: 'المغيرون', def: 'المدافعون', yourTurn: 'دورك', thinking: 'الكمبيوتر يفكر…', attTurn: 'دور المغيرين', defTurn: 'دور المدافعين', escaped: 'وصل الملك إلى الميناء!', kingTaken: 'أُسر الملك!', noMoves: 'لا نقلات', drawLimit: '200 نقلة بلا فائز — تعادل', you: 'أنت', pieces: 'القطع', moves: 'النقلات', kingRoad: 'طريق مفتوح إلى الميناء!' },
    es: { title: 'El Rey del Fiordo', help: ['Los defensores (azules) llevan al rey a uno de los 4 puertos de las esquinas', 'Los asaltantes (rojos) atrapan al rey: en el trono o a su lado, por los 4 lados; en el resto, entre dos asaltantes', 'Cada pieza se desliza en línea recta las casillas que quiera, como una torre, sin saltar', 'Una pieza entre dos enemigos (o un enemigo y una esquina) queda capturada', 'Solo el rey puede estar en el trono y en las esquinas. Clic en una pieza y luego en una casilla (flechas y Espacio)'], helpTouch: ['Los defensores (azules) llevan al rey a uno de los 4 puertos de las esquinas', 'Los asaltantes (rojos) atrapan al rey: en el trono o a su lado, por los 4 lados; en el resto, entre dos asaltantes', 'Cada pieza se desliza en línea recta las casillas que quiera, como una torre, sin saltar', 'Una pieza entre dos enemigos (o un enemigo y una esquina) queda capturada', 'Solo el rey puede estar en el trono y en las esquinas. Toca una pieza y luego una casilla'], m_def: 'Soy los defensores', m_att: 'Soy los asaltantes', att: 'Asaltantes', def: 'Defensores', yourTurn: 'Tu turno', thinking: 'La computadora piensa…', attTurn: 'Turno de los asaltantes', defTurn: 'Turno de los defensores', escaped: '¡El rey llegó al puerto!', kingTaken: '¡El rey ha sido atrapado!', noMoves: 'No le quedan jugadas', drawLimit: '200 jugadas sin ganador: empate', you: 'Tú', pieces: 'Piezas', moves: 'Jugadas', kingRoad: '¡Camino libre al puerto!' },
    fr: { title: 'Le Roi du Fjord', help: ["Les défenseurs (bleus) escortent le roi vers l'un des 4 ports des coins", 'Les pillards (rouges) prennent le roi : sur le trône ou à côté, des 4 côtés ; ailleurs, entre deux pillards', "Chaque pièce glisse d'autant de cases qu'elle veut en ligne droite, comme une tour, sans sauter", 'Une pièce prise entre deux ennemis (ou un ennemi et un coin) est capturée', 'Seul le roi peut aller sur le trône et dans les coins. Clique une pièce puis une case (flèches et Espace)'], helpTouch: ["Les défenseurs (bleus) escortent le roi vers l'un des 4 ports des coins", 'Les pillards (rouges) prennent le roi : sur le trône ou à côté, des 4 côtés ; ailleurs, entre deux pillards', "Chaque pièce glisse d'autant de cases qu'elle veut en ligne droite, comme une tour, sans sauter", 'Une pièce prise entre deux ennemis (ou un ennemi et un coin) est capturée', 'Seul le roi peut aller sur le trône et dans les coins. Touche une pièce puis une case'], m_def: 'Je suis les défenseurs', m_att: 'Je suis les pillards', att: 'Pillards', def: 'Défenseurs', yourTurn: 'À toi', thinking: "L'ordinateur réfléchit…", attTurn: 'Au tour des pillards', defTurn: 'Au tour des défenseurs', escaped: 'Le roi a atteint un port !', kingTaken: 'Le roi est pris !', noMoves: 'Plus aucun coup', drawLimit: '200 coups sans vainqueur — nul', you: 'Toi', pieces: 'Pièces', moves: 'Coups', kingRoad: 'Route libre vers un port !' },
    pt: { title: 'O Rei do Fiorde', help: ['Os defensores (azuis) levam o rei a um dos 4 portos dos cantos', 'Os invasores (vermelhos) pegam o rei: no trono ou ao lado, pelos 4 lados; no resto, entre dois invasores', 'Cada peça desliza quantas casas quiser em linha reta, como uma torre, sem pular', 'Uma peça presa entre dois inimigos (ou um inimigo e um canto) é capturada', 'Só o rei pode ficar no trono e nos cantos. Clique numa peça e depois numa casa (setas e Espaço)'], helpTouch: ['Os defensores (azuis) levam o rei a um dos 4 portos dos cantos', 'Os invasores (vermelhos) pegam o rei: no trono ou ao lado, pelos 4 lados; no resto, entre dois invasores', 'Cada peça desliza quantas casas quiser em linha reta, como uma torre, sem pular', 'Uma peça presa entre dois inimigos (ou um inimigo e um canto) é capturada', 'Só o rei pode ficar no trono e nos cantos. Toque numa peça e depois numa casa'], m_def: 'Sou os defensores', m_att: 'Sou os invasores', att: 'Invasores', def: 'Defensores', yourTurn: 'Sua vez', thinking: 'O computador está pensando…', attTurn: 'Vez dos invasores', defTurn: 'Vez dos defensores', escaped: 'O rei chegou ao porto!', kingTaken: 'O rei foi pego!', noMoves: 'Sem lances', drawLimit: '200 lances sem vencedor — empate', you: 'Você', pieces: 'Peças', moves: 'Lances', kingRoad: 'Caminho livre para o porto!' },
    ru: { title: 'Король фьорда', help: ['Защитники (синие) ведут короля в одну из 4 угловых гаваней', 'Налётчики (красные) ловят короля: на троне и рядом — с 4 сторон, в остальных местах — между двумя налётчиками', 'Каждая фигура ходит на любое число клеток по прямой, как ладья, без прыжков', 'Фигура между двумя врагами (или врагом и углом) берётся', 'Только король может стоять на троне и в углах. Нажми на фигуру, потом на клетку (стрелки и пробел)'], helpTouch: ['Защитники (синие) ведут короля в одну из 4 угловых гаваней', 'Налётчики (красные) ловят короля: на троне и рядом — с 4 сторон, в остальных местах — между двумя налётчиками', 'Каждая фигура ходит на любое число клеток по прямой, как ладья, без прыжков', 'Фигура между двумя врагами (или врагом и углом) берётся', 'Только король может стоять на троне и в углах. Коснись фигуры, потом клетки'], m_def: 'Я защитники', m_att: 'Я налётчики', att: 'Налётчики', def: 'Защитники', yourTurn: 'Твой ход', thinking: 'Компьютер думает…', attTurn: 'Ход налётчиков', defTurn: 'Ход защитников', escaped: 'Король доплыл до гавани!', kingTaken: 'Король пойман!', noMoves: 'Нет ходов', drawLimit: '200 ходов без победителя — ничья', you: 'Ты', pieces: 'Фигуры', moves: 'Ходы', kingRoad: 'Путь в гавань открыт!' },
    de: { title: 'Der Fjordkönig', help: ['Die Verteidiger (blau) bringen den König in einen der 4 Eckhäfen', 'Die Räuber (rot) fangen den König: auf oder neben dem Thron von allen 4 Seiten, sonst zwischen zwei Räubern', 'Jede Figur zieht beliebig weit geradeaus wie ein Turm, ohne zu springen', 'Eine Figur zwischen zwei Gegnern (oder Gegner und Ecke) ist geschlagen', 'Nur der König darf auf den Thron und in die Ecken. Klick eine Figur, dann ein Feld (Pfeile und Leertaste)'], helpTouch: ['Die Verteidiger (blau) bringen den König in einen der 4 Eckhäfen', 'Die Räuber (rot) fangen den König: auf oder neben dem Thron von allen 4 Seiten, sonst zwischen zwei Räubern', 'Jede Figur zieht beliebig weit geradeaus wie ein Turm, ohne zu springen', 'Eine Figur zwischen zwei Gegnern (oder Gegner und Ecke) ist geschlagen', 'Nur der König darf auf den Thron und in die Ecken. Tippe eine Figur, dann ein Feld'], m_def: 'Ich bin die Verteidiger', m_att: 'Ich bin die Räuber', att: 'Räuber', def: 'Verteidiger', yourTurn: 'Du bist dran', thinking: 'Der Computer denkt nach…', attTurn: 'Die Räuber sind dran', defTurn: 'Die Verteidiger sind dran', escaped: 'Der König hat einen Hafen erreicht!', kingTaken: 'Der König ist gefangen!', noMoves: 'Keine Züge mehr', drawLimit: '200 Züge ohne Sieger — unentschieden', you: 'Du', pieces: 'Figuren', moves: 'Züge', kingRoad: 'Freier Weg zum Hafen!' },
  };

  // ---------- מצב המשחק ----------
  const humanSide = g => (g.mode === 'att' ? ATT : g.mode === 'def' ? DEF : 0);
  const isHuman = (g, s) => g.mode === '2p' || s === humanSide(g);
  function beginTurn(g) {
    const S = g.s, P = S.P;
    S.moves = genMoves(P);
    S.sel = -1;
    if (P.win) return finish(g, P.win, P.win === DEF ? 'escaped' : 'kingTaken');
    if (!S.moves.length) return finish(g, 3 - P.turn, 'noMoves');
    if (P.ply >= LIMIT) return finish(g, 0, 'drawLimit');
    if (!g.demo && kingRoutes(P).open1 && P.turn === ATT) g.msg(g.t('kingRoad'), 1200, '#ffd34d');
    if (!isHuman(g, P.turn) && !g.demo) {
      if (!S.mind) S.mind = newMind(window.HumanBot ? HumanBot.Human.SKILLS[g.diff] : [0.2, 0.55, 0.9][g.diff]);
      const r = cpuThink(P, S.mind, S.last ? S.last.to : -1, LEVELS[g.diff]);
      S.think = { move: r.move, t0: g.time, wait: r.wait };
    }
  }
  function finish(g, winner, why) {
    const S = g.s;
    S.over = true; S.winner = winner; S.why = why; S.overT = g.time;
    if (g.demo) return;
    const txt = g.t(why);
    if (winner === DEF) { g.flash('#fff3b0', 0.3); g.burst(cx(S.P.king), cy(S.P.king), { n: 60, color: ['#ffd34d', '#ffffff', '#8fd0ff'], speed: 6, life: 70, size: 6 }); }
    if (winner === ATT) { g.shake(8); g.burst(cx(S.P.king), cy(S.P.king), { n: 40, color: ['#ff8c69', '#ffd34d'], speed: 5, life: 60, size: 5 }); }
    if (winner === 0) { g.end({ result: 'draw', score: null, text: txt }); return; }
    if (g.mode === '2p') { S.wins[winner === DEF ? 0 : 1]++; g.end({ winner: g.t(winner === DEF ? 'def' : 'att'), score: null, text: txt, delay: 1500 }); }
    else if (winner === humanSide(g)) g.end({ result: 'win', score: Math.ceil(S.P.ply / 2), scoreLabel: g.t('moves'), text: txt, delay: 1500 });
    else g.end({ result: 'lose', score: null, text: txt, delay: 1500 });
  }
  function commit(g, m) {
    const S = g.s, P = S.P, from = (m / NSQ) | 0, to = m % NSQ, kind = P.b[from];
    const caps = play(P, m);
    S.last = { from, to };
    S.anim = { from, to, kind, t: 0, dur: 6 + 2 * dist(from, to), caps };
    S.sel = -1; S.moves = [];
    g.sfx('move', { p: kind === KING ? 0.8 : 1 });
  }
  function stepAnim(g) {
    const S = g.s, a = S.anim;
    if (!a || ++a.t < a.dur) return;
    S.anim = null;
    g.sfx('place');
    for (let i = 0; i < a.caps.length; i += 2) {
      const s = a.caps[i];
      S.pops.push({ sq: s, kind: a.caps[i + 1], t: 0 });
      g.burst(cx(s), cy(s), { n: 20, color: a.caps[i + 1] === ATT ? ['#ff8c69', '#ffd34d', '#ffffff'] : ['#8fd0ff', '#ffd34d', '#ffffff'], speed: 4, life: 40, size: 5 });
      g.float(cx(s), cy(s) - 24, '💫', { size: 24 });
      g.sfx('hit'); g.shake(4);
    }
    beginTurn(g);
  }
  const canAct = g => { const S = g.s; return !S.over && !S.anim && !S.think && isHuman(g, S.P.turn) && g.state === 'play'; };
  const targetsOf = S => (S.sel < 0 ? [] : S.moves.filter(m => ((m / NSQ) | 0) === S.sel).map(m => m % NSQ));
  function clickSq(g, sq) {
    const S = g.s;
    if (!canAct(g) || sq < 0) return;
    if (S.sel >= 0 && targetsOf(S).includes(sq)) { commit(g, S.sel * NSQ + sq); return; }
    const p = S.P.b[sq];
    if (p && side(p) === S.P.turn) {
      if (S.moves.some(m => ((m / NSQ) | 0) === sq)) { S.sel = sq; g.sfx('click'); }
      else { S.sel = -1; S.nudge = { sq, t: 0 }; g.sfx('error'); }
    } else S.sel = -1;
  }
  function moveCursor(g, dx, dy) {
    const S = g.s;
    const r = Math.max(0, Math.min(N - 1, ((S.cur / N) | 0) + dy)), c = Math.max(0, Math.min(N - 1, (S.cur % N) + dx));
    S.cur = r * N + c; S.kbd = true; g.sfx('tick');
  }
  function botMove(g) {
    const S = g.s;
    if (!canAct(g) || g.frame % 10) return;
    if (!S.botPlan) { if (!S.botMind) S.botMind = newMind(0.6, 3); S.botPlan = cpuThink(S.P, S.botMind, S.last ? S.last.to : -1, LEVELS[0]).move; }
    const m = S.botPlan, from = (m / NSQ) | 0;
    if (S.sel !== from) clickSq(g, from); else { clickSq(g, m % NSQ); S.botPlan = null; }
  }

  // ----- ציור הצד -----
  function drawPanel(g, ctx, S, t) {
    const x0 = 588, w = 196, P = S.P;
    let nd = 0, na = 0;
    for (const v of P.b) { if (v === DEF) nd++; else if (v === ATT) na++; }
    const card = (y, kind, label, count, total, active) => {
      g.rr(ctx, x0, y, w, 160, 18);
      ctx.fillStyle = active ? 'rgba(255,214,120,.22)' : 'rgba(0,0,0,.3)'; ctx.fill();
      ctx.strokeStyle = active ? '#ffd678' : 'rgba(255,255,255,.15)'; ctx.lineWidth = active ? 3 : 1.5; ctx.stroke();
      const mood = S.over ? ((S.winner === DEF) === (kind !== ATT) ? 1 : 2) : 0;
      if (kind === ATT) { drawPiece(ctx, x0 + w / 2 - 30, y + 56, 24, ATT, { mood }); drawPiece(ctx, x0 + w / 2 + 30, y + 56, 24, ATT, { mood }); drawPiece(ctx, x0 + w / 2, y + 48, 28, ATT, { mood }); }
      else { drawPiece(ctx, x0 + w / 2 - 34, y + 58, 22, DEF, { mood }); drawPiece(ctx, x0 + w / 2 + 34, y + 58, 22, DEF, { mood }); drawPiece(ctx, x0 + w / 2, y + 50, 30, KING, { mood, lift: S.over && S.winner === DEF ? Math.abs(Math.sin(t * 6)) : 0 }); }
      g.text(ctx, label, x0 + w / 2, y + 104, { size: 19, weight: 900, color: '#fff', maxW: w - 14 });
      g.text(ctx, g.t('pieces'), x0 + w / 2 + (g.rtl ? 6 : -6), y + 134, { size: 15, weight: 700, color: 'rgba(255,255,255,.75)', align: g.rtl ? 'left' : 'right' });
      g.text(ctx, count + '/' + total, x0 + w / 2 + (g.rtl ? -4 : 4), y + 134, { size: 17, weight: 900, color: kind === ATT ? '#ffb09a' : '#a9dcff', align: g.rtl ? 'right' : 'left', dir: 'ltr' });
    };
    const lab = s => g.t(s === ATT ? 'att' : 'def') + (g.mode !== '2p' && humanSide(g) === s ? ' · ' + g.t('you') : '');
    card(26, ATT, lab(ATT), na, 16, !S.over && P.turn === ATT);
    card(200, DEF, lab(DEF), nd + 1, 9, !S.over && P.turn === DEF);
    let msg;
    if (S.over) msg = g.t(S.why);
    else if (g.mode === '2p') msg = g.t(P.turn === ATT ? 'attTurn' : 'defTurn');
    else msg = isHuman(g, P.turn) ? g.t('yourTurn') : g.t('thinking');
    g.rr(ctx, x0, 380, w, 58, 16); ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fill();
    g.text(ctx, msg, x0 + w / 2, 409, { size: 17, weight: 900, color: S.over ? '#ffd34d' : '#fff', alpha: S.think ? 0.6 + 0.4 * Math.sin(t * 6) : 1, maxW: w - 16 });
    // מפת הנמלים: כמה פינות פתוחות למלך
    const R = kingRoutes(P);
    g.rr(ctx, x0, 452, w, 118, 16); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fill();
    const mx = x0 + w / 2 - 45, my = 466, ms = 10;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const s = r * N + c, v = P.b[s];
      ctx.fillStyle = isCorner(s) ? '#5cc4e8' : v === ATT ? '#ff8c69' : v === DEF ? '#8fd0ff' : v === KING ? '#ffd34d' : (r + c) % 2 ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.14)';
      ctx.fillRect(mx + c * ms, my + r * ms, ms - 1, ms - 1);
    }
    if (R.open1) { ctx.strokeStyle = `rgba(255,211,77,${0.6 + 0.4 * Math.sin(t * 8)})`; ctx.lineWidth = 3; ctx.strokeRect(mx - 3, my - 3, ms * N + 5, ms * N + 5); }
  }

  GK.register('viking-chess', {
    w: W, h: H, bg: '#123b5c', accent: '#ffd34d',
    modes: [{ id: 'def', label: 'm_def' }, { id: 'att', label: 'm_att' }, '2p'],
    diffs: true, diffModes: ['def', 'att'],
    text: TEXT,

    setup(g) { g.s = { wins: [0, 0] }; },
    init(g) {
      const wins = g.s ? g.s.wins : [0, 0];
      const S = g.s = { wins, P: newPos(), moves: [], sel: -1, anim: null, think: null, last: null, over: false, cur: THRONE, kbd: false, nudge: null, pops: [], mind: null, botMind: null, botPlan: null };
      if (g.demo) {
        const rnd = g.seeded(31);
        for (let i = 0; i < 10; i++) { const ms = genMoves(S.P); play(S.P, ms[Math.floor(rnd() * ms.length)]); if (S.P.win) break; }
        S.P.win = 0;
        S.moves = genMoves(S.P);
        return;
      }
      beginTurn(g);
    },
    step(g) {
      const S = g.s;
      if (S.nudge && ++S.nudge.t > 18) S.nudge = null;
      for (const p of S.pops) p.t++;
      S.pops = S.pops.filter(p => p.t < 40);
      if (g.hit('ArrowLeft')) moveCursor(g, -1, 0);
      if (g.hit('ArrowRight')) moveCursor(g, 1, 0);
      if (g.hit('ArrowUp')) moveCursor(g, 0, -1);
      if (g.hit('ArrowDown')) moveCursor(g, 0, 1);
      if (g.hit('Space') || g.hit('Enter') || g.hit('NumpadEnter')) { S.kbd = true; clickSq(g, S.cur); }
      stepAnim(g);
      if (S.think && !S.anim && !S.over && g.time - S.think.t0 >= S.think.wait) { const m = S.think.move; S.think = null; if (m >= 0) commit(g, m); }
      let nd = 0, na = 0;
      for (const v of S.P.b) { if (v === DEF) nd++; else if (v === ATT) na++; }
      if (g.mode === '2p') g.hud([[g.t('def'), nd + 1, '#a9dcff'], [g.t('att'), na, '#ffb09a'], ['🏆', S.wins[0] + ' : ' + S.wins[1]]]);
      else g.hud([[g.t('def'), nd + 1, '#a9dcff'], [g.t('att'), na, '#ffb09a'], [g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]]);
    },
    bot(g) { botMove(g); },
    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      const sq = sqAt(p.x, p.y);
      if (type === 'down') { S.kbd = false; if (sq >= 0) S.cur = sq; clickSq(g, sq); }
      else if (type === 'move') {
        const can = canAct(g) && sq >= 0 && ((side(S.P.b[sq]) === S.P.turn) || targetsOf(S).includes(sq));
        g.canvas.style.cursor = can ? 'pointer' : 'default';
      }
    },
    draw(g, ctx, alpha) {
      const S = g.s, P = S.P, t = g.frame / 60;
      drawSea(ctx, W, H, t);
      drawBoard(ctx, BX, BY, SQ, t);
      if (S.last) for (const s of [S.last.from, S.last.to]) { ctx.fillStyle = 'rgba(255,240,120,.32)'; ctx.fillRect(BX + (s % N) * SQ, BY + ((s / N) | 0) * SQ, SQ, SQ); }
      const act = canAct(g);
      if (S.sel >= 0) { ctx.fillStyle = 'rgba(255,240,120,.55)'; ctx.fillRect(BX + (S.sel % N) * SQ, BY + ((S.sel / N) | 0) * SQ, SQ, SQ); }
      // נתיב פתוח של המלך לפינה
      const k = P.king;
      if (!S.over) for (const d of DIRS) {
        let tt = step(k, d), path = [];
        while (tt >= 0 && !P.b[tt]) { path.push(tt); if (isCorner(tt)) break; tt = step(tt, d); }
        if (path.length && isCorner(path[path.length - 1])) {
          ctx.strokeStyle = `rgba(255,211,77,${0.55 + 0.35 * Math.sin(t * 7)})`; ctx.lineWidth = 6; ctx.setLineDash([10, 8]);
          ctx.beginPath(); ctx.moveTo(cx(k), cy(k)); ctx.lineTo(cx(path[path.length - 1]), cy(path[path.length - 1])); ctx.stroke(); ctx.setLineDash([]);
        }
      }
      const a = S.anim;
      for (let s = 0; s < NSQ; s++) {
        const p = P.b[s];
        if (!p || (a && s === a.to)) continue;
        let x = cx(s);
        if (S.nudge && S.nudge.sq === s) x += Math.sin(S.nudge.t * 1.4) * 5 * (1 - S.nudge.t / 18);
        let mood = 0;
        if (S.over) mood = (S.winner === DEF) === (p !== ATT) ? 1 : 2;
        drawPiece(ctx, x, cy(s), SQ * 0.4, p, { mood, lift: S.over && mood === 1 ? Math.abs(Math.sin(t * 6 + s)) * 0.5 : 0 });
      }
      if (a) {
        for (let i = 0; i < a.caps.length; i += 2) drawPiece(ctx, cx(a.caps[i]), cy(a.caps[i]), SQ * 0.4, a.caps[i + 1], { mood: 2 });
        const e = g.ease.inOut(Math.min(1, (a.t + alpha) / a.dur));
        drawPiece(ctx, cx(a.from) + (cx(a.to) - cx(a.from)) * e, cy(a.from) + (cy(a.to) - cy(a.from)) * e, SQ * 0.4, a.kind, { lift: Math.sin(e * Math.PI) * 0.6 });
      }
      for (const p of S.pops) { const k2 = p.t / 40; drawPiece(ctx, cx(p.sq), cy(p.sq) - k2 * 40, SQ * 0.4, p.kind, { alpha: 1 - k2, rot: k2 * 4, scale: 1 - k2 * 0.4, mood: 2 }); }
      if (act && S.sel >= 0) for (const to of targetsOf(S)) {
        ctx.fillStyle = `rgba(255,250,200,${0.7 + 0.2 * Math.sin(t * 6)})`;
        g.circle(ctx, cx(to), cy(to), isCorner(to) ? 14 : 9); ctx.fill();
        ctx.strokeStyle = 'rgba(90,50,10,.6)'; ctx.lineWidth = 2; ctx.stroke();
      }
      if (S.kbd && act) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.strokeRect(BX + (S.cur % N) * SQ + 3, BY + ((S.cur / N) | 0) * SQ + 3, SQ - 6, SQ - 6); ctx.setLineDash([]); }
      drawPanel(g, ctx, S, t);
    },
    destroy(g) { try { g.canvas.style.cursor = ''; } catch (e) {} },

    cover(ctx, w, h, k) {
      drawSea(ctx, w, h, 0);
      ctx.save();
      ctx.translate(w * 0.36, h * 0.5); ctx.rotate(-0.1); ctx.translate(-243, -243);
      const sq = 54;
      drawBoard(ctx, 0, 0, sq, 0.3);
      const at = s => [(s % N) * sq + sq / 2, ((s / N) | 0) * sq + sq / 2];
      const A = [3, 5, 13, 27, 45, 53, 43, 75, 77, 67, 20, 60];
      const D = [22, 31, 49, 38, 42, 58];
      for (const s of A) drawPiece(ctx, ...at(s), 22, ATT);
      for (const s of D) drawPiece(ctx, ...at(s), 22, DEF, { mood: 1 });
      // המלך רץ לנמל
      ctx.strokeStyle = 'rgba(255,211,77,.95)'; ctx.lineWidth = 7; ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.moveTo(...at(44)); ctx.lineTo(...at(8)); ctx.stroke(); ctx.setLineDash([]);
      drawPiece(ctx, ...at(26), 28, KING, { mood: 1, lift: 0.6 });
      drawPiece(ctx, ...at(25), 22, ATT, { mood: 2 });
      ctx.restore();
      drawPiece(ctx, w - 170, h * 0.42, 90, KING, { mood: 1 });
      drawPiece(ctx, w - 70, h * 0.78, 54, ATT, { mood: 2 });
      drawPiece(ctx, w - 280, h * 0.84, 48, DEF, { mood: 1 });
    },

    dev: { newPos, genMoves, play, undo, cpuThink, newMind, LEVELS, kingRoutes, ATT, DEF, LIMIT },
  });
})();
