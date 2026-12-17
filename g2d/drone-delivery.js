// ============================================================
//  זוזו השליח — משחק 2D של URotation (המנוע: g2d/kit.js)
//  רחפן קטן עם פרצוף מחייך מעביר חבילות בעיר: כוח משיכה, מנוע למעלה ודחיפה לצדדים.
//  נוחתים בעדינות על הגג הירוק, החבילה נתלית מתחת, ומורידים אותה על הגג של הלקוח.
//  רוח, ציפורים ואנטנות. הסוללה נגמרת — אז כדאי לטוס חכם. 15 שלבים עם כוכבים.
// ============================================================
(function () {
  const W = 800, H = 600, TAU = Math.PI * 2, GROUND = 572;
  const GRAV = 0.085, THRUST = 0.2, SIDE = 0.11, MAXV = 6;
  const DW = 28, DH = 16, BOX = 26;            // חצי רוחב הרחפן, גובה עד הרגליים, גובה החבילה
  const SAFE = 2.3, HARD = 5.2;
  const U = GK.U;
  // שלבים: רוחב העיר, בניינים, משלוחים, רוח, ציפורים, אנטנות
  const LEVELS = [
    { w: 800, n: 5, del: 1, wind: 0, birds: 0, ant: 0 },
    { w: 900, n: 6, del: 1, wind: 0.25, birds: 0, ant: 0 },
    { w: 1000, n: 7, del: 2, wind: 0, birds: 0, ant: 1 },
    { w: 1100, n: 7, del: 1, wind: -0.5, birds: 1, ant: 1 },
    { w: 1200, n: 8, del: 2, wind: 0.45, birds: 1, ant: 2 },
    { w: 1250, n: 9, del: 2, wind: -0.7, birds: 1, ant: 2 },
    { w: 1350, n: 9, del: 2, wind: 0.8, birds: 2, ant: 2 },
    { w: 1400, n: 10, del: 3, wind: 0.3, birds: 2, ant: 3 },
    { w: 1500, n: 10, del: 2, wind: -0.95, birds: 2, ant: 3 },
    { w: 1550, n: 11, del: 3, wind: 0.9, birds: 3, ant: 3 },
    { w: 1650, n: 12, del: 3, wind: -1.0, birds: 3, ant: 4 },
    { w: 1700, n: 12, del: 3, wind: 1.1, birds: 3, ant: 4 },
    { w: 1800, n: 13, del: 4, wind: -0.8, birds: 4, ant: 4 },
    { w: 1900, n: 14, del: 4, wind: 1.2, birds: 4, ant: 5 },
    { w: 2000, n: 15, del: 4, wind: -1.3, birds: 5, ant: 5 },
  ];
  const BCOL = ['#e8806a', '#6aa8e8', '#e8c46a', '#8ad08a', '#c08ae0', '#f09ac0', '#7ad0d0', '#d0a080'];
  const KIDS = ['#ff8fc8', '#7fd8ff', '#ffd84d', '#9dff8a', '#c59bff', '#ffb36b'];

  // ---------- בניית שלב (קבוע לפי מספר השלב) ----------
  function build(n) {
    const L = LEVELS[n - 1], rnd = U.seeded(n * 7919 + 13);
    const r = (a, b) => a + rnd() * (b - a);
    const blds = [];
    let x = 30;
    const avg = (L.w - 60) / L.n;
    for (let i = 0; i < L.n; i++) {
      const w = Math.max(80, Math.min(170, avg * r(0.62, 0.85)));
      const top = i === 0 ? 470 : r(n < 3 ? 380 : 260, 500 - (i % 3) * 30);
      blds.push({ x, w, top, col: BCOL[Math.floor(rnd() * BCOL.length)], win: Math.floor(rnd() * 3), i });
      x += w + Math.max(12, avg - w) * r(0.6, 1.2);
      if (x > L.w - 90) break;
    }
    // החבילות: איסוף והורדה בבניינים שונים ורחוקים
    const jobs = [];
    const free = blds.slice(1).map(b => b.i);
    let from = 0;
    for (let k = 0; k < L.del; k++) {
      const cand = free.filter(i => Math.abs(blds[i].x - blds[from].x) > 180);
      const pick = cand.length ? cand : free;
      let a = 0, b = 0;
      for (let tries = 0; tries < 12; tries++) {   // לא חוזרים על אותו משלוח פעמיים
        a = pick[Math.floor(rnd() * pick.length)];
        const far = free.filter(i => i !== a && Math.abs(blds[i].x - blds[a].x) > 260);
        const pool = far.length ? far : free.filter(i => i !== a);
        b = pool[Math.floor(rnd() * pool.length)];
        if (!jobs.some(j => (j.from === a && j.to === b) || j.from === a)) break;
      }
      jobs.push({ from: a, to: b, kid: KIDS[k % KIDS.length] });
      from = b;
    }
    // אנטנות על גגות שלא משתמשים בהם
    const used = new Set([0]); jobs.forEach(j => { used.add(j.from); used.add(j.to); });
    const ants = [];
    const spare = blds.filter(b => !used.has(b.i));
    for (let k = 0; k < L.ant && spare.length; k++) { const b = spare.splice(Math.floor(rnd() * spare.length), 1)[0]; ants.push({ x: b.x + b.w * r(0.3, 0.7), y: b.top, h: r(50, 85) }); }
    const birds = [];
    for (let k = 0; k < L.birds; k++) { const cx = r(260, L.w - 200); birds.push({ cx, y: r(120, 240), range: r(90, 200), sp: r(0.008, 0.016) * (rnd() < 0.5 ? 1 : -1), ph: rnd() * TAU, hit: 0 }); }
    // סוללה לפי אורך המסלול
    let route = 0, px = blds[0].x + blds[0].w / 2;
    for (const j of jobs) { for (const i of [j.from, j.to]) { const cx = blds[i].x + blds[i].w / 2; route += Math.abs(cx - px) + 260; px = cx; } }
    const capF = route * 2 + 1400 + Math.abs(L.wind) * 900;
    return { L, blds, jobs, ants, birds, capF, w: L.w };
  }
  const padX = b => b.x + b.w / 2;

  // ---------- פיזיקה ----------
  function input(g) {
    const S = g.s, ai = S.ai || {};
    let up = g.key('ArrowUp') || g.key('KeyW') || g.key('Space') || !!ai.up;
    let lr = (g.key('ArrowRight') || g.key('KeyD') ? 1 : 0) - (g.key('ArrowLeft') || g.key('KeyA') ? 1 : 0) + (ai.lr || 0);
    if (S.ptr) {
      up = true;
      const dx = S.ptr.x + S.camX - S.d.x;
      if (Math.abs(dx) > 40) lr += dx > 0 ? 1 : -1;
      if (S.ptr.y > S.d.y + 60 - 0) up = S.t % 3 === 0;   // אצבע מתחת לרחפן — יורדים לאט
    }
    return { up, lr: U.clamp(lr, -1, 1) };
  }
  function windNow(S) {
    const w = S.lv.L.wind;
    return w * (0.75 + 0.25 * Math.sin(S.t * 0.013)) + (S.gust ? S.gust.v : 0);
  }
  function bottomOf(S) { return S.d.y + DH + (S.carry ? BOX : 0); }

  function surfaceBelow(S, x) {   // הגובה הכי גבוה מתחת לרחפן
    let top = GROUND, b = null;
    for (const bl of S.lv.blds) if (x + DW * 0.7 > bl.x && x - DW * 0.7 < bl.x + bl.w && bl.top < top) { top = bl.top; b = bl; }
    return { top, b };
  }

  function physics(g) {
    const S = g.s, d = S.d;
    const inp = S.dead ? { up: false, lr: 0 } : input(g);
    S.inp = inp;
    if (S.landed) {
      if (inp.up && S.battery > 0) { S.landed = null; d.vy = -0.6; }
      else {
        d.vx *= 0.7; d.vy = 0; d.x += d.vx;
        const bl = S.landed;
        if (bl.ground || (d.x > bl.x - DW * 0.5 && d.x < bl.x + bl.w + DW * 0.5)) return;
        S.landed = null;   // החליק מקצה הגג
      }
    }
    let ax = 0, ay = GRAV + (S.carry ? 0.012 : 0);
    if (S.battery > 0) {
      if (inp.up) ay -= THRUST;
      ax += inp.lr * SIDE;
      const use = 0.55 + (inp.up ? 0.75 : 0) + (inp.lr ? 0.25 : 0);
      S.battery = Math.max(0, S.battery - use / S.lv.capF);
      if (S.battery <= 0 && !S.deadMsg) { S.deadMsg = true; g.msg(g.t('empty'), 1500, '#ff8a8a'); g.sfx('lose'); }
    }
    ax += windNow(S) * 0.03;
    d.vx = U.clamp((d.vx + ax) * 0.988, -MAXV, MAXV);
    d.vy = U.clamp((d.vy + ay) * 0.992, -MAXV, MAXV + 2);
    d.x += d.vx; d.y += d.vy;
    d.tilt += (U.clamp(d.vx * 0.09 + inp.lr * 0.12, -0.45, 0.45) - d.tilt) * 0.15;
    // גבולות
    if (d.x < DW) { d.x = DW; d.vx = Math.abs(d.vx) * 0.4; }
    if (d.x > S.lv.w - DW) { d.x = S.lv.w - DW; d.vx = -Math.abs(d.vx) * 0.4; }
    if (d.y < 30) { d.y = 30; d.vy = Math.abs(d.vy) * 0.3; }
    // בניינים: נחיתה על הגג או מכה בצד
    const bot = bottomOf(S);
    for (const bl of S.lv.blds) {
      const inX = d.x + DW > bl.x && d.x - DW < bl.x + bl.w;
      if (!inX || bot < bl.top) continue;
      const prevBot = bot - d.vy;
      if (prevBot <= bl.top + 1 && d.vy >= 0) { touchDown(g, bl, bl.top); return; }
      // מהצד
      const fromLeft = d.x < bl.x + bl.w / 2;
      const sp = Math.abs(d.vx);
      d.x = fromLeft ? bl.x - DW - 0.5 : bl.x + bl.w + DW + 0.5;
      d.vx = (fromLeft ? -1 : 1) * Math.max(1.2, sp * 0.45);
      bump(g, sp, d.x + (fromLeft ? DW : -DW), d.y);
    }
    if (bot >= GROUND) { touchDown(g, null, GROUND); return; }
    // אנטנות
    for (const a of S.lv.ants) if (Math.abs(d.x - a.x) < DW + 3 && bot > a.y - a.h && d.y - 10 < a.y) { d.vx = (d.x < a.x ? -1 : 1) * 2.4; d.vy = -1; bump(g, 3.2, a.x, Math.max(a.y - a.h, d.y)); }
    // ציפורים
    for (const b of S.lv.birds) {
      if (b.hit > 0) continue;
      const bx = b.cx + Math.sin(S.t * b.sp + b.ph) * b.range, by = b.y + Math.sin(S.t * 0.05 + b.ph) * 10;
      if (Math.hypot(d.x - bx, d.y - by) < DW + 10) {
        b.hit = 160; d.vx += (d.x < bx ? -2 : 2); d.vy -= 1.2;
        S.battery = Math.max(0, S.battery - 0.04);
        g.sfx('pop', { p: 1.6 }); g.float(bx, by - 20, g.t('tweet'), { color: '#ffffff', size: 18 });
        g.burst(bx, by, { n: 10, color: ['#ffffff', '#d0d8e8'], speed: 2.5, life: 30, gravity: 0.04, shape: 'square', size: 3 });
      }
    }
  }
  function bump(g, sp, x, y) {
    const S = g.s;
    if (sp >= HARD) return crash(g);
    if (sp > 1.2 && S.bumpCool <= 0) {
      S.bumpCool = 20; S.battery = Math.max(0, S.battery - 0.025);
      g.sfx('bounce'); g.shake(4);
      g.burst(x, y, { n: 8, color: ['#ffd84d', '#ffffff'], speed: 2.5, life: 18, gravity: 0.1 });
      g.float(x, y - 16, g.t('bonk'), { color: '#ffd84d', size: 18 });
    }
  }
  function crash(g) {
    const S = g.s;
    if (S.dead) return;
    S.dead = 1; S.failWhy = 'crashed';
    g.shake(14); g.flash('#ff5a5a', 0.3); g.sfx('boom');
    g.burst(S.d.x, S.d.y, { n: 36, color: ['#ffd84d', '#ff8a5a', '#ffffff', '#8a90a8'], speed: 5, life: 45, gravity: 0.12 });
    S.d.vy = -3; S.d.spin = 0.25;
  }
  function touchDown(g, bl, top) {
    const S = g.s, d = S.d;
    const vy = d.vy, sp = Math.hypot(d.vx, d.vy);
    d.y = top - DH - (S.carry ? BOX : 0);
    if (vy >= HARD - 0.6 || sp >= HARD) { crash(g); d.vy = -2; return; }
    if (vy > SAFE) { d.vy = -vy * 0.35; bump(g, 2, d.x, top); return; }   // נחיתה קשה — קפיצה קטנה
    if (!S.landed && vy > 0.4) { g.sfx('place', { p: 0.8 }); g.burst(d.x, top, { n: 6, color: '#ffffff', speed: 1.4, life: 16, dir: -Math.PI / 2, spread: 2.6, gravity: 0 }); }
    d.vy = 0; d.tilt *= 0.5;
    S.landed = bl || { ground: true };
  }

  function jobLogic(g) {
    const S = g.s, J = S.lv.jobs[S.job];
    if (!J || S.dead || !S.landed || S.landed.ground) { S.hold = 0; return; }
    const bl = S.landed, d = S.d;
    const onPad = Math.abs(d.x - padX(bl)) < bl.w / 2 - 4;
    if (!onPad) { S.hold = 0; return; }
    if (!S.carry && bl.i === J.from) {
      if (++S.hold >= 24) { S.carry = true; S.hold = 0; d.y -= BOX; g.sfx('power'); g.float(d.x, d.y - 30, g.t('gotIt'), { color: '#9dff8a', size: 20 }); }
    } else if (S.carry && bl.i === J.to) {
      if (++S.hold >= 24) {
        S.carry = false; S.hold = 0; S.job++; d.y += BOX;
        S.happy = { i: bl.i, t: 90 };
        g.sfx('win'); g.burst(padX(bl), bl.top - 20, { n: 30, color: ['#ffd84d', '#ff8fc8', '#7fd8ff', '#9dff8a'], speed: 4, life: 46, gravity: 0.08 });
        if (S.job >= S.lv.jobs.length) { S.done = 70; }
        else g.msg(g.t('nextPkg', { n: S.job + 1, m: S.lv.jobs.length }), 1300, '#9dff8a');
      }
    } else S.hold = 0;
  }

  // ---------- בוט: טס לגובה בטוח, מתקדם, יורד לאט ----------
  function botPlay(g) {
    const S = g.s, d = S.d, J = S.lv.jobs[S.job];
    S.ai = { up: false, lr: 0 };
    S.ptr = null;   // הבוט נוהג בעצמו
    if (!J || S.dead || S.done) return;
    const tb = S.lv.blds[S.carry ? J.to : J.from], tx = padX(tb);
    const dx = tx - d.x;
    let lo = Math.min(d.x, tx) - 40, hi = Math.max(d.x, tx) + 40, roof = 9999;
    for (const bl of S.lv.blds) if (bl.x + bl.w > lo && bl.x < hi) roof = Math.min(roof, bl.top);
    for (const a of S.lv.ants) if (a.x > lo && a.x < hi) roof = Math.min(roof, a.y - a.h);
    const cruise = Math.max(70, roof - 70 - (S.carry ? BOX : 0));
    const bot = bottomOf(S);
    let wantVy, wantVx;
    if (Math.abs(dx) > 14) {
      wantVy = U.clamp((cruise - d.y) * 0.04, -2.2, 2.2);
      wantVx = d.y > cruise + 25 ? 0 : U.clamp(dx * 0.025, -3.2, 3.2);
      if (S.landed && Math.abs(dx) > 14) { S.ai.up = true; return; }
    } else {
      const h = tb.top - bot;
      wantVy = h > 80 ? 1.8 : h > 25 ? 1.1 : 0.7;
      wantVx = U.clamp(dx * 0.06, -1, 1);
      if (S.landed) return;
    }
    S.ai.up = d.vy > wantVy;
    const ev = wantVx - d.vx - windNow(S) * 0.3;
    S.ai.lr = ev > 0.15 ? 1 : ev < -0.15 ? -1 : 0;
  }

  // ---------- ציור ----------
  function skyCols(n) { return n <= 5 ? ['#7ec8ff', '#d8f0ff'] : n <= 10 ? ['#ff9a7a', '#ffd8a0'] : ['#14204a', '#3a4a8a']; }
  function drawSky(ctx, S, t, n) {
    const [a, b] = skyCols(n);
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, a); gr.addColorStop(1, b);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const night = n > 10;
    if (night) { ctx.fillStyle = '#fff'; for (let k = 0; k < 50; k++) { ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 2 + k); ctx.fillRect((k * 137) % W, (k * 71) % 260, 2, 2); } ctx.globalAlpha = 1; }
    ctx.fillStyle = night ? '#fff6d0' : n > 5 ? '#ffd27a' : '#fff3a0';
    U.circle(ctx, 640 - S.camX * 0.05, 100, night ? 34 : 42); ctx.fill();
    if (night) { ctx.fillStyle = a; U.circle(ctx, 654 - S.camX * 0.05, 92, 30); ctx.fill(); }
    // עננים שזזים עם הרוח
    for (const c of S.clouds) {
      const x = ((c.x - S.camX * 0.25 + S.t * c.v * (S.lv ? S.lv.L.wind || 0.2 : 0.2)) % (W + 300) + W + 300) % (W + 300) - 150;
      ctx.fillStyle = night ? 'rgba(200,210,255,.18)' : 'rgba(255,255,255,.85)';
      for (let k = 0; k < 4; k++) { U.circle(ctx, x + k * 26 * c.s, c.y - (k % 2) * 12 * c.s, 24 * c.s); ctx.fill(); }
    }
    // קו רקיע רחוק
    ctx.fillStyle = night ? '#24305e' : n > 5 ? '#d88a8a' : '#a8c8e8';
    for (let k = 0; k < 30; k++) {
      const x = ((k * 61 - S.camX * 0.4) % 1830 + 1830) % 1830 - 30, hh = 80 + ((k * 37) % 90);
      ctx.fillRect(x, GROUND - hh, 52, hh);
    }
  }
  function drawBuilding(ctx, bl, t, night, job) {
    const h = GROUND - bl.top;
    const gr = ctx.createLinearGradient(bl.x, 0, bl.x + bl.w, 0);
    gr.addColorStop(0, U.shade(bl.col, 0.12)); gr.addColorStop(1, U.shade(bl.col, -0.18));
    ctx.fillStyle = gr; ctx.fillRect(bl.x, bl.top, bl.w, h);
    ctx.fillStyle = U.shade(bl.col, -0.35); ctx.fillRect(bl.x - 4, bl.top - 6, bl.w + 8, 8);
    // חלונות
    const cols = Math.max(2, Math.floor((bl.w - 16) / 26)), sp = (bl.w - 16) / cols;
    for (let y = bl.top + 18; y < GROUND - 26; y += 34) {
      for (let c = 0; c < cols; c++) {
        const lit = night ? ((c * 7 + y + bl.i * 3) % 5) > 1 : false;
        ctx.fillStyle = lit ? '#ffe680' : night ? '#2a3050' : 'rgba(220,240,255,.85)';
        ctx.fillRect(bl.x + 8 + c * sp + 3, y, sp - 6, 18);
        if (!night) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(bl.x + 8 + c * sp + 3, y, 4, 18); }
      }
    }
    ctx.fillStyle = U.shade(bl.col, -0.45); ctx.fillRect(bl.x + bl.w / 2 - 10, GROUND - 26, 20, 26);
    void t; void job;
  }
  function drawPad(ctx, bl, kind, t, kid, happy) {
    const x = padX(bl), y = bl.top - 2;
    ctx.fillStyle = kind === 'from' ? '#3aaa52' : kind === 'to' ? '#ff6fa3' : '#8a90a8';
    ctx.beginPath(); ctx.ellipse(x, y, Math.min(34, bl.w / 2 - 6), 6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, Math.min(24, bl.w / 2 - 14), 4, 0, 0, TAU); ctx.stroke();
    if (kind === 'home') { ctx.fillStyle = '#fff'; ctx.font = '900 9px Arial'; ctx.textAlign = 'center'; ctx.fillText('H', x, y + 3); }
    if (kind === 'from') drawBox(ctx, x, y - 13, 1);
    if (kind === 'from' || kind === 'to') {   // עמוד אור מהבהב
      ctx.save(); ctx.globalAlpha = 0.18 + 0.1 * Math.sin(t * 5);
      const lg = ctx.createLinearGradient(0, y - 160, 0, y);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, kind === 'from' ? '#9dff8a' : '#ff8fc8');
      ctx.fillStyle = lg; ctx.fillRect(x - 18, y - 160, 36, 160);
      ctx.restore();
    }
    if (kind === 'to' || happy) drawKid(ctx, bl.x + bl.w - 14, bl.top, kid, t, happy);
  }
  function drawKid(ctx, x, y, col, t, happy) {
    const jump = happy ? Math.abs(Math.sin(t * 9)) * 8 : 0;
    ctx.save(); ctx.translate(x, y - jump);
    ctx.fillStyle = col; U.rr(ctx, -6, -20, 12, 14, 5); ctx.fill();
    ctx.fillStyle = '#ffd9b8'; U.circle(ctx, 0, -26, 7); ctx.fill();
    ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.arc(0, -28, 7, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#2a1830'; U.circle(ctx, -2.5, -26, 1.2); ctx.fill(); U.circle(ctx, 2.5, -26, 1.2); ctx.fill();
    ctx.strokeStyle = '#2a1830'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, -24.5, 2.2, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const wave = Math.sin(t * (happy ? 14 : 6)) * 0.5;
    ctx.beginPath(); ctx.moveTo(5, -17); ctx.lineTo(11, -26 + wave * 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, -17); ctx.lineTo(-9, happy ? -26 : -10); ctx.stroke();
    ctx.strokeStyle = '#4a4a6a'; ctx.beginPath(); ctx.moveTo(-3, -7); ctx.lineTo(-3, 0); ctx.moveTo(3, -7); ctx.lineTo(3, 0); ctx.stroke();
    ctx.restore();
  }
  function drawBox(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#c8904a'; ctx.fillRect(-11, -10, 22, 20);
    ctx.fillStyle = '#e0a868'; ctx.fillRect(-11, -10, 22, 6);
    ctx.fillStyle = '#f2e0b0'; ctx.fillRect(-2.5, -10, 5, 20);
    ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 1.5; ctx.strokeRect(-11, -10, 22, 20);
    ctx.fillStyle = '#ff6fa3'; ctx.beginPath(); ctx.moveTo(4, 3); ctx.arc(6, 2, 2, Math.PI, 0); ctx.arc(9, 2, 2, Math.PI, 0); ctx.lineTo(7.5, 7); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawDrone(ctx, d, t, o) {
    const DW = 22, DH = 12;   // מידות הציור; הרחפן מצויר מוגדל פי 1.3
    if (o.carry) drawBox(ctx, d.x, d.y + 16 + BOX / 2 - 1, 1.22);
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.tilt + (d.spinA || 0)); ctx.scale(1.3, 1.3);
    if (o.carry) { ctx.strokeStyle = '#5a5a6a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-4, DH - 2); ctx.lineTo(-6, DH + 4); ctx.moveTo(4, DH - 2); ctx.lineTo(6, DH + 4); ctx.stroke(); }
    // זרועות ומדחפים
    ctx.strokeStyle = '#4a5070'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-DW, -6); ctx.lineTo(DW, -6); ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#4a5070'; U.rr(ctx, s * DW - 3, -12, 6, 8, 2); ctx.fill();
      const spin = o.power ? Math.abs(Math.sin(t * 50 + s)) : 1;
      ctx.fillStyle = o.power ? 'rgba(220,235,255,.55)' : '#8a90a8';
      ctx.beginPath(); ctx.ellipse(s * DW, -13, 14 * spin + 2, 2.5, 0, 0, TAU); ctx.fill();
    }
    // גוף
    const gr = ctx.createLinearGradient(0, -10, 0, 10);
    gr.addColorStop(0, '#ffe066'); gr.addColorStop(1, '#ff9a3a');
    ctx.fillStyle = gr; U.rr(ctx, -16, -9, 32, 18, 8); ctx.fill();
    ctx.strokeStyle = '#a85a1a'; ctx.lineWidth = 1.5; ctx.stroke();
    // מסך פנים
    ctx.fillStyle = '#1a2440'; U.rr(ctx, -11, -6, 22, 11, 4); ctx.fill();
    const blink = (t * 60) % 180 < 6;
    ctx.fillStyle = o.dead ? '#ff6a6a' : o.low ? '#ffd84d' : '#7fffd0';
    if (o.dead) { ctx.font = '900 9px Arial'; ctx.textAlign = 'center'; ctx.fillText('x  x', 0, 2); }
    else if (blink) { ctx.fillRect(-7, -1, 5, 1.5); ctx.fillRect(2, -1, 5, 1.5); }
    else { U.rr(ctx, -7, -4, 4, 6, 2); ctx.fill(); U.rr(ctx, 3, -4, 4, 6, 2); ctx.fill(); }
    // רגליים
    ctx.strokeStyle = '#4a5070'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-9, 8); ctx.lineTo(-12, DH); ctx.lineTo(-4, DH); ctx.moveTo(9, 8); ctx.lineTo(12, DH); ctx.lineTo(4, DH); ctx.stroke();
    ctx.fillStyle = Math.floor(t * 3) % 2 ? '#ff4a5a' : '#ff9aa0'; U.circle(ctx, 0, -11, 2.2); ctx.fill();
    ctx.restore();
  }
  function drawBird(ctx, x, y, t, dir, hurt) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    if (hurt) ctx.globalAlpha = 0.5;
    const f = Math.sin(t * 14) * 6;
    ctx.fillStyle = '#5a6a8a'; ctx.beginPath(); ctx.ellipse(0, 0, 10, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7a8aaa'; ctx.beginPath(); ctx.moveTo(-3, -2); ctx.lineTo(-10, -10 - f); ctx.lineTo(4, -3); ctx.fill();
    ctx.fillStyle = '#ffffff'; U.circle(ctx, 6, -2, 2.6); ctx.fill(); ctx.fillStyle = '#1a1a2a'; U.circle(ctx, 6.8, -2, 1.3); ctx.fill();
    ctx.fillStyle = '#ffb34a'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(15, 1); ctx.lineTo(9, 3); ctx.fill();
    ctx.restore();
  }
  function drawAnt(ctx, a, t) {
    ctx.strokeStyle = '#6a7088'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x, a.y - a.h); ctx.stroke();
    ctx.lineWidth = 2; for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(a.x - 10 + k * 2, a.y - a.h + k * 16); ctx.lineTo(a.x + 10 - k * 2, a.y - a.h + k * 16); ctx.stroke(); }
    ctx.fillStyle = Math.floor(t * 2) % 2 ? '#ff3a4a' : '#8a2a2a'; U.circle(ctx, a.x, a.y - a.h - 3, 4); ctx.fill();
  }
  function drawWorld(g, ctx, S, t) {
    const n = S.n, night = n > 10;
    drawSky(ctx, S, t, n);
    ctx.save(); ctx.translate(-S.camX, 0);
    ctx.fillStyle = night ? '#2a2f48' : '#6a7088'; ctx.fillRect(S.camX - 10, GROUND, W + 20, H - GROUND);
    ctx.fillStyle = night ? '#3a4060' : '#8a90a8'; ctx.fillRect(S.camX - 10, GROUND, W + 20, 6);
    const J = S.lv.jobs[S.job];
    for (const bl of S.lv.blds) {
      if (bl.x > S.camX + W + 20 || bl.x + bl.w < S.camX - 20) continue;
      drawBuilding(ctx, bl, t, night);
      let kind = null;
      if (J && !S.carry && bl.i === J.from) kind = 'from';
      else if (J && S.carry && bl.i === J.to) kind = 'to';
      else if (J && !S.carry && bl.i === J.to) kind = 'to';
      else if (bl.i === 0) kind = 'home';
      const happy = S.happy && S.happy.i === bl.i && S.happy.t > 0;
      if (kind || happy) drawPad(ctx, bl, kind || 'home', t, J && bl.i === J.to ? J.kid : KIDS[0], happy);
    }
    for (const a of S.lv.ants) drawAnt(ctx, a, t);
    for (const b of S.lv.birds) { const bx = b.cx + Math.sin(S.t * b.sp + b.ph) * b.range, by = b.y + Math.sin(S.t * 0.05 + b.ph) * 10 - (b.hit > 0 ? (160 - b.hit) * 0.8 : 0); drawBird(ctx, bx, by, t, Math.cos(S.t * b.sp + b.ph) * b.sp > 0 ? 1 : -1, b.hit > 0); }
    for (const w of S.wisps) { ctx.strokeStyle = 'rgba(255,255,255,' + w.a + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.lineTo(w.x - Math.sign(S.lv.L.wind || 1) * 26, w.y); ctx.stroke(); }
    drawDrone(ctx, S.d, t, { carry: S.carry, power: S.battery > 0 && !S.dead && (!S.landed || (S.inp && S.inp.up)), dead: !!S.dead, low: S.battery < 0.2 });
    if (S.hold > 0) { ctx.strokeStyle = '#9dff8a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(S.d.x, S.d.y - 4, 30, -Math.PI / 2, -Math.PI / 2 + TAU * S.hold / 24); ctx.stroke(); }
    ctx.restore();
    // חץ ליעד כשהוא מחוץ למסך
    if (J && !S.dead) {
      const tb = S.lv.blds[S.carry ? J.to : J.from], tx = padX(tb) - S.camX;
      if (tx < 10 || tx > W - 10) {
        const x = tx < 10 ? 26 : W - 26, y = U.clamp(tb.top - 40, 90, H - 60), dir = tx < 10 ? -1 : 1;
        ctx.fillStyle = S.carry ? '#ff6fa3' : '#3aaa52';
        ctx.beginPath(); ctx.moveTo(x + dir * 16, y); ctx.lineTo(x - dir * 8, y - 14); ctx.lineTo(x - dir * 8, y + 14); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      }
    }
    // סוללה ורוח
    ctx.fillStyle = 'rgba(0,0,0,.35)'; U.rr(ctx, 14, 14, 120, 30, 8); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; U.rr(ctx, 24, 21, 80, 16, 4); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fillRect(104, 25, 4, 8);
    const bc = S.battery > 0.5 ? '#5ad35a' : S.battery > 0.2 ? '#ffd84d' : '#ff5a5a';
    ctx.fillStyle = bc; ctx.fillRect(26, 23, 76 * S.battery, 12);
    g.text(ctx, Math.ceil(S.battery * 100) + '%', 122, 29, { size: 11, color: '#fff', align: 'center' });
    const wv = S.lv.L.wind;
    if (wv) {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; U.rr(ctx, W - 134, 14, 120, 30, 8); ctx.fill();
      g.text(ctx, g.t('windL'), W - 100, 29, { size: 13, color: '#fff' });
      const n2 = Math.min(3, Math.ceil(Math.abs(wv) / 0.45));
      ctx.fillStyle = '#bff4ff';
      for (let k = 0; k < n2; k++) { const x = W - 64 + k * 14, s = Math.sign(wv); ctx.beginPath(); ctx.moveTo(x + s * 6, 29); ctx.lineTo(x - s * 4, 22); ctx.lineTo(x - s * 4, 36); ctx.closePath(); ctx.fill(); }
    }
  }

  GK.register('drone-delivery', {
    w: W, h: H, bg: '#7ec8ff', accent: '#ffb33a',
    levels: LEVELS.length,
    touch: [['ArrowLeft', '◀'], ['ArrowRight', '▶'], null, ['ArrowUp', '▲']],
    text: {
      he: { title: 'זוזו השליח', help: ['חץ למעלה, W או רווח — מנוע למעלה. חצים לצדדים — לטוס ימינה ושמאלה', 'נחת בעדינות על הגג הירוק כדי לאסוף את החבילה', 'הבא אותה לגג הוורוד, שם הילד מחכה. נחיתה מהירה מדי — בום!', 'הרוח דוחפת, ציפורים ואנטנות מפריעות, והסוללה הולכת ונגמרת', 'כמה שיותר סוללה נשארת — יותר כוכבים'], helpTouch: ['החזק ▲ למנוע, ◀ ▶ לטוס לצדדים', 'או החזק את האצבע על המסך — זוזו עולה וטס לכיוון האצבע', 'נחת בעדינות על הגג הירוק, קח את החבילה והבא אותה לגג הוורוד', 'הרוח דוחפת והסוללה נגמרת — כמה שיותר סוללה נשארת, יותר כוכבים'], gotIt: 'החבילה אצלי!', nextPkg: 'חבילה {n} מתוך {m}', empty: 'הסוללה נגמרה!', bonk: 'בונק!', tweet: 'ציוץ!', crashed: 'זוזו התרסק — נסה לנחות לאט יותר', deadBat: 'הסוללה נגמרה לפני שסיימת', windL: 'רוח', battery: 'סוללה', pkgs: 'חבילות', left: 'נשארה סוללה: {n}%', go: 'שלב {n}: {m} חבילות' },
      en: { title: 'Zuzu Delivers', help: ['Up, W or Space — lift. Left/Right — fly sideways', 'Land gently on the green roof to pick up the package', 'Bring it to the pink roof where the kid is waiting. Land too fast and — boom!', 'Wind pushes you, birds and antennas get in the way, and the battery runs down', 'The more battery left, the more stars'], helpTouch: ['Hold ▲ to lift, ◀ ▶ to fly sideways', 'Or hold your finger on the screen — Zuzu rises and flies toward it', 'Land gently on the green roof, grab the package and bring it to the pink roof', 'Wind pushes and the battery runs down — more battery left means more stars'], gotIt: 'Got the package!', nextPkg: 'Package {n} of {m}', empty: 'Battery empty!', bonk: 'Bonk!', tweet: 'Tweet!', crashed: 'Zuzu crashed — try landing slower', deadBat: 'The battery ran out before you finished', windL: 'Wind', battery: 'Battery', pkgs: 'Packages', left: 'Battery left: {n}%', go: 'Level {n}: {m} packages' },
      ar: { title: 'زوزو للتوصيل', help: ['السهم للأعلى أو W أو المسافة — للصعود. الأسهم الجانبية — للطيران يميناً ويساراً', 'اهبط بلطف على السطح الأخضر لتأخذ الطرد', 'أوصله إلى السطح الوردي حيث ينتظر الطفل. هبوط سريع جداً — بوم!', 'الرياح تدفعك، والطيور والهوائيات تعترض طريقك، والبطارية تنفد', 'كلما بقيت بطارية أكثر، حصلت على نجوم أكثر'], helpTouch: ['اضغط ▲ للصعود، ◀ ▶ للطيران جانباً', 'أو أبقِ إصبعك على الشاشة — يصعد زوزو ويطير نحوه', 'اهبط بلطف على السطح الأخضر، خذ الطرد وأوصله إلى السطح الوردي', 'الرياح تدفع والبطارية تنفد — بطارية أكثر تعني نجوماً أكثر'], gotIt: 'الطرد معي!', nextPkg: 'الطرد {n} من {m}', empty: 'نفدت البطارية!', bonk: 'بونك!', tweet: 'زقزقة!', crashed: 'تحطم زوزو — حاول الهبوط أبطأ', deadBat: 'نفدت البطارية قبل أن تنتهي', windL: 'رياح', battery: 'البطارية', pkgs: 'الطرود', left: 'البطارية المتبقية: {n}%', go: 'المرحلة {n}: {m} طرود' },
      es: { title: 'Zuzu Repartidor', help: ['Arriba, W o Espacio: subir. Izquierda/Derecha: volar de lado', 'Aterriza suave en el techo verde para recoger el paquete', 'Llévalo al techo rosa donde espera el niño. Si aterrizas muy rápido, ¡bum!', 'El viento empuja, los pájaros y las antenas estorban y la batería se gasta', 'Cuanta más batería quede, más estrellas'], helpTouch: ['Mantén ▲ para subir, ◀ ▶ para ir de lado', 'O mantén el dedo en la pantalla: Zuzu sube y vuela hacia él', 'Aterriza suave en el techo verde, toma el paquete y llévalo al techo rosa', 'El viento empuja y la batería se gasta: más batería, más estrellas'], gotIt: '¡Tengo el paquete!', nextPkg: 'Paquete {n} de {m}', empty: '¡Batería agotada!', bonk: '¡Bonk!', tweet: '¡Pío!', crashed: 'Zuzu se estrelló: intenta aterrizar más despacio', deadBat: 'La batería se acabó antes de terminar', windL: 'Viento', battery: 'Batería', pkgs: 'Paquetes', left: 'Batería restante: {n}%', go: 'Nivel {n}: {m} paquetes' },
      fr: { title: 'Zuzu Livreur', help: ['Haut, W ou Espace : monter. Gauche/Droite : voler sur le côté', 'Pose-toi doucement sur le toit vert pour prendre le colis', "Apporte-le sur le toit rose où l'enfant attend. Trop vite, et c'est boum !", 'Le vent pousse, les oiseaux et les antennes gênent, et la batterie se vide', 'Plus il reste de batterie, plus tu as d\'étoiles'], helpTouch: ['Maintiens ▲ pour monter, ◀ ▶ pour aller sur le côté', "Ou garde le doigt sur l'écran : Zuzu monte et vole vers lui", 'Pose-toi doucement sur le toit vert, prends le colis et apporte-le sur le toit rose', 'Le vent pousse et la batterie se vide : plus de batterie, plus d\'étoiles'], gotIt: "J'ai le colis !", nextPkg: 'Colis {n} sur {m}', empty: 'Batterie vide !', bonk: 'Bonk !', tweet: 'Cui-cui !', crashed: "Zuzu s'est écrasé : pose-toi plus lentement", deadBat: 'La batterie est vide avant la fin', windL: 'Vent', battery: 'Batterie', pkgs: 'Colis', left: 'Batterie restante : {n} %', go: 'Niveau {n} : {m} colis' },
      pt: { title: 'Zuzu Entregador', help: ['Cima, W ou Espaço: subir. Esquerda/Direita: voar de lado', 'Pouse devagar no telhado verde para pegar o pacote', 'Leve até o telhado rosa onde a criança espera. Pousou rápido demais? Bum!', 'O vento empurra, pássaros e antenas atrapalham e a bateria vai acabando', 'Quanto mais bateria sobrar, mais estrelas'], helpTouch: ['Segure ▲ para subir, ◀ ▶ para ir de lado', 'Ou segure o dedo na tela: Zuzu sobe e voa até ele', 'Pouse devagar no telhado verde, pegue o pacote e leve ao telhado rosa', 'O vento empurra e a bateria acaba: mais bateria, mais estrelas'], gotIt: 'Peguei o pacote!', nextPkg: 'Pacote {n} de {m}', empty: 'Bateria acabou!', bonk: 'Bonk!', tweet: 'Piu!', crashed: 'Zuzu bateu: tente pousar mais devagar', deadBat: 'A bateria acabou antes do fim', windL: 'Vento', battery: 'Bateria', pkgs: 'Pacotes', left: 'Bateria restante: {n}%', go: 'Fase {n}: {m} pacotes' },
      ru: { title: 'Зузу-курьер', help: ['Вверх, W или Пробел — взлёт. Влево/Вправо — лететь в сторону', 'Мягко сядь на зелёную крышу, чтобы забрать посылку', 'Отнеси её на розовую крышу, где ждёт ребёнок. Слишком быстро — бум!', 'Ветер толкает, птицы и антенны мешают, а батарея садится', 'Чем больше заряда осталось, тем больше звёзд'], helpTouch: ['Держи ▲ для взлёта, ◀ ▶ — в стороны', 'Или держи палец на экране — Зузу поднимется и полетит к нему', 'Мягко сядь на зелёную крышу, забери посылку и отнеси на розовую', 'Ветер толкает, батарея садится — больше заряда, больше звёзд'], gotIt: 'Посылка у меня!', nextPkg: 'Посылка {n} из {m}', empty: 'Батарея села!', bonk: 'Бонк!', tweet: 'Чирик!', crashed: 'Зузу разбился — садись медленнее', deadBat: 'Батарея села раньше, чем ты закончил', windL: 'Ветер', battery: 'Батарея', pkgs: 'Посылки', left: 'Осталось заряда: {n}%', go: 'Уровень {n}: посылок {m}' },
      de: { title: 'Zuzu liefert', help: ['Hoch, W oder Leertaste: aufsteigen. Links/Rechts: seitwärts fliegen', 'Lande sanft auf dem grünen Dach, um das Paket zu holen', 'Bring es zum rosa Dach, wo das Kind wartet. Zu schnell gelandet? Bumm!', 'Der Wind schiebt, Vögel und Antennen stören, und der Akku wird leer', 'Je mehr Akku übrig bleibt, desto mehr Sterne'], helpTouch: ['Halte ▲ zum Steigen, ◀ ▶ für seitwärts', 'Oder halte den Finger auf den Bildschirm: Zuzu steigt und fliegt dorthin', 'Lande sanft auf dem grünen Dach, nimm das Paket und bring es zum rosa Dach', 'Der Wind schiebt, der Akku wird leer: mehr Akku, mehr Sterne'], gotIt: 'Paket geholt!', nextPkg: 'Paket {n} von {m}', empty: 'Akku leer!', bonk: 'Bonk!', tweet: 'Piep!', crashed: 'Zuzu ist abgestürzt: lande langsamer', deadBat: 'Der Akku war leer, bevor du fertig warst', windL: 'Wind', battery: 'Akku', pkgs: 'Pakete', left: 'Akku übrig: {n} %', go: 'Level {n}: {m} Pakete' },
    },

    init(g) {
      const n = g.demo ? 6 : U.clamp(g.level || 1, 1, LEVELS.length);
      const lv = build(n);
      const home = lv.blds[0];
      const S = g.s = {
        n, lv, t: 0, job: 0, carry: false, hold: 0, battery: 1, dead: 0, done: 0, deadMsg: false, bumpCool: 0,
        d: { x: padX(home), y: home.top - DH, vx: 0, vy: 0, tilt: 0, spinA: 0 },
        landed: home, camX: 0, ai: null, ptr: null, gust: null, happy: null, inp: null,
        clouds: [], wisps: [],
      };
      for (let k = 0; k < 6; k++) S.clouds.push({ x: U.rnd(0, W + 300), y: U.rnd(50, 220), s: U.rnd(0.6, 1.2), v: U.rnd(0.2, 0.5) });
      if (!g.demo) g.msg(g.t('go', { n, m: lv.jobs.length }), 1500, '#ffb33a');
    },

    idle(g) {
      if (!g.demo) return;
      const S = g.s;
      botPlay(g); tick(g);
      if (S.dead) S.dead++;
      if (S.done || S.dead > 60 || (S.battery <= 0 && S.landed)) { const lv = S.lv; Object.assign(S, { job: 0, carry: false, hold: 0, battery: 1, dead: 0, done: 0, landed: lv.blds[0], d: { x: padX(lv.blds[0]), y: lv.blds[0].top - DH, vx: 0, vy: 0, tilt: 0, spinA: 0 } }); }
    },

    step(g) {
      const S = g.s;
      tick(g);
      if (S.done > 0 && --S.done === 0) {
        const st = S.battery >= 0.4 ? 3 : S.battery >= 0.2 ? 2 : 1;
        return g.completeLevel(st, { text: g.t('left', { n: Math.round(S.battery * 100) }) });
      }
      if (S.dead && ++S.dead > 80) return g.end({ result: 'lose', score: null, text: g.t(S.failWhy || 'deadBat') });
      if (!S.dead && S.battery <= 0 && S.landed) { S.dead = 1; S.failWhy = 'deadBat'; }
      g.hud([[g.t('level'), S.n], [g.t('battery'), Math.ceil(S.battery * 100) + '%', S.battery > 0.5 ? '#5ad35a' : S.battery > 0.2 ? '#ffd84d' : '#ff5a5a'], [g.t('pkgs'), Math.min(S.job, S.lv.jobs.length) + '/' + S.lv.jobs.length, '#ff8fc8']]);
    },

    bot: botPlay,

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'down' || (type === 'move' && p.down)) S.ptr = { x: p.x, y: p.y };
      else if (type === 'up') S.ptr = null;
    },

    draw(g, ctx) {
      const S = g.s;
      drawWorld(g, ctx, S, S.t / 60);
    },

    cover(ctx, w, h, k) {
      const lv = build(7);
      const S = { n: 7, lv, t: 40, camX: 260, job: 0, carry: true, battery: 0.8, d: { x: 0, y: 0, tilt: -0.15 }, clouds: [{ x: 100, y: 90, s: 1, v: 0 }, { x: 600, y: 160, s: 0.8, v: 0 }, { x: 900, y: 70, s: 1.1, v: 0 }], wisps: [], happy: null };
      const J = lv.jobs[0], tb = lv.blds[J.to];
      S.camX = U.clamp(padX(tb) - 520, 0, lv.w - W);
      S.d.x = -999; S.d.y = 100;
      const fake = { text: (c, s, x, y, o) => k.text(c, s, x, y, o), t: key => k.t(key) };
      ctx.save(); ctx.scale(w / W, h / (H - 62)); ctx.translate(0, -50);
      drawWorld(fake, ctx, S, 0.7);
      const kx = padX(tb) - S.camX, ky = tb.top;
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4; ctx.setLineDash([8, 12]);
      ctx.beginPath(); ctx.moveTo(500, 250); ctx.quadraticCurveTo(kx + 60, 180, kx, ky - 50); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(520, 190); ctx.scale(2, 2); drawDrone(ctx, { x: 0, y: 0, tilt: -0.12 }, 0.4, { carry: true, power: true }); ctx.restore();
      ctx.restore();
    },
  });

  function tick(g) {
    const S = g.s, d = S.d;
    S.t++;
    if (S.bumpCool > 0) S.bumpCool--;
    if (S.happy && S.happy.t > 0) S.happy.t--;
    for (const b of S.lv.birds) if (b.hit > 0) b.hit--;
    // משבי רוח
    const wv = S.lv.L.wind;
    if (wv && !S.gust && Math.random() < 0.004 + Math.abs(wv) * 0.004) S.gust = { v: Math.sign(wv) * U.rnd(0.3, 0.8) * Math.abs(wv), t: U.ri(60, 140) };
    if (S.gust && --S.gust.t <= 0) S.gust = null;
    if (wv && S.t % 5 === 0) S.wisps.push({ x: S.camX + (wv > 0 ? -20 : W + 20), y: U.rnd(60, GROUND - 40), a: 0.35 });
    for (const w of S.wisps) { w.x += windNow(S) * 6 + Math.sign(wv) * 2; w.a -= 0.003; }
    S.wisps = S.wisps.filter(w => w.a > 0 && w.x > S.camX - 60 && w.x < S.camX + W + 60);
    if (S.dead) {
      d.vy += GRAV * 1.4; d.x += d.vx; d.y += d.vy; d.vx *= 0.98; d.spinA = (d.spinA || 0) + (d.spin || 0);
      const below = surfaceBelow(S, d.x).top - DH - (S.carry ? BOX : 0);
      if (d.y > below) { d.y = below; d.vy = -d.vy * 0.3; d.vx *= 0.6; d.spin = (d.spin || 0) * 0.5; }
    } else {
      physics(g);
      jobLogic(g);
    }
    S.camX += (U.clamp(d.x - W / 2 + d.vx * 30, 0, S.lv.w - W) - S.camX) * 0.08;
  }
})();
