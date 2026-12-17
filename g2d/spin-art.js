// ============================================================
//  סחרחרת צבעים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  צעצוע יצירה: מטפטפים ומרססים צבע על דיסק שמסתובב, והצבע עף החוצה בספירלות.
//  משנים מהירות וכיוון, מוסיפים נצנצים ושומרים עד 6 יצירות אהובות.
//  מצב אתגר: מנסים ליצור ציור דומה לדוגמה בזמן מוגבל ומקבלים אחוז דמיון.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const CX = 290, CY = 302, R = 236, TEX = R * 2;
  const COLS = ['#ff3b5c', '#ff9f1c', '#ffe14d', '#3ddc84', '#29b6f6', '#5b5bf0', '#c86bfa', '#1b1b2f'];
  const SPEEDS = [0, 0.03, 0.07, 0.12, 0.19];
  const TOOLS = ['drip', 'spray', 'glitter'];
  const TOOL_ICON = { drip: '💧', spray: '💨', glitter: '✨' };
  const MAXFAV = 6, TH = 32;
  const STAGES = 3, TIME = 40;
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const hsl = h => 'hsl(' + Math.round(h) + ',90%,55%)';
  const inBox = (p, b) => b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------- פריסת הכפתורים ----------
  function layout(mode) {
    const L = { tools: [], sw: [], btn: {} };
    const chal = mode === 'chal';
    const ty = chal ? 196 : 18, th = chal ? 50 : 56;
    for (let i = 0; i < 3; i++) L.tools.push({ x: 566 + i * 76, y: ty, w: 68, h: th, i });
    const py = chal ? [272, 314, 356] : [112, 168, 224], pr = chal ? 18 : 24;
    for (let i = 0; i < 9; i++) L.sw.push({ x: 604 + (i % 3) * 72, y: py[Math.floor(i / 3)], r: pr, i });
    const sy = chal ? 392 : 262;
    L.btn.minus = { x: 566, y: sy, w: 56, h: 46 };
    L.btn.plus = { x: 734, y: sy, w: 56, h: 46 };
    L.speedY = sy + 23;
    if (chal) {
      L.btn.clear = { x: 566, y: 450, w: 224, h: 44 };
      L.btn.done = { x: 566, y: 502, w: 224, h: 52 };
      L.target = { x: 676, y: 92, r: 68 };
    } else {
      L.btn.dir = { x: 566, y: 326, w: 224, h: 46 };
      L.btn.clear = { x: 566, y: 386, w: 108, h: 50 };
      L.btn.save = { x: 682, y: 386, w: 108, h: 50 };
      L.btn.gallery = { x: 566, y: 450, w: 224, h: 50 };
      L.btn.done = { x: 566, y: 516, w: 224, h: 58 };
    }
    return L;
  }

  // ---------- מנוע הצבע ----------
  function clearTex(S) {
    const c = S.tx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, TEX, TEX);
    S.drops.length = 0; S.glit.length = 0;
  }
  function toLocal(S, x, y) {
    const dx = x - CX, dy = y - CY, a = -S.ang;
    return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) };
  }
  function curColor(S) {
    if (S.color === 8) { S.hue = (S.hue + 2.2) % 360; return hsl(S.hue); }
    return COLS[S.color];
  }
  function addDrop(S, lx, ly, o) {
    const r = Math.hypot(lx, ly);
    if (r > R - 3) return;
    S.drops.push({ r, th: Math.atan2(ly, lx), vr: o.vr || 0, vt: 0, amt: o.amt || 1, size: o.size || 7, col: o.col, age: 0 });
    if (S.drops.length > 900) S.drops.splice(0, S.drops.length - 900);
  }
  function pourAt(g, x, y) {
    const S = g.s;
    if (Math.hypot(x - CX, y - CY) > R - 2) return;
    S.pouring = true; S.px = x; S.py = y;
    const tool = TOOLS[S.tool];
    const L = toLocal(S, x, y);
    if (tool === 'drip') {
      addDrop(S, L.x, L.y, { col: curColor(S), size: 7 + Math.random() * 2, amt: 1 });
    } else if (tool === 'spray') {
      const col = curColor(S);
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2, d = Math.random() * 30;
        addDrop(S, L.x + Math.cos(a) * d, L.y + Math.sin(a) * d, { col, size: 1.2 + Math.random() * 2.2, amt: 0.35 + Math.random() * 0.3, vr: Math.random() * 0.6 });
      }
    } else if (S.frame % 2 === 0) {
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2, d = Math.random() * 26;
        const lx = L.x + Math.cos(a) * d, ly = L.y + Math.sin(a) * d;
        if (Math.hypot(lx, ly) > R - 4) continue;
        const col = g.pick(['#fff6b0', '#ffffff', '#ffd1f2', '#c9f2ff', S.color < 8 ? COLS[S.color] : hsl(S.hue)]);
        S.glit.push({ x: lx, y: ly, s: 1.5 + Math.random() * 2.5, ph: Math.random() * 6, col });
        S.tx.fillStyle = 'rgba(255,255,255,.55)'; S.tx.beginPath(); S.tx.arc(lx + R, ly + R, 1.4, 0, 7); S.tx.fill();
      }
      if (S.glit.length > 700) S.glit.splice(0, S.glit.length - 700);
    }
    if (S.frame % 9 === 0) g.noise({ f: tool === 'spray' ? 6000 : 1800, dur: 0.08, vol: tool === 'spray' ? 0.05 : 0.03, filter: tool === 'spray' ? 'highpass' : 'bandpass' });
  }
  function stepPaint(S) {
    const w = S.w, c = S.tx;
    c.globalAlpha = 0.88;
    for (let i = S.drops.length - 1; i >= 0; i--) {
      const d = S.drops[i];
      d.age++;
      // כוח צנטריפוגלי פחות "הדבקות" של הנייר: לאט — הצבע נשאר (טבעות), מהר — הוא עף החוצה
      const acc = w * w * d.r * 0.9 - 0.22;
      if (acc <= 0 && d.vr < 0.3) {
        c.fillStyle = d.col;
        c.beginPath(); c.arc(d.r * Math.cos(d.th) + R, d.r * Math.sin(d.th) + R, d.size * (0.55 + d.amt * 0.45), 0, 7); c.fill();
        S.drops[i] = S.drops[S.drops.length - 1]; S.drops.pop();
        continue;
      }
      d.vr += Math.max(0, acc); d.vr *= 0.86;
      d.vt += -2 * w * d.vr; d.vt *= 0.85;   // קוריוליס: הצבע מפגר מאחורי הסיבוב ויוצר ספירלה
      const steps = Math.max(1, Math.ceil(d.vr / 2.5));
      c.fillStyle = d.col;
      for (let k = 0; k < steps; k++) {
        d.r += d.vr / steps; d.th += d.vt / steps / Math.max(8, d.r);
        if (d.r > R - 1) break;
        c.beginPath(); c.arc(d.r * Math.cos(d.th) + R, d.r * Math.sin(d.th) + R, Math.max(0.6, d.size * (0.3 + d.amt * 0.7)), 0, 7); c.fill();
      }
      d.amt -= 0.022 + d.vr * 0.002;
      if (d.amt <= 0 || d.r > R - 1) { S.drops[i] = S.drops[S.drops.length - 1]; S.drops.pop(); }
    }
    c.globalAlpha = 1;
  }

  // ---------- תמונות ממוזערות (נתונים קומפקטיים, לא תמונה) ----------
  function sample(src, n, rot) {
    const s = canvas(n, n), c = s.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, n, n);
    if (rot) { c.translate(n / 2, n / 2); c.rotate(rot); c.translate(-n / 2, -n / 2); }
    c.drawImage(src, 0, 0, TEX, TEX, 0, 0, n, n);
    return c.getImageData(0, 0, n, n).data;
  }
  function encodeThumb(S) {
    const d = sample(S.texC, TH);
    let out = '';
    for (let i = 0; i < TH * TH; i++) {
      const v = ((d[i * 4] >> 4) << 8) | ((d[i * 4 + 1] >> 4) << 4) | (d[i * 4 + 2] >> 4);
      out += B64[v >> 6] + B64[v & 63];
    }
    return out;
  }
  function thumbCanvas(cache, str) {
    if (cache[str]) return cache[str];
    const c = canvas(TH, TH), x = c.getContext('2d');
    for (let i = 0; i < TH * TH && i * 2 + 1 < str.length; i++) {
      const v = (B64.indexOf(str[i * 2]) << 6) | B64.indexOf(str[i * 2 + 1]);
      x.fillStyle = 'rgb(' + ((v >> 8) & 15) * 17 + ',' + ((v >> 4) & 15) * 17 + ',' + (v & 15) * 17 + ')';
      x.fillRect(i % TH, Math.floor(i / TH), 1, 1);
    }
    cache[str] = c;
    return c;
  }

  // ---------- אתגר ----------
  function makeTarget(g, stage) {
    const rnd = Math.random;
    const cols = g.shuffle([0, 1, 2, 3, 4, 5, 6]);
    const T = { rings: [], arms: null, dot: null };
    if (stage === 0) {
      T.rings.push({ r: 60 + rnd() * 50, w: 18, c: cols[0] }, { r: 150 + rnd() * 50, w: 18, c: cols[1] });
    } else if (stage === 1) {
      T.dot = { r: 34, c: cols[0] };
      T.rings.push({ r: 95 + rnd() * 30, w: 18, c: cols[1] }, { r: 175 + rnd() * 30, w: 18, c: cols[2] });
    } else {
      T.rings.push({ r: 60 + rnd() * 25, w: 18, c: cols[0] }, { r: 205, w: 18, c: cols[2] });
      T.arms = { c: cols[1], from: 110 + rnd() * 20, ang: rnd() * 6 };
    }
    return T;
  }
  function paintTarget(c, T, sz) {
    const k = sz / TEX, r0 = sz / 2;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#fff'; c.fillRect(0, 0, sz, sz);
    c.lineCap = 'round';
    if (T.dot) { c.fillStyle = COLS[T.dot.c]; c.beginPath(); c.arc(r0, r0, T.dot.r * k, 0, 7); c.fill(); }
    for (const ring of T.rings) {
      c.strokeStyle = COLS[ring.c]; c.lineWidth = ring.w * k;
      c.beginPath(); c.arc(r0, r0, ring.r * k, 0, 7); c.stroke();
    }
    if (T.arms && sz === TEX) {
      // הזרועות נוצרות באותו מנוע צבע: התזה קצרה במהירות הכי גבוהה
      const S2 = { tx: c, drops: [], glit: [], w: SPEEDS[4], ang: T.arms.ang };
      for (let f = 0; f < 12; f++) { S2.ang += S2.w; addDrop(S2, T.arms.from * Math.cos(-S2.ang), T.arms.from * Math.sin(-S2.ang), { col: COLS[T.arms.c], size: 8, amt: 1 }); stepPaint(S2); }
      for (let f = 0; f < 120 && S2.drops.length; f++) { S2.ang += S2.w; stepPaint(S2); }
    }
  }
  // הדמיון לא תלוי בסיבוב: בודקים 24 זוויות ולוקחים את הטובה ביותר
  function similarity(S) {
    const n = 26, b = sample(S.tgtC, n);
    let best = 0;
    for (let k = 0; k < 24; k++) {
      const a = sample(S.texC, n, k / 24 * Math.PI * 2);
      let sum = 0, wsum = 0;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const dx = x + 0.5 - n / 2, dy = y + 0.5 - n / 2;
        if (dx * dx + dy * dy > (n / 2 - 1) * (n / 2 - 1)) continue;
        const i = (y * n + x) * 4;
        const d = Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]) / 441;
        const tp = Math.hypot(255 - b[i], 255 - b[i + 1], 255 - b[i + 2]) / 441 > 0.12;
        const w = tp ? 3 : 1;
        sum += w * (1 - Math.min(1, d * 1.6)); wsum += w;
      }
      best = Math.max(best, sum / wsum);
    }
    return Math.round(Math.max(0, Math.min(1, (best - 0.55) / 0.38)) * 100);
  }
  function submit(g) {
    const S = g.s;
    if (S.phase !== 'paint') return;
    const pct = similarity(S);
    S.results.push(pct); g.score += pct;
    S.phase = 'result'; S.pt = 0; S.lastPct = pct;
    g.sfx(pct >= 70 ? 'win' : pct >= 40 ? 'score' : 'pop');
    g.burst(CX, CY, { n: 20 + pct / 2, color: ['#ffe14d', '#ff3b5c', '#29b6f6', '#3ddc84', '#ffffff'], speed: 6, life: 60 });
  }
  function nextStage(g) {
    const S = g.s;
    S.stage++;
    if (S.stage >= STAGES) { S.phase = 'over'; return g.end({ score: g.score, text: g.t('perStage', { a: S.results[0], b: S.results[1], c: S.results[2] }) }); }
    startStage(g);
  }
  function startStage(g) {
    const S = g.s;
    S.T = makeTarget(g, S.stage);
    paintTarget(S.gx, S.T, TEX);
    clearTex(S);
    S.time = TIME; S.phase = 'paint'; S.pt = 0;
    S.botPlan = null;
    g.msg(g.t('stageN', { n: S.stage + 1, m: STAGES }), 1200, '#ffe14d');
  }

  // ---------- פעולות ----------
  const act = {
    tool(g, i) { g.s.tool = i; g.sfx('click'); },
    color(g, i) { g.s.color = i; g.sfx('tick', { p: 0.8 + i * 0.06 }); },
    speed(g, d) { const S = g.s; S.speed = Math.max(0, Math.min(SPEEDS.length - 1, S.speed + d)); g.sfx('move', { p: 0.7 + S.speed * 0.15 }); },
    dir(g) { g.s.dir *= -1; g.sfx('whoosh'); },
    clear(g) { clearTex(g.s); g.sfx('splash'); g.burst(CX, CY, { n: 16, color: '#ffffff', speed: 5, life: 30 }); },
    save(g) {
      const S = g.s;
      const favs = g.load('favs', []).filter(x => typeof x === 'string');
      favs.unshift(encodeThumb(S));
      while (favs.length > MAXFAV) favs.pop();
      g.save('favs', favs);
      S.favs = favs;
      g.msg(g.t('saved', { n: favs.length, m: MAXFAV }), 1300, '#ffe14d');
      g.sfx('coin'); S.saveFx = 30;
    },
    gallery(g) { const S = g.s; S.gallery = !S.gallery; S.favs = g.load('favs', []).filter(x => typeof x === 'string'); g.sfx('click'); },
    done(g) {
      const S = g.s;
      if (g.mode === 'chal') return submit(g);
      S.phase = 'over';
      g.end({ title: g.t('masterpiece'), score: null, text: g.t('freeEnd') });
    },
  };

  function hitUI(g, p) {
    const S = g.s, L = S.L;
    for (const t of L.tools) if (inBox(p, t)) return () => act.tool(g, t.i);
    for (const s of L.sw) if (Math.hypot(p.x - s.x, p.y - s.y) <= s.r + 4) return () => act.color(g, s.i);
    if (inBox(p, L.btn.minus)) return () => act.speed(g, -1);
    if (inBox(p, L.btn.plus)) return () => act.speed(g, 1);
    for (const k of ['dir', 'clear', 'save', 'gallery', 'done']) if (inBox(p, L.btn[k])) return () => act[k](g);
    return null;
  }

  // ---------- ציור ----------
  function drawMachine(c, k, ang, tex, glit, t, cx, cy, r) {
    // מגש
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx + 8, cy + 14, r + 22, r + 22, 0, 0, 7); c.fill();
    const tray = c.createRadialGradient(cx, cy, r * 0.8, cx, cy, r + 22);
    tray.addColorStop(0, '#5b6cff'); tray.addColorStop(1, '#2d3bb5');
    c.fillStyle = tray; c.beginPath(); c.arc(cx, cy, r + 20, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)';
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; c.beginPath(); c.arc(cx + Math.cos(a) * (r + 11), cy + Math.sin(a) * (r + 11), 3, 0, 7); c.fill(); }
    // הדיסק
    c.save();
    c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip();
    c.translate(cx, cy); c.rotate(ang);
    const s = r / R;
    c.scale(s, s);
    c.drawImage(tex, -R, -R);
    for (const f of glit) {
      const tw = 0.5 + 0.5 * Math.sin(t * 6 + f.ph + ang * 3);
      c.fillStyle = f.col; c.globalAlpha = 0.5 + tw * 0.5;
      const z = f.s * (0.6 + tw * 0.7);
      c.beginPath(); c.moveTo(f.x, f.y - z * 1.6); c.lineTo(f.x + z * 0.45, f.y); c.lineTo(f.x, f.y + z * 1.6); c.lineTo(f.x - z * 0.45, f.y); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(f.x - z * 1.6, f.y); c.lineTo(f.x, f.y + z * 0.45); c.lineTo(f.x + z * 1.6, f.y); c.lineTo(f.x, f.y - z * 0.45); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
    c.restore();
    // ברק וטבעת
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(cx - r * 0.35, cy - r * 0.45, r * 0.35, r * 0.14, -0.6, 0, 7); c.fill();
    // ציר
    c.fillStyle = '#d9d9e3'; c.beginPath(); c.arc(cx, cy, 10, 0, 7); c.fill();
    c.fillStyle = '#8888a0'; c.beginPath(); c.arc(cx + Math.cos(ang) * 4, cy + Math.sin(ang) * 4, 3, 0, 7); c.fill();
  }

  function drawBottle(c, x, y, col, tool, on, t) {
    c.save(); c.translate(x, y);
    const sq = on ? 0.88 + Math.sin(t * 30) * 0.03 : 1;
    if (tool === 'spray') {
      c.fillStyle = col; c.fillRect(-12, -64, 24, 46);
      c.fillStyle = '#ddd'; c.fillRect(-7, -76, 14, 12); c.fillRect(-2, -82, 16, 6);
      c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-8, -60, 5, 36);
    } else if (tool === 'glitter') {
      c.fillStyle = '#e9e9ff'; c.beginPath(); c.moveTo(-14, -64); c.lineTo(14, -64); c.lineTo(10, -20); c.lineTo(-10, -20); c.closePath(); c.fill();
      c.fillStyle = '#ffd1f2'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-8 + (i % 3) * 8, -50 + Math.floor(i / 3) * 14, 3, 0, 7); c.fill(); }
      c.fillStyle = '#b0b0c8'; c.fillRect(-15, -70, 30, 8);
    } else {
      c.scale(sq, 2 - sq);
      c.fillStyle = col; c.beginPath(); c.moveTo(-14, -66); c.lineTo(14, -66); c.quadraticCurveTo(16, -30, 6, -20); c.lineTo(-6, -20); c.quadraticCurveTo(-16, -30, -14, -66); c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-9, -60, 5, 30);
    }
    c.fillStyle = '#555'; c.beginPath(); c.moveTo(-5, -20); c.lineTo(5, -20); c.lineTo(1.5, -6); c.lineTo(-1.5, -6); c.closePath(); c.fill();
    c.restore();
  }

  function btn(c, k, b, label, col, o) {
    o = o || {};
    c.save();
    if (o.dim) c.globalAlpha = 0.45;
    c.fillStyle = k.shade(col, -0.35); k.rr(c, b.x, b.y + 4, b.w, b.h, 14); c.fill();
    c.fillStyle = o.on ? k.shade(col, 0.25) : col; k.rr(c, b.x, b.y, b.w, b.h, 14); c.fill();
    if (o.on) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
    k.text(c, label, b.x + b.w / 2, b.y + b.h / 2 + 1, { size: o.size || 20, color: '#fff', maxW: b.w - 10, stroke: 'rgba(0,0,0,.3)', strokeW: 4 });
    c.restore();
  }

  function drawPanel(g, c) {
    const S = g.s, L = S.L;
    c.fillStyle = 'rgba(20,16,48,.55)'; g.rr(c, 556, 8, 240, 584, 18); c.fill();
    if (L.target) {
      const T = L.target;
      g.text(c, g.t('copy'), T.x, 14, { size: 15, color: '#ffe14d' });
      c.save(); c.beginPath(); c.arc(T.x, T.y + 8, T.r, 0, 7); c.clip();
      c.drawImage(S.tgtC, T.x - T.r, T.y + 8 - T.r, T.r * 2, T.r * 2); c.restore();
      c.strokeStyle = '#ffe14d'; c.lineWidth = 4; c.beginPath(); c.arc(T.x, T.y + 8, T.r, 0, 7); c.stroke();
      const tl = Math.max(0, Math.ceil(S.time));
      g.text(c, '⏱ ' + tl, T.x, 178, { size: 22, color: tl <= 10 ? '#ff6b6b' : '#fff' });
    }
    L.tools.forEach((b, i) => btn(c, g, b, TOOL_ICON[TOOLS[i]], '#7b61ff', { on: S.tool === i, size: 26 }));
    for (const s of L.sw) {
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(s.x + 2, s.y + 3, s.r, 0, 7); c.fill();
      if (s.i < 8) c.fillStyle = COLS[s.i];
      else { const gr = c.createLinearGradient(s.x - s.r, s.y, s.x + s.r, s.y); ['#ff3b5c', '#ffe14d', '#3ddc84', '#29b6f6', '#c86bfa'].forEach((cc, j) => gr.addColorStop(j / 4, cc)); c.fillStyle = gr; }
      c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill();
      if (S.color === s.i) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(s.x, s.y, s.r + 4, 0, 7); c.stroke(); }
      if (s.i === 7) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.5; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.stroke(); }
    }
    btn(c, g, L.btn.minus, '−', '#3a86ff', { size: 30 });
    btn(c, g, L.btn.plus, '+', '#3a86ff', { size: 30 });
    for (let i = 1; i < SPEEDS.length; i++) {
      c.fillStyle = i <= S.speed ? '#ffe14d' : 'rgba(255,255,255,.2)';
      g.rr(c, 632 + (i - 1) * 24, L.speedY + 10 - i * 5, 18, 8 + i * 5, 4); c.fill();
    }
    if (L.btn.dir) btn(c, g, L.btn.dir, (S.dir > 0 ? '↻ ' : '↺ ') + g.t('dir'), '#ff8fab', { size: 18 });
    btn(c, g, L.btn.clear, '🧽 ' + g.t('clear'), '#6c757d', { size: 18 });
    if (L.btn.save) btn(c, g, L.btn.save, '⭐ ' + g.t('save'), '#f4a261', { size: 18, on: S.saveFx > 0 });
    if (L.btn.gallery) btn(c, g, L.btn.gallery, '🖼 ' + g.t('gallery') + ' (' + S.favs.length + ')', '#2a9d8f', { size: 18, on: S.gallery });
    btn(c, g, L.btn.done, g.mode === 'chal' ? '✔ ' + g.t('submit') : '✔ ' + g.t('finish'), '#2ec4b6', { size: 21 });
    if (g.mode === 'chal') g.text(c, g.t('stageN', { n: Math.min(STAGES, S.stage + 1), m: STAGES }), 676, 576, { size: 16, color: 'rgba(255,255,255,.7)' });
  }

  function galleryBoxes() {
    const out = [];
    for (let i = 0; i < MAXFAV; i++) out.push({ x: 150 + (i % 3) * 250, y: 190 + Math.floor(i / 3) * 230, r: 92, i });
    return out;
  }
  function drawGallery(g, c) {
    const S = g.s;
    c.fillStyle = 'rgba(15,10,40,.95)'; c.fillRect(0, 0, W, H);
    g.text(c, '🖼 ' + g.t('gallery'), W / 2, 50, { size: 34, color: '#ffe14d' });
    for (const b of galleryBoxes()) {
      c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.arc(b.x, b.y, b.r + 8, 0, 7); c.fill();
      const str = S.favs[b.i];
      if (!str) { g.text(c, '☆', b.x, b.y, { size: 46, color: 'rgba(255,255,255,.25)' }); continue; }
      const tc = thumbCanvas(S.cache, str);
      c.save(); c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.clip();
      c.imageSmoothingEnabled = true;
      c.drawImage(tc, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); c.restore();
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.stroke();
      c.fillStyle = '#e63946'; c.beginPath(); c.arc(b.x + b.r * 0.72, b.y - b.r * 0.72, 18, 0, 7); c.fill();
      g.text(c, '✖', b.x + b.r * 0.72, b.y - b.r * 0.72 + 1, { size: 16, color: '#fff' });
    }
    g.text(c, g.t('galleryHint'), W / 2, 570, { size: 18, color: 'rgba(255,255,255,.75)' });
  }

  function drawBackground(c, w, h, t) {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#2b1a5e'); bg.addColorStop(1, '#5a1f6e');
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    const cols = ['#ff3b5c', '#ffe14d', '#29b6f6', '#3ddc84', '#c86bfa'];
    for (let i = 0; i < 26; i++) {
      c.fillStyle = cols[i % 5]; c.globalAlpha = 0.12;
      const x = (i * 137) % w, y = (i * 89 + t * 6) % h;
      c.beginPath(); c.arc(x, y, 8 + (i % 4) * 6, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }

  // ציור דמו (בתפריט ובכרטיס): מסובבים ומטפטפים כמה שניות מראש
  function demoPaint(S, rnd) {
    const pours = [[200, 4, 0.03], [150, 1, 0.03], [40, 3, 0.03], [95, 6, 0.03], [70, 0, 0.17], [120, 2, 0.15], [60, 5, 0.19]];
    for (const [r, ci, w] of pours) {
      S.w = w;
      for (let f = 0; f < (w < 0.05 ? 215 : 30); f++) {
        S.ang += S.w; S.frame++;
        if (w < 0.05 || f % 2 === 0) { const L = { x: r * Math.cos(-S.ang) + (rnd() - 0.5) * 4, y: r * Math.sin(-S.ang) }; addDrop(S, L.x, L.y, { col: COLS[ci], size: 8, amt: 1 }); }
        stepPaint(S);
      }
    }
    for (let f = 0; f < 60; f++) { S.ang += S.w; stepPaint(S); }
    for (let i = 0; i < 160; i++) { const a = rnd() * 7, r = rnd() * (R - 10); S.glit.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, s: 1.5 + rnd() * 2.5, ph: rnd() * 6, col: ['#fff6b0', '#ffffff', '#ffd1f2'][i % 3] }); }
  }

  function newState(g) {
    const texC = canvas(TEX, TEX), tgtC = canvas(TEX, TEX);
    const S = {
      texC, tx: texC.getContext('2d'), tgtC, gx: tgtC.getContext('2d'), drops: [], glit: [], ang: 0, w: 0, speed: 2, dir: 1, tool: 0, color: 0, hue: 0,
      noz: 120, pouring: false, px: 0, py: 0, frame: 0, t: 0, phase: 'paint', pt: 0, stage: 0, results: [], time: TIME, T: null, L: layout(g.mode),
      gallery: false, favs: g.load('favs', []).filter(x => typeof x === 'string'), cache: {}, saveFx: 0, pdown: false, botT: 0, botPlan: null, lastPct: 0,
    };
    clearTex(S);
    return S;
  }

  const TEXT = {
    he: { title: 'סחרחרת צבעים', help: ['לחץ על הדיסק (או רווח) כדי לטפטף צבע — הסיבוב מעיף אותו בספירלות', '← → מזיזים את הבקבוק, ↑ ↓ משנים מהירות, R הופך כיוון', '1–9 צבעים (9 = קשת), Q טפטוף, W ריסוס, E נצנצים, C ניקוי', 'יצירה חופשית: שמור עד 6 יצירות אהובות בגלריה', 'אתגר: צור ציור דומה לדוגמה לפני שהזמן נגמר וקבל אחוז דמיון'], helpTouch: ['גע בדיסק והחזק כדי לטפטף צבע — הסיבוב מעיף אותו בספירלות', 'בחר כלי, צבע ומהירות בצד', 'יצירה חופשית: שמור עד 6 יצירות אהובות בגלריה', 'אתגר: צור ציור דומה לדוגמה לפני שהזמן נגמר וקבל אחוז דמיון'], mFree: 'יצירה חופשית', mChal: 'אתגר העתקה', speed: 'מהירות', dir: 'כיוון', clear: 'נקה', save: 'שמור', gallery: 'גלריה', finish: 'סיימתי!', submit: 'בדוק!', copy: 'צור ציור כזה:', stageN: 'ציור {n} מתוך {m}', saved: 'נשמר! ({n}/{m})', galleryHint: 'הקש ✖ כדי למחוק · הקש מחוץ לציורים כדי לחזור', masterpiece: 'יצירת מופת!', freeEnd: 'אפשר לשמור יצירות בגלריה ⭐', similar: 'דמיון: {n}%', great: 'כמעט זהה!', good: 'יפה מאוד!', ok: 'לא רע!', meh: 'ננסה שוב?', perStage: 'הציורים: {a}% · {b}% · {c}%', tool: 'כלי', drip: 'טפטוף', spray: 'ריסוס', glitter: 'נצנצים' },
    en: { title: 'Spin Splash', help: ['Click the disc (or Space) to drip paint — the spin flings it out in spirals', '← → move the bottle, ↑ ↓ change speed, R flips direction', '1–9 colors (9 = rainbow), Q drip, W spray, E glitter, C clear', 'Free play: save up to 6 favourites in the gallery', 'Challenge: copy the sample before time runs out and get a similarity score'], helpTouch: ['Touch and hold the disc to drip paint — the spin flings it out in spirals', 'Pick a tool, color and speed on the side', 'Free play: save up to 6 favourites in the gallery', 'Challenge: copy the sample before time runs out and get a similarity score'], mFree: 'Free play', mChal: 'Copy challenge', speed: 'Speed', dir: 'Direction', clear: 'Clear', save: 'Save', gallery: 'Gallery', finish: 'Done!', submit: 'Check!', copy: 'Make one like this:', stageN: 'Painting {n} of {m}', saved: 'Saved! ({n}/{m})', galleryHint: 'Tap ✖ to delete · tap outside the paintings to go back', masterpiece: 'A masterpiece!', freeEnd: 'You can save paintings in the gallery ⭐', similar: 'Similarity: {n}%', great: 'Almost the same!', good: 'Very nice!', ok: 'Not bad!', meh: 'Try again?', perStage: 'Paintings: {a}% · {b}% · {c}%', tool: 'Tool', drip: 'Drip', spray: 'Spray', glitter: 'Glitter' },
    ar: { title: 'دوامة الألوان', help: ['انقر على القرص (أو المسافة) لتقطير اللون — الدوران يرميه في حلزونات', '← → لتحريك الزجاجة، ↑ ↓ لتغيير السرعة، R لعكس الاتجاه', '1–9 ألوان (9 = قوس قزح)، Q تقطير، W رش، E لمعان، C مسح', 'اللعب الحر: احفظ حتى 6 لوحات مفضلة في المعرض', 'التحدي: انسخ النموذج قبل انتهاء الوقت واحصل على نسبة تشابه'], helpTouch: ['المس القرص باستمرار لتقطير اللون — الدوران يرميه في حلزونات', 'اختر الأداة واللون والسرعة من الجانب', 'اللعب الحر: احفظ حتى 6 لوحات مفضلة في المعرض', 'التحدي: انسخ النموذج قبل انتهاء الوقت واحصل على نسبة تشابه'], mFree: 'لعب حر', mChal: 'تحدي النسخ', speed: 'السرعة', dir: 'الاتجاه', clear: 'امسح', save: 'احفظ', gallery: 'المعرض', finish: 'انتهيت!', submit: 'افحص!', copy: 'اصنع لوحة مثل هذه:', stageN: 'اللوحة {n} من {m}', saved: 'تم الحفظ! ({n}/{m})', galleryHint: 'اضغط ✖ للحذف · اضغط خارج اللوحات للرجوع', masterpiece: 'تحفة فنية!', freeEnd: 'يمكنك حفظ اللوحات في المعرض ⭐', similar: 'التشابه: {n}%', great: 'متطابقة تقريباً!', good: 'جميل جداً!', ok: 'ليس سيئاً!', meh: 'نحاول مجدداً؟', perStage: 'اللوحات: {a}% · {b}% · {c}%', tool: 'الأداة', drip: 'تقطير', spray: 'رش', glitter: 'لمعان' },
    es: { title: 'Giro de Colores', help: ['Haz clic en el disco (o Espacio) para gotear pintura — el giro la lanza en espirales', '← → mueven el bote, ↑ ↓ cambian la velocidad, R invierte el giro', '1–9 colores (9 = arcoíris), Q gotear, W rociar, E purpurina, C limpiar', 'Juego libre: guarda hasta 6 favoritas en la galería', 'Reto: copia el modelo antes de que acabe el tiempo y recibe un % de parecido'], helpTouch: ['Mantén pulsado el disco para gotear pintura — el giro la lanza en espirales', 'Elige herramienta, color y velocidad al costado', 'Juego libre: guarda hasta 6 favoritas en la galería', 'Reto: copia el modelo antes de que acabe el tiempo y recibe un % de parecido'], mFree: 'Juego libre', mChal: 'Reto de copia', speed: 'Velocidad', dir: 'Sentido', clear: 'Limpiar', save: 'Guardar', gallery: 'Galería', finish: '¡Listo!', submit: '¡Comprobar!', copy: 'Haz uno así:', stageN: 'Pintura {n} de {m}', saved: '¡Guardada! ({n}/{m})', galleryHint: 'Toca ✖ para borrar · toca fuera de las pinturas para volver', masterpiece: '¡Una obra maestra!', freeEnd: 'Puedes guardar pinturas en la galería ⭐', similar: 'Parecido: {n}%', great: '¡Casi igual!', good: '¡Muy bien!', ok: '¡Nada mal!', meh: '¿Otra vez?', perStage: 'Pinturas: {a}% · {b}% · {c}%', tool: 'Herramienta', drip: 'Gotear', spray: 'Rociar', glitter: 'Purpurina' },
    fr: { title: 'Tourbillon de Couleurs', help: ['Clique sur le disque (ou Espace) pour verser de la peinture — la rotation la projette en spirales', '← → déplacent le flacon, ↑ ↓ changent la vitesse, R inverse le sens', '1–9 couleurs (9 = arc-en-ciel), Q goutte, W spray, E paillettes, C effacer', 'Jeu libre : garde jusqu’à 6 favoris dans la galerie', 'Défi : copie le modèle avant la fin du temps et obtiens un % de ressemblance'], helpTouch: ['Maintiens le doigt sur le disque pour verser — la rotation projette la peinture en spirales', 'Choisis outil, couleur et vitesse sur le côté', 'Jeu libre : garde jusqu’à 6 favoris dans la galerie', 'Défi : copie le modèle avant la fin du temps et obtiens un % de ressemblance'], mFree: 'Jeu libre', mChal: 'Défi copie', speed: 'Vitesse', dir: 'Sens', clear: 'Effacer', save: 'Garder', gallery: 'Galerie', finish: 'Fini !', submit: 'Vérifier !', copy: 'Fais la même :', stageN: 'Peinture {n} sur {m}', saved: 'Gardée ! ({n}/{m})', galleryHint: 'Touche ✖ pour supprimer · touche à côté pour revenir', masterpiece: 'Un chef-d’œuvre !', freeEnd: 'Tu peux garder tes peintures dans la galerie ⭐', similar: 'Ressemblance : {n} %', great: 'Presque pareil !', good: 'Très joli !', ok: 'Pas mal !', meh: 'On réessaie ?', perStage: 'Peintures : {a}% · {b}% · {c}%', tool: 'Outil', drip: 'Goutte', spray: 'Spray', glitter: 'Paillettes' },
    pt: { title: 'Gira-Cores', help: ['Clique no disco (ou Espaço) para pingar tinta — o giro joga em espirais', '← → movem o frasco, ↑ ↓ mudam a velocidade, R inverte o giro', '1–9 cores (9 = arco-íris), Q pingar, W borrifar, E purpurina, C limpar', 'Modo livre: guarde até 6 favoritas na galeria', 'Desafio: copie o modelo antes do tempo acabar e ganhe um % de semelhança'], helpTouch: ['Toque e segure no disco para pingar tinta — o giro joga em espirais', 'Escolha ferramenta, cor e velocidade ao lado', 'Modo livre: guarde até 6 favoritas na galeria', 'Desafio: copie o modelo antes do tempo acabar e ganhe um % de semelhança'], mFree: 'Modo livre', mChal: 'Desafio da cópia', speed: 'Velocidade', dir: 'Sentido', clear: 'Limpar', save: 'Salvar', gallery: 'Galeria', finish: 'Pronto!', submit: 'Conferir!', copy: 'Faça uma assim:', stageN: 'Pintura {n} de {m}', saved: 'Salva! ({n}/{m})', galleryHint: 'Toque ✖ para apagar · toque fora das pinturas para voltar', masterpiece: 'Uma obra-prima!', freeEnd: 'Você pode salvar pinturas na galeria ⭐', similar: 'Semelhança: {n}%', great: 'Quase igual!', good: 'Muito bom!', ok: 'Nada mal!', meh: 'De novo?', perStage: 'Pinturas: {a}% · {b}% · {c}%', tool: 'Ferramenta', drip: 'Pingar', spray: 'Borrifar', glitter: 'Purpurina' },
    ru: { title: 'Краскокрутилка', help: ['Нажми на диск (или Пробел), чтобы капать краской — вращение раскидывает её спиралями', '← → двигают флакон, ↑ ↓ меняют скорость, R меняет направление', '1–9 цвета (9 = радуга), Q капли, W спрей, E блёстки, C очистить', 'Свободный режим: сохрани до 6 любимых работ в галерее', 'Испытание: повтори образец, пока не кончилось время, и получи % сходства'], helpTouch: ['Нажми и держи диск, чтобы капать краской — вращение раскидывает её спиралями', 'Выбери инструмент, цвет и скорость сбоку', 'Свободный режим: сохрани до 6 любимых работ в галерее', 'Испытание: повтори образец, пока не кончилось время, и получи % сходства'], mFree: 'Свободно', mChal: 'Повтори образец', speed: 'Скорость', dir: 'Направление', clear: 'Стереть', save: 'Сохранить', gallery: 'Галерея', finish: 'Готово!', submit: 'Проверить!', copy: 'Сделай такую же:', stageN: 'Картина {n} из {m}', saved: 'Сохранено! ({n}/{m})', galleryHint: 'Нажми ✖, чтобы удалить · нажми рядом, чтобы вернуться', masterpiece: 'Шедевр!', freeEnd: 'Картины можно сохранять в галерее ⭐', similar: 'Сходство: {n}%', great: 'Почти одинаково!', good: 'Очень красиво!', ok: 'Неплохо!', meh: 'Ещё разок?', perStage: 'Картины: {a}% · {b}% · {c}%', tool: 'Инструмент', drip: 'Капли', spray: 'Спрей', glitter: 'Блёстки' },
    de: { title: 'Farbkreisel', help: ['Klick auf die Scheibe (oder Leertaste), um Farbe zu tropfen — die Drehung schleudert sie in Spiralen', '← → bewegen die Flasche, ↑ ↓ ändern das Tempo, R dreht die Richtung um', '1–9 Farben (9 = Regenbogen), Q tropfen, W sprühen, E Glitzer, C löschen', 'Freies Malen: bis zu 6 Lieblingsbilder in der Galerie speichern', 'Challenge: Mal das Vorbild nach, bevor die Zeit abläuft, und bekomm eine Ähnlichkeit in %'], helpTouch: ['Halte den Finger auf der Scheibe, um Farbe zu tropfen — die Drehung schleudert sie in Spiralen', 'Wähle Werkzeug, Farbe und Tempo an der Seite', 'Freies Malen: bis zu 6 Lieblingsbilder in der Galerie speichern', 'Challenge: Mal das Vorbild nach, bevor die Zeit abläuft, und bekomm eine Ähnlichkeit in %'], mFree: 'Freies Malen', mChal: 'Nachmal-Challenge', speed: 'Tempo', dir: 'Richtung', clear: 'Löschen', save: 'Speichern', gallery: 'Galerie', finish: 'Fertig!', submit: 'Prüfen!', copy: 'Mal so eins:', stageN: 'Bild {n} von {m}', saved: 'Gespeichert! ({n}/{m})', galleryHint: 'Tippe ✖ zum Löschen · tippe daneben, um zurückzugehen', masterpiece: 'Ein Meisterwerk!', freeEnd: 'Du kannst Bilder in der Galerie speichern ⭐', similar: 'Ähnlichkeit: {n} %', great: 'Fast gleich!', good: 'Sehr schön!', ok: 'Nicht schlecht!', meh: 'Nochmal?', perStage: 'Bilder: {a}% · {b}% · {c}%', tool: 'Werkzeug', drip: 'Tropfen', spray: 'Sprühen', glitter: 'Glitzer' },
  };

  const KEYCOL = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Digit7: 6, Digit8: 7, Digit9: 8 };

  GK.register('spin-art', {
    w: W, h: H, bg: '#2b1a5e', accent: '#ffe14d',
    modes: [{ id: 'free', label: 'mFree' }, { id: 'chal', label: 'mChal' }],
    text: TEXT,
    fmt: (v, g) => (g.mode === 'chal' ? v + '%' : String(v)),

    init(g) {
      const S = g.s = newState(g);
      if (g.demo) { demoPaint(S, g.seeded(5)); S.w = 0.12; return; }
      if (g.mode === 'chal') startStage(g);
    },

    idle(g) {
      const S = g.s;
      if (!S || !S.texC) return;
      S.t += 1 / 60; S.ang += S.w || 0.12;
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60; S.frame++; S.pt++;
      if (S.saveFx > 0) S.saveFx--;
      // מקלדת
      for (const c of g.hits) {
        if (KEYCOL[c] !== undefined) act.color(g, KEYCOL[c]);
        else if (c === 'KeyQ') act.tool(g, 0);
        else if (c === 'KeyW') act.tool(g, 1);
        else if (c === 'KeyE') act.tool(g, 2);
        else if (c === 'Tab') act.tool(g, (S.tool + 1) % 3);
        else if (c === 'ArrowUp') act.speed(g, 1);
        else if (c === 'ArrowDown') act.speed(g, -1);
        else if (c === 'KeyR' && g.mode !== 'chal') act.dir(g);
        else if (c === 'KeyC') act.clear(g);
        else if (c === 'KeyS' && g.mode !== 'chal') act.save(g);
        else if (c === 'KeyG' && g.mode !== 'chal') act.gallery(g);
        else if ((c === 'Enter' || c === 'NumpadEnter') && S.phase === 'paint') act.done(g);
        if (S.phase === 'over') return;
      }
      if (g.key('ArrowLeft')) S.noz = Math.max(-R + 12, S.noz - 4);
      if (g.key('ArrowRight')) S.noz = Math.min(R - 12, S.noz + 4);
      // סיבוב
      const want = SPEEDS[S.speed] * S.dir;
      S.w += (want - S.w) * 0.04;
      if (Math.abs(S.w) < 0.0005 && want === 0) S.w = 0;
      S.ang += S.w;
      if (Math.abs(S.w) > 0.01 && S.frame % Math.max(4, Math.round(0.6 / Math.abs(S.w))) === 0) g.tone({ f: 70 + Math.abs(S.w) * 600, dur: 0.06, type: 'triangle', vol: 0.03 });
      // שפיכה
      S.pouring = false;
      if (S.phase === 'paint' && !S.gallery) {
        if (S.botPour) pourAt(g, S.botPour.x, S.botPour.y);
        else if (S.pdown && g.ptr.down) pourAt(g, g.ptr.x, g.ptr.y);
        else if (g.key('Space')) pourAt(g, CX + S.noz, CY);
      }
      stepPaint(S);
      if (g.mode === 'chal') {
        if (S.phase === 'paint') {
          S.time -= 1 / 60;
          if (S.time <= 10 && Math.ceil(S.time) !== Math.ceil(S.time + 1 / 60)) g.sfx('tick');
          if (S.time <= 0) submit(g);
        } else if (S.phase === 'result') {
          if (S.pt === 20) { const p = S.lastPct; g.msg(g.t(p >= 80 ? 'great' : p >= 60 ? 'good' : p >= 35 ? 'ok' : 'meh'), 1400, '#ffe14d'); }
          if (S.pt > 170 || (S.pt > 40 && (g.ptr.hit || g.hit('Space') || g.hit('Enter')))) nextStage(g);
        }
      }
      if (!g.touch) { const over = hitUI(g, g.ptr) || Math.hypot(g.ptr.x - CX, g.ptr.y - CY) < R; g.canvas.style.cursor = over ? 'pointer' : 'default'; }
      if (g.mode === 'chal') { const b = g.getBest(); g.hud([[g.t('score'), g.score + '%'], [g.t('best'), b === null ? '—' : b + '%'], [g.t('time'), Math.max(0, Math.ceil(S.time))]]); }
      else g.hud([[g.t('tool'), TOOL_ICON[TOOLS[S.tool]] + ' ' + g.t(TOOLS[S.tool])], [g.t('speed'), S.speed + '/4'], ['⭐', S.favs.length + '/' + MAXFAV]]);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'down') {
        if (S.gallery) {
          for (const b of galleryBoxes()) {
            if (S.favs[b.i] && Math.hypot(p.x - (b.x + b.r * 0.72), p.y - (b.y - b.r * 0.72)) < 22) { S.favs.splice(b.i, 1); g.save('favs', S.favs); g.sfx('break'); return; }
            if (Math.hypot(p.x - b.x, p.y - b.y) < b.r) return;
          }
          S.gallery = false; g.sfx('click');
          return;
        }
        const h = hitUI(g, p);
        if (h) { h(); return; }
        if (Math.hypot(p.x - CX, p.y - CY) < R) S.pdown = true;
      } else if (type === 'up') S.pdown = false;
    },

    // בוט לבדיקות: באתגר שופך בדיוק על הטבעות של הדוגמה, בחופשי מצייר באקראי
    bot(g) {
      const S = g.s;
      if (!S || S.phase !== 'paint') { if (S) S.botPour = null; return; }
      if (S.gallery) { act.gallery(g); return; }
      S.botT++;
      if (g.mode === 'chal') {
        if (!S.botPlan) {
          const plan = [];
          if (S.T.dot) plan.push({ r: 4, c: S.T.dot.c, f: 70 });
          for (const r of S.T.rings) plan.push({ r: r.r, c: r.c, f: 215 });
          if (S.T.arms) plan.push({ r: S.T.arms.from, c: S.T.arms.c, f: 12, fast: true });
          S.botPlan = plan; S.botI = 0; S.botF = 0;
        }
        const st = S.botPlan[S.botI];
        if (!st) { S.botPour = null; if (S.botF++ > 40) act.done(g); return; }
        const sp = st.fast ? 4 : 1;
        if (S.speed !== sp) { act.speed(g, sp - S.speed); S.botPour = null; return; }
        if (Math.abs(S.w - SPEEDS[sp]) > 0.01) { S.botPour = null; return; }
        if (S.color !== st.c) act.color(g, st.c);
        S.botPour = { x: CX + st.r, y: CY };
        if (++S.botF > st.f) { S.botI++; S.botF = 0; }
        return;
      }
      if (S.botT % 90 === 0) { act.color(g, g.ri(0, 8)); if (Math.random() < 0.3) act.tool(g, g.ri(0, 2)); if (Math.random() < 0.3) act.speed(g, g.pick([-1, 1])); }
      if (S.botT % 400 === 0) act.save(g);
      if (S.botT % 250 === 0) act.gallery(g);
      if (S.botT > 1300) { S.botPour = null; act.done(g); return; }
      S.botPour = (S.botT % 120) < 70 ? { x: CX + Math.cos(S.botT * 0.01) * 150, y: CY + Math.sin(S.botT * 0.013) * 120 } : null;
    },

    draw(g, ctx) {
      const S = g.s, t = S.t;
      drawBackground(ctx, W, H, t);
      drawMachine(ctx, g, S.ang, S.texC, S.glit, t, CX, CY, R);
      // הבקבוק
      if (!g.demo) {
        const pointer = S.pdown && g.ptr.down;
        const bx = S.botPour ? S.botPour.x : pointer ? g.ptr.x : CX + S.noz, by = S.botPour ? S.botPour.y : pointer ? g.ptr.y : CY;
        if (!pointer && !S.botPour) { ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(CX - R, CY); ctx.lineTo(CX + R, CY); ctx.stroke(); ctx.setLineDash([]); }
        const col = S.color === 8 ? hsl(S.hue) : COLS[S.color];
        ctx.save(); ctx.translate(bx, by); ctx.scale(1.35, 1.35); drawBottle(ctx, 0, 0, col, TOOLS[S.tool], S.pouring, t); ctx.restore();
        if (S.pouring && TOOLS[S.tool] === 'drip') { ctx.fillStyle = col; ctx.fillRect(bx - 1.5, by - 6, 3, 6); }
        drawPanel(g, ctx);
      } else {
        drawBottle(ctx, CX + 120, CY - 40, COLS[4], 'drip', false, t);
        ctx.fillStyle = 'rgba(20,16,48,.5)'; g.rr(ctx, 556, 8, 240, 584, 18); ctx.fill();
        COLS.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(612 + (i % 4) * 56, 120 + Math.floor(i / 4) * 60, 22, 0, 7); ctx.fill(); });
      }
      if (S.phase === 'result') {
        ctx.fillStyle = 'rgba(15,10,40,.6)'; ctx.fillRect(0, 0, 556, H);
        const u = Math.min(1, S.pt / 40);
        g.text(ctx, g.t('similar', { n: Math.round(S.lastPct * g.ease.out(u)) }), CX, CY - 20, { size: 50, color: '#ffe14d', stroke: '#2b1a5e', strokeW: 8 });
        const stars = S.lastPct >= 80 ? 3 : S.lastPct >= 55 ? 2 : S.lastPct >= 30 ? 1 : 0;
        g.text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), CX, CY + 45, { size: 46, color: '#ffe14d' });
      }
      if (S.gallery) drawGallery(g, ctx);
    },

    cover(ctx, w, h, k) {
      drawBackground(ctx, w, h, 0);
      const S = { texC: canvas(TEX, TEX), drops: [], glit: [], ang: 0, w: 0, frame: 0, hue: 0 };
      S.tx = S.texC.getContext('2d');
      clearTex(S);
      demoPaint(S, k.seeded(11));
      drawMachine(ctx, k, 0.4, S.texC, S.glit, 0.5, w * 0.42, h * 0.5, h * 0.42);
      ctx.save(); ctx.translate(w * 0.53, h * 0.36); ctx.scale(1.9, 1.9); drawBottle(ctx, 0, 0, '#ff3b5c', 'drip', true, 0); ctx.restore();
      ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.arc(w * 0.53, h * 0.36 + 8, 6, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(w * 0.27, h * 0.3); ctx.scale(1.6, 1.6); ctx.rotate(-0.4); drawBottle(ctx, 0, 0, '#29b6f6', 'spray', false, 0); ctx.restore();
      ctx.save(); ctx.translate(w * 0.8, h * 0.55); ctx.scale(2, 2); ctx.rotate(0.3); drawBottle(ctx, 0, 0, '#ffe14d', 'drip', false, 0); ctx.restore();
      ctx.save(); ctx.translate(w * 0.88, h * 0.3); ctx.scale(1.6, 1.6); ctx.rotate(-0.25); drawBottle(ctx, 0, 0, '#c86bfa', 'glitter', false, 0); ctx.restore();
      const rnd = k.seeded(3);
      for (let i = 0; i < 40; i++) { ctx.fillStyle = COLS[i % 7]; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(w * 0.62 + rnd() * w * 0.36, rnd() * h, 2 + rnd() * 6, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    },
  });
})();
