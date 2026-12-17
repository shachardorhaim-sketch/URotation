// ============================================================
//  רפסודת הקפיברה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  קפי הקפיברה שט על רפסודה במורד נהר מתפתל (מבט מלמעלה, הנהר זורם למטה).
//  מתחמקים מסלעים ומבולי עץ, רוכבים על זרמים מהירים, אוספים מטבעות וגלגלי הצלה.
//  הנקודות: המרחק במטרים + 10 על כל מטבע. הנהר נעשה צר ומהיר יותר.
// ============================================================
(function () {
  const W = 800, H = 600, TAU = Math.PI * 2;
  const RAFT_Y = 470, RAFT_R = 21;
  const DIFF = [{ v: 0.85, gap: 1.2 }, { v: 1, gap: 1 }, { v: 1.15, gap: 0.85 }];
  const U = GK.U;
  const compact = (arr, keep) => { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; };

  // ---------- צורת הנהר לפי מרחק ----------
  const center = s => W / 2 + 150 * Math.sin(s * 0.0019) + 60 * Math.sin(s * 0.0051 + 1.3);
  const half = s => Math.max(118, 210 - s * 0.0035) + 28 * Math.sin(s * 0.0033 + 0.5);
  const sAt = (S, y) => S.dist + (RAFT_Y - y);
  const yAt = (S, s) => RAFT_Y - (s - S.dist);

  function spawnRow(g, s) {
    const S = g.s, D = DIFF[g.diff] || DIFF[1];
    const c = center(s), hw = half(s), lo = c - hw + 30, hi = c + hw - 30;
    const lvl = Math.min(1, s / 30000);
    const r = Math.random();
    if (r < 0.06 && S.lives < 5) S.items.push({ kind: 'ring', s, x: U.rnd(lo + 10, hi - 10), spin: 0 });
    else if (r < 0.2) {   // שורת מטבעות
      const x0 = U.rnd(lo + 20, hi - 20), dx = U.rnd(-12, 12);
      for (let k = 0; k < 5; k++) S.items.push({ kind: 'coin', s: s + k * 34, x: U.clamp(x0 + dx * k, lo + 10, hi - 10), spin: k * 0.5 });
    } else if (r < 0.3) {   // זרם מהיר
      S.currents.push({ s, len: U.rnd(260, 420), x: U.rnd(lo + 30, hi - 30), w: 74 });
      if (Math.random() < 0.6) for (let k = 0; k < 3; k++) S.items.push({ kind: 'coin', s: s + 80 + k * 70, x: S.currents[S.currents.length - 1].x, spin: k });
    } else if (r < 0.52) {   // בול עץ
      const len = U.rnd(90, 130 + lvl * 40), fromLeft = Math.random() < 0.5;
      const x = fromLeft ? c - hw + len * 0.45 : c + hw - len * 0.45;
      S.obs.push({ kind: 'log', s, x, len, ang: U.rnd(-0.35, 0.35), drift: (fromLeft ? 1 : -1) * U.rnd(0.1, 0.35 + lvl * 0.4), r: 11 });
    } else if (r < 0.75) {   // שני סלעים עם מעבר ביניהם
      const gap = U.rnd(95, 130) * D.gap;
      const mid = U.rnd(lo + gap / 2, hi - gap / 2);
      const r1 = U.rnd(18, 28), r2 = U.rnd(18, 28);
      if (mid - gap / 2 - r1 > c - hw + 10) S.obs.push({ kind: 'rock', s, x: mid - gap / 2 - r1, r: r1, seed: Math.random() * 9 });
      if (mid + gap / 2 + r2 < c + hw - 10) S.obs.push({ kind: 'rock', s: s + U.rnd(-20, 20), x: mid + gap / 2 + r2, r: r2, seed: Math.random() * 9 });
    } else {
      const rr = U.rnd(20, 32);
      S.obs.push({ kind: 'rock', s, x: U.rnd(lo, hi), r: rr, seed: Math.random() * 9 });
      if (Math.random() < 0.45) S.items.push({ kind: 'coin', s: s + U.rnd(60, 90), x: U.rnd(lo, hi), spin: 0 });
    }
  }
  function spawnDecor(S, s) {
    for (const side of [-1, 1]) {
      const r = Math.random();
      S.decor.push({ s: s + U.rnd(-30, 30), side, off: U.rnd(30, 140), kind: r < 0.55 ? 'tree' : r < 0.8 ? 'bush' : r < 0.93 ? 'flower' : 'reed', size: U.rnd(0.8, 1.25), col: U.pick(['#2f9a4a', '#3aaa52', '#278a42', '#4cba5a']) });
    }
  }

  // ---------- תנועה ----------
  function hurt(g, why) {
    const S = g.s;
    if (S.inv > 0 || S.over) return;
    S.lives--; S.inv = 100; S.wobble = 1;
    g.shake(10); g.flash('#ff5a5a', 0.22); g.sfx('hit');
    g.burst(S.x, RAFT_Y - 10, { n: 20, color: why === 'log' ? ['#a8703a', '#d8a868', '#ffffff'] : ['#c8d0d8', '#ffffff', '#7fd8ff'], speed: 4, life: 34, gravity: 0.1 });
    g.float(S.x, RAFT_Y - 50, g.t('ouch'), { color: '#ff9a8a', size: 22 });
    S.speedK = 0.45;
    if (S.lives <= 0) { S.over = 90; g.sfx('splash'); }
  }
  function collect(g, it) {
    const S = g.s, y = yAt(S, it.s);
    it.got = true;
    if (it.kind === 'coin') {
      S.coins++; g.score += 10;
      g.float(it.x, y - 16, '+10', { color: '#ffd84d', size: 18 });
      g.burst(it.x, y, { n: 8, color: ['#ffd84d', '#fff3b0'], speed: 2.2, life: 20, gravity: 0 });
      g.sfx('coin', { p: 1 + (S.coins % 6) * 0.04 });
    } else {
      S.lives = Math.min(5, S.lives + 1);
      g.float(it.x, y - 18, g.t('life'), { color: '#ff7b95', size: 20 });
      g.burst(it.x, y, { n: 16, color: ['#ff5a5a', '#ffffff'], speed: 3, life: 26, gravity: 0 });
      g.sfx('power');
    }
  }
  function segDist(px, py, o, oy) {
    const dx = Math.cos(o.ang) * o.len / 2, dy = Math.sin(o.ang) * o.len / 2;
    const x1 = o.x - dx, y1 = oy - dy, x2 = o.x + dx, y2 = oy + dy;
    const vx = x2 - x1, vy = y2 - y1, t = U.clamp(((px - x1) * vx + (py - y1) * vy) / (vx * vx + vy * vy), 0, 1);
    return Math.hypot(px - (x1 + vx * t), py - (y1 + vy * t));
  }

  function advance(g, steer, paddle) {
    const S = g.s, D = DIFF[g.diff] || DIFF[1];
    S.t++;
    const base = (2.9 + Math.min(3.4, S.dist / 7000)) * D.v;
    let want = base * (paddle > 0 ? 1.35 : paddle < 0 ? 0.65 : 1);
    // זרם מהיר?
    S.inCurrent = false;
    for (const c of S.currents) if (S.dist > c.s - 10 && S.dist < c.s + c.len && Math.abs(S.x - c.x) < c.w / 2 + 6) S.inCurrent = true;
    if (S.inCurrent) { want *= 1.7; if (S.t % 4 === 0) g.burst(S.x + U.rnd(-18, 18), RAFT_Y + 26, { n: 1, color: '#ffffff', speed: 1, life: 20, dir: Math.PI / 2, spread: 0.6, gravity: 0 }); if (!S.wasCur) { g.sfx('whoosh'); S.wasCur = true; } }
    else S.wasCur = false;
    S.speedK += (1 - S.speedK) * 0.02;
    S.v += (want * S.speedK - S.v) * 0.08;
    S.dist += S.v;
    if (!S.over && !g.demo) { const m = Math.floor(S.dist / 10); if (m > S.meters) { g.score += m - S.meters; S.meters = m; } }
    if (S.inCurrent && S.t % 6 === 0 && !g.demo && !S.over) g.score += 1;
    // היגוי
    S.vx += steer * 0.75; S.vx *= 0.86; S.vx = U.clamp(S.vx, -7.5, 7.5);
    S.x += S.vx;
    S.tilt += (S.vx * 0.05 - S.tilt) * 0.2;
    // גדות: קפיצה חזרה פנימה והאטה
    const sr = S.dist, c = center(sr), hw = half(sr);
    if (S.x < c - hw + RAFT_R + 4) { S.x = c - hw + RAFT_R + 4; if (S.vx < -1.5) { g.sfx('bounce'); S.speedK = Math.min(S.speedK, 0.7); } S.vx = Math.abs(S.vx) * 0.5 + 0.6; }
    if (S.x > c + hw - RAFT_R - 4) { S.x = c + hw - RAFT_R - 4; if (S.vx > 1.5) { g.sfx('bounce'); S.speedK = Math.min(S.speedK, 0.7); } S.vx = -Math.abs(S.vx) * 0.5 - 0.6; }
    // מכשולים
    for (const o of S.obs) {
      if (o.kind === 'log') { o.x += o.drift * 0.4; const cc = center(o.s), hh = half(o.s); if (o.x < cc - hh + 20 || o.x > cc + hh - 20) o.drift = -o.drift; o.ang += o.drift * 0.002; }
      const oy = yAt(S, o.s);
      if (oy < RAFT_Y - 80 || oy > RAFT_Y + 80 || S.over) continue;
      const hit = o.kind === 'rock' ? Math.hypot(S.x - o.x, RAFT_Y - oy) < o.r + RAFT_R - 3 : segDist(S.x, RAFT_Y, o, oy) < o.r + RAFT_R - 4;
      if (hit && !g.demo) hurt(g, o.kind);
    }
    for (const it of S.items) {
      if (it.got) continue;
      it.spin += 0.08;
      const iy = yAt(S, it.s);
      if (Math.abs(iy - RAFT_Y) < 30 && Math.abs(it.x - S.x) < RAFT_R + 14 && !S.over) { if (g.demo) it.got = true; else collect(g, it); }
    }
    // יצירה וניקוי
    const gapBase = Math.max(110, 190 - S.dist / 250) * (DIFF[g.diff] || DIFF[1]).gap;
    while (S.nextRow < S.dist + H + 100) { spawnRow(g, S.nextRow); S.nextRow += gapBase * U.rnd(0.85, 1.25); }
    while (S.nextDecor < S.dist + H + 200) { spawnDecor(S, S.nextDecor); S.nextDecor += U.rnd(45, 80); }
    const gone = S.dist - (H - RAFT_Y) - 120;
    compact(S.obs, o => o.s > gone);
    compact(S.items, it => !it.got && it.s > gone);
    compact(S.currents, c2 => c2.s + c2.len > gone);
    compact(S.decor, d => d.s > gone - 100);
    if (S.inv > 0) S.inv--;
    S.wobble *= 0.94;
    for (const r of S.ripples) { r.a -= 0.012; r.rad += 0.5; }
    if (S.t % 9 === 0) S.ripples.push({ x: S.x + U.rnd(-14, 14), s: S.dist - 26, rad: 6, a: 0.5 });
    compact(S.ripples, r => r.a > 0);
  }

  // ---------- בוט: בוחר נתיב בטוח לפי מה שמחכה קדימה ----------
  function botPlay(g) {
    const S = g.s;
    if (S.botT > 0) { S.botT--; return; }
    S.botT = 3;
    const look = 300, cand = [];
    const c = center(S.dist), hw = half(S.dist);
    for (let k = 0; k <= 16; k++) cand.push(c - hw + RAFT_R + 10 + (hw * 2 - RAFT_R * 2 - 20) * k / 16);
    let best = S.x, bestC = 1e9;
    for (const x of cand) {
      let cost = Math.abs(x - S.x) * 0.02;
      for (const o of S.obs) {
        const ahead = o.s - S.dist;
        if (ahead < -30 || ahead > look) continue;
        const ox = o.kind === 'log' ? o.x : o.x, reach = o.kind === 'log' ? o.len * 0.55 + 34 : o.r + RAFT_R + 18;
        const dx = Math.abs(x - ox);
        if (dx < reach) cost += (reach - dx) * (look - ahead) * 0.05;
      }
      for (const it of S.items) { const ahead = it.s - S.dist; if (ahead > 0 && ahead < 220 && Math.abs(it.x - x) < 22) cost -= it.kind === 'ring' ? 40 : 8; }
      for (let a = 0; a <= look; a += 60) { const cc = center(S.dist + a), hh = half(S.dist + a); if (x < cc - hh + 30 || x > cc + hh - 30) cost += 20; }
      if (cost < bestC) { bestC = cost; best = x; }
    }
    S.aim = best;
  }
  function steerFrom(g) {
    const S = g.s;
    let st = g.axis().x;
    if (st) S.aim = null;
    else if (S.aim != null) { const d = S.aim - S.x - S.vx * 4; st = U.clamp(d / 40, -1, 1); }
    let pad = 0;
    if (g.key('ArrowUp') || g.key('KeyW')) pad = 1;
    if (g.key('ArrowDown') || g.key('KeyS')) pad = -1;
    return [st, pad];
  }

  // ---------- ציור ----------
  function drawRiver(ctx, S, t) {
    // מים
    const wg = ctx.createLinearGradient(0, 0, 0, H);
    wg.addColorStop(0, '#2a8ad0'); wg.addColorStop(1, '#1e6aa8');
    ctx.fillStyle = wg; ctx.fillRect(0, 0, W, H);
    // פסי זרימה
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let k = 0; k < 26; k++) {
      const ss = Math.floor(S.dist / 60) * 60 + k * 60 - 300, y = yAt(S, ss + ((k * 37) % 50));
      const xr = center(ss) + Math.sin(k * 2.7) * half(ss) * 0.7;
      ctx.beginPath(); ctx.moveTo(xr, y); ctx.lineTo(xr + Math.sin(t + k) * 3, y + 18); ctx.stroke();
    }
    // זרמים מהירים
    for (const c of S.currents) {
      const y1 = yAt(S, c.s), y0 = yAt(S, c.s + c.len);
      if (y1 < -20 || y0 > H + 20) continue;
      ctx.save();
      const cg = ctx.createLinearGradient(c.x - c.w / 2, 0, c.x + c.w / 2, 0);
      cg.addColorStop(0, 'rgba(160,240,255,0)'); cg.addColorStop(0.5, 'rgba(160,240,255,.32)'); cg.addColorStop(1, 'rgba(160,240,255,0)');
      ctx.fillStyle = cg; U.rr(ctx, c.x - c.w / 2, y0, c.w, y1 - y0, 30); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 4;
      const off = (S.dist * 1.2) % 50;
      for (let y = y0 + 20 + off; y < y1 - 10; y += 50) { ctx.beginPath(); ctx.moveTo(c.x - 14, y + 8); ctx.lineTo(c.x, y - 4); ctx.lineTo(c.x + 14, y + 8); ctx.stroke(); }
      ctx.restore();
    }
    // גדות
    const pts = [];
    for (let y = -20; y <= H + 20; y += 12) { const s = sAt(S, y); pts.push([y, center(s), half(s)]); }
    for (const side of [-1, 1]) {
      // חול
      ctx.fillStyle = '#e8d08a'; ctx.beginPath();
      ctx.moveTo(side < 0 ? -10 : W + 10, -20);
      for (const [y, c, hw] of pts) ctx.lineTo(c + side * (hw - 6), y);
      ctx.lineTo(side < 0 ? -10 : W + 10, H + 20); ctx.closePath(); ctx.fill();
      // דשא
      const gg = ctx.createLinearGradient(0, 0, W, 0);
      gg.addColorStop(0, '#5cbf5a'); gg.addColorStop(1, '#4aae4f');
      ctx.fillStyle = gg; ctx.beginPath();
      ctx.moveTo(side < 0 ? -10 : W + 10, -20);
      for (const [y, c, hw] of pts) ctx.lineTo(c + side * (hw + 12 + Math.sin(y * 0.05 + S.dist * 0.05) * 2), y);
      ctx.lineTo(side < 0 ? -10 : W + 10, H + 20); ctx.closePath(); ctx.fill();
    }
    // קצף על קו המים
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 3;
    for (const side of [-1, 1]) { ctx.beginPath(); pts.forEach(([y, c, hw], i) => { const x = c + side * (hw - 8); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); }
  }
  function drawDecor(ctx, S, t) {
    for (const d of S.decor) {
      const y = yAt(S, d.s);
      if (y < -60 || y > H + 60) continue;
      const x = center(d.s) + d.side * (half(d.s) + 18 + d.off);
      if (d.kind === 'tree') {
        ctx.fillStyle = 'rgba(0,40,0,.22)'; U.circle(ctx, x + 6, y + 8, 26 * d.size); ctx.fill();
        ctx.fillStyle = d.col; U.circle(ctx, x, y, 26 * d.size); ctx.fill();
        ctx.fillStyle = U.shade(d.col, 0.2); U.circle(ctx, x - 7 * d.size, y - 7 * d.size, 15 * d.size); ctx.fill();
        ctx.fillStyle = '#ff6a6a'; for (let k = 0; k < 3; k++) { U.circle(ctx, x + Math.cos(k * 2.1 + d.off) * 14 * d.size, y + Math.sin(k * 2.1 + d.off) * 14 * d.size, 3); ctx.fill(); }
      } else if (d.kind === 'bush') {
        ctx.fillStyle = U.shade(d.col, -0.1);
        for (let k = 0; k < 3; k++) { U.circle(ctx, x + (k - 1) * 11 * d.size, y + (k % 2) * 4, 11 * d.size); ctx.fill(); }
      } else if (d.kind === 'flower') {
        for (let k = 0; k < 4; k++) { ctx.fillStyle = ['#ffffff', '#ffd84d', '#ff8fc8', '#c59bff'][k]; U.circle(ctx, x + Math.cos(k * 1.6 + d.off) * 12, y + Math.sin(k * 1.6 + d.off) * 10, 4); ctx.fill(); }
      } else {
        ctx.strokeStyle = '#2a7a3a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x + k * 6, y + 10); ctx.lineTo(x + k * 9 + Math.sin(t * 2 + k) * 2, y - 16); ctx.stroke(); }
        ctx.fillStyle = '#8a5a2a'; ctx.beginPath(); ctx.ellipse(x, y - 14, 3, 7, 0, 0, TAU); ctx.fill();
      }
    }
  }
  function drawRock(ctx, x, y, r, seed, t) {
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y + 4, r + 6 + Math.sin(t * 4 + seed) * 1.5, (r + 6) * 0.85, 0, 0, TAU); ctx.stroke();
    const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 2, x, y, r * 1.1);
    gr.addColorStop(0, '#d8dce4'); gr.addColorStop(0.6, '#8a92a0'); gr.addColorStop(1, '#5a6270');
    ctx.fillStyle = gr; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = k * TAU / 10, rr = r * (0.85 + 0.15 * Math.sin(k * 2.3 + seed)); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.9); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(90,170,90,.55)'; ctx.beginPath(); ctx.ellipse(x - r * 0.2, y - r * 0.45, r * 0.35, r * 0.15, -0.3, 0, TAU); ctx.fill();
  }
  function drawLog(ctx, x, y, o) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.ang);
    const L = o.len, r = o.r;
    ctx.fillStyle = 'rgba(255,255,255,.35)'; U.rr(ctx, -L / 2 - 6, -r - 5, L + 12, r * 2 + 10, r + 5); ctx.fill();
    const gr = ctx.createLinearGradient(0, -r, 0, r);
    gr.addColorStop(0, '#c88a4a'); gr.addColorStop(0.5, '#a0662e'); gr.addColorStop(1, '#6a3e1a');
    ctx.fillStyle = gr; U.rr(ctx, -L / 2, -r, L, r * 2, r); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,10,.45)'; ctx.lineWidth = 1.5;
    for (let k = -L / 2 + 16; k < L / 2 - 10; k += 22) { ctx.beginPath(); ctx.moveTo(k, -r * 0.5); ctx.lineTo(k + 10, -r * 0.5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(k + 6, r * 0.3); ctx.lineTo(k + 14, r * 0.3); ctx.stroke(); }
    ctx.fillStyle = '#e8c08a'; ctx.beginPath(); ctx.ellipse(L / 2 - 2, 0, 5, r - 1, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#a0662e'; ctx.beginPath(); ctx.ellipse(L / 2 - 2, 0, 2.5, r * 0.5, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#4cba5a'; ctx.beginPath(); ctx.ellipse(-L * 0.15, -r - 2, 7, 3.5, 0.3, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawCoin(ctx, x, y, spin) {
    const w = Math.abs(Math.cos(spin)) * 11 + 2;
    ctx.fillStyle = '#b07a10'; ctx.beginPath(); ctx.ellipse(x, y + 1.5, w, 12, 0, 0, TAU); ctx.fill();
    const gr = ctx.createLinearGradient(x - w, y - 12, x + w, y + 12);
    gr.addColorStop(0, '#fff3b0'); gr.addColorStop(0.5, '#ffd84d'); gr.addColorStop(1, '#e0a020');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y, w, 12, 0, 0, TAU); ctx.fill();
    if (w > 7) { ctx.fillStyle = '#c08a10'; ctx.fillRect(x - 1.5, y - 6, 3, 12); }
  }
  function drawRing(ctx, x, y, spin) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(spin * 0.3);
    ctx.lineWidth = 9;
    for (let k = 0; k < 8; k++) { ctx.strokeStyle = k % 2 ? '#ffffff' : '#ff4a5a'; ctx.beginPath(); ctx.arc(0, 0, 15, k * TAU / 8, (k + 1) * TAU / 8 + 0.02); ctx.stroke(); }
    ctx.restore();
  }
  function drawRaft(ctx, x, y, tilt, t, o) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt + Math.sin(t * 3) * 0.03 + (o.wob || 0) * Math.sin(t * 30) * 0.2);
    if (o.blink && Math.floor(t * 10) % 2) ctx.globalAlpha = 0.45;
    ctx.fillStyle = 'rgba(0,40,80,.3)'; ctx.beginPath(); ctx.ellipse(4, 8, 30, 34, 0, 0, TAU); ctx.fill();
    // בולי הרפסודה
    for (let k = 0; k < 5; k++) {
      const lx = -24 + k * 12;
      const gr = ctx.createLinearGradient(lx - 6, 0, lx + 6, 0);
      gr.addColorStop(0, '#8a5a2a'); gr.addColorStop(0.5, '#c88a4a'); gr.addColorStop(1, '#7a4a1e');
      ctx.fillStyle = gr; U.rr(ctx, lx - 6, -30 + (k % 2) * 3, 12, 58 - (k % 2) * 3, 6); ctx.fill();
    }
    ctx.strokeStyle = '#e8d0a0'; ctx.lineWidth = 3;
    for (const yy of [-18, 16]) { ctx.beginPath(); ctx.moveTo(-30, yy); ctx.lineTo(30, yy); ctx.stroke(); }
    // דגל
    ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(18, 20); ctx.lineTo(18, -34); ctx.stroke();
    ctx.fillStyle = '#ff6f9f'; ctx.beginPath(); ctx.moveTo(18, -34); ctx.quadraticCurveTo(30, -30 + Math.sin(t * 8) * 3, 36, -27); ctx.lineTo(18, -22); ctx.fill();
    // קפי הקפיברה
    const bob = Math.sin(t * 4) * 1.5;
    ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.ellipse(-3, 6 + bob, 15, 17, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a8703e'; ctx.beginPath(); ctx.ellipse(-3, -12 + bob, 13, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6a4224'; U.circle(ctx, -13, -21 + bob, 4); ctx.fill(); U.circle(ctx, 7, -21 + bob, 4); ctx.fill();
    ctx.fillStyle = '#7a4a28'; ctx.beginPath(); ctx.ellipse(-3, -5 + bob, 8, 6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a1a10'; U.circle(ctx, -8, -14 + bob, 2); ctx.fill(); U.circle(ctx, 2, -14 + bob, 2); ctx.fill();
    ctx.fillStyle = '#3a2010'; ctx.beginPath(); ctx.ellipse(-3, -7 + bob, 3.5, 2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd84d'; U.circle(ctx, -3, -24 + bob, 3); ctx.fill();   // פרח על הראש
    ctx.fillStyle = '#ff8fc8'; for (let k = 0; k < 5; k++) { U.circle(ctx, -3 + Math.cos(k * 1.26) * 4, -24 + bob + Math.sin(k * 1.26) * 4, 2.4); ctx.fill(); }
    // משוט
    const pa = Math.sin(t * (o.paddle ? 9 : 5)) * 0.5;
    ctx.save(); ctx.translate(-3, 4 + bob); ctx.rotate(pa);
    ctx.strokeStyle = '#d8a868'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.stroke();
    ctx.fillStyle = '#e8b878'; ctx.beginPath(); ctx.ellipse(-30, 0, 8, 4.5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(30, 0, 8, 4.5, 0, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  GK.register('river-raft', {
    w: W, h: H, bg: '#1e6aa8', accent: '#ffd84d',
    diffs: true, diffDefault: 1,
    touch: [['ArrowLeft', '◀'], ['ArrowRight', '▶'], null, ['ArrowDown', '🐢'], ['ArrowUp', '⚡']],
    text: {
      he: { title: 'רפסודת הקפיברה', help: ['חצים שמאלה וימינה (או A ו-D) — לנווט את הרפסודה', 'חץ למעלה — לחתור מהר יותר · חץ למטה — להאט', 'התחמק מסלעים ומבולי עץ. הגדות רק מאטות אותך', 'רכב על הזרמים המהירים (החיצים) ואסוף מטבעות וגלגלי הצלה', 'אפשר גם להחזיק את העכבר — הרפסודה שטה אליו'], helpTouch: ['גרור את האצבע ימינה ושמאלה — הרפסודה שטה אליה', 'או השתמש בכפתורים: ⚡ לחתור מהר, 🐢 להאט', 'התחמק מסלעים ומבולי עץ. הגדות רק מאטות אותך', 'רכב על הזרמים המהירים ואסוף מטבעות וגלגלי הצלה'], ouch: 'אאוץ׳!', life: '+1 חיים', meters: 'מטרים', coins: 'מטבעות', res: '{m} מטרים · {c} מטבעות' },
      en: { title: 'Capybara Rapids', help: ['Left and Right arrows (or A and D) — steer the raft', 'Up — paddle faster · Down — slow down', 'Dodge rocks and logs. The banks only slow you down', 'Ride the fast currents (the arrows) and grab coins and life rings', 'You can also hold the mouse — the raft heads toward it'], helpTouch: ['Drag your finger left and right — the raft follows it', 'Or use the buttons: ⚡ paddle faster, 🐢 slow down', 'Dodge rocks and logs. The banks only slow you down', 'Ride the fast currents and grab coins and life rings'], ouch: 'Ouch!', life: '+1 life', meters: 'Meters', coins: 'Coins', res: '{m} meters · {c} coins' },
      ar: { title: 'منحدرات الكابيبارا', help: ['السهمان الأيسر والأيمن (أو A وD) — لتوجيه الطوف', 'السهم للأعلى — جدّف أسرع · السهم للأسفل — أبطئ', 'تفادَ الصخور وجذوع الأشجار. الضفاف تبطئك فقط', 'اركب التيارات السريعة (الأسهم) واجمع العملات وأطواق النجاة', 'يمكنك أيضاً الضغط بالفأرة — يتجه الطوف نحوها'], helpTouch: ['اسحب إصبعك يميناً ويساراً — يتبعه الطوف', 'أو استخدم الأزرار: ⚡ جدّف أسرع، 🐢 أبطئ', 'تفادَ الصخور وجذوع الأشجار. الضفاف تبطئك فقط', 'اركب التيارات السريعة واجمع العملات وأطواق النجاة'], ouch: 'آخ!', life: '+1 حياة', meters: 'أمتار', coins: 'عملات', res: '{m} متر · {c} عملة' },
      es: { title: 'Rápidos del Capibara', help: ['Flechas izquierda y derecha (o A y D): dirige la balsa', 'Arriba: rema más rápido · Abajo: frena', 'Esquiva rocas y troncos. Las orillas solo te frenan', 'Aprovecha las corrientes rápidas (las flechas) y recoge monedas y salvavidas', 'También puedes mantener pulsado el ratón: la balsa va hacia él'], helpTouch: ['Arrastra el dedo a izquierda y derecha: la balsa lo sigue', 'O usa los botones: ⚡ remar rápido, 🐢 frenar', 'Esquiva rocas y troncos. Las orillas solo te frenan', 'Aprovecha las corrientes rápidas y recoge monedas y salvavidas'], ouch: '¡Ay!', life: '+1 vida', meters: 'Metros', coins: 'Monedas', res: '{m} metros · {c} monedas' },
      fr: { title: 'Rapides du Capybara', help: ['Flèches gauche et droite (ou A et D) : dirige le radeau', 'Haut : pagaie plus vite · Bas : ralentis', 'Évite les rochers et les troncs. Les berges te ralentissent seulement', 'Prends les courants rapides (les flèches) et attrape pièces et bouées', 'Tu peux aussi maintenir la souris : le radeau va vers elle'], helpTouch: ['Glisse le doigt à gauche et à droite : le radeau le suit', 'Ou utilise les boutons : ⚡ pagayer vite, 🐢 ralentir', 'Évite les rochers et les troncs. Les berges te ralentissent seulement', 'Prends les courants rapides et attrape pièces et bouées'], ouch: 'Aïe !', life: '+1 vie', meters: 'Mètres', coins: 'Pièces', res: '{m} mètres · {c} pièces' },
      pt: { title: 'Corredeiras da Capivara', help: ['Setas esquerda e direita (ou A e D): guie a jangada', 'Cima: reme mais rápido · Baixo: desacelere', 'Desvie de pedras e troncos. As margens só te deixam mais lento', 'Pegue as correntezas rápidas (as setas) e junte moedas e boias', 'Você também pode segurar o mouse: a jangada vai até ele'], helpTouch: ['Arraste o dedo para os lados: a jangada segue', 'Ou use os botões: ⚡ remar rápido, 🐢 desacelerar', 'Desvie de pedras e troncos. As margens só te deixam mais lento', 'Pegue as correntezas rápidas e junte moedas e boias'], ouch: 'Ai!', life: '+1 vida', meters: 'Metros', coins: 'Moedas', res: '{m} metros · {c} moedas' },
      ru: { title: 'Пороги капибары', help: ['Стрелки влево и вправо (или A и D) — управляй плотом', 'Вверх — грести быстрее · Вниз — притормозить', 'Уворачивайся от камней и брёвен. Берега только замедляют', 'Катайся на быстрых течениях (стрелки) и собирай монеты и спасательные круги', 'Можно зажать мышь — плот поплывёт к ней'], helpTouch: ['Веди пальцем влево и вправо — плот плывёт за ним', 'Или жми кнопки: ⚡ грести быстрее, 🐢 притормозить', 'Уворачивайся от камней и брёвен. Берега только замедляют', 'Катайся на быстрых течениях и собирай монеты и круги'], ouch: 'Ой!', life: '+1 жизнь', meters: 'Метры', coins: 'Монеты', res: '{m} метров · {c} монет' },
      de: { title: 'Capybara-Stromschnellen', help: ['Pfeil links und rechts (oder A und D): Floß steuern', 'Hoch: schneller paddeln · Runter: bremsen', 'Weiche Felsen und Baumstämmen aus. Die Ufer bremsen dich nur', 'Nutze die schnellen Strömungen (die Pfeile) und sammle Münzen und Rettungsringe', 'Du kannst auch die Maus gedrückt halten: Das Floß fährt dorthin'], helpTouch: ['Zieh den Finger nach links und rechts: Das Floß folgt', 'Oder nutze die Tasten: ⚡ schneller paddeln, 🐢 bremsen', 'Weiche Felsen und Baumstämmen aus. Die Ufer bremsen dich nur', 'Nutze die schnellen Strömungen und sammle Münzen und Rettungsringe'], ouch: 'Autsch!', life: '+1 Leben', meters: 'Meter', coins: 'Münzen', res: '{m} Meter · {c} Münzen' },
    },

    init(g) {
      const S = g.s = {
        t: 0, dist: 0, meters: 0, v: 2, x: center(0), vx: 0, tilt: 0, lives: 3, inv: 0, wobble: 0, over: 0, coins: 0,
        speedK: 1, inCurrent: false, wasCur: false, aim: null, botT: 0, ptrDown: false, paddle: 0,
        obs: [], items: [], currents: [], decor: [], ripples: [], nextRow: 380, nextDecor: -300,
      };
      while (S.nextDecor < H + 200) { spawnDecor(S, S.nextDecor); S.nextDecor += U.rnd(45, 80); }
    },

    idle(g) {
      if (!g.demo) return;
      botPlay(g);
      const [st] = steerFrom(g);
      advance(g, st, 0);
    },

    step(g) {
      const S = g.s;
      if (S.over > 0) {
        S.t++; S.v *= 0.95; S.dist += S.v; S.wobble = 1;
        if (--S.over === 0) g.end({ score: g.score, text: g.t('res', { m: S.meters, c: S.coins }) });
        return;
      }
      const [st, pad] = steerFrom(g);
      S.paddle = pad;
      advance(g, st, pad);
      const b = g.getBest();
      g.hud([[g.t('score'), g.score], [g.t('best'), b === null ? '—' : Math.max(b, g.score)], [g.t('meters'), S.meters], [g.t('lives'), S.lives > 0 ? '♥'.repeat(S.lives) : '—', '#ff7b95']]);
    },

    bot: botPlay,

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'down') { S.ptrDown = true; S.aim = p.x; }
      else if (type === 'move' && p.down) S.aim = p.x;
      else if (type === 'up') { S.ptrDown = false; if (p.kind !== 'touch') S.aim = null; }
    },

    draw(g, ctx) {
      const S = g.s, t = S.t / 60;
      drawRiver(ctx, S, t);
      drawDecor(ctx, S, t);
      for (const r of S.ripples) { const y = yAt(S, r.s); ctx.strokeStyle = 'rgba(255,255,255,' + r.a + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(r.x, y, r.rad * 1.4, r.rad * 0.7, 0, 0, TAU); ctx.stroke(); }
      for (const it of S.items) { const y = yAt(S, it.s); if (y < -30 || y > H + 30) continue; if (it.kind === 'coin') drawCoin(ctx, it.x, y + Math.sin(it.spin) * 2, it.spin); else drawRing(ctx, it.x, y, it.spin); }
      for (const o of S.obs) {
        const y = yAt(S, o.s);
        if (y < -80 || y > H + 80) continue;
        if (o.kind === 'rock') drawRock(ctx, o.x, y, o.r, o.seed, t); else drawLog(ctx, o.x, y, o);
      }
      drawRaft(ctx, S.x, RAFT_Y, S.tilt + (S.over ? (90 - S.over) * 0.05 : 0), t, { blink: S.inv > 0 && !S.over, wob: S.wobble, paddle: S.paddle > 0 || S.inCurrent });
      if (S.inCurrent) g.text(ctx, '⚡', S.x + 34, RAFT_Y - 34, { size: 20, alpha: 0.8 });
      if (S.aim != null && S.ptrDown) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(S.aim, RAFT_Y + 40); ctx.lineTo(S.aim, RAFT_Y - 40); ctx.stroke(); ctx.setLineDash([]); }
    },

    cover(ctx, w, h, k) {
      const S = { dist: 900, t: 0, currents: [{ s: 1000, len: 380, x: center(1100) + 40, w: 80 }], decor: [], obs: [], items: [] };
      for (let s = 400; s < 1700; s += 55) { spawnDecor(S, s); S.decor.push({ s: s + 20, side: 1, off: 220 + (s % 90), kind: 'tree', size: 1.1, col: '#3aaa52' }); }
      ctx.fillStyle = '#4aae4f'; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.scale(w / W, h / (H - 62)); ctx.translate(W / 2 - center(1100), -30);
      drawRiver(ctx, S, 0);
      drawDecor(ctx, S, 0);
      const c1 = center(1150), c2 = center(1250);
      drawRock(ctx, c1 - 120, yAt(S, 1150), 26, 1, 0);
      drawRock(ctx, c2 + 130, yAt(S, 1260), 22, 4, 0);
      drawLog(ctx, center(1340) - 60, yAt(S, 1340), { len: 130, r: 12, ang: 0.25 });
      for (let i = 0; i < 4; i++) drawCoin(ctx, center(1040 + i * 36) + 40, yAt(S, 1040 + i * 36), i * 0.6);
      drawRing(ctx, center(1420) + 90, yAt(S, 1420), 0);
      ctx.save(); ctx.translate(center(900) + 30, RAFT_Y); ctx.scale(1.35, 1.35); drawRaft(ctx, 0, 0, -0.12, 0.4, { paddle: true }); ctx.restore();
      ctx.restore();
    },
  });
})();
