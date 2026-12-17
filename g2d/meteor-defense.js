// ============================================================
//  מגן הנצנצים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מטאורים נופלים על ארבע כיפות זכוכית שבהן גרים הבלופים.
//  לוחצים על השמיים: רקטת נצנצים טסה לשם ומתפוצצת לטבעת זיקוקים שעוצרת מטאורים.
//  גלים, תגובת שרשרת, בונוס בין גל לגל, ותיקון כיפה כל שלושה גלים.
// ============================================================
(function () {
  const W = 800, H = 600, TAU = Math.PI * 2;
  const GROUND = 528, LX = 400, LY = 512;
  const DOMES = [118, 262, 538, 682], DOME_R = 50;
  const R_SPEED = 9.5, BLAST_R = 50, COOLDOWN = 9, MAX_ROCKETS = 4;
  const DIFF = [{ n: 0.8, v: 0.8, ammo: 8 }, { n: 1, v: 1, ammo: 6 }, { n: 1.2, v: 1.18, ammo: 5 }];
  const BLOOP = ['#ff8fc8', '#7fe0ff', '#ffd166', '#9dff8a'];
  const FIRE = ['#ff6fd8', '#ffd84d', '#7fd8ff', '#9dff8a', '#ffffff', '#c59bff'];
  const compact = (arr, keep) => { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; };
  const U = GK.U;

  // ---------- גלים ----------
  function waveInfo(g, n) {
    const D = DIFF[g.diff] || DIFF[1];
    const count = Math.round((6 + n * 2.2) * D.n);
    return { count, speed: Math.min(2.7, (0.62 + n * 0.085) * D.v), gap: Math.max(22, 78 - n * 5), ammo: count + D.ammo };
  }
  function startWave(g, n) {
    const S = g.s, info = waveInfo(g, n);
    S.wave = n; S.info = info; S.toSpawn = info.count; S.spawnT = 70; S.ammo = info.ammo;
    S.phase = 'play'; S.lostThisWave = 0;
    if (!g.demo) { g.msg(g.t('wave', { n }), 1300, '#ffd84d'); }
  }
  function liveDomes(S) { return S.domes.filter(d => d.hp > 0); }

  function spawnMeteor(g, opt) {
    const S = g.s, info = S.info, n = S.wave;
    const o = opt || {};
    let kind = o.kind || 'rock';
    if (!o.kind) {
      const r = Math.random();
      if (n >= 2 && r < 0.07) kind = 'gold';
      else if (n >= 3 && r < 0.27) kind = 'split';
      else if (n >= 4 && r < 0.42) kind = 'fast';
    }
    const x = o.x != null ? o.x : U.rnd(40, W - 40), y = o.y != null ? o.y : -24;
    if (kind === 'gold') {   // שביט זהב טס לרוחב — בונוס למי שתופס אותו
      const left = Math.random() < 0.5;
      S.meteors.push({ kind, x: left ? -30 : W + 30, y: U.rnd(70, 190), vx: (left ? 1 : -1) * 2.6, vy: 0.15, r: 13, rot: 0, vr: 0.1, trail: [] });
      return;
    }
    const lives = liveDomes(S);
    let tx;
    if (o.tx != null) tx = o.tx;
    else if (lives.length && Math.random() < 0.72) tx = U.pick(lives).x + U.rnd(-18, 18);
    else if (Math.random() < 0.3) tx = LX + U.rnd(-10, 10);
    else tx = U.rnd(30, W - 30);
    const ty = GROUND - 6;
    const sp = info.speed * (kind === 'fast' ? 1.7 : 1) * (o.sp || 1) * U.rnd(0.9, 1.1);
    const d = Math.hypot(tx - x, ty - y) || 1;
    S.meteors.push({ kind, x, y, vx: (tx - x) / d * sp, vy: (ty - y) / d * sp, r: kind === 'fast' ? 9 : kind === 'split' ? 15 : o.small ? 8 : 12, rot: Math.random() * TAU, vr: U.rnd(-0.06, 0.06), trail: [], splitY: U.rnd(170, 290), seed: Math.random() * 1000 });
  }

  // ---------- ירי ----------
  function fire(g, x, y) {
    const S = g.s;
    if (S.phase !== 'play' || S.cool > 0 || S.stun > 0) return false;
    if (S.ammo <= 0) { if (!S.noAmmoT) { S.noAmmoT = 60; g.sfx('error'); g.float(LX, LY - 60, g.t('noAmmo'), { color: '#ff8a8a', size: 20 }); } return false; }
    if (S.rockets.length >= MAX_ROCKETS) return false;
    y = Math.min(y, GROUND - 40); y = Math.max(y, 20); x = U.clamp(x, 10, W - 10);
    const sx = LX, sy = LY - 34, d = Math.hypot(x - sx, y - sy) || 1;
    S.rockets.push({ x: sx, y: sy, tx: x, ty: y, vx: (x - sx) / d * R_SPEED, vy: (y - sy) / d * R_SPEED, trail: [], col: FIRE[S.shots % FIRE.length] });
    S.ammo--; S.shots++; S.cool = COOLDOWN; S.recoil = 1;
    S.aimA = Math.atan2(y - sy, x - sx);
    g.sfx('shoot', { p: 1.2 });
    return true;
  }
  function blast(g, x, y, r, col, chain) {
    g.s.blasts.push({ x, y, r: 0, max: r, t: 0, col, chain: chain || { n: 0 } });
    g.burst(x, y, { n: r > 30 ? 26 : 12, color: [col, '#ffffff', U.pick(FIRE)], speed: r > 30 ? 4.2 : 2.6, life: 34, gravity: 0.03, size: 4 });
  }

  function killMeteor(g, m, b) {
    const S = g.s;
    m.dead = true;
    b.chain.n++;
    const n = b.chain.n;
    let pts = m.kind === 'gold' ? 150 : (m.kind === 'split' ? 30 : m.kind === 'fast' ? 25 : 15) * n;
    pts *= 1 + Math.floor((S.wave - 1) / 3) * 0.5;
    pts = Math.round(pts);
    g.score += pts;
    g.float(m.x, m.y - 10, '+' + pts + (n > 1 ? ' ×' + n : ''), { color: m.kind === 'gold' ? '#ffd84d' : n > 1 ? '#ff8fe0' : '#ffffff', size: n > 1 ? 24 : 20 });
    if (m.kind === 'gold') { S.ammo += 3; g.float(m.x, m.y + 18, g.t('gold'), { color: '#ffd84d', size: 18 }); g.sfx('power'); }
    else g.sfx('pop', { p: 0.8 + Math.min(n, 6) * 0.12 });
    g.burst(m.x, m.y, { n: 12, color: ['#b07a4a', '#e0b07a', '#7a4a2a'], speed: 3, life: 30, shape: 'square', size: 4 });
    blast(g, m.x, m.y, 26, U.pick(FIRE), b.chain);   // נצנוץ קטן שממשיך את השרשרת
  }

  function hitGround(g, m) {
    const S = g.s;
    m.dead = true;
    for (const d of S.domes) {
      if (d.hp > 0 && Math.abs(m.x - d.x) < DOME_R + m.r * 0.6) {
        d.hp--; d.shake = 18; S.lostThisWave++;
        g.shake(10); g.flash('#ff6a4a', 0.22); g.sfx('break');
        g.burst(m.x, GROUND - 30, { n: 30, color: ['#c8f0ff', '#ffffff', '#ffb36b', '#ff6a4a'], speed: 4.5, life: 40, size: 4 });
        if (d.hp === 0) { g.sfx('hit'); g.float(d.x, GROUND - 80, g.t('domeLost'), { color: '#ff9a8a', size: 20 }); }
        return;
      }
    }
    if (Math.abs(m.x - LX) < 34) { S.stun = 120; g.sfx('hit'); g.shake(8); g.float(LX, LY - 70, g.t('stunned'), { color: '#ffb36b', size: 18 }); }
    else g.sfx('hit', { p: 1.4 });
    S.craters.push({ x: m.x, r: U.rnd(10, 18), a: 1 });
    if (S.craters.length > 14) S.craters.shift();
    g.burst(m.x, GROUND - 4, { n: 16, color: ['#a08ab8', '#cbb8e0', '#ffb36b'], speed: 3, life: 30, dir: -Math.PI / 2, spread: 2.4, gravity: 0.12 });
  }

  function endWave(g) {
    const S = g.s;
    const domes = liveDomes(S).length;
    const bonus = (S.ammo * 5 + domes * 50 + (S.lostThisWave ? 0 : 100)) * Math.max(1, Math.ceil(S.wave / 2));
    g.score += bonus;
    S.phase = 'between'; S.betweenT = 170;
    S.bonusShow = { bonus, ammo: S.ammo, domes, perfect: !S.lostThisWave, repaired: false };
    if (S.wave % 3 === 0) {
      const d = S.domes.find(x => x.hp === 0) || S.domes.find(x => x.hp === 1);
      if (d) { d.hp = 2; d.fix = 60; S.bonusShow.repaired = true; }
    }
    g.sfx('score');
    for (let i = 0; i < 5; i++) g.after(i * 0.18, () => { if (g.s === S) blast(g, U.rnd(120, W - 120), U.rnd(90, 260), 36, U.pick(FIRE)); });
  }

  // ---------- בוט: מכוון למטאור הכי נמוך עם חיזוי ----------
  function botPlay(g) {
    const S = g.s;
    if (S.phase !== 'play' || S.cool > 0 || S.stun > 0 || S.rockets.length >= 3 || S.ammo <= 0) return;
    let best = null;
    for (const m of S.meteors) {
      if (m.dead || m.claim > 0 || m.y < 10) continue;
      const key = m.kind === 'gold' ? 300 : m.y;
      if (!best || key > best.key) best = { m, key };
    }
    if (!best) return;
    const m = best.m;
    let px = m.x, py = m.y;
    for (let k = 0; k < 3; k++) {
      const tt = Math.hypot(px - LX, py - (LY - 34)) / R_SPEED + 8;
      px = m.x + m.vx * tt; py = m.y + m.vy * tt;
    }
    if (py > GROUND - 45 || px < 0 || px > W) return;
    if (fire(g, px, py)) { m.claim = 50; S.cursor.x = px; S.cursor.y = py; }
  }

  // ---------- ציור ----------
  function drawSky(ctx, w, h, S, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#0b0826'); gr.addColorStop(0.55, '#24145a'); gr.addColorStop(1, '#4a2a7a');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    for (const s of S.stars) {
      ctx.globalAlpha = s.a * (0.55 + 0.45 * Math.sin(t * s.sp + s.ph));
      ctx.fillStyle = s.c; ctx.fillRect(s.x * w, s.y * h, s.s, s.s);
    }
    ctx.globalAlpha = 1;
    // כוכב לכת עם טבעת
    const px = w * 0.83, py = h * 0.17, pr = h * 0.075;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,200,240,.35)'; ctx.lineWidth = pr * 0.18;
    ctx.beginPath(); ctx.ellipse(px, py, pr * 1.9, pr * 0.45, -0.35, Math.PI, TAU); ctx.stroke();
    const pg = ctx.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.1, px, py, pr);
    pg.addColorStop(0, '#ffd6f0'); pg.addColorStop(0.6, '#d47ad0'); pg.addColorStop(1, '#6a3a9a');
    ctx.fillStyle = pg; U.circle(ctx, px, py, pr); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.ellipse(px, py - pr * 0.25, pr * 0.85, pr * 0.14, -0.2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + pr * 0.1, py + pr * 0.3, pr * 0.7, pr * 0.1, -0.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,240,.55)';
    ctx.beginPath(); ctx.ellipse(px, py, pr * 1.9, pr * 0.45, -0.35, 0, Math.PI); ctx.stroke();
    ctx.restore();
  }
  function drawGround(ctx, w, gy, S) {
    const gr = ctx.createLinearGradient(0, gy - 20, 0, H);
    gr.addColorStop(0, '#9b86c0'); gr.addColorStop(1, '#4a3a6e');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(0, gy + 6);
    for (let x = 0; x <= w; x += 20) ctx.lineTo(x, gy + Math.sin(x * 0.03) * 3 + Math.sin(x * 0.011) * 4);
    ctx.lineTo(w, H + 400); ctx.lineTo(0, H + 400); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(60,40,100,.45)';
    for (const c of S.craters) { ctx.beginPath(); ctx.ellipse(c.x, gy + 18 + (c.r % 3) * 6, c.r, c.r * 0.32, 0, 0, TAU); ctx.fill(); }
    for (const [x, r] of [[60, 14], [205, 9], [340, 12], [465, 8], [610, 15], [760, 10]]) {
      ctx.fillStyle = 'rgba(60,40,100,.5)'; ctx.beginPath(); ctx.ellipse(x, gy + 40, r, r * 0.35, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(x, gy + 42, r * 0.7, r * 0.18, 0, 0, Math.PI); ctx.fill();
    }
  }
  function drawBloop(ctx, x, y, r, col, t, mood) {
    const sq = 1 + Math.sin(t * 6) * 0.06;
    ctx.save(); ctx.translate(x, y); ctx.scale(1 / sq, sq);
    const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, col); gr.addColorStop(1, U.shade(col, -0.35));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = U.shade(col, -0.2); ctx.beginPath(); ctx.arc(0, -r * 0.95, r * 0.14, 0, TAU); ctx.fill();
    ctx.strokeStyle = U.shade(col, -0.2); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -r * 0.85); ctx.lineTo(0, -r * 0.55); ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fff'; U.circle(ctx, s * r * 0.33, -r * 0.1, r * 0.26); ctx.fill();
      ctx.fillStyle = '#2a1840'; U.circle(ctx, s * r * 0.33 + (mood < 0 ? 0 : Math.sin(t * 1.3) * 2), -r * 0.05 + (mood < 0 ? 2 : 0), r * 0.13); ctx.fill();
    }
    ctx.strokeStyle = '#2a1840'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood < 0) ctx.arc(0, r * 0.52, r * 0.18, Math.PI + 0.3, TAU - 0.3); else ctx.arc(0, r * 0.25, r * 0.22, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.restore();
  }
  function drawDome(ctx, d, t, i, scale) {
    const x = d.x + (d.shake ? Math.sin(d.shake * 2) * d.shake * 0.25 : 0), y = GROUND, r = DOME_R * (scale || 1);
    // בסיס
    ctx.fillStyle = '#6d5a94'; U.rr(ctx, x - r - 8, y - 10, r * 2 + 16, 18, 7); ctx.fill();
    ctx.fillStyle = '#8f7ab8'; U.rr(ctx, x - r - 8, y - 10, r * 2 + 16, 7, 4); ctx.fill();
    if (d.hp <= 0) {   // כיפה שבורה: שברים והבלופ עצוב בחוץ
      ctx.fillStyle = 'rgba(190,235,255,.55)';
      for (let k = 0; k < 6; k++) { const a = Math.PI + k * 0.55; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.9, y - 8); ctx.lineTo(x + Math.cos(a) * r * 0.9 + 9, y - 8 - (k % 3) * 9 - 10); ctx.lineTo(x + Math.cos(a) * r * 0.9 + 16, y - 8); ctx.fill(); }
      ctx.fillStyle = '#3e8a4a'; ctx.beginPath(); ctx.ellipse(x, y - 9, r * 0.8, 6, 0, Math.PI, TAU); ctx.fill();
      drawBloop(ctx, x, y - 22, 13, BLOOP[i % 4], t * 0.3, -1);
      return;
    }
    // גינה בפנים
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y - 9, r, Math.PI, TAU); ctx.closePath(); ctx.clip();
    const ig = ctx.createLinearGradient(0, y - r, 0, y);
    ig.addColorStop(0, '#2a3a8a'); ig.addColorStop(1, '#3a6aa0');
    ctx.fillStyle = ig; ctx.fillRect(x - r, y - r - 10, r * 2, r + 2);
    ctx.fillStyle = '#4fb45a'; ctx.beginPath(); ctx.ellipse(x, y - 4, r * 1.1, 14, 0, Math.PI, TAU); ctx.fill();
    for (let k = -2; k <= 2; k++) {
      if (k === 0) continue;
      const fx = x + k * r * 0.33, fh = 12 + Math.abs(k) * 3;
      ctx.strokeStyle = '#2f8a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, y - 10); ctx.lineTo(fx + Math.sin(t * 2 + k) * 2, y - 10 - fh); ctx.stroke();
      ctx.fillStyle = FIRE[(k + 6 + i) % FIRE.length]; U.circle(ctx, fx + Math.sin(t * 2 + k) * 2, y - 10 - fh, 4); ctx.fill();
    }
    drawBloop(ctx, x + Math.sin(t * 0.9 + i) * r * 0.35, y - 22 - Math.abs(Math.sin(t * 3 + i)) * 7, 13, BLOOP[i % 4], t + i, d.hp === 1 ? -1 : 1);
    ctx.restore();
    // זכוכית
    ctx.save();
    const gg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.75, r * 0.1, x, y - 9, r);
    gg.addColorStop(0, 'rgba(255,255,255,.42)'); gg.addColorStop(0.6, 'rgba(170,225,255,.14)'); gg.addColorStop(1, 'rgba(140,210,255,.42)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y - 9, r, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = d.fix > 0 ? 'rgba(157,255,138,' + (0.5 + d.fix / 120) + ')' : 'rgba(200,240,255,.85)'; ctx.lineWidth = d.fix > 0 ? 4 : 2.5;
    ctx.beginPath(); ctx.arc(x, y - 9, r, Math.PI, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y - 9, r * 0.78, Math.PI * 1.17, Math.PI * 1.38); ctx.stroke();
    if (d.hp === 1) {   // סדקים
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x + r * 0.2, y - 9 - r * 0.98); ctx.lineTo(x + r * 0.05, y - r * 0.6); ctx.lineTo(x + r * 0.3, y - r * 0.4); ctx.lineTo(x + r * 0.12, y - r * 0.12);
      ctx.moveTo(x + r * 0.05, y - r * 0.6); ctx.lineTo(x - r * 0.28, y - r * 0.5); ctx.moveTo(x + r * 0.3, y - r * 0.4); ctx.lineTo(x + r * 0.6, y - r * 0.47); ctx.stroke();
    }
    ctx.restore();
  }
  function drawLauncher(ctx, S, t, x, y, aimA, recoil, stun) {
    ctx.save(); ctx.translate(x, y);
    // קנה
    ctx.save(); ctx.translate(0, -26); ctx.rotate(aimA + Math.PI / 2);
    const back = recoil * 6;
    const tg = ctx.createLinearGradient(-9, 0, 9, 0);
    tg.addColorStop(0, '#c2c8e8'); tg.addColorStop(0.5, '#ffffff'); tg.addColorStop(1, '#8a90b8');
    ctx.fillStyle = tg; U.rr(ctx, -9, -40 + back, 18, 40, 6); ctx.fill();
    ctx.fillStyle = '#ff6fd8'; U.rr(ctx, -11, -44 + back, 22, 9, 4); ctx.fill();
    ctx.restore();
    // בסיס
    const bg = ctx.createLinearGradient(0, -40, 0, 16);
    bg.addColorStop(0, '#ffb3e6'); bg.addColorStop(1, '#b0469a');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, -4, 34, Math.PI, TAU); ctx.lineTo(34, 14); ctx.lineTo(-34, 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; U.circle(ctx, 0, -18, 11); ctx.fill();
    ctx.fillStyle = stun > 0 ? '#ff8a4a' : '#5ad3ff'; U.circle(ctx, 0, -18, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; U.circle(ctx, -2, -21, 2.5); ctx.fill();
    // נורות תחמושת
    const shown = Math.min(10, S ? S.ammo : 8);
    for (let k = 0; k < 10; k++) { ctx.fillStyle = k < shown ? '#ffd84d' : 'rgba(0,0,0,.3)'; U.circle(ctx, -27 + k * 6, 6, 2.2); ctx.fill(); }
    if (stun > 0) { ctx.fillStyle = '#ffd84d'; for (let k = 0; k < 3; k++) { const a = t * 5 + k * 2.1; U.circle(ctx, Math.cos(a) * 26, -50 + Math.sin(a) * 6, 3.5); ctx.fill(); } }
    ctx.restore();
  }
  function drawMeteor(ctx, m, t) {
    for (let i = 0; i < m.trail.length; i++) {
      const p = m.trail[i], a = i / m.trail.length;
      ctx.globalAlpha = a * 0.55;
      ctx.fillStyle = m.kind === 'gold' ? '#ffe680' : m.kind === 'fast' ? '#7fd8ff' : i > m.trail.length * 0.6 ? '#ffd84d' : '#ff7a3a';
      U.circle(ctx, p[0], p[1], m.r * (0.25 + a * 0.75)); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(m.x, m.y);
    if (m.kind === 'gold') {
      ctx.shadowColor = '#ffd84d'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#ffe680'; ctx.beginPath();
      for (let k = 0; k < 10; k++) { const a = m.rot + k * TAU / 10, rr = k % 2 ? m.r * 0.5 : m.r * 1.25; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.restore(); return;
    }
    ctx.rotate(m.rot);
    const base = m.kind === 'split' ? '#c2683a' : m.kind === 'fast' ? '#6a7aa0' : '#9a6a4a';
    const gr = ctx.createRadialGradient(-m.r * 0.3, -m.r * 0.3, m.r * 0.1, 0, 0, m.r * 1.1);
    gr.addColorStop(0, U.shade(base, 0.35)); gr.addColorStop(1, U.shade(base, -0.35));
    ctx.fillStyle = gr; ctx.beginPath();
    for (let k = 0; k < 9; k++) { const a = k * TAU / 9, rr = m.r * (0.82 + 0.18 * Math.sin(k * 2.7 + (m.seed || 0))); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    U.circle(ctx, m.r * 0.3, m.r * 0.1, m.r * 0.22); ctx.fill();
    U.circle(ctx, -m.r * 0.25, -m.r * 0.3, m.r * 0.15); ctx.fill();
    if (m.kind === 'split') { ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-m.r * 0.6, 0); ctx.lineTo(0, -m.r * 0.2); ctx.lineTo(m.r * 0.5, m.r * 0.3); ctx.stroke(); }
    ctx.restore();
  }
  function drawRocket(ctx, r) {
    for (let i = 0; i < r.trail.length; i++) {
      const p = r.trail[i], a = i / r.trail.length;
      ctx.globalAlpha = a * 0.6; ctx.fillStyle = i % 2 ? r.col : '#ffffff';
      U.circle(ctx, p[0], p[1], 1 + a * 3); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(Math.atan2(r.vy, r.vx) + Math.PI / 2);
    ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.moveTo(-3, 8); ctx.lineTo(0, 16 + Math.random() * 5); ctx.lineTo(3, 8); ctx.fill();
    ctx.fillStyle = '#ffffff'; U.rr(ctx, -4, -9, 8, 17, 4); ctx.fill();
    ctx.fillStyle = r.col; ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(0, -13); ctx.lineTo(4, -4); ctx.fill();
    ctx.fillRect(-7, 3, 3, 6); ctx.fillRect(4, 3, 3, 6);
    ctx.restore();
    // סימן מטרה
    ctx.strokeStyle = r.col; ctx.globalAlpha = 0.7; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(r.tx - 6, r.ty - 6); ctx.lineTo(r.tx + 6, r.ty + 6); ctx.moveTo(r.tx + 6, r.ty - 6); ctx.lineTo(r.tx - 6, r.ty + 6); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function drawBlast(ctx, b) {
    if (b.r <= 0) return;
    const life = b.t < 14 ? 1 : Math.max(0, 1 - (b.t - 24) / 16);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    gr.addColorStop(0, 'rgba(255,255,255,' + 0.55 * life + ')'); gr.addColorStop(0.55, b.col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.75 * life; ctx.fillStyle = gr; U.circle(ctx, b.x, b.y, b.r); ctx.fill();
    ctx.globalAlpha = life; ctx.strokeStyle = b.col; ctx.lineWidth = 3;
    U.circle(ctx, b.x, b.y, b.r); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let k = 0; k < 10; k++) { const a = k * TAU / 10 + b.t * 0.05; U.circle(ctx, b.x + Math.cos(a) * b.r * 0.85, b.y + Math.sin(a) * b.r * 0.85, 2); ctx.fill(); }
    ctx.restore();
  }
  function drawCursor(ctx, c, t) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(t * 1.5);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2;
    U.circle(ctx, 0, 0, 13); ctx.stroke();
    for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(19, 0); ctx.stroke(); }
    ctx.restore();
  }
  function makeStars() {
    const a = [];
    for (let i = 0; i < 110; i++) a.push({ x: Math.random(), y: Math.random() * 0.85, s: Math.random() < 0.15 ? 2.5 : 1.5, a: U.rnd(0.4, 1), sp: U.rnd(1, 3), ph: Math.random() * 7, c: U.pick(['#ffffff', '#ffe8a8', '#c8e0ff', '#ffc8f0']) });
    return a;
  }

  GK.register('meteor-defense', {
    w: W, h: H, bg: '#140d33', accent: '#ff8fe0',
    diffs: true, diffDefault: 1,
    text: {
      he: { title: 'מגן הנצנצים', help: ['מטאורים נופלים על כיפות הזכוכית של הבלופים!', 'לחץ על השמיים — רקטת נצנצים טסה לשם ומתפוצצת לטבעת זיקוקים', 'כל מטאור שנוגע בטבעת נעצר. שרשרת פיצוצים שווה יותר נקודות', 'מקלדת: חצים או WASD מזיזים את הכוונת, רווח משגר', 'שביט זהב נותן 3 רקטות. כל 3 גלים — כיפה אחת מתוקנת'], helpTouch: ['מטאורים נופלים על כיפות הזכוכית של הבלופים!', 'גע בשמיים — רקטת נצנצים טסה לשם ומתפוצצת לטבעת זיקוקים', 'כל מטאור שנוגע בטבעת נעצר. שרשרת פיצוצים שווה יותר נקודות', 'שביט זהב נותן 3 רקטות. כל 3 גלים — כיפה אחת מתוקנת'], wave: 'גל {n}', waveClear: 'הגל נהדף!', bonus: 'בונוס +{n}', left: 'רקטות שנשארו: {n}', domesOk: 'כיפות שלמות: {n}', perfect: 'בלי אף פגיעה! +100', repaired: 'כיפה תוקנה!', noAmmo: 'נגמרו הרקטות!', gold: '+3 רקטות', domeLost: 'אוי! הכיפה נשברה', stunned: 'המשגר מסוחרר!', rockets: 'רקטות', waveL: 'גל' },
      en: { title: 'Sparkle Shield', help: ['Meteors are falling on the Bloops\' glass domes!', 'Click the sky — a sparkle rocket flies there and bursts into a firework ring', 'Any meteor that touches the ring is stopped. Chain bursts score more', 'Keyboard: arrows or WASD move the crosshair, Space fires', 'A golden comet gives 3 rockets. Every 3 waves one dome is repaired'], helpTouch: ['Meteors are falling on the Bloops\' glass domes!', 'Tap the sky — a sparkle rocket flies there and bursts into a firework ring', 'Any meteor that touches the ring is stopped. Chain bursts score more', 'A golden comet gives 3 rockets. Every 3 waves one dome is repaired'], wave: 'Wave {n}', waveClear: 'Wave stopped!', bonus: 'Bonus +{n}', left: 'Rockets left: {n}', domesOk: 'Domes safe: {n}', perfect: 'No hits at all! +100', repaired: 'Dome repaired!', noAmmo: 'Out of rockets!', gold: '+3 rockets', domeLost: 'Oh no! A dome broke', stunned: 'Launcher is dizzy!', rockets: 'Rockets', waveL: 'Wave' },
      ar: { title: 'درع البريق', help: ['النيازك تسقط على قباب البلوبات الزجاجية!', 'انقر على السماء — صاروخ بريق يطير إلى هناك وينفجر حلقة ألعاب نارية', 'كل نيزك يلمس الحلقة يتوقف. سلسلة الانفجارات تعطي نقاطاً أكثر', 'لوحة المفاتيح: الأسهم أو WASD لتحريك المؤشر، المسافة للإطلاق', 'المذنب الذهبي يعطي 3 صواريخ. كل 3 موجات تُصلَح قبة واحدة'], helpTouch: ['النيازك تسقط على قباب البلوبات الزجاجية!', 'المس السماء — صاروخ بريق يطير إلى هناك وينفجر حلقة ألعاب نارية', 'كل نيزك يلمس الحلقة يتوقف. سلسلة الانفجارات تعطي نقاطاً أكثر', 'المذنب الذهبي يعطي 3 صواريخ. كل 3 موجات تُصلَح قبة واحدة'], wave: 'الموجة {n}', waveClear: 'صددتَ الموجة!', bonus: 'مكافأة +{n}', left: 'صواريخ متبقية: {n}', domesOk: 'قباب سليمة: {n}', perfect: 'بلا أي إصابة! +100', repaired: 'أُصلحت قبة!', noAmmo: 'نفدت الصواريخ!', gold: '+3 صواريخ', domeLost: 'أوه! انكسرت قبة', stunned: 'المنصة مصابة بالدوار!', rockets: 'صواريخ', waveL: 'الموجة' },
      es: { title: 'Escudo Chispeante', help: ['¡Caen meteoritos sobre las cúpulas de cristal de los Bloops!', 'Haz clic en el cielo: un cohete chispeante vuela allí y estalla en un anillo de fuegos artificiales', 'Todo meteorito que toca el anillo se detiene. Las cadenas dan más puntos', 'Teclado: flechas o WASD mueven la mira, Espacio dispara', 'Un cometa dorado da 3 cohetes. Cada 3 oleadas se repara una cúpula'], helpTouch: ['¡Caen meteoritos sobre las cúpulas de cristal de los Bloops!', 'Toca el cielo: un cohete chispeante vuela allí y estalla en un anillo de fuegos artificiales', 'Todo meteorito que toca el anillo se detiene. Las cadenas dan más puntos', 'Un cometa dorado da 3 cohetes. Cada 3 oleadas se repara una cúpula'], wave: 'Oleada {n}', waveClear: '¡Oleada detenida!', bonus: 'Bono +{n}', left: 'Cohetes restantes: {n}', domesOk: 'Cúpulas a salvo: {n}', perfect: '¡Sin ningún golpe! +100', repaired: '¡Cúpula reparada!', noAmmo: '¡Sin cohetes!', gold: '+3 cohetes', domeLost: '¡Oh no! Se rompió una cúpula', stunned: '¡El lanzador está mareado!', rockets: 'Cohetes', waveL: 'Oleada' },
      fr: { title: 'Bouclier Étincelant', help: ['Des météores tombent sur les dômes de verre des Bloops !', "Clique dans le ciel : une fusée étincelante y vole et éclate en anneau de feu d'artifice", "Tout météore qui touche l'anneau est arrêté. Les réactions en chaîne rapportent plus", 'Clavier : flèches ou WASD pour le viseur, Espace pour tirer', 'Une comète dorée donne 3 fusées. Toutes les 3 vagues, un dôme est réparé'], helpTouch: ['Des météores tombent sur les dômes de verre des Bloops !', "Touche le ciel : une fusée étincelante y vole et éclate en anneau de feu d'artifice", "Tout météore qui touche l'anneau est arrêté. Les réactions en chaîne rapportent plus", 'Une comète dorée donne 3 fusées. Toutes les 3 vagues, un dôme est réparé'], wave: 'Vague {n}', waveClear: 'Vague repoussée !', bonus: 'Bonus +{n}', left: 'Fusées restantes : {n}', domesOk: 'Dômes intacts : {n}', perfect: 'Aucun impact ! +100', repaired: 'Dôme réparé !', noAmmo: 'Plus de fusées !', gold: '+3 fusées', domeLost: 'Oh non ! Un dôme est cassé', stunned: 'Le lanceur a le tournis !', rockets: 'Fusées', waveL: 'Vague' },
      pt: { title: 'Escudo Cintilante', help: ['Meteoros estão caindo nas cúpulas de vidro dos Bloops!', 'Clique no céu: um foguete cintilante voa até lá e explode num anel de fogos', 'Todo meteoro que toca o anel para. Explosões em cadeia valem mais', 'Teclado: setas ou WASD movem a mira, Espaço dispara', 'Um cometa dourado dá 3 foguetes. A cada 3 ondas uma cúpula é consertada'], helpTouch: ['Meteoros estão caindo nas cúpulas de vidro dos Bloops!', 'Toque no céu: um foguete cintilante voa até lá e explode num anel de fogos', 'Todo meteoro que toca o anel para. Explosões em cadeia valem mais', 'Um cometa dourado dá 3 foguetes. A cada 3 ondas uma cúpula é consertada'], wave: 'Onda {n}', waveClear: 'Onda detida!', bonus: 'Bônus +{n}', left: 'Foguetes restantes: {n}', domesOk: 'Cúpulas inteiras: {n}', perfect: 'Nenhum impacto! +100', repaired: 'Cúpula consertada!', noAmmo: 'Acabaram os foguetes!', gold: '+3 foguetes', domeLost: 'Ah não! Uma cúpula quebrou', stunned: 'O lançador está tonto!', rockets: 'Foguetes', waveL: 'Onda' },
      ru: { title: 'Сверкающий щит', help: ['Метеориты падают на стеклянные купола Блупов!', 'Нажми на небо — искристая ракета полетит туда и взорвётся кольцом салюта', 'Любой метеорит, задевший кольцо, остановлен. Цепочки взрывов дают больше очков', 'Клавиатура: стрелки или WASD — прицел, Пробел — выстрел', 'Золотая комета даёт 3 ракеты. Каждые 3 волны чинится один купол'], helpTouch: ['Метеориты падают на стеклянные купола Блупов!', 'Коснись неба — искристая ракета полетит туда и взорвётся кольцом салюта', 'Любой метеорит, задевший кольцо, остановлен. Цепочки взрывов дают больше очков', 'Золотая комета даёт 3 ракеты. Каждые 3 волны чинится один купол'], wave: 'Волна {n}', waveClear: 'Волна отбита!', bonus: 'Бонус +{n}', left: 'Осталось ракет: {n}', domesOk: 'Целых куполов: {n}', perfect: 'Ни одного попадания! +100', repaired: 'Купол починен!', noAmmo: 'Ракеты кончились!', gold: '+3 ракеты', domeLost: 'Ой! Купол разбит', stunned: 'Пусковая кружится!', rockets: 'Ракеты', waveL: 'Волна' },
      de: { title: 'Funkelschild', help: ['Meteore fallen auf die Glaskuppeln der Bloops!', 'Klick in den Himmel: Eine Funkelrakete fliegt hin und platzt zu einem Feuerwerksring', 'Jeder Meteor, der den Ring berührt, wird gestoppt. Kettenreaktionen bringen mehr', 'Tastatur: Pfeile oder WASD bewegen das Fadenkreuz, Leertaste feuert', 'Ein goldener Komet gibt 3 Raketen. Alle 3 Wellen wird eine Kuppel repariert'], helpTouch: ['Meteore fallen auf die Glaskuppeln der Bloops!', 'Tippe in den Himmel: Eine Funkelrakete fliegt hin und platzt zu einem Feuerwerksring', 'Jeder Meteor, der den Ring berührt, wird gestoppt. Kettenreaktionen bringen mehr', 'Ein goldener Komet gibt 3 Raketen. Alle 3 Wellen wird eine Kuppel repariert'], wave: 'Welle {n}', waveClear: 'Welle abgewehrt!', bonus: 'Bonus +{n}', left: 'Übrige Raketen: {n}', domesOk: 'Heile Kuppeln: {n}', perfect: 'Kein einziger Treffer! +100', repaired: 'Kuppel repariert!', noAmmo: 'Keine Raketen mehr!', gold: '+3 Raketen', domeLost: 'Oh nein! Eine Kuppel ist kaputt', stunned: 'Der Werfer ist schwindlig!', rockets: 'Raketen', waveL: 'Welle' },
    },

    init(g) {
      const S = g.s = {
        stars: makeStars(), domes: DOMES.map(x => ({ x, hp: 2, shake: 0, fix: 0 })),
        meteors: [], rockets: [], blasts: [], craters: [],
        cursor: { x: W / 2, y: 260 }, aimA: -Math.PI / 2, recoil: 0, cool: 0, stun: 0, shots: 0, noAmmoT: 0,
        t: 0, wave: 1, phase: 'play', over: 0, bonusShow: null, betweenT: 0, usePtr: false,
      };
      startWave(g, 1);
      if (g.demo) { S.toSpawn = 999; S.ammo = 999; }
    },

    idle(g) {   // ברקע של התפריט: מטאורים נופלים והמשגר עוצר אותם
      const S = g.s;
      if (!g.demo) return;
      S.t++;
      if (S.t % 50 === 0 && S.meteors.length < 5) spawnMeteor(g, { tx: U.rnd(60, W - 60) });
      if (S.t % 30 === 0) botPlay(g);
      simulate(g, true);
    },

    step(g) {
      const S = g.s;
      S.t++;
      if (S.over > 0) { simulate(g, false); if (--S.over === 0) g.end({ score: g.score, text: g.t('wave', { n: S.wave }) }); return; }
      // כוונת במקלדת
      const ax = g.axis();
      if (ax.x || ax.y) { S.usePtr = false; S.cursor.x = U.clamp(S.cursor.x + ax.x * 8, 10, W - 10); S.cursor.y = U.clamp(S.cursor.y + ax.y * 8, 20, GROUND - 40); }
      if (g.hit('Space') || g.hit('Enter') || g.hit('NumpadEnter')) fire(g, S.cursor.x, S.cursor.y);
      if (S.phase === 'between') {
        simulate(g, false);
        if (--S.betweenT <= 0) startWave(g, S.wave + 1);
      } else {
        if (S.toSpawn > 0 && --S.spawnT <= 0) {
          spawnMeteor(g); S.toSpawn--;
          S.spawnT = S.info.gap * U.rnd(0.6, 1.4);
          if (S.wave >= 3 && Math.random() < 0.25 && S.toSpawn > 0) { spawnMeteor(g); S.toSpawn--; }
        }
        simulate(g, false);
        if (!liveDomes(S).length) { S.over = 70; g.shake(14); g.sfx('lose'); return; }
        if (S.toSpawn <= 0 && !S.meteors.length && !S.rockets.length) endWave(g);
      }
      const b = g.getBest();
      g.hud([[g.t('score'), g.score], [g.t('best'), b === null ? '—' : Math.max(b, g.score)], [g.t('waveL'), S.wave], [g.t('rockets'), S.ammo, '#ffd84d']]);
    },

    bot: botPlay,

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move' && p.kind !== 'touch') { S.cursor.x = U.clamp(p.x, 10, W - 10); S.cursor.y = U.clamp(p.y, 20, GROUND - 40); S.usePtr = true; }
      if (type === 'down') { S.cursor.x = U.clamp(p.x, 10, W - 10); S.cursor.y = U.clamp(p.y, 20, GROUND - 40); fire(g, p.x, p.y); }
    },

    draw(g, ctx) {
      const S = g.s, t = S.t / 60;
      drawSky(ctx, W, H, S, t);
      for (const m of S.meteors) drawMeteor(ctx, m, t);
      for (const r of S.rockets) drawRocket(ctx, r);
      for (const b of S.blasts) drawBlast(ctx, b);
      drawGround(ctx, W, GROUND, S);
      S.domes.forEach((d, i) => drawDome(ctx, d, t, i));
      drawLauncher(ctx, S, t, LX, LY, S.aimA, S.recoil, S.stun);
      if (!g.demo && S.phase === 'play' && S.over === 0) drawCursor(ctx, S.cursor, t);
      if (S.phase === 'between' && S.bonusShow && !g.demo) {
        const k = Math.min(1, (170 - S.betweenT) / 20), B = S.bonusShow;
        ctx.save(); ctx.globalAlpha = k;
        ctx.fillStyle = 'rgba(10,6,30,.62)'; U.rr(ctx, W / 2 - 190, 130, 380, B.repaired || B.perfect ? 190 : 160, 20); ctx.fill();
        ctx.strokeStyle = 'rgba(255,143,224,.6)'; ctx.lineWidth = 2; ctx.stroke();
        g.text(ctx, g.t('waveClear'), W / 2, 168, { size: 34, weight: 900, color: '#ff8fe0', stroke: '#2a1040', strokeW: 6 });
        g.text(ctx, g.t('left', { n: B.ammo }) + '   ·   ' + g.t('domesOk', { n: B.domes }), W / 2, 210, { size: 18, color: '#e8dcff' });
        let y = 246;
        if (B.perfect) { g.text(ctx, g.t('perfect'), W / 2, y, { size: 18, color: '#9dff8a' }); y += 28; }
        if (B.repaired) { g.text(ctx, g.t('repaired'), W / 2, y, { size: 18, color: '#9dff8a' }); y += 28; }
        g.text(ctx, g.t('bonus', { n: B.bonus }), W / 2, y + 4, { size: 28, weight: 900, color: '#ffd84d', stroke: '#2a1040', strokeW: 5 });
        ctx.restore();
      }
    },

    cover(ctx, w, h, k) {
      const S = { stars: makeStars(), craters: [] };
      ctx.save(); ctx.scale(w / W, h / (H - 60)); ctx.translate(0, -40);
      drawSky(ctx, W, H, S, 1);
      const ms = [{ kind: 'rock', x: 180, y: 140, vx: 0.8, vy: 1.6, r: 16, rot: 1, seed: 2 }, { kind: 'split', x: 600, y: 110, vx: -0.6, vy: 1.7, r: 19, rot: 2, seed: 5 }, { kind: 'fast', x: 470, y: 300, vx: -1, vy: 2, r: 11, rot: 0, seed: 9 }, { kind: 'gold', x: 300, y: 85, vx: 2, vy: 0, r: 14, rot: 0.3 }];
      for (const m of ms) { m.trail = []; for (let i = 16; i > 0; i--) m.trail.push([m.x - m.vx * i * 4, m.y - m.vy * i * 4]); drawMeteor(ctx, m, 1); }
      drawBlast(ctx, { x: 300, y: 250, r: 52, t: 10, col: '#ff6fd8' });
      drawBlast(ctx, { x: 350, y: 215, r: 26, t: 10, col: '#ffd84d' });
      drawBlast(ctx, { x: 640, y: 210, r: 44, t: 10, col: '#7fd8ff' });
      drawRocket(ctx, { x: 520, y: 330, vx: 1.6, vy: -1.6, tx: 640, ty: 210, col: '#9dff8a', trail: [[400, 470], [430, 440], [460, 400], [490, 365]] });
      drawGround(ctx, W, GROUND, S);
      DOMES.forEach((x, i) => drawDome(ctx, { x, hp: 2, shake: 0, fix: 0 }, 1 + i, i));
      drawLauncher(ctx, null, 1, LX, LY, -0.8, 0, 0);
      ctx.restore();
    },
  });

  // ---------- סימולציה ----------
  function simulate(g, demo) {
    const S = g.s;
    if (S.cool > 0) S.cool--;
    if (S.stun > 0) S.stun--;
    if (S.noAmmoT > 0) S.noAmmoT--;
    S.recoil *= 0.82;
    if (S.usePtr || g.demo) { const ta = Math.atan2(S.cursor.y - (LY - 26), S.cursor.x - LX); S.aimA += (ta - S.aimA) * 0.2; }
    else { const ta = Math.atan2(S.cursor.y - (LY - 26), S.cursor.x - LX); S.aimA += (ta - S.aimA) * 0.3; }
    for (const d of S.domes) { if (d.shake > 0) d.shake--; if (d.fix > 0) d.fix--; }
    // רקטות
    for (const r of S.rockets) {
      r.trail.push([r.x, r.y]); if (r.trail.length > 12) r.trail.shift();
      const dx = r.tx - r.x, dy = r.ty - r.y;
      if (Math.hypot(dx, dy) <= R_SPEED) { r.dead = true; blast(g, r.tx, r.ty, BLAST_R, r.col); g.sfx('boom', { p: 1.5 }); }
      else { r.x += r.vx; r.y += r.vy; }
    }
    compact(S.rockets, r => !r.dead);
    // פיצוצים
    for (const b of S.blasts) {
      b.t++;
      if (b.t <= 14) b.r = b.max * U.ease.out(b.t / 14);
      else if (b.t > 24) b.r = b.max * Math.max(0, 1 - (b.t - 24) / 16);
    }
    compact(S.blasts, b => b.t < 40);
    // מטאורים
    for (const m of S.meteors) {
      if (m.dead) continue;
      if (m.claim > 0) m.claim--;
      m.trail.push([m.x, m.y]); if (m.trail.length > 14) m.trail.shift();
      m.x += m.vx; m.y += m.vy; m.rot += m.vr;
      for (const b of S.blasts) if (b.r > 4 && Math.hypot(m.x - b.x, m.y - b.y) < b.r + m.r * 0.8) { killMeteor(g, m, b); break; }
      if (m.dead) continue;
      if (m.kind === 'gold') { if (m.x < -50 || m.x > W + 50) m.dead = true; continue; }
      if (m.kind === 'split' && m.y > m.splitY) {
        m.dead = true;
        g.sfx('break', { p: 0.8 });
        g.burst(m.x, m.y, { n: 10, color: ['#ffd84d', '#c2683a'], speed: 2.4, life: 24 });
        const lives = liveDomes(S);
        for (let k = 0; k < 3; k++) {
          const tx = lives.length && k < 2 ? U.pick(lives).x + U.rnd(-20, 20) : U.rnd(40, W - 40);
          spawnMeteor(g, { kind: 'rock', x: m.x, y: m.y, tx, sp: 0.95, small: true });
        }
        continue;
      }
      if (m.y >= surfaceY(S, m.x) - m.r * 0.4) { if (!demo) hitGround(g, m); else { m.dead = true; g.burst(m.x, GROUND, { n: 8, color: '#cbb8e0', speed: 2, life: 20 }); } }
    }
    compact(S.meteors, m => !m.dead);
    for (const c of S.craters) c.a = Math.max(0.3, c.a - 0.001);
  }
  // גובה הפגיעה: על הכיפה (חצי עיגול) או על הקרקע
  function surfaceY(S, x) {
    for (const d of S.domes) { const dx = Math.abs(x - d.x); if (d.hp > 0 && dx < DOME_R) return GROUND - 9 - Math.sqrt(DOME_R * DOME_R - dx * dx); }
    return GROUND - 6;
  }
})();
