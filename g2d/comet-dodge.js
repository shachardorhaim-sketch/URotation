// ============================================================
//  זיגי בין השביטים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  זיגי, חייזרון ירוק בחללית קטנה, מתחמק משביטים שנופלים מלמעלה.
//  אוספים גבישים, תופסים מגן / מגנט / לב. המהירות והצפיפות עולות עם הזמן,
//  ומדי פעם יש "מטר שביטים" עם אזהרה מראש. 3 לבבות, שיא לכל רמת קושי.
// ============================================================
(function () {
  const W = 800, H = 600, TAU = Math.PI * 2;
  const SHIP_R = 15, ACC = 0.95, MAXV = 7.2, FRIC = 0.86;
  const MINY = 70, MAXY = H - 30;
  const DIFF = [
    { sp: 2.3, ramp: 0.55, every: 52, minEvery: 17, lives: 4 },
    { sp: 2.8, ramp: 0.7, every: 42, minEvery: 13, lives: 3 },
    { sp: 3.3, ramp: 0.85, every: 34, minEvery: 10, lives: 3 },
  ];
  const POW = {
    shield: { col: '#6fd6ff', dur: 420 },
    magnet: { col: '#ff6f9f', dur: 480 },
    heart: { col: '#ff5a7a', dur: 0 },
  };
  const compact = (arr, keep) => { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; };

  const TXT = {
    he: { title: 'זיגי בין השביטים', help: ['הזיזו את החללית של זיגי בחצים / WASD או בעכבר', 'התחמקו מהשביטים הנופלים — כל פגיעה מורידה לב', 'אספו גבישים כחולים בשביל נקודות בונוס', 'בועה תכלת = מגן, ורודה = מגנט לגבישים, אדומה = לב', 'סימני ! למעלה = מטר שביטים מגיע. כמה זמן תשרדו?'], helpTouch: ['גררו את האצבע על המסך — החללית עוקבת אחריה', 'התחמקו מהשביטים הנופלים — כל פגיעה מורידה לב', 'אספו גבישים כחולים בשביל נקודות בונוס', 'בועה תכלת = מגן, ורודה = מגנט, אדומה = לב'], gems: 'גבישים', shield: 'מגן!', magnet: 'מגנט!', heart: 'לב נוסף!', storm: 'מטר שביטים!', ouch: 'אאוץ׳!', summary: 'שרדתם {n} שניות ואספתם {m} גבישים', blocked: 'נחסם!' },
    en: { title: "Ziggy's Comet Dash", help: ["Move Ziggy's ship with arrows / WASD or the mouse", 'Dodge the falling comets — every hit costs a heart', 'Grab blue crystals for bonus points', 'Light-blue bubble = shield, pink = crystal magnet, red = heart', '! marks at the top = a comet shower is coming. How long can you last?'], helpTouch: ['Drag your finger on the screen — the ship follows it', 'Dodge the falling comets — every hit costs a heart', 'Grab blue crystals for bonus points', 'Light-blue bubble = shield, pink = magnet, red = heart'], gems: 'Crystals', shield: 'Shield!', magnet: 'Magnet!', heart: 'Extra heart!', storm: 'Comet shower!', ouch: 'Ouch!', summary: 'You lasted {n} seconds and grabbed {m} crystals', blocked: 'Blocked!' },
    ar: { title: 'زيغي بين المذنّبات', help: ['حرّك مركبة زيغي بالأسهم / WASD أو بالفأرة', 'تفادَ المذنّبات المتساقطة — كل ضربة تُفقدك قلباً', 'اجمع البلّورات الزرقاء لنقاط إضافية', 'فقاعة زرقاء فاتحة = درع، وردية = مغناطيس، حمراء = قلب', 'علامات ! في الأعلى = زخّة مذنّبات قادمة. كم ستصمد؟'], helpTouch: ['اسحب إصبعك على الشاشة — المركبة تتبعه', 'تفادَ المذنّبات المتساقطة — كل ضربة تُفقدك قلباً', 'اجمع البلّورات الزرقاء لنقاط إضافية', 'فقاعة زرقاء = درع، وردية = مغناطيس، حمراء = قلب'], gems: 'بلّورات', shield: 'درع!', magnet: 'مغناطيس!', heart: 'قلب إضافي!', storm: 'زخّة مذنّبات!', ouch: 'آخ!', summary: 'صمدتَ {n} ثانية وجمعتَ {m} بلّورة', blocked: 'تم الصدّ!' },
    es: { title: 'Ziggy entre cometas', help: ['Mueve la nave de Ziggy con las flechas / WASD o el ratón', 'Esquiva los cometas que caen: cada golpe quita un corazón', 'Atrapa cristales azules para ganar puntos extra', 'Burbuja celeste = escudo, rosa = imán, roja = corazón', 'Las ! arriba avisan de una lluvia de cometas. ¿Cuánto aguantarás?'], helpTouch: ['Arrastra el dedo por la pantalla: la nave lo sigue', 'Esquiva los cometas que caen: cada golpe quita un corazón', 'Atrapa cristales azules para ganar puntos extra', 'Burbuja celeste = escudo, rosa = imán, roja = corazón'], gems: 'Cristales', shield: '¡Escudo!', magnet: '¡Imán!', heart: '¡Corazón extra!', storm: '¡Lluvia de cometas!', ouch: '¡Ay!', summary: 'Aguantaste {n} segundos y atrapaste {m} cristales', blocked: '¡Bloqueado!' },
    fr: { title: 'Ziggy et les comètes', help: ['Déplace le vaisseau de Ziggy avec les flèches / WASD ou la souris', 'Évite les comètes qui tombent : chaque choc coûte un cœur', 'Attrape les cristaux bleus pour des points bonus', 'Bulle bleu clair = bouclier, rose = aimant, rouge = cœur', 'Les ! en haut annoncent une pluie de comètes. Combien de temps tiendras-tu ?'], helpTouch: ["Fais glisser ton doigt sur l'écran : le vaisseau le suit", 'Évite les comètes qui tombent : chaque choc coûte un cœur', 'Attrape les cristaux bleus pour des points bonus', 'Bulle bleu clair = bouclier, rose = aimant, rouge = cœur'], gems: 'Cristaux', shield: 'Bouclier !', magnet: 'Aimant !', heart: 'Cœur en plus !', storm: 'Pluie de comètes !', ouch: 'Aïe !', summary: 'Tu as tenu {n} secondes et attrapé {m} cristaux', blocked: 'Bloqué !' },
    pt: { title: 'Ziggy entre cometas', help: ['Mova a nave do Ziggy com as setas / WASD ou o mouse', 'Desvie dos cometas que caem: cada batida tira um coração', 'Pegue cristais azuis para ganhar pontos extras', 'Bolha azul-clara = escudo, rosa = ímã, vermelha = coração', 'Os ! no alto avisam que vem uma chuva de cometas. Quanto você aguenta?'], helpTouch: ['Arraste o dedo pela tela: a nave segue', 'Desvie dos cometas que caem: cada batida tira um coração', 'Pegue cristais azuis para ganhar pontos extras', 'Bolha azul-clara = escudo, rosa = ímã, vermelha = coração'], gems: 'Cristais', shield: 'Escudo!', magnet: 'Ímã!', heart: 'Coração extra!', storm: 'Chuva de cometas!', ouch: 'Ai!', summary: 'Você aguentou {n} segundos e pegou {m} cristais', blocked: 'Bloqueado!' },
    ru: { title: 'Зигги среди комет', help: ['Управляй кораблём Зигги стрелками / WASD или мышью', 'Уворачивайся от падающих комет — каждый удар отнимает сердце', 'Собирай синие кристаллы ради бонусных очков', 'Голубой пузырь — щит, розовый — магнит, красный — сердце', 'Знаки ! сверху — скоро кометный дождь. Сколько продержишься?'], helpTouch: ['Веди пальцем по экрану — корабль летит за ним', 'Уворачивайся от падающих комет — каждый удар отнимает сердце', 'Собирай синие кристаллы ради бонусных очков', 'Голубой пузырь — щит, розовый — магнит, красный — сердце'], gems: 'Кристаллы', shield: 'Щит!', magnet: 'Магнит!', heart: 'Ещё сердце!', storm: 'Кометный дождь!', ouch: 'Ой!', summary: 'Ты продержался {n} с и собрал {m} кристаллов', blocked: 'Отбито!' },
    de: { title: 'Ziggy und die Kometen', help: ['Steuere Ziggys Schiff mit Pfeilen / WASD oder der Maus', 'Weiche den fallenden Kometen aus — jeder Treffer kostet ein Herz', 'Sammle blaue Kristalle für Bonuspunkte', 'Hellblaue Blase = Schild, rosa = Magnet, rot = Herz', '! oben heißt: Ein Kometenschauer kommt. Wie lange hältst du durch?'], helpTouch: ['Zieh den Finger über den Bildschirm — das Schiff folgt ihm', 'Weiche den fallenden Kometen aus — jeder Treffer kostet ein Herz', 'Sammle blaue Kristalle für Bonuspunkte', 'Hellblaue Blase = Schild, rosa = Magnet, rot = Herz'], gems: 'Kristalle', shield: 'Schild!', magnet: 'Magnet!', heart: 'Extra-Herz!', storm: 'Kometenschauer!', ouch: 'Autsch!', summary: 'Du hast {n} Sekunden durchgehalten und {m} Kristalle gesammelt', blocked: 'Abgewehrt!' },
  };

  // ---------- ציור ----------
  function drawSpace(ctx, S, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#070a24'); gr.addColorStop(0.55, '#1a1450'); gr.addColorStop(1, '#3a1a5e');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // ערפילית
    for (const n of S.nebula) {
      const y = ((n.y + S.scroll * 0.08) % (H + 400) + H + 400) % (H + 400) - 200;
      const ng = ctx.createRadialGradient(n.x, y, 10, n.x, y, n.r);
      ng.addColorStop(0, n.c); ng.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ng; ctx.fillRect(n.x - n.r, y - n.r, n.r * 2, n.r * 2);
    }
    // כוכב לכת רחוק
    const py = ((S.planetY + S.scroll * 0.03) % (H + 300) + H + 300) % (H + 300) - 150;
    const pg = ctx.createRadialGradient(S.planetX - 20, py - 20, 6, S.planetX, py, 58);
    pg.addColorStop(0, '#ffe0a8'); pg.addColorStop(0.6, '#ff8a5c'); pg.addColorStop(1, '#6a2a5a');
    ctx.strokeStyle = 'rgba(255,220,180,.45)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(S.planetX, py, 96, 18, -0.25, Math.PI, TAU); ctx.stroke();
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(S.planetX, py, 58, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,180,.7)';
    ctx.beginPath(); ctx.ellipse(S.planetX, py, 96, 18, -0.25, 0, Math.PI); ctx.stroke();
    // כוכבים בשלוש שכבות
    for (const s of S.stars) {
      const y = ((s.y + S.scroll * s.k) % H + H) % H;
      ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(t * 3 + s.tw));
      ctx.fillStyle = s.k > 0.6 ? '#ffffff' : '#bcd3ff';
      if (s.k > 0.9) ctx.fillRect(s.x - 0.5, y - s.s * 3, s.s, s.s * 6);
      else ctx.fillRect(s.x, y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  function drawComet(ctx, c, t) {
    const sp = Math.hypot(c.vx, c.vy) || 1, ux = c.vx / sp, uy = c.vy / sp;
    const len = c.r * (3.2 + sp * 0.35);
    // זנב
    const tx = c.x - ux * len, ty = c.y - uy * len;
    const tg = ctx.createLinearGradient(c.x, c.y, tx, ty);
    tg.addColorStop(0, c.hot ? 'rgba(255,200,90,.85)' : 'rgba(140,220,255,.8)');
    tg.addColorStop(0.5, c.hot ? 'rgba(255,110,60,.35)' : 'rgba(120,140,255,.3)');
    tg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(c.x - uy * c.r * 1.05, c.y + ux * c.r * 1.05);
    ctx.quadraticCurveTo(tx - uy * c.r * 0.2 + Math.sin(t * 20 + c.ph) * 3, ty + ux * c.r * 0.2, tx, ty);
    ctx.quadraticCurveTo(tx + uy * c.r * 0.2, ty - ux * c.r * 0.2 + Math.cos(t * 20 + c.ph) * 3, c.x + uy * c.r * 1.05, c.y - ux * c.r * 1.05);
    ctx.closePath(); ctx.fill();
    // הילה
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = c.hot ? '#ffb15a' : '#9ad8ff';
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 1.35, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    // סלע
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    const rg = ctx.createRadialGradient(-c.r * 0.35, -c.r * 0.35, c.r * 0.1, 0, 0, c.r * 1.1);
    rg.addColorStop(0, c.hot ? '#ffd9a0' : '#c9c3d9'); rg.addColorStop(0.6, c.hot ? '#c8643a' : '#7c7395'); rg.addColorStop(1, c.hot ? '#6a2a1a' : '#3a3550');
    ctx.fillStyle = rg;
    ctx.beginPath();
    for (let i = 0; i < c.shape.length; i++) { const a = i * TAU / c.shape.length, rr = c.r * c.shape[i]; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    for (const k of c.craters) { ctx.beginPath(); ctx.arc(k[0] * c.r, k[1] * c.r, k[2] * c.r, 0, TAU); ctx.fill(); }
    ctx.restore();
  }

  function drawGem(ctx, x, y, s, t, ph) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2 + ph) * 0.25);
    const sc = 1 + Math.sin(t * 5 + ph) * 0.06; ctx.scale(sc * s, sc * s);
    ctx.globalAlpha = 0.3; ctx.fillStyle = '#7fe8ff'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, -3); ctx.lineTo(0, 13); ctx.lineTo(-9, -3); ctx.closePath();
    const gg = ctx.createLinearGradient(-9, -13, 9, 13);
    gg.addColorStop(0, '#e8fdff'); gg.addColorStop(0.45, '#4fd8ff'); gg.addColorStop(1, '#1a6ad8');
    ctx.fillStyle = gg; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-9, -3); ctx.lineTo(9, -3); ctx.moveTo(0, -13); ctx.lineTo(-3, -3); ctx.lineTo(0, 13); ctx.stroke();
    if ((t * 60 + ph * 40) % 90 < 12) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(5, -12); ctx.lineTo(6.5, -9); ctx.lineTo(10, -8); ctx.lineTo(6.5, -7); ctx.lineTo(5, -4); ctx.lineTo(3.5, -7); ctx.lineTo(0, -8); ctx.lineTo(3.5, -9); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }

  function drawPow(ctx, p, t) {
    const info = POW[p.kind];
    ctx.save(); ctx.translate(p.x, p.y + Math.sin(t * 3 + p.ph) * 3);
    const bg = ctx.createRadialGradient(-6, -6, 2, 0, 0, 20);
    bg.addColorStop(0, 'rgba(255,255,255,.9)'); bg.addColorStop(0.35, info.col); bg.addColorStop(1, GK.U.shade(info.col, -0.45));
    ctx.globalAlpha = 0.9; ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 18 + Math.sin(t * 6) * 1.5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    if (p.kind === 'shield') {
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(8, -6); ctx.quadraticCurveTo(8, 6, 0, 11); ctx.quadraticCurveTo(-8, 6, -8, -6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = info.col; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(4, -3); ctx.quadraticCurveTo(4, 3, 0, 6); ctx.closePath(); ctx.fill();
    } else if (p.kind === 'magnet') {
      ctx.beginPath(); ctx.arc(0, -1, 7, Math.PI, 0, false); ctx.moveTo(-7, -1); ctx.lineTo(-7, 8); ctx.moveTo(7, -1); ctx.lineTo(7, 8); ctx.stroke();
      ctx.strokeStyle = '#3a3a5a'; ctx.beginPath(); ctx.moveTo(-7, 5); ctx.lineTo(-7, 9); ctx.moveTo(7, 5); ctx.lineTo(7, 9); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(0, 9); ctx.bezierCurveTo(-13, 0, -7, -11, 0, -4); ctx.bezierCurveTo(7, -11, 13, 0, 0, 9); ctx.fill();
    }
    ctx.restore();
  }

  function drawShip(ctx, x, y, o) {
    const t = o.t;
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.tilt || 0);
    const sc = o.scale || 1; ctx.scale(sc, sc);
    // להבה
    const fl = 12 + Math.sin(t * 40) * 4 + (o.boost || 0) * 8;
    const fg = ctx.createLinearGradient(0, 12, 0, 12 + fl);
    fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.3, '#ffe066'); fg.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = fg;
    for (const dx of [-8, 8]) { ctx.beginPath(); ctx.moveTo(dx - 4, 12); ctx.quadraticCurveTo(dx, 12 + fl * 1.4, dx + 4, 12); ctx.fill(); }
    // כנפיים
    ctx.fillStyle = '#ff5a7a';
    ctx.beginPath(); ctx.moveTo(-12, 2); ctx.lineTo(-24, 14); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, 2); ctx.lineTo(24, 14); ctx.lineTo(10, 12); ctx.closePath(); ctx.fill();
    // גוף
    const bg = ctx.createLinearGradient(-14, 0, 14, 0);
    bg.addColorStop(0, '#8fa0c8'); bg.addColorStop(0.45, '#f4f7ff'); bg.addColorStop(1, '#7a88b0');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.bezierCurveTo(14, -16, 15, 4, 12, 14); ctx.lineTo(-12, 14); ctx.bezierCurveTo(-15, 4, -14, -16, 0, -24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff5a7a'; ctx.beginPath(); ctx.moveTo(0, -24); ctx.bezierCurveTo(6, -21, 9, -17, 10, -14); ctx.lineTo(-10, -14); ctx.bezierCurveTo(-9, -17, -6, -21, 0, -24); ctx.fill();
    ctx.fillStyle = '#ffd166'; GK.U.rr(ctx, -11, 9, 22, 5, 2); ctx.fill();
    // כיפה עם זיגי
    ctx.fillStyle = 'rgba(160,230,255,.5)'; ctx.beginPath(); ctx.arc(0, -3, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7be07b'; ctx.beginPath(); ctx.arc(0, -1, 6.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7be07b'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, -11); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, -11.5, 1.8, 0, TAU); ctx.fill();
    if (o.hurt) { ctx.strokeStyle = '#1a3a1a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(-1, -1); ctx.moveTo(-1, -4); ctx.lineTo(-4, -1); ctx.moveTo(1, -4); ctx.lineTo(4, -1); ctx.moveTo(4, -4); ctx.lineTo(1, -1); ctx.stroke(); }
    else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-2.3, -2, 2.2, 0, TAU); ctx.arc(2.3, -2, 2.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#122'; ctx.beginPath(); ctx.arc(-2.3 + (o.look || 0), -2.3, 1.1, 0, TAU); ctx.arc(2.3 + (o.look || 0), -2.3, 1.1, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#1a3a1a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 1, 2, 0.2, Math.PI - 0.2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-4, -7, 2.5, 1.3, -0.6, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawShieldBubble(ctx, x, y, t, fade) {
    ctx.save();
    ctx.globalAlpha = fade;
    const sg = ctx.createRadialGradient(x, y, 14, x, y, 34);
    sg.addColorStop(0, 'rgba(111,214,255,0)'); sg.addColorStop(0.8, 'rgba(111,214,255,.25)'); sg.addColorStop(1, 'rgba(180,240,255,.7)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x, y, 34 + Math.sin(t * 8) * 1.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(200,245,255,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 34, t * 2, t * 2 + 1.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 34, t * 2 + Math.PI, t * 2 + Math.PI + 1.2); ctx.stroke();
    ctx.restore();
  }

  function drawHearts(ctx, n, max) {
    for (let i = 0; i < max; i++) {
      const x = 22 + i * 26, y = 22;
      ctx.save(); ctx.translate(x, y); ctx.scale(0.85, 0.85);
      ctx.fillStyle = i < n ? '#ff5a7a' : 'rgba(255,255,255,.18)';
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.bezierCurveTo(-14, 0, -8, -12, 0, -4); ctx.bezierCurveTo(8, -12, 14, 0, 0, 10); ctx.fill();
      ctx.restore();
    }
  }

  // ---------- עולם ----------
  function makeComet(S, x, y, vx, vy, r, hot) {
    const n = 9, shape = [];
    for (let i = 0; i < n; i++) shape.push(0.82 + Math.random() * 0.28);
    const craters = [];
    for (let i = 0; i < 3; i++) craters.push([(Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, 0.12 + Math.random() * 0.12]);
    S.comets.push({ x, y, vx, vy, r, hot: !!hot, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 0.06, shape, craters, ph: Math.random() * 10, near: false });
  }

  function newState(g) {
    const D = DIFF[g.diff] || DIFF[0];
    const S = {
      t: 0, scroll: 0, bonus: 0, D, lives: D.lives, maxLives: D.lives + 1, gems: 0, combo: 0,
      ship: { x: W / 2, y: H - 110, vx: 0, vy: 0, inv: 0, shield: 0, magnet: 0, tilt: 0, hurt: 0 },
      comets: [], gemsList: [], pows: [], warns: [], rings: [],
      spawnT: 70, gemT: 50, powT: 600, stormT: 1500, stormLeft: 0,
      ptr: null, over: 0, dead: false,
      stars: [], nebula: [], planetX: 600 + Math.random() * 120, planetY: 120 + Math.random() * 200,
    };
    for (let i = 0; i < 110; i++) { const k = [0.15, 0.4, 1][i % 3]; S.stars.push({ x: Math.random() * W, y: Math.random() * H, k, s: k > 0.9 ? 1.5 : k > 0.3 ? 1.6 : 1, a: 0.35 + Math.random() * 0.6, tw: Math.random() * TAU }); }
    S.nebula.push({ x: 160, y: 150, r: 260, c: 'rgba(120,70,200,.28)' }, { x: 620, y: 520, r: 300, c: 'rgba(40,120,200,.22)' }, { x: 400, y: -100, r: 220, c: 'rgba(220,80,160,.18)' });
    return S;
  }

  function speedK(S) { return 1 + Math.min(2.2, S.t / 3600 * S.D.ramp * 2.2); }   // עד פי 3.2 בערך

  function spawnComet(S) {
    const k = speedK(S), D = S.D;
    const big = Math.random() < 0.18, fast = !big && Math.random() < 0.15 + Math.min(0.2, S.t / 20000);
    const r = big ? 26 + Math.random() * 10 : 12 + Math.random() * 10;
    const sp = D.sp * k * (fast ? 1.6 : big ? 0.75 : 1) * (0.85 + Math.random() * 0.3);
    const x = 30 + Math.random() * (W - 60);
    const ang = (Math.random() - 0.5) * (0.5 + Math.min(0.5, S.t / 6000));
    makeComet(S, x - Math.sin(ang) * 60, -r - 30, Math.sin(ang) * sp, Math.cos(ang) * sp, r, fast);
  }

  function hurt(g) {
    const S = g.s, sh = S.ship;
    if (sh.inv > 0 || S.dead) return;
    S.lives--; S.combo = 0;
    sh.inv = 110; sh.hurt = 30;
    g.sfx('hit'); g.shake(12); g.flash('#ff4060', 0.28);
    g.burst(sh.x, sh.y, { n: 22, color: ['#ffd166', '#ff7a5a', '#ffffff'], speed: 4.5, life: 34 });
    g.float(sh.x, sh.y - 34, g.t('ouch'), { color: '#ff9aa8', size: 24 });
    if (S.lives <= 0) {
      S.dead = true;
      g.sfx('boom'); g.shake(18);
      g.burst(sh.x, sh.y, { n: 50, color: ['#ffd166', '#ff5a7a', '#7be07b', '#ffffff'], speed: 6, life: 50, gravity: 0.03 });
    }
  }

  function collectGem(g, m) {
    const S = g.s;
    S.gems++; S.combo++;
    const pts = 25 + Math.min(5, Math.floor(S.combo / 5)) * 5;
    S.bonus += pts;
    g.sfx('coin', { p: 1 + Math.min(0.5, S.combo * 0.03) });
    g.burst(m.x, m.y, { n: 10, color: ['#7fe8ff', '#ffffff', '#4fa8ff'], speed: 2.6, life: 24, gravity: 0 });
    g.float(m.x, m.y - 18, '+' + pts, { color: '#9ff0ff', size: 20 });
  }

  // ---------- בוט: בוחר כיוון בטוח לפי חיזוי קצר, ונמשך לגבישים ולבועות ----------
  const DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function botPlay(g) {
    const S = g.s, sh = S.ship;
    for (const c of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) g.keys.delete(c);
    if (S.dead) return;
    let best = -1e9, pick = DIRS[0];
    for (const d of DIRS) {
      let sc = 0, x = sh.x, y = sh.y, vx = sh.vx, vy = sh.vy;
      for (let f = 1; f <= 36; f++) {
        vx = Math.max(-MAXV, Math.min(MAXV, vx * FRIC + d[0] * ACC * 1.6)); vy = Math.max(-MAXV, Math.min(MAXV, vy * FRIC + d[1] * ACC * 1.6));
        x = Math.max(28, Math.min(W - 28, x + vx)); y = Math.max(MINY, Math.min(MAXY, y + vy));
        if (f % 4) continue;
        for (const c of S.comets) {
          const cx = c.x + c.vx * f, cy = c.y + c.vy * f;
          const dd = Math.hypot(cx - x, cy - y) - c.r - SHIP_R;
          if (dd < 40) sc -= (40 - dd) * (sh.shield > 0 ? 0.2 : 4) / (1 + f * 0.04);
        }
      }
      for (const m of S.gemsList) { const dd = Math.hypot(m.x - x, m.y - y); if (dd < 220) sc += (220 - dd) * 0.12; }
      for (const p of S.pows) { const dd = Math.hypot(p.x - x, p.y - y); if (dd < 260) sc += (260 - dd) * 0.25; }
      sc -= Math.abs(y - (H - 150)) * 0.05 + Math.abs(x - W / 2) * 0.01;
      if (sc > best) { best = sc; pick = d; }
    }
    if (pick[0] < 0) g.keys.add('ArrowLeft'); else if (pick[0] > 0) g.keys.add('ArrowRight');
    if (pick[1] < 0) g.keys.add('ArrowUp'); else if (pick[1] > 0) g.keys.add('ArrowDown');
  }

  GK.register('comet-dodge', {
    w: W, h: H, bg: '#0d0c2e', accent: '#7fe8ff',
    diffs: true, diffDefault: 1,
    touch: [['ArrowLeft', '◀'], ['ArrowRight', '▶'], null, ['ArrowUp', '▲'], ['ArrowDown', '▼']],
    text: TXT,

    init(g) {
      g.s = newState(g);
      if (g.demo) { for (let i = 0; i < 6; i++) { spawnComet(g.s); const c = g.s.comets[i]; c.y = Math.random() * H * 0.8; } }
    },

    idle(g) {
      const S = g.s;
      S.t++; S.scroll += 1.2;
      for (const c of S.comets) { c.x += c.vx * 0.6; c.y += c.vy * 0.6; c.rot += c.spin; if (c.y > H + 80) { c.y = -60; c.x = Math.random() * W; } }
      S.ship.x = W / 2 + Math.sin(S.t / 70) * 160; S.ship.tilt = Math.cos(S.t / 70) * 0.18;
    },

    step(g) {
      const S = g.s, sh = S.ship, D = S.D;
      S.t++;
      const k = speedK(S);
      S.scroll += 1.5 * k;
      // ----- תנועה: מקשים או הצבעה -----
      const ax = g.axis();
      if (ax.x || ax.y) S.ptr = null;
      if (!S.dead) {
        if (ax.x || ax.y) {
          sh.vx = Math.max(-MAXV, Math.min(MAXV, sh.vx * FRIC + ax.x * ACC * 1.6));
          sh.vy = Math.max(-MAXV, Math.min(MAXV, sh.vy * FRIC + ax.y * ACC * 1.6));
        } else if (S.ptr) {
          const dx = S.ptr.x - sh.x, dy = S.ptr.y - sh.y;
          sh.vx = Math.max(-9, Math.min(9, dx * 0.2)); sh.vy = Math.max(-9, Math.min(9, dy * 0.2));
        } else { sh.vx *= FRIC; sh.vy *= FRIC; }
        sh.x = Math.max(28, Math.min(W - 28, sh.x + sh.vx));
        sh.y = Math.max(MINY, Math.min(MAXY, sh.y + sh.vy));
      }
      sh.tilt += (sh.vx * 0.045 - sh.tilt) * 0.2;
      if (sh.inv > 0) sh.inv--;
      if (sh.hurt > 0) sh.hurt--;
      if (sh.shield > 0) { sh.shield--; if (sh.shield === 90) g.sfx('tick'); }
      if (sh.magnet > 0) sh.magnet--;
      if (!S.dead && S.t % 3 === 0) g.burst(sh.x + (Math.random() - 0.5) * 10, sh.y + 24, { n: 1, color: ['#ffd166', '#ff8a5c'], speed: 1.2, life: 16, dir: Math.PI / 2, spread: 0.5, gravity: 0.02, size: 3 });

      // ----- שביטים -----
      if (!S.dead) {
        if (--S.spawnT <= 0) {
          spawnComet(S);
          S.spawnT = Math.max(D.minEvery, D.every - S.t / 140) * (0.7 + Math.random() * 0.6);
        }
        // מטר שביטים: אזהרה, ואז שורה מהירה
        if (--S.stormT <= 0 && !S.stormLeft) {
          const n = 4 + Math.min(4, Math.floor(S.t / 2400)) + g.diff;
          const gap = Math.floor(Math.random() * (n + 1));
          S.warns = [];
          for (let i = 0; i <= n; i++) if (i !== gap) S.warns.push({ x: 40 + (W - 80) * (i + 0.5) / (n + 1), t: 80 });
          S.stormLeft = 80; S.stormT = 1300 + Math.random() * 600;
          g.msg(g.t('storm'), 1300, '#ffb15a'); g.sfx('error');
        }
        if (S.stormLeft > 0 && --S.stormLeft === 0) {
          for (const w of S.warns) makeComet(S, w.x, -30 - Math.random() * 60, 0, D.sp * k * 1.35, 15 + Math.random() * 5, true);
          S.warns = []; g.sfx('whoosh');
        }
        for (const w of S.warns) w.t--;
      }
      for (const c of S.comets) {
        c.x += c.vx; c.y += c.vy; c.rot += c.spin;
        if (S.dead) continue;
        const d = Math.hypot(c.x - sh.x, c.y - sh.y);
        if (sh.shield > 0 && d < c.r + 34) {
          c.gone = true; S.bonus += 15;
          g.sfx('break'); g.burst(c.x, c.y, { n: 16, color: ['#c9c3d9', '#9ad8ff', '#ffffff'], speed: 3.5, life: 26 });
          g.float(c.x, c.y, g.t('blocked'), { color: '#9ad8ff', size: 18 });
          continue;
        }
        if (d < c.r * 0.82 + SHIP_R) { if (sh.inv <= 0) { c.gone = true; g.burst(c.x, c.y, { n: 14, color: ['#c9c3d9', '#7c7395'], speed: 3, life: 26 }); } hurt(g); }
        else if (!c.near && d < c.r + SHIP_R + 22 && c.y > sh.y) { c.near = true; S.bonus += 5; g.float(sh.x, sh.y - 30, '+5', { color: '#ffd166', size: 16, life: 30 }); g.sfx('whoosh'); }
      }
      compact(S.comets, c => !c.gone && c.y < H + 120 && c.x > -120 && c.x < W + 120);

      // ----- גבישים -----
      if (!S.dead && --S.gemT <= 0) {
        const n = Math.random() < 0.25 ? 3 : 1, x0 = 50 + Math.random() * (W - 100);
        for (let i = 0; i < n; i++) S.gemsList.push({ x: x0 + (i - (n - 1) / 2) * 34, y: -20 - i * 6, vy: 1.3 + k * 0.4, ph: Math.random() * 10 });
        S.gemT = 45 + Math.random() * 50;
      }
      for (const m of S.gemsList) {
        m.y += m.vy;
        if (sh.magnet > 0 && !S.dead) {
          const dx = sh.x - m.x, dy = sh.y - m.y, d = Math.hypot(dx, dy);
          if (d < 260) { m.x += dx / d * 7; m.y += dy / d * 7; }
        }
        if (!S.dead && Math.hypot(m.x - sh.x, m.y - sh.y) < SHIP_R + 16) { m.gone = true; collectGem(g, m); }
      }
      compact(S.gemsList, m => !m.gone && m.y < H + 30);

      // ----- בועות כוח -----
      if (!S.dead && --S.powT <= 0) {
        const r = Math.random();
        const kind = S.lives < S.maxLives - 1 && r < 0.25 ? 'heart' : r < 0.62 ? 'shield' : 'magnet';
        S.pows.push({ kind, x: 60 + Math.random() * (W - 120), y: -30, vy: 1.6, ph: Math.random() * 10 });
        S.powT = 520 + Math.random() * 420;
      }
      for (const p of S.pows) {
        p.y += p.vy;
        if (!S.dead && Math.hypot(p.x - sh.x, p.y - sh.y) < SHIP_R + 20) {
          p.gone = true;
          g.sfx('power'); g.flash(POW[p.kind].col, 0.18);
          g.burst(p.x, p.y, { n: 18, color: [POW[p.kind].col, '#ffffff'], speed: 3, life: 30, gravity: 0 });
          if (p.kind === 'heart') S.lives = Math.min(S.maxLives, S.lives + 1);
          else sh[p.kind] = POW[p.kind].dur;
          g.float(sh.x, sh.y - 40, g.t(p.kind), { color: POW[p.kind].col, size: 24 });
        }
      }
      compact(S.pows, p => !p.gone && p.y < H + 40);

      // ----- ניקוד וסוף -----
      if (!S.dead) g.score = Math.floor(S.t / 6) + S.bonus;
      else if (++S.over === 80) {
        g.end({ score: g.score, text: g.t('summary', { n: Math.floor(S.t / 60), m: S.gems }) });
        return;
      }
      const b = g.getBest();
      g.hud([[g.t('score'), g.score], [g.t('gems'), S.gems, '#7fe8ff'], [g.t('best'), b === null ? '—' : Math.max(b, g.score)]]);
    },

    bot: botPlay,

    onPointer(g, type, p) {
      const S = g.s;
      if (p.kind === 'touch') {
        if (type === 'down') S.ptrOff = { x: S.ship.x - p.x, y: S.ship.y - p.y };   // גרירה יחסית — האצבע לא מסתירה את החללית
        if (type === 'up') { S.ptr = null; return; }
        if (S.ptrOff && (type === 'down' || p.down)) S.ptr = { x: p.x + S.ptrOff.x, y: p.y + S.ptrOff.y };
        return;
      }
      if (type === 'move' || type === 'down') S.ptr = { x: p.x, y: p.y };
    },

    draw(g, ctx) {
      const S = g.s, sh = S.ship, t = S.t / 60;
      drawSpace(ctx, S, t);
      // אזהרות של מטר שביטים
      for (const w of S.warns) {
        const a = 0.5 + 0.5 * Math.sin(w.t * 0.4);
        ctx.globalAlpha = a; ctx.fillStyle = '#ff6a3a';
        ctx.beginPath(); ctx.moveTo(w.x, 8); ctx.lineTo(w.x + 14, 34); ctx.lineTo(w.x - 14, 34); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        g.text(ctx, '!', w.x, 25, { size: 18, color: '#fff' });
        ctx.globalAlpha = 0.12 * a; ctx.fillStyle = '#ff6a3a'; ctx.fillRect(w.x - 16, 36, 32, H); ctx.globalAlpha = 1;
      }
      for (const m of S.gemsList) drawGem(ctx, m.x, m.y, 1, t, m.ph);
      for (const p of S.pows) drawPow(ctx, p, t);
      for (const c of S.comets) drawComet(ctx, c, t);
      if (sh.magnet > 0 && !S.dead) {
        ctx.save(); ctx.strokeStyle = 'rgba(255,111,159,' + (0.25 + 0.15 * Math.sin(t * 8)) + ')'; ctx.lineWidth = 2; ctx.setLineDash([6, 8]); ctx.lineDashOffset = -t * 40;
        ctx.beginPath(); ctx.arc(sh.x, sh.y, 70 + (S.t % 40), 0, TAU); ctx.stroke(); ctx.restore();
      }
      if (!S.dead && !(sh.inv > 0 && Math.floor(sh.inv / 5) % 2)) drawShip(ctx, sh.x, sh.y, { t, tilt: sh.tilt, hurt: sh.hurt > 0, look: sh.vx * 0.15, boost: Math.max(0, -sh.vy / MAXV) });
      if (sh.shield > 0 && !S.dead) drawShieldBubble(ctx, sh.x, sh.y, t, sh.shield < 90 ? (Math.floor(sh.shield / 6) % 2 ? 0.35 : 1) : 1);
      drawHearts(ctx, S.lives, S.maxLives);
      // מדי זמן של כוחות
      let yy = 50;
      for (const kind of ['shield', 'magnet']) {
        if (sh[kind] <= 0) continue;
        ctx.fillStyle = 'rgba(0,0,0,.35)'; GK.U.rr(ctx, 12, yy, 110, 10, 5); ctx.fill();
        ctx.fillStyle = POW[kind].col; GK.U.rr(ctx, 12, yy, 110 * sh[kind] / POW[kind].dur, 10, 5); ctx.fill();
        yy += 16;
      }
    },

    cover(ctx, w, h) {
      ctx.save(); ctx.scale(w / W, h / H);
      const S = newState({ diff: 0 });
      S.planetX = 640; S.planetY = 150;
      drawSpace(ctx, S, 0.3);
      const R = GK.U.seeded(5);
      const put = (x, y, r, hot, a) => { makeComet(S, x, y, Math.sin(a) * 4, Math.cos(a) * 4, r, hot); };
      put(160, 170, 30, false, 0.25); put(560, 90, 18, true, -0.2); put(690, 360, 24, false, -0.3); put(300, 420, 14, true, 0.15); put(470, 260, 12, false, 0.1);
      S.comets.forEach(c => { c.shape = c.shape.map(() => 0.85 + R() * 0.22); });
      for (const c of S.comets) drawComet(ctx, c, 0.5);
      for (const [x, y, ph] of [[340, 300, 0], [380, 280, 1], [420, 300, 2], [610, 220, 3]]) drawGem(ctx, x, y, 1.2, 0.2, ph);
      drawPow(ctx, { kind: 'shield', x: 110, y: 420, ph: 0 }, 0);
      drawPow(ctx, { kind: 'magnet', x: 720, y: 520, ph: 0 }, 0);
      drawShip(ctx, 400, 440, { t: 0.2, tilt: -0.15, scale: 2.1, boost: 0.6 });
      ctx.restore();
    },
  });
})();
