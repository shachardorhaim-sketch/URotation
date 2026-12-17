// ============================================================
//  בלוני צחוק — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מנפחים בלון עם פרצוף מצחיק שנהיה מטופש יותר ככל שהוא גדל. לכל בלון יש גבול סודי:
//  קושרים אותו בזמן ומקבלים נקודות, או שהוא מתפוצץ והכול הולך. 10 בלונים לכל שחקן,
//  1 עד 4 שחקנים על אותו מכשיר (כל אחד בתורו).
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const PER = 10;                         // בלונים לכל שחקן
  const NOZ = { x: 455, y: 482 };         // פיית הבלון
  const PUMP = { x: 150, y: 330 };        // המשאבה
  const BTN_PUMP = { x: 40, y: 512, w: 250, h: 74 };
  const BTN_TIE = { x: 510, y: 512, w: 250, h: 74 };
  const PCOL = ['#ff5d8f', '#4cc9f0', '#ffd23f', '#7ae582'];
  const COLORS = ['#ff4f6d', '#ff8c42', '#4cc9f0', '#7b6cff', '#3ddc97', '#ff70c8', '#29b6f6', '#ffb703'];
  const KINDS = {
    normal: { lo: 5, hi: 26, mult: 1 },
    gold: { lo: 10, hi: 32, mult: 2 },
    stripe: { lo: 3, hi: 13, mult: 1.5 },
  };
  const PUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
  const TIE_KEYS = ['Enter', 'NumpadEnter', 'ArrowDown', 'KeyS', 'KeyB'];

  const value = (puffs, mult) => Math.round(puffs * (1 + puffs / 12) * mult);
  const radius = puffs => 30 + 7.2 * Math.pow(puffs, 0.86);
  const inBox = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

  function newBalloon(g, n) {
    const r = Math.random();
    const kind = n >= 2 && r < 0.13 ? 'gold' : n >= 1 && r < 0.32 ? 'stripe' : 'normal';
    const K = KINDS[kind];
    // גבול סודי: חלוקה משולשת כדי שבלונים "בינוניים" יהיו הכי נפוצים
    const limit = Math.round(K.lo + (K.hi - K.lo) * (Math.random() + Math.random()) / 2);
    return {
      kind, limit, puffs: 0, mult: K.mult,
      color: kind === 'gold' ? '#ffc933' : kind === 'stripe' ? '#9b5de5' : g.pick(COLORS),
      hint: limit * g.rnd(0.52, 0.78),        // מאיפה מתחיל הרעד
      acc: g.pick(['none', 'glasses', 'bow', 'mustache', 'brow', 'hat', 'none']),
      r: radius(0), rv: 0, squash: 0, blink: 0, wob: 0,
    };
  }

  function nPlayers(g) { return { '1p': 1, '2p': 2, '3p': 3, '4p': 4 }[g.mode] || 1; }
  function pname(g, i) { return nPlayers(g) === 1 ? '' : g.t('p' + (i + 1)); }

  function startTurn(g) {
    const S = g.s;
    S.b = newBalloon(g, S.turn);
    S.phase = 'intro'; S.pt = 0;
    S.scrap = null;
  }

  function puff(g) {
    const S = g.s, b = S.b;
    if (S.phase !== 'pump' || S.cool > 0) return;
    S.cool = 9; S.handle = 1;
    b.puffs++;
    b.rv += 3.2; b.squash = 1;
    const wob = wobbleOf(b);
    g.sfx('whoosh');
    g.tone({ f: 180 + b.puffs * 14, f2: 260 + b.puffs * 16, dur: 0.12, type: 'sine', vol: 0.12 });
    if (wob > 0.35 && Math.random() < 0.7) g.tone({ f: 900 + Math.random() * 500, f2: 1400, dur: 0.08, type: 'square', vol: 0.035, delay: 0.06 });
    g.burst(NOZ.x - 60, NOZ.y + 4, { n: 4, color: ['#ffffff', '#cfe8ff'], speed: 1.6, life: 20, size: 5, gravity: -0.02, dir: Math.PI, spread: 0.8 });
    if (b.puffs > b.limit) pop(g);
  }

  function wobbleOf(b) {
    if (b.puffs <= b.hint) return 0;
    return Math.min(1, (b.puffs - b.hint) / Math.max(1, b.limit - b.hint));
  }

  function pop(g) {
    const S = g.s, b = S.b;
    S.phase = 'pop'; S.pt = 0;
    const cy = NOZ.y - b.r * 1.18;
    g.burst(NOZ.x, cy, { n: 46, color: [b.color, g.shade(b.color, -0.3), g.shade(b.color, 0.35)], speed: 9, life: 55, size: 12, gravity: 0.25, shape: 'square' });
    g.burst(NOZ.x, cy, { n: 40, color: ['#ffd23f', '#ff5d8f', '#4cc9f0', '#7ae582', '#ffffff'], speed: 6, life: 70, size: 6, gravity: 0.12 });
    g.shake(16); g.flash('#ffffff', 0.5);
    g.sfx('boom');
    g.noise({ f: 5000, f2: 800, dur: 0.18, vol: 0.25, filter: 'highpass' });
    S.scrap = { color: b.color, t: 0 };
    S.popTxt = g.pick(['pop1', 'pop2', 'pop3']);
    S.last = { lost: value(b.puffs - 1, b.mult) };
  }

  function tie(g) {
    const S = g.s, b = S.b;
    if (S.phase !== 'pump' || b.puffs < 1) return;
    const v = value(b.puffs, b.mult);
    S.scores[S.cur] += v;
    if (nPlayers(g) === 1) g.score = S.scores[0];
    S.phase = 'bank'; S.pt = 0; S.flyY = 0; S.flyX = 0;
    S.last = { got: v };
    if (v > S.bestBalloon) S.bestBalloon = v;
    g.float(NOZ.x, NOZ.y - b.r * 2.3 - 20, '+' + v, { color: '#ffe066', size: 40, life: 80 });
    g.burst(NOZ.x, NOZ.y - 10, { n: 22, color: ['#ffe066', '#fff3b0', '#ffb703'], speed: 4, life: 40, size: 7 });
    g.sfx('coin'); g.sfx('score');
    if (b.limit - b.puffs <= 1) { g.after(0.25, () => g.msg(g.t('close'), 1300, '#ffe066')); g.sfx('power'); }
  }

  function nextTurn(g) {
    const S = g.s, n = nPlayers(g);
    S.turn++;
    S.cur = (S.cur + 1) % n;
    if (S.turn >= PER * n) return finish(g);
    startTurn(g);
  }

  function finish(g) {
    const S = g.s, n = nPlayers(g);
    S.phase = 'over';
    if (n === 1) return g.end({ score: S.scores[0], text: g.t('bestB', { n: S.bestBalloon }) });
    const top = Math.max(...S.scores), who = S.scores.map((v, i) => (v === top ? i : -1)).filter(i => i >= 0);
    const tally = S.scores.map((v, i) => g.t('p' + (i + 1)) + ': ' + v).join(' · ');
    if (who.length > 1) return g.end({ result: 'draw', score: top, noRecord: true, text: tally });
    g.end({ winner: g.t('p' + (who[0] + 1)), score: top, noRecord: true, text: tally });
  }

  // ---------- ציור ----------
  function drawRoom(c, w, h, t, k) {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#7fd1ff'); sky.addColorStop(0.7, '#c8f0ff'); sky.addColorStop(1, '#e8fbff');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    // עננים
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 260 + t * 8) % (w + 260)) - 130, y = h * (0.1 + (i % 2) * 0.12);
      for (const [dx, dy, r] of [[0, 0, 30], [32, -10, 36], [66, 0, 28], [34, 10, 30]]) { c.beginPath(); c.arc(x + dx * w / 800, y + dy * h / 600, r * w / 800, 0, 7); c.fill(); }
    }
    // גדר ודשא
    const gy = h * 0.8;
    c.fillStyle = '#f4d9a8';
    for (let x = -10; x < w; x += w / 20) { k.rr(c, x, gy - h * 0.13, w / 26, h * 0.14, 6); c.fill(); }
    c.fillStyle = '#e8c58a'; c.fillRect(0, gy - h * 0.1, w, h * 0.025); c.fillRect(0, gy - h * 0.05, w, h * 0.02);
    const grass = c.createLinearGradient(0, gy, 0, h);
    grass.addColorStop(0, '#7bd35a'); grass.addColorStop(1, '#4fa83a');
    c.fillStyle = grass; c.fillRect(0, gy, w, h - gy);
    // שרשרת דגלים
    c.strokeStyle = '#7a5a3a'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, h * 0.05); c.quadraticCurveTo(w / 2, h * 0.16, w, h * 0.05); c.stroke();
    for (let i = 1; i < 16; i++) {
      const u = i / 16, x = u * w, y = h * 0.05 + (1 - Math.pow(2 * u - 1, 2)) * h * 0.055;
      c.fillStyle = PCOL[i % 4];
      c.beginPath(); c.moveTo(x - 13 * w / 800, y); c.lineTo(x + 13 * w / 800, y); c.lineTo(x, y + 28 * h / 600); c.closePath(); c.fill();
    }
  }

  function drawPump(c, x, y, handle, s) {
    s = s || 1;
    c.save(); c.translate(x, y); c.scale(s, s);
    // בסיס
    c.fillStyle = '#5b5f73'; c.beginPath(); c.ellipse(0, 140, 70, 16, 0, 0, 7); c.fill();
    // גוף
    const body = c.createLinearGradient(-34, 0, 34, 0);
    body.addColorStop(0, '#d7263d'); body.addColorStop(0.45, '#ff6b6b'); body.addColorStop(1, '#a4161a');
    c.fillStyle = body;
    c.beginPath(); c.moveTo(-32, -10); c.lineTo(32, -10); c.lineTo(36, 136); c.lineTo(-36, 136); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-22, 0, 8, 120);
    c.fillStyle = '#ffd23f'; c.fillRect(-36, 40, 72, 10); c.fillRect(-36, 96, 72, 10);
    // מוט וידית
    const hy = -70 + handle * 54;
    c.fillStyle = '#c9ccd6'; c.fillRect(-6, hy, 12, -hy - 6);
    const hd = c.createLinearGradient(0, hy - 14, 0, hy + 10);
    hd.addColorStop(0, '#4a4e69'); hd.addColorStop(1, '#22223b');
    c.fillStyle = hd;
    c.beginPath(); c.moveTo(-60, hy - 12); c.quadraticCurveTo(0, hy - 22, 60, hy - 12); c.lineTo(60, hy + 6); c.quadraticCurveTo(0, hy - 2, -60, hy + 6); c.closePath(); c.fill();
    c.fillStyle = '#ff5d8f'; c.beginPath(); c.arc(-62, hy - 3, 11, 0, 7); c.arc(62, hy - 3, 11, 0, 7); c.fill();
    // פרצוף קטן על המשאבה
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-11, 66, 8, 0, 7); c.arc(11, 66, 8, 0, 7); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(-10, 67 + handle * 2, 3.5, 0, 7); c.arc(12, 67 + handle * 2, 3.5, 0, 7); c.fill();
    c.strokeStyle = '#222'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 80, 9, 0.2 + handle * 0.3, Math.PI - 0.2 - handle * 0.3); c.stroke();
    c.restore();
  }

  function drawHose(c, x1, y1, x2, y2) {
    c.strokeStyle = '#2b2d42'; c.lineWidth = 13; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x1, y1); c.bezierCurveTo(x1 + 80, y1 + 70, x2 - 120, y2 + 50, x2, y2); c.stroke();
    c.strokeStyle = '#4a4e69'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(x1, y1); c.bezierCurveTo(x1 + 80, y1 + 70, x2 - 120, y2 + 50, x2, y2); c.stroke();
  }

  // הבלון עם הפרצוף. sil = כמה "מטופש" (0..4), nerv = רעד/לחץ (0..1)
  function drawBalloon(c, k, x, y, r, o) {
    const col = o.color, sil = o.sil || 0, nerv = o.nerv || 0, t = o.t || 0;
    const ry = r * 1.13;
    const cy = y - ry;
    c.save();
    c.translate(x, cy);
    c.rotate(o.rot || 0);
    c.scale(1 + (o.sq || 0) * 0.06, 1 - (o.sq || 0) * 0.05);
    // צל
    // גוף
    const gr = c.createRadialGradient(-r * 0.35, -ry * 0.4, r * 0.08, 0, 0, r * 1.1);
    gr.addColorStop(0, k.shade(col, 0.55)); gr.addColorStop(0.5, col); gr.addColorStop(1, k.shade(col, -0.35));
    c.fillStyle = gr;
    c.beginPath();
    c.moveTo(0, ry);
    c.bezierCurveTo(r * 0.75, ry * 0.95, r * 1.02, ry * 0.3, r, -ry * 0.1);
    c.bezierCurveTo(r * 0.98, -ry * 0.75, r * 0.5, -ry, 0, -ry);
    c.bezierCurveTo(-r * 0.5, -ry, -r * 0.98, -ry * 0.75, -r, -ry * 0.1);
    c.bezierCurveTo(-r * 1.02, ry * 0.3, -r * 0.75, ry * 0.95, 0, ry);
    c.fill();
    if (o.kind === 'stripe') {
      c.save(); c.clip();
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = r * 0.16;
      for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * r * 0.45 - r, -ry); c.lineTo(i * r * 0.45 + r, ry); c.stroke(); }
      c.restore();
    }
    if (o.kind === 'gold') {
      c.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < 4; i++) {
        const a = t * 1.5 + i * 1.6, sx = Math.cos(a) * r * 0.62, sy = Math.sin(a * 1.3) * ry * 0.6, s = r * 0.05 * (1 + Math.sin(t * 6 + i));
        c.beginPath(); c.moveTo(sx, sy - s * 2); c.lineTo(sx + s * 0.5, sy); c.lineTo(sx, sy + s * 2); c.lineTo(sx - s * 0.5, sy); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(sx - s * 2, sy); c.lineTo(sx, sy + s * 0.5); c.lineTo(sx + s * 2, sy); c.lineTo(sx, sy - s * 0.5); c.closePath(); c.fill();
      }
    }
    // ברק
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.beginPath(); c.ellipse(-r * 0.48, -ry * 0.5, r * 0.12, ry * 0.22, 0.5, 0, 7); c.fill();
    c.beginPath(); c.arc(-r * 0.3, -ry * 0.78, r * 0.05, 0, 7); c.fill();
    // קשר
    c.fillStyle = k.shade(col, -0.3);
    c.beginPath(); c.moveTo(-8, ry + 10); c.lineTo(8, ry + 10); c.lineTo(3, ry - 2); c.lineTo(-3, ry - 2); c.closePath(); c.fill();
    drawFace(c, k, r, ry, sil, nerv, t, o);
    c.restore();
  }

  function drawFace(c, k, r, ry, sil, nerv, t, o) {
    const s = r / 100;
    const fy = -ry * 0.05;
    c.lineCap = 'round'; c.lineJoin = 'round';
    // לחיים
    if (sil >= 2) {
      c.fillStyle = 'rgba(255,120,150,.55)';
      c.beginPath(); c.ellipse(-48 * s, fy + 22 * s, 15 * s, 9 * s, 0, 0, 7); c.ellipse(48 * s, fy + 22 * s, 15 * s, 9 * s, 0, 0, 7); c.fill();
    }
    // עיניים
    const eyeR = (13 + sil * 3.5) * s, ex = 30 * s, ey = fy - 18 * s;
    const blink = o.blink;
    for (const sg of [-1, 1]) {
      const x0 = sg * ex + (sil >= 3 ? sg * 2 * s : 0);
      const er = eyeR * (sil >= 4 && sg > 0 ? 1.35 : 1);
      if (blink) { c.strokeStyle = '#222'; c.lineWidth = 4 * s; c.beginPath(); c.moveTo(x0 - er, ey); c.lineTo(x0 + er, ey); c.stroke(); continue; }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x0, ey, er, 0, 7); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2 * s; c.stroke();
      let px = 0, py = 0;
      if (sil >= 3) px = -sg * er * 0.38;                         // פוזל
      if (sil >= 4) { const a = t * 7 * sg; px = Math.cos(a) * er * 0.4; py = Math.sin(a) * er * 0.4; }
      if (nerv > 0.4) { px += (Math.random() - 0.5) * er * 0.2; }
      c.fillStyle = '#1b1b2f'; c.beginPath(); c.arc(x0 + px, ey + py, er * 0.45, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x0 + px - er * 0.15, ey + py - er * 0.17, er * 0.14, 0, 7); c.fill();
    }
    // גבות
    c.strokeStyle = '#2b2d42'; c.lineWidth = 5 * s;
    const bw = sil >= 3 ? Math.sin(t * 10) * 6 * s : 0;
    if (o.acc === 'brow') {
      c.beginPath(); c.moveTo(-ex - eyeR, ey - eyeR - 8 * s + bw); c.quadraticCurveTo(0, ey - eyeR - 2 * s, ex + eyeR, ey - eyeR - 8 * s - bw); c.lineWidth = 8 * s; c.stroke();
    } else {
      for (const sg of [-1, 1]) {
        const lift = nerv > 0.3 ? 8 * s : 0;
        c.beginPath(); c.moveTo(sg * ex - eyeR * 0.8, ey - eyeR - 6 * s - lift + (sg > 0 ? bw : -bw));
        c.lineTo(sg * ex + eyeR * 0.8, ey - eyeR - 10 * s - lift * (sg > 0 ? 1.5 : 0.5));
        c.stroke();
      }
    }
    // פה
    const my = fy + 30 * s;
    if (nerv > 0.55) {
      // פה גלי ולחוץ
      c.fillStyle = '#fff'; k.rr(c, -26 * s, my - 8 * s, 52 * s, 16 * s, 6 * s); c.fill();
      c.strokeStyle = '#2b2d42'; c.lineWidth = 3 * s; c.stroke();
      c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-26 * s + i * 6.5 * s, my + (i % 2 ? -3 : 3) * s); c.stroke();
    } else if (sil === 0) {
      c.strokeStyle = '#2b2d42'; c.lineWidth = 5 * s;
      c.beginPath(); c.arc(0, my - 8 * s, 18 * s, 0.25, Math.PI - 0.25); c.stroke();
    } else {
      const mw = (22 + sil * 7) * s, mh = (12 + sil * 6) * s;
      c.fillStyle = '#5a1020';
      c.beginPath(); c.moveTo(-mw, my - 4 * s); c.quadraticCurveTo(0, my - 2 * s, mw, my - 4 * s); c.quadraticCurveTo(mw * 0.8, my + mh * 1.6, 0, my + mh * 1.5); c.quadraticCurveTo(-mw * 0.8, my + mh * 1.6, -mw, my - 4 * s); c.fill();
      // שיניים
      c.fillStyle = '#fff';
      if (sil === 1 || sil >= 3) { c.fillRect(-mw * 0.6, my - 3 * s, mw * 0.55, mh * 0.45); c.fillRect(mw * 0.05, my - 3 * s, mw * 0.55, mh * 0.45); }
      else c.fillRect(-mw * 0.25, my - 3 * s, mw * 0.5, mh * 0.5);
      // לשון
      if (sil >= 2) {
        const wag = Math.sin(t * 8) * 6 * s;
        c.fillStyle = '#ff5c8a';
        c.beginPath(); c.ellipse(wag + 6 * s, my + mh * 1.5, 14 * s, (14 + sil * 4) * s, 0.2, 0, 7); c.fill();
        c.strokeStyle = '#d63c6a'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(wag + 6 * s, my + mh * 1.2); c.lineTo(wag + 6 * s, my + mh * 1.5 + 10 * s); c.stroke();
      }
    }
    // אביזרים
    if (o.acc === 'mustache' || sil >= 4) {
      const wig = Math.sin(t * 9) * 0.15;
      c.fillStyle = '#3d2b1f';
      for (const sg of [-1, 1]) {
        c.save(); c.translate(0, my - 13 * s); c.rotate(sg * wig); c.scale(sg, 1);
        c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(14 * s, -10 * s, 34 * s, -6 * s, 40 * s, 4 * s); c.bezierCurveTo(30 * s, -2 * s, 16 * s, 6 * s, 0, 4 * s); c.fill();
        c.restore();
      }
    }
    if (o.acc === 'glasses') {
      c.strokeStyle = '#222'; c.lineWidth = 4 * s;
      for (const sg of [-1, 1]) { c.beginPath(); c.arc(sg * ex, ey, eyeR + 5 * s, 0, 7); c.stroke(); }
      c.beginPath(); c.moveTo(-ex + eyeR + 5 * s, ey); c.lineTo(ex - eyeR - 5 * s, ey); c.stroke();
    }
    if (o.acc === 'bow') {
      c.fillStyle = '#ff2e63';
      c.save(); c.translate(r * 0.42, -ry * 0.72); c.rotate(0.4);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-24 * s, -14 * s); c.lineTo(-24 * s, 14 * s); c.closePath(); c.moveTo(0, 0); c.lineTo(24 * s, -14 * s); c.lineTo(24 * s, 14 * s); c.closePath(); c.fill();
      c.beginPath(); c.arc(0, 0, 7 * s, 0, 7); c.fill();
      c.restore();
    }
    if (o.acc === 'hat') {
      c.save(); c.translate(0, -ry * 0.96); c.rotate(-0.15);
      c.fillStyle = '#2b2d42'; c.beginPath(); c.ellipse(0, 0, 34 * s, 8 * s, 0, 0, 7); c.fill();
      k.rr(c, -20 * s, -34 * s, 40 * s, 34 * s, 5 * s); c.fill();
      c.fillStyle = '#ff5d8f'; c.fillRect(-20 * s, -10 * s, 40 * s, 6 * s);
      c.restore();
    }
    // טיפות זיעה
    if (nerv > 0.25) {
      c.fillStyle = 'rgba(120,200,255,.9)';
      const n = nerv > 0.7 ? 3 : nerv > 0.45 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const sx = (i % 2 ? -1 : 1) * (r * 0.62 + i * 4), sy = -ry * 0.35 + ((t * 40 + i * 30) % 50) * s;
        c.beginPath(); c.moveTo(sx, sy - 12 * s); c.quadraticCurveTo(sx + 8 * s, sy + 4 * s, sx, sy + 6 * s); c.quadraticCurveTo(sx - 8 * s, sy + 4 * s, sx, sy - 12 * s); c.fill();
      }
    }
  }

  function drawButton(c, k, b, label, col, on, dis) {
    c.save();
    c.globalAlpha = dis ? 0.45 : 1;
    const y = b.y + (on ? 4 : 0);
    c.fillStyle = k.shade(col, -0.35); k.rr(c, b.x, b.y + 6, b.w, b.h, 20); c.fill();
    const gr = c.createLinearGradient(0, y, 0, y + b.h);
    gr.addColorStop(0, k.shade(col, 0.25)); gr.addColorStop(1, col);
    c.fillStyle = gr; k.rr(c, b.x, y, b.w, b.h, 20); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.stroke();
    k.text(c, label, b.x + b.w / 2, y + b.h / 2 + 2, { size: 30, color: '#fff', stroke: 'rgba(0,0,0,.35)', strokeW: 5, maxW: b.w - 20 });
    c.restore();
  }

  function sillyOf(p) { return p < 6 ? 0 : p < 12 ? 1 : p < 18 ? 2 : p < 24 ? 3 : 4; }

  const TEXT = {
    he: { title: 'בלוני צחוק', help: ['רווח או ↑ — לנפח (אפשר גם להחזיק)', 'Enter או ↓ — לקשור את הבלון ולקבל את הנקודות', 'ככל שהבלון גדול יותר, הוא שווה הרבה יותר — והפרצוף נהיה מטופש יותר', 'לכל בלון יש גבול סודי. כשהוא רועד ומזיע — הוא עומד להתפוצץ!', 'בלון זהב שווה כפול, בלון מפוספס מתפוצץ מהר. 10 בלונים לכל שחקן'], helpTouch: ['לחץ על "נפח" (או על המשאבה) — אפשר גם להחזיק', 'לחץ על "קשור!" כדי לקבל את הנקודות', 'לכל בלון יש גבול סודי. כשהוא רועד ומזיע — הוא עומד להתפוצץ!', 'בלון זהב שווה כפול, בלון מפוספס מתפוצץ מהר. 10 בלונים לכל שחקן'], threeP: '3 שחקנים', fourP: '4 שחקנים', p3: 'שחקן 3', p4: 'שחקן 4', pump: 'נפח 💨', tie: 'קשור! 🎀', balloon: 'בלון', yourTurn: 'הבלון של {name}', go1: 'בלון {n} מתוך {m}', gold: 'בלון זהב — שווה כפול!', stripe: 'בלון מפוספס — הוא רגיש!', worth: 'שווה {n}', pop1: 'פּוֹפּ!', pop2: 'בּוּם!', pop3: 'אוּפְּס!', lost: 'הלכו {n} נקודות', close: 'וואו, כמעט התפוצץ!', bestB: 'הבלון הכי שווה: {n}', total: 'סה״כ' },
    en: { title: 'Giggle Balloons', help: ['Space or ↑ — pump (you can hold it)', 'Enter or ↓ — tie the balloon and bank the points', 'Bigger balloons are worth much more — and the face gets sillier', 'Every balloon has a secret limit. When it shakes and sweats, it is about to pop!', 'Gold balloons are worth double, striped ones pop early. 10 balloons per player'], helpTouch: ['Press "Pump" (or the pump itself) — you can hold it', 'Press "Tie it!" to bank the points', 'Every balloon has a secret limit. When it shakes and sweats, it is about to pop!', 'Gold balloons are worth double, striped ones pop early. 10 balloons per player'], threeP: '3 players', fourP: '4 players', p3: 'Player 3', p4: 'Player 4', pump: 'Pump 💨', tie: 'Tie it! 🎀', balloon: 'Balloon', yourTurn: "{name}'s balloon", go1: 'Balloon {n} of {m}', gold: 'Gold balloon — worth double!', stripe: 'Striped balloon — it is touchy!', worth: 'Worth {n}', pop1: 'POP!', pop2: 'BOOM!', pop3: 'OOPS!', lost: '{n} points gone', close: 'Wow, that was close!', bestB: 'Best balloon: {n}', total: 'Total' },
    ar: { title: 'بالونات الضحك', help: ['المسافة أو ↑ — انفخ (يمكنك الضغط باستمرار)', 'Enter أو ↓ — اربط البالون واحصل على النقاط', 'كلما كبر البالون زادت قيمته — ويصبح وجهه أسخف', 'لكل بالون حدّ سري. عندما يرتجف ويتعرق فهو على وشك الانفجار!', 'البالون الذهبي بضعف القيمة، والمخطط ينفجر بسرعة. 10 بالونات لكل لاعب'], helpTouch: ['اضغط "انفخ" (أو على المنفاخ) — يمكنك الضغط باستمرار', 'اضغط "اربطه!" للحصول على النقاط', 'لكل بالون حدّ سري. عندما يرتجف ويتعرق فهو على وشك الانفجار!', 'البالون الذهبي بضعف القيمة، والمخطط ينفجر بسرعة. 10 بالونات لكل لاعب'], threeP: '3 لاعبين', fourP: '4 لاعبين', p3: 'اللاعب 3', p4: 'اللاعب 4', pump: 'انفخ 💨', tie: 'اربطه! 🎀', balloon: 'بالون', yourTurn: 'بالون {name}', go1: 'البالون {n} من {m}', gold: 'بالون ذهبي — بضعف القيمة!', stripe: 'بالون مخطط — إنه حساس!', worth: 'قيمته {n}', pop1: 'بوب!', pop2: 'بوم!', pop3: 'أوبس!', lost: 'ضاعت {n} نقطة', close: 'واو، كاد ينفجر!', bestB: 'أفضل بالون: {n}', total: 'المجموع' },
    es: { title: 'Globos de Risa', help: ['Espacio o ↑ — inflar (puedes mantenerlo)', 'Enter o ↓ — atar el globo y guardar los puntos', 'Cuanto más grande, más vale — y la cara se vuelve más tonta', 'Cada globo tiene un límite secreto. ¡Si tiembla y suda, está por explotar!', 'El dorado vale el doble, el de rayas explota pronto. 10 globos por jugador'], helpTouch: ['Pulsa "Inflar" (o la bomba) — puedes mantenerlo', 'Pulsa "¡Átalo!" para guardar los puntos', 'Cada globo tiene un límite secreto. ¡Si tiembla y suda, está por explotar!', 'El dorado vale el doble, el de rayas explota pronto. 10 globos por jugador'], threeP: '3 jugadores', fourP: '4 jugadores', p3: 'Jugador 3', p4: 'Jugador 4', pump: 'Inflar 💨', tie: '¡Átalo! 🎀', balloon: 'Globo', yourTurn: 'Globo de {name}', go1: 'Globo {n} de {m}', gold: '¡Globo dorado — vale el doble!', stripe: '¡Globo de rayas — es delicado!', worth: 'Vale {n}', pop1: '¡PUM!', pop2: '¡BUM!', pop3: '¡UPS!', lost: 'Se fueron {n} puntos', close: '¡Uf, casi explota!', bestB: 'Mejor globo: {n}', total: 'Total' },
    fr: { title: 'Ballons Rigolos', help: ['Espace ou ↑ — gonfler (tu peux maintenir)', 'Entrée ou ↓ — nouer le ballon et garder les points', 'Plus il est gros, plus il rapporte — et sa tête devient plus bête', 'Chaque ballon a une limite secrète. S’il tremble et transpire, il va éclater !', 'Le doré vaut double, le rayé éclate vite. 10 ballons par joueur'], helpTouch: ['Appuie sur « Gonfler » (ou sur la pompe) — tu peux maintenir', 'Appuie sur « Noue-le ! » pour garder les points', 'Chaque ballon a une limite secrète. S’il tremble et transpire, il va éclater !', 'Le doré vaut double, le rayé éclate vite. 10 ballons par joueur'], threeP: '3 joueurs', fourP: '4 joueurs', p3: 'Joueur 3', p4: 'Joueur 4', pump: 'Gonfler 💨', tie: 'Noue-le ! 🎀', balloon: 'Ballon', yourTurn: 'Ballon de {name}', go1: 'Ballon {n} sur {m}', gold: 'Ballon doré — vaut double !', stripe: 'Ballon rayé — il est fragile !', worth: 'Vaut {n}', pop1: 'POP !', pop2: 'BOUM !', pop3: 'OUPS !', lost: '{n} points perdus', close: 'Ouf, presque !', bestB: 'Meilleur ballon : {n}', total: 'Total' },
    pt: { title: 'Balões da Risada', help: ['Espaço ou ↑ — encher (pode segurar)', 'Enter ou ↓ — amarrar o balão e guardar os pontos', 'Quanto maior, mais vale — e a cara fica mais boba', 'Cada balão tem um limite secreto. Se tremer e suar, vai estourar!', 'O dourado vale o dobro, o listrado estoura cedo. 10 balões por jogador'], helpTouch: ['Toque em "Encher" (ou na bomba) — pode segurar', 'Toque em "Amarra!" para guardar os pontos', 'Cada balão tem um limite secreto. Se tremer e suar, vai estourar!', 'O dourado vale o dobro, o listrado estoura cedo. 10 balões por jogador'], threeP: '3 jogadores', fourP: '4 jogadores', p3: 'Jogador 3', p4: 'Jogador 4', pump: 'Encher 💨', tie: 'Amarra! 🎀', balloon: 'Balão', yourTurn: 'Balão de {name}', go1: 'Balão {n} de {m}', gold: 'Balão dourado — vale o dobro!', stripe: 'Balão listrado — é sensível!', worth: 'Vale {n}', pop1: 'POW!', pop2: 'BUM!', pop3: 'OPA!', lost: 'Foram-se {n} pontos', close: 'Ufa, quase estourou!', bestB: 'Melhor balão: {n}', total: 'Total' },
    ru: { title: 'Весёлые шарики', help: ['Пробел или ↑ — накачать (можно держать)', 'Enter или ↓ — завязать шарик и забрать очки', 'Чем больше шарик, тем дороже — и тем смешнее лицо', 'У каждого шарика тайный предел. Дрожит и потеет — скоро лопнет!', 'Золотой — двойные очки, полосатый лопается рано. 10 шариков на игрока'], helpTouch: ['Нажми «Качать» (или на насос) — можно держать', 'Нажми «Завязать!», чтобы забрать очки', 'У каждого шарика тайный предел. Дрожит и потеет — скоро лопнет!', 'Золотой — двойные очки, полосатый лопается рано. 10 шариков на игрока'], threeP: '3 игрока', fourP: '4 игрока', p3: 'Игрок 3', p4: 'Игрок 4', pump: 'Качать 💨', tie: 'Завязать! 🎀', balloon: 'Шарик', yourTurn: 'Шарик: {name}', go1: 'Шарик {n} из {m}', gold: 'Золотой шарик — очки ×2!', stripe: 'Полосатый шарик — он нежный!', worth: 'Стоит {n}', pop1: 'ПОП!', pop2: 'БУМ!', pop3: 'УПС!', lost: 'Пропало очков: {n}', close: 'Ух, чуть не лопнул!', bestB: 'Лучший шарик: {n}', total: 'Всего' },
    de: { title: 'Kicher-Ballons', help: ['Leertaste oder ↑ — pumpen (gedrückt halten geht auch)', 'Enter oder ↓ — Ballon zubinden und Punkte sichern', 'Je größer der Ballon, desto mehr Punkte — und desto alberner das Gesicht', 'Jeder Ballon hat ein geheimes Limit. Zittert und schwitzt er, platzt er gleich!', 'Gold zählt doppelt, gestreifte platzen früh. 10 Ballons pro Spieler'], helpTouch: ['Drück „Pumpen“ (oder die Pumpe) — gedrückt halten geht auch', 'Drück „Zubinden!“, um die Punkte zu sichern', 'Jeder Ballon hat ein geheimes Limit. Zittert und schwitzt er, platzt er gleich!', 'Gold zählt doppelt, gestreifte platzen früh. 10 Ballons pro Spieler'], threeP: '3 Spieler', fourP: '4 Spieler', p3: 'Spieler 3', p4: 'Spieler 4', pump: 'Pumpen 💨', tie: 'Zubinden! 🎀', balloon: 'Ballon', yourTurn: 'Ballon von {name}', go1: 'Ballon {n} von {m}', gold: 'Goldballon — zählt doppelt!', stripe: 'Streifenballon — der ist empfindlich!', worth: 'Wert {n}', pop1: 'PLOPP!', pop2: 'BUMM!', pop3: 'HOPPLA!', lost: '{n} Punkte weg', close: 'Puh, das war knapp!', bestB: 'Bester Ballon: {n}', total: 'Gesamt' },
  };

  GK.register('balloon-inflate', {
    w: W, h: H, bg: '#7fd1ff', accent: '#ff5d8f',
    modes: [{ id: '1p', label: 'onePlayer' }, { id: '2p', label: 'twoP' }, { id: '3p', label: 'threeP' }, { id: '4p', label: 'fourP' }],
    text: TEXT,

    init(g) {
      const n = nPlayers(g);
      const S = g.s = { scores: new Array(n).fill(0), cur: 0, turn: 0, phase: 'intro', pt: 0, b: null, cool: 0, handle: 0, holdT: 0, bestBalloon: 0, scrap: null, flyY: 0, flyX: 0, hover: null, pdown: null, last: null, t: 0 };
      startTurn(g);
      if (g.demo) { S.phase = 'pump'; S.b.puffs = 15; S.b.limit = 40; S.b.r = radius(15); S.b.acc = 'glasses'; }
    },

    idle(g) {
      const S = g.s;
      if (!S || !S.b) return;
      S.t += 1 / 60;
      const b = S.b;
      b.r += (radius(b.puffs) - b.r) * 0.2;
      if (g.frame % 1 === 0) { if (b.blink > 0) b.blink--; else if (Math.random() < 0.01) b.blink = 8; }
    },

    step(g) {
      const S = g.s, b = S.b, n = nPlayers(g);
      S.t += 1 / 60; S.pt++;
      if (S.cool > 0) S.cool--;
      S.handle += ((S.cool > 4 ? 1 : 0) - S.handle) * 0.35;
      // קפיץ של הגודל
      const target = radius(b.puffs);
      b.rv += (target - b.r) * 0.25; b.rv *= 0.72; b.r += b.rv;
      b.squash *= 0.85;
      if (b.blink > 0) b.blink--; else if (Math.random() < 0.008) b.blink = 7;
      b.wob = wobbleOf(b);
      if (S.phase === 'pump' && b.wob > 0.6 && S.pt % 50 === 0) g.tone({ f: 600 + b.wob * 500, f2: 500, dur: 0.15, type: 'triangle', vol: 0.05 });

      if (S.phase === 'intro') {
        if (S.pt === 1) {
          if (n > 1) g.msg(g.t('yourTurn', { name: pname(g, S.cur) }), 1100, PCOL[S.cur]);
          if (b.kind !== 'normal') g.after(n > 1 ? 1.1 : 0.1, () => g.msg(g.t(b.kind), 1300, b.kind === 'gold' ? '#ffd23f' : '#c9a7ff'));
        }
        if (S.pt > (n > 1 ? 50 : 20)) { S.phase = 'pump'; S.pt = 0; }
      } else if (S.phase === 'pump') {
        // קלט: לחיצה מנפחת, החזקה ממשיכה לנפח
        let pumpHit = PUMP_KEYS.some(c => g.hit(c));
        const pumpHeld = PUMP_KEYS.some(c => g.key(c)) || (S.pdown === 'pump' && g.ptr.down);
        if (pumpHeld) S.holdT++; else S.holdT = 0;
        if (S.holdT > 16 && S.cool === 0) pumpHit = true;
        if (pumpHit) puff(g);
        if (S.phase === 'pump' && TIE_KEYS.some(c => g.hit(c))) tie(g);
      } else if (S.phase === 'pop') {
        if (S.pt === 30) g.msg(g.t('lost', { n: S.last.lost }), 1000, '#ff8fa3');
        if (S.pt > 95) nextTurn(g);
      } else if (S.phase === 'bank') {
        S.flyY += 2 + S.pt * 0.25; S.flyX = Math.sin(S.pt * 0.08) * 30;
        if (S.pt > 80) nextTurn(g);
      }
      if (S.scrap) S.scrap.t++;
      if (!g.touch) { const p = g.ptr; S.hover = inBox(p, BTN_PUMP) || Math.hypot(p.x - PUMP.x, p.y - PUMP.y - 60) < 90 ? 'pump' : inBox(p, BTN_TIE) ? 'tie' : null; g.canvas.style.cursor = S.hover ? 'pointer' : 'default'; }

      // HUD
      const turnN = Math.min(PER, Math.floor(S.turn / n) + 1);
      if (n === 1) { const best = g.getBest(); g.hud([[g.t('score'), S.scores[0]], [g.t('best'), best === null ? '—' : Math.max(best, S.scores[0])], [g.t('balloon'), turnN + '/' + PER]]); }
      else g.hud([[g.t('balloon'), turnN + '/' + PER]].concat(S.scores.map((v, i) => [(i === S.cur ? '▶ ' : '') + g.t('p' + (i + 1)), v, PCOL[i]])));
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'down') {
        if (inBox(p, BTN_TIE)) { S.pdown = 'tie'; tie(g); }
        else if (inBox(p, BTN_PUMP) || Math.hypot(p.x - PUMP.x, p.y - PUMP.y - 60) < 90) { S.pdown = 'pump'; S.holdT = 0; puff(g); }
        else S.pdown = null;
      } else if (type === 'up') S.pdown = null;
    },

    // בוט לבדיקות: מנפח עד שמרגיש רעד או עד יעד אקראי, ואז קושר
    bot(g) {
      const S = g.s;
      if (!S || S.phase !== 'pump') return;
      if (S.botGoal == null || S.botTurn !== S.turn) { S.botGoal = g.ri(6, 18); S.botTurn = S.turn; }
      if (S.b.wob > 0.2 || S.b.puffs >= S.botGoal) g.hits.add('Enter');
      else if (S.cool === 0) g.hits.add('Space');
    },

    draw(g, ctx) {
      const S = g.s, b = S.b, t = S.t;
      drawRoom(ctx, W, H, t, g);
      // צל הבלון על הדשא
      ctx.fillStyle = 'rgba(0,0,0,.12)';
      ctx.beginPath(); ctx.ellipse(NOZ.x, 500, 40 + b.r * 0.5, 12, 0, 0, 7); ctx.fill();
      drawPump(ctx, PUMP.x, PUMP.y, S.handle, 1);
      drawHose(ctx, PUMP.x + 30, PUMP.y + 120, NOZ.x - 30, NOZ.y + 6);
      // פייה
      ctx.fillStyle = '#4a4e69'; g.rr(ctx, NOZ.x - 34, NOZ.y - 2, 40, 16, 6); ctx.fill();
      ctx.fillStyle = '#9a8c98'; g.rr(ctx, NOZ.x - 6, NOZ.y - 8, 14, 22, 4); ctx.fill();
      // הבלון
      if (S.phase === 'pop') {
        const sc = S.scrap;
        ctx.fillStyle = g.shade(sc.color, -0.1);
        ctx.beginPath(); ctx.moveTo(NOZ.x - 6, NOZ.y - 6);
        for (let i = 0; i <= 6; i++) ctx.lineTo(NOZ.x - 14 + i * 5 + Math.sin(i * 2 + sc.t * 0.2) * 3, NOZ.y - 28 - (i % 2) * 14 + Math.min(10, sc.t * 0.3));
        ctx.lineTo(NOZ.x + 8, NOZ.y - 6); ctx.closePath(); ctx.fill();
        if (S.pt < 60) {
          const k = Math.min(1, S.pt / 8), cy = NOZ.y - 200;
          ctx.save(); ctx.translate(NOZ.x, cy); ctx.scale(0.6 + k * 0.6, 0.6 + k * 0.6); ctx.rotate(-0.1);
          ctx.fillStyle = '#fff1a8'; ctx.beginPath();
          for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = i % 2 ? 70 : 125; ctx.lineTo(Math.cos(a) * rr * 1.3, Math.sin(a) * rr); }
          ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 6; ctx.stroke();
          g.text(ctx, g.t(S.popTxt), 0, 4, { size: 64, color: '#ff2e63', stroke: '#fff', strokeW: 8 });
          ctx.restore();
        }
      } else {
        let x = NOZ.x, y = NOZ.y, rot = 0;
        const wob = S.phase === 'pump' ? b.wob : 0;
        if (wob > 0) { rot = Math.sin(t * (14 + wob * 16)) * 0.07 * wob; x += Math.sin(t * 31) * 3 * wob; }
        else rot = Math.sin(t * 1.6) * 0.025;
        if (S.phase === 'bank') {
          y -= S.flyY; x += S.flyX;
          ctx.strokeStyle = 'rgba(60,60,60,.7)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.bezierCurveTo(x - 20, y + 40, x + 20, y + 70, x - 6, y + 110); ctx.stroke();
        }
        drawBalloon(ctx, g, x, y, b.r, { color: b.color, kind: b.kind, sil: sillyOf(b.puffs), nerv: wob, t, rot, sq: b.squash, blink: b.blink > 0, acc: b.acc });
        // "שווה" מעל הבלון
        if (S.phase === 'pump' && b.puffs > 0) {
          const v = value(b.puffs, b.mult), ty = Math.max(46, y - b.r * 2.3 - 26);
          ctx.fillStyle = 'rgba(0,0,0,.35)'; g.rr(ctx, x - 70, ty - 20, 140, 40, 20); ctx.fill();
          g.text(ctx, g.t('worth', { n: v }), x, ty + 1, { size: 24, color: b.kind === 'gold' ? '#ffd23f' : '#fff' });
        }
        // קווי מתח כשהבלון לחוץ
        if (wob > 0.5) {
          ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3;
          const cy = y - b.r * 1.13;
          for (let i = 0; i < 5; i++) {
            const a = -Math.PI / 2 + (i - 2) * 0.45 + Math.sin(t * 20 + i) * 0.05, r1 = b.r * 1.2 + 8, r2 = r1 + 18 * wob;
            ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 1.1); ctx.lineTo(x + Math.cos(a) * r2, cy + Math.sin(a) * r2 * 1.1); ctx.stroke();
          }
        }
      }
      // כפתורים
      const can = S.phase === 'pump';
      drawButton(ctx, g, BTN_PUMP, g.t('pump'), '#ff6b6b', S.cool > 4 || S.hover === 'pump' && g.ptr.down, !can);
      drawButton(ctx, g, BTN_TIE, g.t('tie'), '#2ec4b6', S.hover === 'tie' && g.ptr.down, !can || b.puffs < 1);
      // מונה בלונים
      const n = nPlayers(g), total = PER * n;
      for (let i = 0; i < PER; i++) {
        const done = i < Math.floor(S.turn / n);
        ctx.fillStyle = done ? 'rgba(255,255,255,.35)' : PCOL[S.cur];
        ctx.beginPath(); ctx.ellipse(310 + i * 19, 550, 7, 9, 0, 0, 7); ctx.fill();
      }
      if (n > 1) g.text(ctx, pname(g, S.cur), 400, 578, { size: 18, color: PCOL[S.cur], stroke: 'rgba(0,0,0,.4)', strokeW: 4 });
      void total;
    },

    cover(ctx, w, h, k) {
      drawRoom(ctx, w, h, 3, k);
      const s = h / 600;
      drawPump(ctx, 140, 250, 0.6, s);
      drawHose(ctx, 170, 370, 520, 470);
      drawBalloon(ctx, k, 560, 500, 125, { color: '#ff4f6d', sil: 3, nerv: 0.35, t: 0.3, acc: 'brow', rot: 0.05 });
      drawBalloon(ctx, k, 820, 330, 62, { color: '#ffc933', kind: 'gold', sil: 2, t: 1.1, acc: 'bow', rot: -0.15 });
      drawBalloon(ctx, k, 320, 170, 44, { color: '#9b5de5', kind: 'stripe', sil: 1, t: 2, acc: 'glasses', rot: 0.2 });
      ctx.strokeStyle = 'rgba(60,60,60,.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(820, 340); ctx.quadraticCurveTo(800, 420, 830, 520); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(320, 178); ctx.quadraticCurveTo(305, 230, 325, 290); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      for (const [x, y] of [[700, 120], [450, 90], [900, 160]]) { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
    },
  });
})();
