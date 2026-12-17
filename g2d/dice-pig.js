// ============================================================
//  חזירי המזל — משחק 2D של URotation (המנוע: g2d/kit.js)
//  משחק "דחוף את המזל" עם קובייה: מגלגלים כמה שרוצים והמספרים נאספים לקופה של התור,
//  אבל 1 (אף של חזיר!) שולח את הקופה לבוץ. "שמור" מכניס את הקופה לניקוד. הראשון ל-100 מנצח.
//  נגד חזירון-מחשב (3 סגנונות: זהיר, פרוע, חכם), נגד 3 חזירונים, או 2–4 שחקנים על אותו מכשיר.
// ============================================================
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const GOAL = 100;
  const BTN = { roll: { x: 205, y: 516, w: 210, h: 74 }, hold: { x: 435, y: 516, w: 210, h: 74 } };
  const DIE = { x: 430, y: 340, s: 96 };
  const PIG = { x: 168, y: 362 };
  const POT = { x: 680, y: 360 };

  const SKINS = [
    { body: '#ffb3cf', dark: '#e57aa3', snout: '#ff8fb8', acc: '#3d8bff', name: '#ff5d9e' },   // כובע כחול
    { body: '#ffcfa8', dark: '#e69b66', snout: '#ffb27a', acc: '#2fbf71', name: '#ff8a3d' },   // בנדנה ירוקה
    { body: '#d9c2ff', dark: '#a98ae6', snout: '#c4a5ff', acc: '#ff4d6d', name: '#9b6dff' },   // פפיון אדום
    { body: '#b9f0d6', dark: '#76c9a3', snout: '#97e3c0', acc: '#26315a', name: '#21a86b' },   // משקפי שמש
  ];
  // ---------- החזירון משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא "בן אדם" (HumanBot.Human, הכישרון לפי HumanBot.Human.SKILLS): קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // הסגנון (זהיר / פרוע / חכם) אומר כמה הוא רוצה בקופה; האדם אומר כמה הוא מדייק בזה:
  //  - בתחילת כל תור הוא מחליט "בערך עד X" — היעד של הסגנון + H.gauss() * wobble (מתחיל מתנדנד הרבה, גיימר מעט).
  //  - לפעמים (H.lapse, נפילת קשב) הוא נסחף וזורק עוד פעם אחת למרות שכבר הגיע ליעד — אבל ניצחון בטוח הוא תמיד שומר.
  //  - זמן מחשבה לפני כל החלטה: H.ponder(2) — לגלגל או לשמור (ראה THINK).
  // היעדים נמדדו מול "ילד" שהוא Human(0.6) שעוצר בסביבות 20 (ראה tools/hb-hb-d/pig-sim.js).
  // קל = זהיר (ילד מנצח ~75%), בינוני = פרוע (~52%), קשה = חכם (21 + התאמה למצב, ~47%). במשחק מזל הוגן זה הגבול:
  // גם האסטרטגיה הכי טובה שמצאנו מנצחת ילד שעוצר ב-20 (ומתחיל ראשון) רק בערך 53%.
  const STYLE = [{ base: 8 }, { base: 25 }, { base: 21 }];
  const THINK = { base: 0.45, max: 1.6 };   // זמן מחשבה בין זריקות (שניות)
  const wobbleOf = H => 7 - 5 * H.skill;    // כמה היעד שלו זז מתור לתור (מתחיל ±7, גיימר ±2.5)
  function newMind(diff) { const HB = window.HumanBot; return HB ? new HB.Human(HB.Human.SKILLS[diff]) : null; }
  // סגנונות המחשב: מתי לעצור (קופה), ועד כמה הוא מגיב למצב במשחק. wob = הסטייה של התור הזה (null = בלי HumanBot)
  function cpuWantsRoll(style, me, pot, others, wob) {
    const mine = me + pot, best = Math.max(0, ...others);
    if (mine >= GOAL) return false;
    const human = wob != null;
    // זהיר (קל): נבהל מהר ושומר כבר אחרי מעט, אז מתקדם לאט
    if (style === 0) return pot < (human ? STYLE[0].base + wob : 5 + Math.floor(Math.random() * 8)) + (best >= 85 ? 8 : 0);
    if (style === 1) return pot < (human ? STYLE[1].base + wob : 26 + Math.floor(Math.random() * 10));   // פרוע (בינוני)
    // חכם (קשה): בסיס 21, מסתכן יותר כשהוא מפגר, וכשיריב מגיע ל-71 ממשיך לגלגל עד הניצחון.
    // זו כמעט האסטרטגיה הטובה ביותר — במשחק מזל כזה ילד עדיין מנצח לא מעט
    if (best >= 71) return true;
    return pot < (human ? STYLE[2].base + wob : 21) + Math.round((best - me) / 8);
  }
  // ההחלטה של בן אדם: היעד של התור (P.wob) + לפעמים נסחף לעוד זריקה
  function humanWantsRoll(H, style, me, pot, others, wob) {
    const want = cpuWantsRoll(style, me, pot, others, wob);
    if (want || me + pot >= GOAL) return want;
    return H.uniform() < H.lapse;
  }

  // ---------- טקסטים ----------
  const TEXT = {
    he: { title: 'חזירי המזל', help: ['מגלגלים את הקובייה כמה פעמים שרוצים — כל מספר נוסף לקופה של התור', 'יצא אף של חזיר (1)? אופס! הקופה של התור נופלת לבוץ והתור עובר', 'לוחצים "שמור" כדי להכניס את הקופה לניקוד ולהעביר את התור', 'הראשון שמגיע ל-100 מנצח!', 'מקלדת: רווח או ↑ — לגלגל · Enter או ↓ — לשמור'], helpTouch: ['מגלגלים את הקובייה כמה פעמים שרוצים — כל מספר נוסף לקופה של התור', 'יצא אף של חזיר (1)? אופס! הקופה של התור נופלת לבוץ והתור עובר', 'לוחצים "שמור" כדי להכניס את הקופה לניקוד ולהעביר את התור', 'הראשון שמגיע ל-100 מנצח!'], streak: 'רצף ניצחונות', you: 'אתה', roll: 'גלגל', hold: 'שמור', pot: 'קופת התור', yourTurn: 'התור שלך — לגלגל או לשמור?', cpuTurn: 'התור של {name}', oink: 'אוינק! לבוץ!', banked: '+{n} נשמר!', needRoll: 'קודם תגלגל לפחות פעם אחת', holdToWin: 'שמור עכשיו — וניצחת!', easy: 'קל · זהיר', medium: 'בינוני · פרוע', hard: 'קשה · חכם', vs3: 'נגד 3 חזירונים', threeP: '3 שחקנים', fourP: '4 שחקנים', p3: 'שחקן 3', p4: 'שחקן 4', cpuN: 'חזירון {n}', winText: '{name} הגיע ל-100 ב-{n} תורות', cpuWon: '{name} ניצח', tip1: 'טיפ: עצירה סביב 20 בקופה היא בדרך כלל בחירה טובה', tip2: 'טיפ: כשהיריב קרוב ל-100 — צריך להסתכן יותר', tip3: 'טיפ: אל תהיה חמדן כשאתה מוביל בגדול' },
    en: { title: 'Lucky Piggies', help: ['Roll the die as many times as you like — every number goes into this turn\'s pot', 'Rolled a pig snout (1)? Oops! The pot falls in the mud and your turn ends', 'Press "Hold" to bank the pot into your score and pass the turn', 'First to 100 wins!', 'Keyboard: Space or ↑ — roll · Enter or ↓ — hold'], helpTouch: ['Roll the die as many times as you like — every number goes into this turn\'s pot', 'Rolled a pig snout (1)? Oops! The pot falls in the mud and your turn ends', 'Press "Hold" to bank the pot into your score and pass the turn', 'First to 100 wins!'], streak: 'Win streak', you: 'You', roll: 'Roll', hold: 'Hold', pot: 'Turn pot', yourTurn: 'Your turn — roll or hold?', cpuTurn: "{name}'s turn", oink: 'Oink! Into the mud!', banked: '+{n} saved!', needRoll: 'Roll at least once first', holdToWin: 'Hold now and you win!', easy: 'Easy · careful', medium: 'Medium · wild', hard: 'Hard · clever', vs3: 'Vs 3 piggies', threeP: '3 players', fourP: '4 players', p3: 'Player 3', p4: 'Player 4', cpuN: 'Piggy {n}', winText: '{name} reached 100 in {n} turns', cpuWon: '{name} wins', tip1: 'Tip: stopping at about 20 in the pot is usually a good choice', tip2: 'Tip: when a rival is close to 100, you have to take more risks', tip3: "Tip: don't get greedy when you're far ahead" },
    ar: { title: 'خنازير الحظ', help: ['ارمِ النرد كم مرة تشاء — كل رقم يُضاف إلى حصالة الدور', 'ظهر أنف الخنزير (1)؟ أوبس! تسقط الحصالة في الطين وينتهي دورك', 'اضغط "احفظ" لتضيف الحصالة إلى نقاطك وتمرر الدور', 'أول من يصل إلى 100 يفوز!', 'لوحة المفاتيح: المسافة أو ↑ — رمي · Enter أو ↓ — حفظ'], helpTouch: ['ارمِ النرد كم مرة تشاء — كل رقم يُضاف إلى حصالة الدور', 'ظهر أنف الخنزير (1)؟ أوبس! تسقط الحصالة في الطين وينتهي دورك', 'اضغط "احفظ" لتضيف الحصالة إلى نقاطك وتمرر الدور', 'أول من يصل إلى 100 يفوز!'], streak: 'انتصارات متتالية', you: 'أنت', roll: 'ارمِ', hold: 'احفظ', pot: 'حصالة الدور', yourTurn: 'دورك — ترمي أم تحفظ؟', cpuTurn: 'دور {name}', oink: 'أوينك! إلى الطين!', banked: '+{n} حُفظت!', needRoll: 'ارمِ مرة واحدة على الأقل أولاً', holdToWin: 'احفظ الآن وتفوز!', easy: 'سهل · حذر', medium: 'متوسط · متهور', hard: 'صعب · ذكي', vs3: 'ضد 3 خنازير', threeP: '3 لاعبين', fourP: '4 لاعبين', p3: 'اللاعب 3', p4: 'اللاعب 4', cpuN: 'خنزور {n}', winText: 'وصل {name} إلى 100 في {n} أدوار', cpuWon: 'فاز {name}', tip1: 'نصيحة: التوقف عند نحو 20 في الحصالة اختيار جيد عادة', tip2: 'نصيحة: عندما يقترب خصمك من 100 عليك أن تخاطر أكثر', tip3: 'نصيحة: لا تطمع عندما تكون متقدماً كثيراً' },
    es: { title: 'Cerditos con Suerte', help: ['Tira el dado las veces que quieras: cada número va al bote del turno', '¿Salió el hocico (1)? ¡Uy! El bote cae al barro y se acaba tu turno', 'Pulsa "Guardar" para sumar el bote a tus puntos y pasar el turno', '¡El primero en llegar a 100 gana!', 'Teclado: Espacio o ↑ — tirar · Enter o ↓ — guardar'], helpTouch: ['Tira el dado las veces que quieras: cada número va al bote del turno', '¿Salió el hocico (1)? ¡Uy! El bote cae al barro y se acaba tu turno', 'Pulsa "Guardar" para sumar el bote a tus puntos y pasar el turno', '¡El primero en llegar a 100 gana!'], streak: 'Racha', you: 'Tú', roll: 'Tirar', hold: 'Guardar', pot: 'Bote del turno', yourTurn: 'Tu turno: ¿tirar o guardar?', cpuTurn: 'Turno de {name}', oink: '¡Oinc! ¡Al barro!', banked: '¡+{n} guardados!', needRoll: 'Primero tira al menos una vez', holdToWin: '¡Guarda ahora y ganas!', easy: 'Fácil · prudente', medium: 'Medio · loco', hard: 'Difícil · listo', vs3: 'Contra 3 cerditos', threeP: '3 jugadores', fourP: '4 jugadores', p3: 'Jugador 3', p4: 'Jugador 4', cpuN: 'Cerdito {n}', winText: '{name} llegó a 100 en {n} turnos', cpuWon: 'Gana {name}', tip1: 'Consejo: parar con unos 20 en el bote suele ser buena idea', tip2: 'Consejo: si un rival está cerca de 100, hay que arriesgar más', tip3: 'Consejo: no seas codicioso cuando vas muy por delante' },
    fr: { title: 'Les Cochons Chanceux', help: ['Lance le dé autant de fois que tu veux : chaque nombre va dans la cagnotte du tour', 'Un groin (1) ? Oups ! La cagnotte tombe dans la boue et ton tour s\'arrête', 'Appuie sur « Garder » pour ajouter la cagnotte à ton score et passer la main', 'Le premier à 100 gagne !', 'Clavier : Espace ou ↑ — lancer · Entrée ou ↓ — garder'], helpTouch: ['Lance le dé autant de fois que tu veux : chaque nombre va dans la cagnotte du tour', 'Un groin (1) ? Oups ! La cagnotte tombe dans la boue et ton tour s\'arrête', 'Appuie sur « Garder » pour ajouter la cagnotte à ton score et passer la main', 'Le premier à 100 gagne !'], streak: 'Série', you: 'Toi', roll: 'Lancer', hold: 'Garder', pot: 'Cagnotte', yourTurn: 'À toi : lancer ou garder ?', cpuTurn: 'Au tour de {name}', oink: 'Groin ! Dans la boue !', banked: '+{n} gardés !', needRoll: "Lance au moins une fois d'abord", holdToWin: 'Garde maintenant et tu gagnes !', easy: 'Facile · prudent', medium: 'Moyen · fou-fou', hard: 'Difficile · malin', vs3: 'Contre 3 cochons', threeP: '3 joueurs', fourP: '4 joueurs', p3: 'Joueur 3', p4: 'Joueur 4', cpuN: 'Cochonnet {n}', winText: '{name} a atteint 100 en {n} tours', cpuWon: '{name} gagne', tip1: 'Astuce : s\'arrêter vers 20 dans la cagnotte est souvent un bon choix', tip2: 'Astuce : quand un rival approche 100, il faut prendre plus de risques', tip3: 'Astuce : ne sois pas gourmand quand tu mènes largement' },
    pt: { title: 'Porquinhos da Sorte', help: ['Jogue o dado quantas vezes quiser — cada número vai para o pote do turno', 'Saiu o focinho (1)? Ops! O pote cai na lama e sua vez acaba', 'Aperte "Guardar" para somar o pote aos seus pontos e passar a vez', 'Quem chegar a 100 primeiro vence!', 'Teclado: Espaço ou ↑ — jogar · Enter ou ↓ — guardar'], helpTouch: ['Jogue o dado quantas vezes quiser — cada número vai para o pote do turno', 'Saiu o focinho (1)? Ops! O pote cai na lama e sua vez acaba', 'Aperte "Guardar" para somar o pote aos seus pontos e passar a vez', 'Quem chegar a 100 primeiro vence!'], streak: 'Sequência', you: 'Você', roll: 'Jogar', hold: 'Guardar', pot: 'Pote do turno', yourTurn: 'Sua vez — jogar ou guardar?', cpuTurn: 'Vez de {name}', oink: 'Oinc! Na lama!', banked: '+{n} guardados!', needRoll: 'Jogue pelo menos uma vez antes', holdToWin: 'Guarde agora e vença!', easy: 'Fácil · cauteloso', medium: 'Médio · maluco', hard: 'Difícil · esperto', vs3: 'Contra 3 porquinhos', threeP: '3 jogadores', fourP: '4 jogadores', p3: 'Jogador 3', p4: 'Jogador 4', cpuN: 'Porquinho {n}', winText: '{name} chegou a 100 em {n} turnos', cpuWon: '{name} venceu', tip1: 'Dica: parar com uns 20 no pote costuma ser uma boa escolha', tip2: 'Dica: quando um rival está perto de 100, arrisque mais', tip3: 'Dica: não seja guloso quando estiver muito na frente' },
    ru: { title: 'Хрюшки-везунчики', help: ['Бросай кубик сколько хочешь — каждое число идёт в копилку хода', 'Выпал пятачок (1)? Ой! Копилка падает в грязь, и ход переходит', 'Нажми «Сохранить», чтобы добавить копилку к очкам и передать ход', 'Кто первым наберёт 100 — побеждает!', 'Клавиатура: Пробел или ↑ — бросить · Enter или ↓ — сохранить'], helpTouch: ['Бросай кубик сколько хочешь — каждое число идёт в копилку хода', 'Выпал пятачок (1)? Ой! Копилка падает в грязь, и ход переходит', 'Нажми «Сохранить», чтобы добавить копилку к очкам и передать ход', 'Кто первым наберёт 100 — побеждает!'], streak: 'Серия побед', you: 'Ты', roll: 'Бросить', hold: 'Сохранить', pot: 'Копилка хода', yourTurn: 'Твой ход — бросить или сохранить?', cpuTurn: 'Ходит {name}', oink: 'Хрю! В грязь!', banked: '+{n} сохранено!', needRoll: 'Сначала брось хотя бы раз', holdToWin: 'Сохрани — и ты победил!', easy: 'Легко · осторожный', medium: 'Средне · рисковый', hard: 'Сложно · хитрый', vs3: 'Против 3 хрюшек', threeP: '3 игрока', fourP: '4 игрока', p3: 'Игрок 3', p4: 'Игрок 4', cpuN: 'Хрюша {n}', winText: '{name} набрал 100 за {n} ходов', cpuWon: '{name} победил', tip1: 'Совет: останавливаться примерно на 20 в копилке — обычно хорошо', tip2: 'Совет: когда соперник близко к 100, приходится рисковать', tip3: 'Совет: не жадничай, когда сильно впереди' },
    de: { title: 'Glücksschweinchen', help: ['Würfle so oft du willst — jede Zahl kommt in den Topf dieses Zugs', 'Eine Schweinenase (1)? Hoppla! Der Topf fällt in den Schlamm, dein Zug ist vorbei', 'Drück „Sichern“, um den Topf zu deinen Punkten zu legen und weiterzugeben', 'Wer zuerst 100 hat, gewinnt!', 'Tastatur: Leertaste oder ↑ — würfeln · Enter oder ↓ — sichern'], helpTouch: ['Würfle so oft du willst — jede Zahl kommt in den Topf dieses Zugs', 'Eine Schweinenase (1)? Hoppla! Der Topf fällt in den Schlamm, dein Zug ist vorbei', 'Drück „Sichern“, um den Topf zu deinen Punkten zu legen und weiterzugeben', 'Wer zuerst 100 hat, gewinnt!'], streak: 'Siegesserie', you: 'Du', roll: 'Würfeln', hold: 'Sichern', pot: 'Topf', yourTurn: 'Du bist dran — würfeln oder sichern?', cpuTurn: '{name} ist dran', oink: 'Oink! Ab in den Schlamm!', banked: '+{n} gesichert!', needRoll: 'Würfle zuerst mindestens einmal', holdToWin: 'Jetzt sichern und gewinnen!', easy: 'Leicht · vorsichtig', medium: 'Mittel · wild', hard: 'Schwer · schlau', vs3: 'Gegen 3 Schweinchen', threeP: '3 Spieler', fourP: '4 Spieler', p3: 'Spieler 3', p4: 'Spieler 4', cpuN: 'Schweinchen {n}', winText: '{name} hat 100 in {n} Zügen erreicht', cpuWon: '{name} gewinnt', tip1: 'Tipp: Bei etwa 20 im Topf aufzuhören ist meist gut', tip2: 'Tipp: Ist ein Gegner nah an 100, musst du mehr riskieren', tip3: 'Tipp: Sei nicht gierig, wenn du weit vorne liegst' },
  };

  // ---------- מצב ----------
  const MODES = [{ id: 'cpu', label: 'vsCpu' }, { id: 'cpu3', label: 'vs3' }, { id: '2p', label: 'twoP' }, { id: '3p', label: 'threeP' }, { id: '4p', label: 'fourP' }];
  const vsCpu = g => g.mode === 'cpu' || g.mode === 'cpu3';
  function makePlayers(g) {
    const m = g.mode, out = [];
    if (m === 'cpu') { out.push({ name: g.t('you'), cpu: false }); out.push({ name: g.t('cpu'), cpu: true }); }
    else if (m === 'cpu3') { out.push({ name: g.t('you'), cpu: false }); for (let k = 1; k <= 3; k++) out.push({ name: g.t('cpuN', { n: k }), cpu: true }); }
    else { const n = m === '4p' ? 4 : m === '3p' ? 3 : 2; for (let k = 1; k <= n; k++) out.push({ name: g.t('p' + k), cpu: false }); }
    out.forEach((p, k) => Object.assign(p, { skin: SKINS[k], score: 0, shown: 0, turns: 0, mood: 'idle', moodT: 0, H: p.cpu ? newMind(g.diff) : null, wob: 0 }));
    return out;
  }
  const cur = S => S.players[S.cur];
  const busy = S => S.die.rolling || S.wait > 0 || S.fly.length > 0;
  function humanTurn(g) { const S = g.s; return g.state === 'play' && !S.over && !busy(S) && !cur(S).cpu; }

  function hud(g) {
    const S = g.s;
    if (vsCpu(g)) {
      const b = g.getBest();
      g.hud([[g.t('streak'), String(S.streak), '#ffd84d'], [g.t('best'), b == null ? '—' : String(Math.max(b, S.streak))], [g.t('difficulty'), g.t(['easy', 'medium', 'hard'][g.diff])]]);
    } else {
      const tl = S.keep.tally[g.mode] || [];
      g.hud(S.players.map((p, k) => [p.name, String(tl[k] || 0), p.skin.body]));
    }
  }
  function setMood(p, m, sec, S) { p.mood = m; p.moodT = S.t + sec; }

  function roll(g) {
    const S = g.s, P = cur(S);
    if (busy(S) || S.over) return;
    const face = 1 + Math.floor(Math.random() * 6);
    S.die = { rolling: true, t: 0, dur: 0.8, face, show: 1 + Math.floor(Math.random() * 6), x0: PIG.x + 70, y0: PIG.y - 40, x: PIG.x + 70, y: PIG.y - 40, rot: 0, bounce: 0 };
    S.rolls++;
    S.press = 'roll'; S.pressT = S.t;
    g.sfx('whoosh');
    setMood(P, 'throw', 0.4, S);
  }
  function landed(g) {
    const S = g.s, P = cur(S), f = S.die.face;
    S.die.rolling = false;
    S.die.show = f;
    g.noise({ f: 2600, f2: 700, dur: 0.06, vol: 0.12, filter: 'bandpass', q: 1.3 });
    if (f === 1) {
      // אוינק! הקופה לבוץ
      const lost = S.pot;
      S.pot = 0; S.potCoins = 0;
      S.mud = S.t;
      setMood(P, 'mud', 1.4, S);
      g.sfx('splash');
      g.tone({ f: 260, f2: 140, dur: 0.18, type: 'sawtooth', vol: 0.07, delay: 0.05 });
      g.tone({ f: 300, f2: 160, dur: 0.22, type: 'sawtooth', vol: 0.07, delay: 0.25 });
      g.burst(PIG.x, PIG.y + 60, { n: 30, color: ['#7a4a22', '#8f5a2c', '#5e3615', '#a46b36'], speed: 5, life: 46, size: 8, gravity: 0.25, spread: Math.PI, dir: -Math.PI / 2 });
      g.shake(6);
      g.float(PIG.x, PIG.y - 110, g.t('oink'), { color: '#ffd0a0', size: 30 });
      if (lost) g.float(POT.x, POT.y - 90, '-' + lost, { color: '#ff7a7a', size: 30 });
      S.wait = 1.5; S.afterWait = () => nextTurn(g);
      return;
    }
    S.pot += f;
    S.potCoins = S.pot;
    g.sfx('coin', { p: 0.85 + f * 0.06 });
    g.float(DIE.x, DIE.y - 80, '+' + f, { color: '#fff3a0', size: 34 });
    g.burst(DIE.x, DIE.y, { n: 10, color: ['#fff3a0', '#ffffff'], speed: 3, life: 24, size: 4, gravity: 0 });
    setMood(P, 'happy', 0.7, S);
    if (P.score + S.pot >= GOAL && !P.cpu) g.msg(g.t('holdToWin'), 1400, '#fff3a0');
    S.wait = 0.25; S.afterWait = null;
  }
  function hold(g) {
    const S = g.s, P = cur(S);
    if (busy(S) || S.over) return;
    if (!S.pot) { if (!P.cpu) { g.sfx('error'); g.msg(g.t('needRoll'), 1000, '#ffc0a0'); } return; }
    S.press = 'hold'; S.pressT = S.t;
    const n = S.pot;
    P.score += n; S.pot = 0;
    g.sfx('score');
    g.float(POT.x, POT.y - 100, g.t('banked', { n }), { color: '#9dffb0', size: 28 });
    setMood(P, 'happy', 1.2, S);
    // מטבעות עפים מהצנצנת למסלול
    const lane = laneY(S, S.cur), tx = trackX(Math.min(GOAL, P.score));
    for (let k = 0; k < Math.min(12, Math.ceil(n / 3)); k++) S.fly.push({ x0: POT.x + (Math.random() - 0.5) * 30, y0: POT.y - 10, x1: tx, y1: lane, t: -k * 0.05, dur: 0.5 });
    S.potCoins = 0;
    S.wait = 0.3;
    S.afterWait = () => { if (P.score >= GOAL) winRound(g); else { S.wait = 0.35; S.afterWait = () => nextTurn(g); } };
  }
  function nextTurn(g) {
    const S = g.s;
    if (S.over) return;
    cur(S).turns++;
    S.cur = (S.cur + 1) % S.players.length;
    S.pot = 0; S.rolls = 0; S.potCoins = 0; S.mud = -9;
    S.cpuT = S.t + 0.9;
    S.say = null;
    g.sfx('pop', { p: 1.2 });
    S.swap = S.t;
  }
  function finishLater(g, o, sec) { g.s.pendingEnd = { o: Object.assign({ sound: 'none', delay: 350 }, o), at: g.s.t + (sec || 1.6) }; }
  function winRound(g) {
    const S = g.s, P = cur(S);
    P.turns++;
    S.over = true; S.winner = S.cur;
    setMood(P, 'happy', 99, S);
    S.players.forEach((q, k) => { if (k !== S.cur) setMood(q, 'sad', 99, S); });
    const tl = S.keep.tally[g.mode] = S.keep.tally[g.mode] || [];
    tl[S.cur] = (tl[S.cur] || 0) + 1;
    g.flash('#fff3a0', 0.2);
    for (let k = 0; k < 6; k++) g.burst(120 + k * 112, 190, { n: 22, color: ['#ff8fb8', '#ffe066', '#7cff8a', '#5ef0ff', '#ffffff'], speed: 6.5, life: 95, size: 7, gravity: 0.16, spread: Math.PI * 0.8, dir: -Math.PI / 2, shape: 'square', drag: 0.985 });
    const text = g.t('winText', { name: P.name, n: P.turns });
    if (vsCpu(g)) {
      if (!P.cpu) {
        const best = g.getBest();
        S.streak++; g.save('streak' + g.mode + g.diff, S.streak); hud(g);
        g.sfx(best !== null && S.streak > best ? 'record' : 'win');
        finishLater(g, { result: 'win', score: S.streak, scoreLabel: g.t('streak'), text });
      } else {
        S.streak = 0; g.save('streak' + g.mode + g.diff, 0); hud(g);
        g.sfx('lose');
        finishLater(g, { result: 'lose', score: null, title: g.t('cpuWon', { name: P.name }), text: text + ' · ' + g.t('tip' + (1 + Math.floor(Math.random() * 3))) });
      }
    } else { hud(g); g.sfx('win'); finishLater(g, { winner: P.name, score: null, text }); }
  }

  // ---------- מסלול המירוץ ----------
  const trackX = v => 92 + (v / GOAL) * 600;
  function laneY(S, k) { const n = S.players.length, h = 92 / n; return 62 + h * (k + 0.5); }

  // ---------- ציור ----------
  function drawBg(c, w, h, t) {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#8fd3ff'); sky.addColorStop(0.42, '#c8ecff'); sky.addColorStop(0.43, '#8fd06a'); sky.addColorStop(1, '#5fae45');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    // גדר ורפת קטנה ברקע
    c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(560, 258); c.lineTo(640, 205); c.lineTo(720, 258); c.closePath(); c.fill();
    c.fillStyle = '#e74c3c'; c.fillRect(572, 256, 136, 70);
    c.fillStyle = '#fff'; c.fillRect(620, 280, 40, 46); c.fillStyle = '#c0392b'; c.fillRect(624, 284, 32, 42);
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(624, 284); c.lineTo(656, 326); c.moveTo(656, 284); c.lineTo(624, 326); c.stroke();
    c.strokeStyle = '#e8d1a8'; c.lineWidth = 6;
    for (let x = 10; x < w; x += 46) { c.beginPath(); c.moveTo(x, 262); c.lineTo(x, 300); c.stroke(); }
    c.beginPath(); c.moveTo(0, 272); c.lineTo(w, 272); c.moveTo(0, 290); c.lineTo(w, 290); c.stroke();
    // שולחן העץ שעליו מגלגלים
    c.fillStyle = 'rgba(40,80,20,.25)'; c.beginPath(); c.ellipse(DIE.x, DIE.y + 80, 150, 26, 0, 0, TAU); c.fill();
    c.fillStyle = '#b07a45'; GK.U.rr(c, DIE.x - 140, DIE.y + 30, 280, 44, 14); c.fill();
    c.fillStyle = '#c98f55'; GK.U.rr(c, DIE.x - 140, DIE.y + 26, 280, 26, 12); c.fill();
    c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(DIE.x - 128, DIE.y + 30, 256, 4);
  }
  function drawTrack(g, c, S, t) {
    GK.U.rr(c, 40, 56, 720, 104, 18); c.fillStyle = 'rgba(90,55,25,.55)'; c.fill();
    const n = S.players.length, h = 92 / n;
    for (let k = 0; k < n; k++) {
      const y = laneY(S, k);
      c.fillStyle = k % 2 ? 'rgba(140,90,45,.6)' : 'rgba(160,105,55,.6)';
      c.fillRect(60, y - h / 2 + 1, 660, h - 2);
    }
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.setLineDash([4, 6]);
    for (const v of [25, 50, 75]) { c.beginPath(); c.moveTo(trackX(v), 62); c.lineTo(trackX(v), 154); c.stroke(); }
    c.setLineDash([]);
    for (const v of [25, 50, 75]) g.text(c, String(v), trackX(v), 168, { size: 12, weight: 800, color: 'rgba(40,60,20,.7)', dir: 'ltr' });
    // קו סיום משובץ ודגל
    const fx = trackX(GOAL);
    for (let r = 0; r < 9; r++) for (let q = 0; q < 2; q++) { c.fillStyle = (r + q) % 2 ? '#fff' : '#222'; c.fillRect(fx - 4 + q * 5, 62 + r * 10.2, 5, 10.2); }
    c.strokeStyle = '#5a3a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(fx + 30, 154); c.lineTo(fx + 30, 60); c.stroke();
    c.fillStyle = '#ff4d6d'; c.beginPath(); c.moveTo(fx + 30, 60); c.quadraticCurveTo(fx + 46 + Math.sin(t * 6) * 3, 66, fx + 58, 72); c.lineTo(fx + 30, 84); c.closePath(); c.fill();
    g.text(c, '100', fx + 44, 96, { size: 13, weight: 900, color: '#fff', dir: 'ltr' });
    for (let k = 0; k < n; k++) {
      const p = S.players[k], y = laneY(S, k), x = trackX(Math.min(GOAL, p.shown));
      const active = k === S.cur && !S.over;
      const hop = active ? Math.abs(Math.sin(t * 6)) * 3 : 0;
      drawPigHead(c, x, y - hop, Math.min(15, h * 0.42), p.skin, p.mood === 'mud' && p.moodT > S.t ? 'mud' : (S.over && S.winner === k ? 'happy' : 'idle'));
      g.text(c, String(p.score), x + h * 0.42 + 14, y + 1, { size: 13, weight: 900, color: '#fff', dir: 'ltr', stroke: 'rgba(0,0,0,.4)', strokeW: 3 });
    }
  }
  function drawPigHead(c, x, y, R, sk, mood) {
    c.fillStyle = sk.dark;
    c.beginPath(); c.moveTo(x - R * 0.9, y - R * 0.4); c.lineTo(x - R * 0.6, y - R * 1.15); c.lineTo(x - R * 0.2, y - R * 0.7); c.fill();
    c.beginPath(); c.moveTo(x + R * 0.9, y - R * 0.4); c.lineTo(x + R * 0.6, y - R * 1.15); c.lineTo(x + R * 0.2, y - R * 0.7); c.fill();
    c.fillStyle = sk.body; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
    c.fillStyle = sk.snout; c.beginPath(); c.ellipse(x, y + R * 0.25, R * 0.42, R * 0.3, 0, 0, TAU); c.fill();
    c.fillStyle = sk.dark; c.beginPath(); c.arc(x - R * 0.14, y + R * 0.25, R * 0.08, 0, TAU); c.arc(x + R * 0.14, y + R * 0.25, R * 0.08, 0, TAU); c.fill();
    c.fillStyle = '#2a1a22';
    if (mood === 'happy') { c.strokeStyle = '#2a1a22'; c.lineWidth = Math.max(1, R * 0.1); for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * R * 0.38, y - R * 0.2, R * 0.13, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } }
    else for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * R * 0.38, y - R * 0.22, R * 0.11, 0, TAU); c.fill(); }
    if (mood === 'mud') { c.fillStyle = 'rgba(110,65,25,.8)'; c.beginPath(); c.arc(x + R * 0.4, y - R * 0.5, R * 0.3, 0, TAU); c.arc(x - R * 0.5, y + R * 0.4, R * 0.22, 0, TAU); c.fill(); }
  }
  // חזיר גדול: גוף, רגליים, זנב מסולסל, אביזר לכל צבע
  function drawPig(c, x, y, s, sk, idx, mood, t, flip) {
    c.save(); c.translate(x, y); c.scale(flip ? -s : s, s);
    const happy = mood === 'happy', mud = mood === 'mud', sad = mood === 'sad', think = mood === 'think', thr = mood === 'throw';
    const jump = happy ? -Math.abs(Math.sin(t * 10)) * 10 : 0;
    c.translate(0, jump);
    // צל
    c.fillStyle = 'rgba(30,60,10,.3)'; c.beginPath(); c.ellipse(0, 74 - jump, 70, 12, 0, 0, TAU); c.fill();
    // זנב
    c.strokeStyle = sk.dark; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); for (let k = 0; k <= 20; k++) { const a = k / 20 * TAU * 1.6, r = 4 + k * 0.4; const px = -66 - Math.cos(a) * r, py = 10 - Math.sin(a + t * 3) * r; if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
    // רגליים
    c.fillStyle = sk.dark;
    for (const lx of [-42, -18, 22, 44]) { GK.U.rr(c, lx - 8, 40, 16, 32, 6); c.fill(); }
    c.fillStyle = '#6b4a3a'; for (const lx of [-42, -18, 22, 44]) { GK.U.rr(c, lx - 8, 64, 16, 8, 3); c.fill(); }
    // גוף
    const gb = c.createRadialGradient(-14, -8, 6, 0, 10, 76);
    gb.addColorStop(0, GK.U.shade(sk.body, 0.3)); gb.addColorStop(0.45, sk.body); gb.addColorStop(1, sk.dark);
    c.fillStyle = gb; c.beginPath(); c.ellipse(0, 12, 66, 44, 0, 0, TAU); c.fill();
    // יד שזורקת
    c.fillStyle = sk.dark;
    c.save(); c.translate(28, 20); c.rotate(thr ? -2.4 : 0.25); GK.U.rr(c, -7, -4, 14, 36, 7); c.fill(); c.restore();
    // ראש
    c.save(); c.translate(38, -28);
    c.fillStyle = sk.dark;
    c.beginPath(); c.moveTo(-26, -18); c.lineTo(-22, -46); c.lineTo(-4, -28); c.fill();
    c.beginPath(); c.moveTo(26, -18); c.lineTo(28, -46); c.lineTo(6, -28); c.fill();
    const gh = c.createRadialGradient(-8, -12, 4, 0, 0, 40);
    gh.addColorStop(0, GK.U.shade(sk.body, 0.3)); gh.addColorStop(0.5, sk.body); gh.addColorStop(1, sk.dark);
    c.fillStyle = gh; c.beginPath(); c.arc(0, 0, 36, 0, TAU); c.fill();
    c.fillStyle = sk.snout; c.beginPath(); c.ellipse(4, 10, 16, 12, 0, 0, TAU); c.fill();
    c.fillStyle = sk.dark; c.beginPath(); c.ellipse(-1, 10, 3, 4.5, 0, 0, TAU); c.ellipse(9, 10, 3, 4.5, 0, 0, TAU); c.fill();
    // עיניים
    c.strokeStyle = '#2a1a22'; c.fillStyle = '#2a1a22'; c.lineWidth = 3; c.lineCap = 'round';
    for (const ex of [-14, 16]) {
      if (happy) { c.beginPath(); c.arc(ex, -10, 6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      else if (mud) { c.beginPath(); for (let k = 0; k < 14; k++) { const a = k * 0.8 + t * 8, r = k * 0.45; if (k) c.lineTo(ex + Math.cos(a) * r, -10 + Math.sin(a) * r); else c.moveTo(ex, -10); } c.stroke(); }
      else if (sad) { c.beginPath(); c.moveTo(ex - 6, -12); c.lineTo(ex + 6, -8); c.stroke(); }
      else { c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, -10, 7, 0, TAU); c.fill(); c.fillStyle = '#2a1a22'; c.beginPath(); c.arc(ex + (think ? 2 : 1), -10 - (think ? 3 : 0), 3.6, 0, TAU); c.fill(); }
    }
    // פה
    c.strokeStyle = '#7a2c45'; c.lineWidth = 2.5;
    if (happy) { c.fillStyle = '#7a2c45'; c.beginPath(); c.arc(4, 24, 7, 0, Math.PI); c.fill(); }
    else if (mud || sad) { c.beginPath(); c.arc(4, 30, 6, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    else { c.beginPath(); c.arc(4, 22, 5, Math.PI * 0.2, Math.PI * 0.8); c.stroke(); }
    c.fillStyle = 'rgba(255,110,140,.4)'; c.beginPath(); c.arc(-24, 8, 6, 0, TAU); c.arc(28, 8, 6, 0, TAU); c.fill();
    // אביזר
    c.fillStyle = sk.acc;
    if (idx === 0) { c.beginPath(); c.ellipse(0, -30, 30, 10, 0, Math.PI, TAU); c.fill(); c.beginPath(); c.arc(0, -32, 20, Math.PI, TAU); c.fill(); c.beginPath(); c.ellipse(20, -30, 20, 5, 0.1, 0, TAU); c.fill(); }
    else if (idx === 1) { c.beginPath(); c.moveTo(-30, -18); c.quadraticCurveTo(0, -40, 32, -18); c.lineTo(30, -12); c.quadraticCurveTo(0, -30, -30, -12); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-30, -16); c.lineTo(-44, -6); c.lineTo(-40, -20); c.fill(); }
    else if (idx === 2) { c.beginPath(); c.moveTo(0, -34); c.lineTo(-16, -44); c.lineTo(-16, -24); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, -34); c.lineTo(16, -44); c.lineTo(16, -24); c.closePath(); c.fill(); c.beginPath(); c.arc(0, -34, 5, 0, TAU); c.fill(); }
    else if (!mud && !happy) { c.fillStyle = '#26315a'; GK.U.rr(c, -24, -18, 20, 12, 5); c.fill(); GK.U.rr(c, 6, -18, 20, 12, 5); c.fill(); c.fillRect(-6, -15, 14, 3); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-20, -16, 5, 3); c.fillRect(10, -16, 5, 3); }
    c.restore();
    if (mud) { c.fillStyle = 'rgba(110,65,25,.85)'; for (const [mx, my, mr] of [[-30, 0, 12], [10, 30, 9], [30, -4, 7], [-10, 40, 10], [60, -40, 8]]) { c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill(); } }
    c.restore();
  }
  // הקובייה: פאה קדמית עם נקודות, ושתי פאות כהות שנותנות עומק. ב-1 יש אף של חזיר
  const PIPS = { 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  function drawDie(c, x, y, s, face, rot, sq) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(1 + (sq || 0), 1 - (sq || 0));
    const h = s / 2, d = s * 0.16;
    // עומק
    c.fillStyle = '#c9c2d8'; c.beginPath(); c.moveTo(-h, -h); c.lineTo(-h + d, -h - d); c.lineTo(h + d, -h - d); c.lineTo(h + d, h - d); c.lineTo(h, h); c.lineTo(h, -h); c.closePath(); c.fill();
    c.fillStyle = '#a59dbb'; c.beginPath(); c.moveTo(h, -h); c.lineTo(h + d, -h - d); c.lineTo(h + d, h - d); c.lineTo(h, h); c.closePath(); c.fill();
    GK.U.rr(c, -h, -h, s, s, s * 0.18);
    const gf = c.createLinearGradient(-h, -h, h, h);
    gf.addColorStop(0, '#ffffff'); gf.addColorStop(1, '#e9e4f5');
    c.fillStyle = gf; c.fill();
    c.strokeStyle = '#8f86a8'; c.lineWidth = 2; c.stroke();
    if (face === 1) {
      c.fillStyle = '#ff8fb8'; c.beginPath(); c.ellipse(0, 0, s * 0.26, s * 0.2, 0, 0, TAU); c.fill();
      c.strokeStyle = '#e5578c'; c.lineWidth = 3; c.stroke();
      c.fillStyle = '#b5305f'; c.beginPath(); c.ellipse(-s * 0.09, 0, s * 0.045, s * 0.08, 0, 0, TAU); c.ellipse(s * 0.09, 0, s * 0.045, s * 0.08, 0, 0, TAU); c.fill();
    } else {
      c.fillStyle = '#3a2a5a';
      for (const [px, py] of PIPS[face]) { c.beginPath(); c.arc(px * s * 0.26, py * s * 0.26, s * 0.085, 0, TAU); c.fill(); }
    }
    c.restore();
  }
  function drawPot(g, c, S, t) {
    // צנצנת זכוכית עם מטבעות
    const x = POT.x, y = POT.y;
    c.fillStyle = 'rgba(30,60,10,.25)'; c.beginPath(); c.ellipse(x, y + 66, 56, 10, 0, 0, TAU); c.fill();
    const coins = Math.min(30, Math.ceil(S.potCoins / 2));
    for (let k = 0; k < coins; k++) {
      const cx2 = x - 30 + (k % 5) * 15 + ((k / 5 | 0) % 2) * 7, cy2 = y + 52 - Math.floor(k / 5) * 9;
      c.fillStyle = '#d99a00'; c.beginPath(); c.ellipse(cx2, cy2 + 2, 9, 4, 0, 0, TAU); c.fill();
      c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(cx2, cy2, 9, 4, 0, 0, TAU); c.fill();
    }
    c.fillStyle = 'rgba(220,245,255,.28)'; GK.U.rr(c, x - 48, y - 30, 96, 96, 22); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; GK.U.rr(c, x - 48, y - 30, 96, 96, 22); c.stroke();
    c.fillStyle = '#c98f55'; GK.U.rr(c, x - 40, y - 42, 80, 14, 6); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - 38, y - 18, 6, 60);
    g.text(c, g.t('pot'), x, y + 90, { size: 16, weight: 800, color: '#1f4a12', maxW: 150 });
    g.text(c, String(S.pot), x, y + 14, { size: 40, weight: 900, color: '#fff', stroke: 'rgba(80,50,0,.7)', strokeW: 6, dir: 'ltr' });
  }
  function drawButton(g, c, b, label, on, enabled, pressed, col) {
    const k = pressed ? 4 : 0;
    c.save(); c.globalAlpha = enabled ? 1 : 0.45;
    GK.U.rr(c, b.x, b.y + 6, b.w, b.h, 22); c.fillStyle = col[2]; c.fill();
    GK.U.rr(c, b.x, b.y + k, b.w, b.h, 22);
    const gr = c.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
    c.fillStyle = gr; c.fill();
    if (on && enabled) { c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.3)'; GK.U.rr(c, b.x + 10, b.y + k + 6, b.w - 20, 14, 7); c.fill();
    g.text(c, label, b.x + b.w / 2, b.y + b.h / 2 + k + 2, { size: 30, weight: 900, color: '#fff', stroke: col[2], strokeW: 5, maxW: b.w - 20 });
    c.restore();
  }
  const inBtn = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h + 6;

  // ---------- הרשמה ----------
  GK.register('dice-pig', {
    w: 800, h: 600,
    bg: '#6fbf52', accent: '#ff8fb8',
    modes: MODES,
    diffs: true, diffDefault: 2, diffModes: ['cpu', 'cpu3'],
    text: TEXT,

    setup(g) { g.s = { keep: { tally: {}, round: 0 } }; },

    init(g) {
      const keep = (g.s && g.s.keep) || { tally: {}, round: 0 };
      const S = g.s = {
        keep, players: makePlayers(g), cur: 0, pot: 0, potCoins: 0, rolls: 0, t: 0, wait: 0, afterWait: null, fly: [], over: false, winner: -1,
        die: { rolling: false, show: 5, face: 5, x: DIE.x, y: DIE.y, rot: 0.1 }, mud: -9, cpuT: 1, say: null, press: null, pressT: -9, swap: -9, hover: null,
        streak: vsCpu(g) ? (+g.load('streak' + g.mode + g.diff, 0) || 0) : 0, botT: 0, pendingEnd: null, demoT: 1,
      };
      if (g.demo) {
        S.players[0].score = S.players[0].shown = 46; S.players[1].score = S.players[1].shown = 61;
        S.pot = 14; S.potCoins = 14;
        return;
      }
      if (!vsCpu(g)) { keep.round++; S.cur = (keep.round - 1) % S.players.length; }
      S.cpuT = S.t + 0.9;
      S.swap = 0;
      hud(g);
    },

    step(g) {
      const S = g.s;
      S.t += 1 / 60;
      stepWorld(g);
      if (S.pendingEnd && S.t >= S.pendingEnd.at) { const o = S.pendingEnd.o; S.pendingEnd = null; g.end(o); return; }
      // חזירון-מחשב: מחליט, אומר את זה בבועה, ואז עושה
      const P = cur(S);
      if (P.cpu && !S.over && !busy(S) && S.t >= S.cpuT) {
        const others = S.players.filter(q => q !== P).map(q => q.score);
        const style = g.diff, H = P.H;
        if (H && S.rolls === 0 && !S.say) P.wob = H.gauss() * wobbleOf(H);   // היעד של התור הזה
        const wantRoll = S.rolls === 0 || (H ? humanWantsRoll(H, style, P.score, S.pot, others, P.wob) : cpuWantsRoll(style, P.score, S.pot, others));
        if (!S.say) { S.say = { roll: wantRoll, t: S.t }; S.cpuT = S.t + 0.45; setMood(P, 'think', 0.45, S); }
        else { const r = S.say.roll; S.say = null; S.cpuT = S.t + (H ? H.ponder(2, THINK) : 0.55 + Math.random() * 0.35); if (r) roll(g); else hold(g); }
      }
    },

    idle(g) {
      const S = g.s;
      if (!S || !S.players) return;
      S.t += 1 / 60;
      stepWorld(g);
      if (g.demo && S.t > S.demoT && !busy(S)) {
        S.demoT = S.t + 1.6;
        const face = 2 + Math.floor(Math.random() * 5);
        S.die = { rolling: true, t: 0, dur: 0.8, face, show: 3, x0: PIG.x + 70, y0: PIG.y - 40, x: PIG.x + 70, y: PIG.y - 40, rot: 0, demo: true };
      }
    },

    bot(g) {
      const S = g.s;
      if (!humanTurn(g)) { S.botT = 0; return; }
      if (++S.botT < 16) return;
      S.botT = 0;
      if (S.pot >= 14 + Math.random() * 12 || cur(S).score + S.pot >= GOAL) hold(g); else roll(g);
    },

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (!S || !S.players || e.repeat || !humanTurn(g)) return;
      if (c === 'Space' || c === 'ArrowUp' || c === 'KeyR' || c === 'KeyW') roll(g);
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'ArrowDown' || c === 'KeyH' || c === 'KeyS') hold(g);
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || !S.players) return;
      const over = inBtn(BTN.roll, p.x, p.y) ? 'roll' : inBtn(BTN.hold, p.x, p.y) ? 'hold' : Math.hypot(p.x - DIE.x, p.y - DIE.y) < 70 ? 'die' : null;
      if (type === 'move') { S.hover = over; g.canvas.style.cursor = over && humanTurn(g) ? 'pointer' : 'default'; }
      else if (type === 'down' && humanTurn(g)) { if (over === 'roll' || over === 'die') roll(g); else if (over === 'hold') hold(g); }
    },

    draw(g, ctx, alpha) {
      const S = g.s;
      if (!S || !S.players) return;
      const t = S.t + alpha / 60, P = cur(S);
      drawBg(ctx, g.W, g.H, t);
      drawTrack(g, ctx, S, t);
      // שלולית בוץ
      if (S.t - S.mud < 2.2) {
        const e = Math.min(1, (S.t - S.mud) / 0.25), f = 1 - Math.max(0, (S.t - S.mud - 1.6) / 0.6);
        ctx.fillStyle = 'rgba(110,65,25,' + (0.85 * f).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(PIG.x, PIG.y + 74, 110 * e, 22 * e, 0, 0, TAU); ctx.fill();
      }
      // החזירון שתורו (גדול), ומי שבא אחריו מציץ
      const mood = P.moodT > S.t ? P.mood : (S.over ? (S.winner === S.cur ? 'happy' : 'sad') : P.cpu && !busy(S) ? 'think' : 'idle');
      const enter = Math.min(1, (S.t - S.swap) / 0.35);
      drawPig(ctx, PIG.x - (1 - g.ease.out(enter)) * 260, PIG.y + (mood === 'mud' ? 18 : 0), 1, P.skin, S.cur, mood, t, false);
      g.text(ctx, P.name, PIG.x, PIG.y - 118, { size: 24, weight: 900, color: '#fff', stroke: P.skin.name, strokeW: 6, maxW: 220 });
      // בועת דיבור של המחשב
      if (S.say) {
        const bx = PIG.x + 110, by = PIG.y - 150;
        ctx.fillStyle = '#fff'; GK.U.rr(ctx, bx - 60, by - 24, 120, 48, 18); ctx.fill();
        ctx.beginPath(); ctx.moveTo(bx - 30, by + 20); ctx.lineTo(bx - 52, by + 44); ctx.lineTo(bx - 10, by + 22); ctx.fill();
        g.text(ctx, g.t(S.say.roll ? 'roll' : 'hold') + '!', bx, by + 1, { size: 24, weight: 900, color: S.say.roll ? '#2f9e44' : '#e08a00', maxW: 110 });
      }
      // הקובייה
      const d = S.die;
      if (d.rolling) {
        ctx.fillStyle = 'rgba(30,60,10,.25)'; ctx.beginPath(); ctx.ellipse(d.x, DIE.y + 52, DIE.s * 0.5, 9, 0, 0, TAU); ctx.fill();
        drawDie(ctx, d.x, d.y, DIE.s * (0.85 + 0.15 * Math.min(1, d.t / d.dur)), d.show, d.rot, d.sq);
      } else {
        ctx.fillStyle = 'rgba(30,60,10,.25)'; ctx.beginPath(); ctx.ellipse(DIE.x, DIE.y + 52, DIE.s * 0.5, 9, 0, 0, TAU); ctx.fill();
        const pop = S.t - (d.landT || -9) < 0.3 ? Math.sin((S.t - d.landT) / 0.3 * Math.PI) * 0.12 : 0;
        drawDie(ctx, DIE.x, DIE.y, DIE.s * (1 + pop), d.show, d.rot || 0, 0);
      }
      drawPot(g, ctx, S, t);
      // מטבעות שעפים למסלול
      for (const f of S.fly) {
        if (f.t < 0) continue;
        const k = Math.min(1, f.t / f.dur), e = g.ease.inOut(k);
        const x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - Math.sin(k * Math.PI) * 80;
        ctx.fillStyle = '#d99a00'; ctx.beginPath(); ctx.arc(x, y + 1.5, 8, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.fill();
      }
      // כפתורים
      const human = humanTurn(g) || (g.demo && !S.over);
      const pr = S.t - S.pressT < 0.15 ? S.press : null;
      drawButton(g, ctx, BTN.roll, g.t('roll'), S.hover === 'roll' || S.hover === 'die', human, pr === 'roll', ['#5fd068', '#2f9e44', '#1f6e2e']);
      drawButton(g, ctx, BTN.hold, g.t('hold'), S.hover === 'hold', human && S.pot > 0, pr === 'hold', ['#ffcf3d', '#f0a000', '#a86a00']);
      if (!g.demo) drawPill(g, ctx, S, t);
    },

    destroy(g) { try { g.canvas.style.cursor = ''; } catch (e) {} },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / 800, h / 600); drawBg(ctx, 800, 600, 0); ctx.restore();
      ctx.save();
      ctx.fillStyle = 'rgba(110,65,25,.8)'; ctx.beginPath(); ctx.ellipse(250, 470, 150, 30, 0, 0, TAU); ctx.fill();
      drawPig(ctx, 250, 380, 1.5, SKINS[0], 0, 'happy', 0.1, false);
      drawPig(ctx, 760, 400, 1.2, SKINS[1], 1, 'mud', 0.4, true);
      drawDie(ctx, 520, 200, 110, 6, -0.3, 0);
      drawDie(ctx, 640, 150, 80, 1, 0.4, 0);
      for (let q = 0; q < 14; q++) { const x = 430 + (q % 5) * 22, y = 330 - Math.floor(q / 5) * 10 - (q % 2) * 4; ctx.fillStyle = '#d99a00'; ctx.beginPath(); ctx.ellipse(x, y + 3, 14, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(x, y, 14, 6, 0, 0, TAU); ctx.fill(); }
      ctx.restore();
    },
  });

  function drawPill(g, c, S, t) {
    const P = cur(S);
    let txt;
    if (S.over) txt = g.t('wins', { name: S.players[S.winner].name });
    else if (P.cpu) txt = g.t('cpuTurn', { name: P.name });
    else txt = vsCpu(g) ? g.t('yourTurn') : g.t('turnOf', { name: P.name });
    c.save(); c.font = '900 22px Heebo, Arial, sans-serif';
    const tw = Math.min(c.measureText(txt).width, 440);
    c.restore();
    const w = tw + 50, x0 = 400 - w / 2, y0 = 8, h = 40;
    GK.U.rr(c, x0, y0, w, h, h / 2); c.fillStyle = 'rgba(40,30,20,.6)'; c.fill();
    c.lineWidth = 2.5; c.strokeStyle = (S.over ? S.players[S.winner] : P).skin.name; c.stroke();
    g.text(c, txt, 400, y0 + h / 2 + 1, { size: 22, weight: 900, color: '#fff', maxW: tw });
  }

  function stepWorld(g) {
    const S = g.s, d = S.die;
    if (d.rolling) {
      d.t += 1 / 60;
      const k = Math.min(1, d.t / d.dur);
      d.x = d.x0 + (DIE.x - d.x0) * g.ease.out(k);
      const hop = Math.abs(Math.sin(k * Math.PI * 2.5)) * (1 - k) * 130;
      d.y = DIE.y - hop + (d.y0 - DIE.y) * (1 - k) * (1 - k);
      d.rot = (1 - k) * (1 - k) * 14 + 0.06;
      d.sq = hop < 6 && k > 0.1 && k < 0.95 ? 0.12 : 0;
      if (k < 0.82 && Math.floor(d.t * 60) % 4 === 0) { d.show = 1 + Math.floor(Math.random() * 6); if (!g.demo && Math.floor(d.t * 60) % 8 === 0) g.tone({ f: 1400 + Math.random() * 400, dur: 0.02, vol: 0.03 }); }
      if (k >= 0.82) d.show = d.face;
      if (k >= 1) { d.rot = (Math.random() - 0.5) * 0.15; d.landT = S.t; if (d.demo) { d.rolling = false; d.show = d.face; S.pot += d.face; S.potCoins = S.pot; if (S.pot > 40) S.pot = S.potCoins = 0; } else landed(g); }
    }
    for (let k = S.fly.length - 1; k >= 0; k--) {
      const f = S.fly[k];
      f.t += 1 / 60;
      if (f.t >= f.dur) { S.fly.splice(k, 1); if (!g.demo) g.tone({ f: 1300 + Math.random() * 300, dur: 0.05, vol: 0.04, type: 'square' }); }
    }
    for (const p of S.players) { if (p.shown < p.score) p.shown = Math.min(p.score, p.shown + Math.max(0.3, (p.score - p.shown) * 0.06)); }
    if (S.wait > 0 && !S.fly.length) { S.wait -= 1 / 60; if (S.wait <= 0) { S.wait = 0; const fn = S.afterWait; S.afterWait = null; if (fn) fn(); } }
  }
})();
