// ============================================================
//  מערת הפנינים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  משחק הזריעה העתיק (קאלה) מתחת לים: 6 גומות לכל צד וצדפה גדולה בקצה. מפזרים פנינים אחת-אחת נגד כיוון השעון,
//  פנינה אחרונה בצדפה שלך = עוד תור, ופנינה אחרונה בגומה ריקה שלך לוכדת את מה שמולה.
//  נגד המחשב (מינימקס עם תקציב, 3 רמות) או 2 שחקנים. כל פנינה עפה בקשת משלה.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const SEEDS = 4;
  const ST1 = 6, ST2 = 13;
  const X0 = 210, DX = 76, YB = 382, YT = 248, PR = 33;
  const STX = { 6: 690, 13: 110 }, STY = 315;
  const COLORS = ['#fffaf2', '#ffd1e3', '#d7c8ff', '#b8f1ff', '#ffe7a3', '#c6ffd9'];
  const DARK = ['#d6c9b4', '#e59bb8', '#a891e6', '#7ccbe0', '#e2bb55', '#86d6a4'];

  // ---------- חוקים ----------
  // P = { a: [14 מספרים], turn }. שחקן 1: גומות 0–5 וצדפה 6, שחקן 2: גומות 7–12 וצדפה 13
  const ownPit = (p, i) => (p === 1 ? i >= 0 && i <= 5 : i >= 7 && i <= 12);
  const storeOf = p => (p === 1 ? ST1 : ST2);
  function newPos(turn) { const a = []; for (let i = 0; i < 14; i++) a.push(i === ST1 || i === ST2 ? 0 : SEEDS); return { a, turn: turn || 1 }; }
  const clone = P => ({ a: P.a.slice(), turn: P.turn });
  const sideSum = (P, p) => { let s = 0; const o = p === 1 ? 0 : 7; for (let k = 0; k < 6; k++) s += P.a[o + k]; return s; };
  function legal(P) { const out = [], o = P.turn === 1 ? 0 : 7; for (let k = 0; k < 6; k++) if (P.a[o + k]) out.push(o + k); return out; }
  // מבצע מהלך. מחזיר את מסלול הפנינים, את הלכידה, האם יש עוד תור ואת "הניקוי" בסוף המשחק
  function play(P, i) {
    const me = P.turn, a = P.a, skip = me === 1 ? ST2 : ST1;
    let n = a[i], j = i;
    a[i] = 0;
    const path = [];
    while (n > 0) { j = (j + 1) % 14; if (j === skip) continue; a[j]++; n--; path.push(j); }
    const res = { path, last: j, extra: j === storeOf(me), cap: null, sweep: null };
    if (ownPit(me, j) && a[j] === 1) {
      const o = 12 - j;
      if (a[o] > 0) { res.cap = { pit: j, opp: o, n: a[o] + 1 }; a[storeOf(me)] += a[o] + 1; a[o] = 0; a[j] = 0; }
    }
    if (sideSum(P, 1) === 0 || sideSum(P, 2) === 0) {
      res.sweep = [];
      for (let k = 0; k < 14; k++) if (k !== ST1 && k !== ST2 && a[k]) { const to = k < 6 ? ST1 : ST2; res.sweep.push([k, to, a[k]]); a[to] += a[k]; a[k] = 0; }
      res.end = true;
    }
    if (!res.extra || res.end) P.turn = 3 - me;
    return res;
  }
  // לאן תגיע הפנינה האחרונה (לתצוגה מקדימה)
  function lastOf(P, i) { const me = P.turn, skip = me === 1 ? ST2 : ST1; let n = P.a[i], j = i; while (n > 0) { j = (j + 1) % 14; if (j !== skip) n--; } return j; }

  // ---------- המחשב: מינימקס עם אלפא-בטא (תור נוסף = אותו צד ממשיך) ----------
  function evaluate(P, me) {
    const op = 3 - me;
    return (P.a[storeOf(me)] - P.a[storeOf(op)]) * 4 + (sideSum(P, me) - sideSum(P, op));
  }
  function* search(P0, opt, rnd, out) {
    const me = P0.turn;
    let nodes = 0, abort = false, rootMove = -1;
    function* mm(P, d, a, b) {
      if (++nodes > opt.nodes) { abort = true; return 0; }
      if ((nodes & 1023) === 0) yield 0;
      let ms = legal(P);
      if (opt.hide && P.turn !== me && ms.length > 1) { const vis = ms.filter(i => !opt.hide(P, i, rootMove)); if (vis.length) ms = vis; }
      if (!ms.length || d <= 0) { let v = evaluate(P, me); if (opt.noise) v += (rnd() - 0.5) * opt.noise; return v; }
      const maxi = P.turn === me;
      let best = maxi ? -Infinity : Infinity;
      for (const i of ms) {
        const Q = clone(P), r = play(Q, i);
        let v;
        if (r.end) v = (Q.a[storeOf(me)] - Q.a[storeOf(3 - me)]) * 1000;
        else v = yield* mm(Q, r.extra ? d : d - 1, a, b);
        if (abort) return 0;
        if (maxi) { if (v > best) best = v; if (v > a) a = v; }
        else { if (v < best) best = v; if (v < b) b = v; }
        if (a >= b) break;
      }
      return best;
    }
    let root = opt.root ? opt.root.slice() : legal(P0);
    for (let k = root.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); const t = root[k]; root[k] = root[j]; root[j] = t; }
    out.move = root[0];
    for (let depth = 1; depth <= opt.depth; depth++) {
      let a = -Infinity, cur = -1;
      const sc = [];
      for (const i of root) {
        rootMove = i;
        const Q = clone(P0), r = play(Q, i);
        const v = r.end ? (Q.a[storeOf(me)] - Q.a[storeOf(3 - me)]) * 1000 : yield* mm(Q, depth - 1, a, Infinity);
        if (abort) break;
        sc.push([v, i]);
        if (v > a) { a = v; cur = i; }
      }
      if (abort) break;
      if (cur >= 0) out.move = cur;
      sc.sort((x, y) => y[0] - x[0]);
      root = sc.map(x => x[1]);
    }
  }
  // כיוונון לילדים 9–12: קל — רואה רק מהלך אחד ומתבלבל הרבה (ילד מנצח ~75%),
  // בינוני — רואה גם את תשובת היריב אבל עם הרבה רעש (~50%), קשה — 3 מהלכים קדימה עם טעויות קטנות (~30%)
  const LEVELS = [
    { depth: 1, noise: 14, random: 0.35, nodes: 2000 },
    { depth: 2, noise: 12, random: 0.38, nodes: 8000 },
    { depth: 3, noise: 8, random: 0.15, nodes: 20000 },
  ];
  function cpuPlan(P, diff) {
    const L = LEVELS[diff], out = { move: -1 }, ms = legal(P);
    if (Math.random() < L.random) { out.move = ms[Math.floor(Math.random() * ms.length)]; return { out, gen: null }; }
    return { out, gen: search(clone(P), L, Math.random, out) };
  }

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק (HumanBot.Human.SKILLS[g.diff]).
  // זמן מחשבה: H.ponder(מספר הגומות שאפשר לבחור) — זה הזמן שהוא מתלבט על המסך. במקום מהלך אקראי הוא טועה כמו אדם:
  // count = לספור לאן תגיע הפנינה האחרונה של גומה: זמן אקראי שממוצעו H.glance × count × (פנינים בגומה / 4, לפחות 1);
  // גומה שלא הספיק לספור עד שסיים לחשוב — הוא לא שוקל (תמיד לפחות הראשונה). look = לשים לב שהיריב יכול לקבל
  // עוד תור או ללכוד אחרי המהלך שלו: מה שלא שם לב אליו לא קיים בשבילו בחיפוש (הוא חושב שהיריב יזרע סתם).
  // depth = כמה מהלכים קדימה, noise = עין לא מדויקת בהערכת מצב. אם human.js חסר — cpuPlan הרגיל.
  // נמדד מול ילד-מדמה Human(0.6) (tools/hb-c/mancala.js): הילד מנצח קל ~76%, בינוני ~51%, קשה ~30%
  const HLEVELS = [
    { depth: 1, count: 1.0, look: 3, noise: 10, nodes: 2000 },
    { depth: 2, count: 0.6, look: 2, noise: 8, nodes: 8000 },
    { depth: 3, count: 0.4, look: 0.85, noise: 6, nodes: 20000 },
  ];
  function newMind(diff, seed) { return { L: HLEVELS[diff], H: new HumanBot.Human(HumanBot.Human.SKILLS[diff], seed) }; }
  // מספר "אקראי" קבוע לכל זוג (מהלך שלו, תשובה של היריב) בתור הזה: אותה תשובה בכל עומק של החיפוש
  function hashU(a, b, c) {
    let x = Math.imul(a ^ Math.imul(b + 1, 0x9E3779B1) ^ Math.imul(c + 1, 0x85EBCA77), 0x27D4EB2F);
    x ^= x >>> 15; x = Math.imul(x, 0x2C1B3C6D); x ^= x >>> 13;
    return (x >>> 0) / 4294967296;
  }
  // תור של אדם: { out, gen, wait } כמו cpuPlan
  function humanPlan(P, mind) {
    const H = mind.H, L = mind.L, ms = legal(P), out = { move: ms[0] };
    const T = H.ponder(ms.length);
    const cnt = i => Math.max(1, P.a[i] / 4);
    const looks = ms.map(i => ({ i, t: H.exponential(H.glance * L.count * cnt(i)) })).sort((x, y) => x.t - y.t);
    const root = looks.filter((x, k) => k === 0 || x.t <= T).map(x => x.i);
    out.move = root[0];
    if (root.length === 1) return { out, gen: null, wait: T };
    const seed = (H.uniform() * 4294967296) >>> 0, pNot = Math.exp(-T / (H.glance * L.look));
    // תשובה של היריב שמביאה לו עוד תור או לכידה — מוסתרת אם לא שם לב אליה
    const hide = (Q, i, rm) => {
      if (lastOf(Q, i) === storeOf(Q.turn)) return hashU(seed, rm, i) < pNot;
      const R = clone(Q), r = play(R, i);
      return !!r.cap && hashU(seed, rm, i + 20) < pNot;
    };
    const opt = { depth: L.depth, noise: L.noise, nodes: L.nodes, root, hide };
    return { out, gen: search(clone(P), opt, () => H.uniform(), out), wait: T };
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'מערת הפנינים', help: ['בחר גומה בשורה שלך — הפנינים מתפזרות אחת-אחת נגד כיוון השעון', 'פנינה אחרונה בצדפה הגדולה שלך = עוד תור!', 'פנינה אחרונה בגומה ריקה שלך — לוכדים גם את הפנינים שמולה', 'כשצד אחד מתרוקן, כל אחד לוקח את מה שנשאר אצלו. הכי הרבה פנינים מנצח', 'עכבר: לחיצה על גומה · מקלדת: חצים ורווח, או 1–6'], helpTouch: ['גע בגומה בשורה שלך — הפנינים מתפזרות אחת-אחת נגד כיוון השעון', 'פנינה אחרונה בצדפה הגדולה שלך = עוד תור!', 'פנינה אחרונה בגומה ריקה שלך — לוכדים גם את הפנינים שמולה', 'כשצד אחד מתרוקן, כל אחד לוקח את מה שנשאר אצלו. הכי הרבה פנינים מנצח'], streak: 'רצף ניצחונות', you: 'אתה', yourTurn: 'התור שלך — בחר גומה', thinking: 'המחשב חושב…', extra: 'עוד תור!', caught: 'לכדת {n}!', cpuCaught: 'המחשב לכד {n}', empty: 'הגומה הזאת ריקה', notYours: 'זו הגומה של היריב', sweep: 'צד אחד התרוקן — כל אחד אוסף את שלו', cpuWins: 'המחשב ניצח', final: 'פנינים: {a} מול {b}', starts: '{name} מתחיל', tip1: 'טיפ: חפש גומה שהפנינה האחרונה שלה נוחתת בצדפה — עוד תור!', tip2: 'טיפ: שמור גומה ריקה מול ערימה גדולה של היריב', tip3: 'טיפ: לפני שאתה מפזר, בדוק מה היריב יוכל ללכוד', hint: 'החץ מראה איפה תנחת הפנינה האחרונה' },
    en: { title: 'Pearl Cave', help: ['Pick a pit in your row — its pearls spread one by one, counter-clockwise', 'Last pearl in your big shell = another turn!', 'Last pearl in an empty pit of yours — capture the pearls across from it too', 'When one side is empty, each player keeps what is left on their side. Most pearls wins', 'Mouse: click a pit · Keyboard: arrows and Space, or 1–6'], helpTouch: ['Tap a pit in your row — its pearls spread one by one, counter-clockwise', 'Last pearl in your big shell = another turn!', 'Last pearl in an empty pit of yours — capture the pearls across from it too', 'When one side is empty, each player keeps what is left on their side. Most pearls wins'], streak: 'Win streak', you: 'You', yourTurn: 'Your turn — pick a pit', thinking: 'Computer is thinking…', extra: 'Another turn!', caught: 'You caught {n}!', cpuCaught: 'Computer caught {n}', empty: 'That pit is empty', notYours: "That's your rival's pit", sweep: 'A side is empty — everyone collects their own', cpuWins: 'The computer wins', final: 'Pearls: {a} to {b}', starts: '{name} starts', tip1: 'Tip: look for a pit whose last pearl lands in your shell — another turn!', tip2: "Tip: keep an empty pit across from your rival's big pile", tip3: 'Tip: before you sow, check what your rival could capture', hint: 'The arrow shows where the last pearl lands' },
    ar: { title: 'كهف اللآلئ', help: ['اختر حفرة في صفك — تتوزع لآلئها واحدة واحدة عكس عقارب الساعة', 'آخر لؤلؤة في صدفتك الكبيرة = دور إضافي!', 'آخر لؤلؤة في حفرة فارغة لك — تلتقط أيضاً اللآلئ المقابلة لها', 'عندما يفرغ أحد الجانبين، يأخذ كل لاعب ما بقي في جانبه. الأكثر لآلئ يفوز', 'الفأرة: انقر على حفرة · لوحة المفاتيح: الأسهم والمسافة، أو 1–6'], helpTouch: ['المس حفرة في صفك — تتوزع لآلئها واحدة واحدة عكس عقارب الساعة', 'آخر لؤلؤة في صدفتك الكبيرة = دور إضافي!', 'آخر لؤلؤة في حفرة فارغة لك — تلتقط أيضاً اللآلئ المقابلة لها', 'عندما يفرغ أحد الجانبين، يأخذ كل لاعب ما بقي في جانبه. الأكثر لآلئ يفوز'], streak: 'انتصارات متتالية', you: 'أنت', yourTurn: 'دورك — اختر حفرة', thinking: 'الكمبيوتر يفكر…', extra: 'دور إضافي!', caught: 'التقطت {n}!', cpuCaught: 'الكمبيوتر التقط {n}', empty: 'هذه الحفرة فارغة', notYours: 'هذه حفرة الخصم', sweep: 'فرغ أحد الجانبين — كل واحد يجمع ما لديه', cpuWins: 'فاز الكمبيوتر', final: 'اللآلئ: {a} مقابل {b}', starts: '{name} يبدأ', tip1: 'نصيحة: ابحث عن حفرة تنتهي آخر لؤلؤة منها في صدفتك — دور إضافي!', tip2: 'نصيحة: احتفظ بحفرة فارغة مقابل كومة كبيرة للخصم', tip3: 'نصيحة: قبل التوزيع، انظر ماذا يستطيع خصمك أن يلتقط', hint: 'السهم يبيّن أين تنزل آخر لؤلؤة' },
    es: { title: 'La Cueva de las Perlas', help: ['Elige un hoyo de tu fila: sus perlas se reparten una a una, en sentido antihorario', '¡Última perla en tu concha grande = otro turno!', 'Última perla en un hoyo tuyo vacío: capturas también las perlas de enfrente', 'Cuando un lado se vacía, cada uno se queda con lo que tiene. Gana quien tenga más perlas', 'Ratón: clic en un hoyo · Teclado: flechas y Espacio, o 1–6'], helpTouch: ['Toca un hoyo de tu fila: sus perlas se reparten una a una, en sentido antihorario', '¡Última perla en tu concha grande = otro turno!', 'Última perla en un hoyo tuyo vacío: capturas también las perlas de enfrente', 'Cuando un lado se vacía, cada uno se queda con lo que tiene. Gana quien tenga más perlas'], streak: 'Racha', you: 'Tú', yourTurn: 'Tu turno: elige un hoyo', thinking: 'La computadora piensa…', extra: '¡Otro turno!', caught: '¡Capturaste {n}!', cpuCaught: 'La computadora capturó {n}', empty: 'Ese hoyo está vacío', notYours: 'Ese hoyo es del rival', sweep: 'Un lado está vacío: cada uno recoge lo suyo', cpuWins: 'Gana la computadora', final: 'Perlas: {a} a {b}', starts: 'Empieza {name}', tip1: 'Consejo: busca un hoyo cuya última perla caiga en tu concha: ¡otro turno!', tip2: 'Consejo: deja un hoyo vacío frente a un montón grande del rival', tip3: 'Consejo: antes de sembrar, mira qué podría capturar tu rival', hint: 'La flecha muestra dónde cae la última perla' },
    fr: { title: 'La Grotte aux Perles', help: ['Choisis un trou de ta rangée : ses perles se répartissent une à une, dans le sens inverse des aiguilles', 'Dernière perle dans ton grand coquillage = un tour de plus !', 'Dernière perle dans un de tes trous vides : tu captures aussi les perles d\'en face', 'Quand un côté est vide, chacun garde ce qui reste chez lui. Le plus de perles gagne', 'Souris : clic sur un trou · Clavier : flèches et Espace, ou 1–6'], helpTouch: ['Touche un trou de ta rangée : ses perles se répartissent une à une, dans le sens inverse des aiguilles', 'Dernière perle dans ton grand coquillage = un tour de plus !', 'Dernière perle dans un de tes trous vides : tu captures aussi les perles d\'en face', 'Quand un côté est vide, chacun garde ce qui reste chez lui. Le plus de perles gagne'], streak: 'Série', you: 'Toi', yourTurn: 'À toi : choisis un trou', thinking: "L'ordinateur réfléchit…", extra: 'Encore un tour !', caught: 'Tu captures {n} !', cpuCaught: "L'ordinateur capture {n}", empty: 'Ce trou est vide', notYours: "C'est le trou de l'adversaire", sweep: 'Un côté est vide : chacun ramasse le sien', cpuWins: "L'ordinateur gagne", final: 'Perles : {a} à {b}', starts: '{name} commence', tip1: 'Astuce : cherche un trou dont la dernière perle tombe dans ton coquillage !', tip2: "Astuce : garde un trou vide en face d'un gros tas adverse", tip3: "Astuce : avant de semer, regarde ce que l'adversaire pourrait capturer", hint: 'La flèche montre où tombe la dernière perle' },
    pt: { title: 'Caverna das Pérolas', help: ['Escolha uma cova da sua fila — as pérolas se espalham uma a uma, no sentido anti-horário', 'Última pérola na sua concha grande = mais uma vez!', 'Última pérola numa cova sua vazia — capture também as pérolas da frente', 'Quando um lado esvazia, cada um fica com o que sobrou do seu lado. Mais pérolas vence', 'Mouse: clique numa cova · Teclado: setas e Espaço, ou 1–6'], helpTouch: ['Toque numa cova da sua fila — as pérolas se espalham uma a uma, no sentido anti-horário', 'Última pérola na sua concha grande = mais uma vez!', 'Última pérola numa cova sua vazia — capture também as pérolas da frente', 'Quando um lado esvazia, cada um fica com o que sobrou do seu lado. Mais pérolas vence'], streak: 'Sequência', you: 'Você', yourTurn: 'Sua vez — escolha uma cova', thinking: 'O computador está pensando…', extra: 'Mais uma vez!', caught: 'Você capturou {n}!', cpuCaught: 'O computador capturou {n}', empty: 'Essa cova está vazia', notYours: 'Essa cova é do rival', sweep: 'Um lado esvaziou — cada um recolhe o seu', cpuWins: 'O computador venceu', final: 'Pérolas: {a} a {b}', starts: '{name} começa', tip1: 'Dica: procure uma cova cuja última pérola caia na sua concha!', tip2: 'Dica: deixe uma cova vazia em frente a um montão do rival', tip3: 'Dica: antes de semear, veja o que o rival poderia capturar', hint: 'A seta mostra onde cai a última pérola' },
    ru: { title: 'Жемчужная пещера', help: ['Выбери лунку в своём ряду — жемчужины раскладываются по одной, против часовой стрелки', 'Последняя жемчужина в твоей большой ракушке = ещё ход!', 'Последняя жемчужина в твоей пустой лунке — забираешь и жемчуг напротив', 'Когда одна сторона пустеет, каждый забирает своё. У кого больше жемчуга — тот победил', 'Мышь: клик по лунке · Клавиатура: стрелки и Пробел или 1–6'], helpTouch: ['Коснись лунки в своём ряду — жемчужины раскладываются по одной, против часовой стрелки', 'Последняя жемчужина в твоей большой ракушке = ещё ход!', 'Последняя жемчужина в твоей пустой лунке — забираешь и жемчуг напротив', 'Когда одна сторона пустеет, каждый забирает своё. У кого больше жемчуга — тот победил'], streak: 'Серия побед', you: 'Ты', yourTurn: 'Твой ход — выбери лунку', thinking: 'Компьютер думает…', extra: 'Ещё ход!', caught: 'Ты забрал {n}!', cpuCaught: 'Компьютер забрал {n}', empty: 'Эта лунка пустая', notYours: 'Это лунка соперника', sweep: 'Одна сторона пуста — каждый забирает своё', cpuWins: 'Компьютер победил', final: 'Жемчуг: {a} против {b}', starts: 'Начинает {name}', tip1: 'Совет: ищи лунку, чья последняя жемчужина попадёт в ракушку — ещё ход!', tip2: 'Совет: держи пустую лунку напротив большой кучки соперника', tip3: 'Совет: прежде чем сеять, проверь, что сможет забрать соперник', hint: 'Стрелка показывает, куда упадёт последняя жемчужина' },
    de: { title: 'Perlenhöhle', help: ['Wähle eine Mulde in deiner Reihe — ihre Perlen wandern einzeln gegen den Uhrzeigersinn', 'Letzte Perle in deiner großen Muschel = noch ein Zug!', 'Letzte Perle in einer leeren eigenen Mulde — du fängst auch die Perlen gegenüber', 'Ist eine Seite leer, behält jeder, was auf seiner Seite liegt. Die meisten Perlen gewinnen', 'Maus: Mulde anklicken · Tastatur: Pfeile und Leertaste oder 1–6'], helpTouch: ['Tippe eine Mulde in deiner Reihe — ihre Perlen wandern einzeln gegen den Uhrzeigersinn', 'Letzte Perle in deiner großen Muschel = noch ein Zug!', 'Letzte Perle in einer leeren eigenen Mulde — du fängst auch die Perlen gegenüber', 'Ist eine Seite leer, behält jeder, was auf seiner Seite liegt. Die meisten Perlen gewinnen'], streak: 'Siegesserie', you: 'Du', yourTurn: 'Du bist dran — wähle eine Mulde', thinking: 'Der Computer denkt…', extra: 'Noch ein Zug!', caught: 'Du fängst {n}!', cpuCaught: 'Der Computer fängt {n}', empty: 'Diese Mulde ist leer', notYours: 'Das ist die Mulde des Gegners', sweep: 'Eine Seite ist leer — jeder sammelt seine ein', cpuWins: 'Der Computer gewinnt', final: 'Perlen: {a} zu {b}', starts: '{name} beginnt', tip1: 'Tipp: Such eine Mulde, deren letzte Perle in deiner Muschel landet!', tip2: 'Tipp: Halte eine leere Mulde gegenüber einem großen Haufen des Gegners', tip3: 'Tipp: Schau vor dem Säen, was der Gegner fangen könnte', hint: 'Der Pfeil zeigt, wo die letzte Perle landet' },
  };

  // ---------- מיקומים ----------
  function pitXY(i) {
    if (i === ST1 || i === ST2) return { x: STX[i], y: STY };
    if (i < 6) return { x: X0 + i * DX, y: YB };
    return { x: X0 + (12 - i) * DX, y: YT };
  }
  // מיקום פנינה מספר k בתוך גומה (ספירלה של חמניה; בצדפה — אליפסה גבוהה)
  function seedSpot(i, k, n) {
    const store = i === ST1 || i === ST2;
    const maxR = store ? 34 : PR - 11;
    const sc = n > 1 ? Math.min(1, maxR / (6.8 * Math.sqrt(n - 1) + 0.01)) : 1;
    const r = 6.8 * Math.sqrt(k) * sc, a = k * 2.39996;
    const c = pitXY(i);
    return { x: c.x + Math.cos(a) * r * (store ? 0.9 : 1), y: c.y + Math.sin(a) * r * (store ? 2.6 : 1) };
  }
  const SEED_R = 9;

  // ---------- מצב המשחק ----------
  const tallyKey = g => (g.mode === '2p' ? '2p' : 'cpu' + g.diff);
  const isCpu = (S, p) => S.vsCpu && p === 2;
  const busy = S => S.fly.length > 0 || S.wait > 0 || S.ending;
  function humanTurn(g) { const S = g.s; return g.state === 'play' && !S.over && !busy(S) && !S.think && !isCpu(S, S.P.turn); }
  const nameOf = (g, S, p) => (S.vsCpu ? g.t(p === 1 ? 'you' : 'cpu') : g.t(p === 1 ? 'p1' : 'p2'));
  const SKIN = { 1: { main: '#ff8a3d', glow: '#ffb27a', dark: '#c4521a' }, 2: { main: '#b07cff', glow: '#d2b4ff', dark: '#6c3fc2' } };

  function hud(g) {
    const S = g.s;
    if (S.vsCpu) {
      const b = g.getBest();
      g.hud([[g.t('streak'), String(S.streak), '#ffd84d'], [g.t('best'), b == null ? '—' : String(Math.max(b, S.streak))], [g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]]);
    } else {
      const tl = S.keep.tally['2p'] || [0, 0];
      g.hud([[g.t('p1'), String(tl[0]), SKIN[1].glow], [g.t('p2'), String(tl[1]), SKIN[2].glow]]);
    }
  }

  function makeSeeds(S) {
    S.V = [];
    let id = 0;
    for (let i = 0; i < 14; i++) {
      const arr = [];
      for (let k = 0; k < S.P.a[i]; k++) arr.push({ id: id++, c: (i * 3 + k * 5 + Math.floor(Math.random() * 6)) % COLORS.length, jx: (Math.random() - 0.5) * 3, jy: (Math.random() - 0.5) * 3 });
      S.V.push(arr);
    }
  }
  // תור של פעולות ציור: כל פריט מעיף פנינה אחת (או כמה) ממקום למקום
  function launch(S, seed, from, to, delay, dur, hop) {
    const a = seed.pos || pitXY(from);
    S.fly.push({ seed, to, x0: a.x, y0: a.y, t: -delay, dur: dur || 0.34, hop: hop == null ? 46 : hop });
  }
  function doMove(g, i) {
    const S = g.s, P = S.P, me = P.turn;
    const seeds = S.V[i].splice(0);
    S.lastPick = i;
    if (!isCpu(S, me)) S.moves++;
    S.hand = { i, t: S.t };
    const res = play(P, i);
    S.res = res;
    g.sfx('pop', { p: 0.9 });
    // הפנינים קמות מהגומה ועפות אחת-אחת לאורך המסלול
    const src = pitXY(i);
    seeds.forEach((sd, k) => { sd.pos = { x: src.x + Math.cos(k * 2.4) * 8, y: src.y - 34 - (k % 4) * 3 }; });
    const gap = res.path.length > 14 ? 0.08 : 0.13;
    res.path.forEach((to, k) => launch(S, seeds[k], i, to, 0.18 + k * gap, 0.34, 38 + Math.min(40, Math.abs(pitXY(to).x - src.x) * 0.06)));
    S.held = seeds;
    S.afterFly = () => afterSow(g, me, res);
  }
  function afterSow(g, me, res) {
    const S = g.s;
    S.held = [];
    const L = pitXY(res.last);
    if (res.cap) {
      const st = storeOf(me), c = res.cap;
      const moving = S.V[c.opp].splice(0).concat(S.V[c.pit].splice(0));
      moving.forEach((sd, k) => launch(S, sd, c.opp, st, 0.25 + k * 0.05, 0.5, 70));
      const op = pitXY(c.opp);
      g.burst(op.x, op.y, { n: 22, color: ['#ffffff', '#b8f1ff', '#ffd1e3', SKIN[me].glow], speed: 4, life: 36, size: 6 });
      g.float(op.x, op.y - 40, isCpu(S, me) ? g.t('cpuCaught', { n: c.n }) : g.t('caught', { n: c.n }), { color: SKIN[me].glow, size: 26 });
      g.sfx('coin'); g.shake(3);
      S.mood[me] = ['happy', S.t + 1.4]; S.mood[3 - me] = ['sad', S.t + 1.4];
    }
    if (res.extra && !res.end) {
      g.float(Math.max(110, Math.min(690, L.x)), L.y - 70, g.t('extra'), { color: '#ffe680', size: 28 });
      g.sfx('power');
      g.burst(L.x, L.y - 20, { n: 18, color: ['#ffe680', '#ffffff', SKIN[me].glow], speed: 3.5, life: 34, size: 5 });
      S.mood[me] = ['happy', S.t + 1.2];
      S.clam[storeOf(me)] = 1;
    }
    if (res.end) S.ending = true;
    if (res.sweep && res.sweep.length) {
      g.after(res.cap ? 0.9 : 0.3, () => {
        g.msg(g.t('sweep'), 1500, '#bde7ff');
        let k = 0;
        for (const [from, to] of res.sweep) for (const sd of S.V[from].splice(0)) launch(S, sd, from, to, 0.2 + (k++) * 0.04, 0.55, 80);
        S.afterFly = () => finish(g);
      });
      S.wait = res.cap ? 1.0 : 0.4;
      return;
    }
    if (res.end) { S.afterFly = () => finish(g); if (!S.fly.length) { S.afterFly = null; finish(g); } return; }
    S.afterFly = null;
    S.wait = res.cap ? 0.85 : 0.25;
    S.afterWait = () => beginTurn(g);
  }
  function beginTurn(g) {
    const S = g.s;
    if (S.over || g.demo) return;
    if (isCpu(S, S.P.turn)) S.think = { t0: S.t, wait: 0.6 + Math.random() * 0.6, plan: null, hover: 7 + Math.floor(Math.random() * 6), hT: S.t };
  }
  function finishLater(g, o, sec) { g.s.pendingEnd = { o: Object.assign({ sound: 'none', delay: 350 }, o), at: g.s.t + (sec || 1.2) }; }
  function finish(g) {
    const S = g.s, a = S.P.a[ST1], b = S.P.a[ST2];
    S.over = true;
    const text = g.t('final', { a, b });
    if (a === b) { S.winner = 0; g.sfx('score'); finishLater(g, { result: 'draw', score: null, text }, 0.9); return; }
    const p = a > b ? 1 : 2;
    S.winner = p;
    S.mood[p] = ['happy', S.t + 99]; S.mood[3 - p] = ['sad', S.t + 99];
    const tk = tallyKey(g);
    const tl = S.keep.tally[tk] = S.keep.tally[tk] || [0, 0];
    tl[p - 1]++;
    g.flash('#ffffff', 0.18);
    const st = pitXY(storeOf(p));
    for (let k = 0; k < 4; k++) g.burst(st.x, st.y - 40, { n: 20, color: ['#ffffff', '#ffe680', '#b8f1ff', '#ffd1e3'], speed: 6, life: 80, size: 6, gravity: 0.12, spread: Math.PI, dir: -Math.PI / 2 });
    if (S.vsCpu) {
      if (p === 1) {
        const best = g.getBest();
        S.streak++; g.save('streak' + g.diff, S.streak); hud(g);
        g.sfx(best !== null && S.streak > best ? 'record' : 'win');
        finishLater(g, { result: 'win', score: S.streak, scoreLabel: g.t('streak'), text });
      } else {
        S.streak = 0; g.save('streak' + g.diff, 0); hud(g);
        g.sfx('lose');
        finishLater(g, { result: 'lose', score: null, text: text + ' · ' + g.t('tip' + (1 + Math.floor(Math.random() * 3))) });
      }
    } else { hud(g); g.sfx('win'); finishLater(g, { winner: nameOf(g, S, p), score: null, text }); }
  }

  function activate(g, i) {
    const S = g.s, P = S.P;
    if (!humanTurn(g)) return;
    if (!ownPit(P.turn, i)) { if (i >= 0 && i !== ST1 && i !== ST2) { g.sfx('error'); S.wiggle = { i, t: 0 }; g.msg(g.t('notYours'), 900, '#ffb3c0'); } return; }
    S.cursor = i;
    if (!P.a[i]) { g.sfx('error'); S.wiggle = { i, t: 0 }; g.msg(g.t('empty'), 900, '#ffb3c0'); return; }
    doMove(g, i);
  }
  function pitAt(x, y) {
    for (let i = 0; i < 14; i++) {
      const c = pitXY(i);
      if (i === ST1 || i === ST2) { if (Math.abs(x - c.x) < 44 && Math.abs(y - c.y) < 100) return i; }
      else if ((x - c.x) ** 2 + (y - c.y) ** 2 < 40 * 40) return i;
    }
    return -1;
  }
  // הגומות של השחקן שתורו, משמאל לימין על המסך
  const rowOf = p => (p === 1 ? [0, 1, 2, 3, 4, 5] : [12, 11, 10, 9, 8, 7]);

  // ---------- ציור ----------
  function drawBg(c, w, h, t) {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#0d5f86'); gr.addColorStop(0.55, '#0a3f6b'); gr.addColorStop(1, '#0b2547');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    // קרני אור מלמעלה
    c.save(); c.globalAlpha = 0.09; c.fillStyle = '#bff4ff';
    for (let k = 0; k < 5; k++) {
      const x = w * (0.1 + k * 0.22) + Math.sin(t * 0.3 + k) * 20;
      c.beginPath(); c.moveTo(x - 30, 0); c.lineTo(x + 30, 0); c.lineTo(x + 120, h); c.lineTo(x - 10, h); c.closePath(); c.fill();
    }
    c.restore();
    // חול, אצות ובועות
    c.fillStyle = '#c9a66b'; c.beginPath(); c.moveTo(0, h - 40); c.quadraticCurveTo(w * 0.3, h - 70, w * 0.6, h - 45); c.quadraticCurveTo(w * 0.85, h - 25, w, h - 55); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    for (let k = 0; k < 7; k++) {
      const bx = (k * 137 + 40) % w, hh = 60 + (k * 53) % 70;
      c.strokeStyle = k % 2 ? '#2f9e6b' : '#45b87c'; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(bx, h - 30);
      for (let s = 1; s <= 6; s++) c.lineTo(bx + Math.sin(t * 1.5 + s * 0.9 + k) * 6 * (s / 6), h - 30 - hh * s / 6);
      c.stroke();
    }
    c.fillStyle = 'rgba(200,240,255,.35)';
    for (let k = 0; k < 18; k++) {
      const x = (k * 97) % w + Math.sin(t + k) * 6, y = h - ((t * 26 + k * 61) % (h + 40));
      c.beginPath(); c.arc(x, y, 2 + (k % 4), 0, TAU); c.fill();
    }
  }
  function drawBoard(c) {
    c.save();
    c.shadowColor = 'rgba(0,10,30,.55)'; c.shadowBlur = 24; c.shadowOffsetY = 10;
    GK.U.rr(c, 50, 160, 700, 310, 120);
    const gr = c.createLinearGradient(0, 160, 0, 470);
    gr.addColorStop(0, '#ff9fae'); gr.addColorStop(0.5, '#f07d92'); gr.addColorStop(1, '#c95470');
    c.fillStyle = gr; c.fill();
    c.restore();
    // נקודות של אלמוג
    const rnd = GK.U.seeded(5);
    c.fillStyle = 'rgba(255,220,230,.35)';
    for (let k = 0; k < 60; k++) { const x = 80 + rnd() * 640, y = 175 + rnd() * 280; c.beginPath(); c.arc(x, y, 1.5 + rnd() * 3, 0, TAU); c.fill(); }
    c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.35)'; GK.U.rr(c, 58, 168, 684, 294, 114); c.stroke();
    // הגומות
    for (let i = 0; i < 14; i++) {
      const p = pitXY(i);
      if (i === ST1 || i === ST2) drawShell(c, p.x, p.y, i === ST1 ? 1 : 2);
      else {
        const g2 = c.createRadialGradient(p.x, p.y - 8, 4, p.x, p.y, PR + 2);
        g2.addColorStop(0, '#7a2442'); g2.addColorStop(1, '#a8395a');
        c.fillStyle = g2; c.beginPath(); c.arc(p.x, p.y, PR, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,230,236,.55)'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y + 1.5, PR, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
        c.strokeStyle = 'rgba(80,10,30,.45)'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y - 1.5, PR, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke();
      }
    }
  }
  function drawShell(c, x, y, p) {
    // צדפה גדולה פתוחה: קערה מפוספסת
    const w = 50, h = 118;
    const g1 = c.createLinearGradient(x - w, 0, x + w, 0);
    g1.addColorStop(0, '#6a1f3c'); g1.addColorStop(0.5, '#8e2c50'); g1.addColorStop(1, '#6a1f3c');
    c.fillStyle = g1; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.clip();
    c.strokeStyle = 'rgba(255,200,220,.16)'; c.lineWidth = 5;
    for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x, y + h + 10); c.lineTo(x + k * 22, y - h - 10); c.stroke(); }
    c.restore();
    c.strokeStyle = SKIN[p].main; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, w - 6, h - 6, 0, Math.PI * 0.6, Math.PI * 1.4); c.stroke();
  }
  // פנינים מוכנות מראש (תמונה לכל צבע) — 48 פנינים בכל פריים בלי לחשב מעברי צבע מחדש
  const PC = { res: 0, img: [] };
  function pearlSprite(c, col) {
    if (typeof document === 'undefined' || !c.getTransform) return null;
    let res = 2;
    try { res = Math.max(1, Math.min(4, Math.round(Math.hypot(c.getTransform().a, c.getTransform().b) * 2) / 2)); } catch (e) { return null; }
    if (PC.res !== res) { PC.res = res; PC.img = []; }
    if (!PC.img[col]) {
      const S2 = Math.ceil((SEED_R * 2 + 6) * res), cv = document.createElement('canvas');
      cv.width = S2; cv.height = S2;
      const cc = cv.getContext('2d'); cc.scale(res, res);
      paintPearl(cc, SEED_R + 2, SEED_R + 2, col, SEED_R);
      PC.img[col] = cv;
    }
    return PC.img[col];
  }
  function drawPearl(c, x, y, col, r) {
    if (!r || r === SEED_R) {
      const im = pearlSprite(c, col);
      if (im) { const sz = SEED_R * 2 + 6; c.drawImage(im, x - SEED_R - 2, y - SEED_R - 2, sz, sz); return; }
    }
    paintPearl(c, x, y, col, r || SEED_R);
  }
  function paintPearl(c, x, y, col, r) {
    c.fillStyle = 'rgba(40,0,20,.28)'; c.beginPath(); c.arc(x + 1.2, y + 2, r, 0, TAU); c.fill();
    const g1 = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g1.addColorStop(0, '#ffffff'); g1.addColorStop(0.45, COLORS[col]); g1.addColorStop(1, DARK[col]);
    c.fillStyle = g1; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.38, r * 0.22, 0, TAU); c.fill();
  }
  // סרטן (שחקן 1) ותמנון (שחקן 2 / המחשב)
  function drawCrab(c, x, y, s, mood, t) {
    const k = SKIN[1];
    c.save(); c.translate(x, y); c.scale(s, s);
    const wave = mood === 'happy' ? Math.sin(t * 14) * 0.5 : Math.sin(t * 2) * 0.1;
    c.strokeStyle = k.dark; c.lineWidth = 4; c.lineCap = 'round';
    for (const sd of [-1, 1]) for (let l = 0; l < 3; l++) { c.beginPath(); c.moveTo(sd * 18, 6 + l * 5); c.lineTo(sd * 32, 12 + l * 7); c.lineTo(sd * 36, 22 + l * 6); c.stroke(); }
    for (const sd of [-1, 1]) {
      c.save(); c.translate(sd * 20, -4); c.rotate(sd * (-0.6 - wave));
      c.strokeStyle = k.main; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -20); c.stroke();
      c.fillStyle = k.main; c.beginPath(); c.arc(0, -28, 10, 0, TAU); c.fill();
      c.fillStyle = '#0a3f6b'; c.beginPath(); c.moveTo(0, -28); c.lineTo(-5, -40); c.lineTo(5, -40); c.closePath(); c.fill();
      c.restore();
    }
    const gb = c.createRadialGradient(-6, -6, 3, 0, 0, 28);
    gb.addColorStop(0, '#ffc49a'); gb.addColorStop(1, k.main);
    c.fillStyle = gb; c.beginPath(); c.ellipse(0, 6, 28, 19, 0, 0, TAU); c.fill();
    for (const sd of [-1, 1]) {
      c.strokeStyle = k.dark; c.lineWidth = 3; c.beginPath(); c.moveTo(sd * 8, -6); c.lineTo(sd * 10, -18); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(sd * 10, -21, 6, 0, TAU); c.fill();
      c.fillStyle = '#222'; c.beginPath(); c.arc(sd * 10 + 1, -20, 3, 0, TAU); c.fill();
    }
    c.strokeStyle = '#7a2c0c'; c.lineWidth = 2.5;
    if (mood === 'sad') { c.beginPath(); c.arc(0, 16, 6, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    else { c.beginPath(); c.arc(0, 6, 7, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); }
    c.fillStyle = 'rgba(255,120,120,.45)'; c.beginPath(); c.arc(-15, 10, 4, 0, TAU); c.arc(15, 10, 4, 0, TAU); c.fill();
    c.restore();
  }
  function drawOcto(c, x, y, s, mood, t, robot) {
    const k = SKIN[2];
    c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = k.main; c.lineWidth = 7; c.lineCap = 'round';
    for (let l = 0; l < 6; l++) {
      const bx = -20 + l * 8;
      c.beginPath(); c.moveTo(bx, 10);
      for (let q = 1; q <= 4; q++) c.lineTo(bx + (l - 2.5) * q * 2.2 + Math.sin(t * 3 + l + q) * 3, 10 + q * 7);
      c.stroke();
    }
    const gb = c.createRadialGradient(-8, -14, 4, 0, -4, 30);
    gb.addColorStop(0, '#e3cfff'); gb.addColorStop(1, k.main);
    c.fillStyle = gb; c.beginPath(); c.ellipse(0, -6, 26, 26, 0, 0, TAU); c.fill();
    if (robot) { c.strokeStyle = '#fff4b0'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -32); c.lineTo(0, -42); c.stroke(); c.fillStyle = mood === 'think' && Math.sin(t * 14) > 0 ? '#ffe680' : '#c9a800'; c.beginPath(); c.arc(0, -44, 4, 0, TAU); c.fill(); }
    for (const sd of [-1, 1]) {
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(sd * 9, -6, 6.5, 8, 0, 0, TAU); c.fill();
      const ex = mood === 'think' ? 2 : 0, ey = mood === 'think' ? -3 : 0;
      c.fillStyle = '#2a1050'; c.beginPath(); c.arc(sd * 9 + ex, -5 + ey, 3.6, 0, TAU); c.fill();
    }
    c.strokeStyle = '#4a1d8c'; c.lineWidth = 2.5;
    if (mood === 'sad') { c.beginPath(); c.arc(0, 14, 5, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    else if (mood === 'think') { c.beginPath(); c.moveTo(-5, 8); c.lineTo(5, 8); c.stroke(); }
    else { c.beginPath(); c.arc(0, 5, 6, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); }
    c.fillStyle = 'rgba(255,140,200,.45)'; c.beginPath(); c.arc(-16, 4, 4, 0, TAU); c.arc(16, 4, 4, 0, TAU); c.fill();
    c.restore();
  }
  function moodOf(S, p) {
    const m = S.mood[p];
    if (m && m[1] > S.t) return m[0];
    if (S.think && isCpu(S, p)) return 'think';
    return 'idle';
  }
  function drawPlayers(g, c, S, t) {
    // סרטן בפינה הימנית-תחתונה (ליד הצדפה שלו), תמנון בשמאלית-עליונה
    for (const p of [1, 2]) {
      const active = !S.over && !g.demo && S.P.turn === p;
      const x = p === 1 ? 690 : 110, y = p === 1 ? 528 : 96;
      if (active) { c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(x, y, 50 + Math.sin(t * 5) * 3, 0, TAU); c.fill(); }
      const bob = active ? Math.sin(t * 4) * 3 : 0;
      if (p === 1) drawCrab(c, x, y + bob, 1.1, moodOf(S, 1), t);
      else drawOcto(c, x, y + bob, 1.1, moodOf(S, 2), t, S.vsCpu);
      const nx = p === 1 ? 560 : 240;
      g.text(c, nameOf(g, S, p), nx, y, { size: 22, weight: 900, color: active ? SKIN[p].glow : 'rgba(255,255,255,.75)', maxW: 180, stroke: 'rgba(0,20,50,.6)', strokeW: 4 });
    }
  }

  // ---------- הרשמה ----------
  GK.register('mancala', {
    w: 800, h: 600,
    bg: '#0a3f6b', accent: '#ffb27a',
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
        keep, vsCpu, P: newPos(starter), t: 0, V: null, fly: [], held: [], ending: false, wait: 0, afterWait: null, afterFly: null, think: null,
        cursor: starter === 1 ? 2 : 10, hover: -1, mouse: false, over: false, winner: 0, mood: [null, null, null], clam: {}, wiggle: null,
        streak: vsCpu ? (+g.load('streak' + g.diff, 0) || 0) : 0, botT: 0, pendingEnd: null, lastPick: -1, moves: 0, res: null, demoT: 2,
      };
      if (g.demo) {
        const rnd = g.seeded(9);
        for (let k = 0; k < 6; k++) { const ms = legal(S.P); if (!ms.length) break; const r = play(S.P, ms[Math.floor(rnd() * ms.length)]); if (r.end) break; }
        makeSeeds(S);
        return;
      }
      makeSeeds(S);
      if (!vsCpu) g.after(0.2, () => g.msg(g.t('starts', { name: nameOf(g, S, starter) }), 1300));
      hud(g);
      beginTurn(g);
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      stepWorld(g);
      if (S.pendingEnd && S.t >= S.pendingEnd.at) { const o = S.pendingEnd.o; S.pendingEnd = null; g.end(o); return; }
      const th = S.think;
      if (th && !busy(S)) {
        if (!th.plan) {
          if (!S.mind && window.HumanBot) S.mind = newMind(g.diff);
          th.plan = S.mind ? humanPlan(S.P, S.mind) : cpuPlan(S.P, g.diff);
          if (th.plan.wait != null) { th.t0 = S.t; th.wait = th.plan.wait; }   // מתחיל לחשוב כשהלוח נרגע
        }
        else if (th.plan.gen && th.plan.gen.next().done) th.plan.gen = null;
        // מרחף מעל גומות כאילו מתלבט
        if (S.t - th.hT > 0.28) { th.hT = S.t; const ms = legal(S.P); th.hover = ms[Math.floor(Math.random() * ms.length)]; g.sfx('tick', { p: 0.8 }); }
        const m = th.plan.out.move;
        if (!th.plan.gen && m >= 0 && S.t - th.t0 >= th.wait) { S.think = null; S.cursorCpu = m; doMove(g, m); }
      }
      if (g.state === 'play') hud(g);
    },

    idle(g) {
      const S = g.s;
      if (!S || !S.V) return;
      S.t += 1 / 60;
      stepWorld(g);
      if (g.demo && S.t > S.demoT && !busy(S)) {
        S.demoT = S.t + 2.4;
        const ms = legal(S.P);
        if (ms.length && S.P.a.reduce((x, y) => x + y, 0) - S.P.a[6] - S.P.a[13] > 12) {
          const i = ms[Math.floor(Math.random() * ms.length)];
          const seeds = S.V[i].splice(0), r = play(S.P, i);
          r.path.forEach((to, k) => launch(S, seeds[k], i, to, k * 0.13, 0.34, 40));
          if (r.cap) { const st = storeOf(3 - S.P.turn); for (const sd of S.V[r.cap.opp].splice(0).concat(S.V[r.cap.pit].splice(0))) launch(S, sd, r.cap.opp, st, 0.8, 0.5, 60); }
          if (r.end) { S.P = newPos(1); makeSeeds(S); S.fly = []; }
        } else { S.P = newPos(1); makeSeeds(S); S.fly = []; }
      }
    },

    bot(g) {
      const S = g.s;
      if (!humanTurn(g)) { S.botT = 0; return; }
      if (++S.botT < 14) return;
      S.botT = 0;
      const ms = legal(S.P);
      if (!ms.length) return;
      const ex = ms.filter(i => lastOf(S.P, i) === storeOf(S.P.turn));
      const i = ex.length && Math.random() < 0.7 ? ex[0] : ms[Math.floor(Math.random() * ms.length)];
      S.cursor = i;
      activate(g, i);
    },

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (!S || !S.V || !humanTurn(g)) return;
      S.mouse = false;
      const row = rowOf(S.P.turn);
      let k = row.indexOf(S.cursor);
      if (k < 0) k = 2;
      if (c === 'ArrowLeft' || c === 'KeyA') { S.cursor = row[Math.max(0, k - 1)]; g.sfx('tick'); }
      else if (c === 'ArrowRight' || c === 'KeyD') { S.cursor = row[Math.min(5, k + 1)]; g.sfx('tick'); }
      else if (e.repeat) return;
      else if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter' || c === 'ArrowUp' || c === 'ArrowDown') activate(g, row[k]);
      else { const m = /^(?:Digit|Numpad)([1-6])$/.exec(c); if (m) activate(g, row[+m[1] - 1]); }
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || !S.V) return;
      const i = pitAt(p.x, p.y);
      if (type === 'move') { S.hover = i; S.mouse = true; if (i >= 0 && ownPit(S.P.turn, i)) S.cursor = i; g.canvas.style.cursor = i >= 0 && humanTurn(g) && ownPit(S.P.turn, i) && S.P.a[i] ? 'pointer' : 'default'; }
      else if (type === 'down') { S.mouse = true; if (i >= 0) activate(g, i); }
    },

    draw(g, ctx, alpha) {
      const S = g.s;
      if (!S || !S.V) return;
      const t = S.t + alpha / 60, P = S.P;
      drawBg(ctx, g.W, g.H, t);
      drawBoard(ctx);
      const human = humanTurn(g);
      // הגומות של מי שתורו מוארות, והגומה שנבחרה עם חץ לנקודת הנחיתה
      if (!S.over && !g.demo) {
        const me = P.turn, row = rowOf(me);
        for (const i of row) {
          if (!P.a[i] && !busy(S)) continue;
          const q = pitXY(i), on = human && i === S.cursor;
          const cpuOn = S.think && S.think.hover === i;
          ctx.strokeStyle = on || cpuOn ? '#fff3a0' : 'rgba(255,255,255,' + (0.25 + 0.15 * Math.sin(t * 4 + i)).toFixed(2) + ')';
          ctx.lineWidth = on || cpuOn ? 4 : 2;
          ctx.beginPath(); ctx.arc(q.x, q.y, PR + 5, 0, TAU); ctx.stroke();
        }
        if (human && ownPit(me, S.cursor) && P.a[S.cursor]) {
          const lj = lastOf(P, S.cursor), q = pitXY(lj), bounce = Math.abs(Math.sin(t * 5)) * 8;
          const store = lj === ST1 || lj === ST2;
          const ty = store ? q.y - 128 : (lj < 6 ? q.y + 46 : q.y - 46);
          const dir = store || lj >= 7 ? 1 : -1;
          ctx.fillStyle = store ? '#ffe680' : '#ffffff';
          ctx.beginPath(); ctx.moveTo(q.x, ty + dir * (14 - bounce)); ctx.lineTo(q.x - 10, ty - dir * bounce); ctx.lineTo(q.x + 10, ty - dir * bounce); ctx.closePath();
          ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1;
          if (store) g.text(ctx, '★', q.x, ty - 18 - bounce, { size: 22, color: '#ffe680' });
        }
      }
      // פנינים במקום
      for (let i = 0; i < 14; i++) {
        const arr = S.V[i];
        let wig = 0;
        if (S.wiggle && S.wiggle.i === i) wig = Math.sin(S.wiggle.t * 1.5) * 4 * (1 - S.wiggle.t / 24);
        const pop = S.clam[i] ? Math.sin((1 - S.clam[i]) * Math.PI) * 6 : 0;
        for (let k = 0; k < arr.length; k++) {
          const sd = arr[k], sp = seedSpot(i, k, arr.length);
          sd.pos = sp;
          drawPearl(ctx, sp.x + sd.jx + wig, sp.y + sd.jy - pop * (k % 2), sd.c);
        }
      }
      // מספרים
      for (let i = 0; i < 14; i++) {
        const q = pitXY(i), store = i === ST1 || i === ST2, n = S.V[i].length;
        const ny = store ? q.y + 136 : i < 6 ? q.y + 50 : q.y - 50;
        ctx.fillStyle = store ? (i === ST1 ? SKIN[1].dark : SKIN[2].dark) : 'rgba(90,20,45,.75)';
        GK.U.rr(ctx, q.x - (store ? 22 : 15), ny - (store ? 15 : 11), store ? 44 : 30, store ? 30 : 22, 11); ctx.fill();
        g.text(ctx, String(n), q.x, ny + 1, { size: store ? 22 : 15, weight: 900, color: '#fff', dir: 'ltr' });
      }
      // פנינים באוויר
      for (const f of S.fly) {
        if (f.t < 0) { drawPearl(ctx, f.x0, f.y0 + Math.sin(t * 8 + f.seed.id) * 2, f.seed.c); continue; }
        const k = Math.min(1, f.t / f.dur), e = g.ease.inOut(k);
        const to = pitXY(f.to);
        const x = f.x0 + (to.x - f.x0) * e, y = f.y0 + (to.y - f.y0) * e - Math.sin(k * Math.PI) * f.hop;
        drawPearl(ctx, x, y, f.seed.c, SEED_R * (1 + 0.25 * Math.sin(k * Math.PI)));
      }
      drawPlayers(g, ctx, S, t);
      if (!g.demo) drawPill(g, ctx, S, t);
      if (human && S.moves < 2) g.text(ctx, g.t('hint'), 400, 492, { size: 16, weight: 700, color: 'rgba(255,255,255,.8)', maxW: 420 });
    },

    destroy(g) { try { g.canvas.style.cursor = ''; } catch (e) {} },

    cover(ctx, w, h, k) {
      ctx.save();
      ctx.scale(w / 800, h / 600);
      drawBg(ctx, 800, 600, 1.2);
      ctx.restore();
      ctx.save();
      ctx.translate(w / 2 - 400 * 1.02, h / 2 - 315 * 1.02 + 10); ctx.scale(1.02, 1.02);
      drawBoard(ctx);
      const counts = [3, 0, 6, 5, 1, 7, 14, 4, 2, 0, 5, 6, 3, 9];
      for (let i = 0; i < 14; i++) for (let q = 0; q < counts[i]; q++) { const sp = seedSpot(i, q, counts[i]); drawPearl(ctx, sp.x, sp.y, (i * 2 + q) % COLORS.length); }
      // פנינים עפות בקשת
      for (let q = 0; q < 5; q++) { const u = q / 4; drawPearl(ctx, 362 + u * 230, 300 - Math.sin(u * Math.PI) * 120, q % COLORS.length, SEED_R * 1.3); }
      ctx.restore();
      drawCrab(ctx, w - 110, h - 70, 1.6, 'happy', 0.3);
      drawOcto(ctx, 110, 80, 1.5, 'idle', 0.5, false);
    },
  });

  function drawPill(g, c, S, t) {
    const P = S.P, me = S.over ? S.winner : P.turn;
    let txt;
    if (S.over) txt = S.winner ? (S.vsCpu ? g.t(S.winner === 1 ? 'youWin' : 'cpuWins') : g.t('wins', { name: nameOf(g, S, S.winner) })) : g.t('draw');
    else if (isCpu(S, P.turn)) txt = g.t('thinking');
    else txt = S.vsCpu ? g.t('yourTurn') : g.t('turnOf', { name: nameOf(g, S, P.turn) });
    c.save(); c.font = '900 22px Heebo, Arial, sans-serif';
    const tw = Math.min(c.measureText(txt).width, 300);
    c.restore();
    const w = tw + 48, x0 = 400 - w / 2, y0 = 22, h = 40;
    GK.U.rr(c, x0, y0, w, h, h / 2);
    c.fillStyle = 'rgba(0,25,55,.6)'; c.fill();
    c.lineWidth = 2; c.strokeStyle = me ? SKIN[me].main : 'rgba(255,255,255,.4)'; c.stroke();
    const a = !S.over && isCpu(S, P.turn) ? 0.65 + 0.35 * Math.sin(t * 6) : 1;
    g.text(c, txt, 400, y0 + h / 2 + 1, { size: 22, weight: 900, color: '#fff', maxW: tw, alpha: a });
  }

  function stepWorld(g) {
    const S = g.s;
    for (let k = S.fly.length - 1; k >= 0; k--) {
      const f = S.fly[k];
      const before = f.t;
      f.t += 1 / 60;
      if (before < 0 && f.t >= 0) { const a = f.seed.pos; if (a) { f.x0 = a.x; f.y0 = a.y; } }
      if (f.t >= f.dur) {
        S.fly.splice(k, 1);
        S.V[f.to].push(f.seed);
        if (!g.demo) {
          const store = f.to === ST1 || f.to === ST2;
          g.tone({ f: (store ? 700 : 900) + (S.V[f.to].length % 6) * 70, dur: 0.06, vol: 0.06, type: 'sine' });
          if (store) S.clam[f.to] = Math.max(S.clam[f.to] || 0, 0.35);
        }
      }
    }
    if (!S.fly.length && S.afterFly) { const fn = S.afterFly; S.afterFly = null; fn(); }
    if (S.wait > 0 && !S.fly.length) { S.wait -= 1 / 60; if (S.wait <= 0) { S.wait = 0; const fn = S.afterWait; S.afterWait = null; if (fn) fn(); } }
    for (const i in S.clam) { S.clam[i] -= 1 / 30; if (S.clam[i] <= 0) delete S.clam[i]; }
    if (S.wiggle && ++S.wiggle.t > 24) S.wiggle = null;
  }
})();
