// ============================================================
//  קופץ הכוכבים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  נובי האסטרונאוט מקיף כוכב לכת. לחיצה — והוא קופץ במשיק לכוכב הבא.
//  כוכבים לאסוף, אסטרואידים להתחמק, כוכבי לכת שזזים מהר יותר ככל שעולים.
//  כשהאוויר בקסדה נגמר נובי קופץ לבד — אז כדאי לבחור את הרגע בעצמך.
// ============================================================
(function () {
  const W = 800, H = 600, TAU = Math.PI * 2;
  const JUMP_V = 6.3, ORBIT_V = 3.1, ORB = 22, PULL = 85, PULL_A = 0.16;
  const DIFF = [{ cap: 40, air: 9, mv: 0.75 }, { cap: 33, air: 7, mv: 1 }, { cap: 27, air: 5.5, mv: 1.25 }];
  const PAL = [
    ['#ffd0a0', '#ff8a5a', '#a83a3a'], ['#c0f0ff', '#4fb3ff', '#2a4a9a'], ['#d8ffb0', '#6ad35a', '#2a7a3a'],
    ['#ffe0ff', '#d47ad0', '#6a3a9a'], ['#fff3b0', '#ffc94d', '#b0702a'], ['#d0fff4', '#4fd1c5', '#1f6a7a'],
  ];
  const U = GK.U;
  const compact = (arr, keep) => { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; };
  const px = (p, T) => p.x0 + p.amp * Math.sin(T * p.spd + p.ph);
  const pvx = (p, T) => p.amp * p.spd * Math.cos(T * p.spd + p.ph);

  // ---------- עולם ----------
  function addPlanet(g, S) {
    const i = S.nextI++, prev = S.planets[S.planets.length - 1];
    const D = DIFF[g.diff] || DIFF[1];
    let p;
    if (!prev) p = { i, x0: W / 2, y: 0, r: 52, amp: 0, spd: 0, ph: 0 };
    else {
      const r = Math.max(26, U.rnd(34, 50) - Math.min(14, i * 0.4));
      const amp = i < 3 ? 0 : Math.min(150, U.rnd(20, 50) + i * 5) * D.mv;
      const spd = i < 3 ? 0 : Math.min(0.034, 0.009 + i * 0.0011) * D.mv * U.rnd(0.8, 1.2);
      const lo = 50 + amp + r, hi = W - 50 - amp - r;
      let x0 = U.clamp(prev.x0 + U.pick([-1, 1]) * U.rnd(90, 250), lo, hi);
      if (Math.abs(x0 - prev.x0) < 60) x0 = U.clamp(prev.x0 + (prev.x0 < W / 2 ? 140 : -140), lo, hi);
      const gap = Math.min(215, 160 + i * 2.2) + r * 0.3;
      p = { i, x0, y: prev.y - gap, r, amp, spd, ph: Math.random() * TAU };
    }
    p.pal = i % 10 === 0 && i > 0 ? ['#fff8c0', '#ffd84d', '#c08a1a'] : PAL[(i * 5 + 2) % PAL.length];
    p.gold = i % 10 === 0 && i > 0;
    p.ring = !p.gold && i > 0 && Math.random() < 0.3;
    p.face = Math.random() < 0.6 || p.gold;
    p.spots = [];
    for (let k = 0; k < 4; k++) p.spots.push([U.rnd(-0.55, 0.55), U.rnd(-0.55, 0.55), U.rnd(0.12, 0.25)]);
    S.planets.push(p);
    if (prev) {
      // כוכב באמצע הדרך, ולפעמים שלושה על טבעת המסלול
      if (Math.random() < 0.75) S.stars.push({ x: (prev.x0 + p.x0) / 2 + U.rnd(-40, 40), y: (prev.y + p.y) / 2, rot: Math.random() * TAU });
      if (Math.random() < 0.35) for (let k = 0; k < 3; k++) S.stars.push({ pi: i, ang: k * TAU / 3 + Math.random(), rot: 0 });
      if (i >= 4 && Math.random() < Math.min(0.75, 0.3 + i * 0.02)) {
        const y = (prev.y + p.y) / 2 + U.rnd(-15, 15);
        const v = U.pick([-1, 1]) * Math.min(3.2, 1 + i * 0.06) * U.rnd(0.8, 1.2);
        S.rocks.push({ x0: U.rnd(0, W + 160), y, v, r: U.rnd(11, 17), rot: Math.random() * TAU, vr: U.rnd(-0.05, 0.05), seed: Math.random() * 9 });
      }
    }
  }
  const rockX = (a, T) => ((a.x0 + a.v * T) % (W + 160) + (W + 160)) % (W + 160) - 80;
  const planetBy = (S, i) => S.planets.find(p => p.i === i);
  function starPos(S, s, T) {
    if (s.pi == null) return [s.x, s.y];
    const p = planetBy(S, s.pi);
    if (!p) return [-999, -999];
    return [px(p, T) + Math.cos(s.ang) * (p.r + ORB), p.y + Math.sin(s.ang) * (p.r + ORB)];
  }

  // ---------- תעופה (גם הבוט משתמש בזה כדי לחזות) ----------
  function flyStep(S, f, T, cap) {
    let ax = 0, ay = 0;
    for (const p of S.planets) {
      if (p.i === f.from && f.age < 14) continue;
      const dx = px(p, T) - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy) || 1;
      if (d < p.r + cap) return p.i;
      if (d < p.r + PULL) { const k = PULL_A * (1 - (d - p.r) / PULL); ax += dx / d * k; ay += dy / d * k; }
    }
    f.vx += ax; f.vy += ay;
    const sp = Math.hypot(f.vx, f.vy);
    if (sp > 8.5) { f.vx *= 8.5 / sp; f.vy *= 8.5 / sp; }
    f.x += f.vx; f.y += f.vy; f.age++;
    for (const a of S.rocks) if (Math.hypot(rockX(a, T) - f.x, a.y - f.y) < a.r + 11) return -2;
    if (f.x < -50 || f.x > W + 50 || f.y > f.camY + H + 50 || f.y < f.camY - 160 || f.age > 260) return -3;
    return -1;
  }
  function astroPos(S, T) {
    const A = S.a;
    if (A.mode === 'fly') return [A.x, A.y];
    const p = planetBy(S, A.pi);
    return [px(p, T) + Math.cos(A.ang) * A.R, p.y + Math.sin(A.ang) * A.R];
  }
  function jump(g) {
    const S = g.s, A = S.a;
    if (A.mode !== 'orbit' || S.respawn > 0 || S.over) return false;
    const p = planetBy(S, A.pi), [x, y] = astroPos(S, S.T);
    const tx = -Math.sin(A.ang) * A.dir, ty = Math.cos(A.ang) * A.dir;
    S.a = { mode: 'fly', x, y, vx: tx * JUMP_V + pvx(p, S.T), vy: ty * JUMP_V, from: p.i, age: 0, camY: S.camY, face: A.dir };
    S.jumps++;
    g.sfx('jump');
    g.burst(x - tx * 10, y - ty * 10, { n: 10, color: ['#ffd84d', '#ff8a5a', '#ffffff'], speed: 2.2, life: 22, dir: Math.atan2(-ty, -tx), spread: 1.2, gravity: 0 });
    return true;
  }
  function land(g, p) {
    const S = g.s, A = S.a, T = S.T, x = px(p, T);
    const rx = A.x - x, ry = A.y - p.y, vx = A.vx - pvx(p, T), vy = A.vy;
    const dir = rx * vy - ry * vx >= 0 ? 1 : -1;
    S.a = { mode: 'orbit', pi: p.i, ang: Math.atan2(ry, rx), dir, R: Math.hypot(rx, ry), face: dir };
    S.air = 1;
    g.burst(A.x, A.y, { n: 12, color: [p.pal[0], p.pal[1], '#ffffff'], speed: 2.5, life: 26, gravity: 0 });
    if (p.i > S.top) {
      const n = p.i - S.top;
      S.top = p.i; S.combo++;
      const pts = 10 * n + (S.combo > 1 ? Math.min(5, S.combo - 1) * 5 : 0) + (p.gold ? 50 : 0);
      g.score += pts;
      g.float(x, p.y - p.r - 30, '+' + pts, { color: S.combo > 2 ? '#ff8fe0' : '#ffffff', size: 22 });
      if (n > 1) g.float(x, p.y - p.r - 56, g.t('skip'), { color: '#ffd84d', size: 20 });
      g.sfx('place', { p: 1 + Math.min(8, S.combo) * 0.06 });
      if (p.gold) {
        g.sfx('power'); g.flash('#ffd84d', 0.2);
        if (S.lives < 3) { S.lives++; g.float(x, p.y + p.r + 30, g.t('life'), { color: '#ff7b95', size: 20 }); }
        g.msg(g.t('goldP'), 1300, '#ffd84d');
      }
      while (S.planets[S.planets.length - 1].i < S.top + 5) addPlanet(g, S);
    } else { S.combo = 0; g.sfx('place', { p: 0.8 }); }
  }
  function loseLife(g, why) {
    const S = g.s, [x, y] = astroPos(S, S.T);
    S.lives--; S.combo = 0;
    g.shake(9); g.flash('#ff4a6a', 0.25);
    g.sfx(why === 'rock' ? 'hit' : 'error');
    g.burst(x, y, { n: 22, color: ['#ffffff', '#ffd84d', '#ff8a5a'], speed: 3.5, life: 34, gravity: 0 });
    g.float(x, y - 20, g.t(why === 'rock' ? 'bonk' : 'lost'), { color: '#ff9a8a', size: 22 });
    if (S.lives <= 0) { S.over = 80; S.a = { mode: 'gone', x, y }; return; }
    const p = planetBy(S, S.top) || S.planets[0];
    S.a = { mode: 'orbit', pi: p.i, ang: -Math.PI / 2, dir: 1, R: p.r + ORB, face: 1 };
    S.respawn = 70; S.inv = 140; S.air = 1;
  }

  // ---------- בוט: מדמה את הקפיצה ומחכה לרגע שהיא נוחתת על כוכב חדש ----------
  function botPlay(g) {
    const S = g.s, A = S.a;
    if (A.mode !== 'orbit' || S.respawn > 0 || S.over) return;
    if (S.botWait > 0) { S.botWait--; return; }
    const p = planetBy(S, A.pi), [x, y] = astroPos(S, S.T);
    const tx = -Math.sin(A.ang) * A.dir, ty = Math.cos(A.ang) * A.dir;
    const f = { x, y, vx: tx * JUMP_V + pvx(p, S.T), vy: ty * JUMP_V, from: p.i, age: 0, camY: S.camY };
    const cap = (DIFF[g.diff] || DIFF[1]).cap;
    let res = -1;
    for (let k = 1; k < 200 && res === -1; k++) res = flyStep(S, f, S.T + k, cap);
    if (res > S.top || (S.air < 0.15 && res >= 0)) jump(g);
    else S.botWait = 1;
  }

  // ---------- ציור ----------
  function drawSpace(ctx, w, h, S, camY, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    const deep = Math.min(1, -camY / 20000);
    gr.addColorStop(0, deep > 0.5 ? '#05041a' : '#0c0a2e'); gr.addColorStop(1, '#2a1a5a');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // ערפיליות
    for (const n of S.neb) {
      const y = ((n.y - camY * 0.15) % (h + 400) + h + 400) % (h + 400) - 200;
      const ng = ctx.createRadialGradient(n.x * w, y, 0, n.x * w, y, n.r);
      ng.addColorStop(0, n.c); ng.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ng; ctx.fillRect(n.x * w - n.r, y - n.r, n.r * 2, n.r * 2);
    }
    for (const s of S.bgStars) {
      const y = ((s.y * h - camY * s.z) % h + h) % h;
      ctx.globalAlpha = s.a * (0.6 + 0.4 * Math.sin(t * s.sp + s.ph));
      ctx.fillStyle = s.c; ctx.fillRect(s.x * w, y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }
  function drawPlanet(ctx, p, x, y, t, sel) {
    const r = p.r, [c0, c1, c2] = p.pal;
    if (p.ring) { ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.42, -0.3, Math.PI, TAU); ctx.stroke(); }
    if (p.gold) { ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 4); ctx.fillStyle = '#ffd84d'; U.circle(ctx, x, y, r * 1.35); ctx.fill(); ctx.restore(); }
    const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    gr.addColorStop(0, c0); gr.addColorStop(0.55, c1); gr.addColorStop(1, c2);
    ctx.fillStyle = gr; U.circle(ctx, x, y, r); ctx.fill();
    ctx.save(); U.circle(ctx, x, y, r); ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,.13)';
    for (const [sx, sy, sr] of p.spots) { U.circle(ctx, x + sx * r, y + sy * r, sr * r); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x - r, y + r * 0.15, r * 2, r * 0.14);
    ctx.restore();
    if (p.face) {
      const blink = (t * 60 + p.i * 37) % 260 < 8;
      ctx.strokeStyle = 'rgba(40,20,60,.75)'; ctx.fillStyle = 'rgba(40,20,60,.75)'; ctx.lineWidth = Math.max(1.6, r * 0.06); ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        const ex = x + s * r * 0.3, ey = y - r * 0.05;
        if (blink) { ctx.beginPath(); ctx.moveTo(ex - r * 0.09, ey); ctx.lineTo(ex + r * 0.09, ey); ctx.stroke(); }
        else { U.circle(ctx, ex, ey, r * 0.08); ctx.fill(); }
      }
      ctx.beginPath(); ctx.arc(x, y + r * 0.14, r * 0.16, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,110,150,.35)';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + s * r * 0.5, y + r * 0.12, r * 0.12, r * 0.07, 0, 0, TAU); ctx.fill(); }
    }
    if (p.ring) { ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.42, -0.3, 0, Math.PI); ctx.stroke(); }
    if (sel) {
      ctx.save(); ctx.strokeStyle = sel; ctx.lineWidth = 2; ctx.setLineDash([4, 8]); ctx.lineDashOffset = -t * 20;
      U.circle(ctx, x, y, r + ORB); ctx.stroke(); ctx.restore();
    }
  }
  function drawStar(ctx, x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffe066'; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.7)'; U.circle(ctx, -r * 0.15, -r * 0.2, r * 0.18); ctx.fill();
    ctx.restore();
  }
  function drawRock(ctx, x, y, a) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a.rot);
    const gr = ctx.createRadialGradient(-a.r * 0.3, -a.r * 0.3, 1, 0, 0, a.r * 1.1);
    gr.addColorStop(0, '#c8c0d8'); gr.addColorStop(1, '#5a5070');
    ctx.fillStyle = gr; ctx.beginPath();
    for (let k = 0; k < 9; k++) { const an = k * TAU / 9, rr = a.r * (0.8 + 0.2 * Math.sin(k * 2.3 + a.seed)); ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.2)'; U.circle(ctx, a.r * 0.25, a.r * 0.15, a.r * 0.25); ctx.fill(); U.circle(ctx, -a.r * 0.3, -a.r * 0.25, a.r * 0.15); ctx.fill();
    ctx.restore();
  }
  function drawAstro(ctx, x, y, ang, face, t, o) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(1.2, 1.2);
    if (o.blink && Math.floor(t * 12) % 2) ctx.globalAlpha = 0.35;
    if (o.fly) {   // להבה מהתרמיל
      const fl = 10 + Math.sin(t * 40) * 4;
      const fg = ctx.createLinearGradient(0, 10, 0, 14 + fl);
      fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.4, '#ffd84d'); fg.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-5, 10); ctx.quadraticCurveTo(0, 16 + fl * 1.6, 5, 10); ctx.fill();
    }
    ctx.fillStyle = '#ff8a3a'; U.rr(ctx, -8 - face * 3, -6, 16, 18, 5); ctx.fill();   // תרמיל
    ctx.fillStyle = '#f2f4ff'; U.rr(ctx, -9, -4, 18, 18, 7); ctx.fill();   // גוף
    ctx.fillStyle = '#ff8a3a'; ctx.fillRect(-9, 4, 18, 3);
    ctx.fillStyle = '#d8dcf0';
    U.rr(ctx, -9, 12, 7, 6, 3); ctx.fill(); U.rr(ctx, 2, 12, 7, 6, 3); ctx.fill();
    // קסדה
    ctx.fillStyle = '#f2f4ff'; U.circle(ctx, 0, -12, 12); ctx.fill();
    const vg = ctx.createLinearGradient(0, -20, 0, -4);
    vg.addColorStop(0, '#5ad3ff'); vg.addColorStop(1, '#2a4ab0');
    ctx.fillStyle = vg; ctx.beginPath(); ctx.ellipse(face * 2, -12, 8.5, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd9b8'; U.circle(ctx, face * 2.5, -11, 5); ctx.fill();
    ctx.fillStyle = '#2a1840'; U.circle(ctx, face * 2.5 - 2, -12, 1.2); ctx.fill(); U.circle(ctx, face * 2.5 + 2, -12, 1.2); ctx.fill();
    ctx.strokeStyle = '#2a1840'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(face * 2.5, -10, 2, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(face * 2 - 4, -16, 2.5, 1.6, -0.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ff6fa3'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, -29); ctx.stroke();
    ctx.fillStyle = '#ff6fa3'; U.circle(ctx, 0, -30, 2.2); ctx.fill();
    ctx.restore();
  }

  GK.register('orbit-hop', {
    w: W, h: H, bg: '#0c0a2e', accent: '#ffd84d',
    diffs: true, diffDefault: 1,
    touch: null,
    text: {
      he: { title: 'קופץ הכוכבים', help: ['נובי האסטרונאוט מקיף כוכב לכת', 'רווח, חץ למעלה או לחיצה — קפיצה ישר קדימה, במשיק למסלול', 'נחת על כוכב הלכת הבא כדי לעלות. כוכבי הלכת זזים מהר יותר ככל שעולים', 'אסוף כוכבים זהובים והתחמק מאסטרואידים', 'כשהאוויר בקסדה נגמר — נובי קופץ לבד. כוכב לכת זהב מחזיר חיים'], helpTouch: ['נובי האסטרונאוט מקיף כוכב לכת', 'גע במסך — קפיצה ישר קדימה, במשיק למסלול', 'נחת על כוכב הלכת הבא כדי לעלות. כוכבי הלכת זזים מהר יותר ככל שעולים', 'אסוף כוכבים זהובים והתחמק מאסטרואידים', 'כשהאוויר בקסדה נגמר — נובי קופץ לבד'], planets: 'כוכבי לכת', skip: 'דילוג!', life: '+1 חיים', goldP: 'כוכב לכת זהב! +50', bonk: 'בונק!', lost: 'אבד בחלל!', star: '+5', airOut: 'נגמר האוויר — קופצים!' },
      en: { title: 'Star Hopper', help: ['Novi the astronaut is circling a planet', 'Space, Up arrow or click — jump straight ahead along the orbit', 'Land on the next planet to climb. Planets move faster the higher you go', 'Collect golden stars and dodge asteroids', 'When the helmet runs out of air, Novi jumps by itself. A gold planet gives a life back'], helpTouch: ['Novi the astronaut is circling a planet', 'Tap the screen — jump straight ahead along the orbit', 'Land on the next planet to climb. Planets move faster the higher you go', 'Collect golden stars and dodge asteroids', 'When the helmet runs out of air, Novi jumps by itself'], planets: 'Planets', skip: 'Skip!', life: '+1 life', goldP: 'Gold planet! +50', bonk: 'Bonk!', lost: 'Lost in space!', star: '+5', airOut: 'Out of air — jump!' },
      ar: { title: 'قافز الكواكب', help: ['رائد الفضاء نوفي يدور حول كوكب', 'المسافة أو السهم للأعلى أو النقر — قفزة للأمام على خط المدار', 'اهبط على الكوكب التالي لتصعد. الكواكب تتحرك أسرع كلما صعدت', 'اجمع النجوم الذهبية وتفادَ الكويكبات', 'عندما ينفد الهواء من الخوذة يقفز نوفي وحده. الكوكب الذهبي يعيد حياة'], helpTouch: ['رائد الفضاء نوفي يدور حول كوكب', 'المس الشاشة — قفزة للأمام على خط المدار', 'اهبط على الكوكب التالي لتصعد. الكواكب تتحرك أسرع كلما صعدت', 'اجمع النجوم الذهبية وتفادَ الكويكبات', 'عندما ينفد الهواء من الخوذة يقفز نوفي وحده'], planets: 'كواكب', skip: 'تخطٍّ!', life: '+1 حياة', goldP: 'كوكب ذهبي! +50', bonk: 'بونك!', lost: 'ضاع في الفضاء!', star: '+5', airOut: 'نفد الهواء — قفزة!' },
      es: { title: 'Saltaplanetas', help: ['Novi el astronauta gira alrededor de un planeta', 'Espacio, flecha arriba o clic: salta recto siguiendo la órbita', 'Aterriza en el siguiente planeta para subir. Los planetas se mueven más rápido cuanto más subes', 'Recoge estrellas doradas y esquiva asteroides', 'Si se acaba el aire del casco, Novi salta solo. Un planeta dorado devuelve una vida'], helpTouch: ['Novi el astronauta gira alrededor de un planeta', 'Toca la pantalla: salta recto siguiendo la órbita', 'Aterriza en el siguiente planeta para subir. Los planetas se mueven más rápido cuanto más subes', 'Recoge estrellas doradas y esquiva asteroides', 'Si se acaba el aire del casco, Novi salta solo'], planets: 'Planetas', skip: '¡Salto doble!', life: '+1 vida', goldP: '¡Planeta dorado! +50', bonk: '¡Bonk!', lost: '¡Perdido en el espacio!', star: '+5', airOut: '¡Sin aire, a saltar!' },
      fr: { title: 'Saute-Planètes', help: ["Novi l'astronaute tourne autour d'une planète", "Espace, flèche haut ou clic : saute tout droit le long de l'orbite", 'Atterris sur la planète suivante pour monter. Plus tu montes, plus elles bougent vite', 'Ramasse les étoiles dorées et évite les astéroïdes', "Quand le casque n'a plus d'air, Novi saute tout seul. Une planète dorée rend une vie"], helpTouch: ["Novi l'astronaute tourne autour d'une planète", "Touche l'écran : saute tout droit le long de l'orbite", 'Atterris sur la planète suivante pour monter. Plus tu montes, plus elles bougent vite', 'Ramasse les étoiles dorées et évite les astéroïdes', "Quand le casque n'a plus d'air, Novi saute tout seul"], planets: 'Planètes', skip: 'Saut double !', life: '+1 vie', goldP: 'Planète dorée ! +50', bonk: 'Bonk !', lost: "Perdu dans l'espace !", star: '+5', airOut: "Plus d'air : on saute !" },
      pt: { title: 'Pula-Planetas', help: ['Novi, o astronauta, gira em volta de um planeta', 'Espaço, seta para cima ou clique: pula reto seguindo a órbita', 'Pouse no próximo planeta para subir. Quanto mais alto, mais rápido eles se movem', 'Pegue estrelas douradas e desvie de asteroides', 'Quando o ar do capacete acaba, Novi pula sozinho. Um planeta dourado devolve uma vida'], helpTouch: ['Novi, o astronauta, gira em volta de um planeta', 'Toque na tela: pula reto seguindo a órbita', 'Pouse no próximo planeta para subir. Quanto mais alto, mais rápido eles se movem', 'Pegue estrelas douradas e desvie de asteroides', 'Quando o ar do capacete acaba, Novi pula sozinho'], planets: 'Planetas', skip: 'Pulo duplo!', life: '+1 vida', goldP: 'Planeta dourado! +50', bonk: 'Bonk!', lost: 'Perdido no espaço!', star: '+5', airOut: 'Sem ar, pula!' },
      ru: { title: 'Прыгун по планетам', help: ['Космонавт Нови летает вокруг планеты', 'Пробел, стрелка вверх или клик — прыжок прямо по касательной', 'Приземляйся на следующую планету, чтобы подняться. Чем выше, тем быстрее движутся планеты', 'Собирай золотые звёзды и уворачивайся от астероидов', 'Когда в шлеме кончается воздух, Нови прыгает сам. Золотая планета возвращает жизнь'], helpTouch: ['Космонавт Нови летает вокруг планеты', 'Коснись экрана — прыжок прямо по касательной', 'Приземляйся на следующую планету, чтобы подняться. Чем выше, тем быстрее движутся планеты', 'Собирай золотые звёзды и уворачивайся от астероидов', 'Когда в шлеме кончается воздух, Нови прыгает сам'], planets: 'Планеты', skip: 'Через одну!', life: '+1 жизнь', goldP: 'Золотая планета! +50', bonk: 'Бонк!', lost: 'Потерялся в космосе!', star: '+5', airOut: 'Воздух кончился — прыжок!' },
      de: { title: 'Planetenhüpfer', help: ['Astronaut Novi kreist um einen Planeten', 'Leertaste, Pfeil hoch oder Klick: Sprung geradeaus entlang der Umlaufbahn', 'Lande auf dem nächsten Planeten, um aufzusteigen. Je höher, desto schneller bewegen sie sich', 'Sammle goldene Sterne und weiche Asteroiden aus', 'Wenn die Luft im Helm ausgeht, springt Novi von selbst. Ein Goldplanet gibt ein Leben zurück'], helpTouch: ['Astronaut Novi kreist um einen Planeten', 'Tippe auf den Bildschirm: Sprung geradeaus entlang der Umlaufbahn', 'Lande auf dem nächsten Planeten, um aufzusteigen. Je höher, desto schneller bewegen sie sich', 'Sammle goldene Sterne und weiche Asteroiden aus', 'Wenn die Luft im Helm ausgeht, springt Novi von selbst'], planets: 'Planeten', skip: 'Übersprungen!', life: '+1 Leben', goldP: 'Goldplanet! +50', bonk: 'Bonk!', lost: 'Im All verloren!', star: '+5', airOut: 'Keine Luft — Sprung!' },
    },

    init(g) {
      const S = g.s = {
        planets: [], stars: [], rocks: [], nextI: 0, T: 0, t: 0,
        top: 0, combo: 0, lives: 3, air: 1, jumps: 0, respawn: 0, inv: 0, over: 0, botWait: 0, starsGot: 0,
        camY: -440, bgStars: [], neb: [],
      };
      for (let i = 0; i < 140; i++) S.bgStars.push({ x: Math.random(), y: Math.random(), z: U.pick([0.05, 0.12, 0.25]), s: U.pick([1, 1.5, 2.5]), a: U.rnd(0.4, 1), sp: U.rnd(1, 3), ph: Math.random() * 7, c: U.pick(['#ffffff', '#ffe8a8', '#c8e0ff', '#ffc8f0']) });
      for (let i = 0; i < 5; i++) S.neb.push({ x: Math.random(), y: Math.random() * 1000, r: U.rnd(120, 220), c: U.pick(['rgba(255,110,200,.14)', 'rgba(90,160,255,.14)', 'rgba(120,255,200,.1)', 'rgba(180,120,255,.14)']) });
      while (S.planets.length < 7) addPlanet(g, S);
      S.a = { mode: 'orbit', pi: 0, ang: -Math.PI / 2, dir: 1, R: 52 + ORB, face: 1 };
    },

    idle(g) {   // בתפריט נובי מדלג לבד
      if (!g.demo) return;
      const S = g.s;
      S.t++;
      botPlay(g);
      advance(g);
    },

    step(g) {
      const S = g.s;
      S.t++;
      if (S.over > 0) { S.T++; if (--S.over === 0) g.end({ score: g.score, text: g.t('planets') + ': ' + S.top }); return; }
      if (g.hit('Space') || g.hit('ArrowUp') || g.hit('KeyW') || g.hit('Enter')) jump(g);
      advance(g);
      const b = g.getBest();
      g.hud([[g.t('score'), g.score], [g.t('best'), b === null ? '—' : Math.max(b, g.score)], [g.t('planets'), S.top], [g.t('lives'), S.lives > 0 ? '♥'.repeat(S.lives) : '—', '#ff7b95']]);
    },

    bot: botPlay,

    onPointer(g, type) { if (type === 'down') jump(g); },

    draw(g, ctx) {
      const S = g.s, t = S.t / 60, T = S.T, cam = S.camY;
      drawSpace(ctx, W, H, S, cam, t);
      ctx.save(); ctx.translate(0, -cam);
      const A = S.a;
      for (const p of S.planets) {
        if (p.y - cam < -120 || p.y - cam > H + 120) continue;
        const sel = A.mode === 'orbit' && p.i === A.pi ? 'rgba(255,255,255,.35)' : p.i === S.top + 1 ? 'rgba(255,216,77,.35)' : null;
        drawPlanet(ctx, p, px(p, T), p.y, t, sel);
      }
      for (const s of S.stars) { const [x, y] = starPos(S, s, T); drawStar(ctx, x, y, 11 + Math.sin(t * 5 + x) * 1.2, s.rot + t); }
      for (const a of S.rocks) { if (a.y - cam > -40 && a.y - cam < H + 40) drawRock(ctx, rockX(a, T), a.y, a); }
      if (A.mode === 'orbit') {
        const [x, y] = astroPos(S, T);
        drawAstro(ctx, x, y, A.ang + Math.PI / 2, A.dir, t, { blink: S.inv > 0 });
        if (S.air < 0.999) {   // מד אוויר
          ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 4; U.circle(ctx, x, y - 2, 24); ctx.stroke();
          ctx.strokeStyle = S.air > 0.5 ? '#5ad35a' : S.air > 0.25 ? '#ffd84d' : '#ff5a5a';
          ctx.beginPath(); ctx.arc(x, y - 2, 24, -Math.PI / 2, -Math.PI / 2 + TAU * S.air); ctx.stroke();
        }
      } else if (A.mode === 'fly') drawAstro(ctx, A.x, A.y, Math.atan2(A.vy, A.vx) + Math.PI / 2, A.face || 1, t, { fly: true, blink: S.inv > 0 });
      ctx.restore();
      if (!g.demo && S.top === 0 && A.mode === 'orbit' && S.jumps === 0) g.text(ctx, g.t('title'), W / 2, H - 40, { size: 22, color: 'rgba(255,255,255,.75)' });
    },

    cover(ctx, w, h, k) {
      const S = { bgStars: [], neb: [{ x: 0.3, y: 200, r: 240, c: 'rgba(255,110,200,.2)' }, { x: 0.8, y: 350, r: 200, c: 'rgba(90,160,255,.2)' }] };
      for (let i = 0; i < 160; i++) S.bgStars.push({ x: Math.random(), y: Math.random(), z: 0, s: U.pick([1, 1.5, 2.5]), a: U.rnd(0.4, 1), sp: 1, ph: Math.random() * 7, c: U.pick(['#ffffff', '#ffe8a8', '#c8e0ff']) });
      drawSpace(ctx, w, h, S, 0, 0);
      const mk = (x0, y, r, pal, o) => Object.assign({ i: 3, x0, y, r, amp: 0, spd: 0, ph: 0, pal: PAL[pal], spots: [[-0.3, 0.2, 0.2], [0.3, -0.35, 0.15], [0.2, 0.45, 0.12]], face: true }, o || {});
      drawPlanet(ctx, mk(0, 0, 70, 1), 230, 400, 0.5, 'rgba(255,255,255,.35)');
      drawPlanet(ctx, mk(0, 0, 50, 3, { ring: true }), 520, 230, 1.2, null);
      drawPlanet(ctx, mk(0, 0, 40, 4, { gold: true, pal: ['#fff8c0', '#ffd84d', '#c08a1a'] }), 820, 110, 2, null);
      drawPlanet(ctx, mk(0, 0, 30, 2, { face: false }), 760, 440, 0, null);
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.setLineDash([6, 10]);
      ctx.beginPath(); ctx.moveTo(290, 320); ctx.quadraticCurveTo(380, 250, 455, 255); ctx.stroke(); ctx.restore();
      drawStar(ctx, 380, 275, 15, 0.2); drawStar(ctx, 680, 170, 13, 0.6); drawStar(ctx, 600, 330, 11, 0.1);
      drawRock(ctx, 120, 150, { r: 22, rot: 0.4, seed: 2 }); drawRock(ctx, 640, 470, { r: 16, rot: 1, seed: 5 });
      ctx.save(); ctx.translate(410, 262); ctx.scale(2.2, 2.2); drawAstro(ctx, 0, 0, 1.0, 1, 0.3, { fly: true }); ctx.restore();
    },
  });

  // ---------- צעד בעולם ----------
  function advance(g) {
    const S = g.s;
    S.T++;
    const T = S.T, D = DIFF[g.diff] || DIFF[1];
    if (S.respawn > 0) S.respawn--;
    if (S.inv > 0) S.inv--;
    for (const a of S.rocks) a.rot += a.vr;
    let A = S.a;
    if (A.mode === 'orbit') {
      const p = planetBy(S, A.pi);
      A.R += (p.r + ORB - A.R) * 0.12;
      A.ang += A.dir * ORBIT_V / A.R;
      if (!g.demo && S.respawn <= 0) {
        S.air -= 1 / (60 * D.air);
        if (S.air <= 0) { S.air = 0; g.float(px(p, T), p.y - p.r - 40, g.t('airOut'), { color: '#ffb36b', size: 18 }); jump(g); }
      }
    } else if (A.mode === 'fly') {
      A.camY = S.camY;
      const res = flyStep(S, A, T, D.cap);
      if (res >= 0) land(g, planetBy(S, res));
      else if (res === -2) { if (S.inv > 0) { /* ממשיכים לעוף */ } else loseLife(g, 'rock'); }
      else if (res === -3) loseLife(g, 'lost');
    }
    A = S.a;
    // פגיעה באסטרואיד גם כשמקיפים
    if (A.mode === 'orbit' && S.inv <= 0 && !S.over) {
      const [x, y] = astroPos(S, T);
      for (const a of S.rocks) if (Math.hypot(rockX(a, T) - x, a.y - y) < a.r + 10) { loseLife(g, 'rock'); break; }
    }
    // כוכבים
    if (S.a.mode === 'orbit' || S.a.mode === 'fly') {
      const [x, y] = astroPos(S, T);
      for (const s of S.stars) {
        const [sx, sy] = starPos(S, s, T);
        if (Math.hypot(sx - x, sy - y) < 24) {
          s.got = true; g.score += 5; S.starsGot++;
          g.float(sx, sy - 10, g.t('star'), { color: '#ffd84d', size: 20 });
          g.burst(sx, sy, { n: 10, color: ['#ffd84d', '#ffffff'], speed: 2.4, life: 22, gravity: 0 });
          g.sfx('coin', { p: 1 + (S.starsGot % 5) * 0.05 });
        }
      }
      compact(S.stars, s => !s.got);
    }
    // מצלמה
    const cur = planetBy(S, S.top) || S.planets[0];
    let target = cur.y - 430;
    if (S.a.mode === 'fly') target = Math.min(target, S.a.y - 330);
    if (S.a.mode === 'orbit') { const p = planetBy(S, S.a.pi); target = Math.min(target, p.y - 430); }
    S.camY += (target - S.camY) * 0.07;
    // ניקוי מתחת למסך
    const bottom = S.camY + H + 260;
    compact(S.planets, p => p.y < bottom || p.i === S.top || (S.a.pi === p.i));
    compact(S.stars, s => (s.pi == null ? s.y : (planetBy(S, s.pi) || { y: 1e9 }).y) < bottom);
    compact(S.rocks, a => a.y < bottom);
    while (S.planets[S.planets.length - 1].i < S.top + 5) addPlanet(g, S);
  }
})();
