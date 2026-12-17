// ============================================================
//  גשר הדבש — משחק 2D של URotation (המנוע: g2d/kit.js)
//  משחק החיבורים על לוח מעוין של משושים (7×7, 9×9 או 11×11): הדבורים (כתום) מחברות למעלה–למטה,
//  הפרפרים (כחול) מחברים ימין–שמאל. הראשון שבונה גשר רציף מנצח, ואין אף פעם תיקו.
//  נגד המחשב (מונטה-קרלו "כל המהלכים כראשונים" + חסימת גשרים; 3 רמות) או 2 שחקנים.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2, SQ3 = Math.sqrt(3);
  const SIZES = [7, 9, 11];
  const DR = [0, 0, -1, -1, 1, 1], DC = [-1, 1, 0, 1, 0, -1];

  // ---------- לוח ----------
  function geom(N) {
    const R = Math.min(660 / (SQ3 * (N + (N - 1) / 2)), 430 / (1.5 * (N - 1) + 2));
    const w = SQ3 * R, bw = w * (N + (N - 1) / 2), bh = R * (1.5 * (N - 1) + 2);
    return { N, R, w, x0: 400 - bw / 2 + w / 2, y0: 336 - bh / 2 + R };
  }
  const cx = (G, r, c) => G.x0 + c * G.w + r * G.w / 2;
  const cy = (G, r, c) => G.y0 + r * G.R * 1.5;
  function nbrs(N, i) {
    const r = (i / N) | 0, c = i % N, out = [];
    for (let k = 0; k < 6; k++) { const rr = r + DR[k], cc = c + DC[k]; if (rr >= 0 && rr < N && cc >= 0 && cc < N) out.push(rr * N + cc); }
    return out;
  }
  const NB = {};
  function nbOf(N) { if (!NB[N]) { NB[N] = []; for (let i = 0; i < N * N; i++) NB[N].push(nbrs(N, i)); } return NB[N]; }

  // מחבר? מחזיר את המסלול הקצר (רשימת משבצות) מצד לצד של p, או null
  function pathOf(cells, N, p) {
    const nb = nbOf(N), prev = new Int32Array(N * N).fill(-2), q = [];
    for (let k = 0; k < N; k++) { const i = p === 1 ? k : k * N; if (cells[i] === p) { prev[i] = -1; q.push(i); } }
    for (let h = 0; h < q.length; h++) {
      const i = q[h], r = (i / N) | 0, c = i % N;
      if ((p === 1 && r === N - 1) || (p === 2 && c === N - 1)) { const path = []; for (let j = i; j >= 0; j = prev[j]) path.push(j); return path; }
      for (const j of nb[i]) if (cells[j] === p && prev[j] === -2) { prev[j] = i; q.push(j); }
    }
    return null;
  }
  // על לוח מלא: האם הכתום מחבר (אחרת הכחול מחבר — אין תיקו)
  const ST = new Int32Array(121), SEEN = new Uint8Array(121);
  function amberWinsFull(cells, N) {
    const nb = nbOf(N);
    SEEN.fill(0, 0, N * N);
    let sp = 0;
    for (let k = 0; k < N; k++) if (cells[k] === 1) { SEEN[k] = 1; ST[sp++] = k; }
    const last = N * (N - 1);
    while (sp) {
      const i = ST[--sp];
      if (i >= last) return true;
      const a = nb[i];
      for (let k = 0; k < a.length; k++) { const j = a[k]; if (!SEEN[j] && cells[j] === 1) { SEEN[j] = 1; ST[sp++] = j; } }
    }
    return false;
  }

  // ---------- המחשב: מילוי אקראי של הלוח, וכל משבצת מקבלת ציון לפי כמה פעמים מי שהחזיק בה ניצח ----------
  function makeAmaf(cells, N, me, fills) {
    const empty = [];
    for (let i = 0; i < N * N; i++) if (!cells[i]) empty.push(i);
    const w = new Float64Array(N * N), n = new Float64Array(N * N), work = Int8Array.from(cells), order = empty.slice();
    let done = 0;
    return {
      done: false,
      run(k) {
        for (let z = 0; z < k && done < fills; z++, done++) {
          for (let a = order.length - 1; a > 0; a--) { const b = Math.floor(Math.random() * (a + 1)); const t = order[a]; order[a] = order[b]; order[b] = t; }
          for (let a = 0; a < order.length; a++) work[order[a]] = a % 2 === 0 ? me : 3 - me;
          const winner = amberWinsFull(work, N) ? 1 : 2;
          for (let a = 0; a < order.length; a += 2) { const i = order[a]; n[i]++; if (winner === me) w[i]++; }
        }
        if (done >= fills) this.done = true;
        return this.done;
      },
      scores() { const out = new Map(); for (const i of empty) out.set(i, n[i] ? w[i] / n[i] : 0); return out; },
    };
  }
  // שני משושים של אותו צבע עם שני שכנים ריקים משותפים = "גשר". אם היריב נכנס לאחד — עונים בשני
  function bridgeReply(cells, N, me, last) {
    if (last < 0) return -1;
    const nb = nbOf(N);
    for (const a of nb[last]) {
      if (cells[a] !== me) continue;
      for (const b of nb[last]) {
        if (b === a || cells[b] !== me) continue;
        if (nb[a].includes(b)) continue;   // כבר מחוברים ישירות
        // השכנים המשותפים של a ו-b: last ועוד אחד
        for (const x of nb[a]) if (x !== last && nb[b].includes(x) && !cells[x]) return x;
      }
    }
    return -1;
  }
  function winningCell(cells, N, p) {
    for (let i = 0; i < N * N; i++) if (!cells[i]) { cells[i] = p; const ok = pathOf(cells, N, p); cells[i] = 0; if (ok) return i; }
    return -1;
  }
  // כיול לילדים: random = סיכוי למהלך אקראי (פספוס), block = סיכוי לחסום ניצחון מיידי, bridge = סיכוי לענות על פריצת גשר,
  // fills = כמה מילויי ניסיון, noise = רעש בבחירה. בהקס המחשב חזק מאוד מהר, לכן גם "קשה" מפספס לפעמים
  const LEVELS = [
    { fills: 40, random: 0.45, bridge: 0, block: 0.4, noise: 0.2 },
    { fills: 60, random: 0.36, bridge: 0, block: 0.6, noise: 0.2 },
    { fills: 90, random: 0.32, bridge: 0.3, block: 0.7, noise: 0.15 },
  ];
  function cpuPlan(cells, N, me, last, diff) {
    const L = LEVELS[diff];
    const empty = [];
    for (let i = 0; i < N * N; i++) if (!cells[i]) empty.push(i);
    let fixed = winningCell(cells, N, me);
    if (fixed < 0 && Math.random() < L.block) fixed = winningCell(cells, N, 3 - me);
    if (fixed < 0 && Math.random() < L.bridge) fixed = bridgeReply(cells, N, me, last);
    // בלוח קטן כל טעות שווה יותר, לכן מעט יותר פספוסים; בלוח גדול מעט פחות
    if (fixed < 0 && Math.random() < L.random * (N === 7 ? 1.08 : N === 11 ? 0.92 : 1)) fixed = empty[Math.floor(Math.random() * empty.length)];
    if (fixed >= 0) return { fixed };
    return { amaf: makeAmaf(cells, N, me, Math.round(L.fills * (N === 7 ? 0.7 : N === 9 ? 0.85 : 1))) };
  }
  function pickFromScores(sc, N, diff) {
    let best = -1, bv = -1;
    const mid = (N - 1) / 2;
    for (const [i, v] of sc) {
      const r = (i / N) | 0, c = i % N;
      const centre = -0.002 * (Math.abs(r - mid) + Math.abs(c - mid));
      const vv = v + centre + Math.random() * LEVELS[diff].noise;
      if (vv > bv) { bv = vv; best = i; }
    }
    return best;
  }

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק (HumanBot.Human.SKILLS[g.diff]).
  // זמן מחשבה: H.ponder(מספר המשושים הריקים) — זה גם הזמן שהוא "חושב" על המסך. במקום מהלכים אקראיים הוא טועה כמו אדם:
  // דבר קיים בשבילו רק אם שם לב אליו לפני שסיים לחשוב — זמן אקראי שממוצעו H.glance × look × המרחק (במשושים)
  // מהמקום שבו העיניים שלו: המהלך האחרון של היריב והמהלך האחרון שלו. win = משושה שמנצח לו, block = משושה שהיריב
  // מנצח בו, bridge = היריב נכנס לגשר שלו (רק מי שמכיר גשרים), view = המשושים שהוא בכלל שוקל — את השאר הוא לא רואה,
  // ובוחר ביניהם לפי מילויי הניסיון (fills) עם עין לא מדויקת (noise). אם human.js חסר — cpuPlan הרגיל.
  // נמדד מול ילד-מדמה Human(0.6) (tools/hb-c/hex.js), לוח 9: הילד מנצח קל ~75%, בינוני ~50%, קשה ~28%
  const HLEVELS = [
    { win: 0.4, block: 1.6, bridge: 0, view: 2.0, fills: 40, noise: 0.3 },
    { win: 0.2, block: 1.1, bridge: 0, view: 1.75, fills: 60, noise: 0.25 },
    { win: 0.1, block: 1.0, bridge: 0.5, view: 1.6, fills: 90, noise: 0.25 },
  ];
  function newMind(diff, seed) { return { L: HLEVELS[diff], H: new HumanBot.Human(HumanBot.Human.SKILLS[diff], seed), own: -1 }; }
  function hexDist(N, a, b) {
    const dr = ((a / N) | 0) - ((b / N) | 0), dc = a % N - b % N;
    return (Math.abs(dr) + Math.abs(dc) + Math.abs(dr + dc)) / 2;
  }
  // תור של אדם: { fixed } או { amaf, seen }, ובשניהם wait = זמן המחשבה
  function humanPlan(cells, N, me, mind, last) {
    const H = mind.H, L = mind.L, empty = [];
    for (let i = 0; i < N * N; i++) if (!cells[i]) empty.push(i);
    const T = H.ponder(empty.length);
    const focus = [last, mind.own].filter(x => x >= 0);
    const far = i => Math.min(4, Math.max(1, focus.length ? Math.min(...focus.map(f => hexDist(N, i, f))) : 2));   // עד 4: רחוק = רחוק
    // בלוח ענק הוא שם לב קצת מהר יותר (כמו המילויים, לפי גודל הלוח), אחרת הרמות שם חלשות מדי מול ילד
    const K = N === 7 ? 1.1 : N === 11 ? 0.8 : 1;
    const sees = (look, i) => look > 0 && H.exponential(H.glance * look * K * far(i)) <= T;
    const done = fixed => { mind.own = fixed; return { fixed, wait: T }; };
    let w = winningCell(cells, N, me);
    if (w >= 0 && sees(L.win, w)) return done(w);
    w = winningCell(cells, N, 3 - me);
    if (w >= 0 && sees(L.block, w)) return done(w);
    w = bridgeReply(cells, N, me, last);
    if (w >= 0 && sees(L.bridge, w)) return done(w);
    // המשושים שגילה עד שסיים לחשוב (תמיד לפחות הראשון)
    const looks = empty.map(i => ({ i, t: H.exponential(H.glance * L.view * K * far(i)) }));
    looks.sort((a, b) => a.t - b.t);
    const seen = looks.filter((x, k) => k === 0 || x.t <= T).map(x => x.i);
    if (seen.length === 1) return done(seen[0]);
    return { amaf: makeAmaf(cells, N, me, Math.round(L.fills * (N === 7 ? 0.7 : N === 9 ? 0.85 : 1))), seen, wait: T };
  }
  // בוחר מבין המשושים שראה: הציון ממילויי הניסיון + עין לא מדויקת
  function humanPick(plan, N, mind) {
    const sc = plan.amaf.scores(), mid = (N - 1) / 2;
    let best = -1, bv = -Infinity;
    for (const i of plan.seen) {
      const r = (i / N) | 0, c = i % N;
      const v = (sc.get(i) || 0) - 0.002 * (Math.abs(r - mid) + Math.abs(c - mid)) + mind.H.uniform() * mind.L.noise;
      if (v > bv) { bv = v; best = i; }
    }
    mind.own = best;
    return best;
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'גשר הדבש', help: ['הדבורים (כתום) מחברות למעלה ↔ למטה, הפרפרים (כחול) מחברים ימין ↔ שמאל', 'בכל תור צובעים משושה אחד בצבע שלך', 'הראשון שבונה גשר רציף בין שני הצדדים שלו מנצח — אין אף פעם תיקו!', 'טיפ: שני משושים עם שני שכנים ריקים משותפים הם כמעט מחוברים', 'עכבר: לחיצה על משושה · מקלדת: חצים ורווח'], helpTouch: ['הדבורים (כתום) מחברות למעלה ↔ למטה, הפרפרים (כחול) מחברים ימין ↔ שמאל', 'בכל תור גע במשושה אחד וצבע אותו בצבע שלך', 'הראשון שבונה גשר רציף בין שני הצדדים שלו מנצח — אין אף פעם תיקו!', 'טיפ: שני משושים עם שני שכנים ריקים משותפים הם כמעט מחוברים'], streak: 'רצף ניצחונות', you: 'אתה', bees: 'הדבורים', flies: 'הפרפרים', pickSize: 'בחר גודל לוח', s7: 'קטן ומהיר', s9: 'קלאסי', s11: 'ענק', yourTurn: 'התור שלך — חבר למעלה ↔ למטה', goal1: 'למעלה ↔ למטה', goal2: 'ימין ↔ שמאל', thinking: 'המחשב חושב…', taken: 'המשושה הזה כבר צבוע', cpuWins: 'המחשב ניצח', bridgeDone: 'הגשר הושלם ב-{n} מהלכים!', starts: '{name} מתחילים', tip1: 'טיפ: התחל קרוב לאמצע — משם קל לפנות לכל כיוון', tip2: 'טיפ: לחסום מקרוב קשה — חסום מרחוק, כמה משושים לפני היריב', tip3: 'טיפ: קפוץ בגשרים כפולים — הם מתקדמים מהר ובטוח' },
    en: { title: 'Honey Bridge', help: ['The bees (orange) connect top ↔ bottom, the butterflies (blue) connect left ↔ right', 'Each turn you colour one hexagon', 'The first to build an unbroken bridge between their two sides wins — there is never a draw!', 'Tip: two hexagons sharing two empty neighbours are almost connected', 'Mouse: click a hexagon · Keyboard: arrows and Space'], helpTouch: ['The bees (orange) connect top ↔ bottom, the butterflies (blue) connect left ↔ right', 'Each turn tap one hexagon to colour it', 'The first to build an unbroken bridge between their two sides wins — there is never a draw!', 'Tip: two hexagons sharing two empty neighbours are almost connected'], streak: 'Win streak', you: 'You', bees: 'Bees', flies: 'Butterflies', pickSize: 'Pick a board size', s7: 'Small & quick', s9: 'Classic', s11: 'Giant', yourTurn: 'Your turn — connect top ↔ bottom', goal1: 'top ↔ bottom', goal2: 'left ↔ right', thinking: 'Computer is thinking…', taken: 'That hexagon is already coloured', cpuWins: 'The computer wins', bridgeDone: 'Bridge finished in {n} moves!', starts: '{name} start', tip1: 'Tip: start near the middle — from there you can go any way', tip2: 'Tip: blocking up close is hard — block from a distance, ahead of your rival', tip3: 'Tip: hop with double bridges — they move fast and safely' },
    ar: { title: 'جسر العسل', help: ['النحل (برتقالي) يصل الأعلى ↔ الأسفل، والفراشات (أزرق) تصل اليمين ↔ اليسار', 'في كل دور تلوّن مسدساً واحداً', 'أول من يبني جسراً متصلاً بين جانبيه يفوز — لا يوجد تعادل أبداً!', 'نصيحة: مسدسان لهما جاران فارغان مشتركان شبه متصلين', 'الفأرة: انقر على مسدس · لوحة المفاتيح: الأسهم والمسافة'], helpTouch: ['النحل (برتقالي) يصل الأعلى ↔ الأسفل، والفراشات (أزرق) تصل اليمين ↔ اليسار', 'في كل دور المس مسدساً واحداً لتلوينه', 'أول من يبني جسراً متصلاً بين جانبيه يفوز — لا يوجد تعادل أبداً!', 'نصيحة: مسدسان لهما جاران فارغان مشتركان شبه متصلين'], streak: 'انتصارات متتالية', you: 'أنت', bees: 'النحل', flies: 'الفراشات', pickSize: 'اختر حجم اللوح', s7: 'صغير وسريع', s9: 'كلاسيكي', s11: 'عملاق', yourTurn: 'دورك — صِل الأعلى ↔ الأسفل', goal1: 'الأعلى ↔ الأسفل', goal2: 'اليمين ↔ اليسار', thinking: 'الكمبيوتر يفكر…', taken: 'هذا المسدس ملوّن بالفعل', cpuWins: 'فاز الكمبيوتر', bridgeDone: 'اكتمل الجسر في {n} حركة!', starts: '{name} يبدأ', tip1: 'نصيحة: ابدأ قرب المنتصف — من هناك تذهب إلى أي اتجاه', tip2: 'نصيحة: الصدّ من قريب صعب — اصدّ من بعيد أمام خصمك', tip3: 'نصيحة: اقفز بالجسور المزدوجة — سريعة وآمنة' },
    es: { title: 'Puente de Miel', help: ['Las abejas (naranja) unen arriba ↔ abajo; las mariposas (azul), izquierda ↔ derecha', 'En cada turno pintas un hexágono', '¡Gana quien construya primero un puente continuo entre sus dos lados — nunca hay empate!', 'Consejo: dos hexágonos con dos vecinos vacíos en común están casi unidos', 'Ratón: clic en un hexágono · Teclado: flechas y Espacio'], helpTouch: ['Las abejas (naranja) unen arriba ↔ abajo; las mariposas (azul), izquierda ↔ derecha', 'En cada turno toca un hexágono para pintarlo', '¡Gana quien construya primero un puente continuo entre sus dos lados — nunca hay empate!', 'Consejo: dos hexágonos con dos vecinos vacíos en común están casi unidos'], streak: 'Racha', you: 'Tú', bees: 'Abejas', flies: 'Mariposas', pickSize: 'Elige el tamaño', s7: 'Pequeño y rápido', s9: 'Clásico', s11: 'Gigante', yourTurn: 'Tu turno: une arriba ↔ abajo', goal1: 'arriba ↔ abajo', goal2: 'izquierda ↔ derecha', thinking: 'La computadora piensa…', taken: 'Ese hexágono ya está pintado', cpuWins: 'Gana la computadora', bridgeDone: '¡Puente terminado en {n} jugadas!', starts: 'Empiezan las {name}', tip1: 'Consejo: empieza cerca del centro, desde ahí puedes ir a cualquier lado', tip2: 'Consejo: bloquear de cerca es difícil; bloquea de lejos, por delante', tip3: 'Consejo: avanza con puentes dobles, son rápidos y seguros' },
    fr: { title: 'Le Pont de Miel', help: ['Les abeilles (orange) relient le haut ↔ le bas, les papillons (bleu) la gauche ↔ la droite', 'À chaque tour, tu colories un hexagone', 'Le premier qui bâtit un pont continu entre ses deux côtés gagne — jamais de match nul !', 'Astuce : deux hexagones qui partagent deux voisins vides sont presque reliés', 'Souris : clic sur un hexagone · Clavier : flèches et Espace'], helpTouch: ['Les abeilles (orange) relient le haut ↔ le bas, les papillons (bleu) la gauche ↔ la droite', 'À chaque tour, touche un hexagone pour le colorier', 'Le premier qui bâtit un pont continu entre ses deux côtés gagne — jamais de match nul !', 'Astuce : deux hexagones qui partagent deux voisins vides sont presque reliés'], streak: 'Série', you: 'Toi', bees: 'Abeilles', flies: 'Papillons', pickSize: 'Choisis la taille', s7: 'Petit et rapide', s9: 'Classique', s11: 'Géant', yourTurn: 'À toi : relie le haut ↔ le bas', goal1: 'haut ↔ bas', goal2: 'gauche ↔ droite', thinking: "L'ordinateur réfléchit…", taken: 'Cet hexagone est déjà colorié', cpuWins: "L'ordinateur gagne", bridgeDone: 'Pont terminé en {n} coups !', starts: 'Les {name} commencent', tip1: "Astuce : commence près du centre, tu pourras aller partout", tip2: "Astuce : bloquer de près est dur — bloque de loin, devant l'adversaire", tip3: 'Astuce : avance par ponts doubles, rapides et sûrs' },
    pt: { title: 'Ponte de Mel', help: ['As abelhas (laranja) ligam cima ↔ baixo; as borboletas (azul), esquerda ↔ direita', 'A cada vez você pinta um hexágono', 'Quem construir primeiro uma ponte contínua entre seus dois lados vence — nunca há empate!', 'Dica: dois hexágonos com dois vizinhos vazios em comum estão quase ligados', 'Mouse: clique num hexágono · Teclado: setas e Espaço'], helpTouch: ['As abelhas (laranja) ligam cima ↔ baixo; as borboletas (azul), esquerda ↔ direita', 'A cada vez toque num hexágono para pintá-lo', 'Quem construir primeiro uma ponte contínua entre seus dois lados vence — nunca há empate!', 'Dica: dois hexágonos com dois vizinhos vazios em comum estão quase ligados'], streak: 'Sequência', you: 'Você', bees: 'Abelhas', flies: 'Borboletas', pickSize: 'Escolha o tamanho', s7: 'Pequeno e rápido', s9: 'Clássico', s11: 'Gigante', yourTurn: 'Sua vez — ligue cima ↔ baixo', goal1: 'cima ↔ baixo', goal2: 'esquerda ↔ direita', thinking: 'O computador está pensando…', taken: 'Esse hexágono já está pintado', cpuWins: 'O computador venceu', bridgeDone: 'Ponte pronta em {n} jogadas!', starts: 'As {name} começam', tip1: 'Dica: comece perto do meio — dali dá para ir a qualquer lado', tip2: 'Dica: bloquear de perto é difícil — bloqueie de longe, à frente do rival', tip3: 'Dica: avance com pontes duplas, rápidas e seguras' },
    ru: { title: 'Медовый мост', help: ['Пчёлы (оранжевые) соединяют верх ↔ низ, бабочки (синие) — лево ↔ право', 'Каждый ход закрашиваешь один шестиугольник', 'Кто первым построит сплошной мост между своими сторонами — побеждает. Ничьих не бывает!', 'Совет: два шестиугольника с двумя общими пустыми соседями почти соединены', 'Мышь: клик по шестиугольнику · Клавиатура: стрелки и Пробел'], helpTouch: ['Пчёлы (оранжевые) соединяют верх ↔ низ, бабочки (синие) — лево ↔ право', 'Каждый ход коснись шестиугольника, чтобы закрасить его', 'Кто первым построит сплошной мост между своими сторонами — побеждает. Ничьих не бывает!', 'Совет: два шестиугольника с двумя общими пустыми соседями почти соединены'], streak: 'Серия побед', you: 'Ты', bees: 'Пчёлы', flies: 'Бабочки', pickSize: 'Выбери размер поля', s7: 'Маленькое', s9: 'Классика', s11: 'Огромное', yourTurn: 'Твой ход — соедини верх ↔ низ', goal1: 'верх ↔ низ', goal2: 'лево ↔ право', thinking: 'Компьютер думает…', taken: 'Этот шестиугольник уже занят', cpuWins: 'Компьютер победил', bridgeDone: 'Мост готов за {n} ходов!', starts: 'Начинают {name}', tip1: 'Совет: начинай ближе к центру — оттуда можно пойти куда угодно', tip2: 'Совет: блокировать вплотную трудно — блокируй издалека, впереди соперника', tip3: 'Совет: прыгай двойными мостами — быстро и надёжно' },
    de: { title: 'Honigbrücke', help: ['Die Bienen (orange) verbinden oben ↔ unten, die Schmetterlinge (blau) links ↔ rechts', 'In jedem Zug färbst du ein Sechseck', 'Wer zuerst eine durchgehende Brücke zwischen seinen Seiten baut, gewinnt — nie unentschieden!', 'Tipp: Zwei Sechsecke mit zwei gemeinsamen leeren Nachbarn sind fast verbunden', 'Maus: Sechseck anklicken · Tastatur: Pfeile und Leertaste'], helpTouch: ['Die Bienen (orange) verbinden oben ↔ unten, die Schmetterlinge (blau) links ↔ rechts', 'Tippe in jedem Zug ein Sechseck an, um es zu färben', 'Wer zuerst eine durchgehende Brücke zwischen seinen Seiten baut, gewinnt — nie unentschieden!', 'Tipp: Zwei Sechsecke mit zwei gemeinsamen leeren Nachbarn sind fast verbunden'], streak: 'Siegesserie', you: 'Du', bees: 'Bienen', flies: 'Schmetterlinge', pickSize: 'Wähle die Brettgröße', s7: 'Klein & schnell', s9: 'Klassisch', s11: 'Riesig', yourTurn: 'Du bist dran — verbinde oben ↔ unten', goal1: 'oben ↔ unten', goal2: 'links ↔ rechts', thinking: 'Der Computer denkt…', taken: 'Dieses Sechseck ist schon gefärbt', cpuWins: 'Der Computer gewinnt', bridgeDone: 'Brücke fertig in {n} Zügen!', starts: 'Die {name} beginnen', tip1: 'Tipp: Fang nahe der Mitte an — von dort geht es in alle Richtungen', tip2: 'Tipp: Aus der Nähe blocken ist schwer — blocke weiter vorne', tip3: 'Tipp: Spring mit Doppelbrücken — schnell und sicher' },
  };

  // ---------- מצב ----------
  const SKIN = {
    1: { main: '#ffb020', light: '#ffe08a', dark: '#c77400', edge: '#ff9f1a', glow: '#ffd25e' },
    2: { main: '#3fa2ff', light: '#b5dcff', dark: '#1660c4', edge: '#2f8cff', glow: '#8cc8ff' },
  };
  const tallyKey = g => (g.mode === '2p' ? '2p' : 'cpu' + g.diff);
  const isCpu = (S, p) => S.vsCpu && p === 2;
  const busy = S => S.wait > 0;
  function humanTurn(g) { const S = g.s; return g.state === 'play' && S.phase === 'play' && !S.over && !busy(S) && !S.think && !isCpu(S, S.turn); }
  const nameOf = (g, S, p) => (S.vsCpu ? g.t(p === 1 ? 'you' : 'cpu') : g.t(p === 1 ? 'bees' : 'flies'));

  function hud(g) {
    const S = g.s;
    if (S.vsCpu) {
      const b = g.getBest();
      g.hud([[g.t('streak'), String(S.streak), '#ffd84d'], [g.t('best'), b == null ? '—' : String(Math.max(b, S.streak))], [g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]]);
    } else {
      const tl = S.keep.tally['2p'] || [0, 0];
      g.hud([[g.t('bees'), String(tl[0]), SKIN[1].light], [g.t('flies'), String(tl[1]), SKIN[2].light]]);
    }
  }
  function setSize(g, k) {
    const S = g.s, N = SIZES[k];
    S.sizeK = k; S.N = N; S.G = geom(N);
    S.cells = new Int8Array(N * N); S.born = new Float32Array(N * N).fill(-9);
    S.cursor = ((N / 2) | 0) * N + ((N / 2) | 0);
  }
  function startPlay(g, k) {
    const S = g.s;
    setSize(g, k);
    g.save('size', k);
    S.phase = 'play';
    S.phaseT = S.t;
    g.sfx('start');
    if (!S.vsCpu) g.msg(g.t('starts', { name: nameOf(g, S, S.turn) }), 1300, SKIN[S.turn].light);
    beginTurn(g);
  }
  function doMove(g, i) {
    const S = g.s, p = S.turn, G = S.G, N = S.N, r = (i / N) | 0, c = i % N;
    S.cells[i] = p; S.born[i] = S.t; S.last = i; S.moves[p]++;
    g.sfx('place', { p: p === 1 ? 1.15 : 0.9 });
    g.tone({ f: p === 1 ? 660 + r * 18 : 520 + c * 18, dur: 0.07, vol: 0.05, type: 'sine', delay: 0.04 });
    g.burst(cx(G, r, c), cy(G, r, c), { n: 8, color: [SKIN[p].light, '#ffffff'], speed: 2, life: 18, size: 4, gravity: 0 });
    const path = pathOf(S.cells, N, p);
    if (path) return winRound(g, p, path);
    S.turn = 3 - p;
    S.wait = 0.12;
    S.afterWait = () => beginTurn(g);
  }
  function beginTurn(g) {
    const S = g.s;
    if (S.over || g.demo) return;
    if (!isCpu(S, S.turn)) return;
    if (S.mind && S.mind.N !== S.N) S.mind = null;
    if (!S.mind && window.HumanBot) { S.mind = newMind(g.diff); S.mind.N = S.N; }
    const plan = S.mind ? humanPlan(S.cells, S.N, S.turn, S.mind, S.last) : cpuPlan(S.cells, S.N, S.turn, S.last, g.diff);
    S.think = { t0: S.t, wait: plan.wait != null ? plan.wait : 0.45 + Math.random() * 0.5, plan };
  }
  function finishLater(g, o, sec) { g.s.pendingEnd = { o: Object.assign({ sound: 'none', delay: 350 }, o), at: g.s.t + (sec || 1.6) }; }
  function winRound(g, p, path) {
    const S = g.s;
    S.over = true; S.winner = p; S.path = path; S.pathT = S.t;
    if (g.demo) return;
    const tk = tallyKey(g);
    const tl = S.keep.tally[tk] = S.keep.tally[tk] || [0, 0];
    tl[p - 1]++;
    g.flash(SKIN[p].light, 0.2); g.shake(4);
    const text = g.t('bridgeDone', { n: S.moves[p] });
    if (!S.vsCpu || p === 1) for (let k = 0; k < 6; k++) g.burst(120 + k * 112, 70, { n: 22, color: ['#ffb020', '#3fa2ff', '#fff3a0', '#7cff8a', '#ffffff'], speed: 6.5, life: 95, size: 7, gravity: 0.16, spread: Math.PI * 0.8, dir: -Math.PI / 2, shape: 'square', drag: 0.985 });
    if (S.vsCpu) {
      if (p === 1) {
        const best = g.getBest();
        S.streak++; g.save('streak' + g.diff, S.streak); hud(g);
        g.sfx(best !== null && S.streak > best ? 'record' : 'win');
        finishLater(g, { result: 'win', score: S.streak, scoreLabel: g.t('streak'), text });
      } else {
        S.streak = 0; g.save('streak' + g.diff, 0); hud(g);
        g.sfx('lose');
        finishLater(g, { result: 'lose', score: null, text: g.t('tip' + (1 + Math.floor(Math.random() * 3))) });
      }
    } else { hud(g); g.sfx('win'); finishLater(g, { winner: nameOf(g, S, p), score: null, text }); }
  }
  function activate(g, i) {
    const S = g.s;
    if (!humanTurn(g) || i < 0) return;
    S.cursor = i;
    if (S.cells[i]) { g.sfx('error'); S.wiggle = { i, t: 0 }; g.msg(g.t('taken'), 900, '#ffc0a0'); return; }
    doMove(g, i);
  }
  function cellAt(S, x, y) {
    const G = S.G, N = S.N;
    let best = -1, bd = G.R * G.R;
    for (let i = 0; i < N * N; i++) { const r = (i / N) | 0, c = i % N, dx = cx(G, r, c) - x, dy = cy(G, r, c) - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
    return best;
  }
  // כפתורי בחירת הגודל
  const SIZE_BTN = k => ({ x: 400 + (k - 1) * 200, y: 330, r: 78 });
  function sizeAt(x, y) { for (let k = 0; k < 3; k++) { const b = SIZE_BTN(k); if ((x - b.x) ** 2 + (y - b.y) ** 2 < b.r * b.r) return k; } return -1; }

  // ---------- ציור ----------
  function hexPath(c, x, y, R) {
    c.beginPath();
    for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; const px = x + Math.cos(a) * R, py = y + Math.sin(a) * R; if (k) c.lineTo(px, py); else c.moveTo(px, py); }
    c.closePath();
  }
  function drawBg(c, w, h, t) {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#bfe9ff'); gr.addColorStop(0.55, '#d9f5c8'); gr.addColorStop(1, '#9ad77a');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const rnd = GK.U.seeded(21);
    for (let k = 0; k < 40; k++) {
      const x = rnd() * w, y = h * 0.55 + rnd() * h * 0.45, s = 3 + rnd() * 4, col = ['#ffffff', '#ffd1e3', '#fff3a0', '#d7c8ff'][k % 4];
      c.fillStyle = col;
      for (let q = 0; q < 5; q++) { const a = q * TAU / 5 + k; c.beginPath(); c.arc(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.7, 0, TAU); c.fill(); }
      c.fillStyle = '#ffb020'; c.beginPath(); c.arc(x, y, s * 0.55, 0, TAU); c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.7)';
    for (let k = 0; k < 3; k++) { const x = (k * 290 + t * 9) % (w + 200) - 100, y = 40 + k * 26; c.beginPath(); c.ellipse(x, y, 60, 16, 0, 0, TAU); c.ellipse(x + 34, y - 10, 36, 16, 0, 0, TAU); c.fill(); }
  }
  function drawEdges(c, G) {
    // מעוין גדול מתחת ללוח: הצלעות העליונה והתחתונה כתומות, הצדדים כחולים
    const N = G.N, d = G.R * 1.75;
    const P = [[0, 0], [0, N - 1], [N - 1, N - 1], [N - 1, 0]].map(([r, c2]) => ({ x: cx(G, r, c2), y: cy(G, r, c2) }));
    const mx = (P[0].x + P[2].x) / 2, my = (P[0].y + P[2].y) / 2;
    const vl = Math.hypot(G.w / 2, G.R * 1.5), ev = { x: G.w / 2 / vl, y: G.R * 1.5 / vl };
    const k = d / ev.y, m = d / ev.y;
    const Q = [
      { x: P[0].x - k * ev.x - m, y: P[0].y - k * ev.y },
      { x: P[1].x - k * ev.x + m, y: P[1].y - k * ev.y },
      { x: P[2].x + k * ev.x + m, y: P[2].y + k * ev.y },
      { x: P[3].x + k * ev.x - m, y: P[3].y + k * ev.y },
    ];
    const tri = (a, b, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(mx, my); c.lineTo(a.x, a.y); c.lineTo(b.x, b.y); c.closePath(); c.fill(); };
    c.save();
    c.shadowColor = 'rgba(60,80,30,.35)'; c.shadowBlur = 18; c.shadowOffsetY = 8;
    c.fillStyle = '#000'; c.beginPath(); Q.forEach((q, k) => (k ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.closePath(); c.fill();
    c.restore();
    tri(Q[0], Q[1], SKIN[1].edge); tri(Q[2], Q[3], SKIN[1].edge);
    tri(Q[1], Q[2], SKIN[2].edge); tri(Q[3], Q[0], SKIN[2].edge);
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.beginPath(); Q.forEach((q, k) => (k ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.closePath(); c.stroke();
  }
  function drawCell(c, x, y, R, v, k) {
    if (!v) {
      hexPath(c, x, y, R * 0.97);
      const gr = c.createLinearGradient(0, y - R, 0, y + R);
      gr.addColorStop(0, '#fff6d8'); gr.addColorStop(1, '#f1dca4');
      c.fillStyle = gr; c.fill();
      c.strokeStyle = '#c9a25a'; c.lineWidth = Math.max(1.5, R * 0.08); c.stroke();
      return;
    }
    const s = k == null ? 1 : Math.max(0.02, g2ease(Math.max(0, k)));
    const sk = SKIN[v];
    hexPath(c, x, y, R * 0.97);
    c.fillStyle = sk.dark; c.fill();
    hexPath(c, x, y, R * 0.97 * s);
    const gr = c.createRadialGradient(x - R * 0.3, y - R * 0.35, R * 0.1, x, y, R);
    gr.addColorStop(0, sk.light); gr.addColorStop(0.55, sk.main); gr.addColorStop(1, sk.dark);
    c.fillStyle = gr; c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(x - R * 0.28, y - R * 0.38, R * 0.26 * s, R * 0.12 * s, -0.5, 0, TAU); c.fill();
    if (v === 1) { c.fillStyle = 'rgba(199,116,0,.45)'; c.beginPath(); c.ellipse(x + R * 0.25, y + R * 0.45 * s, R * 0.1, R * 0.2 * s, 0, 0, TAU); c.fill(); }
    else { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x + R * 0.3, y + R * 0.25, R * 0.09 * s, 0, TAU); c.fill(); }
  }
  const g2ease = t => (t >= 1 ? 1 : 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2));
  function drawBee(c, x, y, s, t, mood) {
    c.save(); c.translate(x, y); c.scale(s, s);
    const flap = Math.sin(t * 40) * 0.4;
    c.fillStyle = 'rgba(255,255,255,.75)'; c.strokeStyle = 'rgba(120,160,200,.6)'; c.lineWidth = 1.5;
    for (const sd of [-1, 1]) { c.save(); c.translate(sd * 4, -14); c.rotate(sd * (0.5 + flap)); c.beginPath(); c.ellipse(0, -10, 8, 13, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
    c.fillStyle = '#ffc21f'; c.beginPath(); c.ellipse(0, 0, 22, 17, 0, 0, TAU); c.fill();
    c.fillStyle = '#3a2a14';
    for (const sx of [-8, 4]) { c.beginPath(); c.ellipse(sx, 0, 3.5, 16, 0, 0, TAU); c.fill(); }
    c.beginPath(); c.moveTo(20, 0); c.lineTo(28, -3); c.lineTo(28, 3); c.closePath(); c.fill();
    c.fillStyle = '#3a2a14'; c.beginPath(); c.arc(-17, -1, 11, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-20, -4, 4, 0, TAU); c.fill();
    c.fillStyle = '#111'; c.beginPath(); c.arc(-21, -4, 2, 0, TAU); c.fill();
    c.strokeStyle = '#3a2a14'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-20, -10); c.quadraticCurveTo(-26, -22, -30, -20); c.stroke();
    c.beginPath(); c.moveTo(-15, -11); c.quadraticCurveTo(-16, -24, -20, -25); c.stroke();
    c.strokeStyle = '#ffcf6b'; c.lineWidth = 1.8;
    if (mood === 'sad') { c.beginPath(); c.arc(-19, 6, 3, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else { c.beginPath(); c.arc(-19, 2, 3.5, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); }
    c.restore();
  }
  function drawFly(c, x, y, s, t, mood, robot) {
    c.save(); c.translate(x, y); c.scale(s, s);
    const flap = 0.75 + 0.25 * Math.cos(t * 9);
    for (const sd of [-1, 1]) {
      c.save(); c.scale(sd * flap, 1);
      const gw = c.createLinearGradient(0, -30, 30, 20);
      gw.addColorStop(0, '#8cc8ff'); gw.addColorStop(1, '#3f6dff');
      c.fillStyle = gw; c.beginPath(); c.ellipse(16, -10, 17, 14, -0.4, 0, TAU); c.fill();
      c.fillStyle = '#6aa6ff'; c.beginPath(); c.ellipse(12, 12, 11, 9, 0.4, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(18, -12, 4, 0, TAU); c.arc(12, 12, 3, 0, TAU); c.fill();
      c.restore();
    }
    c.fillStyle = '#26315a'; c.beginPath(); c.ellipse(0, 4, 5, 18, 0, 0, TAU); c.fill();
    c.beginPath(); c.arc(0, -16, 8, 0, TAU); c.fill();
    c.strokeStyle = '#26315a'; c.lineWidth = 2;
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 3, -22); c.quadraticCurveTo(sd * 8, -34, sd * 12, -34); c.stroke(); c.fillStyle = robot ? (mood === 'think' && Math.sin(t * 14) > 0 ? '#ffe680' : '#ffd23f') : '#26315a'; c.beginPath(); c.arc(sd * 12, -34, 2.6, 0, TAU); c.fill(); }
    c.fillStyle = '#fff';
    for (const sd of [-1, 1]) { c.beginPath(); c.arc(sd * 3.4, -17, 2.8, 0, TAU); c.fill(); }
    c.fillStyle = '#111';
    for (const sd of [-1, 1]) { c.beginPath(); c.arc(sd * 3.4 + (mood === 'think' ? 1 : 0), -17 + (mood === 'think' ? -1 : 0), 1.4, 0, TAU); c.fill(); }
    c.restore();
  }
  function moodOf(S, p) {
    if (S.over) return S.winner === p ? 'happy' : 'sad';
    if (S.think && isCpu(S, p)) return 'think';
    return 'idle';
  }
  function drawCards(g, c, S, t) {
    // דבורה בפינה השמאלית-תחתונה, פרפר בימנית-עליונה (הפינות שהמעוין משאיר ריקות)
    for (const p of [1, 2]) {
      const x = p === 1 ? 108 : 692, y = p === 1 ? 500 : 128;
      const active = S.phase === 'play' && !S.over && !g.demo && S.turn === p;
      c.save();
      if (active) { c.shadowColor = SKIN[p].main; c.shadowBlur = 14 + 8 * Math.sin(t * 5); }
      GK.U.rr(c, x - 88, y - 58, 176, 116, 22); c.fillStyle = active ? 'rgba(255,255,255,.82)' : 'rgba(255,255,255,.55)'; c.fill();
      c.restore();
      GK.U.rr(c, x - 88, y - 58, 176, 116, 22); c.lineWidth = active ? 3.5 : 1.5; c.strokeStyle = active ? SKIN[p].main : 'rgba(255,255,255,.8)'; c.stroke();
      const bob = active ? Math.sin(t * 4) * 4 : Math.sin(t * 2) * 1.5;
      if (p === 1) drawBee(c, x - 42, y - 6 + bob, 1.15, t, moodOf(S, 1));
      else drawFly(c, x - 42, y + 6 + bob, 1.05, t, moodOf(S, 2), S.vsCpu);
      g.text(c, nameOf(g, S, p), x + 28, y - 18, { size: 20, weight: 900, color: SKIN[p].dark, maxW: 96 });
      g.text(c, g.t('goal' + p), x + 28, y + 14, { size: 15, weight: 800, color: '#4a4a4a', maxW: 100 });
    }
  }
  function drawPill(g, c, S, t) {
    let txt, p = S.turn;
    if (S.phase === 'size') { txt = g.t('pickSize'); p = 0; }
    else if (S.over) { p = S.winner; txt = S.vsCpu ? g.t(S.winner === 1 ? 'youWin' : 'cpuWins') : g.t('wins', { name: nameOf(g, S, S.winner) }); }
    else if (isCpu(S, S.turn)) txt = g.t('thinking');
    else txt = S.vsCpu ? g.t('yourTurn') : g.t('turnOf', { name: nameOf(g, S, S.turn) });
    c.save(); c.font = '900 22px Heebo, Arial, sans-serif';
    const tw = Math.min(c.measureText(txt).width, 420);
    c.restore();
    const w = tw + 50, x0 = 400 - w / 2, y0 = 10, h = 40;
    GK.U.rr(c, x0, y0, w, h, h / 2); c.fillStyle = 'rgba(40,50,20,.62)'; c.fill();
    c.lineWidth = 2.5; c.strokeStyle = p ? SKIN[p].main : 'rgba(255,255,255,.6)'; c.stroke();
    const a = !S.over && S.phase === 'play' && isCpu(S, S.turn) ? 0.65 + 0.35 * Math.sin(t * 6) : 1;
    g.text(c, txt, 400, y0 + h / 2 + 1, { size: 22, weight: 900, color: '#fff', maxW: tw, alpha: a });
  }
  function drawSizePick(g, c, S, t) {
    for (let k = 0; k < 3; k++) {
      const b = SIZE_BTN(k), on = S.sizeK === k, s = on ? 1 + 0.04 * Math.sin(t * 5) : 1;
      c.save();
      c.shadowColor = 'rgba(80,60,0,.35)'; c.shadowBlur = 16; c.shadowOffsetY = 6;
      hexPath(c, b.x, b.y, b.r * s);
      const gr = c.createLinearGradient(0, b.y - b.r, 0, b.y + b.r);
      gr.addColorStop(0, on ? '#ffe08a' : '#fff6d8'); gr.addColorStop(1, on ? '#ffb020' : '#f1dca4');
      c.fillStyle = gr; c.fill();
      c.restore();
      hexPath(c, b.x, b.y, b.r * s); c.lineWidth = on ? 5 : 3; c.strokeStyle = on ? '#c77400' : '#c9a25a'; c.stroke();
      // לוח קטן בתוך הכפתור
      const N = SIZES[k], rr = 30 / N;
      for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) {
        const x = b.x - (N + (N - 1) / 2) * rr * SQ3 / 2 + rr * SQ3 / 2 + q * rr * SQ3 + r * rr * SQ3 / 2, y = b.y - 24 - (N - 1) * rr * 0.75 + r * rr * 1.5;
        hexPath(c, x, y, rr * 0.92); c.fillStyle = (r * 7 + q * 3) % 5 === 0 ? SKIN[1].main : (r * 3 + q * 5) % 7 === 0 ? SKIN[2].main : '#e9cf8c'; c.fill();
      }
      g.text(c, N + '×' + N, b.x, b.y + 26, { size: 24, weight: 900, color: '#5a3a00', dir: 'ltr' });
      g.text(c, g.t('s' + N), b.x, b.y + 52, { size: 15, weight: 800, color: '#7a5a20', maxW: 120 });
    }
  }

  // ---------- הרשמה ----------
  GK.register('hex', {
    w: 800, h: 600,
    bg: '#9ad77a', accent: '#ffb020',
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
        keep, vsCpu, phase: g.demo ? 'play' : 'size', phaseT: 0, t: 0, turn: starter, wait: 0, afterWait: null, think: null, last: -1,
        hover: -1, mouse: false, over: false, winner: 0, path: null, pathT: 0, wiggle: null, moves: [0, 0, 0],
        streak: vsCpu ? (+g.load('streak' + g.diff, 0) || 0) : 0, botT: 0, pendingEnd: null, demoT: 1,
      };
      setSize(g, Math.max(0, Math.min(2, +g.load('size', 1) || 0)));
      if (g.demo) {
        setSize(g, 1);
        const rnd = g.seeded(31);
        for (let k = 0; k < 22; k++) {
          let i; do { i = Math.floor(rnd() * 81); } while (S.cells[i]);
          S.cells[i] = S.turn; S.born[i] = -9;
          if (pathOf(S.cells, 9, S.turn)) { S.cells[i] = 0; continue; }
          S.turn = 3 - S.turn;
        }
        return;
      }
      hud(g);
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      stepWorld(g);
      if (S.pendingEnd && S.t >= S.pendingEnd.at) { const o = S.pendingEnd.o; S.pendingEnd = null; g.end(o); return; }
      const th = S.think;
      if (th && !busy(S)) {
        if (th.plan.amaf && !th.plan.amaf.done) th.plan.amaf.run(S.N === 11 ? 110 : 160);
        const ready = th.plan.fixed != null || th.plan.amaf.done;
        if (ready && S.t - th.t0 >= th.wait) {
          const m = th.plan.fixed != null ? th.plan.fixed : th.plan.seen ? humanPick(th.plan, S.N, S.mind) : pickFromScores(th.plan.amaf.scores(), S.N, g.diff);
          S.think = null;
          if (m >= 0 && !S.cells[m]) doMove(g, m);
        }
      }
      if (g.state === 'play') hud(g);
    },

    idle(g) {
      const S = g.s;
      if (!S || !S.cells) return;
      S.t += 1 / 60;
      stepWorld(g);
      if (g.demo && S.t > S.demoT) {
        S.demoT = S.t + 1.1;
        if (S.over) { setSize(g, 1); S.over = false; S.path = null; return; }
        const empty = [];
        for (let i = 0; i < S.N * S.N; i++) if (!S.cells[i]) empty.push(i);
        if (!empty.length) { setSize(g, 1); return; }
        const i = empty[Math.floor(Math.random() * empty.length)];
        S.cells[i] = S.turn; S.born[i] = S.t;
        const path = pathOf(S.cells, S.N, S.turn);
        if (path) { S.over = true; S.winner = S.turn; S.path = path; S.pathT = S.t; S.demoT = S.t + 3; }
        S.turn = 3 - S.turn;
      }
    },

    bot(g) {
      const S = g.s;
      if (S.phase === 'size') { if (++S.botT > 20) { S.botT = 0; startPlay(g, Math.floor(Math.random() * 3)); } return; }
      if (!humanTurn(g)) { S.botT = 0; return; }
      if (++S.botT < 10) return;
      S.botT = 0;
      const N = S.N, nb = nbOf(N), cand = [];
      for (let i = 0; i < N * N; i++) if (!S.cells[i]) { let w = 1; for (const j of nb[i]) if (S.cells[j] === S.turn) w += 3; cand.push([w * Math.random(), i]); }
      if (!cand.length) return;
      cand.sort((a, b) => b[0] - a[0]);
      activate(g, cand[0][1]);
    },

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (!S || !S.cells) return;
      S.mouse = false;
      if (S.phase === 'size') {
        if (c === 'ArrowLeft' || c === 'KeyA') S.sizeK = Math.max(0, S.sizeK - 1);
        else if (c === 'ArrowRight' || c === 'KeyD') S.sizeK = Math.min(2, S.sizeK + 1);
        else if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') { startPlay(g, S.sizeK); return; }
        else { const m = /^(?:Digit|Numpad)([1-3])$/.exec(c); if (m) { startPlay(g, +m[1] - 1); return; } return; }
        setSize(g, S.sizeK); g.sfx('tick');
        return;
      }
      if (!humanTurn(g)) return;
      const N = S.N;
      let r = (S.cursor / N) | 0, q = S.cursor % N, moved = true;
      if (c === 'ArrowLeft' || c === 'KeyA') q = Math.max(0, q - 1);
      else if (c === 'ArrowRight' || c === 'KeyD') q = Math.min(N - 1, q + 1);
      else if (c === 'ArrowUp' || c === 'KeyW') r = Math.max(0, r - 1);
      else if (c === 'ArrowDown' || c === 'KeyS') r = Math.min(N - 1, r + 1);
      else moved = false;
      if (moved) { S.cursor = r * N + q; g.sfx('tick'); return; }
      if (e.repeat) return;
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') activate(g, S.cursor);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || !S.cells) return;
      if (S.phase === 'size') {
        const k = sizeAt(p.x, p.y);
        if (type === 'move' && k >= 0 && k !== S.sizeK) { setSize(g, k); }
        if (type === 'down' && k >= 0) startPlay(g, k);
        g.canvas.style.cursor = k >= 0 ? 'pointer' : 'default';
        return;
      }
      const i = cellAt(S, p.x, p.y);
      if (type === 'move') { S.hover = i; S.mouse = true; g.canvas.style.cursor = i >= 0 && humanTurn(g) && !S.cells[i] ? 'pointer' : 'default'; }
      else if (type === 'down') { S.mouse = true; if (i >= 0) activate(g, i); }
    },

    draw(g, ctx, alpha) {
      const S = g.s;
      if (!S || !S.cells) return;
      const t = S.t + alpha / 60;
      drawBg(ctx, g.W, g.H, t);
      if (S.phase === 'size') {
        drawCards(g, ctx, S, t);
        drawSizePick(g, ctx, S, t);
        drawPill(g, ctx, S, t);
        return;
      }
      const G = S.G, N = S.N;
      drawEdges(ctx, G);
      for (let i = 0; i < N * N; i++) {
        const r = (i / N) | 0, c = i % N;
        let x = cx(G, r, c);
        if (S.wiggle && S.wiggle.i === i) x += Math.sin(S.wiggle.t * 1.5) * 4 * (1 - S.wiggle.t / 24);
        drawCell(ctx, x, cy(G, r, c), G.R, S.cells[i], Math.min(1, (t - S.born[i]) / 0.3));
      }
      if (S.last >= 0 && !S.over) {
        const r = (S.last / N) | 0, c = S.last % N;
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(cx(G, r, c), cy(G, r, c), G.R * 0.16, 0, TAU); ctx.fill();
      }
      // הגשר המנצח: זוהר, ודבורה/פרפר טסים לאורכו
      if (S.path) {
        const e = Math.min(1, (t - S.pathT) / 0.9), n = Math.max(1, Math.ceil(S.path.length * e));
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = G.R * 0.55;
        ctx.beginPath();
        for (let k = 0; k < n; k++) { const i = S.path[k], x = cx(G, (i / N) | 0, i % N), y = cy(G, (i / N) | 0, i % N); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
        ctx.strokeStyle = SKIN[S.winner].main; ctx.lineWidth = G.R * 0.28; ctx.stroke();
        ctx.restore();
        const u = ((t - S.pathT) * 0.45) % 1, fk = u * (S.path.length - 1), k0 = Math.floor(fk), k1 = Math.min(S.path.length - 1, k0 + 1), f = fk - k0;
        const a = S.path[k0], b = S.path[k1];
        const fx = cx(G, (a / N) | 0, a % N) * (1 - f) + cx(G, (b / N) | 0, b % N) * f, fy = cy(G, (a / N) | 0, a % N) * (1 - f) + cy(G, (b / N) | 0, b % N) * f;
        if (S.winner === 1) drawBee(ctx, fx, fy - 6, 0.8, t, 'happy'); else drawFly(ctx, fx, fy, 0.75, t, 'happy', false);
      }
      const human = humanTurn(g);
      const at = S.mouse ? S.hover : S.cursor;
      if (human && at >= 0) {
        const r = (at / N) | 0, c = at % N, x = cx(G, r, c), y = cy(G, r, c);
        if (!S.cells[at]) { ctx.globalAlpha = 0.45; drawCell(ctx, x, y, G.R, S.turn, 1); ctx.globalAlpha = 1; }
        if (!S.mouse) { hexPath(ctx, x, y, G.R * 0.98); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke(); }
      }
      drawCards(g, ctx, S, t);
      if (!g.demo) drawPill(g, ctx, S, t);
    },

    destroy(g) { try { g.canvas.style.cursor = ''; } catch (e) {} },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / 800, h / 600); drawBg(ctx, 800, 600, 3); ctx.restore();
      const G = geom(9);
      ctx.save();
      const sc = 1.05;
      ctx.translate(w / 2 - 400 * sc, h / 2 - 336 * sc + 6); ctx.scale(sc, sc);
      drawEdges(ctx, G);
      const cells = new Int8Array(81);
      const amber = [4, 13, 21, 22, 30, 39, 47, 48, 56], blue = [27, 28, 37, 29, 38, 46, 45, 54, 63, 23, 32, 64, 65];
      for (const i of amber) cells[i] = 1;
      for (const i of blue) cells[i] = 2;
      for (let i = 0; i < 81; i++) drawCell(ctx, cx(G, (i / 9) | 0, i % 9), cy(G, (i / 9) | 0, i % 9), G.R, cells[i], 1);
      ctx.restore();
      drawBee(ctx, 150, 420, 2.2, 0.05, 'happy');
      drawFly(ctx, w - 150, 130, 2.1, 0.3, 'idle', false);
    },
  });

  function stepWorld(g) {
    const S = g.s;
    if (S.wait > 0) { S.wait -= 1 / 60; if (S.wait <= 0) { S.wait = 0; const fn = S.afterWait; S.afterWait = null; if (fn) fn(); } }
    if (S.wiggle && ++S.wiggle.t > 24) S.wiggle = null;
  }
})();
