// ============================================================
//  מגדל הפנקייקים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מטגנים פנקייק, מעיפים אותו גבוה ותופסים במחבת, ואז מעמיסים על הצלחת מגדל מתנדנד
//  עם תוספות לפי ההזמנה. מגדל עקום מדי — מתמוטט! (והכלב תמיד מחכה למטה...)
//  10 משמרות עם יעד מטבעות, כל אחת עם שעון.
// ============================================================
(function () {
  'use strict';
  const U = GK.U, TAU = Math.PI * 2;
  const SHIFTS = 10, W = 800, H = 600;
  const PANY = 392, PAN_R = 64, CAKE_R = 46, PAN_MIN = 150, PAN_MAX = 460;
  const GRAV = 0.42, FLIP_V = -11.8;
  const PLATE = { x: 650, y: 440 }, LAYER = 13;
  const COOK = 0.24;                                  // התקדמות הבישול בשנייה
  const TOPS = ['butter', 'syrup', 'berries', 'cream', 'banana'];
  const TOP_LV = [1, 2, 3, 5, 7];                     // מאיזו משמרת כל תוספת
  const BAR_Y = 504;

  const shiftLen = n => 85 + Math.min(n, 6) * 3;
  const target = n => 50 + n * 3;
  const drift = n => 0.45 + n * 0.08;

  // ----- הזמנה -----
  function newOrder(S) {
    const n = S.shift, maxP = Math.min(4, 1 + Math.ceil(n / 3)), cnt = 1 + Math.floor(Math.random() * maxP);
    const avail = TOPS.filter((t, i) => TOP_LV[i] <= n);
    const nt = Math.min(avail.length, Math.floor(Math.random() * (1 + Math.min(3, Math.ceil(n / 2)))));
    const tops = U.shuffle(avail.slice()).slice(0, nt);
    const faces = ['#ffcf9e', '#d9a066', '#8d5524', '#f1c27d', '#ffdbc4'], hair = ['#5a3825', '#1b1b1b', '#e6c27a', '#b5542a', '#7a7a7a'];
    return { cnt, tops, face: faces[Math.floor(Math.random() * faces.length)], hair: hair[Math.floor(Math.random() * hair.length)], t: 0, mood: 0 };
  }

  // ----- פנקייק חדש במחבת -----
  function pour(g) {
    const S = g.s;
    S.cake = { st: 'pour', grow: 0, side: 0, cook: [0, 0], off: 0, x: S.pan.x, y: PANY - 8, vx: 0, vy: 0, rot: 0, wob: 0, bub: [] };
    g.noise({ f: 900, f2: 400, dur: 0.5, vol: 0.06, filter: 'lowpass' });
  }
  const sideQ = c => (c < 0.5 ? 0.5 : c <= 0.95 ? 1 : c <= 1.15 ? 0.75 : 0.15);
  const cakeQ = c => (sideQ(c.cook[0]) + sideQ(c.cook[1])) / 2;
  const cookCol = c => { // מבצק בהיר לזהוב ועד שרוף
    const stops = [[0, [252, 232, 178]], [0.55, [236, 176, 92]], [0.85, [205, 130, 55]], [1.15, [120, 70, 30]], [1.5, [45, 30, 20]]];
    for (let i = 0; i < stops.length - 1; i++) { const [a, ca] = stops[i], [b, cb] = stops[i + 1]; if (c <= b) { const t = Math.max(0, (c - a) / (b - a)); return 'rgb(' + ca.map((v, k) => Math.round(v + (cb[k] - v) * t)).join(',') + ')'; } }
    return 'rgb(45,30,20)';
  };

  // ----- פעולות (גם הבוט עובר דרכן) -----
  function flip(g) {
    const S = g.s, c = S.cake;
    if (!c || c.st !== 'cook' || S.over) return;
    c.st = 'air'; c.x = S.pan.x + c.off; c.y = PANY - 8; c.vy = FLIP_V;
    c.vx = S.pan.vx * 0.45 + (Math.random() - 0.5) * 2 * drift(S.shift);
    c.rotV = Math.PI / (2 * -FLIP_V / GRAV);
    c.rot = 0;
    S.panKick = 1;
    g.sfx('jump', { p: 0.8 }); g.noise({ f: 600, f2: 1800, dur: 0.18, vol: 0.08, filter: 'bandpass' });
  }
  function plate(g) {
    const S = g.s, c = S.cake;
    if (!c || c.st !== 'cook' || S.over || S.topple) return;
    c.st = 'slide'; c.t = 0; c.sx = S.pan.x + c.off; c.sy = PANY - 8;
    c.land = c.off * 0.85 + (Math.random() - 0.5) * 8;
    g.sfx('whoosh');
  }
  function topping(g, i) {
    const S = g.s, k = TOPS[i];
    if (S.over || S.topple || TOP_LV[i] > S.shift) return;
    if (!S.stack.length) { g.sfx('error'); return; }
    if (S.tops.includes(k)) return;
    S.tops.push(k); S.topPop = 1;
    S.sway.w += (Math.random() - 0.5) * 0.02;
    g.sfx('pop', { p: 0.9 + i * 0.1 });
    g.burst(PLATE.x + stackX(S, S.stack.length - 1), stackTopY(S) - 6, { n: 10, color: TOPCOL[k], speed: 2.2, life: 24 });
  }
  function trash(g) {
    const S = g.s;
    if (!S.stack.length || S.over) return;
    S.stack = []; S.tops = []; S.sway = { a: 0, w: 0 };
    g.sfx('whoosh'); g.noise({ f: 300, f2: 120, dur: 0.3, vol: 0.1 });
  }
  function serve(g) {
    const S = g.s, o = S.order;
    if (!S.stack.length || S.over || S.topple) return;
    const okCnt = S.stack.length === o.cnt, okTops = S.tops.length === o.tops.length && o.tops.every(t => S.tops.includes(t));
    let tip;
    if (okCnt && okTops) {
      const q = S.stack.reduce((a, c) => a + c.q, 0) / S.stack.length;
      tip = Math.round(6 + o.cnt * 4 + o.tops.length * 3 + q * 8 + Math.max(0, 6 - o.t / 4));
      o.mood = q > 0.8 ? 2 : 1;
      g.sfx(q > 0.8 ? 'win' : 'score');
      g.float(PLATE.x, 330, q > 0.8 ? g.t('yum') : g.t('thanks'), { color: '#fff', size: 26 });
      g.burst(PLATE.x, 380, { n: 28, color: ['#ffd23f', '#ffffff', '#ff8fab'], speed: 4, life: 40 });
    } else {
      tip = 2; o.mood = -1;
      g.sfx('error'); g.float(PLATE.x, 330, g.t('wrong'), { color: '#ffb3b3', size: 24 });
    }
    S.coins += tip; g.score = S.coins; S.served++;
    g.float(PLATE.x + 70, 300, '+' + tip + '🪙', { color: '#ffe066', size: 24, life: 70 });
    S.leaving = { o, t: 0 };
    S.stack = []; S.tops = []; S.sway = { a: 0, w: 0 };
    S.order = newOrder(S);
  }

  // ----- המגדל: מיקומים ונדנוד -----
  const stackX = (S, i) => { let x = 0; for (let k = 0; k <= i; k++) x += S.stack[k].off; return x + Math.sin(S.sway.a) * i * LAYER * 1.1; };
  const stackTopY = S => PLATE.y - 10 - S.stack.length * LAYER;
  function checkTopple(g) {
    const S = g.s, st = S.stack;
    // מרכז הכובד של כל מה שמעל שכבה מסוימת לא יכול לצאת מעבר לקצה שלה
    for (let i = 0; i < st.length - 1; i++) {
      let sum = 0, n = 0, base = 0;
      for (let k = 0; k <= i; k++) base += st[k].off;
      let acc = base;
      for (let k = i + 1; k < st.length; k++) { acc += st[k].off; sum += acc; n++; }
      const com = sum / n - base + Math.sin(S.sway.a) * LAYER * 3;
      if (Math.abs(com) > CAKE_R * 0.78) return topple(g, i + 1, Math.sign(com));
    }
  }
  function topple(g, from, dir) {
    const S = g.s;
    const falling = S.stack.slice(from);
    let x = 0; const xs = S.stack.map(c => (x += c.off));
    S.flying = S.flying.concat(falling.map((c, k) => ({ c, x: PLATE.x + xs[from + k], y: PLATE.y - 10 - (from + k) * LAYER, vx: dir * (2 + Math.random() * 2.5), vy: -2 - Math.random() * 3, rot: 0, rv: dir * (0.08 + Math.random() * 0.1) })));
    S.stack = S.stack.slice(0, from);
    if (S.stack.length === 0 || from <= 1) S.tops = [];
    S.topple = 40; S.sway = { a: 0, w: 0 };
    g.sfx('boom', { p: 1.6 }); g.shake(9);
    g.msg(g.t('oops'), 1100, '#ffd166');
    dogCall(g);
  }
  function dogCall(g) { const S = g.s; if (S.dog.st === 'sit') { S.dog.st = 'run'; S.dog.t = 0; } }

  // ----- עדכון -----
  function stepWorld(g, S, live) {
    S.t += 1 / 60;
    // המחבת
    const old = S.pan.x;
    S.pan.x += (S.pan.tx - S.pan.x) * 0.35;
    S.pan.x = U.clamp(S.pan.x, PAN_MIN, PAN_MAX);
    S.pan.vx = S.pan.x - old;
    if (S.panKick > 0) S.panKick = Math.max(0, S.panKick - 0.08);
    const c = S.cake;
    if (c) {
      c.wob *= 0.9;
      if (c.st === 'pour') { c.grow += 1 / 45; c.x = S.pan.x; if (c.grow >= 1) { c.grow = 1; c.st = 'cook'; } }
      else if (c.st === 'cook') {
        // הפנקייק מחליק קצת כשמזיזים את המחבת מהר
        c.off = U.clamp(c.off - S.pan.vx * 0.25, -PAN_R + CAKE_R - 4, PAN_R - CAKE_R + 4); c.off *= 0.985;
        c.x = S.pan.x + c.off; c.y = PANY - 8;
        const before = c.cook[c.side];
        c.cook[c.side] += COOK / 60;
        if (before < 0.55 && c.cook[c.side] >= 0.55) { g.tone({ f: 1320, dur: 0.08, type: 'triangle', vol: 0.08 }); }
        if (before < 1.15 && c.cook[c.side] >= 1.15) { g.noise({ f: 400, f2: 120, dur: 0.4, vol: 0.08 }); }
        if (Math.random() < 0.08) c.bub.push({ x: (Math.random() - 0.5) * CAKE_R * 1.4, y: (Math.random() - 0.5) * 10, t: 0 });
        if (c.cook[c.side] > 1.15 && Math.random() < 0.15) g.burst(c.x + (Math.random() - 0.5) * 60, c.y - 8, { n: 1, color: ['rgba(90,90,90,.6)'], speed: 0.8, dir: -Math.PI / 2, spread: 0.5, life: 40, gravity: -0.03, size: 8 });
      } else if (c.st === 'air') {
        c.x += c.vx; c.vy += GRAV; c.y += c.vy; c.rot += c.rotV;
        if (c.x < 40 || c.x > 590) c.vx *= -0.6;
        if (c.vy > 0 && c.y >= PANY - 8 && c.y - c.vy < PANY - 8 + 2) {
          const off = c.x - S.pan.x;
          if (Math.abs(off) < PAN_R - 6) {
            c.st = 'cook'; c.off = off; c.side = 1 - c.side; c.rot = 0; c.y = PANY - 8; c.wob = 1; c.bub = [];
            g.sfx('bounce', { p: 0.9 }); g.noise({ f: 2500, f2: 800, dur: 0.12, vol: 0.06 });
            if (Math.abs(off) < 14) { g.float(c.x, c.y - 50, g.t('nice'), { color: '#fff', size: 22 }); S.combo++; }
            else S.combo = 0;
          } else { c.st = 'drop'; }
        }
      } else if (c.st === 'drop') {
        c.x += c.vx; c.vy += GRAV; c.y += c.vy; c.rot += c.rotV;
        if (c.y > 560) {
          g.sfx('splash'); g.shake(4); g.float(c.x, 520, g.t('splat'), { color: '#ffe066', size: 26 });
          g.burst(c.x, 560, { n: 16, color: ['#f6d58e', '#e9b45a'], speed: 3, life: 30, dir: -Math.PI / 2, spread: 2 });
          S.floor.push({ x: c.x, t: 0 }); S.cake = null; S.pourT = 50; S.combo = 0; S.dropped++;
          dogCall(g);
        }
      } else if (c.st === 'slide') {
        c.t += 1 / 26;
        const u = Math.min(1, c.t), tx = PLATE.x + (S.stack.length ? stackX(S, S.stack.length - 1) : 0) + c.land, ty = stackTopY(S) - 4;
        c.x = U.lerp(c.sx, tx, u); c.y = U.lerp(c.sy, ty, u) - Math.sin(u * Math.PI) * 90; c.rot = Math.sin(u * Math.PI) * 0.3;
        if (u >= 1) {
          S.stack.push({ off: c.land, cook: c.cook.slice(), q: cakeQ(c) });
          S.sway.w += c.land * 0.0016 + (Math.random() - 0.5) * 0.01;
          S.cake = null; S.pourT = 30;
          g.sfx('place', { p: 0.8 }); g.noise({ f: 1500, f2: 500, dur: 0.1, vol: 0.06 });
          if (live) checkTopple(g);
        }
      }
      for (const b of c.bub || []) b.t++;
      if (c.bub) c.bub = c.bub.filter(b => b.t < 50);
    } else if (--S.pourT <= 0) pour(g);
    // נדנוד המגדל
    const n = S.stack.length;
    if (n) {
      let com = 0, x = 0; for (const k of S.stack) { x += k.off; com += x; } com /= n;
      S.sway.w += (-S.sway.a * (0.012 + 0.006 / n) + com * 0.00004 * n) - S.sway.w * 0.03;
      S.sway.a += S.sway.w;
      S.sway.a = U.clamp(S.sway.a, -0.3, 0.3);
      if (live && S.t % 0.5 < 1 / 60) checkTopple(g);
    }
    if (S.topple > 0) S.topple--;
    if (S.topPop > 0) S.topPop = Math.max(0, S.topPop - 0.08);
    for (const f of S.flying) { f.x += f.vx; f.vy += GRAV; f.y += f.vy; f.rot += f.rv; if (f.y > 570 && !f.splat) { f.splat = true; S.floor.push({ x: f.x, t: 0 }); g.sfx('splash'); } }
    S.flying = S.flying.filter(f => f.y < 640);
    // הכלב רץ לאכול כל מה שנפל
    const d = S.dog;
    d.t++;
    if (d.st === 'run') {
      const goal = S.floor.length ? S.floor[0].x : 60;
      d.x += Math.sign(goal - d.x) * 6; d.face = Math.sign(goal - d.x) || d.face;
      if (Math.abs(goal - d.x) < 8) { if (S.floor.length) { S.floor.shift(); g.float(d.x, 470, g.t('yum'), { color: '#ffe066', size: 20 }); g.tone({ f: 500, f2: 300, dur: 0.12, type: 'triangle', vol: 0.1 }); d.chew = 40; } if (!S.floor.length) d.st = 'home'; }
    } else if (d.st === 'home') { d.x += Math.sign(60 - d.x) * 4; d.face = -1; if (Math.abs(60 - d.x) < 5) { d.x = 60; d.st = 'sit'; d.face = 1; } }
    if (d.chew > 0) d.chew--;
    for (const f of S.floor) f.t++;
    if (S.leaving) { S.leaving.t++; if (S.leaving.t > 50) S.leaving = null; }
    if (S.order) S.order.t += 1 / 60;
  }

  // ----- ציור -----
  const TOPCOL = { butter: ['#fff3a0', '#ffe066'], syrup: ['#a0521a', '#c8742b'], berries: ['#4a5fd6', '#d6304a'], cream: ['#ffffff', '#fff5f8'], banana: ['#fff1a8', '#e8d070'] };
  function drawCake(ctx, x, y, cookTop, cookBot, rx, rot, wob) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    const sq = Math.abs(Math.cos(rot || 0));     // באוויר הוא מתהפך: רואים את הצד
    const ry = 9 + 4 * (1 - sq), w = rx * (1 + (wob || 0) * 0.06);
    ctx.fillStyle = cookCol(cookBot); ctx.beginPath(); ctx.ellipse(0, 4, w, ry, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f5d48e'; ctx.fillRect(-w, -2, w * 2, 6);
    ctx.fillStyle = cookCol(cookTop); ctx.beginPath(); ctx.ellipse(0, -2, w, ry * (0.6 + 0.4 * sq), 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(-w * 0.3, -5, w * 0.35, 3, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawTop(ctx, k, x, y, t) {
    ctx.save(); ctx.translate(x, y);
    if (k === 'butter') { ctx.fillStyle = '#ffe680'; U.rr(ctx, -10, -10, 20, 10, 3); ctx.fill(); ctx.fillStyle = '#fff6c0'; ctx.fillRect(-8, -9, 9, 3); }
    else if (k === 'syrup') { ctx.fillStyle = 'rgba(160,82,26,.9)'; ctx.beginPath(); ctx.ellipse(0, -2, 34, 7, 0, 0, TAU); ctx.fill(); for (const dx of [-28, 6, 24]) { ctx.beginPath(); ctx.ellipse(dx, 6, 4, 9, 0, 0, TAU); ctx.fill(); } ctx.fillStyle = 'rgba(255,220,160,.5)'; ctx.beginPath(); ctx.ellipse(-8, -4, 10, 2, 0, 0, TAU); ctx.fill(); }
    else if (k === 'berries') { for (const [dx, dy, c] of [[-14, -6, '#4a5fd6'], [-2, -9, '#d6304a'], [10, -6, '#4a5fd6'], [3, -3, '#d6304a'], [-8, -2, '#d6304a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(dx, dy, 5, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(dx - 1.5, dy - 1.5, 1.4, 0, TAU); ctx.fill(); } }
    else if (k === 'cream') { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#f0dce4'; ctx.lineWidth = 1.5; for (const [dy, r] of [[-4, 16], [-13, 11], [-20, 6]]) { ctx.beginPath(); ctx.ellipse(0, dy, r, 6, 0, 0, TAU); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-3, -24); ctx.quadraticCurveTo(0, -32, 4, -26); ctx.fill(); }
    else if (k === 'banana') { for (const dx of [-20, -4, 12, 26]) { ctx.fillStyle = '#fff1a8'; ctx.beginPath(); ctx.ellipse(dx, -4, 7, 4, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#e8d070'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#c9a74a'; ctx.beginPath(); ctx.arc(dx, -4, 1.2, 0, TAU); ctx.fill(); } }
    ctx.restore();
  }
  const TOP_ORDER = ['syrup', 'butter', 'banana', 'berries', 'cream'];
  function drawStack(g, ctx, S, t) {
    // צלחת
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(PLATE.x, PLATE.y + 8, 78, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f4f7fb'; ctx.beginPath(); ctx.ellipse(PLATE.x, PLATE.y, 74, 14, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#b8c7da'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#d7e1ee'; ctx.beginPath(); ctx.ellipse(PLATE.x, PLATE.y - 1, 54, 9, 0, 0, TAU); ctx.stroke();
    const n = S.stack.length;
    for (let i = 0; i < n; i++) {
      const c = S.stack[i];
      drawCake(ctx, PLATE.x + stackX(S, i), PLATE.y - 10 - i * LAYER, c.cook[1], c.cook[0], CAKE_R, S.sway.a * (0.5 + i * 0.15), 0);
    }
    if (n) {
      const tx = PLATE.x + stackX(S, n - 1), ty = PLATE.y - 14 - (n - 1) * LAYER, pop = 1 + S.topPop * 0.2;
      ctx.save(); ctx.translate(tx, ty); ctx.rotate(S.sway.a * (0.5 + n * 0.15)); ctx.scale(pop, pop);
      for (const k of TOP_ORDER) if (S.tops.includes(k)) drawTop(ctx, k, 0, 0, t);
      ctx.restore();
    }
  }
  function drawPan(ctx, S, t) {
    const x = S.pan.x, y = PANY + 6 - S.panKick * 14;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-S.panKick * 0.12);
    // ידית
    ctx.fillStyle = '#3a2a22'; U.rr(ctx, -PAN_R - 92, -6, 96, 14, 7); ctx.fill();
    ctx.fillStyle = '#5a4234'; U.rr(ctx, -PAN_R - 92, -6, 60, 6, 3); ctx.fill();
    ctx.fillStyle = '#2b2d33'; ctx.beginPath(); ctx.ellipse(0, 4, PAN_R + 4, 16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#44474f'; ctx.beginPath(); ctx.ellipse(0, 0, PAN_R, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1e2025'; ctx.beginPath(); ctx.ellipse(0, 1, PAN_R - 7, 9, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawStove(ctx, t) {
    ctx.fillStyle = '#3c4048'; U.rr(ctx, 110, 412, 400, 30, 8); ctx.fill();
    ctx.fillStyle = '#2a2d33'; ctx.fillRect(120, 418, 380, 6);
    for (let i = 0; i < 9; i++) {
      const fx = 150 + i * 40, fh = 10 + Math.sin(t * 12 + i * 1.7) * 4;
      const fg = ctx.createLinearGradient(0, 418 - fh, 0, 420);
      fg.addColorStop(0, 'rgba(90,160,255,0)'); fg.addColorStop(1, 'rgba(90,160,255,.85)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(fx - 7, 420); ctx.quadraticCurveTo(fx, 418 - fh * 2, fx + 7, 420); ctx.fill();
    }
  }
  function drawKitchen(ctx, t) {
    ctx.fillStyle = '#fff4e0'; ctx.fillRect(0, 0, W, 440);
    ctx.strokeStyle = 'rgba(214,180,140,.45)'; ctx.lineWidth = 2;
    for (let y = 0; y < 440; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (let y = 0; y < 440; y += 40) for (let x = (y / 40) % 2 ? 20 : 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 40); ctx.stroke(); }
    // חלון
    ctx.fillStyle = '#9fd8ff'; U.rr(ctx, 40, 40, 150, 110, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(150, 80, 18, 0, TAU); ctx.arc(170, 84, 14, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c98b5a'; ctx.lineWidth = 6; ctx.strokeRect(40, 40, 150, 110); ctx.beginPath(); ctx.moveTo(115, 40); ctx.lineTo(115, 150); ctx.stroke();
    ctx.fillStyle = '#ff9aa2'; ctx.fillRect(30, 34, 170, 14);
    // מדף עם צנצנות וכלים תלויים
    ctx.fillStyle = '#b07a52'; ctx.fillRect(250, 120, 230, 10);
    for (const [x, c, h2, lid] of [[262, '#ffd166', 46, '#d94f4f'], [304, '#f4a259', 36, '#4f7cd9'], [342, '#f7e1b5', 52, '#5cb85c'], [386, '#c97b4a', 40, '#d94f4f'], [428, '#ffe8a3', 44, '#8a5ad9']]) {
      ctx.fillStyle = 'rgba(255,255,255,.55)'; U.rr(ctx, x, 120 - h2, 32, h2, 6); ctx.fill();
      ctx.fillStyle = c; U.rr(ctx, x + 3, 120 - h2 * 0.7, 26, h2 * 0.7 - 2, 5); ctx.fill();
      ctx.fillStyle = lid; U.rr(ctx, x - 1, 114 - h2, 34, 8, 3); ctx.fill();
    }
    ctx.fillStyle = '#8a6a4a'; ctx.fillRect(250, 168, 230, 6);
    const sw = Math.sin(t * 1.2) * 0.04;
    for (const [x, k] of [[280, 0], [340, 1], [400, 2], [455, 3]]) {
      ctx.save(); ctx.translate(x, 174); ctx.rotate(sw * (k % 2 ? 1 : -1));
      ctx.strokeStyle = '#6b6f78'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 10); ctx.stroke();
      ctx.fillStyle = k === 1 ? '#c98b5a' : '#9aa3ae';
      U.rr(ctx, -4, 10, 8, 46, 4); ctx.fill();
      if (k === 0) { U.rr(ctx, -13, 54, 26, 28, 6); ctx.fill(); ctx.fillStyle = '#fff4e0'; for (let i = 0; i < 3; i++) ctx.fillRect(-8 + i * 6, 60, 3, 16); }
      else if (k === 1) { ctx.beginPath(); ctx.ellipse(0, 66, 12, 16, 0, 0, TAU); ctx.fill(); }
      else if (k === 2) { ctx.strokeStyle = '#9aa3ae'; ctx.lineWidth = 2; for (const r of [6, 10, 14]) { ctx.beginPath(); ctx.ellipse(0, 70, r * 0.6, r + 4, 0, 0, TAU); ctx.stroke(); } }
      else { ctx.beginPath(); ctx.arc(0, 66, 13, 0, TAU); ctx.fill(); ctx.fillStyle = '#7a828d'; ctx.beginPath(); ctx.arc(0, 66, 8, 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    // שעון קיר
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(520, 74, 30, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ff9aa2'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = '#444'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(520, 74); ctx.lineTo(520 + Math.cos(t * 0.5 - 1.5) * 18, 74 + Math.sin(t * 0.5 - 1.5) * 18); ctx.moveTo(520, 74); ctx.lineTo(520 + Math.cos(t * 0.05) * 12, 74 + Math.sin(t * 0.05) * 12); ctx.stroke();
    // דלפק
    const cg = ctx.createLinearGradient(0, 440, 0, H);
    cg.addColorStop(0, '#c98b5a'); cg.addColorStop(1, '#8a5a34');
    ctx.fillStyle = cg; ctx.fillRect(0, 440, W, H - 440);
    ctx.fillStyle = '#e7b98a'; ctx.fillRect(0, 436, W, 10);
  }
  function drawDog(ctx, d, t) {
    const x = d.x, y = 488, s = d.face || 1, run = d.st !== 'sit';
    ctx.save(); ctx.translate(x, y - (run ? Math.abs(Math.sin(d.t * 0.4)) * 6 : 0)); ctx.scale(s, 1);
    ctx.fillStyle = '#c98a4b';
    ctx.save(); ctx.translate(-24, -6); ctx.rotate(-0.8 + Math.sin(t * (run ? 20 : 8)) * 0.4); ctx.fillRect(-2, -18, 5, 18); ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 16, 0, 0, TAU); ctx.fill();
    for (const lx of [-16, -6, 8, 18]) ctx.fillRect(lx - 3, 8, 6, 14 + (run ? Math.sin(d.t * 0.5 + lx) * 3 : 0));
    ctx.beginPath(); ctx.arc(24, -14, 15, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.ellipse(18, -10, 6, 12, 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8c08f'; ctx.beginPath(); ctx.ellipse(34, -10, 9, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2b1d12'; ctx.beginPath(); ctx.arc(41, -12, 3.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(28, -19, 2.4, 0, TAU); ctx.fill();
    if (d.chew > 0) { ctx.fillStyle = '#e9b45a'; ctx.beginPath(); ctx.ellipse(40, -3 + Math.sin(d.chew) * 1.5, 9, 4, 0, 0, TAU); ctx.fill(); }
    else if (run) { ctx.fillStyle = '#ff6f91'; ctx.beginPath(); ctx.ellipse(38, -2, 4, 6, 0, 0, Math.PI); ctx.fill(); }
    ctx.restore();
  }
  function drawTicket(g, ctx, S, t) {
    const o = S.order, x = 560, y = 16, w = 226, h = 150;
    // הלקוח
    ctx.save(); ctx.translate(x + 40, y + 60);
    ctx.fillStyle = o.face; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill();
    ctx.fillStyle = o.hair; ctx.beginPath(); ctx.arc(0, -8, 30, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#2b1d12'; ctx.beginPath(); ctx.arc(-10, 2, 3.5, 0, TAU); ctx.arc(10, 2, 3.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2b1d12'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 10, 9, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.restore();
    ctx.save();
    U.rr(ctx, x + 76, y, w - 76, h, 12); ctx.fillStyle = '#fffdf4'; ctx.fill();
    ctx.strokeStyle = '#e0c99a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#e0c99a'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(x + 86 + i * 18, y + h, 5, 0, Math.PI); ctx.fill(); }
    ctx.restore();
    const cx = x + 76 + (w - 76) / 2;
    g.text(ctx, g.t('order'), cx, y + 18, { size: 14, color: '#8a6a3a' });
    // מגדל קטן של ההזמנה
    for (let i = 0; i < o.cnt; i++) drawCake(ctx, cx - 30, y + 110 - i * 9, 0.75, 0.75, 22, 0, 0);
    g.text(ctx, '×' + o.cnt, cx - 30, y + 132, { size: 15, color: '#6a4a2a', dir: 'ltr' });
    o.tops.forEach((k, i) => {
      const tx = cx + 26, ty = y + 50 + i * 30, have = S.tops.includes(k);
      ctx.save(); ctx.translate(tx, ty); ctx.scale(0.62, 0.62); drawTop(ctx, k, 0, 8, t); ctx.restore();
      if (have) g.text(ctx, '✓', tx + 28, ty, { size: 16, color: '#2fbf5a' });
    });
    if (!o.tops.length) g.text(ctx, g.t('plain'), cx + 26, y + 80, { size: 13, color: '#8a6a3a', maxW: 70 });
    const cntOk = S.stack.length === o.cnt;
    if (S.stack.length) g.text(ctx, S.stack.length + '/' + o.cnt, cx - 30, y + 40, { size: 14, color: cntOk ? '#2fbf5a' : S.stack.length > o.cnt ? '#e04848' : '#8a6a3a', dir: 'ltr' });
  }
  const topRects = () => TOPS.map((k, i) => ({ k, i, x: 300 + i * 66, y: BAR_Y + 14, w: 58, h: 58 }));
  const SERVE = { x: 640, y: BAR_Y + 10, w: 146, h: 66 };
  const TRASH = { x: 236, y: BAR_Y + 14, w: 54, h: 58 };
  const PLATEBTN = { x: 560, y: 230, w: 180, h: 60 };
  const inR = (R, x, y) => x >= R.x && x <= R.x + R.w && y >= R.y && y <= R.y + R.h;
  function drawBar(g, ctx, S, t) {
    for (const R of topRects()) {
      const open = TOP_LV[R.i] <= S.shift, have = S.tops.includes(R.k);
      U.rr(ctx, R.x, R.y, R.w, R.h, 12);
      ctx.fillStyle = !open ? 'rgba(0,0,0,.25)' : have ? 'rgba(120,220,140,.45)' : 'rgba(255,255,255,.75)'; ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 1.5; ctx.stroke();
      if (open) { ctx.save(); ctx.translate(R.x + R.w / 2, R.y + R.h / 2 + 8); const sc = R.k === 'butter' ? 1.2 : R.k === 'berries' ? 0.9 : 0.62; ctx.scale(sc, sc); drawTop(ctx, R.k, 0, 0, t); ctx.restore(); g.text(ctx, String(R.i + 1), R.x + 9, R.y + 10, { size: 10, color: 'rgba(0,0,0,.4)', dir: 'ltr' }); }
      else g.text(ctx, '🔒', R.x + R.w / 2, R.y + R.h / 2, { size: 18 });
    }
    U.rr(ctx, TRASH.x, TRASH.y, TRASH.w, TRASH.h, 12); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
    ctx.fillStyle = '#7a8796'; U.rr(ctx, TRASH.x + 16, TRASH.y + 20, 22, 26, 4); ctx.fill(); ctx.fillRect(TRASH.x + 12, TRASH.y + 14, 30, 5);
    const ready = S.stack.length > 0;
    U.rr(ctx, SERVE.x, SERVE.y, SERVE.w, SERVE.h, 14); ctx.fillStyle = ready ? '#4fc36a' : '#9fb0a3'; ctx.fill();
    g.text(ctx, '🔔 ' + g.t('serve'), SERVE.x + SERVE.w / 2, SERVE.y + SERVE.h / 2, { size: 19, color: '#fff', maxW: SERVE.w - 10 });
    // שעון המשמרת
    const f = Math.max(0, 1 - S.time / S.len);
    U.rr(ctx, 16, BAR_Y + 30, 200, 16, 8); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    U.rr(ctx, 16, BAR_Y + 30, 200 * f, 16, 8); ctx.fillStyle = f < 0.2 ? '#ff6b6b' : '#ffd166'; ctx.fill();
    g.text(ctx, '⏱ ' + Math.ceil(S.len - S.time), 116, BAR_Y + 66, { size: 15, color: '#fff', dir: 'ltr' });
  }
  function drawCookMeter(g, ctx, S) {
    const c = S.cake;
    if (!c || (c.st !== 'cook' && c.st !== 'pour')) return;
    const x = S.pan.x - 60, y = 296, w = 120, v = Math.min(1.5, c.cook[c.side]) / 1.5;
    U.rr(ctx, x, y, w, 12, 6); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    ctx.fillStyle = 'rgba(120,220,120,.55)'; ctx.fillRect(x + w * 0.55 / 1.5, y + 1, w * 0.4 / 1.5, 10);
    ctx.fillStyle = 'rgba(255,90,90,.5)'; ctx.fillRect(x + w * 1.15 / 1.5, y + 1, w * 0.35 / 1.5, 10);
    ctx.fillStyle = '#fff'; ctx.fillRect(x + w * v - 2, y - 3, 4, 18);
    const done = c.cook[0] >= 0.55 && c.cook[1] >= 0.55;
    const msg = c.st === 'pour' ? '' : done ? g.t('plateIt') : c.cook[c.side] >= 0.55 ? g.t('flipIt') : '';
    if (msg) g.text(ctx, msg, S.pan.x, y - 16, { size: 16, color: done ? '#2a8a44' : '#c0501f', stroke: 'rgba(255,255,255,.8)', strokeW: 4 });
    if (done) {
      U.rr(ctx, PLATEBTN.x, PLATEBTN.y, PLATEBTN.w, PLATEBTN.h, 14); ctx.fillStyle = 'rgba(79,195,106,.9)'; ctx.fill();
      g.text(ctx, g.t('plate') + ' ➜', PLATEBTN.x + PLATEBTN.w / 2, PLATEBTN.y + PLATEBTN.h / 2, { size: 18, color: '#fff', maxW: PLATEBTN.w - 10 });
    }
  }
  function drawAll(g, ctx, S, t, opt) {
    drawKitchen(ctx, t);
    drawStove(ctx, t);
    drawStack(g, ctx, S, t);
    drawPan(ctx, S, t);
    const c = S.cake;
    if (c) {
      if (c.st === 'pour') { ctx.save(); ctx.globalAlpha = 0.9; drawCake(ctx, c.x, c.y, 0, 0, CAKE_R * c.grow, 0, 0); ctx.restore(); ctx.strokeStyle = '#f9e7b8'; ctx.lineWidth = 6 * (1 - c.grow); ctx.beginPath(); ctx.moveTo(c.x, 200); ctx.lineTo(c.x, c.y); ctx.stroke(); }
      else {
        const up = c.side === 0 ? 1 : 0;
        drawCake(ctx, c.x, c.y, c.cook[up], c.cook[c.side], CAKE_R, c.rot, c.wob);
        if (c.st === 'cook') for (const b of c.bub) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 - b.t / 90) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(c.x + b.x, c.y - 3 + b.y * 0.3, 2 + b.t / 20, 0, TAU); ctx.stroke(); }
      }
    }
    for (const f of S.flying) drawCake(ctx, f.x, f.y, f.c.cook[1], f.c.cook[0], CAKE_R, f.rot, 0);
    for (const f of S.floor) { ctx.fillStyle = '#e9b45a'; ctx.beginPath(); ctx.ellipse(f.x, 572, 40, 9, 0, 0, TAU); ctx.fill(); }
    drawDog(ctx, S.dog, t);
    if (opt && opt.cover) return;
    drawTicket(g, ctx, S, t);
    drawBar(g, ctx, S, t);
    drawCookMeter(g, ctx, S);
  }

  function makeState(n) {
    const S = { shift: n, len: shiftLen(n), time: 0, coins: 0, served: 0, dropped: 0, combo: 0, pan: { x: 300, tx: 300, vx: 0 }, panKick: 0, cake: null, pourT: 20,
      stack: [], tops: [], sway: { a: 0, w: 0 }, flying: [], floor: [], dog: { x: 60, st: 'sit', t: 0, face: 1, chew: 0 }, topple: 0, topPop: 0, t: 0, over: false, leaving: null, botT: 0, press: null };
    S.order = newOrder(S);
    return S;
  }

  // ----- בוט לבדיקות -----
  function botStep(g) {
    const S = g.s, c = S.cake;
    if (S.over) return;
    if (c && c.st === 'air') {
      // צופה איפה הפנקייק ינחת ומזיז את המחבת לשם
      const dy = PANY - 8 - c.y, a = GRAV / 2, b = c.vy, tt = (-b + Math.sqrt(Math.max(0, b * b + 4 * a * dy))) / (2 * a);
      S.pan.tx = U.clamp(c.x + c.vx * tt, PAN_MIN, PAN_MAX);
      return;
    }
    if (--S.botT > 0) return;
    S.botT = 8 + Math.floor(Math.random() * 8);
    const o = S.order;
    if (S.stack.length > o.cnt) return trash(g);
    if (S.stack.length === o.cnt) {
      const miss = o.tops.find(k => !S.tops.includes(k));
      if (miss) return topping(g, TOPS.indexOf(miss));
      if (S.tops.some(k => !o.tops.includes(k))) return trash(g);
      return serve(g);
    }
    if (c && c.st === 'cook') {
      S.pan.tx = 300 + Math.sin(S.t) * 40;
      const cur = c.cook[c.side];
      if (cur >= 0.62 + Math.random() * 0.2) { if (c.cook[1 - c.side] >= 0.55) plate(g); else flip(g); }
    }
  }

  const T = {
    he: { title: 'מגדל הפנקייקים', help: ['הפנקייק מתבשל במחבת. כשהצד התחתון זהוב — הקפץ אותו!', 'הזז את המחבת ותפוס אותו לפני שהוא נוחת על הרצפה (והכלב אוכל)', 'כששני הצדדים זהובים — שלח לצלחת. בנה מגדל לפי ההזמנה, הוסף תוספות והגש', 'מגדל עקום נופל! · מקשים: ←→ מחבת, רווח הקפצה, ↓ לצלחת, 1-5 תוספות, Enter הגשה'], helpTouch: ['הפנקייק מתבשל במחבת. כשהצד התחתון זהוב — גע כדי להקפיץ!', 'גרור את המחבת ותפוס אותו לפני שהוא נוחת על הרצפה (והכלב אוכל)', 'כששני הצדדים זהובים — לחץ "לצלחת". בנה מגדל לפי ההזמנה, הוסף תוספות והגש', 'מגדל עקום נופל!'], order: 'הזמנה', plain: 'בלי תוספות', serve: 'הגש', plate: 'לצלחת', flipIt: 'הקפץ!', plateIt: 'מוכן לצלחת!', nice: 'תפיסה!', splat: 'שפלאט!', yum: 'יאמי!', thanks: 'תודה!', wrong: 'זה לא מה שהזמנתי...', oops: 'אופס! המגדל נפל!', shift: 'משמרת', coins: 'מטבעות', shiftDone: 'משמרת {n} הצליחה!', shiftFail: 'לא הגעת ליעד', earned: 'הרווחת {n} מתוך {m} · הגשת {s} הזמנות', timeUp: 'סוף המשמרת!' },
    en: { title: 'Pancake Tower', help: ['The pancake cooks in the pan. When the bottom is golden — flip it!', 'Move the pan and catch it before it lands on the floor (and the dog eats it)', 'When both sides are golden, send it to the plate. Build the order, add toppings, serve', 'Wobbly towers fall! · Keys: ←→ pan, Space flip, ↓ plate, 1-5 toppings, Enter serve'], helpTouch: ['The pancake cooks in the pan. When the bottom is golden — tap to flip!', 'Drag the pan and catch it before it lands on the floor (and the dog eats it)', 'When both sides are golden, tap "Plate". Build the order, add toppings, serve', 'Wobbly towers fall!'], order: 'Order', plain: 'Plain', serve: 'Serve', plate: 'Plate', flipIt: 'Flip!', plateIt: 'Ready to plate!', nice: 'Nice catch!', splat: 'Splat!', yum: 'Yum!', thanks: 'Thanks!', wrong: "That's not what I ordered...", oops: 'Oops! The tower fell!', shift: 'Shift', coins: 'Coins', shiftDone: 'Shift {n} done!', shiftFail: "You didn't reach the goal", earned: 'You earned {n} of {m} · {s} orders served', timeUp: 'End of shift!' },
    ar: { title: 'برج الفطائر', help: ['الفطيرة تُطهى في المقلاة. عندما يصبح أسفلها ذهبياً — اقلبها!', 'حرّك المقلاة والتقطها قبل أن تقع على الأرض (ويأكلها الكلب)', 'عندما يصبح الوجهان ذهبيين أرسلها إلى الصحن. ابنِ الطلب وأضف الإضافات وقدّمه', 'البرج المائل يسقط! · المفاتيح: ←→ المقلاة، المسافة قلب، ↓ صحن، 1-5 إضافات، Enter تقديم'], helpTouch: ['الفطيرة تُطهى في المقلاة. عندما يصبح أسفلها ذهبياً — المس لتقلبها!', 'اسحب المقلاة والتقطها قبل أن تقع على الأرض (ويأكلها الكلب)', 'عندما يصبح الوجهان ذهبيين اضغط "للصحن". ابنِ الطلب وأضف الإضافات وقدّمه', 'البرج المائل يسقط!'], order: 'الطلب', plain: 'بلا إضافات', serve: 'قدّم', plate: 'للصحن', flipIt: 'اقلب!', plateIt: 'جاهزة للصحن!', nice: 'التقاط رائع!', splat: 'طاخ!', yum: 'يمّ!', thanks: 'شكراً!', wrong: 'هذا ليس ما طلبته...', oops: 'أوبس! سقط البرج!', shift: 'الوردية', coins: 'عملات', shiftDone: 'نجحت الوردية {n}!', shiftFail: 'لم تصل إلى الهدف', earned: 'ربحت {n} من {m} · قدّمت {s} طلبات', timeUp: 'انتهت الوردية!' },
    es: { title: 'Torre de Panqueques', help: ['El panqueque se cocina en la sartén. Cuando abajo esté dorado — ¡dale la vuelta!', 'Mueve la sartén y atrápalo antes de que caiga al suelo (y se lo coma el perro)', 'Con los dos lados dorados, mándalo al plato. Arma el pedido, añade toppings y sirve', '¡Las torres torcidas se caen! · Teclas: ←→ sartén, Espacio voltear, ↓ plato, 1-5 toppings, Enter servir'], helpTouch: ['El panqueque se cocina en la sartén. Cuando abajo esté dorado — ¡toca para voltear!', 'Arrastra la sartén y atrápalo antes de que caiga al suelo (y se lo coma el perro)', 'Con los dos lados dorados, toca "Al plato". Arma el pedido, añade toppings y sirve', '¡Las torres torcidas se caen!'], order: 'Pedido', plain: 'Solo', serve: 'Servir', plate: 'Al plato', flipIt: '¡Voltea!', plateIt: '¡Listo para el plato!', nice: '¡Buena atrapada!', splat: '¡Plaf!', yum: '¡Ñam!', thanks: '¡Gracias!', wrong: 'Eso no es lo que pedí...', oops: '¡Ups! ¡Se cayó la torre!', shift: 'Turno', coins: 'Monedas', shiftDone: '¡Turno {n} superado!', shiftFail: 'No llegaste a la meta', earned: 'Ganaste {n} de {m} · {s} pedidos servidos', timeUp: '¡Fin del turno!' },
    fr: { title: 'La Tour de Crêpes', help: ['La crêpe cuit dans la poêle. Quand le dessous est doré — fais-la sauter !', "Bouge la poêle et rattrape-la avant qu'elle tombe par terre (et que le chien la mange)", "Quand les deux faces sont dorées, envoie-la dans l'assiette. Fais la commande, ajoute les garnitures, sers", 'Les tours penchées tombent ! · Touches : ←→ poêle, Espace sauter, ↓ assiette, 1-5 garnitures, Entrée servir'], helpTouch: ['La crêpe cuit dans la poêle. Quand le dessous est doré — touche pour la faire sauter !', "Fais glisser la poêle et rattrape-la avant qu'elle tombe (et que le chien la mange)", "Quand les deux faces sont dorées, touche « Assiette ». Fais la commande, ajoute les garnitures, sers", 'Les tours penchées tombent !'], order: 'Commande', plain: 'Nature', serve: 'Servir', plate: 'Assiette', flipIt: 'Saute !', plateIt: "Prête pour l'assiette !", nice: 'Bien rattrapé !', splat: 'Splatch !', yum: 'Miam !', thanks: 'Merci !', wrong: "Ce n'est pas ma commande...", oops: 'Oups ! La tour est tombée !', shift: 'Service', coins: 'Pièces', shiftDone: 'Service {n} réussi !', shiftFail: "Tu n'as pas atteint le but", earned: 'Tu as gagné {n} sur {m} · {s} commandes servies', timeUp: 'Fin du service !' },
    pt: { title: 'Torre de Panquecas', help: ['A panqueca cozinha na frigideira. Quando embaixo estiver dourada — vire!', 'Mexa a frigideira e pegue-a antes que caia no chão (e o cachorro coma)', 'Com os dois lados dourados, mande para o prato. Monte o pedido, ponha coberturas e sirva', 'Torres tortas caem! · Teclas: ←→ frigideira, Espaço virar, ↓ prato, 1-5 coberturas, Enter servir'], helpTouch: ['A panqueca cozinha na frigideira. Quando embaixo estiver dourada — toque para virar!', 'Arraste a frigideira e pegue-a antes que caia no chão (e o cachorro coma)', 'Com os dois lados dourados, toque "Prato". Monte o pedido, ponha coberturas e sirva', 'Torres tortas caem!'], order: 'Pedido', plain: 'Simples', serve: 'Servir', plate: 'Prato', flipIt: 'Vire!', plateIt: 'Pronta pro prato!', nice: 'Bela pegada!', splat: 'Splat!', yum: 'Nham!', thanks: 'Obrigado!', wrong: 'Não foi isso que pedi...', oops: 'Ops! A torre caiu!', shift: 'Turno', coins: 'Moedas', shiftDone: 'Turno {n} concluído!', shiftFail: 'Você não chegou à meta', earned: 'Você ganhou {n} de {m} · {s} pedidos servidos', timeUp: 'Fim do turno!' },
    ru: { title: 'Башня из блинчиков', help: ['Блинчик жарится на сковороде. Когда низ золотой — подбрось его!', 'Двигай сковороду и поймай его, пока он не упал на пол (и его не съела собака)', 'Когда обе стороны золотые — на тарелку. Собери заказ, добавь начинки и подай', 'Кривая башня падает! · Клавиши: ←→ сковорода, пробел подбросить, ↓ тарелка, 1-5 начинки, Enter подать'], helpTouch: ['Блинчик жарится на сковороде. Когда низ золотой — коснись, чтобы подбросить!', 'Двигай сковороду и поймай его, пока он не упал на пол (и его не съела собака)', 'Когда обе стороны золотые — нажми «На тарелку». Собери заказ, добавь начинки и подай', 'Кривая башня падает!'], order: 'Заказ', plain: 'Без начинки', serve: 'Подать', plate: 'На тарелку', flipIt: 'Подбрось!', plateIt: 'Готов к подаче!', nice: 'Отличный приём!', splat: 'Шлёп!', yum: 'Ням!', thanks: 'Спасибо!', wrong: 'Я не это заказывал...', oops: 'Ой! Башня упала!', shift: 'Смена', coins: 'Монеты', shiftDone: 'Смена {n} пройдена!', shiftFail: 'Цель не достигнута', earned: 'Заработано {n} из {m} · подано заказов: {s}', timeUp: 'Смена окончена!' },
    de: { title: 'Pfannkuchen-Turm', help: ['Der Pfannkuchen brät in der Pfanne. Ist die Unterseite golden — wirf ihn hoch!', 'Beweg die Pfanne und fang ihn, bevor er auf den Boden fällt (und der Hund ihn frisst)', 'Sind beide Seiten golden, ab auf den Teller. Bau die Bestellung, Toppings drauf, servieren', 'Schiefe Türme fallen um! · Tasten: ←→ Pfanne, Leertaste werfen, ↓ Teller, 1-5 Toppings, Enter servieren'], helpTouch: ['Der Pfannkuchen brät in der Pfanne. Ist die Unterseite golden — tippen zum Hochwerfen!', 'Zieh die Pfanne und fang ihn, bevor er auf den Boden fällt (und der Hund ihn frisst)', 'Sind beide Seiten golden, tippe „Teller". Bau die Bestellung, Toppings drauf, servieren', 'Schiefe Türme fallen um!'], order: 'Bestellung', plain: 'Ohne alles', serve: 'Servieren', plate: 'Teller', flipIt: 'Werfen!', plateIt: 'Fertig für den Teller!', nice: 'Super gefangen!', splat: 'Platsch!', yum: 'Lecker!', thanks: 'Danke!', wrong: 'Das habe ich nicht bestellt...', oops: 'Hoppla! Der Turm ist umgefallen!', shift: 'Schicht', coins: 'Münzen', shiftDone: 'Schicht {n} geschafft!', shiftFail: 'Ziel nicht erreicht', earned: 'Verdient: {n} von {m} · {s} Bestellungen serviert', timeUp: 'Schichtende!' },
  };

  GK.register('pancake-flip', {
    w: W, h: H,
    bg: '#c98b5a', accent: '#ffb347',
    levels: SHIFTS,
    text: T,

    init(g) {
      g.s = makeState(g.demo ? 5 : g.level);
      if (g.demo) {
        const S = g.s;
        S.stack = [{ off: 0, cook: [0.8, 0.8], q: 1 }, { off: 6, cook: [0.75, 0.85], q: 1 }, { off: -4, cook: [0.8, 0.7], q: 1 }];
        S.tops = ['syrup', 'butter', 'berries'];
      }
    },
    step(g) {
      const S = g.s;
      const ax = g.axis();
      if (ax.x) S.pan.tx = U.clamp(S.pan.tx + ax.x * 9, PAN_MIN, PAN_MAX);
      if (S.press) S.press.t++;
      stepWorld(g, S, true);
      if (!S.over) {
        S.time += 1 / 60;
        const left = S.len - S.time;
        if (left < 5 && Math.floor(left * 60) % 60 === 0) g.sfx('tick');
        if (left <= 0) {
          S.over = true;
          g.msg(g.t('timeUp'), 1200, '#ffe066');
          const tg = target(S.shift), text = g.t('earned', { n: S.coins, m: tg, s: S.served });
          g.after(1.2, () => {
            if (S.coins >= tg) g.completeLevel(S.coins >= tg * 1.5 ? 3 : S.coins >= tg * 1.2 ? 2 : 1, { text, title: g.t('shiftDone', { n: S.shift }) });
            else g.end({ result: 'lose', score: null, text, title: g.t('shiftFail') });
          });
        }
      }
      g.hud([[g.t('shift'), S.shift + '/' + SHIFTS, '#ffb347'], [g.t('coins'), S.coins + '/' + target(S.shift), S.coins >= target(S.shift) ? '#4cd964' : '#ffd166']]);
    },
    idle(g) {
      const S = g.s;
      if (!S) return;
      S.pan.tx = 300 + Math.sin(S.t * 0.9) * 120;
      stepWorld(g, S, false);
      const c = S.cake;
      if (c && c.st === 'cook' && c.cook[c.side] > 0.7) { if (c.cook[1 - c.side] > 0.55) { c.cook = [0, 0]; c.side = 0; } else flip(g); }
      if (c && c.st === 'air') S.pan.tx = c.x + c.vx * 10;
    },
    bot: botStep,

    onKey(g, e) {
      const c = e.code;
      if (e.repeat) return;
      if (c === 'Space' || c === 'ArrowUp' || c === 'KeyW') flip(g);
      else if (c === 'ArrowDown' || c === 'KeyS') plate(g);
      else if (c === 'Enter') serve(g);
      else if (c === 'KeyX' || c === 'Backspace' || c === 'Delete') trash(g);
      else { const d = /^Digit([1-5])$/.exec(c); if (d) topping(g, +d[1] - 1); }
    },
    onPointer(g, type, p) {
      const S = g.s;
      const inStove = p.x < 560 && p.y > 160 && p.y < BAR_Y;
      if (type === 'down') {
        for (const R of topRects()) if (inR(R, p.x, p.y)) return topping(g, R.i);
        if (inR(SERVE, p.x, p.y)) return serve(g);
        if (inR(TRASH, p.x, p.y)) return trash(g);
        if (S.cake && S.cake.st === 'cook' && S.cake.cook[0] >= 0.55 && S.cake.cook[1] >= 0.55 && inR(PLATEBTN, p.x, p.y)) return plate(g);
        if (p.x > 570 && p.y > 300 && p.y < BAR_Y) return plate(g);
        if (inStove) { S.press = { x: p.x, y: p.y, t: 0, moved: 0 }; if (p.kind !== 'mouse') S.pan.tx = U.clamp(p.x, PAN_MIN, PAN_MAX); }
        return;
      }
      if (type === 'move') {
        if (p.kind === 'mouse' && p.x < 580) S.pan.tx = U.clamp(p.x, PAN_MIN, PAN_MAX);
        else if (p.down && S.press) S.pan.tx = U.clamp(p.x, PAN_MIN, PAN_MAX);
        if (S.press) S.press.moved = Math.max(S.press.moved, Math.abs(p.x - S.press.x) + Math.abs(p.y - S.press.y));
        return;
      }
      if (type === 'up' && S.press) {
        // הקשה קצרה בלי גרירה = הקפצה; לעכבר כל לחיצה מקפיצה
        if (p.kind === 'mouse' || (S.press.moved < 16 && S.press.t < 20)) flip(g);
        S.press = null;
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawAll(g, ctx, S, S.t, { cover: g.demo });
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / 700, h / 394); ctx.translate(-40, -150);
      const S = makeState(5);
      S.stack = [{ off: 0, cook: [0.8, 0.8] }, { off: 7, cook: [0.75, 0.85] }, { off: -6, cook: [0.85, 0.7] }, { off: 9, cook: [0.8, 0.8] }, { off: -5, cook: [0.7, 0.8] }, { off: 8, cook: [0.8, 0.9] }];
      S.sway.a = 0.05; S.tops = ['syrup', 'butter', 'berries', 'cream'];
      S.pan.x = 290;
      S.cake = { st: 'air', x: 300, y: 250, cook: [0.8, 0.5], side: 0, rot: 1.2, wob: 0 };
      S.dog = { x: 90, st: 'run', t: 7, face: 1, chew: 0 };
      drawAll(k, ctx, S, 0.5, { cover: true });
      // קווי תנועה סביב הפנקייק המעופף
      ctx.strokeStyle = 'rgba(160,110,60,.5)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (const [a, r] of [[2.4, 70], [2.8, 80], [3.3, 72]]) { ctx.beginPath(); ctx.arc(300, 250, r, a, a + 0.5); ctx.stroke(); }
      ctx.restore();
    },
  });
})();
