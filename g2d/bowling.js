// ============================================================
//  באולינג פינגווינים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  מסלול קרח, כדור שלג ועשרה פינגווינים במקום פינים. בוחרים מקום, עוצרים את חץ הכיוון ואת מד הסיבוב,
//  והכדור מתגלגל ומתעקל בסוף המסלול. פיזיקה פשוטה של עיגולים (כדור כבד, פינים קלים שמתנגשים זה בזה),
//  וניקוד מלא של 10 מסגרות עם סטרייק וספייר. נגד המחשב או 2 שחקנים.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const HALF = 0.5, GUT = 0.62, HEAD = 16, PIT = 17.45, END = 18.5, OIL = 6;
  const BRAD = 0.105, PRAD = 0.06, PRAD_DOWN = 0.075, SPEED = 7.2, HOOK = 0.55, SUB = 8;
  const MB = 6, MP = 1;
  const Y0 = 545, LANEPX = 330, K = 0.081, HZ = -30;
  const PINS = [];
  for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) PINS.push({ x: (k - r / 2) * 0.29, y: HEAD + r * 0.25 });
  const PLAYER_COL = ['#4fc3f7', '#ff8a65'];

  const TEXT = {
    he: { title: 'באולינג פינגווינים', help: ['שלב 1: זוז ימינה ושמאלה עם החצים ולחץ רווח', 'שלב 2: עצור את חץ הכיוון ברווח', 'שלב 3: עצור את מד הסיבוב — סיבוב מעקל את הכדור בסוף המסלול', 'הפל את כל 10 הפינגווינים! 10 מסגרות, סטרייק וספייר שווים בונוס'], helpTouch: ['שלב 1: גרור ימינה ושמאלה כדי לזוז, ואז גע כדי לאשר', 'שלב 2: גע כדי לעצור את חץ הכיוון', 'שלב 3: גע כדי לעצור את מד הסיבוב — סיבוב מעקל את הכדור', 'הפל את כל 10 הפינגווינים! 10 מסגרות, סטרייק וספייר שווים בונוס'], pos: 'זוז עם ← → ולחץ רווח', posT: 'גרור כדי לזוז, גע כדי לאשר', aim: 'עצור את החץ!', spin: 'עצור את הסיבוב!', strike: 'סטרייק!', spare: 'ספייר!', gutter: 'לתעלה...', pins: '{n} פינגווינים', zero: 'אפס...', frame: 'מסגרת {n}', you: 'אתה', bowl: 'תור: {name}', total: 'סה"כ' },
    en: { title: 'Penguin Bowling', help: ['Step 1: move left and right with the arrows and press Space', 'Step 2: stop the aim arrow with Space', 'Step 3: stop the spin meter — spin curves the ball near the end', 'Knock down all 10 penguins! 10 frames, strikes and spares give bonuses'], helpTouch: ['Step 1: drag left and right to move, then tap to confirm', 'Step 2: tap to stop the aim arrow', 'Step 3: tap to stop the spin meter — spin curves the ball', 'Knock down all 10 penguins! 10 frames, strikes and spares give bonuses'], pos: 'Move with ← → and press Space', posT: 'Drag to move, tap to confirm', aim: 'Stop the arrow!', spin: 'Stop the spin!', strike: 'STRIKE!', spare: 'SPARE!', gutter: 'Gutter ball...', pins: '{n} penguins', zero: 'Zero...', frame: 'Frame {n}', you: 'You', bowl: '{name} to bowl', total: 'Total' },
    ar: { title: 'بولينغ البطاريق', help: ['الخطوة 1: تحرّك يميناً ويساراً بالأسهم واضغط مسافة', 'الخطوة 2: أوقف سهم الاتجاه بالمسافة', 'الخطوة 3: أوقف مقياس الدوران — الدوران يجعل الكرة تنحني في النهاية', 'أسقط البطاريق العشرة! 10 إطارات، والضربة الكاملة والإكمال يعطيان مكافأة'], helpTouch: ['الخطوة 1: اسحب يميناً ويساراً للتحرك ثم المس للتأكيد', 'الخطوة 2: المس لإيقاف سهم الاتجاه', 'الخطوة 3: المس لإيقاف مقياس الدوران — الدوران يحني الكرة', 'أسقط البطاريق العشرة! 10 إطارات مع مكافآت'], pos: 'تحرّك بـ ← → واضغط مسافة', posT: 'اسحب للتحرك والمس للتأكيد', aim: 'أوقف السهم!', spin: 'أوقف الدوران!', strike: 'سترايك!', spare: 'سبير!', gutter: 'إلى القناة...', pins: '{n} بطاريق', zero: 'صفر...', frame: 'الإطار {n}', you: 'أنت', bowl: 'دور {name}', total: 'المجموع' },
    es: { title: 'Bolos Pingüino', help: ['Paso 1: muévete con las flechas y pulsa Espacio', 'Paso 2: para la flecha de dirección con Espacio', 'Paso 3: para el medidor de efecto: el efecto curva la bola al final', '¡Tira los 10 pingüinos! 10 turnos; plenos y semiplenos dan bonus'], helpTouch: ['Paso 1: arrastra a los lados para moverte y toca para confirmar', 'Paso 2: toca para parar la flecha', 'Paso 3: toca para parar el efecto: curva la bola', '¡Tira los 10 pingüinos! 10 turnos con bonus'], pos: 'Muévete con ← → y pulsa Espacio', posT: 'Arrastra para moverte, toca para confirmar', aim: '¡Para la flecha!', spin: '¡Para el efecto!', strike: '¡PLENO!', spare: '¡SEMIPLENO!', gutter: 'Al canal...', pins: '{n} pingüinos', zero: 'Cero...', frame: 'Turno {n}', you: 'Tú', bowl: 'Lanza {name}', total: 'Total' },
    fr: { title: 'Bowling Pingouins', help: ['Étape 1 : déplace-toi avec les flèches et appuie sur Espace', 'Étape 2 : arrête la flèche de direction avec Espace', 'Étape 3 : arrête la jauge d’effet — l’effet fait tourner la boule à la fin', 'Fais tomber les 10 pingouins ! 10 frames, strikes et spares donnent des bonus'], helpTouch: ['Étape 1 : glisse pour te déplacer, touche pour valider', 'Étape 2 : touche pour arrêter la flèche', 'Étape 3 : touche pour arrêter l’effet — il courbe la boule', 'Fais tomber les 10 pingouins ! 10 frames avec bonus'], pos: 'Bouge avec ← → et appuie sur Espace', posT: 'Glisse pour bouger, touche pour valider', aim: 'Arrête la flèche !', spin: 'Arrête l’effet !', strike: 'STRIKE !', spare: 'SPARE !', gutter: 'Dans la gouttière...', pins: '{n} pingouins', zero: 'Zéro...', frame: 'Frame {n}', you: 'Toi', bowl: 'À {name} de lancer', total: 'Total' },
    pt: { title: 'Boliche dos Pinguins', help: ['Passo 1: mova-se com as setas e aperte Espaço', 'Passo 2: pare a seta de direção com Espaço', 'Passo 3: pare o medidor de efeito — o efeito curva a bola no fim', 'Derrube os 10 pinguins! 10 rodadas; strikes e spares dão bônus'], helpTouch: ['Passo 1: arraste para os lados e toque para confirmar', 'Passo 2: toque para parar a seta', 'Passo 3: toque para parar o efeito — ele curva a bola', 'Derrube os 10 pinguins! 10 rodadas com bônus'], pos: 'Mova com ← → e aperte Espaço', posT: 'Arraste para mover, toque para confirmar', aim: 'Pare a seta!', spin: 'Pare o efeito!', strike: 'STRIKE!', spare: 'SPARE!', gutter: 'Na canaleta...', pins: '{n} pinguins', zero: 'Zero...', frame: 'Rodada {n}', you: 'Você', bowl: 'Vez de {name}', total: 'Total' },
    ru: { title: 'Пингвиний боулинг', help: ['Шаг 1: двигайся стрелками и жми пробел', 'Шаг 2: останови стрелку направления пробелом', 'Шаг 3: останови шкалу вращения — вращение закручивает шар в конце', 'Сбей всех 10 пингвинов! 10 фреймов, страйк и спэр дают бонус'], helpTouch: ['Шаг 1: веди пальцем вбок, коснись, чтобы подтвердить', 'Шаг 2: коснись, чтобы остановить стрелку', 'Шаг 3: коснись, чтобы остановить вращение — оно закручивает шар', 'Сбей всех 10 пингвинов! 10 фреймов с бонусами'], pos: 'Двигайся ← → и жми пробел', posT: 'Веди, чтобы двигаться, коснись — готово', aim: 'Останови стрелку!', spin: 'Останови вращение!', strike: 'СТРАЙК!', spare: 'СПЭР!', gutter: 'В желоб...', pins: '{n} пингвинов', zero: 'Ноль...', frame: 'Фрейм {n}', you: 'Ты', bowl: 'Бросает {name}', total: 'Итого' },
    de: { title: 'Pinguin-Bowling', help: ['Schritt 1: mit den Pfeilen nach links und rechts, dann Leertaste', 'Schritt 2: den Richtungspfeil mit Leertaste stoppen', 'Schritt 3: die Drall-Anzeige stoppen — Drall lässt die Kugel am Ende kurven', 'Wirf alle 10 Pinguine um! 10 Frames, Strike und Spare geben Bonus'], helpTouch: ['Schritt 1: zur Seite ziehen, dann tippen zum Bestätigen', 'Schritt 2: tippen, um den Pfeil zu stoppen', 'Schritt 3: tippen, um den Drall zu stoppen — er lässt die Kugel kurven', 'Wirf alle 10 Pinguine um! 10 Frames mit Bonus'], pos: 'Mit ← → bewegen, Leertaste drücken', posT: 'Ziehen zum Bewegen, tippen zum Bestätigen', aim: 'Pfeil stoppen!', spin: 'Drall stoppen!', strike: 'STRIKE!', spare: 'SPARE!', gutter: 'In die Rinne...', pins: '{n} Pinguine', zero: 'Null...', frame: 'Frame {n}', you: 'Du', bowl: '{name} wirft', total: 'Gesamt' },
  };

  // ================= ניקוד =================
  function cumScores(frames) {
    const rolls = [], starts = [];
    frames.forEach(f => { starts.push(rolls.length); rolls.push(...f); });
    const out = [];
    let tot = 0;
    for (let i = 0; i < 10; i++) {
      const f = frames[i];
      if (!f || !f.length) { out.push(null); continue; }
      const s = starts[i];
      let v = null;
      if (i === 9) { if ((f[0] === 10 || f[0] + (f[1] || 0) === 10) ? f.length === 3 : f.length === 2) v = f.reduce((a, b) => a + b, 0); }
      else if (f[0] === 10) { if (rolls.length > s + 2) v = 10 + rolls[s + 1] + rolls[s + 2]; }
      else if (f.length === 2) { if (f[0] + f[1] === 10) { if (rolls.length > s + 2) v = 10 + rolls[s + 2]; } else v = f[0] + f[1]; }
      if (v === null) { out.push(null); for (let j = i + 1; j < 10; j++) out.push(null); break; }
      tot += v; out.push(tot);
    }
    while (out.length < 10) out.push(null);
    return out;
  }
  const totalOf = frames => { const c = cumScores(frames); let t = 0; for (const v of c) if (v != null) t = v; return t; };
  function marks(f, i) {
    const m = n => (n === 0 ? '-' : String(n));
    if (!f) return [];
    if (i < 9) {
      if (f[0] === 10) return ['', 'X'];
      return [f[0] != null ? m(f[0]) : '', f[1] != null ? (f[0] + f[1] === 10 ? '/' : m(f[1])) : ''];
    }
    const out = [];
    if (f.length > 0) out.push(f[0] === 10 ? 'X' : m(f[0]));
    if (f.length > 1) out.push(f[0] === 10 ? (f[1] === 10 ? 'X' : m(f[1])) : (f[0] + f[1] === 10 ? '/' : m(f[1])));
    if (f.length > 2) out.push(f[0] === 10 && f[1] !== 10 ? (f[1] + f[2] === 10 ? '/' : m(f[2])) : (f[2] === 10 ? 'X' : m(f[2])));
    return out;
  }

  // ================= מצב =================
  const isCpu = (g, p) => g.mode === 'cpu' && p === 1;
  const pname = (g, p) => g.mode === 'cpu' ? (p ? g.t('cpu') : g.t('you')) : g.t(p ? 'p2' : 'p1');

  function freshPins() { return PINS.map((p, i) => ({ i, x: p.x, y: p.y, vx: 0, vy: 0, down: false, gone: false, standing: true, ang: 0, fallT: -9 })); }

  function startTurn(g) {
    const S = g.s;
    S.ball = null; S.x0 = 0; S.aim = 0; S.spin = 0; S.ph = 0; S.phase = 'pos'; S.pt = g.time; S.drag = null;
    S.cpuPlan = null; S.botT = 0; S.botX = null; S.botPl = null; S.botP = null;
    const f = S.frames[S.cur][S.frame];
    if (!f || !f.length) S.pins = freshPins();
    if (isCpu(g, S.cur)) { S.phase = 'cpu'; S.cpuPlan = cpuPlan(g); }
    if (!f || !f.length) g.msg(g.t('frame', { n: S.frame + 1 }) + ' · ' + pname(g, S.cur), 1000, PLAYER_COL[S.cur]);
  }

  function release(g, x0, theta, spin, speed) {
    const S = g.s;
    S.ball = { x: x0, y: 0, vx: Math.sin(theta) * speed, vy: Math.cos(theta) * speed, spin, gutter: false, rot: 0 };
    S.phase = 'roll'; S.pt = g.time; S.standBefore = S.pins.filter(p => p.standing).length;
    for (const p of S.pins) p.wasStanding = p.standing;
    g.sfx('whoosh');
    S.rumble = 0;
  }

  // מאיפה הכדור יעבור את הפין הראשון אם לא יפגע בכלום
  function predictX(x0, theta, spin, speed, y) {
    const vx = Math.sin(theta) * speed, vy = Math.cos(theta) * speed;
    let x = x0 + vx * (y / vy);
    if (y > OIL) { const t = (y - OIL) / vy; x += 0.5 * spin * HOOK * t * t; }
    return x;
  }
  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק (HumanBot.Human.SKILLS).
  // הזריקה שלו כמו של שחקן: בוחר מקום, מחליט לאן לכוון ובכמה סיבוב, ועוצר את חץ הכיוון ואת מד הסיבוב.
  // לעצור מד שזז: הוא לוחץ כשהסימן מגיע למקום, והזמן של הלחיצה רועד כמו זמן התגובה שלו (reaction():
  // פיזור, זנב איטי ולפעמים נפילת קשב) — פחות מנוסה = רועד יותר. את האיחור הרגיל שלו הוא כבר למד לקזז.
  // אותו "בן אדם" ברמה 0.6 יושב בכיסא שלך בבדיקות (bot) — כך נמדד האיזון.
  const PRESS_T = 2.0;   // כמה הרעד של זמן התגובה מגיע ללחיצה (עין+יד על מד שזז מהר; אדם רגיל: בערך 0.12 שנ')
  const AIM_T = 2.0, SPIN_T = 1.5;   // זמן מחזור של חץ הכיוון ושל מד הסיבוב (כמו ב-step)
  const meterAt = (el, period) => Math.sin(el / period * Math.PI * 2);
  // מתי (שניות מתחילת המד) הוא לוחץ כדי לעצור על want, ואיפה המד באמת נעצר
  function humanPress(H, want, period) {
    const w = Math.max(-1, Math.min(1, want)), a = Math.asin(w) / (Math.PI * 2) * period;
    const up = H.uniform() < 0.5;                                   // תופס את המד בעלייה או בירידה
    let t = up ? a : period / 2 - a;
    while (t < 0.45) t += period;                                   // קודם מסתכל על המד, אחר כך לוחץ
    t += (H.reaction() - H.typical - H.tail) * PRESS_T;             // רעד בזמן, בממוצע 0; נפילת קשב = לחיצה מאוחרת
    t = Math.max(0.2, t);
    return { t, v: meterAt(t, period) };
  }
  // התוכנית של בן אדם לזריקה: מקום, ואיפה הוא רוצה לעצור את שני המדים (האסטרטגיה של המשחק)
  function humanPlan(g, H) {
    const S = g.s;
    const stand = S.pins.filter(p => p.standing);
    let target;
    if (stand.length === 10 || !stand.length) target = g.pick([0.07, -0.07]);
    else { stand.sort((a, b) => a.y - b.y); const front = stand[0]; target = stand.reduce((a, p) => a + p.x, 0) / stand.length * 0.5 + front.x * 0.5; }
    const spinWant = g.rnd(-0.8, 0.8), x0 = g.rnd(-0.3, 0.3);
    const base = predictX(x0, 0, spinWant, SPEED, HEAD);
    const aimWant = Math.asin(Math.max(-1, Math.min(1, (target - base) / HEAD))) / 0.045;
    return { x0, aimWant, spinWant };
  }
  function cpuPlan(g) {
    const S = g.s, HB = window.HumanBot;
    if (HB) {
      if (!S.cpuH) S.cpuH = new HB.Human(HB.Human.SKILLS[g.diff] ?? HB.Human.SKILLS[1]);
      const H = S.cpuH, pl = humanPlan(g, H);
      const aim = humanPress(H, pl.aimWant, AIM_T).v, spin = humanPress(H, pl.spinWant, SPIN_T).v;
      return { x0: pl.x0, theta: aim * 0.045, spin, speed: SPEED, aimShown: aim };
    }
    // בלי HumanBot: הבוט הישן
    // כוונון רמות: פיזור הכיוון (בערך כמו ילד/ה), וסיכוי לזריקה גרועה (סטייה גדולה, לפעמים לתעלה)
    const noise = [0.46, 0.29, 0.21][g.diff], slip = [0.2, 0.1, 0.05][g.diff];
    const stand = S.pins.filter(p => p.standing);
    let target;
    if (stand.length === 10 || !stand.length) target = g.pick([0.07, -0.07]);
    else { stand.sort((a, b) => a.y - b.y); const front = stand[0]; target = stand.reduce((a, p) => a + p.x, 0) / stand.length * 0.5 + front.x * 0.5; }
    const spin = g.rnd(-0.8, 0.8), x0 = g.rnd(-0.3, 0.3), speed = SPEED * g.rnd(0.95, 1.05);
    const err = (Math.random() + Math.random() + Math.random() - 1.5) * 2;   // סטייה רכה: רוב הזריקות קרובות, חלקן רחוקות
    const want = target + err * noise * (Math.random() < slip ? 2.6 : 1);
    // פותרים את הזווית: predictX ליניארי בערך בזווית קטנה
    const base = predictX(x0, 0, spin, speed, HEAD);
    const theta = Math.max(-0.06, Math.min(0.06, Math.asin(Math.max(-1, Math.min(1, (want - base) / HEAD)))));
    return { x0, theta, spin, speed, aimShown: theta / 0.045 };
  }

  // ----- פיזיקה -----
  function collide(a, b, ra, rb, ma, mb, e) {
    const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, rr = ra + rb;
    if (d2 >= rr * rr || d2 < 1e-12) return 0;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, over = rr - d;
    const im = 1 / ma + 1 / mb;
    a.x -= nx * over * (1 / ma) / im; a.y -= ny * over * (1 / ma) / im;
    b.x += nx * over * (1 / mb) / im; b.y += ny * over * (1 / mb) / im;
    const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rv >= 0) return 0;
    const j = -(1 + e) * rv / im;
    a.vx -= j * nx / ma; a.vy -= j * ny / ma;
    b.vx += j * nx / mb; b.vy += j * ny / mb;
    return -rv;
  }
  function knock(g, p, dirx, diry) {
    if (!p.standing) return;
    p.standing = false; p.down = true; p.fallT = g.time;
    p.ang = Math.atan2(diry, dirx);
    g.sfx('break', { p: 0.6 + Math.random() * 0.5 });
  }
  function simulate(g) {
    const S = g.s, b = S.ball, dt = 1 / 60 / SUB;
    for (let s = 0; s < SUB; s++) {
      if (b && b.y < END + 1) {
        if (!b.gutter && b.y > OIL && b.y < PIT) b.vx += b.spin * HOOK * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.rot += dt * 14;
        if (!b.gutter && Math.abs(b.x) > HALF && b.y < PIT) {
          b.gutter = true; b.x = Math.sign(b.x) * (HALF + 0.065); b.vx = 0;
          g.sfx('bounce', { p: 0.6 });
        }
        if (b.y > PIT && Math.abs(b.x) > GUT - BRAD) { b.x = Math.sign(b.x) * (GUT - BRAD); b.vx *= -0.3; }
      }
      for (const p of S.pins) {
        if (p.gone) continue;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > 0) { const n = Math.max(0, sp - 2.4 * dt); p.vx *= n / sp; p.vy *= n / sp; }
        if (p.standing && sp > 0.3) knock(g, p, p.vx, p.vy);
        if (p.y > HEAD - 0.6 && Math.abs(p.x) > GUT - 0.03) { p.x = Math.sign(p.x) * (GUT - 0.03); p.vx *= -0.55; }
        if (p.y > END || p.y < HEAD - 1.5) p.gone = true;
        if (!p.standing && p.y > PIT + 0.1) p.gone = true;
      }
      if (b && !b.gutter && b.y < END) {
        for (const p of S.pins) {
          if (p.gone) continue;
          const imp = collide(b, p, BRAD, p.standing ? PRAD : PRAD_DOWN, MB, MP, 0.75);
          if (imp > 0) { knock(g, p, p.x - b.x, p.y - b.y); if (imp > 1) S.rumble = 1; }
        }
      }
      for (let i = 0; i < S.pins.length; i++) {
        const a = S.pins[i];
        if (a.gone) continue;
        for (let j = i + 1; j < S.pins.length; j++) {
          const c = S.pins[j];
          if (c.gone) continue;
          const imp = collide(a, c, a.standing ? PRAD : PRAD_DOWN, c.standing ? PRAD : PRAD_DOWN, MP, MP, 0.7);
          if (imp > 0.55) { knock(g, a, a.x - c.x, a.y - c.y); knock(g, c, c.x - a.x, c.y - a.y); }
        }
      }
    }
  }
  function settled(S) {
    if (S.ball && S.ball.y < END) return false;
    return S.pins.every(p => p.gone || Math.hypot(p.vx, p.vy) < 0.03);
  }

  function endRoll(g) {
    const S = g.s;
    const knocked = S.pins.filter(p => p.wasStanding && !p.standing).length;
    const P = S.frames[S.cur];
    if (!P[S.frame]) P[S.frame] = [];
    const f = P[S.frame];
    f.push(knocked);
    const left = S.pins.filter(p => p.standing).length;
    let word = '', col = '#ffffff';
    const firstOfSet = f.length === 1 || (S.frame === 9 && (f[f.length - 2] === 10 || (f.length === 3 && f[0] + f[1] === 10)));
    if (knocked === 10 && firstOfSet) { word = g.t('strike'); col = '#ffe066'; }
    else if (left === 0 && !firstOfSet) { word = g.t('spare'); col = '#7be0ff'; }
    else if (S.ball && S.ball.gutter && knocked === 0) word = g.t('gutter');
    else word = knocked ? g.t('pins', { n: knocked }) : g.t('zero');
    S.resText = word; S.resCol = col; S.phase = 'result'; S.pt = g.time;
    if (word === g.t('strike')) { g.sfx('power'); g.flash('#ffffff', 0.2); g.shake(8); g.burst(400, 160, { n: 50, color: ['#ffe066', '#ffffff', PLAYER_COL[S.cur]], speed: 6, life: 60, gravity: 0.08 }); }
    else if (word === g.t('spare')) { g.sfx('score'); g.burst(400, 160, { n: 30, color: ['#7be0ff', '#ffffff'], speed: 5, life: 50, gravity: 0.08 }); }
    else if (knocked === 0) g.sfx('error');
    else g.sfx('coin');
    if (S.cur === 0) g.score = totalOf(P);
    // מה הלאה?
    let frameDone, resetPins = false;
    if (S.frame < 9) frameDone = f[0] === 10 || f.length === 2;
    else {
      if (f.length === 1) { frameDone = false; resetPins = f[0] === 10; }
      else if (f.length === 2) { frameDone = !(f[0] === 10 || f[0] + f[1] === 10); resetPins = f[1] === 10 || (f[0] !== 10 && f[0] + f[1] === 10) || (f[0] === 10 && left === 0); }
      else frameDone = true;
    }
    g.after(1.6, () => {
      if (!frameDone) {
        if (resetPins) S.pins = freshPins(); else S.pins = S.pins.filter(p => p.standing).map(p => Object.assign(p, { vx: 0, vy: 0 }));
        S.sweep = g.time;
        startTurn(g);
        return;
      }
      // מסגרת נגמרה: לשחקן הבא, או למסגרת הבאה
      if (S.cur === 0) { S.cur = 1; }
      else { S.cur = 0; S.frame++; }
      if (S.frame >= 10) { finish(g); return; }
      S.sweep = g.time;
      startTurn(g);
    });
  }
  function finish(g) {
    const S = g.s;
    S.over = true; S.phase = 'over';
    const a = totalOf(S.frames[0]), b = totalOf(S.frames[1]);
    const text = pname(g, 0) + ' ' + a + ' · ' + pname(g, 1) + ' ' + b;
    if (g.mode === '2p') { if (a === b) g.end({ result: 'draw', score: null, text }); else g.end({ winner: pname(g, a > b ? 0 : 1), score: null, text }); }
    else g.end({ result: a > b ? 'win' : a < b ? 'lose' : 'draw', score: a, text });
  }

  // ================= ציור =================
  const scl = y => 1 / (1 + y * K);
  const P = (x, y) => { const s = scl(y); return { x: 400 + x * LANEPX * s, y: HZ + (Y0 - HZ) * s, k: LANEPX * s }; };
  function quad(ctx, x1, x2, y1, y2) { const a = P(x1, y1), b = P(x2, y1), c = P(x2, y2), d = P(x1, y2); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); }
  function drawWorld(g, ctx, t) {
    // שמיים וזוהר צפוני
    const sk = ctx.createLinearGradient(0, 0, 0, 220);
    sk.addColorStop(0, '#06122b'); sk.addColorStop(1, '#1d3d6b');
    ctx.fillStyle = sk; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(i * 7.1 + t)); ctx.fillStyle = '#fff'; ctx.fillRect((i * 131) % W, (i * 47) % 180, 2, 2); }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 3; b++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 60 + b * 26 + Math.sin(x * 0.012 + t * 0.6 + b) * 26);
      for (let x = W; x >= 0; x -= 20) ctx.lineTo(x, 110 + b * 26 + Math.sin(x * 0.012 + t * 0.6 + b) * 26);
      ctx.fillStyle = ['rgba(80,255,180,.10)', 'rgba(120,180,255,.09)', 'rgba(200,120,255,.07)'][b]; ctx.fill();
    }
    ctx.restore();
    // הרים קפואים
    ctx.fillStyle = '#c9e2f5';
    ctx.beginPath(); ctx.moveTo(0, 190); [[60, 115], [130, 165], [200, 100], [280, 175], [340, 140], [400, 180], [470, 130], [540, 175], [610, 105], [690, 165], [760, 120], [800, 150], [800, 240], [0, 240]].forEach(p => ctx.lineTo(p[0], p[1])); ctx.fill();
    ctx.fillStyle = '#e8f4ff';
    ctx.beginPath(); ctx.moveTo(0, 260); ctx.lineTo(0, 185); ctx.quadraticCurveTo(200, 160, 400, 195); ctx.quadraticCurveTo(600, 160, 800, 185); ctx.lineTo(800, 260); ctx.fill();
    // שלג משני הצדדים של המסלול
    ctx.fillStyle = '#eef7ff';
    quad(ctx, -4, -GUT, -1.2, END + 0.2); ctx.fill();
    quad(ctx, GUT, 4, -1.2, END + 0.2); ctx.fill();
    ctx.fillStyle = 'rgba(160,200,235,.5)';
    for (let i = 0; i < 9; i++) { const y = i * 2.2; const a = P(-GUT - 0.25, y), b2 = P(GUT + 0.25, y); ctx.beginPath(); ctx.ellipse(a.x, a.y, 30 * scl(y), 8 * scl(y), 0, 0, Math.PI * 2); ctx.ellipse(b2.x, b2.y, 30 * scl(y), 8 * scl(y), 0, 0, Math.PI * 2); ctx.fill(); }
    // תעלות
    ctx.fillStyle = '#5d86b5'; quad(ctx, -GUT, -HALF, -1.2, PIT); ctx.fill(); quad(ctx, HALF, GUT, -1.2, PIT); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)'; quad(ctx, -GUT, -GUT + 0.04, -1.2, PIT); ctx.fill(); quad(ctx, HALF, HALF + 0.04, -1.2, PIT); ctx.fill();
    // המסלול
    const a = P(0, -1.2), e = P(0, PIT);
    const lg = ctx.createLinearGradient(0, a.y, 0, e.y);
    lg.addColorStop(0, '#d8f0ff'); lg.addColorStop(0.6, '#bfe4fb'); lg.addColorStop(1, '#a5d4f4');
    ctx.fillStyle = lg; quad(ctx, -HALF, HALF, -1.2, PIT); ctx.fill();
    // השתקפויות קרח
    ctx.save(); quad(ctx, -HALF, HALF, -1.2, PIT); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1;
    for (let i = 1; i < 10; i++) { const x = -HALF + i * 0.1; const p1 = P(x, -1.2), p2 = P(x, PIT); ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    for (let i = 0; i < 6; i++) { quad(ctx, -0.35 + i * 0.13, -0.3 + i * 0.13, 1 + i * 2.2, 2.4 + i * 2.2); ctx.fill(); }
    // חצים וסימנים
    ctx.fillStyle = '#3d7fc4';
    for (let i = -3; i <= 3; i++) {
      const tip = P(i * 0.1, 5.2), l = P(i * 0.1 - 0.025, 4.6), r = P(i * 0.1 + 0.025, 4.6);
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(r.x, r.y); ctx.lineTo(l.x, l.y); ctx.fill();
      const d = P(i * 0.1, 2.2); ctx.beginPath(); ctx.arc(d.x, d.y, 2.5 * scl(2.2), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // קו עבירה
    ctx.fillStyle = '#ff5a6e'; quad(ctx, -HALF, HALF, -0.03, 0.03); ctx.fill();
    // הבור
    ctx.fillStyle = '#0d1f3a'; quad(ctx, -GUT - 0.06, GUT + 0.06, PIT, END + 0.2); ctx.fill();
    // מסגרת אחורית
    const bk = P(0, END + 0.2), bl = P(-GUT - 0.1, END + 0.2), br = P(GUT + 0.1, END + 0.2);
    ctx.fillStyle = '#16324f'; ctx.fillRect(bl.x - 10, bk.y - 56, br.x - bl.x + 20, 56);
    ctx.fillStyle = '#4fc3f7'; ctx.fillRect(bl.x - 10, bk.y - 56, br.x - bl.x + 20, 6);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#ffe066', '#ff8a65', '#7be07b', '#b28dff', '#4fc3f7'][i]; ctx.beginPath(); ctx.arc(bl.x + 6 + i * (br.x - bl.x + 8) / 5 + 6, bk.y - 30, 5, 0, Math.PI * 2); ctx.fill(); }
  }
  function drawPenguinPin(g, ctx, p, now, fade) {
    const q = P(p.x, p.y), k = q.k;
    const w = 0.13 * k, h = 0.42 * k;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(q.x, q.y);
    if (!p.standing) {
      const u = Math.min(1, (now - p.fallT) / 0.22);
      const lean = Math.cos(p.ang) >= 0 ? 1 : -1;
      ctx.rotate(lean * u * Math.PI / 2 * 0.95);
      ctx.scale(1, 1 - u * 0.25);
    }
    // צל
    ctx.fillStyle = 'rgba(30,60,100,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.7, w * 0.25, 0, 0, Math.PI * 2); ctx.fill();
    // גוף
    ctx.fillStyle = '#1b2433';
    ctx.beginPath(); ctx.ellipse(0, -h * 0.38, w * 0.55, h * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -h * 0.34, w * 0.38, h * 0.33, 0, 0, Math.PI * 2); ctx.fill();
    // ראש
    ctx.fillStyle = '#1b2433'; ctx.beginPath(); ctx.arc(0, -h * 0.82, w * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-w * 0.16, -h * 0.85, w * 0.12, 0, Math.PI * 2); ctx.arc(w * 0.16, -h * 0.85, w * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-w * 0.15, -h * 0.85, w * 0.06, 0, Math.PI * 2); ctx.arc(w * 0.15, -h * 0.85, w * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff9f1a'; ctx.beginPath(); ctx.moveTo(-w * 0.1, -h * 0.76); ctx.lineTo(w * 0.1, -h * 0.76); ctx.lineTo(0, -h * 0.68); ctx.fill();
    // פפיון אדום (כמו הפס של פין)
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(0, -h * 0.64); ctx.lineTo(-w * 0.22, -h * 0.7); ctx.lineTo(-w * 0.22, -h * 0.58); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -h * 0.64); ctx.lineTo(w * 0.22, -h * 0.7); ctx.lineTo(w * 0.22, -h * 0.58); ctx.closePath(); ctx.fill();
    // רגליים
    ctx.fillStyle = '#ff9f1a'; ctx.beginPath(); ctx.ellipse(-w * 0.2, -h * 0.02, w * 0.16, w * 0.07, 0, 0, Math.PI * 2); ctx.ellipse(w * 0.2, -h * 0.02, w * 0.16, w * 0.07, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawSnowball(ctx, b) {
    const q = P(b.x, b.y), r = BRAD * q.k;
    ctx.fillStyle = 'rgba(30,60,100,.3)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    const cy = q.y - r * 0.9;
    const gr = ctx.createRadialGradient(q.x - r * 0.35, cy - r * 0.4, r * 0.1, q.x, cy, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#d6ecff'); gr.addColorStop(1, '#7fa9d6');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(q.x, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(q.x, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = 'rgba(90,140,200,.45)'; ctx.lineWidth = Math.max(1, r * 0.12);
    for (let i = 0; i < 3; i++) { const yy = cy + ((b.rot * r * 0.5 + i * r * 0.8) % (r * 2.4)) - r * 1.2; ctx.beginPath(); ctx.moveTo(q.x - r, yy); ctx.quadraticCurveTo(q.x, yy + r * 0.25, q.x + r, yy); ctx.stroke(); }
    ctx.restore();
  }
  function drawBowler(g, ctx, x, col, hold, t, lean) {
    const q = P(x, -0.9), k = q.k * 0.72;
    ctx.save(); ctx.translate(q.x, q.y);
    const bob = Math.sin(t * 3) * 2;
    ctx.fillStyle = 'rgba(30,60,100,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, k * 0.2, k * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(lean || 0);
    // גוף מאחור
    ctx.fillStyle = '#1b2433'; ctx.beginPath(); ctx.ellipse(0, -k * 0.2 + bob, k * 0.17, k * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.fillRect(-k * 0.16, -k * 0.27 + bob, k * 0.32, k * 0.05);
    // סנפירים
    ctx.fillStyle = '#1b2433';
    ctx.save(); ctx.translate(-k * 0.15, -k * 0.24 + bob); ctx.rotate(hold ? -0.4 : 0.4); ctx.beginPath(); ctx.ellipse(0, k * 0.07, k * 0.04, k * 0.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(k * 0.15, -k * 0.24 + bob); ctx.rotate(hold ? 0.4 : -0.4); ctx.beginPath(); ctx.ellipse(0, k * 0.07, k * 0.04, k * 0.1, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    // ראש וכובע צמר
    ctx.fillStyle = '#1b2433'; ctx.beginPath(); ctx.arc(0, -k * 0.46 + bob, k * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -k * 0.5 + bob, k * 0.11, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -k * 0.62 + bob, k * 0.035, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff9f1a'; ctx.beginPath(); ctx.ellipse(-k * 0.07, -k * 0.01, k * 0.05, k * 0.02, 0, 0, Math.PI * 2); ctx.ellipse(k * 0.07, -k * 0.01, k * 0.05, k * 0.02, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawScoreboard(g, ctx, S) {
    const x0 = 8, y0 = 6, nameW = 64, fw = 64, rowH = 40;
    ctx.fillStyle = 'rgba(6,18,43,.82)'; g.rr(ctx, x0 - 4, y0 - 4, nameW + fw * 10 + 76, rowH * 2 + 8, 10); ctx.fill();
    for (let p = 0; p < 2; p++) {
      const y = y0 + p * rowH, cum = cumScores(S.frames[p]), active = S.cur === p && !S.over;
      ctx.fillStyle = active ? PLAYER_COL[p] : 'rgba(255,255,255,.12)';
      g.rr(ctx, x0, y + 2, nameW - 4, rowH - 4, 6); ctx.fill();
      g.text(ctx, pname(g, p), x0 + nameW / 2 - 2, y + rowH / 2, { size: 13, weight: 900, color: active ? '#06122b' : '#fff', maxW: nameW - 8 });
      for (let i = 0; i < 10; i++) {
        const fx = x0 + nameW + i * fw;
        ctx.fillStyle = active && S.frame === i ? 'rgba(79,195,247,.22)' : 'rgba(255,255,255,.06)';
        ctx.fillRect(fx, y + 2, fw - 3, rowH - 4);
        const ms = marks(S.frames[p][i], i), slots = i === 9 ? 3 : 2;
        for (let k = 0; k < slots; k++) {
          const bx = fx + fw - 3 - (slots - k) * 17;
          ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.strokeRect(bx, y + 3, 17, 15);
          if (ms[k]) g.text(ctx, ms[k], bx + 8.5, y + 11, { size: 12, weight: 900, color: ms[k] === 'X' ? '#ffe066' : ms[k] === '/' ? '#7be0ff' : '#fff', dir: 'ltr' });
        }
        if (cum[i] != null) g.text(ctx, String(cum[i]), fx + (fw - 3) / 2, y + 28, { size: 14, weight: 800, color: '#fff', dir: 'ltr' });
      }
      g.text(ctx, String(totalOf(S.frames[p])), x0 + nameW + fw * 10 + 34, y + rowH / 2, { size: 20, weight: 900, color: PLAYER_COL[p], dir: 'ltr' });
    }
  }
  function drawPinMap(g, ctx, S) {
    const cx = 728, cy = 330;
    ctx.fillStyle = 'rgba(6,18,43,.6)'; g.rr(ctx, cx - 52, cy - 50, 104, 92, 12); ctx.fill();
    PINS.forEach((p, i) => {
      const pin = S.pins.find(q => q.i === i);
      const x = cx + p.x * 70, y = cy + 30 - (p.y - HEAD) * 80;
      const up = pin && pin.standing;
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = up ? '#ffffff' : 'rgba(255,255,255,.12)'; ctx.fill();
      if (up) { ctx.fillStyle = '#1b2433'; ctx.beginPath(); ctx.arc(x, y - 2, 3.5, 0, Math.PI * 2); ctx.fill(); }
    });
  }
  function drawMeter(g, ctx, kind, v, t) {
    const x = 400, y = 572, w = 260;
    ctx.fillStyle = 'rgba(6,18,43,.7)'; g.rr(ctx, x - w / 2 - 12, y - 18, w + 24, 36, 14); ctx.fill();
    const gr = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    if (kind === 'spin') { gr.addColorStop(0, '#b28dff'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#ff8a65'); }
    else { gr.addColorStop(0, '#ff8a65'); gr.addColorStop(0.35, '#ffe066'); gr.addColorStop(0.5, '#7be07b'); gr.addColorStop(0.65, '#ffe066'); gr.addColorStop(1, '#ff8a65'); }
    ctx.fillStyle = gr; g.rr(ctx, x - w / 2, y - 6, w, 12, 6); ctx.fill();
    const mx = x + v * w / 2;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(mx, y - 8); ctx.lineTo(mx - 8, y - 18); ctx.lineTo(mx + 8, y - 18); ctx.fill();
    ctx.fillRect(mx - 2, y - 8, 4, 16);
    if (kind === 'spin') { g.text(ctx, '↶', x - w / 2 - 2, y, { size: 18, color: '#b28dff', dir: 'ltr' }); g.text(ctx, '↷', x + w / 2 + 2, y, { size: 18, color: '#ff8a65', dir: 'ltr' }); }
  }

  const meter = (g, S, period) => Math.sin((g.time - S.pt) / period * Math.PI * 2);

  // הבוט הישן לבדיקות (אם אין HumanBot): זז למקום אקראי ואז עוצר את החץ ואת הסיבוב דרך אותם מצבים של השחקן
  function oldBot(g) {
    const S = g.s;
    if (++S.botT < 12) return;
    if (S.phase === 'pos') {
      if (S.botX == null) S.botX = g.rnd(-0.3, 0.3);
      S.x0 += Math.max(-0.02, Math.min(0.02, S.botX - S.x0));
      if (Math.abs(S.botX - S.x0) < 0.02 && g.time - S.pt > 0.3) { S.botX = null; S.botT = 0; S.phase = 'aim'; S.pt = g.time; }
    } else if (S.phase === 'aim') {
      const want = -S.x0 / 0.7;
      if (Math.abs(S.aim - want) < 0.12 || g.time - S.pt > 4) { S.botT = 0; S.phase = 'spin'; S.pt = g.time; }
    } else if (S.phase === 'spin') {
      if (Math.abs(S.spin) < 0.4 && Math.random() < 0.3) { S.botT = 0; release(g, S.x0, S.aim * 0.045, S.spin, SPEED); }
    }
  }

  GK.register('bowling', {
    w: W, h: H, bg: '#06122b', accent: '#4fc3f7',
    modes: ['cpu', '2p'],
    diffs: true,
    diffModes: ['cpu'],
    text: TEXT,

    init(g) {
      g.s = { frames: [[], []], cur: 0, frame: 0, pins: freshPins(), ball: null, phase: 'pos', pt: 0, x0: 0, aim: 0, spin: 0, over: false, sweep: -9, resText: '', resCol: '#fff', rumble: 0, botT: 0 };
      if (!g.demo) startTurn(g);
    },

    step(g) {
      const S = g.s, el = g.time - S.pt;
      const go = g.hit('Space') || g.hit('Enter') || g.hit('ArrowUp');
      if (S.phase === 'pos') {
        const ax = (g.key('ArrowLeft') || g.key('KeyA') ? -1 : 0) + (g.key('ArrowRight') || g.key('KeyD') ? 1 : 0);
        S.x0 = Math.max(-0.42, Math.min(0.42, S.x0 + ax * 0.012));
        if (go && el > 0.25) { S.phase = 'aim'; S.pt = g.time; g.sfx('click'); }
      } else if (S.phase === 'aim') {
        S.aim = meter(g, S, 2.0);
        if (go) { S.phase = 'spin'; S.pt = g.time; g.sfx('click'); }
      } else if (S.phase === 'spin') {
        S.spin = meter(g, S, 1.5);
        if (go) release(g, S.x0, S.aim * 0.045, S.spin, SPEED);
      } else if (S.phase === 'cpu') {
        const pl = S.cpuPlan, u = Math.min(1, el / 1.3);
        S.x0 = pl.x0 * g.ease.inOut(u); S.aim = pl.aimShown * u; S.spin = pl.spin * u;
        if (el > 1.6) release(g, pl.x0, pl.theta, pl.spin, pl.speed);
      } else if (S.phase === 'roll') {
        simulate(g);
        if ((settled(S) && el > 1) || el > 7) endRoll(g);
      }
      if (S.rumble > 0) { g.shake(3 * S.rumble); S.rumble = 0; }
      const A = totalOf(S.frames[0]), B = totalOf(S.frames[1]);
      g.hud([['🎳', Math.min(10, S.frame + 1) + '/10'], [pname(g, 0), A, PLAYER_COL[0]], [pname(g, 1), B, PLAYER_COL[1]]]);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (S.phase === 'pos') {
        if (type === 'down') S.drag = { x: p.x, sx: S.x0, moved: false, id: p.id };
        else if (type === 'move' && S.drag && S.drag.id === p.id) {
          const dx = p.x - S.drag.x;
          if (Math.abs(dx) > 6) S.drag.moved = true;
          if (S.drag.moved) S.x0 = Math.max(-0.42, Math.min(0.42, S.drag.sx + dx / (LANEPX * 0.92)));
        } else if (type === 'up' && S.drag) {
          const moved = S.drag.moved; S.drag = null;
          if (!moved && g.time - S.pt > 0.25) { S.phase = 'aim'; S.pt = g.time; g.sfx('click'); }
        }
      } else if (type === 'down') {
        if (S.phase === 'aim' && g.time - S.pt > 0.15) { S.phase = 'spin'; S.pt = g.time; g.sfx('click'); }
        else if (S.phase === 'spin' && g.time - S.pt > 0.15) release(g, S.x0, S.aim * 0.045, S.spin, SPEED);
      }
    },

    // בוט לבדיקות (GK.bot): "אדם רגיל" (HumanBot ברמה 0.6) בכיסא של השחקן — אותה זריקה של בן אדם כמו המחשב,
    // דרך אותם מצבים של השחקן: זז למקום, ולוחץ רווח כשהוא חושב שהחץ והסיבוב במקום (עם הטעות של היד שלו)
    bot(g) {
      const S = g.s, HB = window.HumanBot, el = g.time - S.pt;
      if (!HB) { oldBot(g); return; }
      if (!S.botH) S.botH = new HB.Human(0.6);
      const H = S.botH;
      if (S.phase === 'pos') {
        if (!S.botPl) S.botPl = humanPlan(g, H);
        const dx = S.botPl.x0 - S.x0;
        S.x0 += Math.max(-0.012, Math.min(0.012, dx));
        if (Math.abs(dx) < 1e-6 && el > 0.3) { g.hits.add('Space'); S.botP = null; }
      } else if ((S.phase === 'aim' || S.phase === 'spin') && S.botPl) {
        if (!S.botP || S.botP.ph !== S.phase) {
          const aim = S.phase === 'aim';
          S.botP = Object.assign(humanPress(H, aim ? S.botPl.aimWant : S.botPl.spinWant, aim ? AIM_T : SPIN_T), { ph: S.phase });
        }
        if (el >= S.botP.t) { g.hits.add('Space'); if (S.phase === 'spin') S.botPl = null; }
      }
    },

    draw(g, ctx) {
      const S = g.s, now = g.demo ? performance.now() / 1000 : g.time;
      drawWorld(g, ctx, now);
      // פינים וכדור, מהרחוק לקרוב
      const items = [];
      const fade = S.phase === 'result' ? Math.max(0, 1 - Math.max(0, now - S.pt - 0.9) * 2) : 1;
      for (const p of S.pins) if (!p.gone) items.push({ y: p.y, f: () => drawPenguinPin(g, ctx, p, now, p.standing ? 1 : fade) });
      if (S.ball && S.ball.y < END + 0.5 && S.ball.y > -0.5) items.push({ y: S.ball.y, f: () => drawSnowball(ctx, S.ball) });
      items.sort((a, b) => b.y - a.y).forEach(it => it.f());
      // חץ כיוון
      const col = PLAYER_COL[S.cur];
      if (S.phase === 'aim' || S.phase === 'spin' || S.phase === 'cpu' || S.phase === 'pos') {
        const th = S.phase === 'cpu' ? S.cpuPlan.theta * Math.min(1, (now - S.pt) / 1.3) : S.aim * 0.045;
        if (S.phase !== 'pos') {
          ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3;
          ctx.beginPath();
          for (let y = 0.3; y <= 12; y += 0.5) { const q = P(S.x0 + Math.tan(th) * y, y); if (y === 0.3) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); }
          ctx.stroke(); ctx.setLineDash([]);
          const tip = P(S.x0 + Math.tan(th) * 12.5, 12.5), bse = P(S.x0 + Math.tan(th) * 11.5, 11.5);
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(bse.x - 7, bse.y); ctx.lineTo(bse.x + 7, bse.y); ctx.fill();
        }
        // הכדור ביד
        drawSnowball(ctx, { x: S.x0, y: -0.25, rot: 0 });
      }
      const lean = S.phase === 'roll' ? Math.min(0.25, (now - S.pt) * 0.8) : 0;
      if (S.phase !== 'over') drawBowler(g, ctx, S.x0, col, S.phase !== 'roll' && S.phase !== 'result', now, lean);
      if (S.phase === 'pos' && !g.demo) {
        const q = P(S.x0, -0.75);
        g.text(ctx, '◀', q.x - 70, q.y - 40, { size: 26, color: 'rgba(255,255,255,.85)', dir: 'ltr' });
        g.text(ctx, '▶', q.x + 70, q.y - 40, { size: 26, color: 'rgba(255,255,255,.85)', dir: 'ltr' });
      }
      if (S.phase === 'aim') drawMeter(g, ctx, 'aim', S.aim, now);
      if (S.phase === 'spin') drawMeter(g, ctx, 'spin', S.spin, now);
      drawScoreboard(g, ctx, S);
      drawPinMap(g, ctx, S);
      let hint = '';
      if (!isCpu(g, S.cur) && !g.demo) hint = S.phase === 'pos' ? (g.touch ? g.t('posT') : g.t('pos')) : S.phase === 'aim' ? g.t('aim') : S.phase === 'spin' ? g.t('spin') : '';
      if (hint) { ctx.fillStyle = 'rgba(6,18,43,.7)'; g.rr(ctx, 250, 100, 300, 34, 12); ctx.fill(); g.text(ctx, hint, 400, 118, { size: 18, weight: 800, color: '#fff', maxW: 284 }); }
      if (S.phase === 'result' && S.resText) {
        const k = Math.min(1, (now - S.pt) * 4);
        g.text(ctx, S.resText, 400, 300, { size: 58 * (0.6 + 0.4 * g.ease.back(k)), weight: 900, color: S.resCol, stroke: 'rgba(6,18,43,.8)', strokeW: 8, maxW: 700 });
      }
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / W, h / H);
      ctx.translate(400, 300); ctx.scale(1.9, 1.9); ctx.translate(-400, -232);
      drawWorld(k, ctx, 1.5);
      const S = { pins: freshPins() };
      const now = 5;
      const hitSet = { 0: [0.6, 0.4], 1: [-0.9, 0.3], 2: [1, 0.2], 4: [0.3, 0.6], 3: [-1, 0.1] };
      for (const p of S.pins) if (hitSet[p.i]) { p.standing = false; p.fallT = 0; p.ang = Math.atan2(hitSet[p.i][1], hitSet[p.i][0]); p.x += hitSet[p.i][0] * 0.12; p.y += hitSet[p.i][1] * 0.3; }
      const items = S.pins.map(p => ({ y: p.y, f: () => drawPenguinPin(k, ctx, p, now, 1) }));
      items.push({ y: 15.7, f: () => drawSnowball(ctx, { x: 0.04, y: 15.7, rot: 1 }) });
      items.sort((a, b) => b.y - a.y).forEach(it => it.f());
      // שובל שלג
      for (let i = 0; i < 14; i++) { const y = 2 + i * 1; const q = P(0.25 - Math.pow(i / 14, 2) * 0.22, y); ctx.globalAlpha = 0.15 + i / 14 * 0.4; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y - 6 * scl(y), 6 * scl(y) + 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, q = P(0, HEAD + 0.3); ctx.fillStyle = i % 2 ? '#ffe066' : '#ffffff'; ctx.beginPath(); ctx.arc(q.x + Math.cos(a) * 70, q.y - 30 + Math.sin(a) * 34, 2.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    },
  });
})();
