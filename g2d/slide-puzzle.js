// ============================================================
//  פסיפס מחליק — משחק 2D של URotation (המנוע: g2d/kit.js)
//  תמונה צבעונית נחתכת לאריחים ומתערבבת. מחליקים אריחים אל המשבצת הריקה
//  עד שהתמונה חוזרת. 24 שלבים: 3×3, 4×4 ו-5×5, ושמונה תמונות שמצוירות בקוד.
//  הערבוב הוא הליכה אקראית של המשבצת הריקה מהמצב הפתור, ולכן תמיד יש פתרון.
// ============================================================
(function () {
  'use strict';
  const LEVELS = 24, PICS = 8;
  const SIZE = lv => (lv <= 8 ? 3 : lv <= 16 ? 4 : 5);
  const WALK = { 3: 34, 4: 90, 5: 170 };
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const portrait = () => typeof innerWidth === 'number' && innerHeight > innerWidth * 1.05;
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // =================== התמונות (מצוירות בריבוע 100×100) ===================
  function circ(ctx, x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }
  function ell(ctx, x, y, rx, ry, rot, col) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }
  function poly(ctx, pts, col) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); }
  function lin(ctx, y0, y1, stops) { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; }
  function cloud(ctx, x, y, s, col) { circ(ctx, x, y, 6 * s, col); circ(ctx, x + 7 * s, y - 3 * s, 7 * s, col); circ(ctx, x + 14 * s, y, 6 * s, col); ctx.fillRect(x, y, 14 * s, 6 * s); }
  function bird(ctx, x, y, s) { ctx.beginPath(); ctx.moveTo(x - 4 * s, y - 2 * s); ctx.quadraticCurveTo(x - 2 * s, y - 3 * s, x, y); ctx.quadraticCurveTo(x + 2 * s, y - 3 * s, x + 4 * s, y - 2 * s); ctx.stroke(); }

  const PIC = [
    // 0 שקיעה בים עם סירת מפרש
    ctx => {
      ctx.fillStyle = lin(ctx, 0, 62, ['#5b3f9e', '#ff6f91', '#ffb36b', '#ffe29a']); ctx.fillRect(0, 0, 100, 62);
      circ(ctx, 52, 60, 20, '#fff1a8'); circ(ctx, 52, 60, 15, '#ffd25a');
      cloud(ctx, 10, 20, 1.1, 'rgba(255,210,220,.8)'); cloud(ctx, 66, 12, 0.9, 'rgba(255,220,230,.75)');
      ctx.fillStyle = lin(ctx, 60, 100, ['#ff9a7a', '#3c6fb4', '#1b3b74']); ctx.fillRect(0, 60, 100, 40);
      ctx.fillStyle = 'rgba(255,235,160,.75)';
      for (let i = 0; i < 6; i++) ctx.fillRect(52 - (14 - i * 2), 64 + i * 5, (14 - i * 2) * 2, 1.6);
      poly(ctx, [16, 72, 40, 72, 36, 79, 20, 79], '#7a3e1d');
      poly(ctx, [28, 44, 28, 70, 40, 70], '#ffffff'); poly(ctx, [27, 48, 27, 70, 18, 70], '#ffe3c7');
      ctx.fillStyle = '#5a2c12'; ctx.fillRect(27.3, 42, 1.4, 30);
      poly(ctx, [28.7, 42, 34, 44, 28.7, 46], '#e84a5f');
      ctx.strokeStyle = '#3a2444'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      bird(ctx, 70, 30, 1.2); bird(ctx, 80, 36, 0.9); bird(ctx, 62, 38, 0.8);
    },
    // 1 הרים מושלגים ואגם
    ctx => {
      ctx.fillStyle = lin(ctx, 0, 70, ['#4fa9ff', '#a8dcff', '#e8f7ff']); ctx.fillRect(0, 0, 100, 70);
      circ(ctx, 80, 18, 12, 'rgba(255,240,150,.5)'); circ(ctx, 80, 18, 8, '#ffe066');
      cloud(ctx, 8, 16, 0.9, '#ffffff'); cloud(ctx, 46, 10, 0.7, '#f4fbff');
      poly(ctx, [-5, 70, 28, 22, 60, 70], '#7b6fa8'); poly(ctx, [28, 22, 20, 34, 25, 32, 29, 37, 33, 31, 36, 34], '#ffffff');
      poly(ctx, [30, 70, 66, 14, 105, 70], '#9286c4'); poly(ctx, [66, 14, 56, 29, 62, 27, 66, 32, 71, 26, 76, 29], '#ffffff');
      poly(ctx, [-5, 70, 0, 58, 20, 52, 45, 60, 70, 54, 100, 58, 105, 70], '#4caf50');
      ctx.fillStyle = lin(ctx, 68, 100, ['#5cc0ff', '#2c7bd6']); ctx.fillRect(0, 70, 100, 30);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 5; i++) ctx.fillRect(10 + i * 18, 76 + (i % 2) * 8, 10, 1.3);
      for (const [x, s] of [[8, 1], [16, 0.8], [86, 1.1], [94, 0.8]]) { ctx.fillStyle = '#5b3a1e'; ctx.fillRect(x - 1, 68, 2, 5 * s); poly(ctx, [x - 6 * s, 69, x, 52 - 4 * s, x + 6 * s, 69], '#1f7a3a'); poly(ctx, [x - 4.5 * s, 62, x, 50 - 4 * s, x + 4.5 * s, 62], '#2a9447'); }
      poly(ctx, [0, 100, 0, 88, 20, 92, 40, 100], '#3f9a45'); poly(ctx, [60, 100, 80, 90, 100, 86, 100, 100], '#3f9a45');
    },
    // 2 שועל חייכן בין פרחים
    ctx => {
      ctx.fillStyle = lin(ctx, 0, 100, ['#bff0a0', '#6cc76a']); ctx.fillRect(0, 0, 100, 100);
      for (let i = 0; i < 14; i++) { const x = (i * 37) % 100, y = 8 + (i * 53) % 90; for (let k = 0; k < 5; k++) { const a = k * 1.256; circ(ctx, x + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2, 1.8, i % 2 ? '#ffffff' : '#ff9ec7'); } circ(ctx, x, y, 1.4, '#ffd23f'); }
      poly(ctx, [22, 38, 26, 8, 44, 30], '#e8692a'); poly(ctx, [78, 38, 74, 8, 56, 30], '#e8692a');
      poly(ctx, [26, 33, 28, 15, 39, 30], '#3a2014'); poly(ctx, [74, 33, 72, 15, 61, 30], '#3a2014');
      ell(ctx, 50, 50, 32, 25, 0, '#f07a32');
      poly(ctx, [19, 50, 81, 50, 66, 76, 50, 88, 34, 76], '#f07a32');
      poly(ctx, [21, 56, 36, 61, 50, 62, 64, 61, 79, 56, 64, 76, 50, 87, 36, 76], '#fff6ec');
      ell(ctx, 38, 48, 4, 5, 0, '#2a1a10'); ell(ctx, 62, 48, 4, 5, 0, '#2a1a10');
      circ(ctx, 39.3, 46.5, 1.4, '#ffffff'); circ(ctx, 63.3, 46.5, 1.4, '#ffffff');
      ell(ctx, 50, 72, 5, 3.6, 0, '#2a1a10'); circ(ctx, 48.6, 71, 1, '#ffffff');
      ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(50, 75); ctx.lineTo(50, 78); ctx.moveTo(45.5, 78); ctx.quadraticCurveTo(50, 82, 54.5, 78); ctx.stroke();
      ell(ctx, 31, 62, 4, 2.5, 0, 'rgba(255,120,140,.45)'); ell(ctx, 69, 62, 4, 2.5, 0, 'rgba(255,120,140,.45)');
    },
    // 3 ינשוף על ענף בלילה
    ctx => {
      ctx.fillStyle = lin(ctx, 0, 100, ['#101a4a', '#2b3a86', '#4a4fa6']); ctx.fillRect(0, 0, 100, 100);
      for (let i = 0; i < 24; i++) circ(ctx, (i * 41) % 100, (i * 29) % 60, 0.5 + (i % 3) * 0.4, '#fff8d0');
      circ(ctx, 80, 18, 12, '#fff1b8'); circ(ctx, 86, 14, 11, '#152059');
      ctx.fillStyle = '#6b4120'; ctx.beginPath(); ctx.moveTo(0, 80); ctx.quadraticCurveTo(50, 72, 100, 82); ctx.lineTo(100, 89); ctx.quadraticCurveTo(50, 80, 0, 88); ctx.fill();
      ell(ctx, 82, 74, 6, 3, -0.4, '#3fae5a'); ell(ctx, 14, 78, 6, 3, 0.4, '#3fae5a');
      poly(ctx, [30, 30, 32, 16, 40, 26], '#8a5a34'); poly(ctx, [70, 30, 68, 16, 60, 26], '#8a5a34');
      ell(ctx, 50, 54, 22, 26, 0, '#8a5a34');
      ell(ctx, 50, 62, 14, 16, 0, '#e8c89a');
      ctx.strokeStyle = '#b08a5a'; ctx.lineWidth = 1;
      for (let r = 0; r < 3; r++) for (let k = -1; k <= 1; k++) { const x = 50 + k * 7, y = 58 + r * 6; ctx.beginPath(); ctx.moveTo(x - 2.5, y); ctx.lineTo(x, y + 2); ctx.lineTo(x + 2.5, y); ctx.stroke(); }
      circ(ctx, 40, 40, 10, '#f4e6c8'); circ(ctx, 60, 40, 10, '#f4e6c8');
      circ(ctx, 40, 40, 7, '#ffcc33'); circ(ctx, 60, 40, 7, '#ffcc33');
      circ(ctx, 40, 40, 4, '#1a1a2a'); circ(ctx, 60, 40, 4, '#1a1a2a');
      circ(ctx, 41.5, 38.5, 1.4, '#ffffff'); circ(ctx, 61.5, 38.5, 1.4, '#ffffff');
      poly(ctx, [46, 47, 54, 47, 50, 54], '#ff9a2e');
      ell(ctx, 30, 58, 6, 14, 0.25, '#6e4420'); ell(ctx, 70, 58, 6, 14, -0.25, '#6e4420');
      ctx.fillStyle = '#ff9a2e'; for (const x of [43, 47, 53, 57]) ctx.fillRect(x - 1, 78, 2, 4);
    },
    // 4 דג סגול-צהוב מתחת לים
    ctx => {
      ctx.fillStyle = lin(ctx, 0, 100, ['#5fd4f0', '#1f8fd0', '#0d4d8f']); ctx.fillRect(0, 0, 100, 100);
      ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 4; i++) poly(ctx, [10 + i * 24, 0, 18 + i * 24, 0, 6 + i * 24 + 12, 100, i * 24, 100], 'rgba(255,255,255,.08)');
      ctx.fillStyle = lin(ctx, 84, 100, ['#f3d79a', '#d8b06a']); ctx.beginPath(); ctx.moveTo(0, 88); ctx.quadraticCurveTo(50, 80, 100, 90); ctx.lineTo(100, 100); ctx.lineTo(0, 100); ctx.fill();
      ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      for (const [x, h, c] of [[10, 34, '#2fbf71'], [16, 24, '#1f9e5a'], [88, 38, '#2fbf71'], [94, 26, '#1f9e5a']]) { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x, 92); ctx.bezierCurveTo(x + 5, 92 - h * 0.3, x - 5, 92 - h * 0.6, x + 2, 92 - h); ctx.stroke(); }
      circ(ctx, 30, 90, 4, '#ff7aa8'); circ(ctx, 70, 91, 3, '#ffb14a');
      poly(ctx, [78, 50, 94, 36, 92, 64], '#9b5de5');
      ell(ctx, 52, 50, 30, 22, 0, '#ffd23f');
      ctx.save(); ctx.beginPath(); ctx.ellipse(52, 50, 30, 22, 0, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#9b5de5'; ctx.fillRect(56, 20, 7, 60); ctx.fillRect(70, 20, 6, 60);
      ctx.restore();
      poly(ctx, [44, 30, 58, 18, 64, 32], '#9b5de5'); poly(ctx, [46, 70, 58, 82, 62, 68], '#9b5de5');
      circ(ctx, 36, 46, 6, '#ffffff'); circ(ctx, 35, 46, 3.4, '#1a1a2a'); circ(ctx, 34, 44.6, 1.2, '#ffffff');
      ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(28, 56, 4, -0.2, 1.2); ctx.stroke();
      for (const [x, y, r] of [[20, 30, 3], [16, 20, 2], [22, 12, 1.5], [82, 20, 2.4], [86, 10, 1.6]]) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); circ(ctx, x - r * 0.35, y - r * 0.35, r * 0.25, '#ffffff'); }
    },
    // 5 חתול אפור על רקע נקודות
    ctx => {
      ctx.fillStyle = '#ffd6e6'; ctx.fillRect(0, 0, 100, 100);
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) circ(ctx, x * 20 + (y % 2) * 10, y * 20, 3, '#ffb8d2');
      poly(ctx, [20, 40, 22, 8, 46, 26], '#8d95a8'); poly(ctx, [80, 40, 78, 8, 54, 26], '#8d95a8');
      poly(ctx, [25, 34, 26, 15, 40, 26], '#ffb0c8'); poly(ctx, [75, 34, 74, 15, 60, 26], '#ffb0c8');
      ell(ctx, 50, 56, 36, 32, 0, '#9aa2b5');
      ctx.fillStyle = '#7a8296'; ctx.fillRect(46, 25, 2.5, 10); ctx.fillRect(51.5, 25, 2.5, 10); ctx.fillRect(41, 27, 2.5, 8); ctx.fillRect(56.5, 27, 2.5, 8);
      ell(ctx, 50, 70, 16, 12, 0, '#e8ebf2');
      ell(ctx, 36, 50, 7, 8, 0, '#ffffff'); ell(ctx, 64, 50, 7, 8, 0, '#ffffff');
      ell(ctx, 36, 51, 5, 6.5, 0, '#5ccf7a'); ell(ctx, 64, 51, 5, 6.5, 0, '#5ccf7a');
      ell(ctx, 36, 51, 1.8, 5, 0, '#1a1a2a'); ell(ctx, 64, 51, 1.8, 5, 0, '#1a1a2a');
      circ(ctx, 37.5, 48.5, 1.3, '#ffffff'); circ(ctx, 65.5, 48.5, 1.3, '#ffffff');
      poly(ctx, [46, 63, 54, 63, 50, 67.5], '#ff7aa0');
      ctx.strokeStyle = '#4a4f60'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(50, 67.5); ctx.lineTo(50, 70); ctx.moveTo(44, 71); ctx.quadraticCurveTo(47, 74, 50, 70); ctx.quadraticCurveTo(53, 74, 56, 71); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
      for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(50 + s * 12, 68 + k * 2); ctx.lineTo(50 + s * 30, 64 + k * 5); ctx.stroke(); }
      ell(ctx, 26, 64, 5, 3, 0, 'rgba(255,130,160,.5)'); ell(ctx, 74, 64, 5, 3, 0, 'rgba(255,130,160,.5)');
    },
    // 6 כדורים פורחים מעל גבעות
    ctx => {
      ctx.fillStyle = lin(ctx, 0, 100, ['#7ed0ff', '#d4f0ff']); ctx.fillRect(0, 0, 100, 100);
      cloud(ctx, 6, 30, 1, '#ffffff'); cloud(ctx, 66, 62, 1.2, '#ffffff'); cloud(ctx, 40, 12, 0.7, '#ffffff');
      poly(ctx, [0, 100, 0, 78, 30, 70, 60, 80, 60, 100], '#6ccf5b'); poly(ctx, [40, 100, 70, 74, 100, 70, 100, 100], '#4db84a');
      ctx.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) circ(ctx, 8 + i * 12, 88 + (i % 2) * 5, 1.2, i % 2 ? '#ff6b9d' : '#ffe14d');
      const balloon = (x, y, r, a, b) => {
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(x, y + r * 1.35); ctx.closePath(); ctx.clip();
        ctx.fillStyle = a; ctx.fillRect(x - r, y - r, r * 2, r * 2.5);
        ctx.fillStyle = b; for (let k = -2; k <= 2; k += 2) ctx.fillRect(x + k * r * 0.3 - r * 0.15, y - r, r * 0.3, r * 2.5);
        ctx.restore();
        ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x - r * 0.35, y + r * 1.25); ctx.lineTo(x - r * 0.3, y + r * 1.7); ctx.moveTo(x + r * 0.35, y + r * 1.25); ctx.lineTo(x + r * 0.3, y + r * 1.7); ctx.stroke();
        ctx.fillStyle = '#a0703a'; ctx.fillRect(x - r * 0.32, y + r * 1.7, r * 0.64, r * 0.45);
      };
      balloon(30, 38, 14, '#ff5d73', '#ffd23f'); balloon(70, 26, 11, '#4f7bff', '#7fe0ff'); balloon(82, 54, 7, '#7bd65a', '#fff27a');
    },
    // 7 צפרדע על עלה בבריכה
    ctx => {
      ctx.fillStyle = lin(ctx, 0, 100, ['#5ad1c0', '#2a9a9a', '#1d6f82']); ctx.fillRect(0, 0, 100, 100);
      ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse((i * 31) % 100, 10 + (i * 23) % 80, 6, 2, 0, 0, Math.PI * 2); ctx.stroke(); }
      const pad = (x, y, r) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, 0.35, Math.PI * 2 - 0.1); ctx.closePath(); ctx.fillStyle = '#3fb04f'; ctx.fill(); ctx.strokeStyle = '#2b8a3a'; ctx.lineWidth = 0.8; for (let k = 0; k < 6; k++) { const a = 0.6 + k * 0.95; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); ctx.stroke(); } };
      pad(14, 20, 10); pad(84, 82, 11); pad(50, 72, 26);
      for (let k = 0; k < 6; k++) { const a = k * 1.047; ell(ctx, 16 + Math.cos(a) * 4, 18 + Math.sin(a) * 4, 4, 2, a, '#ff8ac0'); } circ(ctx, 16, 18, 2, '#ffe14d');
      ell(ctx, 50, 62, 20, 15, 0, '#7ad04f');
      ell(ctx, 32, 70, 8, 5, 0.4, '#6cc244'); ell(ctx, 68, 70, 8, 5, -0.4, '#6cc244');
      ell(ctx, 50, 66, 12, 8, 0, '#d8f5a0');
      circ(ctx, 39, 47, 8, '#7ad04f'); circ(ctx, 61, 47, 8, '#7ad04f');
      circ(ctx, 39, 46, 5.5, '#ffffff'); circ(ctx, 61, 46, 5.5, '#ffffff');
      circ(ctx, 40, 47, 3, '#1a1a2a'); circ(ctx, 62, 47, 3, '#1a1a2a'); circ(ctx, 41, 45.6, 1, '#ffffff'); circ(ctx, 63, 45.6, 1, '#ffffff');
      ctx.strokeStyle = '#2a5a1a'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(50, 56, 9, 0.35, Math.PI - 0.35); ctx.stroke();
      ell(ctx, 38, 60, 3, 2, 0, 'rgba(255,120,150,.5)'); ell(ctx, 62, 60, 3, 2, 0, 'rgba(255,120,150,.5)');
    },
  ];
  const picCache = {};
  function picCanvas(idx) {
    if (picCache[idx] !== undefined) return picCache[idx];
    let cv = null;
    try {
      cv = document.createElement('canvas'); cv.width = 600; cv.height = 600;
      const c = cv.getContext('2d');
      c.scale(6, 6); PIC[idx](c);
    } catch (e) { cv = null; }
    picCache[idx] = cv;
    return cv;
  }
  // אריח מקור (sx,sy בגודל ss ביחידות של 0..1) אל ריבוע ביעד
  function drawPiece(ctx, idx, sx, sy, ss, x, y, s) {
    const cv = picCanvas(idx);
    if (cv) { ctx.drawImage(cv, sx * 600, sy * 600, ss * 600, ss * 600, x, y, s, s); return; }
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, s, s); ctx.clip();
    const k = s / (ss * 100); ctx.translate(x - sx * 100 * k, y - sy * 100 * k); ctx.scale(k, k); PIC[idx](ctx);
    ctx.restore();
  }

  // =================== לוח ===================
  function build(n, seed, steps) {
    const N = n * n, board = new Int16Array(N);
    for (let i = 0; i < N - 1; i++) board[i] = i;
    board[N - 1] = -1;
    const R = rng(seed);
    let e = N - 1, prev = -1;
    const path = [];
    for (let a = 0; a < steps * 4 && path.length < steps; a++) {
      const ex = e % n, ey = (e / n) | 0, opts = [];
      for (let d = 0; d < 4; d++) { const nx = ex + DX[d], ny = ey + DY[d]; if (nx >= 0 && ny >= 0 && nx < n && ny < n && ny * n + nx !== prev) opts.push(ny * n + nx); }
      const c = opts[Math.floor(R() * opts.length)];
      board[e] = board[c]; board[c] = -1;
      path.push(e); prev = e; e = c;
    }
    return { n, board, empty: e, path, par: path.length };
  }
  const levelPuzzle = lv => { const n = SIZE(lv); return Object.assign(build(n, 333 + lv * 977, WALK[n]), { pic: (lv - 1) % PICS }); };
  const solved = S => { for (let i = 0; i < S.N - 1; i++) if (S.board[i] !== i) return false; return true; };
  const manhattan = S => { let d = 0; for (let i = 0; i < S.N; i++) { const t = S.board[i]; if (t < 0) continue; d += Math.abs(t % S.n - i % S.n) + Math.abs(((t / S.n) | 0) - ((i / S.n) | 0)); } return d; };

  function makeState(g, P, demo) {
    const N = P.n * P.n;
    const S = {
      P, n: P.n, N, pic: P.pic, board: Int16Array.from(P.board), empty: P.empty, path: P.path.slice(),
      px: new Float32Array(N), py: new Float32Array(N), bump: new Float32Array(N),
      moves: 0, hints: 0, hintCell: -1, hintT: 0, nums: P.n >= 4, peek: 0, kbd: false, hover: -1, hoverBtn: null, press: null, pressT: 0,
      won: false, winT: 0, t: 0, botT: 0, intro: demo ? 99 : 0, time: 0,
    };
    for (let i = 0; i < N; i++) { const tl = S.board[i]; if (tl >= 0) { S.px[tl] = i % S.n; S.py[tl] = (i / S.n) | 0; } }
    layout(g, S);
    return S;
  }
  function layout(g, S) {
    const W = g.W, H = g.H, n = S.n;
    if (W >= H) {
      const side = 160;
      S.bs = Math.floor(Math.min(W - side - 70, H - 70)); S.c = S.bs / n;
      S.bx = Math.round((W - side - S.bs) / 2 + 12); S.by = Math.round((H - S.bs) / 2 + 4);
      const sx = Math.round((S.bx + S.bs + 20 + W) / 2);
      S.thumb = { x: sx - 55, y: S.by - 4, w: 110, h: 110 };
      S.btns = [
        { id: 'hint', x: sx - 40, y: S.by + 134, w: 80, h: 80, key: 'H' },
        { id: 'nums', x: sx - 40, y: S.by + 230, w: 80, h: 80, key: 'N' },
        { id: 'restart', x: sx - 40, y: S.by + 326, w: 80, h: 80, key: 'R' },
      ];
    } else {
      S.bs = Math.floor(Math.min(W - 50, H - 260)); S.c = S.bs / n;
      S.bx = Math.round((W - S.bs) / 2); S.by = Math.round(36 + (H - 260 - S.bs) / 2);
      const y = S.by + S.bs + 50;
      S.thumb = { x: W / 2 - 230, y: y, w: 100, h: 100 };
      S.btns = [
        { id: 'hint', x: W / 2 - 100, y: y + 10, w: 80, h: 80, key: 'H' },
        { id: 'nums', x: W / 2, y: y + 10, w: 80, h: 80, key: 'N' },
        { id: 'restart', x: W / 2 + 100, y: y + 10, w: 80, h: 80, key: 'R' },
      ];
    }
  }
  const cellAt = (S, x, y) => {
    const cx = Math.floor((x - S.bx) / S.c), cy = Math.floor((y - S.by) / S.c);
    return cx >= 0 && cy >= 0 && cx < S.n && cy < S.n ? cy * S.n + cx : -1;
  };
  const inR = (r, x, y) => x >= r.x - 6 && x <= r.x + r.w + 6 && y >= r.y - 6 && y <= r.y + r.h + 6;
  const btnAt = (S, x, y) => S.btns.find(b => inR(b, x, y)) || null;

  // ----- הזזה: האריח בתא c נכנס לריק (חייב להיות שכן) -----
  function slideOne(g, c, o) {
    const S = g.s, n = S.n, e = S.empty;
    const ex = e % n, ey = (e / n) | 0, cx = c % n, cy = (c / n) | 0;
    if (Math.abs(ex - cx) + Math.abs(ey - cy) !== 1) return false;
    const tl = S.board[c];
    S.board[e] = tl; S.board[c] = -1; S.empty = c;
    if (S.path.length && S.path[S.path.length - 1] === c) S.path.pop(); else S.path.push(e);
    S.moves++;
    S.bump[tl] = 1;
    if (!o || !o.quiet) g.tone({ f: 300 + Math.random() * 40, f2: 220, dur: 0.06, type: 'triangle', vol: 0.12 });
    return true;
  }
  // לחיצה על אריח באותה שורה או עמודה של הריק מזיזה את כל הטור
  function tapCell(g, c) {
    const S = g.s;
    if (S.won || c < 0 || c === S.empty) return;
    const n = S.n, ex = S.empty % n, ey = (S.empty / n) | 0, cx = c % n, cy = (c / n) | 0;
    if (ex !== cx && ey !== cy) { g.sfx('error'); return; }
    const sx = Math.sign(cx - ex), sy = Math.sign(cy - ey);
    let k = 0;
    while (S.empty !== c && k < n) { const nx = S.empty % n + sx, ny = ((S.empty / n) | 0) + sy; slideOne(g, ny * n + nx, { quiet: k > 0 }); k++; }
    after(g);
  }
  // חץ: האריח שמהצד השני של הריק נכנס אליו (חץ שמאלה = האריח מימין זז שמאלה)
  function arrowMove(g, d) {
    const S = g.s;
    if (S.won) return;
    const n = S.n, ex = S.empty % n - DX[d], ey = ((S.empty / n) | 0) - DY[d];
    if (ex < 0 || ey < 0 || ex >= n || ey >= n) { g.sfx('error'); return; }
    slideOne(g, ey * n + ex);
    after(g);
  }
  function after(g) {
    const S = g.s;
    if (S.hintCell >= 0 && S.board[S.hintCell] === -1) { S.hintCell = -1; S.hintT = 0; }
    hud(g);
    if (solved(S)) win(g);
  }
  function hint(g) {
    const S = g.s;
    if (S.won || !S.path.length) return;
    const c = S.path[S.path.length - 1];
    if (S.hintCell !== c) { S.hints++; S.moves += 3; }
    S.hintCell = c; S.hintT = 200;
    g.sfx('power');
    hud(g);
  }
  function win(g) {
    const S = g.s, par = S.P.par;
    S.won = true; S.winT = 0; S.kbd = false; S.hintCell = -1;
    const stars = S.moves <= Math.ceil(par * 1.5) ? 3 : S.moves <= par * 3 ? 2 : 1;
    if (!g.demo) {
      g.flash('#ffffff', 0.3);
      for (let k = 0; k < 5; k++) g.burst(S.bx + Math.random() * S.bs, S.by + Math.random() * S.bs, { n: 16, color: ['#ffd23f', '#ff6b9d', '#7fe0ff', '#ffffff'], speed: 4, life: 50, gravity: 0.1, shape: 'square', size: 5 });
      g.completeLevel(stars, { text: g.t('result', { n: S.moves, t: fmtTime(S.time) }), delay: 1300 });
    }
  }
  function press(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (b.id === 'restart') { g.sfx('click'); g.start(g.level); }
    else if (b.id === 'hint') hint(g);
    else if (b.id === 'nums') { S.nums = !S.nums; g.sfx('click'); }
  }
  const fmtTime = s => { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level], [g.t('moves'), S.moves], [g.t('time'), fmtTime(S.time)]]);
  }

  function stepWorld(g, S) {
    S.t++;
    if (S.intro < 99) S.intro++;
    for (let i = 0; i < S.N; i++) {
      const tl = S.board[i];
      if (tl < 0) continue;
      const tx = i % S.n, ty = (i / S.n) | 0;
      S.px[tl] += (tx - S.px[tl]) * 0.35; S.py[tl] += (ty - S.py[tl]) * 0.35;
      if (Math.abs(tx - S.px[tl]) < 0.002) S.px[tl] = tx;
      if (Math.abs(ty - S.py[tl]) < 0.002) S.py[tl] = ty;
      if (S.bump[tl] > 0) S.bump[tl] = Math.max(0, S.bump[tl] - 0.08);
    }
    if (S.hintT > 0 && --S.hintT === 0) S.hintCell = -1;
    if (S.peek > 0) S.peek--;
    if (S.won) S.winT++;
  }
  function botStep(g) {
    const S = g.s;
    if (S.won || ++S.botT < 4) return;
    S.botT = 0;
    if (!S.path.length) return;
    tapCell(g, S.path[S.path.length - 1]);
  }

  // =================== ציור ===================
  function drawBack(g, ctx, W, H, t) {
    const gr = ctx.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, '#2b1d5c'); gr.addColorStop(1, '#16334f');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 18; i++) {
      const x = ((i * 173) % W) + Math.sin(t * 0.01 + i) * 10, y = ((i * 97) % H), s = 30 + (i % 4) * 14;
      ctx.save(); ctx.translate(x, y); ctx.rotate(i + t * 0.002);
      ctx.fillStyle = ['#ff6b9d', '#ffd23f', '#7fe0ff', '#9b5de5'][i % 4];
      g.rr(ctx, -s / 2, -s / 2, s, s, s * 0.2); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function drawFrame(g, ctx, x, y, s) {
    g.rr(ctx, x - 16, y - 8, s + 32, s + 32, 22); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    g.rr(ctx, x - 16, y - 16, s + 32, s + 32, 22);
    const gr = ctx.createLinearGradient(0, y - 16, 0, y + s + 16);
    gr.addColorStop(0, '#f6c867'); gr.addColorStop(0.5, '#d9963a'); gr.addColorStop(1, '#b06e22');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#7a4710'; ctx.lineWidth = 3; ctx.stroke();
    g.rr(ctx, x - 5, y - 5, s + 10, s + 10, 10); ctx.fillStyle = '#1d1633'; ctx.fill();
  }
  function drawTile(g, ctx, S, tl, x, y, c, gap) {
    const n = S.n, sx = (tl % n) / n, sy = ((tl / n) | 0) / n, s = c - gap * 2;
    ctx.save();
    g.rr(ctx, x + gap, y + gap, s, s, Math.min(12, c * 0.1)); ctx.clip();
    drawPiece(ctx, S.pic, sx, sy, 1 / n, x + gap, y + gap, s);
    ctx.restore();
    if (gap > 0.5) {
      g.rr(ctx, x + gap, y + gap, s, s, Math.min(12, c * 0.1));
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); ctx.globalAlpha = 0.25;
      g.rr(ctx, x + gap, y + gap + s - c * 0.08, s, c * 0.08, Math.min(12, c * 0.1)); ctx.fillStyle = '#000'; ctx.fill();
      ctx.restore();
    }
    if (S.nums && gap > 0.5) {
      const r = Math.max(10, c * 0.13), bx = x + gap + r + 3, by = y + gap + r + 3;
      g.circle(ctx, bx, by, r); ctx.fillStyle = 'rgba(20,16,40,.72)'; ctx.fill();
      g.text(ctx, String(tl + 1), bx, by + 1, { size: r * 1.15, weight: 900, color: '#ffffff', dir: 'ltr' });
    }
  }
  function drawBoard(g, ctx, S) {
    const c = S.c;
    drawFrame(g, ctx, S.bx, S.by, S.bs);
    const wonA = S.won ? Math.min(1, S.winT / 30) : 0, gap = 3 * (1 - wonA);
    for (let tl = 0; tl < S.N - 1; tl++) {
      let x = S.bx + S.px[tl] * c, y = S.by + S.py[tl] * c, sc = 1;
      if (S.intro < 99) { const u = Math.max(0, Math.min(1, (S.intro - (tl % S.n + ((tl / S.n) | 0)) * 2) / 14)); sc = u <= 0 ? 0 : g.ease.back(u); }
      if (sc <= 0.01) continue;
      sc *= 1 + Math.sin(S.bump[tl] * Math.PI) * 0.04;
      ctx.save(); ctx.translate(x + c / 2, y + c / 2); ctx.scale(sc, sc);
      drawTile(g, ctx, S, tl, -c / 2, -c / 2, c, gap);
      ctx.restore();
    }
    if (S.won) {
      // האריח האחרון נכנס ומשלים את התמונה
      const a = Math.min(1, S.winT / 25), tl = S.N - 1;
      ctx.save(); ctx.globalAlpha = a;
      drawTile(g, ctx, S, tl, S.bx + (S.n - 1) * c, S.by + (S.n - 1) * c, c, gap);
      ctx.restore();
      const sh = (S.winT * 6) % (S.bs * 2.5) - S.bs * 0.5;
      ctx.save(); ctx.beginPath(); ctx.rect(S.bx, S.by, S.bs, S.bs); ctx.clip();
      const lg = ctx.createLinearGradient(S.bx + sh - 60, 0, S.bx + sh + 60, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,.35)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg; ctx.fillRect(S.bx, S.by, S.bs, S.bs);
      ctx.restore();
    }
    if (S.hintCell >= 0 && !S.won) {
      const x = S.bx + (S.hintCell % S.n) * c, y = S.by + ((S.hintCell / S.n) | 0) * c;
      ctx.save(); g.rr(ctx, x + 2, y + 2, c - 4, c - 4, 10);
      ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 5; ctx.shadowColor = '#ffe14d'; ctx.shadowBlur = 16; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(S.t * 0.25); ctx.stroke();
      ctx.restore();
      const ex = S.bx + (S.empty % S.n + 0.5) * c, ey = S.by + (((S.empty / S.n) | 0) + 0.5) * c, hx = x + c / 2, hy = y + c / 2;
      const ang = Math.atan2(ey - hy, ex - hx), m = 0.5 + 0.06 * Math.sin(S.t * 0.25);
      ctx.save(); ctx.translate(hx + (ex - hx) * m, hy + (ey - hy) * m); ctx.rotate(ang);
      ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -13); ctx.lineTo(-8, 13); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.restore();
    }
  }
  function drawIcon(g, ctx, id, x, y, s, col, on) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'restart') {
      ctx.lineWidth = s * 0.14;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.34, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.34, ay = Math.sin(a) * s * 0.34;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.2, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.2); ctx.lineTo(ax - s * 0.03, ay + s * 0.12); ctx.closePath(); ctx.fill();
    } else if (id === 'hint') {
      g.circle(ctx, 0, -s * 0.08, s * 0.25); ctx.fill();
      ctx.fillRect(-s * 0.12, s * 0.1, s * 0.24, s * 0.12);
      g.rr(ctx, -s * 0.1, s * 0.25, s * 0.2, s * 0.07, s * 0.03); ctx.fill();
      ctx.lineWidth = s * 0.06;
      for (let k = 0; k < 5; k++) { const a = -Math.PI * (0.15 + k * 0.175); ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.34, -s * 0.08 + Math.sin(a) * s * 0.34); ctx.lineTo(Math.cos(a) * s * 0.45, -s * 0.08 + Math.sin(a) * s * 0.45); ctx.stroke(); }
    } else if (id === 'nums') {
      ctx.lineWidth = s * 0.06;
      g.rr(ctx, -s * 0.38, -s * 0.38, s * 0.76, s * 0.76, s * 0.12); ctx.stroke();
      g.text(ctx, '12', 0, s * 0.02, { size: s * 0.4, weight: 900, color: col, dir: 'ltr' });
      if (!on) { ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.moveTo(-s * 0.42, s * 0.42); ctx.lineTo(s * 0.42, -s * 0.42); ctx.stroke(); }
    }
    ctx.restore();
  }
  function drawButton(g, ctx, S, b) {
    const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 4 : 0;
    g.rr(ctx, b.x, b.y + 6, b.w, b.h, 20); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    g.rr(ctx, b.x, b.y + dy, b.w, b.h, 20);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#ffe9a8' : '#ffdd7a'); gr.addColorStop(1, hot ? '#f2b54a' : '#e09a2c');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#8a4f10'; ctx.lineWidth = 3; ctx.stroke();
    drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 6), b.w * 0.62, '#5a2e08', S.nums);
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 12 + dy, { size: 14, weight: 800, color: '#7a4710' });
  }
  function drawThumb(g, ctx, S) {
    const r = S.thumb;
    g.rr(ctx, r.x - 6, r.y - 6 + 5, r.w + 12, r.h + 12, 14); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
    g.rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 14); ctx.fillStyle = S.hoverBtn === 'thumb' ? '#ffe9a8' : '#ffdd7a'; ctx.fill();
    ctx.save(); g.rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.clip(); drawPiece(ctx, S.pic, 0, 0, 1, r.x, r.y, r.w); ctx.restore();
    // עין קטנה: לחיצה מראה את התמונה המלאה
    const ex = r.x + r.w - 14, ey = r.y + r.h - 14;
    g.circle(ctx, ex, ey, 13); ctx.fillStyle = 'rgba(20,16,40,.8)'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, ey, 9, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    g.circle(ctx, ex, ey, 3); ctx.fillStyle = '#2b1d5c'; ctx.fill();
  }

  const T = {
    he: { title: 'פסיפס מחליק', help: ['התמונה התערבבה לאריחים! החלק אריחים אל המשבצת הריקה', 'לחיצה על אריח בשורה או בעמודה של הריק מזיזה את כולם', 'לחיצה על התמונה הקטנה מראה את המטרה. מקלדת: חצים, H רמז, N מספרים'], helpTouch: ['התמונה התערבבה לאריחים! החלק אריחים אל המשבצת הריקה', 'נגיעה באריח בשורה או בעמודה של הריק מזיזה את כולם', 'נגיעה בתמונה הקטנה מראה את המטרה. הנורה נותנת רמז'], result: 'מהלכים: {n} · זמן: {t}' },
    en: { title: 'Sliding Mosaic', help: ['The picture got scrambled! Slide tiles into the empty spot', 'Clicking a tile in the same row or column as the gap moves the whole line', 'Click the small picture to peek at the goal. Keys: arrows, H hint, N numbers'], helpTouch: ['The picture got scrambled! Slide tiles into the empty spot', 'Tapping a tile in the same row or column as the gap moves the whole line', 'Tap the small picture to peek at the goal. The bulb gives a hint'], result: 'Moves: {n} · Time: {t}' },
    ar: { title: 'الفسيفساء المنزلقة', help: ['اختلطت الصورة! حرّك البلاطات إلى المربع الفارغ', 'النقر على بلاطة في صف أو عمود الفراغ يحرّك الخط كله', 'انقر الصورة الصغيرة لرؤية الهدف. المفاتيح: الأسهم، H تلميح، N أرقام'], helpTouch: ['اختلطت الصورة! حرّك البلاطات إلى المربع الفارغ', 'لمس بلاطة في صف أو عمود الفراغ يحرّك الخط كله', 'المس الصورة الصغيرة لرؤية الهدف. المصباح يعطي تلميحاً'], result: 'الحركات: {n} · الوقت: {t}' },
    es: { title: 'Mosaico deslizante', help: ['¡La imagen se mezcló! Desliza las piezas al hueco vacío', 'Al pulsar una pieza en la fila o columna del hueco se mueve toda la línea', 'Pulsa la imagen pequeña para ver la meta. Teclas: flechas, H pista, N números'], helpTouch: ['¡La imagen se mezcló! Desliza las piezas al hueco vacío', 'Al tocar una pieza en la fila o columna del hueco se mueve toda la línea', 'Toca la imagen pequeña para ver la meta. La bombilla da una pista'], result: 'Movimientos: {n} · Tiempo: {t}' },
    fr: { title: 'Mosaïque glissante', help: ["L'image est mélangée ! Fais glisser les pièces vers la case vide", 'Clique une pièce dans la ligne ou colonne du trou pour tout décaler', 'Clique la petite image pour voir le but. Clavier : flèches, H indice, N numéros'], helpTouch: ["L'image est mélangée ! Fais glisser les pièces vers la case vide", 'Touche une pièce dans la ligne ou colonne du trou pour tout décaler', "Touche la petite image pour voir le but. L'ampoule donne un indice"], result: 'Coups : {n} · Temps : {t}' },
    pt: { title: 'Mosaico deslizante', help: ['A imagem embaralhou! Deslize as peças para o espaço vazio', 'Clicar numa peça na linha ou coluna do vazio move a linha toda', 'Clique na imagem pequena para ver o objetivo. Teclas: setas, H dica, N números'], helpTouch: ['A imagem embaralhou! Deslize as peças para o espaço vazio', 'Tocar numa peça na linha ou coluna do vazio move a linha toda', 'Toque na imagem pequena para ver o objetivo. A lâmpada dá uma dica'], result: 'Jogadas: {n} · Tempo: {t}' },
    ru: { title: 'Скользящая мозаика', help: ['Картинка перемешалась! Сдвигай плитки в пустую клетку', 'Нажатие на плитку в ряду или столбце пустоты сдвигает всю линию', 'Нажми на маленькую картинку, чтобы увидеть цель. Клавиши: стрелки, H подсказка, N номера'], helpTouch: ['Картинка перемешалась! Сдвигай плитки в пустую клетку', 'Касание плитки в ряду или столбце пустоты сдвигает всю линию', 'Коснись маленькой картинки, чтобы увидеть цель. Лампочка даёт подсказку'], result: 'Ходов: {n} · Время: {t}' },
    de: { title: 'Schiebemosaik', help: ['Das Bild ist durcheinander! Schiebe Teile in das leere Feld', 'Ein Klick auf ein Teil in Zeile oder Spalte der Lücke schiebt die ganze Reihe', 'Klicke das kleine Bild, um das Ziel zu sehen. Tasten: Pfeile, H Tipp, N Zahlen'], helpTouch: ['Das Bild ist durcheinander! Schiebe Teile in das leere Feld', 'Tippen auf ein Teil in Zeile oder Spalte der Lücke schiebt die ganze Reihe', 'Tippe das kleine Bild, um das Ziel zu sehen. Die Glühbirne gibt einen Tipp'], result: 'Züge: {n} · Zeit: {t}' },
  };

  const KEYMOVE = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
  let demoP = null;

  GK.register('slide-puzzle', {
    get w() { return portrait() ? 600 : 800; },
    get h() { return portrait() ? 860 : 600; },
    bg: '#211a45', accent: '#ffd23f',
    levels: LEVELS,
    text: T,

    init(g) {
      if (g.demo) {
        if (!demoP) demoP = Object.assign(build(4, 77, 14), { pic: 2 });
        g.s = makeState(g, demoP, true);
        return;
      }
      g.s = makeState(g, levelPuzzle(g.level), false);
      hud(g);
    },
    step(g) {
      const S = g.s;
      if (S.pressT > 0) S.pressT--;
      if (!S.won) S.time += 1 / 60;
      stepWorld(g, S);
      if (S.t % 30 === 0) hud(g);
    },
    idle(g) {
      const S = g.s;
      if (!S) return;
      stepWorld(g, S);
      if (g.state === 'menu' && S.t % 40 === 0 && S.path.length) slideOne(g, S.path[S.path.length - 1], { quiet: true });
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.won) return;
      const mv = KEYMOVE[c];
      if (mv !== undefined) { arrowMove(g, mv); return; }
      if (e.repeat) return;
      if (c === 'KeyH') press(g, S.btns[0]);
      else if (c === 'KeyN') press(g, S.btns[1]);
      else if (c === 'KeyR') press(g, S.btns[2]);
      else if (c === 'KeyV' || c === 'Space') { S.peek = 90; g.sfx('click'); }
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        const b = btnAt(S, p.x, p.y);
        S.hoverBtn = p.kind === 'touch' ? null : b ? b.id : inR(S.thumb, p.x, p.y) ? 'thumb' : null;
        return;
      }
      if (type !== 'down') return;
      const b = btnAt(S, p.x, p.y);
      if (b) { press(g, b); return; }
      if (inR(S.thumb, p.x, p.y)) { S.peek = S.peek > 0 ? 0 : 100; g.sfx('click'); return; }
      tapCell(g, cellAt(S, p.x, p.y));
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawBack(g, ctx, g.W, g.H, S.t);
      drawBoard(g, ctx, S);
      if (!g.demo) {
        drawThumb(g, ctx, S);
        for (const b of S.btns) drawButton(g, ctx, S, b);
      }
      if (S.peek > 0 && !S.won) {
        const a = Math.min(1, S.peek / 12, 1);
        ctx.save(); ctx.globalAlpha = a * 0.95;
        g.rr(ctx, S.bx, S.by, S.bs, S.bs, 8); ctx.clip();
        drawPiece(ctx, S.pic, 0, 0, 1, S.bx, S.by, S.bs);
        ctx.restore();
      }
    },

    cover(ctx, w, h, k) {
      drawBack(k, ctx, w, h, 0);
      const S = { n: 4, N: 16, pic: 1, nums: false, bs: 400, c: 100, board: null };
      const bx = 110, by = 70;
      drawFrame(k, ctx, bx, by, 400);
      const order = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, -1, 14];
      order.forEach((tl, i) => { if (tl >= 0) drawTile(k, ctx, S, tl, bx + (i % 4) * 100 + (tl === 14 ? -30 : 0), by + ((i / 4) | 0) * 100, 100, 3); });
      // תמונה שנייה פתורה, נוטה
      ctx.save(); ctx.translate(730, 270); ctx.rotate(0.12);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; k.rr(ctx, -145, -137, 290, 290, 16); ctx.fill();
      ctx.fillStyle = '#ffdd7a'; k.rr(ctx, -150, -150, 300, 300, 16); ctx.fill();
      const S2 = { n: 3, N: 9, pic: 2, nums: false };
      for (let i = 0; i < 9; i++) drawTile(k, ctx, S2, i === 8 ? 7 : i === 7 ? 8 : i, -138 + (i % 3) * 92, -138 + ((i / 3) | 0) * 92, 92, 2);
      ctx.restore();
      ctx.save(); ctx.translate(560, 120); ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -18); for (let i = 1; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 8 : 18; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.restore();
    },

    dev: { build, levelPuzzle, LEVELS, SIZE, PIC },
  });
})();
