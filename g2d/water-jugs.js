// ============================================================
//  מזיגה מדויקת — משחק 2D של URotation (המנוע: g2d/kit.js)
//  חידת "הכדים" (חידה עתיקה, נחלת הכלל): בכל כד אין סימנים באמצע, אז אי אפשר למזוג "קצת".
//  מוזגים מכד לכד עד שאחד מתרוקן או שהשני מתמלא, ממלאים מהברז ושופכים לניקוז,
//  עד שיש בדיוק את הכמות שהקקטוס הצמא מבקש. 30 שלבים.
//  כל שלב נבנה בזרע קבוע, והמינימום שלו מחושב בחיפוש לרוחב (BFS) על כל המצבים —
//  כך שלכל שלב יש פתרון בוודאות, והרמז תמיד מראה את הצעד הנכון.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600, COUNTER = 472, PIPE_Y = 112, LEVELS = 30;
  const U = GK.U;
  const WATER = '#3fa9f5', WATER_D = '#1f6fd1', WATER_HI = '#bfe6ff';
  const BTN = [{ id: 'hint', x: W - 78, y: 14, w: 62, h: 62, key: 'H' }, { id: 'restart', x: W - 152, y: 14, w: 62, h: 62, key: 'R' }];
  const BLOOM = ['#ff5fa2', '#ffd23f', '#ff7b54', '#b388ff', '#ff4d6d', '#ffffff'];

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ----- מצבים ופעולות -----
  // פעולה: { k: 'pour'|'fill'|'empty', i, j }
  function actions(caps, amts, tap, drain) {
    const out = [], n = caps.length;
    for (let i = 0; i < n; i++) {
      if (tap && amts[i] < caps[i]) out.push({ k: 'fill', i });
      if (drain && amts[i] > 0) out.push({ k: 'empty', i });
      for (let j = 0; j < n; j++) if (j !== i && amts[i] > 0 && amts[j] < caps[j]) out.push({ k: 'pour', i, j });
    }
    return out;
  }
  function apply(caps, amts, a) {
    const r = amts.slice();
    if (a.k === 'fill') r[a.i] = caps[a.i];
    else if (a.k === 'empty') r[a.i] = 0;
    else { const m = Math.min(r[a.i], caps[a.j] - r[a.j]); r[a.i] -= m; r[a.j] += m; }
    return r;
  }
  const keyOf = a => a.join(',');
  function goalMet(goal, amts) {
    if (goal.type === 'any') return amts.some(x => x === goal.amt);
    if (goal.type === 'jug') return amts[goal.i] === goal.amt;
    return goal.amts.every((x, i) => amts[i] === x);
  }
  // כל המצבים שאפשר להגיע אליהם, עם המרחק וההורה (לבניית שלבים)
  function explore(L) {
    const seen = new Map(), q = [L.start];
    seen.set(keyOf(L.start), 0);
    for (let h = 0; h < q.length; h++) {
      const s = q[h], d = seen.get(keyOf(s));
      for (const a of actions(L.caps, s, L.tap, L.drain)) {
        const ns = apply(L.caps, s, a), k = keyOf(ns);
        if (!seen.has(k)) { seen.set(k, d + 1); q.push(ns); }
      }
    }
    return { seen, states: q };
  }
  // הצעד הראשון בדרך הקצרה ביותר מהמצב הנוכחי אל המטרה
  function solve(L, amts) {
    if (goalMet(L.goal, amts)) return { d: 0, first: null };
    const seen = new Map([[keyOf(amts), null]]), q = [{ s: amts, first: null, d: 0 }];
    for (let h = 0; h < q.length; h++) {
      const cur = q[h];
      for (const a of actions(L.caps, cur.s, L.tap, L.drain)) {
        const ns = apply(L.caps, cur.s, a), k = keyOf(ns);
        if (seen.has(k)) continue;
        const first = cur.first || a;
        if (goalMet(L.goal, ns)) return { d: cur.d + 1, first };
        seen.set(k, 1); q.push({ s: ns, first, d: cur.d + 1 });
      }
    }
    return { d: -1, first: null };
  }

  // ----- בניית השלבים -----
  // [כדים, ברז וניקוז?, סוג מטרה, מינימום-צעדים מ, עד, טווח קיבולת]
  function tierOf(n) {
    if (n <= 4) return { jugs: 2, tap: 1, goal: 'any', lo: 2 + Math.floor((n - 1) / 2), hi: 4, cap: [2, 7] };
    if (n <= 9) return { jugs: 2, tap: 1, goal: n % 2 ? 'jug' : 'any', lo: 4 + Math.floor((n - 5) / 2), hi: 8, cap: [3, 11] };
    if (n <= 15) return { jugs: 3, tap: 0, goal: n % 3 === 0 ? 'any' : 'split', lo: 3 + Math.floor((n - 10) / 1.5), hi: 10, cap: [3, 12] };
    if (n <= 21) return { jugs: 3, tap: 1, goal: n % 2 ? 'jug' : 'any', lo: 5 + Math.floor((n - 16) / 2), hi: 10, cap: [2, 12] };
    if (n <= 26) return { jugs: 3, tap: n % 2, goal: 'split', lo: 7 + Math.floor((n - 22) / 2), hi: 13, cap: [3, 13] };
    return { jugs: 4, tap: 0, goal: n % 2 ? 'split' : 'jug', lo: 9 + Math.floor((n - 27) / 2), hi: 16, cap: [2, 12] };
  }
  const cache = {};
  function buildLevel(n) {
    if (cache[n]) return cache[n];
    const T = tierOf(n);
    for (let a = 0; a < 1500; a++) {
      const R = rng(n * 7919 + a * 131 + 5), lo = Math.max(2, T.lo - Math.floor(a / 250));
      const caps = [];
      while (caps.length < T.jugs) {
        const c = T.cap[0] + Math.floor(R() * (T.cap[1] - T.cap[0] + 1));
        if (!caps.includes(c)) caps.push(c);
      }
      caps.sort((x, y) => y - x);
      if (!T.tap && caps[0] > caps.slice(1).reduce((s, x) => s + x, 0) + 2) continue;
      let start = caps.map(() => 0);
      if (!T.tap) start[0] = caps[0];
      else if (T.jugs >= 3 && R() < 0.4) start[0] = caps[0];
      const L0 = { caps, tap: !!T.tap, drain: !!T.tap, start };
      const ex = explore(L0);
      // מועמדים למטרה עם המינימום שלהם
      const best = new Map();
      for (const s of ex.states) {
        const d = ex.seen.get(keyOf(s));
        if (T.goal === 'split') {
          const k = keyOf(s), nz = s.filter(x => x > 0).length;
          if (nz < 2) continue;
          const pretty = (new Set(s.filter(x => x > 0)).size < nz ? 2 : 0) - (s.filter(x => x === 1).length > 1 ? 2 : 0);
          if (!best.has(k)) best.set(k, { goal: { type: 'split', amts: s.slice() }, d, score: pretty });
        } else if (T.goal === 'jug') {
          s.forEach((v, i) => { if (v > 0 && v !== caps[i] && v !== start[i]) { const k = i + ':' + v; if (!best.has(k) || best.get(k).d > d) best.set(k, { goal: { type: 'jug', i, amt: v }, d, score: 0 }); } });
        } else {
          for (const v of new Set(s)) {
            if (v <= 0 || caps.includes(v) || start.includes(v)) continue;
            const k = 'a' + v;
            if (!best.has(k) || best.get(k).d > d) best.set(k, { goal: { type: 'any', amt: v }, d, score: 0 });
          }
        }
      }
      const want = lo + Math.floor(R() * 2);
      let pick = null;
      for (const c of best.values()) {
        if (c.d < lo || c.d > T.hi) continue;
        const cost = Math.abs(c.d - want) - c.score;
        if (!pick || cost < pick.cost) pick = Object.assign({ cost }, c);
      }
      if (!pick) continue;
      return (cache[n] = { caps, tap: L0.tap, drain: L0.drain, start, goal: pick.goal, min: pick.d });
    }
    return (cache[n] = { caps: [5, 3], tap: true, drain: true, start: [0, 0], goal: { type: 'any', amt: 4 }, min: 6 });
  }

  // ----- מצב משחק -----
  function makeState(g, L) {
    const n = L.caps.length;
    const S = {
      L, n, amts: L.start.slice(), shown: L.start.slice(), steps: 0, hints: 0, min: L.min,
      sel: -1, cur: 0, kbd: false, drag: null, anim: null, hint: null, won: false, winT: 0, t: 0, botT: 0,
      hoverBtn: null, press: null, pressT: 0, jug: [], intro: 0, bloom: 0, sad: 0, drops: [],
    };
    const maxCap = Math.max(...L.caps);
    S.uh = Math.min(30, 286 / maxCap);
    const span = 570 / n;
    for (let i = 0; i < n; i++) {
      const cap = L.caps[i], w = Math.min(108, 44 + cap * 6, span - 34);
      const x = 66 + (i + 0.5) * span;
      S.jug.push({ x, hx: x, y: COUNTER, ang: 0, w, ih: cap * S.uh, lift: 0, wob: 0 });
    }
    return S;
  }
  const jugTop = (S, i) => COUNTER - 8 - S.jug[i].ih;
  function jugAt(S, x, y) {
    for (let i = 0; i < S.n; i++) {
      const J = S.jug[i];
      if (x >= J.x - J.w / 2 - 12 && x <= J.x + J.w / 2 + 12 && y >= jugTop(S, i) - 24 && y <= COUNTER + 40) return i;
    }
    return -1;
  }
  const faucetAt = (S, x, y) => { if (!S.L.tap) return -1; for (let i = 0; i < S.n; i++) if (Math.hypot(x - S.jug[i].x, y - (PIPE_Y + 14)) < 34) return i; return -1; };
  const drainAt = (S, x, y) => { if (!S.L.drain) return -1; for (let i = 0; i < S.n; i++) if (Math.hypot(x - S.jug[i].x, y - 552) < 28) return i; return -1; };
  const btnAt = (x, y) => BTN.find(b => x >= b.x - 5 && x <= b.x + b.w + 5 && y >= b.y - 5 && y <= b.y + b.h + 5) || null;

  // ----- פעולות השחקן -----
  function act(g, a) {
    const S = g.s, L = S.L;
    if (S.won || S.anim) return false;
    const legal = actions(L.caps, S.amts, L.tap, L.drain).some(b => b.k === a.k && b.i === a.i && b.j === a.j);
    if (!legal) {
      S.jug[a.i].wob = 1; g.sfx('error');
      if (a.k === 'pour') g.msg(g.t(S.amts[a.i] === 0 ? 'emptyJug' : 'fullJug'), 1100, '#ffd0d0');
      return false;
    }
    const to = apply(L.caps, S.amts, a);
    S.anim = { a, t: 0, from: S.amts.slice(), to, dur: a.k === 'pour' ? 78 : 52 };
    S.amts = to; S.steps++; S.sel = -1; S.hint = null;
    if (a.k === 'pour') g.sfx('whoosh');
    else if (a.k === 'fill') g.tone({ f: 300, f2: 520, dur: 0.12, type: 'triangle', vol: 0.12 });
    else g.sfx('whoosh');
    hud(g);
    return true;
  }
  function select(g, i) {
    const S = g.s;
    if (S.won || S.anim || i < 0) return;
    S.cur = i;
    if (S.sel < 0) {
      if (S.amts[i] === 0) { S.jug[i].wob = 1; g.sfx('error'); g.msg(g.t('emptyJug'), 1100, '#ffd0d0'); return; }
      S.sel = i; g.sfx('click');
    } else if (S.sel === i) { S.sel = -1; g.sfx('tick'); }
    else act(g, { k: 'pour', i: S.sel, j: i });
  }
  function hint(g) {
    const S = g.s;
    if (S.won || S.anim) return;
    const r = solve(S.L, S.amts);
    if (!r.first) return;
    S.hint = Object.assign({ t: 0 }, r.first);
    S.sel = -1; S.hints++;
    g.sfx('power');
    g.msg(g.t('left', { n: r.d }), 1400);
  }
  function press(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (b.id === 'restart') { g.sfx('click'); g.start(g.level); }
    else hint(g);
  }
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level], [g.t('steps'), S.steps], [g.t('goal'), S.min]]);
  }
  function finishAction(g) {
    const S = g.s;
    S.anim = null;
    if (goalMet(S.L.goal, S.amts)) {
      S.won = true; S.winT = 0;
      let stars = S.steps <= S.min ? 3 : S.steps <= S.min + 2 ? 2 : 1;
      if (S.hints > 0) stars = Math.min(stars, 2);
      if (!g.demo) g.completeLevel(stars, { text: g.t('result', { n: S.steps, m: S.min }), delay: 1500 });
    }
  }

  // ----- אנימציה -----
  // נקודת המזיגה (הפיה) של כד מוטה, בעולם
  function spout(S, i) {
    const J = S.jug[i], dir = J.ang >= 0 ? 1 : -1, c = Math.cos(J.ang), s = Math.sin(J.ang);
    const lx = dir * (J.w / 2 + 6), ly = -(J.ih + 12);
    return { x: J.x + lx * c - ly * s, y: J.y + lx * s + ly * c };
  }
  function stepWorld(g, S) {
    S.t++;
    if (S.intro < 60) S.intro++;
    if (S.pressT > 0) S.pressT--;
    for (let i = 0; i < S.n; i++) {
      const J = S.jug[i];
      if (J.wob > 0) J.wob = Math.max(0, J.wob - 0.05);
      const wantLift = S.sel === i ? 16 : 0;
      J.lift += (wantLift - J.lift) * 0.25;
    }
    const A = S.anim;
    if (A) {
      A.t++;
      const a = A.a, ph = A.t / A.dur;
      if (a.k === 'pour') {
        const J = S.jug[a.i], B = S.jug[a.j], dir = B.x > J.x ? 1 : -1;
        const homeX = J.hx;
        const ang = dir * 1.0, c = Math.cos(ang), s = Math.sin(ang);
        const lx = dir * (J.w / 2 + 6), ly = -(J.ih + 12);
        const tx = B.x - dir * B.w * 0.15 - (lx * c - ly * s), ty = jugTop(S, a.j) - 44 - (lx * s + ly * c);
        const k = ph < 0.25 ? U.ease.inOut(ph / 0.25) : ph < 0.78 ? 1 : 1 - U.ease.inOut((ph - 0.78) / 0.22);
        J.x = U.lerp(homeX, tx, k); J.y = U.lerp(COUNTER, ty, k); J.ang = ang * Math.min(1, k * 1.2);
        const f = U.clamp((ph - 0.3) / 0.42, 0, 1);
        S.shown[a.i] = U.lerp(A.from[a.i], A.to[a.i], f); S.shown[a.j] = U.lerp(A.from[a.j], A.to[a.j], f);
        A.flow = f > 0 && f < 1;
        if (A.flow && S.t % 3 === 0) { g.burst(B.x + U.rnd(-8, 8), surfaceY(S, a.j), { n: 2, color: [WATER_HI, '#ffffff'], speed: 2.2, life: 16, gravity: 0.15, spread: 1.6, dir: -Math.PI / 2 }); if (S.t % 12 === 0) g.tone({ f: U.rnd(500, 900), dur: 0.05, vol: 0.05 }); }
        if (A.t === Math.round(A.dur * 0.3)) g.sfx('splash');
        if (A.t >= A.dur) { J.x = homeX; J.y = COUNTER; J.ang = 0; }
      } else if (a.k === 'fill') {
        const f = U.clamp((ph - 0.12) / 0.7, 0, 1);
        S.shown[a.i] = U.lerp(A.from[a.i], A.to[a.i], f);
        A.flow = f > 0 && f < 1;
        if (A.t === 7) g.sfx('splash');
        if (A.flow && S.t % 3 === 0) g.burst(S.jug[a.i].x + U.rnd(-6, 6), surfaceY(S, a.i), { n: 2, color: [WATER_HI, '#ffffff'], speed: 2.2, life: 16, gravity: 0.15, spread: 1.6, dir: -Math.PI / 2 });
      } else {
        // פקק נשלף: המים יורדים במערבולת לניקוז שמתחת לכד
        const J = S.jug[a.i], f = U.clamp((ph - 0.1) / 0.75, 0, 1);
        S.shown[a.i] = U.lerp(A.from[a.i], A.to[a.i], U.ease.in(f));
        A.flow = f > 0 && f < 1;
        if (A.t % 9 === 1 && A.flow) g.tone({ f: U.rnd(140, 220), f2: 90, dur: 0.12, type: 'sine', vol: 0.12 });
        if (A.flow && S.t % 4 === 0) g.burst(J.hx + U.rnd(-10, 10), 548, { n: 2, color: [WATER_HI, WATER], speed: 1.6, life: 16, gravity: 0.05 });
      }
      if (A.t >= A.dur) { S.shown = S.amts.slice(); finishAction(g); }
    }
    if (S.hint) { S.hint.t++; if (S.hint.t > 300) S.hint = null; }
    if (S.won) {
      S.winT++;
      S.bloom = Math.min(1, S.bloom + 0.03);
      if (S.winT === 10) { g.sfx('win'); g.burst(722, 330, { n: 30, color: BLOOM, speed: 4, life: 46, gravity: 0.06 }); }
      if (S.winT % 30 === 15 && S.winT < 120) g.burst(U.rnd(120, 680), U.rnd(160, 320), { n: 16, color: BLOOM, speed: 3.5, life: 40, gravity: 0.08, shape: 'square', size: 6 });
    }
  }
  // גובה פני המים בעולם (בכד זקוף)
  const surfaceY = (S, i) => S.jug[i].y - 8 - S.shown[i] * S.uh;

  // ----- בוט: עושה את הצעד הקצר ביותר, דרך אותן לחיצות של שחקן -----
  function botStep(g) {
    const S = g.s;
    if (!S || S.won || S.anim || ++S.botT < (g.demo ? 40 : 10)) return;
    S.botT = 0;
    const r = solve(S.L, S.amts), a = r.first;
    if (!a) return;
    if (a.k === 'pour') { if (S.sel !== a.i) { if (S.sel >= 0) select(g, S.sel); select(g, a.i); } else select(g, a.j); }
    else act(g, a);
  }

  // ----- ציור -----
  function drawBackdrop(ctx, w, h) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#bfe9ff'); gr.addColorStop(0.7, '#e8f7ff'); gr.addColorStop(1, '#e8f7ff');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // אריחי קיר
    ctx.strokeStyle = 'rgba(120,170,210,.25)'; ctx.lineWidth = 2;
    for (let y = 0; y < h * 0.8; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (let y = 0; y < h * 0.8; y += 40) for (let x = ((y / 40) % 2) * 30; x < w; x += 60) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 40); ctx.stroke(); }
    // חלון עם שמש
    U.rr(ctx, w * 0.36, h * 0.06, w * 0.22, h * 0.2, 14); ctx.fillStyle = '#fff'; ctx.fill();
    const sk = ctx.createLinearGradient(0, h * 0.07, 0, h * 0.25); sk.addColorStop(0, '#7cc8ff'); sk.addColorStop(1, '#d8f1ff');
    U.rr(ctx, w * 0.37, h * 0.075, w * 0.2, h * 0.17, 10); ctx.fillStyle = sk; ctx.fill();
    ctx.fillStyle = '#ffe066'; U.circle(ctx, w * 0.51, h * 0.13, h * 0.03); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(w * 0.468, h * 0.075, 5, h * 0.17); ctx.fillRect(w * 0.37, h * 0.155, w * 0.2, 5);
  }
  function drawCounter(ctx, y, w, h) {
    const gr = ctx.createLinearGradient(0, y, 0, h);
    gr.addColorStop(0, '#d9a066'); gr.addColorStop(0.12, '#b97a45'); gr.addColorStop(1, '#8a552c');
    ctx.fillStyle = gr; ctx.fillRect(0, y, w, h - y);
    ctx.fillStyle = '#f0c48c'; ctx.fillRect(0, y, w, 7);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(0, y + 7, w, 4);
  }
  function drawPipe(ctx, S) {
    if (!S.L.tap) return;
    const xe = S.jug[S.n - 1].x;
    ctx.fillStyle = '#8f9aa6'; U.rr(ctx, -10, PIPE_Y - 11, xe + 20, 22, 11); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(0, PIPE_Y - 7, xe, 4);
    for (let i = 0; i < S.n; i++) {
      const x = S.jug[i].x, A = S.anim, on = A && A.a.k === 'fill' && A.a.i === i;
      const hot = S.hint && S.hint.k === 'fill' && S.hint.i === i;
      ctx.save();
      if (hot) { ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 20 + Math.sin(S.t * 0.2) * 10; }
      ctx.fillStyle = '#a7b3bf'; U.rr(ctx, x - 16, PIPE_Y - 16, 32, 32, 8); ctx.fill();
      ctx.fillStyle = '#7c8794'; U.rr(ctx, x - 7, PIPE_Y + 10, 14, 30, 4); ctx.fill();
      ctx.fillStyle = '#5f6b78'; U.rr(ctx, x - 10, PIPE_Y + 34, 20, 8, 3); ctx.fill();
      ctx.restore();
      // הידית
      ctx.save(); ctx.translate(x, PIPE_Y - 16); ctx.rotate(on ? Math.PI / 2 : 0);
      ctx.fillStyle = '#e5484d'; U.rr(ctx, -20, -5, 40, 10, 5); ctx.fill();
      U.circle(ctx, 0, 0, 7); ctx.fillStyle = '#b8262b'; ctx.fill();
      ctx.restore();
    }
  }
  function drawStream(ctx, x0, y0, x1, y1, t, wide) {
    ctx.save();
    ctx.lineCap = 'round';
    const gr = ctx.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, WATER_HI); gr.addColorStop(1, WATER);
    ctx.strokeStyle = gr; ctx.lineWidth = wide || 10; ctx.globalAlpha = 0.92;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    const n = 8;
    for (let k = 1; k <= n; k++) { const u = k / n; ctx.lineTo(U.lerp(x0, x1, u) + Math.sin(t * 0.5 + k) * 1.6, U.lerp(y0, y1, u * u * 0.4 + u * 0.6)); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.setLineDash([6, 10]); ctx.lineDashOffset = -t * 3;
    ctx.beginPath(); ctx.moveTo(x0 - 2, y0); ctx.lineTo(x1 - 2, y1); ctx.stroke();
    ctx.restore();
  }
  // שטח מצולע (נוסחת השרוך)
  function polyArea(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(a) / 2; }
  function clipBelow(poly, yc) {   // החלק של המצולע שמתחת לקו y = yc (y גדל למטה)
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ia = a[1] >= yc, ib = b[1] >= yc;
      if (ia) out.push(a);
      if (ia !== ib) { const u = (yc - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * u, yc]); }
    }
    return out;
  }
  function drawJug(g, ctx, S, i, o) {
    const J = S.jug[i], cap = S.L.caps[i], amt = S.shown[i], w = J.w, ih = J.ih, uh = S.uh;
    let x = J.x, y = J.y - J.lift;
    if (J.wob > 0) x += Math.sin(J.wob * 28) * 7 * J.wob;
    const sel = S.sel === i, hot = S.hint && S.hint.t < 300 && ((S.hint.k === 'pour' && (S.hint.i === i || S.hint.j === i)) || (S.hint.k === 'empty' && S.hint.i === i));
    // צל
    if (J.ang === 0) { ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(J.x, COUNTER + 3, w * 0.55, 7, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.save();
    ctx.translate(x, y); ctx.rotate(J.ang);
    const iw = w - 10, top = -8 - ih;
    // ידית
    ctx.strokeStyle = 'rgba(200,230,250,.9)'; ctx.lineWidth = 7;
    const hx = -w / 2;
    ctx.beginPath(); ctx.moveTo(hx + 2, top + ih * 0.2); ctx.bezierCurveTo(hx - 26, top + ih * 0.2, hx - 26, top + ih * 0.7, hx + 2, top + ih * 0.72); ctx.stroke();
    // הזכוכית מאחור
    U.rr(ctx, -w / 2, top - 6, w, ih + 14, 12);
    ctx.fillStyle = 'rgba(225,245,255,.45)'; ctx.fill();
    // המים — פני המים נשארים ישרים בעולם גם כשהכד מוטה
    if (amt > 0.001) {
      ctx.save();
      U.rr(ctx, -iw / 2, top, iw, ih + 2, 8); ctx.clip();
      const c = Math.cos(J.ang), s = Math.sin(J.ang);
      const rect = [[-iw / 2, top], [iw / 2, top], [iw / 2, -6], [-iw / 2, -6]].map(([px, py]) => [px * c - py * s, px * s + py * c]);
      const want = amt * uh * iw;
      let lo = Math.min(...rect.map(p => p[1])) - 1, hi = Math.max(...rect.map(p => p[1])) + 1;
      for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (polyArea(clipBelow(rect, m)) > want) lo = m; else hi = m; }
      const sy = (lo + hi) / 2;
      ctx.rotate(-J.ang);
      const lg = ctx.createLinearGradient(0, sy, 0, sy + ih + 40);
      lg.addColorStop(0, WATER); lg.addColorStop(1, WATER_D);
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.moveTo(-500, sy);
      for (let xx = -500; xx <= 500; xx += 10) ctx.lineTo(xx, sy + Math.sin(xx * 0.08 + S.t * 0.12 + i) * (J.ang ? 1 : 1.8));
      ctx.lineTo(500, 500); ctx.lineTo(-500, 500); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-500, sy - 1, 1000, 3);
      const A = S.anim;
      if (A && A.flow && A.a.k === 'empty' && A.a.i === i) {   // מערבולת
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2.5;
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(0, sy + 4, iw * (0.12 + k * 0.1), 4 + k * 2, 0, S.t * 0.3 + k, S.t * 0.3 + k + 3.6); ctx.stroke(); }
      }
      // בועות
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      const depth = Math.max(10, -6 - sy);
      for (let k = 0; k < 4; k++) { const bx = ((k * 37 + i * 13) % (iw - 16)) - iw / 2 + 8, by = -8 - ((S.t * (0.5 + k * 0.17) + k * 40) % depth); if (by > sy + 4) { U.circle(ctx, bx, by, 2 + (k % 2)); ctx.fill(); } }
      ctx.restore();
    }
    // קווי ליטרים
    ctx.strokeStyle = 'rgba(40,90,140,.35)'; ctx.lineWidth = 2;
    for (let k = 1; k < cap; k++) { const ly = -8 - k * uh; ctx.beginPath(); ctx.moveTo(iw / 2 - 12, ly); ctx.lineTo(iw / 2, ly); ctx.stroke(); }
    // הזכוכית מלפנים
    U.rr(ctx, -w / 2, top - 6, w, ih + 14, 12);
    ctx.lineWidth = sel || hot ? 5 : 3.5;
    ctx.strokeStyle = sel ? '#ffb703' : hot ? 'rgba(255,210,63,' + (0.6 + Math.sin(S.t * 0.2) * 0.4).toFixed(2) + ')' : 'rgba(90,150,200,.85)';
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; U.rr(ctx, -w / 2 + 7, top + 4, 7, ih * 0.75, 4); ctx.fill();
    // שפה ופיה
    ctx.fillStyle = 'rgba(160,205,235,.95)'; U.rr(ctx, -w / 2 - 4, top - 10, w + 8, 8, 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w / 2 + 2, top - 10); ctx.lineTo(w / 2 + 14, top - 16); ctx.lineTo(w / 2 + 4, top - 2); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (o && o.noLabels) return;
    // הכמות על הכד
    if (J.ang === 0) {
      const r = Math.min(19, 11 + ih * 0.04), cy = y - 8 - Math.min(ih / 2, Math.max(r + 6, ih * 0.3));
      ctx.save(); ctx.globalAlpha = 0.92;
      U.circle(ctx, J.x, cy, r); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#7fb8e3'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
      g.text(ctx, String(Math.round(amt)), J.x, cy + 1, { size: r * 1.25, weight: 900, color: '#1d5f9e', dir: 'ltr' });
    }
  }
  function drawLabels(g, ctx, S) {
    for (let i = 0; i < S.n; i++) {
      const J = S.jug[i], x = J.hx;
      const tag = g.t('cap', { n: S.L.caps[i] });
      U.rr(ctx, x - 34, COUNTER + 16, 68, 26, 13); ctx.fillStyle = '#fff6e0'; ctx.fill(); ctx.strokeStyle = '#a2652f'; ctx.lineWidth = 2; ctx.stroke();
      g.text(ctx, tag, x, COUNTER + 30, { size: 15, weight: 800, color: '#6b3f1d' });
      if (S.kbd && S.cur === i && !S.won) {
        ctx.save(); ctx.globalAlpha = 0.6 + Math.sin(S.t * 0.15) * 0.3; ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(x, COUNTER + 46); ctx.lineTo(x - 12, COUNTER + 60); ctx.lineTo(x + 12, COUNTER + 60); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      if (S.L.drain) {
        const hot = S.hint && S.hint.k === 'empty' && S.hint.i === i;
        const bx = x, by = 552;
        ctx.save();
        if (hot) { ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 18 + Math.sin(S.t * 0.2) * 8; }
        U.circle(ctx, bx, by, 21); ctx.fillStyle = '#5b6f86'; ctx.fill(); ctx.strokeStyle = '#2f3e50'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#c9d6e3'; ctx.lineWidth = 2.5;
        for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(bx - 11, by + k * 6); ctx.lineTo(bx + 11, by + k * 6); ctx.stroke(); }
        ctx.fillStyle = '#9fd4ff'; ctx.beginPath(); ctx.moveTo(bx, by - 17); ctx.quadraticCurveTo(bx + 7, by - 8, bx, by - 6); ctx.quadraticCurveTo(bx - 7, by - 8, bx, by - 17); ctx.fill();
      }
    }
  }
  function drawGoalTags(g, ctx, S) {
    const G = S.L.goal;
    if (G.type === 'any') return;
    for (let i = 0; i < S.n; i++) {
      const v = G.type === 'jug' ? (i === G.i ? G.amt : null) : G.amts[i];
      if (v == null) continue;
      const x = S.jug[i].hx, y = jugTop(S, i) - 34;
      const ok = Math.round(S.shown[i]) === v;
      ctx.save(); ctx.translate(x, Math.max(y, PIPE_Y + 64));
      U.rr(ctx, -26, -16, 52, 30, 10); ctx.fillStyle = ok ? '#4cc96b' : '#ffffff'; ctx.fill();
      ctx.strokeStyle = ok ? '#2a8a45' : '#ff8a3d'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = ok ? '#4cc96b' : '#ffffff'; ctx.beginPath(); ctx.moveTo(-7, 13); ctx.lineTo(7, 13); ctx.lineTo(0, 22); ctx.closePath(); ctx.fill();
      g.text(ctx, String(v), 0, -1, { size: 20, weight: 900, color: ok ? '#ffffff' : '#e3641a', dir: 'ltr' });
      ctx.restore();
    }
  }
  function drawCactus(ctx, x, y, s, t, bloom, happy) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const bob = happy ? Math.abs(Math.sin(t * 0.15)) * -8 : Math.sin(t * 0.04) * 1.5;
    // עציץ
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 4, 44, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d0603a'; ctx.beginPath(); ctx.moveTo(-40, -50); ctx.lineTo(40, -50); ctx.lineTo(30, 0); ctx.lineTo(-30, 0); ctx.closePath(); ctx.fill();
    U.rr(ctx, -46, -62, 92, 16, 6); ctx.fillStyle = '#e57a50'; ctx.fill();
    ctx.translate(0, bob);
    // גוף
    const body = ctx.createLinearGradient(-30, 0, 30, 0);
    body.addColorStop(0, '#3e9b4f'); body.addColorStop(0.5, '#6fd07a'); body.addColorStop(1, '#3a8f48');
    ctx.fillStyle = body;
    U.rr(ctx, -28, -160, 56, 104, 28); ctx.fill();
    // זרועות
    const wave = happy ? Math.sin(t * 0.3) * 0.4 : 0;
    ctx.save(); ctx.translate(-26, -100); ctx.rotate(-wave);
    U.rr(ctx, -30, -6, 32, 18, 9); ctx.fill(); U.rr(ctx, -30, -40, 18, 44, 9); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(26, -112); ctx.rotate(wave);
    U.rr(ctx, -2, -6, 30, 18, 9); ctx.fill(); U.rr(ctx, 10, -34, 18, 36, 9); ctx.fill(); ctx.restore();
    // קוצים
    ctx.strokeStyle = 'rgba(255,255,220,.8)'; ctx.lineWidth = 1.5;
    for (let k = 0; k < 9; k++) { const px = -18 + (k % 3) * 18, py = -146 + Math.floor(k / 3) * 30; ctx.beginPath(); ctx.moveTo(px - 3, py); ctx.lineTo(px + 3, py - 4); ctx.stroke(); }
    // פנים
    ctx.fillStyle = '#1f3b24';
    if (happy) { ctx.lineWidth = 3; ctx.strokeStyle = '#1f3b24'; for (const ex of [-11, 11]) { ctx.beginPath(); ctx.arc(ex, -118, 5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
    else { U.circle(ctx, -11, -120, 4.5); ctx.fill(); U.circle(ctx, 11, -120, 4.5); ctx.fill(); ctx.fillStyle = '#fff'; U.circle(ctx, -12, -122, 1.6); ctx.fill(); U.circle(ctx, 10, -122, 1.6); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,120,140,.55)'; U.circle(ctx, -18, -108, 5); ctx.fill(); U.circle(ctx, 18, -108, 5); ctx.fill();
    ctx.strokeStyle = '#1f3b24'; ctx.lineWidth = 2.5; ctx.beginPath();
    if (happy) ctx.arc(0, -108, 8, 0.15, Math.PI - 0.15); else ctx.arc(0, -100, 5, Math.PI + 0.4, -0.4);
    ctx.stroke();
    // פרח
    if (bloom > 0.02) {
      const r = 16 * bloom;
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + t * 0.01; ctx.fillStyle = k % 2 ? '#ff5fa2' : '#ff8cc6'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.8, -164 + Math.sin(a) * r * 0.8, r * 0.6, r * 0.38, a, 0, Math.PI * 2); ctx.fill(); }
      U.circle(ctx, 0, -164, r * 0.45); ctx.fillStyle = '#ffd23f'; ctx.fill();
    }
    ctx.restore();
  }
  function drawBubble(g, ctx, S) {
    const G = S.L.goal, x = 712, y = 196;
    const lines = G.type === 'any' ? [g.t('needAny', { n: G.amt }), g.t('anyJug')] : G.type === 'jug' ? [g.t('needJug', { n: G.amt }), g.t('markJug')] : [g.t('needSplit'), g.t('byTags')];
    ctx.save();
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#7bb3d9'; ctx.lineWidth = 3;
    U.rr(ctx, x - 84, y - 56, 168, 92, 18); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 2, y + 34); ctx.lineTo(x + 20, y + 34); ctx.lineTo(x + 8, y + 56); ctx.closePath(); ctx.fill();
    ctx.restore();
    g.text(ctx, lines[0], x, y - 22, { size: 22, weight: 900, color: '#1d5f9e', maxW: 156 });
    g.text(ctx, lines[1], x, y + 12, { size: 15, weight: 700, color: '#4f7fa6', maxW: 156 });
  }
  function drawHintArrow(ctx, S) {
    const h = S.hint;
    if (!h || h.k !== 'pour' || h.t > 300) return;
    const A = S.jug[h.i], B = S.jug[h.j], y0 = jugTop(S, h.i) - 30, y1 = jugTop(S, h.j) - 30;
    const top = Math.min(y0, y1) - 60;
    ctx.save(); ctx.globalAlpha = 0.65 + Math.sin(S.t * 0.2) * 0.3;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.moveTo(A.x, y0); ctx.quadraticCurveTo((A.x + B.x) / 2, top, B.x, y1); ctx.stroke();
    const ang = Math.atan2(y1 - top, B.x - (A.x + B.x) / 2);
    ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.moveTo(B.x + Math.cos(ang) * 6, y1 + Math.sin(ang) * 6);
    ctx.lineTo(B.x + Math.cos(ang + 2.5) * 22, y1 + Math.sin(ang + 2.5) * 22);
    ctx.lineTo(B.x + Math.cos(ang - 2.5) * 22, y1 + Math.sin(ang - 2.5) * 22);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawIcon(ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'restart') {
      ctx.lineWidth = s * 0.14;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.34, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.34, ay = Math.sin(a) * s * 0.34;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.2, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.2); ctx.lineTo(ax - s * 0.03, ay + s * 0.12); ctx.closePath(); ctx.fill();
    } else {
      U.circle(ctx, 0, -s * 0.08, s * 0.26); ctx.fill();
      ctx.fillRect(-s * 0.12, s * 0.12, s * 0.24, s * 0.11);
      U.rr(ctx, -s * 0.1, s * 0.26, s * 0.2, s * 0.07, s * 0.03); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; U.circle(ctx, -s * 0.09, -s * 0.15, s * 0.07); ctx.fill();
    }
    ctx.restore();
  }
  function drawButton(g, ctx, S, b) {
    const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 3 : 0;
    U.rr(ctx, b.x, b.y + 5, b.w, b.h, 18); ctx.fillStyle = 'rgba(20,60,100,.22)'; ctx.fill();
    U.rr(ctx, b.x, b.y + dy, b.w, b.h, 18);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#ffffff' : '#f4fbff'); gr.addColorStop(1, hot ? '#b9e3ff' : '#cfe9fb');
    ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = '#4f8fc0'; ctx.lineWidth = 3; ctx.stroke();
    drawIcon(ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 5), b.w * 0.62, '#2b6a9c');
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 10 + dy, { size: 12, weight: 800, color: '#4f8fc0' });
  }
  function drawScene(g, ctx, S, o) {
    o = o || {};
    if (!o.noBack) drawBackdrop(ctx, W, H);
    drawCounter(ctx, COUNTER, W, H);
    drawCactus(ctx, 722, COUNTER + 2, 0.72, S.t, S.bloom, S.won);
    drawPipe(ctx, S);
    const A = S.anim;
    // זרם מהברז
    if (A && A.flow && A.a.k === 'fill') { const J = S.jug[A.a.i]; drawStream(ctx, J.x, PIPE_Y + 42, J.x, surfaceY(S, A.a.i), S.t, 12); }
    // הכד שמוזג מצויר אחרון (מעל השני)
    const order = [];
    for (let i = 0; i < S.n; i++) if (!(A && A.a.i === i && A.a.k === 'pour')) order.push(i);
    if (A && A.a.k === 'pour') order.push(A.a.i);
    if (A && A.flow && A.a.k === 'empty') { const x = S.jug[A.a.i].hx; drawStream(ctx, x, COUNTER + 10, x, 538, S.t, 8); }
    if (!o.noLabels) drawLabels(g, ctx, S);
    for (const i of order) {
      if (A && A.flow && A.a.k === 'pour' && i === A.a.i) {
        const sp = spout(S, i);
        if (A.a.k === 'pour') drawStream(ctx, sp.x, sp.y, S.jug[A.a.j].x - (sp.x < S.jug[A.a.j].x ? -1 : 1) * 4, surfaceY(S, A.a.j), S.t, 9);
      }
      drawJug(g, ctx, S, i, o);
    }
    if (!o.noLabels) { drawGoalTags(g, ctx, S); drawHintArrow(ctx, S); }
  }

  const T = {
    he: { title: 'מזיגה מדויקת', help: ['הקקטוס צמא — אבל רוצה כמות מדויקת של מים!', 'לחץ על כד ואז על כד אחר כדי למזוג (או גרור). מוזגים עד שאחד מתרוקן או שהשני מתמלא', 'ברז — ממלא כד עד הסוף. ניקוז — שופך הכול', 'מקלדת: חצים ורווח, F — מילוי, E — שפיכה, H — רמז, R — מההתחלה'], helpTouch: ['הקקטוס צמא — אבל רוצה כמות מדויקת של מים!', 'הקש על כד ואז על כד אחר כדי למזוג (או גרור)', 'ברז — ממלא כד עד הסוף. ניקוז — שופך הכול', 'כמה שפחות צעדים = יותר כוכבים'], steps: 'צעדים', goal: 'מינימום', result: 'צעדים: {n} · המינימום: {m}', cap: '{n} ל׳', needAny: 'בדיוק {n} ליטר!', anyJug: 'בכד כלשהו', needJug: '{n} ליטר', markJug: 'בכד המסומן', needSplit: 'חלקו את המים', byTags: 'בדיוק לפי התגיות', emptyJug: 'הכד הזה ריק', fullJug: 'הכד הזה כבר מלא', left: 'עוד {n} צעדים לפתרון' },
    en: { title: 'Perfect Pour', help: ['The cactus is thirsty — but wants an exact amount of water!', 'Click a jug, then another jug to pour (or drag). You pour until one is empty or the other is full', 'Tap — fills a jug to the top. Drain — empties it', 'Keys: arrows and Space, F — fill, E — empty, H — hint, R — restart'], helpTouch: ['The cactus is thirsty — but wants an exact amount of water!', 'Tap a jug, then another jug to pour (or drag)', 'Tap — fills a jug to the top. Drain — empties it', 'Fewer steps = more stars'], steps: 'Steps', goal: 'Minimum', result: 'Steps: {n} · Minimum: {m}', cap: '{n} L', needAny: 'Exactly {n} L!', anyJug: 'in any jug', needJug: '{n} litres', markJug: 'in the marked jug', needSplit: 'Share the water', byTags: 'exactly as the tags say', emptyJug: 'That jug is empty', fullJug: 'That jug is already full', left: '{n} steps to go' },
    ar: { title: 'الصبّ الدقيق', help: ['الصبار عطشان — لكنه يريد كمية دقيقة من الماء!', 'انقر إبريقاً ثم إبريقاً آخر للصب (أو اسحب). تصب حتى يفرغ أحدهما أو يمتلئ الآخر', 'الصنبور يملأ الإبريق حتى آخره، والمصرف يفرغه', 'المفاتيح: الأسهم والمسافة، F ملء، E تفريغ، H تلميح، R من جديد'], helpTouch: ['الصبار عطشان — لكنه يريد كمية دقيقة من الماء!', 'المس إبريقاً ثم إبريقاً آخر للصب (أو اسحب)', 'الصنبور يملأ الإبريق حتى آخره، والمصرف يفرغه', 'خطوات أقل = نجوم أكثر'], steps: 'الخطوات', goal: 'الأدنى', result: 'الخطوات: {n} · الحد الأدنى: {m}', cap: '{n} ل', needAny: '{n} لتر بالضبط!', anyJug: 'في أي إبريق', needJug: '{n} لتر', markJug: 'في الإبريق المعلَّم', needSplit: 'قسّموا الماء', byTags: 'تماماً كما في البطاقات', emptyJug: 'هذا الإبريق فارغ', fullJug: 'هذا الإبريق ممتلئ', left: 'باقي {n} خطوات' },
    es: { title: 'Vertido Perfecto', help: ['El cactus tiene sed, ¡pero quiere una cantidad exacta de agua!', 'Haz clic en una jarra y luego en otra para verter (o arrastra). Viertes hasta que una se vacía o la otra se llena', 'Grifo: llena la jarra hasta arriba. Desagüe: la vacía', 'Teclas: flechas y Espacio, F llenar, E vaciar, H pista, R reiniciar'], helpTouch: ['El cactus tiene sed, ¡pero quiere una cantidad exacta de agua!', 'Toca una jarra y luego otra para verter (o arrastra)', 'Grifo: llena la jarra hasta arriba. Desagüe: la vacía', 'Menos pasos = más estrellas'], steps: 'Pasos', goal: 'Mínimo', result: 'Pasos: {n} · Mínimo: {m}', cap: '{n} L', needAny: '¡Justo {n} L!', anyJug: 'en cualquier jarra', needJug: '{n} litros', markJug: 'en la jarra marcada', needSplit: 'Reparte el agua', byTags: 'como dicen las etiquetas', emptyJug: 'Esa jarra está vacía', fullJug: 'Esa jarra ya está llena', left: 'Faltan {n} pasos' },
    fr: { title: 'Versage Parfait', help: ['Le cactus a soif, mais il veut une quantité exacte d’eau !', 'Clique une cruche, puis une autre pour verser (ou glisse). On verse jusqu’à ce que l’une soit vide ou l’autre pleine', 'Robinet : remplit la cruche à ras bord. Évier : la vide', 'Clavier : flèches et Espace, F remplir, E vider, H indice, R recommencer'], helpTouch: ['Le cactus a soif, mais il veut une quantité exacte d’eau !', 'Touche une cruche puis une autre pour verser (ou glisse)', 'Robinet : remplit la cruche à ras bord. Évier : la vide', 'Moins d’étapes = plus d’étoiles'], steps: 'Étapes', goal: 'Minimum', result: 'Étapes : {n} · Minimum : {m}', cap: '{n} L', needAny: 'Pile {n} L !', anyJug: 'dans une cruche', needJug: '{n} litres', markJug: 'dans la cruche marquée', needSplit: 'Partage l’eau', byTags: 'comme sur les étiquettes', emptyJug: 'Cette cruche est vide', fullJug: 'Cette cruche est déjà pleine', left: 'Encore {n} étapes' },
    pt: { title: 'Despejo Perfeito', help: ['O cacto está com sede, mas quer uma quantidade exata de água!', 'Clique numa jarra e depois noutra para despejar (ou arraste). Despeja até uma esvaziar ou a outra encher', 'Torneira: enche a jarra até o topo. Ralo: esvazia', 'Teclas: setas e Espaço, F encher, E esvaziar, H dica, R recomeçar'], helpTouch: ['O cacto está com sede, mas quer uma quantidade exata de água!', 'Toque numa jarra e depois noutra para despejar (ou arraste)', 'Torneira: enche a jarra até o topo. Ralo: esvazia', 'Menos passos = mais estrelas'], steps: 'Passos', goal: 'Mínimo', result: 'Passos: {n} · Mínimo: {m}', cap: '{n} L', needAny: 'Exatos {n} L!', anyJug: 'em qualquer jarra', needJug: '{n} litros', markJug: 'na jarra marcada', needSplit: 'Divida a água', byTags: 'como dizem as etiquetas', emptyJug: 'Essa jarra está vazia', fullJug: 'Essa jarra já está cheia', left: 'Faltam {n} passos' },
    ru: { title: 'Точная заливка', help: ['Кактус хочет пить, но ему нужно точное количество воды!', 'Нажми на кувшин, потом на другой, чтобы перелить (или перетащи). Льём, пока один не опустеет или другой не наполнится', 'Кран наполняет кувшин доверху. Слив — выливает всё', 'Клавиши: стрелки и пробел, F — налить, E — вылить, H — подсказка, R — заново'], helpTouch: ['Кактус хочет пить, но ему нужно точное количество воды!', 'Коснись кувшина, потом другого, чтобы перелить (или перетащи)', 'Кран наполняет кувшин доверху. Слив — выливает всё', 'Меньше шагов — больше звёзд'], steps: 'Шаги', goal: 'Минимум', result: 'Шагов: {n} · Минимум: {m}', cap: '{n} л', needAny: 'Ровно {n} л!', anyJug: 'в любом кувшине', needJug: '{n} литра', markJug: 'в отмеченном кувшине', needSplit: 'Раздели воду', byTags: 'точно как на ярлыках', emptyJug: 'Этот кувшин пуст', fullJug: 'Этот кувшин уже полон', left: 'Осталось шагов: {n}' },
    de: { title: 'Genau Gegossen', help: ['Der Kaktus hat Durst — aber er will eine genaue Menge Wasser!', 'Klicke einen Krug, dann einen anderen zum Gießen (oder ziehen). Gegossen wird, bis einer leer oder der andere voll ist', 'Hahn: füllt den Krug bis oben. Abfluss: leert ihn', 'Tasten: Pfeile und Leertaste, F füllen, E leeren, H Tipp, R neu'], helpTouch: ['Der Kaktus hat Durst — aber er will eine genaue Menge Wasser!', 'Tippe einen Krug, dann einen anderen zum Gießen (oder ziehen)', 'Hahn: füllt den Krug bis oben. Abfluss: leert ihn', 'Weniger Schritte = mehr Sterne'], steps: 'Schritte', goal: 'Minimum', result: 'Schritte: {n} · Minimum: {m}', cap: '{n} l', needAny: 'Genau {n} l!', anyJug: 'in irgendeinem Krug', needJug: '{n} Liter', markJug: 'im markierten Krug', needSplit: 'Teile das Wasser', byTags: 'genau wie auf den Schildern', emptyJug: 'Dieser Krug ist leer', fullJug: 'Dieser Krug ist schon voll', left: 'Noch {n} Schritte' },
  };

  let demoL = null;
  GK.register('water-jugs', {
    w: W, h: H, bg: '#cfeaff', accent: '#3fa9f5',
    levels: LEVELS,
    text: T,

    init(g) {
      if (g.demo) {
        if (!demoL) demoL = { caps: [8, 5, 3], tap: false, drain: false, start: [8, 0, 0], goal: { type: 'split', amts: [4, 4, 0] }, min: 7 };
        g.s = makeState(g, demoL);
        return;
      }
      g.s = makeState(g, buildLevel(g.level));
      hud(g);
    },
    step(g) { stepWorld(g, g.s); hud(g); },
    idle(g) {
      const S = g.s;
      if (!S) return;
      stepWorld(g, S);
      if (g.state === 'menu') { botStep(g); if (S.won && S.winT > 160) g.s = makeState(g, demoL); }
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.won || e.repeat) return;
      if (c === 'KeyR') { press(g, BTN[1]); return; }
      if (c === 'KeyH') { press(g, BTN[0]); return; }
      const dig = /^(Digit|Numpad)([1-9])$/.exec(c);
      if (dig) { const i = +dig[2] - 1; if (i < S.n) { S.kbd = true; select(g, i); } return; }
      if (c === 'ArrowLeft' || c === 'KeyA' || c === 'ArrowRight' || c === 'KeyD') {
        if (!S.kbd) { S.kbd = true; return; }
        S.cur = U.clamp(S.cur + (c === 'ArrowLeft' || c === 'KeyA' ? -1 : 1), 0, S.n - 1);
        g.sfx('tick'); return;
      }
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') { if (!S.kbd) { S.kbd = true; return; } select(g, S.cur); return; }
      if (c === 'KeyF' || c === 'ArrowUp' || c === 'KeyW') { if (S.L.tap) { S.kbd = true; S.sel = -1; act(g, { k: 'fill', i: S.cur }); } return; }
      if (c === 'KeyE' || c === 'ArrowDown' || c === 'KeyS' || c === 'Backspace' || c === 'Delete') { if (S.L.drain) { S.kbd = true; S.sel = -1; act(g, { k: 'empty', i: S.cur }); } }
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        const b = btnAt(p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        if (p.kind === 'mouse') S.kbd = false;
        const D = S.drag;
        if (D && p.down) {
          if (!D.moving && Math.hypot(p.x - D.x0, p.y - D.y0) > 14) D.moving = true;
          if (D.moving && !S.anim) { const J = S.jug[D.i]; J.x = p.x; J.y = Math.min(COUNTER, p.y + J.ih / 2); }
        }
        return;
      }
      if (type === 'down') {
        const b = btnAt(p.x, p.y);
        if (b) { press(g, b); return; }
        if (S.won || S.anim) return;
        const f = faucetAt(S, p.x, p.y);
        if (f >= 0) { S.sel = -1; S.cur = f; act(g, { k: 'fill', i: f }); return; }
        const d = drainAt(S, p.x, p.y);
        if (d >= 0) { S.sel = -1; S.cur = d; act(g, { k: 'empty', i: d }); return; }
        const i = jugAt(S, p.x, p.y);
        if (i < 0) { S.sel = -1; return; }
        if (S.sel >= 0 && S.sel !== i) { select(g, i); return; }
        S.drag = { i, x0: p.x, y0: p.y, moving: false, wasSel: S.sel === i };
        if (S.sel < 0) select(g, i);
        return;
      }
      if (type === 'up') {
        const D = S.drag;
        S.drag = null;
        if (!D) return;
        const J = S.jug[D.i];
        if (D.moving) {
          J.x = J.hx; J.y = COUNTER;
          let tgt = -1;
          for (let k = 0; k < S.n; k++) if (k !== D.i && Math.abs(p.x - S.jug[k].x) < S.jug[k].w / 2 + 30) tgt = k;
          if (tgt >= 0 && S.sel === D.i) select(g, tgt);
          else S.sel = -1;
        } else if (D.wasSel) { S.sel = -1; g.sfx('tick'); }
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawScene(g, ctx, S);
      drawBubble(g, ctx, S);
      if (g.demo) return;
      for (const b of BTN) drawButton(g, ctx, S, b);
    },

    cover(ctx, w, h, k) {
      const L = { caps: [8, 5, 3], tap: true, drain: false, start: [6, 2, 0], goal: { type: 'split', amts: [4, 4, 0] }, min: 0 };
      const S = makeState(k, L);
      S.t = 40;
      const sc = h / H;
      drawBackdrop(ctx, w, h);
      drawCounter(ctx, COUNTER * sc, w, h);
      ctx.save(); ctx.translate((w - W * sc) / 2 + 20, 0); ctx.scale(sc, sc);
      S.anim = { a: { k: 'pour', i: 1, j: 2 }, t: 40, dur: 78, flow: true, from: [6, 2, 0], to: [6, 0, 2] };
      const J = S.jug[1], B = S.jug[2];
      J.ang = 1.15; J.x = B.x - 120; J.y = COUNTER - 150;
      S.shown = [6, 1.2, 0.8];
      S.bloom = 1;
      drawScene(k, ctx, S, { noBack: true, noLabels: true });
      ctx.restore();
    },

    devInfo: g => 'caps=' + g.s.L.caps.join('/') + ' tap=' + (g.s.L.tap ? 1 : 0) + ' goal=' + JSON.stringify(g.s.L.goal) + ' min=' + g.s.min + ' steps=' + g.s.steps,
    dev: { buildLevel, solve, explore, actions, apply },
  });
})();
