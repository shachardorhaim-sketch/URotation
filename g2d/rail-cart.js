// ============================================================
//  עגלת המכרה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  פיפ השומה נוסע בעגלה במנהרות של מכרה: שתי מסילות, עליונה (תלויה בשרשראות) ותחתונה.
//  קופצים מעל בורות, מתכופפים מתחת לקורות נמוכות, ובצמתים בוחרים מסילה (למעלה/למטה).
//  מסילה שחסומה במפולת — עדיף לא לבחור. אוספים יהלומים. 20 שלבים + מצב אינסופי.
// ============================================================
(function () {
  const W = 800, H = 600, TAU = Math.PI * 2;
  const RY = [292, 478];                      // גובה המסילות על המסך
  const CX = 220;                              // מיקום העגלה על המסך
  const GRAV = 0.55, JUMP = -11.2, RAMP = 190, ZONE = 230;
  const CART_H = 62, DUCK_H = 34, BEAM_GAP = 44;
  const NLV = 20;
  const GEM_COL = [['#7ff0ff', '#2aa8d8'], ['#ff9fd6', '#d8459a'], ['#b8ff8a', '#3fb04a'], ['#ffe27a', '#e0a020'], ['#c9a8ff', '#7a4ae0']];
  const compact = (arr, keep) => { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = t => t * t * (3 - 2 * t);

  // ---------- פרמטרים לכל שלב ----------
  function levelCfg(n) {
    const k = (n - 1) / (NLV - 1);
    return { k, v: 4.3 + k * 3.1, len: 5000 + n * 600, beams: n >= 2, closed: n >= 3, seed: 1000 + n * 7919 };
  }
  function endlessK(dist) { return clamp(dist / 40000, 0, 1); }

  // ---------- יצירת מסלול: קטעים בין צמתים ----------
  function genSection(S, x0, k, R, first) {
    const len = 820 + R() * 300 + k * 260;
    S.juncs.push({ x: x0 });
    let closed = -1;
    if (S.cfgClosed && !first && R() < 0.4) { closed = R() < 0.5 ? 0 : 1; S.piles.push({ lane: closed, x: x0 + RAMP + 70 }); }
    const a = x0 + RAMP + 250, b = x0 + len - 290, n0 = S.gems.length;
    for (let lane = 0; lane < 2; lane++) {
      if (lane === closed) continue;
      // מסילה אחת עשירה ביהלומים (וקשה יותר), השנייה רגועה
      const rich = (lane === 0) === (S.rr = !S.rr) ? 1 : 0;
      let p = a + R() * 60;
      while (p < b) {
        const roll = R();
        const gapW = 80 + R() * (40 + k * 70);
        if (roll < 0.36 + k * 0.1 + rich * 0.08 && p + gapW < b + 80) {   // בור, ומעליו קשת יהלומים
          S.gaps.push({ lane, x: p, w: gapW });
          if (R() < 0.6 + rich * 0.3) for (let i = 0; i < 3; i++) S.gems.push({ lane, x: p + gapW / 2 + (i - 1) * 34, hh: 96 + (i === 1 ? 18 : 0), c: Math.floor(R() * 5) });
          p += gapW + 230 + R() * 120 - k * 60;
        } else if (roll < 0.62 + k * 0.08 && S.cfgBeams) {   // קורה נמוכה
          S.beams.push({ lane, x: p });
          if (R() < 0.5 + rich * 0.3) S.gems.push({ lane, x: p + 18, hh: 16, c: Math.floor(R() * 5) });
          p += 36 + 230 + R() * 120 - k * 60;
        } else {   // שורת יהלומים על המסילה או באוויר
          const air = R() < 0.35;
          const n = 3 + Math.floor(R() * (3 + rich * 2));
          for (let i = 0; i < n; i++) S.gems.push({ lane, x: p + i * 34, hh: air ? 92 : 28, c: Math.floor(R() * 5) });
          p += n * 34 + 160 + R() * 80;
        }
      }
    }
    // הכי הרבה יהלומים שאפשר לאסוף בקטע (רק מסילה אחת בכל קטע)
    const cnt = [0, 0];
    for (let i = n0; i < S.gems.length; i++) cnt[S.gems[i].lane]++;
    S.maxGems += Math.max(cnt[0], cnt[1]);
    return x0 + len;
  }
  function genUpTo(S, upto) {
    while (S.genX < upto) {
      if (S.endless) { const k = endlessK(S.genX); S.cfgBeams = S.genX > 1500; S.cfgClosed = S.genX > 4000; S.genX = genSection(S, S.genX, k, S.R, false); }
      else {
        if (S.genX >= S.cfg.len) { S.station = S.genX + 200; S.genX = 1e12; break; }
        S.genX = genSection(S, S.genX, S.cfg.k, S.R, S.genX < 900);
      }
    }
  }

  function newState(g) {
    const endless = g.mode === 'endless';
    const cfg = levelCfg(endless ? 1 : g.level);
    const S = {
      t: 0, dist: 0, endless, cfg, v: endless ? 4.4 : cfg.v, R: GK.U.seeded(endless ? (Math.random() * 1e9) | 0 : cfg.seed),
      gaps: [], beams: [], piles: [], gems: [], juncs: [], maxGems: 0, genX: 650, station: null, rr: false,
      cfgBeams: cfg.beams, cfgClosed: cfg.closed,
      cart: { lane: 1, want: 1, h: 0, vy: 0, duck: false, sw: null, inv: 0, fall: false, wheel: 0, bonk: 0 },
      hearts: 3, got: 0, total: 0, over: 0, done: 0, ptrDuck: false, sparks: 0,
    };
    genUpTo(S, 2400);
    if (!endless) { genUpTo(S, cfg.len + 10); S.total = S.maxGems; }
    return S;
  }

  // מיקום y של מסילה בנקודה מסוימת (כולל רמפה בזמן מעבר)
  function cartRailY(S) {
    const c = S.cart;
    if (!c.sw) return RY[c.lane];
    const t = smooth(clamp(c.sw.p, 0, 1));
    return RY[c.sw.from] + (RY[c.sw.to] - RY[c.sw.from]) * t;
  }
  const overGap = (S, lane, wx) => S.gaps.some(gp => gp.lane === lane && wx > gp.x + 12 && wx < gp.x + gp.w - 12);
  function inZone(S) { const wx = S.dist + CX; return S.juncs.find(j => wx > j.x - ZONE && wx < j.x); }

  function hurt(g, why) {
    const S = g.s, c = S.cart;
    if (c.inv > 0 || S.done) return;
    S.hearts--; c.inv = 100; c.bonk = 30;
    g.sfx('hit'); g.shake(8); g.flash('#ff5a5a', 0.2);
    g.burst(CX, cartRailY(S) - 40, { n: 14, color: ['#ffd84d', '#ffffff', '#ff9f43'], speed: 3.5, life: 28 });
    g.float(CX, cartRailY(S) - 90, '💫', { size: 30 });
    if (S.hearts <= 0) { S.over = 1; g.sfx('lose'); }
  }

  // ---------- ציור ----------
  function hash(i, k) { let x = Math.imul(i ^ 0x7f4a7c15, 2654435761) ^ (k * 374761393); x = Math.imul(x ^ (x >>> 15), 2246822519); return ((x ^ (x >>> 13)) >>> 0) / 4294967296; }
  function drawCave(ctx, dist, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#1a1022'); gr.addColorStop(0.5, '#2a1a2e'); gr.addColorStop(1, '#3a2418');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // סלעים רחוקים
    for (let L = 0; L < 2; L++) {
      const k = L ? 0.45 : 0.2, sz = L ? 160 : 220, off = dist * k;
      const i0 = Math.floor(off / sz) - 1;
      for (let i = i0; i < i0 + W / sz + 3; i++) {
        ctx.fillStyle = L ? '#3a2638' : '#2c1c2e';
        const x = i * sz - off, hh = 40 + hash(i, L) * 90;
        ctx.beginPath(); ctx.moveTo(x - 20, 0); ctx.lineTo(x + sz * 0.3, hh); ctx.lineTo(x + sz * 0.7, hh * 0.6); ctx.lineTo(x + sz + 20, 0); ctx.fill();
        const bh = 60 + hash(i, L + 5) * 80;
        ctx.beginPath(); ctx.moveTo(x - 20, H); ctx.lineTo(x + sz * 0.4, H - bh); ctx.lineTo(x + sz * 0.8, H - bh * 0.7); ctx.lineTo(x + sz + 20, H); ctx.fill();
        if (L === 1 && hash(i, 9) < 0.45) {   // גבישים זוהרים בקיר
          const cx = x + sz * 0.5, cy = 120 + hash(i, 11) * 90, col = GEM_COL[Math.floor(hash(i, 12) * 5)];
          const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34); cg.addColorStop(0, col[0]); cg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.35 + 0.12 * Math.sin(t * 2 + i); ctx.fillStyle = cg; ctx.fillRect(cx - 34, cy - 34, 68, 68); ctx.globalAlpha = 1;
          ctx.fillStyle = col[1];
          for (let s = -1; s <= 1; s++) { ctx.beginPath(); ctx.moveTo(cx + s * 9 - 5, cy + 10); ctx.lineTo(cx + s * 9, cy - 14 + Math.abs(s) * 6); ctx.lineTo(cx + s * 9 + 5, cy + 10); ctx.fill(); }
        }
      }
    }
    // פנסים על עמודים (פרלקסה מלאה)
    const sp = 420, i0 = Math.floor(dist / sp) - 1;
    for (let i = i0; i < i0 + 4; i++) {
      const x = i * sp - dist + 120;
      const lg = ctx.createRadialGradient(x, 150, 4, x, 150, 120);
      lg.addColorStop(0, 'rgba(255,200,110,.35)'); lg.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = lg; ctx.fillRect(x - 120, 30, 240, 240);
      ctx.strokeStyle = '#5a3a24'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 136); ctx.stroke();
      ctx.fillStyle = '#3a2a1e'; GK.U.rr(ctx, x - 8, 136, 16, 24, 3); ctx.fill();
      ctx.fillStyle = '#ffd27a'; ctx.globalAlpha = 0.85 + 0.15 * Math.sin(t * 9 + i); ctx.fillRect(x - 5, 140, 10, 15); ctx.globalAlpha = 1;
    }
  }
  function drawTrack(ctx, S, lane, x0, x1) {
    const y = RY[lane], d = S.dist;
    const segs = [[x0, x1]];
    // חותכים את הבורות
    const gs = S.gaps.filter(gp => gp.lane === lane).sort((a, b) => a.x - b.x);
    let parts = [], cur = x0;
    for (const gp of gs) { const a = gp.x - d, b = gp.x + gp.w - d; if (b < x0 || a > x1) continue; if (a > cur) parts.push([cur, a]); cur = Math.max(cur, b); }
    if (cur < x1) parts.push([cur, x1]);
    if (!gs.length) parts = segs;
    for (const [a, b] of parts) {
      if (b - a < 1) continue;
      if (lane === 1) {   // אדמה וסלעים מתחת למסילה התחתונה
        ctx.fillStyle = '#4a3020'; ctx.fillRect(a, y + 14, b - a, H - y);
        ctx.fillStyle = '#5c3c28'; ctx.fillRect(a, y + 14, b - a, 8);
      } else {   // שרשראות שמחזיקות את המסילה העליונה
        const s0 = Math.ceil((a + d) / 120) * 120;
        ctx.strokeStyle = '#6b6f7a'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
        for (let wx = s0; wx < b + d; wx += 120) { ctx.beginPath(); ctx.moveTo(wx - d, 0); ctx.lineTo(wx - d, y + 8); ctx.stroke(); }
        ctx.setLineDash([]);
        ctx.fillStyle = '#5a3a24'; ctx.fillRect(a, y + 10, b - a, 8);
      }
      // אדנים
      const t0 = Math.ceil((a + d) / 28) * 28;
      ctx.fillStyle = '#7a4e2e';
      for (let wx = t0; wx < b + d; wx += 28) ctx.fillRect(wx - d - 6, y + 3, 12, 9);
      // פס הברזל
      const rg = ctx.createLinearGradient(0, y - 3, 0, y + 4);
      rg.addColorStop(0, '#e0e4ec'); rg.addColorStop(1, '#7c8394');
      ctx.fillStyle = rg; ctx.fillRect(a, y - 3, b - a, 6);
    }
    // שולי הבורות
    for (const gp of gs) {
      const a = gp.x - d, b = gp.x + gp.w - d;
      if (b < -20 || a > W + 20) continue;
      if (lane === 1) {
        const pg = ctx.createLinearGradient(0, y, 0, H);
        pg.addColorStop(0, '#120a10'); pg.addColorStop(1, '#000');
        ctx.fillStyle = pg; ctx.fillRect(a, y + 2, b - a, H - y);
      }
      ctx.fillStyle = '#c0392b';
      for (const ex of [a, b]) { ctx.fillRect(ex - 2, y - 14, 4, 16); ctx.beginPath(); ctx.arc(ex, y - 16, 4, 0, TAU); ctx.fill(); }
    }
  }
  function drawJunction(ctx, S, j, t) {
    const x = j.x - S.dist;
    if (x < -RAMP - 40 || x > W + ZONE + 40) return;
    for (const [fy, ty] of [[RY[0], RY[1]], [RY[1], RY[0]]]) {
      ctx.strokeStyle = '#9aa1b0'; ctx.lineWidth = 5;
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) { const k = i / 16; const px = x + k * RAMP, py = fy + (ty - fy) * smooth(k); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.stroke();
    }
    // שלט הצומת: חץ לפי הבחירה הנוכחית
    const c = S.cart, wx = S.dist + CX, near = wx > j.x - ZONE && wx < j.x;
    const sx = x - 60, sy = (RY[0] + RY[1]) / 2;
    ctx.fillStyle = '#5a3a24'; ctx.fillRect(sx - 3, sy, 6, 60);
    ctx.fillStyle = near ? '#ffd84d' : '#e8c070'; GK.U.rr(ctx, sx - 24, sy - 36, 48, 48, 10); ctx.fill();
    ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 3; ctx.stroke();
    const up = near ? c.want === 0 : null;
    ctx.fillStyle = '#3a2416';
    ctx.globalAlpha = up === false ? 0.3 : 1; ctx.beginPath(); ctx.moveTo(sx, sy - 31); ctx.lineTo(sx + 11, sy - 17); ctx.lineTo(sx - 11, sy - 17); ctx.fill();
    ctx.globalAlpha = up === true ? 0.3 : 1; ctx.beginPath(); ctx.moveTo(sx, sy + 7); ctx.lineTo(sx + 11, sy - 7); ctx.lineTo(sx - 11, sy - 7); ctx.fill();
    ctx.globalAlpha = 1;
    if (near) {   // המסילה שנבחרה זוהרת
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 10);
      ctx.fillStyle = '#ffd84d'; ctx.fillRect(x, RY[c.want] - 6, 140, 12);
      ctx.globalAlpha = 1;
    }
  }
  function drawBeam(ctx, S, b) {
    const x = b.x - S.dist, y = RY[b.lane] - BEAM_GAP;
    if (x < -60 || x > W + 60) return;
    ctx.fillStyle = '#6b4a2e'; ctx.fillRect(x + 4, y - 120, 8, 120); ctx.fillRect(x + 24, y - 120, 8, 120);
    ctx.fillStyle = '#8a5e38'; GK.U.rr(ctx, x - 14, y - 26, 64, 26, 4); ctx.fill();
    ctx.save(); GK.U.rr(ctx, x - 14, y - 26, 64, 26, 4); ctx.clip();
    ctx.fillStyle = '#ffd84d'; ctx.fillRect(x - 14, y - 10, 64, 10);
    ctx.fillStyle = '#222';
    for (let i = -1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x - 14 + i * 14, y); ctx.lineTo(x - 7 + i * 14, y - 10); ctx.lineTo(x + i * 14, y - 10); ctx.lineTo(x - 7 + i * 14, y); ctx.fill(); }
    ctx.restore();
  }
  function drawPile(ctx, S, p) {
    const x = p.x - S.dist, y = RY[p.lane];
    if (x < -120 || x > W + 300) return;
    const rocks = [[0, 0, 30], [32, -4, 26], [-30, 2, 22], [14, -34, 24], [-12, -28, 18], [44, -26, 16]];
    for (const [dx, dy, r] of rocks) {
      const rg = ctx.createRadialGradient(x + dx - r * 0.3, y + dy - 12 - r * 0.3, 2, x + dx, y + dy - 12, r);
      rg.addColorStop(0, '#9a8a80'); rg.addColorStop(1, '#4e4038');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x + dx, y + dy - 12, r, 0, TAU); ctx.fill();
    }
    // שלט "חסום" לפני הצומת
    const sx = x - 70, sy = y - 80;
    if (sx > -40 && sx < W + 40) {
      ctx.fillStyle = '#5a3a24'; ctx.fillRect(sx - 3, sy, 6, 62);
      ctx.fillStyle = '#e74c3c'; ctx.beginPath(); ctx.arc(sx, sy - 6, 20, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx - 8, sy - 14); ctx.lineTo(sx + 8, sy + 2); ctx.moveTo(sx + 8, sy - 14); ctx.lineTo(sx - 8, sy + 2); ctx.stroke();
    }
  }
  function drawGem(ctx, x, y, c, t) {
    const col = GEM_COL[c];
    ctx.save(); ctx.translate(x, y + Math.sin(t * 4 + x * 0.02) * 3);
    ctx.globalAlpha = 0.3; ctx.fillStyle = col[0]; ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = col[1];
    ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(-6, -11); ctx.lineTo(6, -11); ctx.lineTo(11, -4); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col[0];
    ctx.beginPath(); ctx.moveTo(-6, -11); ctx.lineTo(6, -11); ctx.lineTo(3, -4); ctx.lineTo(-3, -4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(3, -4); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(-4, -7, 1.8, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawCart(ctx, x, y, c, t) {
    ctx.save(); ctx.translate(x, y);
    if (c.tilt) ctx.rotate(c.tilt);
    const blink = c.inv > 0 && Math.floor(c.inv / 5) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.55;
    // אור מהקסדה
    if (!c.duck) {
      const lg = ctx.createLinearGradient(10, -50, 220, -40);
      lg.addColorStop(0, 'rgba(255,240,170,.35)'); lg.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(14, -56); ctx.lineTo(240, -110); ctx.lineTo(240, 10); ctx.closePath(); ctx.fill();
    }
    // השומה
    const hy = c.duck ? -26 : -48;
    ctx.fillStyle = '#7a5a4a'; ctx.beginPath(); ctx.ellipse(0, hy + 10, 16, 14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8f6c5a'; ctx.beginPath(); ctx.arc(4, hy, 14, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffb6a0'; ctx.beginPath(); ctx.ellipse(18, hy + 3, 7, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff6f8a'; ctx.beginPath(); ctx.arc(24, hy + 2, 3.4, 0, TAU); ctx.fill();
    if (c.bonk > 0) { ctx.strokeStyle = '#2a1810'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, hy - 4); ctx.lineTo(14, hy + 1); ctx.moveTo(14, hy - 4); ctx.lineTo(8, hy + 1); ctx.stroke(); }
    else { ctx.fillStyle = '#1a1010'; ctx.beginPath(); ctx.arc(11, hy - 2, 2.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(11.8, hy - 3, 0.9, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#4a2a20'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(16, hy + 7, 4, 0.2, Math.PI - 0.6); ctx.stroke();
    ctx.fillStyle = '#ffe6dc'; ctx.fillRect(14, hy + 8, 3, 3);
    // קסדה עם פנס
    ctx.fillStyle = '#ffc93c'; ctx.beginPath(); ctx.arc(2, hy - 6, 15, Math.PI, 0); ctx.fill(); ctx.fillRect(-15, hy - 7, 32, 4);
    ctx.fillStyle = '#e0a020'; ctx.fillRect(-2, hy - 20, 4, 14);
    ctx.fillStyle = '#fff7c0'; ctx.beginPath(); ctx.arc(12, hy - 12, 4.5, 0, TAU); ctx.fill();
    // ידיים על השפה
    ctx.fillStyle = '#ffb6a0';
    if (!c.duck) { ctx.beginPath(); ctx.ellipse(16, -27, 5, 4, 0, 0, TAU); ctx.ellipse(-12, -27, 5, 4, 0, 0, TAU); ctx.fill(); }
    // העגלה
    const cg = ctx.createLinearGradient(0, -30, 0, 0);
    cg.addColorStop(0, '#d9534f'); cg.addColorStop(1, '#8e2b28');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.moveTo(-34, -28); ctx.lineTo(34, -28); ctx.lineTo(28, -6); ctx.lineTo(-28, -6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5a1c1a'; ctx.fillRect(-36, -31, 72, 6);
    ctx.fillStyle = '#c8cdd6';
    for (const rx of [-24, -8, 8, 24]) { ctx.beginPath(); ctx.arc(rx, -18, 2, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#3a3f4a'; ctx.fillRect(-26, -8, 52, 4);
    for (const wx of [-18, 18]) {
      ctx.fillStyle = '#2a2e38'; ctx.beginPath(); ctx.arc(wx, -4, 8, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#9aa1b0'; ctx.lineWidth = 2;
      ctx.beginPath(); for (let s = 0; s < 3; s++) { const a = c.wheel + s * TAU / 3; ctx.moveTo(wx, -4); ctx.lineTo(wx + Math.cos(a) * 6, -4 + Math.sin(a) * 6); } ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- בוט: מסתכל קדימה במסילה שלו ----------
  function laneValue(S, lane, x0, x1) {
    let v = 0;
    for (const p of S.piles) if (p.lane === lane && p.x > x0 && p.x < x1) v -= 1000;
    for (const gm of S.gems) if (gm.lane === lane && gm.x > x0 && gm.x < x1) v += 1;
    for (const gp of S.gaps) if (gp.lane === lane && gp.x > x0 && gp.x < x1) v -= 0.4;
    for (const b of S.beams) if (b.lane === lane && b.x > x0 && b.x < x1) v -= 0.4;
    return v;
  }
  function botPlay(g) {
    const S = g.s, c = S.cart;
    g.keys.delete('ArrowDown');
    if (S.done || S.over) return;
    const wx = S.dist + CX, z = inZone(S);
    if (z) {
      if (z.botDone !== S.t && !z.botPicked) {
        const nj = S.juncs.find(j => j.x > z.x + 10);
        const end = nj ? nj.x : z.x + 1200;
        const best = laneValue(S, 0, z.x, end) > laneValue(S, 1, z.x, end) ? 0 : 1;
        z.botPicked = true;
        if (best !== c.want) press(g, best === 0 ? -1 : 1);
      }
      return;
    }
    if (c.sw) return;
    const lane = c.lane;
    for (const gp of S.gaps) {
      if (gp.lane !== lane) continue;
      const d = gp.x - wx;
      // קופצים כך שמרכז הקפיצה יהיה במרכז הבור
      const air = -2 * JUMP / GRAV * S.v;
      if (d > -10 && d < 60 && d + gp.w / 2 - air / 2 < 8 && c.h === 0) { press(g, -1); break; }
    }
    for (const b of S.beams) { if (b.lane !== lane) continue; const d = b.x - wx; if (d > -70 && d < 70) g.keys.add('ArrowDown'); }
    // יהלומים באוויר
    if (c.h === 0) for (const gm of S.gems) { if (gm.lane !== lane || gm.hh < 60) continue; const d = gm.x - wx; if (d > 40 && d < 60 && !overGap(S, lane, wx + 60) && !S.beams.some(b => b.lane === lane && Math.abs(b.x - gm.x) < 200)) { press(g, -1); break; } }
  }

  const TX = {
    he: { title: 'עגלת המכרה', help: ['חץ למעלה / רווח — קפיצה מעל בורות', 'חץ למטה — התכופפות מתחת לקורות הצהובות', 'ליד שלט צומת: למעלה / למטה בוחרים מסילה', 'מפולת סלעים חוסמת מסילה — בחר את השנייה!', 'אסוף יהלומים בדרך לתחנה · 3 לבבות'], helpTouch: ['הקש בחצי העליון — קפיצה · החזק בחצי התחתון — התכופפות', 'ליד שלט צומת: למעלה / למטה בוחרים מסילה', 'מפולת סלעים חוסמת מסילה — בחר את השנייה!', 'אסוף יהלומים בדרך לתחנה · 3 לבבות'], modeLevels: 'שלבים', modeEndless: 'אינסופי', gems: 'יהלומים', hearts: 'לבבות', endlessGo: 'כמה רחוק תגיע?', gemsText: 'אספת {n} מתוך {m} יהלומים', crashed: 'העגלה התרסקה יותר מדי פעמים', ride: 'נסעת {d} מטר ואספת {n} יהלומים', station: 'תחנה!', blocked: 'חסום!' },
    en: { title: 'Mine Cart Rush', help: ['Up arrow / Space — jump over gaps', 'Down arrow — duck under the yellow beams', 'At a junction sign: Up / Down picks the track', 'A rockslide blocks a track — take the other one!', 'Collect gems on the way to the station · 3 hearts'], helpTouch: ['Tap the top half to jump · hold the bottom half to duck', 'At a junction sign: Up / Down picks the track', 'A rockslide blocks a track — take the other one!', 'Collect gems on the way to the station · 3 hearts'], modeLevels: 'Levels', modeEndless: 'Endless', gems: 'Gems', hearts: 'Hearts', endlessGo: 'How far can you ride?', gemsText: 'You collected {n} of {m} gems', crashed: 'The cart crashed too many times', ride: 'You rode {d} m and collected {n} gems', station: 'Station!', blocked: 'Blocked!' },
    ar: { title: 'عربة المنجم', help: ['السهم للأعلى / المسافة — اقفز فوق الحفر', 'السهم للأسفل — انحنِ تحت العوارض الصفراء', 'عند لافتة التقاطع: أعلى / أسفل لاختيار السكة', 'انهيار صخري يسدّ سكة — اختر الأخرى!', 'اجمع الجواهر في الطريق إلى المحطة · 3 قلوب'], helpTouch: ['المس النصف العلوي للقفز · اضغط مطولاً على النصف السفلي للانحناء', 'عند لافتة التقاطع: أعلى / أسفل لاختيار السكة', 'انهيار صخري يسدّ سكة — اختر الأخرى!', 'اجمع الجواهر في الطريق إلى المحطة · 3 قلوب'], modeLevels: 'مراحل', modeEndless: 'بلا نهاية', gems: 'الجواهر', hearts: 'القلوب', endlessGo: 'إلى أي مدى ستصل؟', gemsText: 'جمعت {n} من {m} جوهرة', crashed: 'اصطدمت العربة مرات كثيرة', ride: 'قطعت {d} م وجمعت {n} جوهرة', station: 'المحطة!', blocked: 'مسدود!' },
    es: { title: 'Vagoneta Minera', help: ['Flecha arriba / Espacio: salta los huecos', 'Flecha abajo: agáchate bajo las vigas amarillas', 'En una señal de cruce: arriba / abajo elige la vía', 'Un derrumbe bloquea una vía: ¡toma la otra!', 'Recoge gemas camino a la estación · 3 corazones'], helpTouch: ['Toca la mitad de arriba para saltar · mantén la de abajo para agacharte', 'En una señal de cruce: arriba / abajo elige la vía', 'Un derrumbe bloquea una vía: ¡toma la otra!', 'Recoge gemas camino a la estación · 3 corazones'], modeLevels: 'Niveles', modeEndless: 'Infinito', gems: 'Gemas', hearts: 'Corazones', endlessGo: '¿Hasta dónde llegarás?', gemsText: 'Recogiste {n} de {m} gemas', crashed: 'La vagoneta chocó demasiadas veces', ride: 'Recorriste {d} m y recogiste {n} gemas', station: '¡Estación!', blocked: '¡Bloqueado!' },
    fr: { title: 'Wagonnet Express', help: ['Flèche haut / Espace : saute les trous', 'Flèche bas : baisse-toi sous les poutres jaunes', 'Au panneau d’aiguillage : haut / bas choisit la voie', 'Un éboulement bloque une voie : prends l’autre !', 'Ramasse des gemmes jusqu’à la gare · 3 cœurs'], helpTouch: ['Touche la moitié haute pour sauter · garde la moitié basse pour te baisser', 'Au panneau d’aiguillage : haut / bas choisit la voie', 'Un éboulement bloque une voie : prends l’autre !', 'Ramasse des gemmes jusqu’à la gare · 3 cœurs'], modeLevels: 'Niveaux', modeEndless: 'Infini', gems: 'Gemmes', hearts: 'Cœurs', endlessGo: 'Jusqu’où iras-tu ?', gemsText: 'Tu as ramassé {n} gemmes sur {m}', crashed: 'Le wagonnet a trop percuté', ride: 'Tu as roulé {d} m et ramassé {n} gemmes', station: 'Gare !', blocked: 'Bloqué !' },
    pt: { title: 'Vagonete da Mina', help: ['Seta para cima / Espaço: pule os buracos', 'Seta para baixo: abaixe sob as vigas amarelas', 'Na placa de cruzamento: cima / baixo escolhe o trilho', 'Um desabamento bloqueia um trilho: pegue o outro!', 'Pegue joias até a estação · 3 corações'], helpTouch: ['Toque na metade de cima para pular · segure a de baixo para abaixar', 'Na placa de cruzamento: cima / baixo escolhe o trilho', 'Um desabamento bloqueia um trilho: pegue o outro!', 'Pegue joias até a estação · 3 corações'], modeLevels: 'Fases', modeEndless: 'Infinito', gems: 'Joias', hearts: 'Corações', endlessGo: 'Até onde você vai?', gemsText: 'Você pegou {n} de {m} joias', crashed: 'O vagonete bateu vezes demais', ride: 'Você andou {d} m e pegou {n} joias', station: 'Estação!', blocked: 'Bloqueado!' },
    ru: { title: 'Вагонетка в шахте', help: ['Стрелка вверх / Пробел — прыжок через ямы', 'Стрелка вниз — пригнуться под жёлтыми балками', 'У знака развилки: вверх / вниз выбирают путь', 'Обвал перекрыл путь — выбирай другой!', 'Собирай кристаллы по пути до станции · 3 сердца'], helpTouch: ['Нажми на верхнюю половину — прыжок · держи нижнюю — пригнуться', 'У знака развилки: вверх / вниз выбирают путь', 'Обвал перекрыл путь — выбирай другой!', 'Собирай кристаллы по пути до станции · 3 сердца'], modeLevels: 'Уровни', modeEndless: 'Бесконечно', gems: 'Кристаллы', hearts: 'Сердца', endlessGo: 'Как далеко уедешь?', gemsText: 'Собрано {n} из {m} кристаллов', crashed: 'Вагонетка слишком часто врезалась', ride: 'Ты проехал {d} м и собрал {n} кристаллов', station: 'Станция!', blocked: 'Закрыто!' },
    de: { title: 'Lorenflitzer', help: ['Pfeil hoch / Leertaste — über Lücken springen', 'Pfeil runter — unter gelben Balken ducken', 'Am Weichenschild: hoch / runter wählt das Gleis', 'Ein Steinschlag sperrt ein Gleis — nimm das andere!', 'Sammle Edelsteine auf dem Weg zum Bahnhof · 3 Herzen'], helpTouch: ['Obere Hälfte tippen zum Springen · untere halten zum Ducken', 'Am Weichenschild: hoch / runter wählt das Gleis', 'Ein Steinschlag sperrt ein Gleis — nimm das andere!', 'Sammle Edelsteine auf dem Weg zum Bahnhof · 3 Herzen'], modeLevels: 'Level', modeEndless: 'Endlos', gems: 'Edelsteine', hearts: 'Herzen', endlessGo: 'Wie weit kommst du?', gemsText: 'Du hast {n} von {m} Edelsteinen', crashed: 'Die Lore ist zu oft gekracht', ride: 'Du bist {d} m gefahren und hast {n} Edelsteine', station: 'Bahnhof!', blocked: 'Gesperrt!' },
  };

  // תפריט: במצב אינסופי מסתירים את רשת השלבים (כמו בבועות)
  function menuFix(g) {
    if (g.mode !== 'endless' || g.state !== 'menu') return;
    const ov = g.root.querySelector('.g2d-ov');
    const grid = ov && ov.querySelector('.g2d-lv');
    if (!grid || grid.dataset.hid) return;
    grid.dataset.hid = '1'; grid.style.display = 'none';
    const lbl = grid.previousElementSibling;
    if (lbl && lbl.classList.contains('g2d-lbl')) lbl.style.display = 'none';
    const btn = ov.querySelector('[data-primary]');
    if (btn) btn.textContent = g.t('play');
    const b = g.getBest();
    if (b !== null && btn && btn.parentNode) { const p = g.el('p', '', g.t('best') + ': ' + b); btn.parentNode.after(p); }
  }

  function press(g, dir) {
    const S = g.s, c = S.cart;
    if (S.done || S.over) return;
    const z = inZone(S);
    if (z && !c.sw) {
      const w = dir < 0 ? 0 : 1;
      if (c.want !== w) { c.want = w; g.sfx('click', { p: 1.4 }); g.sfx('move', { p: w ? 0.8 : 1.2 }); }
      return;
    }
    if (dir < 0 && c.h === 0 && !c.sw && !c.fall) { c.vy = JUMP; c.h = 0.01; g.sfx('jump'); }
  }

  GK.register('rail-cart', {
    w: W, h: H, bg: '#1a1022', accent: '#ffc93c',
    modes: [{ id: 'levels', label: 'modeLevels' }, { id: 'endless', label: 'modeEndless' }],
    levels: NLV,
    touch: [['ArrowUp', '▲'], null, ['ArrowDown', '▼']],
    text: TX,
    setup(g) {
      const ov = g.root.querySelector('.g2d-ov');
      if (ov && window.MutationObserver) { g._menuObs = new MutationObserver(() => menuFix(g)); g._menuObs.observe(ov, { childList: true, subtree: true }); }
    },
    destroy(g) { if (g._menuObs) g._menuObs.disconnect(); },

    init(g) {
      g.s = newState(g);
      if (!g.demo) g.after(0.1, () => g.msg(g.s.endless ? g.t('endlessGo') : g.t('level') + ' ' + g.level, 1100, '#ffe08a'));
      setTimeout(() => menuFix(g), 0);
    },
    idle(g) {
      const S = g.s;
      if (!g.demo) return;
      S.t++; S.dist += 3; S.cart.wheel += 0.2;
      genUpTo(S, S.dist + W + 800);
    },
    onKey(g, e) {
      if (e.repeat) return;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') press(g, -1);
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') press(g, 1);
    },

    step(g) {
      const S = g.s, c = S.cart;
      S.t++;
      const moving = !S.done && !(S.over > 0);
      if (S.endless) S.v = Math.min(8.6, 4.4 + S.dist / 9000);
      if (moving) { S.dist += S.v; c.wheel += S.v * 0.08; }
      genUpTo(S, S.dist + W + 900);
      const wx = S.dist + CX;
      // מעבר בין מסילות בצומת
      for (const j of S.juncs) {
        if (!j.passed && wx >= j.x) {
          j.passed = true;
          if (c.want !== c.lane && c.h === 0 && !c.fall) { c.sw = { from: c.lane, to: c.want, p: 0 }; g.sfx('whoosh'); }
          else c.want = c.lane;
        }
      }
      if (c.sw) { c.sw.p += S.v / RAMP; if (c.sw.p >= 1) { c.lane = c.sw.to; c.want = c.lane; c.sw = null; g.sfx('place'); } }
      // התכופפות
      c.duck = !c.sw && (g.key('ArrowDown') || g.key('KeyS') || S.ptrDuck) && !inZone(S);
      // קפיצה ונפילה
      if (c.h !== 0 || c.vy !== 0) {
        c.vy += GRAV; c.h -= c.vy;
        if (c.h <= 0 && !c.fall) {
          if (overGap(S, c.lane, wx)) c.fall = true;
          else { c.h = 0; c.vy = 0; g.burst(CX, RY[c.lane], { n: 5, color: ['#ffd27a', '#fff'], speed: 2, life: 14, dir: -Math.PI / 2, spread: 2.6 }); g.sfx('bounce', { p: 0.7 }); }
        }
      } else if (!c.sw && overGap(S, c.lane, wx)) { c.fall = true; c.vy = 0.5; c.h = -0.01; }
      if (c.fall && c.h < -70) {   // נפל לבור: קפיץ מצחיק מחזיר אותו למעלה
        c.fall = false; c.vy = -13.5; hurt(g, 'gap'); g.sfx('bounce', { p: 1.5 });
      }
      if (c.fall && c.h <= 0 && !overGap(S, c.lane, wx) && c.h > -14 && c.vy > 0) { c.fall = false; c.h = 0; c.vy = 0; }
      // ניצוצות מהגלגלים
      if (moving && c.h === 0 && !c.sw && S.t % 4 === 0) g.burst(CX - 22, RY[c.lane], { n: 1, color: ['#ffd84d', '#ff9f43'], speed: 2.5, life: 12, dir: Math.PI + 0.4, spread: 0.6, gravity: 0.15, size: 3 });
      if (c.inv > 0) c.inv--;
      if (c.bonk > 0) c.bonk--;
      // קורות
      const top = cartRailY(S) - c.h - (c.duck ? DUCK_H : CART_H);
      for (const b of S.beams) {
        if (c.sw || b.lane !== c.lane) continue;
        if (wx + 26 > b.x && wx - 26 < b.x + 36 && top < RY[b.lane] - BEAM_GAP) { hurt(g, 'beam'); }
      }
      // מפולת: מקפיצה את העגלה למסילה השנייה
      for (const p of S.piles) {
        if (p.hitDone || c.sw || p.lane !== c.lane) continue;
        if (wx + 30 > p.x - 30 && wx < p.x + 40) {
          p.hitDone = true; hurt(g, 'pile'); g.float(CX, RY[c.lane] - 110, g.t('blocked'), { color: '#ff8a7a' });
          c.h = 0; c.vy = 0; c.fall = false; c.sw = { from: c.lane, to: 1 - c.lane, p: 0 };
          g.burst(CX + 30, RY[p.lane] - 20, { n: 14, color: ['#9a8a80', '#6a5a50'], speed: 3, life: 30, size: 6 });
        }
      }
      // יהלומים
      const cy = cartRailY(S) - c.h - (c.duck ? 20 : 34);
      for (const gm of S.gems) {
        if (gm.got) continue;
        const gx = gm.x, gy = RY[gm.lane] - gm.hh;
        const laneOk = c.sw ? true : gm.lane === c.lane;
        if (laneOk && Math.abs(gx - wx) < 28 && Math.abs(gy - cy) < 40) {
          gm.got = true; S.got++;
          g.sfx('coin', { p: 1 + (S.got % 6) * 0.06 });
          g.burst(gx - S.dist, gy, { n: 8, color: GEM_COL[gm.c], speed: 2.4, life: 20, gravity: 0 });
        }
      }
      // ניקוי
      const keep = x => x > S.dist - 400;
      compact(S.gaps, o => keep(o.x + o.w)); compact(S.beams, o => keep(o.x)); compact(S.piles, o => keep(o.x));
      compact(S.gems, o => !o.got && keep(o.x)); compact(S.juncs, o => keep(o.x + RAMP));
      // סוף
      const meters = Math.floor(S.dist / 40);
      if (S.endless) g.score = meters + S.got * 5;
      if (S.over) {
        if (++S.over > 70) {
          if (S.endless) g.end({ score: g.score, text: g.t('ride', { d: meters, n: S.got }) });
          else g.end({ result: 'lose', score: null, text: g.t('crashed') });
          return;
        }
      } else if (!S.endless && S.station && wx > S.station - 40 && !S.done) {
        S.done = 1; g.sfx('win'); g.float(CX, RY[c.lane] - 120, g.t('station'), { color: '#ffe08a', size: 30 });
        g.burst(CX, RY[c.lane] - 60, { n: 30, color: ['#ffd84d', '#ff9fd6', '#7ff0ff'], speed: 5, life: 40 });
      }
      if (S.done && ++S.done > 60) {
        const k = S.total ? Math.min(1, S.got / S.total) : 1;
        const stars = (k >= 0.85 ? 3 : k >= 0.55 ? 2 : 1);
        g.completeLevel(stars, { text: g.t('gemsText', { n: Math.min(S.got, S.total), m: S.total }) });
        return;
      }
      const hearts = '❤'.repeat(Math.max(0, S.hearts)) + '♡'.repeat(Math.max(0, 3 - S.hearts));
      if (S.endless) { const b = g.getBest(); g.hud([[g.t('score'), g.score], [g.t('gems'), S.got], [g.t('hearts'), hearts, '#ff6b81'], [g.t('best'), b === null ? '—' : Math.max(b, g.score)]]); }
      else g.hud([[g.t('level'), g.level], [g.t('gems'), Math.min(S.got, S.total) + '/' + S.total], [g.t('hearts'), hearts, '#ff6b81']]);
    },

    bot: botPlay,

    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      if (type === 'down') {
        if (p.y < H / 2) press(g, -1);
        else { press(g, 1); S.ptrDuck = true; S.duckId = p.id; }
      } else if (type === 'up' && p.id === S.duckId) S.ptrDuck = false;
    },
    onPause(g) { if (g.s) g.s.ptrDuck = false; },

    draw(g, ctx) {
      const S = g.s, c = S.cart, t = S.t / 60;
      drawCave(ctx, S.dist, t);
      drawTrack(ctx, S, 0, -10, W + 10);
      drawTrack(ctx, S, 1, -10, W + 10);
      for (const j of S.juncs) drawJunction(ctx, S, j, t);
      if (S.station) {   // תחנת הסיום
        const x = S.station - S.dist;
        if (x < W + 200) {
          for (const y of RY) {
            ctx.fillStyle = '#6b4a2e'; ctx.fillRect(x, y - 150, 14, 150); ctx.fillRect(x + 140, y - 150, 14, 150);
            ctx.fillStyle = '#8a5e38'; ctx.fillRect(x - 10, y - 160, 174, 22);
            ctx.fillStyle = '#ffd84d'; ctx.fillRect(x + 20, y - 154, 114, 10);
            for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#ff5a7a', '#4fd1ff', '#ffd84d'][i % 3]; ctx.beginPath(); ctx.moveTo(x + 10 + i * 26, y - 138); ctx.lineTo(x + 36 + i * 26, y - 138); ctx.lineTo(x + 23 + i * 26, y - 118); ctx.fill(); }
          }
        }
      }
      for (const b of S.beams) drawBeam(ctx, S, b);
      for (const p of S.piles) drawPile(ctx, S, p);
      for (const gm of S.gems) { const x = gm.x - S.dist; if (x > -20 && x < W + 20) drawGem(ctx, x, RY[gm.lane] - gm.hh, gm.c, t); }
      const y = cartRailY(S) - c.h;
      c.tilt = c.sw ? (RY[c.sw.to] - RY[c.sw.from]) / RAMP * 0.9 * Math.sin(clamp(c.sw.p, 0, 1) * Math.PI) : c.h > 0 ? -c.vy * 0.015 : 0;
      ctx.save();
      if (c.fall) { ctx.beginPath(); ctx.rect(0, 0, W, RY[c.lane] + 4); ctx.clip(); }
      drawCart(ctx, CX, y, c, t);
      ctx.restore();
      // חשכה בקצוות
      const vg = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 560);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / W, w / W); ctx.translate(0, -(H - h * W / w) * 0.6);
      drawCave(ctx, 300, 0.5);
      const S = { dist: 0, gaps: [{ lane: 1, x: 470, w: 110 }], cart: { want: 0 } };
      drawTrack(ctx, S, 0, -10, W + 10); drawTrack(ctx, S, 1, -10, W + 10);
      drawJunction(ctx, Object.assign(S, { cart: { want: 0, lane: 1 } }), { x: 40 }, 0);
      drawBeam(ctx, S, { lane: 0, x: 520 });
      for (let i = 0; i < 4; i++) drawGem(ctx, 470 + 30 + i * 22, RY[1] - 95 - Math.sin(i / 3 * Math.PI) * 16, i % 5, 0);
      for (let i = 0; i < 5; i++) drawGem(ctx, 300 + i * 34, RY[0] - 28, (i + 2) % 5, 0);
      drawPile(ctx, { dist: 0 }, { lane: 0, x: 760 });
      ctx.translate(330, RY[1] - 70); ctx.scale(1.6, 1.6);
      drawCart(ctx, 0, 0, { duck: false, inv: 0, wheel: 0.5, tilt: -0.12, bonk: 0 }, 0);
      ctx.restore();
      const vg = ctx.createRadialGradient(w / 2, h / 2, 220, w / 2, h / 2, 620);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    },
  });
})();
