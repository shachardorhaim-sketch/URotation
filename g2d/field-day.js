// ============================================================
//  יום ספורט — משחק 2D של URotation (המנוע: g2d/kit.js)
//  ארבעה מקצועות באצטדיון: קפיצה לרוחק, הטלת כידון, ריצת משוכות וקפיצה לגובה.
//  רצים בלחיצות לסירוגין (← →), ובזמן הנכון לוחצים רווח: לקפוץ, להטיל, לעבור משוכה.
//  אתה מול 3 אתלטים של המחשב, וטבלת מדליות קובעת מי הכי טוב.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const PXM = 30;                         // פיקסלים למטר
  const GROUND = 455;                     // קו הקרקע במקצועות השדה
  const GAIN = 8, DECAY = 0.8, VTOP = 9;          // מהירות: כל צעד מוסיף (פחות ופחות ככל שרצים מהר), ובלי צעדים היא דועכת
  const RISE = 75;                        // מעלות לשנייה שבהן מד הזווית עולה כשמחזיקים
  const EVENTS = ['lj', 'jav', 'hur', 'hj'];
  const LJ = { board: 30, best: 45 }, JAV = { line: 26, best: 38 }, HJ = { mark: 15, start: 0.95, step: 0.06 };
  const OVER = 0.4;                       // כמה אפשר לעבור את הקו לפני שזו פסילה (סלחני לילדים)
  const HURDLES = [10, 18, 26, 34, 42, 50], HFIN = 60, HJUMP = 3.0, HWIN = [0.5, 2.4];
  const COLS = ['#ff5a5f', '#3fa7ff', '#ffc233', '#4cd07d'];
  const SKIN = ['#f1c27d', '#8a5a3b', '#e0ac69', '#c68642'];
  const POINTS = [5, 3, 2, 1];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const angF = d => Math.max(0.3, 1 - (d / 30) ** 2);   // כמה הזווית טובה: 1 בזווית הנכונה, יורד ככל שמתרחקים

  // ================= המחשב =================
  // המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots)
  // כל אתלט של המחשב הוא "בן אדם" ברמה של הקושי: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // הוא לוחץ ← → בקצב של יד אמיתית (H.loop), ולוחץ רווח בזמן הנכון עם רעד של זמן תגובה (spread + זנב איטי)
  function makeH(skill) {
    const HB = window.HumanBot;
    if (HB) return new HB.Human(skill);
    // בלי HumanBot: אדם "ממוצע" פשוט
    const g1 = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
    return { skill, loop: 0.13 - 0.04 * skill, spread: 0.04 - 0.02 * skill, tail: 0.08 - 0.04 * skill, lapse: 0.08 - 0.06 * skill, uniform: Math.random, gauss: g1, exponential: m => -Math.log(1 - Math.random()) * m };
  }
  const jit = H => H.spread * H.gauss() + H.exponential(H.tail) - H.tail;      // רעד של יד, בממוצע 0
  function newMind(skill) { return { H: makeH(skill), nextTap: 0, foot: 0, pressAt: 0, relAt: 0, hold: false }; }
  // מה "האצבעות" של האתלט עושות עכשיו: צעד? לחיצה? שחרור?
  function mindInput(M, a, clk, target, angGoal) {
    const H = M.H, out = { step: 0, press: false, hold: M.hold };
    if (a.phase === 'run' && !a.air) {
      if (clk >= M.nextTap) {
        M.nextTap = clk + H.loop * 1.05 * (0.85 + 0.3 * H.uniform());
        const slip = H.uniform() < H.lapse * 0.5;              // לפעמים לוחצים פעמיים על אותו מקש
        if (!slip) M.foot = 1 - M.foot;
        out.step = M.foot + 1;
      }
      // מתכננים את הלחיצה כשהמטרה בערך שנייה לפנינו, ולוחצים עם רעד של זמן תגובה
      if (target != null && !M.pressAt && a.v > 1 && (target - a.x) / a.v < 0.9) {
        // לפני קו פסילה לוחצים קצת מוקדם, כמו שאדם נזהר. במשוכות מכוונים לאמצע
        const margin = a.ev === 'hur' ? 0 : a.v * (H.spread * 1.5 + H.tail * 0.5 + 0.02);
        M.pressAt = clk + Math.max(0, (target - margin - a.x) / a.v) + jit(H);
      }
      if (M.pressAt && clk >= M.pressAt) { out.press = true; M.pressAt = 0; if (angGoal != null) { M.hold = true; out.hold = true; } }
    }
    if (a.phase === 'hold') {
      if (!M.relAt) M.relAt = clk + Math.max(0.05, (angGoal - 10) / RISE + jit(H));
      if (clk >= M.relAt) { M.hold = false; out.hold = false; M.relAt = 0; }
    }
    return out;
  }

  // ================= אתלט בריצה =================
  function newRunner(i) { return { i, ev: 'hur', x: 0, v: 0, foot: -1, phase: 'run', air: 0, airLen: 0, ang: 10, t: 0, knocks: 0, fin: 0, res: null, foul: false, anim: 0, hit: 0 }; }
  function doStep(a, foot) {
    if (foot === a.foot) { a.v *= 0.95; a.stumble = 0.15; }    // אותה רגל פעמיים = מעידה קטנה
    else a.v += GAIN * (1 - a.v / VTOP);
    a.foot = foot;
  }
  function runPhys(a, dt) {
    if (!a.air) a.v -= a.v * DECAY * dt;
    a.x += a.v * dt; a.anim += a.v * dt * 1.6;
    if (a.stumble > 0) a.stumble -= dt;
  }

  // ================= ציור =================
  const CROWD = (() => { const r = GK.U.seeded(77), a = []; for (let i = 0; i < 260; i++) a.push([r(), r(), Math.floor(r() * 6)]); return a; })();
  const CC = ['#ff6b6b', '#ffd43b', '#4dabf7', '#69db7c', '#f783ac', '#ffffff'];
  function drawStadium(ctx, cam, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, 200);
    sky.addColorStop(0, '#5ab4ff'); sky.addColorStop(1, '#bfe6ff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 200);
    // יציעים
    const off = -(cam * 0.3) % 800;
    ctx.fillStyle = '#5b6b8c'; ctx.fillRect(0, 120, W, 130);
    for (let k = 0; k < 2; k++) for (const [a, b, c] of CROWD) {
      const x = ((a * 800 + off + k * 800) % 1600) - 400; if (x < -10 || x > W + 10) continue;
      ctx.fillStyle = CC[c]; ctx.beginPath(); ctx.arc(x, 132 + b * 105 + Math.sin(t * 6 + a * 40) * 1.5, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#3d4a66'; for (let y = 140; y < 250; y += 22) ctx.fillRect(0, y, W, 3);
    ctx.fillStyle = '#e9ecef'; ctx.fillRect(0, 246, W, 10);
    ctx.fillStyle = '#ff922b'; for (let x = -((cam * 0.6) % 120); x < W; x += 120) { ctx.fillRect(x, 248, 60, 6); }
    // דשא ומסלול
    ctx.fillStyle = '#5cbf60'; ctx.fillRect(0, 256, W, H - 256);
    ctx.fillStyle = '#4fae53'; for (let x = -(cam % 80); x < W; x += 80) ctx.fillRect(x, 256, 40, H - 256);
  }
  function drawTrack(ctx, cam, y0, y1, lanes) {
    ctx.fillStyle = '#d9643a'; ctx.fillRect(0, y0, W, y1 - y0);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2;
    for (let i = 0; i <= lanes; i++) { const y = y0 + (y1 - y0) * i / lanes; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (let m = Math.floor(cam / PXM / 5) * 5; m * PXM - cam < W; m += 5) {
      const x = m * PXM - cam; if (m < 0) continue;
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(x - 1, y1 - 8, 2, 8);
    }
  }
  function drawAthlete(ctx, x, y, s, col, a, you) {
    const skin = SKIN[a.i || 0], limb = SKIN[a.i || 0];
    const ph = a.anim || 0, run = a.phase === 'run' && !a.air && a.v > 0.5;
    const lift = a.air ? -Math.sin(Math.PI * clamp(a.airT || 0, 0, 1)) * (a.airH || 30) : 0;
    ctx.save(); ctx.translate(x, y + lift); ctx.scale(s, s);
    if (a.stumble > 0) ctx.rotate(0.25);
    if (a.flop) ctx.rotate(-a.flop);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, -lift / s + 2, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = limb; ctx.lineWidth = 6; ctx.lineCap = 'round';
    const L1 = run ? Math.sin(ph) * 0.8 : a.air ? 0.9 : 0.15, L2 = run ? -Math.sin(ph) * 0.8 : a.air ? -0.4 : -0.15;
    for (const q of [L1, L2]) { ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(Math.sin(q) * 14, -14); ctx.lineTo(Math.sin(q) * 10 - 4, 0); ctx.stroke(); }
    ctx.fillStyle = col; GK.U.rr(ctx, -9, -52, 18, 28, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(a.i + 1), 0, -34);
    ctx.strokeStyle = limb; ctx.lineWidth = 5;
    const A1 = run ? -Math.sin(ph) * 0.9 : a.air ? -2.4 : 0.3;
    ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(Math.sin(A1) * 14, -48 + Math.cos(A1) * 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(-Math.sin(A1) * 14, -48 + Math.cos(A1) * 14); ctx.stroke();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(2, -62, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.fillRect(-8, -70, 18, 5);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(7, -63, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(8, -63, 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (you) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x - 8, y - 86 * s + lift); ctx.lineTo(x + 8, y - 86 * s + lift); ctx.lineTo(x, y - 76 * s + lift); ctx.fill(); }
  }
  function drawMedal(ctx, x, y, r, rank) {
    const c = ['#ffd43b', '#ced4da', '#e0915a'][rank];
    ctx.fillStyle = '#4263eb'; ctx.beginPath(); ctx.moveTo(x - r * 0.6, y - r * 2); ctx.lineTo(x, y - r * 0.6); ctx.lineTo(x + r * 0.6, y - r * 2); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r * 0.65, 0, Math.PI * 2); ctx.stroke();
  }
  function drawMeter(g, ctx, a, best) {
    const cx = 680, cy = 300, R = 70;
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R + 10, -Math.PI / 2 - 0.1, 0.1); ctx.fill();
    ctx.fillStyle = 'rgba(80,220,120,.85)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, -(best + 6) * Math.PI / 180, -(best - 6) * Math.PI / 180); ctx.fill();
    const an = -a.ang * Math.PI / 180;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(an) * R, cy + Math.sin(an) * R); ctx.stroke();
    g.text(ctx, Math.round(a.ang) + '°', cx + 20, cy + 22, { size: 18, color: '#ffffff', stroke: '#000', strokeW: 3, weight: 800 });
  }

  // ================= רישום =================
  const T = {
    he: { wind: 'רוח', title: 'יום ספורט', help: ['רוצים בלחיצות לסירוגין ← → (או A / D) — ככל שמהר יותר, כך מהירים יותר', 'קפיצה לרוחק וכידון: לחצו רווח ממש לפני הקו הלבן, החזיקו — הזווית עולה — ושחררו באזור הירוק', 'משוכות: לחצו רווח (או ↑) קצת לפני כל משוכה כדי לקפוץ מעליה', 'קפיצה לגובה: לחצו רווח בדיוק על הסימון הצהוב. כל סיבוב הרף עולה', 'ניקוד: מקום 1 = 5, מקום 2 = 3, מקום 3 = 2, מקום 4 = 1. מי שצובר הכי הרבה מנצח'], helpTouch: ['👟 שמאל ו-👟 ימין לסירוגין כדי לרוץ', '⤒ — לקפוץ / להטיל. מחזיקים ומשחררים באזור הירוק', 'במשוכות לוחצים ⤒ קצת לפני כל משוכה', 'מקום 1 = 5 נקודות. מי שצובר הכי הרבה מנצח'], ev_lj: 'קפיצה לרוחק', ev_jav: 'הטלת כידון', ev_hur: 'ריצת משוכות 60 מ׳', ev_hj: 'קפיצה לגובה', you: 'אתה', cpu1: 'טל', cpu2: 'נועה', cpu3: 'עידו', foul: 'פסילה!', tryN: 'ניסיון {n}', bar: 'רף {h} מ׳', cleared: 'עבר!', miss: 'הפיל את הרף', knock: 'משוכה!', results: 'תוצאות', medals: 'טבלת מדליות', pts: 'נק׳', tapGo: 'לחצו רווח או געו כדי להמשיך', ready: 'היכון…', go: 'רוץ!', yourTurn: 'התור שלך!', turnOf: 'התור של {n}', run: 'רוצו! ← →', press: 'רווח!', hold: 'שחרר בירוק!', ff: 'רווח = הרצה מהירה', champ: 'אלוף יום הספורט!', place: 'סיימת במקום {n}', out: 'בחוץ' },
    en: { wind: 'Wind', title: 'Sunny Sports Day', help: ['Run by tapping ← → one after the other (or A / D) — the faster you tap, the faster you run', 'Long jump and javelin: press Space just before the white line, hold it — the angle rises — and let go in the green zone', 'Hurdles: press Space (or ↑) a little before each hurdle to jump over it', 'High jump: press Space right on the yellow mark. The bar goes up every round', 'Points: 1st = 5, 2nd = 3, 3rd = 2, 4th = 1. Most points wins the day'], helpTouch: ['Tap 👟 left and 👟 right one after the other to run', '⤒ — jump / throw. Hold it and let go in the green zone', 'In the hurdles, tap ⤒ a little before each hurdle', '1st place = 5 points. Most points wins'], ev_lj: 'Long Jump', ev_jav: 'Javelin', ev_hur: '60 m Hurdles', ev_hj: 'High Jump', you: 'You', cpu1: 'Toby', cpu2: 'Nia', cpu3: 'Leo', foul: 'Foul!', tryN: 'Try {n}', bar: 'Bar {h} m', cleared: 'Over!', miss: 'Knocked the bar', knock: 'Hurdle hit!', results: 'Results', medals: 'Medal table', pts: 'pts', tapGo: 'Press Space or tap to continue', ready: 'Ready…', go: 'Go!', yourTurn: 'Your turn!', turnOf: "{n}'s turn", run: 'Run! ← →', press: 'Space!', hold: 'Let go on green!', ff: 'Space = fast forward', champ: 'Sports Day champion!', place: 'You finished #{n}', out: 'out' },
    ar: { wind: 'الريح', title: 'يوم رياضي مشمس', help: ['اركض بالضغط على ← → بالتناوب (أو A / D) — كلما ضغطت أسرع ركضت أسرع', 'الوثب الطويل والرمح: اضغط المسافة قبل الخط الأبيض مباشرة، واستمر بالضغط — ترتفع الزاوية — ثم اترك في المنطقة الخضراء', 'الحواجز: اضغط المسافة (أو ↑) قبل كل حاجز بقليل لتقفز فوقه', 'الوثب العالي: اضغط المسافة تماماً على العلامة الصفراء. العارضة ترتفع كل جولة', 'النقاط: الأول = 5، الثاني = 3، الثالث = 2، الرابع = 1. صاحب أكثر النقاط يفوز'], helpTouch: ['اضغط 👟 يسار و👟 يمين بالتناوب لتركض', '⤒ — اقفز / ارمِ. استمر واترك في المنطقة الخضراء', 'في الحواجز اضغط ⤒ قبل كل حاجز بقليل', 'المركز الأول = 5 نقاط. صاحب أكثر النقاط يفوز'], ev_lj: 'الوثب الطويل', ev_jav: 'رمي الرمح', ev_hur: 'حواجز 60 م', ev_hj: 'الوثب العالي', you: 'أنت', cpu1: 'طارق', cpu2: 'نور', cpu3: 'ليث', foul: 'خطأ!', tryN: 'المحاولة {n}', bar: 'العارضة {h} م', cleared: 'نجح!', miss: 'أسقط العارضة', knock: 'اصطدام بالحاجز!', results: 'النتائج', medals: 'جدول الميداليات', pts: 'نقطة', tapGo: 'اضغط المسافة أو المس للمتابعة', ready: 'استعد…', go: 'انطلق!', yourTurn: 'دورك!', turnOf: 'دور {n}', run: 'اركض! ← →', press: 'المسافة!', hold: 'اترك على الأخضر!', ff: 'المسافة = تسريع', champ: 'بطل اليوم الرياضي!', place: 'أنهيت في المركز {n}', out: 'خرج' },
    es: { wind: 'Viento', title: 'Día de Deportes', help: ['Corre pulsando ← → uno tras otro (o A / D): cuanto más rápido pulses, más rápido corres', 'Salto de longitud y jabalina: pulsa Espacio justo antes de la línea blanca, mantenlo — el ángulo sube — y suelta en la zona verde', 'Vallas: pulsa Espacio (o ↑) un poco antes de cada valla para saltarla', 'Salto de altura: pulsa Espacio justo en la marca amarilla. El listón sube cada ronda', 'Puntos: 1.º = 5, 2.º = 3, 3.º = 2, 4.º = 1. Gana quien sume más'], helpTouch: ['Toca 👟 izquierda y 👟 derecha alternando para correr', '⤒ — saltar / lanzar. Mantén y suelta en la zona verde', 'En las vallas toca ⤒ un poco antes de cada valla', '1.º puesto = 5 puntos. Gana quien sume más'], ev_lj: 'Salto de longitud', ev_jav: 'Jabalina', ev_hur: '60 m vallas', ev_hj: 'Salto de altura', you: 'Tú', cpu1: 'Toby', cpu2: 'Nia', cpu3: 'Leo', foul: '¡Nulo!', tryN: 'Intento {n}', bar: 'Listón {h} m', cleared: '¡Lo pasó!', miss: 'Tiró el listón', knock: '¡Valla golpeada!', results: 'Resultados', medals: 'Medallero', pts: 'pts', tapGo: 'Pulsa Espacio o toca para seguir', ready: 'Listos…', go: '¡Ya!', yourTurn: '¡Te toca!', turnOf: 'Turno de {n}', run: '¡Corre! ← →', press: '¡Espacio!', hold: '¡Suelta en verde!', ff: 'Espacio = avance rápido', champ: '¡Campeón del Día de Deportes!', place: 'Quedaste en el puesto {n}', out: 'fuera' },
    fr: { wind: 'Vent', title: 'Journée Sportive', help: ['Cours en appuyant sur ← → l\'un après l\'autre (ou A / D) : plus tu tapes vite, plus tu cours vite', 'Saut en longueur et javelot : appuie sur Espace juste avant la ligne blanche, garde-le — l\'angle monte — et lâche dans la zone verte', 'Haies : appuie sur Espace (ou ↑) un peu avant chaque haie pour sauter', 'Saut en hauteur : appuie sur Espace pile sur la marque jaune. La barre monte à chaque tour', 'Points : 1er = 5, 2e = 3, 3e = 2, 4e = 1. Le plus de points gagne'], helpTouch: ['Touche 👟 gauche et 👟 droite en alternance pour courir', '⤒ — sauter / lancer. Garde et lâche dans la zone verte', 'Aux haies, touche ⤒ un peu avant chaque haie', '1re place = 5 points. Le plus de points gagne'], ev_lj: 'Saut en longueur', ev_jav: 'Javelot', ev_hur: '60 m haies', ev_hj: 'Saut en hauteur', you: 'Toi', cpu1: 'Toby', cpu2: 'Nia', cpu3: 'Léo', foul: 'Mordu !', tryN: 'Essai {n}', bar: 'Barre {h} m', cleared: 'Passé !', miss: 'Barre tombée', knock: 'Haie touchée !', results: 'Résultats', medals: 'Tableau des médailles', pts: 'pts', tapGo: 'Appuie sur Espace ou touche pour continuer', ready: 'Prêts…', go: 'Partez !', yourTurn: 'À toi !', turnOf: 'Au tour de {n}', run: 'Cours ! ← →', press: 'Espace !', hold: 'Lâche dans le vert !', ff: 'Espace = avance rapide', champ: 'Champion de la journée !', place: 'Tu finis {n}e', out: 'éliminé' },
    pt: { wind: 'Vento', title: 'Dia de Esportes', help: ['Corra apertando ← → alternadamente (ou A / D): quanto mais rápido, mais você corre', 'Salto em distância e dardo: aperte Espaço logo antes da linha branca, segure — o ângulo sobe — e solte na área verde', 'Barreiras: aperte Espaço (ou ↑) um pouco antes de cada barreira para pular', 'Salto em altura: aperte Espaço bem na marca amarela. O sarrafo sobe a cada rodada', 'Pontos: 1.º = 5, 2.º = 3, 3.º = 2, 4.º = 1. Quem somar mais vence'], helpTouch: ['Toque 👟 esquerda e 👟 direita alternando para correr', '⤒ — pular / lançar. Segure e solte na área verde', 'Nas barreiras toque ⤒ um pouco antes de cada uma', '1.º lugar = 5 pontos. Quem somar mais vence'], ev_lj: 'Salto em distância', ev_jav: 'Lançamento de dardo', ev_hur: '60 m com barreiras', ev_hj: 'Salto em altura', you: 'Você', cpu1: 'Toby', cpu2: 'Nia', cpu3: 'Léo', foul: 'Queimou!', tryN: 'Tentativa {n}', bar: 'Sarrafo {h} m', cleared: 'Passou!', miss: 'Derrubou o sarrafo', knock: 'Bateu na barreira!', results: 'Resultados', medals: 'Quadro de medalhas', pts: 'pts', tapGo: 'Aperte Espaço ou toque para continuar', ready: 'Preparar…', go: 'Já!', yourTurn: 'Sua vez!', turnOf: 'Vez de {n}', run: 'Corra! ← →', press: 'Espaço!', hold: 'Solte no verde!', ff: 'Espaço = acelerar', champ: 'Campeão do Dia de Esportes!', place: 'Você terminou em {n}º', out: 'fora' },
    ru: { wind: 'Ветер', title: 'Солнечный день спорта', help: ['Беги, нажимая ← → по очереди (или A / D): чем чаще жмёшь, тем быстрее бежишь', 'Прыжок в длину и копьё: нажми Пробел прямо перед белой линией, держи — угол растёт — и отпусти в зелёной зоне', 'Барьеры: нажми Пробел (или ↑) чуть раньше каждого барьера', 'Прыжок в высоту: нажми Пробел точно на жёлтой отметке. Планка поднимается каждый раунд', 'Очки: 1-е = 5, 2-е = 3, 3-е = 2, 4-е = 1. Побеждает тот, у кого больше'], helpTouch: ['Нажимай 👟 левую и 👟 правую по очереди, чтобы бежать', '⤒ — прыжок / бросок. Держи и отпусти в зелёной зоне', 'На барьерах жми ⤒ чуть раньше каждого', '1-е место = 5 очков. Побеждает тот, у кого больше'], ev_lj: 'Прыжок в длину', ev_jav: 'Метание копья', ev_hur: '60 м с барьерами', ev_hj: 'Прыжок в высоту', you: 'Ты', cpu1: 'Тоби', cpu2: 'Ния', cpu3: 'Лео', foul: 'Заступ!', tryN: 'Попытка {n}', bar: 'Планка {h} м', cleared: 'Взял!', miss: 'Сбил планку', knock: 'Задел барьер!', results: 'Результаты', medals: 'Медальный зачёт', pts: 'оч.', tapGo: 'Нажми Пробел или коснись, чтобы продолжить', ready: 'Внимание…', go: 'Марш!', yourTurn: 'Твоя очередь!', turnOf: 'Очередь: {n}', run: 'Беги! ← →', press: 'Пробел!', hold: 'Отпусти на зелёном!', ff: 'Пробел = быстрее', champ: 'Чемпион дня спорта!', place: 'Ты на {n}-м месте', out: 'выбыл' },
    de: { wind: 'Wind', title: 'Sonniger Sporttag', help: ['Lauf, indem du ← → abwechselnd drückst (oder A / D) — je schneller du tippst, desto schneller läufst du', 'Weitsprung und Speerwurf: Drück die Leertaste kurz vor der weißen Linie, halte sie — der Winkel steigt — und lass im grünen Bereich los', 'Hürden: Drück die Leertaste (oder ↑) kurz vor jeder Hürde, um zu springen', 'Hochsprung: Drück die Leertaste genau auf der gelben Markierung. Die Latte steigt jede Runde', 'Punkte: 1. = 5, 2. = 3, 3. = 2, 4. = 1. Die meisten Punkte gewinnen'], helpTouch: ['Tippe 👟 links und 👟 rechts abwechselnd, um zu laufen', '⤒ — springen / werfen. Halten und im grünen Bereich loslassen', 'Bei den Hürden tippe ⤒ kurz vor jeder Hürde', 'Platz 1 = 5 Punkte. Die meisten Punkte gewinnen'], ev_lj: 'Weitsprung', ev_jav: 'Speerwurf', ev_hur: '60 m Hürden', ev_hj: 'Hochsprung', you: 'Du', cpu1: 'Toby', cpu2: 'Nia', cpu3: 'Leo', foul: 'Übertreten!', tryN: 'Versuch {n}', bar: 'Latte {h} m', cleared: 'Drüber!', miss: 'Latte gerissen', knock: 'Hürde getroffen!', results: 'Ergebnisse', medals: 'Medaillenspiegel', pts: 'Pkt.', tapGo: 'Leertaste oder Tippen zum Weitermachen', ready: 'Achtung…', go: 'Los!', yourTurn: 'Du bist dran!', turnOf: '{n} ist dran', run: 'Lauf! ← →', press: 'Leertaste!', hold: 'Im Grünen loslassen!', ff: 'Leertaste = schneller', champ: 'Sporttag-Champion!', place: 'Du bist {n}.', out: 'raus' },
  };

  function name(g, i) { return g.t(i === 0 ? 'you' : 'cpu' + i); }
  function fmtRes(ev, r) {
    if (r == null) return '—';
    return ev === 'hur' ? r.toFixed(2) + 's' : r.toFixed(2) + ' m';
  }
  // ---------- שלבי המשחק ----------
  function startEvent(g) {
    const S = g.s, ev = EVENTS[S.ev];
    S.stage = 'intro'; S.stT = 0; S.res = [null, null, null, null];
    S.order = []; S.att = null; S.ri = 0; S.out = [false, false, false, false]; S.cleared = [0, 0, 0, 0]; S.bar = HJ.start; S.tries = [0, 0, 0, 0]; S.miss = [0, 0, 0, 0];
    if (ev === 'lj' || ev === 'jav') for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) S.order.push(i);
    if (ev === 'hur') S.race = [0, 1, 2, 3].map(newRunner);
    S.minds.forEach(m => { m.nextTap = 0; m.pressAt = 0; m.relAt = 0; m.hold = false; });
  }
  function nextAttempt(g) {
    const S = g.s, ev = EVENTS[S.ev];
    if (ev === 'hj') {
      // קפיצה לגובה: כל מי שלא בחוץ קופץ בגובה הנוכחי, עד 2 ניסיונות
      while (true) {
        while (S.ri < 4 && (S.out[S.ri] || S.cleared[S.ri] >= S.bar - 1e-6)) S.ri++;
        if (S.ri < 4) break;
        if (S.out.filter(o => !o).length === 0 || S.bar > 2.3) return finishEvent(g);
        S.bar = Math.round((S.bar + HJ.step) * 100) / 100; S.ri = 0; S.tries = [0, 0, 0, 0];   // הרף עולה; מי שנשאר ממשיך
      }
      S.att = Object.assign(newRunner(S.ri), { ev });
    } else {
      if (!S.order.length) return finishEvent(g);
      const i = S.order.shift();
      S.att = Object.assign(newRunner(i), { ev });
    }
    const m = S.minds[S.att.i]; m.nextTap = S.clk + 0.4; m.pressAt = 0; m.relAt = 0; m.hold = false;
    S.att.wait = 0.6;
    S.att.wind = S.att.ev === 'hj' ? 0 : Math.round((Math.random() * 6 - 3) * 10) / 10;   // רוח גב (+) או רוח פנים (-) במטר לשנייה
    if (S.att.i === 0) g.msg(g.t('yourTurn'), 900, '#ffffff');
  }
  function finishEvent(g) {
    const S = g.s, ev = EVENTS[S.ev];
    if (ev === 'hj') S.res = S.cleared.map(c => (c > 0 ? c : null));
    const idx = [0, 1, 2, 3].sort((a, b) => {
      const ra = S.res[a], rb = S.res[b];
      if (ra == null && rb == null) return 0; if (ra == null) return 1; if (rb == null) return -1;
      return (ev === 'hur' ? ra - rb : rb - ra) || (ev === 'hj' ? S.miss[a] - S.miss[b] : 0);   // בגובה: שוויון — מי שנכשל פחות
    });
    S.rank = idx;
    idx.forEach((a, place) => { S.pts[a] += POINTS[place]; if (place < 3 && S.res[a] != null) S.med[a][place]++; });
    S.log.push(S.res.slice());
    S.stage = 'res'; S.stT = 0; S.att = null;
    if (idx[0] === 0) { g.sfx('win'); g.burst(400, 200, { n: 40, color: ['#ffd43b', '#ffffff', '#ff6b6b'], speed: 5 }); } else g.sfx('coin');
  }
  function standings(S) { return [0, 1, 2, 3].sort((a, b) => S.pts[b] - S.pts[a] || S.med[b][0] - S.med[a][0] || S.med[b][1] - S.med[a][1] || a - b); }

  // ---------- ניסיון בשדה ----------
  function fieldStep(g, a, inp, dt) {
    const S = g.s, ev = a.ev;
    if (a.wait > 0) { a.wait -= dt; return; }
    const lim = ev === 'lj' ? LJ.board : ev === 'jav' ? JAV.line : HJ.mark;
    if (a.phase === 'run') {
      if (inp.step) { doStep(a, inp.step - 1); if (a.i === 0) g.tone(300 + a.v * 25, 0.03, 'square', 0.04); }
      runPhys(a, dt);
      if (inp.press) {
        if (ev === 'hj') {
          const err = a.x - lim;
          if (err > 0.6) { a.foul = true; a.res = null; }
          else a.res = 0.5 + 0.11 * a.v - 0.3 * Math.abs(err);
          a.phase = 'fly'; a.t = 0; a.air = 1; a.airH = 30 + (a.res || 0.3) * 70; a.ok = !a.foul && a.res >= S.bar;
          g.sfx('jump');
        } else {
          a.pressX = a.x; a.phase = 'hold'; a.ang = 10;
          if (a.x > lim + OVER) a.foul = true;
        }
      } else if (a.x > lim + (ev === 'hj' ? 1.2 : 1.0)) { a.foul = true; a.phase = 'fly'; a.t = 0; a.res = null; a.ok = false; a.air = 0; }
    } else if (a.phase === 'hold') {
      a.ang = Math.min(85, a.ang + RISE * dt);
      if (!inp.hold || a.ang >= 85) {
        a.phase = 'fly'; a.t = 0;
        const behind = Math.max(0, lim - a.pressX) * 0.5;   // מה שהפסדת לפני הקו (חצי — סלחני לילדים)
        if (ev === 'lj') { a.res = a.foul ? null : Math.max(0.5, 0.75 * (a.v + a.wind * 0.35) ** 2 / 9.81 * angF(a.ang - LJ.best) + 0.4 - behind); a.air = 1; a.airH = 20 + a.ang * 0.9; g.sfx('jump'); }
        else { const vr = 10 + 2 * a.v + a.wind * 1.3; a.res = a.foul ? null : Math.max(3, vr * vr / 9.81 * 0.62 * angF(a.ang - JAV.best) - behind); a.jx = a.x; g.sfx('whoosh'); }
      }
    } else if (a.phase === 'fly') {
      a.t += dt;
      const dur = ev === 'jav' ? 1.8 : 1.0;
      if (ev === 'lj' && a.res) { a.airT = Math.min(1, a.t / dur); a.x = a.pressX + (a.res + LJ.board - a.pressX) * a.airT; a.anim += dt * 4; }   // נוחת במרחק התוצאה מהקרש
      if (ev === 'hj') { a.airT = Math.min(1, a.t / dur); a.x += 2.5 * dt; a.flop = a.airT * 1.4; }
      if (a.t >= dur && a.phase === 'fly') {
        a.phase = 'done'; a.t = 0; a.air = 0;
        if (ev === 'hj') {
          S.tries[a.i]++;
          if (a.ok) { S.cleared[a.i] = S.bar; g.msg(g.t('cleared'), 900, '#8cff9a'); g.sfx('coin'); }
          else { S.miss[a.i]++; g.msg(a.foul ? g.t('foul') : g.t('miss'), 900, '#ff9a9a'); g.sfx('hit'); if (S.tries[a.i] >= 2) S.out[a.i] = true; }
          if (a.ok || S.out[a.i]) S.ri++;
        } else {
          if (a.foul) { g.msg(g.t('foul'), 900, '#ff9a9a'); g.sfx('hit'); }
          else { g.float(400, 220, a.res.toFixed(2) + ' m', { color: '#ffffff', size: 34 }); if (S.res[a.i] == null || a.res > S.res[a.i]) S.res[a.i] = a.res; g.sfx('coin'); }
        }
      }
    } else if (a.phase === 'done') {
      a.t += dt; if (a.t > 1.1) nextAttempt(g);
    }
  }
  // ---------- משוכות ----------
  function hurStep(g, inputs, dt) {
    const S = g.s;
    if (S.cd > 0) {
      S.cd -= dt;
      if (S.cd <= 0) {
        g.sfx('start'); g.msg(g.t('go'), 600, '#ffffff');
        // יריית הזינוק: כל אתלט של המחשב מגיב בזמן תגובה של בן אדם
        S.minds.forEach(m => { m.nextTap = S.clk + (m.H.reaction ? m.H.reaction() : 0.25); m.pressAt = 0; });
      }
      return;
    }
    S.rt += dt;
    let all = true;
    S.race.forEach((a, i) => {
      if (a.fin) return; all = false;
      const inp = inputs[i];
      if (a.air) {
        a.airT += a.v * dt / HJUMP; if (a.airT >= 1) { a.air = 0; a.airT = 0; }
      } else {
        if (inp.step) doStep(a, inp.step - 1);
        if (inp.press) {
          a.air = 1; a.airT = 0; a.airH = 34; a.from = a.x;
          const h = HURDLES.find(q => q > a.x - 0.1 && !a['h' + q]);
          if (h != null && h - a.x >= HWIN[0] && h - a.x <= HWIN[1]) a['h' + h] = 1;
          if (i === 0) g.sfx('jump');
        }
      }
      runPhys(a, dt);
      for (const h of HURDLES) {
        if (!a['h' + h] && a.x >= h) {
          a['h' + h] = 2; a.knocks++; a.v *= 0.8; a.stumble = 0.3;
          if (i === 0) { g.msg(g.t('knock'), 600, '#ff9a9a'); g.sfx('hit'); g.shake(4); }
        }
      }
      if (a.x >= HFIN) { a.fin = S.rt; S.res[i] = Math.round(S.rt * 100) / 100; if (i === 0) g.sfx('coin'); }
    });
    if (all) { S.hurDone = (S.hurDone || 0) + dt; if (S.hurDone > 1.2) finishEvent(g); }
  }
  // הקלט של השחקן מהמקלדת/מגע
  function playerInput(g, a) {
    const S = g.s, out = { step: 0, press: false, hold: false };
    const L = g.hit('ArrowLeft') || g.hit('KeyA'), R = g.hit('ArrowRight') || g.hit('KeyD');
    if (L) out.step = 1; if (R) out.step = 2;
    if (S.ptap) { out.step = (a.foot === 0 ? 2 : 1); S.ptap = false; }
    out.press = g.hit('Space') || g.hit('ArrowUp') || g.hit('KeyW') || S.pAct;
    out.hold = g.key('Space') || g.key('ArrowUp') || g.key('KeyW') || S.pHold;
    S.pAct = false;
    return out;
  }

  GK.register('field-day', {
    w: W, h: H, bg: '#5ab4ff', accent: '#ffc233',
    modes: ['cpu'], diffs: true,
    touch: [['ArrowLeft', '👟L'], ['ArrowRight', '👟R'], null, ['Space', '⤒']],
    text: T,

    init(g) {
      const lv = g.diff == null ? 1 : g.diff;
      g.s = {
        ev: 0, stage: 'intro', stT: 0, clk: 0, pts: [0, 0, 0, 0], med: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], log: [],
        minds: [0, 1, 2, 3].map(i => newMind(i === 0 ? 0.6 : (window.HumanBot ? window.HumanBot.Human.SKILLS[lv] : [0.2, 0.55, 0.9][lv]))),
        cd: 1.6, rt: 0, ptap: false, pAct: false, pHold: false,
      };
      if (g.demo) g.s.ev = 2;
      startEvent(g);
    },

    step(g) {
      const S = g.s, ev = EVENTS[S.ev], dt = 1 / 60;
      const go = g.hit('Space') || g.hit('Enter') || S.pAct;
      if (S.stage === 'intro') {
        S.stT += dt; S.pAct = false;
        if (S.stT > 2.2 || (go && S.stT > 0.4)) {
          S.stage = 'play'; S.cd = 1.6; S.rt = 0; S.hurDone = 0;
          if (ev === 'hur') g.msg(g.t('ready'), 1200, '#ffffff'); else nextAttempt(g);
        }
      } else if (S.stage === 'play') {
        // מהירות ×3 כשמחזיקים רווח בזמן התור של המחשב
        const a = S.att, ff = ev !== 'hur' && a && a.i !== 0 && (g.key('Space') || S.pHold) ? 3 : 1;
        for (let k = 0; k < ff; k++) {
          if (S.stage !== 'play') break;
          S.clk += dt;
          if (ev === 'hur') {
            const inputs = S.race.map((r, i) => (i === 0 ? playerInput(g, r) : mindInput(S.minds[i], r, S.clk, S.cd > 0 ? null : nextHurdle(r), null)));
            if (S.cd > 0) inputs.forEach(q => { q.step = 0; q.press = false; });
            hurStep(g, inputs, dt);
          } else if (S.att) {
            const at = S.att, tgt = at.ev === 'lj' ? LJ.board : at.ev === 'jav' ? JAV.line : HJ.mark;
            const inp = at.i === 0 ? playerInput(g, at) : mindInput(S.minds[at.i], at, S.clk, at.wait > 0 ? null : tgt, at.ev === 'hj' ? null : (at.ev === 'lj' ? LJ.best : JAV.best));
            if (at.wait > 0) { inp.step = 0; inp.press = false; }
            fieldStep(g, at, inp, dt);
          }
        }
      } else if (S.stage === 'res') {
        S.stT += dt; S.pAct = false;
        if (S.stT > 5 || (go && S.stT > 0.6)) {
          S.ev++;
          if (S.ev >= EVENTS.length) {
            S.stage = 'final'; S.stT = 0;
            const st = standings(S), place = st.indexOf(0) + 1;
            g.after(3.2, () => { if (g.s === S) g.end({ result: place === 1 ? 'win' : 'lose', score: S.pts[0], title: place === 1 ? g.t('champ') : g.t('place', { n: place }), text: '🥇' + S.med[0][0] + '  🥈' + S.med[0][1] + '  🥉' + S.med[0][2] + '  · ' + S.pts[0] + ' ' + g.t('pts') }); });
          } else startEvent(g);
        }
      } else if (S.stage === 'final') { S.stT += dt; S.pAct = false; }
      const me = S.att && S.att.i === 0 ? S.att : ev === 'hur' && S.race ? S.race[0] : null;
      g.hud([[g.t('ev_' + ev), S.ev + 1 + '/4'], [g.t('pts'), S.pts[0]], ['⚡', me ? (me.v * 3.6).toFixed(0) + ' km/h' : '—']]);
      S.pAct = false; S.ptap = false;
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'down') {
        if (p.x < W / 2) S.ptap = true; else { S.pAct = true; S.pHold = true; S.pId = p.id; }
      } else if (type === 'up' && p.id === S.pId) S.pHold = false;
    },

    // בוט לבדיקות (GK.bot): "אדם רגיל" (HumanBot ברמה 0.6) במקום השחקן — אותן אצבעות ואותו תזמון כמו המחשב
    bot(g) {
      const S = g.s, ev = EVENTS[S.ev];
      ['ArrowLeft', 'ArrowRight', 'Space'].forEach(c => g.hits.delete(c));
      if (!S.botM) S.botM = newMind(0.6);
      const M = S.botM;
      if (S.stage !== 'play') { g.keys.delete('Space'); if ((S.stage === 'res' || S.stage === 'intro') && S.stT > 1.2) g.hits.add('Space'); return; }
      let a = null, tgt = null, ang = null;
      if (ev === 'hur') { a = S.race[0]; if (S.cd <= 0) tgt = nextHurdle(a); }
      else if (S.att && S.att.i === 0 && !(S.att.wait > 0)) { a = S.att; tgt = a.ev === 'lj' ? LJ.board : a.ev === 'jav' ? JAV.line : HJ.mark; ang = a.ev === 'hj' ? null : a.ev === 'lj' ? LJ.best : JAV.best; }
      if (!a || (ev === 'hur' && S.cd > 0)) { g.keys.delete('Space'); M.nextTap = S.clk + (S.cd > 0 ? S.cd + (M.H.reaction ? M.H.reaction() : 0.25) : 0.2); M.pressAt = 0; return; }
      const inp = mindInput(M, a, S.clk + 1 / 60, tgt, ang);
      if (inp.step) g.hits.add(inp.step === 1 ? 'ArrowLeft' : 'ArrowRight');
      if (inp.press) g.hits.add('Space');
      if (inp.hold) g.keys.add('Space'); else g.keys.delete('Space');
    },

    draw(g, ctx) {
      const S = g.s, ev = EVENTS[S.ev] || 'hj', t = g.time;
      if (S.stage === 'final' || S.ev >= EVENTS.length) { drawStadium(ctx, 0, t); drawTable(g, ctx, S, true); return; }
      let cam = 0;
      if (ev === 'hur') {
        const me = S.race[0]; cam = Math.max(0, me.x * PXM - 240);
        drawStadium(ctx, cam, t);
        drawTrack(ctx, cam, 300, 480, 4);
        // קו הסיום והמשוכות בכל מסלול
        const fx = HFIN * PXM - cam;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(fx - 3, 300, 6, 180);
        for (let lane = 0; lane < 4; lane++) {
          const y = 300 + 45 * lane + 40, s = 0.78 + lane * 0.06;
          for (const h of HURDLES) {
            const x = h * PXM - cam + lane * 3; if (x < -20 || x > W + 20) continue;
            const r = S.race[3 - lane], down = r && r['h' + h] === 2;
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 26 * s); ctx.stroke();
            ctx.fillStyle = down ? '#888' : '#ffffff'; ctx.save(); ctx.translate(x, y - 26 * s); if (down) ctx.rotate(1.2); ctx.fillRect(-2, -4, 6, 8); ctx.fillStyle = down ? '#666' : '#222'; ctx.fillRect(-2, -1, 6, 2); ctx.restore();
          }
        }
        for (let lane = 0; lane < 4; lane++) {
          const i = 3 - lane, r = S.race[i], y = 300 + 45 * lane + 40, s = 0.78 + lane * 0.06;
          drawAthlete(ctx, r.x * PXM - cam + lane * 3, y, s, COLS[i], r, i === 0);
          if (r.fin) g.text(ctx, r.fin.toFixed(2) + 's', Math.min(W - 40, r.x * PXM - cam + 40), y - 30, { size: 15, color: '#ffffff', stroke: '#000', strokeW: 3, weight: 800 });
        }
        if (S.stage === 'play') speedBar(g, ctx, S.race[0]);
        if (S.stage === 'play' && S.cd > 0) g.text(ctx, S.cd > 0.8 ? g.t('ready') : '!', W / 2, 200, { size: 48, color: '#ffffff', stroke: '#1b2a4a', strokeW: 6, weight: 900 });
      } else {
        const a = S.att;
        const focus = a ? (a.ev === 'jav' && a.phase === 'fly' && a.res ? a.jx + a.res * Math.min(1, a.t / 1.8) : a.x) : 0;
        cam = focus * PXM - (ev === 'hj' ? 330 : 280);
        drawStadium(ctx, cam, t);
        drawTrack(ctx, cam, GROUND - 40, GROUND + 12, 1);
        if (ev === 'lj') {
          const bx = LJ.board * PXM - cam;
          ctx.fillStyle = '#f1d38a'; ctx.fillRect(bx + 15, GROUND - 40, 10 * PXM, 52);
          ctx.fillStyle = '#e8c06a'; for (let i = 0; i < 30; i++) ctx.fillRect(bx + 20 + (i * 37) % (10 * PXM - 10), GROUND - 30 + (i * 13) % 36, 4, 2);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(bx - 4, GROUND - 40, 8, 52);
          for (let m = 4; m <= 9; m++) { const x = bx + m * PXM; g.text(ctx, m + 'm', x, GROUND + 30, { size: 12, color: '#ffffff', weight: 700 }); }
        } else if (ev === 'jav') {
          const lx = JAV.line * PXM - cam;
          ctx.fillStyle = '#ffffff'; ctx.fillRect(lx - 3, GROUND - 40, 6, 52);
          for (let m = 10; m <= 70; m += 10) { const x = lx + m * PXM; if (x < -40 || x > W + 40) continue; ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, GROUND + 14, 2, 60); g.text(ctx, m + 'm', x, GROUND + 90, { size: 14, color: '#ffffff', weight: 800 }); }
        } else {
          const mx = HJ.mark * PXM - cam, bx = (HJ.mark + 1.2) * PXM - cam, by = GROUND - S.bar * 70;
          ctx.fillStyle = '#ffd43b'; ctx.fillRect(mx - 5, GROUND - 40, 10, 52);
          ctx.fillStyle = '#4263eb'; GK.U.rr(ctx, bx + 10, GROUND - 46, 130, 46, 10); ctx.fill();
          ctx.fillStyle = '#ced4da'; ctx.fillRect(bx - 4, by - 10, 6, GROUND - by + 10); ctx.fillRect(bx + 76, by - 10, 6, GROUND - by + 10);
          const fell = a && a.phase !== 'run' && !a.ok && a.t > 0.5;
          ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 80, fell ? GROUND - 46 : by); ctx.stroke();
          g.text(ctx, g.t('bar', { h: S.bar.toFixed(2) }), bx + 40, by - 24, { size: 16, color: '#ffffff', stroke: '#1b2a4a', strokeW: 4, weight: 800 });
        }
        if (a) {
          drawAthlete(ctx, a.x * PXM - cam, GROUND, 1.15, COLS[a.i], a, a.i === 0);
          if (a.ev === 'jav') {
            // הכידון ביד או באוויר
            let jx, jy, ja;
            if (a.phase === 'fly' && a.res) { const f = Math.min(1, a.t / 1.8), d = a.res * f; jx = (a.jx + d) * PXM - cam; jy = GROUND - 70 - Math.sin(Math.PI * f) * (60 + a.ang * 2.2) + (f > 0.98 ? 50 : 0); ja = -Math.cos(Math.PI * f) * a.ang * Math.PI / 180; }
            else if (a.phase !== 'done') { jx = a.x * PXM - cam - 2; jy = GROUND - 70; ja = -(a.phase === 'hold' ? a.ang : 12) * Math.PI / 180; }
            if (jx != null) { ctx.save(); ctx.translate(jx, jy); ctx.rotate(ja); ctx.fillStyle = '#ffe066'; ctx.fillRect(-36, -2, 72, 4); ctx.fillStyle = '#495057'; ctx.beginPath(); ctx.moveTo(36, -3); ctx.lineTo(46, 0); ctx.lineTo(36, 3); ctx.fill(); ctx.restore(); }
          }
          if (a.phase === 'hold') drawMeter(g, ctx, a, a.ev === 'lj' ? LJ.best : JAV.best);
          const nm = a.i === 0 ? g.t('yourTurn') : g.t('turnOf', { n: name(g, a.i) });
          g.text(ctx, nm, W / 2, 284, { size: 22, color: '#ffffff', stroke: COLS[a.i], strokeW: 5, weight: 900 });
          if (ev !== 'hj') g.text(ctx, g.t('tryN', { n: 2 - Math.floor(S.order.length / 4) }), W / 2, 312, { size: 15, color: '#ffffff', stroke: '#1b2a4a', strokeW: 3, weight: 700 });
          if (a.phase === 'run') speedBar(g, ctx, a);
          if (ev !== 'hj') windBox(g, ctx, a.wind);
          if (a.i !== 0) g.text(ctx, g.t('ff'), W / 2, 585, { size: 14, color: '#ffffff', stroke: '#1b2a4a', strokeW: 3, weight: 700 });
          else if (a.phase === 'run') g.text(ctx, g.t('run') + '  ·  ' + g.t('press'), W / 2, 585, { size: 16, color: '#ffffff', stroke: '#1b2a4a', strokeW: 3, weight: 800 });
          else if (a.phase === 'hold') g.text(ctx, g.t('hold'), W / 2, 585, { size: 18, color: '#8cff9a', stroke: '#1b2a4a', strokeW: 4, weight: 900 });
        }
        // לוח צד: התוצאות הטובות ביותר עד עכשיו
        ctx.fillStyle = 'rgba(15,25,50,.72)'; GK.U.rr(ctx, 12, 8, 210, 112, 12); ctx.fill();
        for (let i = 0; i < 4; i++) {
          const y = 30 + i * 25, r = ev === 'hj' ? (S.out[i] && !S.cleared[i] ? null : S.cleared[i] || null) : S.res[i];
          ctx.fillStyle = COLS[i]; ctx.beginPath(); ctx.arc(28, y - 5, 7, 0, Math.PI * 2); ctx.fill();
          g.text(ctx, name(g, i), 80, y, { size: 15, color: '#ffffff', weight: 700 });
          g.text(ctx, (ev === 'hj' && S.out[i] ? '✗ ' : '') + fmtRes(ev, r), 172, y, { size: 15, color: '#ffe066', weight: 800 });
        }
      }
      if (S.stage === 'intro') {
        ctx.fillStyle = 'rgba(10,20,45,.75)'; GK.U.rr(ctx, 180, 200, 440, 150, 22); ctx.fill();
        g.text(ctx, (S.ev + 1) + '/4', W / 2, 238, { size: 18, color: '#ffc233', weight: 800 });
        g.text(ctx, g.t('ev_' + ev), W / 2, 285, { size: 40, color: '#ffffff', weight: 900 });
        g.text(ctx, g.t('tapGo'), W / 2, 325, { size: 15, color: '#c9d6ff', weight: 600 });
      }
      if (S.stage === 'res') drawTable(g, ctx, S, false);
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / 800, w / 800); ctx.translate(0, -40);
      drawStadium(ctx, 0, 1);
      drawTrack(ctx, 0, 300, 480, 4);
      const poses = [[520, 0.9], [430, 0.4], [350, 2.1], [600, 1.3]];
      for (let lane = 0; lane < 4; lane++) {
        const y = 300 + 45 * lane + 40, s = 0.85 + lane * 0.08, i = 3 - lane, [x, ph] = poses[i];
        const hx = 470 + lane * 3;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx, y); ctx.lineTo(hx, y - 26 * s); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fillRect(hx - 2, y - 30 * s, 6, 8);
        drawAthlete(ctx, x, y, s, COLS[i], { i, phase: 'run', v: 9, anim: ph, air: i === 0 ? 1 : 0, airT: 0.5, airH: 40 }, false);
      }
      drawMedal(ctx, 700, 130, 30, 0); drawMedal(ctx, 630, 150, 22, 1); drawMedal(ctx, 760, 165, 20, 2);
      ctx.restore();
    },
  });

  // מד מהירות: עוזר להרגיש כמה מהר צריך ללחוץ
  function speedBar(g, ctx, a) {
    const x = 250, y = 528, w = 300, f = clamp(a.v / VTOP, 0, 1);
    ctx.fillStyle = 'rgba(15,25,50,.6)'; GK.U.rr(ctx, x - 6, y - 6, w + 12, 26, 13); ctx.fill();
    const gr = ctx.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#4cd07d'); gr.addColorStop(0.7, '#ffd43b'); gr.addColorStop(1, '#ff6b3d');
    ctx.fillStyle = gr; GK.U.rr(ctx, x, y, Math.max(14, w * f), 14, 7); ctx.fill();
    g.text(ctx, '⚡', x - 22, y + 12, { size: 18, color: '#ffd43b' });
  }
  // רוח: חץ ימינה = רוח גב שעוזרת, שמאלה = רוח פנים
  function windBox(g, ctx, w) {
    ctx.fillStyle = 'rgba(15,25,50,.72)'; GK.U.rr(ctx, 640, 8, 150, 70, 12); ctx.fill();
    g.text(ctx, g.t('wind'), 715, 30, { size: 15, color: '#c9d6ff', weight: 700 });
    const d = w >= 0 ? 1 : -1, L = 12 + Math.abs(w) * 12;
    ctx.strokeStyle = w >= 0 ? '#8cff9a' : '#ff9a9a'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(668 - d * 0 + (d < 0 ? L : 0), 55); ctx.lineTo(668 + (d > 0 ? L : 0), 55); ctx.stroke();
    const tip = d > 0 ? 668 + L : 668;
    ctx.beginPath(); ctx.moveTo(tip + d * 8, 55); ctx.lineTo(tip - d * 2, 48); ctx.lineTo(tip - d * 2, 62); ctx.fill();
    ctx.save(); ctx.direction = 'ltr'; ctx.textAlign = 'left'; ctx.font = 'bold 15px sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText(Math.abs(w).toFixed(1) + ' m/s', 718, 61); ctx.restore();
  }
  function nextHurdle(r) { const h = HURDLES.find(q => !r['h' + q]); return h == null ? null : h - 1.4; }
  function drawTable(g, ctx, S, final) {
    const ev = EVENTS[Math.min(S.ev, 3)];
    ctx.fillStyle = 'rgba(10,20,45,.86)'; GK.U.rr(ctx, 130, 90, 540, 400, 24); ctx.fill();
    g.text(ctx, final ? g.t('medals') : g.t('ev_' + ev) + ' — ' + g.t('results'), W / 2, 135, { size: 28, color: '#ffffff', weight: 900 });
    const order = final ? standings(S) : S.rank;
    order.forEach((i, p) => {
      const y = 190 + p * 62;
      ctx.fillStyle = i === 0 ? 'rgba(255,194,51,.22)' : 'rgba(255,255,255,.07)'; GK.U.rr(ctx, 160, y - 30, 480, 52, 12); ctx.fill();
      g.text(ctx, String(p + 1), 185, y + 2, { size: 24, color: '#ffc233', weight: 900 });
      ctx.fillStyle = COLS[i]; ctx.beginPath(); ctx.arc(225, y - 4, 13, 0, Math.PI * 2); ctx.fill();
      g.text(ctx, name(g, i), 300, y + 2, { size: 21, color: '#ffffff', weight: 800 });
      if (final) {
        for (let m = 0; m < 3; m++) { drawMedal(ctx, 400 + m * 62, y - 2, 11, m); g.text(ctx, '×' + S.med[i][m], 427 + m * 62, y + 3, { size: 16, color: '#ffffff', weight: 800 }); }
      } else {
        g.text(ctx, fmtRes(ev, S.res[i]), 450, y + 2, { size: 20, color: '#ffe066', weight: 800 });
        if (p < 3 && S.res[i] != null) drawMedal(ctx, 530, y - 2, 12, p);
      }
      g.text(ctx, S.pts[i] + ' ' + g.t('pts'), 600, y + 2, { size: 18, color: '#c9d6ff', weight: 800 });
    });
    if (!final) g.text(ctx, g.t('tapGo'), W / 2, 465, { size: 15, color: '#c9d6ff', weight: 600 });
  }
})();
