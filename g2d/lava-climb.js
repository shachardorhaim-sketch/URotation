// ============================================================
//  טופי בורח מהלבה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  טופי, יצור ירקרק עם משקפי מגן, מטפס במערה על מדפי סלע בזמן שהלבה עולה לאט.
//  ריצה וקפיצה (קפיצה גבוהה כשמחזיקים), מטבעות, מדפים מתפוררים, זזים וקפיציים,
//  פתית קרח שמקפיא את הלבה לרגע ומגפי קפיץ. ניקוד לפי הגובה + מטבעות.
// ============================================================
(function () {
  const W = 540, H = 800, TAU = Math.PI * 2;
  const WALL = 22, G = 0.55, JUMP = -13.2, BOUNCE = -18.5, BOOT = -16.5;
  const RUN = 5.2, RACC = 0.9, AIR = 0.6, PR = 16, START_Y = 700;
  const REACH_Y = JUMP * JUMP / (2 * G);   // ~158
  const DIFF = [{ lava: 0.75, gap: 0.85 }, { lava: 1, gap: 1 }, { lava: 1.3, gap: 1.1 }];
  const compact = (arr, keep) => { let j = 0; for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i]; arr.length = j; };

  const TXT = {
    he: { title: 'טופי בורח מהלבה', help: ['חצים / AD — לרוץ, חץ למעלה / W / רווח — לקפוץ', 'החזיקו את הקפיצה כדי לקפוץ גבוה יותר', 'הלבה עולה כל הזמן — טפסו מהר!', 'מדף סדוק מתפורר, פטרייה מקפיצה גבוה', 'פתית קרח מקפיא את הלבה, מגפיים = קפיצות ענק'], helpTouch: ['◀ ▶ — לרוץ, ▲ — לקפוץ (החזיקו לקפיצה גבוהה)', 'או: געו במסך כדי לקפוץ, וטופי רץ לכיוון האצבע', 'הלבה עולה כל הזמן — טפסו מהר!', 'מדף סדוק מתפורר, פטרייה מקפיצה גבוה'], height: 'גובה', unit: 'מ׳', coins: 'מטבעות', freeze: 'הלבה קפאה!', boots: 'מגפי קפיץ!', hot: 'חם חם חם!', summary: 'טיפסתם {n} מטר ואספתם {m} מטבעות', close: 'הלבה קרובה!' },
    en: { title: "Topi's Lava Escape", help: ['Arrows / AD — run, Up / W / Space — jump', 'Hold jump to jump higher', 'The lava keeps rising — climb fast!', 'Cracked ledges crumble, mushrooms bounce you high', 'A snowflake freezes the lava, boots give huge jumps'], helpTouch: ['◀ ▶ — run, ▲ — jump (hold for a higher jump)', 'Or tap the screen to jump, and Topi runs toward your finger', 'The lava keeps rising — climb fast!', 'Cracked ledges crumble, mushrooms bounce you high'], height: 'Height', unit: 'm', coins: 'Coins', freeze: 'Lava frozen!', boots: 'Spring boots!', hot: 'Hot hot hot!', summary: 'You climbed {n} meters and grabbed {m} coins', close: 'Lava is close!' },
    ar: { title: 'توبي يهرب من الحمم', help: ['الأسهم / AD — الركض، السهم للأعلى / W / المسافة — القفز', 'اضغط القفز مطولاً لتقفز أعلى', 'الحمم ترتفع باستمرار — تسلّق بسرعة!', 'الرفوف المشقوقة تتفتّت، والفطر يقذفك عالياً', 'ندفة الثلج تجمّد الحمم، والأحذية تعطيك قفزات ضخمة'], helpTouch: ['◀ ▶ — الركض، ▲ — القفز (اضغط مطولاً لقفزة أعلى)', 'أو المس الشاشة لتقفز، ويركض توبي نحو إصبعك', 'الحمم ترتفع باستمرار — تسلّق بسرعة!', 'الرفوف المشقوقة تتفتّت، والفطر يقذفك عالياً'], height: 'الارتفاع', unit: 'م', coins: 'عملات', freeze: 'تجمّدت الحمم!', boots: 'أحذية نابضة!', hot: 'حار حار حار!', summary: 'تسلّقت {n} متراً وجمعت {m} عملة', close: 'الحمم قريبة!' },
    es: { title: 'Topi huye de la lava', help: ['Flechas / AD — correr, arriba / W / Espacio — saltar', 'Mantén el salto para saltar más alto', 'La lava no deja de subir: ¡trepa rápido!', 'Las repisas agrietadas se rompen, las setas te lanzan alto', 'El copo de nieve congela la lava y las botas dan saltos enormes'], helpTouch: ['◀ ▶ — correr, ▲ — saltar (mantén para saltar más)', 'O toca la pantalla para saltar; Topi corre hacia tu dedo', 'La lava no deja de subir: ¡trepa rápido!', 'Las repisas agrietadas se rompen, las setas te lanzan alto'], height: 'Altura', unit: 'm', coins: 'Monedas', freeze: '¡Lava congelada!', boots: '¡Botas saltarinas!', hot: '¡Quema, quema!', summary: 'Subiste {n} metros y atrapaste {m} monedas', close: '¡La lava está cerca!' },
    fr: { title: 'Topi fuit la lave', help: ['Flèches / AD — courir, haut / W / Espace — sauter', 'Maintiens le saut pour sauter plus haut', 'La lave monte sans arrêt : grimpe vite !', 'Les corniches fissurées s’effritent, les champignons font rebondir', 'Le flocon gèle la lave, les bottes donnent des sauts géants'], helpTouch: ['◀ ▶ — courir, ▲ — sauter (maintiens pour monter plus haut)', "Ou touche l'écran pour sauter : Topi court vers ton doigt", 'La lave monte sans arrêt : grimpe vite !', 'Les corniches fissurées s’effritent, les champignons font rebondir'], height: 'Hauteur', unit: 'm', coins: 'Pièces', freeze: 'Lave gelée !', boots: 'Bottes à ressort !', hot: 'Ça brûle !', summary: 'Tu as grimpé {n} mètres et pris {m} pièces', close: 'La lave approche !' },
    pt: { title: 'Topi foge da lava', help: ['Setas / AD — correr, cima / W / Espaço — pular', 'Segure o pulo para pular mais alto', 'A lava não para de subir: suba rápido!', 'Bordas rachadas desmoronam, cogumelos te jogam alto', 'O floco de neve congela a lava e as botas dão pulos enormes'], helpTouch: ['◀ ▶ — correr, ▲ — pular (segure para pular mais)', 'Ou toque na tela para pular; o Topi corre até o seu dedo', 'A lava não para de subir: suba rápido!', 'Bordas rachadas desmoronam, cogumelos te jogam alto'], height: 'Altura', unit: 'm', coins: 'Moedas', freeze: 'Lava congelada!', boots: 'Botas de mola!', hot: 'Queima, queima!', summary: 'Você subiu {n} metros e pegou {m} moedas', close: 'A lava está perto!' },
    ru: { title: 'Топи убегает от лавы', help: ['Стрелки / AD — бег, вверх / W / Пробел — прыжок', 'Держи прыжок, чтобы прыгнуть выше', 'Лава всё время поднимается — лезь быстрее!', 'Треснувшие уступы рассыпаются, грибы подкидывают высоко', 'Снежинка замораживает лаву, ботинки дают огромные прыжки'], helpTouch: ['◀ ▶ — бег, ▲ — прыжок (держи, чтобы выше)', 'Или коснись экрана для прыжка — Топи бежит к пальцу', 'Лава всё время поднимается — лезь быстрее!', 'Треснувшие уступы рассыпаются, грибы подкидывают высоко'], height: 'Высота', unit: 'м', coins: 'Монеты', freeze: 'Лава застыла!', boots: 'Ботинки-пружины!', hot: 'Горячо-горячо!', summary: 'Ты поднялся на {n} м и собрал {m} монет', close: 'Лава близко!' },
    de: { title: 'Topi flieht vor der Lava', help: ['Pfeile / AD — laufen, hoch / W / Leertaste — springen', 'Halte Springen gedrückt für höhere Sprünge', 'Die Lava steigt immer weiter — kletter schnell!', 'Rissige Felsen bröckeln, Pilze katapultieren dich hoch', 'Die Schneeflocke friert die Lava ein, Stiefel geben Riesensprünge'], helpTouch: ['◀ ▶ — laufen, ▲ — springen (halten für höher)', 'Oder tippe zum Springen — Topi läuft zu deinem Finger', 'Die Lava steigt immer weiter — kletter schnell!', 'Rissige Felsen bröckeln, Pilze katapultieren dich hoch'], height: 'Höhe', unit: 'm', coins: 'Münzen', freeze: 'Lava gefroren!', boots: 'Sprungstiefel!', hot: 'Heiß, heiß, heiß!', summary: 'Du bist {n} Meter geklettert und hast {m} Münzen', close: 'Die Lava ist nah!' },
  };

  // ---------- יצירת מדפים: שרשרת של מדפים שתמיד אפשר להגיע אליהם ----------
  function addPlat(S, o) {
    const p = Object.assign({ w: 90, type: 'normal', vx: 0, min: WALL + 10, max: W - WALL - 10, crumble: 0, fall: 0, vy: 0, squish: 0, gone: false }, o);
    S.plats.push(p); return p;
  }
  function generate(S, upto) {
    const R = Math.random;
    while (S.genY > upto) {
      const h = (START_Y - S.genY) / 10, d = Math.min(1, h / 1500);
      const gap = (72 + R() * 40 + d * 28) * S.D.gap;
      const y = S.genY - Math.min(REACH_Y - 22, gap);
      const w = Math.max(62, 108 - d * 40 - R() * 14);
      let x;
      for (let k = 0; k < 20; k++) { x = WALL + w / 2 + 6 + R() * (W - 2 * WALL - w - 12); const dx = Math.abs(x - S.genX); if (dx < 210 && dx > 40) break; }
      const r = R();
      let type = 'normal';
      if (h > 40 && r < 0.12 + d * 0.22) type = 'move';
      else if (h > 25 && r < 0.3 + d * 0.25) type = 'crumble';
      else if (h > 15 && r < 0.38 + d * 0.25) type = 'bounce';
      const p = addPlat(S, { x, y, w, type });
      if (type === 'move') { const span = 80 + R() * 120; p.vx = (0.8 + R() * 0.9 + d * 0.6) * (R() < 0.5 ? -1 : 1); p.min = Math.max(WALL + w / 2 + 4, x - span); p.max = Math.min(W - WALL - w / 2 - 4, x + span); }
      // מטבעות מעל המדף
      if (R() < 0.55) { const n = 1 + Math.floor(R() * 3); for (let i = 0; i < n; i++) S.coins.push({ x: x + (i - (n - 1) / 2) * 22, y: y - 30 - (n === 3 && i === 1 ? 10 : 0), ph: R() * TAU, plat: type === 'move' ? p : null, ox: (i - (n - 1) / 2) * 22 }); }
      else if (h > 60 && R() < 0.08) S.pows.push({ x, y: y - 34, kind: R() < 0.5 ? 'freeze' : 'boots', ph: R() * TAU, plat: type === 'move' ? p : null });
      // מדף נוסף בצד (לפעמים מתפורר) — דרך אחרת למעלה
      if (R() < 0.45 - d * 0.15) {
        const ex = x > W / 2 ? WALL + 60 + R() * 120 : W - WALL - 60 - R() * 120;
        addPlat(S, { x: ex, y: y + gap * (0.3 + R() * 0.4), w: Math.max(58, w - 10), type: R() < 0.4 + d * 0.3 ? 'crumble' : 'normal' });
      }
      S.genY = y; S.genX = x;
    }
  }

  function newState(g) {
    const S = {
      D: DIFF[g.diff] || DIFF[0], t: 0, camY: 0, maxH: 0, coinsN: 0,
      p: { x: W / 2, y: START_Y - PR, vx: 0, vy: 0, ground: null, coyote: 0, buf: 0, face: 1, sx: 1, sy: 1, boots: 0, run: 0, dead: 0, hold: false },
      plats: [], coins: [], pows: [], bits: [], embers: [],
      lavaY: START_Y + 220, lavaV: 0, freeze: 0,
      genY: START_Y, genX: W / 2, ptr: null, over: 0, warnT: 0,
      rocks: [],
    };
    addPlat(S, { x: W / 2, y: START_Y, w: W - 2 * WALL, type: 'floor' });
    generate(S, -H);
    for (let i = 0; i < 40; i++) S.rocks.push({ x: Math.random() < 0.5 ? Math.random() * WALL : W - Math.random() * WALL, y: Math.random() * 1600, r: 4 + Math.random() * 9 });
    return S;
  }

  // ---------- ציור ----------
  function drawCave(ctx, S, t) {
    const hgt = Math.max(0, START_Y - S.camY - H) / 10;
    const k = Math.min(1, hgt / 800);
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, k < 0.5 ? '#2a1a3a' : '#1a1a40'); gr.addColorStop(1, '#4a1e24');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // סלעים ברקע (פרלקסה)
    ctx.fillStyle = 'rgba(255,255,255,.04)';
    for (let i = 0; i < 14; i++) {
      const y = ((i * 173 - S.camY * 0.4) % (H + 200) + H + 200) % (H + 200) - 100, x = (i * 97) % (W - 80) + 40;
      ctx.beginPath(); ctx.ellipse(x, y, 40 + (i % 4) * 14, 22 + (i % 3) * 8, 0, 0, TAU); ctx.fill();
    }
    // גבישים זוהרים ברקע
    for (let i = 0; i < 6; i++) {
      const y = ((i * 311 - S.camY * 0.55) % (H + 200) + H + 200) % (H + 200) - 100, x = i % 2 ? 60 + i * 12 : W - 60 - i * 12;
      ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 2 + i);
      ctx.fillStyle = i % 3 ? '#7fe8ff' : '#c58aff';
      ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 10); ctx.lineTo(x - 7, y); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawWalls(ctx, S) {
    for (const side of [0, 1]) {
      const x0 = side ? W - WALL : 0;
      const gr = ctx.createLinearGradient(x0, 0, x0 + WALL, 0);
      gr.addColorStop(side ? 1 : 0, '#3a2a2a'); gr.addColorStop(side ? 0 : 1, '#6a4a3e');
      ctx.fillStyle = gr; ctx.fillRect(x0, 0, WALL, H);
    }
    ctx.fillStyle = '#7a5a4a';
    for (const r of S.rocks) {
      const y = ((r.y - S.camY) % 1600 + 1600) % 1600 - 100;
      if (y > H + 20) continue;
      ctx.beginPath(); ctx.arc(r.x, y, r.r, 0, TAU); ctx.fill();
    }
  }
  function drawPlat(ctx, p, t) {
    if (p.gone) return;
    const x = p.x - p.w / 2, y = p.y;
    if (p.type === 'floor') {
      ctx.fillStyle = '#5a4038'; ctx.fillRect(x, y, p.w, 300);
      ctx.fillStyle = '#8a6a50'; ctx.fillRect(x, y, p.w, 10);
      return;
    }
    let sx = 0;
    if (p.type === 'crumble' && p.crumble > 0) sx = (Math.random() - 0.5) * 3;
    ctx.save(); ctx.translate(sx, p.fall);
    const top = p.type === 'bounce' ? '#7be07b' : p.type === 'move' ? '#7fb8ff' : p.type === 'crumble' ? '#b09a86' : '#a88a6c';
    const gr = ctx.createLinearGradient(0, y, 0, y + 22);
    gr.addColorStop(0, top); gr.addColorStop(1, GK.U.shade(top, -0.45));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(x, y + 2); ctx.lineTo(x + p.w, y + 2); ctx.lineTo(x + p.w - 6, y + 16); ctx.lineTo(x + p.w * 0.6, y + 24); ctx.lineTo(x + p.w * 0.35, y + 20); ctx.lineTo(x + 8, y + 17); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; GK.U.rr(ctx, x + 2, y, p.w - 4, 5, 2); ctx.fill();
    if (p.type === 'crumble') {
      ctx.strokeStyle = '#4a3a30'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(x + p.w * 0.3, y + 2); ctx.lineTo(x + p.w * 0.36, y + 10); ctx.lineTo(x + p.w * 0.3, y + 18); ctx.moveTo(x + p.w * 0.66, y + 2); ctx.lineTo(x + p.w * 0.6, y + 12); ctx.stroke();
    }
    if (p.type === 'move') {
      ctx.fillStyle = '#ffffff';
      for (const dx of [-1, 1]) { ctx.beginPath(); const ax = p.x + dx * (p.w / 2 - 10); ctx.moveTo(ax + dx * 5, y + 10); ctx.lineTo(ax - dx * 2, y + 6); ctx.lineTo(ax - dx * 2, y + 14); ctx.fill(); }
    }
    if (p.type === 'bounce') {   // פטרייה
      const sq = p.squish > 0 ? 1 - p.squish / 24 : 1;
      ctx.save(); ctx.translate(p.x, y + 2); ctx.scale(1 + (1 - sq) * 0.4, sq);
      ctx.fillStyle = '#f2e6d0'; ctx.fillRect(-7, -14, 14, 14);
      ctx.fillStyle = '#ff4a6a'; ctx.beginPath(); ctx.ellipse(0, -14, 24, 14, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffffff'; for (const [dx, dy, r] of [[-11, -18, 4], [3, -23, 3.5], [13, -17, 3]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    ctx.restore();
  }
  function drawCoin(ctx, c, t) {
    const sx = Math.abs(Math.cos(t * 3 + c.ph));
    ctx.save(); ctx.translate(c.x, c.y + Math.sin(t * 4 + c.ph) * 2); ctx.scale(Math.max(0.15, sx), 1);
    ctx.fillStyle = '#b8860b'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff3b0'; ctx.fillRect(-1.5, -4.5, 3, 9);
    ctx.restore();
  }
  function drawPow(ctx, p, t) {
    ctx.save(); ctx.translate(p.x, p.y + Math.sin(t * 3 + p.ph) * 3);
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 5); ctx.fillStyle = p.kind === 'freeze' ? '#9af0ff' : '#ffd166'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    if (p.kind === 'freeze') {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(i * Math.PI / 3 + t); ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 12); ctx.moveTo(-4, -8); ctx.lineTo(0, -12); ctx.lineTo(4, -8); ctx.moveTo(-4, 8); ctx.lineTo(0, 12); ctx.lineTo(4, 8); ctx.stroke(); ctx.restore(); }
    } else {
      ctx.fillStyle = '#ff7a3a'; GK.U.rr(ctx, -8, -12, 11, 16, 3); ctx.fill(); GK.U.rr(ctx, -8, 0, 17, 7, 3); ctx.fill();
      ctx.strokeStyle = '#cfd6e6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, 8); for (let i = 1; i <= 4; i++) ctx.lineTo(i % 2 ? 6 : -6, 8 + i * 2.5); ctx.stroke();
    }
    ctx.restore();
  }
  function drawLava(ctx, S, t) {
    const ly = S.lavaY - S.camY;
    if (ly > H + 40) {
      // רק זוהר בתחתית כשהלבה רחוקה
      const a = Math.max(0, 0.5 - (ly - H) / 600);
      if (a > 0) { const gg = ctx.createLinearGradient(0, H - 120, 0, H); gg.addColorStop(0, 'rgba(255,90,30,0)'); gg.addColorStop(1, 'rgba(255,90,30,' + a + ')'); ctx.fillStyle = gg; ctx.fillRect(0, H - 120, W, 120); }
      return;
    }
    const frozen = S.freeze > 0;
    const glow = ctx.createLinearGradient(0, ly - 140, 0, ly);
    glow.addColorStop(0, 'rgba(255,90,30,0)'); glow.addColorStop(1, frozen ? 'rgba(120,220,255,.35)' : 'rgba(255,110,40,.45)');
    ctx.fillStyle = glow; ctx.fillRect(0, ly - 140, W, 140);
    ctx.beginPath(); ctx.moveTo(0, H + 10);
    for (let x = 0; x <= W; x += 12) ctx.lineTo(x, ly + Math.sin(x * 0.04 + t * (frozen ? 0.3 : 3)) * 6 + Math.sin(x * 0.11 - t * 2) * 3);
    ctx.lineTo(W, H + 10); ctx.closePath();
    const lg = ctx.createLinearGradient(0, ly, 0, ly + 200);
    if (frozen) { lg.addColorStop(0, '#d6f6ff'); lg.addColorStop(0.3, '#6ac8f0'); lg.addColorStop(1, '#2a5a9a'); }
    else { lg.addColorStop(0, '#ffe066'); lg.addColorStop(0.15, '#ff8a2a'); lg.addColorStop(0.6, '#e0401a'); lg.addColorStop(1, '#7a1a10'); }
    ctx.fillStyle = lg; ctx.fill();
    // בועות
    if (!frozen) for (let i = 0; i < 7; i++) {
      const ph = (t * 0.7 + i * 0.37) % 1, x = (i * 83 + 30) % W, y = ly + 30 + (1 - ph) * 80;
      ctx.globalAlpha = 0.5 * Math.sin(ph * Math.PI); ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(x, y, 4 + ph * 6, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawTopi(ctx, x, y, o) {
    const t = o.t;
    ctx.save(); ctx.translate(x, y); if (o.spin) ctx.rotate(o.spin); ctx.scale(o.sx || 1, o.sy || 1); ctx.scale(o.face, 1);
    const r = PR;
    const run = o.run || 0, leg = Math.sin(run) * 5;
    // רגליים
    ctx.fillStyle = o.boots ? '#ff7a3a' : '#3f9a46';
    ctx.beginPath(); ctx.ellipse(-6 + leg * 0.6, r - 1, 6, 4.5, 0, 0, TAU); ctx.ellipse(6 - leg * 0.6, r - 1, 6, 4.5, 0, 0, TAU); ctx.fill();
    // צעיף מתנופף
    ctx.fillStyle = '#ff4a6a';
    ctx.beginPath(); ctx.moveTo(-r * 0.6, 4); ctx.quadraticCurveTo(-r - 8, 2 + Math.sin(t * 12) * 4, -r - 14, 8 + Math.sin(t * 12 + 1) * 5); ctx.lineTo(-r - 8, 12); ctx.quadraticCurveTo(-r, 9, -r * 0.5, 9); ctx.closePath(); ctx.fill();
    // גוף
    const gr = ctx.createRadialGradient(-5, -6, 2, 0, 0, r * 1.15);
    gr.addColorStop(0, '#d8ffb0'); gr.addColorStop(0.55, '#8fe06a'); gr.addColorStop(1, '#4fa83a');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.02, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff4a6a'; GK.U.rr(ctx, -r * 0.8, 3, r * 1.6, 6, 3); ctx.fill();
    // משקפי מגן
    ctx.fillStyle = '#5a4a3a'; GK.U.rr(ctx, -r, -10, r * 2, 5, 2); ctx.fill();
    if (o.dead) {
      ctx.strokeStyle = '#2a3a1a'; ctx.lineWidth = 2;
      for (const ex of [0, 9]) { ctx.beginPath(); ctx.moveTo(ex - 4, -9); ctx.lineTo(ex + 4, -3); ctx.moveTo(ex + 4, -9); ctx.lineTo(ex - 4, -3); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(5, 5, 3.5, 0, TAU); ctx.stroke();
    } else {
      for (const ex of [0, 10]) {
        ctx.fillStyle = '#c8f0ff'; ctx.beginPath(); ctx.arc(ex, -7, 6.2, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#1a2a3a'; ctx.beginPath(); ctx.arc(ex + 1.5, -6.5 + (o.vy > 4 ? 1.5 : o.vy < -4 ? -1.5 : 0), 2.6, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 0.5, -8, 1, 0, TAU); ctx.fill();
      }
      ctx.strokeStyle = '#2a5a1a'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      ctx.beginPath(); if (o.vy < -6) ctx.arc(6, 1, 2.5, 0, TAU); else ctx.arc(5, -1, 4, 0.3, Math.PI - 0.3); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------- משחק ----------
  function jump(g, power) {
    const S = g.s, p = S.p;
    p.vy = power; p.ground = null; p.coyote = 0; p.buf = 0;
    p.sy = 1.3; p.sx = 0.78;
    g.sfx('jump', { p: power < JUMP - 1 ? 1.3 : 1 });
  }
  function die(g) {
    const S = g.s, p = S.p;
    if (p.dead) return;
    p.dead = 1; p.vy = -14; p.vx = (Math.random() - 0.5) * 4;
    g.sfx('splash'); g.sfx('lose'); g.shake(10); g.flash('#ff7a2a', 0.3);
    g.burst(p.x, p.y + 10, { n: 26, color: ['#ffe066', '#ff8a2a', '#ffffff'], speed: 5, life: 34, dir: -Math.PI / 2, spread: 1.6 });
    g.float(p.x, p.y - 40, g.t('hot'), { color: '#ffd166', size: 26, life: 80 });
  }

  // ---------- בוט: בוחר מדף מעל שאפשר להגיע אליו, רץ אליו וקופץ ----------
  function botPlay(g) {
    const S = g.s, p = S.p;
    for (const c of ['ArrowLeft', 'ArrowRight', 'ArrowUp']) g.keys.delete(c);
    if (p.dead) return;
    const feet = p.y + PR;
    if (!S.botT || S.botT.gone || S.botT.fall > 0 || S.botT === p.lastLand) { S.botT = null; p.lastLand = null; }
    const reach = p.ground ? REACH_Y - 18 : p.vy < 0 ? p.vy * p.vy / (2 * G) - 18 : 0;
    if (p.ground || !S.botT) {
      let best = null, bs = -1e9;
      for (const q of S.plats) {
        if (q.gone || q.fall > 0 || q.type === 'floor') continue;
        const dy = feet - q.y;
        if (dy < 30 || dy > reach) continue;
        const dx = Math.abs(q.x - p.x) - q.w / 2;
        if (dx > 170) continue;
        const sc = dy - Math.max(0, dx) * 0.5 + (q.type === 'bounce' ? 60 : 0) - (q.type === 'crumble' ? 20 : 0);
        if (sc > bs) { bs = sc; best = q; }
      }
      if (best) S.botT = best;
    }
    const tq = S.botT;
    if (!tq) { if (p.ground && !S.jumpWas) g.keys.add('ArrowUp'); return; }
    const dx = tq.x - p.x, half = tq.w / 2 - 10;
    if (p.ground) {
      const dist = Math.abs(dx) - half;
      // יש מספיק זמן באוויר לרוץ את המרחק — קופצים
      if ((dist < 120 || p.ground.type === 'crumble') && !S.jumpWas) g.keys.add('ArrowUp');
      if (Math.abs(dx) > 6) g.keys.add(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
    } else {
      if (p.vy < 0) g.keys.add('ArrowUp');   // מחזיקים בשביל קפיצה מלאה
      const above = p.y + PR < tq.y;
      if (Math.abs(dx) > 8 && (above || Math.abs(dx) > half + 20)) g.keys.add(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
      if (!above && Math.abs(dx) < half + PR + 6 && p.vy < 0) {   // מתחת למדף — לא לדחוף לתוכו מהצד
        g.keys.delete('ArrowLeft'); g.keys.delete('ArrowRight');
      }
    }
  }

  GK.register('lava-climb', {
    w: W, h: H, bg: '#2a1a3a', accent: '#ff8a2a',
    diffs: true, diffDefault: 1,
    touch: [['ArrowLeft', '◀'], ['ArrowRight', '▶'], null, ['ArrowUp', '▲']],
    text: TXT,

    init(g) {
      g.s = newState(g);
    },

    idle(g) {
      const S = g.s, p = S.p;
      S.t++;
      if (!g.demo) return;
      p.run += 0.25; p.x = W / 2 + Math.sin(S.t / 60) * 120; p.face = Math.cos(S.t / 60) >= 0 ? 1 : -1;
    },

    step(g) {
      const S = g.s, p = S.p, D = S.D;
      S.t++;
      // ----- קלט -----
      let ax = g.axis().x;
      const jumpKey = g.key('ArrowUp') || g.key('KeyW') || g.key('Space');
      if (jumpKey && !S.jumpWas) p.buf = 8;
      S.jumpWas = jumpKey;
      if (!ax && S.ptr) { const d = S.ptr.x - p.x; if (Math.abs(d) > 14) ax = d > 0 ? 1 : -1; }
      p.hold = jumpKey || !!(S.ptr && S.ptr.down);
      if (!p.dead) {
        const acc = p.ground ? RACC : AIR;
        if (ax) { p.vx += ax * acc; p.face = ax; } else p.vx *= p.ground ? 0.72 : 0.94;
        p.vx = Math.max(-RUN, Math.min(RUN, p.vx));
        if (p.buf > 0) p.buf--;
        if (p.ground) p.coyote = 7; else if (p.coyote > 0) p.coyote--;
        if (p.buf > 0 && p.coyote > 0) jump(g, p.boots > 0 ? BOOT : JUMP);
        if (!p.hold && p.vy < -4) p.vy *= 0.7;   // עזבו את הקפיצה — קפיצה קצרה
      }
      if (p.boots > 0) p.boots--;
      // ----- פיזיקה -----
      const feet0 = p.y + PR;
      if (p.ground && p.ground.type === 'move' && !p.dead) p.x += p.ground.vx;
      p.vy = Math.min(p.vy + G, 14);
      p.x += p.vx; p.y += p.vy;
      if (!p.dead) {
        if (p.x < WALL + PR) { p.x = WALL + PR; p.vx = 0; }
        if (p.x > W - WALL - PR) { p.x = W - WALL - PR; p.vx = 0; }
      }
      p.sx += (1 - p.sx) * 0.18; p.sy += (1 - p.sy) * 0.18;
      if (Math.abs(p.vx) > 0.5 && p.ground) p.run += Math.abs(p.vx) * 0.09;
      const feet = p.y + PR;
      p.ground = null;
      if (!p.dead && p.vy >= 0) {
        for (const q of S.plats) {
          if (q.gone || q.fall > 0) continue;
          if (feet0 > q.y + 3 || feet < q.y) continue;
          if (Math.abs(p.x - q.x) > q.w / 2 + PR * 0.5) continue;
          p.y = q.y - PR; p.lastLand = q;
          if (q.type === 'bounce') {
            q.squish = 24; jump(g, p.boots > 0 ? BOUNCE - 2 : BOUNCE); g.sfx('bounce', { p: 1.4 });
            g.burst(q.x, q.y - 10, { n: 10, color: ['#ff4a6a', '#ffffff'], speed: 2.4, life: 20, dir: -Math.PI / 2, spread: 2 });
            break;
          }
          if (p.vy > 3) { p.sy = 0.72; p.sx = 1.25; g.sfx('place', { p: 0.8 }); g.burst(p.x, q.y, { n: 5, color: ['#c8b09a', '#8a6a50'], speed: 1.4, life: 16, dir: -Math.PI / 2, spread: 2.4, gravity: 0.1 }); }
          p.vy = 0; p.ground = q;
          if (q.type === 'crumble' && !q.crumble) { q.crumble = 1; g.sfx('break', { p: 0.6 }); }
          break;
        }
      }
      // ----- מדפים -----
      for (const q of S.plats) {
        if (q.type === 'move') { q.x += q.vx; if (q.x < q.min || q.x > q.max) { q.vx = -q.vx; q.x = Math.max(q.min, Math.min(q.max, q.x)); } }
        if (q.squish > 0) q.squish--;
        if (q.crumble > 0 && !q.fall) { if (++q.crumble > 34) { q.fall = 0.1; q.vy = 0; g.sfx('break', { p: 0.5 }); g.burst(q.x, q.y + 8, { n: 10, color: ['#b09a86', '#6a5040'], speed: 2, life: 26, shape: 'square' }); } }
        if (q.fall > 0) { q.vy += 0.5; q.fall += q.vy; if (q.fall > 900) q.gone = true; }
      }
      // ----- מטבעות וכוחות -----
      for (const c of S.coins) {
        if (c.plat) c.x = c.plat.x + c.ox;
        if (!p.dead && Math.abs(c.x - p.x) < 20 && Math.abs(c.y - p.y) < 24) {
          c.got = true; S.coinsN++;
          g.sfx('coin', { p: 1 + (S.coinsN % 5) * 0.05 });
          g.burst(c.x, c.y, { n: 8, color: ['#ffd54a', '#fff3b0'], speed: 2, life: 20, gravity: 0 });
          g.float(c.x, c.y - 16, '+5', { color: '#ffd54a', size: 18, life: 36 });
        }
      }
      compact(S.coins, c => !c.got && c.y < S.camY + H + 200);
      for (const w of S.pows) {
        if (w.plat) w.x = w.plat.x;
        if (!p.dead && Math.abs(w.x - p.x) < 24 && Math.abs(w.y - p.y) < 28) {
          w.got = true;
          g.sfx('power'); g.flash(w.kind === 'freeze' ? '#9af0ff' : '#ffd166', 0.22);
          if (w.kind === 'freeze') S.freeze = 300; else p.boots = 480;
          g.msg(g.t(w.kind), 1100, w.kind === 'freeze' ? '#9af0ff' : '#ffd166');
        }
      }
      compact(S.pows, w => !w.got && w.y < S.camY + H + 200);
      // ----- לבה -----
      const h = S.maxH / 10;
      if (S.freeze > 0) S.freeze--;
      else if (S.t > 120) {
        let v = (0.42 + Math.min(1.1, h / 900)) * D.lava;
        const behind = S.lavaY - (S.camY + H);   // לבה רחוקה מתחת למסך — מדביקה פער
        if (behind > 120) v += Math.min(3, (behind - 120) * 0.02);
        S.lavaY -= v;
      }
      if (!p.dead && p.y + PR * 0.6 > S.lavaY && S.freeze <= 0) die(g);
      if (!p.dead && p.y + PR > S.lavaY && S.freeze > 0) { p.y = S.lavaY - PR; p.vy = 0; p.ground = { type: 'ice', x: p.x, w: 9999, y: S.lavaY }; }
      if (S.t % 6 === 0 && S.lavaY - S.camY < H + 20) S.embers.push({ x: WALL + Math.random() * (W - 2 * WALL), y: S.lavaY, vy: -1 - Math.random() * 2, t: 0 });
      for (const e of S.embers) { e.t++; e.y += e.vy; e.x += Math.sin(e.t * 0.1) * 0.5; }
      compact(S.embers, e => e.t < 70);
      const gapToLava = S.lavaY - (p.y + PR);
      if (!p.dead && gapToLava < 150 && S.freeze <= 0 && S.t - S.warnT > 240) { S.warnT = S.t; g.msg(g.t('close'), 900, '#ff8a2a'); g.sfx('error'); }
      // ----- מצלמה ויצירה -----
      if (!p.dead) {
        const want = p.y - H * 0.55;
        S.camY += (want - S.camY) * 0.1;
        S.camY = Math.min(S.camY, S.lavaY - H + 140);
        S.maxH = Math.max(S.maxH, START_Y - PR - p.y);
      }
      generate(S, S.camY - H);
      compact(S.plats, q => !q.gone && q.y < S.lavaY + 60);
      g.score = Math.floor(S.maxH / 10) + S.coinsN * 5;
      if (p.dead) { p.dead++; if (p.dead === 80) { g.end({ score: g.score, text: g.t('summary', { n: Math.floor(S.maxH / 10), m: S.coinsN }) }); return; } }
      const b = g.getBest();
      g.hud([[g.t('height'), Math.floor(S.maxH / 10) + ' ' + g.t('unit')], [g.t('coins'), S.coinsN, '#ffd54a'], [g.t('score'), g.score], [g.t('best'), b === null ? '—' : Math.max(b, g.score)]]);
    },

    bot: botPlay,

    onPointer(g, type, pt) {
      const S = g.s;
      if (type === 'down') { S.ptr = { x: pt.x, down: true }; S.p.buf = 8; }
      else if (type === 'move' && S.ptr && pt.down) S.ptr.x = pt.x;
      else if (type === 'up') S.ptr = null;
    },

    draw(g, ctx) {
      const S = g.s, p = S.p, t = S.t / 60;
      drawCave(ctx, S, t);
      ctx.save(); ctx.translate(0, -S.camY);
      for (const q of S.plats) if (q.y - S.camY > -40 && q.y + q.fall - S.camY < H + 40) drawPlat(ctx, q, t);
      for (const c of S.coins) if (c.y - S.camY > -20 && c.y - S.camY < H + 20) drawCoin(ctx, c, t);
      for (const w of S.pows) drawPow(ctx, w, t);
      if (p.boots > 0 && S.t % 4 < 2) { ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(p.x, p.y + PR, 10, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      drawTopi(ctx, p.x, p.y, { t, face: p.face, sx: p.sx, sy: p.sy, vy: p.vy, run: p.run, boots: p.boots > 0, dead: !!p.dead, spin: p.dead ? p.dead * 0.15 : 0 });
      for (const e of S.embers) { ctx.globalAlpha = 1 - e.t / 70; ctx.fillStyle = '#ffb04a'; ctx.fillRect(e.x, e.y, 3, 3); }
      ctx.globalAlpha = 1;
      ctx.restore();
      drawLava(ctx, S, t);
      drawWalls(ctx, S);
      // מד מרחק מהלבה
      const gap = Math.max(0, S.lavaY - (p.y + PR));
      const k = Math.max(0, Math.min(1, 1 - gap / 600));
      ctx.fillStyle = 'rgba(0,0,0,.35)'; GK.U.rr(ctx, W - 16, 60, 8, 200, 4); ctx.fill();
      ctx.fillStyle = S.freeze > 0 ? '#9af0ff' : k > 0.7 ? '#ff4a2a' : '#ff9a3a'; GK.U.rr(ctx, W - 16, 60 + 200 * (1 - k), 8, 200 * k, 4); ctx.fill();
    },

    cover(ctx, w, h) {
      const S = newState({ diff: 0 });
      S.camY = 0; S.lavaY = 470;
      ctx.save();
      const gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#2a1a3a'); gr.addColorStop(1, '#5a1e24');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      ctx.restore();
      ctx.save(); ctx.scale(w / 960, h / 540);
      for (let i = 0; i < 7; i++) { ctx.globalAlpha = 0.3; ctx.fillStyle = i % 2 ? '#7fe8ff' : '#c58aff'; const x = 60 + i * 140, y = 60 + (i * 53) % 160; ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 12); ctx.lineTo(x - 9, y); ctx.closePath(); ctx.fill(); }
      ctx.globalAlpha = 1;
      const plats = [[160, 380, 120, 'normal'], [380, 300, 110, 'crumble'], [610, 230, 110, 'bounce'], [820, 330, 110, 'move'], [470, 140, 100, 'normal'], [180, 190, 100, 'normal']];
      for (const [x, y, ww, type] of plats) drawPlat(ctx, { x, y, w: ww, type, fall: 0, crumble: 0, squish: 0 }, 0);
      for (const [x, y] of [[470, 108], [494, 100], [518, 108], [180, 160], [800, 300]]) drawCoin(ctx, { x, y, ph: -0.6 }, 0.2);
      drawPow(ctx, { x: 840, y: 290, kind: 'freeze', ph: 0 }, 0.1);
      ctx.save(); ctx.translate(470, 220); ctx.scale(2.3, 2.3); drawTopi(ctx, 0, 0, { t: 0.3, face: 1, sx: 0.9, sy: 1.1, vy: -8, run: 1 }); ctx.restore();
      // לבה
      ctx.beginPath(); ctx.moveTo(0, 560);
      for (let x = 0; x <= 960; x += 12) ctx.lineTo(x, 460 + Math.sin(x * 0.03) * 8 + Math.sin(x * 0.09) * 4);
      ctx.lineTo(960, 560); ctx.closePath();
      const lg = ctx.createLinearGradient(0, 460, 0, 560);
      lg.addColorStop(0, '#ffe066'); lg.addColorStop(0.25, '#ff8a2a'); lg.addColorStop(1, '#b0301a');
      ctx.fillStyle = lg; ctx.fill();
      const glow = ctx.createLinearGradient(0, 320, 0, 460);
      glow.addColorStop(0, 'rgba(255,110,40,0)'); glow.addColorStop(1, 'rgba(255,110,40,.4)');
      ctx.fillStyle = glow; ctx.fillRect(0, 320, 960, 140);
      for (let i = 0; i < 9; i++) { ctx.fillStyle = '#ffe066'; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(50 + i * 105, 490 + (i % 3) * 14, 5 + (i % 3) * 3, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      ctx.restore();
    },
  });
})();
