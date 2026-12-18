// ============================================================
//  שועל בחווה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  "השועל והאווזים" (משחק עממי עתיק): לוח בצורת צלב עם 33 נקודות, שועל אחד מול 13 אווזים.
//  האווזים זזים צעד קדימה או הצידה ומנסים לכלוא את השועל; השועל קופץ מעל אווזים ותופס אותם.
//  נגד המחשב (משחקים בכל צד) או 2 שחקנים על אותו מכשיר.
// ============================================================
(function () {
  'use strict';
  const N = 7, NSQ = 49, TAU = Math.PI * 2;
  const GOOSE = 1, FOX = 2;               // גם ערכי המשבצות וגם "מי בתור"
  const CATCH = 5;                        // השועל מנצח כשתפס 5 אווזים
  const LIMIT = 160;                      // 160 מסעים בלי הכרעה — תיקו
  const WIN = 100000;
  // משקלות של הערכת המצב (נבדקו בסימולציות)
  const TUNE = { minDr: 0, adv: 5, exposed: 26, region: 5, mob: 9 };
  const DIAG = false;                     // קווים באלכסון? בלי אלכסונים השועל פחות חזק והמשחק הוגן יותר

  // ---------- הלוח ----------
  const VALID = [], LINKS = [], LINES = [];
  for (let sq = 0; sq < NSQ; sq++) { const r = (sq / N) | 0, c = sq % N; VALID[sq] = (r >= 2 && r <= 4) || (c >= 2 && c <= 4); }
  const okRC = (r, c) => r >= 0 && r < N && c >= 0 && c < N && VALID[r * N + c];
  const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let sq = 0; sq < NSQ; sq++) {
    LINKS[sq] = [];
    if (!VALID[sq]) continue;
    const r = (sq / N) | 0, c = sq % N;
    for (const [dr, dc] of DIRS) {
      if (dr && dc && (!DIAG || (r + c) % 2)) continue;   // אלכסונים רק מהנקודות "הזוגיות" (כמו בלוח הקלאסי)
      if (!okRC(r + dr, c + dc)) continue;
      const to = (r + dr) * N + c + dc, land = okRC(r + 2 * dr, c + 2 * dc) ? (r + 2 * dr) * N + c + 2 * dc : -1;
      LINKS[sq].push({ dr, dc, to, land });
      if (to > sq) LINES.push([sq, to]);
    }
  }

  function newPos() {
    const b = new Int8Array(NSQ);
    for (let sq = 0; sq < NSQ; sq++) if (VALID[sq] && sq < 3 * N) b[sq] = GOOSE;   // 13 אווזים בשלוש השורות העליונות
    const fox = 3 * N + 3;
    b[fox] = FOX;
    return { b, fox, turn: GOOSE, caught: 0, ply: 0 };
  }
  function foxJumps(b, sq, path, caps, out) {
    for (const L of LINKS[sq]) {
      if (L.land < 0 || b[L.to] !== GOOSE || b[L.land]) continue;
      b[L.to] = 0;
      path.push(L.land); caps.push(L.to);
      out.push({ f: 1, path: path.slice(), caps: caps.slice() });
      foxJumps(b, L.land, path, caps, out);
      path.pop(); caps.pop();
      b[L.to] = GOOSE;
    }
  }
  function genMoves(P) {
    const b = P.b, out = [];
    if (P.turn === FOX) {
      b[P.fox] = 0;
      foxJumps(b, P.fox, [P.fox], [], out);
      b[P.fox] = FOX;
      out.sort((x, y) => y.caps.length - x.caps.length);
      for (const L of LINKS[P.fox]) if (!b[L.to]) out.push({ f: 1, path: [P.fox, L.to], caps: [] });
    } else {
      for (let sq = 0; sq < NSQ; sq++) if (b[sq] === GOOSE) for (const L of LINKS[sq]) if (L.dr >= TUNE.minDr && !b[L.to]) out.push({ f: 0, path: [sq, L.to], caps: [], fwd: L.dr });
      out.sort((x, y) => y.fwd - x.fwd);
    }
    return out;
  }
  function play(P, m) {
    const b = P.b, from = m.path[0], to = m.path[m.path.length - 1];
    if (m.f) { b[from] = 0; for (const c of m.caps) b[c] = 0; b[to] = FOX; P.fox = to; P.caught += m.caps.length; }
    else { b[from] = 0; b[to] = GOOSE; }
    P.turn = 3 - P.turn; P.ply++;
  }
  function undo(P, m) {
    const b = P.b, from = m.path[0], to = m.path[m.path.length - 1];
    P.turn = 3 - P.turn; P.ply--;
    if (m.f) { b[to] = 0; for (const c of m.caps) b[c] = GOOSE; b[from] = FOX; P.fox = from; P.caught -= m.caps.length; }
    else { b[to] = 0; b[from] = GOOSE; }
  }
  const geeseLeft = P => 13 - P.caught;
  // מה השועל יכול לעשות עכשיו: כמה צעדים, כמה קפיצות, וכמה נקודות ריקות הוא יכול להגיע אליהן
  function foxView(P) {
    const b = P.b;
    let mob = 0, jumps = 0;
    for (const L of LINKS[P.fox]) {
      if (!b[L.to]) mob++;
      else if (b[L.to] === GOOSE && L.land >= 0 && !b[L.land]) jumps++;
    }
    const seen = new Uint8Array(NSQ), q = [P.fox];
    seen[P.fox] = 1;
    let region = 0;
    while (q.length) { const s = q.pop(); for (const L of LINKS[s]) if (!b[L.to] && !seen[L.to]) { seen[L.to] = 1; region++; q.push(L.to); } }
    return { mob, jumps, region, seen };
  }
  // אווזים חשופים: השועל יכול להגיע לנקודה מצד אחד שלהם, והנקודה בצד השני ריקה
  function exposed(P, seen) {
    const b = P.b;
    let n = 0;
    for (let s = 0; s < NSQ; s++) {
      if (b[s] !== GOOSE) continue;
      for (const L of LINKS[s]) {
        if (b[L.to]) continue;
        const o = s - (L.to - s);
        if (o >= 0 && o < NSQ && VALID[o] && Math.abs((o % N) - (s % N)) <= 1 && (seen[o] || o === P.fox) && LINKS[o].some(q => q.to === s)) { n++; break; }
      }
    }
    return n;
  }
  // הערכת מצב מנקודת המבט של מי שתורו
  function evaluate(P) {
    const v = foxView(P);
    let adv = 0;
    for (let sq = 0; sq < NSQ; sq++) if (P.b[sq] === GOOSE) adv += (sq / N) | 0;
    const f = 140 * P.caught + TUNE.region * v.region + TUNE.mob * v.mob + (P.turn === FOX ? 70 : 22) * v.jumps + TUNE.exposed * exposed(P, v.seen) - TUNE.adv * adv;
    return P.turn === FOX ? f : -f;
  }
  // ניקוד אם המשחק נגמר כאן (למי שתורו), אחרת null
  function overScore(P, ply) {
    if (P.caught >= CATCH) return P.turn === FOX ? WIN - ply : -(WIN - ply);
    if (P.ply >= LIMIT) return 0;
    return null;
  }

  // ---------- חיפוש אלפא-בטא קטן (עם תקרת צמתים, כדי שהדף לא יקפא) ----------
  function negamax(P, d, a, b, ply, C) {
    C.nodes++;
    const o = overScore(P, ply);
    if (o !== null) return o;
    if (d <= 0 || C.nodes > C.max) return evaluate(P) + (C.noise ? (C.rnd() - 0.5) * C.noise : 0);
    const ms = ply === 1 && C.replies ? C.replies(P) : genMoves(P);
    if (!ms.length) return -(WIN - ply);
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

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא "בן אדם" (HumanBot.Human, הכישרון לפי HumanBot.Human.SKILLS): קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // זמן מחשבה: H.ponder(מספר המסעים החוקיים) — יותר אפשרויות = יותר זמן; מסע יחיד = הפסקה קצרה; אף פעם לא מיד.
  // מה הוא רואה: כל מסע שלו הוא מגלה אחרי זמן אקראי — בממוצע H.glance כפול view של הרמה, ויותר ככל שהכלי רחוק
  // מהמקום שבו הוא מסתכל (המסע האחרון של השחקן והמסע האחרון שלו). הוא בוחר רק מבין המסעים שגילה עד שסיים לחשוב.
  // "מסע חד" של השחקן (קפיצה של השועל, או אווז שסוגר את השועל) הוא מגלה ככה עם look של הרמה; חד שלא גילה —
  // לא קיים בשבילו בחיפוש. ככה הוא משאיר אווז בלי שמירה או נותן לסגור אותו כמו אדם, ולא במסעים אקראיים.
  // רמות (נבדקו מול "ילד" = Human(0.6) עם אסטרטגיה של בינוני, ראה tools/b2b/fg-sim.js): depth = כמה מסעים קדימה כשהוא השועל,
  // gdepth = כשהוא האווזים (לאווזים קשה יותר לתכנן), noise = עין לא מדויקת בהערכה (אווז שווה בערך 140).
  const LEVELS = [
    { depth: 1, gdepth: 3, noise: 80, view: 0.9, look: 3.5, max: 4000 },
    { depth: 2, gdepth: 4, noise: 60, view: 0.6, look: 1.0, max: 20000 },
    { depth: 2, gdepth: 4, noise: 15, view: 0.3, look: 0.3, max: 20000 },
  ];
  const QUICK = { base: 0.2, max: 0.9 };
  const distSq = (a, b) => Math.max(Math.abs(((a / N) | 0) - ((b / N) | 0)), Math.abs((a % N) - (b % N)));
  function hashU(a, b, c) {
    let x = Math.imul(a ^ Math.imul(b + 1, 0x9E3779B1) ^ Math.imul(c + 1, 0x85EBCA77), 0x27D4EB2F);
    x ^= x >>> 15; x = Math.imul(x, 0x2C1B3C6D); x ^= x >>> 13;
    return (x >>> 0) / 4294967296;
  }
  // בלי human.js (לא אמור לקרות): "בן אדם" פשוט עם אותם שמות
  function fallbackHuman(skill) {
    const lerp = (a, b, t) => a + (b - a) * t;
    return { skill, glance: lerp(2.2, 0.6, skill), uniform: Math.random, exponential: m => -m * Math.log(Math.max(1e-6, 1 - Math.random())), ponder: n => Math.min(2.8, 0.7 + 0.3 * Math.log2((n || 1) + 1)) };
  }
  function newMind(skill, seed) {
    const H = window.HumanBot ? new HumanBot.Human(skill, seed) : fallbackHuman(skill);
    return { H, own: -1 };
  }
  // מסע חד: השועל קופץ, או אווז שמשאיר את השועל בלי מסעים
  function isSharp(P, m) {
    if (m.f) return m.caps.length > 0;
    play(P, m);
    const v = foxView(P), trap = v.mob + v.jumps === 0;
    undo(P, m);
    return trap;
  }
  // תור של המחשב: מחזיר { move, wait }
  function cpuThink(P, mind, last, L) {
    const H = mind.H, all = genMoves(P), n = all.length;
    const T = n > 1 ? H.ponder(n) : H.ponder(1, QUICK);
    if (n <= 1) return { move: all[0] || null, wait: T };
    const focus = [last, mind.own].filter(x => x >= 0);
    const far = sq => Math.max(1, focus.length ? Math.min(...focus.map(f => distSq(sq, f))) : 2);
    // המסעים שגילה עד שסיים לחשוב (תמיד לפחות הראשון)
    const looks = all.map(m => ({ m, t: H.exponential(H.glance * L.view * far(m.path[0])) }));
    looks.sort((x, y) => x.t - y.t);
    const root = looks.filter((x, i) => i === 0 || x.t <= T).map(x => x.m);
    const seed = (H.uniform() * 4294967296) >>> 0;
    const sees = (rm, x) => {
      const to = rm.path[rm.path.length - 1], key = x.path[0] * NSQ + x.path[x.path.length - 1];
      return hashU(seed, rm.path[0] * NSQ + to, key) >= Math.exp(-T / (H.glance * L.look * Math.max(1, distSq(x.path[1], to))));
    };
    const C = { nodes: 0, max: L.max, noise: L.noise, rnd: () => H.uniform(), rm: null };
    C.replies = Q => {
      const ms = genMoves(Q), keep = [];
      for (const x of ms) if (!isSharp(Q, x) || sees(C.rm, x)) keep.push(x);
      return keep.length ? keep : ms;
    };
    let best = root[0], bv = -1e9;
    for (const m of root) {
      C.rm = m;
      play(P, m);
      const v = -negamax(P, (P.turn === FOX ? L.gdepth : L.depth) - 1, -1e9, -bv, 1, C);
      undo(P, m);
      if (v > bv) { bv = v; best = m; }
    }
    mind.own = best.path[best.path.length - 1];
    return { move: best, wait: T };
  }

  // ---------- פריסה ----------
  const W = 800, H = 600, SP = 70, CX = 282, CY = 300;
  const px = sq => CX + ((sq % N) - 3) * SP, py = sq => CY + (((sq / N) | 0) - 3) * SP;
  function sqAt(x, y) {
    const c = Math.round((x - CX) / SP) + 3, r = Math.round((y - CY) / SP) + 3;
    if (!okRC(r, c)) return -1;
    const sq = r * N + c;
    return Math.hypot(x - px(sq), y - py(sq)) < SP * 0.48 ? sq : -1;
  }

  // ---------- ציור ----------
  function meadow(ctx, w, h, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#7ccf6b'); gr.addColorStop(1, '#3f8f3f');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    const rnd = GK.U.seeded(11);
    ctx.strokeStyle = 'rgba(30,90,30,.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = rnd() * w, y = rnd() * h, s = 5 + rnd() * 6, sw = Math.sin(t * 1.5 + x * 0.05) * 1.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3 + sw, y - s); ctx.moveTo(x, y); ctx.lineTo(x + 3 + sw, y - s * 0.9); ctx.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, y = rnd() * h, col = ['#fff7c2', '#ffd1e8', '#ffffff'][i % 3];
      ctx.fillStyle = col;
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.2, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ffc43d'; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fill();
    }
  }
  // מלבן מעוגל בלי beginPath, כדי לחבר שניים לצורה אחת
  function rrPath(c, x, y, w, h, r) { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function boardPatch(ctx, cx, cy, sp) {
    const pad = sp * 0.5, arm = sp * 2 + pad * 2, full = sp * 6 + pad * 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#c99a55';
    GK.U.rr(ctx, cx - arm / 2, cy - full / 2, arm, full, 22); ctx.fill();
    GK.U.rr(ctx, cx - full / 2, cy - arm / 2, full, arm, 22); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    rrPath(ctx, cx - arm / 2 + 7, cy - full / 2 + 7, arm - 14, full - 14, 16);
    rrPath(ctx, cx - full / 2 + 7, cy - arm / 2 + 7, full - 14, arm - 14, 16);
    const hay = ctx.createLinearGradient(0, cy - full / 2, 0, cy + full / 2);
    hay.addColorStop(0, '#f4d98c'); hay.addColorStop(1, '#e2bb62');
    ctx.fillStyle = hay; ctx.fill('nonzero');
    ctx.clip('nonzero');
    // קש
    const rnd = GK.U.seeded(3);
    ctx.strokeStyle = 'rgba(160,110,40,.25)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 160; i++) {
      const x = cx - full / 2 + rnd() * full, y = cy - full / 2 + rnd() * full, a = rnd() * TAU, l = 6 + rnd() * 10;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
    ctx.restore();
  }
  function drawLines(ctx, X, Y) {
    ctx.strokeStyle = 'rgba(110,70,25,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [a, b] of LINES) { ctx.moveTo(X(a), Y(a)); ctx.lineTo(X(b), Y(b)); }
    ctx.stroke();
    for (let sq = 0; sq < NSQ; sq++) if (VALID[sq]) {
      ctx.fillStyle = '#8a5a24'; ctx.beginPath(); ctx.arc(X(sq), Y(sq), 7, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f7e2a8'; ctx.beginPath(); ctx.arc(X(sq), Y(sq), 3.5, 0, TAU); ctx.fill();
    }
  }
  // אווז (מבט מלמעלה-קדימה), s = גודל, look = לאן הוא מסתכל (-1..1), mood: 0 רגיל, 1 שמח, 2 מבוהל
  function drawGoose(ctx, x, y, s, o) {
    o = o || {};
    const t = o.t || 0, bob = Math.sin(t * 3 + x * 0.1) * 1.2 * s / 26;
    ctx.save();
    ctx.translate(x, y + bob);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    const k = s / 26;
    ctx.scale(k, k);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(2, 16, 22, 8, 0, 0, TAU); ctx.fill();
    // גוף
    const body = ctx.createRadialGradient(-6, -2, 3, 0, 4, 24);
    body.addColorStop(0, '#ffffff'); body.addColorStop(1, '#d9dde6');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 4, 20, 14, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#aab1c0'; ctx.lineWidth = 1.5; ctx.stroke();
    // כנף
    ctx.fillStyle = '#e6e9f0';
    ctx.beginPath(); ctx.ellipse(6, 5, 11, 7, -0.3, 0, TAU); ctx.fill(); ctx.stroke();
    // צוואר וראש
    const lk = o.look || 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(-8 + lk * 3, -8, 6, 10, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-9 + lk * 4, -17, 8, 0, TAU); ctx.fill(); ctx.stroke();
    // מקור
    ctx.fillStyle = '#ff9a1f';
    ctx.beginPath(); ctx.moveTo(-15 + lk * 4, -18); ctx.lineTo(-25 + lk * 6, -15); ctx.lineTo(-15 + lk * 4, -12); ctx.closePath(); ctx.fill();
    // עין
    ctx.fillStyle = '#1b1f2a';
    if (o.mood === 1) { ctx.strokeStyle = '#1b1f2a'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(-9 + lk * 4, -18, 2.4, Math.PI, 0); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(-9 + lk * 4, -19, o.mood === 2 ? 3 : 2.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-8.3 + lk * 4, -19.7, 0.8, 0, TAU); ctx.fill(); }
    // לחי ורודה
    ctx.fillStyle = 'rgba(255,150,170,.45)'; ctx.beginPath(); ctx.arc(-5 + lk * 4, -14, 2.5, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawFox(ctx, x, y, s, o) {
    o = o || {};
    const t = o.t || 0, k = s / 30;
    ctx.save();
    ctx.translate(x, y + (o.hop || 0));
    ctx.scale(k, k);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(2, 20, 24, 8, 0, 0, TAU); ctx.fill();
    // זנב
    const wag = Math.sin(t * 4) * 0.25 + (o.mood === 1 ? Math.sin(t * 14) * 0.3 : 0);
    ctx.save(); ctx.translate(12, 10); ctx.rotate(-0.6 + wag);
    ctx.fillStyle = '#e8631c'; ctx.beginPath(); ctx.ellipse(14, 0, 16, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(26, 0, 6, 6, 0, 0, TAU); ctx.fill();
    ctx.restore();
    // גוף
    ctx.fillStyle = '#f07a2a'; ctx.beginPath(); ctx.ellipse(2, 10, 16, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffe6cf'; ctx.beginPath(); ctx.ellipse(-2, 13, 8, 8, 0, 0, TAU); ctx.fill();
    // אוזניים
    ctx.fillStyle = '#e8631c';
    ctx.beginPath(); ctx.moveTo(-16, -14); ctx.lineTo(-12, -32); ctx.lineTo(-3, -18); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, -14); ctx.lineTo(12, -32); ctx.lineTo(3, -18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a1e10';
    ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(-12, -28); ctx.lineTo(-7, -19); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, -18); ctx.lineTo(12, -28); ctx.lineTo(7, -19); ctx.closePath(); ctx.fill();
    // ראש
    const hd = ctx.createRadialGradient(-4, -14, 2, 0, -8, 20);
    hd.addColorStop(0, '#ff9a4d'); hd.addColorStop(1, '#e8631c');
    ctx.fillStyle = hd; ctx.beginPath(); ctx.ellipse(0, -8, 17, 14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff4e6';
    ctx.beginPath(); ctx.moveTo(-17, -6); ctx.quadraticCurveTo(-8, 8, 0, 4); ctx.quadraticCurveTo(8, 8, 17, -6); ctx.quadraticCurveTo(8, -2, 0, -4); ctx.quadraticCurveTo(-8, -2, -17, -6); ctx.fill();
    // עיניים
    ctx.fillStyle = '#21140c';
    if (o.mood === 1) { ctx.strokeStyle = '#21140c'; ctx.lineWidth = 2.2; for (const ex of [-7, 7]) { ctx.beginPath(); ctx.arc(ex, -10, 3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
    else if (o.mood === 2) { for (const ex of [-7, 7]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, -10, 4.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#21140c'; ctx.beginPath(); ctx.arc(ex, -10, 2, 0, TAU); ctx.fill(); } }
    else for (const ex of [-7, 7]) { ctx.beginPath(); ctx.ellipse(ex, -10, 2.4, 3.2, 0, 0, TAU); ctx.fill(); }
    // אף
    ctx.fillStyle = '#21140c'; ctx.beginPath(); ctx.ellipse(0, 1, 3.4, 2.4, 0, 0, TAU); ctx.fill();
    if (o.mood === 2) { ctx.beginPath(); ctx.ellipse(0, 7, 3, 3.6, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function feathers(g, x, y) { g.burst(x, y, { n: 26, color: ['#ffffff', '#e6e9f0', '#ffd9a0'], speed: 4, life: 60, size: 6, gravity: 0.03, drag: 0.95 }); }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'שועל בחווה', help: ['שועל אחד נגד 13 אווזים על לוח בצורת צלב', 'לחץ על כלי ואז על נקודה מסומנת (מקלדת: חצים ורווח)', 'אווזים זזים צעד אחד קדימה או הצידה — אף פעם לא אחורה', 'השועל זז צעד לכל כיוון וקופץ מעל אווז כדי לתפוס אותו, גם כמה קפיצות ברצף', 'האווזים מנצחים אם השועל לא יכול לזוז. השועל מנצח אם תפס 5 אווזים'], helpTouch: ['שועל אחד נגד 13 אווזים על לוח בצורת צלב', 'גע בכלי ואז בנקודה מסומנת', 'אווזים זזים צעד אחד קדימה או הצידה — אף פעם לא אחורה', 'השועל זז צעד לכל כיוון וקופץ מעל אווז כדי לתפוס אותו, גם כמה קפיצות ברצף', 'האווזים מנצחים אם השועל לא יכול לזוז. השועל מנצח אם תפס 5 אווזים'], m_fox: 'אני השועל', m_geese: 'אני האווזים', fox: 'השועל', geese: 'האווזים', yourTurn: 'התור שלך', thinking: 'המחשב חושב…', foxTurn: 'תור השועל', geeseTurn: 'תור האווזים', caught: 'נתפסו', left: 'אווזים', trapped: 'השועל לכוד!', stuck: 'האווזים תקועים!', fiveCaught: 'השועל תפס 5 אווזים!', drawLimit: '160 מסעים בלי הכרעה — תיקו', stopHint: 'קפוץ שוב, או לחץ על השועל כדי לעצור', geeseLeft: 'אווזים שנשארו', geeseCaught: 'אווזים שנתפסו', you: 'אתה' },
    en: { title: 'Farmyard Fox', help: ['One fox against 13 geese on a cross-shaped board', 'Click a piece, then a marked point (keyboard: arrows and Space)', 'Geese move one step forward or sideways — never back', 'The fox steps any way and jumps over a goose to catch it — several jumps in a row too', 'Geese win if the fox cannot move. The fox wins after catching 5 geese'], helpTouch: ['One fox against 13 geese on a cross-shaped board', 'Tap a piece, then a marked point', 'Geese move one step forward or sideways — never back', 'The fox steps any way and jumps over a goose to catch it — several jumps in a row too', 'Geese win if the fox cannot move. The fox wins after catching 5 geese'], m_fox: "I'm the fox", m_geese: "I'm the geese", fox: 'Fox', geese: 'Geese', yourTurn: 'Your turn', thinking: 'The computer is thinking…', foxTurn: "Fox's turn", geeseTurn: "Geese's turn", caught: 'Caught', left: 'Geese', trapped: 'The fox is trapped!', stuck: 'The geese are stuck!', fiveCaught: 'The fox caught 5 geese!', drawLimit: '160 moves with no winner — draw', stopHint: 'Jump again, or click the fox to stop', geeseLeft: 'Geese left', geeseCaught: 'Geese caught', you: 'You' },
    ar: { title: 'ثعلب المزرعة', help: ['ثعلب واحد ضد 13 إوزة على لوح على شكل صليب', 'انقر على قطعة ثم على نقطة معلَّمة (لوحة المفاتيح: الأسهم والمسافة)', 'الإوز يتحرك خطوة للأمام أو للجانب — لا يعود للخلف أبداً', 'الثعلب يخطو في أي اتجاه ويقفز فوق إوزة ليصطادها — وعدة قفزات متتالية أيضاً', 'يفوز الإوز إذا لم يستطع الثعلب الحركة. يفوز الثعلب إذا اصطاد 5 إوزات'], helpTouch: ['ثعلب واحد ضد 13 إوزة على لوح على شكل صليب', 'المس قطعة ثم نقطة معلَّمة', 'الإوز يتحرك خطوة للأمام أو للجانب — لا يعود للخلف أبداً', 'الثعلب يخطو في أي اتجاه ويقفز فوق إوزة ليصطادها — وعدة قفزات متتالية أيضاً', 'يفوز الإوز إذا لم يستطع الثعلب الحركة. يفوز الثعلب إذا اصطاد 5 إوزات'], m_fox: 'أنا الثعلب', m_geese: 'أنا الإوز', fox: 'الثعلب', geese: 'الإوز', yourTurn: 'دورك', thinking: 'الكمبيوتر يفكر…', foxTurn: 'دور الثعلب', geeseTurn: 'دور الإوز', caught: 'اصطاد', left: 'الإوز', trapped: 'الثعلب محاصر!', stuck: 'الإوز عالق!', fiveCaught: 'الثعلب اصطاد 5 إوزات!', drawLimit: '160 نقلة بلا فائز — تعادل', stopHint: 'اقفز مجدداً أو انقر على الثعلب لتتوقف', geeseLeft: 'الإوز المتبقي', geeseCaught: 'الإوز المصطاد', you: 'أنت' },
    es: { title: 'El Zorro de la Granja', help: ['Un zorro contra 13 gansos en un tablero en forma de cruz', 'Haz clic en una pieza y luego en un punto marcado (teclado: flechas y Espacio)', 'Los gansos avanzan un paso hacia delante o al lado, nunca atrás', 'El zorro va a cualquier lado y salta sobre un ganso para atraparlo, también varios saltos seguidos', 'Los gansos ganan si el zorro no puede moverse. El zorro gana al atrapar 5 gansos'], helpTouch: ['Un zorro contra 13 gansos en un tablero en forma de cruz', 'Toca una pieza y luego un punto marcado', 'Los gansos avanzan un paso hacia delante o al lado, nunca atrás', 'El zorro va a cualquier lado y salta sobre un ganso para atraparlo, también varios saltos seguidos', 'Los gansos ganan si el zorro no puede moverse. El zorro gana al atrapar 5 gansos'], m_fox: 'Soy el zorro', m_geese: 'Soy los gansos', fox: 'Zorro', geese: 'Gansos', yourTurn: 'Tu turno', thinking: 'La computadora piensa…', foxTurn: 'Turno del zorro', geeseTurn: 'Turno de los gansos', caught: 'Atrapados', left: 'Gansos', trapped: '¡El zorro está atrapado!', stuck: '¡Los gansos no pueden moverse!', fiveCaught: '¡El zorro atrapó 5 gansos!', drawLimit: '160 jugadas sin ganador: empate', stopHint: 'Salta otra vez o toca al zorro para parar', geeseLeft: 'Gansos que quedan', geeseCaught: 'Gansos atrapados', you: 'Tú' },
    fr: { title: 'Le Renard de la Ferme', help: ['Un renard contre 13 oies sur un plateau en forme de croix', 'Clique sur une pièce puis sur un point marqué (clavier : flèches et Espace)', "Les oies avancent d'un pas devant ou sur le côté, jamais en arrière", 'Le renard va dans tous les sens et saute par-dessus une oie pour la prendre, même plusieurs sauts de suite', 'Les oies gagnent si le renard ne peut plus bouger. Le renard gagne après 5 oies prises'], helpTouch: ['Un renard contre 13 oies sur un plateau en forme de croix', 'Touche une pièce puis un point marqué', "Les oies avancent d'un pas devant ou sur le côté, jamais en arrière", 'Le renard va dans tous les sens et saute par-dessus une oie pour la prendre, même plusieurs sauts de suite', 'Les oies gagnent si le renard ne peut plus bouger. Le renard gagne après 5 oies prises'], m_fox: 'Je suis le renard', m_geese: 'Je suis les oies', fox: 'Renard', geese: 'Oies', yourTurn: 'À toi', thinking: "L'ordinateur réfléchit…", foxTurn: 'Au tour du renard', geeseTurn: 'Au tour des oies', caught: 'Prises', left: 'Oies', trapped: 'Le renard est coincé !', stuck: 'Les oies sont bloquées !', fiveCaught: 'Le renard a pris 5 oies !', drawLimit: '160 coups sans vainqueur — nul', stopHint: 'Saute encore, ou clique sur le renard pour arrêter', geeseLeft: 'Oies restantes', geeseCaught: 'Oies prises', you: 'Toi' },
    pt: { title: 'A Raposa da Fazenda', help: ['Uma raposa contra 13 gansos num tabuleiro em forma de cruz', 'Clique numa peça e depois num ponto marcado (teclado: setas e Espaço)', 'Os gansos andam um passo para a frente ou para o lado, nunca para trás', 'A raposa anda para qualquer lado e salta sobre um ganso para pegá-lo, até vários saltos seguidos', 'Os gansos vencem se a raposa não puder se mexer. A raposa vence ao pegar 5 gansos'], helpTouch: ['Uma raposa contra 13 gansos num tabuleiro em forma de cruz', 'Toque numa peça e depois num ponto marcado', 'Os gansos andam um passo para a frente ou para o lado, nunca para trás', 'A raposa anda para qualquer lado e salta sobre um ganso para pegá-lo, até vários saltos seguidos', 'Os gansos vencem se a raposa não puder se mexer. A raposa vence ao pegar 5 gansos'], m_fox: 'Sou a raposa', m_geese: 'Sou os gansos', fox: 'Raposa', geese: 'Gansos', yourTurn: 'Sua vez', thinking: 'O computador está pensando…', foxTurn: 'Vez da raposa', geeseTurn: 'Vez dos gansos', caught: 'Pegos', left: 'Gansos', trapped: 'A raposa está presa!', stuck: 'Os gansos estão travados!', fiveCaught: 'A raposa pegou 5 gansos!', drawLimit: '160 lances sem vencedor — empate', stopHint: 'Salte de novo ou clique na raposa para parar', geeseLeft: 'Gansos restantes', geeseCaught: 'Gansos pegos', you: 'Você' },
    ru: { title: 'Лис на ферме', help: ['Один лис против 13 гусей на доске-крестике', 'Нажми на фигуру, потом на отмеченную точку (клавиатура: стрелки и пробел)', 'Гуси ходят на шаг вперёд или вбок — никогда назад', 'Лис ходит в любую сторону и перепрыгивает гуся, чтобы его поймать, можно несколько прыжков подряд', 'Гуси побеждают, если лису некуда ходить. Лис побеждает, поймав 5 гусей'], helpTouch: ['Один лис против 13 гусей на доске-крестике', 'Коснись фигуры, потом отмеченной точки', 'Гуси ходят на шаг вперёд или вбок — никогда назад', 'Лис ходит в любую сторону и перепрыгивает гуся, чтобы его поймать, можно несколько прыжков подряд', 'Гуси побеждают, если лису некуда ходить. Лис побеждает, поймав 5 гусей'], m_fox: 'Я лис', m_geese: 'Я гуси', fox: 'Лис', geese: 'Гуси', yourTurn: 'Твой ход', thinking: 'Компьютер думает…', foxTurn: 'Ход лиса', geeseTurn: 'Ход гусей', caught: 'Поймано', left: 'Гуси', trapped: 'Лис в ловушке!', stuck: 'Гусям некуда ходить!', fiveCaught: 'Лис поймал 5 гусей!', drawLimit: '160 ходов без победителя — ничья', stopHint: 'Прыгай ещё или нажми на лиса, чтобы остановиться', geeseLeft: 'Осталось гусей', geeseCaught: 'Поймано гусей', you: 'Ты' },
    de: { title: 'Der Hoffuchs', help: ['Ein Fuchs gegen 13 Gänse auf einem kreuzförmigen Brett', 'Klick eine Figur und dann einen markierten Punkt an (Tastatur: Pfeile und Leertaste)', 'Gänse gehen einen Schritt vor oder zur Seite — nie zurück', 'Der Fuchs geht in jede Richtung und springt über eine Gans, um sie zu fangen, auch mehrmals hintereinander', 'Die Gänse gewinnen, wenn der Fuchs nicht mehr ziehen kann. Der Fuchs gewinnt mit 5 gefangenen Gänsen'], helpTouch: ['Ein Fuchs gegen 13 Gänse auf einem kreuzförmigen Brett', 'Tippe eine Figur und dann einen markierten Punkt an', 'Gänse gehen einen Schritt vor oder zur Seite — nie zurück', 'Der Fuchs geht in jede Richtung und springt über eine Gans, um sie zu fangen, auch mehrmals hintereinander', 'Die Gänse gewinnen, wenn der Fuchs nicht mehr ziehen kann. Der Fuchs gewinnt mit 5 gefangenen Gänsen'], m_fox: 'Ich bin der Fuchs', m_geese: 'Ich bin die Gänse', fox: 'Fuchs', geese: 'Gänse', yourTurn: 'Du bist dran', thinking: 'Der Computer denkt nach…', foxTurn: 'Der Fuchs ist dran', geeseTurn: 'Die Gänse sind dran', caught: 'Gefangen', left: 'Gänse', trapped: 'Der Fuchs sitzt fest!', stuck: 'Die Gänse kommen nicht weiter!', fiveCaught: 'Der Fuchs hat 5 Gänse gefangen!', drawLimit: '160 Züge ohne Sieger — unentschieden', stopHint: 'Spring weiter oder klick den Fuchs, um anzuhalten', geeseLeft: 'Übrige Gänse', geeseCaught: 'Gefangene Gänse', you: 'Du' },
  };

  // ---------- מצב המשחק ----------
  const humanSide = g => (g.mode === 'fox' ? FOX : g.mode === 'geese' ? GOOSE : 0);
  const isHuman = (g, side) => g.mode === '2p' || side === humanSide(g);

  function beginTurn(g) {
    const S = g.s, P = S.P;
    S.moves = genMoves(P);
    S.sel = -1; S.partial = null;
    if (P.caught >= CATCH) return finish(g, FOX, 'fiveCaught');
    if (!S.moves.length) return finish(g, P.turn === FOX ? GOOSE : FOX, P.turn === FOX ? 'trapped' : 'stuck');
    if (P.ply >= LIMIT) return finish(g, 0, 'drawLimit');
    if (!isHuman(g, P.turn) && !g.demo) {
      if (!S.mind) S.mind = newMind(window.HumanBot ? HumanBot.Human.SKILLS[g.diff] : [0.2, 0.55, 0.9][g.diff]);
      const r = cpuThink(P, S.mind, S.last ? S.last.path[S.last.path.length - 1] : -1, LEVELS[g.diff]);
      S.think = { move: r.move, t0: g.time, wait: r.wait };
    }
  }
  function finish(g, winner, why) {
    const S = g.s;
    S.over = true; S.winner = winner; S.why = why; S.overT = g.time;
    if (g.demo) return;
    const P = S.P, txt = g.t(why);
    if (winner === 0) { g.end({ result: 'draw', score: null, text: txt }); return; }
    if (winner === FOX) g.after(0.1, () => g.sfx('power'));
    if (g.mode === '2p') {
      S.wins[winner === GOOSE ? 0 : 1]++;
      g.end({ winner: g.t(winner === FOX ? 'fox' : 'geese'), score: null, text: txt, delay: 1300 });
    } else if (winner === humanSide(g)) {
      g.end(winner === GOOSE ? { result: 'win', score: geeseLeft(P), scoreLabel: g.t('geeseLeft'), text: txt, delay: 1300 } : { result: 'win', score: P.caught, scoreLabel: g.t('geeseCaught'), text: txt, delay: 1300 });
    } else g.end({ result: 'lose', score: null, text: txt, delay: 1300 });
  }
  function commit(g, m, fromHuman) {
    const S = g.s;
    S.last = { path: m.path.slice() };
    const startHop = fromHuman && S.partial ? S.partial.hops : 0;
    play(S.P, m);
    S.anim = { m, hop: startHop, t: 0, dur: m.caps.length ? 13 : 10, popped: startHop };
    S.sel = -1; S.partial = null; S.moves = [];
  }
  function stepAnim(g) {
    const S = g.s, a = S.anim;
    if (!a) return;
    if (++a.t < a.dur) return;
    const m = a.m, i = a.hop;
    if (m.caps.length) {
      const c = m.caps[i];
      feathers(g, px(c), py(c));
      g.sfx('hit', { p: 1.2 + i * 0.15 }); g.shake(5);
      g.tone({ type: 'sawtooth', f: 520, f2: 300, dur: 0.12, vol: 0.06 });
      g.float(px(c), py(c) - 24, '🪶', { size: 26 });
      a.popped = i + 1;
    } else if (m.f) { g.sfx('move', { p: 0.8 }); } else { g.sfx('place'); g.tone({ type: 'sawtooth', f: 340, f2: 270, dur: 0.1, vol: 0.05 }); }
    a.hop++; a.t = 0;
    if (a.hop >= m.path.length - 1) { S.anim = null; beginTurn(g); }
  }

  // ----- קלט של אדם (עכבר, מגע, מקלדת, בוט) -----
  function movesFrom(S, sq) {
    const hops = S.partial ? S.partial.hops : 0;
    return S.moves.filter(m => m.path[hops] === sq && m.path.length > hops + 1 && (!S.partial || S.partial.list.includes(m)));
  }
  function targetsOf(S) {
    if (S.sel < 0) return [];
    const hops = S.partial ? S.partial.hops : 0, out = new Set();
    for (const m of movesFrom(S, S.sel)) out.add(m.path[hops + 1]);
    return [...out];
  }
  const canAct = g => { const S = g.s; return !S.over && !S.anim && !S.think && isHuman(g, S.P.turn) && g.state === 'play'; };
  function clickSq(g, sq) {
    const S = g.s;
    if (!canAct(g) || sq < 0) return;
    if (S.sel >= 0 && targetsOf(S).includes(sq)) { hopTo(g, sq); return; }
    if (S.partial) {
      if (sq === S.sel) { const done = S.partial.list.find(m => m.path.length === S.partial.hops + 1); if (done) commit(g, done, true); return; }
      g.sfx('error'); g.msg(g.t('stopHint'), 1100, '#ffe08a'); return;
    }
    const p = S.P.b[sq];
    if (p && p === S.P.turn) {
      if (movesFrom(S, sq).length) { S.sel = sq; g.sfx('click'); }
      else { S.sel = -1; S.nudge = { sq, t: 0 }; g.sfx('error'); }
    } else S.sel = -1;
  }
  function hopTo(g, sq) {
    const S = g.s, hops = S.partial ? S.partial.hops : 0;
    const list = movesFrom(S, S.sel).filter(m => m.path[hops + 1] === sq);
    const done = list.find(m => m.path.length === hops + 2);
    if (!list.some(m => m.path.length > hops + 2)) { commit(g, done, true); return; }
    // אפשר להמשיך לקפוץ: השועל מחכה במקום החדש
    S.partial = { hops: hops + 1, list, from: S.partial ? S.partial.from : S.sel };
    const c = list[0].caps[hops];
    feathers(g, px(c), py(c));
    g.sfx('hit', { p: 1.2 }); g.shake(4);
    g.msg(g.t('stopHint'), 1300, '#ffe08a');
    S.sel = sq;
  }
  function moveCursor(g, dx, dy) {
    const S = g.s;
    let r = ((S.cur / N) | 0) + dy, c = (S.cur % N) + dx;
    for (let k = 0; k < 7; k++) { if (okRC(r, c)) { S.cur = r * N + c; break; } r += dy; c += dx; }
    S.kbd = true; g.sfx('tick');
  }

  // ----- המחשב -----
  function stepCpu(g) {
    const S = g.s, th = S.think;
    if (!th || g.time - th.t0 < th.wait) return;
    S.think = null;
    if (th.move) commit(g, th.move, false);
  }
  // בוט לבדיקות: משחק את הצד של האדם דרך אותן לחיצות
  function botMove(g) {
    const S = g.s;
    if (!canAct(g) || g.frame % 10) return;
    if (!S.botPlan) {
      if (!S.botMind) S.botMind = newMind(0.6, 7);
      S.botPlan = cpuThink(S.P, S.botMind, -1, LEVELS[1]).move;
    }
    const m = S.botPlan, hops = S.partial ? S.partial.hops : 0;
    if (S.sel !== m.path[hops]) clickSq(g, m.path[hops]);
    else if (hops + 1 < m.path.length) clickSq(g, m.path[hops + 1]);
    else clickSq(g, S.sel);
    if (!S.partial && S.sel < 0 && S.P.turn !== (m.f ? FOX : GOOSE)) S.botPlan = null;
    if (S.anim || S.over) S.botPlan = null;
  }

  // ----- ציור הצד -----
  function drawPanel(g, ctx, S) {
    const x0 = 548, y0 = 40, w = 228, P = S.P, t = g.frame / 60;
    g.rr(ctx, x0, y0, w, 520, 22);
    ctx.fillStyle = 'rgba(20,50,25,.55)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.stroke();
    const turnFox = P.turn === FOX && !S.over, turnGeese = P.turn === GOOSE && !S.over;
    // השועל
    const fy = y0 + 92;
    if (turnFox) { ctx.fillStyle = 'rgba(255,200,90,.22)'; g.rr(ctx, x0 + 10, fy - 74, w - 20, 184, 18); ctx.fill(); }
    const foxMood = S.over ? (S.winner === FOX ? 1 : 2) : 0;
    drawFox(ctx, x0 + w / 2, fy - 18, 34, { t, mood: foxMood, hop: S.over && S.winner === FOX ? -Math.abs(Math.sin(t * 6)) * 8 : 0 });
    g.text(ctx, g.t('fox') + (g.mode !== '2p' && humanSide(g) === FOX ? ' · ' + g.t('you') : ''), x0 + w / 2, fy + 32, { size: 20, weight: 900, color: '#ffd7a8' });
    g.text(ctx, g.t('caught'), x0 + w / 2 + (g.rtl ? 22 : -22), fy + 58, { size: 17, weight: 700, color: '#fff', align: g.rtl ? 'left' : 'right' });
    g.text(ctx, P.caught + '/' + CATCH, x0 + w / 2 + (g.rtl ? 12 : -12), fy + 58, { size: 19, weight: 900, color: '#ffb347', align: g.rtl ? 'right' : 'left', dir: 'ltr' });
    for (let i = 0; i < CATCH; i++) {
      const cx = x0 + w / 2 + (i - 2) * 32, cy = fy + 86;
      ctx.fillStyle = i < P.caught ? '#ffb347' : 'rgba(255,255,255,.15)';
      g.circle(ctx, cx, cy, 11); ctx.fill();
      if (i < P.caught) g.text(ctx, '🪶', cx, cy + 1, { size: 13 });
    }
    // האווזים
    const gy = y0 + 330;
    if (turnGeese) { ctx.fillStyle = 'rgba(255,255,255,.16)'; g.rr(ctx, x0 + 10, gy - 72, w - 20, 182, 18); ctx.fill(); }
    const gm = S.over ? (S.winner === GOOSE ? 1 : 2) : 0;
    drawGoose(ctx, x0 + w / 2 - 34, gy - 16, 24, { t, mood: gm, look: 0.6 });
    drawGoose(ctx, x0 + w / 2 + 6, gy - 22, 28, { t: t + 1, mood: gm, look: 0.3 });
    drawGoose(ctx, x0 + w / 2 + 42, gy - 12, 22, { t: t + 2, mood: gm, look: -0.2 });
    g.text(ctx, g.t('geese') + (g.mode !== '2p' && humanSide(g) === GOOSE ? ' · ' + g.t('you') : ''), x0 + w / 2, gy + 34, { size: 20, weight: 900, color: '#ffffff' });
    for (let i = 0; i < 13; i++) {
      const cx = x0 + 32 + (i % 7) * 27, cy = gy + 66 + Math.floor(i / 7) * 26;
      ctx.fillStyle = i < geeseLeft(P) ? '#ffffff' : 'rgba(255,255,255,.14)';
      ctx.beginPath(); ctx.ellipse(cx, cy, 9, 7, 0, 0, TAU); ctx.fill();
      if (i < geeseLeft(P)) { ctx.fillStyle = '#ff9a1f'; ctx.beginPath(); ctx.moveTo(cx - 8, cy - 2); ctx.lineTo(cx - 13, cy); ctx.lineTo(cx - 8, cy + 2); ctx.fill(); }
    }
    // שורת תור
    let msg = '';
    if (!S.over) msg = g.mode === '2p' ? g.t(P.turn === FOX ? 'foxTurn' : 'geeseTurn') : isHuman(g, P.turn) ? g.t('yourTurn') : g.t('thinking');
    else msg = g.t(S.why);
    const pulse = S.think ? 0.6 + 0.4 * Math.sin(t * 6) : 1;
    g.rr(ctx, x0 + 12, y0 + 470, w - 24, 40, 14); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    g.text(ctx, msg, x0 + w / 2, y0 + 490, { size: 17, weight: 800, color: S.over ? '#ffe08a' : '#fff', alpha: pulse, maxW: w - 36 });
  }

  GK.register('fox-geese', {
    w: W, h: H, bg: '#3f8f3f', accent: '#ff9a4d',
    modes: [{ id: 'fox', label: 'm_fox' }, { id: 'geese', label: 'm_geese' }, '2p'],
    diffs: true, diffModes: ['fox', 'geese'],
    text: TEXT,

    setup(g) { g.s = { wins: [0, 0] }; },
    init(g) {
      const wins = g.s ? g.s.wins : [0, 0];
      const S = g.s = { wins, P: newPos(), moves: [], sel: -1, partial: null, anim: null, think: null, last: null, over: false, cur: 3 * N + 3, kbd: false, nudge: null, mind: null, botPlan: null, botMind: null };
      if (g.demo) {
        const rnd = g.seeded(9);
        for (let i = 0; i < 9; i++) { const ms = genMoves(S.P); if (!ms.length) break; const caps = ms.filter(m => m.caps.length); play(S.P, (caps.length ? caps : ms)[Math.floor(rnd() * (caps.length || ms.length))]); }
        S.moves = genMoves(S.P);
        return;
      }
      beginTurn(g);
    },
    step(g) {
      const S = g.s;
      if (S.nudge && ++S.nudge.t > 18) S.nudge = null;
      if (g.hit('ArrowLeft')) moveCursor(g, g.rtl ? -1 : -1, 0);
      if (g.hit('ArrowRight')) moveCursor(g, 1, 0);
      if (g.hit('ArrowUp')) moveCursor(g, 0, -1);
      if (g.hit('ArrowDown')) moveCursor(g, 0, 1);
      if (g.hit('Space') || g.hit('Enter') || g.hit('NumpadEnter')) { S.kbd = true; clickSq(g, S.cur); }
      stepAnim(g);
      if (!S.anim && !S.over) stepCpu(g);
      const P = S.P;
      if (g.mode === '2p') g.hud([[g.t('geese'), geeseLeft(P), '#ffffff'], [g.t('caught'), P.caught + '/' + CATCH, '#ffb347'], ['🏆', S.wins[0] + ' : ' + S.wins[1]]]);
      else g.hud([[g.t('left'), geeseLeft(P), '#ffffff'], [g.t('caught'), P.caught + '/' + CATCH, '#ffb347'], [g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]]);
    },
    bot(g) { botMove(g); },
    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      const sq = sqAt(p.x, p.y);
      if (type === 'down') { S.kbd = false; if (sq >= 0) S.cur = sq; clickSq(g, sq); }
      else if (type === 'move') {
        const can = canAct(g) && sq >= 0 && ((S.P.b[sq] === S.P.turn && movesFrom(S, sq).length) || targetsOf(S).includes(sq));
        g.canvas.style.cursor = can ? 'pointer' : 'default';
      }
    },
    draw(g, ctx, alpha) {
      const S = g.s, P = S.P, t = g.frame / 60 + (g.demo ? performance.now() / 1000 : 0);
      meadow(ctx, W, H, t);
      boardPatch(ctx, CX, CY, SP);
      if (S.last) {
        ctx.strokeStyle = 'rgba(255,240,120,.55)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); S.last.path.forEach((q, i) => (i ? ctx.lineTo(px(q), py(q)) : ctx.moveTo(px(q), py(q)))); ctx.stroke();
      }
      drawLines(ctx, px, py);
      const act = canAct(g);
      // אווזים שהשועל יכול לקפוץ עליהם עכשיו (רמז קטן כשתור השועל של אדם)
      const danger = new Set();
      if (act && P.turn === FOX && !S.partial) for (const m of S.moves) if (m.caps.length) danger.add(m.caps[0]);
      if (S.sel >= 0) { ctx.fillStyle = 'rgba(255,240,120,.5)'; g.circle(ctx, px(S.sel), py(S.sel), 30); ctx.fill(); }
      const a = S.anim, hide = new Set();
      if (a) hide.add(a.m.path[a.m.path.length - 1]);
      const pend = new Set(S.partial ? S.partial.list[0].caps.slice(0, S.partial.hops) : []);
      if (S.partial) hide.add(S.partial.from);
      for (let sq = 0; sq < NSQ; sq++) {
        const p = P.b[sq];
        if (!p || hide.has(sq) || pend.has(sq)) continue;
        let x = px(sq);
        if (S.nudge && S.nudge.sq === sq) x += Math.sin(S.nudge.t * 1.4) * 5 * (1 - S.nudge.t / 18);
        if (danger.has(sq)) { ctx.strokeStyle = `rgba(255,90,60,${0.45 + 0.3 * Math.sin(t * 6)})`; ctx.lineWidth = 4; g.circle(ctx, px(sq), py(sq), 28); ctx.stroke(); }
        if (p === GOOSE) drawGoose(ctx, x, py(sq), 25, { t, look: (sq % N) < 3 ? 0.4 : -0.4, mood: S.over ? (S.winner === GOOSE ? 1 : 2) : 0 });
        else drawFox(ctx, x, py(sq), 30, { t, mood: S.over ? (S.winner === FOX ? 1 : 2) : 0 });
      }
      if (S.partial) drawFox(ctx, px(S.sel), py(S.sel), 30, { t });
      if (a) {
        for (let i = a.popped; i < a.m.caps.length; i++) drawGoose(ctx, px(a.m.caps[i]), py(a.m.caps[i]), 25, { t, mood: 2 });
        const k = Math.min(1, (a.t + alpha) / a.dur), e = g.ease.inOut(k);
        const p1 = a.m.path[a.hop], p2 = a.m.path[Math.min(a.hop + 1, a.m.path.length - 1)];
        const x = px(p1) + (px(p2) - px(p1)) * e, y = py(p1) + (py(p2) - py(p1)) * e - Math.sin(k * Math.PI) * (a.m.caps.length ? 34 : 8);
        if (a.m.f) drawFox(ctx, x, y, 30, { t, mood: a.m.caps.length ? 1 : 0 }); else drawGoose(ctx, x, y, 25, { t });
      }
      if (act && S.sel >= 0) for (const to of targetsOf(S)) {
        const jump = Math.max(Math.abs(((to / N) | 0) - ((S.sel / N) | 0)), Math.abs((to % N) - (S.sel % N))) > 1;
        ctx.fillStyle = jump ? `rgba(255,120,70,${0.75 + 0.2 * Math.sin(t * 6)})` : `rgba(255,250,200,${0.7 + 0.2 * Math.sin(t * 6)})`;
        g.circle(ctx, px(to), py(to), jump ? 13 : 11); ctx.fill();
        ctx.strokeStyle = 'rgba(90,50,10,.6)'; ctx.lineWidth = 2; ctx.stroke();
      }
      if (S.kbd && act) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); g.circle(ctx, px(S.cur), py(S.cur), 32); ctx.stroke(); ctx.setLineDash([]); }
      if (S.think) {
        const sx = P.turn === FOX ? px(P.fox) : CX, sy = P.turn === FOX ? py(P.fox) - 50 : 40;
        for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * ((Math.floor(t * 3) % 3) === i)})`; g.circle(ctx, sx - 14 + i * 14, sy, 5); ctx.fill(); }
      }
      drawPanel(g, ctx, S);
    },
    destroy(g) { try { g.canvas.style.cursor = ''; } catch (e) {} },

    cover(ctx, w, h, k) {
      meadow(ctx, w, h, 0);
      const sp = 66, cx = 330, cy = 290;
      const X = sq => cx + ((sq % N) - 3) * sp, Y = sq => cy + (((sq / N) | 0) - 3) * sp;
      boardPatch(ctx, cx, cy, sp);
      drawLines(ctx, X, Y);
      const geese = [3, 9, 15, 17, 18, 19, 22, 24, 30, 31, 33];
      geese.forEach((sq, i) => drawGoose(ctx, X(sq), Y(sq), 25, { t: i, look: (sq % N) < 3 ? 0.5 : -0.5 }));
      // השועל באמצע קפיצה מעל אווז
      ctx.strokeStyle = 'rgba(255,240,120,.95)'; ctx.lineWidth = 6; ctx.setLineDash([12, 10]); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X(38), Y(38)); ctx.quadraticCurveTo(X(31) + 30, Y(31) - 70, X(24), Y(24) - 10); ctx.stroke(); ctx.setLineDash([]);
      drawFox(ctx, X(31) + 18, Y(31) - 46, 40, { t: 0.3, mood: 1 });
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      const rnd = k.seeded(4);
      for (let i = 0; i < 16; i++) { ctx.save(); ctx.translate(X(31) + (rnd() - 0.5) * 120, Y(31) - 20 + (rnd() - 0.5) * 80); ctx.rotate(rnd() * TAU); ctx.beginPath(); ctx.ellipse(0, 0, 9, 3.5, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      // דמויות גדולות בצד
      drawGoose(ctx, 740, 330, 86, { t: 0, mood: 2, look: -0.6 });
      drawFox(ctx, 760, 150, 70, { t: 0.5, mood: 1 });
      drawGoose(ctx, 860, 430, 60, { t: 2, mood: 0, look: -0.3 });
      const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.4, w / 2, h / 2, w * 0.7);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    },

    // לבדיקות בלבד
    dev: { TUNE, newPos, genMoves, play, undo, cpuThink, newMind, LEVELS, foxView, CATCH, LIMIT, FOX, GOOSE },
  });
})();
