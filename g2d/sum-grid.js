// ============================================================
//  תשבץ סכומים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  חידת "סכומים צולבים" (מכניקה ידועה, נחלת הכלל): ממלאים ספרות 1–9 במשבצות הלבנות
//  כך שכל רצף לרוחב או לאורך מסתכם במספר שכתוב בתחילתו, בלי ספרה שחוזרת באותו רצף.
//  36 לוחות בשלושה גדלים (5×5, 7×7, 9×9). הלוחות נוצרו מראש במחולל (tools/b2f/kakuro-gen.js)
//  ונבדקו שיש להם פתרון יחיד שמגיעים אליו בהיגיון בלבד — בלי ניחושים: לכל רצף בודקים אילו
//  צירופים של ספרות שונות נותנים את הסכום, ומצמצמים עד שבכל משבצת נשארת ספרה אחת.
//  אותה בדיקה רצה גם כאן, ובעזרתה הרמז תמיד ממלא את המשבצת שהכי קל להסיק.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const U = GK.U;
  const BOARDS = {s:["########16##789#392##16##","########98##241#438##51##","########96##962#987##82##","######9873#7921#13###46##","########52###81#7593#9865","######8321#9872#41###72##","######81###9572#6241###95","########62##684#425##81##","########17###68#1426#2879","######89###1869#2413###28","######61###8349#7214###38","########31###87#5123#9572"],m:["###########217#39#829#5817#####2148#123#79#289###","##########84###87915##51#289#241#16##24168###25##","########15#34##89#18##5829#####1243##13#18##79#39","#########89#57##96234##521#####548##98736##81#59#","#########497####96318##68#79#15#74##38712####968#","########124####97826##86#74###97#89##42713####937","########13##28#493#89###9815#2473###35#219#12##38","#########125###68479##52##49#14##31##38926###281#","###########986###9513#721#62#21#895#8429###934###","#########39#####48139#91#928#652#12#87916#####89#","##########912##96784##87#315#513#38##28659##894##","##########53###71328##896#53#64#291##31562###29##"],l:["##########968###26#815##218###95#879####1293###9783####582#98###241##123#12###289","##########21##639##13##978##89#384####591#92###75#984####135#57##721##79##968##35","############16##95#9867#287#214#157####298#######598####938#182#641#1298#12##93##","#############28#####9217####831#1532#98#42793#12973#85#3189#871####1892#####29###","#############52978####21453###86#61##1697##46#84##1598##39#29###71549####92768###","##########82#793###21#4751##9861#978###721#27#68#827###793#3942##3256#31###124#97","##########86###61##917#798##124#124###8965#######9386###485#928##152#213##21###89","##########72##23###315#48###938#6245###413#89#21#918###9257#562###38#694###12##81","##########92####19#89##7245##31#9658##1296#######3295##7148#87##8396##21#97####98","#############85#52##7891#89##154#913####1962###6238####896#128##17#1239##24#93###","##########928###68#5368#915#85#97826#21#15#######69#97#96174#52#896#8174#62###689","###########27###85##39#2397###69847##9521##59#31##8346##73541###8924#58##12###26#"]};
  const LIST = [].concat(BOARDS.s, BOARDS.m, BOARDS.l);
  const LEVELS = LIST.length;
  const BTN = [{ id: 'hint', x: W - 74, y: 14, w: 60, h: 60, key: 'H' }, { id: 'restart', x: W - 142, y: 14, w: 60, h: 60, key: 'R' }];
  const PAD = { x: 590, y: 92, s: 62, gap: 7 };

  // ----- צירופים: COMBOS[אורך][סכום] = רשימת מסכות של ספרות שונות -----
  const POP = [];
  for (let m = 0; m < 1024; m++) { let c = 0; for (let k = m; k; k >>= 1) c += k & 1; POP.push(c); }
  const COMBOS = [];
  for (let l = 0; l <= 9; l++) { COMBOS.push([]); for (let s = 0; s <= 45; s++) COMBOS[l].push([]); }
  for (let m = 0; m < 1024; m += 2) { let s = 0; for (let d = 1; d <= 9; d++) if (m >> d & 1) s += d; COMBOS[POP[m]][s].push(m); }
  const digitsOf = m => { const a = []; for (let d = 1; d <= 9; d++) if (m >> d & 1) a.push(d); return a; };

  // ----- פענוח לוח -----
  function parse(str) {
    const n = Math.round(Math.sqrt(str.length)), wh = new Uint8Array(n * n), sol = new Int8Array(n * n), cells = [];
    for (let i = 0; i < n * n; i++) if (str[i] !== '#') { wh[i] = 1; sol[i] = +str[i]; cells.push(i); }
    const runs = [], runOf = [new Int16Array(n * n).fill(-1), new Int16Array(n * n).fill(-1)];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const c = y * n + x;
      if (wh[c]) continue;
      if (x + 1 < n && wh[c + 1]) { const cs = []; for (let k = x + 1; k < n && wh[y * n + k]; k++) cs.push(y * n + k); runs.push({ clue: c, dir: 0, cells: cs }); }
      if (y + 1 < n && wh[c + n]) { const cs = []; for (let k = y + 1; k < n && wh[k * n + x]; k++) cs.push(k * n + x); runs.push({ clue: c, dir: 1, cells: cs }); }
    }
    runs.forEach((r, i) => { r.sum = r.cells.reduce((s, c) => s + sol[c], 0); for (const c of r.cells) runOf[r.dir][c] = i; });
    const B = { n, wh, sol, cells, runs, runOf };
    B.order = logic(B).order;
    return B;
  }
  // ----- ההיגיון: לכל רצף, אילו ספרות אפשריות בכל משבצת (לפי כל הצירופים שמתאימים) -----
  function canMatch(cs, cand, skip, mask) {
    const L = cs.length;
    const rec = (i, m) => {
      if (i === L) return true;
      if (i === skip) return rec(i + 1, m);
      const o = cand[cs[i]] & m;
      for (let d = 1; d <= 9; d++) if ((o >> d & 1) && rec(i + 1, m & ~(1 << d))) return true;
      return false;
    };
    return rec(0, mask);
  }
  function logic(B) {
    const N = B.n * B.n, cand = new Int16Array(N), order = new Int16Array(N).fill(99);
    for (const c of B.cells) cand[c] = 0x3FE;
    let pass = 0, changed = true;
    while (changed && pass < 60) {
      changed = false; pass++;
      for (const run of B.runs) {
        const cs = run.cells, L = cs.length, allow = new Int16Array(L);
        for (const m of COMBOS[L][run.sum]) {
          let ok = true;
          for (let i = 0; i < L; i++) if (!(cand[cs[i]] & m)) { ok = false; break; }
          if (!ok) continue;
          for (let i = 0; i < L; i++) {
            const ds = cand[cs[i]] & m & ~allow[i];
            for (let d = 1; d <= 9; d++) if ((ds >> d & 1) && canMatch(cs, cand, i, m & ~(1 << d))) allow[i] |= 1 << d;
          }
        }
        for (let i = 0; i < L; i++) {
          const nv = cand[cs[i]] & allow[i];
          if (nv !== cand[cs[i]]) { cand[cs[i]] = nv; changed = true; if (POP[nv] === 1 && order[cs[i]] === 99) order[cs[i]] = pass; }
        }
      }
    }
    return { cand, order, solved: B.cells.every(c => POP[cand[c]] === 1 && (cand[c] >> B.sol[c] & 1)) };
  }

  // ----- מצב משחק -----
  function makeState(g, B) {
    const n = B.n, N = n * n;
    const S = {
      B, n, val: new Int8Array(N), notes: new Int16Array(N), sel: B.cells[0], notesMode: false,
      hints: 0, time: 0, won: false, winT: 0, t: 0, botT: 0, hoverBtn: null, hoverPad: -1, press: null, pressT: 0,
      pop: new Float32Array(N), flash: new Float32Array(N), runDone: new Uint8Array(B.runs.length), intro: 0,
    };
    const cs = Math.floor(Math.min(96, 540 / n));
    S.cs = cs; S.bw = cs * n;
    S.bx = Math.round(18 + (548 - S.bw) / 2); S.by = Math.round(30 + (540 - S.bw) / 2);
    return S;
  }
  const cellAt = (S, x, y) => {
    const cx = Math.floor((x - S.bx) / S.cs), cy = Math.floor((y - S.by) / S.cs);
    if (cx < 0 || cy < 0 || cx >= S.n || cy >= S.n) return -1;
    return cy * S.n + cx;
  };
  const btnAt = (x, y) => BTN.find(b => x >= b.x - 5 && x <= b.x + b.w + 5 && y >= b.y - 5 && y <= b.y + b.h + 5) || null;
  // לוח המספרים: 0..8 = הספרות, 9 = מחיקה, 10 = מצב הערות
  function padRect(k) {
    if (k < 9) return { x: PAD.x + (k % 3) * (PAD.s + PAD.gap), y: PAD.y + Math.floor(k / 3) * (PAD.s + PAD.gap), w: PAD.s, h: PAD.s };
    const w = (PAD.s * 3 + PAD.gap * 2 - PAD.gap) / 2;
    return { x: PAD.x + (k - 9) * (w + PAD.gap), y: PAD.y + 3 * (PAD.s + PAD.gap), w, h: 50 };
  }
  const padAt = (x, y) => { for (let k = 0; k < 11; k++) { const r = padRect(k); if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return k; } return -1; };

  // ----- מצב הרצפים -----
  function runState(S, r) {
    const run = S.B.runs[r];
    let sum = 0, full = true, seen = 0, dup = false;
    for (const c of run.cells) {
      const v = S.val[c];
      if (!v) { full = false; continue; }
      if (seen >> v & 1) dup = true;
      seen |= 1 << v; sum += v;
    }
    return { sum, full, dup, over: sum > run.sum || (full && sum !== run.sum), ok: full && !dup && sum === run.sum, used: seen };
  }
  function isDup(S, c) {
    const v = S.val[c];
    if (!v) return false;
    for (const d of [0, 1]) { const r = S.B.runOf[d][c]; if (r < 0) continue; for (const o of S.B.runs[r].cells) if (o !== c && S.val[o] === v) return true; }
    return false;
  }

  // ----- פעולות -----
  function setDigit(g, d) {
    const S = g.s, c = S.sel;
    if (S.won || c < 0 || !S.B.wh[c]) return;
    if (S.notesMode && d > 0) {
      S.notes[c] ^= 1 << d;
      g.sfx('tick');
      return;
    }
    if (S.val[c] === d) d = 0;
    S.val[c] = d;
    if (d) { S.notes[c] = 0; S.pop[c] = 1; g.tone({ f: 380 + d * 45, dur: 0.07, type: 'triangle', vol: 0.12 }); }
    else g.sfx('tick');
    if (d && isDup(S, c)) { g.sfx('error'); }
    checkRuns(g);
  }
  function checkRuns(g) {
    const S = g.s;
    let all = true;
    S.B.runs.forEach((run, r) => {
      const st = runState(S, r);
      if (!st.ok) all = false;
      if (st.ok && !S.runDone[r]) {
        S.runDone[r] = 1;
        for (const c of run.cells) S.flash[c] = 1;
        if (!g.demo) g.sfx('coin', { p: 0.9 + Math.min(0.5, r * 0.02) });
      } else if (!st.ok) S.runDone[r] = 0;
    });
    if (all) win(g);
  }
  function win(g) {
    const S = g.s;
    if (S.won) return;
    S.won = true; S.winT = 0;
    const stars = S.hints === 0 ? 3 : S.hints <= 2 ? 2 : 1;
    if (!g.demo) g.completeLevel(stars, { text: g.t('result', { t: clock(S.time), h: S.hints }), delay: 1500 });
  }
  // המשבצת הבאה שההיגיון פותר: הכי מוקדמת בסדר, מתוך אלה שעוד לא נכונות
  function nextCell(S) {
    let best = -1;
    for (const c of S.B.cells) {
      if (S.val[c] === S.B.sol[c]) continue;
      if (best < 0 || S.B.order[c] < S.B.order[best]) best = c;
    }
    return best;
  }
  function hint(g) {
    const S = g.s;
    if (S.won) return;
    const mo = minOrder(S);
    const c = S.sel >= 0 && S.B.wh[S.sel] && S.val[S.sel] !== S.B.sol[S.sel] && S.B.order[S.sel] <= mo ? S.sel : nextCell(S);
    if (c < 0) return;
    S.sel = c; S.hints++;
    const was = S.notesMode;
    S.notesMode = false; S.val[c] = 0;
    setDigit(g, S.B.sol[c]);
    S.notesMode = was;
    g.sfx('power');
    const x = S.bx + (c % S.n + 0.5) * S.cs, y = S.by + (((c / S.n) | 0) + 0.5) * S.cs;
    g.burst(x, y, { n: 16, color: ['#fff6b0', '#ffd84d', '#ffffff'], speed: 3, life: 30, gravity: 0 });
    hud(g);
  }
  function minOrder(S) { let m = 99; for (const c of S.B.cells) if (S.val[c] !== S.B.sol[c] && S.B.order[c] < m) m = S.B.order[c]; return m; }
  function press(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (b.id === 'restart') { g.sfx('click'); g.start(g.level); }
    else hint(g);
  }
  function padPress(g, k) {
    const S = g.s;
    S.press = 'pad' + k; S.pressT = 8;
    if (k < 9) setDigit(g, k + 1);
    else if (k === 9) { if (S.notesMode && S.sel >= 0) { S.notes[S.sel] = 0; g.sfx('tick'); } else setDigit(g, 0); }
    else { S.notesMode = !S.notesMode; g.sfx('click'); }
  }
  const clock = t => { const s = Math.floor(t); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const sizeKey = n => (n <= 5 ? 'small' : n <= 7 ? 'medium' : 'large');
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level + ' · ' + g.t(sizeKey(S.n))], [g.t('time'), clock(S.time)], [g.t('hints'), S.hints]]);
  }
  function moveSel(S, dx, dy) {
    let x = S.sel % S.n, y = (S.sel / S.n) | 0;
    for (let k = 0; k < S.n; k++) {
      x += dx; y += dy;
      if (x < 0 || y < 0 || x >= S.n || y >= S.n) return false;
      if (S.B.wh[y * S.n + x]) { S.sel = y * S.n + x; return true; }
    }
    return false;
  }

  function stepWorld(g, S) {
    S.t++;
    if (S.intro < 80) S.intro++;
    if (S.pressT > 0) S.pressT--;
    for (let i = 0; i < S.n * S.n; i++) {
      if (S.pop[i] > 0) S.pop[i] = Math.max(0, S.pop[i] - 0.08);
      if (S.flash[i] > 0) S.flash[i] = Math.max(0, S.flash[i] - 0.03);
    }
    if (S.won) {
      S.winT++;
      if (S.winT % 24 === 6 && S.winT < 110) g.burst(U.rnd(S.bx, S.bx + S.bw), U.rnd(S.by, S.by + S.bw * 0.6), { n: 18, color: ['#ff5fa2', '#ffd23f', '#4cc9f0', '#7bd389'], speed: 4, life: 46, gravity: 0.1, shape: 'square', size: 6 });
    }
  }

  // ----- בוט: ממלא בכל פעם את המשבצת שההיגיון פותר ראשונה, דרך אותה בחירה והקלדה -----
  function botStep(g) {
    const S = g.s;
    if (!S || S.won || ++S.botT < (g.demo ? 30 : 8)) return;
    S.botT = 0;
    const c = nextCell(S);
    if (c < 0) return;
    S.sel = c;
    if (S.val[c] && S.val[c] !== S.B.sol[c]) S.val[c] = 0;
    const was = S.notesMode; S.notesMode = false;
    setDigit(g, S.B.sol[c]);
    S.notesMode = was;
  }

  // ----- ציור -----
  function drawBackdrop(ctx, w, h) {
    const gr = ctx.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#2bb3a3'); gr.addColorStop(1, '#1a7f86');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 197) % w, y = (i * 113) % h, s = 10 + (i % 4) * 6;
      ctx.save(); ctx.translate(x, y); ctx.rotate(i);
      if (i % 3 === 0) { ctx.fillRect(-s / 2, -2, s, 4); ctx.fillRect(-2, -s / 2, 4, s); }
      else if (i % 3 === 1) { ctx.fillRect(-s / 2, -2, s, 4); }
      else { U.circle(ctx, 0, 0, s / 3); ctx.fill(); }
      ctx.restore();
    }
  }
  function drawBoard(g, ctx, S, o) {
    o = o || {};
    const B = S.B, n = S.n, cs = S.cs;
    U.rr(ctx, S.bx - 10, S.by - 2, S.bw + 20, S.bw + 20, 16); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
    U.rr(ctx, S.bx - 10, S.by - 10, S.bw + 20, S.bw + 20, 16); ctx.fillStyle = '#123d4a'; ctx.fill();
    const selRuns = new Set();
    if (S.sel >= 0 && B.wh[S.sel] && !o.cover) for (const d of [0, 1]) { const r = B.runOf[d][S.sel]; if (r >= 0) selRuns.add(r); }
    const inSel = new Uint8Array(n * n);
    for (const r of selRuns) for (const c of B.runs[r].cells) inSel[c] = 1;
    const rs = B.runs.map((r, i) => runState(S, i));
    const fs = Math.round(cs * 0.56);
    for (let c = 0; c < n * n; c++) {
      const gx = c % n, gy = (c / n) | 0, x = S.bx + gx * cs, y = S.by + gy * cs;
      let sc = 1;
      if (S.intro < 80 && !o.cover) { const u = U.clamp((S.intro - (gx + gy) * 2.2) / 14, 0, 1); sc = u <= 0 ? 0.001 : U.ease.back(u); }
      ctx.save(); ctx.translate(x + cs / 2, y + cs / 2); ctx.scale(sc, sc);
      const h = cs / 2 - 1.5;
      if (!B.wh[c]) {
        const gr = ctx.createLinearGradient(0, -h, 0, h);
        gr.addColorStop(0, '#2c5f7a'); gr.addColorStop(1, '#1d4660');
        U.rr(ctx, -h, -h, h * 2, h * 2, cs * 0.1); ctx.fillStyle = gr; ctx.fill();
        // רמזים
        const ac = B.runs.find(r => r.clue === c && r.dir === 0), dn = B.runs.find(r => r.clue === c && r.dir === 1);
        if (ac || dn) {
          ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(-h + 3, -h + 3); ctx.lineTo(h - 3, h - 3); ctx.stroke();
          const tcol = r => { const st = rs[B.runs.indexOf(r)]; return st.ok ? '#8dffa8' : st.over || st.dup ? '#ff8d8d' : '#ffffff'; };
          const csz = Math.round(cs * 0.3);
          if (ac) { const hl = selRuns.has(B.runs.indexOf(ac)); g.text(ctx, String(ac.sum), h * 0.42, -h * 0.45, { size: csz, weight: 900, color: hl ? '#ffe066' : tcol(ac), dir: 'ltr' }); }
          if (dn) { const hl = selRuns.has(B.runs.indexOf(dn)); g.text(ctx, String(dn.sum), -h * 0.42, h * 0.48, { size: csz, weight: 900, color: hl ? '#ffe066' : tcol(dn), dir: 'ltr' }); }
        }
      } else {
        const sel = c === S.sel && !o.cover;
        let bg = sel ? '#ffe066' : inSel[c] ? '#d6f0ff' : '#fff8e7';
        U.rr(ctx, -h, -h, h * 2, h * 2, cs * 0.1); ctx.fillStyle = bg; ctx.fill();
        if (S.flash[c] > 0) { ctx.fillStyle = 'rgba(120,230,150,' + (S.flash[c] * 0.7).toFixed(2) + ')'; ctx.fill(); }
        if (S.won) { const ph = S.winT * 0.12 - (gx + gy) * 0.4; if (ph > 0 && ph < Math.PI) { ctx.fillStyle = 'rgba(255,210,80,' + (Math.sin(ph) * 0.6).toFixed(2) + ')'; ctx.fill(); } }
        const v = S.val[c];
        if (v) {
          const s = 1 + S.pop[c] * 0.3;
          g.text(ctx, String(v), 0, 1, { size: fs * s, weight: 900, color: isDup(S, c) ? '#e5383b' : '#1d3557', dir: 'ltr' });
        } else if (S.notes[c]) {
          const ns = Math.max(9, Math.round(cs * 0.22));
          for (let d = 1; d <= 9; d++) if (S.notes[c] >> d & 1) g.text(ctx, String(d), ((d - 1) % 3 - 1) * h * 0.62, (Math.floor((d - 1) / 3) - 1) * h * 0.62, { size: ns, weight: 700, color: '#5a7a99', dir: 'ltr' });
        }
      }
      ctx.restore();
    }
  }
  function drawIcon(ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'restart') {
      ctx.lineWidth = s * 0.14;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.34, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.34, ay = Math.sin(a) * s * 0.34;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.2, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.2); ctx.lineTo(ax - s * 0.03, ay + s * 0.12); ctx.closePath(); ctx.fill();
    } else if (id === 'hint') {
      U.circle(ctx, 0, -s * 0.08, s * 0.26); ctx.fill();
      ctx.fillRect(-s * 0.12, s * 0.12, s * 0.24, s * 0.11);
      U.rr(ctx, -s * 0.1, s * 0.26, s * 0.2, s * 0.07, s * 0.03); ctx.fill();
    } else if (id === 'erase') {
      ctx.lineWidth = s * 0.1;
      ctx.beginPath(); ctx.moveTo(-s * 0.36, 0); ctx.lineTo(-s * 0.16, -s * 0.24); ctx.lineTo(s * 0.36, -s * 0.24); ctx.lineTo(s * 0.36, s * 0.24); ctx.lineTo(-s * 0.16, s * 0.24); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -s * 0.1); ctx.lineTo(s * 0.2, s * 0.1); ctx.moveTo(s * 0.2, -s * 0.1); ctx.lineTo(0, s * 0.1); ctx.stroke();
    } else if (id === 'pencil') {
      ctx.rotate(-0.7);
      ctx.fillRect(-s * 0.3, -s * 0.08, s * 0.5, s * 0.16);
      ctx.beginPath(); ctx.moveTo(s * 0.2, -s * 0.08); ctx.lineTo(s * 0.36, 0); ctx.lineTo(s * 0.2, s * 0.08); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function drawKey(g, ctx, r, label, on, hot, down, icon) {
    const dy = down ? 3 : 0;
    U.rr(ctx, r.x, r.y + 4, r.w, r.h, 14); ctx.fillStyle = 'rgba(0,40,50,.35)'; ctx.fill();
    U.rr(ctx, r.x, r.y + dy, r.w, r.h, 14);
    const gr = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    if (on) { gr.addColorStop(0, '#ffe98a'); gr.addColorStop(1, '#ffc93c'); }
    else { gr.addColorStop(0, hot ? '#ffffff' : '#fffaf0'); gr.addColorStop(1, hot ? '#dff4ff' : '#e9e1cf'); }
    ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = on ? '#b8860b' : '#7aa5b0'; ctx.lineWidth = 2; ctx.stroke();
    if (icon) drawIcon(ctx, icon, r.x + r.w / 2, r.y + r.h / 2 + dy, Math.min(r.w, r.h) * 0.7, '#1d4660');
    else g.text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + dy + 1, { size: 30, weight: 900, color: '#1d4660', dir: 'ltr' });
  }
  function drawSide(g, ctx, S) {
    for (const b of BTN) {
      const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0;
      drawKey(g, ctx, b, null, false, hot, down, b.id);
      if (!g.touch) g.text(ctx, b.key, b.x + b.w - 10, b.y + b.h - 10, { size: 11, weight: 800, color: '#7aa5b0' });
    }
    for (let k = 0; k < 11; k++) {
      const r = padRect(k), down = S.press === 'pad' + k && S.pressT > 0;
      if (k < 9) {
        drawKey(g, ctx, r, String(k + 1), false, S.hoverPad === k, down);
        if (S.notesMode && S.sel >= 0 && (S.notes[S.sel] >> (k + 1) & 1)) { U.circle(ctx, r.x + r.w - 10, r.y + 10, 4); ctx.fillStyle = '#ff8a3d'; ctx.fill(); }
      } else drawKey(g, ctx, r, '', k === 10 && S.notesMode, S.hoverPad === k, down, k === 9 ? 'erase' : 'pencil');
    }
    if (S.notesMode) g.text(ctx, g.t('notesOn'), PAD.x + 100, PAD.y + 3 * (PAD.s + PAD.gap) + 66, { size: 14, weight: 800, color: '#ffe066' });
    // עוזר הצירופים
    const y0 = 410, x0 = PAD.x - 6, w = 212;
    U.rr(ctx, x0, y0, w, 176, 14); ctx.fillStyle = 'rgba(10,40,50,.45)'; ctx.fill();
    if (S.sel < 0 || !S.B.wh[S.sel]) return;
    let y = y0 + 22;
    for (const d of [0, 1]) {
      const r = S.B.runOf[d][S.sel];
      if (r < 0) continue;
      const run = S.B.runs[r], st = runState(S, r);
      g.text(ctx, g.t(d ? 'down' : 'across', { s: run.sum, n: run.cells.length }), x0 + w / 2, y, { size: 15, weight: 800, color: st.ok ? '#8dffa8' : '#ffffff', maxW: w - 12 });
      y += 22;
      const list = COMBOS[run.cells.length][run.sum].filter(m => (m & st.used) === st.used);
      const shown = list.slice(0, 3).map(m => digitsOf(m).join('+'));
      if (list.length > 3) shown.push('…');
      if (!shown.length) shown.push('✗');
      g.text(ctx, shown.join('   '), x0 + w / 2, y, { size: 15, weight: 700, color: '#bdf3ff', maxW: w - 12, dir: 'ltr' });
      y += 34;
    }
    g.text(ctx, g.t('combos'), x0 + w / 2, y0 + 160, { size: 12, weight: 600, color: 'rgba(255,255,255,.6)', maxW: w - 12 });
  }

  const T = {
    he: { title: 'תשבץ סכומים', help: ['מלא ספרות 1–9 בכל המשבצות הלבנות', 'כל רצף לרוחב או לאורך מסתכם במספר שכתוב בתחילתו (→ למעלה, ↓ למטה)', 'אסור שספרה תחזור באותו רצף', 'בחר משבצת והקלד ספרה (או לחץ על לוח המספרים). N — הערות, H — רמז'], helpTouch: ['מלא ספרות 1–9 בכל המשבצות הלבנות', 'כל רצף לרוחב או לאורך מסתכם במספר שכתוב בתחילתו', 'אסור שספרה תחזור באותו רצף', 'הקש על משבצת ואז על ספרה. ✎ — הערות, 💡 — רמז'], time: 'זמן', hints: 'רמזים', small: 'קטן', medium: 'בינוני', large: 'גדול', result: 'זמן: {t} · רמזים: {h}', across: '→ סכום {s} ב-{n} משבצות', down: '↓ סכום {s} ב-{n} משבצות', combos: 'הצירופים האפשריים', notesOn: 'מצב הערות' },
    en: { title: 'Sum Cross', help: ['Fill every white square with a digit 1–9', 'Each run across or down must add up to the number at its start (→ top, ↓ bottom)', 'No digit may repeat inside a run', 'Pick a square and type a digit (or use the keypad). N — notes, H — hint'], helpTouch: ['Fill every white square with a digit 1–9', 'Each run across or down adds up to the number at its start', 'No digit may repeat inside a run', 'Tap a square, then a digit. ✎ — notes, 💡 — hint'], time: 'Time', hints: 'Hints', small: 'small', medium: 'medium', large: 'large', result: 'Time: {t} · Hints: {h}', across: '→ sum {s} in {n} squares', down: '↓ sum {s} in {n} squares', combos: 'Possible combinations', notesOn: 'Notes mode' },
    ar: { title: 'تقاطع المجاميع', help: ['املأ كل مربع أبيض برقم من 1 إلى 9', 'كل صف أو عمود متصل مجموعه هو الرقم المكتوب في بدايته (→ أعلى، ↓ أسفل)', 'لا يتكرر رقم داخل السلسلة نفسها', 'اختر مربعاً واكتب رقماً (أو استخدم لوحة الأرقام). N ملاحظات، H تلميح'], helpTouch: ['املأ كل مربع أبيض برقم من 1 إلى 9', 'كل سلسلة أفقية أو عمودية مجموعها هو الرقم في بدايتها', 'لا يتكرر رقم داخل السلسلة نفسها', 'المس مربعاً ثم رقماً. ✎ ملاحظات، 💡 تلميح'], time: 'الوقت', hints: 'التلميحات', small: 'صغير', medium: 'متوسط', large: 'كبير', result: 'الوقت: {t} · التلميحات: {h}', across: '→ المجموع {s} في {n} مربعات', down: '↓ المجموع {s} في {n} مربعات', combos: 'التركيبات الممكنة', notesOn: 'وضع الملاحظات' },
    es: { title: 'Sumas Cruzadas', help: ['Llena cada casilla blanca con un dígito del 1 al 9', 'Cada tramo horizontal o vertical suma el número de su inicio (→ arriba, ↓ abajo)', 'Ningún dígito puede repetirse en un tramo', 'Elige una casilla y escribe un dígito (o usa el teclado). N notas, H pista'], helpTouch: ['Llena cada casilla blanca con un dígito del 1 al 9', 'Cada tramo suma el número de su inicio', 'Ningún dígito puede repetirse en un tramo', 'Toca una casilla y luego un dígito. ✎ notas, 💡 pista'], time: 'Tiempo', hints: 'Pistas', small: 'pequeño', medium: 'mediano', large: 'grande', result: 'Tiempo: {t} · Pistas: {h}', across: '→ suma {s} en {n} casillas', down: '↓ suma {s} en {n} casillas', combos: 'Combinaciones posibles', notesOn: 'Modo notas' },
    fr: { title: 'Sommes Croisées', help: ['Remplis chaque case blanche avec un chiffre de 1 à 9', 'Chaque suite horizontale ou verticale fait la somme indiquée au début (→ en haut, ↓ en bas)', 'Aucun chiffre ne se répète dans une suite', 'Choisis une case et tape un chiffre (ou le pavé). N notes, H indice'], helpTouch: ['Remplis chaque case blanche avec un chiffre de 1 à 9', 'Chaque suite fait la somme indiquée au début', 'Aucun chiffre ne se répète dans une suite', 'Touche une case puis un chiffre. ✎ notes, 💡 indice'], time: 'Temps', hints: 'Indices', small: 'petit', medium: 'moyen', large: 'grand', result: 'Temps : {t} · Indices : {h}', across: '→ somme {s} en {n} cases', down: '↓ somme {s} en {n} cases', combos: 'Combinaisons possibles', notesOn: 'Mode notes' },
    pt: { title: 'Somas Cruzadas', help: ['Preencha cada casa branca com um dígito de 1 a 9', 'Cada sequência na horizontal ou vertical soma o número do início (→ em cima, ↓ embaixo)', 'Nenhum dígito pode se repetir numa sequência', 'Escolha uma casa e digite um número (ou use o teclado). N notas, H dica'], helpTouch: ['Preencha cada casa branca com um dígito de 1 a 9', 'Cada sequência soma o número do início', 'Nenhum dígito pode se repetir numa sequência', 'Toque numa casa e depois num dígito. ✎ notas, 💡 dica'], time: 'Tempo', hints: 'Dicas', small: 'pequeno', medium: 'médio', large: 'grande', result: 'Tempo: {t} · Dicas: {h}', across: '→ soma {s} em {n} casas', down: '↓ soma {s} em {n} casas', combos: 'Combinações possíveis', notesOn: 'Modo notas' },
    ru: { title: 'Сумма-кросс', help: ['Заполни все белые клетки цифрами от 1 до 9', 'Каждый ряд по горизонтали или вертикали даёт в сумме число в его начале (→ сверху, ↓ снизу)', 'Цифры в одном ряду не повторяются', 'Выбери клетку и введи цифру (или нажми на панели). N — заметки, H — подсказка'], helpTouch: ['Заполни все белые клетки цифрами от 1 до 9', 'Каждый ряд даёт в сумме число в его начале', 'Цифры в одном ряду не повторяются', 'Коснись клетки, затем цифры. ✎ — заметки, 💡 — подсказка'], time: 'Время', hints: 'Подсказки', small: 'малый', medium: 'средний', large: 'большой', result: 'Время: {t} · Подсказок: {h}', across: '→ сумма {s} в {n} клетках', down: '↓ сумма {s} в {n} клетках', combos: 'Возможные наборы', notesOn: 'Режим заметок' },
    de: { title: 'Summenrätsel', help: ['Fülle jedes weiße Feld mit einer Ziffer von 1 bis 9', 'Jede Reihe waagerecht oder senkrecht ergibt die Zahl an ihrem Anfang (→ oben, ↓ unten)', 'Keine Ziffer darf sich in einer Reihe wiederholen', 'Wähle ein Feld und tippe eine Ziffer (oder nutze das Tastenfeld). N Notizen, H Tipp'], helpTouch: ['Fülle jedes weiße Feld mit einer Ziffer von 1 bis 9', 'Jede Reihe ergibt die Zahl an ihrem Anfang', 'Keine Ziffer darf sich in einer Reihe wiederholen', 'Tippe ein Feld, dann eine Ziffer. ✎ Notizen, 💡 Tipp'], time: 'Zeit', hints: 'Tipps', small: 'klein', medium: 'mittel', large: 'groß', result: 'Zeit: {t} · Tipps: {h}', across: '→ Summe {s} in {n} Feldern', down: '↓ Summe {s} in {n} Feldern', combos: 'Mögliche Kombinationen', notesOn: 'Notizmodus' },
  };

  const KEYMOVE = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowRight: [1, 0], KeyD: [1, 0], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0] };
  const parsed = {};
  const boardOf = n => parsed[n] || (parsed[n] = parse(LIST[n - 1]));

  GK.register('sum-grid', {
    w: W, h: H, bg: '#1a7f86', accent: '#ffe066',
    levels: LEVELS,
    text: T,

    init(g) {
      g.s = makeState(g, boardOf(g.demo ? 14 : g.level));
      hud(g);
    },
    step(g) {
      const S = g.s;
      if (!S.won) S.time += 1 / 60;
      stepWorld(g, S);
      hud(g);
    },
    idle(g) {
      const S = g.s;
      if (!S) return;
      stepWorld(g, S);
      if (g.state === 'menu') { botStep(g); if (S.won && S.winT > 150) g.s = makeState(g, boardOf(14)); }
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.won) return;
      const mv = KEYMOVE[c];
      if (mv) { if (moveSel(S, mv[0], mv[1])) g.sfx('tick'); return; }
      if (e.repeat) return;
      const dig = /^(Digit|Numpad)([0-9])$/.exec(c);
      if (dig) { setDigit(g, +dig[2]); return; }
      if (c === 'Backspace' || c === 'Delete') setDigit(g, 0);
      else if (c === 'KeyN' || c === 'Space') { S.notesMode = !S.notesMode; g.sfx('click'); }
      else if (c === 'KeyH') press(g, BTN[0]);
      else if (c === 'KeyR') press(g, BTN[1]);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        const b = btnAt(p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        S.hoverPad = p.kind !== 'touch' ? padAt(p.x, p.y) : -1;
        return;
      }
      if (type !== 'down') return;
      const b = btnAt(p.x, p.y);
      if (b) { press(g, b); return; }
      if (S.won) return;
      const k = padAt(p.x, p.y);
      if (k >= 0) { padPress(g, k); return; }
      const c = cellAt(S, p.x, p.y);
      if (c >= 0 && S.B.wh[c]) { S.sel = c; g.sfx('tick'); }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawBackdrop(ctx, W, H);
      drawBoard(g, ctx, S);
      if (g.demo) return;
      drawSide(g, ctx, S);
    },

    cover(ctx, w, h, k) {
      drawBackdrop(ctx, w, h);
      const B = parse(BOARDS.m[1]);
      const S = makeState(k, B);
      S.cs = 70; S.bw = 70 * B.n; S.bx = 70; S.by = (h - S.bw) / 2 + 4; S.intro = 99;
      B.cells.forEach((c, i) => { if (i % 3 !== 1) S.val[c] = B.sol[c]; });
      S.sel = B.cells[4]; S.val[S.sel] = 0;
      drawBoard(k, ctx, S, { cover: true });
      // ספרות מעופפות
      const ds = [[700, 120, 7, -0.2], [820, 230, 3, 0.25], [690, 330, 9, 0.1], [840, 420, 5, -0.15], [760, 470, 1, 0.2]];
      for (const [x, y, d, a] of ds) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        U.rr(ctx, -38, -34, 76, 76, 14); ctx.fillStyle = 'rgba(0,30,40,.3)'; ctx.fill();
        U.rr(ctx, -38, -40, 76, 76, 14); ctx.fillStyle = '#fff8e7'; ctx.fill(); ctx.strokeStyle = '#ffc93c'; ctx.lineWidth = 4; ctx.stroke();
        k.text(ctx, String(d), 0, -1, { size: 46, weight: 900, color: '#1d3557', dir: 'ltr' });
        ctx.restore();
      }
      k.text(ctx, '+', 760, 300, { size: 70, weight: 900, color: 'rgba(255,255,255,.5)', dir: 'ltr' });
      k.text(ctx, '=', 880, 330, { size: 60, weight: 900, color: 'rgba(255,255,255,.5)', dir: 'ltr' });
    },

    devInfo: g => 'n=' + g.s.n + ' cells=' + g.s.B.cells.length + ' logic=' + logic(g.s.B).solved + ' hints=' + g.s.hints,
    dev: { parse, logic, LIST },
  });
})();
