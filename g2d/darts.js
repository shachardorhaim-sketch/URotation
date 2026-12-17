// ============================================================
//  אלוף החצים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  כוונת שמתנדנדת בעדינות: מחזיקים כדי לייצב ומשחררים כדי לזרוק.
//  301 (בלי דאבל-אאוט כברירת מחדל) או "סביב השעון", נגד המחשב או לשניים.
// ============================================================
(function () {
  const W = 800, H = 600;
  const BX = 528, BY = 300, R = 205;                 // מרכז הלוח ורדיוס טבעת הכפולים
  const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  const RING = { bull: 0.065, outer: 0.15, tIn: 0.55, tOut: 0.63, dIn: 0.91, dOut: 1 };
  const D2R = Math.PI / 180;
  // סטיית הזריקה של המחשב לפי רמה (בפיקסלים), כוונה לפי סימולציה מול ילד/ה: קל ~75% ניצחונות לילד, בינוני ~50%, קשה ~30%
  const CPU_ERR = [33, 20, 12];                       // 301
  const CPU_ERR_CLK = [27, 18, 9];                   // סביב השעון: מטרות גדולות יותר, אז צריך פיזור משלו
  const PCOL = [
    { main: '#ff6b6b', dark: '#b8323d', light: '#ffc2c2' },
    { main: '#4dabf7', dark: '#1c5fa8', light: '#cfe8ff' },
  ];
  const START = 301;

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const is301 = g => g.mode === 'c301' || g.mode === 'p301';
  const vsCpu = g => g.mode === 'c301' || g.mode === 'cclk';

  // ----- ניקוד של נקודה על הלוח -----
  function scoreAt(x, y) {
    const dx = x - BX, dy = y - BY, r = Math.hypot(dx, dy) / R;
    if (r <= RING.bull) return { n: 25, mult: 2, pts: 50, label: 'BULL' };
    if (r <= RING.outer) return { n: 25, mult: 1, pts: 25, label: '25' };
    if (r > RING.dOut) return { n: 0, mult: 0, pts: 0, label: '' };
    const ang = (Math.atan2(dx, -dy) / D2R + 360 + 9) % 360;
    const n = ORDER[Math.floor(ang / 18) % 20];
    const mult = r >= RING.dIn ? 2 : r >= RING.tIn && r <= RING.tOut ? 3 : 1;
    return { n, mult, pts: n * mult, label: (mult === 3 ? 'T' : mult === 2 ? 'D' : '') + n };
  }
  // נקודת המרכז של אזור (מספר + סוג)
  function spotOf(n, mult) {
    if (n === 25) return { x: BX, y: BY + (mult === 1 ? -R * 0.11 : 0) };
    const a = ORDER.indexOf(n) * 18 * D2R;
    const r = R * (mult === 3 ? 0.59 : mult === 2 ? 0.955 : 0.76);
    return { x: BX + Math.sin(a) * r, y: BY - Math.cos(a) * r };
  }

  // ----- המחשב: לאן לכוון -----
  function planTarget(S, p, dout) {
    if (S.clk) {
      const t = p.clk;
      return t >= 21 ? spotOf(25, 2) : spotOf(t, 1);
    }
    const rem = p.score - S.turnSum;
    if (rem > 60) return rem > 100 || Math.random() < 0.7 ? spotOf(20, 3) : spotOf(19, 3);
    if (rem === 50) return spotOf(25, 2);
    if (dout) {
      if (rem <= 40 && rem % 2 === 0) return spotOf(rem / 2, 2);
      // לזרוק ליחיד כך שיישאר מספר זוגי נוח
      for (const leave of [32, 40, 16, 24, 20, 36, 8, 12, 4, 2]) { const s = rem - leave; if (s >= 1 && s <= 20) return spotOf(s, 1); }
      if (rem === 1) return spotOf(1, 1);
      return spotOf(rem > 40 ? 20 : 1, 1);
    }
    if (rem <= 20) return spotOf(rem, 1);
    if (rem <= 40 && rem % 2 === 0) return spotOf(rem / 2, 2);
    if (rem === 25) return spotOf(25, 1);
    if (rem <= 60 && rem % 3 === 0) return spotOf(rem / 3, 3);
    const s = rem - 20 <= 20 ? rem - 20 : 20;
    return spotOf(clamp(s, 1, 20), 1);
  }

  // ----- נדנוד הכוונת: נרגעת כשמחזיקים, ומתעייפת אם מחזיקים יותר מדי -----
  function steadyK(hold) {
    if (hold <= 0) return 1;
    if (hold < 1.3) return 1 - 0.86 * g_ease(hold / 1.3);
    if (hold < 2.7) return 0.14;
    return Math.min(1.25, 0.14 + (hold - 2.7) * 0.55);
  }
  const g_ease = t => 1 - (1 - t) * (1 - t);
  function wobble(S, k) {
    const t = S.t / 60, A = 36 * k;
    return {
      x: A * (Math.sin(t * 2.2 + S.ph) * 0.7 + Math.sin(t * 5.3 + S.ph * 2) * 0.3),
      y: A * (Math.cos(t * 1.8 + S.ph) * 0.7 + Math.sin(t * 4.1 + 1 + S.ph) * 0.3),
    };
  }

  function newState(g) {
    const two = !vsCpu(g);
    const pl = [0, 1].map(i => ({ score: START, clk: 1, darts: 0, cpu: !two && i === 1, hist: [] }));
    return {
      t: 0, ph: Math.random() * 6, pl, cur: 0, clk: !is301(g), dout: !!g.load('dout', false),
      aim: { x: BX - 60, y: BY + 40 }, hold: 0, holding: false, holdBy: null, drag: null,
      phase: 'aim', wait: 0, thrown: [], nThrown: 0, fly: null, turnSum: 0, turnStart: START, bust: false,
      first: true, cpuPlan: null, started: false, over: false, msgT: 0, msg: '', msgCol: '#fff',
    };
  }

  function curP(S) { return S.pl[S.cur]; }
  function humanTurn(S) { return !curP(S).cpu; }

  // ----- זריקה -----
  function release(g, S) {
    if (S.phase !== 'aim' || !S.holding) return;
    const k = steadyK(S.hold), wb = wobble(S, k);
    const tx = S.aim.x + wb.x + (Math.random() - 0.5) * 4, ty = S.aim.y + wb.y + (Math.random() - 0.5) * 4;
    S.holding = false; S.hold = 0; S.holdBy = null; S.drag = null; S.first = false;
    launch(g, S, tx, ty);
  }
  function launch(g, S, tx, ty) {
    S.phase = 'fly'; S.started = true;
    S.fly = { x0: BX + (S.cur ? 150 : -40), y0: H + 60, tx, ty, t: 0, dur: 20 };
    g.sfx('whoosh');
  }
  function land(g, S) {
    const f = S.fly, p = curP(S);
    S.fly = null;
    const sc = scoreAt(f.tx, f.ty);
    const inBoard = Math.hypot(f.tx - BX, f.ty - BY) < R * 1.22;
    S.thrown.push({ x: f.tx, y: f.ty, who: S.cur, falling: inBoard ? 0 : 1, vy: 0, rot: (Math.random() - 0.5) * 0.3 });
    p.darts++; S.nThrown++;
    if (sc.pts) {
      g.sfx('place', { p: 0.9 + Math.random() * 0.2 });
      g.burst(f.tx, f.ty, { n: 8, color: ['#fff4c2', '#ffd166'], speed: 2, life: 18, gravity: 0.05 });
    } else g.sfx('bounce', { p: 0.7 });
    if (!sc.pts && !inBoard) g.shake(2);
    let txt = sc.pts ? (sc.label === 'BULL' ? g.t('bull') : sc.label) : g.t('miss');
    let col = sc.mult === 3 ? '#7dffb0' : sc.mult === 2 ? '#ffd166' : sc.pts ? '#ffffff' : '#c7c7c7';
    if (S.clk) {
      const tgt = p.clk;
      const hit = tgt >= 21 ? sc.n === 25 : sc.n === tgt;
      if (hit) {
        p.clk++;
        g.sfx('coin', { p: 0.9 + p.clk * 0.03 });
        txt = '✔ ' + (tgt >= 21 ? g.t('bull') : tgt);
        col = '#7dffb0';
        g.burst(f.tx, f.ty, { n: 22, color: [PCOL[S.cur].main, '#fff', '#ffd166'], speed: 3.5, life: 34 });
        if (p.clk > 21) { g.float(f.tx, f.ty - 20, txt, { color: col, size: 28 }); return win(g, S); }
      }
      g.float(f.tx, f.ty - 20, txt, { color: col, size: sc.mult > 1 ? 28 : 24 });
    } else {
      const rem = p.score - S.turnSum - sc.pts;
      let bust = rem < 0 || (S.dout && rem === 1) || (S.dout && rem === 0 && sc.mult !== 2);
      if (bust) {
        S.bust = true; S.turnSum = 0;
        g.float(f.tx, f.ty - 20, txt, { color: col, size: 24 });
        say(S, g.t('bustT'), '#ff8a8a', 90);
        g.sfx('error'); g.shake(5);
        return endTurn(g, S, 0.9);
      }
      S.turnSum += sc.pts;
      g.float(f.tx, f.ty - 20, sc.pts ? '+' + sc.pts : txt, { color: col, size: sc.mult > 1 || sc.pts >= 50 ? 30 : 24 });
      if (sc.mult === 3 && sc.n === 20) { g.flash('#7dffb0', 0.12); g.sfx('power'); }
      if (rem === 0) { p.score = 0; return win(g, S); }
    }
    if (S.nThrown >= 3) endTurn(g, S, 1.0);
    else { S.phase = 'aim'; S.cpuPlan = null; }
  }
  function say(S, s, col, t) { S.msg = s; S.msgCol = col || '#fff'; S.msgT = t || 80; }

  function endTurn(g, S, delay) {
    S.phase = 'wait';
    const p = curP(S);
    if (!S.clk) {
      const sum = S.bust ? 0 : S.turnSum;
      if (!S.bust) p.score -= S.turnSum;
      p.hist.push(sum);
      if (!S.bust) {
        if (sum >= 100) { say(S, g.t('ton', { n: sum }), '#7dffb0', 90); g.sfx('score'); }
        else say(S, g.t('turnTot', { n: sum }), '#ffffff', 70);
        if (sum === 180) { g.flash('#ffd166', 0.3); g.sfx('record'); }
      }
    }
    g.after(delay, () => {
      if (g.s !== S || S.over) return;
      // מוציאים את החצים מהלוח
      for (const d of S.thrown) if (!d.old) { d.old = true; d.pull = 1; }
      S.turnSum = 0; S.bust = false; S.nThrown = 0;
      S.cur = 1 - S.cur;
      S.turnStart = curP(S).score;
      S.phase = 'aim'; S.cpuPlan = null; S.holding = false; S.hold = 0;
      if (!curP(S).cpu) S.aim = { x: BX - 50 + Math.random() * 30, y: BY + 50 };
      g.sfx('move');
    });
  }

  function win(g, S) {
    S.over = true; S.phase = 'done';
    const w = S.cur, p = S.pl[w];
    g.burst(BX, BY, { n: 60, color: [PCOL[w].main, '#ffd166', '#fff', '#7dffb0'], speed: 6, life: 60 });
    g.flash('#ffffff', 0.25);
    const text = g.t('dartsUsed', { n: p.darts });
    g.after(0.9, () => {
      if (g.s !== S) return;
      if (vsCpu(g)) g.end(w === 0 ? { result: 'win', score: null, text } : { result: 'lose', score: null, title: g.t('cpuWins'), text });
      else g.end({ winner: g.t(w ? 'p2' : 'p1'), score: null, text });
    });
  }

  // ---------- המחשב זורק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק (HumanBot.Human.SKILLS).
  // הזריקה שלו כמו של שחקן: חושב רגע לאן (ponder), מזיז את הכוונת למטרה — והיד שלו מפספסת קצת (aim()),
  // מחזיק עד שהכוונת נרגעת ומשחרר אחרי זמן תגובה (reaction; נפילת קשב = מחזיק יותר מדי והיד מתעייפת),
  // והחץ נוחת איפה שהכוונת הרועדת הייתה ברגע השחרור — בדיוק כמו אצל השחקן (wobble).
  // אותו "בן אדם" ברמה 0.6 יושב בכיסא שלך בבדיקות (bot) — כך נמדד האיזון.
  const THROW = 200;                    // פיקסלים לכל רדיאן של טעות היד ב-aim() (אדם רגיל: בערך 11 פיקסלים)
  const RELEASE = 400;                  // פיקסלים לשנייה של רעד בזמן השחרור (כמו זמן התגובה שלו; אדם רגיל: בערך 25 פיקסלים)
  const CLK_K = 0.7;                    // סביב השעון: פי כמה הפיזור (21 פגיעות ברצף מגדילות כל הבדל ביכולת)
  const THINK = { base: 0.2, max: 1.2 };   // זמן מחשבה לפני כל חץ
  function humanThrow(H, tg, clk) {
    const jit = () => H.spread * H.gauss() + H.exponential(H.tail) - H.tail;   // רעד של זמן התגובה שלו, בממוצע 0
    const k = clk ? CLK_K : 1;
    const x = (H.aim(0) * THROW + jit() * RELEASE) * k + tg.x, y = (H.aim(0) * THROW + jit() * RELEASE) * k + tg.y;
    // הכוונת לא יוצאת מהמסגרת (כמו אצל השחקן)
    return { x: clamp(x, BX - R * 1.35, BX + R * 1.35), y: clamp(y, BY - R * 1.3, BY + R * 1.3), hold: 1.3 + H.reaction(), think: H.ponder(1, THINK) };
  }
  function cpuStep(g, S) {
    const p = curP(S), HB = window.HumanBot;
    if (!S.cpuPlan) {
      const tg = planTarget(S, p, S.dout);
      if (HB) {
        if (!S.cpuH) S.cpuH = new HB.Human(HB.Human.SKILLS[g.diff] ?? HB.Human.SKILLS[1]);
        const h = humanThrow(S.cpuH, tg, S.clk);
        S.cpuPlan = { tx: h.x, ty: h.y, ex: 0, ey: 0, t: -Math.round(h.think * 60), sx: S.aim.x, sy: S.aim.y, hold: h.hold };
      } else {
        const err = (S.clk ? CPU_ERR_CLK : CPU_ERR)[g.diff] || 20;
        S.cpuPlan = { tx: tg.x, ty: tg.y, ex: gauss() * err, ey: gauss() * err, t: 0, sx: S.aim.x, sy: S.aim.y };
      }
    }
    const c = S.cpuPlan;
    c.t++;
    if (c.t <= 0) return;                     // עוד חושב
    const u = Math.min(1, c.t / 40);
    const e = u * u * (3 - 2 * u);
    const wb = wobble(S, Math.max(0.12, 0.6 - c.t / 120));
    S.aim.x = c.sx + (c.tx - c.sx) * e + wb.x * 0.4;
    S.aim.y = c.sy + (c.ty - c.sy) * e + wb.y * 0.4;
    S.cpuHold = c.t > 40 ? (c.t - 40) / 60 : 0;
    if (c.hold != null) {
      // בן אדם: משחרר אחרי hold שניות של החזקה, והחץ הולך לאן שהכוונת הרועדת מצביעה (כמו release של השחקן)
      if (c.t >= 40 + c.hold * 60) {
        const w2 = wobble(S, steadyK(c.hold));
        S.cpuHold = 0; S.cpuPlan = null;
        launch(g, S, c.tx + w2.x + (Math.random() - 0.5) * 4, c.ty + w2.y + (Math.random() - 0.5) * 4);
      }
    } else if (c.t >= 40 + 50 + (c.ex > 0 ? 6 : 0)) {
      S.cpuHold = 0;
      launch(g, S, c.tx + c.ex, c.ty + c.ey);
      S.cpuPlan = null;
    }
  }

  function toggleDout(g, S) {
    if (!is301(g) || S.started) return false;
    S.dout = !S.dout;
    g.save('dout', S.dout);
    g.sfx('click');
    say(S, g.t('dout') + ': ' + g.t(S.dout ? 'on' : 'off'), '#ffd166', 70);
    return true;
  }
  const DOUT_BTN = { x: 18, y: 540, w: 230, h: 40 };
  const inBtn = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

  // ================= ציור =================
  function drawRoom(ctx, w, h, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#203a54'); gr.addColorStop(1, '#122335');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // לוחות עץ מאחור
    ctx.globalAlpha = 0.18;
    for (let x = 0; x < w; x += 64) { ctx.fillStyle = (x / 64) % 2 ? '#2d4d6b' : '#1b3249'; ctx.fillRect(x, 0, 62, h); }
    ctx.globalAlpha = 1;
    // אלומת אור על הלוח
    const sp = ctx.createRadialGradient(w * 0.66, h * 0.5, 30, w * 0.66, h * 0.5, w * 0.5);
    sp.addColorStop(0, 'rgba(255,236,190,.28)'); sp.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = sp; ctx.fillRect(0, 0, w, h);
    // שרשרת אורות קטנה למעלה
    for (let i = 0; i < 14; i++) {
      const x = 20 + i * (w - 40) / 13, y = 14 + Math.sin(i * 0.9) * 4 + 8;
      ctx.fillStyle = ['#ffd166', '#ff8fab', '#7dffb0', '#8ecbff'][i % 4];
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 2 + i);
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBoard(k, ctx, cx, cy, r, o) {
    o = o || {};
    // צל ומסגרת עץ עגולה
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = r * 0.12; ctx.shadowOffsetY = r * 0.04;
    k.circle(ctx, cx, cy, r * 1.3);
    const wood = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.2, cx, cy, r * 1.3);
    wood.addColorStop(0, '#c48a52'); wood.addColorStop(1, '#7a4a24');
    ctx.fillStyle = wood; ctx.fill();
    ctx.restore();
    k.circle(ctx, cx, cy, r * 1.22); ctx.fillStyle = '#1b1b2a'; ctx.fill();
    // פלחים
    const cols = [['#2c3e66', '#f6ead0'], ['#e0565b', '#2bb59a']];
    for (let i = 0; i < 20; i++) {
      const a0 = (i * 18 - 9 - 90) * D2R, a1 = (i * 18 + 9 - 90) * D2R;
      const dark = i % 2 === 0;
      const ring = (r0, r1, c) => { ctx.beginPath(); ctx.arc(cx, cy, r1 * r, a0, a1); ctx.arc(cx, cy, r0 * r, a1, a0, true); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); };
      ring(RING.outer, RING.dOut, dark ? cols[0][0] : cols[0][1]);
      ring(RING.tIn, RING.tOut, dark ? cols[1][0] : cols[1][1]);
      ring(RING.dIn, RING.dOut, dark ? cols[1][0] : cols[1][1]);
      if (o.hl === ORDER[i]) {
        ctx.save(); ctx.globalAlpha = 0.35 + 0.25 * Math.sin((o.t || 0) * 6);
        ring(RING.outer, RING.dOut, '#fff36b'); ctx.restore();
      }
    }
    k.circle(ctx, cx, cy, RING.outer * r); ctx.fillStyle = '#2bb59a'; ctx.fill();
    k.circle(ctx, cx, cy, RING.bull * r); ctx.fillStyle = '#e0565b'; ctx.fill();
    if (o.hl === 25) { ctx.save(); ctx.globalAlpha = 0.4 + 0.3 * Math.sin((o.t || 0) * 6); k.circle(ctx, cx, cy, RING.outer * r); ctx.fillStyle = '#fff36b'; ctx.fill(); ctx.restore(); }
    // חוטי מתכת
    ctx.strokeStyle = 'rgba(220,226,235,.75)'; ctx.lineWidth = Math.max(1, r * 0.006);
    for (const rr of [RING.bull, RING.outer, RING.tIn, RING.tOut, RING.dIn, RING.dOut]) { ctx.beginPath(); ctx.arc(cx, cy, rr * r, 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 20; i++) {
      const a = (i * 18 - 9 - 90) * D2R;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * RING.outer * r, cy + Math.sin(a) * RING.outer * r); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke();
    }
    // מספרים
    for (let i = 0; i < 20; i++) {
      const a = (i * 18 - 90) * D2R, n = ORDER[i];
      const hl = o.hl === n;
      k.text(ctx, String(n), cx + Math.cos(a) * r * 1.11, cy + Math.sin(a) * r * 1.11, { size: Math.round(r * (hl ? 0.12 : 0.095)), color: hl ? '#fff36b' : '#f3f3f3', weight: 900 });
    }
    // ברק עדין
    const sh = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    sh.addColorStop(0, 'rgba(255,255,255,.10)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)');
    k.circle(ctx, cx, cy, r); ctx.fillStyle = sh; ctx.fill();
  }

  function drawDart(ctx, x, y, who, sc, rot) {
    const c = PCOL[who];
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(sc, sc);
    // צל קטן על הלוח
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.beginPath(); ctx.ellipse(5, 4, 4, 2.2, 0.6, 0, Math.PI * 2); ctx.fill();
    // גוף
    ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(5, 9); ctx.stroke();
    const bg = ctx.createLinearGradient(4, 8, 14, 22);
    bg.addColorStop(0, '#e8ecf2'); bg.addColorStop(0.5, '#8d96a3'); bg.addColorStop(1, '#d6dbe2');
    ctx.strokeStyle = bg; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(5, 9); ctx.lineTo(12, 21); ctx.stroke();
    ctx.strokeStyle = c.dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(12, 21); ctx.lineTo(16, 28); ctx.stroke();
    // כנפיים
    ctx.fillStyle = c.main;
    ctx.beginPath(); ctx.moveTo(15, 26); ctx.lineTo(8, 36); ctx.lineTo(14, 38); ctx.lineTo(20, 31); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.light;
    ctx.beginPath(); ctx.moveTo(16, 27); ctx.lineTo(26, 31); ctx.lineTo(24, 37); ctx.lineTo(19, 33); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawCross(k, ctx, x, y, col, kSteady, holdK) {
    ctx.save();
    const r = 15;
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 5;
    k.circle(ctx, x, y, r); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 2.5;
    k.circle(ctx, x, y, r); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - r - 7, y); ctx.lineTo(x - 5, y); ctx.moveTo(x + 5, y); ctx.lineTo(x + r + 7, y);
    ctx.moveTo(x, y - r - 7); ctx.lineTo(x, y - 5); ctx.moveTo(x, y + 5); ctx.lineTo(x, y + r + 7);
    ctx.stroke();
    k.circle(ctx, x, y, 2.5); ctx.fillStyle = '#fff'; ctx.fill();
    if (holdK != null) {
      // טבעת יציבות: ירוקה כשהיד יציבה, אדומה כשהיא מתעייפת
      const st = 1 - Math.min(1, kSteady);
      ctx.strokeStyle = kSteady > 0.5 && holdK > 2 ? '#ff6b6b' : st > 0.75 ? '#7dffb0' : '#ffd166';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, r + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(st, 0.02, 1)); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPanel(g, ctx, S) {
    const two = !vsCpu(g);
    for (let i = 0; i < 2; i++) {
      const p = S.pl[i], y = 60 + i * 160, on = S.cur === i && !S.over;
      ctx.save();
      g.rr(ctx, 18, y, 230, 140, 18);
      ctx.fillStyle = on ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.28)'; ctx.fill();
      ctx.lineWidth = on ? 3 : 1.5; ctx.strokeStyle = on ? PCOL[i].main : 'rgba(255,255,255,.15)'; ctx.stroke();
      ctx.restore();
      const name = p.cpu ? g.t('cpu') : two ? g.t(i ? 'p2' : 'p1') : g.t('you');
      // אווטאר קטן: חץ בצבע השחקן
      if (!on) drawDart(ctx, 44, 84 + i * 160, i, 0.8, -0.5);
      g.text(ctx, name, 150, y + 26, { size: 20, color: PCOL[i].light });
      if (S.clk) {
        const t = p.clk;
        g.text(ctx, g.t('target'), 133, y + 62, { size: 15, color: 'rgba(255,255,255,.7)', weight: 600 });
        g.text(ctx, t > 21 ? '✔' : t === 21 ? g.t('bull') : String(t), 133, y + 98, { size: t === 21 ? 30 : 46, color: '#fff', weight: 900 });
        // פס התקדמות 1..21
        g.rr(ctx, 34, y + 124, 198, 7, 3.5); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fill();
        g.rr(ctx, 34, y + 124, 198 * Math.min(1, (t - 1) / 21), 7, 3.5); ctx.fillStyle = PCOL[i].main; ctx.fill();
      } else {
        const shown = on && !S.bust ? p.score - S.turnSum : p.score;
        g.text(ctx, String(shown), 133, y + 80, { size: 54, color: '#fff', weight: 900 });
        const avg = p.hist.length ? Math.round(p.hist.reduce((a, b) => a + b, 0) / p.hist.length) : 0;
        g.text(ctx, g.t('avg', { n: avg }), 133, y + 120, { size: 14, color: 'rgba(255,255,255,.6)', weight: 600 });
      }
      // חצים שנשארו בתור
      if (on) {
        const used = S.nThrown + (S.fly ? 1 : 0);
        for (let j = 0; j < 3; j++) {
          ctx.globalAlpha = j < 3 - used ? 1 : 0.25;
          drawDart(ctx, 30 + j * 15, y + 14, i, 0.62, 0.15);
        }
        ctx.globalAlpha = 1;
      }
    }
    if (!S.clk) {
      const b = DOUT_BTN, can = !S.started;
      ctx.save();
      g.rr(ctx, b.x, b.y, b.w, b.h, 12);
      ctx.fillStyle = S.dout ? 'rgba(255,209,102,.25)' : 'rgba(0,0,0,.3)'; ctx.fill();
      ctx.strokeStyle = can ? '#ffd166' : 'rgba(255,255,255,.15)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
      g.text(ctx, g.t('dout') + ': ' + g.t(S.dout ? 'on' : 'off') + (can ? ' (O)' : ''), b.x + b.w / 2, b.y + b.h / 2, { size: 15, color: can ? '#ffd166' : 'rgba(255,255,255,.55)', weight: 700, maxW: b.w - 14 });
    } else {
      g.text(ctx, g.t('clkHint'), 133, 560, { size: 14, color: 'rgba(255,255,255,.6)', weight: 600, maxW: 230 });
    }
  }

  function drawScene(g, ctx, S) {
    const t = S.t / 60;
    drawRoom(ctx, W, H, t);
    let hl = null;
    if (S.clk && !S.over) { const c = curP(S).clk; hl = c >= 21 ? 25 : c; }
    drawBoard(g, ctx, BX, BY, R, { hl, t });
    // חצים על הלוח
    for (const d of S.thrown) {
      if (d.pull != null) ctx.globalAlpha = Math.max(0, d.pull);
      drawDart(ctx, d.x, d.y + (d.fallY || 0), d.who, 1, d.rot);
      ctx.globalAlpha = 1;
    }
    // חץ באוויר
    if (S.fly) {
      const f = S.fly, u = f.t / f.dur, e = 1 - (1 - u) * (1 - u);
      const x = f.x0 + (f.tx - f.x0) * e, y = f.y0 + (f.ty - f.y0) * e - Math.sin(u * Math.PI) * 60;
      drawDart(ctx, x, y, S.cur, 2.4 - 1.4 * e, -0.3 + 0.3 * e);
    }
    drawPanel(g, ctx, S);
    // כוונת
    if (S.phase === 'aim' && !S.over && !g.demo) {
      const p = curP(S);
      if (p.cpu) drawCross(g, ctx, S.aim.x, S.aim.y, PCOL[S.cur].main, 0.3, null);
      else {
        const kS = steadyK(S.hold), wb = wobble(S, kS);
        drawCross(g, ctx, S.aim.x + wb.x, S.aim.y + wb.y, PCOL[S.cur].main, kS, S.holding ? S.hold : null);
      }
    }
    if (S.msgT > 0) {
      const a = Math.min(1, S.msgT / 20);
      g.text(ctx, S.msg, BX, 40, { size: 30, color: S.msgCol, stroke: 'rgba(0,0,0,.6)', strokeW: 6, alpha: a });
    }
    if (!g.demo && S.first && humanTurn(S) && S.phase === 'aim' && !S.started) {
      g.text(ctx, g.t(g.touch ? 'hintTouch' : 'hint'), BX, H - 18, { size: 17, color: '#fff', stroke: 'rgba(0,0,0,.6)', strokeW: 5, alpha: 0.75 + 0.25 * Math.sin(t * 4) });
    }
    if (!g.demo && humanTurn(S) && S.phase === 'aim' && vsCpu(g) === false && S.started) {
      g.text(ctx, g.t('turnOf', { name: g.t(S.cur ? 'p2' : 'p1') }), BX, H - 18, { size: 17, color: PCOL[S.cur].light, stroke: 'rgba(0,0,0,.6)', strokeW: 5 });
    }
  }

  // ================= טקסטים =================
  const TXT = {
    he: { title: 'אלוף החצים', help: ['הכוונת מתנדנדת קצת — החזק לחוץ כדי לייצב אותה, ושחרר כדי לזרוק', 'אל תחזיק יותר מדי: היד מתעייפת והכוונת רועדת שוב', 'עכבר: הזז לכוון, לחץ והחזק, שחרר. מקלדת: חצים לכוון, רווח להחזיק ולשחרר', '301: כל שחקן מתחיל ב-301 ומוריד את מה שפגע. מי שמגיע בדיוק ל-0 מנצח. עבר מתחת ל-0? חריגה, והתור לא נספר', 'סביב השעון: פגע ב-1, אחר כך ב-2… עד 20 ואז בבול', 'טבעת פנימית = פי 3, טבעת חיצונית = פי 2, בול = 50'], helpTouch: ['הכוונת מתנדנדת קצת — גע במסך והחזק כדי לייצב, ושחרר כדי לזרוק', 'הזז את האצבע תוך כדי החזקה כדי לכוון (הכוונת זזה עם האצבע)', 'אל תחזיק יותר מדי: היד מתעייפת והכוונת רועדת שוב', '301: מורידים מ-301 בדיוק עד 0. סביב השעון: 1, 2… 20 ואז בול', 'טבעת פנימית = פי 3, טבעת חיצונית = פי 2, בול = 50'], m_c301: '301 נגד המחשב', m_p301: '301 לשניים', m_cclk: 'סביב השעון נגד המחשב', m_pclk: 'סביב השעון לשניים', dout: 'דאבל-אאוט', on: 'פועל', off: 'כבוי', bustT: 'חריגה! התור לא נספר', turnTot: '{n} נקודות בתור', ton: 'וואו! {n} בתור אחד!', target: 'המטרה', bull: 'בול', miss: 'החטאה', you: 'אתה', avg: 'ממוצע לתור: {n}', dartsUsed: 'בסך הכול {n} חצים', cpuWins: 'המחשב ניצח הפעם', hint: 'לחץ והחזק כדי לייצב · שחרר כדי לזרוק', hintTouch: 'גע והחזק כדי לייצב · שחרר כדי לזרוק', clkHint: 'פגע במספר המהבהב' },
    en: { title: 'Dart Champ', help: ['The aim wobbles a little — hold to steady it, release to throw', "Don't hold too long: your arm gets tired and the aim shakes again", 'Mouse: move to aim, press and hold, release. Keyboard: arrows to aim, Space to hold and release', '301: everyone starts at 301 and subtracts their hits. Reach exactly 0 to win. Go below 0? Bust — the turn does not count', 'Around the clock: hit 1, then 2… up to 20, then the bull', 'Inner ring = ×3, outer ring = ×2, bull = 50'], helpTouch: ['The aim wobbles a little — touch and hold to steady it, release to throw', 'Slide your finger while holding to aim (the aim moves with your finger)', "Don't hold too long: your arm gets tired and the aim shakes again", '301: count down from 301 to exactly 0. Around the clock: 1, 2… 20, then the bull', 'Inner ring = ×3, outer ring = ×2, bull = 50'], m_c301: '301 vs computer', m_p301: '301 for two', m_cclk: 'Clock vs computer', m_pclk: 'Clock for two', dout: 'Double out', on: 'on', off: 'off', bustT: "Bust! The turn doesn't count", turnTot: '{n} points this turn', ton: 'Wow! {n} in one turn!', target: 'Target', bull: 'Bull', miss: 'Miss', you: 'You', avg: 'Turn average: {n}', dartsUsed: '{n} darts in total', cpuWins: 'The computer won this time', hint: 'Press and hold to steady · release to throw', hintTouch: 'Touch and hold to steady · release to throw', clkHint: 'Hit the flashing number' },
    ar: { title: 'بطل السهام', help: ['المؤشر يتمايل قليلاً — اضغط باستمرار لتثبيته، واترك لترمي', 'لا تضغط طويلاً: تتعب اليد ويرتجف المؤشر من جديد', 'الفأرة: حرّك للتصويب، اضغط واستمر، ثم اترك. لوحة المفاتيح: الأسهم للتصويب، المسافة للتثبيت والرمي', '301: يبدأ كل لاعب من 301 ويطرح ما أصابه. من يصل إلى 0 تماماً يفوز. نزلت تحت 0؟ تجاوز ولا يُحسب الدور', 'حول الساعة: أصب 1 ثم 2… حتى 20 ثم المركز', 'الحلقة الداخلية ×3، الحلقة الخارجية ×2، المركز = 50'], helpTouch: ['المؤشر يتمايل قليلاً — المس الشاشة باستمرار لتثبيته، واترك لترمي', 'حرّك إصبعك أثناء الضغط للتصويب', 'لا تضغط طويلاً: تتعب اليد ويرتجف المؤشر من جديد', '301: انزل من 301 إلى 0 تماماً. حول الساعة: 1، 2… 20 ثم المركز', 'الحلقة الداخلية ×3، الحلقة الخارجية ×2، المركز = 50'], m_c301: '301 ضد الكمبيوتر', m_p301: '301 للاعبَين', m_cclk: 'حول الساعة ضد الكمبيوتر', m_pclk: 'حول الساعة للاعبَين', dout: 'إنهاء بالمضاعف', on: 'مفعّل', off: 'متوقف', bustT: 'تجاوز! الدور لا يُحسب', turnTot: '{n} نقطة في الدور', ton: 'رائع! {n} في دور واحد!', target: 'الهدف', bull: 'المركز', miss: 'خطأ', you: 'أنت', avg: 'معدل الدور: {n}', dartsUsed: '{n} سهماً إجمالاً', cpuWins: 'فاز الكمبيوتر هذه المرة', hint: 'اضغط باستمرار للتثبيت · اترك للرمي', hintTouch: 'المس باستمرار للتثبيت · اترك للرمي', clkHint: 'أصب الرقم الوامض' },
    es: { title: 'Campeón de Dardos', help: ['La mira se balancea un poco: mantén pulsado para estabilizarla y suelta para lanzar', 'No esperes demasiado: el brazo se cansa y la mira vuelve a temblar', 'Ratón: mueve para apuntar, pulsa y mantén, suelta. Teclado: flechas para apuntar, Espacio para mantener y soltar', '301: todos empiezan en 301 y restan lo que aciertan. Llega justo a 0 para ganar. ¿Bajas de 0? Te pasaste y el turno no cuenta', 'Alrededor del reloj: acierta el 1, luego el 2… hasta el 20 y luego el centro', 'Anillo interior = ×3, anillo exterior = ×2, centro = 50'], helpTouch: ['La mira se balancea un poco: toca y mantén para estabilizarla, suelta para lanzar', 'Desliza el dedo mientras mantienes para apuntar', 'No esperes demasiado: el brazo se cansa y la mira vuelve a temblar', '301: baja de 301 justo a 0. Reloj: 1, 2… 20 y luego el centro', 'Anillo interior = ×3, anillo exterior = ×2, centro = 50'], m_c301: '301 contra la compu', m_p301: '301 para dos', m_cclk: 'Reloj contra la compu', m_pclk: 'Reloj para dos', dout: 'Cierre doble', on: 'sí', off: 'no', bustT: '¡Te pasaste! El turno no cuenta', turnTot: '{n} puntos en el turno', ton: '¡Guau! ¡{n} en un turno!', target: 'Objetivo', bull: 'Centro', miss: 'Fallo', you: 'Tú', avg: 'Media por turno: {n}', dartsUsed: '{n} dardos en total', cpuWins: 'Esta vez ganó la computadora', hint: 'Mantén para estabilizar · suelta para lanzar', hintTouch: 'Toca y mantén para estabilizar · suelta para lanzar', clkHint: 'Acierta el número que parpadea' },
    fr: { title: 'Champion de Fléchettes', help: ['Le viseur bouge un peu : maintiens appuyé pour le stabiliser, relâche pour lancer', "Ne tiens pas trop longtemps : le bras fatigue et le viseur tremble à nouveau", 'Souris : bouge pour viser, appuie et maintiens, relâche. Clavier : flèches pour viser, Espace pour tenir et lâcher', '301 : chacun part de 301 et retire ses points. Arrive pile à 0 pour gagner. En dessous de 0 ? Dépassement, le tour ne compte pas', "Le tour de l'horloge : touche le 1, puis le 2… jusqu'au 20, puis le centre", 'Anneau intérieur = ×3, anneau extérieur = ×2, centre = 50'], helpTouch: ['Le viseur bouge un peu : touche et maintiens pour le stabiliser, relâche pour lancer', 'Glisse le doigt en maintenant pour viser', "Ne tiens pas trop longtemps : le bras fatigue et le viseur tremble à nouveau", '301 : descends de 301 pile à 0. Horloge : 1, 2… 20, puis le centre', 'Anneau intérieur = ×3, anneau extérieur = ×2, centre = 50'], m_c301: '301 contre l’ordi', m_p301: '301 à deux', m_cclk: 'Horloge contre l’ordi', m_pclk: 'Horloge à deux', dout: 'Sortie double', on: 'oui', off: 'non', bustT: 'Dépassé ! Le tour ne compte pas', turnTot: '{n} points ce tour', ton: 'Waouh ! {n} en un tour !', target: 'Cible', bull: 'Centre', miss: 'Raté', you: 'Toi', avg: 'Moyenne par tour : {n}', dartsUsed: '{n} fléchettes au total', cpuWins: "L'ordinateur a gagné cette fois", hint: 'Maintiens pour stabiliser · relâche pour lancer', hintTouch: 'Touche et maintiens · relâche pour lancer', clkHint: 'Touche le numéro qui clignote' },
    pt: { title: 'Campeão dos Dardos', help: ['A mira balança um pouco: segure para estabilizar e solte para lançar', 'Não segure demais: o braço cansa e a mira volta a tremer', 'Mouse: mova para mirar, aperte e segure, solte. Teclado: setas para mirar, Espaço para segurar e soltar', '301: todos começam em 301 e subtraem os acertos. Chegue exatamente a 0 para vencer. Passou de 0? Estourou, a rodada não conta', 'Volta ao relógio: acerte o 1, depois o 2… até o 20 e então o centro', 'Anel interno = ×3, anel externo = ×2, centro = 50'], helpTouch: ['A mira balança um pouco: toque e segure para estabilizar, solte para lançar', 'Deslize o dedo enquanto segura para mirar', 'Não segure demais: o braço cansa e a mira volta a tremer', '301: desça de 301 exatamente até 0. Relógio: 1, 2… 20 e então o centro', 'Anel interno = ×3, anel externo = ×2, centro = 50'], m_c301: '301 contra o PC', m_p301: '301 para dois', m_cclk: 'Relógio contra o PC', m_pclk: 'Relógio para dois', dout: 'Fechar no duplo', on: 'sim', off: 'não', bustT: 'Estourou! A rodada não conta', turnTot: '{n} pontos na rodada', ton: 'Uau! {n} numa rodada!', target: 'Alvo', bull: 'Centro', miss: 'Errou', you: 'Você', avg: 'Média por rodada: {n}', dartsUsed: '{n} dardos no total', cpuWins: 'O computador venceu desta vez', hint: 'Segure para estabilizar · solte para lançar', hintTouch: 'Toque e segure · solte para lançar', clkHint: 'Acerte o número piscando' },
    ru: { title: 'Чемпион дартса', help: ['Прицел немного качается — зажми, чтобы успокоить его, и отпусти, чтобы бросить', 'Не держи слишком долго: рука устаёт, и прицел снова дрожит', 'Мышь: веди, чтобы целиться, зажми и отпусти. Клавиатура: стрелки — прицел, Пробел — зажать и отпустить', '301: все начинают с 301 и вычитают попадания. Нужно ровно 0. Ушёл ниже 0? Перебор — ход не считается', 'Вокруг часов: попади в 1, потом в 2… до 20, потом в яблочко', 'Внутреннее кольцо = ×3, внешнее = ×2, яблочко = 50'], helpTouch: ['Прицел немного качается — коснись и держи, чтобы успокоить, отпусти, чтобы бросить', 'Веди пальцем, удерживая, чтобы целиться', 'Не держи слишком долго: рука устаёт, и прицел снова дрожит', '301: от 301 ровно до 0. Часы: 1, 2… 20, потом яблочко', 'Внутреннее кольцо = ×3, внешнее = ×2, яблочко = 50'], m_c301: '301 с компьютером', m_p301: '301 вдвоём', m_cclk: 'Часы с компьютером', m_pclk: 'Часы вдвоём', dout: 'Закрытие удвоением', on: 'вкл', off: 'выкл', bustT: 'Перебор! Ход не считается', turnTot: '{n} очков за ход', ton: 'Ого! {n} за один ход!', target: 'Цель', bull: 'Яблочко', miss: 'Мимо', you: 'Ты', avg: 'В среднем за ход: {n}', dartsUsed: 'Всего дротиков: {n}', cpuWins: 'В этот раз победил компьютер', hint: 'Зажми, чтобы успокоить · отпусти для броска', hintTouch: 'Коснись и держи · отпусти для броска', clkHint: 'Попади в мигающее число' },
    de: { title: 'Dart-Champ', help: ['Das Fadenkreuz wackelt ein bisschen – halte gedrückt, um es zu beruhigen, lass los zum Werfen', 'Halte nicht zu lange: Der Arm wird müde und das Fadenkreuz zittert wieder', 'Maus: bewegen zum Zielen, drücken und halten, loslassen. Tastatur: Pfeile zum Zielen, Leertaste halten und loslassen', '301: Alle starten bei 301 und ziehen ihre Treffer ab. Genau 0 gewinnt. Unter 0? Überworfen – die Runde zählt nicht', 'Rund um die Uhr: Triff die 1, dann die 2 … bis 20, dann das Bull', 'Innerer Ring = ×3, äußerer Ring = ×2, Bull = 50'], helpTouch: ['Das Fadenkreuz wackelt ein bisschen – tippe und halte, um es zu beruhigen, lass los zum Werfen', 'Schiebe den Finger beim Halten, um zu zielen', 'Halte nicht zu lange: Der Arm wird müde und das Fadenkreuz zittert wieder', '301: von 301 genau auf 0. Uhr: 1, 2 … 20, dann das Bull', 'Innerer Ring = ×3, äußerer Ring = ×2, Bull = 50'], m_c301: '301 gegen PC', m_p301: '301 zu zweit', m_cclk: 'Uhr gegen PC', m_pclk: 'Uhr zu zweit', dout: 'Double-Out', on: 'an', off: 'aus', bustT: 'Überworfen! Die Runde zählt nicht', turnTot: '{n} Punkte in der Runde', ton: 'Wow! {n} in einer Runde!', target: 'Ziel', bull: 'Bull', miss: 'Daneben', you: 'Du', avg: 'Schnitt pro Runde: {n}', dartsUsed: 'Insgesamt {n} Pfeile', cpuWins: 'Diesmal hat der Computer gewonnen', hint: 'Halten zum Beruhigen · loslassen zum Werfen', hintTouch: 'Tippen und halten · loslassen zum Werfen', clkHint: 'Triff die blinkende Zahl' },
  };

  GK.register('darts', {
    w: W, h: H, bg: '#16293d', accent: '#ff6b6b',
    modes: [{ id: 'c301', label: 'm_c301' }, { id: 'p301', label: 'm_p301' }, { id: 'cclk', label: 'm_cclk' }, { id: 'pclk', label: 'm_pclk' }],
    diffs: true, diffModes: ['c301', 'cclk'], diffDefault: 1,
    noBest: true,
    touch: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['ArrowRight', '▶'], null, ['Space', '🎯']],
    text: TXT,

    init(g) {
      g.s = newState(g);
      const S = g.s;
      if (g.demo) {
        S.clk = false;
        const pts = [spotOf(20, 3), spotOf(20, 1), spotOf(25, 2), spotOf(19, 3), spotOf(14, 1)];
        pts.forEach((p, i) => S.thrown.push({ x: p.x + (i - 2) * 3, y: p.y + 2, who: i < 3 ? 0 : 1, rot: (i - 2) * 0.08 }));
        S.pl[0].score = 141; S.pl[1].score = 187;
        S.phase = 'wait';
      }
    },

    step(g) {
      const S = g.s;
      S.t++;
      if (S.msgT > 0) S.msgT--;
      // חצים שנשלפים או נופלים
      for (let i = S.thrown.length - 1; i >= 0; i--) {
        const d = S.thrown[i];
        if (d.falling) { d.vy = (d.vy || 0) + 0.5; d.fallY = (d.fallY || 0) + d.vy; if (d.fallY > 500) S.thrown.splice(i, 1); }
        else if (d.pull != null) { d.pull -= 0.06; d.y -= 2; if (d.pull <= 0) S.thrown.splice(i, 1); }
      }
      if (S.over) return;
      if (S.phase === 'fly' && S.fly) {
        if (++S.fly.t >= S.fly.dur) land(g, S);
      } else if (S.phase === 'aim') {
        const p = curP(S);
        if (p.cpu) cpuStep(g, S);
        else {
          // מקלדת: חצים מזיזים, רווח מחזיק
          const ax = g.axis();
          const sp = S.holding ? 2.2 : 4.5;
          if (ax.x || ax.y) { S.aim.x += ax.x * sp; S.aim.y += ax.y * sp; }
          S.aim.x = clamp(S.aim.x, BX - R * 1.35, BX + R * 1.35);
          S.aim.y = clamp(S.aim.y, BY - R * 1.3, BY + R * 1.3);
          if ((g.hit('Space') || g.hit('Enter')) && !S.holding) { S.holding = true; S.hold = 0; S.holdBy = g.hit('Space') ? 'Space' : 'Enter'; }
          if (g.hit('KeyO')) toggleDout(g, S);
          if (S.holding) {
            S.hold += 1 / 60;
            if (S.holdBy && S.holdBy !== 'ptr' && !g.key(S.holdBy)) release(g, S);
            if (S.hold > 5.5) release(g, S);   // אי אפשר להחזיק לנצח
            if (S.holding && Math.floor(S.hold * 60) === 78) g.sfx('tick', { p: 1.3 });
          }
        }
      }
      // שורת מידע
      if (S.clk) g.hud([[g.t(vsCpu(g) ? 'you' : 'p1'), S.pl[0].clk > 21 ? '✔' : S.pl[0].clk === 21 ? g.t('bull') : S.pl[0].clk, PCOL[0].main], [vsCpu(g) ? g.t('cpu') : g.t('p2'), S.pl[1].clk > 21 ? '✔' : S.pl[1].clk === 21 ? g.t('bull') : S.pl[1].clk, PCOL[1].main]]);
      else g.hud([[g.t(vsCpu(g) ? 'you' : 'p1'), S.pl[0].score, PCOL[0].main], [vsCpu(g) ? g.t('cpu') : g.t('p2'), S.pl[1].score, PCOL[1].main], [g.t('dout'), g.t(S.dout ? 'on' : 'off')]]);
    },

    idle(g) { const S = g.s; if (S) S.t++; },

    // בוט לבדיקות (GK.bot): "אדם רגיל" (HumanBot ברמה 0.6) בכיסא של השחקן — אותה זריקה של בן אדם כמו המחשב:
    // מזיז את הכוונת (עם הטעות של היד), מחזיק עד שהיא יציבה ומשחרר
    bot(g) {
      const S = g.s, HB = window.HumanBot;
      if (!S || S.over || S.phase !== 'aim' || !humanTurn(S)) return;
      if (!S.botT) {
        const tg = planTarget(S, curP(S), S.dout);
        if (HB) { if (!S.botH) S.botH = new HB.Human(0.6); const h = humanThrow(S.botH, tg, S.clk); S.botT = { x: h.x, y: h.y, hold: h.hold }; }
        else S.botT = { x: tg.x, y: tg.y, hold: 1.5 };
      }
      const tg = S.botT;
      if (!S.holding) { S.aim.x += (tg.x - S.aim.x) * 0.15; S.aim.y += (tg.y - S.aim.y) * 0.15; }
      if (!S.holding && Math.hypot(tg.x - S.aim.x, tg.y - S.aim.y) < 0.5) { S.aim.x = tg.x; S.aim.y = tg.y; S.holding = true; S.hold = 0; S.holdBy = 'ptr'; }
      if (S.holding && S.hold >= tg.hold) { S.botT = null; release(g, S); }
    },

    onPause(g) { const S = g.s; if (S) { S.holding = false; S.hold = 0; S.drag = null; } },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || S.over) return;
      const mouse = p.kind === 'mouse';
      if (type === 'down') {
        if (!S.clk && inBtn(p, DOUT_BTN)) { toggleDout(g, S); return; }
        if (S.phase !== 'aim' || !humanTurn(S) || S.holding) return;
        if (mouse) { S.aim.x = p.x; S.aim.y = p.y; }
        S.drag = { id: p.id, x: p.x, y: p.y, ax: S.aim.x, ay: S.aim.y, mouse };
        S.holding = true; S.hold = 0; S.holdBy = 'ptr';
      } else if (type === 'move') {
        if (S.phase !== 'aim' || !humanTurn(S)) return;
        if (S.drag && S.drag.id === p.id) {
          if (S.drag.mouse) { S.aim.x = p.x; S.aim.y = p.y; }
          else { S.aim.x = S.drag.ax + (p.x - S.drag.x); S.aim.y = S.drag.ay + (p.y - S.drag.y); }
        } else if (mouse && !S.holding) { S.aim.x = p.x; S.aim.y = p.y; }
        S.aim.x = clamp(S.aim.x, BX - R * 1.35, BX + R * 1.35);
        S.aim.y = clamp(S.aim.y, BY - R * 1.3, BY + R * 1.3);
      } else if (type === 'up') {
        if (S.drag && S.drag.id === p.id) { S.first = false; release(g, S); }
      }
    },

    draw(g, ctx) { if (g.s) drawScene(g, ctx, g.s); },

    cover(ctx, w, h, k) {
      ctx.save();
      drawRoom(ctx, w, h, 0.5);
      const cx = w * 0.6, cy = h * 0.5, r = h * 0.38;
      drawBoard(k, ctx, cx, cy, r, { hl: null });
      const sp = (n, m) => { const s = spotOf(n, m); return { x: cx + (s.x - BX) / R * r, y: cy + (s.y - BY) / R * r }; };
      const a = sp(20, 3), b = sp(25, 2), c = sp(19, 3);
      drawDart(ctx, a.x - 4, a.y, 0, 1.5, -0.05);
      drawDart(ctx, a.x + 8, a.y + 2, 0, 1.5, 0.08);
      drawDart(ctx, b.x, b.y, 1, 1.5, 0);
      drawDart(ctx, c.x, c.y, 1, 1.5, 0.1);
      // חץ באוויר עם שובל
      for (let i = 0; i < 10; i++) { ctx.globalAlpha = 0.08 + i * 0.05; k.circle(ctx, w * 0.1 + i * 26, h * 0.85 - i * 20 + i * i * 0.9, 3 + i * 0.3); ctx.fillStyle = '#fff'; ctx.fill(); }
      ctx.globalAlpha = 1;
      drawDart(ctx, w * 0.36, h * 0.6, 0, 3.6, -0.35);
      drawCross(k, ctx, sp(20, 3).x - 30, sp(20, 3).y + 80, '#ffd166', 0.1, null);
      ctx.restore();
    },
  });
})();
