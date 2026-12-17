// ============================================================
//  מובייל החיות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מובייל תלוי מהתקרה עם מוטות וחיות-משקולות. תולים את החיות בסלים הריקים כך שכל מוט מאוזן:
//  משקל × מרחק משמאל = משקל × מרחק מימין. המוטות נוטים בזמן אמת. 30 שלבים, ממוט אחד ועד מוביילים כפולים.
//  כל שלב נבנה בזרע קבוע מפתרון מאוזן, ולכן תמיד יש לו פתרון.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600, LEVELS = 30;
  const PX = 400, PY = 124, TOP_U = 52, SUB_U = 40;
  const COLS = ['#ffb3c7', '#ffd27a', '#9be38a', '#7fd0ff', '#c9a7ff', '#ff9a76', '#5fd4c0', '#f7a8ff', '#a8b8ff'];
  const TRAY_Y = 528;

  // ----- בניית שלבים -----
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  function pickPos(R, n, maxD) {
    const all = []; for (let d = 1; d <= maxD; d++) all.push(d);
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    return all.slice(0, n).sort((a, b) => a - b);
  }
  // מוט עם nL משקולות משמאל ו-nR מימין (או מוט-משנה שלם בצד), מאוזן. משקולת אחת משלימה את האיזון
  function makeRod(R, nL, nR, maxD, subL, subR, target, sym) {
    for (let a = 0; a < 600; a++) {
      const kids = [];
      const side = (n, sgn, sub) => {
        if (sub) { kids.push({ d: sgn * ri(R, 3, 4), node: sub }); return; }
        const ps = maxD === 3 && n === 2 ? [1, 3] : pickPos(R, n, maxD);
        for (const p of ps) kids.push({ d: sgn * p, node: { kind: 'w', sol: ri(R, 1, 9), fixed: true } });
      };
      side(nL, -1, subL); side(nR, 1, subR);
      // מוט סימטרי (אותו מרחק משני הצדדים) משעמם — רק בשלב הראשון
      if (!sym && kids.length === 2 && kids.every(k => k.node.kind === 'w') && Math.abs(kids[0].d) === Math.abs(kids[1].d)) continue;
      const ws = kids.filter(k => k.node.kind === 'w');
      if (!ws.length) {
        if (torque(kids, 'sol') === 0) return { kind: 'rod', kids, unit: TOP_U };
        continue;
      }
      // המשקולת המשלימה: בצד הקל
      const t = torque(kids, 'sol');
      const cand = ws.filter(k => Math.sign(k.d) === (t > 0 ? -1 : 1) || t === 0);
      if (!cand.length) continue;
      const bal = cand[Math.floor(R() * cand.length)];
      const rest = t - bal.node.sol * bal.d;
      const need = -rest / bal.d;
      if (need !== Math.floor(need) || need < 1 || need > 9) continue;
      bal.node.sol = need;
      const rod = { kind: 'rod', kids, unit: maxD === 3 ? SUB_U : TOP_U };
      if (target != null && total(rod, 'sol') !== target) continue;
      return rod;
    }
    return null;
  }
  function torque(kids, f) { let t = 0; for (const k of kids) t += total(k.node, f) * k.d; return t; }
  function total(node, f) {
    if (node.kind === 'w') return f === 'sol' ? node.sol : (node.fixed ? node.sol : node.cur || 0);
    let s = 0; for (const k of node.kids) s += total(k.node, f); return s;
  }
  function makeSub(R, target) {
    for (let a = 0; a < 80; a++) {
      const nL = R() < 0.3 ? 2 : 1, nR = nL === 2 ? 1 : (R() < 0.3 ? 2 : 1);
      const r = makeRod(R, nL, nR, 3, null, null, target);
      if (r) return r;
    }
    return null;
  }
  function buildLevel(n) {
    const R = GK.U.seeded(5003 + n * 7919);
    let root = null, slots = 1, decoys = 0;
    for (let tries = 0; tries < 60 && !root; tries++) {
      if (n <= 3) { root = makeRod(R, 1, 1, 4, null, null, null, n === 1); slots = 1; decoys = n === 1 ? 0 : 1; }
      else if (n <= 8) { root = R() < 0.5 ? makeRod(R, 2, 1, 4) : makeRod(R, 1, 2, 4); slots = 2; decoys = n <= 5 ? 0 : 1; }
      else if (n <= 12) { root = makeRod(R, 2, 2, 4); slots = n <= 10 ? 2 : 3; decoys = 1; }
      else if (n <= 20) {
        const sub = makeSub(R);
        if (!sub) continue;
        const left = n % 2 === 0;
        root = makeRod(R, left ? 0 : ri(R, 1, 2), left ? ri(R, 1, 2) : 0, 4, left ? sub : null, left ? null : sub);
        slots = n <= 16 ? 2 : 3; decoys = 1;
      } else {
        const s1 = makeSub(R);
        if (!s1) continue;
        const d1 = ri(R, 3, 4), m = total(s1, 'sol') * d1;
        let s2 = null, d2 = 0;
        for (const dd of R() < 0.5 ? [3, 4] : [4, 3]) { if (m % dd) continue; s2 = makeSub(R, m / dd); if (s2) { d2 = dd; break; } }
        if (!s2) continue;
        root = { kind: 'rod', unit: TOP_U, kids: [{ d: -d1, node: s1 }, { d: d2, node: s2 }] };
        slots = n <= 25 ? 3 : 4; decoys = n <= 25 ? 1 : 2;
      }
    }
    if (!root) root = { kind: 'rod', unit: TOP_U, kids: [{ d: -2, node: { kind: 'w', sol: 3, fixed: true } }, { d: 3, node: { kind: 'w', sol: 2, fixed: true } }] };
    // בוחרים אילו משקולות יהיו סלים ריקים
    const ws = [];
    (function walk(node) { if (node.kind === 'w') ws.push(node); else node.kids.forEach(k => walk(k.node)); })(root);
    for (let i = ws.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ws[i], ws[j]] = [ws[j], ws[i]]; }
    const empty = ws.slice(0, Math.min(slots, ws.length));
    empty.forEach((w, i) => { w.fixed = false; w.slot = i; w.cur = 0; w.piece = -1; });
    const pieces = empty.map(w => w.sol);
    for (let k = 0; k < decoys; k++) { let v; do { v = ri(R, 1, 9); } while (pieces.includes(v) && R() < 0.8); pieces.push(v); }
    pieces.sort((a, b) => a - b);
    return { root, slots: empty, pieces };
  }

  // ----- מצב -----
  function rods(node, out) { if (node.kind === 'rod') { out.push(node); node.kids.forEach(k => rods(k.node, out)); } return out; }
  function setup(g, L) {
    const S = g.s;
    S.root = L.root; S.slotNodes = L.slots;
    S.rods = rods(L.root, []);
    for (const r of S.rods) { r.ang = 0; r.va = 0; }
    S.pieces = L.pieces.map((w, i) => ({ id: i, w, slot: -1, x: 0, y: 0, bounce: 0 }));
    layoutTray(S);
    for (const p of S.pieces) { p.x = p.tx; p.y = p.ty; }
    S.trayCur = 0; S.slotCur = 0;
  }
  function layoutTray(S) {
    const inTray = S.pieces.filter(p => p.slot < 0);
    const sp = Math.min(110, 560 / Math.max(1, inTray.length));
    inTray.forEach((p, i) => { p.tx = PX + (i - (inTray.length - 1) / 2) * sp; p.ty = TRAY_Y + 28 - radius(p.w); });
  }
  const radius = (w, sub) => (15 + w * 1.35) * (sub ? 0.88 : 1);

  // מיקומים על המסך: עוברים על העץ, עם הנטייה של כל מוט
  function layout(S) {
    S.spots = [];
    (function place(node, x, y, depth) {
      node.px = x; node.py = y;
      const c = Math.cos(node.ang), s = Math.sin(node.ang);
      for (const k of node.kids) {
        const hx = x + k.d * node.unit * c, hy = y + k.d * node.unit * s;
        k.hx = hx; k.hy = hy;
        if (k.node.kind === 'rod') { k.len = 74; place(k.node, hx, hy + 74, depth + 1); }
        else {
          const sub = depth > 0, len = sub ? 52 : (Math.abs(k.d) % 2 ? 104 : 62);
          const w = k.node.fixed ? k.node.sol : (k.node.piece >= 0 ? S.pieces[k.node.piece].w : 5);
          const r = radius(w, sub);
          k.len = len; k.node.x = hx; k.node.y = hy + len + r; k.node.r = r; k.node.sub = sub;
          if (!k.node.fixed) S.spots[k.node.slot] = k.node;
        }
      }
    })(S.root, PX, PY, 0);
  }
  function stepRods(S) {
    for (const r of S.rods) {
      const t = torque(r.kids, 'cur');
      const target = 0.2 * Math.tanh(t / 14);
      r.va += (target - r.ang) * 0.025; r.va *= 0.9; r.ang += r.va;
    }
  }
  const balanced = S => S.rods.every(r => torque(r.kids, 'cur') === 0);
  const allFilled = S => S.slotNodes.every(n => n.piece >= 0);

  // ----- פעולות (עכבר, מגע, מקלדת, הבוט — כולם כאן) -----
  function placePiece(g, pid, slot) {
    const S = g.s;
    if (S.won || pid < 0 || slot < 0) return;
    const P = S.pieces[pid], node = S.slotNodes[slot];
    if (P.slot === slot) return;
    const from = P.slot;
    if (from >= 0) { S.slotNodes[from].piece = -1; S.slotNodes[from].cur = 0; }
    if (node.piece >= 0) {
      const Q = S.pieces[node.piece];
      if (from >= 0) { Q.slot = from; S.slotNodes[from].piece = Q.id; S.slotNodes[from].cur = Q.w; }
      else Q.slot = -1;
      Q.bounce = 1;
    }
    node.piece = pid; node.cur = P.w; P.slot = slot; P.bounce = 1;
    S.moves++; S.sel = -1;
    layoutTray(S);
    g.sfx('place', { p: 1.25 - P.w * 0.05 });
    g.tone({ f: 260 + P.w * 40, dur: 0.12, type: 'triangle', vol: 0.1, delay: 0.05 });
    check(g);
  }
  function takeBack(g, slot) {
    const S = g.s;
    if (S.won || slot < 0) return;
    const node = S.slotNodes[slot];
    if (node.piece < 0) return;
    const P = S.pieces[node.piece];
    P.slot = -1; node.piece = -1; node.cur = 0;
    layoutTray(S);
    g.sfx('whoosh');
  }
  function check(g) {
    const S = g.s;
    if (!allFilled(S) || !balanced(S)) {
      if (allFilled(S)) { g.msg(g.t('notYet'), 900, '#ffb0a0'); g.sfx('error'); }
      return;
    }
    S.won = true; S.winT = 0;
    if (g.demo) return;
    g.sfx('win');
    const need = S.slotNodes.length;
    let stars = S.moves <= need + 1 ? 3 : S.moves <= need * 2 + 2 ? 2 : 1;
    stars = Math.max(1, stars - S.hints);
    g.after(1.4, () => { if (g.s === S) g.completeLevel(stars, { text: g.t('result', { n: S.moves }), delay: 300 }); });
  }
  function hint(g) {
    const S = g.s;
    if (S.won) return;
    // משבצת שלא מתאימה לפתרון, ומשקולת במשקל הנכון
    for (let i = 0; i < S.slotNodes.length; i++) {
      const n = S.slotNodes[i];
      if (n.piece >= 0 && S.pieces[n.piece].w === n.sol) continue;
      const cand = S.pieces.filter(p => p.w === n.sol && (p.slot < 0 || S.pieces[S.slotNodes[p.slot].piece].w !== S.slotNodes[p.slot].sol));
      if (!cand.length) continue;
      S.hints++;
      S.glow = { slot: i, t: 60 };
      g.sfx('power');
      placePiece(g, cand[0].id, i);
      return;
    }
  }

  // ----- ציור -----
  const CLOUDS = [];
  (function () { const R = GK.U.seeded(44); for (let i = 0; i < 7; i++) CLOUDS.push({ x: R(), y: 0.15 + R() * 0.6, s: 0.6 + R() * 0.7, v: 0.004 + R() * 0.006 }); })();
  function drawRoom(u, ctx, w, h, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#bfe6ff'); gr.addColorStop(1, '#fde8f2');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    for (const c of CLOUDS) {
      const x = ((c.x + t * c.v) % 1.3 - 0.15) * w, y = c.y * h * 0.8, s = c.s * w / 800;
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      for (const [dx, dy, r] of [[0, 0, 30], [28, -10, 24], [52, 2, 26], [24, 10, 26]]) { u.circle(ctx, x + dx * s, y + dy * s, r * s); ctx.fill(); }
    }
    // קורת עץ בתקרה
    const bh = h * 0.06;
    const bg = ctx.createLinearGradient(0, 0, 0, bh);
    bg.addColorStop(0, '#9a6a3e'); bg.addColorStop(1, '#6e4524');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, bh);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(0, bh, w, 4);
  }
  function drawRodBar(u, ctx, r, showNums) {
    const ext = Math.max(...r.kids.map(k => Math.abs(k.d))) * r.unit + 14;
    ctx.save(); ctx.translate(r.px, r.py); ctx.rotate(r.ang);
    u.rr(ctx, -ext, -6, ext * 2, 12, 6);
    const gr = ctx.createLinearGradient(0, -6, 0, 6);
    gr.addColorStop(0, '#e9b97a'); gr.addColorStop(1, '#a8723c');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#6e4524'; ctx.lineWidth = 2; ctx.stroke();
    const maxD = Math.floor((ext - 14) / r.unit);
    for (let d = -maxD; d <= maxD; d++) {
      if (!d) continue;
      ctx.fillStyle = '#6e4524'; ctx.fillRect(d * r.unit - 1, -6, 2, 5);
      if (showNums) u.text(ctx, String(Math.abs(d)), d * r.unit, -16, { size: 12, color: 'rgba(80,50,25,.75)', weight: 800, dir: 'ltr' });
    }
    ctx.fillStyle = '#ffd84d'; u.circle(ctx, 0, 0, 8); ctx.fill(); ctx.strokeStyle = '#6e4524'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  // חיה-משקולת: גוף עגול, אוזניים לפי המשקל, והמספר על הבטן
  function drawCritter(u, ctx, x, y, r, w, o) {
    o = o || {};
    const col = COLS[(w - 1) % 9];
    ctx.save(); ctx.translate(x, y);
    if (o.bounce) ctx.scale(1 + Math.sin(o.bounce * 12) * o.bounce * 0.12, 1 - Math.sin(o.bounce * 12) * o.bounce * 0.12);
    if (o.lift) { ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 8; }
    if (o.glow) { ctx.shadowColor = '#fff27a'; ctx.shadowBlur = 26; }
    const kind = (w - 1) % 3, dark = GK.U.shade(col, -0.25);
    ctx.fillStyle = dark;
    if (kind === 0) { u.circle(ctx, -r * 0.62, -r * 0.7, r * 0.34); ctx.fill(); u.circle(ctx, r * 0.62, -r * 0.7, r * 0.34); ctx.fill(); }
    else if (kind === 1) { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * r * 0.85, -r * 0.25); ctx.lineTo(sx * r * 0.7, -r * 1.15); ctx.lineTo(sx * r * 0.2, -r * 0.8); ctx.closePath(); ctx.fill(); } }
    else { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * r * 0.42, -r * 1.0, r * 0.16, r * 0.42, sx * 0.25, 0, Math.PI * 2); ctx.fill(); } }
    const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    gr.addColorStop(0, GK.U.shade(col, 0.45)); gr.addColorStop(1, col);
    ctx.fillStyle = gr; u.circle(ctx, 0, 0, r); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.lineWidth = 2; ctx.strokeStyle = dark; ctx.stroke();
    // פנים
    ctx.fillStyle = '#2a2040';
    const blink = o.blink;
    if (blink) { ctx.fillRect(-r * 0.4, -r * 0.3, r * 0.22, r * 0.06); ctx.fillRect(r * 0.18, -r * 0.3, r * 0.22, r * 0.06); }
    else { u.circle(ctx, -r * 0.3, -r * 0.28, r * 0.11); ctx.fill(); u.circle(ctx, r * 0.3, -r * 0.28, r * 0.11); ctx.fill(); }
    ctx.strokeStyle = '#2a2040'; ctx.lineWidth = Math.max(1.5, r * 0.07); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -r * 0.12, r * 0.16, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.fillStyle = 'rgba(255,110,140,.45)'; u.circle(ctx, -r * 0.55, -r * 0.08, r * 0.12); ctx.fill(); u.circle(ctx, r * 0.55, -r * 0.08, r * 0.12); ctx.fill();
    // בטן עם המספר
    ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.beginPath(); ctx.ellipse(0, r * 0.4, r * 0.42, r * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    u.text(ctx, String(w), 0, r * 0.42, { size: r * 0.62, color: '#3a2a55', weight: 900, dir: 'ltr' });
    // לולאה לתלייה
    ctx.strokeStyle = '#8a6a50'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -r - 3, 4, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function drawSlot(u, ctx, x, y, r, hot, t) {
    ctx.save();
    ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 0.5;
    ctx.strokeStyle = hot ? '#ff7a3d' : 'rgba(90,60,120,.65)'; ctx.lineWidth = hot ? 4 : 3;
    ctx.fillStyle = hot ? 'rgba(255,220,150,.45)' : 'rgba(255,255,255,.35)';
    u.circle(ctx, x, y, r); ctx.fill(); ctx.stroke();
    ctx.restore();
    u.text(ctx, '?', x, y + 2, { size: r * 0.9, color: hot ? '#ff7a3d' : 'rgba(90,60,120,.6)', weight: 900, dir: 'ltr' });
  }
  function drawSums(g, ctx, r) {
    let L = 0, Rt = 0;
    for (const k of r.kids) { const v = total(k.node, 'cur') * k.d; if (k.d < 0) L -= v; else Rt += v; }
    const ext = Math.max(...r.kids.map(k => Math.abs(k.d))) * r.unit;
    const ok = L === Rt;
    const pos = sgn => ({ x: r.px + sgn * (ext + 30) * Math.cos(r.ang), y: r.py + sgn * (ext + 30) * Math.sin(r.ang) - 6 });
    for (const [sgn, v] of [[-1, L], [1, Rt]]) {
      const p = pos(sgn);
      g.rr(ctx, p.x - 20, p.y - 13, 40, 26, 13); ctx.fillStyle = ok ? '#5bd46b' : 'rgba(255,255,255,.9)'; ctx.fill();
      ctx.strokeStyle = ok ? '#2f8f3a' : '#d07a5a'; ctx.lineWidth = 2; ctx.stroke();
      g.text(ctx, String(v), p.x, p.y + 1, { size: 15, color: ok ? '#ffffff' : '#7a3a20', weight: 900, dir: 'ltr' });
    }
  }
  function drawString(ctx, x1, y1, x2, y2) { ctx.strokeStyle = '#7a6a60'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  function drawMobile(g, ctx, S, t, o) {
    o = o || {};
    drawString(ctx, PX, 30, PX, PY);
    (function draw(node, depth) {
      for (const k of node.kids) {
        if (k.node.kind === 'rod') { drawString(ctx, k.hx, k.hy, k.hx, k.hy + k.len); draw(k.node, depth + 1); }
        else drawString(ctx, k.hx, k.hy, k.node.x, k.node.y - k.node.r - 6);
      }
      drawRodBar(g, ctx, node, depth === 0);
      for (const k of node.kids) {
        if (k.node.kind === 'rod') continue;
        const n = k.node;
        if (n.fixed) drawCritter(g, ctx, n.x, n.y, n.r, n.sol, { blink: (t + n.sol * 0.7) % 4 < 0.12 });
        else if (n.piece >= 0) {
          const P = S.pieces[n.piece];
          if (!(S.drag && S.drag.pid === P.id && S.drag.moved)) drawCritter(g, ctx, n.x, n.y, radius(P.w, n.sub), P.w, { bounce: P.bounce, glow: S.glow && S.glow.slot === n.slot && S.glow.t > 0 });
          if (!o.cover && S.slotCur === n.slot && S.kbd) { ctx.strokeStyle = '#ff7a3d'; ctx.lineWidth = 3; g.circle(ctx, n.x, n.y, radius(P.w, n.sub) + 7); ctx.stroke(); }
        } else drawSlot(g, ctx, n.x, n.y, radius(5, n.sub), S.hotSlot === n.slot || (S.kbd && S.slotCur === n.slot), t * 60);
      }
      if (!o.cover) drawSums(g, ctx, node);
    })(S.root, 0);
  }

  const T = {
    he: { title: 'מובייל החיות', tagline: 'אזנו את המובייל!', help: ['גררו חיה מהמדף אל סל ריק (או הקישו על חיה ואז על סל)', 'כל מוט צריך להיות מאוזן: משקל × מרחק משמאל = משקל × מרחק מימין', 'המספרים בקצוות המוט מראים את הסכום בכל צד — כשהם ירוקים, המוט מאוזן', 'מקלדת: ←→ בוחרים חיה, ↑↓ בוחרים סל, רווח תולה, H רמז, R מההתחלה'], helpTouch: ['גררו חיה מהמדף אל סל ריק (או הקישו על חיה ואז על סל)', 'כל מוט צריך להיות מאוזן: משקל × מרחק משמאל = משקל × מרחק מימין', 'המספרים בקצוות המוט מראים את הסכום בכל צד — ירוק = מאוזן'], notYet: 'עוד לא מאוזן...', result: 'תליות: {n}', placements: 'תליות', hint: 'רמז', balancedMsg: 'מאוזן!' },
    en: { title: 'Animal Mobile', tagline: 'Balance the mobile!', help: ['Drag an animal from the shelf to an empty basket (or tap an animal, then a basket)', 'Every rod must balance: weight × distance on the left = weight × distance on the right', 'The numbers at the rod ends show each side’s total — green means balanced', 'Keys: ←→ pick an animal, ↑↓ pick a basket, Space hangs it, H hint, R restart'], helpTouch: ['Drag an animal from the shelf to an empty basket (or tap an animal, then a basket)', 'Every rod must balance: weight × distance on the left = weight × distance on the right', 'The numbers at the rod ends show each side’s total — green = balanced'], notYet: 'Not balanced yet...', result: 'Hangs: {n}', placements: 'Hangs', hint: 'Hint', balancedMsg: 'Balanced!' },
    ar: { title: 'متحرّكة الحيوانات', tagline: 'وازن المتحرّكة!', help: ['اسحب حيواناً من الرف إلى سلة فارغة (أو المس حيواناً ثم سلة)', 'كل عصا يجب أن تتوازن: الوزن × المسافة يساراً = الوزن × المسافة يميناً', 'الأرقام عند طرفي العصا تُظهر مجموع كل جهة — الأخضر يعني متوازنة', 'المفاتيح: ←→ لاختيار حيوان، ↑↓ لاختيار سلة، المسافة للتعليق، H تلميح، R من جديد'], helpTouch: ['اسحب حيواناً من الرف إلى سلة فارغة (أو المس حيواناً ثم سلة)', 'كل عصا يجب أن تتوازن: الوزن × المسافة يساراً = الوزن × المسافة يميناً', 'الأرقام عند طرفي العصا تُظهر المجموع — الأخضر = متوازنة'], notYet: 'لم تتوازن بعد...', result: 'التعليقات: {n}', placements: 'تعليقات', hint: 'تلميح', balancedMsg: 'متوازنة!' },
    es: { title: 'Móvil de Animales', tagline: '¡Equilibra el móvil!', help: ['Arrastra un animal del estante a una cesta vacía (o toca un animal y luego una cesta)', 'Cada barra debe equilibrarse: peso × distancia a la izquierda = peso × distancia a la derecha', 'Los números en los extremos muestran el total de cada lado: verde = equilibrado', 'Teclas: ←→ eligen animal, ↑↓ eligen cesta, Espacio lo cuelga, H pista, R reiniciar'], helpTouch: ['Arrastra un animal del estante a una cesta vacía (o toca un animal y luego una cesta)', 'Cada barra debe equilibrarse: peso × distancia a la izquierda = peso × distancia a la derecha', 'Los números en los extremos muestran el total: verde = equilibrado'], notYet: 'Aún no está equilibrado...', result: 'Colgados: {n}', placements: 'Colgados', hint: 'Pista', balancedMsg: '¡Equilibrado!' },
    fr: { title: 'Le Mobile des Animaux', tagline: 'Équilibre le mobile !', help: ['Fais glisser un animal de l’étagère vers un panier vide (ou touche un animal puis un panier)', 'Chaque tige doit être en équilibre : poids × distance à gauche = poids × distance à droite', 'Les nombres aux bouts de la tige montrent le total de chaque côté — vert = équilibré', 'Clavier : ←→ choisir un animal, ↑↓ choisir un panier, Espace pour accrocher, H indice, R recommencer'], helpTouch: ['Fais glisser un animal de l’étagère vers un panier vide (ou touche un animal puis un panier)', 'Chaque tige doit être en équilibre : poids × distance à gauche = poids × distance à droite', 'Les nombres aux bouts montrent le total — vert = équilibré'], notYet: 'Pas encore équilibré...', result: 'Accrochages : {n}', placements: 'Accrochages', hint: 'Indice', balancedMsg: 'Équilibré !' },
    pt: { title: 'Móbile dos Bichos', tagline: 'Equilibre o móbile!', help: ['Arraste um bicho da prateleira para uma cesta vazia (ou toque num bicho e depois numa cesta)', 'Cada haste precisa equilibrar: peso × distância à esquerda = peso × distância à direita', 'Os números nas pontas mostram o total de cada lado — verde = equilibrado', 'Teclas: ←→ escolhem o bicho, ↑↓ a cesta, Espaço pendura, H dica, R recomeçar'], helpTouch: ['Arraste um bicho da prateleira para uma cesta vazia (ou toque num bicho e depois numa cesta)', 'Cada haste precisa equilibrar: peso × distância à esquerda = peso × distância à direita', 'Os números nas pontas mostram o total — verde = equilibrado'], notYet: 'Ainda não equilibrou...', result: 'Penduradas: {n}', placements: 'Penduradas', hint: 'Dica', balancedMsg: 'Equilibrado!' },
    ru: { title: 'Мобиль зверят', tagline: 'Уравновесь мобиль!', help: ['Перетащи зверька с полки в пустую корзинку (или нажми на зверька, потом на корзинку)', 'Каждая палочка должна быть в равновесии: вес × расстояние слева = вес × расстояние справа', 'Числа на концах палочки — сумма каждой стороны; зелёные — равновесие', 'Клавиши: ←→ выбрать зверька, ↑↓ выбрать корзинку, пробел — повесить, H — подсказка, R — заново'], helpTouch: ['Перетащи зверька с полки в пустую корзинку (или нажми на зверька, потом на корзинку)', 'Каждая палочка должна быть в равновесии: вес × расстояние слева = вес × расстояние справа', 'Числа на концах — сумма каждой стороны; зелёные — равновесие'], notYet: 'Пока не уравновешено...', result: 'Подвешиваний: {n}', placements: 'Подвешивания', hint: 'Подсказка', balancedMsg: 'Равновесие!' },
    de: { title: 'Tier-Mobile', tagline: 'Bring das Mobile ins Gleichgewicht!', help: ['Zieh ein Tier vom Regal in einen leeren Korb (oder tippe ein Tier und dann einen Korb)', 'Jede Stange muss im Gleichgewicht sein: Gewicht × Abstand links = Gewicht × Abstand rechts', 'Die Zahlen an den Stangenenden zeigen die Summe jeder Seite — grün = im Gleichgewicht', 'Tasten: ←→ Tier wählen, ↑↓ Korb wählen, Leertaste aufhängen, H Tipp, R neu'], helpTouch: ['Zieh ein Tier vom Regal in einen leeren Korb (oder tippe ein Tier und dann einen Korb)', 'Jede Stange muss im Gleichgewicht sein: Gewicht × Abstand links = Gewicht × Abstand rechts', 'Die Zahlen an den Enden zeigen die Summe — grün = im Gleichgewicht'], notYet: 'Noch nicht im Gleichgewicht...', result: 'Aufhängungen: {n}', placements: 'Aufhängungen', hint: 'Tipp', balancedMsg: 'Im Gleichgewicht!' },
  };

  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level + '/' + LEVELS], [g.t('placements'), S.moves], [g.t('hint') + ' (H)', S.hints]]);
  }
  const HINT_BTN = { x: 712, y: 482, r: 34 };

  function pieceAt(S, x, y) {
    for (const P of S.pieces) if (P.slot < 0 && Math.hypot(x - P.x, y - P.y) < radius(P.w) + 8) return P.id;
    for (const n of S.slotNodes) if (n.piece >= 0 && Math.hypot(x - n.x, y - n.y) < n.r + 6) return n.piece;
    return -1;
  }
  function slotAt(S, x, y) {
    let best = -1, bd = 1e9;
    for (const n of S.slotNodes) { const d = Math.hypot(x - n.x, y - n.y); if (d < Math.max(n.r, 24) + 28 && d < bd) { bd = d; best = n.slot; } }
    return best;
  }

  GK.register('balance-scale', {
    w: W, h: H, bg: '#cfeaff', accent: '#ff7a3d',
    levels: LEVELS,
    text: T,

    init(g) {
      g.s = { t: 0, moves: 0, hints: 0, won: false, winT: 0, drag: null, sel: -1, hotSlot: -1, kbd: false, botT: 0, glow: null };
      const L = buildLevel(g.demo ? 14 : g.level);
      setup(g, L);
      if (g.demo) { for (const n of g.s.slotNodes) { const P = g.s.pieces.find(p => p.w === n.sol && p.slot < 0); if (P) { P.slot = n.slot; n.piece = P.id; n.cur = P.w; } } layoutTray(g.s); for (const P of g.s.pieces) { P.x = P.tx; P.y = P.ty; } }
      layout(g.s);
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      stepRods(S);
      layout(S);
      for (const P of S.pieces) {
        P.bounce = Math.max(0, P.bounce - 0.04);
        if (P.slot < 0 && !(S.drag && S.drag.pid === P.id && S.drag.moved)) { P.x += (P.tx - P.x) * 0.25; P.y += (P.ty - P.y) * 0.25; }
      }
      if (S.glow && S.glow.t > 0) S.glow.t--;
      if (S.won) {
        S.winT++;
        if (S.winT === 30) for (const n of S.slotNodes.concat()) g.burst(n.x, n.y, { n: 14, color: ['#fff27a', '#ffffff', '#ff9ad5', '#7fd0ff'], speed: 4, life: 45, gravity: 0.05 });
        if (S.winT === 30) g.flash('#ffffff', 0.2);
      }
      hud(g);
    },
    idle(g) { const S = g.s; if (S && S.rods) { S.t += 1 / 60; stepRods(S); layout(S); } },

    // בוט לבדיקות: תולה בכל פעם את החיה הנכונה בסל הבא, דרך אותה פעולה של השחקן
    bot(g) {
      const S = g.s;
      if (S.won || S.drag) return;
      if (++S.botT < 30) return;
      S.botT = 0;
      for (let i = 0; i < S.slotNodes.length; i++) {
        const n = S.slotNodes[i];
        if (n.piece >= 0 && S.pieces[n.piece].w === n.sol) continue;
        const P = S.pieces.find(p => p.w === n.sol && (p.slot < 0 || S.pieces[S.slotNodes[p.slot].piece].w !== S.slotNodes[p.slot].sol));
        if (P) { placePiece(g, P.id, i); return; }
      }
    },

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (c === 'KeyH' && !e.repeat) return hint(g);
      if (c === 'KeyR' && !e.repeat) return g.start(g.level);
      if (S.won) return;
      const tray = S.pieces.filter(p => p.slot < 0);
      if (c === 'ArrowLeft' || c === 'KeyA' || c === 'ArrowRight' || c === 'KeyD') {
        S.kbd = true;
        if (tray.length) { const dir = c === 'ArrowLeft' || c === 'KeyA' ? -1 : 1; S.trayCur = ((S.trayCur + dir) % tray.length + tray.length) % tray.length; g.sfx('tick'); }
        return;
      }
      if (c === 'ArrowUp' || c === 'KeyW' || c === 'ArrowDown' || c === 'KeyS') {
        S.kbd = true;
        const n = S.slotNodes.length, dir = c === 'ArrowUp' || c === 'KeyW' ? -1 : 1;
        S.slotCur = ((S.slotCur + dir) % n + n) % n; g.sfx('tick');
        return;
      }
      if ((c === 'Space' || c === 'Enter' || c === 'NumpadEnter') && !e.repeat) {
        S.kbd = true;
        if (tray.length) placePiece(g, tray[Math.min(S.trayCur, tray.length - 1)].id, S.slotCur);
        return;
      }
      if (c === 'Backspace' || c === 'KeyX' || c === 'Delete') takeBack(g, S.slotCur);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (S.won) return;
      if (type === 'down') {
        if (Math.hypot(p.x - HINT_BTN.x, p.y - HINT_BTN.y) < HINT_BTN.r + 6) return hint(g);
        if (p.kind === 'mouse') S.kbd = false;
        const pid = pieceAt(S, p.x, p.y);
        if (pid >= 0) { S.drag = { pid, sx: p.x, sy: p.y, moved: false }; return; }
        const sl = slotAt(S, p.x, p.y);
        if (sl >= 0 && S.sel >= 0) placePiece(g, S.sel, sl);
        else S.sel = -1;
        return;
      }
      if (type === 'move') {
        if (S.drag && p.down) {
          const P = S.pieces[S.drag.pid];
          if (!S.drag.moved && Math.hypot(p.x - S.drag.sx, p.y - S.drag.sy) > 10) { S.drag.moved = true; S.sel = -1; }
          if (S.drag.moved) { P.x = p.x; P.y = p.y; S.hotSlot = slotAt(S, p.x, p.y); }
        }
        return;
      }
      if (type === 'up' && S.drag) {
        const d = S.drag, P = S.pieces[d.pid];
        S.drag = null; S.hotSlot = -1;
        if (!d.moved) {
          // הקשה בלי גרירה: בוחרים חיה (ואם כבר תלויה — מחזירים למדף)
          if (P.slot >= 0) { if (S.sel >= 0 && S.sel !== P.id) placePiece(g, S.sel, P.slot); else takeBack(g, P.slot); }
          else { S.sel = S.sel === P.id ? -1 : P.id; g.sfx('tick'); }
          return;
        }
        const sl = slotAt(S, p.x, p.y);
        if (sl >= 0) placePiece(g, P.id, sl);
        else if (P.slot >= 0) takeBack(g, P.slot);
        else g.sfx('whoosh');
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S || !S.rods) return;
      const t = S.t;
      drawRoom(g, ctx, W, H, t);
      // המדף
      g.rr(ctx, 70, TRAY_Y + 30, 660, 16, 8); ctx.fillStyle = '#a8723c'; ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(80, TRAY_Y + 46, 640, 6);
      drawMobile(g, ctx, S, t);
      const tray = S.pieces.filter(p => p.slot < 0);
      for (const P of S.pieces) {
        if (P.slot >= 0 && !(S.drag && S.drag.pid === P.id && S.drag.moved)) continue;
        const lifted = S.drag && S.drag.pid === P.id && S.drag.moved;
        const sel = S.sel === P.id || (S.kbd && tray[Math.min(S.trayCur, tray.length - 1)] === P);
        if (sel && !lifted) { ctx.fillStyle = 'rgba(255,122,61,.25)'; g.circle(ctx, P.x, P.y, radius(P.w) + 12); ctx.fill(); }
        drawCritter(g, ctx, P.x, P.y - (sel ? 6 : 0), radius(P.w), P.w, { lift: lifted, bounce: P.bounce });
      }
      if (!g.demo) {
        ctx.fillStyle = 'rgba(255,255,255,.85)'; g.circle(ctx, HINT_BTN.x, HINT_BTN.y, HINT_BTN.r); ctx.fill();
        ctx.strokeStyle = '#ff7a3d'; ctx.lineWidth = 3; ctx.stroke();
        g.text(ctx, '💡', HINT_BTN.x, HINT_BTN.y + 1, { size: 26, dir: 'ltr' });
        if (!g.touch) g.text(ctx, 'H', HINT_BTN.x + 26, HINT_BTN.y + 26, { size: 13, color: '#ff7a3d', dir: 'ltr' });
      }
      if (S.won) {
        const a = Math.min(1, S.winT / 30);
        g.text(ctx, g.t('balancedMsg'), PX, 448, { size: 40 * (0.7 + 0.3 * a), color: '#ffffff', stroke: '#ff7a3d', strokeW: 8, alpha: a });
      }
    },

    cover(ctx, w, h, k) {
      drawRoom(k, ctx, w, h, 3);
      const S = { t: 0, pieces: [], drag: null, glow: null, kbd: false, hotSlot: -1, slotCur: -1 };
      const L = buildLevel(22);
      Object.assign(S, { root: L.root, slotNodes: L.slots, rods: rods(L.root, []) });
      S.rods.forEach((r, i) => { r.ang = [0, -0.12, 0.1][i] || 0; });
      L.slots.forEach((n, i) => { if (i < L.slots.length - 1) { S.pieces.push({ id: i, w: n.sol, slot: i, bounce: 0 }); n.piece = i; n.cur = n.sol; } else n.piece = -1; });
      ctx.save(); ctx.translate(w / 2 - PX * 1.15, -10); ctx.scale(1.15, 1.15);
      layout(S);
      drawMobile(k, ctx, S, 0, { cover: true });
      ctx.restore();
      const last = L.slots[L.slots.length - 1];
      drawCritter(k, ctx, w * 0.84, h * 0.8, 40, last.sol, { lift: true });
      drawCritter(k, ctx, w * 0.12, h * 0.82, 30, 2, {});
      ctx.strokeStyle = 'rgba(255,122,61,.8)'; ctx.lineWidth = 5; ctx.setLineDash([10, 10]);
      ctx.beginPath(); ctx.moveTo(w * 0.8, h * 0.72); ctx.quadraticCurveTo(w * 0.78, h * 0.55, w * 0.7, h * 0.5); ctx.stroke(); ctx.setLineDash([]);
    },

    dev: { buildLevel, torque, total },
  });
})();
