// ============================================================
//  תמונות נסתרות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  חידת ציור לפי מספרים: המספרים ליד כל שורה ועמודה אומרים כמה משבצות רצופות צבועות בה.
//  צובעים את המשבצות הנכונות וחושפים ציור פיקסלים צבעוני. 26 ציורים בעבודת יד, מ-5×5 עד 10×10.
//  צביעה במקום לא נכון נספרת כטעות ומסומנת ב-X. יש מצב סימון X למגע, גרירה ורמז.
// ============================================================
(function () {
  'use strict';
  const PAL = {
    r: '#e8434f', o: '#ff9a2e', y: '#ffd93d', g: '#45c45a', d: '#1f8a3a', b: '#3b7bff', l: '#7fd3ff', p: '#9b5de5',
    k: '#ff7ab8', n: '#8a5a2b', w: '#eef2fb', x: '#2b2b3a', s: '#9aa4b8', t: '#f2c48d',
  };
  // כל ציור: שורות של תווים, '.' = ריק
  const ART = [
    ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'],
    ['..g..', '.ggg.', 'ggggg', '..n..', '..n..'],
    ['..r..', '.rrr.', 'rrrrr', '.nyn.', '.nnn.'],
    ['y.y.y', '.yyy.', 'yyyyy', '.yyy.', 'y.y.y'],
    ['.rrr.', 'rrwrr', 'rrrrr', '.ttt.', '.ttt.'],
    ['..r..', '..rr.', '..rrr', 'nnnnn', '.nnn.'],
    ['..ooy...', '.oooyo.o', 'oxooyooo', 'ooooyooo', '.oooyo.o', '..ooy...'],
    ['.wwwww.', 'wwwwwww', 'wxwwwxw', 'wwwwwww', 'wwwkwww', 'wwwwwww', 'w.w.w.w'],
    ['s.....s', 'ss...ss', 'sssssss', 'sgsssgs', 'sssksss', 'ssxsxss', '.sssss.'],
    ['...n...', '...nd..', '.rr.rr.', 'rrrrrrr', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..r.r..'],
    ['..k.k..', '.kkkkk.', 'kkkykkk', '.kkkkk.', '..kgk..', 'dd.g...', '.ddg...', '...g...'],
    ['...b...', '.bbbbb.', 'bbbbbbb', 'b.bnb.b', '...n...', '.n.n...', '..n....'],
    ['...yy...', '..yyyy..', '..yyxyoo', '..yyyy..', 'y..yy...', 'yyyyyyy.', '.yyyyyy.', '..yyyy..'],
    ['...rr...', '..wwww..', '..wbbw..', '..wbbw..', '..wwww..', '.rwwwwr.', 'rr.oo.rr', '...yy...'],
    ['y...y...y', 'yy.yry.yy', 'yyyyyyyyy', 'ybyyryyby', 'yyyyyyyyy', 'ooooooooo'],
    ['....nnn.', '...nooon', 'x.xnonon', 'tttnnoon', 'tttnnnnn', 'tttttttt'],
    ['...r...', '..kkk..', '.kkkkk.', 'nnnnnnn', '.nnnnn.', '.ttttt.', '..ttt..', '...t...'],
    ['...gg...', '...gg...', 'g..gg..g', 'g..gg..g', 'gggggggg', '...gg...', '.oooooo.', '..oooo..'],
    ['n........n', 'nn......nn', 'nnnnnnnnnn', 'nwwwnnwwwn', 'nwxwnnwxwn', 'nwwwoowwwn', 'nnnnoonnnn', 'nnttttttnn', '.nttttttn.', '..oo..oo..'],
    ['...x..x...', '.pp.xx.pp.', 'ppkpxxpkpp', 'pkkpxxpkkp', 'ppppxxpppp', '.pppxxppp.', '.pyyxxyyp.', 'pyyyxxyyyp', 'pyyyxxyyyp', '.pp.xx.pp.'],
    ['.ggg..ggg.', 'gwxggggxwg', 'gggggggggg', 'gggggggggg', 'gkggggggkg', 'ggxxxxxxgg', '.gggggggg.', 'gg.gggg.gg', 'dd.gggg.dd', 'ddd....ddd'],
    ['...rrrr...', '..rlrrlr..', 'rrrrrrrrrr', 'yrrrrrrrrr', 'rrrrrrrrrr', '.xx....xx.', '.xx....xx.'],
    ['....yy....', '....xx....', '.ssssssss.', '.sbbssbbs.', '.sbbssbbs.', '.ssssssss.', '.ssrrrrss.', '.ssssssss.', '..s....s..', '.xx....xx.'],
    ['...xxxx...', '..xxxxxx..', '..xwxxwx..', '..xxooxx..', '.xxwwwwxx.', 'xxwwwwwwxx', '.xwwwwwwx.', '.xwwwwwwx.', '..xwwwwx..', '..oo..oo..'],
    ['..l.l.....', '...l......', '.bbbbbb..b', 'bbxbbbbbbb', 'bbbbbbbbb.', 'bwwwwwbb..', '.bbbbbb...'],
    ['..yyyyyy..', '.yyyyyyyy.', 'yyxyyyyxyy', 'yyyyyyyyyy', 'ykyyyyyyky', 'yyxyyyyxyy', 'yyyxxxxyyy', '.yyyyyyyy.', '..yyyyyy..'],
  ];
  const LEVELS = ART.length;
  const portrait = () => typeof innerWidth === 'number' && innerHeight > innerWidth * 1.05;

  function cluesOf(line) {
    const out = [];
    let k = 0;
    for (const v of line) { if (v) k++; else if (k) { out.push(k); k = 0; } }
    if (k) out.push(k);
    return out.length ? out : [0];
  }
  function puzzle(idx) {
    const art = ART[idx], rows = art.length, cols = Math.max(...art.map(r => r.length));
    const sol = new Uint8Array(rows * cols), col = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const ch = art[y][x] || '.'; sol[y * cols + x] = ch !== '.' ? 1 : 0; col[y * cols + x] = PAL[ch] || null; }
    const rc = [], cc = [];
    for (let y = 0; y < rows; y++) rc.push(cluesOf(Array.from(sol.slice(y * cols, y * cols + cols))));
    for (let x = 0; x < cols; x++) { const l = []; for (let y = 0; y < rows; y++) l.push(sol[y * cols + x]); cc.push(cluesOf(l)); }
    let total = 0;
    for (const v of sol) total += v;
    return { idx, rows, cols, sol, col, rc, cc, total };
  }

  // =================== מצב ===================
  function makeState(g, P, demo) {
    const N = P.rows * P.cols;
    const S = {
      P, N, cell: new Uint8Array(N),            // 0 ריק, 1 צבוע, 2 X של השחקן, 3 טעות, 4 X אוטומטי
      pop: new Float32Array(N), filled: 0, mistakes: 0, hints: 0, markMode: false,
      cur: 0, kbd: false, hover: -1, hoverBtn: null, press: null, pressT: 0, drag: null,
      rowDone: new Uint8Array(P.rows), colDone: new Uint8Array(P.cols),
      won: false, winT: 0, t: 0, botT: 0, intro: demo ? 99 : 0, shakeT: 0,
    };
    layout(g, S);
    return S;
  }
  function layout(g, S) {
    const P = S.P, W = g.W, H = g.H, land = W >= H;
    const mr = Math.max(...P.rc.map(c => c.length)), mc = Math.max(...P.cc.map(c => c.length));
    const aw = land ? W - 190 : W - 40, ah = land ? H - 50 : H - 250;
    const c = Math.floor(Math.min(aw / (P.cols + mr * 0.62 + 0.4), ah / (P.rows + mc * 0.62 + 0.4), 58));
    S.c = c; S.cw = Math.max(13, c * 0.62);
    const bw = c * P.cols, bh = c * P.rows, totW = bw + mr * S.cw, totH = bh + mc * S.cw;
    S.bx = Math.round((land ? 20 + (aw - totW) / 2 : (W - totW) / 2) + mr * S.cw);
    S.by = Math.round((land ? (H - totH) / 2 : 30 + (ah - totH) / 2) + mc * S.cw);
    S.bw = bw; S.bh = bh;
    if (land) {
      const sx = W - 90;
      S.thumb = { x: sx - 55, y: H / 2 - 230, s: 110 };
      S.btns = [
        { id: 'mode', x: sx - 40, y: H / 2 - 98, w: 80, h: 80, key: 'X' },
        { id: 'hint', x: sx - 40, y: H / 2 + 0, w: 80, h: 80, key: 'H' },
        { id: 'restart', x: sx - 40, y: H / 2 + 98, w: 80, h: 80, key: 'R' },
      ];
    } else {
      const y = H - 140;
      S.thumb = { x: W / 2 - 250, y, s: 96 };
      S.btns = [
        { id: 'mode', x: W / 2 - 120, y: y + 8, w: 80, h: 80, key: 'X' },
        { id: 'hint', x: W / 2 - 20, y: y + 8, w: 80, h: 80, key: 'H' },
        { id: 'restart', x: W / 2 + 80, y: y + 8, w: 80, h: 80, key: 'R' },
      ];
    }
  }
  const cellAt = (S, x, y) => {
    const cx = Math.floor((x - S.bx) / S.c), cy = Math.floor((y - S.by) / S.c);
    return cx >= 0 && cy >= 0 && cx < S.P.cols && cy < S.P.rows ? cy * S.P.cols + cx : -1;
  };
  const btnAt = (S, x, y) => S.btns.find(b => x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6) || null;

  // =================== פעולות ===================
  // act: 'fill' או 'mark' או 'unmark'
  function apply(g, i, act, o) {
    const S = g.s, P = S.P;
    if (S.won || i < 0) return false;
    const v = S.cell[i];
    o = o || {};
    if (act === 'fill') {
      if (v === 1 || v === 3) return false;
      if (v === 2 && o.drag) return false;          // גרירה לא דורסת סימני X
      if (P.sol[i]) {
        S.cell[i] = 1; S.filled++; S.pop[i] = 1;
        g.tone({ f: 520 + (S.filled % 8) * 40, dur: 0.05, type: 'triangle', vol: 0.1 });
        checkLines(g, i);
        hud(g);
        if (S.filled === P.total) win(g);
      } else {
        S.cell[i] = 3; S.mistakes++; S.pop[i] = 1; S.shakeT = 14;
        g.sfx('error'); g.shake(4);
        const x = S.bx + (i % P.cols + 0.5) * S.c, y = S.by + (((i / P.cols) | 0) + 0.5) * S.c;
        g.float(x, y - S.c * 0.3, '✗', { color: '#ff5d6c', size: 26 });
        if (S.drag) S.drag.stop = true;             // טעות עוצרת את הגרירה
        hud(g);
      }
      return true;
    }
    if (act === 'mark') { if (v !== 0) return false; S.cell[i] = 2; S.pop[i] = 0.6; g.sfx('tick'); return true; }
    if (act === 'unmark') { if (v !== 2) return false; S.cell[i] = 0; g.sfx('tick'); return true; }
    return false;
  }
  function lineDone(S, y, isRow) {
    const P = S.P, n = isRow ? P.cols : P.rows;
    for (let k = 0; k < n; k++) { const i = isRow ? y * P.cols + k : k * P.cols + y; if (P.sol[i] && S.cell[i] !== 1) return false; }
    return true;
  }
  function checkLines(g, i) {
    const S = g.s, P = S.P, x = i % P.cols, y = (i / P.cols) | 0;
    const mark = (isRow, k) => {
      const n = isRow ? P.cols : P.rows;
      for (let j = 0; j < n; j++) { const c = isRow ? k * P.cols + j : j * P.cols + k; if (S.cell[c] === 0) S.cell[c] = 4; }
    };
    if (!S.rowDone[y] && lineDone(S, y, true)) { S.rowDone[y] = 1; mark(true, y); g.sfx('pop', { p: 1.2 }); }
    if (!S.colDone[x] && lineDone(S, x, false)) { S.colDone[x] = 1; mark(false, x); g.sfx('pop', { p: 1.35 }); }
  }
  function hint(g) {
    const S = g.s, P = S.P;
    if (S.won) return;
    // משבצת נכונה בשורה הכי קרובה להיגמר
    let best = -1, bs = 1e9;
    for (let i = 0; i < S.N; i++) {
      if (!P.sol[i] || S.cell[i] === 1) continue;
      const y = (i / P.cols) | 0;
      let left = 0;
      for (let k = 0; k < P.cols; k++) { const j = y * P.cols + k; if (P.sol[j] && S.cell[j] !== 1) left++; }
      if (left < bs) { bs = left; best = i; }
    }
    if (best < 0) return;
    S.hints++;
    S.cell[best] = 0;
    apply(g, best, 'fill');
    g.sfx('power');
    const x = S.bx + (best % P.cols + 0.5) * S.c, y = S.by + (((best / P.cols) | 0) + 0.5) * S.c;
    g.burst(x, y, { n: 14, color: ['#ffe066', '#ffffff', '#7fd3ff'], speed: 2.4, life: 26, gravity: 0 });
    hud(g);
  }
  function win(g) {
    const S = g.s;
    S.won = true; S.winT = 0; S.kbd = false; S.drag = null;
    const bad = S.mistakes + S.hints;
    const stars = bad === 0 ? 3 : bad <= 2 ? 2 : 1;
    if (!g.demo) {
      g.sfx('win');
      g.completeLevel(stars, { text: g.t('result', { m: S.mistakes, h: S.hints }), delay: 1500 });
    }
  }
  function press(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (b.id === 'restart') { g.sfx('click'); g.start(g.level); }
    else if (b.id === 'hint') hint(g);
    else if (b.id === 'mode') { S.markMode = !S.markMode; g.sfx('click'); }
  }
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level], [g.t('mistakes'), S.mistakes, S.mistakes ? '#ff7a85' : null], [g.t('left'), S.P.total - S.filled]]);
  }

  function stepWorld(g, S) {
    S.t++;
    if (S.intro < 99) S.intro++;
    for (let i = 0; i < S.N; i++) if (S.pop[i] > 0) S.pop[i] = Math.max(0, S.pop[i] - 0.07);
    if (S.shakeT > 0) S.shakeT--;
    if (S.won) {
      S.winT++;
      if (S.winT === 40 && !g.demo) {
        g.flash('#ffffff', 0.25);
        for (let k = 0; k < 6; k++) g.burst(S.bx + Math.random() * S.bw, S.by + Math.random() * S.bh, { n: 12, color: ['#ffd93d', '#ff7ab8', '#7fd3ff', '#45c45a'], speed: 3.5, life: 46, gravity: 0.08, shape: 'square', size: 5 });
      }
    }
  }
  function botStep(g) {
    const S = g.s, P = S.P;
    if (S.won || ++S.botT < 3) return;
    S.botT = 0;
    for (let i = 0; i < S.N; i++) if (P.sol[i] && S.cell[i] !== 1) { S.cur = i; if (S.cell[i] === 2) apply(g, i, 'unmark'); apply(g, i, 'fill'); return; }
  }

  // =================== ציור ===================
  function drawDesk(g, ctx, W, H) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#2f6f73'); gr.addColorStop(1, '#1d4a52');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.09;
    for (let y = 0; y < H; y += 24) for (let x = (y / 24) % 2 ? 12 : 0; x < W; x += 24) { ctx.fillStyle = (x + y) % 48 ? '#ffffff' : '#000000'; ctx.fillRect(x, y, 10, 10); }
    ctx.globalAlpha = 1;
  }
  function paperRect(g, ctx, x, y, w, h) {
    g.rr(ctx, x + 6, y + 10, w, h, 14); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    g.rr(ctx, x, y, w, h, 14); ctx.fillStyle = '#fbf6e9'; ctx.fill();
  }
  function cellColor(S, i) {
    const P = S.P;
    if (!S.won) return '#3c4a6b';
    const gx = i % P.cols, gy = (i / P.cols) | 0, ph = (S.winT - (gx + gy) * 2) / 10;
    return ph >= 1 ? P.col[i] : ph <= 0 ? '#3c4a6b' : mix('#3c4a6b', P.col[i], ph);
  }
  function mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = s => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  }
  function drawGrid(g, ctx, S) {
    const P = S.P, c = S.c, cw = S.cw;
    const mr = Math.max(...P.rc.map(v => v.length)), mc = Math.max(...P.cc.map(v => v.length));
    const ox = S.bx - mr * cw, oy = S.by - mc * cw;
    const sh = S.shakeT > 0 ? Math.sin(S.shakeT * 1.6) * 3 : 0;
    ctx.save(); ctx.translate(sh, 0);
    paperRect(g, ctx, ox - 10, oy - 10, S.bw + mr * cw + 20, S.bh + mc * cw + 20);
    // רצועות רמזים
    for (let y = 0; y < P.rows; y++) if (y % 2 === 0) { ctx.fillStyle = 'rgba(120,150,200,.12)'; ctx.fillRect(ox - 4, S.by + y * c, mr * cw + 2, c); }
    for (let x = 0; x < P.cols; x++) if (x % 2 === 0) { ctx.fillStyle = 'rgba(120,150,200,.12)'; ctx.fillRect(S.bx + x * c, oy - 4, c, mc * cw + 2); }
    const hv = g.state === 'play' && !S.won ? (S.kbd ? S.cur : S.hover) : -1;
    if (hv >= 0) {
      ctx.fillStyle = 'rgba(255,200,60,.22)';
      ctx.fillRect(ox - 4, S.by + ((hv / P.cols) | 0) * c, mr * cw + S.bw + 4, c);
      ctx.fillRect(S.bx + (hv % P.cols) * c, oy - 4, c, mc * cw + S.bh + 4);
    }
    // רמזים
    const fs = Math.min(22, Math.max(12, cw * 0.78));
    for (let y = 0; y < P.rows; y++) {
      const cl = P.rc[y], done = S.rowDone[y];
      cl.forEach((v, k) => g.text(ctx, String(v), S.bx - (cl.length - k - 0.5) * cw - 3, S.by + (y + 0.5) * c + 1, { size: fs, weight: 900, color: done ? '#b8b2a0' : '#2b3550', dir: 'ltr' }));
    }
    for (let x = 0; x < P.cols; x++) {
      const cl = P.cc[x], done = S.colDone[x];
      cl.forEach((v, k) => g.text(ctx, String(v), S.bx + (x + 0.5) * c, S.by - (cl.length - k - 0.5) * cw - 3, { size: fs, weight: 900, color: done ? '#b8b2a0' : '#2b3550', dir: 'ltr' }));
    }
    // משבצות
    ctx.fillStyle = '#ffffff'; ctx.fillRect(S.bx, S.by, S.bw, S.bh);
    for (let i = 0; i < S.N; i++) {
      const gx = i % P.cols, gy = (i / P.cols) | 0, x = S.bx + gx * c, y = S.by + gy * c, v = S.cell[i];
      let sc = 1;
      if (S.intro < 99) { const u = Math.max(0, Math.min(1, (S.intro - (gx + gy) * 1.2) / 12)); sc = u; }
      if (v === 1) {
        const p = 1 + Math.sin(S.pop[i] * Math.PI) * 0.15, m = c * (1 - p) / 2 + 1;
        ctx.fillStyle = cellColor(S, i);
        g.rr(ctx, x + m, y + m, c - 2 * m, c - 2 * m, Math.max(2, c * 0.12)); ctx.fill();
        if (!S.won || S.winT < 60) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x + m + 2, y + m + 2, (c - 2 * m) * 0.5, Math.max(2, c * 0.1)); }
      } else if (v === 2 || v === 4 || v === 3) {
        if (S.won && v !== 3) continue;
        const k = c * 0.26 * (v === 3 ? 1.15 : 1) * sc;
        ctx.strokeStyle = v === 3 ? '#e8434f' : v === 4 ? 'rgba(130,140,170,.45)' : '#7b86a8';
        ctx.lineWidth = v === 3 ? Math.max(3, c * 0.1) : Math.max(2, c * 0.07); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x + c / 2 - k, y + c / 2 - k); ctx.lineTo(x + c / 2 + k, y + c / 2 + k); ctx.moveTo(x + c / 2 + k, y + c / 2 - k); ctx.lineTo(x + c / 2 - k, y + c / 2 + k); ctx.stroke();
      }
    }
    // קווי רשת (עבים כל 5)
    if (!(S.won && S.winT > 70)) {
      const fade = S.won ? Math.max(0, 1 - (S.winT - 40) / 30) : 1;
      ctx.globalAlpha = fade;
      for (let x = 0; x <= P.cols; x++) { ctx.strokeStyle = x % 5 === 0 || x === P.cols ? '#4a5576' : '#c9cfdd'; ctx.lineWidth = x % 5 === 0 || x === P.cols ? 2.4 : 1; ctx.beginPath(); ctx.moveTo(S.bx + x * c, S.by); ctx.lineTo(S.bx + x * c, S.by + S.bh); ctx.stroke(); }
      for (let y = 0; y <= P.rows; y++) { ctx.strokeStyle = y % 5 === 0 || y === P.rows ? '#4a5576' : '#c9cfdd'; ctx.lineWidth = y % 5 === 0 || y === P.rows ? 2.4 : 1; ctx.beginPath(); ctx.moveTo(S.bx, S.by + y * c); ctx.lineTo(S.bx + S.bw, S.by + y * c); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    if (S.kbd && g.state === 'play' && !S.won) {
      const x = S.bx + (S.cur % P.cols) * c, y = S.by + ((S.cur / P.cols) | 0) * c;
      ctx.strokeStyle = '#ff9a2e'; ctx.lineWidth = 4; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(S.t * 0.2);
      ctx.strokeRect(x + 2, y + 2, c - 4, c - 4); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function drawThumb(g, ctx, S) {
    const r = S.thumb, P = S.P, k = r.s / Math.max(P.rows, P.cols);
    g.rr(ctx, r.x - 8, r.y - 8 + 5, r.s + 16, r.s + 16, 14); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    g.rr(ctx, r.x - 8, r.y - 8, r.s + 16, r.s + 16, 14); ctx.fillStyle = '#c98d4b'; ctx.fill();
    ctx.fillStyle = '#fbf6e9'; ctx.fillRect(r.x, r.y, r.s, r.s);
    const ox = r.x + (r.s - P.cols * k) / 2, oy = r.y + (r.s - P.rows * k) / 2;
    for (let i = 0; i < S.N; i++) if (S.cell[i] === 1) { ctx.fillStyle = S.won ? cellColor(S, i) : '#3c4a6b'; ctx.fillRect(ox + (i % P.cols) * k, oy + ((i / P.cols) | 0) * k, k + 0.5, k + 0.5); }
  }
  function drawIcon(g, ctx, id, x, y, s, col, S) {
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
    } else if (id === 'mode') {
      // שני חצאים: מברשת צובעת או X, החצי הפעיל מואר
      const on = S && S.markMode;
      ctx.globalAlpha = on ? 0.35 : 1;
      g.rr(ctx, -s * 0.42, -s * 0.2, s * 0.36, s * 0.36, s * 0.06); ctx.fillStyle = '#3c4a6b'; ctx.fill();
      ctx.globalAlpha = on ? 1 : 0.35;
      ctx.strokeStyle = '#e8434f'; ctx.lineWidth = s * 0.08;
      ctx.beginPath(); ctx.moveTo(s * 0.08, -s * 0.18); ctx.lineTo(s * 0.4, s * 0.14); ctx.moveTo(s * 0.4, -s * 0.18); ctx.lineTo(s * 0.08, s * 0.14); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = col;
      g.rr(ctx, (on ? s * 0.06 : -s * 0.44) , s * 0.26, s * 0.38, s * 0.06, s * 0.03); ctx.fill();
    }
    ctx.restore();
  }
  function drawButton(g, ctx, S, b) {
    const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 4 : 0;
    g.rr(ctx, b.x, b.y + 6, b.w, b.h, 20); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    g.rr(ctx, b.x, b.y + dy, b.w, b.h, 20);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#ffffff' : '#fff8ea'); gr.addColorStop(1, hot ? '#f0e2c4' : '#e6d5b0');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3; ctx.stroke();
    drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 6), b.w * 0.62, '#5a4320', S);
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 12 + dy, { size: 14, weight: 800, color: '#8a6a3a' });
  }

  const T = {
    he: { title: 'תמונות נסתרות', help: ['המספרים ליד כל שורה ועמודה אומרים כמה משבצות רצופות צבועות בה', 'צבע את המשבצות הנכונות כדי לחשוף ציור צבעוני. צביעה לא נכונה היא טעות', 'קליק ימני או מצב X מסמנים משבצת ריקה. מקלדת: חצים, רווח צובע, X מסמן, H רמז'], helpTouch: ['המספרים ליד כל שורה ועמודה אומרים כמה משבצות רצופות צבועות בה', 'צבע את המשבצות הנכונות כדי לחשוף ציור צבעוני. אפשר לגרור', 'כפתור ה-X מחליף בין צביעה לסימון משבצות ריקות'], mistakes: 'טעויות', left: 'נשארו', result: 'טעויות: {m} · רמזים: {h}' },
    en: { title: 'Hidden Pixels', help: ['The numbers by each row and column tell how many cells in a row are painted there', 'Paint the right cells to reveal a colourful picture. A wrong cell counts as a mistake', 'Right-click or X mode marks an empty cell. Keys: arrows, Space paints, X marks, H hint'], helpTouch: ['The numbers by each row and column tell how many cells in a row are painted there', 'Paint the right cells to reveal a colourful picture. You can drag', 'The X button switches between painting and marking empty cells'], mistakes: 'Mistakes', left: 'Left', result: 'Mistakes: {m} · Hints: {h}' },
    ar: { title: 'البكسلات المخفية', help: ['الأرقام بجانب كل صف وعمود تخبرك كم خلية متتالية ملوّنة فيه', 'لوّن الخلايا الصحيحة لتكشف صورة ملوّنة. الخلية الخاطئة تُحسب خطأ', 'النقر الأيمن أو وضع X يضع علامة على خلية فارغة. المفاتيح: الأسهم، المسافة للتلوين، X للعلامة، H تلميح'], helpTouch: ['الأرقام بجانب كل صف وعمود تخبرك كم خلية متتالية ملوّنة فيه', 'لوّن الخلايا الصحيحة لتكشف صورة ملوّنة. يمكنك السحب', 'زر X يبدّل بين التلوين ووضع علامة على الخلايا الفارغة'], mistakes: 'الأخطاء', left: 'المتبقي', result: 'الأخطاء: {m} · التلميحات: {h}' },
    es: { title: 'Píxeles ocultos', help: ['Los números de cada fila y columna dicen cuántas casillas seguidas se pintan', 'Pinta las casillas correctas para revelar un dibujo. Una casilla errónea es un fallo', 'Clic derecho o modo X marca una casilla vacía. Teclas: flechas, Espacio pinta, X marca, H pista'], helpTouch: ['Los números de cada fila y columna dicen cuántas casillas seguidas se pintan', 'Pinta las casillas correctas para revelar un dibujo. Puedes arrastrar', 'El botón X cambia entre pintar y marcar casillas vacías'], mistakes: 'Fallos', left: 'Faltan', result: 'Fallos: {m} · Pistas: {h}' },
    fr: { title: 'Pixels cachés', help: ['Les nombres de chaque ligne et colonne disent combien de cases à la suite sont peintes', 'Peins les bonnes cases pour révéler un dessin. Une mauvaise case compte comme erreur', 'Clic droit ou mode X marque une case vide. Clavier : flèches, Espace peint, X marque, H indice'], helpTouch: ['Les nombres de chaque ligne et colonne disent combien de cases à la suite sont peintes', 'Peins les bonnes cases pour révéler un dessin. Tu peux glisser', 'Le bouton X alterne entre peindre et marquer les cases vides'], mistakes: 'Erreurs', left: 'Reste', result: 'Erreurs : {m} · Indices : {h}' },
    pt: { title: 'Pixels escondidos', help: ['Os números de cada linha e coluna dizem quantas casas seguidas são pintadas', 'Pinte as casas certas para revelar um desenho. Uma casa errada conta como erro', 'Clique direito ou modo X marca uma casa vazia. Teclas: setas, Espaço pinta, X marca, H dica'], helpTouch: ['Os números de cada linha e coluna dizem quantas casas seguidas são pintadas', 'Pinte as casas certas para revelar um desenho. Dá para arrastar', 'O botão X troca entre pintar e marcar casas vazias'], mistakes: 'Erros', left: 'Faltam', result: 'Erros: {m} · Dicas: {h}' },
    ru: { title: 'Тайные пиксели', help: ['Числа у каждой строки и столбца говорят, сколько клеток подряд там закрашено', 'Закрась правильные клетки, чтобы открыть цветную картинку. Неверная клетка — ошибка', 'Правая кнопка или режим X ставит крестик. Клавиши: стрелки, пробел красит, X крестик, H подсказка'], helpTouch: ['Числа у каждой строки и столбца говорят, сколько клеток подряд там закрашено', 'Закрась правильные клетки, чтобы открыть цветную картинку. Можно вести пальцем', 'Кнопка X переключает между закрашиванием и крестиками'], mistakes: 'Ошибки', left: 'Осталось', result: 'Ошибок: {m} · Подсказок: {h}' },
    de: { title: 'Versteckte Pixel', help: ['Die Zahlen an jeder Zeile und Spalte sagen, wie viele Felder am Stück bemalt sind', 'Male die richtigen Felder aus und decke ein buntes Bild auf. Ein falsches Feld ist ein Fehler', 'Rechtsklick oder X-Modus markiert ein leeres Feld. Tasten: Pfeile, Leertaste malt, X markiert, H Tipp'], helpTouch: ['Die Zahlen an jeder Zeile und Spalte sagen, wie viele Felder am Stück bemalt sind', 'Male die richtigen Felder aus und decke ein buntes Bild auf. Du kannst ziehen', 'Die X-Taste wechselt zwischen Malen und Markieren leerer Felder'], mistakes: 'Fehler', left: 'Übrig', result: 'Fehler: {m} · Tipps: {h}' },
  };

  const KEYMOVE = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowRight: [1, 0], KeyD: [1, 0], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0] };
  let demoT = 0;

  GK.register('pixel-logic', {
    get w() { return portrait() ? 600 : 800; },
    get h() { return portrait() ? 860 : 600; },
    bg: '#1d4a52', accent: '#ffd93d',
    levels: LEVELS,
    text: T,

    init(g) {
      if (g.demo) {
        g.s = makeState(g, puzzle(19), true);
        demoT = 0;
        return;
      }
      g.s = makeState(g, puzzle(g.level - 1), false);
      hud(g);
    },
    step(g) {
      const S = g.s;
      if (S.pressT > 0) S.pressT--;
      stepWorld(g, S);
    },
    idle(g) {
      const S = g.s;
      if (!S) return;
      stepWorld(g, S);
      // בתפריט: הציור נצבע לבד
      if (g.state === 'menu' && !S.won && ++demoT % 6 === 0) {
        for (let i = 0; i < S.N; i++) if (S.P.sol[i] && S.cell[i] !== 1) { S.cell[i] = 1; S.filled++; S.pop[i] = 1; if (S.filled === S.P.total) { S.won = true; S.winT = 0; } break; }
      }
      if (g.state === 'menu' && S.won && S.winT > 400) g.s = makeState(g, puzzle(18 + Math.floor(Math.random() * 8)), true);
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code, P = S.P;
      if (S.won) return;
      const mv = KEYMOVE[c];
      if (mv) {
        if (!S.kbd) { S.kbd = true; return; }
        const x = S.cur % P.cols + mv[0], y = ((S.cur / P.cols) | 0) + mv[1];
        if (x >= 0 && y >= 0 && x < P.cols && y < P.rows) {
          S.cur = y * P.cols + x;
          if (g.key('Space') || g.key('Enter')) apply(g, S.cur, 'fill', { drag: true });
          else g.sfx('tick');
        }
        return;
      }
      if (e.repeat) return;
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') {
        if (!S.kbd) { S.kbd = true; return; }
        if (S.markMode) apply(g, S.cur, S.cell[S.cur] === 2 ? 'unmark' : 'mark'); else apply(g, S.cur, 'fill');
      } else if (c === 'KeyX') {
        if (!S.kbd) S.kbd = true;
        apply(g, S.cur, S.cell[S.cur] === 2 ? 'unmark' : 'mark');
      } else if (c === 'KeyM' || c === 'Tab') press(g, S.btns[0]);
      else if (c === 'KeyH') press(g, S.btns[1]);
      else if (c === 'KeyR') press(g, S.btns[2]);
    },
    onPointer(g, type, p) {
      const S = g.s, P = S.P;
      if (type === 'move') {
        const i = cellAt(S, p.x, p.y);
        S.hover = p.kind === 'touch' && !S.drag ? -1 : i;
        const b = btnAt(S, p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        if (p.kind === 'mouse') S.kbd = false;
        const D = S.drag;
        if (D && p.down && i >= 0 && !D.stop && i !== D.last) {
          // גרירה ננעלת לשורה או לעמודה של המשבצת הראשונה
          const sx = D.start % P.cols, sy = (D.start / P.cols) | 0, x = i % P.cols, y = (i / P.cols) | 0;
          if (!D.axis && (x !== sx || y !== sy)) D.axis = Math.abs(x - sx) >= Math.abs(y - sy) ? 'x' : 'y';
          const j = D.axis === 'x' ? sy * P.cols + x : D.axis === 'y' ? y * P.cols + sx : i;
          D.last = i;
          apply(g, j, D.act, { drag: true });
        }
        return;
      }
      if (type === 'up') { S.drag = null; return; }
      if (type !== 'down') return;
      const b = btnAt(S, p.x, p.y);
      if (b) { press(g, b); return; }
      const i = cellAt(S, p.x, p.y);
      if (i < 0 || S.won) return;
      S.cur = i;
      const v = S.cell[i];
      let act;
      if (p.button === 2 || S.markMode) act = v === 2 ? 'unmark' : 'mark';
      else act = v === 2 ? 'unmark' : 'fill';
      S.drag = { start: i, last: i, act, axis: null, stop: false };
      apply(g, i, act);
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawDesk(g, ctx, g.W, g.H);
      drawGrid(g, ctx, S);
      if (!g.demo) {
        drawThumb(g, ctx, S);
        for (const b of S.btns) drawButton(g, ctx, S, b);
      }
    },

    cover(ctx, w, h, k) {
      drawDesk(k, ctx, w, h);
      const S = makeState({ W: 600, H: 520 }, puzzle(19), true);
      S.bx += 40; S.by += 10;
      for (let i = 0; i < S.N; i++) if (S.P.sol[i] && (i % S.P.cols) < 7) S.cell[i] = 1; else if (!S.P.sol[i] && (i % 3 === 0)) S.cell[i] = 2;
      S.won = true; S.winT = 52;
      drawGrid(k, ctx, S);
      // הציור הגמור לצד הלוח
      const P = puzzle(23), px = 690, py = 150, ps = 22;
      ctx.save(); ctx.translate(px, py); ctx.rotate(0.08);
      paperRect(k, ctx, -16, -16, P.cols * ps + 32, P.rows * ps + 32);
      for (let i = 0; i < P.rows * P.cols; i++) if (P.sol[i]) { ctx.fillStyle = P.col[i]; k.rr(ctx, (i % P.cols) * ps + 1, ((i / P.cols) | 0) * ps + 1, ps - 2, ps - 2, 3); ctx.fill(); }
      ctx.restore();
      // עיפרון
      ctx.save(); ctx.translate(640, 470); ctx.rotate(-0.6);
      ctx.fillStyle = '#ffd93d'; ctx.fillRect(0, -10, 160, 20);
      ctx.fillStyle = '#ff7ab8'; ctx.fillRect(160, -10, 22, 20);
      ctx.fillStyle = '#f2c48d'; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-28, 0); ctx.lineTo(0, 10); ctx.fill();
      ctx.fillStyle = '#2b2b3a'; ctx.beginPath(); ctx.moveTo(-18, -3.6); ctx.lineTo(-28, 0); ctx.lineTo(-18, 3.6); ctx.fill();
      ctx.restore();
    },

    dev: { ART, puzzle, cluesOf, LEVELS },
  });
})();
