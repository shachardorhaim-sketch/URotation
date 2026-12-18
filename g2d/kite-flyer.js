// ============================================================
//  עפיפון בחוף — משחק 2D של URotation (המנוע: g2d/kit.js)
//  ילד על החוף מעיף עפיפון שקשור אליו בחוט. הרוח משתנה: משבים, רגעי שקט, ובהמשך גם מחליפה כיוון.
//  מושכים את החוט כדי לטפס, משחררים כדי שיתרחק, ורצים על החול כדי לשנות את הזווית.
//  אוספים כוכבים ונזהרים מעצי דקל, ציפורים ועפיפונים שהשתחררו. 12 שלבים.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const SAND = 468, HAND_Y = 452;              // גובה החול, וגובה היד של הילד
    const REEL = 95, REEL_OUT = 110, LMIN = 80, LMAX = 560, RUN = 150;
  const HEARTS = 3;
  const LEVELS = [
    // stars: כמה לאסוף · time: שניות · wind: רוח בסיס · gust: משבים · lull: סיכוי לשקט · flip: האם מחליפה כיוון · birds/kites: כמה מהר מופיעים · trees
    { stars: 6, time: 90, wind: 115, gust: 25, lull: 0, flip: 0, birds: 0, kites: 0, trees: 0 },
    { stars: 7, time: 90, wind: 110, gust: 35, lull: 0.1, flip: 0, birds: 0.08, kites: 0, trees: 1 },
    { stars: 8, time: 90, wind: 105, gust: 40, lull: 0.15, flip: 0, birds: 0.12, kites: 0, trees: 1 },
    { stars: 8, time: 70, wind: 105, gust: 45, lull: 0.2, flip: 0, birds: 0.14, kites: 0.05, trees: 2 },
    { stars: 9, time: 70, wind: 100, gust: 45, lull: 0.2, flip: 1, birds: 0.14, kites: 0.06, trees: 2 },
    { stars: 9, time: 70, wind: 100, gust: 50, lull: 0.25, flip: 1, birds: 0.18, kites: 0.07, trees: 2 },
    { stars: 10, time: 70, wind: 98, gust: 55, lull: 0.25, flip: 1, birds: 0.2, kites: 0.08, trees: 2 },
    { stars: 10, time: 65, wind: 96, gust: 55, lull: 0.3, flip: 1, birds: 0.22, kites: 0.09, trees: 3 },
    { stars: 11, time: 65, wind: 95, gust: 60, lull: 0.3, flip: 1, birds: 0.25, kites: 0.1, trees: 3 },
    { stars: 12, time: 65, wind: 94, gust: 60, lull: 0.35, flip: 1, birds: 0.27, kites: 0.11, trees: 3 },
    { stars: 12, time: 60, wind: 92, gust: 65, lull: 0.35, flip: 1, birds: 0.3, kites: 0.12, trees: 3 },
    { stars: 14, time: 60, wind: 90, gust: 70, lull: 0.4, flip: 1, birds: 0.33, kites: 0.14, trees: 4 },
  ];
  const TREE_X = [70, 735, 250, 560];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ================= רוח =================
  // הרוח נעה לאט לכיוון "יעד" שמתחלף כל כמה שניות: משב, שקט או החלפת כיוון
  function windStep(g) {
    const S = g.s, L = S.L, dt = 1 / 60;
    S.windT -= dt;
    if (S.windT <= 0) {
      const r = Math.random();
      S.windT = 2.5 + Math.random() * 3;
      if (L.flip && r < 0.16 && g.time > 8) { S.dir = -S.dir; S.windKind = 'flip'; g.msg(g.t('windFlip'), 1300, '#9fe8ff'); g.sfx('whoosh'); }
      else if (r < 0.16 + L.lull) { S.windGoal = L.wind * 0.35; S.windKind = 'lull'; }
      else if (r < 0.5 + L.lull) { S.windGoal = L.wind + L.gust * (0.6 + Math.random() * 0.6); S.windKind = 'gust'; }
      else { S.windGoal = L.wind + (Math.random() - 0.5) * L.gust * 0.6; S.windKind = 'calm'; }
    }
    S.windMag += (S.windGoal - S.windMag) * 0.02;
    S.wind += (S.dir * S.windMag - S.wind) * 0.025;
  }

  // ================= העפיפון =================
  // העפיפון "תלוי" על החוט: זווית (phi) ומרחק (r) מהיד של הילד.
  // הרוח מושכת את הזווית לגובה מסוים: רוח חזקה = גבוה, שקט = נמוך. ריצה נגד הרוח מגבירה את הרוח על העפיפון,
  // משיכת החוט מקפיצה אותו למעלה, ושחרור חוט נותן לו להתרחק ולרדת קצת
  function kiteStep(g) {
    const S = g.s, k = S.kite, kid = S.kid, dt = 1 / 60;
    const hx = kid.x + 10, dir = S.wind >= 0 ? 1 : -1;
    const eff = Math.abs(S.wind) - kid.vx * dir * 0.8;          // הרוח שהעפיפון מרגיש
    let elev = -0.2 + eff * 0.0085 + (S.reel > 0 ? 0.55 : S.reel < 0 ? -0.22 : 0);
    if (k.tumble > 0) elev = -0.6;
    elev = clamp(elev, -0.6, 1.45);
    const goal = dir > 0 ? elev : Math.PI - elev;
    k.w += ((goal - k.phi) * 3.2 - k.w * 1.9 + Math.sin(g.time * 1.7 + k.seed) * 0.35 * (S.L.gust / 50)) * dt;
    k.phi += k.w * dt;
    k.r += clamp(S.len - k.r, -REEL * 1.2 * dt, REEL_OUT * dt);
    const ox = k.x, oy = k.y;
    k.x = hx + Math.cos(k.phi) * k.r; k.y = HAND_Y - Math.sin(k.phi) * k.r;
    if (k.x < 14 || k.x > W - 14) { k.x = clamp(k.x, 14, W - 14); }
    if (k.y < 24) k.y = 24;
    k.vx = (k.x - ox) / dt; k.vy = (k.y - oy) / dt;
    k.ang += ((clamp(-k.w * 0.5 + (Math.PI / 2 - k.phi) * 0.5, -0.8, 0.8) + (k.tumble > 0 ? k.tumble * 8 : 0)) - k.ang) * 0.12;
    // זנב: עוקב אחרי המקומות הקודמים
    for (const q of k.tail) { q[0] -= dir * 1.6; q[1] += 1.3; }   // הזנב נגרר עם הרוח ומטה
    k.tail.unshift([k.x, k.y]); if (k.tail.length > 26) k.tail.pop();
    if (k.tumble > 0) k.tumble -= dt;
  }
  function hurt(g, why) {
    const S = g.s, k = S.kite;
    if (S.inv > 0 || S.over) return;
    S.hearts--; S.inv = 1.6; k.tumble = 0.7;
    g.shake(7); g.sfx('hit'); g.flash('#ff6b6b', 0.18);
    g.burst(k.x, k.y, { n: 16, color: ['#ffffff', '#ff6b6b', '#ffd84d'], speed: 3 });
    g.msg(g.t(why), 900, '#ff9a9a');
    if (S.hearts <= 0) {
      S.over = true;
      g.after(1, () => { if (g.s === S) g.end({ result: 'lose', score: null, title: g.t('failed'), text: g.t('gotStars', { n: S.got, m: S.L.stars }) }); });
    }
  }
  function spawnStar(g) {
    const S = g.s;
    for (let i = 0; i < 40; i++) {
      const x = 60 + Math.random() * (W - 120), y = 60 + Math.random() * 280;
      if (S.stars.some(s => Math.hypot(s.x - x, s.y - y) < 120)) continue;
      if (Math.hypot(S.kite.x - x, S.kite.y - y) < 120) continue;
      if (treeHit(S, x, y, 30)) continue;
      S.stars.push({ x, y, t: 0, born: g.time });
      return;
    }
  }
  function treeHit(S, x, y, r) {
    for (const t of S.trees) { if (Math.hypot(x - t.x, y - t.top - 8) < 40 + r) return true; if (Math.abs(x - t.x) < 8 + r && y > t.top && y < SAND) return true; }
    return false;
  }

  // ================= ציור =================
  const SEED = (s, n) => { const r = GK.U.seeded(s), a = []; for (let i = 0; i < n; i++) a.push([r(), r(), r()]); return a; };
  const CLOUDS = SEED(4, 7), SHELLS = SEED(8, 18);
  function drawScene(ctx, t, wind) {
    const sky = ctx.createLinearGradient(0, 0, 0, 380);
    sky.addColorStop(0, '#4fb6ff'); sky.addColorStop(1, '#c9ecff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 380);
    ctx.fillStyle = '#fff3a8'; ctx.beginPath(); ctx.arc(110, 90, 38, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,243,168,.3)'; ctx.beginPath(); ctx.arc(110, 90, 56, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (const [a, b, s] of CLOUDS) {
      const x = ((a * 1100 + t * wind * 0.15) % 1100 + 1100) % 1100 - 150, y = 50 + b * 200;
      ctx.beginPath(); ctx.ellipse(x, y, 46 + s * 30, 15 + s * 6, 0, 0, Math.PI * 2); ctx.ellipse(x + 26, y - 12, 26, 16, 0, 0, Math.PI * 2); ctx.ellipse(x - 24, y - 6, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
    }
    // ים
    const sea = ctx.createLinearGradient(0, 360, 0, 470);
    sea.addColorStop(0, '#1f8fd1'); sea.addColorStop(1, '#5fd0e6');
    ctx.fillStyle = sea; ctx.fillRect(0, 360, W, 110);
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
    for (let row = 0; row < 4; row++) {
      const y = 375 + row * 24; ctx.beginPath();
      for (let x = 0; x <= W; x += 10) ctx.lineTo(x, y + Math.sin(x / 30 + t * 2 + row) * 2.5);
      ctx.stroke();
    }
    // סירת מפרש קטנה
    const bx = ((t * 12) % 1000) - 100;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(bx, 368); ctx.lineTo(bx, 334); ctx.lineTo(bx + 18, 366); ctx.fill();
    ctx.fillStyle = '#e85d3f'; ctx.fillRect(bx - 12, 368, 34, 6);
    // חול
    const sand = ctx.createLinearGradient(0, 440, 0, H);
    sand.addColorStop(0, '#f6dc9c'); sand.addColorStop(1, '#e8c37a');
    ctx.fillStyle = sand; ctx.beginPath(); ctx.moveTo(0, 456);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 452 + Math.sin(x / 70) * 6);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.moveTo(0, 456);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 452 + Math.sin(x / 70) * 6 + Math.sin(t * 1.5) * 2);
    ctx.lineTo(W, 458); ctx.lineTo(0, 462); ctx.fill();
    for (const [a, b, c] of SHELLS) { ctx.fillStyle = c > 0.5 ? '#ffb3a7' : '#fff0d6'; ctx.beginPath(); ctx.ellipse(a * W, 500 + b * 90, 4, 3, c * 3, 0, Math.PI * 2); ctx.fill(); }
    // שמשייה ודלי
    ctx.fillStyle = '#7a5a3a'; ctx.fillRect(400, 470, 4, 80);
    ctx.fillStyle = '#ff5a7a'; ctx.beginPath(); ctx.arc(402, 476, 52, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(402, 476); ctx.arc(402, 476, 52, Math.PI + i * 0.7 + 0.2, Math.PI + i * 0.7 + 0.55); ctx.fill(); }
    ctx.fillStyle = '#3fb8ff'; ctx.beginPath(); ctx.moveTo(612, 560); ctx.lineTo(636, 560); ctx.lineTo(632, 586); ctx.lineTo(616, 586); ctx.fill();
  }
  function drawTree(ctx, x, top, t) {
    ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 6, SAND + 20); ctx.quadraticCurveTo(x + 14, (top + SAND) / 2, x, top); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 2;
    for (let y = top + 20; y < SAND; y += 18) { ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + 8, y + 3); ctx.stroke(); }
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.55 + Math.sin(t * 2 + i) * 0.05;
      ctx.fillStyle = i % 2 ? '#2f9e44' : '#40c057';
      ctx.beginPath(); ctx.moveTo(x, top);
      ctx.quadraticCurveTo(x + Math.cos(a - 0.3) * 40, top + Math.sin(a - 0.3) * 40, x + Math.cos(a) * 62, top + Math.sin(a) * 50 + 22);
      ctx.quadraticCurveTo(x + Math.cos(a + 0.3) * 30, top + Math.sin(a + 0.3) * 30, x, top); ctx.fill();
    }
    ctx.fillStyle = '#7a4a1a'; for (const o of [-8, 6]) { ctx.beginPath(); ctx.arc(x + o, top + 8, 6, 0, Math.PI * 2); ctx.fill(); }
  }
  function drawKite(ctx, x, y, ang, col, k, tail) {
    if (tail && tail.length > 2) {
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tail[0][0], tail[0][1] + 26 * k);
      for (let i = 1; i < tail.length; i++) ctx.lineTo(tail[i][0], tail[i][1] + 26 * k + Math.sin(i * 0.8) * 3);
      ctx.stroke();
      for (let i = 4; i < tail.length; i += 5) { const [bx, by] = tail[i]; ctx.fillStyle = i % 10 ? col[1] : col[2]; ctx.beginPath(); ctx.moveTo(bx - 6, by + 22 * k); ctx.lineTo(bx + 6, by + 30 * k); ctx.lineTo(bx + 6, by + 22 * k); ctx.lineTo(bx - 6, by + 30 * k); ctx.fill(); }
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(k, k);
    const pts = [[0, -30], [20, -6], [0, 28], [-20, -6]];
    const tri = (a, b, c2) => { ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.closePath(); ctx.fill(); };
    tri(pts[0], pts[1], col[0]); tri(pts[1], pts[2], col[1]); tri(pts[2], pts[3], col[0]); tri(pts[3], pts[0], col[1]);
    ctx.strokeStyle = 'rgba(60,40,20,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 28); ctx.moveTo(-20, -6); ctx.lineTo(20, -6); ctx.stroke();
    ctx.fillStyle = col[2]; ctx.beginPath(); ctx.arc(0, -6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawKid(ctx, x, t, running, reel) {
    const bob = running ? Math.abs(Math.sin(t * 12)) * 3 : 0, y = 520 - bob;
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(x, 548, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f3c9a5'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const st = running ? Math.sin(t * 12) * 8 : 0;
    ctx.beginPath(); ctx.moveTo(x - 4, y + 8); ctx.lineTo(x - 6 + st, y + 28); ctx.moveTo(x + 4, y + 8); ctx.lineTo(x + 6 - st, y + 28); ctx.stroke();
    ctx.fillStyle = '#3fb8ff'; GK.U.rr(ctx, x - 9, y + 4, 18, 9, 3); ctx.fill();
    ctx.fillStyle = '#ffd84d'; GK.U.rr(ctx, x - 11, y - 24, 22, 30, 8); ctx.fill();
    ctx.strokeStyle = '#f3c9a5'; ctx.lineWidth = 5;
    const hy = HAND_Y - (reel ? 4 : 0);
    ctx.beginPath(); ctx.moveTo(x + 6, y - 16); ctx.lineTo(x + 10, hy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 6, y - 16); ctx.lineTo(x + 4, hy + 6); ctx.stroke();
    ctx.fillStyle = '#8b5a2b'; ctx.beginPath(); ctx.arc(x + 8, hy + 3, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f3c9a5'; ctx.beginPath(); ctx.arc(x, y - 36, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff5a7a'; ctx.beginPath(); ctx.arc(x, y - 40, 12.5, Math.PI, 0); ctx.fill(); ctx.fillRect(x, y - 42, 16, 4);
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x + 5, y - 35, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  function drawBird(ctx, b, t) {
    const f = Math.sin(t * 14 + b.ph) * 9;
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.vx > 0 ? 1 : -1, 1);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, 0, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(12, -3, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffa94d'; ctx.beginPath(); ctx.moveTo(17, -3); ctx.lineTo(25, -1); ctx.lineTo(17, 1); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(13, -5, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-2, -2); ctx.quadraticCurveTo(-10, -12 - f, -22, -6 - f * 1.4); ctx.stroke();
    ctx.restore();
  }
  function drawStar(ctx, x, y, r, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2) * 0.2);
    ctx.shadowColor = '#fff3a0'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#ffd84d'; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff6c4'; ctx.beginPath(); ctx.arc(-r * 0.2, -r * 0.2, r * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawWindSock(g, ctx, S, t) {
    const x = 760, y = 120, w = S.wind / 160;
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, y + 90); ctx.stroke();
    const len = 18 + Math.abs(w) * 42, droop = (1 - Math.min(1, Math.abs(w))) * 30, dir = w >= 0 ? 1 : -1;
    for (let i = 0; i < 4; i++) {
      const x0 = x + dir * len * i / 4, x1 = x + dir * len * (i + 1) / 4, y0 = y + droop * (i / 4) ** 2 + Math.sin(t * 9 + i) * 2, y1 = y + droop * ((i + 1) / 4) ** 2 + Math.sin(t * 9 + i + 1) * 2;
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ff6b3d';
      ctx.beginPath(); ctx.moveTo(x0, y0 - 9 + i); ctx.lineTo(x1, y1 - 8 + i); ctx.lineTo(x1, y1 + 8 - i); ctx.lineTo(x0, y0 + 9 - i); ctx.fill();
    }
    g.text(ctx, g.t('wind'), x, y + 104, { size: 13, color: '#0b3a5a', weight: 700 });
  }

  // ================= רישום =================
  const T = {
    he: { title: 'עפיפון בחוף', help: ['↑ או רווח — למשוך את החוט: העפיפון מטפס ומתקרב', '↓ — לשחרר חוט: העפיפון מתרחק ויורד', '← → — לרוץ על החול. ריצה נגד הרוח מרימה את העפיפון', 'אסוף את הכוכבים! היזהר מעצי דקל, ציפורים ועפיפונים שהשתחררו, ואל תיתן לעפיפון ליפול לחול', 'שים לב לשרוול הרוח: יש משבים, רגעי שקט, ובהמשך הרוח מחליפה כיוון'], helpTouch: ['החזק את האצבע על המסך (או ⤒) כדי למשוך את החוט ולטפס', '⤓ — לשחרר חוט. ◀ ▶ — לרוץ על החול (או לגעת בחול)', 'ריצה נגד הרוח מרימה את העפיפון', 'אסוף כוכבים, היזהר מדקלים, ציפורים ועפיפונים אחרים'], stars: 'כוכבים', windFlip: 'הרוח מחליפה כיוון!', gust: 'משב רוח!', lull: 'הרוח נרגעת…', wind: 'רוח', hitTree: 'אאוץ׳! דקל', hitBird: 'אאוץ׳! שחף', hitKite: 'התנגשות בעפיפון!', hitSand: 'העפיפון נפל לחול!', failed: 'העפיפון התקלקל', gotStars: 'אספת {n} מתוך {m} כוכבים', timeUp: 'נגמר הזמן', done: 'אספת {n} כוכבים!', getReady: 'שלב {n}: אסוף {m} כוכבים' },
    en: { title: 'Beach Kite Flyer', help: ['↑ or Space — pull the string: the kite climbs and comes closer', '↓ — let out string: the kite goes farther and lower', '← → — run on the sand. Running against the wind lifts the kite', 'Collect the stars! Watch out for palm trees, gulls and loose kites, and don\'t let your kite drop onto the sand', 'Watch the windsock: there are gusts, calm moments, and later the wind changes direction'], helpTouch: ['Hold your finger on the screen (or ⤒) to pull the string and climb', '⤓ — let out string. ◀ ▶ — run on the sand (or touch the sand)', 'Running against the wind lifts the kite', 'Collect stars, avoid palm trees, gulls and other kites'], stars: 'Stars', windFlip: 'The wind turns around!', gust: 'Gust!', lull: 'The wind calms down…', wind: 'Wind', hitTree: 'Ouch! A palm tree', hitBird: 'Ouch! A gull', hitKite: 'Kite crash!', hitSand: 'The kite hit the sand!', failed: 'Your kite is torn', gotStars: 'You got {n} of {m} stars', timeUp: "Time's up", done: 'You got {n} stars!', getReady: 'Level {n}: collect {m} stars' },
    ar: { title: 'طائرة ورقية على الشاطئ', help: ['↑ أو المسافة — اسحب الخيط: الطائرة تصعد وتقترب', '↓ — أرخِ الخيط: الطائرة تبتعد وتنخفض', '← → — اركض على الرمل. الركض عكس الريح يرفع الطائرة', 'اجمع النجوم! احذر النخيل والنوارس والطائرات الطليقة، ولا تدع طائرتك تسقط على الرمل', 'راقب كيس الريح: هناك هبّات ولحظات هدوء، ولاحقاً تغيّر الريح اتجاهها'], helpTouch: ['أبقِ إصبعك على الشاشة (أو ⤒) لتسحب الخيط وتصعد', '⤓ — أرخِ الخيط. ◀ ▶ — اركض على الرمل (أو المس الرمل)', 'الركض عكس الريح يرفع الطائرة', 'اجمع النجوم واحذر النخيل والنوارس والطائرات الأخرى'], stars: 'النجوم', windFlip: 'الريح تغيّر اتجاهها!', gust: 'هبّة ريح!', lull: 'الريح تهدأ…', wind: 'الريح', hitTree: 'آخ! نخلة', hitBird: 'آخ! نورس', hitKite: 'اصطدام بطائرة!', hitSand: 'الطائرة سقطت على الرمل!', failed: 'تمزقت الطائرة', gotStars: 'جمعت {n} من {m} نجوم', timeUp: 'انتهى الوقت', done: 'جمعت {n} نجوم!', getReady: 'المرحلة {n}: اجمع {m} نجوم' },
    es: { title: 'Cometa en la Playa', help: ['↑ o Espacio — tira del hilo: la cometa sube y se acerca', '↓ — suelta hilo: la cometa se aleja y baja', '← → — corre por la arena. Correr contra el viento eleva la cometa', '¡Recoge las estrellas! Cuidado con las palmeras, las gaviotas y las cometas sueltas, y no dejes que tu cometa caiga en la arena', 'Mira la manga de viento: hay ráfagas, momentos de calma y luego el viento cambia de dirección'], helpTouch: ['Mantén el dedo en la pantalla (o ⤒) para tirar del hilo y subir', '⤓ — soltar hilo. ◀ ▶ — correr por la arena (o toca la arena)', 'Correr contra el viento eleva la cometa', 'Recoge estrellas y evita palmeras, gaviotas y otras cometas'], stars: 'Estrellas', windFlip: '¡El viento cambia de dirección!', gust: '¡Ráfaga!', lull: 'El viento se calma…', wind: 'Viento', hitTree: '¡Ay! Una palmera', hitBird: '¡Ay! Una gaviota', hitKite: '¡Choque de cometas!', hitSand: '¡La cometa cayó en la arena!', failed: 'Tu cometa se rompió', gotStars: 'Conseguiste {n} de {m} estrellas', timeUp: 'Se acabó el tiempo', done: '¡Conseguiste {n} estrellas!', getReady: 'Nivel {n}: recoge {m} estrellas' },
    fr: { title: 'Cerf-volant à la Plage', help: ['↑ ou Espace — tire sur le fil : le cerf-volant monte et se rapproche', '↓ — donne du fil : il s\'éloigne et descend', '← → — cours sur le sable. Courir contre le vent fait monter le cerf-volant', 'Attrape les étoiles ! Attention aux palmiers, aux mouettes et aux cerfs-volants échappés, et ne laisse pas le tien tomber sur le sable', 'Regarde la manche à air : rafales, moments de calme, et plus tard le vent change de sens'], helpTouch: ['Garde le doigt sur l\'écran (ou ⤒) pour tirer le fil et monter', '⤓ — donner du fil. ◀ ▶ — courir sur le sable (ou touche le sable)', 'Courir contre le vent fait monter le cerf-volant', 'Attrape les étoiles, évite palmiers, mouettes et autres cerfs-volants'], stars: 'Étoiles', windFlip: 'Le vent change de sens !', gust: 'Rafale !', lull: 'Le vent se calme…', wind: 'Vent', hitTree: 'Aïe ! Un palmier', hitBird: 'Aïe ! Une mouette', hitKite: 'Collision de cerfs-volants !', hitSand: 'Le cerf-volant est tombé sur le sable !', failed: 'Ton cerf-volant est déchiré', gotStars: 'Tu as eu {n} étoiles sur {m}', timeUp: 'Temps écoulé', done: 'Tu as eu {n} étoiles !', getReady: 'Niveau {n} : attrape {m} étoiles' },
    pt: { title: 'Pipa na Praia', help: ['↑ ou Espaço — puxe a linha: a pipa sobe e se aproxima', '↓ — solte linha: a pipa se afasta e desce', '← → — corra na areia. Correr contra o vento faz a pipa subir', 'Pegue as estrelas! Cuidado com coqueiros, gaivotas e pipas soltas, e não deixe a pipa cair na areia', 'Olhe a biruta: há rajadas, momentos de calmaria e depois o vento muda de direção'], helpTouch: ['Segure o dedo na tela (ou ⤒) para puxar a linha e subir', '⤓ — soltar linha. ◀ ▶ — correr na areia (ou toque na areia)', 'Correr contra o vento faz a pipa subir', 'Pegue estrelas e desvie de coqueiros, gaivotas e outras pipas'], stars: 'Estrelas', windFlip: 'O vento mudou de direção!', gust: 'Rajada!', lull: 'O vento está acalmando…', wind: 'Vento', hitTree: 'Ai! Um coqueiro', hitBird: 'Ai! Uma gaivota', hitKite: 'Batida de pipas!', hitSand: 'A pipa caiu na areia!', failed: 'Sua pipa rasgou', gotStars: 'Você pegou {n} de {m} estrelas', timeUp: 'Acabou o tempo', done: 'Você pegou {n} estrelas!', getReady: 'Fase {n}: pegue {m} estrelas' },
    ru: { title: 'Воздушный змей на пляже', help: ['↑ или Пробел — тяни нитку: змей поднимается и приближается', '↓ — отпусти нитку: змей улетает дальше и ниже', '← → — бегай по песку. Бег против ветра поднимает змея', 'Собирай звёзды! Берегись пальм, чаек и оторвавшихся змеев и не урони змея на песок', 'Следи за ветроуказателем: бывают порывы и затишья, а потом ветер меняет направление'], helpTouch: ['Держи палец на экране (или ⤒), чтобы тянуть нитку и подниматься', '⤓ — отпустить нитку. ◀ ▶ — бегать (или коснись песка)', 'Бег против ветра поднимает змея', 'Собирай звёзды, избегай пальм, чаек и чужих змеев'], stars: 'Звёзды', windFlip: 'Ветер меняет направление!', gust: 'Порыв!', lull: 'Ветер стихает…', wind: 'Ветер', hitTree: 'Ой! Пальма', hitBird: 'Ой! Чайка', hitKite: 'Столкновение змеев!', hitSand: 'Змей упал на песок!', failed: 'Змей порвался', gotStars: 'Собрано звёзд: {n} из {m}', timeUp: 'Время вышло', done: 'Собрано звёзд: {n}!', getReady: 'Уровень {n}: собери {m} звёзд' },
    de: { title: 'Drachen am Strand', help: ['↑ oder Leertaste — Schnur einholen: Der Drachen steigt und kommt näher', '↓ — Schnur geben: Er fliegt weiter weg und tiefer', '← → — über den Sand laufen. Gegen den Wind laufen hebt den Drachen', 'Sammle die Sterne! Pass auf Palmen, Möwen und losgerissene Drachen auf und lass deinen Drachen nicht in den Sand fallen', 'Achte auf den Windsack: Es gibt Böen, Flauten, und später dreht der Wind'], helpTouch: ['Finger auf dem Bildschirm halten (oder ⤒), um die Schnur einzuholen und zu steigen', '⤓ — Schnur geben. ◀ ▶ — laufen (oder den Sand antippen)', 'Gegen den Wind laufen hebt den Drachen', 'Sammle Sterne, weiche Palmen, Möwen und anderen Drachen aus'], stars: 'Sterne', windFlip: 'Der Wind dreht!', gust: 'Böe!', lull: 'Der Wind lässt nach…', wind: 'Wind', hitTree: 'Autsch! Eine Palme', hitBird: 'Autsch! Eine Möwe', hitKite: 'Drachen-Crash!', hitSand: 'Der Drachen ist in den Sand gefallen!', failed: 'Dein Drachen ist kaputt', gotStars: 'Du hast {n} von {m} Sternen', timeUp: 'Die Zeit ist um', done: 'Du hast {n} Sterne!', getReady: 'Level {n}: sammle {m} Sterne' },
  };
  const KCOL = ['#ff4d6d', '#ffd84d', '#4dabf7'];
  const LOOSE = [['#9b5de5', '#f15bb5', '#fee440'], ['#00bbf9', '#00f5d4', '#ffffff'], ['#fb5607', '#ffbe0b', '#3a86ff']];

  GK.register('kite-flyer', {
    w: W, h: H, bg: '#4fb6ff', accent: '#ff4d6d',
    levels: LEVELS.length,
    touch: [['ArrowLeft', '◀'], ['ArrowRight', '▶'], null, ['ArrowDown', '⤓'], ['ArrowUp', '⤒']],
    text: T,

    init(g) {
      const L = LEVELS[Math.min(LEVELS.length, g.level || 1) - 1];
      const trees = TREE_X.slice(0, L.trees).map((x, i) => ({ x, top: [235, 265, 315, 325][i] }));
      g.s = {
        L, trees, kid: { x: 260, vx: 0, run: false }, kite: { x: 460, y: 275, vx: 0, vy: 0, ang: 0, tumble: 0, tail: [], phi: 0.75, w: 0, r: 260, seed: Math.random() * 9 },
        len: 260, wind: L.wind, windMag: L.wind, windGoal: L.wind, dir: 1, windT: 3, windKind: 'calm',
        stars: [], got: 0, hearts: HEARTS, inv: 0, left: L.time, birds: [], loose: [], over: false, ptr: null, reel: 0,
      };
      if (!g.demo) { spawnStar(g); spawnStar(g); g.msg(g.t('getReady', { n: g.level, m: L.stars }), 1600); }
      else { g.s.stars.push({ x: 600, y: 120, t: 0 }, { x: 250, y: 160, t: 0 }); }
    },

    step(g) {
      const S = g.s, L = S.L, kid = S.kid, k = S.kite, dt = 1 / 60;
      if (S.over) { kiteStep(g); return; }
      windStep(g);
      // קלט: ריצה וחוט
      let run = (g.key('ArrowRight') || g.key('KeyD') ? 1 : 0) - (g.key('ArrowLeft') || g.key('KeyA') ? 1 : 0);
      let reel = (g.key('ArrowUp') || g.key('KeyW') || g.key('Space') ? 1 : 0) - (g.key('ArrowDown') || g.key('KeyS') ? 1 : 0);
      if (S.ptr) {
        if (S.ptr.y > SAND + 10) { const dx = S.ptr.x - kid.x; run = Math.abs(dx) > 12 ? Math.sign(dx) : 0; }
        else reel = 1;
      }
      kid.vx += (run * RUN - kid.vx) * 0.25;
      kid.x = clamp(kid.x + kid.vx * dt, 30, W - 30);
      if ((kid.x <= 30 || kid.x >= W - 30)) kid.vx = 0;
      kid.run = Math.abs(kid.vx) > 20;
      S.reel = reel;
      if (reel > 0) S.len = Math.max(LMIN, S.len - REEL * dt);
      else if (reel < 0) S.len = Math.min(LMAX, S.len + REEL_OUT * dt);
      kiteStep(g);
      if (S.inv > 0) S.inv -= dt;
      // כוכבים
      for (let i = S.stars.length - 1; i >= 0; i--) {
        const s = S.stars[i]; s.t += dt;
        if (Math.hypot(s.x - k.x, s.y - k.y) < 34) {
          S.stars.splice(i, 1); S.got++;
          g.sfx('coin', { p: 1 + S.got * 0.03 }); g.burst(s.x, s.y, { n: 18, color: ['#ffd84d', '#fff6c4', '#ffffff'], speed: 3 });
          g.float(s.x, s.y - 20, '★', { color: '#ffd84d', size: 26 });
          if (S.got >= L.stars) {
            S.over = true;
            const stars = S.hearts >= 3 ? 3 : S.hearts === 2 ? 2 : 1;
            g.after(0.8, () => { if (g.s === S) g.completeLevel(stars, { text: g.t('done', { n: S.got }) }); });
            return;
          }
          spawnStar(g);
        }
      }
      if (S.stars.length < 2 && S.got + S.stars.length < L.stars) spawnStar(g);
      // ציפורים ועפיפונים משוחררים
      if (Math.random() < L.birds * dt) { const r = Math.random() < 0.5; S.birds.push({ x: r ? -30 : W + 30, y: 60 + Math.random() * 300, vx: (r ? 1 : -1) * (80 + Math.random() * 70), ph: Math.random() * 6, by: 0 }); }
      if (Math.random() < L.kites * dt) S.loose.push({ x: S.wind > 0 ? -40 : W + 40, y: 80 + Math.random() * 220, vx: 0, vy: 0, ph: Math.random() * 6, col: GK.U.pick(LOOSE), tail: [] });
      for (let i = S.birds.length - 1; i >= 0; i--) {
        const b = S.birds[i]; b.x += b.vx * dt; b.by += dt; b.y += Math.sin(b.by * 2.5 + b.ph) * 0.6;
        if (b.x < -60 || b.x > W + 60) { S.birds.splice(i, 1); continue; }
        if (Math.hypot(b.x - k.x, b.y - k.y) < 30) hurt(g, 'hitBird');
      }
      for (let i = S.loose.length - 1; i >= 0; i--) {
        const o = S.loose[i]; o.ph += dt;
        o.vx += ((S.wind * 0.85) - o.vx) * 0.02; o.vy = Math.sin(o.ph * 1.7) * 40;
        o.x += o.vx * dt; o.y += o.vy * dt;
        o.tail.unshift([o.x, o.y]); if (o.tail.length > 18) o.tail.pop();
        if (o.x < -80 || o.x > W + 80) { S.loose.splice(i, 1); continue; }
        if (Math.hypot(o.x - k.x, o.y - k.y) < 36) hurt(g, 'hitKite');
      }
      if (treeHit(S, k.x, k.y, 14)) hurt(g, 'hitTree');
      if (k.y > SAND - 6) {
        hurt(g, 'hitSand');
        if (!S.over) { S.len = Math.max(S.len, 200); k.r = Math.min(k.r, 200); k.phi = S.dir > 0 ? 0.9 : Math.PI - 0.9; k.w = 0; k.tumble = 0; }
      }
      // זמן
      S.left -= dt;
      if (S.left <= 0 && !S.over) {
        S.over = true;
        g.end({ result: 'lose', score: null, title: g.t('timeUp'), text: g.t('gotStars', { n: S.got, m: L.stars }) });
      }
      g.hud([[g.t('level'), g.level], [g.t('stars'), S.got + '/' + L.stars], [g.t('lives'), '♥'.repeat(Math.max(0, S.hearts))], [g.t('time'), Math.max(0, Math.ceil(S.left))]]);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'down' || (type === 'move' && S.ptr && S.ptr.id === p.id)) S.ptr = { x: p.x, y: p.y, id: p.id };
      else if (type === 'up' && S.ptr && S.ptr.id === p.id) S.ptr = null;
    },

    // בוט לבדיקות (GK.bot): מכוון את העפיפון לכוכב הקרוב — מושך כשהוא נמוך, משחרר כשהוא גבוה, ורץ כדי לשנות זווית.
    // בורח מציפור קרובה ולא נותן לעפיפון לרדת לחול
    bot(g) {
      const S = g.s, k = S.kite, kid = S.kid;
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].forEach(c => g.keys.delete(c));
      const st = S.stars.slice().sort((a, b) => Math.hypot(a.x - k.x, a.y - k.y) - Math.hypot(b.x - k.x, b.y - k.y))[0];
      if (!st) return;
      const dir = S.wind >= 0 ? 1 : -1, hx = kid.x + 10;
      const elevNat = clamp(-0.2 + Math.abs(S.wind) * 0.0085, 0.25, 1.3);
      // לאן לעמוד כדי שהכוכב יהיה בזווית הטבעית של העפיפון
      const standX = clamp(st.x - dir * (HAND_Y - st.y) / Math.tan(elevNat) - 10, 40, W - 40);
      const need = Math.hypot(st.x - hx, st.y - HAND_Y);
      const danger = S.birds.concat(S.loose).some(b => Math.abs(b.y - k.y) < 50 && Math.abs(b.x - k.x) < 150 && (k.x - b.x) * (b.vx || S.wind) > 0);
      const low = k.y > SAND - 80;
      if (low || danger) g.keys.add('ArrowUp');
      else if (S.len < need - 20) g.keys.add('ArrowDown');
      else if (S.len > need + 20) g.keys.add('ArrowUp');
      const tr = S.trees.find(t => Math.hypot(k.x - t.x, k.y - t.top) < 100);
      if (tr && !low) { g.keys.add('ArrowUp'); if (k.x < tr.x) g.keys.add('ArrowLeft'); else g.keys.add('ArrowRight'); }
      else if (low) { if (dir > 0) g.keys.add('ArrowLeft'); else g.keys.add('ArrowRight'); }
      else if (standX < kid.x - 20) g.keys.add('ArrowLeft'); else if (standX > kid.x + 20) g.keys.add('ArrowRight');
    },

    draw(g, ctx) {
      const S = g.s, t = g.demo ? performance.now() / 1000 : g.time, k = S.kite, kid = S.kid;
      drawScene(ctx, t, S.wind);
      for (const tr of S.trees) drawTree(ctx, tr.x, tr.top, t);
      for (const s of S.stars) { const p = 1 + Math.sin(t * 5 + s.x) * 0.08; drawStar(ctx, s.x, s.y + Math.sin(t * 2 + s.y) * 4, 18 * p * Math.min(1, (s.t || 1) * 3), t); }
      for (const o of S.loose) {
        ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(o.x, o.y + 20); ctx.quadraticCurveTo(o.x - Math.sign(o.vx) * 40, o.y + 70, o.x - Math.sign(o.vx) * 70, o.y + 110); ctx.stroke();
        drawKite(ctx, o.x, o.y, Math.sin(o.ph * 3) * 0.5, o.col, 0.85, o.tail);
      }
      for (const b of S.birds) drawBird(ctx, b, t);
      // החוט: שקוע כשהוא רפוי
      const hx = kid.x + 10, hy = HAND_Y, d = Math.hypot(k.x - hx, k.y - hy), slack = Math.max(0, S.len - d);
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + k.x) / 2, (hy + k.y) / 2 + 10 + slack * 0.8, k.x, k.y + 4); ctx.stroke();
      const blink = S.inv > 0 && Math.floor(t * 12) % 2 === 0;
      if (!blink) drawKite(ctx, k.x, k.y, k.ang, KCOL, 1, k.tail);
      drawKid(ctx, kid.x, t, kid.run, S.reel > 0);
      drawWindSock(g, ctx, S, t);
      if (!g.demo) {
        // אורך החוט
        const f = (S.len - LMIN) / (LMAX - LMIN);
        ctx.fillStyle = 'rgba(0,0,0,.25)'; GK.U.rr(ctx, 16, 560, 160, 14, 7); ctx.fill();
        ctx.fillStyle = '#ffffff'; GK.U.rr(ctx, 16, 560, 160 * f, 14, 7); ctx.fill();
        ctx.fillStyle = '#8b5a2b'; ctx.beginPath(); ctx.arc(16, 567, 10, 0, Math.PI * 2); ctx.fill();
      }
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / 800, w / 800); ctx.translate(0, -118);
      drawScene(ctx, 1, 100);
      drawTree(ctx, 80, 260, 1); drawTree(ctx, 730, 290, 1.5);
      drawStar(ctx, 575, 185, 24, 0.3); drawStar(ctx, 300, 230, 18, 1); drawStar(ctx, 665, 265, 15, 2);
      drawBird(ctx, { x: 215, y: 175, vx: 1, ph: 1 }, 0.2);
      const tail = []; for (let i = 0; i < 24; i++) tail.push([480 - i * 4.5, 250 + Math.sin(i * 0.55) * 7 + i * 3]);
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(338, HAND_Y + 3); ctx.quadraticCurveTo(420, 380, 478, 290); ctx.stroke();
      drawKite(ctx, 480, 250, 0.25, KCOL, 1.5, tail);
      drawKid(ctx, 330, 0, false, true);
      ctx.restore();
    },
  });
})();
