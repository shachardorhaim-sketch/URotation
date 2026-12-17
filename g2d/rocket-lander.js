// ============================================================
//  הנחיתה של פיפ — משחק 2D של URotation (המנוע: g2d/kit.js)
//  פיפ, אפרוחון אסטרונאוט, צריך להנחית טיל קטן בעדינות על משטח נחיתה.
//  מנוע (דלק מוגבל) והטיה. 14 שלבים על 5 כוכבים: רוח, משבים, סלעים מרחפים
//  ומשטחים שזזים. כוכבים לפי הדלק שנשאר ועדינות הנחיתה.
// ============================================================
(function () {
  const W = 800, H = 600, TAU = Math.PI * 2;
  const THRUST = 0.078, ROT = 0.05, MAX_ROT = 1.2;
  const LEG_X = 12, LEG_Y = 19, BODY_R = 15;
  const SAFE_VY = 1.6, SAFE_VX = 1.0, SAFE_A = 0.26;

  // כוכבים: שמיים, קרקע, צבעים
  const PLANETS = [
    { key: 'p0', sky: ['#05060f', '#1c2240'], ground: ['#b9bccb', '#5d6175'], rim: '#e6e8f2', dot: '#8a8ea2' },
    { key: 'p1', sky: ['#1a0a14', '#6a2a2a'], ground: ['#e0864e', '#7a3020'], rim: '#ffc08a', dot: '#b0502e' },
    { key: 'p2', sky: ['#04101e', '#1d4a6a'], ground: ['#e6f6ff', '#6ab0d6'], rim: '#ffffff', dot: '#a6d6f0' },
    { key: 'p3', sky: ['#04140c', '#1f5a3a'], ground: ['#6fd06a', '#2a6a34'], rim: '#b8f59a', dot: '#3f9a46' },
    { key: 'p4', sky: ['#0c0418', '#4a1a6a'], ground: ['#c48af0', '#4a2080'], rim: '#f0d0ff', dot: '#8a4ac8' },
  ];
  // שלבים: p כוכב, g כבידה, fuel דלק (פריימים של מנוע), wind רוח קבועה, gust משבים, rough גבעות,
  // pw רוחב משטח, px מיקום, py גובה, sx/sy התחלה, move תנועת משטח, rocks סלעים מרחפים, peaks צוקים ליד המשטח
  const LV = [
    { p: 0, g: 0.02, fuel: 640, wind: 0, gust: 0, rough: 30, pw: 150, px: 400, py: 470, sx: 400, sy: 90, seed: 11 },
    { p: 0, g: 0.021, fuel: 600, wind: 0, gust: 0, rough: 60, pw: 125, px: 600, py: 450, sx: 180, sy: 90, seed: 12 },
    { p: 0, g: 0.022, fuel: 560, wind: 0, gust: 0, rough: 80, pw: 110, px: 170, py: 430, sx: 650, sy: 80, seed: 13 },
    { p: 1, g: 0.027, fuel: 600, wind: 0.25, gust: 0, rough: 70, pw: 110, px: 520, py: 460, sx: 150, sy: 80, seed: 21 },
    { p: 1, g: 0.028, fuel: 600, wind: -0.45, gust: 0, rough: 90, pw: 100, px: 250, py: 440, sx: 620, sy: 80, seed: 22 },
    { p: 1, g: 0.029, fuel: 580, wind: 0.3, gust: 0, rough: 60, pw: 95, px: 420, py: 500, sx: 120, sy: 70, seed: 23, peaks: 170 },
    { p: 2, g: 0.025, fuel: 620, wind: 0, gust: 0.6, rough: 80, pw: 100, px: 630, py: 430, sx: 160, sy: 80, seed: 31 },
    { p: 2, g: 0.026, fuel: 600, wind: 0.2, gust: 0.4, rough: 90, pw: 90, px: 220, py: 470, sx: 640, sy: 70, seed: 32, rocks: [[430, 260, 34], [300, 170, 22]] },
    { p: 2, g: 0.027, fuel: 580, wind: -0.3, gust: 0.3, rough: 50, pw: 85, px: 560, py: 520, sx: 140, sy: 70, seed: 33, peaks: 230 },
    { p: 3, g: 0.031, fuel: 640, wind: 0, gust: 0.2, rough: 70, pw: 100, px: 400, py: 380, sx: 120, sy: 70, seed: 41, move: [260, 560, 0.7] },
    { p: 3, g: 0.032, fuel: 600, wind: 0.4, gust: 0.4, rough: 100, pw: 90, px: 600, py: 440, sx: 150, sy: 70, seed: 42, rocks: [[330, 230, 30], [470, 330, 26], [600, 190, 20]] },
    { p: 3, g: 0.033, fuel: 480, wind: -0.2, gust: 0.5, rough: 90, pw: 80, px: 200, py: 450, sx: 640, sy: 70, seed: 43, peaks: 190 },
    { p: 4, g: 0.03, fuel: 620, wind: 0.2, gust: 0.6, rough: 80, pw: 90, px: 450, py: 370, sx: 120, sy: 70, seed: 51, move: [250, 620, 1.0], rocks: [[640, 200, 26]] },
    { p: 4, g: 0.033, fuel: 600, wind: -0.3, gust: 0.7, rough: 110, pw: 80, px: 380, py: 360, sx: 680, sy: 70, seed: 52, move: [200, 600, 1.2], rocks: [[540, 210, 28], [250, 230, 24]] },
  ];

  const TXT = {
    he: { title: 'הנחיתה של פיפ', help: ['חץ למעלה / רווח / W — מנוע (שורף דלק)', 'חצים ימינה ושמאלה / AD — הטיית הטיל', 'נחתו לאט וישר על המשטח הזוהר', 'עכבר: החזיקו לחוץ — הטיל נוטה לכיוון הסמן ומפעיל מנוע', 'רוח, סלעים מרחפים ומשטחים זזים מחכים בהמשך!'], helpTouch: ['🔥 — מנוע, ↺ ↻ — הטיה', 'או החזיקו אצבע על המסך — הטיל נוטה אליה ומפעיל מנוע', 'נחתו לאט וישר על המשטח הזוהר', 'רוח, סלעים מרחפים ומשטחים זזים מחכים בהמשך!'], fuel: 'דלק', speed: 'מהירות', wind: 'רוח', p0: 'כוכב האבק', p1: 'הכוכב האדום', p2: 'כוכב הקרח', p3: 'כוכב הג׳ונגל', p4: 'כוכב הגבישים', perfect: 'נחיתה מושלמת!', nice: 'נחיתה טובה!', landedText: 'נשאר {n}% דלק', crash: 'בום! הטיל נשבר', fast: 'מהר מדי — האטו לפני הנחיתה', tilt: 'הטיל היה עקום מדי', ground: 'נחתתם מחוץ למשטח', rock: 'פגעתם בסלע מרחף', lost: 'הטיל עף רחוק מדי', noFuel: 'נגמר הדלק!', tryAgain: 'פיפ בסדר — נסו שוב!', lvl: 'שלב {n} · {p}' },
    en: { title: "Pip's Soft Landing", help: ['Up arrow / Space / W — engine (burns fuel)', 'Left and right arrows / AD — tilt the rocket', 'Land slowly and straight on the glowing pad', 'Mouse: hold the button — the rocket leans toward the pointer and fires', 'Wind, floating rocks and moving pads wait later on!'], helpTouch: ['🔥 — engine, ↺ ↻ — tilt', 'Or hold a finger on the screen — the rocket leans to it and fires', 'Land slowly and straight on the glowing pad', 'Wind, floating rocks and moving pads wait later on!'], fuel: 'Fuel', speed: 'Speed', wind: 'Wind', p0: 'Dust Planet', p1: 'Red Planet', p2: 'Ice Planet', p3: 'Jungle Planet', p4: 'Crystal Planet', perfect: 'Perfect landing!', nice: 'Nice landing!', landedText: '{n}% fuel left', crash: 'Boom! The rocket broke', fast: 'Too fast — slow down before landing', tilt: 'The rocket was too tilted', ground: 'You landed off the pad', rock: 'You hit a floating rock', lost: 'The rocket flew too far away', noFuel: 'Out of fuel!', tryAgain: "Pip is fine — try again!", lvl: 'Level {n} · {p}' },
    ar: { title: 'هبوط بيب الناعم', help: ['السهم للأعلى / المسافة / W — المحرك (يحرق الوقود)', 'السهمان يميناً ويساراً / AD — إمالة الصاروخ', 'اهبط ببطء وباستقامة على المنصة المضيئة', 'الفأرة: اضغط باستمرار — يميل الصاروخ نحو المؤشر ويشغّل المحرك', 'رياح وصخور طائرة ومنصات متحركة في المراحل القادمة!'], helpTouch: ['🔥 — المحرك، ↺ ↻ — الإمالة', 'أو ضع إصبعك على الشاشة — يميل الصاروخ نحوه ويشغّل المحرك', 'اهبط ببطء وباستقامة على المنصة المضيئة', 'رياح وصخور طائرة ومنصات متحركة في المراحل القادمة!'], fuel: 'الوقود', speed: 'السرعة', wind: 'الريح', p0: 'كوكب الغبار', p1: 'الكوكب الأحمر', p2: 'كوكب الجليد', p3: 'كوكب الأدغال', p4: 'كوكب البلّورات', perfect: 'هبوط مثالي!', nice: 'هبوط جيد!', landedText: 'بقي {n}% من الوقود', crash: 'بوم! انكسر الصاروخ', fast: 'سريع جداً — أبطئ قبل الهبوط', tilt: 'كان الصاروخ مائلاً جداً', ground: 'هبطت خارج المنصة', rock: 'اصطدمت بصخرة طائرة', lost: 'طار الصاروخ بعيداً جداً', noFuel: 'نفد الوقود!', tryAgain: 'بيب بخير — حاول مجدداً!', lvl: 'المرحلة {n} · {p}' },
    es: { title: 'El aterrizaje de Pip', help: ['Flecha arriba / Espacio / W — motor (gasta combustible)', 'Flechas izquierda y derecha / AD — inclinar el cohete', 'Aterriza despacio y recto en la plataforma brillante', 'Ratón: mantén pulsado, el cohete se inclina hacia el puntero y acelera', '¡Viento, rocas flotantes y plataformas móviles más adelante!'], helpTouch: ['🔥 — motor, ↺ ↻ — inclinar', 'O mantén el dedo en la pantalla: el cohete se inclina hacia él y acelera', 'Aterriza despacio y recto en la plataforma brillante', '¡Viento, rocas flotantes y plataformas móviles más adelante!'], fuel: 'Combustible', speed: 'Velocidad', wind: 'Viento', p0: 'Planeta Polvo', p1: 'Planeta Rojo', p2: 'Planeta Hielo', p3: 'Planeta Selva', p4: 'Planeta Cristal', perfect: '¡Aterrizaje perfecto!', nice: '¡Buen aterrizaje!', landedText: 'Queda {n}% de combustible', crash: '¡Bum! El cohete se rompió', fast: 'Demasiado rápido: frena antes de aterrizar', tilt: 'El cohete estaba muy inclinado', ground: 'Aterrizaste fuera de la plataforma', rock: 'Chocaste con una roca flotante', lost: 'El cohete se alejó demasiado', noFuel: '¡Sin combustible!', tryAgain: 'Pip está bien: ¡inténtalo otra vez!', lvl: 'Nivel {n} · {p}' },
    fr: { title: "L'atterrissage de Pip", help: ['Flèche haut / Espace / W — moteur (consomme du carburant)', 'Flèches gauche et droite / AD — incliner la fusée', 'Pose-toi doucement et bien droit sur la plateforme lumineuse', 'Souris : maintiens le bouton, la fusée penche vers le curseur et accélère', 'Vent, rochers flottants et plateformes mobiles plus loin !'], helpTouch: ['🔥 — moteur, ↺ ↻ — inclinaison', "Ou garde un doigt sur l'écran : la fusée penche vers lui et accélère", 'Pose-toi doucement et bien droit sur la plateforme lumineuse', 'Vent, rochers flottants et plateformes mobiles plus loin !'], fuel: 'Carburant', speed: 'Vitesse', wind: 'Vent', p0: 'Planète Poussière', p1: 'Planète Rouge', p2: 'Planète Glace', p3: 'Planète Jungle', p4: 'Planète Cristal', perfect: 'Atterrissage parfait !', nice: 'Bel atterrissage !', landedText: 'Il reste {n}% de carburant', crash: 'Boum ! La fusée est cassée', fast: 'Trop vite : ralentis avant de te poser', tilt: 'La fusée était trop penchée', ground: 'Tu t’es posé hors de la plateforme', rock: 'Tu as touché un rocher flottant', lost: 'La fusée est partie trop loin', noFuel: 'Plus de carburant !', tryAgain: 'Pip va bien : réessaie !', lvl: 'Niveau {n} · {p}' },
    pt: { title: 'O pouso do Pip', help: ['Seta para cima / Espaço / W — motor (gasta combustível)', 'Setas esquerda e direita / AD — inclinar o foguete', 'Pouse devagar e reto na plataforma brilhante', 'Mouse: segure o botão, o foguete inclina para o cursor e acelera', 'Vento, rochas flutuantes e plataformas móveis mais adiante!'], helpTouch: ['🔥 — motor, ↺ ↻ — inclinar', 'Ou segure o dedo na tela: o foguete inclina para ele e acelera', 'Pouse devagar e reto na plataforma brilhante', 'Vento, rochas flutuantes e plataformas móveis mais adiante!'], fuel: 'Combustível', speed: 'Velocidade', wind: 'Vento', p0: 'Planeta Poeira', p1: 'Planeta Vermelho', p2: 'Planeta Gelo', p3: 'Planeta Selva', p4: 'Planeta Cristal', perfect: 'Pouso perfeito!', nice: 'Bom pouso!', landedText: 'Sobrou {n}% de combustível', crash: 'Bum! O foguete quebrou', fast: 'Rápido demais: freie antes de pousar', tilt: 'O foguete estava inclinado demais', ground: 'Você pousou fora da plataforma', rock: 'Você bateu numa rocha flutuante', lost: 'O foguete voou longe demais', noFuel: 'Acabou o combustível!', tryAgain: 'O Pip está bem: tente de novo!', lvl: 'Fase {n} · {p}' },
    ru: { title: 'Мягкая посадка Пипа', help: ['Стрелка вверх / Пробел / W — двигатель (тратит топливо)', 'Стрелки влево и вправо / AD — наклон ракеты', 'Садись медленно и ровно на светящуюся площадку', 'Мышь: держи кнопку — ракета наклоняется к курсору и включает двигатель', 'Дальше ждут ветер, летающие камни и движущиеся площадки!'], helpTouch: ['🔥 — двигатель, ↺ ↻ — наклон', 'Или держи палец на экране — ракета наклоняется к нему и летит', 'Садись медленно и ровно на светящуюся площадку', 'Дальше ждут ветер, летающие камни и движущиеся площадки!'], fuel: 'Топливо', speed: 'Скорость', wind: 'Ветер', p0: 'Пыльная планета', p1: 'Красная планета', p2: 'Ледяная планета', p3: 'Планета-джунгли', p4: 'Кристальная планета', perfect: 'Идеальная посадка!', nice: 'Хорошая посадка!', landedText: 'Осталось {n}% топлива', crash: 'Бум! Ракета сломалась', fast: 'Слишком быстро — притормози перед посадкой', tilt: 'Ракета слишком наклонилась', ground: 'Посадка мимо площадки', rock: 'Ты врезался в летающий камень', lost: 'Ракета улетела слишком далеко', noFuel: 'Топливо кончилось!', tryAgain: 'Пип в порядке — попробуй ещё!', lvl: 'Уровень {n} · {p}' },
    de: { title: 'Pips sanfte Landung', help: ['Pfeil hoch / Leertaste / W — Triebwerk (verbraucht Treibstoff)', 'Pfeile links und rechts / AD — Rakete kippen', 'Lande langsam und gerade auf der leuchtenden Plattform', 'Maus: Taste halten — die Rakete neigt sich zum Zeiger und gibt Schub', 'Später warten Wind, schwebende Felsen und bewegliche Plattformen!'], helpTouch: ['🔥 — Triebwerk, ↺ ↻ — kippen', 'Oder halte einen Finger aufs Display — die Rakete neigt sich hin und gibt Schub', 'Lande langsam und gerade auf der leuchtenden Plattform', 'Später warten Wind, schwebende Felsen und bewegliche Plattformen!'], fuel: 'Treibstoff', speed: 'Tempo', wind: 'Wind', p0: 'Staubplanet', p1: 'Roter Planet', p2: 'Eisplanet', p3: 'Dschungelplanet', p4: 'Kristallplanet', perfect: 'Perfekte Landung!', nice: 'Gute Landung!', landedText: 'Noch {n}% Treibstoff', crash: 'Bumm! Die Rakete ist kaputt', fast: 'Zu schnell — vor der Landung abbremsen', tilt: 'Die Rakete war zu schief', ground: 'Neben der Plattform gelandet', rock: 'Gegen einen schwebenden Felsen geflogen', lost: 'Die Rakete ist zu weit weggeflogen', noFuel: 'Kein Treibstoff mehr!', tryAgain: 'Pip geht es gut — versuch es nochmal!', lvl: 'Level {n} · {p}' },
  };

  // ---------- שטח ----------
  function buildTerrain(L) {
    const R = GK.U.seeded(L.seed), pts = [];
    const ph = [R() * TAU, R() * TAU, R() * TAU];
    const base = L.move ? Math.max(L.py + 110, 500) : L.py + 30;
    for (let x = -20; x <= W + 20; x += 16) {
      let y = base + Math.sin(x * 0.011 + ph[0]) * L.rough * 0.6 + Math.sin(x * 0.027 + ph[1]) * L.rough * 0.3 + Math.sin(x * 0.07 + ph[2]) * L.rough * 0.1;
      if (L.peaks) { const d = Math.abs(x - L.px) - L.pw / 2 - 40; if (d > 0 && d < 140) y -= L.peaks * Math.sin(d / 140 * Math.PI) ; }
      pts.push([x, Math.min(H - 20, Math.max(L.py - 180, y))]);
    }
    // מתחת למקום ההתחלה — הרבה מקום
    for (const p of pts) if (Math.abs(p[0] - L.sx) < 90) p[1] = Math.max(p[1], L.sy + 160);
    if (!L.move) {   // הקרקע מתיישרת לגובה המשטח
      for (const p of pts) {
        const d = Math.abs(p[0] - L.px);
        if (d <= L.pw / 2 + 6) p[1] = L.py;
        else if (d < L.pw / 2 + 50) { const k = (d - L.pw / 2 - 6) / 44; p[1] = L.py + (p[1] - L.py) * k; }
      }
    }
    return pts;
  }
  function groundAt(S, x) {
    const pts = S.terrain;
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i], k = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; }
    return pts[pts.length - 1][1];
  }

  function newState(g, n) {
    const L = LV[Math.max(0, Math.min(LV.length - 1, n - 1))];
    const S = {
      L, P: PLANETS[L.p], t: 0, terrain: buildTerrain(L),
      pad: { x: L.px, y: L.py, w: L.pw, vx: L.move ? L.move[2] : 0 },
      rocks: (L.rocks || []).map(r => ({ x: r[0], y: r[1], r: r[2], rot: Math.random() * TAU, ph: Math.random() * TAU })),
      ship: { x: L.sx, y: L.sy, vx: L.sx < W / 2 ? 0.8 : -0.8, vy: 0.3, a: 0, fuel: L.fuel, thr: 0 },
      phase: 'fly', endT: 0, why: '', stars: [], chute: null, impact: 0, ptr: null, flag: 0, wind: L.wind,
    };
    const R = GK.U.seeded(L.seed * 7);
    for (let i = 0; i < 90; i++) S.stars.push({ x: R() * W, y: R() * H * 0.8, s: R() < 0.12 ? 2 : 1, a: 0.3 + R() * 0.7, tw: R() * TAU });
    return S;
  }
  function windAt(S) { const L = S.L; return L.wind + L.gust * Math.sin(S.t * 0.011) * (0.6 + 0.4 * Math.sin(S.t * 0.037 + 1)); }

  // ---------- ציור ----------
  function drawSky(ctx, S, t) {
    const P = S.P;
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, P.sky[0]); gr.addColorStop(1, P.sky[1]);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    for (const s of S.stars) { ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(t * 2 + s.tw)); ctx.fillStyle = '#fff'; ctx.fillRect(s.x, s.y, s.s, s.s); }
    ctx.globalAlpha = 1;
    // ירח/כוכב שכן ברקע
    const mx = 660 - S.L.p * 90, my = 110;
    const mg = ctx.createRadialGradient(mx - 14, my - 14, 4, mx, my, 44);
    mg.addColorStop(0, 'rgba(255,255,255,.75)'); mg.addColorStop(0.5, GK.U.shade(P.rim, -0.1)); mg.addColorStop(1, GK.U.shade(P.ground[1], -0.2));
    ctx.globalAlpha = 0.55; ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 44, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
  function drawTerrain(ctx, S) {
    const P = S.P, pts = S.terrain;
    ctx.beginPath(); ctx.moveTo(pts[0][0], H + 10);
    for (const p of pts) ctx.lineTo(p[0], p[1]);
    ctx.lineTo(pts[pts.length - 1][0], H + 10); ctx.closePath();
    const gr = ctx.createLinearGradient(0, 300, 0, H);
    gr.addColorStop(0, P.ground[0]); gr.addColorStop(1, P.ground[1]);
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = P.rim; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
    // מכתשים ונקודות
    const R = GK.U.seeded(S.L.seed + 99);
    ctx.fillStyle = P.dot;
    for (let i = 0; i < 26; i++) {
      const x = R() * W, y0 = groundAt(S, x), y = y0 + 16 + R() * (H - y0);
      if (y > H) continue;
      ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.ellipse(x, y, 6 + R() * 10, 3 + R() * 4, 0, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawPad(ctx, S, t) {
    const p = S.pad, x0 = p.x - p.w / 2;
    if (S.L.move) {   // רחפת
      ctx.fillStyle = '#5a6278'; GK.U.rr(ctx, x0 + 8, p.y + 6, p.w - 16, 14, 6); ctx.fill();
      for (const dx of [0.25, 0.75]) {
        const fx = x0 + p.w * dx, fl = 10 + Math.sin(t * 30 + dx * 9) * 4;
        const fg = ctx.createLinearGradient(0, p.y + 20, 0, p.y + 20 + fl);
        fg.addColorStop(0, '#9af0ff'); fg.addColorStop(1, 'rgba(120,200,255,0)');
        ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(fx - 6, p.y + 20); ctx.lineTo(fx, p.y + 20 + fl * 1.5); ctx.lineTo(fx + 6, p.y + 20); ctx.fill();
      }
    }
    const glow = ctx.createLinearGradient(0, p.y - 40, 0, p.y);
    glow.addColorStop(0, 'rgba(60,255,130,0)'); glow.addColorStop(1, 'rgba(60,255,130,' + (0.22 + 0.1 * Math.sin(t * 4)) + ')');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = glow; ctx.fillRect(x0, p.y - 40, p.w, 40); ctx.restore();
    ctx.fillStyle = '#e8edf5'; GK.U.rr(ctx, x0, p.y, p.w, 8, 3); ctx.fill();
    ctx.fillStyle = '#ffcf3a';
    for (let x = x0 + 4; x < x0 + p.w - 8; x += 16) { ctx.beginPath(); ctx.moveTo(x, p.y + 8); ctx.lineTo(x + 6, p.y); ctx.lineTo(x + 12, p.y); ctx.lineTo(x + 6, p.y + 8); ctx.fill(); }
    for (const sx of [x0 + 3, x0 + p.w - 3]) {
      ctx.fillStyle = Math.floor(t * 3) % 2 ? '#7dff9a' : '#2a8a4a';
      ctx.beginPath(); ctx.arc(sx, p.y - 3, 3.5, 0, TAU); ctx.fill();
    }
    // דגל רוח
    const w = windAt(S), fx = x0 + p.w + 10;
    if (!S.L.move && (S.L.wind || S.L.gust)) {
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, p.y); ctx.lineTo(fx, p.y - 36); ctx.stroke();
      ctx.fillStyle = '#ff6a3a';
      const fw = 6 + Math.abs(w) * 22, dir = w >= 0 ? 1 : -1, fl = Math.sin(t * 10) * 2;
      ctx.beginPath(); ctx.moveTo(fx, p.y - 36); ctx.lineTo(fx + dir * fw, p.y - 32 + fl); ctx.lineTo(fx, p.y - 26); ctx.fill();
    }
    if (S.flag > 0) {   // דגל ניצחון
      const fxx = p.x - 26, h = Math.min(1, S.flag / 30) * 40;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fxx, p.y); ctx.lineTo(fxx, p.y - h); ctx.stroke();
      if (h > 30) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(fxx, p.y - h); ctx.lineTo(fxx + 18, p.y - h + 6 + Math.sin(t * 8) * 2); ctx.lineTo(fxx, p.y - h + 12); ctx.fill(); }
    }
  }
  function drawRock(ctx, r, t) {
    ctx.save(); ctx.translate(r.x, r.y + Math.sin(t * 1.5 + r.ph) * 4); ctx.rotate(r.rot + t * 0.2);
    const gr = ctx.createRadialGradient(-r.r * 0.4, -r.r * 0.4, 2, 0, 0, r.r * 1.1);
    gr.addColorStop(0, '#b8a898'); gr.addColorStop(0.6, '#6e5e52'); gr.addColorStop(1, '#3a2e28');
    ctx.fillStyle = gr; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10, rr = r.r * (0.85 + ((i * 37) % 7) / 30); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(r.r * 0.3, r.r * 0.1, r.r * 0.22, 0, TAU); ctx.arc(-r.r * 0.3, r.r * 0.35, r.r * 0.14, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawRocket(ctx, x, y, a, o) {
    const t = o.t;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    const sc = o.scale || 1; ctx.scale(sc, sc);
    if (o.thr) {
      const fl = 16 + Math.sin(t * 45) * 5;
      const fg = ctx.createLinearGradient(0, 14, 0, 14 + fl * 1.5);
      fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.3, '#ffe066'); fg.addColorStop(0.7, '#ff7a3a'); fg.addColorStop(1, 'rgba(255,60,30,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-7, 14); ctx.quadraticCurveTo(0, 14 + fl * 2, 7, 14); ctx.fill();
    }
    // רגליים
    ctx.strokeStyle = '#9aa4b8'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-7, 8); ctx.lineTo(-LEG_X, LEG_Y); ctx.moveTo(7, 8); ctx.lineTo(LEG_X, LEG_Y); ctx.stroke();
    ctx.fillStyle = '#ffcf3a'; ctx.fillRect(-LEG_X - 4, LEG_Y - 1, 8, 3); ctx.fillRect(LEG_X - 4, LEG_Y - 1, 8, 3);
    // סנפירים
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath(); ctx.moveTo(-9, 2); ctx.lineTo(-17, 14); ctx.lineTo(-8, 12); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, 2); ctx.lineTo(17, 14); ctx.lineTo(8, 12); ctx.fill();
    // גוף
    const bg = ctx.createLinearGradient(-11, 0, 11, 0);
    bg.addColorStop(0, '#a8b2c8'); bg.addColorStop(0.45, '#ffffff'); bg.addColorStop(1, '#8a94ad');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.bezierCurveTo(12, -16, 12, 6, 9, 14); ctx.lineTo(-9, 14); ctx.bezierCurveTo(-12, 6, -12, -16, 0, -26); ctx.fill();
    ctx.fillStyle = '#ff5a5a'; ctx.beginPath(); ctx.moveTo(0, -26); ctx.bezierCurveTo(5, -23, 8, -19, 9, -16); ctx.lineTo(-9, -16); ctx.bezierCurveTo(-8, -19, -5, -23, 0, -26); ctx.fill();
    ctx.fillStyle = '#5a6278'; ctx.fillRect(-8, 12, 16, 3);
    // חלון עם פיפ
    ctx.fillStyle = '#26314f'; ctx.beginPath(); ctx.arc(0, -4, 7.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(0, -3, 5.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff9a3a'; ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(2, -2); ctx.lineTo(0, 0.5); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-2, -4.6, 1, 0, TAU); ctx.arc(2, -4.6, 1, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#cfd6e6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -4, 7.5, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-3, -8, 2.2, 1.1, -0.6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawChute(ctx, c, t) {   // אחרי התרסקות: פיפ מרחף במצנח, בלי שום פגע
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.sin(t * 2) * 0.15);
    ctx.fillStyle = '#ff7aa8'; ctx.beginPath(); ctx.arc(0, -34, 24, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; for (const dx of [-12, 12]) { ctx.beginPath(); ctx.arc(dx, -34, 6, Math.PI, 0); ctx.fill(); }
    ctx.strokeStyle = '#eee'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-24, -34); ctx.lineTo(-4, -4); ctx.moveTo(24, -34); ctx.lineTo(4, -4); ctx.moveTo(0, -34); ctx.lineTo(0, -6); ctx.stroke();
    ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff9a3a'; ctx.beginPath(); ctx.moveTo(-2.5, 1); ctx.lineTo(2.5, 1); ctx.lineTo(0, 4); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-2.5, -1.5, 1.2, 0, TAU); ctx.arc(2.5, -1.5, 1.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(200,230,255,.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  function drawGauges(g, ctx, S) {
    const sh = S.ship, L = S.L;
    // דלק
    const f = sh.fuel / L.fuel;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; GK.U.rr(ctx, 14, 14, 150, 16, 8); ctx.fill();
    ctx.fillStyle = f > 0.3 ? '#7dff9a' : f > 0.12 ? '#ffd166' : '#ff5a5a'; GK.U.rr(ctx, 14, 14, 150 * f, 16, 8); ctx.fill();
    g.text(ctx, g.t('fuel'), 89, 22, { size: 11, color: '#0b1220', weight: 800 });
    // מהירות
    const okV = sh.vy <= SAFE_VY && Math.abs(sh.vx) <= SAFE_VX, okA = Math.abs(sh.a) <= SAFE_A;
    const ix = 14, iy = 38;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; GK.U.rr(ctx, ix, iy, 150, 22, 8); ctx.fill();
    ctx.fillStyle = okV ? '#7dff9a' : '#ff6a6a'; ctx.beginPath(); ctx.arc(ix + 14, iy + 11, 6, 0, TAU); ctx.fill();
    g.text(ctx, g.t('speed') + ' ' + Math.hypot(sh.vx, sh.vy).toFixed(1), ix + 82, iy + 11, { size: 12, color: '#fff' });
    // זווית
    ctx.save(); ctx.translate(ix + 186, iy - 2); ctx.rotate(sh.a);
    ctx.strokeStyle = okA ? '#7dff9a' : '#ff6a6a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -12); ctx.moveTo(-5, -6); ctx.lineTo(0, -12); ctx.lineTo(5, -6); ctx.stroke();
    ctx.restore();
    // רוח
    const w = windAt(S);
    if (Math.abs(w) > 0.03) {
      const cx = W - 70, cy = 26, len = 14 + Math.abs(w) * 34, d = w > 0 ? 1 : -1;
      ctx.fillStyle = 'rgba(0,0,0,.4)'; GK.U.rr(ctx, cx - 58, cy - 14, 116, 28, 10); ctx.fill();
      ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 10 - d * len / 2, cy); ctx.lineTo(cx + 10 + d * len / 2, cy); ctx.lineTo(cx + 10 + d * (len / 2 - 6), cy - 5); ctx.moveTo(cx + 10 + d * len / 2, cy); ctx.lineTo(cx + 10 + d * (len / 2 - 6), cy + 5); ctx.stroke();
      g.text(ctx, g.t('wind'), cx - 34, cy, { size: 12, color: '#bfe8ff' });
    }
    // חץ כשיוצאים מלמעלה
    if (sh.y < -10) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(sh.x, 6); ctx.lineTo(sh.x + 9, 20); ctx.lineTo(sh.x - 9, 20); ctx.fill(); }
  }

  // ---------- פיזיקה ----------
  function legPoints(sh) {
    const c = Math.cos(sh.a), s = Math.sin(sh.a);
    const rot = (px, py) => [sh.x + px * c - py * s, sh.y + px * s + py * c];
    return [rot(-LEG_X, LEG_Y + 1), rot(LEG_X, LEG_Y + 1), rot(0, -24), rot(-11, 4), rot(11, 4)];
  }
  function crash(g, why) {
    const S = g.s, sh = S.ship;
    if (S.phase !== 'fly') return;
    S.phase = 'crash'; S.why = why;
    sh.thr = 0;
    g.sfx('boom'); g.shake(14); g.flash('#ffb15a', 0.3);
    g.burst(sh.x, sh.y, { n: 40, color: ['#ffd166', '#ff7a3a', '#ffffff', '#9aa4b8'], speed: 5, life: 45, gravity: S.L.g * 4 });
    g.burst(sh.x, sh.y, { n: 18, color: ['rgba(200,200,210,.8)', 'rgba(150,150,160,.7)'], speed: 1.6, life: 70, gravity: -0.02, size: 16 });
    S.chute = { x: sh.x, y: sh.y - 10, vy: -3 };
  }
  function land(g) {
    const S = g.s, sh = S.ship, L = S.L;
    S.phase = 'landed'; S.impact = sh.vy;
    sh.vx = S.pad.vx; sh.vy = 0; sh.a = 0; sh.thr = 0;
    const f = sh.fuel / L.fuel, soft = S.impact < 0.9;
    S.starsWon = f >= 0.35 && soft ? 3 : f >= 0.18 || soft ? 2 : 1;
    g.sfx('bounce', { p: 0.7 }); g.sfx('win');
    g.burst(sh.x, S.pad.y, { n: 16, color: ['#e6e8f2', '#cfd6e6'], speed: 2, life: 30, dir: -Math.PI / 2, spread: 2.6, gravity: 0.03 });
    g.burst(sh.x, sh.y - 30, { n: 30, color: ['#ffd166', '#7dff9a', '#ff7aa8', '#7fe8ff'], speed: 4, life: 60, gravity: 0.06, shape: 'square' });
    g.float(sh.x, sh.y - 50, g.t(S.starsWon === 3 ? 'perfect' : 'nice'), { color: '#ffd166', size: 26, life: 80 });
  }

  function stepFlight(g) {
    const S = g.s, sh = S.ship, L = S.L;
    // היגוי: מקשים או הצבעה
    const ax = g.axis().x;
    const up = g.key('ArrowUp') || g.key('KeyW') || g.key('Space');
    let thrust = up, rot = ax;
    if (!ax && !up && S.ptr) {
      thrust = true;
      const want = Math.max(-0.7, Math.min(0.7, (S.ptr.x - sh.x) / 170));
      rot = Math.abs(want - sh.a) < 0.03 ? 0 : want > sh.a ? 1 : -1;
    }
    if (rot) sh.a = Math.max(-MAX_ROT, Math.min(MAX_ROT, sh.a + rot * ROT));
    else sh.a *= 0.975;   // עזרה קטנה: הטיל מתיישר לבד
    sh.thr = thrust && sh.fuel > 0;
    if (thrust && sh.fuel <= 0 && S.t % 30 === 0) g.sfx('error');
    if (sh.thr) {
      sh.fuel--;
      sh.vx += Math.sin(sh.a) * THRUST; sh.vy -= Math.cos(sh.a) * THRUST;
      if (S.t % 2 === 0) {
        const bx = sh.x - Math.sin(sh.a) * 20, by = sh.y + Math.cos(sh.a) * 20;
        g.burst(bx, by, { n: 1, color: ['#ffe066', '#ff7a3a', '#ffffff'], speed: 2.4, life: 18, dir: sh.a + Math.PI / 2, spread: 0.5, gravity: 0, size: 4 });
      }
      if (S.t % 9 === 0) g.noise({ filter: 'lowpass', f: 700, f2: 300, dur: 0.16, vol: 0.06 });
      if (sh.fuel === Math.floor(L.fuel * 0.15)) g.msg(g.t('fuel') + ' 15%', 900, '#ffd166');
      if (sh.fuel === 0) { g.msg(g.t('noFuel'), 1200, '#ff6a6a'); g.sfx('error'); }
    }
    sh.vy += L.g;
    sh.vx += windAt(S) * 0.0045;
    sh.vx *= 0.999; sh.vy *= 0.999;
    sh.x += sh.vx; sh.y += sh.vy;
    // משטח
    const p = S.pad;
    // התנגשות
    const pts = legPoints(sh);
    for (const r of S.rocks) {
      const ry = r.y + Math.sin(S.t / 60 * 1.5 + r.ph) * 4;
      if (Math.hypot(sh.x - r.x, sh.y - 4 - ry) < r.r + BODY_R - 2) return crash(g, 'rock');
    }
    if (sh.x < -60 || sh.x > W + 60 || sh.y < -260) return crash(g, 'lost');
    let touch = false, onPad = 0;
    for (let i = 0; i < pts.length; i++) {
      const [px, py] = pts[i];
      const inPad = px >= p.x - p.w / 2 && px <= p.x + p.w / 2;
      if (inPad && py >= p.y && py <= p.y + 20) { touch = true; if (i < 2) onPad++; else return crash(g, 'tilt'); }
      else if (py >= groundAt(S, px)) { touch = true; return crash(g, i < 2 ? 'ground' : 'ground'); }
    }
    if (touch) {
      if (onPad < 2 && Math.abs(sh.a) > SAFE_A) return crash(g, 'tilt');
      if (sh.vy > SAFE_VY || Math.abs(sh.vx - p.vx) > SAFE_VX) return crash(g, 'fast');
      if (Math.abs(sh.a) > SAFE_A) return crash(g, 'tilt');
      if (onPad < 2) {   // רגל אחת על המשטח — הטיל מתיישר ומחליק פנימה אם קרוב
        const legIn = pts.slice(0, 2).some(q => q[0] >= p.x - p.w / 2 && q[0] <= p.x + p.w / 2);
        if (!legIn) return crash(g, 'ground');
        if (Math.abs(sh.x - p.x) > p.w / 2) return crash(g, 'ground');
      }
      sh.y = p.y - LEG_Y - 1;
      land(g);
    }
  }

  // ---------- בוט: בקר פשוט — מתיישר מעל המשטח ויורד לאט ----------
  function botPlay(g) {
    const S = g.s, sh = S.ship, L = S.L, p = S.pad;
    for (const c of ['ArrowLeft', 'ArrowRight', 'ArrowUp']) g.keys.delete(c);
    if (S.phase !== 'fly') return;
    const lead = 40;
    const tx = p.x + p.vx * lead, dx = tx - sh.x;
    const h = p.y - (sh.y + LEG_Y);
    // מכשולים בדרך: גובה בטוח
    let clear = 0;
    for (let x = Math.min(sh.x, tx); x <= Math.max(sh.x, tx); x += 16) clear = Math.max(clear, p.y - groundAt(S, x));
    for (const r of S.rocks) if (Math.abs(r.x - (sh.x + tx) / 2) < Math.abs(dx) / 2 + 40) clear = Math.max(clear, p.y - r.y + r.r + 50);
    let wantVx = Math.max(-1.8, Math.min(1.8, dx * 0.014)) + p.vx * 0.6;
    if (Math.abs(dx) < 8) wantVx = p.vx;
    const aligned = Math.abs(dx) < p.w / 2 - 12;
    let wantVy;
    if (aligned) wantVy = Math.min(2.0, 0.45 + Math.max(0, h) * 0.008);
    else wantVy = h < clear + 60 ? -0.8 : h > clear + 160 ? 0.8 : 0;
    // רוחות: כמה הטיה צריך
    const needAx = (wantVx - sh.vx) * 0.04 - windAt(S) * 0.0045;
    let wantA = Math.asin(Math.max(-0.55, Math.min(0.55, needAx / THRUST)));
    if (aligned && h < 40) wantA = Math.max(-0.12, Math.min(0.12, wantA));
    if (wantA - sh.a > 0.03) g.keys.add('ArrowRight'); else if (wantA - sh.a < -0.03) g.keys.add('ArrowLeft');
    const needThrust = sh.vy > wantVy || (Math.abs(needAx) > 0.02 && sh.vy > wantVy - 0.6 && !aligned);
    if (needThrust) g.keys.add('ArrowUp');
  }

  GK.register('rocket-lander', {
    w: W, h: H, bg: '#0a0c1e', accent: '#7dff9a',
    levels: LV.length,
    touch: [['ArrowLeft', '↺'], ['ArrowRight', '↻'], null, ['ArrowUp', '🔥']],
    text: TXT,

    init(g) {
      g.s = newState(g, g.demo ? 7 : g.level);
      if (!g.demo) { const S = g.s; g.after(0.1, () => { if (g.s === S) g.msg(g.t('lvl', { n: g.level, p: g.t(S.P.key) }), 1500, '#7dff9a'); }); }
    },

    idle(g) {
      const S = g.s;
      S.t++;
      if (!g.demo) return;
      const sh = S.ship;
      sh.x = S.pad.x + Math.sin(S.t / 90) * 120; sh.y = 200 + Math.sin(S.t / 50) * 30; sh.a = Math.cos(S.t / 90) * 0.3; sh.thr = 1;
    },

    step(g) {
      const S = g.s, sh = S.ship, p = S.pad, L = S.L;
      S.t++;
      if (L.move) {
        p.x += p.vx;
        if (p.x < L.move[0] || p.x > L.move[1]) { p.vx = -p.vx; p.x = Math.max(L.move[0], Math.min(L.move[1], p.x)); }
      }
      if (S.phase === 'fly') stepFlight(g);
      else if (S.phase === 'landed') {
        sh.x += p.vx; sh.vx = p.vx; S.flag++; S.endT++;
        if (S.endT === 90) g.completeLevel(S.starsWon, { text: g.t('landedText', { n: Math.round(sh.fuel / L.fuel * 100) }) });
      } else if (S.phase === 'crash') {
        const c = S.chute;
        c.vy = Math.min(0.9, c.vy + 0.08); c.y += c.vy; c.x += Math.sin(S.t / 30) * 0.4;
        if (++S.endT === 110) g.end({ result: 'lose', score: null, title: g.t('crash'), text: g.t(S.why) + ' · ' + g.t('tryAgain') });
      }
      g.hud([[g.t('level'), g.level + '/' + LV.length], [g.t('fuel'), Math.max(0, Math.round(sh.fuel / L.fuel * 100)) + '%', sh.fuel / L.fuel > 0.2 ? '#7dff9a' : '#ff6a6a']]);
    },

    bot: botPlay,

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'down') S.ptr = { x: p.x, y: p.y };
      else if (type === 'move' && S.ptr && p.down) S.ptr = { x: p.x, y: p.y };
      else if (type === 'up') S.ptr = null;
    },

    draw(g, ctx) {
      const S = g.s, sh = S.ship, t = S.t / 60;
      drawSky(ctx, S, t);
      drawTerrain(ctx, S);
      for (const r of S.rocks) drawRock(ctx, r, t);
      drawPad(ctx, S, t);
      if (S.phase !== 'crash') {
        // צל על הקרקע
        const gy = groundAt(S, sh.x), inPad = Math.abs(sh.x - S.pad.x) < S.pad.w / 2, sy = inPad && S.pad.y < gy ? S.pad.y : gy;
        const dist = Math.max(0, sy - sh.y);
        if (dist < 300) { ctx.fillStyle = 'rgba(0,0,0,' + (0.3 * (1 - dist / 300)) + ')'; ctx.beginPath(); ctx.ellipse(sh.x, sy + 2, 18 * (1 - dist / 500), 4, 0, 0, TAU); ctx.fill(); }
        drawRocket(ctx, sh.x, sh.y, sh.a, { t, thr: sh.thr });
      } else drawChute(ctx, S.chute, t);
      if (!g.demo) drawGauges(g, ctx, S);
    },

    cover(ctx, w, h) {
      ctx.save(); ctx.scale(w / W, h / H);
      const S = newState({}, 13);
      S.ship.x = 420; S.ship.y = 230; S.ship.a = 0.2;
      drawSky(ctx, S, 0.5); drawTerrain(ctx, S);
      for (const r of S.rocks) drawRock(ctx, r, 0.4);
      S.pad.x = 330; drawPad(ctx, S, 0.3);
      ctx.restore();
      ctx.save(); ctx.scale(w / W, h / H);
      drawRocket(ctx, 420, 230, 0.2, { t: 0.3, thr: true, scale: 2.6 });
      ctx.restore();
    },
  });
})();
