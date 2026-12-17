// ============================================================
//  פיצוח הכספת — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מנחשים קוד של 3 עד 5 ספרות שונות. אחרי כל ניחוש נדלקות נורות על לוח הכספת:
//  ירוקה = ספרה נכונה במקום הנכון, צהובה = ספרה נכונה במקום אחר. מספר ניסיונות מוגבל.
//  שחקן אחד: פותחים כספת אחרי כספת וצוברים נקודות. 2 שחקנים: כל אחד בוחר קוד ומפצח את של השני.
// ============================================================
(function () {
  'use strict';
  const NDIG = [3, 4, 5], TRIES = [8, 10, 12];
  const PCOL = ['#4fd1c5', '#ff8fab'];
  const KEYS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 0, 'del', 'ok']];
  const KX = 22, KY = 410, KW = 74, KH = 54, KG = 8;
  const VX = 185, VY = 182, VR = 128;

  function score(secret, guess) {
    let b = 0, c = 0;
    for (let i = 0; i < guess.length; i++) { if (guess[i] === secret[i]) b++; else if (secret.includes(guess[i])) c++; }
    return [b, c];
  }
  function randomCode(n) { const d = GK.U.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); return d.slice(0, n); }
  function allCodes(n) {
    const out = [], cur = [], used = new Array(10).fill(false);
    const go = () => { if (cur.length === n) { out.push(cur.slice()); return; } for (let d = 0; d < 10; d++) if (!used[d]) { used[d] = true; cur.push(d); go(); cur.pop(); used[d] = false; } };
    go();
    return out;
  }

  // ----- מצב -----
  function newState(g) {
    const n = NDIG[g.diff] || 4, two = g.mode === '2p';
    const S = {
      n, tries: TRIES[g.diff] || 10, two, entry: [], t: 0, dial: 0, dialAim: 0, phase: two ? 'set' : 'play', who: 0,
      codes: [null, null], hist: [[], []], cracked: [-1, -1], safe: 1, open: 0, opening: false, reveal: null, shake: 0,
      hover: null, press: null, pressT: 0, botQ: [], botT: 0, cand: [null, null], msgT: 0, msg: '', over: false, fail: false, coins: [],
    };
    if (!two) S.codes[1] = randomCode(n);   // שחקן 0 מפצח את קוד 1
    return S;
  }
  const target = S => S.codes[1 - S.who];

  // ----- קלט: מקלדת, מגע ובוט עוברים כאן -----
  function canType(S) { return !S.over && !S.reveal && !S.opening && (S.phase === 'play' || S.phase === 'set'); }
  function digit(g, d) {
    const S = g.s;
    if (!canType(S)) return;
    if (S.entry.length >= S.n) { S.shake = 1; g.sfx('error'); return; }
    if (S.entry.includes(d)) { S.shake = 1; g.sfx('error'); say(S, g.t('noRepeat')); return; }
    S.entry.push(d);
    S.dialAim += 3 + d * 0.628;
    g.tone({ f: 520 + d * 40, dur: 0.05, type: 'square', vol: 0.05 });
    g.tone({ f: 1800, dur: 0.02, vol: 0.04, delay: 0.05 });
  }
  function back(g) {
    const S = g.s;
    if (!canType(S) || !S.entry.length) return;
    S.entry.pop(); S.dialAim -= 2;
    g.tone({ f: 300, f2: 220, dur: 0.06, type: 'triangle', vol: 0.1 });
  }
  function enter(g) {
    const S = g.s;
    if (S.phase === 'cover') { S.phase = S.next; S.next = null; g.sfx('click'); return; }
    if (!canType(S)) return;
    if (S.entry.length < S.n) { S.shake = 1; g.sfx('error'); say(S, g.t('needMore', { n: S.n })); return; }
    if (S.phase === 'set') {
      S.codes[S.who] = S.entry.slice(); S.entry = [];
      g.sfx('coin');
      if (S.who === 0) { S.who = 1; cover(S, 'set'); }
      else { S.who = 0; cover(S, 'play'); }
      return;
    }
    const guess = S.entry.slice(), [b, c] = score(target(S), guess);
    S.hist[S.who].push({ g: guess, b, c });
    S.entry = [];
    S.reveal = { who: S.who, row: S.hist[S.who].length - 1, k: 0, t: 0 };
    g.sfx('click');
  }
  function cover(S, next) { S.phase = 'cover'; S.next = next; }
  function say(S, m) { S.msg = m; S.msgT = 90; }

  // הנורות נדלקות אחת אחת, ואז מחליטים מה הלאה
  function stepReveal(g) {
    const S = g.s, R = S.reveal;
    if (!R) return;
    R.t++;
    const h = S.hist[R.who][R.row];
    if (R.t % 9 === 0 && R.k < S.n) {
      const on = R.k < h.b ? 'g' : R.k < h.b + h.c ? 'y' : '';
      if (on === 'g') g.tone({ f: 880 + R.k * 60, dur: 0.1, type: 'sine', vol: 0.12 });
      else if (on === 'y') g.tone({ f: 620 + R.k * 40, dur: 0.1, type: 'triangle', vol: 0.12 });
      else g.tone({ f: 200, dur: 0.05, type: 'square', vol: 0.03 });
      R.k++;
    }
    if (R.k < S.n || R.t < S.n * 9 + 16) return;
    S.reveal = null;
    const won = h.b === S.n, used = S.hist[R.who].length;
    if (!S.two) {
      if (won) crack(g);
      else if (used >= S.tries) fail(g);
      return;
    }
    // 2 שחקנים: לשחקן 2 יש תמיד אותו מספר ניסיונות כמו לשחקן 1
    if (won) S.cracked[R.who] = used;
    if (R.who === 0) {
      if (won) { g.sfx('coin'); say(S, g.t('lastChance', { name: g.t('p2') })); }
      S.who = 1;
    } else {
      const a = S.cracked[0], b = S.cracked[1];
      if (a > 0 || b > 0) return finish2(g);
      if (S.hist[1].length >= S.tries) return finish2(g);
      S.who = 0;
    }
  }
  function finish2(g) {
    const S = g.s, a = S.cracked[0], b = S.cracked[1];
    S.over = true;
    const w = a > 0 && b > 0 ? -1 : a > 0 ? 0 : b > 0 ? 1 : -1;
    if (w >= 0) { S.who = 1 - w; S.opening = true; S.open = 0; }
    g.after(w >= 0 ? 2.2 : 0.8, () => {
      const codes = g.t('codes', { a: S.codes[0].join(''), b: S.codes[1].join('') });
      if (w < 0) g.end({ result: 'draw', score: null, text: codes });
      else g.end({ winner: g.t(w ? 'p2' : 'p1'), score: null, text: g.t('crackedIn', { n: S.hist[w].length }) + ' · ' + codes });
    });
  }
  function crack(g) {
    const S = g.s, left = S.tries - S.hist[0].length;
    S.opening = true; S.open = 0;
    const pts = 50 * S.n + 25 * left;
    g.score += pts;
    g.sfx('win');
    g.float(VX, VY - 40, '+' + pts, { color: '#ffd84d', size: 34 });
    for (let k = 0; k < 4; k++) g.after(0.25 + k * 0.15, () => g.burst(VX, VY, { n: 16, color: ['#ffd84d', '#fff3a0', '#ffb703', '#7ef0ff'], speed: 6, life: 60, size: 7, gravity: 0.2, shape: 'square' }));
    g.after(2.4, () => {
      if (S.over) return;
      S.safe++; S.hist = [[], []]; S.cand = [null, null]; S.codes[1] = randomCode(S.n); S.opening = false; S.open = 0; S.entry = [];
      say(S, g.t('nextSafe', { n: S.safe }));
      g.sfx('start');
    });
  }
  function fail(g) {
    const S = g.s;
    S.over = true; S.fail = true;
    g.shake(6); g.sfx('lose');
    g.after(1.6, () => g.end({ score: g.score, text: g.t('codeWas', { c: S.codes[1].join('') }) + ' · ' + g.t('safes', { n: S.safe - 1 }) }));
  }
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    if (!S.two) { const b = g.getBest(); g.hud([[g.t('safe'), S.safe], [g.t('score'), g.score], [g.t('triesLeft'), S.tries - S.hist[0].length], b !== null ? [g.t('best'), b] : null]); }
    else g.hud([[g.t('p1'), (S.tries - S.hist[0].length) + '', PCOL[0]], [g.t('p2'), (S.tries - S.hist[1].length) + '', PCOL[1]]]);
  }

  // ----- כפתורי המקלדת על המסך -----
  function keyRects() {
    const out = [];
    KEYS.forEach((row, r) => row.forEach((k, c) => out.push({ k, x: KX + c * (KW + KG), y: KY + r * (KH + KG), w: KW, h: KH })));
    return out;
  }
  const RECTS = keyRects();
  const keyAt = (x, y) => RECTS.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
  function pressKey(g, k) {
    const S = g.s;
    S.press = k; S.pressT = 7;
    if (k === 'del') back(g); else if (k === 'ok') enter(g); else digit(g, k);
  }

  // ----- בוט: מנחש קוד שמתאים לכל הרמזים, ומקליד אותו דרך אותם כפתורים -----
  function botStep(g) {
    const S = g.s;
    if (S.over || S.reveal || S.opening) return;
    if (++S.botT < 6) return;
    S.botT = 0;
    if (S.phase === 'cover') { enter(g); return; }
    if (S.botQ.length) { pressKey(g, S.botQ.shift()); return; }
    if (S.entry.length) { pressKey(g, 'del'); return; }
    let code;
    if (S.phase === 'set') code = randomCode(S.n);
    else {
      const w = S.who;
      if (!S.cand[w]) S.cand[w] = allCodes(S.n);
      S.cand[w] = S.cand[w].filter(c => S.hist[w].every(h => { const [b, cc] = score(c, h.g); return b === h.b && cc === h.c; }));
      const L = S.cand[w];
      code = L.length ? L[Math.floor(Math.random() * L.length)] : randomCode(S.n);
    }
    S.botQ = code.concat(['ok']);
  }

  // ----- ציור -----
  function room(g, ctx, W, H) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#14284a'); gr.addColorStop(1, '#0b1630');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(120,170,255,.06)'; ctx.lineWidth = 2;
    for (let x = -H; x < W; x += 46) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + H, 0); ctx.lineTo(x, H); ctx.stroke(); }
  }
  function vault(g, ctx, x, y, R, S, col) {
    const open = S.opening ? Math.min(1, S.open) : 0;
    // תוך הכספת (נראה כשהדלת נפתחת)
    g.circle(ctx, x, y, R * 0.98); ctx.fillStyle = '#1a1206'; ctx.fill();
    if (open > 0) {
      const gl = ctx.createRadialGradient(x, y + R * 0.3, 4, x, y + R * 0.2, R);
      gl.addColorStop(0, 'rgba(255,220,100,' + (0.9 * open).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(255,170,40,0)');
      ctx.fillStyle = gl; g.circle(ctx, x, y, R * 0.97); ctx.fill();
      // אוצר: מטבעות, יהלום וכתר
      ctx.save(); g.circle(ctx, x, y, R * 0.96); ctx.clip();
      for (let k = 0; k < 18; k++) {
        const cx = x + ((k * 37) % 13 - 6) * R * 0.11, cy = y + R * 0.45 - ((k * 5) % 4) * R * 0.08;
        ctx.fillStyle = '#e0a72a'; ctx.beginPath(); ctx.ellipse(cx, cy + 3, R * 0.1, R * 0.05, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.1, R * 0.05, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#7ef0ff'; ctx.beginPath(); ctx.moveTo(x - R * 0.2, y); ctx.lineTo(x - R * 0.1, y - R * 0.12); ctx.lineTo(x + R * 0.1, y - R * 0.12); ctx.lineTo(x + R * 0.2, y); ctx.lineTo(x, y + R * 0.25); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.moveTo(x - R * 0.1, y - R * 0.12); ctx.lineTo(x, y); ctx.lineTo(x - R * 0.2, y); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // הדלת מסתובבת על הציר השמאלי
    ctx.save();
    const sx = 1 - open * 0.82;
    ctx.translate(x - R, y); ctx.scale(sx, 1); ctx.translate(-(x - R), -y);
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
    const gr = ctx.createRadialGradient(x - R * 0.35, y - R * 0.4, R * 0.1, x, y, R);
    gr.addColorStop(0, '#d8e2ee'); gr.addColorStop(0.6, '#8e9db3'); gr.addColorStop(1, '#5a6880');
    g.circle(ctx, x, y, R); ctx.fillStyle = gr; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 6; ctx.strokeStyle = '#3d4860'; ctx.stroke();
    g.circle(ctx, x, y, R * 0.86); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(40,50,70,.5)'; ctx.stroke();
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; g.circle(ctx, x + Math.cos(a) * R * 0.93, y + Math.sin(a) * R * 0.93, R * 0.035); ctx.fillStyle = '#c4cfdd'; ctx.fill(); ctx.strokeStyle = '#4a5670'; ctx.lineWidth = 1.5; ctx.stroke(); }
    // ידית עם ארבעה חישורים
    const hr = R * 0.62, ha = S.dial * 0.3;
    ctx.strokeStyle = '#46526b'; ctx.lineWidth = R * 0.07; ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) { const a = ha + k * Math.PI / 2 + Math.PI / 4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R * 0.38, y + Math.sin(a) * R * 0.38); ctx.lineTo(x + Math.cos(a) * hr, y + Math.sin(a) * hr); ctx.stroke(); g.circle(ctx, x + Math.cos(a) * hr, y + Math.sin(a) * hr, R * 0.06); ctx.fillStyle = col; ctx.fill(); }
    // החוגה
    const dr = R * 0.38;
    const dg = ctx.createRadialGradient(x - dr * 0.3, y - dr * 0.3, 2, x, y, dr);
    dg.addColorStop(0, '#2c3448'); dg.addColorStop(1, '#151a27');
    g.circle(ctx, x, y, dr); ctx.fillStyle = dg; ctx.fill(); ctx.strokeStyle = '#c4cfdd'; ctx.lineWidth = 3; ctx.stroke();
    for (let d = 0; d < 10; d++) {
      const a = -Math.PI / 2 + d * Math.PI / 5 + S.dial;
      g.text(ctx, String(d), x + Math.cos(a) * dr * 0.74, y + Math.sin(a) * dr * 0.74, { size: Math.round(R * 0.1), color: '#e8eef8', weight: 700 });
    }
    g.circle(ctx, x, y, dr * 0.36); ctx.fillStyle = '#9aa8bd'; ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - dr - 10); ctx.lineTo(x - 7, y - dr - 22); ctx.lineTo(x + 7, y - dr - 22); ctx.closePath(); ctx.fill();
    ctx.restore();
    // בריחים בצד ימין
    if (open < 0.3) for (let k = -1; k <= 1; k++) { g.rr(ctx, x + R - 8 - open * 60, y + k * R * 0.42 - 7, 26, 14, 4); ctx.fillStyle = '#b8c3d4'; ctx.fill(); ctx.strokeStyle = '#3d4860'; ctx.lineWidth = 2; ctx.stroke(); }
  }
  function lamp(g, ctx, x, y, r, kind, t) {
    g.circle(ctx, x, y + 1.5, r + 2); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill();
    if (kind) {
      const c = kind === 'g' ? ['#b8ffb0', '#2fd158', '#108a2c'] : ['#fff6b0', '#ffc928', '#b07d00'];
      ctx.save(); ctx.shadowColor = c[1]; ctx.shadowBlur = r * 1.6;
      const gr = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
      gr.addColorStop(0, c[0]); gr.addColorStop(0.6, c[1]); gr.addColorStop(1, c[2]);
      g.circle(ctx, x, y, r); ctx.fillStyle = gr; ctx.fill(); ctx.restore();
    } else {
      const gr = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
      gr.addColorStop(0, '#4a5268'); gr.addColorStop(1, '#22283a');
      g.circle(ctx, x, y, r); ctx.fillStyle = gr; ctx.fill();
    }
    ctx.strokeStyle = '#8894ac'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function digitTile(g, ctx, x, y, w, h, d, col, hidden) {
    g.rr(ctx, x, y, w, h, Math.min(8, w * 0.2));
    const gr = ctx.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#f4f6fb'); gr.addColorStop(1, '#c3cad8');
    ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = col || '#56627c'; ctx.lineWidth = 2; ctx.stroke();
    if (d !== null && d !== undefined) g.text(ctx, hidden ? '★' : String(d), x + w / 2, y + h / 2 + 1, { size: Math.round(h * 0.62), color: hidden ? '#c88a00' : '#1c2436', weight: 900 });
  }
  function historyCol(g, ctx, S, who, x, y, w, rowH) {
    const H = S.hist[who], n = S.n, R = S.reveal, two = w < 300;
    const lr = two ? Math.min(rowH * 0.17, 7) : Math.min(rowH * 0.2, 9), per = two ? Math.ceil(n / 2) : n;
    const lampW = per * (lr * 2 + 4);
    const tile = Math.min(rowH - 8, 30, (w - 26 - 14 - lampW) / n - 3);
    for (let r = 0; r < S.tries; r++) {
      const yy = y + r * rowH;
      g.rr(ctx, x, yy + 2, w, rowH - 4, 8);
      ctx.fillStyle = r === H.length && S.phase === 'play' && S.who === who && !S.over ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.04)'; ctx.fill();
      g.text(ctx, String(r + 1), x + 12, yy + rowH / 2, { size: 12, color: 'rgba(255,255,255,.35)', dir: 'ltr' });
      const h = H[r];
      for (let k = 0; k < n; k++) {
        const tx = x + 26 + k * (tile + 3);
        if (h) digitTile(g, ctx, tx, yy + (rowH - tile) / 2, tile, tile, h.g[k], null);
        else { g.rr(ctx, tx, yy + (rowH - tile) / 2, tile, tile, 6); ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 1.5; ctx.stroke(); }
      }
      const lx = x + w - 8 - lampW;
      for (let k = 0; k < n; k++) {
        let kind = '';
        if (h) { const lim = R && R.who === who && R.row === r ? R.k : n; if (k < lim) kind = k < h.b ? 'g' : k < h.b + h.c ? 'y' : ''; }
        const col = k % per, row = two ? Math.floor(k / per) : 0;
        const ly = two ? yy + rowH / 2 + (row ? 1 : -1) * (lr + 1) : yy + rowH / 2;
        lamp(g, ctx, lx + col * (lr * 2 + 4) + lr + 2, ly, lr, kind, S.t);
      }
    }
  }
  function drawGame(g, ctx, S) {
    room(g, ctx, g.W, g.H);
    const col = PCOL[S.two ? S.who : 0];
    const sh = S.shake > 0 ? Math.sin(S.shake * 40) * 6 * S.shake : 0;
    vault(g, ctx, VX, VY, VR, S, col);
    // הקוד שמוקלד עכשיו
    const n = S.n, tw = 52, gap = 10, x0 = VX - (n * tw + (n - 1) * gap) / 2 + sh;
    for (let k = 0; k < n; k++) {
      const hot = k === S.entry.length && canType(S) && Math.sin(S.t * 0.2) > 0;
      digitTile(g, ctx, x0 + k * (tw + gap), 330, tw, 62, S.entry[k], hot ? col : null, S.phase === 'set');
    }
    // המקלדת
    for (const b of RECTS) {
      const used = typeof b.k === 'number' && S.entry.includes(b.k);
      const down = S.press === b.k && S.pressT > 0, hot = S.hover === b.k, dy = down ? 3 : 0;
      g.rr(ctx, b.x, b.y + 4, b.w, b.h, 12); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill();
      g.rr(ctx, b.x, b.y + dy, b.w, b.h, 12);
      const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
      if (b.k === 'ok') { gr.addColorStop(0, '#7ff0a0'); gr.addColorStop(1, '#1fa350'); }
      else if (b.k === 'del') { gr.addColorStop(0, '#ffb3a8'); gr.addColorStop(1, '#d6524a'); }
      else { gr.addColorStop(0, hot ? '#f2f6ff' : '#dfe6f2'); gr.addColorStop(1, hot ? '#b7c4da' : '#9eabc2'); }
      ctx.fillStyle = gr; ctx.globalAlpha = used ? 0.35 : 1; ctx.fill(); ctx.strokeStyle = '#2a3346'; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
      const lab = b.k === 'del' ? '⌫' : b.k === 'ok' ? '✔' : String(b.k);
      g.text(ctx, lab, b.x + b.w / 2, b.y + b.h / 2 + dy + 1, { size: 28, color: b.k === 'ok' || b.k === 'del' ? '#ffffff' : used ? '#7a8498' : '#1c2436', weight: 900, alpha: used ? 0.6 : 1 });
    }
    // לוח הרמזים
    const px = 372, pw = 412;
    g.rr(ctx, px - 8, 14, pw + 16, 572, 18); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); ctx.strokeStyle = 'rgba(140,180,255,.18)'; ctx.lineWidth = 2; ctx.stroke();
    const rowH = Math.min(40, 480 / S.tries);
    if (!S.two) {
      g.text(ctx, g.t('safe') + ' ' + S.safe, px + pw / 2, 38, { size: 22, color: '#ffd84d' });
      historyCol(g, ctx, S, 0, px, 58, pw, rowH);
    } else {
      const cw = pw / 2 - 4;
      for (const w of [0, 1]) {
        const cx = px + w * (cw + 8);
        if (S.who === w && S.phase === 'play' && !S.over) { g.rr(ctx, cx - 3, 22, cw + 6, 30, 10); ctx.fillStyle = PCOL[w]; ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1; }
        g.text(ctx, g.t(w ? 'p2' : 'p1'), cx + cw / 2, 38, { size: 18, color: PCOL[w] });
        historyCol(g, ctx, S, w, cx, 58, cw, rowH);
      }
    }
    // מקרא
    const ly = 562;
    lamp(g, ctx, px + 14, ly, 8, 'g', 0); g.text(ctx, g.t('legendG'), px + 30, ly, { size: 13, color: '#d7e2f5', align: 'left', weight: 600, dir: g.rtl ? 'rtl' : 'ltr', maxW: 170 });
    lamp(g, ctx, px + 214, ly, 8, 'y', 0); g.text(ctx, g.t('legendY'), px + 230, ly, { size: 13, color: '#d7e2f5', align: 'left', weight: 600, dir: g.rtl ? 'rtl' : 'ltr', maxW: 170 });
    // שורת מצב מעל הכספת
    let line = '';
    if (S.phase === 'set') line = g.t('setCode', { name: g.t(S.who ? 'p2' : 'p1'), n: S.n });
    else if (S.two && S.phase === 'play' && !S.over) line = g.t('turnCrack', { name: g.t(S.who ? 'p2' : 'p1') });
    if (S.fail) line = g.t('codeWas', { c: S.codes[1].join('') });
    if (line) g.text(ctx, line, VX, 30, { size: 17, color: S.fail ? '#ff8f8f' : col, maxW: 340, stroke: 'rgba(0,0,0,.5)', strokeW: 4 });
    if (S.msgT > 0) g.text(ctx, S.msg, VX, 314 - (90 - S.msgT) * 0.1, { size: 16, color: '#ffd84d', alpha: Math.min(1, S.msgT / 20), stroke: 'rgba(0,0,0,.6)', strokeW: 4, maxW: 340 });
    // מסך ביניים כשמעבירים את המכשיר
    if (S.phase === 'cover') {
      ctx.fillStyle = 'rgba(6,10,22,.93)'; ctx.fillRect(0, 0, g.W, g.H);
      const nm = S.next === 'set' ? g.t('p2') : g.t('p1');
      g.text(ctx, '🔒', g.W / 2, g.H / 2 - 80, { size: 70 });
      g.text(ctx, S.next === 'set' ? g.t('passSet', { name: nm }) : g.t('passPlay', { name: nm }), g.W / 2, g.H / 2 + 10, { size: 28, color: S.next === 'set' ? PCOL[1] : PCOL[0], maxW: 700 });
      g.text(ctx, g.t('tapGo'), g.W / 2, g.H / 2 + 60, { size: 18, color: '#c7d3ea', alpha: 0.6 + 0.4 * Math.sin(S.t * 0.1) });
    }
  }

  const T = {
    he: { title: 'פיצוח הכספת', help: ['נחש את הקוד הסודי — כל הספרות בו שונות', 'נורה ירוקה: ספרה נכונה במקום הנכון. צהובה: ספרה נכונה במקום אחר', 'ספרות במקלדת, Backspace למחיקה, Enter לניחוש. רמת הקושי = מספר הספרות'], helpTouch: ['נחש את הקוד הסודי — כל הספרות בו שונות', 'נורה ירוקה: ספרה נכונה במקום הנכון. צהובה: ספרה נכונה במקום אחר', 'הקש ספרות ואז ✔. רמת הקושי = מספר הספרות'], mode_1p: 'שחקן אחד', safe: 'כספת', triesLeft: 'ניסיונות', legendG: 'במקום הנכון', legendY: 'במקום אחר', noRepeat: 'כל ספרה רק פעם אחת!', needMore: 'צריך {n} ספרות', setCode: '{name}: בחר קוד סודי של {n} ספרות', turnCrack: '{name} מפצח', passSet: 'עכשיו {name} בוחר קוד — {name}, קח את המכשיר', passPlay: '{name} מתחיל לפצח!', tapGo: 'לחץ כדי להמשיך', lastChance: '{name}: ניסיון אחרון להשוות!', codeWas: 'הקוד היה {c}', safes: 'כספות שנפתחו: {n}', nextSafe: 'כספת מספר {n}!', codes: 'הקודים: {a} · {b}', crackedIn: 'פוצח ב-{n} ניסיונות' },
    en: { title: 'Crack the Vault', help: ['Guess the secret code — all its digits are different', 'Green light: right digit, right place. Yellow: right digit, wrong place', 'Type digits, Backspace to erase, Enter to guess. Difficulty = number of digits'], helpTouch: ['Guess the secret code — all its digits are different', 'Green light: right digit, right place. Yellow: right digit, wrong place', 'Tap digits, then ✔. Difficulty = number of digits'], mode_1p: '1 player', safe: 'Vault', triesLeft: 'Tries', legendG: 'Right place', legendY: 'Wrong place', noRepeat: 'Each digit only once!', needMore: 'Need {n} digits', setCode: '{name}: pick a secret {n}-digit code', turnCrack: '{name} is cracking', passSet: 'Now {name} picks a code — hand it over', passPlay: '{name} starts cracking!', tapGo: 'Tap to continue', lastChance: '{name}: last chance to tie!', codeWas: 'The code was {c}', safes: 'Vaults opened: {n}', nextSafe: 'Vault number {n}!', codes: 'Codes: {a} · {b}', crackedIn: 'Cracked in {n} tries' },
    ar: { title: 'فتح الخزنة', help: ['خمّن الرمز السري — كل أرقامه مختلفة', 'ضوء أخضر: رقم صحيح في مكانه. أصفر: رقم صحيح في مكان آخر', 'اكتب الأرقام، Backspace للمسح، Enter للتخمين. الصعوبة = عدد الأرقام'], helpTouch: ['خمّن الرمز السري — كل أرقامه مختلفة', 'ضوء أخضر: رقم صحيح في مكانه. أصفر: رقم صحيح في مكان آخر', 'المس الأرقام ثم ✔. الصعوبة = عدد الأرقام'], mode_1p: 'لاعب واحد', safe: 'خزنة', triesLeft: 'المحاولات', legendG: 'في مكانه', legendY: 'في مكان آخر', noRepeat: 'كل رقم مرة واحدة فقط!', needMore: 'تحتاج {n} أرقام', setCode: '{name}: اختر رمزاً سرياً من {n} أرقام', turnCrack: '{name} يحاول الفتح', passSet: 'الآن يختار {name} رمزاً — أعطه الجهاز', passPlay: '{name} يبدأ!', tapGo: 'المس للمتابعة', lastChance: '{name}: فرصة أخيرة للتعادل!', codeWas: 'كان الرمز {c}', safes: 'الخزائن المفتوحة: {n}', nextSafe: 'الخزنة رقم {n}!', codes: 'الرموز: {a} · {b}', crackedIn: 'فُتحت في {n} محاولات' },
    es: { title: 'Abre la Caja Fuerte', help: ['Adivina el código secreto: todos sus dígitos son distintos', 'Luz verde: dígito correcto en su lugar. Amarilla: dígito correcto en otro lugar', 'Escribe dígitos, Retroceso borra, Enter adivina. Dificultad = número de dígitos'], helpTouch: ['Adivina el código secreto: todos sus dígitos son distintos', 'Luz verde: dígito correcto en su lugar. Amarilla: dígito correcto en otro lugar', 'Toca dígitos y luego ✔. Dificultad = número de dígitos'], mode_1p: '1 jugador', safe: 'Caja', triesLeft: 'Intentos', legendG: 'En su lugar', legendY: 'En otro lugar', noRepeat: '¡Cada dígito una sola vez!', needMore: 'Faltan dígitos: {n}', setCode: '{name}: elige un código de {n} dígitos', turnCrack: '{name} está descifrando', passSet: 'Ahora {name} elige un código: pásale el aparato', passPlay: '¡{name} empieza a descifrar!', tapGo: 'Toca para seguir', lastChance: '{name}: ¡última oportunidad para empatar!', codeWas: 'El código era {c}', safes: 'Cajas abiertas: {n}', nextSafe: '¡Caja número {n}!', codes: 'Códigos: {a} · {b}', crackedIn: 'Abierta en {n} intentos' },
    fr: { title: 'Perce le Coffre', help: ['Devine le code secret — tous ses chiffres sont différents', 'Lampe verte : bon chiffre, bonne place. Jaune : bon chiffre, mauvaise place', 'Tape les chiffres, Retour efface, Entrée valide. Difficulté = nombre de chiffres'], helpTouch: ['Devine le code secret — tous ses chiffres sont différents', 'Lampe verte : bon chiffre, bonne place. Jaune : bon chiffre, mauvaise place', 'Touche les chiffres puis ✔. Difficulté = nombre de chiffres'], mode_1p: '1 joueur', safe: 'Coffre', triesLeft: 'Essais', legendG: 'Bonne place', legendY: 'Autre place', noRepeat: 'Chaque chiffre une seule fois !', needMore: 'Il faut {n} chiffres', setCode: '{name} : choisis un code de {n} chiffres', turnCrack: '{name} cherche le code', passSet: "À {name} de choisir un code — passe l'appareil", passPlay: '{name} commence !', tapGo: 'Touche pour continuer', lastChance: "{name} : dernière chance d'égaliser !", codeWas: 'Le code était {c}', safes: 'Coffres ouverts : {n}', nextSafe: 'Coffre numéro {n} !', codes: 'Codes : {a} · {b}', crackedIn: 'Ouvert en {n} essais' },
    pt: { title: 'Abra o Cofre', help: ['Adivinhe o código secreto — todos os dígitos são diferentes', 'Luz verde: dígito certo no lugar certo. Amarela: dígito certo em outro lugar', 'Digite, Backspace apaga, Enter chuta. Dificuldade = número de dígitos'], helpTouch: ['Adivinhe o código secreto — todos os dígitos são diferentes', 'Luz verde: dígito certo no lugar certo. Amarela: dígito certo em outro lugar', 'Toque os dígitos e depois ✔. Dificuldade = número de dígitos'], mode_1p: '1 jogador', safe: 'Cofre', triesLeft: 'Tentativas', legendG: 'Lugar certo', legendY: 'Outro lugar', noRepeat: 'Cada dígito só uma vez!', needMore: 'Faltam dígitos: {n}', setCode: '{name}: escolha um código de {n} dígitos', turnCrack: '{name} está decifrando', passSet: 'Agora {name} escolhe um código — passe o aparelho', passPlay: '{name} começa!', tapGo: 'Toque para continuar', lastChance: '{name}: última chance de empatar!', codeWas: 'O código era {c}', safes: 'Cofres abertos: {n}', nextSafe: 'Cofre número {n}!', codes: 'Códigos: {a} · {b}', crackedIn: 'Aberto em {n} tentativas' },
    ru: { title: 'Взломай сейф', help: ['Угадай секретный код — все цифры в нём разные', 'Зелёная лампа: цифра на своём месте. Жёлтая: цифра есть, но не там', 'Вводи цифры, Backspace стирает, Enter — проверить. Сложность = число цифр'], helpTouch: ['Угадай секретный код — все цифры в нём разные', 'Зелёная лампа: цифра на своём месте. Жёлтая: цифра есть, но не там', 'Нажимай цифры, потом ✔. Сложность = число цифр'], mode_1p: '1 игрок', safe: 'Сейф', triesLeft: 'Попытки', legendG: 'На месте', legendY: 'Не на месте', noRepeat: 'Каждая цифра только раз!', needMore: 'Нужно цифр: {n}', setCode: '{name}: загадай код из {n} цифр', turnCrack: '{name} взламывает', passSet: 'Теперь код загадывает {name} — передай устройство', passPlay: '{name} начинает!', tapGo: 'Нажми, чтобы продолжить', lastChance: '{name}: последний шанс на ничью!', codeWas: 'Код был {c}', safes: 'Открыто сейфов: {n}', nextSafe: 'Сейф номер {n}!', codes: 'Коды: {a} · {b}', crackedIn: 'Взломан за {n} попыток' },
    de: { title: 'Knack den Tresor', help: ['Errate den Geheimcode — alle Ziffern sind verschieden', 'Grünes Licht: richtige Ziffer am richtigen Platz. Gelb: richtige Ziffer, falscher Platz', 'Ziffern tippen, Rücktaste löscht, Enter rät. Schwierigkeit = Anzahl der Ziffern'], helpTouch: ['Errate den Geheimcode — alle Ziffern sind verschieden', 'Grünes Licht: richtige Ziffer am richtigen Platz. Gelb: richtige Ziffer, falscher Platz', 'Ziffern tippen, dann ✔. Schwierigkeit = Anzahl der Ziffern'], mode_1p: '1 Spieler', safe: 'Tresor', triesLeft: 'Versuche', legendG: 'Richtiger Platz', legendY: 'Anderer Platz', noRepeat: 'Jede Ziffer nur einmal!', needMore: 'Es fehlen Ziffern: {n}', setCode: '{name}: wähle einen {n}-stelligen Code', turnCrack: '{name} knackt', passSet: 'Jetzt wählt {name} einen Code — Gerät weitergeben', passPlay: '{name} fängt an!', tapGo: 'Tippen zum Weitermachen', lastChance: '{name}: letzte Chance auf Gleichstand!', codeWas: 'Der Code war {c}', safes: 'Geöffnete Tresore: {n}', nextSafe: 'Tresor Nummer {n}!', codes: 'Codes: {a} · {b}', crackedIn: 'Geknackt in {n} Versuchen' },
  };
  // שמות רמות הקושי: מספר הספרות
  for (const L in T) { const d = { he: 'ספרות', en: 'digits', ar: 'أرقام', es: 'dígitos', fr: 'chiffres', pt: 'dígitos', ru: 'цифры', de: 'Ziffern' }[L]; T[L].d3 = '3 ' + d; T[L].d4 = '4 ' + d; T[L].d5 = '5 ' + d; }

  GK.register('safe-cracker', {
    w: 800, h: 600, bg: '#0b1630', accent: '#ffd84d',
    modes: [{ id: '1p', label: 'mode_1p' }, '2p'],
    diffs: ['d3', 'd4', 'd5'], diffDefault: 1,
    text: T,

    init(g) {
      const S = g.s = newState(g);
      if (g.demo) {
        S.hist[0] = [{ g: [1, 2, 3, 4], b: 0, c: 2 }, { g: [5, 6, 2, 1], b: 1, c: 1 }, { g: [2, 7, 8, 1], b: 2, c: 1 }];
        S.entry = [2, 8];
        S.n = 4; S.tries = 10;
        return;
      }
      hud(g);
    },
    step(g) {
      const S = g.s;
      S.t++;
      S.dial += (S.dialAim - S.dial) * 0.15;
      if (S.pressT > 0) S.pressT--;
      if (S.shake > 0) S.shake = Math.max(0, S.shake - 0.06);
      if (S.msgT > 0) S.msgT--;
      if (S.opening) S.open = Math.min(1, S.open + 0.025);
      stepReveal(g);
      hud(g);
    },
    idle(g) { const S = g.s; if (S) { S.t++; S.dialAim = Math.sin(S.t * 0.01) * 2; S.dial += (S.dialAim - S.dial) * 0.1; if (S.opening) S.open = Math.min(1, S.open + 0.025); } },
    bot: botStep,

    onKey(g, e) {
      const c = e.code;
      if (e.repeat) return;
      const m = /^(?:Digit|Numpad)([0-9])$/.exec(c);
      if (m) { pressKey(g, +m[1]); return; }
      if (c === 'Backspace' || c === 'Delete') pressKey(g, 'del');
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') pressKey(g, 'ok');
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') { const b = keyAt(p.x, p.y); S.hover = b && p.kind !== 'touch' ? b.k : null; g.canvas.style.cursor = b || S.phase === 'cover' ? 'pointer' : 'default'; return; }
      if (type !== 'down') return;
      if (S.phase === 'cover') { enter(g); return; }
      const b = keyAt(p.x, p.y);
      if (b) pressKey(g, b.k);
    },

    draw(g, ctx) { if (g.s) drawGame(g, ctx, g.s); },

    cover(ctx, w, h, k) {
      room(k, ctx, w, h);
      const S = { dial: 0.7, opening: true, open: 0.55, t: 0 };
      // אור זהב מתוך הכספת
      const gl = ctx.createRadialGradient(330, 280, 20, 330, 280, 420);
      gl.addColorStop(0, 'rgba(255,200,80,.35)'); gl.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = gl; ctx.fillRect(0, 0, w, h);
      vault(k, ctx, 330, 275, 200, S, '#ffd84d');
      // לוח נורות
      k.rr(ctx, 600, 90, 310, 360, 22); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fill(); ctx.strokeStyle = 'rgba(140,180,255,.3)'; ctx.lineWidth = 3; ctx.stroke();
      const rows = [[[3, 8, 1, 5], 'gyy '], [[3, 5, 9, 1], 'ggy '], [[3, 5, 1, 9], 'gggg']];
      rows.forEach(([d, l], r) => {
        const y = 130 + r * 110;
        for (let q = 0; q < 4; q++) digitTile(k, ctx, 620 + q * 44, y, 38, 46, d[q]);
        for (let q = 0; q < 4; q++) lamp(k, ctx, 812 + (q % 2) * 34, y + 8 + Math.floor(q / 2) * 30, 11, l[q] === ' ' ? '' : l[q], 0);
      });
      for (let q = 0; q < 14; q++) {
        const x = 380 + (q * 53) % 200, y = 400 + (q * 31) % 80;
        ctx.fillStyle = '#e0a72a'; ctx.beginPath(); ctx.ellipse(x, y + 4, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.ellipse(x, y, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
      }
    },
    dev: { score, allCodes },
  });
})();
