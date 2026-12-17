// ============================================================
//  כבשי הטחנה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  "טחנה" (תשע אבנים) בתחפושת של חווה: כל צד מניח 9 כבשים, שלוש בשורה = טחנה, והכבשה של היריב קופצת לדיר.
//  אחרי שכולן על הלוח מזיזים לנקודה שכנה; עם 3 כבשים קופצים לכל מקום. נגד המחשב (מינימקס, 3 רמות) או 2 שחקנים.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const OFF = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  const CX = 400, CY = 324, U = 72;
  const QUIET_DRAW = 60;           // כל כך הרבה מהלכים בלי טחנה = תיקו

  // ---------- הלוח: 24 נקודות בשלושה ריבועים ----------
  const PT = [], ADJ = [], MILLS = [], MOF = [];
  for (let r = 0; r < 3; r++) for (let p = 0; p < 8; p++) PT.push({ x: CX + OFF[p][0] * (3 - r) * U, y: CY + OFF[p][1] * (3 - r) * U });
  for (let i = 0; i < 24; i++) { ADJ.push([]); MOF.push([]); }
  for (let r = 0; r < 3; r++) for (let p = 0; p < 8; p++) {
    const i = r * 8 + p;
    ADJ[i].push(r * 8 + (p + 1) % 8, r * 8 + (p + 7) % 8);
    if (p % 2) { if (r > 0) ADJ[i].push(i - 8); if (r < 2) ADJ[i].push(i + 8); }
  }
  for (let r = 0; r < 3; r++) for (let p = 0; p < 8; p += 2) MILLS.push([r * 8 + p, r * 8 + p + 1, r * 8 + (p + 2) % 8]);
  for (let p = 1; p < 8; p += 2) MILLS.push([p, 8 + p, 16 + p]);
  MILLS.forEach((m, k) => m.forEach(i => MOF[i].push(k)));
  const isAdj = (a, b) => ADJ[a].includes(b);

  // ---------- חוקים ----------
  function newPos() { return { b: new Int8Array(24), hand: [0, 9, 9], cnt: [0, 0, 0], turn: 1, quiet: 0 }; }
  function inMill(b, i, p) {
    for (const k of MOF[i]) { const m = MILLS[k]; if (b[m[0]] === p && b[m[1]] === p && b[m[2]] === p) return true; }
    return false;
  }
  function removable(b, op) {
    const all = [], free = [];
    for (let i = 0; i < 24; i++) if (b[i] === op) { all.push(i); if (!inMill(b, i, op)) free.push(i); }
    return free.length ? free : all;
  }
  const flying = (P, p) => P.hand[p] === 0 && P.cnt[p] === 3;
  function stepsOf(P, p) {   // [from, to] בלי ההסרה
    const b = P.b, out = [];
    if (P.hand[p] > 0) { for (let i = 0; i < 24; i++) if (!b[i]) out.push([-1, i]); return out; }
    const fly = flying(P, p);
    for (let f = 0; f < 24; f++) {
      if (b[f] !== p) continue;
      if (fly) { for (let t = 0; t < 24; t++) if (!b[t]) out.push([f, t]); }
      else for (const t of ADJ[f]) if (!b[t]) out.push([f, t]);
    }
    return out;
  }
  function genMoves(P) {
    const me = P.turn, op = 3 - me, b = P.b, out = [];
    for (const [f, t] of stepsOf(P, me)) {
      if (f >= 0) b[f] = 0;
      b[t] = me;
      if (inMill(b, t, me)) for (const r of removable(b, op)) out.push([f, t, r]);
      else out.push([f, t, -1]);
      b[t] = 0;
      if (f >= 0) b[f] = me;
    }
    return out;
  }
  function apply(P, m) {
    const me = P.turn, op = 3 - me, q = P.quiet;
    if (m[0] < 0) { P.hand[me]--; P.cnt[me]++; } else P.b[m[0]] = 0;
    P.b[m[1]] = me;
    if (m[2] >= 0) { P.b[m[2]] = 0; P.cnt[op]--; P.quiet = 0; } else P.quiet++;
    P.turn = op;
    return q;
  }
  function undo(P, m, q) {
    const op = P.turn, me = 3 - op;
    P.turn = me; P.quiet = q;
    if (m[2] >= 0) { P.b[m[2]] = op; P.cnt[op]++; }
    P.b[m[1]] = 0;
    if (m[0] < 0) { P.hand[me]++; P.cnt[me]--; } else P.b[m[0]] = me;
  }
  const total = (P, p) => P.hand[p] + P.cnt[p];
  function canMove(P, p) {
    if (P.hand[p] > 0 || flying(P, p)) return true;
    for (let f = 0; f < 24; f++) if (P.b[f] === p) for (const t of ADJ[f]) if (!P.b[t]) return true;
    return false;
  }

  // ---------- המחשב: אלפא-בטא עם תקציב צמתים ----------
  const WIN = 100000;
  function evaluate(P, me) {
    const op = 3 - me, b = P.b;
    let s = (total(P, me) - total(P, op)) * 120;
    for (const m of MILLS) {
      let a = 0, o = 0;
      for (let k = 0; k < 3; k++) { const v = b[m[k]]; if (v === me) a++; else if (v === op) o++; }
      if (!o) s += a === 2 ? 14 : a === 3 ? 6 : a === 1 ? 1 : 0;
      else if (!a) s -= o === 2 ? 17 : o === 3 ? 6 : o === 1 ? 1 : 0;
    }
    if (!P.hand[me] && !P.hand[op]) {
      let mob = 0;
      for (let i = 0; i < 24; i++) if (b[i]) for (const t of ADJ[i]) if (!b[t]) mob += b[i] === me ? 1 : -1;
      if (!flying(P, me) && !flying(P, op)) s += mob * 4;
    }
    return s;
  }
  function order(ms) { return ms.sort((a, b) => (b[2] >= 0) - (a[2] >= 0)); }
  // חיפוש כמחולל (generator): עוצר כל כמה מאות צמתים, כך שהמחשבה מתפזרת על כמה פריימים והמסך לא קופא
  function* search(P, opt, rnd, out) {
    let nodes = 0, abort = false, rootKey = 0;
    const me = P.turn;
    function* nm(d, a, bt, ply) {
      if (++nodes > opt.nodes) { abort = true; return 0; }
      if ((nodes & 511) === 0) yield 0;
      const side = P.turn;
      if (total(P, side) < 3) return -(WIN - ply);
      if (!canMove(P, side)) return -(WIN - ply);
      if (P.quiet >= QUIET_DRAW) return 0;
      if (d <= 0) { let v = evaluate(P, side); if (opt.noise) v += (rnd() - 0.5) * opt.noise; return v; }
      let ms = genMoves(P);
      if (opt.hide && side !== me) { const vis = ms.filter(m => m[2] < 0 || !opt.hide(m, rootKey)); if (vis.length) ms = vis; }
      ms = order(ms);
      let best = -Infinity;
      for (const m of ms) {
        const q = apply(P, m);
        const v = -(yield* nm(d - 1, -bt, -a, ply + 1));
        undo(P, m, q);
        if (abort) return 0;
        if (v > best) best = v;
        if (v > a) a = v;
        if (a >= bt) break;
      }
      return best;
    }
    let root = opt.root ? opt.root.slice() : genMoves(P);
    for (let i = root.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = root[i]; root[i] = root[j]; root[j] = t; }
    root = order(root);
    out.move = root[0];
    for (let depth = 1; depth <= opt.depth; depth++) {
      let a = -Infinity, cur = null;
      const scored = [];
      for (const m of root) {
        rootKey = (m[0] + 1) * 32 + m[1];
        const q = apply(P, m);
        const v = -(yield* nm(depth - 1, -Infinity, -a, 1));
        undo(P, m, q);
        if (abort) break;
        scored.push([v, m]);
        if (v > a) { a = v; cur = m; }
      }
      if (abort) break;
      if (cur) out.move = cur;
      scored.sort((x, y) => y[0] - x[0]);
      root = scored.map(x => x[1]);
      if (a >= WIN - 50) break;
    }
  }
  // כיול לילדים: random = סיכוי למהלך אקראי לגמרי (פספוס), noise = רעש בהערכה. קל לא רואה טחנה של היריב (עומק 1),
  // בינוני רואה מהלך אחד קדימה, קשה שניים — ועדיין טועה לפעמים, כדי שילד מרוכז יוכל לנצח
  const LEVELS = [
    { depth: 1, noise: 120, random: 0.27, nodes: 3000 },
    { depth: 2, noise: 100, random: 0.43, nodes: 9000 },
    { depth: 3, noise: 50, random: 0.4, nodes: 20000 },
  ];
  // מתחיל מחשבה: מחזיר { out, gen } — מריצים gen.next() פעם בפריים עד שהוא נגמר; התשובה ב-out.move
  function cpuPlan(P, diff) {
    const L = LEVELS[diff], out = { move: null };
    const ms = genMoves(P);
    if (Math.random() < L.random) { out.move = ms[Math.floor(Math.random() * ms.length)]; return { out, gen: null }; }
    const copy = { b: Int8Array.from(P.b), hand: P.hand.slice(), cnt: P.cnt.slice(), turn: P.turn, quiet: P.quiet };
    return { out, gen: search(copy, L, Math.random, out) };
  }

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק (HumanBot.Human.SKILLS[g.diff]).
  // זמן מחשבה: H.ponder(מספר המהלכים) — זה הזמן שהוא חושב על המסך. במקום מהלך אקראי הוא טועה כמו אדם:
  // דבר קיים בשבילו רק אם שם לב אליו לפני שסיים לחשוב — זמן אקראי שממוצעו H.glance × look × המרחק (בקווים על הלוח)
  // מהמקום שבו העיניים שלו: הכבשה שהיריב הזיז עכשיו והכבשה שהוא הזיז. view = המהלכים שלו שהוא בכלל שוקל (לפי
  // המשבצת שאליה הולכים; תמיד לפחות הראשון), look = טחנה שהיריב יכול לסגור אחרי המהלך שלו — אם לא שם לב, בחיפוש
  // הוא חושב שהיריב לא יסגור אותה. depth = כמה מהלכים קדימה, noise = עין לא מדויקת. אם human.js חסר — cpuPlan הרגיל.
  // נמדד מול ילד-מדמה Human(0.6) (tools/hb-c/mill.js): הילד מנצח קל ~74%, בינוני ~52%, קשה ~29%
  const HLEVELS = [
    { depth: 1, view: 0.65, look: 1.7, noise: 120, nodes: 3000 },
    { depth: 2, view: 0.78, look: 1.35, noise: 100, nodes: 9000 },
    { depth: 3, view: 0.85, look: 1.3, noise: 80, nodes: 20000 },
  ];
  // מרחק בקווים בין שתי נקודות (BFS על הלוח הריק)
  const GD = [];
  for (let s = 0; s < 24; s++) {
    const d = new Array(24).fill(99), q = [s]; d[s] = 0;
    for (let h = 0; h < q.length; h++) for (const t of ADJ[q[h]]) if (d[t] > d[q[h]] + 1) { d[t] = d[q[h]] + 1; q.push(t); }
    GD.push(d);
  }
  function newMind(diff, seed) { return { L: HLEVELS[diff], H: new HumanBot.Human(HumanBot.Human.SKILLS[diff], seed), own: -1 }; }
  function hashU(a, b, c) {
    let x = Math.imul(a ^ Math.imul(b + 1, 0x9E3779B1) ^ Math.imul(c + 1, 0x85EBCA77), 0x27D4EB2F);
    x ^= x >>> 15; x = Math.imul(x, 0x2C1B3C6D); x ^= x >>> 13;
    return (x >>> 0) / 4294967296;
  }
  // תור של אדם: { out, gen, wait } כמו cpuPlan. last = המשבצת שהיריב הזיז אליה
  function humanPlan(P, mind, last) {
    const H = mind.H, L = mind.L, ms = genMoves(P), out = { move: ms[0] };
    const T = H.ponder(stepsOf(P, P.turn).length);
    const focus = [last, mind.own].filter(x => x >= 0);
    const far = i => Math.min(4, Math.max(1, focus.length ? Math.min(...focus.map(f => GD[i][f])) : 2));
    // המהלכים שגילה: כל משבצת יעד פעם אחת (עם כל ההסרות האפשריות)
    const when = new Map();
    for (const m of ms) if (!when.has(m[1])) when.set(m[1], H.exponential(H.glance * L.view * far(m[1])));
    const first = [...when.entries()].sort((a, b) => a[1] - b[1])[0][0];
    const root = ms.filter(m => m[1] === first || when.get(m[1]) <= T);
    const done = () => { if (out.move) mind.own = out.move[1]; };
    if (root.length === 1) { out.move = root[0]; done(); return { out, gen: null, wait: T, done }; }
    const seed = (H.uniform() * 4294967296) >>> 0;
    // טחנה שהיריב סוגר (משבצת to): שם לב אליה או לא — קבוע לכל מהלך שלו (rm) בתור הזה
    const hide = (m, rm) => hashU(seed, rm, m[1]) < Math.exp(-T / (H.glance * L.look * far(m[1])));
    const copy = { b: Int8Array.from(P.b), hand: P.hand.slice(), cnt: P.cnt.slice(), turn: P.turn, quiet: P.quiet };
    return { out, gen: search(copy, { depth: L.depth, noise: L.noise, nodes: L.nodes, root, hide }, () => H.uniform(), out), wait: T, done };
  }

  // ---------- צבעים ----------
  const SKIN = {
    1: { wool: '#fbf8f1', woolD: '#d8cfbf', face: '#5b4636', faceL: '#7a604c', tag: '#ff5d73', glow: '#ffffff', name: '#ffe3e8' },
    2: { wool: '#5c5674', woolD: '#3c3753', face: '#1f1a28', faceL: '#3a3247', tag: '#ffcf3d', glow: '#ffd84d', name: '#fff1b8' },
  };

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'כבשי הטחנה', help: ['כל שחקן מניח 9 כבשים על הנקודות, בתורות', 'שלוש כבשים שלך בקו ישר = טחנה! שולחים כבשה של היריב לדיר', 'כשכל הכבשים על הלוח — מזיזים כבשה לנקודה שכנה ריקה', 'נשארו לך 3? הכבשים שלך קופצות לכל נקודה ריקה', 'ליריב נשארו 2 כבשים או שאין לו מהלך — ניצחת!', 'עכבר: לחיצה על נקודה · מקלדת: חצים ורווח'], helpTouch: ['כל שחקן מניח 9 כבשים על הנקודות, בתורות', 'שלוש כבשים שלך בקו ישר = טחנה! שולחים כבשה של היריב לדיר', 'כשכל הכבשים על הלוח — גע בכבשה ואז בנקודה שכנה ריקה', 'נשארו לך 3? הכבשים שלך קופצות לכל נקודה ריקה', 'ליריב נשארו 2 כבשים או שאין לו מהלך — ניצחת!'], streak: 'רצף ניצחונות', you: 'אתה', place: 'הנח כבשה על נקודה ריקה', pick: 'בחר כבשה להזיז', dest: 'עכשיו לנקודה שזוהרת', fly: 'נשארו 3 — הכבשים שלך עפות!', remove: 'טחנה! בחר כבשה של היריב', thinking: 'המחשב חושב…', mill: 'טחנה!', stuck: 'לכבשה הזו אין לאן לזוז', notHere: 'אי אפשר לשים כאן', inMillNo: 'היא מוגנת בטחנה — בחר אחרת', cpuWins: 'המחשב ניצח', fewEnd: 'ל{name} נשארו רק 2 כבשים', stuckEnd: 'ל{name} אין אף מהלך', quietEnd: '60 מהלכים בלי טחנה — תיקו', starts: '{name} מתחיל', tip1: 'טיפ: שתי כבשים בשורה עם נקודה ריקה — סכנה! חסום אותה', tip2: 'טיפ: "טחנה מתנדנדת" — כבשה שזזה הלוך וחזור וסוגרת טחנה כל פעם', tip3: 'טיפ: אל תיתקע — השאר לכבשים שלך מקום לזוז', hand: 'לא על הלוח', pen: 'בדיר' },
    en: { title: 'Windmill Flock', help: ['Each player places 9 sheep on the points, taking turns', 'Three of your sheep in a straight line = a mill! Send a rival sheep to the pen', 'Once all sheep are on the board, move one to an empty neighbouring point', 'Down to 3? Your sheep can jump to any empty point', 'Rival left with 2 sheep or no moves — you win!', 'Mouse: click a point · Keyboard: arrows and Space'], helpTouch: ['Each player places 9 sheep on the points, taking turns', 'Three of your sheep in a straight line = a mill! Send a rival sheep to the pen', 'Once all sheep are on the board, tap a sheep and then an empty neighbouring point', 'Down to 3? Your sheep can jump to any empty point', 'Rival left with 2 sheep or no moves — you win!'], streak: 'Win streak', you: 'You', place: 'Place a sheep on an empty point', pick: 'Pick a sheep to move', dest: 'Now a glowing point', fly: 'Only 3 left — your sheep can fly!', remove: 'Mill! Pick a rival sheep', thinking: 'Computer is thinking…', mill: 'Mill!', stuck: 'That sheep has nowhere to go', notHere: "You can't go there", inMillNo: "It's safe in a mill — pick another", cpuWins: 'The computer wins', fewEnd: '{name} has only 2 sheep left', stuckEnd: '{name} has no moves', quietEnd: '60 moves with no mill — draw', starts: '{name} starts', tip1: 'Tip: two sheep in a line with an empty point is danger — block it!', tip2: 'Tip: a sheep that slides back and forth can close a mill every time', tip3: "Tip: don't get boxed in — leave your sheep room to move", hand: 'Waiting', pen: 'In pen' },
    ar: { title: 'خراف الطاحونة', help: ['يضع كل لاعب 9 خراف على النقاط بالتناوب', 'ثلاثة من خرافك في خط مستقيم = طاحونة! أرسل خروفاً للخصم إلى الحظيرة', 'عندما تصبح كل الخراف على اللوح — حرّك خروفاً إلى نقطة مجاورة فارغة', 'بقي لديك 3؟ خرافك تقفز إلى أي نقطة فارغة', 'بقي لخصمك خروفان أو لا حركة لديه — فزت!', 'الفأرة: انقر على نقطة · لوحة المفاتيح: الأسهم والمسافة'], helpTouch: ['يضع كل لاعب 9 خراف على النقاط بالتناوب', 'ثلاثة من خرافك في خط مستقيم = طاحونة! أرسل خروفاً للخصم إلى الحظيرة', 'عندما تصبح كل الخراف على اللوح — المس خروفاً ثم نقطة مجاورة فارغة', 'بقي لديك 3؟ خرافك تقفز إلى أي نقطة فارغة', 'بقي لخصمك خروفان أو لا حركة لديه — فزت!'], streak: 'انتصارات متتالية', you: 'أنت', place: 'ضع خروفاً على نقطة فارغة', pick: 'اختر خروفاً لتحريكه', dest: 'الآن إلى نقطة مضيئة', fly: 'بقي 3 — خرافك تطير!', remove: 'طاحونة! اختر خروفاً للخصم', thinking: 'الكمبيوتر يفكر…', mill: 'طاحونة!', stuck: 'هذا الخروف لا يستطيع التحرك', notHere: 'لا يمكن الوضع هنا', inMillNo: 'إنه محمي في طاحونة — اختر غيره', cpuWins: 'فاز الكمبيوتر', fewEnd: 'بقي لـ{name} خروفان فقط', stuckEnd: 'لا حركة لدى {name}', quietEnd: '60 حركة بلا طاحونة — تعادل', starts: '{name} يبدأ', tip1: 'نصيحة: خروفان في خط مع نقطة فارغة خطر — أغلقها!', tip2: 'نصيحة: خروف يتحرك ذهاباً وإياباً يغلق طاحونة كل مرة', tip3: 'نصيحة: لا تُحاصَر — اترك لخرافك مكاناً للحركة', hand: 'في الانتظار', pen: 'في الحظيرة' },
    es: { title: 'Ovejas del Molino', help: ['Cada jugador coloca 9 ovejas en los puntos, por turnos', '¡Tres ovejas tuyas en línea recta = molino! Manda una oveja rival al corral', 'Cuando todas estén en el tablero, mueve una a un punto vecino vacío', '¿Te quedan 3? Tus ovejas saltan a cualquier punto vacío', 'Si al rival le quedan 2 ovejas o no puede moverse, ¡ganas!', 'Ratón: clic en un punto · Teclado: flechas y Espacio'], helpTouch: ['Cada jugador coloca 9 ovejas en los puntos, por turnos', '¡Tres ovejas tuyas en línea recta = molino! Manda una oveja rival al corral', 'Cuando todas estén en el tablero, toca una oveja y luego un punto vecino vacío', '¿Te quedan 3? Tus ovejas saltan a cualquier punto vacío', 'Si al rival le quedan 2 ovejas o no puede moverse, ¡ganas!'], streak: 'Racha', you: 'Tú', place: 'Pon una oveja en un punto vacío', pick: 'Elige una oveja para mover', dest: 'Ahora a un punto brillante', fly: '¡Quedan 3: tus ovejas vuelan!', remove: '¡Molino! Elige una oveja rival', thinking: 'La computadora piensa…', mill: '¡Molino!', stuck: 'Esa oveja no puede moverse', notHere: 'No puedes ir ahí', inMillNo: 'Está a salvo en un molino: elige otra', cpuWins: 'Gana la computadora', fewEnd: 'A {name} le quedan solo 2 ovejas', stuckEnd: '{name} no tiene movimientos', quietEnd: '60 jugadas sin molino: empate', starts: 'Empieza {name}', tip1: 'Consejo: dos ovejas en línea con un hueco es peligro, ¡bloquéalo!', tip2: 'Consejo: una oveja que va y viene puede cerrar un molino cada vez', tip3: 'Consejo: no te encierres, deja sitio para moverte', hand: 'Esperando', pen: 'En el corral' },
    fr: { title: 'Les Moutons du Moulin', help: ['Chaque joueur pose 9 moutons sur les points, à tour de rôle', 'Trois de tes moutons alignés = un moulin ! Envoie un mouton adverse à l\'enclos', 'Quand tous sont sur le plateau, déplace-en un vers un point voisin libre', 'Plus que 3 ? Tes moutons sautent sur n\'importe quel point libre', 'Adversaire réduit à 2 moutons ou bloqué : tu gagnes !', 'Souris : clic sur un point · Clavier : flèches et Espace'], helpTouch: ['Chaque joueur pose 9 moutons sur les points, à tour de rôle', 'Trois de tes moutons alignés = un moulin ! Envoie un mouton adverse à l\'enclos', 'Quand tous sont sur le plateau, touche un mouton puis un point voisin libre', 'Plus que 3 ? Tes moutons sautent sur n\'importe quel point libre', 'Adversaire réduit à 2 moutons ou bloqué : tu gagnes !'], streak: 'Série', you: 'Toi', place: 'Pose un mouton sur un point libre', pick: 'Choisis un mouton à déplacer', dest: 'Maintenant un point qui brille', fly: 'Plus que 3 : tes moutons volent !', remove: 'Moulin ! Choisis un mouton adverse', thinking: "L'ordinateur réfléchit…", mill: 'Moulin !', stuck: 'Ce mouton ne peut pas bouger', notHere: 'Impossible ici', inMillNo: 'Il est protégé dans un moulin : choisis-en un autre', cpuWins: "L'ordinateur gagne", fewEnd: '{name} n\'a plus que 2 moutons', stuckEnd: '{name} est bloqué', quietEnd: '60 coups sans moulin : match nul', starts: '{name} commence', tip1: 'Astuce : deux moutons alignés avec un trou, danger ! Bloque-le', tip2: 'Astuce : un mouton qui fait l\'aller-retour peut refermer un moulin à chaque fois', tip3: 'Astuce : ne te laisse pas coincer, garde de la place', hand: 'En attente', pen: "À l'enclos" },
    pt: { title: 'Ovelhas do Moinho', help: ['Cada jogador coloca 9 ovelhas nos pontos, alternando', 'Três ovelhas suas em linha reta = moinho! Mande uma ovelha rival para o curral', 'Com todas no tabuleiro, mova uma para um ponto vizinho vazio', 'Ficou com 3? Suas ovelhas pulam para qualquer ponto vazio', 'Rival com 2 ovelhas ou sem jogadas — você vence!', 'Mouse: clique num ponto · Teclado: setas e Espaço'], helpTouch: ['Cada jogador coloca 9 ovelhas nos pontos, alternando', 'Três ovelhas suas em linha reta = moinho! Mande uma ovelha rival para o curral', 'Com todas no tabuleiro, toque numa ovelha e depois num ponto vizinho vazio', 'Ficou com 3? Suas ovelhas pulam para qualquer ponto vazio', 'Rival com 2 ovelhas ou sem jogadas — você vence!'], streak: 'Sequência', you: 'Você', place: 'Coloque uma ovelha num ponto vazio', pick: 'Escolha uma ovelha para mover', dest: 'Agora um ponto brilhante', fly: 'Só 3 — suas ovelhas voam!', remove: 'Moinho! Escolha uma ovelha rival', thinking: 'O computador está pensando…', mill: 'Moinho!', stuck: 'Essa ovelha não pode se mexer', notHere: 'Não dá para ir aí', inMillNo: 'Está protegida num moinho — escolha outra', cpuWins: 'O computador venceu', fewEnd: '{name} ficou com só 2 ovelhas', stuckEnd: '{name} não tem jogadas', quietEnd: '60 jogadas sem moinho — empate', starts: '{name} começa', tip1: 'Dica: duas ovelhas em linha com um buraco é perigo — bloqueie!', tip2: 'Dica: uma ovelha que vai e volta pode fechar um moinho toda vez', tip3: 'Dica: não fique encurralado, deixe espaço para mover', hand: 'Esperando', pen: 'No curral' },
    ru: { title: 'Овечья мельница', help: ['Каждый игрок по очереди ставит 9 овечек на точки', 'Три твои овечки в линию = мельница! Отправь овечку соперника в загон', 'Когда все на поле — двигай овечку на соседнюю пустую точку', 'Осталось 3? Твои овечки прыгают на любую пустую точку', 'У соперника 2 овечки или нет ходов — ты победил!', 'Мышь: клик по точке · Клавиатура: стрелки и Пробел'], helpTouch: ['Каждый игрок по очереди ставит 9 овечек на точки', 'Три твои овечки в линию = мельница! Отправь овечку соперника в загон', 'Когда все на поле — коснись овечки, а потом соседней пустой точки', 'Осталось 3? Твои овечки прыгают на любую пустую точку', 'У соперника 2 овечки или нет ходов — ты победил!'], streak: 'Серия побед', you: 'Ты', place: 'Поставь овечку на пустую точку', pick: 'Выбери овечку', dest: 'Теперь на светящуюся точку', fly: 'Осталось 3 — овечки летают!', remove: 'Мельница! Выбери овечку соперника', thinking: 'Компьютер думает…', mill: 'Мельница!', stuck: 'Этой овечке некуда идти', notHere: 'Сюда нельзя', inMillNo: 'Она под защитой мельницы — выбери другую', cpuWins: 'Компьютер победил', fewEnd: 'У {name} осталось 2 овечки', stuckEnd: 'У {name} нет ходов', quietEnd: '60 ходов без мельницы — ничья', starts: 'Начинает {name}', tip1: 'Совет: две овечки в линию и пустая точка — опасно, закрой её!', tip2: 'Совет: овечка, что ходит туда-сюда, может закрывать мельницу каждый раз', tip3: 'Совет: не дай себя запереть — оставь место для ходов', hand: 'Ждут', pen: 'В загоне' },
    de: { title: 'Mühlenschafe', help: ['Jeder setzt abwechselnd 9 Schafe auf die Punkte', 'Drei eigene Schafe in einer Linie = Mühle! Schick ein Schaf des Gegners in den Stall', 'Sind alle auf dem Brett, zieh ein Schaf auf einen freien Nachbarpunkt', 'Nur noch 3? Deine Schafe springen auf jeden freien Punkt', 'Gegner hat nur 2 Schafe oder keinen Zug — du gewinnst!', 'Maus: Punkt anklicken · Tastatur: Pfeile und Leertaste'], helpTouch: ['Jeder setzt abwechselnd 9 Schafe auf die Punkte', 'Drei eigene Schafe in einer Linie = Mühle! Schick ein Schaf des Gegners in den Stall', 'Sind alle auf dem Brett, tippe ein Schaf und dann einen freien Nachbarpunkt', 'Nur noch 3? Deine Schafe springen auf jeden freien Punkt', 'Gegner hat nur 2 Schafe oder keinen Zug — du gewinnst!'], streak: 'Siegesserie', you: 'Du', place: 'Setz ein Schaf auf einen freien Punkt', pick: 'Wähle ein Schaf zum Ziehen', dest: 'Jetzt auf einen leuchtenden Punkt', fly: 'Nur noch 3 — deine Schafe fliegen!', remove: 'Mühle! Wähle ein gegnerisches Schaf', thinking: 'Der Computer denkt…', mill: 'Mühle!', stuck: 'Dieses Schaf kann nicht ziehen', notHere: 'Da geht es nicht', inMillNo: 'Es ist in einer Mühle geschützt — nimm ein anderes', cpuWins: 'Der Computer gewinnt', fewEnd: '{name} hat nur noch 2 Schafe', stuckEnd: '{name} hat keinen Zug', quietEnd: '60 Züge ohne Mühle — unentschieden', starts: '{name} beginnt', tip1: 'Tipp: zwei Schafe in einer Linie mit Lücke — gefährlich, blockiere sie!', tip2: 'Tipp: ein Schaf, das hin und her zieht, kann jedes Mal eine Mühle schließen', tip3: 'Tipp: lass dich nicht einsperren — halte Platz frei', hand: 'Wartend', pen: 'Im Stall' },
  };

  // ---------- מצב המשחק ----------
  const tallyKey = g => (g.mode === '2p' ? '2p' : 'cpu' + g.diff);
  const isCpu = (S, p) => S.vsCpu && p === 2;
  const busy = S => S.anims.length > 0 || S.wait > 0;
  function humanTurn(g) { const S = g.s; return g.state === 'play' && !S.over && !busy(S) && !S.think && !isCpu(S, S.P.turn); }
  const nameOf = (g, S, p) => (S.vsCpu ? g.t(p === 1 ? 'you' : 'cpu') : g.t(p === 1 ? 'p1' : 'p2'));
  // מקום בצד: כבשים שמחכות (למעלה) והדיר (למטה). שחקן 1 משמאל (ימין בעברית)
  function sideX(g, p) { return (p === 1) !== g.rtl ? 72 : 728; }
  function handPos(g, p, k) { return { x: sideX(g, p) + ((k % 3) - 1) * 35, y: 150 + Math.floor(k / 3) * 42 }; }
  function penPos(g, p, k) { return { x: sideX(g, p) + ((k % 3) - 1) * 34, y: 372 + Math.floor(k / 3) * 34 }; }

  function hud(g) {
    const S = g.s;
    if (S.vsCpu) {
      const b = g.getBest();
      g.hud([[g.t('streak'), String(S.streak), '#ffd84d'], [g.t('best'), b == null ? '—' : String(Math.max(b, S.streak))], [g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]]);
    } else {
      const tl = S.keep.tally['2p'] || [0, 0];
      g.hud([[g.t('p1'), String(tl[0]), '#ffe3e8'], [g.t('p2'), String(tl[1]), '#ffd84d']]);
    }
  }

  function addAnim(S, a) { a.t = 0; S.anims.push(a); return a; }
  function placeStep(g, from, to) {
    const S = g.s, P = S.P, me = P.turn;
    const fromPt = from < 0 ? handPos(g, me, P.hand[me] - 1) : PT[from];
    if (from < 0) { P.hand[me]--; P.cnt[me]++; } else P.b[from] = 0;
    P.b[to] = me;
    S.sel = -1;
    S.last = to;
    const d = Math.hypot(PT[to].x - fromPt.x, PT[to].y - fromPt.y);
    const fly = from >= 0 && !isAdj(from, to);
    g.sfx(from < 0 ? 'whoosh' : 'move');
    addAnim(S, { kind: 'walk', p: me, to, fromHand: from < 0, x0: fromPt.x, y0: fromPt.y, x1: PT[to].x, y1: PT[to].y, dur: Math.min(0.55, 0.2 + d / 1100), hop: from < 0 || fly ? 60 : 14, done: () => landed(g, to) });
  }
  function landed(g, to) {
    const S = g.s, P = S.P, me = P.turn;
    g.tone({ f: 300 + (me === 1 ? 60 : 0), f2: 220, dur: 0.08, type: 'triangle', vol: 0.12 });
    g.burst(PT[to].x, PT[to].y + 20, { n: 6, color: ['#a3d977', '#d9f2a8'], speed: 1.6, life: 18, size: 4, gravity: 0.05 });
    S.jump[to] = 1;
    if (inMill(P.b, to, me)) {
      const cells = [];
      for (const k of MOF[to]) { const m = MILLS[k]; if (m.every(i => P.b[i] === me)) cells.push(...m); }
      S.glow = { cells, t0: S.t, p: me };
      S.spinVBoost = 7;
      g.sfx('power');
      g.float(PT[to].x, PT[to].y - 44, g.t('mill'), { color: SKIN[me].tag, size: 30 });
      for (const i of cells) { S.jump[i] = 1; g.burst(PT[i].x, PT[i].y, { n: 12, color: ['#ffffff', SKIN[me].tag, '#fff5b0'], speed: 3.4, life: 34, size: 5 }); }
      S.removing = true;
      S.remList = removable(P.b, 3 - me);
      if (isCpu(S, me)) { S.wait = 0.55; S.afterWait = () => removeStep(g, S.cpuRem >= 0 && S.remList.includes(S.cpuRem) ? S.cpuRem : S.remList[0]); }
      return;
    }
    P.quiet++;
    endTurn(g);
  }
  function removeStep(g, i) {
    const S = g.s, P = S.P, me = P.turn, op = 3 - me;
    P.b[i] = 0; P.cnt[op]--; P.quiet = 0;
    S.removing = false; S.remList = [];
    const dst = penPos(g, me, S.pen[me]);
    S.pen[me]++;
    g.sfx('pop', { p: 0.8 });
    g.tone({ f: 520, f2: 760, dur: 0.12, type: 'sine', vol: 0.08, delay: 0.05 });
    g.burst(PT[i].x, PT[i].y, { n: 16, color: [SKIN[op].wool, SKIN[op].woolD, '#ffffff'], speed: 3, life: 30, size: 7 });
    g.shake(3);
    addAnim(S, { kind: 'hop', p: op, x0: PT[i].x, y0: PT[i].y, x1: dst.x, y1: dst.y, dur: 0.6, hop: 110, done: () => endTurn(g) });
  }
  function endTurn(g) {
    const S = g.s, P = S.P, me = P.turn, op = 3 - me;
    P.turn = op;
    S.sel = -1;
    if (g.demo) return;
    if (total(P, op) < 3) return winRound(g, me, 'fewEnd', op);
    if (!canMove(P, op)) return winRound(g, me, 'stuckEnd', op);
    if (P.quiet >= QUIET_DRAW) return drawRound(g);
    beginTurn(g);
  }
  function beginTurn(g) {
    const S = g.s;
    if (S.over || g.demo) return;
    if (isCpu(S, S.P.turn)) S.think = { t0: S.t, wait: 0.55 + Math.random() * 0.6, plan: null };
    else if (!S.vsCpu || S.P.turn === 1) {
      if (flying(S.P, S.P.turn) && !S.flyTold[S.P.turn]) { S.flyTold[S.P.turn] = 1; g.msg(g.t('fly'), 1400, '#bde7ff'); }
    }
  }
  function finishLater(g, o, sec) { g.s.pendingEnd = { o: Object.assign({ sound: 'none', delay: 350 }, o), at: g.s.t + (sec || 1.2) }; }
  function winRound(g, p, why, loser) {
    const S = g.s;
    S.over = true; S.winner = p;
    const tk = tallyKey(g);
    const tl = S.keep.tally[tk] = S.keep.tally[tk] || [0, 0];
    tl[p - 1]++;
    const text = g.t(why, { name: nameOf(g, S, loser) });
    g.flash('#fff6c8', 0.2); g.shake(4);
    S.spinVBoost = 10;
    if (!S.vsCpu || p === 1) for (let i = 0; i < 6; i++) g.burst(150 + i * 100, 80, { n: 20, color: ['#ff5d73', '#ffd84d', '#7cff8a', '#5ef0ff', '#ffffff'], speed: 6, life: 90, size: 7, gravity: 0.15, spread: Math.PI * 0.8, dir: -Math.PI / 2, shape: 'square', drag: 0.985 });
    if (S.vsCpu) {
      if (p === 1) {
        const b = g.getBest();
        S.streak++; g.save('streak' + g.diff, S.streak); hud(g);
        g.sfx(b !== null && S.streak > b ? 'record' : 'win');
        finishLater(g, { result: 'win', score: S.streak, scoreLabel: g.t('streak'), text });
      } else {
        S.streak = 0; g.save('streak' + g.diff, 0); hud(g);
        g.sfx('lose');
        finishLater(g, { result: 'lose', score: null, text: text + ' · ' + g.t('tip' + (1 + Math.floor(Math.random() * 3))) });
      }
    } else { hud(g); g.sfx('win'); finishLater(g, { winner: nameOf(g, S, p), score: null, text }); }
  }
  function drawRound(g) {
    const S = g.s;
    S.over = true; S.winner = 0;
    g.sfx('score');
    finishLater(g, { result: 'draw', score: null, text: g.t('quietEnd') }, 0.8);
  }

  // ---------- קלט של אדם ----------
  function legalTargets(P, from) {
    const out = [];
    if (from < 0) return out;
    const fly = flying(P, P.turn);
    for (let t = 0; t < 24; t++) if (!P.b[t] && (fly || isAdj(from, t))) out.push(t);
    return out;
  }
  function nope(g, i, key) {
    const S = g.s;
    g.sfx('error');
    S.wiggle = { i, t: 0 };
    if (key) g.msg(g.t(key), 1000, '#ffb3c0');
  }
  function activate(g, i) {
    const S = g.s, P = S.P, me = P.turn;
    if (!humanTurn(g) || i < 0) return;
    S.cursor = i;
    if (S.removing) {
      if (S.remList.includes(i)) removeStep(g, i);
      else nope(g, i, P.b[i] === 3 - me ? 'inMillNo' : null);
      return;
    }
    if (P.hand[me] > 0) {
      if (!P.b[i]) placeStep(g, -1, i); else nope(g, i, 'notHere');
      return;
    }
    if (P.b[i] === me) {
      if (!legalTargets(P, i).length) { nope(g, i, 'stuck'); return; }
      S.sel = S.sel === i ? -1 : i;
      g.sfx('click', { p: 1.3 });
      S.jump[i] = 0.6;
      return;
    }
    if (S.sel >= 0 && !P.b[i] && legalTargets(P, S.sel).includes(i)) { placeStep(g, S.sel, i); return; }
    nope(g, i, S.sel >= 0 ? 'notHere' : null);
  }
  function nearest(x, y, max) {
    let best = -1, bd = max * max;
    for (let i = 0; i < 24; i++) { const d = (PT[i].x - x) ** 2 + (PT[i].y - y) ** 2; if (d < bd) { bd = d; best = i; } }
    return best;
  }
  function moveCursor(S, dx, dy) {
    const c = PT[S.cursor];
    let best = -1, bs = Infinity;
    for (let i = 0; i < 24; i++) {
      if (i === S.cursor) continue;
      const vx = PT[i].x - c.x, vy = PT[i].y - c.y, along = vx * dx + vy * dy;
      if (along <= 0) continue;
      const side = Math.abs(vx * dy - vy * dx);
      const sc = along + side * 2.2;
      if (sc < bs) { bs = sc; best = i; }
    }
    if (best >= 0) S.cursor = best;
  }

  // ---------- ציור ----------
  function drawBg(c, w, h, t) {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#8fd16a'); sky.addColorStop(1, '#4f9b3f');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    const rnd = GK.U.seeded(7);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * w, y = rnd() * h, s = 2 + rnd() * 3;
      c.fillStyle = ['rgba(255,255,255,.55)', 'rgba(255,230,120,.6)', 'rgba(255,170,200,.55)', 'rgba(40,110,40,.35)'][i % 4];
      if (i % 4 === 3) { c.fillRect(x, y, 2, 7); c.fillRect(x + 3, y + 1, 2, 6); }
      else { c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); }
    }
  }
  function drawBoard(c, t) {
    // משטח עשב בהיר עם גדר עץ
    const ox = CX - 3 * U - 38, oy = CY - 3 * U - 38, ow = 6 * U + 76;
    c.save();
    c.shadowColor = 'rgba(0,40,0,.35)'; c.shadowBlur = 20; c.shadowOffsetY = 8;
    GK.U.rr(c, ox, oy, ow, ow, 26);
    const gr = c.createLinearGradient(0, oy, 0, oy + ow);
    gr.addColorStop(0, '#b6e58a'); gr.addColorStop(1, '#8ccc63');
    c.fillStyle = gr; c.fill();
    c.restore();
    c.lineWidth = 7; c.strokeStyle = '#a0703f'; GK.U.rr(c, ox + 3, oy + 3, ow - 6, ow - 6, 24); c.stroke();
    c.lineWidth = 2; c.strokeStyle = '#d9a56a'; GK.U.rr(c, ox + 6, oy + 6, ow - 12, ow - 12, 21); c.stroke();
    // שבילי עפר
    const path = () => {
      c.beginPath();
      for (let r = 0; r < 3; r++) { const s = (3 - r) * U; c.rect(CX - s, CY - s, s * 2, s * 2); }
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { c.moveTo(CX + dx * 3 * U, CY + dy * 3 * U); c.lineTo(CX + dx * U, CY + dy * U); }
    };
    c.lineJoin = 'round'; c.lineCap = 'round';
    path(); c.lineWidth = 17; c.strokeStyle = '#8a6239'; c.stroke();
    path(); c.lineWidth = 12; c.strokeStyle = '#d9b07a'; c.stroke();
    path(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,240,200,.45)'; c.stroke();
  }
  function drawMill(c, x, y, R, spin) {
    // טחנת רוח קטנה באמצע הלוח
    c.save();
    c.fillStyle = 'rgba(0,50,0,.2)'; c.beginPath(); c.ellipse(x, y + R * 0.95, R * 0.6, R * 0.14, 0, 0, TAU); c.fill();
    const bw = R * 0.42;
    c.beginPath(); c.moveTo(x - bw, y + R * 0.95); c.lineTo(x - bw * 0.55, y - R * 0.25); c.lineTo(x + bw * 0.55, y - R * 0.25); c.lineTo(x + bw, y + R * 0.95); c.closePath();
    const tg = c.createLinearGradient(x - bw, 0, x + bw, 0);
    tg.addColorStop(0, '#f2e6d0'); tg.addColorStop(1, '#c9b48f');
    c.fillStyle = tg; c.fill(); c.strokeStyle = '#8a6a44'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#c8553d'; c.beginPath(); c.moveTo(x - bw * 0.72, y - R * 0.22); c.lineTo(x, y - R * 0.62); c.lineTo(x + bw * 0.72, y - R * 0.22); c.closePath(); c.fill();
    c.fillStyle = '#6b4a2f'; GK.U.rr(c, x - R * 0.1, y + R * 0.55, R * 0.2, R * 0.4, R * 0.08); c.fill();
    c.fillStyle = '#7fc8ff'; c.beginPath(); c.arc(x, y + R * 0.18, R * 0.08, 0, TAU); c.fill();
    const hx = x, hy = y - R * 0.3;
    c.translate(hx, hy); c.rotate(spin);
    for (let k = 0; k < 4; k++) {
      c.rotate(TAU / 4);
      c.fillStyle = '#fffaf0'; c.strokeStyle = '#8a6a44'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(R * 0.06, -R * 0.03); c.lineTo(R * 0.86, -R * 0.03); c.lineTo(R * 0.86, -R * 0.24); c.lineTo(R * 0.2, -R * 0.2); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(138,106,68,.5)'; c.beginPath();
      for (let j = 1; j < 4; j++) { c.moveTo(R * (0.2 + j * 0.16), -R * 0.03); c.lineTo(R * (0.2 + j * 0.16), -R * 0.22); }
      c.stroke();
    }
    c.fillStyle = '#6b4a2f'; c.beginPath(); c.arc(0, 0, R * 0.08, 0, TAU); c.fill();
    c.restore();
  }
  function drawSheep(c, x, y, R, p, o) {
    o = o || {};
    const k = SKIN[p];
    c.save();
    if (o.alpha != null) c.globalAlpha *= o.alpha;
    // צל
    c.fillStyle = 'rgba(20,50,10,.28)'; c.beginPath(); c.ellipse(x, y + R * 0.92 + (o.lift || 0), R * 0.78, R * 0.2, 0, 0, TAU); c.fill();
    if (o.glow) {
      const hg = c.createRadialGradient(x, y, R * 0.4, x, y, R * 1.45);
      hg.addColorStop(0, o.glow); hg.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha *= 0.85; c.fillStyle = hg; c.beginPath(); c.arc(x, y, R * 1.45, 0, TAU); c.fill(); c.globalAlpha /= 0.85;
    }
    // רגליים
    c.fillStyle = k.face;
    for (const s of [-1, 1]) { GK.U.rr(c, x + s * R * 0.32 - R * 0.09, y + R * 0.45, R * 0.18, R * 0.42, R * 0.07); c.fill(); }
    // צמר: ענן של עיגולים
    c.fillStyle = k.woolD;
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.45, R * 0.4, 0, TAU); c.fill(); }
    c.fillStyle = k.wool;
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * R * 0.5 - R * 0.04, y + Math.sin(a) * R * 0.4 - R * 0.06, R * 0.36, 0, TAU); c.fill(); }
    c.beginPath(); c.ellipse(x - R * 0.04, y - R * 0.05, R * 0.6, R * 0.48, 0, 0, TAU); c.fill();
    // פנים
    const fy = y + R * 0.08 + (o.nod || 0);
    for (const s of [-1, 1]) {
      c.save(); c.translate(x + s * R * 0.32, fy - R * 0.18); c.rotate(s * (0.5 + (o.ears || 0)));
      c.fillStyle = k.face; c.beginPath(); c.ellipse(0, 0, R * 0.2, R * 0.09, 0, 0, TAU); c.fill();
      c.fillStyle = '#e8a0a8'; c.beginPath(); c.ellipse(s * R * 0.02, 0, R * 0.11, R * 0.045, 0, 0, TAU); c.fill();
      c.restore();
    }
    const fg = c.createLinearGradient(0, fy - R * 0.3, 0, fy + R * 0.35);
    fg.addColorStop(0, k.faceL); fg.addColorStop(1, k.face);
    c.fillStyle = fg; c.beginPath(); c.ellipse(x, fy, R * 0.27, R * 0.33, 0, 0, TAU); c.fill();
    // פוני של צמר על הראש
    c.fillStyle = k.wool;
    for (const s of [-1, 0, 1]) { c.beginPath(); c.arc(x + s * R * 0.13, fy - R * 0.3, R * 0.14, 0, TAU); c.fill(); }
    // עיניים
    const lx = (o.lx || 0) * R * 0.04, ly = (o.ly || 0) * R * 0.03;
    for (const s of [-1, 1]) {
      const ex = x + s * R * 0.12, ey = fy - R * 0.04;
      if (o.blink) { c.strokeStyle = '#fff'; c.lineWidth = R * 0.05; c.beginPath(); c.moveTo(ex - R * 0.06, ey); c.lineTo(ex + R * 0.06, ey); c.stroke(); continue; }
      if (o.happy) { c.strokeStyle = '#fff'; c.lineWidth = R * 0.05; c.beginPath(); c.arc(ex, ey + R * 0.03, R * 0.06, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); continue; }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, R * 0.085, 0, TAU); c.fill();
      c.fillStyle = '#111'; c.beginPath(); c.arc(ex + lx, ey + ly + R * 0.01, R * 0.048, 0, TAU); c.fill();
    }
    // אף
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.beginPath(); c.arc(x - R * 0.05, fy + R * 0.18, R * 0.025, 0, TAU); c.arc(x + R * 0.05, fy + R * 0.18, R * 0.025, 0, TAU); c.fill();
    // סרט או פעמון — כך מבדילים גם בלי צבעים
    if (p === 1) {
      c.fillStyle = k.tag;
      c.beginPath(); c.moveTo(x, fy + R * 0.4); c.lineTo(x - R * 0.17, fy + R * 0.3); c.lineTo(x - R * 0.17, fy + R * 0.5); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(x, fy + R * 0.4); c.lineTo(x + R * 0.17, fy + R * 0.3); c.lineTo(x + R * 0.17, fy + R * 0.5); c.closePath(); c.fill();
      c.beginPath(); c.arc(x, fy + R * 0.4, R * 0.06, 0, TAU); c.fill();
    } else {
      c.fillStyle = k.tag; c.strokeStyle = '#a77a00'; c.lineWidth = R * 0.03;
      c.beginPath(); c.arc(x, fy + R * 0.43, R * 0.1, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#7a5800'; c.beginPath(); c.arc(x, fy + R * 0.48, R * 0.03, 0, TAU); c.fill();
    }
    c.restore();
  }

  function statusText(g, S) {
    const P = S.P, me = P.turn;
    if (S.over) return S.winner ? (S.vsCpu ? g.t(S.winner === 1 ? 'youWin' : 'cpuWins') : g.t('wins', { name: nameOf(g, S, S.winner) })) : g.t('draw');
    if (isCpu(S, me)) return g.t('thinking');
    let s;
    if (S.removing) s = g.t('remove');
    else if (P.hand[me] > 0) s = g.t('place');
    else if (S.sel >= 0) s = g.t('dest');
    else s = flying(P, me) ? g.t('fly') : g.t('pick');
    return S.vsCpu ? s : nameOf(g, S, me) + ' · ' + s;
  }
  function drawPill(g, c, S, t) {
    const txt = statusText(g, S), p = S.over ? S.winner : S.P.turn;
    c.save(); c.font = '900 22px Heebo, Arial, sans-serif';
    const tw = Math.min(c.measureText(txt).width, 470);
    c.restore();
    const w = tw + (p ? 86 : 46), x0 = 400 - w / 2, y0 = 12, h = 42;
    GK.U.rr(c, x0, y0, w, h, h / 2);
    c.fillStyle = 'rgba(30,50,20,.62)'; c.fill();
    c.lineWidth = 2; c.strokeStyle = p ? SKIN[p].tag : 'rgba(255,255,255,.4)'; c.stroke();
    if (p) {
      const ix = g.rtl ? x0 + w - 30 : x0 + 30;
      drawSheep(c, ix, y0 + h / 2 - 2, 15, p, {});
      const a = isCpu(S, S.P.turn) && !S.over ? 0.65 + 0.35 * Math.sin(t * 6) : 1;
      g.text(c, txt, g.rtl ? ix - 24 : ix + 24, y0 + h / 2 + 1, { size: 22, weight: 900, color: '#fff', align: g.rtl ? 'right' : 'left', maxW: tw, alpha: a });
    } else g.text(c, txt, 400, y0 + h / 2 + 1, { size: 22, weight: 900, color: '#fff', maxW: tw });
  }
  function drawSide(g, c, S, p, t) {
    const x = sideX(g, p), P = S.P, active = !S.over && !g.demo && P.turn === p;
    c.save();
    if (active) { c.shadowColor = SKIN[p].tag; c.shadowBlur = 16 + 8 * Math.sin(t * 5); }
    GK.U.rr(c, x - 62, 74, 124, 248, 18);
    c.fillStyle = active ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.17)'; c.fill();
    c.restore();
    GK.U.rr(c, x - 62, 74, 124, 248, 18); c.lineWidth = active ? 3 : 1.5; c.strokeStyle = active ? SKIN[p].tag : 'rgba(255,255,255,.35)'; c.stroke();
    g.text(c, nameOf(g, S, p), x, 98, { size: 21, weight: 900, color: '#fff', maxW: 114, stroke: 'rgba(30,60,20,.6)', strokeW: 4 });
    for (let k = 0; k < P.hand[p]; k++) {
      const q = handPos(g, p, k);
      drawSheep(c, q.x, q.y + (active ? Math.sin(t * 4 + k) * 1.5 : 0), 15, p, { blink: ((t * 0.7 + k * 0.37) % 4) < 0.08 });
    }
    if (!P.hand[p]) {
      drawSheep(c, x, 180, 26, p, { blink: ((t * 0.6) % 3) < 0.08 });
      g.text(c, '× ' + P.cnt[p], x, 250, { size: 36, weight: 900, color: SKIN[p].name, stroke: 'rgba(30,60,20,.6)', strokeW: 6, dir: 'ltr' });
    }
    // הדיר
    c.fillStyle = 'rgba(120,80,40,.25)'; GK.U.rr(c, x - 60, 340, 120, 120, 12); c.fill();
    c.strokeStyle = '#8a5a2b'; c.lineWidth = 5; c.lineCap = 'round';
    for (const yy of [348, 456]) { c.beginPath(); c.moveTo(x - 60, yy); c.lineTo(x + 60, yy); c.stroke(); }
    for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(x - 60 + i * 30, 340); c.lineTo(x - 60 + i * 30, 464); c.stroke(); }
    for (let k = 0; k < S.pen[p]; k++) { const q = penPos(g, p, k); drawSheep(c, q.x, q.y, 13, 3 - p, { alpha: 0.95, blink: true }); }
    g.text(c, g.t('pen'), x, 482, { size: 15, weight: 800, color: 'rgba(255,255,255,.85)', maxW: 130 });
  }

  // ---------- הרשמה ----------
  GK.register('mill', {
    w: 800, h: 600,
    bg: '#5aa845', accent: '#ffd84d',
    modes: ['cpu', '2p'],
    diffs: true, diffDefault: 0, diffModes: ['cpu'],
    text: TEXT,

    setup(g) { g.s = { keep: { tally: {}, round: 0 } }; },

    init(g) {
      const keep = (g.s && g.s.keep) || { tally: {}, round: 0 };
      const vsCpu = g.mode !== '2p';
      let starter = 1;
      if (!g.demo && !vsCpu) { keep.round++; starter = keep.round % 2 ? 1 : 2; }
      const S = g.s = {
        keep, vsCpu, P: newPos(), t: 0, anims: [], wait: 0, afterWait: null, think: null, sel: -1, cursor: 0, hover: -1, last: -1,
        removing: false, remList: [], pen: [0, 0, 0], jump: new Float32Array(24), glow: null, spin: 0, spinVBoost: 0, over: false, winner: 0,
        wiggle: null, flyTold: [0, 0, 0], streak: vsCpu ? (+g.load('streak' + g.diff, 0) || 0) : 0, botT: 0, botPlan: null, cpuRem: -1, pendingEnd: null, mouse: false,
      };
      S.P.turn = starter;
      if (g.demo) {
        const rnd = g.seeded(11);
        for (let i = 0; i < 11; i++) {
          const ms = genMoves(S.P).filter(m => m[2] < 0);
          const m = ms[Math.floor(rnd() * ms.length)];
          apply(S.P, m);
        }
        return;
      }
      if (!vsCpu) g.after(0.2, () => g.msg(g.t('starts', { name: nameOf(g, S, starter) }), 1300));
      hud(g);
      beginTurn(g);
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      stepWorld(g);
      if (S.pendingEnd && S.t >= S.pendingEnd.at) { const o = S.pendingEnd.o; S.pendingEnd = null; g.end(o); return; }
      // המחשב
      const th = S.think;
      if (th && !busy(S)) {
        if (!th.plan) {
          if (!S.mind && window.HumanBot) S.mind = newMind(g.diff);
          th.plan = S.mind ? humanPlan(S.P, S.mind, S.last) : cpuPlan(S.P, g.diff);
          if (th.plan.wait != null) { th.t0 = S.t; th.wait = th.plan.wait; }   // מתחיל לחשוב כשהלוח נרגע
        }
        else if (th.plan.gen && th.plan.gen.next().done) th.plan.gen = null;
        const m = th.plan.out.move;
        if (!th.plan.gen && m && S.t - th.t0 >= th.wait) {
          S.think = null;
          if (th.plan.done) th.plan.done();
          S.cpuRem = m[2];
          placeStep(g, m[0], m[1]);
        }
      }
      if (g.state === 'play') hud(g);
    },

    idle(g) {
      const S = g.s;
      if (!S || !S.P) return;
      S.t += 1 / 60;
      stepWorld(g);
    },

    // בוט לבדיקות: בוחר מהלך חוקי ומבצע אותו דרך אותן לחיצות של שחקן
    bot(g) {
      const S = g.s;
      if (!humanTurn(g)) { S.botT = 0; return; }
      if (++S.botT < 14) return;
      S.botT = 0;
      if (S.removing) { activate(g, S.remList[Math.floor(Math.random() * S.remList.length)]); return; }
      if (!S.botPlan || !S.botPlan.length) {
        const ms = genMoves(S.P);
        const good = ms.filter(m => m[2] >= 0);
        const pool = good.length && Math.random() < 0.8 ? good : ms;
        const m = pool[Math.floor(Math.random() * pool.length)];
        if (!m) return;
        S.botPlan = m[0] < 0 ? [m[1]] : [m[0], m[1]];
      }
      activate(g, S.botPlan.shift());
    },

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (!S || !S.P) return;
      S.mouse = false;
      if (c === 'ArrowLeft' || c === 'KeyA') moveCursor(S, -1, 0);
      else if (c === 'ArrowRight' || c === 'KeyD') moveCursor(S, 1, 0);
      else if (c === 'ArrowUp' || c === 'KeyW') moveCursor(S, 0, -1);
      else if (c === 'ArrowDown' || c === 'KeyS') moveCursor(S, 0, 1);
      else if (e.repeat) return;
      else if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') { activate(g, S.cursor); return; }
      else if (c === 'Backspace' || c === 'KeyX') { S.sel = -1; return; }
      else return;
      if (humanTurn(g)) g.tone({ f: 1100 + S.cursor * 20, dur: 0.025, vol: 0.03 });
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || !S.P) return;
      const i = nearest(p.x, p.y, 40);
      if (type === 'move') { S.hover = i; S.mouse = true; g.canvas.style.cursor = i >= 0 && humanTurn(g) ? 'pointer' : 'default'; }
      else if (type === 'down') { S.mouse = true; if (i >= 0) activate(g, i); else if (S.sel >= 0) S.sel = -1; }
    },

    draw(g, ctx, alpha) {
      const S = g.s;
      if (!S || !S.P) return;
      const P = S.P, t = S.t + alpha / 60;
      drawBg(ctx, g.W, g.H, t);
      drawBoard(ctx, t);
      drawMill(ctx, CX, CY + 6, 60, S.spin);
      drawSide(g, ctx, S, 1, t);
      drawSide(g, ctx, S, 2, t);
      const human = humanTurn(g);
      const me = P.turn;
      // נקודות: אבני דריכה, ומה שמותר מואר
      let targets = [];
      if (human && !S.removing) {
        if (P.hand[me] > 0) { for (let i = 0; i < 24; i++) if (!P.b[i]) targets.push(i); }
        else if (S.sel >= 0) targets = legalTargets(P, S.sel);
      }
      for (let i = 0; i < 24; i++) {
        const q = PT[i];
        ctx.fillStyle = '#7d5a35'; ctx.beginPath(); ctx.arc(q.x, q.y + 2, 13, 0, TAU); ctx.fill();
        ctx.fillStyle = '#e9d3a8'; ctx.beginPath(); ctx.arc(q.x, q.y, 12, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(q.x - 3, q.y - 4, 4, 0, TAU); ctx.fill();
      }
      for (const i of targets) {
        const q = PT[i], k = 0.5 + 0.5 * Math.sin(t * 5 + i);
        ctx.save(); ctx.shadowColor = '#fff7b0'; ctx.shadowBlur = 14;
        ctx.strokeStyle = 'rgba(255,250,190,' + (0.55 + 0.4 * k).toFixed(2) + ')'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(PT[i].x, PT[i].y, 16 + k * 3, 0, TAU); ctx.stroke(); ctx.restore();
        if (targets.length < 24 || i === S.hover || i === S.cursor) { ctx.fillStyle = 'rgba(255,255,200,.5)'; ctx.beginPath(); ctx.arc(q.x, q.y, 7, 0, TAU); ctx.fill(); }
      }
      // טחנה שנסגרה: קו זוהר
      if (S.glow && t - S.glow.t0 < 1.6) {
        const a = 1 - Math.max(0, t - S.glow.t0 - 0.9) / 0.7;
        ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.lineCap = 'round'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 22;
        ctx.strokeStyle = SKIN[S.glow.p].tag; ctx.lineWidth = 12;
        for (let k = 0; k + 2 < S.glow.cells.length; k += 3) { const a1 = PT[S.glow.cells[k]], b1 = PT[S.glow.cells[k + 2]]; ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y); ctx.stroke(); }
        ctx.restore();
      }
      // כבשים
      const hidden = new Set(S.anims.filter(a => a.kind === 'walk').map(a => a.to));
      const order = [];
      for (let i = 0; i < 24; i++) if (P.b[i] && !hidden.has(i)) order.push(i);
      order.sort((a, b) => PT[a].y - PT[b].y);
      for (const i of order) {
        const q = PT[i], p = P.b[i];
        const jmp = S.jump[i] > 0 ? Math.sin((1 - S.jump[i]) * Math.PI) * 16 : 0;
        let x = q.x, y = q.y - 8 - jmp;
        if (S.wiggle && S.wiggle.i === i) x += Math.sin(S.wiggle.t * 1.4) * 5 * (1 - S.wiggle.t / 24);
        const sel = S.sel === i;
        const rem = S.removing && S.remList.includes(i) && !isCpu(S, me);
        const bob = sel ? Math.abs(Math.sin(t * 7)) * 7 : Math.sin(t * 2 + i * 1.3) * 1.2;
        const blink = ((t * 0.55 + i * 0.29) % 3.5) < 0.07;
        const happy = S.over && S.winner === p;
        drawSheep(ctx, x, y - bob, 27, p, { glow: sel ? 'rgba(255,247,176,.95)' : rem ? 'rgba(255,93,115,.8)' : null, blink, happy, lift: bob, ears: sel ? Math.sin(t * 12) * 0.2 : 0 });
        if (rem) {
          const k = 0.5 + 0.5 * Math.sin(t * 8);
          ctx.strokeStyle = 'rgba(255,80,110,' + (0.5 + 0.5 * k).toFixed(2) + ')'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
          ctx.beginPath(); ctx.arc(x, y + 2, 32 + k * 2, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        }
      }
      for (const a of S.anims) {
        const k = Math.min(1, a.t / a.dur), e = g.ease.inOut(k);
        const x = a.x0 + (a.x1 - a.x0) * e, y = a.y0 + (a.y1 - a.y0) * e - Math.sin(k * Math.PI) * a.hop - (a.kind === 'walk' ? 8 : 0);
        const R = a.kind === 'hop' ? 27 + (13 - 27) * e : a.fromHand ? 15 + 12 * e : 27;
        drawSheep(ctx, x, y, R, a.p, { blink: a.kind === 'hop', ears: Math.sin(a.t * 30) * 0.3, lift: Math.sin(k * Math.PI) * a.hop * 0.5 });
      }
      // סמן מקלדת
      if (human && !S.mouse) {
        const q = PT[S.cursor], k = 0.5 + 0.5 * Math.sin(t * 6);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.6 + 0.4 * k;
        const r = 34;
        for (let s = 0; s < 4; s++) { const a0 = s * Math.PI / 2 + Math.PI / 4; ctx.beginPath(); ctx.arc(q.x, q.y - 6, r, a0 - 0.4, a0 + 0.4); ctx.stroke(); }
        ctx.globalAlpha = 1;
      } else if (human && S.hover >= 0) {
        const q = PT[S.hover];
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y - 6, 32, 0, TAU); ctx.stroke();
      }
      if (!g.demo) drawPill(g, ctx, S, t);
    },

    destroy(g) { try { g.canvas.style.cursor = ''; } catch (e) {} },

    cover(ctx, w, h, k) {
      ctx.save();
      drawBg(ctx, w, h, 0);
      ctx.translate(w / 2 - 400 * 0.86, 12 - 30);
      ctx.scale(0.86, 0.86);
      ctx.translate(0, 30);
      drawBoard(ctx, 0);
      drawMill(ctx, CX, CY + 6, 60, 0.4);
      for (let i = 0; i < 24; i++) {
        const q = PT[i];
        ctx.fillStyle = '#7d5a35'; ctx.beginPath(); ctx.arc(q.x, q.y + 2, 13, 0, TAU); ctx.fill();
        ctx.fillStyle = '#e9d3a8'; ctx.beginPath(); ctx.arc(q.x, q.y, 12, 0, TAU); ctx.fill();
      }
      const white = [0, 1, 2, 11, 21, 15], black = [8, 9, 7, 13, 20, 4];
      ctx.save(); ctx.lineCap = 'round'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 24; ctx.strokeStyle = '#ff5d73'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(PT[0].x, PT[0].y); ctx.lineTo(PT[2].x, PT[2].y); ctx.stroke(); ctx.restore();
      const all = white.map(i => [i, 1]).concat(black.map(i => [i, 2])).sort((a, b) => PT[a[0]].y - PT[b[0]].y);
      for (const [i, p] of all) drawSheep(ctx, PT[i].x, PT[i].y - (i === 1 ? 22 : 8), 28, p, { happy: p === 1 && i < 3, glow: i < 3 ? 'rgba(255,247,176,.9)' : null });
      ctx.restore();
      // כבשה שחורה קופצת לדיר, ועוד כבשים בצדדים
      drawSheep(ctx, 120, 150, 40, 2, { blink: true, ears: 0.4 });
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 4; ctx.setLineDash([8, 10]);
      ctx.beginPath(); ctx.moveTo(250, 150); ctx.quadraticCurveTo(190, 60, 150, 120); ctx.stroke(); ctx.setLineDash([]);
      drawSheep(ctx, 850, 420, 48, 1, { happy: true });
      drawSheep(ctx, 110, 430, 44, 2, {});
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4, r = 40 + (i * 37) % 90;
        ctx.fillStyle = ['#ff5d73', '#ffd84d', '#ffffff', '#7fdcff'][i % 4];
        ctx.fillRect(w * 0.5 + Math.cos(a) * r * 4.2, 40 + Math.abs(Math.sin(a)) * r * 0.5, 8, 8);
      }
    },
  });

  function stepWorld(g) {
    const S = g.s;
    S.spin += 1 / 60 * (0.7 + Math.min(6, S.spinVBoost || 0));
    if (S.spinVBoost) S.spinVBoost *= 0.97;
    for (let i = S.anims.length - 1; i >= 0; i--) {
      const a = S.anims[i];
      a.t += 1 / 60;
      if (a.t >= a.dur) { S.anims.splice(i, 1); if (a.done) a.done(); }
    }
    if (S.wait > 0) { S.wait -= 1 / 60; if (S.wait <= 0) { S.wait = 0; const f = S.afterWait; S.afterWait = null; if (f) f(); } }
    for (let i = 0; i < 24; i++) if (S.jump[i] > 0) S.jump[i] = Math.max(0, S.jump[i] - 1 / 24);
    if (S.wiggle && ++S.wiggle.t > 24) S.wiggle = null;
  }
})();
