// ============================================================
//  תשע הממלכות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  איקס-עיגול על: לוח של 9 ממלכות קטנות. המשבצת שבחרת שולחת את היריב לממלכה שבאותו מקום,
//  3 בשורה בממלכה = כובשים אותה (דגל עולה), 3 ממלכות בשורה = ניצחון. בלי שורה — מי שכבש יותר.
//  נגד המחשב (חיפוש מונטה-קרלו על עץ, מתפזר על כמה פריימים; 3 רמות) או 2 שחקנים.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const LOF = []; for (let i = 0; i < 9; i++) LOF.push(LINES.filter(l => l.includes(i)));
  const BX = 160, BY = 70, BS = 480, TS = BS / 3, PADT = 10, CS = (TS - PADT * 2) / 3;

  // ---------- חוקים ----------
  // P = { c: 81 משבצות (ממלכה*9+משבצת), s: 9 ממלכות (0 פתוחה, 1/2 נכבשה, 3 מלאה), next: ממלכה חובה או -1, turn, win: 0/1/2/3 (3 = תיקו) }
  function newPos(turn) { return { c: new Int8Array(81), s: new Int8Array(9), next: -1, turn: turn || 1, win: 0, n: 0 }; }
  const clone = P => ({ c: Int8Array.from(P.c), s: Int8Array.from(P.s), next: P.next, turn: P.turn, win: P.win, n: P.n });
  function legal(P, out) {
    out = out || [];
    out.length = 0;
    if (P.win) return out;
    if (P.next >= 0) { const o = P.next * 9; for (let k = 0; k < 9; k++) if (!P.c[o + k]) out.push(o + k); return out; }
    for (let b = 0; b < 9; b++) if (!P.s[b]) { const o = b * 9; for (let k = 0; k < 9; k++) if (!P.c[o + k]) out.push(o + k); }
    return out;
  }
  function smallWon(c, b, k, p) {
    const o = b * 9;
    for (const l of LOF[k]) if (c[o + l[0]] === p && c[o + l[1]] === p && c[o + l[2]] === p) return true;
    return false;
  }
  function bigResult(P) {
    for (const l of LINES) { const v = P.s[l[0]]; if ((v === 1 || v === 2) && P.s[l[1]] === v && P.s[l[2]] === v) return v; }
    for (let b = 0; b < 9; b++) if (!P.s[b]) return 0;
    let a = 0, z = 0;
    for (let b = 0; b < 9; b++) { if (P.s[b] === 1) a++; else if (P.s[b] === 2) z++; }
    return a > z ? 1 : z > a ? 2 : 3;
  }
  // מבצע מהלך; מחזיר 1 אם נכבשה ממלכה, 2 אם היא התמלאה בלי שורה
  function play(P, i) {
    const p = P.turn, b = (i / 9) | 0, k = i % 9;
    P.c[i] = p; P.n++;
    let ev = 0;
    if (smallWon(P.c, b, k, p)) { P.s[b] = p; ev = 1; }
    else { let full = true; for (let q = 0; q < 9; q++) if (!P.c[b * 9 + q]) { full = false; break; } if (full) { P.s[b] = 3; ev = 2; } }
    if (ev) P.win = bigResult(P);
    P.next = P.s[k] ? -1 : k;
    P.turn = 3 - p;
    return ev;
  }

  // ---------- המחשב: חיפוש מונטה-קרלו על עץ (UCT) ----------
  // משחק אקראי עד הסוף (מהיר: בלי מערכים חדשים). בממלכה מסוימת — מעדיף לכבוש אותה כשאפשר
  const EMP = new Int8Array(81);
  function rollout(P) {
    const c = P.c;
    while (!P.win) {
      let n = 0, pick = -1;
      if (P.next >= 0) {
        const o = P.next * 9;
        for (let k = 0; k < 9; k++) if (!c[o + k]) EMP[n++] = o + k;
        if (n > 1 && Math.random() < 0.6) {
          for (let q = 0; q < n; q++) { const i = EMP[q]; c[i] = P.turn; const w = smallWon(c, P.next, i - o, P.turn); c[i] = 0; if (w) { pick = i; break; } }
        }
      } else {
        for (let b = 0; b < 9; b++) if (!P.s[b]) { const o = b * 9; for (let k = 0; k < 9; k++) if (!c[o + k]) EMP[n++] = o + k; }
      }
      if (!n) { P.win = 3; break; }
      play(P, pick >= 0 ? pick : EMP[Math.floor(Math.random() * n)]);
    }
    return P.win;
  }
  function makeMcts(P, iters, roots) {
    const root = { m: -1, p: 3 - P.turn, kids: [], untried: roots ? roots.slice() : legal(P, []), w: 0, v: 0, parent: null };
    let done = 0;
    function iterate() {
      let node = root;
      const Q = clone(P);
      while (!node.untried.length && node.kids.length) {
        let best = null, bv = -1;
        const lg = Math.log(node.v);
        for (const ch of node.kids) { const u = ch.w / ch.v + 1.2 * Math.sqrt(lg / ch.v); if (u > bv) { bv = u; best = ch; } }
        node = best;
        play(Q, node.m);
      }
      if (node.untried.length && !Q.win) {
        const j = Math.floor(Math.random() * node.untried.length), m = node.untried[j];
        node.untried[j] = node.untried[node.untried.length - 1]; node.untried.pop();
        const mover = Q.turn;
        play(Q, m);
        const ch = { m, p: mover, kids: [], untried: Q.win ? [] : legal(Q, []), w: 0, v: 0, parent: node };
        node.kids.push(ch);
        node = ch;
      }
      const r = Q.win ? Q.win : rollout(Q);
      while (node) { node.v++; if (r === node.p) node.w += 1; else if (r === 3) node.w += 0.5; node = node.parent; }
    }
    return {
      done: false,
      run(n) {
        if (this.done) return true;
        if (root.untried.length + root.kids.length <= 1) { this.done = true; return true; }
        for (let k = 0; k < n && done < iters; k++, done++) iterate();
        if (done >= iters) this.done = true;
        return this.done;
      },
      best() {
        let b = null;
        for (const ch of root.kids) if (!b || ch.v > b.v) b = ch;
        return b ? b.m : root.untried[0];
      },
    };
  }
  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא "בן אדם" (HumanBot.Human, הכישרון לפי HumanBot.Human.SKILLS): קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // זמן מחשבה: H.ponder(מספר המהלכים החוקיים) — יותר אפשרויות = יותר זמן; מהלך יחיד = הפסקה קצרה; אף פעם לא מיד.
  // מה הוא רואה: כל משבצת חוקית הוא מגלה אחרי זמן אקראי — בממוצע H.glance (מתחיל לאט, גיימר מהר) כפול view של הרמה,
  // ויותר ככל שהממלכה שלה רחוקה מהמקום שבו הוא מסתכל (הממלכה שבה השחקן שיחק עכשיו והממלכה של המהלך הקודם שלו).
  // כשנשלח לממלכה אחת הכול מול העיניים; כשמותר לשחק בכל מקום — הוא מפספס ממלכות רחוקות, כמו אדם.
  // משבצת שהייתה אפשרית לו כבר בתור הקודם — הוא מכיר מאז. הוא בוחר רק מבין המשבצות שגילה (ולפחות אחת).
  // ביניהן הוא "מדמיין" משחקים (חיפוש מונטה-קרלו): iters = כמה משחקי ניסיון — כמה רחוק הוא רואה לאן כל מהלך שולח.
  // ניצחון מיידי במשחק כולו הוא תמיד רואה. רמות נמדדו מול "ילד" Human(0.6) (ראה tools/hb-hb-d/uttt-sim.js).
  // קל: מעט משחקי ניסיון ומבט צר (ילד מנצח ~76%); בינוני: אדם רגיל (~52%); קשה: מבט רחב וחושב רחוק (~30%)
  const LEVELS = [{ iters: 25, view: 2.5 }, { iters: 100, view: 1.8 }, { iters: 200, view: 1.2 }];
  const QUICK = { base: 0.2, max: 0.9 };   // מהלך יחיד: הפסקה קצרה
  // בלי HumanBot (הגרסה הישנה): iters = משחקי ניסיון, random = סיכוי למהלך אקראי (פספוס)
  const OLD = [{ iters: 60, random: 0.55 }, { iters: 150, random: 0.4 }, { iters: 350, random: 0.3 }];
  const kDist = (a, b) => Math.max(Math.abs(((a / 3) | 0) - ((b / 3) | 0)), Math.abs((a % 3) - (b % 3)));
  // "הראש" של מחשב אחד: מי הוא (H), כמה זמן חשב בתור הקודם, הממלכה של המהלך האחרון שלו, והמהלכים שהיו לו אז
  function newMind(diff) { const HB = window.HumanBot; return HB ? { H: new HB.Human(HB.Human.SKILLS[diff]), Tprev: 0, own: -1, mine: [] } : null; }
  // אילו מהלכים הוא גילה בזמן T (H.glance × view × מרחק), ולפחות אחד
  function seenMoves(P, ms, mind, view, last, T) {
    const H = mind.H, focus = [last >= 0 ? (last / 9) | 0 : -1, mind.own].filter(x => x >= 0);
    const far = i => (P.next >= 0 || !focus.length ? 1 : 1 + Math.min(...focus.map(f => kDist((i / 9) | 0, f))));
    const looks = ms.map(i => ({ i, t: H.exponential(H.glance * view * far(i)) - (mind.mine.includes(i) ? mind.Tprev : 0) }));
    looks.sort((a, b) => a.t - b.t);
    return looks.filter((x, k) => k === 0 || x.t <= T).map(x => x.i);
  }
  // תור של המחשב. last = המהלך האחרון של השחקן (-1 אם אין). מחזיר { fixed } או { tree }, ו-wait (שניות מחשבה)
  function cpuPlan(P, diff, mind, last) {
    const L = LEVELS[diff], ms = legal(P, []);
    const T = mind ? (ms.length > 1 ? mind.H.ponder(ms.length) : mind.H.ponder(1, QUICK)) : 0.5 + Math.random() * 0.5;
    const out = o => Object.assign(o, { wait: T });
    // ניצחון מיידי במשחק כולו — תמיד רואה
    for (const i of ms) { const Q = clone(P); play(Q, i); if (Q.win === P.turn) return out({ fixed: i }); }
    if (!mind) {
      if (Math.random() < OLD[diff].random) return out({ fixed: ms[Math.floor(Math.random() * ms.length)] });
      return out({ tree: makeMcts(P, OLD[diff].iters) });
    }
    const seen = seenMoves(P, ms, mind, L.view, last, T);
    mind.Tprev = T; mind.mine = ms;
    if (seen.length === 1) return out({ fixed: seen[0] });
    return out({ tree: makeMcts(P, L.iters, seen) });
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'תשע הממלכות', help: ['הלוח בנוי מ-9 ממלכות קטנות של איקס-עיגול', 'המשבצת שבחרת שולחת את היריב לממלכה שבאותו מקום בלוח הגדול', '3 בשורה בממלכה קטנה = כבשת אותה!', '3 ממלכות בשורה = ניצחון. בלי שורה — מי שכבש יותר ממלכות', 'נשלחת לממלכה גמורה? מותר לשחק בכל מקום', 'עכבר: לחיצה על משבצת · מקלדת: חצים ורווח'], helpTouch: ['הלוח בנוי מ-9 ממלכות קטנות של איקס-עיגול', 'המשבצת שבחרת שולחת את היריב לממלכה שבאותו מקום בלוח הגדול', '3 בשורה בממלכה קטנה = כבשת אותה!', '3 ממלכות בשורה = ניצחון. בלי שורה — מי שכבש יותר ממלכות', 'נשלחת לממלכה גמורה? מותר לשחק בכל מקום'], streak: 'רצף ניצחונות', you: 'אתה', yourTurn: 'התור שלך', goTo: 'שחק בממלכה שזוהרת', anywhere: 'מותר לשחק בכל מקום!', thinking: 'המחשב חושב…', conquered: 'נכבשה!', fullKing: 'תיקו בממלכה', cpuWins: 'המחשב ניצח', wrongKing: 'לא כאן — רק בממלכה שזוהרת', taken: 'המשבצת תפוסה', lineEnd: 'שלוש ממלכות בשורה!', countEnd: 'אין שורה — ממלכות: {a} מול {b}', kingdoms: 'ממלכות', starts: '{name} מתחיל', tip1: 'טיפ: לפני שאתה בוחר משבצת, בדוק לאיזו ממלכה היא שולחת את היריב', tip2: 'טיפ: אל תשלח את היריב לממלכה שבה הוא כמעט מנצח', tip3: 'טיפ: לשלוח את היריב לממלכה גמורה נותן לו לבחור בכל מקום — היזהר!' },
    en: { title: 'Nine Kingdoms', help: ['The board is 9 little tic-tac-toe kingdoms', 'The square you pick sends your rival to the kingdom in the same spot on the big board', '3 in a row in a little kingdom = you conquer it!', '3 kingdoms in a row = victory. No row? Whoever conquered more wins', 'Sent to a finished kingdom? Play anywhere', 'Mouse: click a square · Keyboard: arrows and Space'], helpTouch: ['The board is 9 little tic-tac-toe kingdoms', 'The square you pick sends your rival to the kingdom in the same spot on the big board', '3 in a row in a little kingdom = you conquer it!', '3 kingdoms in a row = victory. No row? Whoever conquered more wins', 'Sent to a finished kingdom? Play anywhere'], streak: 'Win streak', you: 'You', yourTurn: 'Your turn', goTo: 'Play in the glowing kingdom', anywhere: 'Play anywhere!', thinking: 'Computer is thinking…', conquered: 'Conquered!', fullKing: 'Kingdom tied', cpuWins: 'The computer wins', wrongKing: 'Not here — only in the glowing kingdom', taken: 'That square is taken', lineEnd: 'Three kingdoms in a row!', countEnd: 'No row — kingdoms: {a} to {b}', kingdoms: 'Kingdoms', starts: '{name} starts', tip1: 'Tip: before you pick a square, check which kingdom it sends your rival to', tip2: "Tip: don't send your rival to a kingdom they're about to win", tip3: 'Tip: sending your rival to a finished kingdom lets them play anywhere — careful!' },
    ar: { title: 'الممالك التسع', help: ['اللوح مكوّن من 9 ممالك صغيرة لإكس-أو', 'المربع الذي تختاره يرسل خصمك إلى المملكة في المكان نفسه على اللوح الكبير', '3 في صف في مملكة صغيرة = احتللتها!', '3 ممالك في صف = فوز. بلا صف؟ الفائز من احتل ممالك أكثر', 'أُرسلت إلى مملكة منتهية؟ العب في أي مكان', 'الفأرة: انقر على مربع · لوحة المفاتيح: الأسهم والمسافة'], helpTouch: ['اللوح مكوّن من 9 ممالك صغيرة لإكس-أو', 'المربع الذي تختاره يرسل خصمك إلى المملكة في المكان نفسه على اللوح الكبير', '3 في صف في مملكة صغيرة = احتللتها!', '3 ممالك في صف = فوز. بلا صف؟ الفائز من احتل ممالك أكثر', 'أُرسلت إلى مملكة منتهية؟ العب في أي مكان'], streak: 'انتصارات متتالية', you: 'أنت', yourTurn: 'دورك', goTo: 'العب في المملكة المضيئة', anywhere: 'العب في أي مكان!', thinking: 'الكمبيوتر يفكر…', conquered: 'احتُلّت!', fullKing: 'تعادل في المملكة', cpuWins: 'فاز الكمبيوتر', wrongKing: 'ليس هنا — فقط في المملكة المضيئة', taken: 'المربع مشغول', lineEnd: 'ثلاث ممالك في صف!', countEnd: 'لا صف — الممالك: {a} مقابل {b}', kingdoms: 'الممالك', starts: '{name} يبدأ', tip1: 'نصيحة: قبل أن تختار مربعاً، انظر إلى أي مملكة يرسل خصمك', tip2: 'نصيحة: لا ترسل خصمك إلى مملكة يكاد يفوز بها', tip3: 'نصيحة: إرسال خصمك إلى مملكة منتهية يتيح له اللعب في أي مكان — انتبه!' },
    es: { title: 'Los Nueve Reinos', help: ['El tablero son 9 reinos pequeños de tres en raya', 'La casilla que eliges manda a tu rival al reino que está en ese mismo lugar del tablero grande', '¡3 en raya en un reino pequeño = lo conquistas!', '3 reinos en línea = victoria. ¿Sin línea? Gana quien conquistó más', '¿Te mandan a un reino terminado? Juega donde quieras', 'Ratón: clic en una casilla · Teclado: flechas y Espacio'], helpTouch: ['El tablero son 9 reinos pequeños de tres en raya', 'La casilla que eliges manda a tu rival al reino que está en ese mismo lugar del tablero grande', '¡3 en raya en un reino pequeño = lo conquistas!', '3 reinos en línea = victoria. ¿Sin línea? Gana quien conquistó más', '¿Te mandan a un reino terminado? Juega donde quieras'], streak: 'Racha', you: 'Tú', yourTurn: 'Tu turno', goTo: 'Juega en el reino que brilla', anywhere: '¡Juega donde quieras!', thinking: 'La computadora piensa…', conquered: '¡Conquistado!', fullKing: 'Reino empatado', cpuWins: 'Gana la computadora', wrongKing: 'Aquí no: solo en el reino que brilla', taken: 'Esa casilla está ocupada', lineEnd: '¡Tres reinos en línea!', countEnd: 'Sin línea: reinos {a} a {b}', kingdoms: 'Reinos', starts: 'Empieza {name}', tip1: 'Consejo: antes de elegir, mira a qué reino mandas a tu rival', tip2: 'Consejo: no mandes a tu rival a un reino que está por ganar', tip3: 'Consejo: mandarlo a un reino terminado le deja jugar donde quiera, ¡cuidado!' },
    fr: { title: 'Les Neuf Royaumes', help: ['Le plateau, ce sont 9 petits royaumes de morpion', 'La case que tu choisis envoie l\'adversaire dans le royaume au même endroit du grand plateau', '3 alignés dans un petit royaume = tu le conquiers !', '3 royaumes alignés = victoire. Sinon, celui qui en a conquis le plus gagne', 'Envoyé dans un royaume terminé ? Joue où tu veux', 'Souris : clic sur une case · Clavier : flèches et Espace'], helpTouch: ['Le plateau, ce sont 9 petits royaumes de morpion', 'La case que tu choisis envoie l\'adversaire dans le royaume au même endroit du grand plateau', '3 alignés dans un petit royaume = tu le conquiers !', '3 royaumes alignés = victoire. Sinon, celui qui en a conquis le plus gagne', 'Envoyé dans un royaume terminé ? Joue où tu veux'], streak: 'Série', you: 'Toi', yourTurn: 'À toi', goTo: 'Joue dans le royaume qui brille', anywhere: 'Joue où tu veux !', thinking: "L'ordinateur réfléchit…", conquered: 'Conquis !', fullKing: 'Royaume nul', cpuWins: "L'ordinateur gagne", wrongKing: 'Pas ici : seulement dans le royaume qui brille', taken: 'Cette case est prise', lineEnd: 'Trois royaumes alignés !', countEnd: 'Pas de ligne : royaumes {a} à {b}', kingdoms: 'Royaumes', starts: '{name} commence', tip1: "Astuce : avant de choisir, regarde dans quel royaume tu envoies l'adversaire", tip2: "Astuce : n'envoie pas l'adversaire dans un royaume qu'il va gagner", tip3: "Astuce : l'envoyer dans un royaume terminé lui laisse tout le plateau — attention !" },
    pt: { title: 'Os Nove Reinos', help: ['O tabuleiro tem 9 pequenos reinos de jogo da velha', 'A casa que você escolhe manda o rival para o reino no mesmo lugar do tabuleiro grande', '3 em linha num reino pequeno = você o conquista!', '3 reinos em linha = vitória. Sem linha? Vence quem conquistou mais', 'Mandado para um reino terminado? Jogue onde quiser', 'Mouse: clique numa casa · Teclado: setas e Espaço'], helpTouch: ['O tabuleiro tem 9 pequenos reinos de jogo da velha', 'A casa que você escolhe manda o rival para o reino no mesmo lugar do tabuleiro grande', '3 em linha num reino pequeno = você o conquista!', '3 reinos em linha = vitória. Sem linha? Vence quem conquistou mais', 'Mandado para um reino terminado? Jogue onde quiser'], streak: 'Sequência', you: 'Você', yourTurn: 'Sua vez', goTo: 'Jogue no reino que brilha', anywhere: 'Jogue onde quiser!', thinking: 'O computador está pensando…', conquered: 'Conquistado!', fullKing: 'Reino empatado', cpuWins: 'O computador venceu', wrongKing: 'Aqui não — só no reino que brilha', taken: 'Essa casa está ocupada', lineEnd: 'Três reinos em linha!', countEnd: 'Sem linha — reinos: {a} a {b}', kingdoms: 'Reinos', starts: '{name} começa', tip1: 'Dica: antes de escolher, veja para qual reino você manda o rival', tip2: 'Dica: não mande o rival para um reino que ele está quase ganhando', tip3: 'Dica: mandar o rival para um reino terminado deixa ele jogar em qualquer lugar!' },
    ru: { title: 'Девять королевств', help: ['Поле — это 9 маленьких королевств крестиков-ноликов', 'Клетка, которую ты выбрал, отправляет соперника в королевство на том же месте большого поля', '3 в ряд в маленьком королевстве = ты его завоевал!', '3 королевства в ряд = победа. Нет ряда? Побеждает тот, у кого их больше', 'Тебя отправили в законченное королевство? Ходи где угодно', 'Мышь: клик по клетке · Клавиатура: стрелки и Пробел'], helpTouch: ['Поле — это 9 маленьких королевств крестиков-ноликов', 'Клетка, которую ты выбрал, отправляет соперника в королевство на том же месте большого поля', '3 в ряд в маленьком королевстве = ты его завоевал!', '3 королевства в ряд = победа. Нет ряда? Побеждает тот, у кого их больше', 'Тебя отправили в законченное королевство? Ходи где угодно'], streak: 'Серия побед', you: 'Ты', yourTurn: 'Твой ход', goTo: 'Ходи в светящемся королевстве', anywhere: 'Ходи где угодно!', thinking: 'Компьютер думает…', conquered: 'Завоёвано!', fullKing: 'Ничья в королевстве', cpuWins: 'Компьютер победил', wrongKing: 'Не здесь — только в светящемся королевстве', taken: 'Клетка занята', lineEnd: 'Три королевства в ряд!', countEnd: 'Ряда нет — королевства: {a} против {b}', kingdoms: 'Королевства', starts: 'Начинает {name}', tip1: 'Совет: прежде чем выбрать клетку, посмотри, куда она отправит соперника', tip2: 'Совет: не отправляй соперника туда, где он почти победил', tip3: 'Совет: законченное королевство даёт сопернику ходить где угодно — осторожно!' },
    de: { title: 'Neun Königreiche', help: ['Das Brett besteht aus 9 kleinen Tic-Tac-Toe-Königreichen', 'Dein Feld schickt den Gegner in das Königreich an derselben Stelle des großen Bretts', '3 in einer Reihe im kleinen Königreich = erobert!', '3 Königreiche in einer Reihe = Sieg. Keine Reihe? Wer mehr erobert hat, gewinnt', 'In ein fertiges Königreich geschickt? Spiel, wo du willst', 'Maus: Feld anklicken · Tastatur: Pfeile und Leertaste'], helpTouch: ['Das Brett besteht aus 9 kleinen Tic-Tac-Toe-Königreichen', 'Dein Feld schickt den Gegner in das Königreich an derselben Stelle des großen Bretts', '3 in einer Reihe im kleinen Königreich = erobert!', '3 Königreiche in einer Reihe = Sieg. Keine Reihe? Wer mehr erobert hat, gewinnt', 'In ein fertiges Königreich geschickt? Spiel, wo du willst'], streak: 'Siegesserie', you: 'Du', yourTurn: 'Du bist dran', goTo: 'Spiel im leuchtenden Königreich', anywhere: 'Spiel, wo du willst!', thinking: 'Der Computer denkt…', conquered: 'Erobert!', fullKing: 'Königreich unentschieden', cpuWins: 'Der Computer gewinnt', wrongKing: 'Nicht hier — nur im leuchtenden Königreich', taken: 'Das Feld ist belegt', lineEnd: 'Drei Königreiche in einer Reihe!', countEnd: 'Keine Reihe — Königreiche {a} zu {b}', kingdoms: 'Königreiche', starts: '{name} beginnt', tip1: 'Tipp: Schau vor dem Zug, in welches Königreich du den Gegner schickst', tip2: 'Tipp: Schick den Gegner nicht dorthin, wo er fast gewinnt', tip3: 'Tipp: Ein fertiges Königreich lässt den Gegner überall spielen — Vorsicht!' },
  };

  // ---------- מיקומים ----------
  const tileX = b => BX + (b % 3) * TS, tileY = b => BY + ((b / 3) | 0) * TS;
  const cellX = i => tileX((i / 9) | 0) + PADT + ((i % 9) % 3) * CS + CS / 2;
  const cellY = i => tileY((i / 9) | 0) + PADT + (((i % 9) / 3) | 0) * CS + CS / 2;
  function cellAt(x, y) {
    if (x < BX || y < BY || x >= BX + BS || y >= BY + BS) return -1;
    const bx = Math.floor((x - BX) / TS), by = Math.floor((y - BY) / TS);
    const lx = x - BX - bx * TS - PADT, ly = y - BY - by * TS - PADT;
    const cx = Math.max(0, Math.min(2, Math.floor(lx / CS))), cy = Math.max(0, Math.min(2, Math.floor(ly / CS)));
    return (by * 3 + bx) * 9 + cy * 3 + cx;
  }
  // סמן מקלדת על רשת 9×9
  const gridOf = i => ({ gx: (((i / 9) | 0) % 3) * 3 + (i % 9) % 3, gy: (((i / 9) / 3) | 0) * 3 + (((i % 9) / 3) | 0) });
  const fromGrid = (gx, gy) => (((gy / 3) | 0) * 3 + ((gx / 3) | 0)) * 9 + (gy % 3) * 3 + (gx % 3);

  const SKIN = { 1: { main: '#3d8bff', light: '#9cc6ff', dark: '#1d4fb8', flag: '#2f7bff' }, 2: { main: '#ff7a2f', light: '#ffc09a', dark: '#c24a0c', flag: '#ff6a1f' } };
  const tallyKey = g => (g.mode === '2p' ? '2p' : 'cpu' + g.diff);
  const isCpu = (S, p) => S.vsCpu && p === 2;
  const busy = S => S.wait > 0;
  function humanTurn(g) { const S = g.s; return g.state === 'play' && !S.over && !busy(S) && !S.think && !isCpu(S, S.P.turn); }
  const nameOf = (g, S, p) => (S.vsCpu ? g.t(p === 1 ? 'you' : 'cpu') : g.t(p === 1 ? 'p1' : 'p2'));

  function hud(g) {
    const S = g.s;
    if (S.vsCpu) {
      const b = g.getBest();
      g.hud([[g.t('streak'), String(S.streak), '#ffd84d'], [g.t('best'), b == null ? '—' : String(Math.max(b, S.streak))], [g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]]);
    } else {
      const tl = S.keep.tally['2p'] || [0, 0];
      g.hud([[g.t('p1') + ' ✕', String(tl[0]), SKIN[1].light], [g.t('p2') + ' ◯', String(tl[1]), SKIN[2].light]]);
    }
  }

  function doMove(g, i) {
    const S = g.s, P = S.P, p = P.turn, b = (i / 9) | 0;
    const ev = play(P, i);
    S.born[i] = S.t;
    S.last = i;
    g.sfx('place', { p: p === 1 ? 1.1 : 0.9 });
    g.burst(cellX(i), cellY(i), { n: 8, color: [SKIN[p].light, '#ffffff'], speed: 2, life: 18, size: 4, gravity: 0 });
    S.wait = 0.25;
    if (ev === 1) {
      S.flag[b] = S.t;
      g.sfx('power');
      g.float(tileX(b) + TS / 2, tileY(b) + TS / 2 - 20, g.t('conquered'), { color: SKIN[p].light, size: 26 });
      for (let k = 0; k < 3; k++) g.burst(tileX(b) + TS * (0.25 + k * 0.25), tileY(b) + TS / 2, { n: 14, color: [SKIN[p].main, SKIN[p].light, '#fff3a0', '#ffffff'], speed: 4.5, life: 40, size: 5 });
      g.shake(3);
      S.wait = 0.6;
    } else if (ev === 2) { g.sfx('bounce'); S.flag[b] = S.t; }
    if (P.win) { S.wait = 0; return endRound(g); }
    S.afterWait = () => beginTurn(g);
    if (!isCpu(S, P.turn) && P.next < 0 && !g.demo) S.toldAny = S.t;
  }
  function beginTurn(g) {
    const S = g.s;
    if (S.over || g.demo) return;
    if (P_any(S)) S.anyPulse = S.t;
    if (isCpu(S, S.P.turn)) { const plan = cpuPlan(S.P, g.diff, S.mind, S.last); S.think = { t0: S.t, wait: plan.wait, plan }; }
  }
  const P_any = S => S.P.next < 0;
  function finishLater(g, o, sec) { g.s.pendingEnd = { o: Object.assign({ sound: 'none', delay: 350 }, o), at: g.s.t + (sec || 1.4) }; }
  function endRound(g) {
    const S = g.s, P = S.P;
    S.over = true;
    let line = null;
    for (const l of LINES) { const v = P.s[l[0]]; if ((v === 1 || v === 2) && P.s[l[1]] === v && P.s[l[2]] === v) { line = l; break; } }
    S.bigLine = line ? { l: line, t0: S.t } : null;
    let a = 0, z = 0;
    for (let b = 0; b < 9; b++) { if (P.s[b] === 1) a++; else if (P.s[b] === 2) z++; }
    const text = line ? g.t('lineEnd') : g.t('countEnd', { a, b: z });
    if (P.win === 3) { S.winner = 0; g.sfx('score'); finishLater(g, { result: 'draw', score: null, text }, 1); return; }
    const p = P.win;
    S.winner = p;
    const tk = tallyKey(g);
    const tl = S.keep.tally[tk] = S.keep.tally[tk] || [0, 0];
    tl[p - 1]++;
    g.flash(SKIN[p].light, 0.2); g.shake(5);
    if (!S.vsCpu || p === 1) for (let k = 0; k < 6; k++) g.burst(BX + BS * (0.08 + k * 0.17), BY + 10, { n: 22, color: ['#3d8bff', '#ff7a2f', '#ffe066', '#7cff8a', '#ffffff'], speed: 6.5, life: 95, size: 7, gravity: 0.16, spread: Math.PI * 0.8, dir: -Math.PI / 2, shape: 'square', drag: 0.985 });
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
    if (!humanTurn(g) || i < 0) return;
    S.cursor = i;
    const ms = legal(P, []);
    if (ms.includes(i)) { doMove(g, i); return; }
    g.sfx('error');
    S.wiggle = { b: (i / 9) | 0, t: 0 };
    g.msg(g.t(P.c[i] ? 'taken' : 'wrongKing'), 1000, '#ffc0a0');
  }

  // ---------- ציור ----------
  function drawBg(c, w, h, t) {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2a2350'); gr.addColorStop(1, '#3b2a5e');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const rnd = GK.U.seeded(3);
    for (let k = 0; k < 60; k++) {
      const x = rnd() * w, y = rnd() * h, s = rnd();
      c.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * (0.5 + s) + k));
      c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(x, y, 0.8 + s * 1.6, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }
  function drawMap(c, P, t, S) {
    // קלף המפה
    c.save();
    c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 24; c.shadowOffsetY = 10;
    GK.U.rr(c, BX - 14, BY - 14, BS + 28, BS + 28, 20);
    c.fillStyle = '#e8cf9c'; c.fill();
    c.restore();
    const pg = c.createRadialGradient(BX + BS / 2, BY + BS / 2, BS * 0.2, BX + BS / 2, BY + BS / 2, BS * 0.75);
    pg.addColorStop(0, '#f8e7c0'); pg.addColorStop(1, '#dcbc82');
    GK.U.rr(c, BX - 8, BY - 8, BS + 16, BS + 16, 16); c.fillStyle = pg; c.fill();
    c.strokeStyle = '#9b7444'; c.lineWidth = 3; c.stroke();
    // תשע ממלכות: חלקות ארץ ירוקות
    for (let b = 0; b < 9; b++) {
      const x = tileX(b) + 5, y = tileY(b) + 5, s = TS - 10;
      let wob = 0;
      if (S && S.wiggle && S.wiggle.b === b) wob = Math.sin(S.wiggle.t * 1.5) * 4 * (1 - S.wiggle.t / 24);
      const land = c.createLinearGradient(0, y, 0, y + s);
      const owner = P.s[b];
      land.addColorStop(0, owner === 1 ? '#bcd7ff' : owner === 2 ? '#ffd5b8' : owner === 3 ? '#d6d0c4' : '#b9df8f');
      land.addColorStop(1, owner === 1 ? '#8db6f5' : owner === 2 ? '#f5b48d' : owner === 3 ? '#b8b1a3' : '#8fc56a');
      GK.U.rr(c, x + wob, y, s, s, 18); c.fillStyle = land; c.fill();
      c.strokeStyle = 'rgba(90,60,20,.35)'; c.lineWidth = 2; c.stroke();
      // קווי משבצות כמו דרכים קטנות
      c.strokeStyle = 'rgba(110,80,40,.45)'; c.lineWidth = 3; c.lineCap = 'round';
      const ox = tileX(b) + PADT + wob, oy = tileY(b) + PADT;
      for (let k = 1; k < 3; k++) {
        c.beginPath(); c.moveTo(ox + k * CS, oy + 6); c.lineTo(ox + k * CS, oy + CS * 3 - 6); c.stroke();
        c.beginPath(); c.moveTo(ox + 6, oy + k * CS); c.lineTo(ox + CS * 3 - 6, oy + k * CS); c.stroke();
      }
    }
  }
  function drawX(c, x, y, r, k, alpha) {
    // שני סרטים כחולים מוצלבים, נמתחים בזמן ההנחה
    const a1 = Math.min(1, k * 2), a2 = Math.max(0, Math.min(1, k * 2 - 1));
    c.save(); c.globalAlpha *= alpha == null ? 1 : alpha; c.lineCap = 'round';
    for (const [w, col] of [[r * 0.46, SKIN[1].dark], [r * 0.32, SKIN[1].main]]) {
      c.strokeStyle = col; c.lineWidth = w;
      c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x - r + 2 * r * a1, y - r + 2 * r * a1); c.stroke();
      if (a2 > 0) { c.beginPath(); c.moveTo(x + r, y - r); c.lineTo(x + r - 2 * r * a2, y - r + 2 * r * a2); c.stroke(); }
    }
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = r * 0.09;
    c.beginPath(); c.moveTo(x - r * 0.85, y - r * 0.95); c.lineTo(x - r * 0.85 + 1.7 * r * a1 * 0.5, y - r * 0.95 + 1.7 * r * a1 * 0.5); c.stroke();
    c.restore();
  }
  function drawO(c, x, y, r, k, alpha) {
    c.save(); c.globalAlpha *= alpha == null ? 1 : alpha; c.lineCap = 'round';
    const e = Math.min(1, k) * TAU;
    c.strokeStyle = SKIN[2].dark; c.lineWidth = r * 0.46; c.beginPath(); c.arc(x, y, r * 0.86, -Math.PI / 2, -Math.PI / 2 + e); c.stroke();
    c.strokeStyle = SKIN[2].main; c.lineWidth = r * 0.32; c.beginPath(); c.arc(x, y, r * 0.86, -Math.PI / 2, -Math.PI / 2 + e); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = r * 0.09; c.beginPath(); c.arc(x, y, r * 0.86, Math.PI * 1.05, Math.PI * 1.05 + Math.min(e, 1.2)); c.stroke();
    c.restore();
  }
  const drawMark = (c, p, x, y, r, k, a) => (p === 1 ? drawX(c, x, y, r, k, a) : drawO(c, x, y, r, k, a));
  function drawCastle(c, x, y, s, p, rise) {
    // טירה עם דגל בצבע הכובש
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(60,40,20,.25)'; c.beginPath(); c.ellipse(0, 26, 40, 8, 0, 0, TAU); c.fill();
    c.fillStyle = '#efe6d6'; c.strokeStyle = '#8a7560'; c.lineWidth = 2;
    c.beginPath(); c.rect(-30, -6, 60, 32); c.fill(); c.stroke();
    for (const sx of [-34, 22]) { c.beginPath(); c.rect(sx, -22, 12, 48); c.fill(); c.stroke(); for (let q = 0; q < 2; q++) { c.beginPath(); c.rect(sx + q * 7, -28, 5, 6); c.fill(); c.stroke(); } }
    c.beginPath(); c.rect(-9, -24, 18, 50); c.fill(); c.stroke();
    c.fillStyle = '#6b4a2f'; c.beginPath(); c.moveTo(-7, 26); c.lineTo(-7, 12); c.arc(0, 12, 7, Math.PI, 0); c.lineTo(7, 26); c.fill();
    c.strokeStyle = '#6b4a2f'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -24); c.lineTo(0, -58); c.stroke();
    const fy = -58 + (1 - rise) * 30;
    c.fillStyle = SKIN[p].flag; c.beginPath(); c.moveTo(0, fy); c.quadraticCurveTo(14, fy + 2, 26, fy + 6); c.lineTo(0, fy + 14); c.closePath(); c.fill();
    c.restore();
  }
  function drawPanel(g, c, S, p, t) {
    const left = (p === 1) !== g.rtl, x = left ? 70 : 730, active = !S.over && !g.demo && S.P.turn === p;
    c.save();
    if (active) { c.shadowColor = SKIN[p].main; c.shadowBlur = 16 + 8 * Math.sin(t * 5); }
    GK.U.rr(c, x - 60, 120, 120, 250, 18); c.fillStyle = active ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.07)'; c.fill();
    c.restore();
    GK.U.rr(c, x - 60, 120, 120, 250, 18); c.lineWidth = active ? 3 : 1.5; c.strokeStyle = active ? SKIN[p].main : 'rgba(255,255,255,.18)'; c.stroke();
    const bob = active ? Math.sin(t * 4) * 3 : 0;
    drawMark(c, p, x, 178 + bob, 30, 1);
    g.text(c, nameOf(g, S, p), x, 236, { size: 21, weight: 900, color: '#fff', maxW: 110 });
    let n = 0;
    for (let b = 0; b < 9; b++) if (S.P.s[b] === p) n++;
    drawCastle(c, x, 298, 0.62, p, 1);
    g.text(c, '× ' + n, x, 344, { size: 24, weight: 900, color: SKIN[p].light, dir: 'ltr' });
    if (isCpu(S, p) && S.think) { for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.7 * Math.max(0, Math.sin(t * 6 - k))).toFixed(2) + ')'; c.beginPath(); c.arc(x - 14 + k * 14, 140, 4, 0, TAU); c.fill(); } }
  }
  function drawPill(g, c, S, t) {
    const P = S.P;
    let txt, p = P.turn;
    if (S.over) { p = S.winner; txt = S.winner ? (S.vsCpu ? g.t(S.winner === 1 ? 'youWin' : 'cpuWins') : g.t('wins', { name: nameOf(g, S, S.winner) })) : g.t('draw'); }
    else if (isCpu(S, P.turn)) txt = g.t('thinking');
    else {
      const where = P.next < 0 ? g.t('anywhere') : g.t('goTo');
      txt = (S.vsCpu ? g.t('yourTurn') : nameOf(g, S, P.turn)) + ' · ' + where;
    }
    c.save(); c.font = '900 21px Heebo, Arial, sans-serif';
    const tw = Math.min(c.measureText(txt).width, 440);
    c.restore();
    const w = tw + (p ? 80 : 44), x0 = 400 - w / 2, y0 = 8, h = 40;
    GK.U.rr(c, x0, y0, w, h, h / 2); c.fillStyle = 'rgba(20,12,40,.7)'; c.fill();
    c.lineWidth = 2; c.strokeStyle = p ? SKIN[p].main : 'rgba(255,255,255,.4)'; c.stroke();
    const a = !S.over && isCpu(S, P.turn) ? 0.65 + 0.35 * Math.sin(t * 6) : 1;
    if (p) {
      const ix = g.rtl ? x0 + w - 26 : x0 + 26;
      drawMark(c, p, ix, y0 + h / 2, 10, 1);
      g.text(c, txt, g.rtl ? ix - 22 : ix + 22, y0 + h / 2 + 1, { size: 21, weight: 900, color: '#fff', align: g.rtl ? 'right' : 'left', maxW: tw, alpha: a });
    } else g.text(c, txt, 400, y0 + h / 2 + 1, { size: 21, weight: 900, color: '#fff', maxW: tw, alpha: a });
  }

  // ---------- הרשמה ----------
  GK.register('ultimate-ttt', {
    w: 800, h: 600,
    bg: '#2a2350', accent: '#ffb35c',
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
        keep, vsCpu, P: newPos(starter), t: 0, wait: 0, afterWait: null, think: null, cursor: 40, hover: -1, mouse: false, last: -1,
        born: new Float32Array(81).fill(-9), flag: new Float32Array(9).fill(-9), over: false, winner: 0, bigLine: null, wiggle: null,
        streak: vsCpu ? (+g.load('streak' + g.diff, 0) || 0) : 0, botT: 0, pendingEnd: null, demoT: 1,
        mind: vsCpu && !g.demo ? newMind(g.diff) : null,
      };
      if (g.demo) {
        const rnd = g.seeded(4);
        for (let k = 0; k < 26; k++) { const ms = legal(S.P, []); const i = ms[Math.floor(rnd() * ms.length)]; const ev = play(S.P, i); if (ev) S.flag[(i / 9) | 0] = -5; if (S.P.win) break; S.last = i; }
        if (S.P.win) { S.P = newPos(1); }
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
      const th = S.think;
      if (th && !busy(S)) {
        if (th.plan.tree && !th.plan.tree.done) th.plan.tree.run(100);
        const ready = th.plan.fixed != null || th.plan.tree.done;
        if (ready && S.t - th.t0 >= th.wait) {
          const m = th.plan.fixed != null ? th.plan.fixed : th.plan.tree.best();
          S.think = null;
          if (S.mind) S.mind.own = (m / 9) | 0;
          doMove(g, m);
        }
      }
      if (g.state === 'play') hud(g);
    },

    idle(g) {
      const S = g.s;
      if (!S || !S.P) return;
      S.t += 1 / 60;
      stepWorld(g);
      if (g.demo && S.t > S.demoT) {
        S.demoT = S.t + 1.2;
        const ms = legal(S.P, []);
        if (!ms.length || S.P.n > 60) { S.P = newPos(1); S.born.fill(-9); S.flag.fill(-9); return; }
        const i = ms[Math.floor(Math.random() * ms.length)];
        const ev = play(S.P, i); S.born[i] = S.t; S.last = i;
        if (ev) S.flag[(i / 9) | 0] = S.t;
        if (S.P.win) S.demoT = S.t + 3;
      }
    },

    bot(g) {
      const S = g.s;
      if (!humanTurn(g)) { S.botT = 0; return; }
      if (++S.botT < 12) return;
      S.botT = 0;
      const ms = legal(S.P, []);
      if (!ms.length) return;
      let pick = ms[Math.floor(Math.random() * ms.length)];
      for (const i of ms) { S.P.c[i] = S.P.turn; const w = smallWon(S.P.c, (i / 9) | 0, i % 9, S.P.turn); S.P.c[i] = 0; if (w) { pick = i; break; } }
      activate(g, pick);
    },

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (!S || !S.P || !humanTurn(g)) return;
      S.mouse = false;
      const q = gridOf(S.cursor);
      let moved = true;
      if (c === 'ArrowLeft' || c === 'KeyA') q.gx = Math.max(0, q.gx - 1);
      else if (c === 'ArrowRight' || c === 'KeyD') q.gx = Math.min(8, q.gx + 1);
      else if (c === 'ArrowUp' || c === 'KeyW') q.gy = Math.max(0, q.gy - 1);
      else if (c === 'ArrowDown' || c === 'KeyS') q.gy = Math.min(8, q.gy + 1);
      else moved = false;
      if (moved) { S.cursor = fromGrid(q.gx, q.gy); g.sfx('tick'); return; }
      if (e.repeat) return;
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') activate(g, S.cursor);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || !S.P) return;
      const i = cellAt(p.x, p.y);
      if (type === 'move') { S.hover = i; S.mouse = true; g.canvas.style.cursor = i >= 0 && humanTurn(g) ? 'pointer' : 'default'; }
      else if (type === 'down') { S.mouse = true; if (i >= 0) activate(g, i); }
    },

    draw(g, ctx, alpha) {
      const S = g.s;
      if (!S || !S.P) return;
      const P = S.P, t = S.t + alpha / 60;
      drawBg(ctx, g.W, g.H, t);
      drawMap(ctx, P, t, S);
      // הממלכות שמותר לשחק בהן זוהרות בצבע של מי שתורו
      if (!S.over && !g.demo) {
        const p = P.turn, k = 0.5 + 0.5 * Math.sin(t * 4);
        for (let b = 0; b < 9; b++) {
          if (P.s[b] || (P.next >= 0 && P.next !== b)) continue;
          ctx.save(); ctx.strokeStyle = SKIN[p].main; ctx.globalAlpha = P.next >= 0 ? 0.65 + 0.35 * k : 0.35 + 0.25 * k; ctx.lineWidth = P.next >= 0 ? 6 : 3.5;
          GK.U.rr(ctx, tileX(b) + 3, tileY(b) + 3, TS - 6, TS - 6, 20); ctx.stroke(); ctx.restore();
        }
      }
      // סימנים
      for (let i = 0; i < 81; i++) {
        const v = P.c[i];
        if (!v) continue;
        const k = Math.min(1, (t - S.born[i]) / 0.28);
        const done = P.s[(i / 9) | 0] !== 0;
        drawMark(ctx, v, cellX(i), cellY(i), CS * 0.3, k, done ? 0.35 : 1);
      }
      if (S.last >= 0 && !S.over) {
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.3 * Math.sin(t * 5)).toFixed(2) + ')'; ctx.lineWidth = 2.5;
        GK.U.rr(ctx, cellX(S.last) - CS / 2 + 4, cellY(S.last) - CS / 2 + 4, CS - 8, CS - 8, 9); ctx.stroke();
      }
      // ממלכות שנכבשו: טירה, דגל וסימן גדול
      for (let b = 0; b < 9; b++) {
        const o = P.s[b];
        if (!o) continue;
        const cx = tileX(b) + TS / 2, cy = tileY(b) + TS / 2;
        const e = Math.min(1, Math.max(0, (t - S.flag[b]) / 0.6));
        if (o === 3) { g.text(ctx, '=', cx, cy, { size: 64, color: 'rgba(90,80,70,.5)', alpha: e }); continue; }
        drawMark(ctx, o, cx - 4, cy - 2, TS * 0.26, 1, 0.9 * e);
        drawCastle(ctx, tileX(b) + TS * 0.84, tileY(b) + TS * 0.8, 0.38, o, g.ease.back(e));
      }
      // שורת ניצחון של ממלכות
      if (S.bigLine) {
        const l = S.bigLine.l, e = g.ease.out(Math.min(1, (t - S.bigLine.t0) / 0.6));
        const x1 = tileX(l[0]) + TS / 2, y1 = tileY(l[0]) + TS / 2, x2 = tileX(l[2]) + TS / 2, y2 = tileY(l[2]) + TS / 2;
        ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 16;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + (x2 - x1) * e, y1 + (y2 - y1) * e); ctx.stroke();
        ctx.strokeStyle = SKIN[S.winner || 1].main; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + (x2 - x1) * e, y1 + (y2 - y1) * e); ctx.stroke();
        ctx.restore();
      }
      // רמז: איפה הסמן / העכבר, ולאן זה שולח
      const human = humanTurn(g);
      const at = S.mouse ? S.hover : S.cursor;
      if (human && at >= 0) {
        const ok = legal(P, []).includes(at);
        if (ok) {
          drawMark(ctx, P.turn, cellX(at), cellY(at), CS * 0.3, 1, 0.35);
          const dest = at % 9;
          if (!P.s[dest] && dest !== ((at / 9) | 0)) {
            ctx.save(); ctx.setLineDash([8, 7]); ctx.strokeStyle = SKIN[3 - P.turn].light; ctx.globalAlpha = 0.8; ctx.lineWidth = 3;
            GK.U.rr(ctx, tileX(dest) + 10, tileY(dest) + 10, TS - 20, TS - 20, 14); ctx.stroke(); ctx.restore();
          }
        }
        if (!S.mouse) {
          ctx.strokeStyle = ok ? '#ffffff' : 'rgba(255,120,120,.9)'; ctx.lineWidth = 3;
          GK.U.rr(ctx, cellX(at) - CS / 2 + 2, cellY(at) - CS / 2 + 2, CS - 4, CS - 4, 10); ctx.stroke();
        }
      }
      drawPanel(g, ctx, S, 1, t);
      drawPanel(g, ctx, S, 2, t);
      if (!g.demo) drawPill(g, ctx, S, t);
    },

    destroy(g) { try { g.canvas.style.cursor = ''; } catch (e) {} },

    cover(ctx, w, h, k) {
      drawBg(ctx, w, h, 0.7);
      ctx.save();
      const sc = 0.92;
      ctx.translate(w / 2 - (BX + BS / 2) * sc, h / 2 - (BY + BS / 2) * sc + 4); ctx.scale(sc, sc);
      const P = newPos(1);
      const marks = { 0: [0, 4, 8], 1: [1, 3, 5, 7], 2: [6, 2, 4], 4: [0, 2, 4, 6], 5: [3], 7: [1, 4], 8: [8, 0] };
      const os = { 0: [1, 2], 1: [0, 4], 2: [0, 5], 3: [2, 4, 6], 4: [8, 1], 5: [4, 0], 6: [6, 7, 8], 7: [3], 8: [4] };
      for (const b in marks) for (const k2 of marks[b]) P.c[b * 9 + k2] = 1;
      for (const b in os) for (const k2 of os[b]) if (!P.c[b * 9 + k2]) P.c[b * 9 + k2] = 2;
      P.s[0] = 1; P.s[4] = 1; P.s[3] = 2; P.s[6] = 2;
      drawMap(ctx, P, 0, null);
      for (let i = 0; i < 81; i++) if (P.c[i]) drawMark(ctx, P.c[i], cellX(i), cellY(i), CS * 0.3, 1, P.s[(i / 9) | 0] ? 0.35 : 1);
      for (const b of [0, 4, 3, 6]) { const o = P.s[b]; drawMark(ctx, o, tileX(b) + TS / 2 - 4, tileY(b) + TS / 2 - 2, TS * 0.26, 1, 0.9); drawCastle(ctx, tileX(b) + TS * 0.84, tileY(b) + TS * 0.8, 0.38, o, 1); }
      ctx.save(); ctx.strokeStyle = SKIN[1].main; ctx.lineWidth = 7; GK.U.rr(ctx, tileX(8) + 3, tileY(8) + 3, TS - 6, TS - 6, 20); ctx.stroke(); ctx.restore();
      ctx.restore();
      drawX(ctx, 110, 150, 46, 1);
      drawO(ctx, w - 110, 390, 46, 1);
      drawCastle(ctx, 110, 400, 1.3, 1, 1);
      drawCastle(ctx, w - 110, 160, 1.3, 2, 1);
    },
  });

  function stepWorld(g) {
    const S = g.s;
    if (S.wait > 0) { S.wait -= 1 / 60; if (S.wait <= 0) { S.wait = 0; const fn = S.afterWait; S.afterWait = null; if (fn) fn(); } }
    if (S.wiggle && ++S.wiggle.t > 24) S.wiggle = null;
  }
})();
