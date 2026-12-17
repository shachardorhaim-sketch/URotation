// ============================================================
//  מקהלת הצפרדעים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  שש צפרדעים על עלי נופר בבריכה בלילה. כל צפרדע שרה צליל משלה ונדלקת.
//  מקשיבים לשיר שהולך ומתארך — וחוזרים עליו בדיוק. ברמה קשה הצפרדעים גם מחליפות מקומות.
//  2 שחקנים: בונים שיר ביחד — כל אחד חוזר על כל השיר ומוסיף צליל. מי שטועה מפסיד.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600, N = 6;
  const CX = 400, CY = 318, RX = 278, RY = 200;
  const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];      // דו רה מי סול לה דו — סולם פנטטוני
  const FROG = [
    { body: '#6fd34a', belly: '#d9ffb0', sac: '#f4ffd6' },
    { body: '#2cc6b4', belly: '#b9fff4', sac: '#e6fffb' },
    { body: '#4b9cff', belly: '#cfe4ff', sac: '#eef6ff' },
    { body: '#a46bff', belly: '#e6d6ff', sac: '#f6efff' },
    { body: '#ff6fae', belly: '#ffd6ea', sac: '#fff0f7' },
    { body: '#ff9d3a', belly: '#ffe1bd', sac: '#fff4e6' },
  ];
  const ON = [36, 27, 19], GAP = [16, 12, 8];
  const KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3, Numpad5: 4, Numpad6: 5, KeyQ: 0, KeyW: 1, KeyE: 2, KeyA: 3, KeyS: 4, KeyD: 5 };
  const PCOL = ['#ffd84d', '#7fe0ff'];

  const padPos = i => { const a = -Math.PI / 2 + i * Math.PI * 2 / N; return { x: CX + Math.cos(a) * RX, y: CY + Math.sin(a) * RY }; };
  const PADS = Array.from({ length: N }, (_, i) => padPos(i));

  // ----- מצב -----
  function frogsInit() {
    return FROG.map((f, i) => ({ id: i, pad: i, x: PADS[i].x, y: PADS[i].y, sing: 0, sad: 0, hop: null, blink: 0, look: 0 }));
  }
  function onT(g) { const S = g.s; return Math.max(11, ON[g.diff] - S.seq.length * 0.7); }
  function gapT(g) { return Math.max(6, GAP[g.diff] - S_len(g) * 0.3); }
  const S_len = g => g.s.seq.length;

  function setPhase(g, ph, t) { const S = g.s; S.phase = ph; S.pt = 0; S.pdur = t || 0; }

  // צפרדע שרה: צליל, זוהר, אדוות ותו קטן שעף
  function sing(g, id, quiet) {
    const S = g.s, f = S.frogs[id];
    f.sing = 1; f.look = 0;
    S.ripples.push({ x: f.x, y: f.y + 18, r: 40, a: 1, col: FROG[id].body });
    if (!quiet) {
      g.tone({ f: NOTES[id], dur: 0.34, type: 'triangle', vol: 0.2 });
      g.tone({ f: NOTES[id] * 2, dur: 0.14, type: 'sine', vol: 0.05 });
      g.tone({ f: NOTES[id] * 0.5, f2: NOTES[id] * 0.52, dur: 0.08, type: 'square', vol: 0.025 });
    }
    g.float(f.x + 26, f.y - 54, '♪', { color: FROG[id].belly, size: 30, speed: 1.4, life: 50 });
  }

  function newRound(g) {
    const S = g.s;
    S.seq.push(Math.floor(Math.random() * N));
    startShow(g);
  }
  function startShow(g) {
    const S = g.s;
    S.si = 0; S.ii = 0;
    // רמה קשה: כל 3 סיבובים שתי צפרדעים קופצות ומחליפות עלים
    if (g.diff === 2 && !S.two && S.seq.length >= 3 && S.seq.length % 3 === 0 && !S.swapped[S.seq.length]) {
      S.swapped[S.seq.length] = 1;
      swapFrogs(g);
      setPhase(g, 'pre', 80);
      return;
    }
    setPhase(g, 'pre', 42);
  }
  function swapFrogs(g) {
    const S = g.s;
    const a = Math.floor(Math.random() * N);
    let b = (a + 1 + Math.floor(Math.random() * (N - 1))) % N;
    const fa = S.frogs.find(f => f.pad === a), fb = S.frogs.find(f => f.pad === b);
    fa.hop = { from: a, to: b, t: 0 }; fb.hop = { from: b, to: a, t: 0 };
    fa.pad = b; fb.pad = a;
    g.msg(g.t('swap'), 1100, '#b6ff7a');
    g.sfx('whoosh');
  }

  // לחיצה של השחקן (עכבר, מגע, מקלדת או הבוט)
  function press(g, id) {
    const S = g.s;
    if (id < 0 || id >= N) return;
    if (S.phase === 'input') {
      const want = S.seq[S.ii];
      if (id !== want) return mistake(g, id);
      sing(g, id);
      S.ii++;
      if (S.ii >= S.seq.length) {
        if (S.two) { setPhase(g, 'add'); g.sfx('coin'); return; }
        g.score = S.seq.length;
        const f = S.frogs[id];
        g.burst(CX, CY, { n: 30, color: ['#fff7a0', '#ffffff', FROG[id].body], speed: 4, life: 45, gravity: 0.02 });
        g.float(CX, CY - 70, '+1', { color: '#fff7a0', size: 32 });
        g.after(0.25, () => g.sfx('score', { p: 1 + Math.min(S.seq.length, 15) * 0.03 }));
        if (S.seq.length % 5 === 0) { g.msg(g.t('nice', { n: S.seq.length }), 1200, '#fff7a0'); g.flash('#fff3b0', 0.12); }
        for (const fr of S.frogs) fr.happy = 70;
        setPhase(g, 'good', 55);
        void f;
      }
    } else if (S.phase === 'add') {
      sing(g, id);
      S.seq.push(id);
      S.turn = 1 - S.turn;
      g.burst(S.frogs[id].x, S.frogs[id].y, { n: 18, color: [PCOL[1 - S.turn], '#ffffff'], speed: 3, life: 34 });
      S.ii = 0;
      setPhase(g, 'pass', 60);
    }
  }
  function mistake(g, id) {
    const S = g.s, f = S.frogs[id];
    f.sad = 60;
    const right = S.frogs[S.seq[S.ii]];
    right.hint = 80;
    g.tone({ f: 150, f2: 90, dur: 0.32, type: 'sawtooth', vol: 0.08 });
    g.sfx('error');
    g.shake(8); g.flash('#ff4d6d', 0.2);
    if (S.two) {
      const winner = 1 - S.turn;
      setPhase(g, 'done');
      S.wins[winner]++;
      g.after(1.3, () => { if (g.s === S) g.end({ winner: g.t(winner ? 'p2' : 'p1'), score: null, text: g.t('songLen', { n: S.seq.length }) }); });
      return;
    }
    S.lives--;
    if (S.lives <= 0) {
      setPhase(g, 'done');
      const best = S.seq.length - 1;
      g.after(1.4, () => { if (g.s === S) g.end({ score: best, text: g.t('reached', { n: best }) }); });
      return;
    }
    g.msg(g.t('again'), 1100, '#ffb0c8');
    S.ii = 0;
    g.after(1.2, () => { if (g.s === S) startShow(g); });
    setPhase(g, 'wait');
  }

  // ----- בוט לבדיקות: לוחץ על הצפרדע הנכונה (לפעמים טועה) -----
  function bot(g) {
    const S = g.s;
    if (S.phase !== 'input' && S.phase !== 'add') { S.botT = 0; return; }
    if (++S.botT < S.botWait) return;
    S.botT = 0; S.botWait = 14 + Math.floor(Math.random() * 18);
    if (S.phase === 'add') return press(g, Math.floor(Math.random() * N));
    const want = S.seq[S.ii];
    press(g, Math.random() < 0.035 ? (want + 1) % N : want);
  }

  // ----- ציור -----
  const STARS = [], FLIES = [], REEDS = [];
  (function () {
    const R = GK.U.seeded(77);
    for (let i = 0; i < 70; i++) STARS.push({ x: R(), y: R(), s: 0.6 + R() * 1.6, p: R() * 6 });
    for (let i = 0; i < 14; i++) FLIES.push({ x: R(), y: R(), p: R() * 6, sp: 0.3 + R() * 0.5 });
    for (let i = 0; i < 22; i++) REEDS.push({ side: i % 2, x: R(), h: 0.5 + R() * 0.6, b: R() * 6 });
  })();
  function drawPond(u, ctx, w, h, t) {
    const gr = ctx.createRadialGradient(w * 0.5, h * 0.52, 40, w * 0.5, h * 0.55, w * 0.75);
    gr.addColorStop(0, '#1d5a6e'); gr.addColorStop(0.55, '#123b55'); gr.addColorStop(1, '#0a1f35');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    // השתקפות כוכבים וירח במים
    for (const s of STARS) { ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 1.5 + s.p); ctx.fillStyle = '#dff6ff'; ctx.fillRect(s.x * w, s.y * h, s.s, s.s); }
    ctx.globalAlpha = 1;
    const mx = w * 0.84, my = h * 0.16, mr = w * 0.05;
    const mg = ctx.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 2.8);
    mg.addColorStop(0, 'rgba(255,250,210,.5)'); mg.addColorStop(1, 'rgba(255,250,210,0)');
    ctx.fillStyle = mg; ctx.fillRect(mx - mr * 3, my - mr * 3, mr * 6, mr * 6);
    ctx.fillStyle = 'rgba(255,248,214,.85)';
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(mx + Math.sin(t * 1.3 + k) * 3, my + (k - 2) * mr * 0.32, mr * (1 - Math.abs(k - 2) * 0.22), mr * 0.1, 0, 0, Math.PI * 2); ctx.fill(); }
    // גלים עדינים
    ctx.strokeStyle = 'rgba(160,230,255,.08)'; ctx.lineWidth = 2;
    for (let k = 0; k < 9; k++) {
      const y = (k + 0.5) * h / 9;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 20) { const yy = y + Math.sin(x * 0.02 + t * 0.8 + k) * 4; if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
      ctx.stroke();
    }
    // קני סוף בפינות
    for (const r of REEDS) {
      const bx = r.side ? w - 10 - r.x * w * 0.09 : 10 + r.x * w * 0.09, by = h + 10, hh = r.h * h * 0.33;
      const sway = Math.sin(t * 0.9 + r.b) * 6;
      ctx.strokeStyle = '#2f6b3a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + sway * 0.5, by - hh * 0.5, bx + sway, by - hh); ctx.stroke();
      if (r.h > 0.75) { ctx.fillStyle = '#7a4a26'; u.rr(ctx, bx + sway - 5, by - hh - 4, 10, 28, 5); ctx.fill(); }
    }
  }
  function drawFlies(u, ctx, w, h, t) {
    for (const f of FLIES) {
      const x = (f.x * w + Math.sin(t * f.sp + f.p) * 40), y = (f.y * h + Math.cos(t * f.sp * 1.3 + f.p) * 30);
      const a = 0.4 + 0.6 * Math.max(0, Math.sin(t * 2 + f.p * 3));
      const gr = ctx.createRadialGradient(x, y, 0, x, y, 14);
      gr.addColorStop(0, 'rgba(255,250,150,' + (0.9 * a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,250,150,0)');
      ctx.fillStyle = gr; ctx.fillRect(x - 14, y - 14, 28, 28);
    }
  }
  function drawPad(u, ctx, x, y, s, glow, col, t, seed) {
    ctx.save(); ctx.translate(x, y + 20);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(4, 8, 74 * s, 44 * s, 0, 0, Math.PI * 2); ctx.fill();
    if (glow > 0) {
      ctx.save(); ctx.globalAlpha = glow; ctx.shadowColor = col; ctx.shadowBlur = 40;
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 80 * s, 50 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    const rot = Math.sin(seed) * 0.6 + Math.sin(t * 0.4 + seed) * 0.03;
    ctx.beginPath(); ctx.ellipse(0, 0, 72 * s, 42 * s, 0, rot + 0.22, rot + Math.PI * 2 - 0.22); ctx.lineTo(0, 0); ctx.closePath();
    const gr = ctx.createRadialGradient(-18 * s, -12 * s, 6, 0, 0, 74 * s);
    gr.addColorStop(0, '#7fd66a'); gr.addColorStop(0.8, '#3f9d45'); gr.addColorStop(1, '#2a7034');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = 'rgba(30,80,35,.55)'; ctx.lineWidth = 2;
    for (let k = 1; k < 8; k++) { const a = rot + 0.22 + k * (Math.PI * 2 - 0.44) / 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 64 * s, Math.sin(a) * 37 * s); ctx.stroke(); }
    ctx.restore();
  }
  function drawFrog(u, ctx, x, y, s, f, t, mood) {
    const c = FROG[f.id], sg = f.sing || 0;
    ctx.save(); ctx.translate(x, y);
    const squash = 1 + sg * 0.08, hop = f.hopY || 0;
    ctx.translate(0, -hop);
    ctx.scale(s * (1 + sg * 0.04), s / squash * (1 + sg * 0.1));
    // רגליים אחוריות
    ctx.fillStyle = GK.U.shade(c.body, -0.2);
    ctx.beginPath(); ctx.ellipse(-30, 18, 18, 11, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(30, 18, 18, 11, 0.4, 0, Math.PI * 2); ctx.fill();
    // גוף
    const gr = ctx.createRadialGradient(-10, -14, 4, 0, 0, 44);
    gr.addColorStop(0, GK.U.shade(c.body, 0.35)); gr.addColorStop(1, c.body);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, 36, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.belly; ctx.beginPath(); ctx.ellipse(0, 10, 22, 16, 0, 0, Math.PI * 2); ctx.fill();
    // שק הקול — מתנפח כשהצפרדע שרה
    if (sg > 0.02) {
      const r = 6 + sg * 17;
      ctx.fillStyle = c.sac; ctx.globalAlpha = 0.95;
      u.circle(ctx, 0, 12 + r * 0.4, r); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; u.circle(ctx, -r * 0.35, 12, r * 0.25); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // רגליים קדמיות
    ctx.fillStyle = GK.U.shade(c.body, -0.12);
    ctx.beginPath(); ctx.ellipse(-18, 26, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(18, 26, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
    // עיניים
    for (const sx of [-17, 17]) {
      ctx.fillStyle = c.body; u.circle(ctx, sx, -24, 14); ctx.fill();
      ctx.fillStyle = '#ffffff'; u.circle(ctx, sx, -25, 10.5); ctx.fill();
      if (f.blink > 0 || mood === 'happy') {
        ctx.strokeStyle = '#1b2a36'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); if (mood === 'happy') ctx.arc(sx, -23, 6, Math.PI + 0.3, -0.3); else { ctx.moveTo(sx - 6, -25); ctx.lineTo(sx + 6, -25); } ctx.stroke();
      } else {
        const lx = Math.sin(t * 0.7 + f.id) * 2 + (f.look || 0) * 3;
        ctx.fillStyle = '#1b2a36'; u.circle(ctx, sx + lx, -24 + (mood === 'sad' ? 2 : 0), 5.5); ctx.fill();
        ctx.fillStyle = '#ffffff'; u.circle(ctx, sx + lx + 2, -26, 1.8); ctx.fill();
      }
      if (mood === 'sad') { ctx.strokeStyle = '#1b2a36'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(sx - 9, -38 + (sx < 0 ? 3 : -1)); ctx.lineTo(sx + 9, -38 + (sx < 0 ? -1 : 3)); ctx.stroke(); }
    }
    // פה
    ctx.strokeStyle = '#1b2a36'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath();
    if (sg > 0.3) { ctx.fillStyle = '#7a2140'; ctx.ellipse(0, -4, 8, 4 + sg * 5, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (mood === 'sad') ctx.arc(0, 4, 9, Math.PI + 0.5, -0.5);
    else ctx.arc(0, -8, 14, 0.35, Math.PI - 0.35);
    if (!(sg > 0.3)) ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,150,.45)'; u.circle(ctx, -24, -6, 5); ctx.fill(); u.circle(ctx, 24, -6, 5); ctx.fill();
    ctx.restore();
  }
  function drawLotus(u, ctx, x, y, s, t, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(3, 8, 70 * s, 30 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2f7d3c'; ctx.beginPath(); ctx.ellipse(0, 6, 76 * s, 30 * s, 0, 0, Math.PI * 2); ctx.fill();
    for (let layer = 0; layer < 2; layer++) {
      const n = 8, r = (layer ? 34 : 52) * s;
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2 + layer * 0.4 + Math.sin(t * 0.5) * 0.04;
        ctx.save(); ctx.rotate(a);
        ctx.fillStyle = layer ? '#ffd1e6' : '#ff9cc8';
        ctx.beginPath(); ctx.ellipse(r * 0.55, 0, r * 0.55, r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, 30 * s);
    gr.addColorStop(0, '#fff8c8'); gr.addColorStop(1, col || '#ffd84d');
    ctx.fillStyle = gr; u.circle(ctx, 0, 0, 28 * s); ctx.fill();
    ctx.restore();
  }

  const T = {
    he: { title: 'מקהלת הצפרדעים', tagline: 'הקשיבו לשיר — ושירו אותו בחזרה!', help: ['הצפרדעים שרות שיר ונדלקות אחת אחרי השנייה', 'חזרו על השיר בדיוק: לחצו על הצפרדעים לפי הסדר (או מקשים 1-6)', 'כל סיבוב השיר מתארך בצליל אחד. ברמה קשה הצפרדעים מחליפות מקומות!', '2 שחקנים: כל אחד חוזר על כל השיר ומוסיף צליל משלו. מי שטועה — מפסיד'], helpTouch: ['הצפרדעים שרות שיר ונדלקות אחת אחרי השנייה', 'חזרו על השיר בדיוק: הקישו על הצפרדעים לפי הסדר', 'כל סיבוב השיר מתארך. 2 שחקנים: כל אחד מוסיף צליל!'], listen: 'הקשיבו...', yourTurn: 'תורכם!', addNote: 'הוסיפו צליל!', pass: 'תור {name}', swap: 'הצפרדעים החליפו מקומות!', again: 'אופס! שוב מההתחלה', nice: 'שיר של {n} צלילים!', reached: 'השיר הכי ארוך: {n} צלילים', songLen: 'אורך השיר: {n}', song: 'שיר' },
    en: { title: 'Frog Choir', tagline: 'Listen to the song — then sing it back!', help: ['The frogs sing a song and light up one after another', 'Repeat it exactly: click the frogs in order (or keys 1-6)', 'Each round the song gets one note longer. On hard the frogs swap places!', '2 players: each repeats the whole song and adds a note. A mistake loses'], helpTouch: ['The frogs sing a song and light up one after another', 'Repeat it exactly: tap the frogs in order', 'The song grows each round. 2 players: each adds a note!'], listen: 'Listen...', yourTurn: 'Your turn!', addNote: 'Add a note!', pass: "{name}'s turn", swap: 'The frogs swapped places!', again: 'Oops! Again from the start', nice: 'A {n}-note song!', reached: 'Longest song: {n} notes', songLen: 'Song length: {n}', song: 'Song' },
    ar: { title: 'جوقة الضفادع', tagline: 'استمع إلى الأغنية — ثم غنّها من جديد!', help: ['الضفادع تغني وتضيء واحداً تلو الآخر', 'كرّر الأغنية تماماً: انقر على الضفادع بالترتيب (أو المفاتيح 1-6)', 'كل جولة تطول الأغنية نغمة. في الصعب تتبادل الضفادع أماكنها!', 'لاعبان: كل واحد يكرر الأغنية كلها ويضيف نغمة. من يخطئ يخسر'], helpTouch: ['الضفادع تغني وتضيء واحداً تلو الآخر', 'كرّر الأغنية تماماً: المس الضفادع بالترتيب', 'الأغنية تطول كل جولة. لاعبان: كل واحد يضيف نغمة!'], listen: 'استمع...', yourTurn: 'دورك!', addNote: 'أضف نغمة!', pass: 'دور {name}', swap: 'الضفادع تبادلت أماكنها!', again: 'أوه! من البداية', nice: 'أغنية من {n} نغمات!', reached: 'أطول أغنية: {n} نغمات', songLen: 'طول الأغنية: {n}', song: 'الأغنية' },
    es: { title: 'Coro de Ranas', tagline: '¡Escucha la canción y repítela!', help: ['Las ranas cantan y se iluminan una tras otra', 'Repite la canción exacta: haz clic en las ranas en orden (o teclas 1-6)', 'Cada ronda la canción crece una nota. ¡En difícil las ranas cambian de lugar!', '2 jugadores: cada uno repite toda la canción y añade una nota. Quien falla pierde'], helpTouch: ['Las ranas cantan y se iluminan una tras otra', 'Repite la canción exacta: toca las ranas en orden', 'La canción crece cada ronda. 2 jugadores: ¡cada uno añade una nota!'], listen: 'Escucha...', yourTurn: '¡Tu turno!', addNote: '¡Añade una nota!', pass: 'Turno de {name}', swap: '¡Las ranas cambiaron de lugar!', again: '¡Ups! Otra vez desde el principio', nice: '¡Canción de {n} notas!', reached: 'Canción más larga: {n} notas', songLen: 'Largo de la canción: {n}', song: 'Canción' },
    fr: { title: 'La Chorale des Grenouilles', tagline: 'Écoute la chanson, puis rechante-la !', help: ['Les grenouilles chantent et s’allument l’une après l’autre', 'Répète la chanson exactement : clique sur les grenouilles dans l’ordre (ou touches 1-6)', 'À chaque manche la chanson gagne une note. En difficile, elles changent de place !', '2 joueurs : chacun répète toute la chanson et ajoute une note. Une erreur fait perdre'], helpTouch: ['Les grenouilles chantent et s’allument l’une après l’autre', 'Répète la chanson exactement : touche les grenouilles dans l’ordre', 'La chanson grandit à chaque manche. À 2 : chacun ajoute une note !'], listen: 'Écoute...', yourTurn: 'À toi !', addNote: 'Ajoute une note !', pass: 'Au tour de {name}', swap: 'Les grenouilles ont changé de place !', again: 'Oups ! On recommence', nice: 'Une chanson de {n} notes !', reached: 'Plus longue chanson : {n} notes', songLen: 'Longueur : {n}', song: 'Chanson' },
    pt: { title: 'Coral dos Sapos', tagline: 'Ouça a canção e cante de volta!', help: ['Os sapos cantam e acendem um depois do outro', 'Repita a canção exatamente: clique nos sapos em ordem (ou teclas 1-6)', 'A cada rodada a canção cresce uma nota. No difícil os sapos trocam de lugar!', '2 jogadores: cada um repete a canção toda e acrescenta uma nota. Quem errar perde'], helpTouch: ['Os sapos cantam e acendem um depois do outro', 'Repita a canção exatamente: toque nos sapos em ordem', 'A canção cresce a cada rodada. 2 jogadores: cada um acrescenta uma nota!'], listen: 'Ouça...', yourTurn: 'Sua vez!', addNote: 'Acrescente uma nota!', pass: 'Vez de {name}', swap: 'Os sapos trocaram de lugar!', again: 'Ops! De novo do começo', nice: 'Canção de {n} notas!', reached: 'Maior canção: {n} notas', songLen: 'Tamanho da canção: {n}', song: 'Canção' },
    ru: { title: 'Лягушачий хор', tagline: 'Послушай песню — и спой её обратно!', help: ['Лягушки поют и светятся одна за другой', 'Повтори песню точно: нажимай на лягушек по порядку (или клавиши 1-6)', 'Каждый раунд песня длиннее на ноту. На сложном лягушки меняются местами!', '2 игрока: каждый повторяет всю песню и добавляет ноту. Кто ошибся — проиграл'], helpTouch: ['Лягушки поют и светятся одна за другой', 'Повтори песню точно: нажимай на лягушек по порядку', 'Песня растёт каждый раунд. Вдвоём: каждый добавляет ноту!'], listen: 'Слушай...', yourTurn: 'Твой ход!', addNote: 'Добавь ноту!', pass: 'Ходит {name}', swap: 'Лягушки поменялись местами!', again: 'Ой! Заново с начала', nice: 'Песня из {n} нот!', reached: 'Самая длинная песня: {n} нот', songLen: 'Длина песни: {n}', song: 'Песня' },
    de: { title: 'Froschchor', tagline: 'Hör dir das Lied an — und sing es nach!', help: ['Die Frösche singen und leuchten nacheinander auf', 'Wiederhole das Lied genau: klicke die Frösche der Reihe nach (oder Tasten 1-6)', 'Jede Runde wird das Lied einen Ton länger. Auf schwer tauschen die Frösche die Plätze!', '2 Spieler: Jeder wiederholt das ganze Lied und fügt einen Ton hinzu. Wer sich irrt, verliert'], helpTouch: ['Die Frösche singen und leuchten nacheinander auf', 'Wiederhole das Lied genau: tippe die Frösche der Reihe nach', 'Das Lied wächst jede Runde. Zu zweit: jeder fügt einen Ton hinzu!'], listen: 'Hör zu...', yourTurn: 'Du bist dran!', addNote: 'Füge einen Ton hinzu!', pass: '{name} ist dran', swap: 'Die Frösche haben getauscht!', again: 'Hoppla! Noch mal von vorn', nice: 'Ein Lied mit {n} Tönen!', reached: 'Längstes Lied: {n} Töne', songLen: 'Liedlänge: {n}', song: 'Lied' },
  };

  function hud(g) {
    const S = g.s;
    if (S.two) g.hud([[g.t('p1'), '🏆 ' + S.wins[0], PCOL[0]], [g.t('p2'), '🏆 ' + S.wins[1], PCOL[1]], [g.t('song'), S.seq.length]]);
    else { const b = g.getBest(); g.hud([[g.t('score'), g.score], [g.t('best'), b === null ? '—' : Math.max(b, g.score)], [g.t('lives'), '♥'.repeat(Math.max(0, S.lives))]]); }
  }

  function animate(g, S) {
    S.t += 1 / 60;
    for (const f of S.frogs) {
      f.sing = Math.max(0, f.sing - 0.035);
      if (f.sad > 0) f.sad--;
      if (f.happy > 0) f.happy--;
      if (f.hint > 0) f.hint--;
      if (f.blink > 0) f.blink--; else if (Math.random() < 0.006) f.blink = 8;
      if (f.hop) {
        f.hop.t = Math.min(1, f.hop.t + 1 / 40);
        const a = PADS[f.hop.from], b = PADS[f.hop.to], e = GK.U.ease.inOut(f.hop.t);
        f.x = a.x + (b.x - a.x) * e; f.y = a.y + (b.y - a.y) * e; f.hopY = Math.sin(f.hop.t * Math.PI) * 120;
        if (f.hop.t >= 1) { f.hop = null; f.hopY = 0; f.x = b.x; f.y = b.y; }
      }
    }
    for (let i = S.ripples.length - 1; i >= 0; i--) { const r = S.ripples[i]; r.r += 2.2; r.a -= 0.025; if (r.a <= 0) S.ripples.splice(i, 1); }
  }

  GK.register('echo-lights', {
    w: W, h: H, bg: '#123b55', accent: '#b6ff7a',
    modes: ['1p', '2p'],
    diffs: true, diffModes: ['1p'],
    text: T,

    setup(g) { g.s = { wins: [0, 0] }; },

    init(g) {
      const wins = g.s && g.s.wins ? g.s.wins : [0, 0];
      const two = g.mode === '2p' && !g.demo;
      g.s = { wins, two, frogs: frogsInit(), seq: [], si: 0, ii: 0, phase: 'intro', pt: 0, pdur: 50, ripples: [], t: 0, lives: g.diff === 0 ? 3 : g.diff === 1 ? 2 : 1, turn: 0, botT: 0, botWait: 20, swapped: {}, demoT: 0 };
      if (two) g.s.lives = 1;
    },

    step(g) {
      const S = g.s;
      animate(g, S);
      S.pt++;
      if (S.phase === 'intro' && S.pt >= S.pdur) {
        if (S.two) setPhase(g, 'add'); else newRound(g);
      } else if (S.phase === 'pre' && S.pt >= S.pdur && !S.frogs.some(f => f.hop)) {
        setPhase(g, 'show'); S.si = 0; S.noteT = 0;
      } else if (S.phase === 'show') {
        const on = onT(g), gap = gapT(g);
        if (S.noteT === 0 && S.si < S.seq.length) sing(g, S.seq[S.si]);
        if (S.noteT < on) S.frogs[S.seq[S.si]].sing = Math.max(S.frogs[S.seq[S.si]].sing, 0.75);
        S.noteT++;
        if (S.noteT >= on + gap) { S.noteT = 0; S.si++; if (S.si >= S.seq.length) { setPhase(g, 'input'); S.ii = 0; g.tone({ f: 1320, dur: 0.07, type: 'sine', vol: 0.06 }); } }
      } else if (S.phase === 'good' && S.pt >= S.pdur) newRound(g);
      else if (S.phase === 'pass' && S.pt >= S.pdur) {
        // במצב 2 שחקנים השיר לא מתנגן שוב — צריך לזכור!
        setPhase(g, 'input'); S.ii = 0;
      }
      hud(g);
    },
    idle(g) {
      const S = g.s;
      if (!S || !S.frogs) return;
      animate(g, S);
      if (g.state === 'menu' && ++S.demoT % 26 === 0) { const id = Math.floor(S.demoT / 26) % N; S.frogs[[0, 2, 4, 1, 3, 5][id]].sing = 1; }
    },

    bot,

    onKey(g, e) {
      if (e.repeat) return;
      const k = KEYS[e.code];
      if (k !== undefined) press(g, k);
    },

    onPointer(g, type, p) {
      if (type !== 'down') return;
      const S = g.s;
      let best = -1, bd = 1e9;
      for (const f of S.frogs) { const d = Math.hypot(p.x - f.x, (p.y - f.y - 10) * 1.3); if (d < bd) { bd = d; best = f.id; } }
      if (bd < 86) press(g, best);
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S || !S.frogs) return;
      const t = S.t;
      drawPond(g, ctx, W, H, t);
      for (const r of S.ripples) { ctx.strokeStyle = r.col; ctx.globalAlpha = Math.max(0, r.a) * 0.7; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 1.3, r.r * 0.75, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1;
      // מרכז: פרח לוטוס שמראה מה קורה
      const ph = S.phase;
      const lotusCol = S.two ? PCOL[S.turn] : ph === 'input' ? '#b6ff7a' : '#ffd84d';
      drawLotus(g, ctx, CX, CY + 8, 1, t, lotusCol);
      let label = '';
      if (ph === 'show' || ph === 'pre') label = g.t('listen');
      else if (ph === 'input') label = S.two ? g.t('pass', { name: g.t(S.turn ? 'p2' : 'p1') }) : g.t('yourTurn');
      else if (ph === 'add') label = g.t('addNote');
      else if (ph === 'pass') label = g.t('pass', { name: g.t(S.turn ? 'p2' : 'p1') });
      if (label && !g.demo) g.text(ctx, label, CX, CY - 64, { size: 26, color: S.two ? PCOL[S.turn] : '#ffffff', stroke: 'rgba(0,20,40,.7)', strokeW: 6 });
      const num = g.demo ? '♪' : String(S.two ? S.seq.length : Math.max(1, S.seq.length));
      g.text(ctx, num, CX, CY + 9, { size: 34, color: '#7a2140', weight: 900, dir: 'ltr' });
      if (ph === 'input' && !S.two) {
        // נקודות התקדמות בתוך השיר
        const n = S.seq.length, sp = Math.min(16, 160 / n);
        for (let i = 0; i < n; i++) { ctx.fillStyle = i < S.ii ? '#b6ff7a' : 'rgba(255,255,255,.3)'; g.circle(ctx, CX + (i - (n - 1) / 2) * sp, CY + 52, Math.min(5, sp * 0.35)); ctx.fill(); }
      }
      // עלי נופר וצפרדעים (קודם אלה שלמעלה)
      const order = S.frogs.slice().sort((a, b) => a.y - b.y);
      for (let i = 0; i < N; i++) { const p = PADS[i]; const fr = S.frogs.find(f => f.pad === i && !f.hop); drawPad(g, ctx, p.x, p.y, 1, fr ? Math.max(fr.sing, fr.hint > 0 ? 0.5 + 0.5 * Math.sin(t * 12) : 0) * 0.85 : 0, fr ? FROG[fr.id].body : '#fff', t, i * 2.3); }
      for (const f of order) {
        const mood = f.sad > 0 ? 'sad' : f.happy > 0 ? 'happy' : null;
        drawFrog(g, ctx, f.x, f.y, 1, f, t, mood);
        if (!g.touch && !g.demo) {
          const bx = f.x + 44, by = f.y + 34 - (f.hopY || 0);
          ctx.fillStyle = 'rgba(0,0,0,.45)'; g.circle(ctx, bx, by, 12); ctx.fill();
          g.text(ctx, String(f.id + 1), bx, by + 1, { size: 15, color: FROG[f.id].belly, dir: 'ltr' });
        }
      }
      drawFlies(g, ctx, W, H, t);
    },

    cover(ctx, w, h, k) {
      drawPond(k, ctx, w, h, 2);
      const t = 1.3;
      drawLotus(k, ctx, w / 2, h * 0.54, 1.3, t, '#ffd84d');
      const pos = [[0.16, 0.4], [0.33, 0.27], [0.67, 0.27], [0.84, 0.4], [0.27, 0.76], [0.73, 0.76]];
      pos.forEach(([px, py], i) => {
        const f = { id: i, sing: i === 2 || i === 4 ? 1 : 0, blink: 0, look: 0 };
        drawPad(k, ctx, px * w, py * h, 1.15, f.sing ? 0.8 : 0, FROG[i].body, t, i * 2.3);
        drawFrog(k, ctx, px * w, py * h, 1.25, f, t, i === 0 ? 'happy' : null);
        if (f.sing) for (let n = 0; n < 2; n++) k.text(ctx, n ? '♫' : '♪', px * w + 52 + n * 30, py * h - 62 - n * 22, { size: 40, color: FROG[i].belly, stroke: 'rgba(0,0,0,.3)', strokeW: 4, dir: 'ltr' });
      });
      drawFlies(k, ctx, w, h, 2);
    },
  });
})();
