// ============================================================
//  דו-קרב פנדלים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  כבועט: מכוונים (חצים או גרירה על השער) ועוצרים את פס הכוח. חזק מדי — עף מעל.
//  כשוער: בוחרים לאן לקפוץ לפני הבעיטה (← ↓ → או נגיעה בצד).
//  5 בעיטות לכל קבוצה, ואם תיקו — מוות פתאומי. נגד המחשב או 2 שחקנים (השוער בוחר בסתר).
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const GX = 400, GW = 170, GY = 330, GH = 180;      // מרכז השער, חצי רוחב, קו השער, גובה
  const SPOT = { x: 400, y: 522 };
  const TEAMS = [
    { shirt: '#2f7de1', trim: '#ffd23f', shorts: '#1d3f86', skin: '#f2c49b', hair: '#5a3a22', name: 'teamA' },
    { shirt: '#e2453c', trim: '#ffffff', shorts: '#7a1a18', skin: '#c98e62', hair: '#1e1a18', name: 'teamB' },
  ];
  // כוח המחשב: סיכוי להחטיא את השער, וסיכוי שהשוער "קורא" את הבעיטה (בקל הוא כמעט רק מנחש)
  const CPU_MISS = [0.34, 0.18, 0.1], CPU_READ = [0.05, 0.25, 0.38], BAR_T = [1.5, 1.2, 1.0];
  const gsx = x => GX + x * GW, gsy = y => GY - y * GH;

  const TEXT = {
    he: { title: 'דו-קרב פנדלים', help: ['כבועט: כוון עם החצים ולחץ רווח, ואז עצור את פס הכוח ברווח', 'הכי טוב לעצור באזור הירוק. חזק מדי — הכדור עף מעל השער!', 'כשוער: בחר לאן לקפוץ לפני הבעיטה: ← שמאלה, ↓ באמצע, → ימינה', '5 בעיטות לכל קבוצה. תיקו? מוות פתאומי!'], helpTouch: ['כבועט: גרור על השער כדי לכוון ושחרר, ואז גע כדי לעצור את הכוח', 'הכי טוב לעצור באזור הירוק. חזק מדי — הכדור עף מעל!', 'כשוער: גע בצד שאליו תקפוץ (שמאל, אמצע, ימין) לפני הבעיטה', '5 בעיטות לכל קבוצה. תיקו? מוות פתאומי!'], teamA: 'הברקים', teamB: 'השביטים', aim: 'כוון ולחץ רווח', aimT: 'גרור על השער ושחרר', power: 'עצור את הכוח!', dive: 'לאן תקפוץ? ← ↓ →', diveT: 'גע בצד שאליו תקפוץ', secret: '{name}: בחר בסתר לאן לקפוץ!', secret2: 'הבועט — אל תסתכל 🙈', chosen: 'נבחר ✓', goal: 'גול!', save: 'הצלה!', miss: 'החטאה!', post: 'בקורה!', sudden: 'מוות פתאומי!', kicks: '{name} בועטים', you: 'אתה', goals: 'שערים', shoot: 'בעיטה {a}–{b}' },
    en: { title: 'Penalty Duel', help: ['As kicker: aim with the arrows and press Space, then stop the power bar with Space', 'Stopping in the green zone is best. Too hard — the ball flies over!', 'As keeper: pick where to dive before the kick: ← left, ↓ middle, → right', '5 kicks per team. A tie? Sudden death!'], helpTouch: ['As kicker: drag on the goal to aim and let go, then tap to stop the power', 'Stopping in the green zone is best. Too hard — the ball flies over!', 'As keeper: tap the side you will dive to (left, middle, right) before the kick', '5 kicks per team. A tie? Sudden death!'], teamA: 'Lightning', teamB: 'Comets', aim: 'Aim and press Space', aimT: 'Drag on the goal and let go', power: 'Stop the power!', dive: 'Where will you dive? ← ↓ →', diveT: 'Tap the side to dive to', secret: '{name}: secretly pick a dive!', secret2: 'Kicker — no peeking 🙈', chosen: 'Picked ✓', goal: 'GOAL!', save: 'SAVED!', miss: 'MISSED!', post: 'Off the post!', sudden: 'Sudden death!', kicks: '{name} to kick', you: 'You', goals: 'Goals', shoot: 'Kick {a}–{b}' },
    ar: { title: 'مبارزة ركلات الجزاء', help: ['كمسدد: صوّب بالأسهم واضغط مسافة، ثم أوقف شريط القوة بالمسافة', 'الأفضل أن تتوقف في المنطقة الخضراء. بقوة زائدة تطير الكرة فوق المرمى!', 'كحارس: اختر أين تقفز قبل الركلة: ← يساراً، ↓ في الوسط، → يميناً', '5 ركلات لكل فريق. تعادل؟ الموت المفاجئ!'], helpTouch: ['كمسدد: اسحب على المرمى للتصويب ثم اترك، ثم المس لإيقاف القوة', 'الأفضل أن تتوقف في المنطقة الخضراء. بقوة زائدة تطير الكرة!', 'كحارس: المس الجهة التي ستقفز إليها (يسار، وسط، يمين) قبل الركلة', '5 ركلات لكل فريق. تعادل؟ الموت المفاجئ!'], teamA: 'البروق', teamB: 'المذنّبات', aim: 'صوّب واضغط مسافة', aimT: 'اسحب على المرمى واترك', power: 'أوقف القوة!', dive: 'أين ستقفز؟ ← ↓ →', diveT: 'المس جهة القفز', secret: '{name}: اختر سراً أين تقفز!', secret2: 'أيها المسدد — لا تنظر 🙈', chosen: 'تم الاختيار ✓', goal: 'هدف!', save: 'تصدٍّ!', miss: 'ضاعت!', post: 'في القائم!', sudden: 'الموت المفاجئ!', kicks: '{name} يسددون', you: 'أنت', goals: 'الأهداف', shoot: 'ركلة {a}–{b}' },
    es: { title: 'Duelo de Penaltis', help: ['Como lanzador: apunta con las flechas y pulsa Espacio; luego para la barra de fuerza', 'Lo mejor es parar en la zona verde. ¡Muy fuerte y el balón se va por arriba!', 'Como portero: elige adónde tirarte antes del disparo: ← izquierda, ↓ centro, → derecha', '5 tiros por equipo. ¿Empate? ¡Muerte súbita!'], helpTouch: ['Como lanzador: arrastra sobre la portería para apuntar y suelta; luego toca para parar la fuerza', 'Lo mejor es parar en la zona verde. ¡Muy fuerte y se va por arriba!', 'Como portero: toca el lado al que te tirarás antes del disparo', '5 tiros por equipo. ¿Empate? ¡Muerte súbita!'], teamA: 'Relámpagos', teamB: 'Cometas', aim: 'Apunta y pulsa Espacio', aimT: 'Arrastra sobre la portería y suelta', power: '¡Para la fuerza!', dive: '¿Adónde te tiras? ← ↓ →', diveT: 'Toca el lado para tirarte', secret: '{name}: ¡elige en secreto!', secret2: 'Lanzador, no mires 🙈', chosen: 'Elegido ✓', goal: '¡GOL!', save: '¡PARADA!', miss: '¡FUERA!', post: '¡Al palo!', sudden: '¡Muerte súbita!', kicks: 'Tiran los {name}', you: 'Tú', goals: 'Goles', shoot: 'Tiro {a}–{b}' },
    fr: { title: 'Duel de Penalties', help: ['Tireur : vise avec les flèches et appuie sur Espace, puis arrête la barre de puissance', 'Le mieux, c’est la zone verte. Trop fort — le ballon passe au-dessus !', 'Gardien : choisis où plonger avant le tir : ← gauche, ↓ milieu, → droite', '5 tirs par équipe. Égalité ? Mort subite !'], helpTouch: ['Tireur : glisse sur le but pour viser et relâche, puis touche pour arrêter la puissance', 'Le mieux, c’est la zone verte. Trop fort — ça passe au-dessus !', 'Gardien : touche le côté où plonger avant le tir', '5 tirs par équipe. Égalité ? Mort subite !'], teamA: 'Éclairs', teamB: 'Comètes', aim: 'Vise et appuie sur Espace', aimT: 'Glisse sur le but et relâche', power: 'Arrête la puissance !', dive: 'Où plonges-tu ? ← ↓ →', diveT: 'Touche le côté où plonger', secret: '{name} : choisis en secret !', secret2: 'Tireur, ne regarde pas 🙈', chosen: 'Choisi ✓', goal: 'BUT !', save: 'ARRÊT !', miss: 'RATÉ !', post: 'Sur le poteau !', sudden: 'Mort subite !', kicks: 'Les {name} tirent', you: 'Toi', goals: 'Buts', shoot: 'Tir {a}–{b}' },
    pt: { title: 'Duelo de Pênaltis', help: ['Como batedor: mire com as setas e aperte Espaço, depois pare a barra de força', 'O melhor é parar na zona verde. Forte demais — a bola vai por cima!', 'Como goleiro: escolha para onde pular antes do chute: ← esquerda, ↓ meio, → direita', '5 cobranças por time. Empate? Morte súbita!'], helpTouch: ['Como batedor: arraste no gol para mirar e solte, depois toque para parar a força', 'O melhor é parar na zona verde. Forte demais — vai por cima!', 'Como goleiro: toque o lado para onde vai pular antes do chute', '5 cobranças por time. Empate? Morte súbita!'], teamA: 'Raios', teamB: 'Cometas', aim: 'Mire e aperte Espaço', aimT: 'Arraste no gol e solte', power: 'Pare a força!', dive: 'Para onde pular? ← ↓ →', diveT: 'Toque o lado do pulo', secret: '{name}: escolha em segredo!', secret2: 'Batedor, não olhe 🙈', chosen: 'Escolhido ✓', goal: 'GOL!', save: 'DEFESA!', miss: 'PRA FORA!', post: 'Na trave!', sudden: 'Morte súbita!', kicks: 'Os {name} batem', you: 'Você', goals: 'Gols', shoot: 'Cobrança {a}–{b}' },
    ru: { title: 'Серия пенальти', help: ['Бьющий: целься стрелками и жми пробел, потом останови шкалу силы пробелом', 'Лучше всего — в зелёной зоне. Слишком сильно — мяч улетит выше!', 'Вратарь: выбери прыжок до удара: ← влево, ↓ в центр, → вправо', 'По 5 ударов. Ничья? Внезапная смерть!'], helpTouch: ['Бьющий: веди пальцем по воротам, отпусти, потом коснись, чтобы остановить силу', 'Лучше всего — в зелёной зоне. Слишком сильно — мяч улетит выше!', 'Вратарь: коснись стороны прыжка до удара', 'По 5 ударов. Ничья? Внезапная смерть!'], teamA: 'Молнии', teamB: 'Кометы', aim: 'Прицелься и жми пробел', aimT: 'Веди по воротам и отпусти', power: 'Останови силу!', dive: 'Куда прыгнешь? ← ↓ →', diveT: 'Коснись стороны прыжка', secret: '{name}: выбери прыжок тайно!', secret2: 'Бьющий, не подглядывай 🙈', chosen: 'Выбрано ✓', goal: 'ГОЛ!', save: 'СЕЙВ!', miss: 'МИМО!', post: 'В штангу!', sudden: 'Внезапная смерть!', kicks: 'Бьют {name}', you: 'Ты', goals: 'Голы', shoot: 'Удар {a}–{b}' },
    de: { title: 'Elfmeter-Duell', help: ['Als Schütze: mit den Pfeilen zielen und Leertaste drücken, dann den Kraftbalken stoppen', 'Am besten im grünen Bereich. Zu fest — der Ball fliegt drüber!', 'Als Torwart: vor dem Schuss die Richtung wählen: ← links, ↓ Mitte, → rechts', '5 Schüsse pro Team. Unentschieden? Sudden Death!'], helpTouch: ['Als Schütze: übers Tor ziehen und loslassen, dann tippen, um die Kraft zu stoppen', 'Am besten im grünen Bereich. Zu fest — der Ball fliegt drüber!', 'Als Torwart: vor dem Schuss die Seite antippen', '5 Schüsse pro Team. Unentschieden? Sudden Death!'], teamA: 'Blitze', teamB: 'Kometen', aim: 'Zielen und Leertaste', aimT: 'Übers Tor ziehen, loslassen', power: 'Kraft stoppen!', dive: 'Wohin springst du? ← ↓ →', diveT: 'Seite antippen', secret: '{name}: heimlich wählen!', secret2: 'Schütze, nicht hinschauen 🙈', chosen: 'Gewählt ✓', goal: 'TOR!', save: 'GEHALTEN!', miss: 'DANEBEN!', post: 'An den Pfosten!', sudden: 'Sudden Death!', kicks: 'Die {name} schießen', you: 'Du', goals: 'Tore', shoot: 'Schuss {a}–{b}' },
  };

  // ================= מצב =================
  const human = (g, role) => {   // role: 'kick' | 'keep' — האם שחקן אנושי עושה את זה בבעיטה הנוכחית
    if (g.mode === '2p') return true;
    return role === 'kick' ? g.s.turn === 0 : g.s.turn === 1;
  };
  const goalsOf = (S, i) => S.kicks[i].filter(Boolean).length;
  const teamName = (g, i) => g.mode === '2p' ? g.t(i ? 'p2' : 'p1') : g.t(TEAMS[i].name);

  function setPhase(g, ph) { const S = g.s; S.phase = ph; S.pt = g.time; }

  function nextKick(g) {
    const S = g.s;
    S.shot = null; S.dive = null; S.choice = null; S.res = null; S.diveT = 0; S.kickRun = 0; S.power = 0; S.pdir = 1; S.botAim = null;
    S.aim = { x: 0, y: 0.45 };
    S.netHit = null;
    const ka = S.kicks[0].length, kb = S.kicks[1].length;
    S.turn = ka > kb ? 1 : 0;
    if (!S.sudden && ka === 5 && kb === 5) { S.sudden = true; g.msg(g.t('sudden'), 1500, '#ffd23f'); g.sfx('power'); }
    g.msg(g.t('kicks', { name: teamName(g, S.turn) }), 1000, TEAMS[S.turn].trim === '#ffffff' ? '#ff8c84' : TEAMS[S.turn].trim);
    if (g.mode === '2p') setPhase(g, 'secret');
    else if (S.turn === 0) setPhase(g, 'aim');
    else setPhase(g, 'runup');
  }

  function decided(S) {
    const a = goalsOf(S, 0), b = goalsOf(S, 1), ka = S.kicks[0].length, kb = S.kicks[1].length;
    if (!S.sudden && ka <= 5 && kb <= 5) {
      if (a + (5 - ka) < b) return 1;
      if (b + (5 - kb) < a) return 0;
      return -1;
    }
    if (ka === kb && a !== b) return a > b ? 0 : 1;
    return -1;
  }

  // מאיפה הכדור יגיע ואיך זה ייגמר
  function covers(S, dive, tx, ty, slow) {
    const bonus = slow ? 0.22 : 0;
    if (Math.abs(tx) < 0.16 && ty < 0.45 && Math.random() < 0.5) return true;        // רגליים
    if (dive === 0) return Math.abs(tx) < 0.36 + bonus && ty < 0.92;
    const c = dive * 0.62;
    if (Math.abs(tx - c) > 0.42 + bonus || ty > 0.97) return false;
    if (Math.abs(tx) > 0.8 && ty > 0.72) return Math.random() < 0.45;                // פינה עליונה
    return true;
  }
  function shoot(g, tx, ty, T, slow) {
    const S = g.s;
    // השוער של המחשב בוחר ברגע הבעיטה
    if (!human(g, 'keep')) {
      const HB = window.HumanBot;
      let read;
      if (HB) {
        const H = humanOf(S, 'cpuH', HB.Human.SKILLS[g.diff] ?? HB.Human.SKILLS[1]);
        read = H.answerAt(g.time, true) - g.time + DIVE <= T;   // הספיק לראות לאן ולהגיע לפני הכדור?
      } else read = Math.random() < CPU_READ[g.diff];
      if (read) S.dive = Math.abs(tx) < 0.3 ? 0 : Math.sign(tx);
      else S.dive = g.pick([-1, 0, 1]);
    } else S.dive = S.choice == null ? 0 : S.choice;
    let res;
    const inX = Math.abs(tx) <= 1, inY = ty <= 1 && ty >= 0;
    if ((Math.abs(Math.abs(tx) - 1) < 0.05 && ty <= 1.05) || (Math.abs(ty - 1) < 0.05 && Math.abs(tx) <= 1.05)) res = 'post';
    else if (!inX || !inY) res = 'miss';
    else res = covers(S, S.dive, tx, ty, slow) ? 'save' : 'goal';
    S.shot = { tx, ty, T, res, t0: g.time };
    S.pendingShot = null;
    setPhase(g, 'fly');
    g.sfx('whoosh');
    g.tone({ f: 140, f2: 60, dur: 0.12, vol: 0.3 });
  }
  // לאן הכדור הולך כשמכוונים ל-(ax, ay) ועוצרים את הכוח על p (אותו חוק לשחקן ולמחשב)
  function shotOf(g, ax, ay, p) {
    const spread = 0.04 + (p > 0.8 ? (p - 0.8) * 1.4 : 0) + (p < 0.3 ? 0.08 : 0);
    let tx = ax + g.rnd(-1, 1) * spread;
    let ty = ay + g.rnd(-0.5, 1) * spread + (p > 0.84 ? (p - 0.84) * 3.2 : 0);
    ty = Math.max(0.02, ty);
    const T = 0.95 - p * 0.45;
    return { tx, ty, T, slow: p < 0.32 };
  }
  function humanShot(g) {
    const S = g.s;
    S.pendingShot = shotOf(g, S.aim.x, S.aim.y, S.power);
    setPhase(g, 'kick');
  }

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק (HumanBot.Human.SKILLS).
  // כבועט הוא עושה מה שהשחקן עושה: בוחר פינה, מכוון — והיד שלו מפספסת קצת (aim()), ועוצר את פס הכוח
  // (פס במהירות הרגילה; הפס המהיר/האיטי הוא רמת הקושי שלך) כשהזמן של הלחיצה רועד כמו זמן התגובה שלו
  // (reaction; נפילת קשב = כוח לא נכון).
  // כשוער הבעיטה היא הפתעה: הוא עונה עליה בזמן של אדם (answerAt, אף פעם לא מהר מ-0.15 שנ'); אם הספיק להגיע
  // לפני הכדור הוא קופץ לצד הנכון, ואם לא — הוא מנחש. בעיטה חזקה (מהירה) קשה יותר לקרוא.
  // אותו "בן אדם" ברמה 0.6 יושב בכיסא שלך בבדיקות (bot) — כך נמדד האיזון.
  const AIM_K = 2.5;      // כמה מטעות היד של aim() (רדיאנים) מגיעה לשער (רוחב השער = 2; אדם רגיל: בערך 0.14)
  const PRESS_K = 1.5;    // כמה מהרעד של זמן התגובה מגיע ללחיצה על פס הכוח (אדם רגיל: בערך 0.09 שנ')
  const DIVE = 0.45;      // שניות שהשוער צריך כדי להגיע לפינה אחרי שהחליט (לכן בעיטה חזקה כמעט תמיד מוקדמת מדי בשבילו)
  const barTOf = g => BAR_T[g.mode === '2p' ? 1 : g.diff] || BAR_T[1];
  // הכוח ברגע t (שניות) אחרי שהפס התחיל: עולה ל-1 ב-barT/2 ויורד חזרה
  const barAt = (t, barT) => { const u = (t / (barT / 2)) % 2; return u <= 1 ? u : 2 - u; };
  // התוכנית של בועט אנושי: לאן לכוון (עם הטעות של היד) ומתי ללחוץ על פס הכוח
  function humanKick(g, H, barT) {
    const s = H.skill, side = H.uniform() < 0.5 ? -1 : 1;
    let tx, ty;
    // מתחיל בועט יותר לכיוון השוער; שחקן טוב הולך לפינות (מאמצע 0.15–0.6 של חצי השער, ולפעמים ישר לאמצע)
    if (H.uniform() < 0.3 - 0.25 * s) { tx = g.rnd(-0.25, 0.25); ty = g.rnd(0.1, 0.8); }                     // באמצע
    else { tx = side * g.rnd(0.15 + 0.5 * s, 0.93); ty = g.rnd(0.05, 0.78 + 0.15 * s); }                     // לצד
    const want = g.rnd(0.55, 0.75 + 0.3 * (1 - s) * (1 - s));   // באזור הירוק; מתחיל לפעמים רוצה "חזק" מדי (ועף מעל)
    const press = Math.max(0.1, want * barT / 2 + (H.reaction() - H.typical - H.tail) * PRESS_K);
    return { x: tx + H.aim(0) * AIM_K, y: ty + H.aim(0) * AIM_K, press, p: barAt(press, barT) };
  }
  function humanOf(S, key, skill) { const HB = window.HumanBot; if (!S[key]) S[key] = new HB.Human(skill); return S[key]; }
  function cpuShot(g) {
    const S = g.s, HB = window.HumanBot;
    if (HB) {
      const k = humanKick(g, humanOf(S, 'cpuH', HB.Human.SKILLS[g.diff] ?? HB.Human.SKILLS[1]), BAR_T[1]);
      S.pendingShot = shotOf(g, Math.max(-1.15, Math.min(1.15, k.x)), Math.max(0.02, Math.min(1.15, k.y)), k.p);
      return;
    }
    const side = g.pick([-1, 1]);
    let tx, ty;
    if (Math.random() < CPU_MISS[g.diff]) {
      if (Math.random() < 0.5) { tx = side * g.rnd(1.04, 1.3); ty = g.rnd(0.1, 0.8); } else { tx = g.rnd(-0.8, 0.8); ty = g.rnd(1.06, 1.3); }
    } else if (Math.random() < 0.15) { tx = g.rnd(-0.25, 0.25); ty = g.rnd(0.1, 0.8); }
    else { tx = side * g.rnd(g.diff === 2 ? 0.55 : 0.35, 0.93); ty = g.rnd(0.05, g.diff === 2 ? 0.92 : 0.8); }
    S.pendingShot = { tx, ty, T: g.rnd(0.5, 0.68), slow: false };
  }

  function resolve(g) {
    const S = g.s, sh = S.shot, scored = sh.res === 'goal';
    S.kicks[S.turn].push(scored);
    S.res = sh.res;
    setPhase(g, 'result');
    const tc = TEAMS[S.turn];
    if (scored) {
      g.sfx('score'); g.noise({ filter: 'bandpass', f: 900, f2: 1400, dur: 1.1, vol: 0.12, q: 0.4 });
      g.burst(gsx(sh.tx), gsy(sh.ty), { n: 40, color: [tc.shirt, tc.trim, '#ffffff'], speed: 5, life: 50, gravity: 0.1 });
      g.shake(6); g.flash('#ffffff', 0.15);
    } else if (sh.res === 'save') { g.sfx('hit'); g.shake(5); }
    else if (sh.res === 'post') { g.tone({ type: 'triangle', f: 1240, dur: 0.5, vol: 0.2 }); g.tone({ type: 'sine', f: 1860, dur: 0.4, vol: 0.08 }); g.shake(4); }
    else g.sfx('error');
    g.after(1.7, () => {
      const w = decided(S);
      if (w < 0) { nextKick(g); return; }
      S.over = true;
      const a = goalsOf(S, 0), b = goalsOf(S, 1), text = teamName(g, 0) + ' ' + a + ' – ' + b + ' ' + teamName(g, 1);
      if (g.mode === '2p') g.end({ winner: teamName(g, w), score: null, text: a + ' – ' + b });
      else g.end({ result: w === 0 ? 'win' : 'lose', score: a, scoreLabel: g.t('goals'), text });
    });
  }

  function aimFromPtr(S, p) {
    S.aim.x = Math.max(-1.15, Math.min(1.15, (p.x - GX) / GW));
    S.aim.y = Math.max(0.02, Math.min(1.15, (GY - p.y) / GH));
  }
  function diveFromX(x) { return x < GX - 70 ? -1 : x > GX + 70 ? 1 : 0; }

  // ================= ציור =================
  function seededCrowd() {
    const r = GK.U.seeded(77), out = [];
    const cols = ['#ff6b6b', '#ffd23f', '#4fc3f7', '#81c784', '#ffffff', '#ba68c8', '#ff9f43', '#2f7de1', '#e2453c'];
    for (let row = 0; row < 7; row++) for (let i = 0; i < 46; i++) out.push({ x: i * 18 + (row % 2) * 9 + r() * 4 - 2, y: 70 + row * 26 + r() * 3, c: cols[Math.floor(r() * cols.length)], ph: r() * 6, s: 6 + r() * 2 });
    return out;
  }
  const CROWD = seededCrowd();
  function drawStadium(g, ctx, t, cheer) {
    const sk = ctx.createLinearGradient(0, 0, 0, 120);
    sk.addColorStop(0, '#0a1230'); sk.addColorStop(1, '#22305e');
    ctx.fillStyle = sk; ctx.fillRect(0, 0, W, 120);
    // פנסים
    for (const x of [60, 740]) {
      ctx.fillStyle = '#556'; ctx.fillRect(x - 3, 10, 6, 60);
      ctx.fillStyle = '#fffbe0'; g.rr(ctx, x - 26, 4, 52, 20, 4); ctx.fill();
      const lg = ctx.createRadialGradient(x, 14, 4, x, 14, 90);
      lg.addColorStop(0, 'rgba(255,250,210,.6)'); lg.addColorStop(1, 'rgba(255,250,210,0)');
      ctx.fillStyle = lg; ctx.fillRect(x - 90, -76, 180, 180);
    }
    // יציעים
    const st = ctx.createLinearGradient(0, 50, 0, 270);
    st.addColorStop(0, '#2a2f4a'); st.addColorStop(1, '#3d4566');
    ctx.fillStyle = st; ctx.fillRect(0, 54, W, 220);
    for (const p of CROWD) {
      const jump = cheer > 0 ? Math.abs(Math.sin(t * 9 + p.ph)) * 6 * cheer : Math.sin(t * 2 + p.ph) * 0.8;
      ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s * 0.6, p.y - jump + 4, p.s * 1.2, 9);
      ctx.fillStyle = '#f1c9a5'; ctx.beginPath(); ctx.arc(p.x, p.y - jump, p.s * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    // שלטים
    const boards = ['#2f7de1', '#ffd23f', '#e2453c', '#38c172', '#9b59b6'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = boards[i % boards.length]; ctx.fillRect(i * 100, 262, 100, 30);
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath(); ctx.arc(i * 100 + 30, 277, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(i * 100 + 46, 272, 40, 4); ctx.fillRect(i * 100 + 46, 280, 28, 4);
    }
    // דשא
    const gr = ctx.createLinearGradient(0, 292, 0, H);
    gr.addColorStop(0, '#3e9a3e'); gr.addColorStop(1, '#2e7d32');
    ctx.fillStyle = gr; ctx.fillRect(0, 292, W, H - 292);
    for (let i = 0; i < 9; i++) {
      const y0 = 292 + Math.pow(i / 9, 1.6) * 308, y1 = 292 + Math.pow((i + 0.5) / 9, 1.6) * 308;
      ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(0, y0, W, y1 - y0);
    }
    // קווים
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, GY); ctx.lineTo(W, GY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(GX - 250, GY); ctx.lineTo(GX - 290, GY + 50); ctx.lineTo(GX + 290, GY + 50); ctx.lineTo(GX + 250, GY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-60, 470); ctx.lineTo(W + 60, 470); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(SPOT.x, SPOT.y + 12, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  function drawGoal(g, ctx, net) {
    const L = gsx(-1), R = gsx(1), T = gsy(1);
    const bL = L + 34, bR = R - 34, bT = T + 28, bB = GY - 18;
    // רשת: אחורה
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(R, T); ctx.lineTo(bR, bT); ctx.lineTo(bL, bT); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
    const bulge = (x, y) => {
      if (!net) return [x, y];
      const d = Math.hypot(x - net.x, y - net.y), k = Math.max(0, 1 - d / 90) * net.a;
      return [x + (x - net.x) * 0.0 , y + k * 14];
    };
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) { const x = bL + (bR - bL) * i / 14; let [a, b] = bulge(x, bT); ctx.moveTo(a, b); [a, b] = bulge(x, bB); ctx.lineTo(a, b); }
    for (let j = 0; j <= 8; j++) { const y = bT + (bB - bT) * j / 8; let [a, b] = bulge(bL, y); ctx.moveTo(a, b); [a, b] = bulge(bR, y); ctx.lineTo(a, b); }
    for (let j = 0; j <= 8; j++) { const y = bT + (bB - bT) * j / 8, yf = T + (GY - T) * j / 8; ctx.moveTo(L, yf); ctx.lineTo(bL, y); ctx.moveTo(R, yf); ctx.lineTo(bR, y); }
    for (let i = 0; i <= 14; i++) { const x = bL + (bR - bL) * i / 14, xf = L + (R - L) * i / 14; ctx.moveTo(xf, T); ctx.lineTo(x, bT); }
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bL, bB); ctx.lineTo(L, GY); ctx.moveTo(bR, bB); ctx.lineTo(R, GY); ctx.stroke();
  }
  function drawPosts(ctx) {
    const L = gsx(-1), R = gsx(1), T = gsy(1);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(L + 4, GY + 2); ctx.lineTo(L + 4, T + 4); ctx.lineTo(R + 4, T + 4); ctx.lineTo(R + 4, GY + 2); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(L, GY); ctx.lineTo(L, T); ctx.lineTo(R, T); ctx.lineTo(R, GY); ctx.stroke();
    ctx.strokeStyle = '#d9dde8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(L + 3, GY); ctx.lineTo(L + 3, T + 3); ctx.lineTo(R - 3, T + 3); ctx.stroke();
    ctx.lineCap = 'butt';
  }
  // שוער מקדימה. dx,dy הזזה, rot סיבוב, k גודל
  function drawKeeper(g, ctx, x, y, rot, team, arms, t) {
    const T = TEAMS[team];
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; if (Math.abs(rot) < 0.2) { ctx.beginPath(); ctx.ellipse(0, 4, 34, 7, 0, 0, Math.PI * 2); ctx.fill(); }
    // רגליים
    ctx.strokeStyle = T.skin; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-10, -34); ctx.lineTo(-16, -4); ctx.moveTo(10, -34); ctx.lineTo(16, -4); ctx.stroke();
    ctx.strokeStyle = '#222'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-16, -8); ctx.lineTo(-18, -2); ctx.moveTo(16, -8); ctx.lineTo(18, -2); ctx.stroke();
    ctx.fillStyle = T.shorts; g.rr(ctx, -18, -46, 36, 16, 4); ctx.fill();
    // גוף (חולצת שוער מנוגדת)
    const shirt = team === 0 ? '#38c172' : '#ff9f1a';
    ctx.fillStyle = shirt; g.rr(ctx, -20, -86, 40, 44, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-20, -70, 40, 6);
    // ידיים
    const up = arms;          // 0 = מוכן, 1 = למעלה
    ctx.strokeStyle = shirt; ctx.lineWidth = 9;
    const ay = -80 + (1 - up) * 22, ax = 34 + up * 6;
    ctx.beginPath(); ctx.moveTo(-16, -80); ctx.lineTo(-ax, ay - up * 34); ctx.moveTo(16, -80); ctx.lineTo(ax, ay - up * 34); ctx.stroke();
    ctx.fillStyle = '#f5f5f5'; ctx.strokeStyle = '#bbb'; ctx.lineWidth = 2;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * ax, ay - up * 34, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    // ראש
    ctx.fillStyle = T.skin; ctx.beginPath(); ctx.arc(0, -100, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = T.hair; ctx.beginPath(); ctx.arc(0, -104, 15, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-5, -100, 2, 0, Math.PI * 2); ctx.arc(5, -100, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a3b2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -96, 5, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.restore();
  }
  // בועט מאחור
  function drawKicker(g, ctx, x, y, team, run, kick) {
    const T = TEAMS[team];
    ctx.save(); ctx.translate(x, y);
    const sw = Math.sin(run * 14) * 10;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 6, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = T.skin; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-12, -46); ctx.lineTo(-14 - sw * 0.4, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -46); ctx.lineTo(14 + sw * 0.4 + kick * 18, -6 - kick * 26); ctx.stroke();
    ctx.strokeStyle = T.trim; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(-14 - sw * 0.4, -20); ctx.lineTo(-14 - sw * 0.4, -6); ctx.moveTo(14 + sw * 0.4 + kick * 14, -20 - kick * 18); ctx.lineTo(14 + sw * 0.4 + kick * 18, -6 - kick * 26); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.ellipse(-14 - sw * 0.4, -2, 9, 6, 0, 0, Math.PI * 2); ctx.ellipse(14 + sw * 0.4 + kick * 18, -2 - kick * 26, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = T.shorts; g.rr(ctx, -24, -62, 48, 22, 6); ctx.fill();
    ctx.fillStyle = T.shirt; g.rr(ctx, -27, -118, 54, 60, 14); ctx.fill();
    ctx.fillStyle = T.trim; ctx.fillRect(-27, -76, 54, 5);
    g.text(ctx, String(7 + team * 3), 0, -96, { size: 26, weight: 900, color: T.trim, dir: 'ltr' });
    ctx.strokeStyle = T.shirt; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(-22, -108); ctx.lineTo(-40 + sw, -76); ctx.moveTo(22, -108); ctx.lineTo(40 - sw, -76); ctx.stroke();
    ctx.fillStyle = T.skin; ctx.beginPath(); ctx.arc(-40 + sw, -74, 6, 0, Math.PI * 2); ctx.arc(40 - sw, -74, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = T.skin; ctx.beginPath(); ctx.arc(0, -134, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = T.hair; ctx.beginPath(); ctx.arc(0, -136, 18, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
    ctx.restore();
  }
  function drawBall(ctx, x, y, r, spin) {
    ctx.save(); ctx.translate(x, y);
    const gr = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#c9ced8');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(spin);
    ctx.fillStyle = '#2b2f3a';
    const pent = (cx, cy, s) => { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; ctx.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s); } ctx.closePath(); ctx.fill(); };
    pent(0, 0, r * 0.3);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; pent(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.2); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  }
  function drawBoard(g, ctx, S) {
    const x0 = 250, y0 = 6;
    ctx.fillStyle = 'rgba(8,12,30,.78)'; g.rr(ctx, x0, y0, 300, 62, 12); ctx.fill();
    for (let i = 0; i < 2; i++) {
      const y = y0 + 18 + i * 26, T = TEAMS[i];
      ctx.fillStyle = T.shirt; g.rr(ctx, x0 + 10, y - 9, 18, 18, 4); ctx.fill();
      ctx.fillStyle = T.trim; ctx.fillRect(x0 + 10, y - 2, 18, 4);
      const ks = S.kicks[i], n = Math.max(5, ks.length), start = Math.max(0, n - 8);
      for (let k = start; k < n; k++) {
        const cx = x0 + 46 + (k - start) * 22;
        ctx.beginPath(); ctx.arc(cx, y, 8, 0, Math.PI * 2);
        if (k < ks.length) { ctx.fillStyle = ks[k] ? '#38c172' : '#e2453c'; ctx.fill(); g.text(ctx, ks[k] ? '✓' : '✕', cx, y + 1, { size: 11, weight: 900, color: '#fff' }); }
        else { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.stroke(); }
      }
      g.text(ctx, String(goalsOf(S, i)), x0 + 282, y + 1, { size: 22, weight: 900, color: '#fff', dir: 'ltr' });
    }
  }
  function drawPowerBar(g, ctx, p, t) {
    const x = 680, y = 360, h = 200;
    ctx.fillStyle = 'rgba(0,0,0,.45)'; g.rr(ctx, x - 6, y - 6, 40, h + 12, 10); ctx.fill();
    const gr = ctx.createLinearGradient(0, y + h, 0, y);
    gr.addColorStop(0, '#ffd23f'); gr.addColorStop(0.45, '#38c172'); gr.addColorStop(0.8, '#38c172'); gr.addColorStop(0.85, '#ff9f1a'); gr.addColorStop(1, '#e2453c');
    ctx.fillStyle = gr; g.rr(ctx, x, y, 28, h, 6); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.strokeRect(x, y + h * (1 - 0.8), 28, h * 0.35);
    const py = y + h * (1 - p);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(x - 14, py - 8); ctx.lineTo(x - 2, py); ctx.lineTo(x - 14, py + 8); ctx.fill();
    ctx.fillRect(x - 2, py - 2, 32, 4);
  }

  // מקום הכדור בזמן המעוף
  function ballPos(S, now) {
    const sh = S.shot;
    if (!sh) return { x: SPOT.x, y: SPOT.y, r: 18, sx: SPOT.x, sy: SPOT.y + 14 };
    let u = (now - sh.t0) / sh.T;
    const tx = gsx(sh.tx), ty = gsy(sh.ty);
    if (u <= 1) {
      const e = u;
      const x = SPOT.x + (tx - SPOT.x) * e, gy = SPOT.y + (GY - SPOT.y) * e;
      const y = gy - (gy - ty) * e - Math.sin(Math.PI * e) * 26 * (1 - sh.ty * 0.5);
      return { x, y, r: 18 - 9 * e, sx: x, sy: gy + 6, e };
    }
    const k = Math.min(1.5, u - 1);
    if (sh.res === 'goal') return { x: tx + (tx - GX) * 0.08 * Math.min(1, k * 3), y: ty + Math.min(1, k * 3) * 10 + Math.max(0, k - 0.3) * 30, r: 9 - Math.min(1, k * 3) * 1.5, sx: tx, sy: GY - 14, e: 1 };
    if (sh.res === 'save') { const dir = Math.sign(sh.tx - (S.dive || 0) * 0.6) || 1; return { x: tx + dir * k * 260, y: ty + k * 160 - Math.sin(Math.min(1, k * 1.5) * Math.PI) * 60, r: 9 + k * 6, sx: tx + dir * k * 260, sy: GY + k * 190, e: 1 }; }
    if (sh.res === 'post') return { x: tx - Math.sign(sh.tx || 1) * k * 140, y: ty + k * 200 - Math.sin(Math.min(1, k * 1.5) * Math.PI) * 50, r: 9 + k * 5, sx: tx - Math.sign(sh.tx || 1) * k * 140, sy: GY + k * 210, e: 1 };
    return { x: tx + (tx - GX) * k * 0.6, y: ty - k * 80, r: 9 - k * 4, sx: tx, sy: GY, e: 1 };
  }
  function keeperPose(g, S, now) {
    let x = GX, y = GY + 4, rot = 0, arms = 0;
    const ready = S.phase === 'aim' || S.phase === 'power' || S.phase === 'runup' || S.phase === 'kick' || S.phase === 'secret';
    if (ready) { x += Math.sin(now * 3) * 14; arms = 0.15; }
    if (S.shot) {
      const d = S.dive || 0, u = Math.min(1, Math.max(0, (now - S.shot.t0 - 0.06) / Math.max(0.3, S.shot.T * 0.85)));
      const e = 1 - Math.pow(1 - u, 2);
      if (d === 0) { y -= Math.sin(Math.min(1, e) * Math.PI) * 30; arms = e; }
      else { x += d * 150 * e; y -= Math.sin(e * Math.PI * 0.8) * 46; rot = d * 1.25 * e; arms = 1; }
    }
    return { x, y, rot, arms };
  }

  // הבוט הישן לבדיקות (אם אין HumanBot): מכוון, עוצר את הכוח בטווח סביר ובוחר צד לשוער — דרך אותם מצבים של השחקן
  function oldBot(g) {
    const S = g.s;
    if (++S.botT < 20) return;
    if (S.phase === 'aim') {
      if (!S.botAim) S.botAim = { x: g.rnd(-0.9, 0.9), y: g.rnd(0.1, 0.85) };
      const dx = S.botAim.x - S.aim.x, dy = S.botAim.y - S.aim.y;
      S.aim.x += Math.max(-0.03, Math.min(0.03, dx)); S.aim.y += Math.max(-0.03, Math.min(0.03, dy));
      if (Math.abs(dx) < 0.03 && Math.abs(dy) < 0.03) { S.botAim = null; S.botT = 0; setPhase(g, 'power'); S.power = 0; S.pdir = 1; }
    } else if (S.phase === 'power') {
      if (S.power > 0.5 && S.power < 0.82 && Math.random() < 0.2) { S.botT = 0; humanShot(g); }
    } else if (S.phase === 'runup' && S.choice === null) { S.choice = g.pick([-1, 0, 1]); }
    else if (S.phase === 'secret') { S.choice = g.pick([-1, 0, 1]); S.botT = 0; setPhase(g, 'aim'); }
  }

  GK.register('penalty-kick', {
    w: W, h: H, bg: '#1d2a4a', accent: '#ffd23f',
    modes: ['cpu', '2p'],
    diffs: true,
    diffModes: ['cpu'],
    text: TEXT,

    init(g) {
      g.s = { kicks: [[], []], turn: 0, phase: 'intro', pt: 0, aim: { x: 0, y: 0.45 }, power: 0, pdir: 1, shot: null, dive: null, choice: null, res: null,
        sudden: false, over: false, drag: false, pendingShot: null, botT: 0, botAim: null, cheer: 0 };
      if (!g.demo) g.after(0.6, () => nextKick(g));
    },

    step(g) {
      const S = g.s, now = g.time, el = now - S.pt;
      S.cheer = Math.max(0, S.cheer - 0.01);
      if (S.phase === 'aim' && !S.over) {
        const a = g.axis();
        S.aim.x = Math.max(-1.15, Math.min(1.15, S.aim.x + a.x * 0.022));
        S.aim.y = Math.max(0.02, Math.min(1.15, S.aim.y - a.y * 0.022));
        if (g.hit('Space') || g.hit('Enter')) { setPhase(g, 'power'); S.power = 0; S.pdir = 1; g.sfx('click'); }
      } else if (S.phase === 'power') {
        const sp = 2 / (BAR_T[g.mode === '2p' ? 1 : g.diff] * 60);
        S.power += S.pdir * sp;
        if (S.power >= 1) { S.power = 1; S.pdir = -1; } else if (S.power <= 0) { S.power = 0; S.pdir = 1; }
        if (g.hit('Space') || g.hit('Enter')) humanShot(g);
      } else if (S.phase === 'kick') {
        if (el >= 0.38) { const p = S.pendingShot; shoot(g, p.tx, p.ty, p.T, p.slow); }
      } else if (S.phase === 'secret') {
        const d = g.hit('ArrowLeft') || g.hit('KeyA') ? -1 : g.hit('ArrowRight') || g.hit('KeyD') ? 1 : g.hit('ArrowDown') || g.hit('ArrowUp') || g.hit('KeyS') || g.hit('KeyW') || g.hit('Space') || g.hit('Enter') ? 0 : null;
        if (d !== null && el > 0.3) { S.choice = d; g.sfx('place'); g.msg(g.t('chosen'), 700); setPhase(g, 'aim'); }
      } else if (S.phase === 'runup') {
        const d = g.hit('ArrowLeft') || g.hit('KeyA') ? -1 : g.hit('ArrowRight') || g.hit('KeyD') ? 1 : g.hit('ArrowDown') || g.hit('ArrowUp') || g.hit('KeyS') || g.hit('KeyW') || g.hit('Space') ? 0 : null;
        if (d !== null) { S.choice = d; g.sfx('move'); }
        if (!S.pendingShot) cpuShot(g);
        const runT = [2.1, 1.8, 1.5][g.diff];
        if (el >= runT) { const p = S.pendingShot; shoot(g, p.tx, p.ty, p.T, p.slow); }
      } else if (S.phase === 'fly') {
        const sh = S.shot;
        if (now - sh.t0 >= sh.T && !S.res) { if (sh.res === 'goal') S.cheer = 1; resolve(g); }
      }
      const a = goalsOf(S, 0), b = goalsOf(S, 1);
      g.hud([[teamName(g, 0), a, TEAMS[0].shirt], [teamName(g, 1), b, '#ff8c84']]);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (S.over) return;
      if (S.phase === 'aim') {
        if (type === 'down') { S.drag = true; aimFromPtr(S, p); }
        else if (type === 'move' && S.drag) aimFromPtr(S, p);
        else if (type === 'up' && S.drag) { S.drag = false; aimFromPtr(S, p); setPhase(g, 'power'); S.power = 0; S.pdir = 1; g.sfx('click'); }
      } else if (S.phase === 'power' && type === 'down' && g.time - S.pt > 0.15) humanShot(g);
      else if (S.phase === 'runup' && type === 'down') { S.choice = diveFromX(p.x); g.sfx('move'); }
      else if (S.phase === 'secret' && type === 'down' && g.time - S.pt > 0.3) { S.choice = p.x < 290 ? -1 : p.x > 510 ? 1 : 0; g.sfx('place'); g.msg(g.t('chosen'), 700); setPhase(g, 'aim'); }
    },

    // בוט לבדיקות (GK.bot): "אדם רגיל" (HumanBot ברמה 0.6) בכיסא של השחקן — בועט כמו המחשב (אותה בעיטה של בן אדם)
    // דרך אותם מצבים של השחקן, וכשוער מנחש צד לפני הבעיטה (כמו שחקן, שלא רואה לאן הבעיטה תלך)
    bot(g) {
      const S = g.s, HB = window.HumanBot;
      if (S.over) return;
      if (!HB) { oldBot(g); return; }
      const H = humanOf(S, 'botH', 0.6), el = g.time - S.pt;
      if (S.phase === 'aim') {
        if (!S.botAim) { S.botAim = humanKick(g, H, barTOf(g)); S.botAim.x = Math.max(-1.15, Math.min(1.15, S.botAim.x)); S.botAim.y = Math.max(0.02, Math.min(1.15, S.botAim.y)); }
        const dx = S.botAim.x - S.aim.x, dy = S.botAim.y - S.aim.y;
        S.aim.x += Math.max(-0.03, Math.min(0.03, dx)); S.aim.y += Math.max(-0.03, Math.min(0.03, dy));
        if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6 && el > 0.3) { setPhase(g, 'power'); S.power = 0; S.pdir = 1; }
      } else if (S.phase === 'power' && S.botAim) {
        if (el >= S.botAim.press) { S.botAim = null; g.hits.add('Space'); }
      } else if (S.phase === 'runup' && S.choice === null) { S.choice = g.pick([-1, 0, 1]); }
      else if (S.phase === 'secret') { S.choice = g.pick([-1, 0, 1]); setPhase(g, 'aim'); }
    },

    draw(g, ctx) {
      const S = g.s, now = g.demo ? performance.now() / 1000 : g.time;
      drawStadium(g, ctx, now, S.cheer);
      const sh = S.shot;
      let net = null;
      if (sh && sh.res === 'goal' && now - sh.t0 > sh.T) net = { x: gsx(sh.tx), y: gsy(sh.ty), a: Math.max(0, 1 - (now - sh.t0 - sh.T) * 1.2) };
      drawGoal(g, ctx, net);
      const keepTeam = 1 - S.turn;
      const kp = keeperPose(g, S, now);
      const b = ballPos(S, now);
      const behind = sh && now - sh.t0 > sh.T && sh.res === 'goal';
      if (behind) drawBall(ctx, b.x, b.y, b.r, now * 8);
      // צל הכדור
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(b.sx, b.sy, b.r * 0.9, b.r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      drawPosts(ctx);
      drawKeeper(g, ctx, kp.x, kp.y, kp.rot, keepTeam, kp.arms, now);
      // סימן הכוונה
      if ((S.phase === 'aim' || S.phase === 'power') && !S.over) {
        const ax = gsx(S.aim.x), ay = gsy(S.aim.y), pulse = 1 + Math.sin(now * 8) * 0.08;
        ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(ax, ay, 16 * pulse, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ax - 24, ay); ctx.lineTo(ax - 8, ay); ctx.moveTo(ax + 8, ay); ctx.lineTo(ax + 24, ay); ctx.moveTo(ax, ay - 24); ctx.lineTo(ax, ay - 8); ctx.moveTo(ax, ay + 8); ctx.lineTo(ax, ay + 24); ctx.stroke();
        ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(255,210,63,.45)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(SPOT.x, SPOT.y); ctx.quadraticCurveTo((SPOT.x + ax) / 2, (SPOT.y + ay) / 2 - 30, ax, ay); ctx.stroke(); ctx.setLineDash([]);
      }
      // בחירת השוער (רק כשהשחקן בוחר בגלוי)
      if (S.phase === 'runup' && human(g, 'keep')) {
        for (const d of [-1, 0, 1]) {
          const cx = GX + d * GW * 0.62, on = S.choice === d;
          ctx.fillStyle = on ? 'rgba(255,210,63,.35)' : 'rgba(255,255,255,.08)';
          g.rr(ctx, cx - 50, GY - GH + 10, 100, GH - 14, 12); ctx.fill();
          g.text(ctx, d < 0 ? '←' : d > 0 ? '→' : '↓', cx, GY + 30, { size: 30, weight: 900, color: on ? '#ffd23f' : 'rgba(255,255,255,.7)' });
        }
      }
      // הבועט והכדור
      const kickTeam = S.turn;
      let kx = SPOT.x - 70, ky = SPOT.y + 64, run = 0, kick = 0;
      if (S.phase === 'kick' || (S.phase === 'runup' && now - S.pt > [2.1, 1.8, 1.5][g.diff] - 0.38)) {
        const u = Math.min(1, (S.phase === 'kick' ? now - S.pt : now - S.pt - ([2.1, 1.8, 1.5][g.diff] - 0.38)) / 0.38);
        kx = SPOT.x - 120 + u * 92; ky = SPOT.y + 100 - u * 40; run = now; kick = u > 0.7 ? (u - 0.7) / 0.3 : 0;
      } else if (S.phase === 'runup') { kx = SPOT.x - 120; ky = SPOT.y + 100; }
      else if (sh) { kx = SPOT.x - 28; ky = SPOT.y + 60; kick = Math.max(0, 1 - (now - sh.t0) * 2); }
      if (sh) { drawKicker(g, ctx, kx, ky, kickTeam, run, kick); if (!behind) drawBall(ctx, b.x, b.y, b.r, now * 14); }
      else { drawBall(ctx, b.x, b.y, b.r, 0); drawKicker(g, ctx, kx, ky, kickTeam, run, kick); }
      if (S.phase === 'power') drawPowerBar(g, ctx, S.power, now);
      drawBoard(g, ctx, S);
      // הוראות
      let hint = '';
      if (S.phase === 'aim') hint = g.touch ? g.t('aimT') : g.t('aim');
      else if (S.phase === 'power') hint = g.t('power');
      else if (S.phase === 'runup' && human(g, 'keep')) hint = g.touch ? g.t('diveT') : g.t('dive');
      if (hint && !S.over) {
        ctx.fillStyle = 'rgba(0,0,0,.55)'; g.rr(ctx, 230, 76, 340, 36, 12); ctx.fill();
        g.text(ctx, hint, 400, 95, { size: 20, weight: 800, color: '#fff', maxW: 320 });
      }
      if (S.phase === 'secret') {
        ctx.fillStyle = 'rgba(10,16,40,.88)'; ctx.fillRect(0, 0, W, H);
        g.text(ctx, g.t('secret', { name: teamName(g, 1 - S.turn) }), 400, 200, { size: 32, weight: 900, color: '#ffd23f', maxW: 760 });
        g.text(ctx, g.t('secret2'), 400, 250, { size: 22, weight: 700, color: '#fff' });
        for (const d of [-1, 0, 1]) {
          const cx = 400 + d * 220;
          ctx.fillStyle = 'rgba(255,255,255,.1)'; g.rr(ctx, cx - 90, 320, 180, 150, 20); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 2; ctx.stroke();
          g.text(ctx, d < 0 ? '←' : d > 0 ? '→' : '↓', cx, 395, { size: 60, weight: 900, color: '#fff' });
        }
      }
      // תוצאה
      if (S.phase === 'result' && S.res) {
        const k = Math.min(1, (now - S.pt) * 4);
        const col = S.res === 'goal' ? '#ffd23f' : S.res === 'save' ? '#4fc3f7' : '#ff8c84';
        g.text(ctx, g.t(S.res), 400, 230, { size: 70 * (0.6 + 0.4 * g.ease.back(k)), weight: 900, color: col, stroke: 'rgba(0,0,0,.7)', strokeW: 8 });
      }
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / W, h / H);
      drawStadium(k, ctx, 1.2, 0.8);
      drawGoal(k, ctx, { x: gsx(0.75), y: gsy(0.7), a: 0.8 });
      drawPosts(ctx);
      drawKeeper(k, ctx, GX - 120, GY - 30, -1.1, 1, 1, 0);
      drawBall(ctx, gsx(0.72), gsy(0.72), 11, 0.6);
      for (let i = 0; i < 10; i++) { const u = i / 10; ctx.globalAlpha = 0.1 + u * 0.4; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(SPOT.x + (gsx(0.72) - SPOT.x) * u, SPOT.y + (gsy(0.72) - SPOT.y) * u - Math.sin(u * Math.PI) * 30, 4 + u * 4, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
      drawKicker(k, ctx, SPOT.x - 30, SPOT.y + 64, 0, 0, 1);
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; ctx.fillStyle = ['#ffd23f', '#2f7de1', '#fff'][i % 3]; ctx.beginPath(); ctx.arc(gsx(0.72) + Math.cos(a) * 50, gsy(0.72) + Math.sin(a) * 40, 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    },
  });
})();
