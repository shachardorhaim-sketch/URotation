// ============================================================
//  מגדלי הטבעות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  חידת "מגדלי האנוי" (חידה עתיקה, נחלת הכלל): מעבירים את כל הטבעות לעמוד עם הכוכב,
//  טבעת אחת בכל פעם, ואסור להניח טבעת גדולה על קטנה ממנה.
//  16 שלבים: 3 עד 8 טבעות, שלבים עם 4 עמודים, ושלבים שמתחילים מבולגן.
//  המינימום של כל שלב מחושב בחיפוש לרוחב (BFS) על כל המצבים, ולכן הכוכבים הוגנים והרמז תמיד מדויק.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600, BASE_Y = 520;
  // [טבעות, עמודים, מבולגן?]
  const LV = [
    [3, 3, 0], [4, 3, 0], [4, 3, 1], [5, 3, 0], [4, 4, 0], [5, 3, 1], [5, 4, 0], [6, 3, 0],
    [6, 4, 0], [6, 4, 1], [7, 4, 0], [7, 3, 0], [7, 3, 1], [8, 4, 0], [8, 4, 1], [8, 3, 0],
  ];
  const COLORS = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#2ec4b6', '#1982c4', '#7b5ea7', '#e85d9c'];
  const U = GK.U;
  const BTN = [{ id: 'restart', x: 18, y: 16, w: 64, h: 64, key: 'R' }, { id: 'hint', x: W - 82, y: 16, w: 64, h: 64, key: 'H' }];

  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ----- חיפוש לרוחב: המרחק של כל מצב מהמטרה (כל הטבעות על עמוד היעד) -----
  // מצב = מספר בבסיס P: הספרה ה-r היא העמוד של טבעת r (0 = הקטנה ביותר)
  const bfsCache = {};
  function distTable(n, P, target) {
    const k = n + ':' + P + ':' + target;
    if (bfsCache[k]) return bfsCache[k];
    let total = 1;
    for (let i = 0; i < n; i++) total *= P;
    const dist = new Int16Array(total).fill(-1), q = new Int32Array(total), pw = [];
    for (let i = 0, v = 1; i < n; i++, v *= P) pw.push(v);
    let goal = 0;
    for (let r = 0; r < n; r++) goal += target * pw[r];
    dist[goal] = 0; q[0] = goal;
    const top = new Int8Array(P);
    let h = 0, t = 1;
    while (h < t) {
      const s = q[h++];
      top.fill(-1);
      for (let r = 0, v = s; r < n; r++, v = (v / P) | 0) { const p = v % P; if (top[p] < 0) top[p] = r; }
      for (let a = 0; a < P; a++) {
        const r = top[a];
        if (r < 0) continue;
        for (let b = 0; b < P; b++) {
          if (b === a || (top[b] >= 0 && top[b] < r)) continue;
          const ns = s + (b - a) * pw[r];
          if (dist[ns] < 0) { dist[ns] = dist[s] + 1; q[t++] = ns; }
        }
      }
    }
    let maxD = 0;
    for (let i = 0; i < total; i++) if (dist[i] > maxD) maxD = dist[i];
    return (bfsCache[k] = { dist, pw, P, n, maxD });
  }
  const codeOf = (pos, P) => { let s = 0; for (let r = pos.length - 1; r >= 0; r--) s = s * P + pos[r]; return s; };

  // ----- שלב -----
  function levelDef(lv) {
    const [n, P, mixed] = LV[lv - 1];
    const R = rng(4001 + lv * 97);
    let pos = new Array(n).fill(0), target = P - 1;
    if (mixed) {
      target = Math.floor(R() * P);
      const T = distTable(n, P, target);
      for (let a = 0; a < 400; a++) {
        const p = []; for (let r = 0; r < n; r++) p.push(Math.floor(R() * P));
        const d = T.dist[codeOf(p, P)];
        const spread = new Set(p).size;
        if (d >= Math.round(T.maxD * 0.6) && d < T.maxD && spread >= Math.min(P, 3)) { pos = p; break; }
        if (a === 399) pos = p;
      }
    }
    const T = distTable(n, P, target);
    return { n, P, mixed, target, pos, min: T.dist[codeOf(pos, P)] };
  }

  // ----- מצב משחק -----
  function makeState(g, L) {
    const S = {
      L, n: L.n, P: L.P, target: L.target, pos: L.pos.slice(), moves: 0, hints: 0, min: L.min,
      held: -1, heldFrom: -1, drag: false, dragMoved: 0, cur: L.target === 0 ? 1 : 0, kbd: false,
      disp: [], wob: new Float32Array(L.n), hint: null, won: false, winT: 0, t: 0, botT: 0, banner: 160,
      hoverBtn: null, press: null, pressT: 0, owl: { look: 0, hop: 0, blink: 0 }, illegal: 0,
    };
    geom(S);
    for (let r = 0; r < S.n; r++) { const p = restPos(S, r); S.disp.push({ x: p.x, y: p.y, path: [] }); }
    return S;
  }
  function geom(S) {
    const P = S.P, n = S.n;
    S.sp = W / P;
    S.rh = Math.min(34, Math.floor((BASE_Y - 200) / (n + 1)));
    S.wMax = Math.min(S.sp - 18, 210);
    S.wMin = Math.max(46, S.wMax * 0.3);
    S.pegTop = BASE_Y - n * S.rh - 34;
    S.liftY = S.pegTop - S.rh - 22;
  }
  const pegX = (S, p) => S.sp * (p + 0.5);
  const ringW = (S, r) => S.wMin + (S.wMax - S.wMin) * (S.n > 1 ? r / (S.n - 1) : 1);
  function stackOf(S, p) { const a = []; for (let r = S.n - 1; r >= 0; r--) if (S.pos[r] === p && r !== S.held) a.push(r); return a; }   // מלמטה למעלה
  function topOf(S, p) { for (let r = 0; r < S.n; r++) if (S.pos[r] === p && r !== S.held) return r; return -1; }
  function restPos(S, r) {
    const p = S.pos[r], st = stackOf(S, p), i = st.indexOf(r);
    return { x: pegX(S, p), y: BASE_Y - (i + 1) * S.rh };
  }
  function sendRing(S, r, pts) { const d = S.disp[r]; d.path = pts.map(p => ({ x: p.x, y: p.y })); }

  // ----- פעולות השחקן (עכבר, מגע, מקלדת והבוט — כולם עוברים כאן) -----
  function pick(g, p) {
    const S = g.s, r = topOf(S, p);
    if (r < 0) { g.sfx('error'); return false; }
    S.held = r; S.heldFrom = p;
    sendRing(S, r, [{ x: pegX(S, p), y: S.liftY }]);
    g.tone({ f: 420 + (S.n - r) * 40, f2: 640 + (S.n - r) * 40, dur: 0.09, type: 'triangle', vol: 0.12 });
    return true;
  }
  function drop(g, p) {
    const S = g.s, r = S.held;
    if (r < 0) return false;
    const t = topOf(S, p);
    if (t >= 0 && t < r) {
      S.wob[r] = 1; S.illegal++;
      g.sfx('error'); g.shake(3);
      if (S.illegal === 1 || S.illegal % 4 === 0) g.msg(g.t('bad'), 1300, '#ffb3b3');
      return false;
    }
    const from = S.heldFrom;
    S.held = -1; S.heldFrom = -1; S.pos[r] = p;
    const rp = restPos(S, r), d = S.disp[r];
    if (p !== from) {
      S.moves++;
      sendRing(S, r, [{ x: d.x, y: Math.min(d.y, S.liftY) }, { x: rp.x, y: S.liftY }, rp]);
      S.hint = null;
    } else sendRing(S, r, [rp]);
    d.land = p !== from ? 1 : 0;
    hud(g);
    if (p !== from) checkWin(g);
    return true;
  }
  function tapPeg(g, p) {
    const S = g.s;
    if (S.won || p < 0 || p >= S.P) return;
    S.cur = p;
    if (S.held < 0) pick(g, p); else drop(g, p);
  }
  function checkWin(g) {
    const S = g.s;
    if (!S.pos.every(p => p === S.target)) return;
    S.won = true; S.winT = 0;
    let stars = S.moves <= S.min ? 3 : S.moves <= Math.ceil(S.min * 1.5) + 2 ? 2 : 1;
    if (S.hints > 0) stars = Math.min(stars, 2);
    if (!g.demo) g.completeLevel(stars, { text: g.t('result', { n: S.moves, m: S.min }), delay: 1300 });
  }
  // המהלך הטוב ביותר מהמצב הנוכחי (הטבעת המוחזקת נחשבת כאילו היא עדיין על העמוד שלה)
  function bestMove(S) {
    const T = distTable(S.n, S.P, S.target), P = S.P, pos = S.pos;
    const s = codeOf(pos, P), d0 = T.dist[s];
    if (d0 <= 0) return null;
    const top = new Array(P).fill(-1);
    for (let r = 0; r < S.n; r++) if (top[pos[r]] < 0) top[pos[r]] = r;
    for (let a = 0; a < P; a++) {
      const r = top[a];
      if (r < 0) continue;
      for (let b = 0; b < P; b++) {
        if (b === a || (top[b] >= 0 && top[b] < r)) continue;
        if (T.dist[s + (b - a) * T.pw[r]] === d0 - 1) return { r, from: a, to: b };
      }
    }
    return null;
  }
  function hint(g) {
    const S = g.s;
    if (S.won) return;
    const m = bestMove(S);
    if (!m) return;
    if (S.held >= 0 && S.held !== m.r) drop(g, S.heldFrom);   // מחזירים את הטבעת הלא נכונה למקומה
    S.hint = { from: m.from, to: m.to, r: m.r, t: 0 };
    S.hints++;
    g.sfx('power');
    hud(g);
  }
  function press(g, b) {
    const S = g.s;
    S.press = b.id; S.pressT = 8;
    if (b.id === 'restart') { g.sfx('click'); g.start(g.level); }
    else hint(g);
  }
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level], [g.t('moves'), S.moves], [g.t('goal'), S.min]]);
  }

  // ----- תנועה -----
  function stepWorld(g, S) {
    S.t++;
    if (S.banner > 0) S.banner--;
    if (S.pressT > 0) S.pressT--;
    for (let r = 0; r < S.n; r++) {
      const d = S.disp[r];
      if (S.wob[r] > 0) S.wob[r] = Math.max(0, S.wob[r] - 0.05);
      if (r === S.held && S.drag) { d.path.length = 0; continue; }
      if (!d.path.length) {
        if (r === S.held) d.y = S.liftY + Math.sin(S.t * 0.09) * 4;
        continue;
      }
      const tp = d.path[0], dx = tp.x - d.x, dy = tp.y - d.y, dist = Math.hypot(dx, dy), sp = Math.max(9, dist * 0.32);
      if (dist <= sp) {
        d.x = tp.x; d.y = tp.y; d.path.shift();
        if (!d.path.length && d.land) {
          d.land = 0;
          g.sfx('place', { p: 0.8 + (S.n - r) * 0.08 });
          g.burst(d.x, d.y + S.rh * 0.5, { n: 6, color: ['#fff3c4', '#e7c48a'], speed: 2, life: 18, gravity: 0.05, spread: Math.PI, dir: -Math.PI / 2 });
        }
      } else { d.x += dx / dist * sp; d.y += dy / dist * sp; }
    }
    if (S.hint) { S.hint.t++; if (S.hint.t > 240) S.hint = null; }
    const o = S.owl;
    const tx = S.held >= 0 ? S.disp[S.held].x : pegX(S, S.target);
    o.look += (Math.max(-1, Math.min(1, (tx - 46) / 300)) - o.look) * 0.1;
    if (o.blink > 0) o.blink--; else if (Math.random() < 0.006) o.blink = 8;
    if (S.won) {
      S.winT++;
      if (S.winT % 22 === 1 && S.winT < 120) {
        o.hop = 1;
        g.burst(U.rnd(100, 700), U.rnd(120, 300), { n: 22, color: COLORS, speed: 4, life: 50, gravity: 0.09, shape: 'square', size: 6 });
        g.sfx('pop', { p: 1 + S.winT / 120 });
      }
    }
    if (o.hop > 0) o.hop = Math.max(0, o.hop - 0.06);
  }
  // ----- בוט: עושה בכל פעם את המהלך הקצר ביותר, דרך אותן לחיצות על העמודים -----
  function botStep(g) {
    const S = g.s;
    if (!S || S.won || ++S.botT < (g.demo ? 26 : 7)) return;
    S.botT = 0;
    if (S.disp.some(d => d.path.length > 1)) return;
    if (S.held >= 0) {
      const m = bestMove(S);
      tapPeg(g, m && m.r === S.held ? m.to : S.heldFrom);
      return;
    }
    const m = bestMove(S);
    if (m) tapPeg(g, m.from);
  }

  // ----- ציור -----
  function drawBackdrop(ctx, w, h, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ffcf9e'); gr.addColorStop(0.55, '#ffe8c8'); gr.addColorStop(1, '#f3d2a6');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // שמש וגבעות
    const sx = w * 0.78, sy = h * 0.3;
    const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, h * 0.4);
    sg.addColorStop(0, 'rgba(255,245,200,.95)'); sg.addColorStop(0.25, 'rgba(255,215,140,.45)'); sg.addColorStop(1, 'rgba(255,200,140,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(sx, sy, h * 0.075, 0, Math.PI * 2); ctx.fill();
    const hill = (y0, amp, f, ph, col) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 20) ctx.lineTo(x, y0 + Math.sin(x * f + ph) * amp);
      ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
    };
    hill(h * 0.62, h * 0.04, 0.006, 1.2, '#c9b8e8');
    hill(h * 0.7, h * 0.035, 0.009, 3.1, '#a5c98f');
    hill(h * 0.78, h * 0.03, 0.012, 0.4, '#86b96f');
    // עננים
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 263 + (t || 0) * 0.15) % (w + 200)) - 100, cy = h * (0.12 + (i % 2) * 0.09);
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(cx + k * 26 - 40, cy + (k % 2) * 6, 30 - (k % 2) * 6, 16, 0, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  function drawTable(ctx, x0, x1, y, h) {
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, y + h + 14, (x1 - x0) / 2, 12, 0, 0, Math.PI * 2); ctx.fill();
    const gr = ctx.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#c98b52'); gr.addColorStop(0.3, '#a8693a'); gr.addColorStop(1, '#7a4824');
    U.rr(ctx, x0, y, x1 - x0, h, 14); ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#5a3418'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,230,190,.35)'; U.rr(ctx, x0 + 8, y + 4, x1 - x0 - 16, 6, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(90,52,24,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x0 + 30 + i * 140, y + 22 + i * 6); ctx.bezierCurveTo(x0 + 120 + i * 150, y + 14 + i * 5, x0 + 220 + i * 150, y + 30, x1 - 40 - i * 90, y + 20 + i * 7); ctx.stroke(); }
  }
  function drawPeg(ctx, x, top, bottom, isTarget, glow, t) {
    if (isTarget) {
      const gg = ctx.createRadialGradient(x, bottom, 4, x, bottom, 120);
      gg.addColorStop(0, 'rgba(255,230,120,' + (0.45 + Math.sin(t * 0.06) * 0.12).toFixed(3) + ')'); gg.addColorStop(1, 'rgba(255,230,120,0)');
      ctx.fillStyle = gg; ctx.fillRect(x - 130, bottom - 130, 260, 150);
    }
    if (glow > 0) { ctx.save(); ctx.shadowColor = '#fff6a8'; ctx.shadowBlur = 24 * glow; }
    const gr = ctx.createLinearGradient(x - 9, 0, x + 9, 0);
    gr.addColorStop(0, '#8a5a30'); gr.addColorStop(0.45, '#e0b07a'); gr.addColorStop(1, '#7a4a24');
    U.rr(ctx, x - 9, top, 18, bottom - top + 4, 9); ctx.fillStyle = gr; ctx.fill();
    U.circle(ctx, x, top + 2, 12); ctx.fillStyle = '#d9a56d'; ctx.fill();
    U.circle(ctx, x - 3, top - 1, 4); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill();
    if (glow > 0) ctx.restore();
    if (isTarget) drawStar(ctx, x, top - 30 + Math.sin(t * 0.07) * 3, 17, '#ffd23f', '#c98a00');
  }
  function drawStar(ctx, x, y, r, fill, stroke) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 2.5; ctx.stroke();
  }
  function drawRing(ctx, x, y, w, h, col, lift) {
    if (lift) { ctx.fillStyle = 'rgba(60,30,10,.16)'; ctx.beginPath(); ctx.ellipse(x, BASE_Y + 6, w * 0.45, 8, 0, 0, Math.PI * 2); ctx.fill(); }
    const r = h * 0.48;
    U.rr(ctx, x - w / 2, y + 3, w, h, r); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fill();
    const gr = ctx.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, U.shade(col, 0.45)); gr.addColorStop(0.35, col); gr.addColorStop(1, U.shade(col, -0.35));
    U.rr(ctx, x - w / 2, y, w, h, r); ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = U.shade(col, -0.45); ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.42)'; U.rr(ctx, x - w / 2 + r * 0.7, y + h * 0.16, w - r * 1.4, h * 0.16, h * 0.08); ctx.fill();
  }
  function drawOwl(ctx, x, y, s, look, blink, hop, happy) {
    y -= Math.sin(hop * Math.PI) * 26;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(0, 42 + Math.sin(hop * Math.PI) * 26 / s, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
    const body = ctx.createLinearGradient(0, -40, 0, 40);
    body.addColorStop(0, '#9a6b4a'); body.addColorStop(1, '#6e4630');
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 4, 30, 38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-26, -22); ctx.lineTo(-22, -46); ctx.lineTo(-8, -30); ctx.fill();
    ctx.beginPath(); ctx.moveTo(26, -22); ctx.lineTo(22, -46); ctx.lineTo(8, -30); ctx.fill();
    ctx.fillStyle = '#f2dcc0'; ctx.beginPath(); ctx.ellipse(0, 16, 19, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(150,100,60,.5)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-6 + i * 6, 8 + (i % 2) * 8, 4, 0.2, Math.PI - 0.2); ctx.stroke(); }
    const wing = happy ? Math.sin(hop * 9) * 0.6 - 0.5 : 0;
    ctx.fillStyle = '#5c3a26';
    ctx.save(); ctx.translate(-27, 2); ctx.rotate(wing); ctx.beginPath(); ctx.ellipse(0, 10, 8, 20, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(27, 2); ctx.rotate(-wing); ctx.beginPath(); ctx.ellipse(0, 10, 8, 20, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    for (const sx of [-12, 12]) {
      U.circle(ctx, sx, -14, 12); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#e7a93b'; ctx.lineWidth = 3; ctx.stroke();
      if (blink > 0 || happy) { ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, happy ? -12 : -14, 6, happy ? Math.PI * 1.15 : 0.1, happy ? Math.PI * 1.85 : Math.PI - 0.1, false); ctx.stroke(); }
      else { U.circle(ctx, sx + look * 5, -14, 6); ctx.fillStyle = '#2a1a10'; ctx.fill(); U.circle(ctx, sx + look * 5 - 2, -16, 2); ctx.fillStyle = '#fff'; ctx.fill(); }
    }
    ctx.fillStyle = '#f0a02c'; ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(5, -4); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f0a02c';
    for (const fx of [-10, 10]) { ctx.beginPath(); ctx.ellipse(fx, 41, 7, 4, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function drawIcon(ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'restart') {
      ctx.lineWidth = s * 0.14;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.34, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.34, ay = Math.sin(a) * s * 0.34;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.2, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.2); ctx.lineTo(ax - s * 0.03, ay + s * 0.12); ctx.closePath(); ctx.fill();
    } else {
      U.circle(ctx, 0, -s * 0.08, s * 0.26); ctx.fill();
      ctx.fillRect(-s * 0.12, s * 0.12, s * 0.24, s * 0.11);
      U.rr(ctx, -s * 0.1, s * 0.26, s * 0.2, s * 0.07, s * 0.03); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; U.circle(ctx, -s * 0.09, -s * 0.15, s * 0.07); ctx.fill();
    }
    ctx.restore();
  }
  function drawButton(g, ctx, S, b) {
    const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 3 : 0;
    U.rr(ctx, b.x, b.y + 5, b.w, b.h, 18); ctx.fillStyle = 'rgba(80,40,10,.25)'; ctx.fill();
    U.rr(ctx, b.x, b.y + dy, b.w, b.h, 18);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#fffaf0' : '#fff3dc'); gr.addColorStop(1, hot ? '#ffd98a' : '#f4c98a');
    ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = '#9a6430'; ctx.lineWidth = 3; ctx.stroke();
    drawIcon(ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 5), b.w * 0.62, '#7a4a1e');
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 10 + dy, { size: 12, weight: 800, color: '#9a6430' });
  }
  function drawArrow(ctx, x0, x1, y, t) {
    const a = 0.6 + Math.sin(t * 0.2) * 0.35;
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 14;
    const mid = (x0 + x1) / 2, top = y - 70;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo(mid, top, x1, y); ctx.stroke();
    const ang = Math.atan2(y - top, x1 - mid);
    ctx.fillStyle = '#ffffff'; ctx.beginPath();
    ctx.moveTo(x1 + Math.cos(ang) * 6, y + Math.sin(ang) * 6);
    ctx.lineTo(x1 + Math.cos(ang + 2.5) * 22, y + Math.sin(ang + 2.5) * 22);
    ctx.lineTo(x1 + Math.cos(ang - 2.5) * 22, y + Math.sin(ang - 2.5) * 22);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawScene(g, ctx, S, opts) {
    opts = opts || {};
    if (!opts.noBack) { drawBackdrop(ctx, W, H, S.t); drawTable(ctx, 14, W - 14, BASE_Y, 46); }
    for (let p = 0; p < S.P; p++) {
      const glow = S.hint && S.hint.t < 240 && (S.held === S.hint.r ? p === S.hint.to : p === S.hint.from) ? 0.6 + Math.sin(S.t * 0.2) * 0.4 : 0;
      drawPeg(ctx, pegX(S, p), S.pegTop, BASE_Y, p === S.target, glow, S.t);
    }
    // הסמן של המקלדת
    if (S.kbd && !S.won && !opts.cover) {
      const x = pegX(S, S.cur);
      ctx.save(); ctx.globalAlpha = 0.6 + Math.sin(S.t * 0.15) * 0.3; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(x, BASE_Y + 20); ctx.lineTo(x - 14, BASE_Y + 40); ctx.lineTo(x + 14, BASE_Y + 40); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    const order = [];
    for (let r = S.n - 1; r >= 0; r--) if (r !== S.held && !S.disp[r].path.length) order.push(r);
    for (let r = S.n - 1; r >= 0; r--) if ((r === S.held || S.disp[r].path.length) && order.indexOf(r) < 0) order.push(r);
    for (const r of order) {
      const d = S.disp[r], w = ringW(S, r);
      let x = d.x, y = d.y;
      if (S.wob[r] > 0) x += Math.sin(S.wob[r] * 30) * 8 * S.wob[r];
      if (S.won && S.winT > 0) { const ph = S.winT * 0.12 - r * 0.5; if (ph > 0 && ph < Math.PI) y -= Math.sin(ph) * 16; }
      drawRing(ctx, x, y, w, S.rh - 3, COLORS[r % COLORS.length], r === S.held || d.path.length > 0);
    }
    if (S.hint && S.hint.t < 240 && S.held !== S.hint.r) drawArrow(ctx, pegX(S, S.hint.from), pegX(S, S.hint.to), S.pegTop - 34, S.t);
    if (!opts.noOwl) drawOwl(ctx, 46, H - 30, 0.62, S.owl.look, S.owl.blink, S.owl.hop, S.won);
  }

  const T = {
    he: { title: 'מגדלי הטבעות', help: ['העבר את כל הטבעות לעמוד עם הכוכב', 'מזיזים טבעת אחת בכל פעם: לחץ על עמוד כדי להרים, ועל עמוד אחר כדי להניח (או גרור)', 'אסור להניח טבעת גדולה על טבעת קטנה ממנה', 'מקלדת: חצים ורווח, או 1–4. R — מההתחלה, H — רמז'], helpTouch: ['העבר את כל הטבעות לעמוד עם הכוכב', 'הקש על עמוד כדי להרים טבעת, ועל עמוד אחר כדי להניח — או גרור', 'אסור להניח טבעת גדולה על טבעת קטנה ממנה', 'במינימום מהלכים מקבלים 3 כוכבים'], goal: 'מינימום', result: 'מהלכים: {n} · המינימום: {m}', rings: '{n} טבעות · {p} עמודים', mixed: 'הטבעות מפוזרות! אסוף את כולן לכוכב', bad: 'טבעת גדולה לא עולה על קטנה!' },
    en: { title: 'Ring Towers', help: ['Move every ring to the peg with the star', 'One ring at a time: click a peg to lift its top ring, then click another peg to drop it (or drag)', 'A big ring may never sit on a smaller ring', 'Keys: arrows and Space, or 1–4. R — restart, H — hint'], helpTouch: ['Move every ring to the peg with the star', 'Tap a peg to lift a ring and another peg to drop it — or drag', 'A big ring may never sit on a smaller ring', 'Solve it in the minimum moves for 3 stars'], goal: 'Minimum', result: 'Moves: {n} · Minimum: {m}', rings: '{n} rings · {p} pegs', mixed: 'The rings are scattered! Gather them on the star', bad: "A big ring can't go on a small one!" },
    ar: { title: 'أبراج الحلقات', help: ['انقل كل الحلقات إلى العمود الذي عليه النجمة', 'حلقة واحدة كل مرة: انقر عموداً لرفع حلقته العليا ثم عموداً آخر لوضعها (أو اسحب)', 'لا توضع حلقة كبيرة أبداً فوق حلقة أصغر', 'المفاتيح: الأسهم والمسافة أو 1–4. R — من جديد، H — تلميح'], helpTouch: ['انقل كل الحلقات إلى العمود الذي عليه النجمة', 'المس عموداً لرفع حلقة ثم عموداً آخر لوضعها — أو اسحب', 'لا توضع حلقة كبيرة أبداً فوق حلقة أصغر', 'بأقل عدد حركات تحصل على 3 نجوم'], goal: 'الأدنى', result: 'الحركات: {n} · الحد الأدنى: {m}', rings: '{n} حلقات · {p} أعمدة', mixed: 'الحلقات مبعثرة! اجمعها عند النجمة', bad: 'الحلقة الكبيرة لا توضع على الصغيرة!' },
    es: { title: 'Torres de Anillos', help: ['Lleva todos los anillos al palo con la estrella', 'Un anillo a la vez: haz clic en un palo para levantar el de arriba y en otro para soltarlo (o arrastra)', 'Nunca pongas un anillo grande sobre uno más pequeño', 'Teclas: flechas y Espacio, o 1–4. R — reiniciar, H — pista'], helpTouch: ['Lleva todos los anillos al palo con la estrella', 'Toca un palo para levantar un anillo y otro para soltarlo — o arrastra', 'Nunca pongas un anillo grande sobre uno más pequeño', 'Con el mínimo de movimientos ganas 3 estrellas'], goal: 'Mínimo', result: 'Movimientos: {n} · Mínimo: {m}', rings: '{n} anillos · {p} palos', mixed: '¡Anillos revueltos! Júntalos en la estrella', bad: '¡Un anillo grande no va sobre uno pequeño!' },
    fr: { title: 'Tours d’anneaux', help: ['Amène tous les anneaux sur le piquet à l’étoile', 'Un anneau à la fois : clique un piquet pour soulever l’anneau du haut, puis un autre pour le poser (ou glisse)', 'Jamais un grand anneau sur un plus petit', 'Clavier : flèches et Espace, ou 1–4. R — recommencer, H — indice'], helpTouch: ['Amène tous les anneaux sur le piquet à l’étoile', 'Touche un piquet pour soulever un anneau, puis un autre pour le poser — ou glisse', 'Jamais un grand anneau sur un plus petit', 'Au minimum de coups : 3 étoiles'], goal: 'Minimum', result: 'Coups : {n} · Minimum : {m}', rings: '{n} anneaux · {p} piquets', mixed: 'Anneaux en désordre ! Rassemble-les sur l’étoile', bad: 'Un grand anneau ne va pas sur un petit !' },
    pt: { title: 'Torres de Argolas', help: ['Leve todas as argolas para o pino com a estrela', 'Uma argola por vez: clique num pino para levantar a de cima e noutro para soltar (ou arraste)', 'Nunca coloque uma argola grande sobre uma menor', 'Teclas: setas e Espaço, ou 1–4. R — recomeçar, H — dica'], helpTouch: ['Leve todas as argolas para o pino com a estrela', 'Toque num pino para levantar uma argola e noutro para soltar — ou arraste', 'Nunca coloque uma argola grande sobre uma menor', 'Com o mínimo de jogadas você ganha 3 estrelas'], goal: 'Mínimo', result: 'Jogadas: {n} · Mínimo: {m}', rings: '{n} argolas · {p} pinos', mixed: 'Argolas espalhadas! Junte-as na estrela', bad: 'Argola grande não vai sobre uma pequena!' },
    ru: { title: 'Башни колец', help: ['Перенеси все кольца на стержень со звездой', 'По одному кольцу: нажми на стержень, чтобы поднять верхнее кольцо, и на другой, чтобы опустить (или перетащи)', 'Нельзя класть большое кольцо на меньшее', 'Клавиши: стрелки и пробел или 1–4. R — заново, H — подсказка'], helpTouch: ['Перенеси все кольца на стержень со звездой', 'Коснись стержня, чтобы поднять кольцо, и другого, чтобы опустить — или перетащи', 'Нельзя класть большое кольцо на меньшее', 'За минимум ходов — 3 звезды'], goal: 'Минимум', result: 'Ходов: {n} · Минимум: {m}', rings: 'Колец: {n} · Стержней: {p}', mixed: 'Кольца перемешаны! Собери их у звезды', bad: 'Большое кольцо нельзя класть на маленькое!' },
    de: { title: 'Ringtürme', help: ['Bring alle Ringe auf den Stab mit dem Stern', 'Immer nur ein Ring: Klicke einen Stab, um den obersten Ring zu heben, dann einen anderen zum Ablegen (oder ziehen)', 'Ein großer Ring darf nie auf einem kleineren liegen', 'Tasten: Pfeile und Leertaste oder 1–4. R — neu, H — Tipp'], helpTouch: ['Bring alle Ringe auf den Stab mit dem Stern', 'Tippe einen Stab zum Heben und einen anderen zum Ablegen — oder ziehe', 'Ein großer Ring darf nie auf einem kleineren liegen', 'Mit den wenigsten Zügen gibt es 3 Sterne'], goal: 'Minimum', result: 'Züge: {n} · Minimum: {m}', rings: '{n} Ringe · {p} Stäbe', mixed: 'Die Ringe sind verstreut! Sammle sie am Stern', bad: 'Ein großer Ring passt nicht auf einen kleinen!' },
  };

  const pegAt = (S, x, y) => (y > 90 && y < BASE_Y + 60 ? Math.max(0, Math.min(S.P - 1, Math.floor(x / S.sp))) : -1);
  const btnAt = (x, y) => BTN.find(b => x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6) || null;
  let demoL = null;

  GK.register('ring-towers', {
    w: W, h: H, bg: '#f3d2a6', accent: '#ff924c',
    levels: LV.length,
    text: T,

    init(g) {
      if (g.demo) {
        if (!demoL) demoL = { n: 5, P: 3, mixed: 0, target: 2, pos: [0, 0, 0, 0, 0], min: 31 };
        g.s = makeState(g, demoL);
        return;
      }
      g.s = makeState(g, levelDef(g.level));
      hud(g);
    },
    step(g) { stepWorld(g, g.s); hud(g); },
    idle(g) {
      const S = g.s;
      if (!S) return;
      stepWorld(g, S);
      if (g.state === 'menu') {
        botStep(g);
        if (S.won && S.winT > 150) g.s = makeState(g, demoL);
      }
    },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.won || e.repeat) return;
      if (c === 'KeyR') { press(g, BTN[0]); return; }
      if (c === 'KeyH') { press(g, BTN[1]); return; }
      const dig = /^(Digit|Numpad)([1-9])$/.exec(c);
      if (dig) { const p = +dig[2] - 1; if (p < S.P) { S.kbd = true; tapPeg(g, p); } return; }
      if (c === 'ArrowLeft' || c === 'KeyA' || c === 'ArrowRight' || c === 'KeyD') {
        if (!S.kbd) { S.kbd = true; return; }
        const dir = (c === 'ArrowLeft' || c === 'KeyA') ? -1 : 1;
        S.cur = Math.max(0, Math.min(S.P - 1, S.cur + dir));
        if (S.held >= 0) sendRing(S, S.held, [{ x: pegX(S, S.cur), y: S.liftY }]);
        g.sfx('tick');
        return;
      }
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter' || c === 'ArrowDown' || c === 'KeyS' || c === 'ArrowUp' || c === 'KeyW') {
        if (!S.kbd) { S.kbd = true; return; }
        if ((c === 'ArrowUp' || c === 'KeyW') && S.held >= 0) return;
        if ((c === 'ArrowDown' || c === 'KeyS') && S.held < 0) return;
        tapPeg(g, S.cur);
      }
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        const b = btnAt(p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        if (p.kind === 'mouse') S.kbd = false;
        if (S.drag && S.held >= 0 && p.down) {
          const d = S.disp[S.held];
          S.dragMoved += Math.abs(p.x - d.x) + Math.abs(p.y - d.y);
          d.x = p.x; d.y = Math.min(p.y - S.rh / 2, BASE_Y - S.rh);
        }
        return;
      }
      if (type === 'down') {
        const b = btnAt(p.x, p.y);
        if (b) { press(g, b); return; }
        if (S.won) return;
        const peg = pegAt(S, p.x, p.y);
        if (peg < 0) return;
        S.cur = peg;
        if (S.held < 0) { if (pick(g, peg)) { S.drag = true; S.dragMoved = 0; } }
        else drop(g, peg);
        return;
      }
      if (type === 'up' && S.drag) {
        S.drag = false;
        if (S.held < 0) return;
        const peg = pegAt(S, p.x, p.y);
        if (S.dragMoved < 24 && peg === S.heldFrom) { sendRing(S, S.held, [{ x: pegX(S, S.heldFrom), y: S.liftY }]); return; }   // הקשה: הטבעת נשארת מורמת
        if (peg >= 0 && peg !== S.heldFrom && drop(g, peg)) return;
        drop(g, S.heldFrom);
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawScene(g, ctx, S);
      if (g.demo) return;
      for (const b of BTN) drawButton(g, ctx, S, b);
      const a = Math.min(1, S.banner / 30);
      if (a > 0) {
        g.text(ctx, g.t('rings', { n: S.n, p: S.P }), W / 2, 48, { size: 30, weight: 900, color: '#ffffff', stroke: 'rgba(120,60,20,.6)', strokeW: 6, alpha: a });
        if (S.L.mixed) g.text(ctx, g.t('mixed'), W / 2, 88, { size: 22, weight: 800, color: '#fff3c4', stroke: 'rgba(120,60,20,.6)', strokeW: 5, alpha: a });
      } else {
        g.text(ctx, S.moves + ' / ' + S.min, W / 2, 46, { size: 30, weight: 900, color: S.moves <= S.min ? '#ffffff' : '#ffe0c2', stroke: 'rgba(120,60,20,.55)', strokeW: 6, dir: 'ltr' });
      }
    },

    cover(ctx, w, h, k) {
      const S = makeState(k, { n: 6, P: 3, mixed: 0, target: 2, pos: [1, 2, 1, 2, 0, 0], min: 0 });
      const sc = h / H;
      drawBackdrop(ctx, w, h, 60);
      drawTable(ctx, 20, w - 20, BASE_Y * sc, 46 * sc);
      ctx.save(); ctx.translate((w - W * sc) / 2, 0); ctx.scale(sc, sc);
      S.t = 60;
      // טבעת אחת באוויר
      S.held = 0; S.heldFrom = 1;
      for (let r = 0; r < S.n; r++) { const p = restPos(S, r); S.disp[r].x = p.x; S.disp[r].y = p.y; }
      S.disp[0].x = (pegX(S, 1) + pegX(S, 2)) / 2; S.disp[0].y = S.liftY - 10;
      S.owl.look = -0.4;
      drawScene(k, ctx, S, { cover: true, noBack: true });
      ctx.restore();
      ctx.save(); ctx.globalAlpha = 0.9;
      for (let i = 0; i < 14; i++) {
        const x = 60 + ((i * 137) % 840), y = 40 + ((i * 89) % 200);
        ctx.fillStyle = COLORS[i % COLORS.length]; ctx.save(); ctx.translate(x, y); ctx.rotate(i); ctx.fillRect(-5, -3, 10, 6); ctx.restore();
      }
      ctx.restore();
    },

    devInfo: g => 'n=' + g.s.n + ' P=' + g.s.P + ' min=' + g.s.min + ' moves=' + g.s.moves + ' target=' + g.s.target,
    dev: { LV, levelDef, distTable, codeOf },
  });
})();
