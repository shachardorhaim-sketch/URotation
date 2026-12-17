// ============================================================
//  טיסת נייר מעל העיר — משחק 2D של URotation (המנוע: g2d/kit.js)
//  כפתור אחד: מחזיקים = המטוס עולה, עוזבים = גולש למטה.
//  עוברים דרך טבעות רוח בשביל דחיפה, נזהרים מציפורים, ארובות ועפיפונים.
//  העיר עוברת מבוקר לשקיעה וללילה. ניקוד לפי המרחק + טבעות.
// ============================================================
(function () {
  const W = 800, H = 600, TAU = Math.PI * 2;
  const PX = 210, GRAV = 0.2, LIFT = 0.46, MAXVY = 5.8;
  const PLANE_R = 13;
  const DIFF = [
    { v0: 3.6, vmax: 6.6, lives: 3, gap: 1.25 },
    { v0: 4.2, vmax: 7.6, lives: 2, gap: 1.0 },
    { v0: 4.8, vmax: 8.8, lives: 1, gap: 0.85 },
  ];
  const HOUSE_COLS = ['#ffb4a2', '#ffd6a5', '#caffbf', '#9bf6ff', '#bdb2ff', '#ffc6ff', '#fdffb6', '#a0c4ff'];
  const ROOF_COLS = ['#d9534f', '#8a5a44', '#4a6fa5', '#6a4c93', '#2a9d8f', '#c8553d'];
  const KITE_COLS = [['#ff5a7a', '#ffd166'], ['#4fc3f7', '#ffffff'], ['#7be07b', '#ff9f43'], ['#b388ff', '#ffeb3b']];
  const compact = (arr, keep) => { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; };
  const lerp = (a, b, t) => a + (b - a) * t;
  function mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = s => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, t));
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  }
  const SKY = [[0, '#6ec6ff', '#e0f6ff'], [1500, '#ff9e7a', '#ffe0a8'], [3000, '#3a3a8a', '#ff9e9e'], [4500, '#0f1a40', '#3a4a8a'], [7000, '#6ec6ff', '#e0f6ff']];
  function skyAt(m) {
    m = m % 7000;
    for (let i = 0; i < SKY.length - 1; i++) { const a = SKY[i], b = SKY[i + 1]; if (m <= b[0]) { const k = (m - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], k), mix(a[2], b[2], k)]; } }
    return [SKY[0][1], SKY[0][2]];
  }
  function nightAt(m) { m = m % 7000; return m < 2400 ? 0 : m < 3600 ? (m - 2400) / 1200 : m < 5600 ? 1 : m < 6600 ? 1 - (m - 5600) / 1000 : 0; }

  const TXT = {
    he: { title: 'טיסת נייר מעל העיר', help: ['החזיקו רווח / חץ למעלה / עכבר — המטוס עולה', 'עזבו — המטוס גולש למטה', 'עברו בתוך טבעות הרוח בשביל דחיפה ובונוס', 'היזהרו מגגות, ארובות, ציפורים ועפיפונים', 'כמה רחוק תטוסו?'], helpTouch: ['החזיקו אצבע על המסך — המטוס עולה', 'עזבו — המטוס גולש למטה', 'עברו בתוך טבעות הרוח בשביל דחיפה ובונוס', 'היזהרו מגגות, ארובות, ציפורים ועפיפונים'], dist: 'מרחק', unit: 'מ׳', rings: 'טבעות', boost: 'רוח גבית!', combo: 'רצף x{n}', bonk: 'בונק!', summary: 'טסתם {n} מטר ועברתם {m} טבעות', hold: 'החזיקו כדי לעלות' },
    en: { title: 'Paper Plane Over Town', help: ['Hold Space / Up arrow / the mouse — the plane climbs', 'Let go — the plane glides down', 'Fly through wind rings for a boost and a bonus', 'Watch out for roofs, chimneys, birds and kites', 'How far can you fly?'], helpTouch: ['Hold a finger on the screen — the plane climbs', 'Let go — the plane glides down', 'Fly through wind rings for a boost and a bonus', 'Watch out for roofs, chimneys, birds and kites'], dist: 'Distance', unit: 'm', rings: 'Rings', boost: 'Tailwind!', combo: 'Streak x{n}', bonk: 'Bonk!', summary: 'You flew {n} meters through {m} rings', hold: 'Hold to climb' },
    ar: { title: 'طائرة ورقية فوق المدينة', help: ['اضغط باستمرار على المسافة / السهم للأعلى / الفأرة — تصعد الطائرة', 'اترك — تنزلق الطائرة للأسفل', 'مُرّ عبر حلقات الريح لتحصل على دفعة ونقاط إضافية', 'احذر الأسطح والمداخن والطيور والطائرات الورقية', 'إلى أي مدى ستطير؟'], helpTouch: ['ضع إصبعك على الشاشة — تصعد الطائرة', 'اترك — تنزلق الطائرة للأسفل', 'مُرّ عبر حلقات الريح لتحصل على دفعة ونقاط إضافية', 'احذر الأسطح والمداخن والطيور والطائرات الورقية'], dist: 'المسافة', unit: 'م', rings: 'حلقات', boost: 'ريح دافعة!', combo: 'سلسلة x{n}', bonk: 'بونك!', summary: 'طرت {n} متراً وعبرت {m} حلقة', hold: 'اضغط باستمرار لتصعد' },
    es: { title: 'Avión de papel sobre el pueblo', help: ['Mantén Espacio / flecha arriba / el ratón: el avión sube', 'Suelta: el avión planea hacia abajo', 'Pasa por los aros de viento para un impulso y un bonus', 'Cuidado con tejados, chimeneas, pájaros y cometas', '¿Hasta dónde volarás?'], helpTouch: ['Mantén el dedo en la pantalla: el avión sube', 'Suelta: el avión planea hacia abajo', 'Pasa por los aros de viento para un impulso y un bonus', 'Cuidado con tejados, chimeneas, pájaros y cometas'], dist: 'Distancia', unit: 'm', rings: 'Aros', boost: '¡Viento a favor!', combo: 'Racha x{n}', bonk: '¡Bonk!', summary: 'Volaste {n} metros y pasaste {m} aros', hold: 'Mantén para subir' },
    fr: { title: 'Avion en papier sur la ville', help: ['Maintiens Espace / flèche haut / la souris : l’avion monte', 'Relâche : l’avion plane vers le bas', 'Passe dans les anneaux de vent pour un élan et un bonus', 'Attention aux toits, cheminées, oiseaux et cerfs-volants', "Jusqu'où voleras-tu ?"], helpTouch: ["Garde un doigt sur l'écran : l’avion monte", 'Relâche : l’avion plane vers le bas', 'Passe dans les anneaux de vent pour un élan et un bonus', 'Attention aux toits, cheminées, oiseaux et cerfs-volants'], dist: 'Distance', unit: 'm', rings: 'Anneaux', boost: 'Vent arrière !', combo: 'Série x{n}', bonk: 'Bonk !', summary: 'Tu as volé {n} mètres et passé {m} anneaux', hold: 'Maintiens pour monter' },
    pt: { title: 'Avião de papel sobre a cidade', help: ['Segure Espaço / seta para cima / o mouse: o avião sobe', 'Solte: o avião plana para baixo', 'Passe pelos anéis de vento para um impulso e bônus', 'Cuidado com telhados, chaminés, pássaros e pipas', 'Até onde você voa?'], helpTouch: ['Segure o dedo na tela: o avião sobe', 'Solte: o avião plana para baixo', 'Passe pelos anéis de vento para um impulso e bônus', 'Cuidado com telhados, chaminés, pássaros e pipas'], dist: 'Distância', unit: 'm', rings: 'Anéis', boost: 'Vento a favor!', combo: 'Sequência x{n}', bonk: 'Bonk!', summary: 'Você voou {n} metros e passou {m} anéis', hold: 'Segure para subir' },
    ru: { title: 'Бумажный самолётик над городом', help: ['Держи Пробел / стрелку вверх / кнопку мыши — самолётик набирает высоту', 'Отпусти — самолётик планирует вниз', 'Пролетай сквозь кольца ветра — ускорение и бонус', 'Берегись крыш, труб, птиц и воздушных змеев', 'Как далеко ты улетишь?'], helpTouch: ['Держи палец на экране — самолётик поднимается', 'Отпусти — самолётик планирует вниз', 'Пролетай сквозь кольца ветра — ускорение и бонус', 'Берегись крыш, труб, птиц и воздушных змеев'], dist: 'Дальность', unit: 'м', rings: 'Кольца', boost: 'Попутный ветер!', combo: 'Серия x{n}', bonk: 'Бум!', summary: 'Ты пролетел {n} м и {m} колец', hold: 'Держи, чтобы подняться' },
    de: { title: 'Papierflieger über der Stadt', help: ['Halte Leertaste / Pfeil hoch / die Maus — der Flieger steigt', 'Loslassen — der Flieger gleitet nach unten', 'Flieg durch Windringe für Schub und Bonus', 'Achtung vor Dächern, Schornsteinen, Vögeln und Drachen', 'Wie weit fliegst du?'], helpTouch: ['Halte einen Finger aufs Display — der Flieger steigt', 'Loslassen — der Flieger gleitet nach unten', 'Flieg durch Windringe für Schub und Bonus', 'Achtung vor Dächern, Schornsteinen, Vögeln und Drachen'], dist: 'Strecke', unit: 'm', rings: 'Ringe', boost: 'Rückenwind!', combo: 'Serie x{n}', bonk: 'Bonk!', summary: 'Du bist {n} Meter geflogen, durch {m} Ringe', hold: 'Halten zum Steigen' },
  };

  // ---------- עולם ----------
  function addHouse(S, x) {
    const R = Math.random, w = 90 + R() * 90;
    const tall = R() < 0.1 + Math.min(0.12, S.dist / 30000);
    const top = tall ? 300 + R() * 60 : 400 + R() * 110;
    const gable = !tall && R() < 0.55;
    const h = { x, w, top, gable, peak: gable ? 26 + R() * 26 : 0, wall: HOUSE_COLS[Math.floor(R() * HOUSE_COLS.length)], roof: ROOF_COLS[Math.floor(R() * ROOF_COLS.length)], tower: tall, chim: null, wins: [], lit: [] };
    if (!tall && R() < 0.35 + Math.min(0.25, S.dist / 20000)) {
      const ch = 34 + R() * (40 + Math.min(60, S.dist / 120)), cx = x + w * (0.25 + R() * 0.5);
      h.chim = { x: cx - 10, w: 20, top: roofY(h, cx) - ch };
    }
    for (let yy = h.top + (tall ? 76 : 20); yy < H - 30; yy += 34) for (let xx = x + 14; xx < x + w - 22; xx += 30) { h.wins.push([xx, yy]); h.lit.push(R() < 0.6); }
    S.houses.push(h);
    return x + w + 6 + R() * 22;
  }
  function roofY(h, x) {
    if (!h.gable) return h.top;
    const cx = h.x + h.w / 2;
    return h.top - h.peak * Math.max(0, 1 - Math.abs(x - cx) / (h.w / 2));
  }
  function groundTop(S, x) {   // הגובה הכי גבוה (y הכי קטן) של מבנה בנקודה x בעולם
    let y = H + 50;
    for (const h of S.houses) {
      if (x >= h.x && x <= h.x + h.w) y = Math.min(y, roofY(h, x));
      if (h.chim && x >= h.chim.x && x <= h.chim.x + h.chim.w) y = Math.min(y, h.chim.top);
    }
    return y;
  }

  function spawnThing(S) {
    const R = Math.random, x = S.camX + W + 80;
    const k = Math.min(1, S.dist / 4000);
    const r = R();
    if (r < 0.34) {   // טבעת רוח
      S.rings.push({ x, y: 120 + R() * 220, r: 44, done: false, ph: R() * TAU });
    } else if (r < 0.68 + k * 0.08) {   // ציפור
      const n = R() < 0.25 + k * 0.3 ? 2 : 1;
      for (let i = 0; i < n; i++) S.birds.push({ x: x + i * 70, y: 90 + R() * 260, vx: -(0.6 + R() * 1.2 + k), ph: R() * TAU, amp: 10 + R() * 30, by: 0, col: R() < 0.5 ? '#5aa9ff' : '#ff8a5c', hit: false });
      S.birds.slice(-n).forEach(b => { b.by = b.y; });
    } else {   // עפיפון
      const cols = KITE_COLS[Math.floor(R() * KITE_COLS.length)];
      S.kites.push({ x, ax: x - 60 - R() * 80, y: 160 + R() * 180, by: 0, ph: R() * TAU, cols, hit: false });
      S.kites[S.kites.length - 1].by = S.kites[S.kites.length - 1].y;
    }
  }

  function newState(g) {
    const D = DIFF[g.diff] || DIFF[0];
    const S = {
      D, t: 0, camX: 0, v: D.v0, boost: 0, dist: 0, ringsN: 0, combo: 0, bonus: 0,
      plane: { y: 230, vy: 0, a: 0, inv: 0, wob: 0 },
      lives: D.lives, hold: false, ptrHold: false, dead: false, deadT: 0, started: false,
      houses: [], rings: [], birds: [], kites: [], smoke: [], trail: [],
      nextHouse: -40, nextThing: 520, far: [], clouds: [],
    };
    while (S.nextHouse < W + 300) S.nextHouse = addHouse(S, S.nextHouse);
    for (let i = 0; i < 22; i++) S.far.push({ x: i * 60, h: 60 + Math.random() * 110, w: 40 + Math.random() * 40 });
    for (let i = 0; i < 7; i++) S.clouds.push({ x: Math.random() * (W + 200), y: 40 + Math.random() * 200, s: 0.6 + Math.random() * 0.8, k: 0.15 + Math.random() * 0.25 });
    return S;
  }

  function hitPlane(g, what) {
    const S = g.s, p = S.plane;
    if (p.inv > 0 || S.dead) return;
    S.lives--; S.combo = 0;
    g.sfx('hit'); g.shake(10); g.flash('#ffffff', 0.35);
    g.burst(PX, p.y, { n: 16, color: what === 'bird' ? ['#ffffff', '#5aa9ff', '#ffd166'] : ['#ffffff', '#e0e6f0'], speed: 3.5, life: 34, shape: 'square', gravity: 0.05 });
    g.float(PX, p.y - 30, g.t('bonk'), { color: '#ffd166', size: 24 });
    if (S.lives <= 0) { S.dead = true; p.vy = -2; g.sfx('lose'); }
    else { p.inv = 100; p.vy = -3; }
  }

  // ---------- ציור ----------
  function drawCloud(ctx, x, y, s, a) {
    ctx.globalAlpha = a; ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 22 * s, 0, TAU); ctx.arc(x + 26 * s, y - 10 * s, 28 * s, 0, TAU); ctx.arc(x + 56 * s, y, 22 * s, 0, TAU); ctx.rect(x, y, 56 * s, 22 * s);
    ctx.fill(); ctx.globalAlpha = 1;
  }
  function drawBack(ctx, S, t) {
    const m = S.dist, [top, bot] = skyAt(m), night = nightAt(m);
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, top); gr.addColorStop(1, bot);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    if (night > 0) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 60; i++) { const x = (i * 137.5 - S.camX * 0.02) % W, y = (i * 53.3) % 300; ctx.globalAlpha = night * (0.4 + 0.4 * Math.sin(t * 2 + i)); ctx.fillRect((x + W) % W, y, 2, 2); }
      ctx.globalAlpha = night; ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(640, 90, 32, 0, TAU); ctx.fill();
      ctx.fillStyle = top; ctx.beginPath(); ctx.arc(654, 82, 28, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    } else {   // שמש
      const sm = (m % 7000) / 3000, sy = 90 + sm * 260;
      ctx.globalAlpha = 1 - Math.min(1, sm);
      const sg = ctx.createRadialGradient(620, sy, 10, 620, sy, 80);
      sg.addColorStop(0, '#fff8d0'); sg.addColorStop(0.4, 'rgba(255,220,120,.6)'); sg.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = sg; ctx.fillRect(540, sy - 80, 160, 160);
      ctx.globalAlpha = 1;
    }
    for (const c of S.clouds) { const x = ((c.x - S.camX * c.k) % (W + 300) + W + 300) % (W + 300) - 150; drawCloud(ctx, x, c.y, c.s, 0.75 - night * 0.45); }
    // קו רקיע רחוק
    ctx.fillStyle = mix('#9bb7d4', '#1c2550', night);
    for (const f of S.far) {
      const x = ((f.x - S.camX * 0.25) % (22 * 60) + 22 * 60) % (22 * 60) - 60;
      ctx.fillRect(x, H - 120 - f.h, f.w, f.h + 120);
    }
    ctx.fillStyle = mix('#7fa2c4', '#141c40', night);
    for (const f of S.far) {
      const x = ((f.x * 1.3 + 30 - S.camX * 0.4) % (22 * 78) + 22 * 78) % (22 * 78) - 60;
      ctx.fillRect(x, H - 70 - f.h * 0.6, f.w * 0.9, f.h);
    }
  }
  function drawHouse(ctx, h, cx, night) {
    const x = h.x - cx;
    if (x > W + 20 || x + h.w < -20) return;
    // קיר
    ctx.fillStyle = h.tower ? '#c9b79c' : h.wall;
    ctx.fillRect(x, h.top, h.w, H - h.top);
    ctx.fillStyle = 'rgba(0,0,0,' + (0.08 + night * 0.35) + ')'; ctx.fillRect(x + h.w - 10, h.top, 10, H - h.top);
    // חלונות
    for (let i = 0; i < h.wins.length; i++) {
      const [wx, wy] = h.wins[i];
      const lit = night > 0.3 && h.lit[i];
      ctx.fillStyle = lit ? '#ffe28a' : night > 0.3 ? '#2a3150' : '#ffffff';
      GK.U.rr(ctx, wx - cx, wy, 16, 18, 3); ctx.fill();
      if (!lit) { ctx.fillStyle = 'rgba(100,160,220,.45)'; ctx.fillRect(wx - cx + 2, wy + 2, 6, 14); }
      ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(wx - cx + 8, wy); ctx.lineTo(wx - cx + 8, wy + 18); ctx.stroke();
    }
    // ארובה
    if (h.chim) {
      const c = h.chim;
      ctx.fillStyle = '#a0504a'; ctx.fillRect(c.x - cx, c.top, c.w, h.top - c.top + 4);
      ctx.fillStyle = '#7a3a36'; ctx.fillRect(c.x - cx - 3, c.top, c.w + 6, 7);
      ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 1;
      for (let yy = c.top + 14; yy < h.top; yy += 9) { ctx.beginPath(); ctx.moveTo(c.x - cx, yy); ctx.lineTo(c.x - cx + c.w, yy); ctx.stroke(); }
    }
    // גג
    ctx.fillStyle = h.roof;
    if (h.gable) { ctx.beginPath(); ctx.moveTo(x - 8, h.top + 2); ctx.lineTo(x + h.w / 2, h.top - h.peak); ctx.lineTo(x + h.w + 8, h.top + 2); ctx.closePath(); ctx.fill(); }
    else if (h.tower) {
      ctx.fillStyle = '#8a6e5a'; ctx.fillRect(x - 4, h.top - 6, h.w + 8, 10);
      // שעון
      const cx2 = x + h.w / 2, cy2 = h.top + 40;
      ctx.fillStyle = '#fff8e0'; ctx.beginPath(); ctx.arc(cx2, cy2, 20, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 3; ctx.stroke();
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx2, cy2); ctx.lineTo(cx2, cy2 - 13); ctx.moveTo(cx2, cy2); ctx.lineTo(cx2 + 9, cy2 + 3); ctx.stroke();
    } else { ctx.fillRect(x - 4, h.top - 6, h.w + 8, 10); }
  }
  function drawRing(ctx, r, cx, t) {
    const x = r.x - cx;
    ctx.save(); ctx.translate(x, r.y);
    const pulse = 1 + Math.sin(t * 5 + r.ph) * 0.04;
    ctx.scale(pulse, pulse);
    ctx.lineWidth = 8;
    ctx.strokeStyle = r.done ? 'rgba(255,255,255,.35)' : 'rgba(120,230,255,.85)';
    ctx.beginPath(); ctx.ellipse(0, 0, 16, r.r, 0, 0, TAU); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = r.done ? 'rgba(255,255,255,.4)' : '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, 0, 16, r.r, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    if (!r.done) {   // סלסולי רוח
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const yy = -18 + i * 18, o = ((t * 60 + i * 20) % 60) - 30; ctx.beginPath(); ctx.moveTo(o - 14, yy); ctx.quadraticCurveTo(o, yy - 6, o + 14, yy); ctx.stroke(); }
    }
    ctx.restore();
  }
  function drawBird(ctx, b, cx, t) {
    const x = b.x - cx;
    ctx.save(); ctx.translate(x, b.y); if (b.hit) ctx.rotate(t * 10);
    const flap = Math.sin(t * 16 + b.ph);
    ctx.fillStyle = GK.U.shade(b.col, -0.2);
    ctx.beginPath(); ctx.moveTo(-2, -2); ctx.quadraticCurveTo(6, -18 * flap - 4, 16, -14 * flap); ctx.lineTo(8, 2); ctx.closePath(); ctx.fill();
    const gr = ctx.createRadialGradient(-4, -4, 2, 0, 0, 15);
    gr.addColorStop(0, GK.U.shade(b.col, 0.4)); gr.addColorStop(1, b.col);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, 15, 11, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = GK.U.shade(b.col, 0.55); ctx.beginPath(); ctx.ellipse(2, 4, 8, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.moveTo(-14, -1); ctx.lineTo(-22, 2); ctx.lineTo(-14, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-7, -3, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-8, -3, 2, 0, TAU); ctx.fill();
    ctx.fillStyle = b.col; ctx.beginPath(); ctx.moveTo(12, -3); ctx.lineTo(20, -8); ctx.lineTo(19, 2); ctx.fill();
    ctx.fillStyle = GK.U.shade(b.col, -0.1);
    ctx.beginPath(); ctx.moveTo(-2, 0); ctx.quadraticCurveTo(4, 14 * flap + 6, 14, 12 * flap + 4); ctx.lineTo(8, 3); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawKite(ctx, k, cx, t, gy) {
    const x = k.x - cx, ax = k.ax - cx;
    ctx.strokeStyle = 'rgba(60,60,60,.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, k.y + 22); ctx.quadraticCurveTo((x + ax) / 2, (k.y + gy) / 2 + 40, ax, gy); ctx.stroke();
    // זנב
    ctx.strokeStyle = 'rgba(80,80,80,.6)'; ctx.beginPath(); ctx.moveTo(x, k.y + 24);
    for (let i = 1; i <= 5; i++) ctx.lineTo(x + 12 * i + Math.sin(t * 6 + i + k.ph) * 6, k.y + 24 + i * 9);
    ctx.stroke();
    for (let i = 1; i <= 5; i += 2) { const bx = x + 12 * i + Math.sin(t * 6 + i + k.ph) * 6, by = k.y + 24 + i * 9; ctx.fillStyle = k.cols[i % 2]; ctx.beginPath(); ctx.moveTo(bx - 5, by - 4); ctx.lineTo(bx + 5, by + 4); ctx.lineTo(bx + 5, by - 4); ctx.lineTo(bx - 5, by + 4); ctx.closePath(); ctx.fill(); }
    ctx.save(); ctx.translate(x, k.y); ctx.rotate(Math.sin(t * 2 + k.ph) * 0.2 + (k.hit ? t * 8 : 0));
    ctx.fillStyle = k.cols[0]; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(16, 0); ctx.lineTo(0, 24); ctx.lineTo(-16, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = k.cols[1]; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(16, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(-16, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 24); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-5, -6, 1.8, 0, TAU); ctx.arc(5, -6, 1.8, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, -3, 4, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.restore();
  }
  function drawPlane(ctx, x, y, a, o) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); const sc = o.scale || 1; ctx.scale(sc, sc);
    if (o.wob) ctx.rotate(Math.sin(o.t * 30) * 0.15);
    // צל כנף תחתונה
    ctx.fillStyle = '#c8d2e6';
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-20, 10); ctx.lineTo(-12, 2); ctx.closePath(); ctx.fill();
    // גוף
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-22, -14); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eef2fa';
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-14, 0); ctx.lineTo(-18, 7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9aa6c0'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-22, -14); ctx.lineTo(-14, 0); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-18, 7); ctx.lineTo(-14, 0); ctx.stroke();
    // פס אדום וציור קטן של כוכב
    ctx.strokeStyle = '#ff5a7a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-17, -9); ctx.lineTo(8, -3.5); ctx.stroke();
    ctx.fillStyle = '#ffcf3a';
    ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 2 : 4.5, an = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(-6 + Math.cos(an) * r, -6.5 + Math.sin(an) * r); } ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ---------- בוט: מכוון לטבעות ומתחמק ממכשולים, מחזיק ועוזב כמו שחקן ----------
  function botPlay(g) {
    const S = g.s, p = S.plane;
    g.keys.delete('Space');
    if (S.dead) return;
    const look = S.v * 45;
    let target = 250;
    let ring = null;
    for (const r of S.rings) if (!r.done && r.x - S.camX > PX - 10 && r.x - S.camX < PX + look * 1.4) { if (!ring || r.x < ring.x) ring = r; }
    if (ring) target = ring.y;
    // מבנים לפנים
    let roof = H;
    for (let dx = -10; dx < look; dx += 10) roof = Math.min(roof, groundTop(S, S.camX + PX + dx));
    if (target > roof - 55) target = roof - 55;
    // מכשולים
    const danger = [];
    for (const b of S.birds) if (!b.hit) { const dx = b.x - S.camX - PX; const tt = dx / (S.v - b.vx); if (tt > -8 && tt < 70) danger.push(b.by + Math.sin((S.t + tt) * 0.05 + b.ph) * b.amp); }
    for (const k of S.kites) if (!k.hit) { const dx = k.x - S.camX - PX; if (dx > -30 && dx < look) danger.push(k.y + 6); }
    for (let it = 0; it < 3; it++) for (const dy of danger) if (Math.abs(target - dy) < 58) target = dy + (target <= dy ? -60 : 60);
    target = Math.max(60, Math.min(roof - 50, target));
    const pred = p.y + p.vy * 10;
    if (pred > target) g.keys.add('Space');
  }

  GK.register('paper-plane', {
    w: W, h: H, bg: '#6ec6ff', accent: '#ffcf3a',
    diffs: true, diffDefault: 1,
    touch: [['Space', '▲']],
    text: TXT,

    init(g) {
      g.s = newState(g);
      if (g.demo) g.s.plane.y = 220;
    },

    idle(g) {
      const S = g.s;
      S.t++; S.camX += 2; S.dist = S.camX / 10;
      S.plane.y = 220 + Math.sin(S.t / 40) * 50; S.plane.a = Math.cos(S.t / 40) * -0.3;
      while (S.nextHouse < S.camX + W + 300) S.nextHouse = addHouse(S, S.nextHouse);
      compact(S.houses, h => h.x + h.w > S.camX - 50);
    },

    step(g) {
      const S = g.s, p = S.plane, D = S.D;
      S.t++;
      const hold = !S.dead && (g.key('Space') || g.key('ArrowUp') || g.key('KeyW') || S.ptrHold);
      if (hold && !S.hold) g.sfx('whoosh');
      S.hold = hold;
      // ----- מהירות ותנועה -----
      const base = Math.min(D.vmax, D.v0 + S.dist / 1500);
      if (S.boost > 0) S.boost--;
      const want = base + (S.boost > 0 ? 3 : 0);
      S.v += (want - S.v) * 0.05;
      if (S.dead) S.v *= 0.97;
      S.camX += S.v;
      S.dist = S.camX / 10;
      p.vy += hold ? -LIFT + GRAV : GRAV;
      if (S.boost > 0) p.vy -= 0.06;
      p.vy = Math.max(-MAXVY, Math.min(MAXVY, p.vy)) * 0.985;
      p.y += p.vy;
      if (p.y < 26) { p.y = 26; p.vy = Math.max(0, p.vy); }
      p.a = Math.atan2(p.vy, S.v * 1.3);
      if (p.inv > 0) p.inv--;
      if (S.t % 3 === 0 && !S.dead) S.trail.push({ x: S.camX + PX - 20, y: p.y + 2, t: 0 });
      for (const tr of S.trail) tr.t++;
      compact(S.trail, tr => tr.t < 30);
      // ----- עולם -----
      while (S.nextHouse < S.camX + W + 300) S.nextHouse = addHouse(S, S.nextHouse);
      if (S.camX + W + 80 > S.nextThing) { spawnThing(S); S.nextThing += (260 + Math.random() * 220) * D.gap * Math.max(0.6, 1 - S.dist / 8000); }
      for (const h of S.houses) if (h.chim && S.t % 14 === 0 && h.x - S.camX < W + 40 && h.x - S.camX > -40) S.smoke.push({ x: h.chim.x + h.chim.w / 2, y: h.chim.top - 4, r: 6, t: 0 });
      for (const s of S.smoke) { s.t++; s.y -= 0.7; s.x -= 0.4; s.r += 0.25; }
      compact(S.smoke, s => s.t < 90);
      for (const b of S.birds) { b.x += b.vx; if (b.hit) { b.y += 4; continue; } b.y = b.by + Math.sin(S.t * 0.05 + b.ph) * b.amp; }
      for (const k of S.kites) { if (k.hit) { k.y += 3; continue; } k.y = k.by + Math.sin(S.t * 0.03 + k.ph) * 26; k.x += Math.sin(S.t * 0.02 + k.ph) * 0.4; }
      // ----- התנגשויות -----
      const wx = S.camX + PX;
      if (!S.dead) {
        // גגות וארובות: בודקים את החרטום ואת הזנב
        for (const [ox, oy] of [[22, Math.sin(p.a) * 22], [-16, Math.sin(p.a) * -16 + 6]]) {
          if (p.y + oy > groundTop(S, wx + ox) - 2) {
            hitPlane(g, 'roof');
            if (!S.dead) { p.y = groundTop(S, wx + ox) - 40; p.vy = -4; }
            break;
          }
        }
        for (const b of S.birds) if (!b.hit && Math.abs(b.x - wx) < 24 && Math.abs(b.y - p.y) < 20) { b.hit = true; hitPlane(g, 'bird'); }
        for (const k of S.kites) if (!k.hit && Math.abs(k.x - wx) < 20 && Math.abs(k.y - p.y) < 26) { k.hit = true; hitPlane(g, 'kite'); }
        for (const r of S.rings) {
          if (r.done || r.x > wx) continue;
          if (Math.abs(p.y - r.y) < r.r - 8) {
            r.done = true; S.ringsN++; S.combo++; S.boost = 120;
            const pts = 20 * Math.min(5, S.combo);
            S.bonus += pts;
            g.sfx('power', { p: 1 + Math.min(0.4, S.combo * 0.06) });
            g.burst(r.x - S.camX, r.y, { n: 18, color: ['#9af0ff', '#ffffff'], speed: 3.4, life: 26, gravity: 0 });
            g.float(PX + 10, p.y - 30, '+' + pts, { color: '#9af0ff', size: 22 });
            if (S.combo > 1) g.float(PX + 10, p.y - 54, g.t('combo', { n: S.combo }), { color: '#ffd166', size: 18 });
            else g.msg(g.t('boost'), 700, '#9af0ff');
          } else { r.done = true; S.combo = 0; }
        }
      } else {
        p.vy += 0.15; p.y += 1;
        if (++S.deadT === 70) { g.end({ score: g.score, text: g.t('summary', { n: Math.floor(S.dist), m: S.ringsN }) }); return; }
      }
      compact(S.houses, h => h.x + h.w > S.camX - 50);
      compact(S.rings, r => r.x > S.camX - 80);
      compact(S.birds, b => b.x > S.camX - 80 && b.y < H + 50);
      compact(S.kites, k => k.x > S.camX - 100 && k.y < H + 50);
      if (!S.dead) g.score = Math.floor(S.dist) + S.bonus;
      const b = g.getBest();
      g.hud([[g.t('dist'), Math.floor(S.dist) + ' ' + g.t('unit')], [g.t('rings'), S.ringsN, '#9af0ff'], [g.t('score'), g.score], [g.t('best'), b === null ? '—' : Math.max(b, g.score)]]);
    },

    bot: botPlay,

    onPointer(g, type) {
      if (type === 'down') g.s.ptrHold = true;
      else if (type === 'up') g.s.ptrHold = false;
    },

    draw(g, ctx) {
      const S = g.s, p = S.plane, t = S.t / 60, night = nightAt(S.dist);
      drawBack(ctx, S, t);
      // עפיפונים מאחורי הבתים (החוט יורד לגגות)
      for (const k of S.kites) drawKite(ctx, k, S.camX, t, groundTop(S, k.ax) );
      for (const h of S.houses) drawHouse(ctx, h, S.camX, night);
      for (const s of S.smoke) { ctx.globalAlpha = 0.45 * (1 - s.t / 90); ctx.fillStyle = '#e8e8ee'; ctx.beginPath(); ctx.arc(s.x - S.camX, s.y, s.r, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (night > 0) { ctx.fillStyle = 'rgba(10,15,50,' + night * 0.25 + ')'; ctx.fillRect(0, 0, W, H); }
      for (const r of S.rings) drawRing(ctx, r, S.camX, t);
      for (const b of S.birds) drawBird(ctx, b, S.camX, t);
      // שובל
      for (const tr of S.trail) { ctx.globalAlpha = (1 - tr.t / 30) * (S.boost > 0 ? 0.8 : 0.4); ctx.fillStyle = S.boost > 0 ? '#9af0ff' : '#ffffff'; ctx.beginPath(); ctx.arc(tr.x - S.camX, tr.y, 3 * (1 - tr.t / 30) + 1, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      if (!(p.inv > 0 && Math.floor(p.inv / 5) % 2)) drawPlane(ctx, PX, p.y, S.dead ? p.a + S.deadT * 0.1 : p.a, { t, wob: S.dead, scale: 1.3 });
      // חיים
      for (let i = 0; i < S.D.lives; i++) { ctx.globalAlpha = i < S.lives ? 1 : 0.25; drawPlane(ctx, W - 30 - i * 40, 26, 0, { t, scale: 0.6 }); }
      ctx.globalAlpha = 1;
      if (!g.demo && S.t < 150) g.text(ctx, g.t('hold'), W / 2, 140, { size: 26, color: '#ffffff', stroke: 'rgba(0,0,0,.35)', alpha: Math.min(1, (150 - S.t) / 40) });
    },

    cover(ctx, w, h) {
      ctx.save(); ctx.scale(w / W, h / H);
      const S = newState({ diff: 0 });
      S.dist = 1300; S.camX = 0;
      S.houses = []; let x = -30; while (x < W + 50) x = addHouse(S, x);
      drawBack(ctx, S, 0.5);
      S.kites.push({ x: 600, ax: 520, y: 170, by: 170, ph: 0, cols: KITE_COLS[0] });
      drawKite(ctx, S.kites[0], 0, 0.2, 470);
      for (const hh of S.houses) drawHouse(ctx, hh, 0, 0);
      drawRing(ctx, { x: 430, y: 250, r: 54, done: false, ph: 0 }, 0, 0.3);
      drawBird(ctx, { x: 690, y: 330, ph: 1, col: '#5aa9ff' }, 0, 0.1);
      drawBird(ctx, { x: 120, y: 120, ph: 2, col: '#ff8a5c' }, 0, 0.3);
      for (let i = 0; i < 12; i++) { ctx.globalAlpha = 0.5 - i * 0.04; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(250 - i * 14, 300 + i * 3.5, 3, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      drawPlane(ctx, 300, 290, -0.25, { t: 0, scale: 2.6 });
      ctx.restore();
    },
  });
})();
