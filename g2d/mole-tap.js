// ============================================================
//  קפצונים בגינה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  קפצונים פרוותיים קופצים מ-9 גומות בגינה. מקישים עליהם בפטיש הגומי —
//  אבל לא על מי שמחזיק פרח! קפצון זהב שווה בונוס וזמן. 60 שניות, והקצב עולה.
//  מקלדת: מקשי המספרים בסידור של לוח המספרים (7 8 9 למעלה), או Q W E / A S D / Z X C.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const W = 800, H = 600, ROUND = 60;
  const HX = [215, 400, 585], HY = [262, 392, 522];
  const HOLES = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) HOLES.push({ x: HX[c], y: HY[r], r, c });
  // סידור לוח המספרים: 7 8 9 בשורה העליונה
  const KEYMAP = {};
  [['7', '8', '9'], ['4', '5', '6'], ['1', '2', '3']].forEach((row, r) => row.forEach((d, c) => { KEYMAP['Numpad' + d] = r * 3 + c; KEYMAP['Digit' + d] = r * 3 + c; }));
  [['KeyQ', 'KeyW', 'KeyE'], ['KeyA', 'KeyS', 'KeyD'], ['KeyZ', 'KeyX', 'KeyC']].forEach((row, r) => row.forEach((k, c) => { KEYMAP[k] = r * 3 + c; }));
  const FUR = [
    { body: '#ff9ec7', dark: '#d25f93', belly: '#ffe1ee' },
    { body: '#7fd8d0', dark: '#3a9e96', belly: '#dcfbf7' },
    { body: '#ffc86b', dark: '#d28d22', belly: '#fff0cf' },
    { body: '#b9a3ff', dark: '#7a62cc', belly: '#efe8ff' },
  ];
  const GOLD = { body: '#ffd84d', dark: '#c99400', belly: '#fff6c4' };
  const SPEED = [
    { spawn: [1.05, 0.55], up: [1.5, 0.85], max: [1, 3] },
    { spawn: [0.9, 0.42], up: [1.25, 0.68], max: [1, 3] },
    { spawn: [0.78, 0.33], up: [1.05, 0.55], max: [2, 4] },
  ];

  const lerp = (a, b, t) => a + (b - a) * t;
  function holeTop(h) { return h.y - 2; }
  // כמה הקפצון בחוץ: 0 בפנים, 1 בחוץ לגמרי
  function outAmt(m) {
    if (m.ph === 'rise') return Math.min(1, m.t / 0.16);
    if (m.ph === 'up') return 1;
    if (m.ph === 'sink') return Math.max(0, 1 - m.t / 0.18);
    if (m.ph === 'bonk') return m.t < 0.32 ? 0.92 : Math.max(0, 0.92 - (m.t - 0.32) / 0.2);
    return 0;
  }
  const hittable = m => m && (m.ph === 'rise' || m.ph === 'up') && outAmt(m) > 0.25;

  function progress(g) { return Math.min(1, g.s.time / ROUND); }
  function spawn(g) {
    const S = g.s, sp = SPEED[g.diff], k = progress(g);
    const maxUp = Math.round(lerp(sp.max[0], sp.max[1], k));
    const busy = S.critters.filter(Boolean).length;
    if (busy >= maxUp) return;
    const free = [];
    HOLES.forEach((h, i) => { if (!S.critters[i] && S.cool[i] <= 0) free.push(i); });
    if (!free.length) return;
    const i = free[Math.floor(Math.random() * free.length)];
    let type = 'norm';
    const r = Math.random();
    const flowerP = 0.12 + k * 0.14, goldP = 0.05, tuffP = k > 0.25 ? 0.12 : 0;
    if (r < goldP) type = 'gold';
    else if (r < goldP + flowerP) type = 'flower';
    else if (r < goldP + flowerP + tuffP) type = 'tuff';
    const upT = lerp(sp.up[0], sp.up[1], k) * (type === 'gold' ? 0.75 : type === 'flower' ? 1.25 : type === 'tuff' ? 1.4 : 1) * (0.85 + Math.random() * 0.3);
    S.critters[i] = { ph: 'rise', t: 0, upT, type, hp: type === 'tuff' ? 2 : 1, fur: type === 'gold' ? GOLD : FUR[Math.floor(Math.random() * FUR.length)], look: Math.random() < 0.5 ? -1 : 1, blink: 0, hit: false, wob: 0 };
    g.sfx('pop', { p: 0.8 + Math.random() * 0.4 });
  }

  function whack(g, i) {
    const S = g.s;
    if (S.over || i < 0 || i > 8) return;
    const h = HOLES[i], m = S.critters[i];
    S.hammer = { x: h.x + 26, y: h.y - 70, t: 0 };
    if (!hittable(m)) {
      // גומה ריקה: רק "בום" באדמה
      S.combo = 0;
      g.sfx('place', { p: 0.6 });
      g.burst(h.x, h.y + 6, { n: 8, color: ['#7a4a26', '#a86e3c'], speed: 2, life: 20, gravity: 0.2, dir: -Math.PI / 2, spread: 2 });
      S.misses++;
      return;
    }
    if (m.type === 'flower') {
      m.ph = 'bonk'; m.t = 0; m.sad = true;
      S.combo = 0;
      const lose = 15;
      g.score = Math.max(0, g.score - lose);
      g.float(h.x, h.y - 110, '-' + lose, { color: '#ff6b81', size: 28 });
      g.burst(h.x + 20, h.y - 70, { n: 22, color: ['#ff6fa5', '#ffd1e3', '#ffe066', '#6fd46f'], speed: 3.5, life: 40 });
      g.sfx('error'); g.shake(5); g.flash('#ff6b81', 0.15);
      g.msg(g.t('flowerOops'), 900, '#ff9eb8');
      S.flowersHit++;
      return;
    }
    m.hp--;
    if (m.hp > 0) {
      // קפצון עם כובע בלוט — צריך שתי מכות
      m.wob = 1; m.capOff = true;
      g.sfx('bounce', { p: 1.4 });
      g.burst(h.x, h.y - 100, { n: 10, color: ['#8a5a2b', '#c8925a'], speed: 3, life: 26 });
      g.float(h.x, h.y - 120, '!', { color: '#ffd166', size: 30 });
      return;
    }
    m.ph = 'bonk'; m.t = 0;
    S.combo++; S.bestCombo = Math.max(S.bestCombo, S.combo); S.hits++;
    const mult = Math.min(4, 1 + Math.floor(S.combo / 5));
    let pts = (m.type === 'gold' ? 50 : m.type === 'tuff' ? 20 : 10) * mult;
    g.score += pts;
    if (m.type === 'gold') {
      S.timeLeft = Math.min(ROUND, S.timeLeft + 3);
      g.float(h.x, h.y - 145, g.t('plusTime'), { color: '#7cf0ff', size: 22, life: 70 });
      g.burst(h.x, h.y - 70, { n: 34, color: ['#ffd84d', '#fff6c4', '#ffae00', '#ffffff'], speed: 5, life: 50 });
      g.sfx('power'); g.flash('#ffe680', 0.2);
    } else {
      g.burst(h.x, h.y - 80, { n: 14, color: ['#ffffff', '#ffe066', m.fur.body], speed: 3.5, life: 30 });
      g.sfx('bounce', { p: 0.9 + Math.min(0.6, S.combo * 0.03) });
      g.tone({ f: 900 + Math.min(12, S.combo) * 40, f2: 1400, dur: 0.06, type: 'square', vol: 0.04, delay: 0.03 });
    }
    g.float(h.x, h.y - 120, '+' + pts, { color: m.type === 'gold' ? '#ffd84d' : '#ffffff', size: mult > 1 ? 30 : 26 });
    if (S.combo > 0 && S.combo % 5 === 0) { g.msg(g.t('combo', { n: Math.min(4, 1 + S.combo / 5) }), 900, '#ffd166'); g.sfx('score'); }
    g.shake(3);
  }

  function hitTest(x, y) {
    for (let i = 0; i < 9; i++) { const h = HOLES[i]; if (Math.abs(x - h.x) < 78 && y > h.y - 150 && y < h.y + 36) return i; }
    return -1;
  }

  // ---------- ציור ----------
  function drawGarden(U, ctx, w, h, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.3);
    sky.addColorStop(0, '#7fd3ff'); sky.addColorStop(1, '#cdf0ff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h * 0.3);
    // שמש
    const sx = w * 0.86, sy = h * 0.09;
    const sg = ctx.createRadialGradient(sx, sy, 5, sx, sy, h * 0.12);
    sg.addColorStop(0, 'rgba(255,250,200,1)'); sg.addColorStop(0.4, 'rgba(255,230,120,.9)'); sg.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = sg; ctx.fillRect(sx - h * 0.12, sy - h * 0.12, h * 0.24, h * 0.24);
    // עננים
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    for (let i = 0; i < 3; i++) {
      const cx = ((i * 290 + t * (8 + i * 3)) % (w + 200)) - 100, cy = h * (0.06 + i * 0.05);
      for (const [dx, dy, r] of [[0, 0, 22], [24, -8, 26], [50, 0, 20], [26, 8, 18]]) { ctx.beginPath(); ctx.arc(cx + dx * w / 800, cy + dy * w / 800, r * w / 800, 0, TAU); ctx.fill(); }
    }
    // גבעות
    ctx.fillStyle = '#8fd46a';
    ctx.beginPath(); ctx.moveTo(0, h * 0.3);
    for (let x = 0; x <= w; x += 20) ctx.lineTo(x, h * 0.25 + Math.sin(x / w * 5) * h * 0.025);
    ctx.lineTo(w, h * 0.3); ctx.fill();
    // גדר
    const fy = h * 0.22;
    for (let x = 6; x < w; x += w / 26) {
      ctx.fillStyle = '#fff6e6'; ctx.beginPath(); ctx.moveTo(x, fy + h * 0.09); ctx.lineTo(x, fy + 8); ctx.lineTo(x + w / 64, fy); ctx.lineTo(x + w / 32, fy + 8); ctx.lineTo(x + w / 32, fy + h * 0.09); ctx.fill();
      ctx.fillStyle = 'rgba(160,130,90,.35)'; ctx.fillRect(x + w / 32 - 3, fy + 8, 3, h * 0.08);
    }
    ctx.fillStyle = '#efe2c8'; ctx.fillRect(0, fy + h * 0.035, w, 8); ctx.fillRect(0, fy + h * 0.07, w, 8);
    // דשא
    const gr = ctx.createLinearGradient(0, h * 0.28, 0, h);
    gr.addColorStop(0, '#79c94e'); gr.addColorStop(1, '#4f9e33');
    ctx.fillStyle = gr; ctx.fillRect(0, h * 0.29, w, h * 0.71);
    // פסי כיסוח
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    for (let i = 0; i < 8; i += 2) ctx.fillRect(i * w / 8, h * 0.29, w / 8, h);
    // פרחים וגבעולים מפוזרים
    for (let i = 0; i < 40; i++) {
      const x = (i * 197.3) % w, y = h * 0.32 + ((i * 131.7) % (h * 0.66));
      ctx.strokeStyle = 'rgba(40,110,30,.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 8); ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 9); ctx.stroke();
      if (i % 4 === 0) {
        const c = ['#fff', '#ffe066', '#ff9ec7', '#b9a3ff'][i % 16 / 4 | 0];
        ctx.fillStyle = c;
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 4, y - 12 + Math.sin(a) * 4, 3, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.arc(x, y - 12, 2.5, 0, TAU); ctx.fill();
      }
    }
  }
  function drawHoleBack(ctx, x, y, s) {
    s = s || 1;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y + 10 * s, 78 * s, 30 * s, 0, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(x, y - 4 * s, 4, x, y, 62 * s);
    g.addColorStop(0, '#1a0d05'); g.addColorStop(1, '#4a2a14');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 62 * s, 22 * s, 0, 0, TAU); ctx.fill();
  }
  function drawHoleFront(ctx, x, y, s) {
    s = s || 1;
    // תלולית האדמה שמסתירה את התחתית
    const g = ctx.createLinearGradient(0, y - 4 * s, 0, y + 30 * s);
    g.addColorStop(0, '#a8743f'); g.addColorStop(1, '#6e4320');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, 74 * s, 26 * s, 0, 0, Math.PI);
    ctx.ellipse(x, y + 2 * s, 62 * s, 16 * s, 0, Math.PI, 0, true);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,220,170,.25)';
    for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.arc(x + k * 18 * s, y + (19 - Math.abs(k) * 2.5) * s, 3 * s, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#3f8f2c'; ctx.lineWidth = 2.5 * s;
    for (const dx of [-66, -56, 58, 68]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y + 12 * s); ctx.lineTo(x + (dx + (dx > 0 ? 6 : -6)) * s, y - 2 * s); ctx.stroke(); }
  }
  function drawFlower(ctx, x, y, s, droop) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(droop || 0);
    ctx.strokeStyle = '#3aa53a'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 22 * s); ctx.lineTo(0, -10 * s); ctx.stroke();
    ctx.fillStyle = '#5fc95f'; ctx.beginPath(); ctx.ellipse(7 * s, 8 * s, 7 * s, 3.5 * s, -0.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff5fa2';
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 9 * s, -14 * s + Math.sin(a) * 9 * s, 7 * s, 5 * s, a, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(0, -14 * s, 6 * s, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // הקפצון: (x, y) = מרכז הגומה, out = כמה הוא בחוץ
  function drawCritter(U, ctx, x, y, out, m, t, s) {
    s = s || 1;
    const F = m.fur, bonk = m.ph === 'bonk' && !m.sad;
    const sq = bonk ? Math.max(0.72, 1 - Math.sin(Math.min(1, m.t / 0.12) * Math.PI) * 0.3) : 1;
    const wob = m.wob ? Math.sin(m.wob * 30) * m.wob * 0.15 : 0;
    const cy = y + 64 * s - out * 116 * s;
    ctx.save();
    // רק מה שמעל שפת הגומה נראה
    ctx.beginPath(); ctx.rect(x - 90 * s, y - 240 * s, 180 * s, 240 * s + 4 * s); ctx.clip();
    ctx.translate(x, cy + 40 * s); ctx.rotate(wob); ctx.scale(1 / Math.sqrt(sq), sq); ctx.translate(0, -40 * s);
    if (m.type === 'gold') { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 24 * s; }
    // אוזניים
    ctx.fillStyle = F.dark;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 26 * s, -40 * s, 11 * s, 19 * s, sd * 0.35, 0, TAU); ctx.fill(); }
    ctx.fillStyle = F.belly;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 26 * s, -38 * s, 5 * s, 11 * s, sd * 0.35, 0, TAU); ctx.fill(); }
    // גוף
    const bg = ctx.createRadialGradient(-14 * s, -18 * s, 4 * s, 0, 0, 52 * s);
    bg.addColorStop(0, U.shade(F.body, 0.35)); bg.addColorStop(1, F.dark);
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 6 * s, 44 * s, 50 * s, 0, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    // פרווה (שערות קטנות למעלה)
    ctx.strokeStyle = F.dark; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6 * s, -42 * s); ctx.quadraticCurveTo(-2 * s, -56 * s, 6 * s, -50 * s); ctx.stroke();
    ctx.fillStyle = F.belly; ctx.beginPath(); ctx.ellipse(0, 22 * s, 26 * s, 26 * s, 0, 0, TAU); ctx.fill();
    // עיניים
    const dizzy = bonk && m.t > 0.08;
    for (const sd of [-1, 1]) {
      const ex = sd * 15 * s, ey = -12 * s;
      if (dizzy) {
        ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 3 * s;
        ctx.beginPath(); for (let a = 0; a < 9; a++) { const rr = a * 0.9 * s, aa = a * 1.2 + t * 10; ctx.lineTo(ex + Math.cos(aa) * rr, ey + Math.sin(aa) * rr); } ctx.stroke();
      } else if (m.sad) {
        ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 3 * s;
        ctx.beginPath(); ctx.arc(ex, ey + 4 * s, 6 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
        ctx.fillStyle = '#7cd4ff'; ctx.beginPath(); ctx.ellipse(ex + sd * 2 * s, ey + 12 * s + (m.t * 30 % 10) * s, 3 * s, 4.5 * s, 0, 0, TAU); ctx.fill();
      } else if (m.blink > 0) {
        ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(ex - 7 * s, ey); ctx.lineTo(ex + 7 * s, ey); ctx.stroke();
      } else {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, ey, 10 * s, 12 * s, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#2a1a2a'; ctx.beginPath(); ctx.arc(ex + m.look * 3 * s, ey + 2 * s, 6 * s, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + m.look * 3 * s - 2 * s, ey - 1 * s, 2.2 * s, 0, TAU); ctx.fill();
      }
    }
    // אף, שפם ופה
    ctx.fillStyle = '#ff6f91'; ctx.beginPath(); ctx.ellipse(0, 2 * s, 7 * s, 5 * s, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,40,.55)'; ctx.lineWidth = 1.6 * s;
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 10 * s, 4 * s); ctx.lineTo(sd * 30 * s, 0); ctx.moveTo(sd * 10 * s, 7 * s); ctx.lineTo(sd * 30 * s, 9 * s); ctx.stroke(); }
    ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    if (dizzy) { ctx.ellipse(0, 15 * s, 5 * s, 6 * s, 0, 0, TAU); }
    else if (m.sad) ctx.arc(0, 19 * s, 6 * s, Math.PI * 1.15, Math.PI * 1.85);
    else { ctx.arc(-4 * s, 9 * s, 4 * s, 0.2, Math.PI - 0.2); ctx.moveTo(8 * s, 9 * s); ctx.arc(4 * s, 9 * s, 4 * s, 0.2, Math.PI - 0.2); }
    ctx.stroke();
    if (!dizzy && !m.sad) { ctx.fillStyle = '#fff'; ctx.fillRect(-3 * s, 11 * s, 6 * s, 5 * s); }
    ctx.fillStyle = 'rgba(255,110,150,.4)';
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 27 * s, 6 * s, 7 * s, 4 * s, 0, 0, TAU); ctx.fill(); }
    // כובע בלוט (צריך שתי מכות)
    if (m.type === 'tuff' && !m.capOff) {
      ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.ellipse(0, -36 * s, 34 * s, 16 * s, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#6b4220'; ctx.fillRect(-34 * s, -38 * s, 68 * s, 7 * s);
      ctx.strokeStyle = 'rgba(255,220,160,.35)'; ctx.lineWidth = 2 * s;
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 11 * s, -38 * s); ctx.lineTo(k * 9 * s, -50 * s); ctx.stroke(); }
      ctx.fillStyle = '#5a3418'; ctx.fillRect(-3 * s, -58 * s, 6 * s, 9 * s);
    }
    if (m.type === 'gold') {
      ctx.fillStyle = '#fff6c4';
      for (let k = 0; k < 3; k++) { const a = t * 3 + k * 2.1; star(ctx, Math.cos(a) * 52 * s, -10 * s + Math.sin(a) * 30 * s, 5 * s); }
    }
    // כפות על השפה
    ctx.fillStyle = F.body;
    if (m.type === 'flower') drawFlower(ctx, 38 * s, 20 * s, s, m.sad ? 0.9 : 0.15);
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 22 * s, 40 * s, 12 * s, 9 * s, 0, 0, TAU); ctx.fillStyle = F.body; ctx.fill(); }
    ctx.restore();
    // כוכבי סחרחורת
    if (dizzy && out > 0.3) {
      ctx.fillStyle = '#ffe066';
      for (let k = 0; k < 3; k++) { const a = t * 6 + k * TAU / 3; star(ctx, x + Math.cos(a) * 34 * s, cy - 58 * s + Math.sin(a) * 9 * s, 7 * s); }
    }
  }
  function star(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }
  function drawHammer(ctx, x, y, swing, s) {
    s = s || 1;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5 + swing * 1.1);
    ctx.fillStyle = '#c98a4b'; ctx.fillRect(-5 * s, -10 * s, 10 * s, 78 * s);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-3 * s, -10 * s, 3 * s, 78 * s);
    const hg = ctx.createLinearGradient(0, -38 * s, 0, 8 * s);
    hg.addColorStop(0, '#ff7b7b'); hg.addColorStop(1, '#c9302c');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.ellipse(-34 * s, -16 * s, 12 * s, 22 * s, 0, 0, TAU); ctx.fill();
    ctx.fillRect(-34 * s, -38 * s, 68 * s, 44 * s);
    ctx.beginPath(); ctx.ellipse(34 * s, -16 * s, 12 * s, 22 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(-8 * s, -38 * s, 16 * s, 44 * s);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-30 * s, -34 * s, 60 * s, 8 * s);
    ctx.restore();
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: {
      title: 'קפצונים בגינה',
      tagline: 'פטיש גומי, 9 גומות והרבה קפצונים חצופים',
      help: ['קפצונים קופצים מהגומות — הקש עליהם עם הפטיש!', '🌸 מי שמחזיק פרח — אל תיגע בו! (מוריד נקודות)', '⭐ קפצון זהב: 50 נקודות ועוד 3 שניות · 🌰 כובע בלוט: שתי מכות', 'מקלדת: מקשי המספרים כמו בלוח המספרים (7 8 9 למעלה) או Q W E / A S D / Z X C', 'כל 5 פגיעות ברצף — הכפלה! 60 שניות, והקצב עולה'],
      helpTouch: ['קפצונים קופצים מהגומות — הקש עליהם!', '🌸 מי שמחזיק פרח — אל תיגע בו! (מוריד נקודות)', '⭐ קפצון זהב: 50 נקודות ועוד 3 שניות · 🌰 כובע בלוט: שתי מכות', 'כל 5 פגיעות ברצף — הכפלה! 60 שניות, והקצב עולה'],
      flowerOops: 'אוי! הוא רק רצה לתת לך פרח', plusTime: '+3 שניות', combo: 'כפול {n}!', hits: 'פגיעות', bestCombo: 'רצף הכי ארוך', hurry: '10 שניות אחרונות!', summary: 'פגיעות: {h} · רצף הכי ארוך: {c}',
    },
    en: {
      title: 'Garden Hoppers',
      tagline: 'A rubber mallet, 9 holes and lots of cheeky hoppers',
      help: ['Hoppers pop out of the holes — bonk them with the mallet!', '🌸 Holding a flower? Don’t touch it! (costs points)', '⭐ Golden hopper: 50 points and 3 more seconds · 🌰 Acorn hat: two bonks', 'Keys: number keys laid out like a numpad (7 8 9 on top) or Q W E / A S D / Z X C', 'Every 5 hits in a row — a multiplier! 60 seconds, getting faster'],
      helpTouch: ['Hoppers pop out of the holes — tap them!', '🌸 Holding a flower? Don’t touch it! (costs points)', '⭐ Golden hopper: 50 points and 3 more seconds · 🌰 Acorn hat: two bonks', 'Every 5 hits in a row — a multiplier! 60 seconds, getting faster'],
      flowerOops: 'Oops! It just wanted to give you a flower', plusTime: '+3 seconds', combo: 'x{n}!', hits: 'Hits', bestCombo: 'Longest streak', hurry: 'Last 10 seconds!', summary: 'Hits: {h} · Longest streak: {c}',
    },
    ar: {
      title: 'قافزو الحديقة',
      tagline: 'مطرقة مطاطية، 9 حفر والكثير من القافزين المشاغبين',
      help: ['القافزون يخرجون من الحفر — اضربهم بالمطرقة!', '🌸 من يحمل وردة — لا تلمسه! (تخسر نقاطاً)', '⭐ القافز الذهبي: 50 نقطة و3 ثوانٍ إضافية · 🌰 قبعة البلوط: ضربتان', 'المفاتيح: أرقام بترتيب لوحة الأرقام (7 8 9 في الأعلى) أو Q W E / A S D / Z X C', 'كل 5 ضربات متتالية — مضاعفة! 60 ثانية والسرعة تزداد'],
      helpTouch: ['القافزون يخرجون من الحفر — المسهم!', '🌸 من يحمل وردة — لا تلمسه! (تخسر نقاطاً)', '⭐ القافز الذهبي: 50 نقطة و3 ثوانٍ إضافية · 🌰 قبعة البلوط: ضربتان', 'كل 5 ضربات متتالية — مضاعفة! 60 ثانية والسرعة تزداد'],
      flowerOops: 'أوه! كان يريد فقط أن يعطيك وردة', plusTime: '+3 ثوانٍ', combo: '×{n}!', hits: 'الإصابات', bestCombo: 'أطول سلسلة', hurry: 'آخر 10 ثوانٍ!', summary: 'الإصابات: {h} · أطول سلسلة: {c}',
    },
    es: {
      title: 'Saltarines del Jardín',
      tagline: 'Un mazo de goma, 9 agujeros y muchos saltarines traviesos',
      help: ['Los saltarines salen de los agujeros: ¡dales con el mazo!', '🌸 ¿Lleva una flor? ¡No lo toques! (resta puntos)', '⭐ Saltarín dorado: 50 puntos y 3 segundos más · 🌰 Gorro de bellota: dos golpes', 'Teclas: números como en el teclado numérico (7 8 9 arriba) o Q W E / A S D / Z X C', 'Cada 5 aciertos seguidos, ¡multiplicador! 60 segundos y cada vez más rápido'],
      helpTouch: ['Los saltarines salen de los agujeros: ¡tócalos!', '🌸 ¿Lleva una flor? ¡No lo toques! (resta puntos)', '⭐ Saltarín dorado: 50 puntos y 3 segundos más · 🌰 Gorro de bellota: dos golpes', 'Cada 5 aciertos seguidos, ¡multiplicador! 60 segundos y cada vez más rápido'],
      flowerOops: '¡Uy! Solo quería darte una flor', plusTime: '+3 segundos', combo: '¡x{n}!', hits: 'Aciertos', bestCombo: 'Mejor racha', hurry: '¡Últimos 10 segundos!', summary: 'Aciertos: {h} · Mejor racha: {c}',
    },
    fr: {
      title: 'Les Sauteurs du Jardin',
      tagline: 'Un maillet en caoutchouc, 9 trous et plein de sauteurs coquins',
      help: ['Les sauteurs sortent des trous : tape-les avec le maillet !', '🌸 Il tient une fleur ? N’y touche pas ! (ça enlève des points)', '⭐ Sauteur doré : 50 points et 3 secondes en plus · 🌰 Chapeau gland : deux coups', 'Touches : chiffres comme sur le pavé numérique (7 8 9 en haut) ou Q W E / A S D / Z X C', 'Tous les 5 coups d’affilée, un multiplicateur ! 60 secondes, de plus en plus vite'],
      helpTouch: ['Les sauteurs sortent des trous : touche-les !', '🌸 Il tient une fleur ? N’y touche pas ! (ça enlève des points)', '⭐ Sauteur doré : 50 points et 3 secondes en plus · 🌰 Chapeau gland : deux coups', 'Tous les 5 coups d’affilée, un multiplicateur ! 60 secondes, de plus en plus vite'],
      flowerOops: 'Oups ! Il voulait juste t’offrir une fleur', plusTime: '+3 secondes', combo: 'x{n} !', hits: 'Coups', bestCombo: 'Meilleure série', hurry: 'Les 10 dernières secondes !', summary: 'Coups : {h} · Meilleure série : {c}',
    },
    pt: {
      title: 'Saltitantes do Jardim',
      tagline: 'Uma marreta de borracha, 9 buracos e muitos saltitantes travessos',
      help: ['Os saltitantes saem dos buracos: acerte-os com a marreta!', '🌸 Está segurando uma flor? Não toque! (perde pontos)', '⭐ Saltitante dourado: 50 pontos e mais 3 segundos · 🌰 Chapéu de bolota: dois golpes', 'Teclas: números como no teclado numérico (7 8 9 em cima) ou Q W E / A S D / Z X C', 'A cada 5 acertos seguidos, multiplicador! 60 segundos, cada vez mais rápido'],
      helpTouch: ['Os saltitantes saem dos buracos: toque neles!', '🌸 Está segurando uma flor? Não toque! (perde pontos)', '⭐ Saltitante dourado: 50 pontos e mais 3 segundos · 🌰 Chapéu de bolota: dois golpes', 'A cada 5 acertos seguidos, multiplicador! 60 segundos, cada vez mais rápido'],
      flowerOops: 'Ops! Ele só queria te dar uma flor', plusTime: '+3 segundos', combo: 'x{n}!', hits: 'Acertos', bestCombo: 'Maior sequência', hurry: 'Últimos 10 segundos!', summary: 'Acertos: {h} · Maior sequência: {c}',
    },
    ru: {
      title: 'Попрыгунчики в саду',
      tagline: 'Резиновый молоток, 9 норок и куча озорных попрыгунчиков',
      help: ['Попрыгунчики выглядывают из норок — стукни их молотком!', '🌸 Держит цветок? Не трогай! (минус очки)', '⭐ Золотой попрыгунчик: 50 очков и +3 секунды · 🌰 Шапка-жёлудь: два удара', 'Клавиши: цифры как на цифровом блоке (7 8 9 сверху) или Q W E / A S D / Z X C', 'Каждые 5 попаданий подряд — множитель! 60 секунд, всё быстрее'],
      helpTouch: ['Попрыгунчики выглядывают из норок — нажимай на них!', '🌸 Держит цветок? Не трогай! (минус очки)', '⭐ Золотой попрыгунчик: 50 очков и +3 секунды · 🌰 Шапка-жёлудь: два удара', 'Каждые 5 попаданий подряд — множитель! 60 секунд, всё быстрее'],
      flowerOops: 'Ой! Он просто хотел подарить цветок', plusTime: '+3 секунды', combo: 'x{n}!', hits: 'Попадания', bestCombo: 'Лучшая серия', hurry: 'Последние 10 секунд!', summary: 'Попадания: {h} · Лучшая серия: {c}',
    },
    de: {
      title: 'Gartenhüpfer',
      tagline: 'Ein Gummihammer, 9 Löcher und jede Menge freche Hüpfer',
      help: ['Hüpfer springen aus den Löchern – hau sie mit dem Hammer!', '🌸 Hält er eine Blume? Nicht anfassen! (kostet Punkte)', '⭐ Goldhüpfer: 50 Punkte und 3 Sekunden mehr · 🌰 Eichelhut: zwei Treffer', 'Tasten: Ziffern wie auf dem Ziffernblock (7 8 9 oben) oder Q W E / A S D / Z X C', 'Alle 5 Treffer in Folge – Multiplikator! 60 Sekunden, immer schneller'],
      helpTouch: ['Hüpfer springen aus den Löchern – tippe sie an!', '🌸 Hält er eine Blume? Nicht anfassen! (kostet Punkte)', '⭐ Goldhüpfer: 50 Punkte und 3 Sekunden mehr · 🌰 Eichelhut: zwei Treffer', 'Alle 5 Treffer in Folge – Multiplikator! 60 Sekunden, immer schneller'],
      flowerOops: 'Oh! Er wollte dir nur eine Blume schenken', plusTime: '+3 Sekunden', combo: 'x{n}!', hits: 'Treffer', bestCombo: 'Längste Serie', hurry: 'Letzte 10 Sekunden!', summary: 'Treffer: {h} · Längste Serie: {c}',
    },
  };

  let bgCache = null;
  function background(g) {
    if (bgCache) return bgCache;
    try {
      const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
      const x = c.getContext('2d'); x.scale(2, 2);
      drawGarden(g, x, W, H, 0);
      bgCache = c;
    } catch (e) { bgCache = null; }
    return bgCache;
  }

  GK.register('mole-tap', {
    w: W, h: H, bg: '#4f9e33', accent: '#ffd84d',
    diffs: true, diffDefault: 1,
    text: TEXT,

    init(g) {
      const S = g.s = {
        t: 0, time: 0, timeLeft: ROUND, critters: new Array(9).fill(null), cool: new Array(9).fill(0), next: 0.8,
        combo: 0, bestCombo: 0, hits: 0, misses: 0, flowersHit: 0, over: false, hammer: null, hurried: false, botWait: new Array(9).fill(0), endAt: 0,
      };
      if (g.demo) {
        S.critters[1] = { ph: 'up', t: 0, upT: 99, type: 'norm', hp: 1, fur: FUR[0], look: 1, blink: 0, wob: 0 };
        S.critters[3] = { ph: 'up', t: 0, upT: 99, type: 'flower', hp: 1, fur: FUR[1], look: -1, blink: 0, wob: 0 };
        S.critters[8] = { ph: 'up', t: 0, upT: 99, type: 'gold', hp: 1, fur: GOLD, look: -1, blink: 0, wob: 0 };
        S.critters[5] = { ph: 'rise', t: 0.08, upT: 99, type: 'tuff', hp: 2, fur: FUR[2], look: 1, blink: 0, wob: 0 };
      }
    },

    step(g) {
      const S = g.s, dt = 1 / 60;
      S.t += dt;
      if (S.hammer) { S.hammer.t += dt; if (S.hammer.t > 0.25) S.hammer = null; }
      if (!S.over) {
        S.time += dt; S.timeLeft -= dt;
        if (S.timeLeft <= 10 && !S.hurried) { S.hurried = true; g.msg(g.t('hurry'), 1100, '#ffd166'); g.sfx('power'); }
        if (S.timeLeft <= 10 && Math.floor(S.timeLeft + dt) !== Math.floor(S.timeLeft) && S.timeLeft > 0) g.sfx('tick', { p: 1.4 });
        const sp = SPEED[g.diff];
        S.next -= dt;
        if (S.next <= 0) { spawn(g); S.next = lerp(sp.spawn[0], sp.spawn[1], progress(g)) * (0.7 + Math.random() * 0.6); }
        if (S.timeLeft <= 0) {
          S.timeLeft = 0; S.over = true; S.endAt = S.t + 0.9;
          g.sfx('whoosh');
          for (let i = 0; i < 9; i++) { const m = S.critters[i]; if (m && m.ph !== 'bonk') { m.ph = 'sink'; m.t = 0; } }
        }
      } else if (S.t >= S.endAt && g.state === 'play') {
        g.end({ score: g.score, text: g.t('summary', { h: S.hits, c: S.bestCombo }) });
      }
      for (let i = 0; i < 9; i++) {
        if (S.cool[i] > 0) S.cool[i] -= dt;
        const m = S.critters[i];
        if (!m) continue;
        m.t += dt;
        if (m.wob > 0) m.wob = Math.max(0, m.wob - dt * 2.5);
        if (m.blink > 0) m.blink -= dt; else if (Math.random() < 0.006) m.blink = 0.12;
        if (m.ph === 'rise' && m.t >= 0.16) { m.ph = 'up'; m.t = 0; }
        else if (m.ph === 'up' && m.t >= m.upT) {
          m.ph = 'sink'; m.t = 0;
          if (m.type !== 'flower' && !S.over) { S.combo = 0; }
          if (m.type === 'flower' && !S.over) { g.float(HOLES[i].x, HOLES[i].y - 110, '🌸', { size: 26, color: '#fff' }); }
        } else if ((m.ph === 'sink' && m.t >= 0.18) || (m.ph === 'bonk' && m.t >= 0.52)) { S.critters[i] = null; S.cool[i] = 0.25; }
      }
      const b = g.getBest();
      const mult = Math.min(4, 1 + Math.floor(S.combo / 5));
      g.hud([[g.t('score'), g.score], [g.t('best'), b === null ? '—' : Math.max(b, g.score)], [g.t('time'), Math.ceil(S.timeLeft), S.timeLeft <= 10 ? '#ff8a80' : null], mult > 1 ? ['', '×' + mult, '#ffd166'] : null]);
    },

    idle(g) {
      const S = g.s;
      if (!S) return;
      S.t += 1 / 60;
      for (const m of S.critters) if (m) { if (m.blink > 0) m.blink -= 1 / 60; else if (Math.random() < 0.006) m.blink = 0.12; if (m.ph === 'rise') { m.t += 1 / 60; if (m.t > 0.16) { m.ph = 'up'; m.t = 0; } } }
    },

    // בוט לבדיקות: מגיב אחרי זמן תגובה אנושי, ומדלג (בדרך כלל) על מי שמחזיק פרח
    bot(g) {
      const S = g.s;
      for (let i = 0; i < 9; i++) {
        const m = S.critters[i];
        if (!hittable(m)) { S.botWait[i] = 0; continue; }
        if (m.type === 'flower' && Math.random() > 0.002) continue;
        if (!S.botWait[i]) S.botWait[i] = 14 + Math.floor(Math.random() * 20);
        if (--S.botWait[i] <= 0) { spec.onPointer(g, 'down', { x: HOLES[i].x, y: HOLES[i].y - 60, id: 7 }); S.botWait[i] = m.hp > 0 ? 8 : 0; }
      }
    },

    onKey(g, e) {
      if (e.repeat) return;
      const i = KEYMAP[e.code];
      if (i != null) whack(g, i);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      if (type === 'move') { S.px = p.x; S.py = p.y; S.ptrOn = true; try { g.canvas.style.cursor = 'none'; } catch (er) {} return; }
      if (type !== 'down') return;
      S.px = p.x; S.py = p.y;
      const i = hitTest(p.x, p.y);
      if (i >= 0) whack(g, i);
      else { S.hammer = { x: p.x + 20, y: p.y - 10, t: 0 }; g.sfx('whoosh'); }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      const t = S.t;
      const bgc = background(g);
      if (bgc) ctx.drawImage(bgc, 0, 0, W, H); else drawGarden(g, ctx, W, H, 0);
      for (let i = 0; i < 9; i++) {
        const h = HOLES[i], m = S.critters[i];
        drawHoleBack(ctx, h.x, h.y);
        if (m) drawCritter(g, ctx, h.x, holeTop(h), outAmt(m), m, t);
        drawHoleFront(ctx, h.x, h.y);
      }
      // הפטיש: עוקב אחרי העכבר, ומניף כשמקישים
      if (S.hammer) {
        const k = S.hammer.t / 0.25, swing = k < 0.4 ? k / 0.4 : 1 - (k - 0.4) / 0.6;
        drawHammer(ctx, S.hammer.x, S.hammer.y, swing);
      } else if (S.ptrOn && !g.touch && S.px != null) drawHammer(ctx, S.px + 20, S.py - 10, 0, 0.9);
      // פס זמן
      const k = Math.max(0, S.timeLeft / ROUND);
      g.rr(ctx, 200, 12, 400, 16, 8); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
      if (k > 0) { g.rr(ctx, 202, 14, 396 * k, 12, 6); ctx.fillStyle = S.timeLeft <= 10 ? (Math.floor(t * 4) % 2 ? '#ff6b6b' : '#ffb3a8') : '#7cf07c'; ctx.fill(); }
      const mult = Math.min(4, 1 + Math.floor(S.combo / 5));
      if (mult > 1 && !S.over) g.text(ctx, '×' + mult, 640, 20, { size: 26, color: '#ffd84d', stroke: '#7a4a00', strokeW: 5 });
    },

    destroy(g) { try { g.canvas.style.cursor = ''; } catch (e) {} },

    cover(ctx, w, h, k) {
      drawGarden(k, ctx, w, h, 0);
      const s = 1.2;
      const pos = [[w * 0.22, h * 0.6], [w * 0.5, h * 0.52], [w * 0.78, h * 0.6], [w * 0.36, h * 0.9], [w * 0.66, h * 0.9]];
      const cr = [
        { ph: 'up', t: 0, type: 'norm', fur: FUR[1], look: 1, blink: 0, wob: 0 },
        { ph: 'bonk', t: 0.2, type: 'norm', fur: FUR[0], look: 1, blink: 0, wob: 0 },
        { ph: 'up', t: 0, type: 'flower', fur: FUR[3], look: -1, blink: 0, wob: 0 },
        { ph: 'up', t: 0, type: 'gold', fur: GOLD, look: 1, blink: 0, wob: 0 },
        { ph: 'up', t: 0, type: 'tuff', fur: FUR[2], look: -1, blink: 0, wob: 0 },
      ];
      pos.forEach(([x, y], i) => { drawHoleBack(ctx, x, y, s); drawCritter(k, ctx, x, y - 2, i === 1 ? 0.92 : 1, cr[i], 0.4, s); drawHoleFront(ctx, x, y, s); });
      drawHammer(ctx, w * 0.5 + 50, h * 0.52 - 150, 0.75, 1.3);
      ctx.fillStyle = '#ffd84d';
      for (const [x, y, r] of [[w * 0.42, h * 0.3, 12], [w * 0.58, h * 0.27, 9], [w * 0.47, h * 0.22, 7]]) star(ctx, x, y, r);
    },
  });
  const spec = GK.games['mole-tap'];
})();
