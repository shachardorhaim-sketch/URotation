// ============================================================
//  רמזור משוגע — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מבט מלמעלה על צמתים. לוחצים על צומת כדי להחליף את הרמזור ונותנים למכוניות,
//  לאוטובוסים ולאמבולנס לעבור בלי להתנגש. נהגים שמחכים יותר מדי מאבדים סבלנות
//  ונוסעים באדום! 9 שלבים, ובכל שלב יותר צמתים ויותר תנועה.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const HALF = 26, LANE = 12;                     // חצי רוחב כביש, מרחק נתיב מהאמצע
  const HEARTS = 3;
  const AMBER = 40, CLEAR = 26;                   // פריימים של צהוב, ואז כולם באדום עד שהצומת מתפנה
  const LEVELS = [
    { h: [300], v: [400], goal: 14, every: 105, bus: 0, amb: 0 },
    { h: [300], v: [400], goal: 20, every: 80, bus: 0.15, amb: 0 },
    { h: [300], v: [260, 540], goal: 24, every: 82, bus: 0.15, amb: 0 },
    { h: [200, 420], v: [400], goal: 26, every: 76, bus: 0.15, amb: 0.06 },
    { h: [300], v: [180, 400, 620], goal: 30, every: 70, bus: 0.18, amb: 0.06 },
    { h: [200, 420], v: [270, 530], goal: 32, every: 72, bus: 0.18, amb: 0.07 },
    { h: [200, 420], v: [270, 530], goal: 38, every: 58, bus: 0.25, amb: 0.08 },
    { h: [160, 300, 440], v: [400], goal: 36, every: 60, bus: 0.2, amb: 0.08 },
    { h: [190, 420], v: [190, 400, 610], goal: 44, every: 54, bus: 0.22, amb: 0.09 },
  ];
  const DIRS = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };
  const CAR_COLS = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff924c', '#f15bb5', '#00bbf9'];
  const TYPES = {
    car: { len: 34, wid: 18, v: [1.7, 2.2], pat: [7.5, 11], val: 1 },
    bus: { len: 62, wid: 21, v: [1.25, 1.4], pat: [11, 13], val: 2 },
    amb: { len: 42, wid: 19, v: [2.5, 2.7], pat: [3.5, 4.5], val: 3 },
  };
  const axisOf = d => (d === 'E' || d === 'W' ? 'H' : 'V');

  // ---------- שלב ----------
  function buildLevel(n) {
    const L = LEVELS[Math.min(LEVELS.length, n) - 1];
    const J = [];
    L.h.forEach(y => L.v.forEach(x => J.push({ x, y, green: Math.random() < 0.5 ? 'H' : 'V', amber: 0, next: null, since: 999, pulse: 0 })));
    J.sort((a, b) => a.y - b.y || a.x - b.x);
    J.forEach((j, i) => { j.i = i; });
    // נקודות כניסה: כל כביש, בשני הכיוונים
    const entries = [];
    for (const y of L.h) { entries.push({ d: 'E', x: -40, y: y + LANE }); entries.push({ d: 'W', x: W + 40, y: y - LANE }); }
    for (const x of L.v) { entries.push({ d: 'S', x: x - LANE, y: -40 }); entries.push({ d: 'N', x: x + LANE, y: H + 40 }); }
    return { L, J, entries };
  }

  function rectOf(c) {
    const hz = c.d === 'E' || c.d === 'W';
    const w = hz ? c.len : c.wid, h = hz ? c.wid : c.len;
    return { x: c.x - w / 2, y: c.y - h / 2, w, h };
  }
  const overlap = (a, b, m) => a.x < b.x + b.w - m && b.x < a.x + a.w - m && a.y < b.y + b.h - m && b.y < a.y + a.h - m;
  const sAlong = (c, x, y) => { const [dx, dy] = DIRS[c.d]; return x * dx + y * dy; };
  const front = c => sAlong(c, c.x, c.y) + c.len / 2;

  function spawn(g) {
    const S = g.s, L = S.lv.L;
    const opts = g.shuffle(S.lv.entries.slice());
    for (const e of opts) {
      const [dx, dy] = DIRS[e.d];
      const busy = S.cars.some(c => c.d === e.d && Math.abs((c.x - e.x) * dy) + Math.abs((c.y - e.y) * dx) < 2 && Math.abs((c.x - e.x) * dx + (c.y - e.y) * dy) < 90);
      if (busy) continue;
      const r = Math.random();
      const type = r < L.amb && !S.cars.some(c => c.type === 'amb') ? 'amb' : r < L.amb + L.bus ? 'bus' : 'car';
      const T = TYPES[type];
      S.cars.push({
        id: S.nextId++, type, d: e.d, x: e.x - dx * T.len / 2, y: e.y - dy * T.len / 2, len: T.len, wid: T.wid, v: g.rnd(T.v[0], T.v[1]) * 0.8, vmax: g.rnd(T.v[0], T.v[1]) * (1 + Math.min(0.25, (S.level - 1) * 0.03)),
        pat: g.rnd(T.pat[0], T.pat[1]) * 60, wait: 0, angry: false, crashed: false, crashT: 0, stopped: false, val: T.val,
        col: type === 'car' ? g.pick(CAR_COLS) : type === 'bus' ? '#ffb703' : '#ffffff', honk: 0, wob: Math.random() * 6,
      });
      if (type === 'amb') { g.msg(g.t('ambComing'), 1300, '#ff6b6b'); g.sfx('laser'); }
      return true;
    }
    return false;
  }

  // ---------- רמזורים ----------
  function signal(j, axis) {
    if (j.amber > CLEAR) return j.green === axis ? 'Y' : 'R';
    if (j.amber > 0) return 'R';
    return j.green === axis ? 'G' : 'R';
  }
  function toggle(g, j) {
    if (!j || j.amber > 0 || g.s.done) return;
    j.amber = AMBER + CLEAR; j.next = j.green === 'H' ? 'V' : 'H'; j.pulse = 1; j.since = 0;
    g.sfx('click'); g.tone({ f: 880, f2: 660, dur: 0.08, type: 'triangle', vol: 0.08 });
    g.s.switches++;
  }

  // ---------- תנועה ----------
  function stepCar(g, c) {
    const S = g.s;
    if (c.crashed) { c.crashT++; return; }
    const [dx, dy] = DIRS[c.d], axis = axisOf(c.d);
    const fs = front(c);
    let limit = c.vmax;
    // רכב לפניי באותו נתיב
    for (const o of S.cars) {
      if (o === c || o.d !== c.d) continue;
      if (Math.abs((o.x - c.x) * dy) + Math.abs((o.y - c.y) * dx) > 3) continue;
      const back = sAlong(o, o.x, o.y) - o.len / 2;
      const gap = back - fs;
      if (gap < -o.len) continue;
      if (gap >= -4 && gap < 140) limit = Math.min(limit, Math.max(0, (gap - 9) * 0.14));
    }
    // תאונה בדרך
    const probe = rectOf({ d: c.d, x: c.x + dx * (c.len / 2 + 22), y: c.y + dy * (c.len / 2 + 22), len: 44, wid: c.wid });
    for (const o of S.cars) if (o !== c && o.crashed && overlap(probe, rectOf(o), 0)) { const gap = Math.abs(sAlong(c, o.x, o.y) - fs) - (axisOf(o.d) === axis ? o.len : o.wid) / 2; limit = Math.min(limit, Math.max(0, (gap - 6) * 0.15)); }
    // רמזור הבא
    if (!c.angry) {
      for (const j of S.lv.J) {
        if (axis === 'H' ? Math.abs(j.y - c.y) > HALF : Math.abs(j.x - c.x) > HALF) continue;
        const stopS = sAlong(c, j.x, j.y) - HALF - 5;
        const dist = stopS - fs;
        if (dist < -2 || dist > 170) continue;
        const sg = signal(j, axis);
        if (sg === 'R' || (sg === 'Y' && dist > 16)) limit = Math.min(limit, Math.max(0, dist * 0.11));
      }
    }
    if (c.v < limit) c.v = Math.min(limit, c.v + (c.type === 'bus' ? 0.03 : 0.05));
    else c.v = Math.max(limit, c.v - 0.18);
    c.x += dx * c.v; c.y += dy * c.v;
    // סבלנות
    if (c.v < 0.2) {
      c.wait++;
      if (c.type === 'amb') c.stopped = true;
      if (!c.angry && c.wait > c.pat) {
        c.angry = true; c.honk = 50;
        g.float(c.x, c.y - 26, g.t('beep'), { color: '#ff6b6b', size: 22 });
        g.sfx('error');
        S.angryN++;
      } else if (c.wait > c.pat * 0.6 && c.wait % 70 === 0) { c.honk = 22; g.tone({ f: 420, dur: 0.1, type: 'square', vol: 0.04 }); }
    } else c.wait = Math.max(0, c.wait - 1);
    if (c.honk > 0) c.honk--;
  }

  function crash(g, a, b) {
    const S = g.s;
    for (const c of [a, b]) { c.crashed = true; c.v = 0; c.crashT = 0; }
    const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    S.hearts--; S.crashes++;
    g.burst(x, y, { n: 26, color: ['#ffd166', '#ff6b6b', '#ffffff'], speed: 5, life: 34, size: 5 });
    g.burst(x, y, { n: 16, color: ['#9aa0a6', '#cfd4da', '#6c757d'], speed: 1.4, life: 80, size: 14, gravity: -0.03 });
    g.float(x, y - 30, g.t('crash'), { color: '#ffd166', size: 30 });
    g.shake(12); g.flash('#ff3b3b', 0.25);
    g.sfx('hit'); g.sfx('break');
    if (S.hearts <= 0 && !S.done) {
      S.done = true;
      g.after(1.2, () => g.end({ result: 'lose', score: null, title: g.t('tooMany'), text: g.t('passedN', { n: S.passed, m: S.lv.L.goal }) }));
    }
  }

  // ---------- בוט: מחליף רמזור לפי העומס בכל ציר ----------
  function pressure(S, j, axis) {
    let p = 0, inBox = false, amb = false;
    for (const c of S.cars) {
      if (c.crashed) continue;
      const ax = axisOf(c.d);
      const near = Math.abs(c.x - j.x) < HALF + 22 && Math.abs(c.y - j.y) < HALF + 22;
      if (near && ax === axis) inBox = true;
      if (ax !== axis) continue;
      if (axis === 'H' ? Math.abs(c.y - j.y) > HALF : Math.abs(c.x - j.x) > HALF) continue;
      const dist = sAlong(c, j.x, j.y) - HALF - front(c);
      if (dist < -2 || dist > 180) continue;
      p += 1 + c.wait / 120 + (c.type === 'bus' ? 0.5 : 0);
      if (c.type === 'amb') { amb = true; p += 6; }
      if (c.angry) p += 3;
    }
    return { p, inBox, amb };
  }

  // ---------- ציור ----------
  function drawTown(c, k, lv, w, h, seed) {
    c.fillStyle = '#7cc957'; c.fillRect(0, 0, w, h);
    const rnd = k.seeded(seed);
    // כתמי דשא
    for (let i = 0; i < 50; i++) { c.fillStyle = rnd() < 0.5 ? '#86d061' : '#72bd4f'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 30, 10 + rnd() * 18, rnd() * 3, 0, 7); c.fill(); }
    // בתים ועצים ברחובות שבין הכבישים
    const xs = [0, ...lv.v.map(x => x), w], ys = [0, ...lv.h.map(y => y), h];
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      const x0 = xs[i] + (i ? HALF + 14 : 10), x1 = xs[i + 1] - (i + 1 < xs.length - 1 ? HALF + 14 : 10);
      const y0 = ys[j] + (j ? HALF + 14 : 10), y1 = ys[j + 1] - (j + 1 < ys.length - 1 ? HALF + 14 : 10);
      if (x1 - x0 < 40 || y1 - y0 < 40) continue;
      // מדרכה
      c.fillStyle = '#d8d2c4'; k.rr(c, x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16, 10); c.fill();
      c.fillStyle = '#7cc957'; k.rr(c, x0, y0, x1 - x0, y1 - y0, 8); c.fill();
      const nx = Math.max(1, Math.floor((x1 - x0) / 80)), ny = Math.max(1, Math.floor((y1 - y0) / 80));
      const cw = (x1 - x0) / nx, ch = (y1 - y0) / ny;
      for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
        const r = rnd(), cx = x0 + a * cw + cw / 2, cy = y0 + b * ch + ch / 2;
        const sz = Math.min(cw, ch);
        if (r < 0.55 && sz > 56) house(c, k, cx - sz * 0.32, cy - sz * 0.25, sz * 0.62, rnd);
        else if (r < 0.88) tree(c, cx + (rnd() - 0.5) * cw * 0.3, cy + (rnd() - 0.5) * ch * 0.3, Math.min(sz * 0.3, 14 + rnd() * 10));
      }
    }
  }
  function house(c, k, x, y, s, rnd) {
    c.fillStyle = 'rgba(0,0,0,.18)'; k.rr(c, x + 4, y + 6, s, s * 0.85, 6); c.fill();
    c.fillStyle = ['#fefae0', '#ffe5ec', '#e0fbfc', '#fff1c1'][Math.floor(rnd() * 4)]; k.rr(c, x, y, s, s * 0.85, 6); c.fill();
    const roof = ['#e63946', '#457b9d', '#e76f51', '#6a994e'][Math.floor(rnd() * 4)];
    c.fillStyle = roof; c.beginPath(); c.moveTo(x - 3, y + s * 0.42); c.lineTo(x + s / 2, y - 4); c.lineTo(x + s + 3, y + s * 0.42); c.closePath(); c.fill();
    c.fillStyle = k.shade(roof, -0.25); c.beginPath(); c.moveTo(x + s / 2, y - 4); c.lineTo(x + s + 3, y + s * 0.42); c.lineTo(x + s / 2, y + s * 0.42); c.closePath(); c.fill();
    c.fillStyle = '#8ecae6'; c.fillRect(x + s * 0.15, y + s * 0.52, s * 0.22, s * 0.18); c.fillRect(x + s * 0.63, y + s * 0.52, s * 0.22, s * 0.18);
  }
  function tree(c, x, y, r) {
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(x + 4, y + 5, r, 0, 7); c.fill();
    c.fillStyle = '#2d6a4f'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = '#40916c'; c.beginPath(); c.arc(x - r * 0.25, y - r * 0.25, r * 0.65, 0, 7); c.fill();
  }

  function drawRoads(c, lv, w, h) {
    c.fillStyle = '#3d4451';
    for (const y of lv.h) c.fillRect(0, y - HALF, w, HALF * 2);
    for (const x of lv.v) c.fillRect(x - HALF, 0, HALF * 2, h);
    c.fillStyle = '#596173';
    for (const y of lv.h) { c.fillRect(0, y - HALF - 3, w, 3); c.fillRect(0, y + HALF, w, 3); }
    for (const x of lv.v) { c.fillRect(x - HALF - 3, 0, 3, h); c.fillRect(x + HALF, 0, 3, h); }
    // קווים מקווקווים
    c.strokeStyle = '#f8f9fa'; c.lineWidth = 2; c.setLineDash([14, 12]);
    for (const y of lv.h) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    for (const x of lv.v) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    c.setLineDash([]);
    // צמתים: ריבוע נקי, מעברי חצייה וקווי עצירה
    for (const y of lv.h) for (const x of lv.v) {
      c.fillStyle = '#3d4451'; c.fillRect(x - HALF, y - HALF, HALF * 2, HALF * 2);
      c.fillStyle = 'rgba(255,255,255,.85)';
      for (let i = -HALF + 4; i < HALF - 2; i += 9) {
        c.fillRect(x - HALF - 16, y + i, 12, 5); c.fillRect(x + HALF + 4, y + i, 12, 5);
        c.fillRect(x + i, y - HALF - 16, 5, 12); c.fillRect(x + i, y + HALF + 4, 5, 12);
      }
      c.fillStyle = '#ffffff';
      c.fillRect(x - HALF - 20, y, 3, HALF); c.fillRect(x + HALF + 17, y - HALF, 3, HALF);
      c.fillRect(x - HALF, y - HALF - 20, HALF, 3); c.fillRect(x, y + HALF + 17, HALF, 3);
    }
  }

  function lamp(c, x, y, col) {
    c.fillStyle = '#1d1f24'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill();
    c.fillStyle = col === 'G' ? '#4cd964' : col === 'Y' ? '#ffd60a' : '#ff3b30';
    c.shadowColor = c.fillStyle; c.shadowBlur = 10;
    c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill();
    c.shadowBlur = 0;
  }
  function drawLights(g, c, j, sel, t) {
    const H_ = signal(j, 'H'), V_ = signal(j, 'V');
    lamp(c, j.x - HALF - 26, j.y + HALF + 10, H_);   // לנוסעים מזרחה
    lamp(c, j.x + HALF + 26, j.y - HALF - 10, H_);   // מערבה
    lamp(c, j.x - HALF - 10, j.y - HALF - 26, V_);   // דרומה
    lamp(c, j.x + HALF + 10, j.y + HALF + 26, V_);   // צפונה
    // כפתור הצומת
    const r = 15 + j.pulse * 6;
    c.fillStyle = sel ? 'rgba(255,255,255,.95)' : 'rgba(20,24,33,.75)';
    c.beginPath(); c.arc(j.x, j.y, r, 0, 7); c.fill();
    c.strokeStyle = j.amber ? '#ffd60a' : '#4cd964'; c.lineWidth = 3; c.stroke();
    c.strokeStyle = sel ? '#1d1f24' : '#fff'; c.lineWidth = 3; c.lineCap = 'round';
    const a = j.amber ? (1 - j.amber / (AMBER + CLEAR)) * Math.PI / 2 : 0;
    const base = (j.amber ? j.green === 'H' : j.green === 'V') ? Math.PI / 2 : 0;
    const ang = base + (j.amber ? (j.green === 'H' ? a : -a) : 0);
    c.save(); c.translate(j.x, j.y); c.rotate(ang);
    c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.moveTo(4, -4); c.lineTo(8, 0); c.lineTo(4, 4); c.moveTo(-4, -4); c.lineTo(-8, 0); c.lineTo(-4, 4); c.stroke();
    c.restore();
    if (sel) { c.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.4 * Math.sin(t * 6)) + ')'; c.lineWidth = 3; c.setLineDash([6, 6]); c.beginPath(); c.arc(j.x, j.y, HALF + 30, 0, 7); c.stroke(); c.setLineDash([]); }
    g.text(c, String(j.i + 1), j.x + HALF + 12, j.y + HALF + 12, { size: 13, color: 'rgba(255,255,255,.8)' });
  }

  function drawVehicle(c, k, v, t) {
    c.save(); c.translate(v.x, v.y);
    const rot = { E: 0, S: Math.PI / 2, W: Math.PI, N: -Math.PI / 2 }[v.d];
    c.rotate(rot);
    if (v.crashed) c.rotate(Math.sin(v.id) * 0.4);
    const L = v.len, Wd = v.wid;
    c.fillStyle = 'rgba(0,0,0,.25)'; k.rr(c, -L / 2 + 2, -Wd / 2 + 3, L, Wd, 6); c.fill();
    let body = v.col;
    if (v.angry && !v.crashed) body = k.shade(v.col, -0.1);
    c.fillStyle = v.crashed ? k.shade(body, -0.35) : body; k.rr(c, -L / 2, -Wd / 2, L, Wd, v.type === 'bus' ? 5 : 7); c.fill();
    if (v.type === 'bus') {
      c.fillStyle = '#ffe08a'; k.rr(c, -L / 2 + 4, -Wd / 2 + 3, L - 10, Wd - 6, 3); c.fill();
      c.fillStyle = '#5fa8d3'; for (let i = 0; i < 5; i++) c.fillRect(-L / 2 + 7 + i * 10, -Wd / 2 + 1, 7, 3), c.fillRect(-L / 2 + 7 + i * 10, Wd / 2 - 4, 7, 3);
      c.fillStyle = '#5fa8d3'; c.fillRect(L / 2 - 7, -Wd / 2 + 3, 5, Wd - 6);
    } else {
      c.fillStyle = 'rgba(30,40,60,.85)'; k.rr(c, L * 0.08, -Wd / 2 + 3, L * 0.2, Wd - 6, 3); c.fill();
      c.fillStyle = 'rgba(30,40,60,.6)'; k.rr(c, -L * 0.38, -Wd / 2 + 3, L * 0.14, Wd - 6, 3); c.fill();
      c.fillStyle = k.shade(body, 0.2); k.rr(c, -L * 0.22, -Wd / 2 + 3, L * 0.3, Wd - 6, 4); c.fill();
      if (v.type === 'amb') {
        c.fillStyle = '#e63946'; c.fillRect(-L * 0.18, -2, L * 0.24, 4); c.fillRect(-L * 0.08, -6, 4, 12);
        const on = Math.floor(t * 8) % 2;
        c.fillStyle = on ? '#ff3b30' : '#4ea8de'; c.beginPath(); c.arc(-L * 0.02, -Wd / 2 + 3, 3.5, 0, 7); c.fill();
        c.fillStyle = on ? '#4ea8de' : '#ff3b30'; c.beginPath(); c.arc(-L * 0.02, Wd / 2 - 3, 3.5, 0, 7); c.fill();
        c.globalAlpha = 0.25; c.fillStyle = on ? '#ff3b30' : '#4ea8de'; c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill(); c.globalAlpha = 1;
      }
    }
    // פנסים
    c.fillStyle = '#fff3b0'; c.fillRect(L / 2 - 3, -Wd / 2 + 2, 3, 4); c.fillRect(L / 2 - 3, Wd / 2 - 6, 3, 4);
    c.fillStyle = v.v < 0.3 && !v.crashed ? '#ff3b30' : '#a4161a'; c.fillRect(-L / 2, -Wd / 2 + 2, 2, 4); c.fillRect(-L / 2, Wd / 2 - 6, 2, 4);
    c.restore();
    // פרצוף הנהג כשמחכים
    if (!v.crashed && (v.wait > v.pat * 0.35 || v.angry)) {
      const m = Math.min(1, v.wait / v.pat), fx = v.x, fy = v.y - (v.d === 'E' || v.d === 'W' ? 22 : 0) - (v.d === 'N' || v.d === 'S' ? 0 : 0);
      const ox = v.d === 'N' || v.d === 'S' ? 22 : 0;
      const bx = fx + ox, by = fy + (ox ? 0 : 0);
      const jig = v.honk > 0 ? Math.sin(t * 60) * 1.5 : 0;
      c.fillStyle = v.angry ? '#ff5d5d' : m > 0.7 ? '#ffb347' : '#ffe066';
      c.beginPath(); c.arc(bx + jig, by, 9, 0, 7); c.fill();
      c.strokeStyle = '#222'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(bx - 6 + jig, by - 5 + (m > 0.6 ? 0 : 2)); c.lineTo(bx - 2 + jig, by - 3); c.moveTo(bx + 6 + jig, by - 5 + (m > 0.6 ? 0 : 2)); c.lineTo(bx + 2 + jig, by - 3); c.stroke();
      c.fillStyle = '#222'; c.beginPath(); c.arc(bx - 3 + jig, by - 1, 1.4, 0, 7); c.arc(bx + 3 + jig, by - 1, 1.4, 0, 7); c.fill();
      c.beginPath(); if (m > 0.6) c.arc(bx + jig, by + 6, 3.5, Math.PI + 0.3, -0.3); else { c.moveTo(bx - 3 + jig, by + 4); c.lineTo(bx + 3 + jig, by + 4); } c.stroke();
      if (!v.angry) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(bx - 10, by + 11, 20, 3); c.fillStyle = m > 0.7 ? '#ff6b6b' : '#ffd166'; c.fillRect(bx - 10, by + 11, 20 * m, 3); }
      if (v.honk > 0) k.text(c, '!', bx + 13, by - 8, { size: 16, color: '#fff', stroke: '#e63946', strokeW: 4 });
    }
    if (v.crashed) {
      c.fillStyle = 'rgba(200,200,210,' + Math.max(0, 0.5 - v.crashT / 300) + ')';
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(v.x + Math.sin(t * 2 + i * 2) * 8, v.y - 10 - ((t * 20 + i * 12) % 36), 7 + i * 2, 0, 7); c.fill(); }
    }
  }

  function hearts(c, x, y, n, k) {
    for (let i = 0; i < HEARTS; i++) {
      const hx = x + i * 30;
      c.fillStyle = i < n ? '#ff4d6d' : 'rgba(255,255,255,.25)';
      c.beginPath(); c.moveTo(hx, y + 8); c.bezierCurveTo(hx - 14, y - 2, hx - 7, y - 12, hx, y - 4); c.bezierCurveTo(hx + 7, y - 12, hx + 14, y - 2, hx, y + 8); c.fill();
    }
    void k;
  }

  const TEXT = {
    he: { title: 'רמזור משוגע', help: ['לחץ על צומת כדי להחליף את הרמזור (↔ או ↕ ירוק)', 'מקשים: 1–6 לצומת לפי מספר, או חצים לבחירה ורווח להחלפה', 'תן לרכבים לעבור בלי תאונות. 3 תאונות — והשלב נכשל', 'נהג שמחכה יותר מדי מתעצבן — ונוסע באדום!', 'אמבולנס 🚑 לא אוהב לחכות: תן לו ירוק ותקבל בונוס'], helpTouch: ['גע בצומת כדי להחליף את הרמזור (↔ או ↕ ירוק)', 'תן לרכבים לעבור בלי תאונות. 3 תאונות — והשלב נכשל', 'נהג שמחכה יותר מדי מתעצבן — ונוסע באדום!', 'אמבולנס 🚑 לא אוהב לחכות: תן לו ירוק ותקבל בונוס'], passed: 'עברו', crash: 'בום! תאונה!', beep: 'טוּט טוּט!', tooMany: 'יותר מדי תאונות', passedN: 'עברו {n} מתוך {m}', ambComing: '🚑 אמבולנס בדרך!', ambBonus: 'בונוס אמבולנס!', goal: 'העבר {n} רכבים', jn: 'צמתים: {n}', doneText: 'עברו {n} רכבים · תאונות: {c} · נהגים עצבניים: {a}' },
    en: { title: 'Crazy Crossroads', help: ['Click a junction to switch its light (↔ or ↕ green)', 'Keys: 1–6 pick a junction by number, or arrows to select and Space to switch', 'Let the vehicles pass without crashing. 3 crashes and the level fails', 'A driver who waits too long gets angry — and runs the red light!', 'The ambulance 🚑 hates waiting: give it green for a bonus'], helpTouch: ['Tap a junction to switch its light (↔ or ↕ green)', 'Let the vehicles pass without crashing. 3 crashes and the level fails', 'A driver who waits too long gets angry — and runs the red light!', 'The ambulance 🚑 hates waiting: give it green for a bonus'], passed: 'Passed', crash: 'CRASH!', beep: 'BEEP BEEP!', tooMany: 'Too many crashes', passedN: '{n} of {m} passed', ambComing: '🚑 Ambulance coming!', ambBonus: 'Ambulance bonus!', goal: 'Let {n} vehicles through', jn: 'Junctions: {n}', doneText: '{n} vehicles passed · crashes: {c} · angry drivers: {a}' },
    ar: { title: 'الإشارة المجنونة', help: ['انقر على التقاطع لتبديل الإشارة (↔ أو ↕ أخضر)', 'المفاتيح: 1–6 لاختيار التقاطع برقمه، أو الأسهم للاختيار والمسافة للتبديل', 'دع المركبات تمر دون حوادث. 3 حوادث وتفشل المرحلة', 'السائق الذي ينتظر طويلاً يغضب — ويقطع الإشارة الحمراء!', 'سيارة الإسعاف 🚑 تكره الانتظار: أعطها الأخضر لتحصل على مكافأة'], helpTouch: ['المس التقاطع لتبديل الإشارة (↔ أو ↕ أخضر)', 'دع المركبات تمر دون حوادث. 3 حوادث وتفشل المرحلة', 'السائق الذي ينتظر طويلاً يغضب — ويقطع الإشارة الحمراء!', 'سيارة الإسعاف 🚑 تكره الانتظار: أعطها الأخضر لتحصل على مكافأة'], passed: 'مرّت', crash: 'حادث!', beep: 'بيب بيب!', tooMany: 'حوادث كثيرة جداً', passedN: 'مرّت {n} من {m}', ambComing: '🚑 الإسعاف قادم!', ambBonus: 'مكافأة الإسعاف!', goal: 'دع {n} مركبة تمر', jn: 'التقاطعات: {n}', doneText: 'مرّت {n} مركبة · حوادث: {c} · سائقون غاضبون: {a}' },
    es: { title: 'Cruce Loco', help: ['Haz clic en un cruce para cambiar el semáforo (↔ o ↕ en verde)', 'Teclas: 1–6 eligen el cruce por número, o flechas para elegir y Espacio para cambiar', 'Deja pasar los vehículos sin choques. Con 3 choques pierdes el nivel', 'Un conductor que espera demasiado se enoja… ¡y se pasa el rojo!', 'La ambulancia 🚑 odia esperar: dale verde y gana un bono'], helpTouch: ['Toca un cruce para cambiar el semáforo (↔ o ↕ en verde)', 'Deja pasar los vehículos sin choques. Con 3 choques pierdes el nivel', 'Un conductor que espera demasiado se enoja… ¡y se pasa el rojo!', 'La ambulancia 🚑 odia esperar: dale verde y gana un bono'], passed: 'Pasaron', crash: '¡CHOQUE!', beep: '¡PI PI!', tooMany: 'Demasiados choques', passedN: 'Pasaron {n} de {m}', ambComing: '¡🚑 Viene una ambulancia!', ambBonus: '¡Bono de ambulancia!', goal: 'Deja pasar {n} vehículos', jn: 'Cruces: {n}', doneText: 'Pasaron {n} vehículos · choques: {c} · conductores enojados: {a}' },
    fr: { title: 'Carrefour Fou', help: ['Clique sur un carrefour pour changer le feu (↔ ou ↕ au vert)', 'Touches : 1–6 choisissent un carrefour, ou flèches pour choisir et Espace pour changer', 'Laisse passer les véhicules sans accident. 3 accidents et le niveau est raté', 'Un conducteur qui attend trop s’énerve… et grille le feu rouge !', 'L’ambulance 🚑 déteste attendre : donne-lui le vert pour un bonus'], helpTouch: ['Touche un carrefour pour changer le feu (↔ ou ↕ au vert)', 'Laisse passer les véhicules sans accident. 3 accidents et le niveau est raté', 'Un conducteur qui attend trop s’énerve… et grille le feu rouge !', 'L’ambulance 🚑 déteste attendre : donne-lui le vert pour un bonus'], passed: 'Passés', crash: 'BOUM !', beep: 'TUT TUT !', tooMany: 'Trop d’accidents', passedN: '{n} sur {m} passés', ambComing: '🚑 Une ambulance arrive !', ambBonus: 'Bonus ambulance !', goal: 'Fais passer {n} véhicules', jn: 'Carrefours : {n}', doneText: '{n} véhicules passés · accidents : {c} · conducteurs énervés : {a}' },
    pt: { title: 'Cruzamento Maluco', help: ['Clique num cruzamento para trocar o semáforo (↔ ou ↕ verde)', 'Teclas: 1–6 escolhem o cruzamento, ou setas para escolher e Espaço para trocar', 'Deixe os veículos passarem sem batidas. 3 batidas e a fase falha', 'Motorista que espera demais fica bravo… e fura o vermelho!', 'A ambulância 🚑 odeia esperar: dê verde para ganhar bônus'], helpTouch: ['Toque num cruzamento para trocar o semáforo (↔ ou ↕ verde)', 'Deixe os veículos passarem sem batidas. 3 batidas e a fase falha', 'Motorista que espera demais fica bravo… e fura o vermelho!', 'A ambulância 🚑 odeia esperar: dê verde para ganhar bônus'], passed: 'Passaram', crash: 'BATIDA!', beep: 'BIBI!', tooMany: 'Batidas demais', passedN: 'Passaram {n} de {m}', ambComing: '🚑 Ambulância chegando!', ambBonus: 'Bônus da ambulância!', goal: 'Deixe {n} veículos passarem', jn: 'Cruzamentos: {n}', doneText: 'Passaram {n} veículos · batidas: {c} · motoristas bravos: {a}' },
    ru: { title: 'Безумный перекрёсток', help: ['Нажми на перекрёсток, чтобы переключить светофор (↔ или ↕ зелёный)', 'Клавиши: 1–6 — перекрёсток по номеру, или стрелки для выбора и Пробел для переключения', 'Пропусти машины без аварий. 3 аварии — и уровень провален', 'Водитель, который ждёт слишком долго, злится — и едет на красный!', 'Скорая 🚑 не любит ждать: дай ей зелёный и получи бонус'], helpTouch: ['Коснись перекрёстка, чтобы переключить светофор (↔ или ↕ зелёный)', 'Пропусти машины без аварий. 3 аварии — и уровень провален', 'Водитель, который ждёт слишком долго, злится — и едет на красный!', 'Скорая 🚑 не любит ждать: дай ей зелёный и получи бонус'], passed: 'Проехали', crash: 'АВАРИЯ!', beep: 'БИП-БИП!', tooMany: 'Слишком много аварий', passedN: 'Проехали {n} из {m}', ambComing: '🚑 Едет скорая!', ambBonus: 'Бонус за скорую!', goal: 'Пропусти {n} машин', jn: 'Перекрёстки: {n}', doneText: 'Проехали: {n} · аварий: {c} · злых водителей: {a}' },
    de: { title: 'Verrückte Kreuzung', help: ['Klick auf eine Kreuzung, um die Ampel umzuschalten (↔ oder ↕ grün)', 'Tasten: 1–6 wählen eine Kreuzung, oder Pfeile zum Wählen und Leertaste zum Umschalten', 'Lass die Fahrzeuge ohne Unfall durch. 3 Unfälle und das Level ist verloren', 'Wer zu lange wartet, wird wütend — und fährt bei Rot!', 'Der Krankenwagen 🚑 hasst Warten: Gib ihm Grün für einen Bonus'], helpTouch: ['Tippe auf eine Kreuzung, um die Ampel umzuschalten (↔ oder ↕ grün)', 'Lass die Fahrzeuge ohne Unfall durch. 3 Unfälle und das Level ist verloren', 'Wer zu lange wartet, wird wütend — und fährt bei Rot!', 'Der Krankenwagen 🚑 hasst Warten: Gib ihm Grün für einen Bonus'], passed: 'Durch', crash: 'RUMMS!', beep: 'TUT TUT!', tooMany: 'Zu viele Unfälle', passedN: '{n} von {m} durch', ambComing: '🚑 Krankenwagen kommt!', ambBonus: 'Krankenwagen-Bonus!', goal: 'Lass {n} Fahrzeuge durch', jn: 'Kreuzungen: {n}', doneText: '{n} Fahrzeuge durch · Unfälle: {c} · wütende Fahrer: {a}' },
  };

  GK.register('traffic-control', {
    w: W, h: H, bg: '#3d4451', accent: '#4cd964',
    levels: LEVELS.length,
    text: TEXT,

    init(g) {
      const n = g.demo ? 6 : g.level;
      const lv = buildLevel(n);
      const S = g.s = { lv, level: n, cars: [], nextId: 1, passed: 0, hearts: HEARTS, crashes: 0, angryN: 0, spawnT: 50, t: 0, sel: 0, done: false, switches: 0, seed: 100 + n * 7, botT: 0, frame: 0 };
      if (g.demo) { for (let i = 0; i < 400; i++) demoTick(g); }
    },

    idle(g) { if (g.demo && g.s && g.s.lv) demoTick(g); },

    step(g) {
      const S = g.s, L = S.lv.L;
      S.t += 1 / 60; S.frame++;
      if (S.frame === 2) g.msg(g.t('goal', { n: L.goal }), 1500, '#4cd964');
      // קלט
      for (const c of g.hits) {
        const m = /^(Digit|Numpad)([1-9])$/.exec(c);
        if (m) { const j = S.lv.J[+m[2] - 1]; if (j) { S.sel = j.i; toggle(g, j); } }
        else if (c === 'Space' || c === 'Enter') toggle(g, S.lv.J[S.sel]);
        else if (c.startsWith('Arrow') || /^Key[WASD]$/.test(c)) {
          const d = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[c];
          const cur = S.lv.J[S.sel];
          let best = null, bd = 1e9;
          for (const j of S.lv.J) { const dx = j.x - cur.x, dy = j.y - cur.y; if (dx * d[0] + dy * d[1] <= 0) continue; const dd = Math.abs(dx) + Math.abs(dy) * 1.2 + Math.abs(dx * d[1]) + Math.abs(dy * d[0]); if (dd < bd) { bd = dd; best = j; } }
          if (best) { S.sel = best.i; g.sfx('tick'); }
        }
      }
      tick(g);
      if (!g.touch) { const p = g.ptr, near = S.lv.J.some(j => Math.hypot(p.x - j.x, p.y - j.y) < HALF + 26); g.canvas.style.cursor = near ? 'pointer' : 'default'; }
      g.hud([[g.t('level'), S.level + '/' + LEVELS.length], [g.t('passed'), Math.min(S.passed, L.goal) + '/' + L.goal, S.passed >= L.goal ? '#4cd964' : null], [g.t('lives'), '❤'.repeat(Math.max(0, S.hearts)) || '—', '#ff4d6d']]);
    },

    onPointer(g, type, p) {
      if (type !== 'down') return;
      const S = g.s;
      let best = null, bd = HALF + 34;
      for (const j of S.lv.J) { const d = Math.hypot(p.x - j.x, p.y - j.y); if (d < bd) { bd = d; best = j; } }
      if (best) { S.sel = best.i; toggle(g, best); }
    },

    // בוט לבדיקות: מחליף רמזור כשהציר האדום עמוס יותר והצומת פנוי
    bot(g) {
      const S = g.s;
      if (!S || !S.lv || S.done) return;
      for (const j of S.lv.J) {
        if (j.amber || j.since < 80) continue;
        const red = j.green === 'H' ? 'V' : 'H';
        const a = pressure(S, j, j.green), b = pressure(S, j, red);
        if (a.inBox) continue;
        if ((b.amb && !a.amb) || (b.p > a.p + 1.2) || (a.p === 0 && b.p > 0)) { S.sel = j.i; g.hits.add('Digit' + (j.i + 1)); }
      }
    },

    draw(g, ctx) {
      const S = g.s, t = S.t;
      drawTown(ctx, g, S.lv.L, W, H, S.seed);
      drawRoads(ctx, S.lv.L, W, H);
      for (const c of S.cars) drawVehicle(ctx, g, c, t);
      for (const j of S.lv.J) drawLights(g, ctx, j, !g.demo && j.i === S.sel && S.lv.J.length > 1, t);
      if (!g.demo) {
        ctx.fillStyle = 'rgba(0,0,0,.35)'; g.rr(ctx, 8, 8, 112, 32, 14); ctx.fill();
        hearts(ctx, 34, 22, S.hearts, g);
      }
    },

    cover(ctx, w, h, k) {
      ctx.save();
      const Z = 1.5; ctx.scale(Z, Z); w /= Z; h /= Z;
      const L = { h: [h * 0.52], v: [w * 0.22, w * 0.78] };
      drawTown(ctx, k, L, w, h, 4);
      drawRoads(ctx, L, w, h);
      const J = [{ x: L.v[0], y: L.h[0], green: 'H', amber: 0, pulse: 0, i: 0 }, { x: L.v[1], y: L.h[0], green: 'V', amber: 0, pulse: 0, i: 1 }];
      const cars = [
        { d: 'E', x: L.v[0] + 70, y: L.h[0] + LANE, len: 34, wid: 18, col: '#ff595e', v: 2, wait: 0, pat: 1, id: 1, type: 'car' },
        { d: 'E', x: L.v[0] - 2, y: L.h[0] + LANE, len: 62, wid: 21, col: '#ffb703', v: 1, wait: 0, pat: 1, id: 2, type: 'bus' },
        { d: 'W', x: L.v[0] + 120, y: L.h[0] - LANE, len: 34, wid: 18, col: '#1982c4', v: 2, wait: 0, pat: 1, id: 3, type: 'car' },
        { d: 'S', x: L.v[0] - LANE, y: L.h[0] - 70, len: 34, wid: 18, col: '#8ac926', v: 0, wait: 70, pat: 100, id: 4, type: 'car' },
        { d: 'S', x: L.v[0] - LANE, y: L.h[0] - 112, len: 34, wid: 18, col: '#f15bb5', v: 0, wait: 99, pat: 100, id: 5, type: 'car', angry: true, honk: 10 },
        { d: 'N', x: L.v[1] + LANE, y: L.h[0] + 10, len: 42, wid: 19, col: '#ffffff', v: 2.6, wait: 0, pat: 1, id: 6, type: 'amb' },
        { d: 'W', x: L.v[1] + 74, y: L.h[0] - LANE, len: 34, wid: 18, col: '#6a4c93', v: 0, wait: 60, pat: 100, id: 7, type: 'car' },
        { d: 'N', x: L.v[1] + LANE, y: L.h[0] + 150, len: 34, wid: 18, col: '#ff924c', v: 2, wait: 0, pat: 1, id: 8, type: 'car' },
      ];
      for (const c of cars) drawVehicle(ctx, k, c, 0.1);
      for (const j of J) drawLights(k, ctx, j, false, 0);
      ctx.restore();
    },
  });

  function tick(g) {
    const S = g.s, L = S.lv.L;
    for (const j of S.lv.J) {
      j.since++; j.pulse *= 0.85;
      if (j.amber > 0 && --j.amber === 0) { j.green = j.next; j.next = null; }
    }
    if (!S.done && --S.spawnT <= 0) { spawn(g); S.spawnT = Math.max(32, L.every - S.passed * 0.6) * (0.75 + Math.random() * 0.5); }
    for (const c of S.cars) stepCar(g, c);
    // התנגשויות
    for (let i = 0; i < S.cars.length; i++) {
      const a = S.cars[i];
      for (let k = i + 1; k < S.cars.length; k++) {
        const b = S.cars[k];
        if (a.crashed && b.crashed) continue;
        if (axisOf(a.d) === axisOf(b.d) && !(a.crashed || b.crashed)) continue;
        if (overlap(rectOf(a), rectOf(b), 2)) {
          if (axisOf(a.d) === axisOf(b.d)) continue;
          crash(g, a, b);
        }
      }
    }
    // יציאה מהמסך וגרירת תאונות
    for (let i = S.cars.length - 1; i >= 0; i--) {
      const c = S.cars[i];
      if (c.crashed && c.crashT > 150) { g.burst(c.x, c.y, { n: 10, color: ['#cfd4da', '#ffffff'], speed: 2, life: 30, size: 8 }); S.cars.splice(i, 1); continue; }
      if (c.x < -90 || c.x > W + 90 || c.y < -90 || c.y > H + 90) {
        S.cars.splice(i, 1);
        if (S.done) continue;
        S.passed += 1;
        const ex = U(c.x, 10, W - 10), ey = U(c.y, 10, H - 10);
        if (c.type === 'amb' && !c.stopped) { S.passed += 2; g.float(ex, ey, g.t('ambBonus') + ' +3', { color: '#ff6b6b', size: 22 }); g.sfx('power'); }
        else g.float(ex, ey, '+' + (c.type === 'amb' ? 1 : 1), { color: '#ffffff', size: 18 });
        g.sfx('coin', { p: 0.9 + Math.random() * 0.3 });
        if (S.passed >= L.goal && !S.done) {
          S.done = true;
          const stars = S.hearts;
          g.after(0.8, () => g.completeLevel(stars, { text: g.t('doneText', { n: S.passed, c: S.crashes, a: S.angryN }) }));
        }
      }
    }
  }
  function U(v, a, b) { return v < a ? a : v > b ? b : v; }

  // תפריט: הבוט מנהל את התנועה מאחור
  function demoTick(g) {
    const S = g.s;
    S.t += 1 / 60;
    for (const j of S.lv.J) {
      if (j.amber || j.since < 80) continue;
      const red = j.green === 'H' ? 'V' : 'H';
      const a = pressure(S, j, j.green), b = pressure(S, j, red);
      if (!a.inBox && (b.p > a.p + 1.2 || (a.p === 0 && b.p > 0))) toggle(g, j);
    }
    S.done = false;
    S.hearts = HEARTS;
    tick(g);
    S.done = false;
  }
})();
