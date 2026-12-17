// ============================================================
//  ריבועים במחברת — משחק 2D של URotation (המנוע: g2d/kit.js)
//  משחק העיפרון הקלאסי "נקודות וריבועים": מותחים קו בין שתי נקודות. מי שסוגר ריבוע — מקבל אותו
//  ומשחק שוב. נגד המחשב (3 רמות; ב"קשה" הוא נזהר מלמסור ריבועים ומשתמש בטריק השרשרת) או 2 שחקנים.
//  לפני כל סיבוב בוחרים גודל לוח.
// ============================================================
(function () {
  'use strict';
  const SIZES = [[3, 3], [4, 4], [5, 5], [6, 6]];
  const PEN = ['#2f6fdc', '#e0483e'];
  const TINT = ['rgba(47,111,220,.16)', 'rgba(224,72,62,.16)'];
  const BX = 34, BY = 40, BW = 524, BH = 524;

  // ----- הלוח: קווים אופקיים ואנכיים במערך אחד -----
  function makeBoard(C, R) {
    const nH = (R + 1) * C, nV = R * (C + 1);
    const B = { C, R, nH, n: nH + nV, line: new Int8Array(nH + nV).fill(-1), owner: new Int8Array(C * R).fill(-1), sides: new Uint8Array(C * R), left: C * R };
    B.adj = [];
    for (let id = 0; id < B.n; id++) {
      const a = [];
      if (id < nH) { const r = Math.floor(id / C), c = id % C; if (r > 0) a.push((r - 1) * C + c); if (r < R) a.push(r * C + c); }
      else { const k = id - nH, r = Math.floor(k / (C + 1)), c = k % (C + 1); if (c > 0) a.push(r * C + c - 1); if (c < C) a.push(r * C + c); }
      B.adj.push(a);
    }
    B.boxLines = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) B.boxLines.push([r * C + c, (r + 1) * C + c, nH + r * (C + 1) + c, nH + r * (C + 1) + c + 1]);
    return B;
  }
  function clone(B) { return Object.assign({}, B, { line: Int8Array.from(B.line), owner: Int8Array.from(B.owner), sides: Uint8Array.from(B.sides) }); }
  // מותח קו; מחזיר כמה ריבועים נסגרו
  function play(B, id, p) {
    if (B.line[id] >= 0) return -1;
    B.line[id] = p;
    let k = 0;
    for (const b of B.adj[id]) if (++B.sides[b] === 4) { B.owner[b] = p; B.left--; k++; }
    return k;
  }
  function ends(B, id) {
    const C = B.C;
    if (id < B.nH) { const r = Math.floor(id / C), c = id % C; return [c, r, c + 1, r]; }
    const k = id - B.nH, r = Math.floor(k / (C + 1)), c = k % (C + 1);
    return [c, r, c, r + 1];
  }
  const free = B => { const o = []; for (let i = 0; i < B.n; i++) if (B.line[i] < 0) o.push(i); return o; };
  const captures = B => free(B).filter(id => B.adj[id].some(b => B.sides[b] === 3));
  const safeMoves = B => free(B).filter(id => B.adj[id].every(b => B.sides[b] < 2));
  // כמה ריבועים היריב יאסוף ברצף אם ייקח כל מה שאפשר
  function greedy(B, p) {
    let n = 0;
    for (let guard = 0; guard < 200; guard++) { const c = captures(B); if (!c.length) break; n += play(B, c[0], p); }
    return n;
  }
  function sacrifice(B, id, me) { const X = clone(B); play(X, id, me); return greedy(X, 1 - me); }

  // ----- המחשב -----
  // כיול הרמות: cap = סיכוי לקחת ריבוע פתוח, safe = סיכוי לבחור קו בטוח, endGood = סיכוי למסור בסוף את השרשרת הקטנה (אחרת קו אקראי),
  // trick = סיכוי להשתמש בטריק השרשרת. קל מפספס הרבה, בינוני כמעט לא מפספס אבל טועה בסוף, קשה טועה לפעמים בסוף
  const LEVELS = [
    { cap: 0.9, safe: 0.8, endGood: 0, trick: 0 },
    { cap: 1, safe: 0.9, endGood: 0.3, trick: 0 },
    { cap: 1, safe: 1, endGood: 0.7, trick: 0.6 },
  ];
  function cpuMove(B, me, lvl, R) {
    const lv = LEVELS[lvl], cap = captures(B), safe = safeMoves(B);
    const pick = a => a[Math.floor(R() * a.length)];
    if (cap.length && R() < lv.cap) {
      if (R() < lv.trick && !safe.filter(id => !cap.includes(id)).length) {
        // טריק השרשרת: כששני ריבועים אחרונים נשארו בשרשרת, משאירים אותם ליריב כדי לשמור על השליטה
        const X = clone(B), chain = greedy(X, me), rest = X.left;
        if (chain === 2 && rest >= 3 && cap.length === 1) {
          const L = cap[0], A = B.adj[L].find(b => B.sides[b] === 3), Bb = B.adj[L].find(b => b !== A);
          if (Bb !== undefined && B.sides[Bb] === 2) {
            const far = B.boxLines[Bb].find(id => id !== L && B.line[id] < 0);
            if (far !== undefined && B.adj[far].every(b => b === Bb || B.sides[b] < 2)) return far;
          }
        }
      }
      return pick(cap);
    }
    if (safe.length && R() < lv.safe) return pick(safe);
    const all = free(B);
    if (R() >= lv.endGood) return pick(all);
    let best = [], bv = 1e9;
    for (const id of all) { const v = sacrifice(B, id, me); if (v < bv) { bv = v; best = [id]; } else if (v === bv) best.push(id); }
    return pick(best);
  }

  // ----- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) -----
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק (HumanBot.Human.SKILLS[g.diff]).
  // זמן מחשבה: H.ponder(מספר הקווים הפנויים) — יותר אפשרויות = יותר זמן; אכילה נוספת ברצף = הפסקה קצרה.
  // טעויות של אדם ולא הגרלות: דבר "קיים" בשבילו רק אם שם לב אליו לפני שסיים לחשוב — זמן אקראי שממוצעו
  // H.glance × look × המרחק (בריבועים) מהקו האחרון שנמתח, כי שם העיניים שלו. cap = ריבוע פתוח לאכילה,
  // third = לשים לב שהקו שבחר הוא צלע שלישית (מוסר ריבוע), end = לספור שרשראות בסוף ולמסור את הקטנה,
  // trick = מכיר את טריק השרשרת (רק גיימר). אם human.js חסר — cpuMove הרגיל.
  // נמדד מול ילד-מדמה Human(0.6) בלוח 4x4/5x5 (tools/hb-c/dots.js): הילד מנצח קל ~77%, בינוני ~50%, קשה ~28%
  const HLEVELS = [
    { cap: 0.6, third: 1.4, end: 3, trick: false },
    { cap: 0.35, third: 1.2, end: 2.5, trick: false },
    { cap: 0.3, third: 0.85, end: 1.3, trick: true },
  ];
  const QUICK = { base: 0.25, max: 0.9 };   // המשך אכילה ברצף: הפסקה קצרה
  function newMind(diff, seed) { return { L: HLEVELS[diff], H: new HumanBot.Human(HumanBot.Human.SKILLS[diff], seed) }; }
  // כמה ריבועים בין הקו id לקו last (לפחות 1)
  function farOf(B, id, last) {
    if (last < 0) return 2;
    let d = 9;
    for (const a of B.adj[id]) for (const b of B.adj[last]) d = Math.min(d, Math.max(Math.abs(a % B.C - b % B.C), Math.abs(((a / B.C) | 0) - ((b / B.C) | 0))));
    return Math.max(1, d + 1);
  }
  // תור של אדם: { id, wait }. last = הקו האחרון שנמתח, again = ממשיך אחרי שסגר ריבוע
  function humanMove(B, me, mind, last, again) {
    const H = mind.H, L = mind.L, all = free(B);
    const T = again ? H.ponder(1, QUICK) : H.ponder(all.length);
    const sees = (look, far) => H.exponential(H.glance * look * far) <= T;
    const out = id => ({ id, wait: T });
    // ריבוע פתוח: לוקח את זה ששם לב אליו ראשון
    let cap = captures(B).map(id => ({ id, t: H.exponential(H.glance * L.cap * farOf(B, id, last)) })).filter(x => x.t <= T);
    cap.sort((a, b) => a.t - b.t);
    const safe = safeMoves(B);
    if (cap.length) {
      if (L.trick && !safe.length && sees(L.end, 1)) {
        // טריק השרשרת: כששני ריבועים אחרונים נשארו בשרשרת, משאירים אותם ליריב כדי לשמור על השליטה
        const X = clone(B), chain = greedy(X, me), rest = X.left, c1 = captures(B);
        if (chain === 2 && rest >= 3 && c1.length === 1) {
          const Lc = c1[0], A = B.adj[Lc].find(b => B.sides[b] === 3), Bb = B.adj[Lc].find(b => b !== A);
          if (Bb !== undefined && B.sides[Bb] === 2) {
            const far = B.boxLines[Bb].find(id => id !== Lc && B.line[id] < 0);
            if (far !== undefined && B.adj[far].every(b => b === Bb || B.sides[b] < 2)) return out(far);
          }
        }
      }
      return out(cap[0].id);
    }
    // מחפש קו: עובר על קווים בסדר אקראי. קו שסוגר ריבוע — לוקח. צלע שלישית — מוותר עליו רק אם שם לב
    if (safe.length) {
      const order = all.slice();
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(H.uniform() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
      for (const id of order) {
        if (B.adj[id].some(b => B.sides[b] === 3)) return out(id);
        if (B.adj[id].every(b => B.sides[b] < 2) || !sees(L.third, 1)) return out(id);
      }
      return out(safe[Math.floor(H.uniform() * safe.length)]);
    }
    // אין קו בטוח: מי שסופר את השרשראות מוסר את הקטנה, אחרת קו אקראי
    if (!sees(L.end, 1)) return out(all[Math.floor(H.uniform() * all.length)]);
    if (captures(B).length) return out(captures(B)[0]);   // מי שסופר שרשראות רואה גם ריבוע פתוח
    let best = [], bv = 1e9;
    for (const id of all) { const v = sacrifice(B, id, me); if (v < bv) { bv = v; best = [id]; } else if (v === bv) best.push(id); }
    return out(best[Math.floor(H.uniform() * best.length)]);
  }

  // ----- מצב -----
  function newRound(g, size) {
    const [C, R] = SIZES[size];
    const S = g.s;
    S.size = size; S.B = makeBoard(C, R); S.phase = 'play';
    S.sp = Math.floor(Math.min(BW / C, BH / R, 112));
    S.ox = Math.round(BX + (BW - S.sp * C) / 2); S.oy = Math.round(BY + (BH - S.sp * R) / 2);
    S.anim = new Float32Array(S.B.n); S.boxA = new Float32Array(C * R);
    S.cur = 0; S.hover = -1; S.kbd = false; S.last = -1; S.think = 0; S.over = false;
    S.turn = S.starter; if (!g.demo) S.starter = 1 - S.starter;
    S.mind = !g.demo && S.vsCpu && window.HumanBot ? newMind(g.diff) : null;
    if (!g.demo && S.vsCpu && S.turn === 1) cpuBegin(g, false);
    if (!g.demo && !S.vsCpu) g.msg(g.t('starts', { name: nameOf(g, S.turn) }), 1100, PEN[S.turn]);
    hud(g);
  }
  function nameOf(g, p) { const S = g.s; return p === 0 ? (S.vsCpu ? g.t('you') : g.t('p1')) : (S.vsCpu ? g.t('cpu') : g.t('p2')); }
  const humanTurn = g => g.s.phase === 'play' && !g.s.over && (!g.s.vsCpu || g.s.turn === 0);
  function scoreOf(B, p) { let n = 0; for (const o of B.owner) if (o === p) n++; return n; }

  function draw1(g, id) {
    const S = g.s, B = S.B;
    if (S.over || B.line[id] >= 0) return false;
    const p = S.turn, k = play(B, id, p);
    S.last = id; S.anim[id] = 0.001;
    g.tone({ f: 260 + Math.random() * 60, f2: 520, dur: 0.09, type: 'triangle', vol: 0.09 });
    g.noise({ f: 3000, f2: 1200, dur: 0.08, vol: 0.05, filter: 'bandpass' });
    if (k > 0) {
      for (const b of B.adj[id]) if (B.owner[b] === p && S.boxA[b] === 0) {
        S.boxA[b] = 0.001;
        const x = S.ox + (b % B.C + 0.5) * S.sp, y = S.oy + (Math.floor(b / B.C) + 0.5) * S.sp;
        g.burst(x, y, { n: 12, color: [PEN[p], '#ffd166', '#ffffff'], speed: 3, life: 30, gravity: 0.05 });
        g.float(x, y - S.sp * 0.2, '+1', { color: PEN[p], size: 26 });
      }
      g.sfx('score', { p: 1 + Math.min(6, scoreOf(B, p)) * 0.03 });
      if (B.left === 0) { finish(g); hud(g); return true; }
    } else S.turn = 1 - p;
    if (S.vsCpu && S.turn === 1) cpuBegin(g, k > 0);
    hud(g);
    return true;
  }
  // תור המחשב מתחיל: האדם-בוט מחליט עכשיו (הלוח לא משתנה בזמן שהוא חושב) ומחכה את זמן המחשבה שלו
  function cpuBegin(g, again) {
    const S = g.s;
    S.plan = S.mind ? humanMove(S.B, 1, S.mind, S.last, again) : null;
    S.think = S.plan ? S.plan.wait : again ? 0.45 : 0.6 + Math.random() * 0.35;
  }
  function finish(g) {
    const S = g.s, B = S.B, a = scoreOf(B, 0), b = scoreOf(B, 1);
    S.over = true;
    if (g.demo) return;
    const txt = nameOf(g, 0) + ' ' + a + ' : ' + b + ' ' + nameOf(g, 1);
    g.after(1.2, () => {
      if (S.vsCpu) {
        if (a > b) { S.streak++; g.save('streak' + g.diff, S.streak); g.end({ result: 'win', score: S.streak, scoreLabel: g.t('streak'), text: txt }); }
        else if (a < b) { S.streak = 0; g.save('streak' + g.diff, 0); g.end({ result: 'lose', score: null, text: txt + ' · ' + g.t('tip') }); }
        else g.end({ result: 'draw', score: null, text: txt });
      } else if (a === b) g.end({ result: 'draw', score: null, text: txt });
      else g.end({ winner: nameOf(g, a > b ? 0 : 1), score: null, text: txt });
    });
  }
  function hud(g) {
    const S = g.s;
    if (g.demo || !S.B) return;
    const a = scoreOf(S.B, 0), b = scoreOf(S.B, 1);
    const items = [[nameOf(g, 0), a, PEN[0]], [nameOf(g, 1), b, PEN[1]]];
    if (S.vsCpu) items.push([g.t('streak'), S.streak]);
    g.hud(items);
  }

  // ----- קו קרוב לנקודה -----
  function lineAt(S, x, y) {
    const B = S.B;
    if (!B) return -1;
    let best = -1, bd = S.sp * 0.36;
    for (let id = 0; id < B.n; id++) {
      const [c1, r1, c2, r2] = ends(B, id);
      const x1 = S.ox + c1 * S.sp, y1 = S.oy + r1 * S.sp, x2 = S.ox + c2 * S.sp, y2 = S.oy + r2 * S.sp;
      const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / (S.sp * S.sp)));
      const d = Math.hypot(x - (x1 + (x2 - x1) * t), y - (y1 + (y2 - y1) * t));
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }
  function midOf(B, id) { const [c1, r1, c2, r2] = ends(B, id); return [(c1 + c2) / 2, (r1 + r2) / 2]; }
  function navigate(S, d) {
    const B = S.B, [mx, my] = midOf(B, S.cur), vx = [0, 1, 0, -1][d], vy = [-1, 0, 1, 0][d];
    let best = -1, bv = 1e9;
    for (let id = 0; id < B.n; id++) {
      if (id === S.cur) continue;
      const [x, y] = midOf(B, id), dx = x - mx, dy = y - my, along = dx * vx + dy * vy, perp = Math.abs(dx * vy - dy * vx);
      if (along <= 0.01) continue;
      const v = along + perp * 0.8 + (B.line[id] >= 0 ? 0.3 : 0);
      if (v < bv) { bv = v; best = id; }
    }
    if (best >= 0) S.cur = best;
  }
  // כרטיסי בחירת הגודל
  const sizeCard = k => ({ x: 70 + k * 170, y: 220, w: 150, h: 190 });
  function sizeAt(x, y) { for (let k = 0; k < SIZES.length; k++) { const r = sizeCard(k); if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return k; } return -1; }
  function chooseSize(g, k) { g.s.pick = k; g.save('size', k); g.sfx('pop'); newRound(g, k); }

  // ----- ציור -----
  function paper(g, ctx, W, H) {
    ctx.fillStyle = '#fbf6e9'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(80,140,220,.22)'; ctx.lineWidth = 1.5;
    for (let y = 30; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(230,80,90,.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(18, H); ctx.stroke();
    const gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(120,90,40,.14)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  }
  // קו "ביד": קצת עקום, לפי מספר הקו
  function penLine(ctx, x1, y1, x2, y2, t, col, w, seed) {
    const ex = x1 + (x2 - x1) * t, ey = y1 + (y2 - y1) * t;
    const nx = -(y2 - y1), ny = x2 - x1, L = Math.hypot(nx, ny) || 1, wob = (((seed * 9301 + 49297) % 233280) / 233280 - 0.5) * 5;
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + ex) / 2 + nx / L * wob * t, (y1 + ey) / 2 + ny / L * wob * t, ex, ey); ctx.stroke();
  }
  function doodle(g, ctx, kind, x, y, s, col, a) {
    ctx.save(); ctx.translate(x, y); ctx.scale(a, a);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(2, s * 0.07); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (kind === 'cat') {
      ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.33, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.1); ctx.lineTo(-s * 0.26, -s * 0.42); ctx.lineTo(-s * 0.08, -s * 0.26); ctx.moveTo(s * 0.3, -s * 0.1); ctx.lineTo(s * 0.26, -s * 0.42); ctx.lineTo(s * 0.08, -s * 0.26); ctx.stroke();
      g.circle(ctx, -s * 0.12, 0, s * 0.045); ctx.fill(); g.circle(ctx, s * 0.12, 0, s * 0.045); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-s * 0.08, s * 0.14); ctx.quadraticCurveTo(-s * 0.04, s * 0.2, 0, s * 0.13); ctx.quadraticCurveTo(s * 0.04, s * 0.2, s * 0.08, s * 0.14); ctx.stroke();
      ctx.lineWidth = Math.max(1, s * 0.035);
      ctx.beginPath(); ctx.moveTo(-s * 0.2, s * 0.1); ctx.lineTo(-s * 0.45, s * 0.06); ctx.moveTo(-s * 0.2, s * 0.15); ctx.lineTo(-s * 0.44, s * 0.2); ctx.moveTo(s * 0.2, s * 0.1); ctx.lineTo(s * 0.45, s * 0.06); ctx.moveTo(s * 0.2, s * 0.15); ctx.lineTo(s * 0.44, s * 0.2); ctx.stroke();
    } else if (kind === 'robot') {
      g.rr(ctx, -s * 0.3, -s * 0.22, s * 0.6, s * 0.5, s * 0.1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -s * 0.22); ctx.lineTo(0, -s * 0.38); ctx.stroke(); g.circle(ctx, 0, -s * 0.41, s * 0.05); ctx.fill();
      ctx.fillRect(-s * 0.18, -s * 0.08, s * 0.12, s * 0.1); ctx.fillRect(s * 0.06, -s * 0.08, s * 0.12, s * 0.1);
      ctx.beginPath(); ctx.moveTo(-s * 0.14, s * 0.14); for (let k = 0; k < 4; k++) ctx.lineTo(-s * 0.14 + (k + 1) * s * 0.07, s * (k % 2 ? 0.14 : 0.18)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.02); ctx.lineTo(-s * 0.38, s * 0.02); ctx.moveTo(s * 0.3, s * 0.02); ctx.lineTo(s * 0.38, s * 0.02); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, s * 0.03, s * 0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-s * 0.32, -s * 0.02, s * 0.09, s * 0.2, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(s * 0.32, -s * 0.02, s * 0.09, s * 0.2, -0.4, 0, Math.PI * 2); ctx.fill();
      g.circle(ctx, -s * 0.11, -s * 0.03, s * 0.045); ctx.fill(); g.circle(ctx, s * 0.11, -s * 0.03, s * 0.045); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, s * 0.09, s * 0.07, s * 0.05, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, s * 0.12, s * 0.09, 0.3, Math.PI - 0.3); ctx.stroke();
    }
    ctx.restore();
  }
  const kindOf = (S, p) => (p === 0 ? 'cat' : S.vsCpu ? 'robot' : 'dog');
  function drawBoard(g, ctx, S, interactive) {
    const B = S.B, sp = S.sp;
    for (let b = 0; b < B.C * B.R; b++) {
      if (B.owner[b] < 0) continue;
      const x = S.ox + (b % B.C) * sp, y = S.oy + Math.floor(b / B.C) * sp, a = S.boxA[b] || 1, p = B.owner[b];
      ctx.fillStyle = TINT[p]; ctx.globalAlpha = Math.min(1, a * 1.4); ctx.fillRect(x + 3, y + 3, sp - 6, sp - 6); ctx.globalAlpha = 1;
      doodle(g, ctx, kindOf(S, p), x + sp / 2, y + sp / 2, sp * 0.78, PEN[p], g.ease.back(Math.min(1, a)));
    }
    // רמז: הקו שמתחת לעכבר או הסמן
    const show = interactive ? (S.kbd ? S.cur : S.hover) : -1;
    if (show >= 0 && B.line[show] < 0) {
      const [c1, r1, c2, r2] = ends(B, show);
      ctx.save(); ctx.setLineDash([6, 7]); ctx.globalAlpha = 0.55 + 0.25 * Math.sin(S.t * 0.15);
      penLine(ctx, S.ox + c1 * sp, S.oy + r1 * sp, S.ox + c2 * sp, S.oy + r2 * sp, 1, PEN[S.turn], 5, show);
      ctx.restore();
    }
    if (S.kbd && interactive && S.cur >= 0 && B.line[S.cur] >= 0) {
      const [c1, r1, c2, r2] = ends(B, S.cur);
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(S.ox + c1 * sp, S.oy + r1 * sp); ctx.lineTo(S.ox + c2 * sp, S.oy + r2 * sp); ctx.stroke();
    }
    for (let id = 0; id < B.n; id++) {
      if (B.line[id] < 0) continue;
      const [c1, r1, c2, r2] = ends(B, id), t = S.anim[id] ? Math.min(1, S.anim[id]) : 1;
      penLine(ctx, S.ox + c1 * sp, S.oy + r1 * sp, S.ox + c2 * sp, S.oy + r2 * sp, t, PEN[B.line[id]], id === S.last ? 6.5 : 5, id);
    }
    for (let r = 0; r <= B.R; r++) for (let c = 0; c <= B.C; c++) {
      const x = S.ox + c * sp, y = S.oy + r * sp;
      g.circle(ctx, x, y, 6.5); ctx.fillStyle = '#2b2b33'; ctx.fill();
      g.circle(ctx, x - 1.6, y - 1.6, 2); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill();
    }
  }
  function sticky(g, ctx, S, p, x, y, active) {
    const B = S.B, w = 190, h = 140, rot = p ? 0.03 : -0.03;
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(-w / 2 + 4, -h / 2 + 6, w, h);
    ctx.fillStyle = p ? '#ffd6d1' : '#d6e6ff'; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(-w / 2, -h / 2, w, 18);
    doodle(g, ctx, kindOf(S, p), -w / 2 + 44, 8, 64, PEN[p], 1);
    g.text(ctx, String(B ? scoreOf(B, p) : 0), w / 2 - 50, 10, { size: 50, color: PEN[p], weight: 900, dir: 'ltr' });
    g.text(ctx, nameOf(g, p), 0, -h / 2 + 30, { size: 17, color: '#33333d', maxW: w - 20 });
    if (active) {
      ctx.strokeStyle = PEN[p]; ctx.lineWidth = 4; ctx.setLineDash([10, 6]); ctx.lineDashOffset = -S.t * 0.6;
      ctx.strokeRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12); ctx.setLineDash([]);
    }
    ctx.restore();
  }
  function drawPencil(g, ctx, x, y, a, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = '#ffcf3a'; ctx.fillRect(0, -7, 70, 14);
    ctx.fillStyle = '#f2a5a5'; ctx.fillRect(70, -7, 14, 14);
    ctx.fillStyle = '#b8b8c0'; ctx.fillRect(66, -7, 6, 14);
    ctx.fillStyle = '#f3d3a6'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(-18, 0); ctx.lineTo(0, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-12, -3); ctx.lineTo(-18, 0); ctx.lineTo(-12, 3); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawSizePick(g, ctx, S) {
    g.text(ctx, g.t('pickSize'), g.W / 2, 150, { size: 34, color: '#33333d', weight: 900 });
    for (let k = 0; k < SIZES.length; k++) {
      const r = sizeCard(k), on = S.pick === k, [C, R] = SIZES[k];
      ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.rotate((k % 2 ? 1 : -1) * 0.025);
      ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(-r.w / 2 + 4, -r.h / 2 + 6, r.w, r.h);
      ctx.fillStyle = on ? '#fff3b0' : '#ffffff'; ctx.fillRect(-r.w / 2, -r.h / 2, r.w, r.h);
      if (on) { ctx.strokeStyle = PEN[0]; ctx.lineWidth = 4; ctx.strokeRect(-r.w / 2, -r.h / 2, r.w, r.h); }
      const s = 96 / Math.max(C, R), ox = -C * s / 2, oy = -R * s / 2 - 18;
      ctx.fillStyle = '#2b2b33';
      for (let y = 0; y <= R; y++) for (let x = 0; x <= C; x++) { g.circle(ctx, ox + x * s, oy + y * s, 3); ctx.fill(); }
      g.text(ctx, C + '×' + R, 0, r.h / 2 - 28, { size: 28, color: '#33333d', dir: 'ltr' });
      if (!g.touch) g.text(ctx, String(k + 1), r.w / 2 - 16, -r.h / 2 + 16, { size: 14, color: '#999', dir: 'ltr' });
      ctx.restore();
    }
    g.text(ctx, g.t('pickHint'), g.W / 2, 470, { size: 17, color: '#6b6b78', weight: 600 });
  }
  function drawAll(g, ctx, S) {
    paper(g, ctx, g.W, g.H);
    if (S.phase === 'size') { drawSizePick(g, ctx, S); return; }
    drawBoard(g, ctx, S, !g.demo && humanTurn(g));
    sticky(g, ctx, S, 0, 592, 70, !S.over && S.turn === 0);
    sticky(g, ctx, S, 1, 592, 250, !S.over && S.turn === 1);
    const left = S.B.left;
    g.text(ctx, g.t('boxesLeft', { n: left }), 687, 450, { size: 18, color: '#55555f', weight: 700 });
    if (S.vsCpu && S.turn === 1 && !S.over) {
      const dots = '.'.repeat(1 + (Math.floor(S.t / 15) % 3));
      g.text(ctx, g.t('thinking') + dots, 687, 482, { size: 16, color: PEN[1], weight: 700 });
    }
    drawPencil(g, ctx, 640, 545, -0.25, PEN[S.turn]);
  }

  // ----- בוט לבדיקות: משחק בתור האדם דרך אותה פעולה של לחיצה -----
  function botStep(g) {
    const S = g.s;
    if (S.phase === 'size') { if (++S.botT > 20) { S.botT = 0; chooseSize(g, Math.floor(Math.random() * SIZES.length)); } return; }
    if (!humanTurn(g) || ++S.botT < 10) return;
    S.botT = 0;
    const id = cpuMove(S.B, S.turn, 1, Math.random);
    S.cur = id;
    draw1(g, id);
  }

  const T = {
    he: { title: 'ריבועים במחברת', help: ['מותחים קו בין שתי נקודות שכנות, כל אחד בתורו', 'סגרת ריבוע? הוא שלך ואתה משחק שוב! הכי הרבה ריבועים מנצח', 'זהירות מהקו השלישי — הוא מוסר ריבוע ליריב. מקלדת: חצים ורווח'], helpTouch: ['מותחים קו בין שתי נקודות שכנות, כל אחד בתורו', 'סגרת ריבוע? הוא שלך ואתה משחק שוב! הכי הרבה ריבועים מנצח', 'זהירות מהקו השלישי — הוא מוסר ריבוע ליריב'], you: 'אתה', streak: 'רצף ניצחונות', starts: '{name} מתחיל', pickSize: 'באיזה גודל לוח נשחק?', pickHint: 'הקש על כרטיס או בחר 1-4', boxesLeft: 'נשארו {n} ריבועים', thinking: 'המחשב חושב', tip: 'טיפ: אל תשים קו שלישי בריבוע!' },
    en: { title: 'Notebook Boxes', help: ['Take turns drawing a line between two neighboring dots', 'Close a box? It is yours and you go again! Most boxes wins', 'Careful with the third side — it hands a box over. Keys: arrows and Space'], helpTouch: ['Take turns drawing a line between two neighboring dots', 'Close a box? It is yours and you go again! Most boxes wins', 'Careful with the third side — it hands a box over'], you: 'You', streak: 'Win streak', starts: '{name} starts', pickSize: 'Which board size?', pickHint: 'Tap a card or press 1-4', boxesLeft: '{n} boxes left', thinking: 'Computer is thinking', tip: "Tip: don't draw a box's third side!" },
    ar: { title: 'مربعات الدفتر', help: ['ارسم بالتناوب خطاً بين نقطتين متجاورتين', 'أغلقت مربعاً؟ هو لك وتلعب مرة أخرى! الأكثر مربعات يفوز', 'احذر الضلع الثالث — فهو يعطي المربع للخصم. المفاتيح: الأسهم والمسافة'], helpTouch: ['ارسم بالتناوب خطاً بين نقطتين متجاورتين', 'أغلقت مربعاً؟ هو لك وتلعب مرة أخرى! الأكثر مربعات يفوز', 'احذر الضلع الثالث — فهو يعطي المربع للخصم'], you: 'أنت', streak: 'سلسلة انتصارات', starts: '{name} يبدأ', pickSize: 'أي حجم للوحة؟', pickHint: 'المس بطاقة أو اضغط 1-4', boxesLeft: 'بقي {n} مربعات', thinking: 'الكمبيوتر يفكر', tip: 'نصيحة: لا ترسم الضلع الثالث لمربع!' },
    es: { title: 'Cuadritos del Cuaderno', help: ['Por turnos, traza una línea entre dos puntos vecinos', '¿Cerraste un cuadro? ¡Es tuyo y repites! Gana quien tenga más', 'Cuidado con el tercer lado: regala un cuadro. Teclas: flechas y Espacio'], helpTouch: ['Por turnos, traza una línea entre dos puntos vecinos', '¿Cerraste un cuadro? ¡Es tuyo y repites! Gana quien tenga más', 'Cuidado con el tercer lado: regala un cuadro'], you: 'Tú', streak: 'Racha', starts: 'Empieza {name}', pickSize: '¿Qué tamaño de tablero?', pickHint: 'Toca una tarjeta o pulsa 1-4', boxesLeft: 'Quedan {n} cuadros', thinking: 'La computadora piensa', tip: 'Consejo: ¡no dibujes el tercer lado!' },
    fr: { title: 'Carrés du Cahier', help: ['Chacun son tour, trace un trait entre deux points voisins', 'Tu fermes un carré ? Il est à toi et tu rejoues ! Le plus de carrés gagne', 'Attention au 3e côté : il offre un carré. Clavier : flèches et Espace'], helpTouch: ['Chacun son tour, trace un trait entre deux points voisins', 'Tu fermes un carré ? Il est à toi et tu rejoues ! Le plus de carrés gagne', 'Attention au 3e côté : il offre un carré'], you: 'Toi', streak: 'Série', starts: '{name} commence', pickSize: 'Quelle taille de grille ?', pickHint: 'Touche une carte ou appuie sur 1-4', boxesLeft: 'Encore {n} carrés', thinking: "L'ordinateur réfléchit", tip: 'Astuce : ne trace pas le 3e côté !' },
    pt: { title: 'Quadradinhos do Caderno', help: ['Em turnos, trace uma linha entre dois pontos vizinhos', 'Fechou um quadrado? É seu e joga de novo! Mais quadrados vence', 'Cuidado com o terceiro lado: ele entrega um quadrado. Teclas: setas e Espaço'], helpTouch: ['Em turnos, trace uma linha entre dois pontos vizinhos', 'Fechou um quadrado? É seu e joga de novo! Mais quadrados vence', 'Cuidado com o terceiro lado: ele entrega um quadrado'], you: 'Você', streak: 'Sequência', starts: '{name} começa', pickSize: 'Qual tamanho de tabuleiro?', pickHint: 'Toque num cartão ou aperte 1-4', boxesLeft: 'Faltam {n} quadrados', thinking: 'O computador está pensando', tip: 'Dica: não desenhe o terceiro lado!' },
    ru: { title: 'Клетки в тетрадке', help: ['По очереди проводите линию между соседними точками', 'Закрыл клетку? Она твоя, и ты ходишь ещё раз! У кого больше — тот победил', 'Осторожно с третьей стороной — она дарит клетку. Клавиши: стрелки и пробел'], helpTouch: ['По очереди проводите линию между соседними точками', 'Закрыл клетку? Она твоя, и ты ходишь ещё раз! У кого больше — тот победил', 'Осторожно с третьей стороной — она дарит клетку'], you: 'Ты', streak: 'Серия побед', starts: 'Начинает {name}', pickSize: 'Какой размер поля?', pickHint: 'Нажми карточку или 1-4', boxesLeft: 'Осталось клеток: {n}', thinking: 'Компьютер думает', tip: 'Совет: не рисуй третью сторону!' },
    de: { title: 'Heft-Kästchen', help: ['Abwechselnd eine Linie zwischen zwei Nachbarpunkten ziehen', 'Kästchen geschlossen? Es gehört dir und du bist nochmal dran! Die meisten gewinnen', 'Vorsicht mit der dritten Seite — sie verschenkt ein Kästchen. Tasten: Pfeile und Leertaste'], helpTouch: ['Abwechselnd eine Linie zwischen zwei Nachbarpunkten ziehen', 'Kästchen geschlossen? Es gehört dir und du bist nochmal dran! Die meisten gewinnen', 'Vorsicht mit der dritten Seite — sie verschenkt ein Kästchen'], you: 'Du', streak: 'Siegesserie', starts: '{name} beginnt', pickSize: 'Welche Spielfeldgröße?', pickHint: 'Karte antippen oder 1-4 drücken', boxesLeft: 'Noch {n} Kästchen', thinking: 'Der Computer denkt nach', tip: 'Tipp: Zieh nicht die dritte Seite!' },
  };

  GK.register('dots-boxes', {
    w: 800, h: 600, bg: '#fbf6e9', accent: '#2f6fdc',
    modes: ['cpu', '2p'],
    diffs: true, diffDefault: 1, diffModes: ['cpu'],
    text: T,

    setup(g) { g.s = { starter: 0 }; },
    init(g) {
      const starter = (g.s && g.s.starter) || 0;
      const S = g.s = { starter, vsCpu: g.mode !== '2p', t: 0, botT: 0, phase: 'size', pick: g.load('size', 1), streak: 0, B: null, turn: 0 };
      S.streak = S.vsCpu ? (+g.load('streak' + g.diff, 0) || 0) : 0;
      if (g.demo) {
        newRound(g, 2);
        const R = GK.U.seeded(7);
        for (let k = 0; k < 34; k++) { const id = cpuMove(S.B, S.turn, 1, R); if (play(S.B, id, S.turn) === 0) S.turn = 1 - S.turn; }
        return;
      }
      g.hud([]);
    },
    step(g) {
      const S = g.s;
      S.t++;
      if (S.phase !== 'play') return;
      for (let i = 0; i < S.anim.length; i++) if (S.anim[i] > 0 && S.anim[i] < 1) S.anim[i] = Math.min(1, S.anim[i] + 0.1);
      for (let i = 0; i < S.boxA.length; i++) if (S.boxA[i] > 0 && S.boxA[i] < 1) S.boxA[i] = Math.min(1, S.boxA[i] + 0.06);
      if (S.vsCpu && S.turn === 1 && !S.over) {
        S.think -= 1 / 60;
        if (S.think <= 0) { const p = S.plan; S.plan = null; draw1(g, p && S.B.line[p.id] < 0 ? p.id : cpuMove(S.B, 1, g.diff, Math.random)); }
      }
    },
    idle(g) {
      const S = g.s;
      if (!S) return;
      S.t++;
      if (S.anim) for (let i = 0; i < S.anim.length; i++) if (S.anim[i] > 0 && S.anim[i] < 1) S.anim[i] = Math.min(1, S.anim[i] + 0.1);
      if (S.boxA) for (let i = 0; i < S.boxA.length; i++) if (S.boxA[i] > 0 && S.boxA[i] < 1) S.boxA[i] = Math.min(1, S.boxA[i] + 0.06);
      if (g.demo && S.B && S.t % 70 === 0) {
        if (S.B.left === 0) { newRound(g, 2); return; }
        const id = cpuMove(S.B, S.turn, 1, Math.random), k = play(S.B, id, S.turn);
        S.anim[id] = 0.001; S.last = id;
        for (const b of S.B.adj[id]) if (S.B.owner[b] >= 0 && !S.boxA[b]) S.boxA[b] = 0.001;
        if (k === 0) S.turn = 1 - S.turn;
      }
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.phase === 'size') {
        const m = /^(?:Digit|Numpad)([1-4])$/.exec(c);
        if (m) { chooseSize(g, +m[1] - 1); return; }
        if (c === 'ArrowLeft' || c === 'KeyA') { S.pick = (S.pick + 3) % 4; g.sfx('tick'); }
        else if (c === 'ArrowRight' || c === 'KeyD') { S.pick = (S.pick + 1) % 4; g.sfx('tick'); }
        else if ((c === 'Space' || c === 'Enter' || c === 'NumpadEnter') && !e.repeat) chooseSize(g, S.pick);
        return;
      }
      if (!humanTurn(g)) return;
      const d = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 }[c];
      if (d !== undefined) { if (!S.kbd) { S.kbd = true; if (S.hover >= 0) S.cur = S.hover; return; } navigate(S, d); g.sfx('tick'); return; }
      if ((c === 'Space' || c === 'Enter' || c === 'NumpadEnter') && !e.repeat) {
        if (!S.kbd) { S.kbd = true; return; }
        if (!draw1(g, S.cur)) g.sfx('error');
      }
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (S.phase === 'size') {
        const k = sizeAt(p.x, p.y);
        if (type === 'move' && k >= 0 && p.kind !== 'touch') S.pick = k;
        if (type === 'down' && k >= 0) chooseSize(g, k);
        return;
      }
      if (type === 'move') { S.hover = lineAt(S, p.x, p.y); if (p.kind === 'mouse') S.kbd = false; g.canvas.style.cursor = S.hover >= 0 && humanTurn(g) && S.B.line[S.hover] < 0 ? 'pointer' : 'default'; return; }
      if (type !== 'down' || !humanTurn(g)) return;
      const id = lineAt(S, p.x, p.y);
      if (id >= 0) { S.cur = id; if (S.B.line[id] >= 0) g.sfx('error'); else draw1(g, id); }
    },

    draw(g, ctx) { if (g.s) drawAll(g, ctx, g.s); },

    cover(ctx, w, h, k) {
      paper(k, ctx, w, h);
      const g = k, S = { vsCpu: true, t: 0, starter: 0 };
      const fake = Object.assign(Object.create(k), { s: S, demo: true, t: x => x, W: w, H: h });
      S.B = makeBoard(5, 4); S.phase = 'play'; S.sp = 96; S.ox = 70; S.oy = (h - 4 * 96) / 2; S.turn = 0; S.last = -1;
      S.anim = new Float32Array(S.B.n); S.boxA = new Float32Array(20);
      const R = GK.U.seeded(11);
      for (let q = 0; q < 34; q++) { const id = cpuMove(S.B, S.turn, 1, R); if (play(S.B, id, S.turn) === 0) S.turn = 1 - S.turn; }
      drawBoard(fake, ctx, S, false);
      // שני הגיבורים בצד
      ctx.save(); ctx.translate(740, 160); ctx.rotate(-0.06);
      ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(-90, -76, 190, 160); ctx.fillStyle = '#d6e6ff'; ctx.fillRect(-95, -82, 190, 160);
      doodle(g, ctx, 'cat', 0, 0, 130, PEN[0], 1); ctx.restore();
      ctx.save(); ctx.translate(780, 380); ctx.rotate(0.06);
      ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(-90, -76, 190, 160); ctx.fillStyle = '#ffd6d1'; ctx.fillRect(-95, -82, 190, 160);
      doodle(g, ctx, 'robot', 0, 0, 130, PEN[1], 1); ctx.restore();
      drawPencil(g, ctx, 560, 470, -0.5, PEN[0]);
    },
    dev: { makeBoard, play, cpuMove, captures, scoreOf, clone },
  });
})();
