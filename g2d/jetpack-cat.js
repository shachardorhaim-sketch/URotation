// ============================================================
//  חתול סילון — משחק 2D של URotation (המנוע: g2d/kit.js)
//  חתול עם תרמיל סילון שרץ על דגים טסים מעל העיר (גלילה הצידה, בלי סוף).
//  מחזיקים = עולים, עוזבים = יורדים. הדלק נגמר בזמן טיסה — כל דג ממלא אותו.
//  בלי דלק החתול רץ ברחוב וקופץ קפיצות קטנות. יונים ורחפנים — להתחמק.
//  כוחות: מגנט דגים, בועת מגן וטורבו. גם לשני שחקנים על אותו מסך.
// ============================================================
(function () {
  const W = 800, H = 600, TAU = Math.PI * 2;
  const CEIL = 34, FLOOR = 548;               // תקרת המסך ופני הרחוב (רגלי החתול)
  const GRAV = 0.42, THRUST = 0.95, VUP = -7.2, VDOWN = 8.5, HOP = -7.6;
  const FUEL_MAX = 100, BURN = 0.3, FISH_FUEL = 7;
  const CAT_R = 20, PX = [200, 110];          // מיקום אופקי של כל חתול
  const PXM = 40;                             // פיקסלים למטר
  const DIFF = [
    { v0: 4.0, vmax: 7.0, ramp: 0.00045, haz: 0.75 },
    { v0: 4.6, vmax: 8.2, ramp: 0.0006, haz: 1.0 },
    { v0: 5.2, vmax: 9.6, ramp: 0.0008, haz: 1.25 },
  ];
  const SKIN = [
    { fur: '#ff9f43', dark: '#d9701a', belly: '#ffe3c2', goggle: '#4fd1ff', pack: '#e94b6b' },
    { fur: '#b9c3d6', dark: '#7d879c', belly: '#f2f4f8', goggle: '#ffd84d', pack: '#3fae6a' },
  ];
  const compact = (arr, keep) => { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; };
  const lerp = (a, b, t) => a + (b - a) * t;
  function mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = s => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, t));
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  }
  // השמיים מתחלפים עם המרחק: בוקר, צהריים, שקיעה, לילה... ושוב
  const SKY = [[0, '#7cc8ff', '#e8f7ff'], [600, '#5fb0ff', '#c8ecff'], [1300, '#ff8f6b', '#ffd59a'], [2000, '#2c2f74', '#c46f9a'], [2700, '#0d1436', '#2b3a78'], [3400, '#7cc8ff', '#e8f7ff']];
  function skyAt(m) {
    m = m % 3400;
    for (let i = 0; i < SKY.length - 1; i++) { const a = SKY[i], b = SKY[i + 1]; if (m <= b[0]) { const k = (m - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], k), mix(a[2], b[2], k), a[0] >= 1300 && a[0] < 3400 ? Math.min(1, (m - 1600) / 600) * (m > 2700 ? Math.max(0, 1 - (m - 2900) / 500) : 1) : 0]; } }
    return [SKY[0][1], SKY[0][2], 0];
  }

  // ---------- ציור ----------
  function drawFish(ctx, x, y, t, s) {
    s = s || 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 5 + x * 0.05) * 0.15);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.fill();
    const gr = ctx.createLinearGradient(0, -8, 0, 8);
    gr.addColorStop(0, '#7fe3ff'); gr.addColorStop(1, '#2f8fd8');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.ellipse(-1, 0, 11, 7, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(16, -7); ctx.lineTo(15, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-6, -2, 2.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#10304a'; ctx.beginPath(); ctx.arc(-6.5, -2, 1.3, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(1, 0, 4, -1, 1); ctx.stroke();
    ctx.restore();
  }
  function drawPigeon(ctx, x, y, t, ph) {
    const flap = Math.sin(t * 16 + ph);
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#7d8aa3';
    ctx.beginPath(); ctx.moveTo(4, -2); ctx.quadraticCurveTo(12, -20 - flap * 12, 26, -14 - flap * 16); ctx.quadraticCurveTo(18, -4, 10, 4); ctx.closePath(); ctx.fill();
    const gr = ctx.createLinearGradient(0, -12, 0, 12);
    gr.addColorStop(0, '#c4cddc'); gr.addColorStop(1, '#8592aa');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(4, 2, 17, 11, -0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6d7a93'; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(30, -4); ctx.lineTo(29, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5fbf9a'; ctx.beginPath(); ctx.ellipse(-9, -1, 6, 8, 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#aab6ca'; ctx.beginPath(); ctx.arc(-13, -8, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(-20, -8); ctx.lineTo(-27, -5); ctx.lineTo(-20, -4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-15, -10, 3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff6a3d'; ctx.beginPath(); ctx.arc(-15.5, -10, 1.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#9aa6bb';
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.quadraticCurveTo(-2, -16 + flap * 12, 12, -24 + flap * 18); ctx.quadraticCurveTo(14, -8, 12, 2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawDrone(ctx, x, y, t, ph) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = '#59606e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(22, -6); ctx.stroke();
    for (const sx of [-24, 24]) {
      ctx.fillStyle = '#434957'; ctx.fillRect(sx - 2, -12, 4, 7);
      const sp = Math.abs(Math.sin(t * 40 + sx + ph));
      ctx.fillStyle = 'rgba(200,215,235,.75)'; ctx.beginPath(); ctx.ellipse(sx, -13, 15 * sp + 3, 2.6, 0, 0, TAU); ctx.fill();
    }
    const gr = ctx.createLinearGradient(0, -8, 0, 14);
    gr.addColorStop(0, '#f2f5fa'); gr.addColorStop(1, '#a4adbd');
    ctx.fillStyle = gr; GK.U.rr(ctx, -16, -8, 32, 20, 8); ctx.fill();
    ctx.strokeStyle = '#7d8696'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#1d2533'; GK.U.rr(ctx, -10, -3, 20, 10, 5); ctx.fill();
    const blink = (t * 2 + ph) % 1 < 0.5;
    ctx.fillStyle = blink ? '#ff4d5e' : '#ffd84d';
    ctx.beginPath(); ctx.arc(-4, 2, 2.6, 0, TAU); ctx.arc(4, 2, 2.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#59606e'; ctx.fillRect(-9, 12, 3, 6); ctx.fillRect(6, 12, 3, 6);
    ctx.restore();
  }
  const PW_COL = { magnet: '#ff5a7a', shield: '#4fd1ff', turbo: '#ffd84d' };
  function drawPower(ctx, x, y, kind, t) {
    ctx.save(); ctx.translate(x, y + Math.sin(t * 4) * 4);
    ctx.globalAlpha = 0.35 + Math.sin(t * 7) * 0.15; ctx.fillStyle = PW_COL[kind];
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    const gr = ctx.createRadialGradient(-5, -6, 2, 0, 0, 18);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, PW_COL[kind]);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = '#2a2140';
    if (kind === 'magnet') {
      ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.moveTo(-8, 0); ctx.lineTo(-8, 7); ctx.moveTo(8, 0); ctx.lineTo(8, 7); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-8, 5); ctx.lineTo(-8, 8); ctx.moveTo(8, 5); ctx.lineTo(8, 8); ctx.stroke();
    } else if (kind === 'shield') {
      ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(8, -5); ctx.quadraticCurveTo(7, 6, 0, 10); ctx.quadraticCurveTo(-7, 6, -8, -5); ctx.closePath(); ctx.stroke();
    } else {
      ctx.fillStyle = '#2a2140'; ctx.beginPath(); ctx.moveTo(3, -11); ctx.lineTo(-6, 2); ctx.lineTo(0, 2); ctx.lineTo(-3, 11); ctx.lineTo(7, -2); ctx.lineTo(1, -2); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function drawFlame(ctx, x, y, len, t, turbo) {
    const fl = len * (0.85 + Math.sin(t * 60) * 0.15);
    const fg = ctx.createLinearGradient(0, y, 0, y + fl);
    if (turbo) { fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.3, '#ffe66b'); fg.addColorStop(1, 'rgba(255,120,40,0)'); }
    else { fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.3, '#7fe8ff'); fg.addColorStop(1, 'rgba(60,120,255,0)'); }
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.quadraticCurveTo(x, y + fl * 1.5, x + 6, y); ctx.fill();
  }
  function drawCat(ctx, c, t, sk) {
    ctx.save(); ctx.translate(c.x, c.y);
    ctx.rotate(c.dead ? c.spin : U_clamp(c.vy * 0.035, -0.35, 0.4) - (c.ground ? 0 : 0.05));
    if (c.inv > 0 && Math.floor(c.inv / 5) % 2 === 0 && !c.dead) ctx.globalAlpha = 0.5;
    // תרמיל: קופסת שימורי דגים עם שתי צינורות
    if (c.firing && !c.dead) { drawFlame(ctx, -24, 13, 30, t, c.turbo > 0); drawFlame(ctx, -12, 15, 24, t + 0.3, c.turbo > 0); }
    const pg = ctx.createLinearGradient(-30, 0, -6, 0);
    pg.addColorStop(0, U_shade(sk.pack, -0.3)); pg.addColorStop(0.5, sk.pack); pg.addColorStop(1, U_shade(sk.pack, -0.2));
    ctx.fillStyle = pg; GK.U.rr(ctx, -31, -14, 24, 28, 7); ctx.fill();
    ctx.fillStyle = '#d7dde8'; ctx.fillRect(-28, 10, 8, 5); ctx.fillRect(-16, 12, 7, 4);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(-19, -2, 7, 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = sk.pack; ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(-10, -5); ctx.lineTo(-10, 1); ctx.fill();
    // זנב
    ctx.strokeStyle = sk.dark; ctx.lineWidth = 7; ctx.lineCap = 'round';
    const sw = Math.sin(t * 8) * 6;
    ctx.beginPath(); ctx.moveTo(-14, 12); ctx.quadraticCurveTo(-34, 22 + sw, -44, 6 + sw); ctx.stroke();
    ctx.strokeStyle = sk.fur; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-14, 12); ctx.quadraticCurveTo(-34, 22 + sw, -44, 6 + sw); ctx.stroke();
    // רגליים
    const run = c.ground && !c.dead ? Math.sin(t * 22) * 6 : 3;
    ctx.fillStyle = sk.dark;
    ctx.beginPath(); ctx.ellipse(-6 + run, 18, 6, 5, 0, 0, TAU); ctx.ellipse(10 - run, 18, 6, 5, 0, 0, TAU); ctx.fill();
    // גוף
    const bg = ctx.createRadialGradient(-2, -6, 3, 0, 2, 24);
    bg.addColorStop(0, U_shade(sk.fur, 0.25)); bg.addColorStop(1, sk.fur);
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 4, 19, 15, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = sk.belly; ctx.beginPath(); ctx.ellipse(5, 9, 10, 8, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = sk.dark; ctx.lineWidth = 2.5;
    for (const dx of [-10, -3]) { ctx.beginPath(); ctx.moveTo(dx, -9); ctx.lineTo(dx + 2, -2); ctx.stroke(); }
    // ראש
    ctx.save(); ctx.translate(16, -12);
    ctx.fillStyle = sk.fur;
    ctx.beginPath(); ctx.moveTo(-12, -6); ctx.lineTo(-10, -22); ctx.lineTo(-2, -12); ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, -12); ctx.lineTo(12, -21); ctx.lineTo(13, -5); ctx.fill();
    ctx.fillStyle = '#ffb3c6';
    ctx.beginPath(); ctx.moveTo(-10, -9); ctx.lineTo(-9, -17); ctx.lineTo(-5, -11); ctx.fill();
    const hg = ctx.createRadialGradient(-2, -6, 2, 0, 0, 16);
    hg.addColorStop(0, U_shade(sk.fur, 0.3)); hg.addColorStop(1, sk.fur);
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill();
    ctx.fillStyle = sk.belly; ctx.beginPath(); ctx.ellipse(6, 5, 8, 6, 0, 0, TAU); ctx.fill();
    // משקפי טייס
    ctx.fillStyle = '#5a3a24'; ctx.fillRect(-14, -6, 28, 4);
    if (c.dead) {
      ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 2.2;
      for (const ex of [-1, 9]) { ctx.beginPath(); ctx.moveTo(ex - 3, -6); ctx.lineTo(ex + 3, 0); ctx.moveTo(ex + 3, -6); ctx.lineTo(ex - 3, 0); ctx.stroke(); }
    } else {
      for (const ex of [-1, 9]) {
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, -3, 5.5, 0, TAU); ctx.fill();
        ctx.fillStyle = sk.goggle; ctx.globalAlpha *= 0.45; ctx.beginPath(); ctx.arc(ex, -3, 5.5, 0, TAU); ctx.fill(); ctx.globalAlpha = c.inv > 0 && Math.floor(c.inv / 5) % 2 === 0 ? 0.5 : 1;
        ctx.fillStyle = '#1b1b2a'; ctx.beginPath(); ctx.arc(ex + 1.5, -2.5, 2.4, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 0.5, -4, 1, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#5a3a24'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ex, -3, 5.5, 0, TAU); ctx.stroke();
      }
    }
    ctx.fillStyle = '#ff6f91'; ctx.beginPath(); ctx.moveTo(11, 3); ctx.lineTo(15, 3); ctx.lineTo(13, 6); ctx.fill();
    ctx.strokeStyle = '#3a2516'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(13, 6); ctx.quadraticCurveTo(10, 10, 7, 7); ctx.moveTo(13, 6); ctx.quadraticCurveTo(16, 10, 18, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(14, 5); ctx.lineTo(26, 2); ctx.moveTo(14, 6); ctx.lineTo(26, 8); ctx.stroke();
    ctx.restore();
    // בועת מגן
    if (c.shield && !c.dead) {
      ctx.globalAlpha = 0.3 + Math.sin(t * 6) * 0.08;
      const sg = ctx.createRadialGradient(-6, -10, 4, 0, 0, 40);
      sg.addColorStop(0, '#ffffff'); sg.addColorStop(1, '#4fd1ff');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, -2, 38, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.8; ctx.strokeStyle = '#bff3ff'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  }
  const U_clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const U_shade = (h, a) => GK.U.shade(h, a);

  // בניינים לרקע: גובה וצבע קבועים לפי מספר הבניין
  function bHash(i, k) { let x = Math.imul(i ^ 0x9e3779b9, 2654435761) ^ (k * 374761393); x = Math.imul(x ^ (x >>> 15), 2246822519); return ((x ^ (x >>> 13)) >>> 0) / 4294967296; }
  function drawCity(ctx, dist, t, sky) {
    const [top, bot, night] = sky;
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, top); gr.addColorStop(1, bot);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    if (night > 0.05) {
      for (let i = 0; i < 60; i++) {
        const x = ((bHash(i, 1) * W * 2 - dist * 0.02) % W + W) % W, y = bHash(i, 2) * 300;
        ctx.globalAlpha = night * (0.5 + 0.5 * Math.sin(t * 2 + i));
        ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 2, 2);
      }
      ctx.globalAlpha = night; ctx.fillStyle = '#fff6d6'; ctx.beginPath(); ctx.arc(640, 90, 30, 0, TAU); ctx.fill();
      ctx.fillStyle = top; ctx.beginPath(); ctx.arc(652, 82, 26, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff4c2'; ctx.beginPath(); ctx.arc(650, 100, 34, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    }
    // עננים
    for (let i = 0; i < 6; i++) {
      const x = ((bHash(i, 3) * 1400 - dist * 0.1) % 1200 + 1200) % 1200 - 200, y = 60 + bHash(i, 4) * 180;
      ctx.fillStyle = night > 0.5 ? 'rgba(160,170,220,.18)' : 'rgba(255,255,255,.7)';
      ctx.beginPath(); ctx.ellipse(x, y, 60, 18, 0, 0, TAU); ctx.ellipse(x + 30, y - 12, 34, 20, 0, 0, TAU); ctx.ellipse(x - 26, y - 6, 28, 15, 0, 0, TAU); ctx.fill();
    }
    // שלוש שכבות של בניינים
    const layers = [[0.2, 70, 300, 200, '#8fa6d6', '#2a3266'], [0.45, 90, 230, 130, '#6f86bf', '#1d2450'], [0.8, 120, 150, 70, '#4d5f96', '#141a3a']];
    layers.forEach(([k, bw, hMax, hMin, dayC, nightC], li) => {
      const off = dist * k, i0 = Math.floor(off / bw) - 1;
      const col = mix(dayC, nightC, night);
      for (let i = i0; i < i0 + Math.ceil(W / bw) + 3; i++) {
        const x = i * bw - off, bh = hMin + bHash(i, li + 10) * (hMax - hMin), w2 = bw * (0.75 + bHash(i, li + 20) * 0.25);
        const y = FLOOR + 12 - bh;
        ctx.fillStyle = col; ctx.fillRect(x, y, w2, bh + 60);
        if (li === 2) {   // חלונות דולקים בשכבה הקרובה
          const lit = 0.25 + night * 0.6;
          for (let wy = y + 14; wy < FLOOR - 10; wy += 22) for (let wx = x + 10; wx < x + w2 - 14; wx += 20) {
            const on = bHash(i * 31 + Math.floor(wx), Math.floor(wy)) < lit;
            ctx.fillStyle = on ? (night > 0.3 ? '#ffd970' : 'rgba(255,255,255,.35)') : 'rgba(0,0,0,.18)';
            ctx.fillRect(wx, wy, 9, 12);
          }
          if (bHash(i, 40) < 0.35) { ctx.fillStyle = col; ctx.fillRect(x + w2 / 2 - 1, y - 26, 3, 26); ctx.fillStyle = '#ff5a5e'; ctx.beginPath(); ctx.arc(x + w2 / 2, y - 27, 3, 0, TAU); ctx.fill(); }
          else if (bHash(i, 41) < 0.3) {   // מגדל מים
            ctx.fillStyle = mix('#8a5a3a', '#3a2a2a', night); ctx.fillRect(x + 14, y - 30, 26, 22); ctx.fillRect(x + 17, y - 8, 3, 8); ctx.fillRect(x + 34, y - 8, 3, 8);
            ctx.beginPath(); ctx.moveTo(x + 12, y - 30); ctx.lineTo(x + 27, y - 42); ctx.lineTo(x + 42, y - 30); ctx.fill();
          }
        }
      }
    });
    // מדרכה ורחוב
    ctx.fillStyle = mix('#9aa3b5', '#3a4058', night); ctx.fillRect(0, FLOOR + 12, W, 12);
    ctx.fillStyle = mix('#4a4f61', '#1d2030', night); ctx.fillRect(0, FLOOR + 24, W, H);
    ctx.fillStyle = mix('#ffe28a', '#c9a84a', night);
    const o = dist % 80;
    for (let x = -o; x < W; x += 80) ctx.fillRect(x, FLOOR + 40, 40, 5);
  }

  // ---------- יצירת העולם ----------
  function spawnChunk(g, S) {
    const D = DIFF[g.diff] || DIFF[0], R = Math.random, x0 = S.nextX;
    const lvl = Math.min(1, S.dist / (PXM * 2500));
    const hazP = (0.35 + 0.4 * lvl) * D.haz;
    let len = 360 + R() * 160;
    // דגים
    const kind = R();
    const fy = 120 + R() * 360;
    if (kind < 0.35) for (let i = 0; i < 8; i++) S.fish.push({ x: x0 + i * 34, y: fy });
    else if (kind < 0.6) for (let i = 0; i < 9; i++) S.fish.push({ x: x0 + i * 32, y: fy + Math.sin(i / 8 * Math.PI) * -90 + 40 });
    else if (kind < 0.8) for (let i = 0; i < 10; i++) S.fish.push({ x: x0 + i * 30, y: fy + Math.sin(i * 0.7) * 50 });
    else for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) S.fish.push({ x: x0 + i * 32, y: U_clamp(fy - 34 + r * 34, 90, FLOOR - 20) });
    if (R() < 0.3) for (let i = 0; i < 5; i++) S.fish.push({ x: x0 + 40 + i * 34, y: FLOOR - 18 });   // דגים ברחוב: גם בלי דלק אפשר להתמלא
    // מכשולים
    if (S.dist > PXM * 30 && R() < hazP + 0.25) {
      const h = R();
      if (h < 0.4) {   // להקת יונים
        const n = 1 + Math.floor(R() * (1.5 + lvl * 2.5));
        for (let i = 0; i < n; i++) S.haz.push({ kind: 'pigeon', x: x0 + 120 + i * (90 + R() * 80), y: 90 + R() * 400, vx: -(0.8 + R() * 1.4 * (0.6 + lvl)), ph: R() * TAU, amp: 10 + R() * 20 });
      } else if (h < 0.75) {   // רחפנים שעולים ויורדים
        const n = 1 + Math.floor(R() * (1 + lvl * 2));
        for (let i = 0; i < n; i++) S.haz.push({ kind: 'drone', x: x0 + 120 + i * 150, y: 120 + R() * 360, vx: 0, ph: R() * TAU, amp: 50 + R() * 90 * (0.5 + lvl), sp: 0.025 + R() * 0.02 });
      } else {   // שער רחפנים: מעבר אחד בגובה
        const gap = (190 - 50 * lvl) / Math.min(1.2, D.haz), gy = 130 + R() * (FLOOR - 260);
        for (let y = CEIL + 20; y < FLOOR; y += 52) if (y < gy - gap / 2 || y > gy + gap / 2) S.haz.push({ kind: 'drone', x: x0 + 260, y, vx: 0, ph: R() * TAU, amp: 0, sp: 0 });
        len += 160;
      }
    }
    if (S.dist > PXM * 60 && R() < 0.12) {
      const pk = ['magnet', 'shield', 'turbo'][Math.floor(R() * 3)];
      S.pows.push({ kind: pk, x: x0 + len - 60, y: 120 + R() * 340 });
    }
    S.nextX = x0 + len;
  }

  function newCat(i) {
    return { i, x: PX[i], y: FLOOR - CAT_R, vy: 0, fuel: FUEL_MAX, firing: false, ground: true, dead: 0, spin: 0, shield: false, inv: 0, magnet: 0, turbo: 0, fish: 0, dist: 0, hopLock: false, ptrHold: false };
  }
  function newState(g) {
    const two = g.mode === '2p';
    const S = { t: 0, dist: 0, v: (DIFF[g.diff] || DIFF[0]).v0, nextX: W + 40, fish: [], haz: [], pows: [], cats: [newCat(0)], over: 0, winner: null };
    if (two) S.cats.push(newCat(1));
    return S;
  }
  const holding = (g, c) => {
    if (c.ptrHold) return true;
    if (g.mode === '2p') return c.i === 0 ? g.key('KeyW') || g.key('Space') : g.key('ArrowUp');
    return g.key('Space') || g.key('ArrowUp') || g.key('KeyW');
  };

  function crash(g, c, what) {
    const S = g.s;
    if (c.dead || c.inv > 0 || c.turbo > 0) return false;
    if (c.shield) {
      c.shield = false; c.inv = 70;
      g.sfx('pop', { p: 0.8 }); g.burst(c.x, c.y, { n: 20, color: ['#bff3ff', '#ffffff', '#4fd1ff'], speed: 4, life: 30 });
      g.float(c.x, c.y - 40, g.t('saved'), { color: '#bff3ff' });
      return false;
    }
    c.dead = 1; c.vy = -6; c.firing = false;
    g.sfx('hit'); g.shake(9); g.flash('#ffffff', 0.25);
    g.burst(c.x, c.y, { n: 18, color: what === 'pigeon' ? ['#c4cddc', '#ffffff'] : ['#ffd84d', '#ffffff', '#ff6a3d'], speed: 4, life: 32 });
    if (what === 'pigeon') g.burst(c.x + 10, c.y - 10, { n: 8, color: '#aab6ca', speed: 2, life: 50, gravity: 0.02, size: 6 });
    return true;
  }

  function stepCat(g, S, c) {
    if (c.dead) {
      c.vy += GRAV; c.y += c.vy; c.spin += 0.18; c.x -= 1.5;
      if (c.y > FLOOR - CAT_R) { c.y = FLOOR - CAT_R; c.vy *= -0.4; c.spin *= 0.6; }
      c.dead++;
      return;
    }
    const hold = holding(g, c);
    if (c.inv > 0) c.inv--;
    if (c.magnet > 0) c.magnet--;
    if (c.turbo > 0) { c.turbo--; if (c.turbo === 0) { c.inv = 60; g.sfx('pop'); } }
    c.firing = false;
    if (c.turbo > 0) {   // טורבו: טס באמצע המסך ולא נפגע
      c.vy += (300 - c.y) * 0.02 - c.vy * 0.15; c.firing = true;
    } else if (hold && c.fuel > 0) {
      c.vy = Math.max(VUP, c.vy - THRUST); c.firing = true; c.fuel = Math.max(0, c.fuel - BURN); c.ground = false;
      if (S.t % 3 === 0) g.burst(c.x - 20, c.y + 26, { n: 1, color: ['#bff6ff', '#7fe8ff', '#ffffff'], speed: 1.5, life: 16, dir: Math.PI / 2 + 0.3, spread: 0.5, gravity: 0.03, size: 5 });
      if (S.t % 9 === 0) g.noise({ filter: 'bandpass', f: 900, f2: 600, dur: 0.12, vol: 0.05 });
      if (c.fuel === 0) { g.sfx('error'); g.float(c.x, c.y - 40, g.t('noFuel'), { color: '#ff9f9f', size: 20 }); }
    } else if (hold && c.ground && !c.hopLock) {   // בלי דלק: קפיצה קטנה מהרחוב
      c.vy = HOP; c.ground = false; c.hopLock = true; g.sfx('jump', { p: 0.8 });
    }
    if (!hold) c.hopLock = false;
    c.vy = Math.min(VDOWN, c.vy + GRAV);
    c.y += c.vy;
    if (c.y < CEIL + CAT_R) { c.y = CEIL + CAT_R; c.vy = Math.max(0, c.vy); }
    if (c.y > FLOOR - CAT_R) {
      if (!c.ground && c.vy > 3) { g.burst(c.x, FLOOR, { n: 6, color: '#d6dbe6', speed: 1.8, life: 16, dir: -Math.PI / 2, spread: 2.4 }); g.sfx('place', { p: 0.8 }); }
      c.y = FLOOR - CAT_R; c.vy = 0; c.ground = true;
    } else if (c.y < FLOOR - CAT_R - 1) c.ground = false;
    if (c.ground && S.t % 8 === 0) g.burst(c.x - 10, FLOOR, { n: 1, color: '#c9ceda', speed: 1, life: 14, dir: Math.PI, spread: 0.6, gravity: 0 });
    c.dist = S.dist;
  }

  // ---------- בוט: בוחר גובה בטוח עם דגים ומחזיק את הכפתור כדי להגיע אליו ----------
  function botCat(g, S, c, code) {
    if (c.dead) { g.keys.delete(code); return; }
    const look = 300, ts = [];
    let best = c.y, bestScore = -1e9;
    for (let ty = CEIL + 40; ty <= FLOOR - CAT_R; ty += 18) {
      let sc = -Math.abs(ty - c.y) * 0.05;
      if (c.fuel < 12 && ty < FLOOR - 80) sc -= 60;   // בלי דלק — עדיף להישאר למטה
      for (const f of S.fish) { const dx = f.x - S.dist - c.x; if (dx > 0 && dx < look && Math.abs(f.y - ty) < 30) sc += 6 * (1 - dx / look); }
      for (const h of S.haz) {
        const dx = h.x - S.dist - c.x;
        if (dx < -40 || dx > look) continue;
        const tt = Math.max(0, dx / (S.v - (h.vx || 0)));
        const hb = h.by !== undefined ? h.by : h.y;
        const hy = h.kind === 'drone' ? hb + Math.sin((S.t + tt) * h.sp + h.ph) * h.amp : h.y;
        if (Math.abs(hy - ty) < 62) sc -= 400 * (1 - Math.max(0, dx) / look) + 50;
      }
      for (const p of S.pows) { const dx = p.x - S.dist - c.x; if (dx > 0 && dx < look && Math.abs(p.y - ty) < 30) sc += 20; }
      if (sc > bestScore) { bestScore = sc; best = ty; }
    }
    ts.push(best);
    const lead = c.y + c.vy * 6;
    if (lead > best + 4) g.keys.add(code); else g.keys.delete(code);
    if (c.ground && best >= FLOOR - CAT_R - 2) g.keys.delete(code);
  }

  GK.register('jetpack-cat', {
    w: W, h: H, bg: '#1d2a55', accent: '#ffb347',
    modes: ['1p', '2p'],
    diffs: true,
    touch: [['KeyW', '▲'], null, ['ArrowUp', '▲']],
    fmt: (v, g) => v + ' ' + g.t('unit'),
    text: {
      he: { title: 'חתול סילון', unit: 'מ׳', help: ['החזק רווח / חץ למעלה / העכבר כדי לעלות, עזוב כדי לרדת', 'התרמיל שורף דלק — כל דג ממלא אותו מחדש', 'בלי דלק? רוץ ברחוב, קפוץ ואסוף דגים', 'התחמק מיונים ומרחפנים · מגנט, מגן וטורבו עוזרים', 'שני שחקנים: W מול חץ למעלה — מי שנפגע ראשון מפסיד'], helpTouch: ['החזק את האצבע על המסך כדי לעלות, עזוב כדי לרדת', 'התרמיל שורף דלק — כל דג ממלא אותו מחדש', 'התחמק מיונים ומרחפנים · מגנט, מגן וטורבו עוזרים', 'שני שחקנים: כל אחד מחזיק בצד שלו של המסך'], dist: 'מרחק', fish: 'דגים', fuel: 'דלק', noFuel: 'נגמר הדלק!', saved: 'המגן הציל!', magnet: 'מגנט!', shield: 'מגן!', turbo: 'טורבו!', flew: 'עפת {n} מטר ואספת {f} דגים' },
      en: { title: 'Jetpack Cat', unit: 'm', help: ['Hold Space / Up arrow / the mouse to rise, let go to drop', 'The jetpack burns fuel — every fish fills it up again', 'Out of fuel? Run on the street, hop and grab fish', 'Dodge pigeons and drones · magnet, shield and turbo help', '2 players: W vs Up arrow — first one hit loses'], helpTouch: ['Hold your finger on the screen to rise, let go to drop', 'The jetpack burns fuel — every fish fills it up again', 'Dodge pigeons and drones · magnet, shield and turbo help', '2 players: each holds their own half of the screen'], dist: 'Distance', fish: 'Fish', fuel: 'Fuel', noFuel: 'Out of fuel!', saved: 'Shield saved you!', magnet: 'Magnet!', shield: 'Shield!', turbo: 'Turbo!', flew: 'You flew {n} m and caught {f} fish' },
      ar: { title: 'القط النفّاث', unit: 'م', help: ['اضغط مطولاً على المسافة / السهم للأعلى / الفأرة لترتفع، واترك لتنزل', 'الحقيبة النفاثة تحرق الوقود — كل سمكة تملؤها من جديد', 'نفد الوقود؟ اركض في الشارع واقفز واجمع السمك', 'تفادَ الحمام والطائرات المسيّرة · المغناطيس والدرع والتوربو تساعد', 'لاعبان: W مقابل السهم للأعلى — من يُصاب أولاً يخسر'], helpTouch: ['ضع إصبعك على الشاشة لترتفع، وارفعه لتنزل', 'الحقيبة النفاثة تحرق الوقود — كل سمكة تملؤها من جديد', 'تفادَ الحمام والطائرات المسيّرة · المغناطيس والدرع والتوربو تساعد', 'لاعبان: كل واحد يضغط على نصفه من الشاشة'], dist: 'المسافة', fish: 'السمك', fuel: 'الوقود', noFuel: 'نفد الوقود!', saved: 'الدرع أنقذك!', magnet: 'مغناطيس!', shield: 'درع!', turbo: 'توربو!', flew: 'طرت {n} م وجمعت {f} سمكة' },
      es: { title: 'Gato a reacción', unit: 'm', help: ['Mantén Espacio / flecha arriba / el ratón para subir, suelta para bajar', 'La mochila gasta combustible: cada pez la vuelve a llenar', '¿Sin combustible? Corre por la calle, salta y atrapa peces', 'Esquiva palomas y drones · imán, escudo y turbo ayudan', '2 jugadores: W contra flecha arriba; pierde el primero que choque'], helpTouch: ['Mantén el dedo en la pantalla para subir, suelta para bajar', 'La mochila gasta combustible: cada pez la vuelve a llenar', 'Esquiva palomas y drones · imán, escudo y turbo ayudan', '2 jugadores: cada uno mantiene su mitad de la pantalla'], dist: 'Distancia', fish: 'Peces', fuel: 'Combustible', noFuel: '¡Sin combustible!', saved: '¡El escudo te salvó!', magnet: '¡Imán!', shield: '¡Escudo!', turbo: '¡Turbo!', flew: 'Volaste {n} m y atrapaste {f} peces' },
      fr: { title: 'Chat à réaction', unit: 'm', help: ['Maintiens Espace / flèche haut / la souris pour monter, lâche pour descendre', 'Le jetpack brûle du carburant : chaque poisson le remplit', 'Plus de carburant ? Cours dans la rue, saute et attrape des poissons', 'Évite pigeons et drones · aimant, bouclier et turbo aident', '2 joueurs : W contre flèche haut, le premier touché perd'], helpTouch: ['Garde le doigt sur l’écran pour monter, lâche pour descendre', 'Le jetpack brûle du carburant : chaque poisson le remplit', 'Évite pigeons et drones · aimant, bouclier et turbo aident', '2 joueurs : chacun tient sa moitié de l’écran'], dist: 'Distance', fish: 'Poissons', fuel: 'Carburant', noFuel: 'Plus de carburant !', saved: 'Le bouclier t’a sauvé !', magnet: 'Aimant !', shield: 'Bouclier !', turbo: 'Turbo !', flew: 'Tu as volé {n} m et attrapé {f} poissons' },
      pt: { title: 'Gato a Jato', unit: 'm', help: ['Segure Espaço / seta para cima / o mouse para subir, solte para descer', 'A mochila gasta combustível: cada peixe enche de novo', 'Sem combustível? Corra na rua, pule e pegue peixes', 'Desvie de pombos e drones · ímã, escudo e turbo ajudam', '2 jogadores: W contra seta para cima; perde quem bater primeiro'], helpTouch: ['Segure o dedo na tela para subir, solte para descer', 'A mochila gasta combustível: cada peixe enche de novo', 'Desvie de pombos e drones · ímã, escudo e turbo ajudam', '2 jogadores: cada um segura sua metade da tela'], dist: 'Distância', fish: 'Peixes', fuel: 'Combustível', noFuel: 'Sem combustível!', saved: 'O escudo te salvou!', magnet: 'Ímã!', shield: 'Escudo!', turbo: 'Turbo!', flew: 'Você voou {n} m e pegou {f} peixes' },
      ru: { title: 'Кот на реактивном ранце', unit: 'м', help: ['Держи Пробел / стрелку вверх / мышь, чтобы взлетать, отпусти — вниз', 'Ранец тратит топливо — каждая рыбка его пополняет', 'Нет топлива? Беги по улице, прыгай и лови рыбу', 'Уворачивайся от голубей и дронов · магнит, щит и турбо помогут', '2 игрока: W против стрелки вверх — кто врежется первым, проиграл'], helpTouch: ['Держи палец на экране, чтобы взлетать, отпусти — вниз', 'Ранец тратит топливо — каждая рыбка его пополняет', 'Уворачивайся от голубей и дронов · магнит, щит и турбо помогут', '2 игрока: каждый держит свою половину экрана'], dist: 'Дальность', fish: 'Рыбки', fuel: 'Топливо', noFuel: 'Топливо кончилось!', saved: 'Щит спас!', magnet: 'Магнит!', shield: 'Щит!', turbo: 'Турбо!', flew: 'Ты пролетел {n} м и поймал {f} рыбок' },
      de: { title: 'Düsenkatze', unit: 'm', help: ['Halte Leertaste / Pfeil hoch / die Maus zum Steigen, loslassen zum Sinken', 'Der Düsenrucksack verbraucht Treibstoff — jeder Fisch füllt ihn auf', 'Kein Treibstoff? Renn auf der Straße, hüpf und fang Fische', 'Weiche Tauben und Drohnen aus · Magnet, Schild und Turbo helfen', '2 Spieler: W gegen Pfeil hoch — wer zuerst getroffen wird, verliert'], helpTouch: ['Halte den Finger auf dem Bildschirm zum Steigen, loslassen zum Sinken', 'Der Düsenrucksack verbraucht Treibstoff — jeder Fisch füllt ihn auf', 'Weiche Tauben und Drohnen aus · Magnet, Schild und Turbo helfen', '2 Spieler: jeder hält seine Bildschirmhälfte'], dist: 'Strecke', fish: 'Fische', fuel: 'Treibstoff', noFuel: 'Kein Treibstoff!', saved: 'Der Schild hat dich gerettet!', magnet: 'Magnet!', shield: 'Schild!', turbo: 'Turbo!', flew: 'Du bist {n} m geflogen und hast {f} Fische gefangen' },
    },

    init(g) {
      g.s = newState(g);
      if (g.demo) { const c = g.s.cats[0]; c.y = 300; c.ground = false; }
    },

    idle(g) {
      const S = g.s;
      if (!g.demo) return;
      S.t++; S.dist += 3;
      const c = S.cats[0];
      c.y = 300 + Math.sin(S.t * 0.04) * 60; c.vy = Math.cos(S.t * 0.04) * 3; c.firing = c.vy < 0;
    },

    step(g) {
      const S = g.s, D = DIFF[g.diff] || DIFF[0];
      S.t++;
      const anyTurbo = S.cats.some(c => c.turbo > 0 && !c.dead);
      const alive = S.cats.filter(c => !c.dead);
      if (alive.length && !S.over) {
        S.v = Math.min(D.vmax, D.v0 + S.dist * D.ramp / PXM * 4);
        const sp = S.v * (anyTurbo ? 2.2 : 1);
        S.dist += sp;
      }
      while (S.nextX < S.dist + W + 300) spawnChunk(g, S);
      for (const c of S.cats) stepCat(g, S, c);
      // דגים: איסוף ומגנט
      for (const f of S.fish) {
        if (f.got) continue;
        const sx = f.x - S.dist;
        for (const c of S.cats) {
          if (c.dead) continue;
          if (c.magnet > 0 && Math.abs(sx - c.x) < 230 && Math.abs(f.y - c.y) < 230) { const a = Math.atan2(c.y - f.y, c.x - sx); f.x += Math.cos(a) * 9; f.y += Math.sin(a) * 9; }
          if (Math.abs(f.x - S.dist - c.x) < 26 && Math.abs(f.y - c.y) < 26) {
            f.got = true; c.fish++; c.fuel = Math.min(FUEL_MAX, c.fuel + FISH_FUEL);
            g.sfx('coin', { p: 1 + Math.min(0.5, (c.fish % 10) * 0.05) });
            g.burst(c.x + 10, c.y, { n: 4, color: ['#7fe3ff', '#ffffff'], speed: 2, life: 16, gravity: 0 });
            break;
          }
        }
      }
      compact(S.fish, f => !f.got && f.x - S.dist > -40);
      // כוחות
      for (const p of S.pows) {
        if (p.got) continue;
        for (const c of S.cats) {
          if (c.dead || Math.abs(p.x - S.dist - c.x) > 32 || Math.abs(p.y - c.y) > 32) continue;
          p.got = true; g.sfx('power'); g.flash(PW_COL[p.kind], 0.2);
          if (p.kind === 'magnet') c.magnet = 60 * 7;
          else if (p.kind === 'shield') c.shield = true;
          else { c.turbo = 60 * 3; c.fuel = FUEL_MAX; }
          g.float(c.x, c.y - 44, g.t(p.kind), { color: PW_COL[p.kind], size: 24 });
          break;
        }
      }
      compact(S.pows, p => !p.got && p.x - S.dist > -40);
      // מכשולים
      for (const h of S.haz) {
        h.x += h.vx;
        if (h.by === undefined) h.by = h.y;
        if (h.kind === 'drone') h.y = h.by + Math.sin(S.t * h.sp + h.ph) * h.amp;
        else h.y = h.by + Math.sin(S.t * 0.05 + h.ph) * h.amp;
        h.y = U_clamp(h.y, CEIL + 16, FLOOR - 24);
        if (h.hit) { h.vy = (h.vy || -4) + 0.4; h.y += h.vy; h.spin = (h.spin || 0) + 0.2; continue; }
        const sx = h.x - S.dist;
        for (const c of S.cats) {
          if (c.dead) continue;
          const rx = h.kind === 'drone' ? 26 : 24, ry = h.kind === 'drone' ? 16 : 13;
          if (Math.abs(sx - c.x) < rx + 12 && Math.abs(h.y - c.y) < ry + 14) {
            if (c.turbo > 0) { h.hit = true; g.sfx('bounce', { p: 1.3 }); g.burst(sx, h.y, { n: 10, color: ['#ffffff', '#ffd84d'], speed: 3, life: 20 }); g.score += 0; continue; }
            if (crash(g, c, h.kind)) { /* נפגע */ }
          }
        }
      }
      compact(S.haz, h => h.x - S.dist > -80 && h.y < H + 60);
      // ניקוד וסוף
      const m = Math.floor(S.dist / PXM);
      if (g.mode === '2p') {
        const dead = S.cats.filter(c => c.dead);
        if (dead.length && !S.over) {
          S.over = 1;
          if (dead.length === 2) S.winner = null; else S.winner = S.cats.find(c => !c.dead).i;
        }
        if (S.over && ++S.over > 70) {
          const f = S.cats[0].fish + ' · ' + S.cats[1].fish;
          if (S.winner === null) g.end({ result: 'draw', score: null, text: g.t('fish') + ': ' + f });
          else g.end({ winner: g.t(S.winner ? 'p2' : 'p1'), score: null, text: g.t('dist') + ': ' + m + ' ' + g.t('unit') + ' · ' + g.t('fish') + ': ' + f });
          return;
        }
        g.hud([[g.t('dist'), m + ' ' + g.t('unit')], [g.t('p1'), '🐟 ' + S.cats[0].fish + ' · ⛽' + Math.round(S.cats[0].fuel), SKIN[0].fur], [g.t('p2'), '🐟 ' + S.cats[1].fish + ' · ⛽' + Math.round(S.cats[1].fuel), SKIN[1].fur]]);
      } else {
        const c = S.cats[0];
        g.score = c.dead ? g.score : m;
        if (c.dead && !S.over) S.over = 1;
        if (S.over && ++S.over > 75) { g.end({ score: g.score, scoreLabel: g.t('dist'), text: g.t('flew', { n: g.score, f: c.fish }) }); return; }
        const b = g.getBest();
        g.hud([[g.t('dist'), g.score + ' ' + g.t('unit')], [g.t('fish'), c.fish], [g.t('best'), b === null ? '—' : Math.max(b, g.score) + ' ' + g.t('unit')]]);
      }
    },

    bot(g) {
      const S = g.s;
      botCat(g, S, S.cats[0], 'KeyW');
      if (S.cats[1]) botCat(g, S, S.cats[1], 'ArrowUp');
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      // בשני שחקנים: החצי השמאלי לשחקן 1, הימני לשחקן 2
      const idx = g.mode === '2p' ? (p.x < W / 2 ? 0 : 1) : 0;
      if (type === 'down') { const c = S.cats[idx]; if (c) { c.ptrHold = true; c.ptrId = p.id; } }
      else if (type === 'up') for (const c of S.cats) if (c.ptrId === p.id) c.ptrHold = false;
    },
    onPause(g) { if (g.s) for (const c of g.s.cats) c.ptrHold = false; },

    draw(g, ctx) {
      const S = g.s, t = S.t / 60;
      drawCity(ctx, S.dist, t, skyAt(S.dist / PXM));
      for (const f of S.fish) { const x = f.x - S.dist; if (x > -30 && x < W + 30) drawFish(ctx, x, f.y, t); }
      for (const p of S.pows) { const x = p.x - S.dist; if (x > -30 && x < W + 30) drawPower(ctx, x, p.y, p.kind, t); }
      for (const h of S.haz) {
        const x = h.x - S.dist;
        if (x < -60 || x > W + 60) continue;
        ctx.save();
        if (h.hit) { ctx.translate(x, h.y); ctx.rotate(h.spin); ctx.translate(-x, -h.y); }
        if (h.kind === 'drone') drawDrone(ctx, x, h.y, t, h.ph); else drawPigeon(ctx, x, h.y, t, h.ph);
        ctx.restore();
      }
      for (let i = S.cats.length - 1; i >= 0; i--) {
        const c = S.cats[i];
        if (c.turbo > 0 && !c.dead) {
          ctx.globalAlpha = 0.5;
          for (let k = 1; k < 5; k++) { ctx.fillStyle = 'rgba(255,230,107,' + (0.3 - k * 0.06) + ')'; ctx.beginPath(); ctx.ellipse(c.x - k * 22, c.y, 26, 16, 0, 0, TAU); ctx.fill(); }
          ctx.globalAlpha = 1;
        }
        if (c.magnet > 0 && !c.dead) { ctx.strokeStyle = 'rgba(255,90,122,' + (0.25 + 0.15 * Math.sin(t * 10)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c.x, c.y, 50 + Math.sin(t * 6) * 5, 0, TAU); ctx.stroke(); }
        drawCat(ctx, c, t, SKIN[i]);
        // מד דלק קטן מעל החתול
        if (!c.dead && !g.demo) {
          const fx = c.x - 22, fy = c.y - 46;
          ctx.fillStyle = 'rgba(0,0,0,.4)'; GK.U.rr(ctx, fx, fy, 44, 7, 3); ctx.fill();
          const k = c.fuel / FUEL_MAX;
          ctx.fillStyle = k > 0.35 ? '#7fe8ff' : k > 0.15 ? '#ffd84d' : '#ff6a6a';
          if (k > 0) { GK.U.rr(ctx, fx + 1, fy + 1, 42 * k, 5, 2.5); ctx.fill(); }
          if (g.mode === '2p') g.text(ctx, i ? '2' : '1', c.x - 32, fy + 3, { size: 13, color: SKIN[i].fur, stroke: 'rgba(0,0,0,.6)', strokeW: 3 });
        }
      }
      if (g.mode === '2p' && S.t < 200 && !g.demo) {
        ctx.globalAlpha = Math.max(0, 1 - S.t / 200) * 0.6;
        ctx.strokeStyle = '#ffffff'; ctx.setLineDash([10, 10]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2, 40); ctx.lineTo(W / 2, H - 40); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / W, w / W); ctx.translate(0, -(H - h * W / w) * 0.85);
      drawCity(ctx, 2200, 1.2, [mix('#ff8f6b', '#2c2f74', 0.3), '#ffd59a', 0]);
      for (let i = 0; i < 9; i++) drawFish(ctx, 330 + i * 40, 300 + Math.sin(i * 0.6) * 40, 0.3 + i * 0.1, 1.1);
      drawPigeon(ctx, 690, 200, 0.2, 1);
      drawDrone(ctx, 610, 440, 0.4, 2);
      drawPower(ctx, 730, 330, 'shield', 0.5);
      ctx.translate(220, 330); ctx.scale(1.9, 1.9);
      for (let i = 1; i < 8; i++) { ctx.globalAlpha = 0.5 - i * 0.06; ctx.fillStyle = '#bff6ff'; ctx.beginPath(); ctx.arc(-20 - i * 9, 24 + i * 5, 5 - i * 0.4, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      drawCat(ctx, { x: 0, y: 0, vy: -4, firing: true, ground: false, dead: 0, inv: 0, turbo: 0, shield: false }, 0.4, SKIN[0]);
      ctx.restore();
    },
  });
})();
