// ============================================================
//  פאזל — משחק 2D של URotation (המנוע: g2d/kit.js)
//  פאזל אמיתי: 6 תמונות מקוריות שמצוירות בקוד (עמק, חלל, שונית, מדבר, כפר בשלג,
//  פסטיבל כדורים פורחים), 12 עד 100 חלקים עם בליטות ושקעים אמיתיים.
//  גוררים חלק למקום שלו והוא נצמד. השעון רץ — שיא לכל תמונה ולכל גודל.
// ============================================================
(function () {
  'use strict';
  const PICS = ['valley', 'space', 'reef', 'desert', 'snow', 'balloons'];
  const GRIDS = [[4, 3], [6, 4], [8, 6], [10, 10]];
  const BOARD = [[400, 300], [420, 315], [440, 330], [460, 345]];
  const RS = 2;   // רזולוציה של התמונות שבזיכרון
  const PORT = () => { try { return window.innerHeight > window.innerWidth * 1.15; } catch (e) { return false; } };
  const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // =================== התמונות ===================
  const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2); };
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(s[0], s[1])); return g; }
  function rad(c, x, y, r0, r1, stops) { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(s => g.addColorStop(s[0], s[1])); return g; }
  function cloud(c, x, y, s, col) { c.fillStyle = col || 'rgba(255,255,255,.92)'; [[0, 0, 1], [0.9, 0.15, 0.75], [-0.9, 0.2, 0.7], [0.4, -0.45, 0.75], [-0.35, -0.35, 0.6]].forEach(([dx, dy, r]) => { circ(c, x + dx * s, y + dy * s, r * s); c.fill(); }); }
  function hill(c, w, h, y0, amp, freq, ph, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) c.lineTo(x, y0 + Math.sin(x / w * Math.PI * freq + ph) * amp + Math.sin(x / w * Math.PI * freq * 2.3 + ph * 2) * amp * 0.3);
    c.lineTo(w, h); c.closePath(); c.fill();
  }
  function tree(c, x, y, s, col) {
    c.fillStyle = '#7a4b22'; c.fillRect(x - s * 0.08, y - s * 0.4, s * 0.16, s * 0.45);
    c.fillStyle = col || '#2f8a3a'; circ(c, x, y - s * 0.62, s * 0.36); c.fill(); circ(c, x - s * 0.22, y - s * 0.45, s * 0.25); c.fill(); circ(c, x + s * 0.22, y - s * 0.45, s * 0.25); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)'; circ(c, x - s * 0.1, y - s * 0.75, s * 0.13); c.fill();
  }
  function pine(c, x, y, s, snow) {
    c.fillStyle = '#6b4423'; c.fillRect(x - s * 0.06, y - s * 0.2, s * 0.12, s * 0.22);
    for (let k = 0; k < 3; k++) {
      const yy = y - s * 0.15 - k * s * 0.3, ww = s * (0.42 - k * 0.1);
      c.fillStyle = '#1f6b45'; c.beginPath(); c.moveTo(x - ww, yy); c.lineTo(x + ww, yy); c.lineTo(x, yy - s * 0.42); c.closePath(); c.fill();
      if (snow) { c.fillStyle = '#f4fbff'; c.beginPath(); c.moveTo(x - ww * 0.5, yy - s * 0.2); c.lineTo(x + ww * 0.5, yy - s * 0.2); c.lineTo(x, yy - s * 0.42); c.closePath(); c.fill(); }
    }
  }
  function fish(c, x, y, s, col, col2, dir) {
    c.save(); c.translate(x, y); c.scale(dir, 1);
    c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, s, s * 0.6, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(-s * 0.8, 0); c.lineTo(-s * 1.5, -s * 0.55); c.lineTo(-s * 1.5, s * 0.55); c.closePath(); c.fill();
    c.fillStyle = col2; c.fillRect(-s * 0.2, -s * 0.58, s * 0.22, s * 1.16);
    c.fillStyle = '#fff'; circ(c, s * 0.5, -s * 0.15, s * 0.2); c.fill(); c.fillStyle = '#222'; circ(c, s * 0.55, -s * 0.15, s * 0.1); c.fill();
    c.restore();
  }
  function balloon(c, x, y, s, cols) {
    c.strokeStyle = 'rgba(90,60,30,.8)'; c.lineWidth = Math.max(1, s * 0.04);
    c.beginPath(); c.moveTo(x - s * 0.45, y + s * 0.55); c.lineTo(x - s * 0.18, y + s * 1.05); c.moveTo(x + s * 0.45, y + s * 0.55); c.lineTo(x + s * 0.18, y + s * 1.05); c.stroke();
    c.fillStyle = '#8a5a2b'; c.fillRect(x - s * 0.2, y + s * 1.02, s * 0.4, s * 0.3);
    c.save(); c.beginPath(); c.moveTo(x, y + s * 0.75); c.bezierCurveTo(x - s * 1.2, y + s * 0.1, x - s * 0.9, y - s * 1.1, x, y - s * 1.1); c.bezierCurveTo(x + s * 0.9, y - s * 1.1, x + s * 1.2, y + s * 0.1, x, y + s * 0.75); c.closePath(); c.clip();
    for (let k = 0; k < 6; k++) { c.fillStyle = cols[k % cols.length]; c.fillRect(x - s * 1.2 + k * s * 0.4, y - s * 1.2, s * 0.4, s * 2.2); }
    c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(x - s * 0.35, y - s * 0.5, s * 0.22, s * 0.45, 0.3, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  const PAINT = {
    valley(c, w, h, R) {
      c.fillStyle = lin(c, 0, 0, 0, h, [[0, '#6ec6ff'], [0.6, '#bfe9ff'], [1, '#e8f8ff']]); c.fillRect(0, 0, w, h);
      c.fillStyle = rad(c, w * 0.8, h * 0.18, 5, h * 0.25, [[0, '#fff7b0'], [0.4, 'rgba(255,230,120,.9)'], [1, 'rgba(255,230,120,0)']]); c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffd84d'; circ(c, w * 0.8, h * 0.18, h * 0.08); c.fill();
      cloud(c, w * 0.18, h * 0.16, h * 0.06); cloud(c, w * 0.5, h * 0.1, h * 0.045); cloud(c, w * 0.62, h * 0.3, h * 0.035);
      hill(c, w, h, h * 0.5, h * 0.06, 2, 0.5, '#7fbf6a');
      hill(c, w, h, h * 0.6, h * 0.05, 3, 2, '#5fae52');
      // נהר
      c.fillStyle = '#4fb2e8'; c.beginPath(); c.moveTo(w * 0.45, h * 0.62); c.bezierCurveTo(w * 0.6, h * 0.72, w * 0.25, h * 0.82, w * 0.4, h); c.lineTo(w * 0.62, h); c.bezierCurveTo(w * 0.45, h * 0.84, w * 0.72, h * 0.74, w * 0.49, h * 0.62); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.47, h * 0.75); c.lineTo(w * 0.52, h * 0.76); c.moveTo(w * 0.46, h * 0.9); c.lineTo(w * 0.52, h * 0.91); c.stroke();
      // בית
      const hx = w * 0.18, hy = h * 0.7, hs = h * 0.16;
      c.fillStyle = '#fff1d6'; c.fillRect(hx, hy - hs, hs * 1.3, hs);
      c.fillStyle = '#e0453a'; c.beginPath(); c.moveTo(hx - hs * 0.15, hy - hs); c.lineTo(hx + hs * 0.65, hy - hs * 1.7); c.lineTo(hx + hs * 1.45, hy - hs); c.closePath(); c.fill();
      c.fillStyle = '#8a5a2b'; c.fillRect(hx + hs * 0.5, hy - hs * 0.55, hs * 0.3, hs * 0.55);
      c.fillStyle = '#7fd0ff'; c.fillRect(hx + hs * 0.1, hy - hs * 0.75, hs * 0.28, hs * 0.25); c.fillRect(hx + hs * 0.92, hy - hs * 0.75, hs * 0.28, hs * 0.25);
      // טחנת רוח
      const mx = w * 0.82, my = h * 0.62;
      c.fillStyle = '#f3e7cf'; c.beginPath(); c.moveTo(mx - h * 0.04, my); c.lineTo(mx - h * 0.025, my - h * 0.2); c.lineTo(mx + h * 0.025, my - h * 0.2); c.lineTo(mx + h * 0.04, my); c.closePath(); c.fill();
      c.fillStyle = '#c95a3a'; c.beginPath(); c.moveTo(mx - h * 0.035, my - h * 0.2); c.lineTo(mx, my - h * 0.25); c.lineTo(mx + h * 0.035, my - h * 0.2); c.closePath(); c.fill();
      c.save(); c.translate(mx, my - h * 0.2); c.rotate(0.4);
      for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.fillStyle = '#ffffff'; c.fillRect(0, -h * 0.012, h * 0.13, h * 0.024); c.fillStyle = '#d9d0bf'; c.fillRect(h * 0.03, -h * 0.03, h * 0.1, h * 0.02); }
      c.restore();
      for (let i = 0; i < 9; i++) tree(c, w * (0.05 + i * 0.11) + R() * 10, h * (0.6 + (i % 3) * 0.015), h * (0.1 + R() * 0.05), i % 2 ? '#2f8a3a' : '#3fa34d');
      // פרחים
      const fc = ['#ff6fa3', '#ffe14d', '#ffffff', '#b979ff', '#ff8a3d'];
      for (let i = 0; i < 70; i++) { const x = R() * w, y = h * (0.75 + R() * 0.25); if (Math.abs(x - w * 0.5) < w * 0.08) continue; c.fillStyle = fc[i % fc.length]; circ(c, x, y, 2 + R() * 2.5); c.fill(); }
      // פרפרים
      for (let i = 0; i < 3; i++) { const x = w * (0.3 + i * 0.2), y = h * (0.42 + (i % 2) * 0.06); c.fillStyle = ['#ff8ad8', '#ffb238', '#7bdff2'][i]; c.beginPath(); c.ellipse(x - 5, y, 6, 4, -0.5, 0, Math.PI * 2); c.ellipse(x + 5, y, 6, 4, 0.5, 0, Math.PI * 2); c.fill(); }
    },
    space(c, w, h, R) {
      c.fillStyle = lin(c, 0, 0, w, h, [[0, '#0b0630'], [0.5, '#1d0f52'], [1, '#05112e']]); c.fillRect(0, 0, w, h);
      [['#ff4fd8', 0.25, 0.3], ['#4fd1ff', 0.7, 0.65], ['#9b5cf0', 0.45, 0.8]].forEach(([col, fx, fy]) => { c.fillStyle = rad(c, w * fx, h * fy, 5, h * 0.35, [[0, col + 'aa'], [1, col + '00']]); c.fillRect(0, 0, w, h); });
      for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.4 + R() * 0.6).toFixed(2) + ')'; circ(c, R() * w, R() * h, R() * 1.6 + 0.3); c.fill(); }
      // כוכב לכת עם טבעת
      const px = w * 0.7, py = h * 0.32, pr = h * 0.16;
      c.strokeStyle = 'rgba(255,210,150,.8)'; c.lineWidth = h * 0.025; c.beginPath(); c.ellipse(px, py, pr * 1.8, pr * 0.45, -0.3, Math.PI, Math.PI * 2); c.stroke();
      c.fillStyle = rad(c, px - pr * 0.4, py - pr * 0.4, 2, pr * 1.1, [[0, '#ffd9a0'], [0.6, '#f08a4b'], [1, '#a2441d']]); circ(c, px, py, pr); c.fill();
      c.strokeStyle = 'rgba(160,70,30,.35)'; c.lineWidth = 4; for (let k = -2; k <= 2; k++) { c.beginPath(); c.ellipse(px, py + k * pr * 0.32, pr * Math.sqrt(1 - (k * 0.32) ** 2), pr * 0.08, 0, 0, Math.PI * 2); c.stroke(); }
      c.strokeStyle = 'rgba(255,210,150,.85)'; c.lineWidth = h * 0.025; c.beginPath(); c.ellipse(px, py, pr * 1.8, pr * 0.45, -0.3, 0, Math.PI); c.stroke();
      // ירח קטן
      c.fillStyle = '#cfd6e6'; circ(c, w * 0.2, h * 0.75, h * 0.09); c.fill();
      c.fillStyle = '#aab4c8'; [[-0.3, -0.2, 0.25], [0.3, 0.1, 0.2], [-0.05, 0.4, 0.15]].forEach(([dx, dy, r]) => { circ(c, w * 0.2 + dx * h * 0.09, h * 0.75 + dy * h * 0.09, r * h * 0.09); c.fill(); });
      // כוכב שביט
      c.strokeStyle = lin(c, w * 0.1, h * 0.12, w * 0.35, h * 0.22, [[0, 'rgba(120,220,255,0)'], [1, 'rgba(200,245,255,.9)']]); c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(w * 0.08, h * 0.08); c.lineTo(w * 0.34, h * 0.2); c.stroke(); c.fillStyle = '#ffffff'; circ(c, w * 0.34, h * 0.2, 5); c.fill();
      // חללית
      c.save(); c.translate(w * 0.42, h * 0.62); c.rotate(-0.6);
      const s = h * 0.12;
      c.fillStyle = rad(c, 0, s * 1.3, 2, s * 0.7, [[0, '#fff6a0'], [0.5, '#ff9f3d'], [1, 'rgba(255,80,40,0)']]); c.beginPath(); c.ellipse(0, s * 1.2, s * 0.35, s * 0.8, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#e0453a'; c.beginPath(); c.moveTo(-s * 0.35, s * 0.5); c.lineTo(-s * 0.65, s * 0.95); c.lineTo(-s * 0.3, s * 0.85); c.closePath(); c.fill(); c.beginPath(); c.moveTo(s * 0.35, s * 0.5); c.lineTo(s * 0.65, s * 0.95); c.lineTo(s * 0.3, s * 0.85); c.closePath(); c.fill();
      c.fillStyle = '#f2f5ff'; c.beginPath(); c.moveTo(0, -s); c.bezierCurveTo(s * 0.5, -s * 0.5, s * 0.4, s * 0.5, s * 0.32, s * 0.85); c.lineTo(-s * 0.32, s * 0.85); c.bezierCurveTo(-s * 0.4, s * 0.5, -s * 0.5, -s * 0.5, 0, -s); c.fill();
      c.fillStyle = '#e0453a'; c.beginPath(); c.moveTo(0, -s); c.bezierCurveTo(s * 0.25, -s * 0.8, s * 0.35, -s * 0.6, s * 0.38, -s * 0.45); c.lineTo(-s * 0.38, -s * 0.45); c.bezierCurveTo(-s * 0.35, -s * 0.6, -s * 0.25, -s * 0.8, 0, -s); c.fill();
      c.fillStyle = '#4fb8ff'; circ(c, 0, -s * 0.1, s * 0.17); c.fill(); c.strokeStyle = '#7a8aa8'; c.lineWidth = 3; c.stroke();
      c.restore();
      // כוכבים נוצצים
      c.fillStyle = '#fff6c0';
      for (let i = 0; i < 6; i++) { const x = R() * w, y = R() * h, r = 4 + R() * 5; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); }
    },
    reef(c, w, h, R) {
      c.fillStyle = lin(c, 0, 0, 0, h, [[0, '#4fd6e8'], [0.5, '#1795c4'], [1, '#0b4f86']]); c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 6; i++) { const x = w * (0.1 + i * 0.17); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 30, 0); c.lineTo(x + 90, h * 0.8); c.lineTo(x + 40, h * 0.8); c.closePath(); c.fill(); }
      hill(c, w, h, h * 0.82, h * 0.04, 3, 1, '#f2d58a');
      c.fillStyle = 'rgba(200,160,90,.5)'; for (let i = 0; i < 40; i++) { circ(c, R() * w, h * (0.86 + R() * 0.14), 1.5 + R() * 2); c.fill(); }
      // אצות
      for (let i = 0; i < 8; i++) { const x = w * (0.04 + i * 0.13) + R() * 12, hh = h * (0.18 + R() * 0.2); c.strokeStyle = i % 2 ? '#2fa86a' : '#4cc27a'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, h * 0.9); c.bezierCurveTo(x + 18, h * 0.9 - hh * 0.3, x - 18, h * 0.9 - hh * 0.7, x + 6, h * 0.9 - hh); c.stroke(); }
      // אלמוגים
      const coral = (x, y, s, col) => { c.strokeStyle = col; c.lineCap = 'round'; const br = (x0, y0, a, len, d) => { if (d > 3) return; const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; c.lineWidth = s * (0.16 - d * 0.03); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); br(x1, y1, a - 0.45, len * 0.72, d + 1); br(x1, y1, a + 0.45, len * 0.72, d + 1); }; br(x, y, -Math.PI / 2, s * 0.45, 0); };
      coral(w * 0.22, h * 0.9, h * 0.25, '#ff6f91'); coral(w * 0.72, h * 0.92, h * 0.28, '#ff9f43'); coral(w * 0.9, h * 0.9, h * 0.18, '#c56cf0');
      c.fillStyle = '#ffcf5c'; for (let i = 0; i < 5; i++) { circ(c, w * (0.45 + i * 0.025), h * (0.86 - (i % 2) * 0.02), h * 0.03); c.fill(); }
      // כוכב ים
      c.save(); c.translate(w * 0.55, h * 0.93); c.fillStyle = '#ff7a59'; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? h * 0.02 : h * 0.05, a = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.restore();
      // צב
      c.save(); c.translate(w * 0.32, h * 0.38); c.rotate(-0.15);
      const ts = h * 0.1;
      c.fillStyle = '#7cc86b'; [[-0.9, -0.6], [0.9, -0.6], [-0.8, 0.6], [0.8, 0.6]].forEach(([dx, dy]) => { c.beginPath(); c.ellipse(dx * ts, dy * ts, ts * 0.45, ts * 0.22, dx * dy > 0 ? 0.6 : -0.6, 0, Math.PI * 2); c.fill(); });
      circ(c, ts * 1.25, 0, ts * 0.35); c.fill(); c.fillStyle = '#222'; circ(c, ts * 1.38, -ts * 0.1, ts * 0.06); c.fill();
      c.fillStyle = '#4a8a3a'; c.beginPath(); c.ellipse(0, 0, ts, ts * 0.75, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#a5d67a'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, ts * 0.45, ts * 0.32, 0, 0, Math.PI * 2); c.stroke();
      c.restore();
      fish(c, w * 0.68, h * 0.3, h * 0.07, '#ffb238', '#ffffff', -1);
      fish(c, w * 0.8, h * 0.52, h * 0.05, '#ff6f91', '#ffe14d', -1);
      fish(c, w * 0.12, h * 0.6, h * 0.05, '#7b6cff', '#ffe14d', 1);
      fish(c, w * 0.55, h * 0.62, h * 0.04, '#ffe14d', '#3aa0ff', 1);
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2;
      for (let i = 0; i < 18; i++) { circ(c, w * (0.6 + R() * 0.3), h * R() * 0.6, 2 + R() * 5); c.stroke(); }
    },
    desert(c, w, h, R) {
      c.fillStyle = lin(c, 0, 0, 0, h * 0.7, [[0, '#6a3fa0'], [0.45, '#ff6f61'], [1, '#ffc46b']]); c.fillRect(0, 0, w, h);
      c.fillStyle = rad(c, w * 0.5, h * 0.58, 5, h * 0.4, [[0, 'rgba(255,240,180,.9)'], [1, 'rgba(255,200,120,0)']]); c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffe08a'; circ(c, w * 0.5, h * 0.55, h * 0.14); c.fill();
      cloud(c, w * 0.2, h * 0.2, h * 0.04, 'rgba(255,200,220,.7)'); cloud(c, w * 0.78, h * 0.15, h * 0.05, 'rgba(255,200,220,.7)');
      // פירמידות
      const pyr = (x, s, col, col2) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - s, h * 0.66); c.lineTo(x, h * 0.66 - s * 0.9); c.lineTo(x + s, h * 0.66); c.closePath(); c.fill(); c.fillStyle = col2; c.beginPath(); c.moveTo(x, h * 0.66 - s * 0.9); c.lineTo(x + s, h * 0.66); c.lineTo(x + s * 0.2, h * 0.66); c.closePath(); c.fill(); };
      pyr(w * 0.2, h * 0.16, '#d98a4e', '#b06a35'); pyr(w * 0.32, h * 0.1, '#e09a5e', '#b87440');
      hill(c, w, h, h * 0.68, h * 0.05, 2, 0.3, '#f0a85a');
      hill(c, w, h, h * 0.78, h * 0.06, 1.5, 2.2, '#f6c278');
      hill(c, w, h, h * 0.9, h * 0.04, 2.5, 4, '#fbd896');
      // קקטוסים
      const cactus = (x, y, s) => { c.fillStyle = '#3f9a4a'; c.strokeStyle = '#2b6e33'; c.lineWidth = 2; const arm = (ax, ay, dir) => { c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + dir * s * 0.3, ay); c.lineTo(ax + dir * s * 0.3, ay - s * 0.35); c.lineWidth = s * 0.16; c.strokeStyle = '#3f9a4a'; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }; arm(x, y - s * 0.4, -1); arm(x, y - s * 0.6, 1); c.fillStyle = '#3f9a4a'; c.beginPath(); c.ellipse(x, y - s * 0.5, s * 0.12, s * 0.55, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#ff6fa3'; circ(c, x, y - s * 1.03, s * 0.07); c.fill(); };
      cactus(w * 0.7, h * 0.86, h * 0.26); cactus(w * 0.88, h * 0.8, h * 0.16); cactus(w * 0.1, h * 0.92, h * 0.18);
      // שועל המדבר
      c.save(); c.translate(w * 0.5, h * 0.88);
      const f = h * 0.06;
      c.fillStyle = '#e0864a'; c.beginPath(); c.ellipse(0, 0, f * 1.1, f * 0.6, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(-f * 1.4, -f * 0.2, f * 0.8, f * 0.25, 0.5, 0, Math.PI * 2); c.fill();
      circ(c, f * 1.1, -f * 0.5, f * 0.45); c.fill();
      c.beginPath(); c.moveTo(f * 0.85, -f * 0.8); c.lineTo(f * 0.8, -f * 1.6); c.lineTo(f * 1.15, -f * 0.95); c.fill(); c.beginPath(); c.moveTo(f * 1.15, -f * 0.85); c.lineTo(f * 1.4, -f * 1.6); c.lineTo(f * 1.45, -f * 0.8); c.fill();
      c.fillStyle = '#fff3e0'; circ(c, f * 1.45, -f * 0.4, f * 0.18); c.fill(); c.fillStyle = '#222'; circ(c, f * 1.25, -f * 0.6, f * 0.07); c.fill();
      c.restore();
      c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 4; i++) { const x = w * (0.62 + i * 0.07), y = h * (0.22 + (i % 2) * 0.04); c.beginPath(); c.moveTo(x - 8, y); c.quadraticCurveTo(x - 4, y - 5, x, y); c.quadraticCurveTo(x + 4, y - 5, x + 8, y); c.lineWidth = 2; c.strokeStyle = '#3a2357'; c.stroke(); }
    },
    snow(c, w, h, R) {
      c.fillStyle = lin(c, 0, 0, 0, h, [[0, '#0d1b4a'], [0.6, '#2d4a8a'], [1, '#6f8fd0']]); c.fillRect(0, 0, w, h);
      // זוהר צפוני
      c.globalAlpha = 0.5; c.fillStyle = lin(c, 0, h * 0.1, 0, h * 0.4, [[0, 'rgba(120,255,200,0)'], [0.5, 'rgba(120,255,200,.8)'], [1, 'rgba(120,180,255,0)']]);
      c.beginPath(); c.moveTo(0, h * 0.25); for (let x = 0; x <= w; x += 10) c.lineTo(x, h * 0.2 + Math.sin(x / w * 7) * h * 0.06); for (let x = w; x >= 0; x -= 10) c.lineTo(x, h * 0.36 + Math.sin(x / w * 7 + 1) * h * 0.05); c.closePath(); c.fill(); c.globalAlpha = 1;
      for (let i = 0; i < 80; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + R() * 0.6).toFixed(2) + ')'; circ(c, R() * w, R() * h * 0.5, R() * 1.4 + 0.3); c.fill(); }
      c.fillStyle = '#fff8dc'; circ(c, w * 0.85, h * 0.14, h * 0.07); c.fill(); c.fillStyle = '#0d1b4a'; circ(c, w * 0.83, h * 0.12, h * 0.065); c.fill();
      hill(c, w, h, h * 0.58, h * 0.07, 2, 1.2, '#cfe0f5');
      hill(c, w, h, h * 0.72, h * 0.05, 3, 3, '#e8f2fc');
      for (let i = 0; i < 7; i++) pine(c, w * (0.04 + i * 0.15) + R() * 10, h * (0.62 + (i % 2) * 0.03), h * (0.2 + R() * 0.06), true);
      // בתים עם חלונות מוארים
      const house = (x, y, s, col) => { c.fillStyle = col; c.fillRect(x, y - s, s * 1.2, s); c.fillStyle = '#7a3d2a'; c.beginPath(); c.moveTo(x - s * 0.15, y - s); c.lineTo(x + s * 0.6, y - s * 1.6); c.lineTo(x + s * 1.35, y - s); c.closePath(); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x - s * 0.15, y - s); c.lineTo(x + s * 0.6, y - s * 1.6); c.lineTo(x + s * 1.35, y - s); c.lineTo(x + s * 1.2, y - s * 1.1); c.lineTo(x + s * 0.6, y - s * 1.45); c.lineTo(x, y - s * 1.1); c.closePath(); c.fill(); c.fillStyle = '#ffd86b'; c.fillRect(x + s * 0.15, y - s * 0.7, s * 0.3, s * 0.28); c.fillRect(x + s * 0.75, y - s * 0.7, s * 0.3, s * 0.28); c.fillStyle = 'rgba(255,216,107,.25)'; circ(c, x + s * 0.6, y - s * 0.55, s * 0.9); c.fill(); };
      house(w * 0.2, h * 0.82, h * 0.13, '#c0563b'); house(w * 0.45, h * 0.86, h * 0.15, '#3b7cc0'); house(w * 0.75, h * 0.83, h * 0.12, '#5aa84e');
      // איש שלג
      const sx = w * 0.64, sy = h * 0.94;
      c.fillStyle = '#ffffff'; circ(c, sx, sy - h * 0.05, h * 0.06); c.fill(); circ(c, sx, sy - h * 0.14, h * 0.045); c.fill(); circ(c, sx, sy - h * 0.205, h * 0.032); c.fill();
      c.fillStyle = '#ff8a3d'; c.beginPath(); c.moveTo(sx, sy - h * 0.205); c.lineTo(sx + h * 0.04, sy - h * 0.2); c.lineTo(sx, sy - h * 0.195); c.fill();
      c.fillStyle = '#222'; circ(c, sx - h * 0.01, sy - h * 0.215, 1.8); c.fill(); circ(c, sx + h * 0.012, sy - h * 0.215, 1.8); c.fill();
      c.fillStyle = '#e0453a'; c.fillRect(sx - h * 0.035, sy - h * 0.18, h * 0.07, h * 0.012);
      c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 60; i++) { circ(c, R() * w, R() * h, 1 + R() * 2); c.fill(); }
    },
    balloons(c, w, h, R) {
      c.fillStyle = lin(c, 0, 0, 0, h, [[0, '#ffd1e8'], [0.5, '#bfe4ff'], [1, '#e6f7ff']]); c.fillRect(0, 0, w, h);
      cloud(c, w * 0.15, h * 0.25, h * 0.05); cloud(c, w * 0.55, h * 0.12, h * 0.04); cloud(c, w * 0.85, h * 0.35, h * 0.05);
      hill(c, w, h, h * 0.7, h * 0.06, 2, 2, '#8fd07a');
      hill(c, w, h, h * 0.8, h * 0.04, 3, 0.4, '#6cbf5a');
      // אגם עם השתקפות
      c.fillStyle = '#7fc8f0'; c.beginPath(); c.ellipse(w * 0.62, h * 0.9, w * 0.25, h * 0.06, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.5, h * 0.89); c.lineTo(w * 0.58, h * 0.89); c.moveTo(w * 0.66, h * 0.92); c.lineTo(w * 0.76, h * 0.92); c.stroke();
      for (let i = 0; i < 6; i++) tree(c, w * (0.05 + i * 0.07), h * (0.83 + (i % 2) * 0.02), h * 0.09, '#2f8a3a');
      const sets = [['#ff5468', '#ffd23f'], ['#4d95ff', '#ffffff'], ['#33d17a', '#ffe14d'], ['#b979ff', '#ff8ad8'], ['#ff8a3d', '#fff3c4'], ['#ff5468', '#4d95ff']];
      [[0.2, 0.45, 0.11], [0.45, 0.3, 0.14], [0.72, 0.2, 0.1], [0.85, 0.55, 0.08], [0.33, 0.12, 0.06], [0.6, 0.55, 0.07]].forEach(([fx, fy, s], i) => balloon(c, w * fx, h * fy, h * s, sets[i]));
      c.strokeStyle = '#3a2357'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const x = w * (0.08 + i * 0.05), y = h * (0.1 + (i % 2) * 0.03); c.beginPath(); c.moveTo(x - 6, y); c.quadraticCurveTo(x - 3, y - 4, x, y); c.quadraticCurveTo(x + 3, y - 4, x + 6, y); c.stroke(); }
    },
  };
  const picCache = {};
  function picture(id, w, h) {
    const k = id + w + 'x' + h;
    if (!picCache[k]) {
      const cv = mkCanvas(w * RS, h * RS), c = cv.getContext('2d');
      c.scale(RS, RS);
      PAINT[id](c, w, h, rng(PICS.indexOf(id) * 977 + 31));
      picCache[k] = cv;
    }
    return picCache[k];
  }

  // =================== חלקי הפאזל ===================
  // צורת בליטה (סימטרית): נקודות לאורך הצלע u (0..1 סביב המרכז) והחוצה v
  const KNOB = [[0.37, 0], [0.42, 0, 0.44, 0.04, 0.40, 0.09], [0.33, 0.18, 0.40, 0.27, 0.50, 0.27], [0.60, 0.27, 0.67, 0.18, 0.60, 0.09], [0.56, 0.04, 0.58, 0, 0.63, 0]];
  function edgePts(x0, y0, x1, y1, sign, ks, shift) {
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, nx = uy, ny = -ux;
    const P = (u, v) => { const a = L / 2 + (u - 0.5) * ks + shift * ks; return [x0 + ux * a + nx * v * ks * sign, y0 + uy * a + ny * v * ks * sign]; };
    const out = [[x0, y0]];
    if (sign) {
      out.push(P(KNOB[0][0], KNOB[0][1]));
      let last = P(KNOB[0][0], KNOB[0][1]);
      for (let s = 1; s < KNOB.length; s++) {
        const k = KNOB[s], p1 = P(k[0], k[1]), p2 = P(k[2], k[3]), p3 = P(k[4], k[5]);
        for (let i = 1; i <= 8; i++) {
          const t = i / 8, a = (1 - t) ** 3, b = 3 * (1 - t) ** 2 * t, c = 3 * (1 - t) * t * t, d = t ** 3;
          out.push([a * last[0] + b * p1[0] + c * p2[0] + d * p3[0], a * last[1] + b * p1[1] + c * p2[1] + d * p3[1]]);
        }
        last = p3;
      }
    }
    out.push([x1, y1]);
    return out;
  }
  function makePuzzle(picId, diff, seed) {
    const [cols, rows] = GRIDS[diff], [BW, BH] = BOARD[diff];
    const pw = BW / cols, ph = BH / rows, ks = Math.min(pw, ph);
    const R = rng(seed);
    // סימן ומרכז לכל צלע פנימית
    const hE = [], vE = [];
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols; c++) hE.push({ s: R() < 0.5 ? 1 : -1, sh: (R() - 0.5) * 0.12 });
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols - 1; c++) vE.push({ s: R() < 0.5 ? 1 : -1, sh: (R() - 0.5) * 0.12 });
    const pic = picture(picId, BW, BH);
    const m = ks * 0.3 + 6;
    const pieces = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x0 = c * pw, y0 = r * ph, x1 = x0 + pw, y1 = y0 + ph;
      // כל צלע מחושבת בכיוון קבוע (משמאל לימין / מלמעלה למטה) כדי ששני השכנים יקבלו בדיוק אותה עקומה
      const top = r === 0 ? [[x0, y0], [x1, y0]] : edgePts(x0, y0, x1, y0, -hE[(r - 1) * cols + c].s, ks, hE[(r - 1) * cols + c].sh);
      const bot = r === rows - 1 ? [[x0, y1], [x1, y1]] : edgePts(x0, y1, x1, y1, -hE[r * cols + c].s, ks, hE[r * cols + c].sh);
      const left = c === 0 ? [[x0, y0], [x0, y1]] : edgePts(x0, y0, x0, y1, vE[r * (cols - 1) + c - 1].s, ks, vE[r * (cols - 1) + c - 1].sh);
      const right = c === cols - 1 ? [[x1, y0], [x1, y1]] : edgePts(x1, y0, x1, y1, vE[r * (cols - 1) + c].s, ks, vE[r * (cols - 1) + c].sh);
      const poly = top.concat(right.slice(1), bot.slice().reverse().slice(1), left.slice().reverse().slice(1));
      pieces.push({ i: pieces.length, r, c, hx: x0, hy: y0, poly, x: 0, y: 0, placed: false, edge: r === 0 || c === 0 || r === rows - 1 || c === cols - 1 });
    }
    // ציור כל חלק לקנבס משלו, עם צל ותבליט
    for (const P of pieces) {
      const cw = pw + 2 * m, chh = ph + 2 * m, cv = mkCanvas(cw * RS, chh * RS), c = cv.getContext('2d');
      c.scale(RS, RS); c.translate(m - P.hx, m - P.hy);
      const path = () => { c.beginPath(); P.poly.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
      c.save(); c.translate(2.5, 3.5); path(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill(); c.restore();
      c.save(); path(); c.clip();
      { const sx = Math.max(0, P.hx - m), sy = Math.max(0, P.hy - m), ex = Math.min(BW, P.hx + pw + m), ey = Math.min(BH, P.hy + ph + m); c.drawImage(pic, sx * RS, sy * RS, (ex - sx) * RS, (ey - sy) * RS, sx, sy, ex - sx, ey - sy); }
      c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.35)'; c.translate(1, 1); path(); c.stroke(); c.translate(-2, -2); c.strokeStyle = 'rgba(0,0,0,.28)'; path(); c.stroke();
      c.restore();
      path(); c.lineWidth = 1; c.strokeStyle = 'rgba(0,0,0,.4)'; c.stroke();
      P.cv = cv;
    }
    return { picId, diff, cols, rows, BW, BH, pw, ph, ks, m, pieces, pic };
  }

  // ----- מצב -----
  function layout(g, S) {
    const W = g.W, H = g.H, Z = S.Z;
    if (W >= H) {
      S.bx = Math.round((W - 70 - Z.BW) / 2); S.by = Math.round((H - Z.BH) / 2);
      S.btns = [{ id: 'eye', x: W - 66, y: H / 2 - 100, w: 58, h: 58, key: 'V' }, { id: 'tidy', x: W - 66, y: H / 2 - 29, w: 58, h: 58, key: 'T' }, { id: 'restart', x: W - 66, y: H / 2 + 42, w: 58, h: 58, key: 'R' }];
    } else {
      const k = Math.min(1, (W - 30) / Z.BW);
      S.bx = Math.round((W - Z.BW) / 2); S.by = Math.round((H - 80 - Z.BH) / 2);
      S.btns = [{ id: 'eye', x: W / 2 - 100, y: H - 72, w: 58, h: 58, key: 'V' }, { id: 'tidy', x: W / 2 - 29, y: H - 72, w: 58, h: 58, key: 'T' }, { id: 'restart', x: W / 2 + 42, y: H - 72, w: 58, h: 58, key: 'R' }];
      S.k = k;
    }
  }
  // פיזור החלקים סביב הלוח, כמה שפחות חפיפה
  function scatter(g, S, R) {
    const Z = S.Z, W = g.W, H = g.H, sw = Z.pw * 1.08 + 8, sh = Z.ph * 1.08 + 8;
    const slots = [];
    const free = (x, y) => {
      const pad = Z.ks * 0.18;
      if (x - pad < 4 || y - pad < 4 || x + Z.pw + pad > W - 4 || y + Z.ph + pad > H - 4) return false;
      if (x + Z.pw + pad > S.bx - 6 && x - pad < S.bx + Z.BW + 6 && y + Z.ph + pad > S.by - 6 && y - pad < S.by + Z.BH + 6) return false;
      for (const b of S.btns) if (x + Z.pw + pad > b.x - 8 && x - pad < b.x + b.w + 8 && y + Z.ph + pad > b.y - 8 && y - pad < b.y + b.h + 8) return false;
      return true;
    };
    for (let y = 6; y < H; y += sh) for (let x = 6; x < W; x += sw) if (free(x, y)) slots.push([x, y]);
    // משבצות נוספות בחפיפה חלקית אם אין מספיק מקום
    for (let y = 6 + sh / 2; y < H && slots.length < Z.pieces.length * 1.2; y += sh) for (let x = 6 + sw / 2; x < W; x += sw) if (free(x, y)) slots.push([x, y]);
    for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    const loose = Z.pieces.filter(p => !p.placed);
    // חלקי השפה קודם, כדי שיהיה קל להתחיל מהמסגרת
    loose.sort((a, b) => (b.edge - a.edge) || (R() - 0.5));
    loose.forEach((p, k) => {
      let s = slots[k % Math.max(1, slots.length)];
      if (!s || k >= slots.length) s = [R() * (W - Z.pw), R() < 0.5 ? R() * Math.max(10, S.by - Z.ph) : S.by + Z.BH + R() * Math.max(10, H - S.by - Z.BH - Z.ph)];
      p.tx = s[0] + (R() - 0.5) * 6; p.ty = s[1] + (R() - 0.5) * 6;
      if (S.instant) { p.x = p.tx; p.y = p.ty; }
    });
    S.z = loose.map(p => p.i);
  }
  function makeState(g, demo) {
    const picId = demo ? 'valley' : g.mode || 'valley', diff = demo ? 1 : g.diff || 0;
    const Z = makePuzzle(picId, diff, demo ? 5 : Math.floor(Math.random() * 1e9));
    const S = { Z, t: 0, time: 0, held: null, hand: { x: g.W / 2, y: g.H / 2 }, kbd: false, eye: 0, won: false, winT: 0, placed: 0, botT: 0, press: null, pressT: 0, hoverBtn: null, flash: new Float32Array(Z.pieces.length), demo, instant: true };
    layout(g, S);
    // מתחילים מהתמונה השלמה והחלקים עפים למקומות שלהם
    Z.pieces.forEach(p => { p.x = S.bx + p.hx; p.y = S.by + p.hy; });
    S.instant = false;
    scatter(g, S, demo ? rng(9) : Math.random);
    S.fly = demo ? 0 : 1;
    if (demo) { Z.pieces.forEach((p, k) => { if (k % 3) { p.placed = true; p.x = S.bx + p.hx; p.y = S.by + p.hy; } else { p.x = p.tx; p.y = p.ty; } }); S.z = Z.pieces.filter(p => !p.placed).map(p => p.i); }
    S.layer = mkCanvas(Z.BW * RS, Z.BH * RS);
    S.lctx = S.layer.getContext('2d');
    S.lctx.scale(RS, RS);
    Z.pieces.forEach(p => { if (p.placed) stamp(S, p); });
    S.placed = Z.pieces.filter(p => p.placed).length;
    return S;
  }
  // חלק שנכנס למקום מצויר פעם אחת לשכבת הלוח
  function stamp(S, p) {
    const Z = S.Z, c = S.lctx;
    c.save();
    c.beginPath(); p.poly.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath();
    c.save(); c.clip(); c.drawImage(Z.pic, 0, 0, Z.BW, Z.BH); c.restore();
    c.lineWidth = 0.8; c.strokeStyle = 'rgba(0,0,0,.18)'; c.stroke();
    c.restore();
  }
  const mmss = s => { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function hud(g) {
    if (g.demo) return;
    const S = g.s, b = g.getBest();
    g.hud([[g.t('pieces'), S.placed + '/' + S.Z.pieces.length], [g.t('time'), mmss(S.time)], b != null ? [g.t('best'), mmss(b)] : null]);
  }

  // ----- פעולות: לתפוס, להזיז, לשחרר (עכבר, מגע, מקלדת ובוט) -----
  function pieceAt(S, x, y) {
    const Z = S.Z, pad = Z.ks * 0.12;
    for (let k = S.z.length - 1; k >= 0; k--) {
      const p = Z.pieces[S.z[k]];
      if (x >= p.x - pad && x <= p.x + Z.pw + pad && y >= p.y - pad && y <= p.y + Z.ph + pad) return p;
    }
    return null;
  }
  function grab(g, p, x, y) {
    const S = g.s;
    if (S.won || !p || p.placed) return;
    S.held = { p, ox: x - p.x, oy: y - p.y };
    S.z = S.z.filter(i => i !== p.i); S.z.push(p.i);
    p.tx = p.x; p.ty = p.y;
    g.sfx('click', { p: 0.8 });
  }
  function moveHeld(S, x, y) {
    if (!S.held) return;
    const p = S.held.p, Z = S.Z;
    p.x = Math.max(-Z.pw * 0.5, Math.min(S.W - Z.pw * 0.5, x - S.held.ox));
    p.y = Math.max(-Z.ph * 0.5, Math.min(S.H - Z.ph * 0.5, y - S.held.oy));
    p.tx = p.x; p.ty = p.y;
  }
  function drop(g) {
    const S = g.s;
    if (!S.held) return;
    const p = S.held.p, Z = S.Z;
    S.held = null;
    const gx = S.bx + p.hx, gy = S.by + p.hy;
    if (Math.hypot(p.x - gx, p.y - gy) < Z.ks * 0.3) {
      p.placed = true; p.x = p.tx = gx; p.y = p.ty = gy;
      S.z = S.z.filter(i => i !== p.i);
      stamp(S, p);
      S.placed++; S.flash[p.i] = 1;
      g.sfx('place', { p: 0.9 + Math.random() * 0.25 });
      g.burst(gx + Z.pw / 2, gy + Z.ph / 2, { n: 10, color: ['#fff6b0', '#ffffff', '#ffd166'], speed: 2.4, life: 24, gravity: 0 });
      hud(g);
      if (S.placed === Z.pieces.length) win(g);
    } else g.sfx('move', { p: 0.7 });
  }
  function win(g) {
    const S = g.s;
    S.won = true; S.winT = 0;
    const secs = Math.max(1, Math.round(S.time));
    g.score = secs;
    if (!g.demo) g.end({ result: 'win', score: secs, title: g.t('done'), text: g.t('result', { t: mmss(secs), n: S.Z.pieces.length }), delay: 1800 });
  }
  function press(g, id) {
    const S = g.s;
    S.press = id; S.pressT = 8;
    if (id === 'restart') { g.sfx('click'); g.start(); }
    else if (id === 'eye') { S.eye = S.eye > 0 ? 0 : 1; g.sfx('click'); }
    else if (id === 'tidy') { if (S.held) drop(g); scatter(g, S, Math.random); g.sfx('whoosh'); }
  }
  const btnAt = (S, x, y) => S.btns.find(b => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4) || null;

  // ----- בוט לבדיקות: תופס חלק, מוביל אותו קרוב למקום ומשחרר -----
  function botStep(g) {
    const S = g.s;
    if (S.won || S.fly > 0.05) return;
    if (S.held) {
      const p = S.held.p, gx = S.bx + p.hx, gy = S.by + p.hy;
      const nx = p.x + (gx - p.x) * 0.5 + S.held.ox, ny = p.y + (gy - p.y) * 0.5 + S.held.oy;
      moveHeld(S, nx, ny);
      if (Math.hypot(p.x - gx, p.y - gy) < S.Z.ks * 0.1) drop(g);
      return;
    }
    if (++S.botT < 3) return;
    S.botT = 0;
    const p = S.Z.pieces[S.z[S.z.length - 1]];
    if (p) grab(g, p, p.x + S.Z.pw / 2, p.y + S.Z.ph / 2);
  }

  // ----- ציור -----
  function drawTable(g, ctx, W, H) {
    ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, '#3b6e5a'], [1, '#22473a']]); ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.035)'; ctx.lineWidth = 1;
    for (let y = 0; y < H; y += 6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + 3); ctx.stroke(); }
    ctx.fillStyle = rad(ctx, W / 2, H / 2, 40, Math.max(W, H) * 0.7, [[0, 'rgba(255,255,220,.08)'], [1, 'rgba(0,0,0,.3)']]); ctx.fillRect(0, 0, W, H);
  }
  function drawBoardArea(g, ctx, S) {
    const Z = S.Z;
    g.rr(ctx, S.bx - 10, S.by - 10 + 6, Z.BW + 20, Z.BH + 20, 14); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    g.rr(ctx, S.bx - 10, S.by - 10, Z.BW + 20, Z.BH + 20, 14); ctx.fillStyle = '#8a5a34'; ctx.fill();
    ctx.fillStyle = '#2c2420'; ctx.fillRect(S.bx, S.by, Z.BW, Z.BH);
    // תמונה חלשה כרמז + קווי רשת
    ctx.save(); ctx.globalAlpha = 0.16 + S.eye * 0.5; ctx.drawImage(Z.pic, S.bx, S.by, Z.BW, Z.BH); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1;
    for (let c = 1; c < Z.cols; c++) { ctx.beginPath(); ctx.moveTo(S.bx + c * Z.pw, S.by); ctx.lineTo(S.bx + c * Z.pw, S.by + Z.BH); ctx.stroke(); }
    for (let r = 1; r < Z.rows; r++) { ctx.beginPath(); ctx.moveTo(S.bx, S.by + r * Z.ph); ctx.lineTo(S.bx + Z.BW, S.by + r * Z.ph); ctx.stroke(); }
    ctx.drawImage(S.layer, S.bx, S.by, Z.BW, Z.BH);
    // הבהוב של חלק שנכנס
    for (const p of Z.pieces) if (S.flash[p.i] > 0) {
      ctx.save(); ctx.globalAlpha = S.flash[p.i] * 0.5; ctx.fillStyle = '#fff8c0';
      ctx.beginPath(); p.poly.forEach((q, k) => (k ? ctx.lineTo(S.bx + q[0], S.by + q[1]) : ctx.moveTo(S.bx + q[0], S.by + q[1]))); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    if (S.won) {
      const a = Math.max(0, Math.sin(Math.min(Math.PI, S.winT / 30)));
      ctx.save(); ctx.globalAlpha = a * 0.35; ctx.fillStyle = '#ffffff'; ctx.fillRect(S.bx, S.by, Z.BW, Z.BH); ctx.restore();
      ctx.save(); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 18 * a; ctx.strokeRect(S.bx - 2, S.by - 2, Z.BW + 4, Z.BH + 4); ctx.restore();
    }
  }
  function drawPieces(g, ctx, S) {
    const Z = S.Z, m = Z.m;
    for (const i of S.z) {
      const p = Z.pieces[i];
      const lift = S.held && S.held.p === p ? 1 : 0;
      const sc = 1 + lift * 0.05;
      const w = (Z.pw + 2 * m) * sc, h = (Z.ph + 2 * m) * sc;
      ctx.drawImage(p.cv, p.x - m - (sc - 1) * (Z.pw / 2 + m) - lift * 2, p.y - m - (sc - 1) * (Z.ph / 2 + m) - lift * 4, w, h);
    }
  }
  function drawIcon(g, ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'restart') {
      ctx.lineWidth = s * 0.13;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.34, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.34, ay = Math.sin(a) * s * 0.34;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.19, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.19); ctx.lineTo(ax - s * 0.03, ay + s * 0.12); ctx.closePath(); ctx.fill();
    } else if (id === 'eye') {
      ctx.lineWidth = s * 0.1;
      ctx.beginPath(); ctx.moveTo(-s * 0.42, 0); ctx.quadraticCurveTo(0, -s * 0.42, s * 0.42, 0); ctx.quadraticCurveTo(0, s * 0.42, -s * 0.42, 0); ctx.closePath(); ctx.stroke();
      circ(ctx, 0, 0, s * 0.14); ctx.fill();
    } else if (id === 'tidy') {
      ctx.lineWidth = s * 0.08;
      for (let k = 0; k < 4; k++) { const x0 = (k % 2 ? 0.04 : -0.36) * s, y0 = (k > 1 ? 0.04 : -0.36) * s; g.rr(ctx, x0, y0, s * 0.3, s * 0.3, s * 0.06); ctx.stroke(); }
    }
    ctx.restore();
  }
  function drawButton(g, ctx, S, b) {
    const hot = S.hoverBtn === b.id || (b.id === 'eye' && S.eye > 0), down = S.press === b.id && S.pressT > 0, dy = down ? 3 : 0;
    g.rr(ctx, b.x, b.y + 5, b.w, b.h, 16); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    g.rr(ctx, b.x, b.y + dy, b.w, b.h, 16);
    ctx.fillStyle = lin(ctx, 0, b.y, 0, b.y + b.h, [[0, hot ? '#fffdf2' : '#fff4d6'], [1, hot ? '#ffe0a0' : '#f0cf86']]); ctx.fill();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2.5; ctx.stroke();
    drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 5), b.w * 0.6, '#6b3f1d');
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 9 + dy, { size: 11, weight: 800, color: '#8a5a2b' });
  }
  function drawHand(g, ctx, S) {
    const x = S.hand.x, y = S.hand.y;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.lineTo(6, 16); ctx.lineTo(10, 25); ctx.lineTo(14, 23); ctx.lineTo(10, 14); ctx.lineTo(18, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  const T = {
    he: { title: 'פאזל', help: ['בחר תמונה וכמה חלקים (12 עד 100)', 'גרור כל חלק למקום שלו בלוח — כשהוא קרוב, הוא נצמד', 'העין מראה את התמונה המלאה, ו"סדר" מפזר את החלקים מחדש בלי ערימות', 'מקלדת: רווח תופס/משחרר חלק, חצים מזיזים אותו'], helpTouch: ['בחר תמונה וכמה חלקים (12 עד 100)', 'גרור באצבע כל חלק למקום שלו בלוח — כשהוא קרוב, הוא נצמד', 'העין מראה את התמונה המלאה, ו"סדר" מפזר את החלקים מחדש בלי ערימות'], mode: 'תמונה', difficulty: 'חלקים', easy: '12', medium: '24', hard: '48', d100: '100', pic_valley: 'עמק שמשי', pic_space: 'מסע בחלל', pic_reef: 'שונית אלמוגים', pic_desert: 'שקיעה במדבר', pic_snow: 'כפר בשלג', pic_balloons: 'כדורים פורחים', pieces: 'חלקים', done: 'הפאזל הושלם!', result: 'זמן: {t} · {n} חלקים' },
    en: { title: 'Jigsaw', help: ['Pick a picture and how many pieces (12 to 100)', 'Drag each piece to its place on the board — when it is close, it snaps in', 'The eye shows the whole picture, and "Tidy" spreads the pieces out again', 'Keys: Space grabs/drops a piece, arrows move it'], helpTouch: ['Pick a picture and how many pieces (12 to 100)', 'Drag each piece to its place on the board — when it is close, it snaps in', 'The eye shows the whole picture, and "Tidy" spreads the pieces out again'], mode: 'Picture', difficulty: 'Pieces', easy: '12', medium: '24', hard: '48', d100: '100', pic_valley: 'Sunny Valley', pic_space: 'Space Trip', pic_reef: 'Coral Reef', pic_desert: 'Desert Sunset', pic_snow: 'Snowy Village', pic_balloons: 'Balloon Festival', pieces: 'Pieces', done: 'Puzzle complete!', result: 'Time: {t} · {n} pieces' },
    ar: { title: 'أحجية الصور', help: ['اختر صورة وعدد القطع (من 12 إلى 100)', 'اسحب كل قطعة إلى مكانها على اللوح — عندما تقترب تثبت في مكانها', 'العين تُظهر الصورة كاملة، و"رتّب" يوزّع القطع من جديد', 'المفاتيح: المسافة تمسك/تفلت قطعة، والأسهم تحركها'], helpTouch: ['اختر صورة وعدد القطع (من 12 إلى 100)', 'اسحب كل قطعة إلى مكانها على اللوح — عندما تقترب تثبت في مكانها', 'العين تُظهر الصورة كاملة، و"رتّب" يوزّع القطع من جديد'], mode: 'الصورة', difficulty: 'القطع', easy: '12', medium: '24', hard: '48', d100: '100', pic_valley: 'الوادي المشمس', pic_space: 'رحلة في الفضاء', pic_reef: 'الشعاب المرجانية', pic_desert: 'غروب الصحراء', pic_snow: 'قرية الثلج', pic_balloons: 'مهرجان المناطيد', pieces: 'القطع', done: 'اكتملت الأحجية!', result: 'الوقت: {t} · {n} قطعة' },
    es: { title: 'Rompecabezas', help: ['Elige una imagen y cuántas piezas (de 12 a 100)', 'Arrastra cada pieza a su lugar: cuando está cerca, encaja sola', 'El ojo muestra la imagen completa y "Ordenar" vuelve a repartir las piezas', 'Teclas: Espacio agarra/suelta una pieza, las flechas la mueven'], helpTouch: ['Elige una imagen y cuántas piezas (de 12 a 100)', 'Arrastra cada pieza a su lugar: cuando está cerca, encaja sola', 'El ojo muestra la imagen completa y "Ordenar" vuelve a repartir las piezas'], mode: 'Imagen', difficulty: 'Piezas', easy: '12', medium: '24', hard: '48', d100: '100', pic_valley: 'Valle soleado', pic_space: 'Viaje espacial', pic_reef: 'Arrecife de coral', pic_desert: 'Atardecer en el desierto', pic_snow: 'Pueblo nevado', pic_balloons: 'Festival de globos', pieces: 'Piezas', done: '¡Rompecabezas completo!', result: 'Tiempo: {t} · {n} piezas' },
    fr: { title: 'Puzzle', help: ['Choisis une image et le nombre de pièces (de 12 à 100)', "Glisse chaque pièce à sa place : quand elle est proche, elle s'emboîte", "L'œil montre l'image entière et « Ranger » étale à nouveau les pièces", 'Touches : Espace attrape/lâche une pièce, les flèches la déplacent'], helpTouch: ['Choisis une image et le nombre de pièces (de 12 à 100)', "Glisse chaque pièce à sa place : quand elle est proche, elle s'emboîte", "L'œil montre l'image entière et « Ranger » étale à nouveau les pièces"], mode: 'Image', difficulty: 'Pièces', easy: '12', medium: '24', hard: '48', d100: '100', pic_valley: 'Vallée ensoleillée', pic_space: "Voyage dans l'espace", pic_reef: 'Récif de corail', pic_desert: 'Coucher de soleil au désert', pic_snow: 'Village sous la neige', pic_balloons: 'Fête des montgolfières', pieces: 'Pièces', done: 'Puzzle terminé !', result: 'Temps : {t} · {n} pièces' },
    pt: { title: 'Quebra-Cabeça', help: ['Escolha uma imagem e quantas peças (de 12 a 100)', 'Arraste cada peça para o lugar dela: quando está perto, ela encaixa', 'O olho mostra a imagem inteira e "Arrumar" espalha as peças de novo', 'Teclas: Espaço pega/solta uma peça, as setas a movem'], helpTouch: ['Escolha uma imagem e quantas peças (de 12 a 100)', 'Arraste cada peça para o lugar dela: quando está perto, ela encaixa', 'O olho mostra a imagem inteira e "Arrumar" espalha as peças de novo'], mode: 'Imagem', difficulty: 'Peças', easy: '12', medium: '24', hard: '48', d100: '100', pic_valley: 'Vale ensolarado', pic_space: 'Viagem espacial', pic_reef: 'Recife de coral', pic_desert: 'Pôr do sol no deserto', pic_snow: 'Vila na neve', pic_balloons: 'Festival de balões', pieces: 'Peças', done: 'Quebra-cabeça completo!', result: 'Tempo: {t} · {n} peças' },
    ru: { title: 'Пазл', help: ['Выбери картинку и число деталей (от 12 до 100)', 'Перетащи каждую деталь на её место — рядом с ним она защёлкнется', 'Глаз показывает всю картинку, а «Разложить» снова раскладывает детали', 'Клавиши: пробел берёт/кладёт деталь, стрелки двигают её'], helpTouch: ['Выбери картинку и число деталей (от 12 до 100)', 'Перетащи каждую деталь на её место — рядом с ним она защёлкнется', 'Глаз показывает всю картинку, а «Разложить» снова раскладывает детали'], mode: 'Картинка', difficulty: 'Детали', easy: '12', medium: '24', hard: '48', d100: '100', pic_valley: 'Солнечная долина', pic_space: 'Космическое путешествие', pic_reef: 'Коралловый риф', pic_desert: 'Закат в пустыне', pic_snow: 'Снежная деревня', pic_balloons: 'Фестиваль шаров', pieces: 'Детали', done: 'Пазл собран!', result: 'Время: {t} · деталей: {n}' },
    de: { title: 'Puzzle', help: ['Wähle ein Bild und wie viele Teile (12 bis 100)', 'Zieh jedes Teil an seinen Platz – wenn es nah ist, rastet es ein', 'Das Auge zeigt das ganze Bild, „Ordnen" verteilt die Teile neu', 'Tasten: Leertaste nimmt/legt ein Teil, Pfeile bewegen es'], helpTouch: ['Wähle ein Bild und wie viele Teile (12 bis 100)', 'Zieh jedes Teil an seinen Platz – wenn es nah ist, rastet es ein', 'Das Auge zeigt das ganze Bild, „Ordnen" verteilt die Teile neu'], mode: 'Bild', difficulty: 'Teile', easy: '12', medium: '24', hard: '48', d100: '100', pic_valley: 'Sonniges Tal', pic_space: 'Weltraumreise', pic_reef: 'Korallenriff', pic_desert: 'Wüstensonnenuntergang', pic_snow: 'Dorf im Schnee', pic_balloons: 'Ballonfest', pieces: 'Teile', done: 'Puzzle fertig!', result: 'Zeit: {t} · {n} Teile' },
  };

  GK.register('jigsaw', {
    get w() { return PORT() ? 600 : 880; },
    get h() { return PORT() ? 860 : 620; },
    bg: '#22473a', accent: '#ffd166',
    modes: PICS.map(id => ({ id, label: 'pic_' + id })),
    diffs: ['easy', 'medium', 'hard', 'd100'],
    lowerIsBetter: true,
    fmt: v => mmss(v),
    text: T,

    init(g) {
      g.s = makeState(g, g.demo);
      g.s.W = g.W; g.s.H = g.H;
      g.score = 0;
      hud(g);
    },
    step(g) {
      const S = g.s;
      S.t++;
      if (S.pressT > 0) S.pressT--;
      if (S.eye > 0 && S.eye < 1) S.eye = 0;
      for (let i = 0; i < S.flash.length; i++) if (S.flash[i] > 0) S.flash[i] = Math.max(0, S.flash[i] - 0.05);
      // חלקים עפים למקום הפיזור
      if (S.fly > 0) S.fly = Math.max(0, S.fly - 0.02);
      for (const i of S.z) {
        const p = S.Z.pieces[i];
        if (S.held && S.held.p === p) continue;
        p.x += (p.tx - p.x) * 0.16; p.y += (p.ty - p.y) * 0.16;
      }
      if (!S.won && S.fly < 0.6) { S.time += 1 / 60; if (S.t % 30 === 0) hud(g); }
      // יד המקלדת
      if (S.kbd) {
        const a = g.axis(), sp = g.key('ShiftLeft') || g.key('ShiftRight') ? 9 : 5;
        if (a.x || a.y) { S.hand.x = Math.max(0, Math.min(g.W, S.hand.x + a.x * sp)); S.hand.y = Math.max(0, Math.min(g.H, S.hand.y + a.y * sp)); moveHeld(S, S.hand.x, S.hand.y); }
      }
      if (S.won) {
        S.winT++;
        if (S.winT % 7 === 0 && S.winT < 90) g.burst(S.bx + Math.random() * S.Z.BW, S.by + Math.random() * S.Z.BH, { n: 18, color: ['#ff5468', '#4d95ff', '#33d17a', '#ffcf33', '#ffffff'], speed: 4, life: 45, gravity: 0.08 });
      }
    },
    idle(g) { const S = g.s; if (S) { S.t++; for (const i of S.z) { const p = S.Z.pieces[i]; p.x += (p.tx - p.x) * 0.1; p.y += (p.ty - p.y) * 0.1; } } },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (c.startsWith('Arrow') || /^Key[WASD]$/.test(c)) { if (!S.kbd) { S.kbd = true; if (!S.held) { S.hand.x = g.W / 2; S.hand.y = g.H / 2; } } return; }
      if (e.repeat) return;
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') {
        S.kbd = true;
        if (S.held) { drop(g); return; }
        let p = pieceAt(S, S.hand.x, S.hand.y);
        if (!p && S.z.length) {
          // אין חלק מתחת ליד: מביאים את החלק העליון אל היד
          p = S.Z.pieces[S.z[S.z.length - 1]];
          p.x = p.tx = S.hand.x - S.Z.pw / 2; p.y = p.ty = S.hand.y - S.Z.ph / 2;
        }
        if (p) grab(g, p, S.hand.x, S.hand.y);
      } else if (c === 'KeyV') press(g, 'eye');
      else if (c === 'KeyT') press(g, 'tidy');
      else if (c === 'KeyR') press(g, 'restart');
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        if (p.kind === 'mouse') S.kbd = false;
        const b = btnAt(S, p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        if (S.held && p.down) moveHeld(S, p.x, p.y);
        return;
      }
      if (type === 'down') {
        const b = btnAt(S, p.x, p.y);
        if (b) { press(g, b.id); return; }
        const pc = pieceAt(S, p.x, p.y);
        if (pc) grab(g, pc, p.x, p.y);
        return;
      }
      if (type === 'up' && S.held) { moveHeld(S, p.x, p.y); drop(g); }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawTable(g, ctx, g.W, g.H);
      drawBoardArea(g, ctx, S);
      drawPieces(g, ctx, S);
      if (!g.demo) for (const b of S.btns) drawButton(g, ctx, S, b);
      if (S.kbd && g.state === 'play') drawHand(g, ctx, S);
    },

    cover(ctx, w, h, k) {
      drawTable(k, ctx, w, h);
      const Z = makePuzzle('balloons', 1, 11);
      const bx = 230, by = 60, sc = 1.1;
      ctx.save(); ctx.translate(bx, by); ctx.scale(sc, sc);
      k.rr(ctx, -10, -4, Z.BW + 20, Z.BH + 20, 14); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
      k.rr(ctx, -10, -10, Z.BW + 20, Z.BH + 20, 14); ctx.fillStyle = '#8a5a34'; ctx.fill();
      ctx.fillStyle = '#2c2420'; ctx.fillRect(0, 0, Z.BW, Z.BH);
      const R = rng(4);
      const out = new Set([5, 10, 14, 17, 19, 22, 23]);
      ctx.globalAlpha = 0.18; ctx.drawImage(Z.pic, 0, 0, Z.BW, Z.BH); ctx.globalAlpha = 1;
      Z.pieces.forEach(p => { if (!out.has(p.i)) ctx.drawImage(p.cv, p.hx - Z.m, p.hy - Z.m, Z.pw + 2 * Z.m, Z.ph + 2 * Z.m); });
      ctx.restore();
      // חלקים בחוץ, קצת מסובבים
      const spots = [[60, 90, -0.2], [110, 300, 0.15], [40, 420, -0.1], [w - 150, 380, 0.2], [w - 110, 120, -0.15], [140, 180, 0.08], [w - 200, 250, 0.1]];
      [...out].forEach((i, n) => {
        const p = Z.pieces[i], s = spots[n % spots.length];
        ctx.save(); ctx.translate(s[0], s[1]); ctx.rotate(s[2]); ctx.scale(sc, sc);
        ctx.drawImage(p.cv, -Z.m - Z.pw / 2, -Z.m - Z.ph / 2, Z.pw + 2 * Z.m, Z.ph + 2 * Z.m);
        ctx.restore();
      });
    },
    destroy(g) { for (const k in picCache) delete picCache[k]; if (g.s) { g.s.layer = null; g.s.Z = null; } },
  });
})();
