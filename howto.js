// ============================================================
//  URotation — "איך משחקים?" בצד של כל משחק
//  משחקי g2d: ההסבר נלקח מהטקסט של המשחק עצמו (help / helpTouch ב-text), בשפה של האתר.
//  שאר המשחקים: הסבר שנכתב לפי הקוד של כל משחק (MANUAL), בעברית ובאנגלית.
//  hub.js קורא ל-window.flrotHowto(id) כשמשחק נפתח וכשהשפה משתנה.
// ============================================================
(function () {
  const MANUAL = {
 "house-design": {
  "he": {
   "goal": "עצב חדרים ובתים לפי מה שהלקוחות מבקשים, שמור על התקציב וקבל דירוג כוכבים.",
   "keys": [
    "משחקים עם עכבר במחשב"
   ],
   "touch": [],
   "two": []
  },
  "en": {
   "goal": "Design rooms and homes the way your clients ask, stay on budget and earn star ratings.",
   "keys": [
    "Played with a mouse on a computer"
   ],
   "touch": [],
   "two": []
  }
 },
 "zombies": {
  "he": {
   "goal": "שרוד 3 גלי זומבים ובוס בכל מפה. נצח את הבוס של מפה 20 ותנצח במשחק.",
   "keys": [
    "WASD: תזוזה",
    "עכבר: כיוון",
    "קליק שמאלי (או להחזיק): ירי",
    "R: טעינה (כשהמחסנית ריקה זה קורה לבד)",
    "1 עד 9 ו-0: בחירת נשק שאספת",
    "גלגלת העכבר: מעבר בין הנשקים",
    "Esc: עצירה והמשך",
    "F: מסך מלא",
    "אחרי כל גל בוחרים שדרוג, ואחרי בוס בוחרים נשק חדש"
   ],
   "touch": [
    "ג'ויסטיק: תזוזה",
    "כפתור תקיפה (להחזיק): ירי, מכוון לבד לזומבי הכי קרוב",
    "פס הנשקים למעלה: נגיעה בוחרת נשק",
    "בגלגל השיניים אפשר לעבור בין שליטת מחשב לשליטת טלפון"
   ],
   "two": []
  },
  "en": {
   "goal": "Survive 3 zombie waves and a boss on each map. Beat the boss of map 20 to win the game.",
   "keys": [
    "WASD: move",
    "Mouse: aim",
    "Left click (or hold): shoot",
    "R: reload (it also happens by itself when you run out)",
    "1 to 9 and 0: pick a weapon you collected",
    "Mouse wheel: cycle through your weapons",
    "Esc: pause and resume",
    "F: fullscreen",
    "After each wave you pick an upgrade, after a boss a new weapon"
   ],
   "touch": [
    "Joystick: move",
    "Attack button (hold): shoot, aims at the nearest zombie for you",
    "Weapon bar at the top: tap to pick a weapon",
    "The gear lets you switch between computer and phone controls"
   ],
   "two": []
  }
 },
 "dino": {
  "he": {
   "goal": "רוץ כמה שיותר רחוק בלי להיתקע בקקטוס או בציפור. אסוף מטבעות וקנה דמויות בחנות.",
   "keys": [
    "רווח, חץ למעלה או W: קפיצה (להחזיק = קפיצה גבוהה יותר)",
    "חץ למטה או S: התכופפות",
    "קליק על המשחק: קפיצה",
    "M: צליל פועל או כבוי",
    "Esc: סגירת החנות"
   ],
   "touch": [
    "כפתור קפיצה, או נגיעה במשחק: קפיצה",
    "כפתור התכופפות (להחזיק): התכופפות"
   ],
   "two": []
  },
  "en": {
   "goal": "Run as far as you can without hitting a cactus or a bird. Collect coins and spend them on characters in the shop.",
   "keys": [
    "Space, Up arrow or W: jump (hold = jump higher)",
    "Down arrow or S: duck",
    "Click the game: jump",
    "M: sound on or off",
    "Esc: close the shop"
   ],
   "touch": [
    "Jump button, or tap the game: jump",
    "Duck button (hold): duck"
   ],
   "two": []
  }
 },
 "catch": {
  "he": {
   "goal": "תפוס כוכבים עם הסל ותתחמק ממטאורים. עבור את כל 30 השלבים כדי לנצח.",
   "keys": [
    "חצים ימינה ושמאלה: הזזת הסל",
    "הזזת העכבר: הסל זז אחריו",
    "כוכב רגיל 1 נקודה, זהב 3, צבעוני 5",
    "כוכב שנפל בלי שתפסת מוריד נקודה",
    "מטאור מוריד לב. אחרי 3 לבבות המשחק נגמר",
    "כל שלב צריך 10 נקודות יותר מהקודם"
   ],
   "touch": [
    "גרור את האצבע ימינה ושמאלה כדי להזיז את הסל"
   ],
   "two": []
  },
  "en": {
   "goal": "Catch stars with the basket and dodge meteors. Clear all 30 levels to win.",
   "keys": [
    "Left and Right arrows: move the basket",
    "Move the mouse: the basket follows it",
    "Regular star 1 point, gold 3, colorful 5",
    "A star you miss costs one point",
    "A meteor costs a heart. Lose all 3 and the game ends",
    "Each level needs 10 more points than the last one"
   ],
   "touch": [
    "Slide your finger left and right to move the basket"
   ],
   "two": []
  }
 },
 "memory": {
  "he": {
   "goal": "מצא את כל הזוגות לפני שהזמן נגמר. סיים את כל 7 השלבים כדי לנצח.",
   "keys": [
    "קליק על קלף: הופך אותו. הופכים 2 קלפים בכל תור",
    "בתחילת כל שלב רואים את כל הקלפים לרגע, אז תזכור טוב",
    "בכל שלב יש יותר קלפים ויותר זמן"
   ],
   "touch": [
    "נגיעה בקלף: הופכת אותו"
   ],
   "two": []
  },
  "en": {
   "goal": "Find all the pairs before time runs out. Finish all 7 levels to win.",
   "keys": [
    "Click a card to flip it. You flip 2 cards each turn",
    "At the start of each level you see all the cards for a moment, so remember them",
    "Each level has more cards and more time"
   ],
   "touch": [
    "Tap a card to flip it"
   ],
   "two": []
  }
 },
 "button": {
  "he": {
   "goal": "משחק כפתור כאוטי ומצחיק.",
   "keys": [],
   "touch": [],
   "two": []
  },
  "en": {
   "goal": "A chaotic, funny button game.",
   "keys": [],
   "touch": [],
   "two": []
  }
 },
 "chess": {
  "he": {
   "goal": "עשה מט למלך של היריב. שחק נגד המחשב ב-4 רמות או מול חבר.",
   "keys": [
    "קליק על כלי שלך, ואז קליק על אחת המשבצות המסומנות",
    "כפתור בטל: מחזיר מהלך אחורה",
    "חייל שמגיע לסוף הלוח: בוחרים לאיזה כלי להכתיר אותו",
    "נגד המחשב אתה משחק בלבן",
    "יש גם מצב לימוד שמלמד איך כל כלי זז"
   ],
   "touch": [
    "נגיעה בכלי שלך, ואז נגיעה במשבצת מסומנת"
   ],
   "two": [
    "שני שחקנים על מכשיר אחד: משחקים בתורות",
    "הלוח מסתובב בכל תור, כך שכל שחקן רואה את הכלים שלו למטה",
    "אפשר גם לשחק מרחוק: אחד יוצר חדר והשני מקליד את הקוד"
   ]
  },
  "en": {
   "goal": "Checkmate the other king. Play the computer at 4 levels or play a friend.",
   "keys": [
    "Click one of your pieces, then click one of the marked squares",
    "Undo button: takes a move back",
    "A pawn that reaches the far end: pick which piece it becomes",
    "Against the computer you play White",
    "There is also a lesson mode that teaches how each piece moves"
   ],
   "touch": [
    "Tap one of your pieces, then tap a marked square"
   ],
   "two": [
    "Two players on one device: take turns",
    "The board turns around each turn, so each player sees their pieces at the bottom",
    "You can also play remotely: one player creates a room, the other types the code"
   ]
  }
 },
 "tetris": {
  "he": {
   "goal": "מלא שורות שלמות כדי שייעלמו ויתנו נקודות. אם החלקים מגיעים למעלה, הפסדת.",
   "keys": [
    "חצים ימינה ושמאלה: הזזה",
    "חץ למעלה: סיבוב",
    "חץ למטה: ירידה מהירה",
    "רווח: הפלה עד למטה",
    "P: עצירה והמשך",
    "כל 10 שורות עולים רמה והחלקים נופלים מהר יותר"
   ],
   "touch": [
    "◀ ו-▶: הזזה (להחזיק = הזזה חוזרת)",
    "🔄: סיבוב",
    "▼: ירידה מהירה (אפשר להחזיק)",
    "⤓: הפלה עד למטה",
    "כפתור עצירה"
   ],
   "two": []
  },
  "en": {
   "goal": "Fill whole rows so they disappear and score points. If the pieces reach the top, you lose.",
   "keys": [
    "Left and Right arrows: move",
    "Up arrow: rotate",
    "Down arrow: drop faster",
    "Space: drop all the way down",
    "P: pause and resume",
    "Every 10 rows you level up and pieces fall faster"
   ],
   "touch": [
    "◀ and ▶: move (hold to keep moving)",
    "🔄: rotate",
    "▼: drop faster (you can hold it)",
    "⤓: drop all the way down",
    "Pause button"
   ],
   "two": []
  }
 },
 "pong": {
  "he": {
   "goal": "פינג פונג בתלת-ממד: מול המחשב, מול חבר על אותו מחשב, או אונליין עם קוד חדר.",
   "keys": [],
   "touch": [],
   "two": [
    "שני שחקנים על אותו מחשב"
   ]
  },
  "en": {
   "goal": "3D ping pong. Play the computer, a friend on the same computer, or online with a room code.",
   "keys": [],
   "touch": [],
   "two": [
    "Two players on the same computer"
   ]
  }
 },
 "chaos-chess": {
  "he": {
   "goal": "עשה מט לגרנדמאסטר שמרמה כדי לנצח. גם אתה יכול לרמות, אם הוא לא שם לב.",
   "keys": [
    "גרור כלי שלך למשבצת, או קליק על הכלי ואז על המשבצת",
    "רמאות: הזז כלי לכל משבצת שאין עליה כלי שלך, גם במהלך לא חוקי",
    "רמאות קטנה וקרובה פחות בולטת. אם הוא תופס, המהלך מתבטל",
    "אל תשאיר את המלך שלך בשח, אחרת הוא אוכל אותו ומנצח",
    "קליק ימני על משבצת מסמן אותה. קליק ימני וגרירה מצייר חץ",
    "כפתור חזור: מבטל את המהלך האחרון שלך",
    "בניתוח המשחק: חצים בין המהלכים, Home ו-End, Esc לסגירה"
   ],
   "touch": [
    "גרור כלי עם האצבע, או נגיעה בכלי ואז במשבצת",
    "רמאות עובדת גם כאן: פשוט הזז כלי לאן שאתה רוצה"
   ],
   "two": []
  },
  "en": {
   "goal": "Checkmate a grandmaster who cheats to win. You can cheat too, if he doesn't notice.",
   "keys": [
    "Drag your piece to a square, or click the piece and then the square",
    "Cheating: move a piece to any square without your own piece, even if it's illegal",
    "A small cheat near nothing of his is less likely to be noticed. If he catches it, the move is undone",
    "Don't leave your king in check, or he takes it and wins",
    "Right-click a square to mark it. Right-click and drag to draw an arrow",
    "Undo button: takes back your last move",
    "In the game analysis: arrows step through moves, Home and End, Esc closes"
   ],
   "touch": [
    "Drag a piece with your finger, or tap the piece and then the square",
    "Cheating works here too: just move a piece wherever you like"
   ],
   "two": []
  }
 }
};

  const UI = {
    he: { close: 'סגירה', title: 'איך משחקים?', about: 'על המשחק', goal: 'המטרה', pc: 'במחשב', phone: 'בטלפון ובטאבלט', two: 'שני שחקנים', more: 'את שאר ההסבר רואים בתפריט של המשחק.' },
    en: { close: 'Close', title: 'How to play', about: 'About the game', goal: 'Goal', pc: 'On a computer', phone: 'On a phone or tablet', two: 'Two players', more: 'The game menu has the rest of the explanation.' },
    ar: { close: 'إغلاق', title: 'كيف تلعب؟', about: 'عن اللعبة', goal: 'الهدف', pc: 'على الكمبيوتر', phone: 'على الهاتف أو الجهاز اللوحي', two: 'لاعبان', more: 'باقي الشرح في قائمة اللعبة.' },
    es: { close: 'Cerrar', title: '¿Cómo se juega?', about: 'Sobre el juego', goal: 'Objetivo', pc: 'En el ordenador', phone: 'En el móvil o la tableta', two: 'Dos jugadores', more: 'El resto está en el menú del juego.' },
    fr: { close: 'Fermer', title: 'Comment jouer ?', about: 'Le jeu', goal: 'But', pc: 'Sur ordinateur', phone: 'Sur téléphone ou tablette', two: 'Deux joueurs', more: 'La suite est dans le menu du jeu.' },
    pt: { close: 'Fechar', title: 'Como jogar?', about: 'Sobre o jogo', goal: 'Objetivo', pc: 'No computador', phone: 'No celular ou tablet', two: 'Dois jogadores', more: 'O resto está no menu do jogo.' },
    ru: { close: 'Закрыть', title: 'Как играть?', about: 'Об игре', goal: 'Цель', pc: 'На компьютере', phone: 'На телефоне или планшете', two: 'Два игрока', more: 'Остальное — в меню игры.' },
    de: { close: 'Schließen', title: 'Wie spielt man?', about: 'Über das Spiel', goal: 'Ziel', pc: 'Am Computer', phone: 'Am Handy oder Tablet', two: 'Zwei Spieler', more: 'Der Rest steht im Spielmenü.' },
  };

  const box = document.getElementById('howto');
  const btn = document.getElementById('howtoBtn');
  const lbl = document.getElementById('howtoLbl');
  const fab = document.getElementById('howtoFab');
  if (!box) return;
  let curId = null, timer = null;

  const lang = () => { try { return localStorage.getItem('flrot:lang') || 'en'; } catch (e) { return 'en'; } };
  const ui = k => (UI[lang()] || UI.en)[k];
  const isOpen = () => !box.hidden;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function section(body, icon, head, lines) {
    if (!lines || !lines.length) return;
    const s = el('div', 'ht-sec');
    s.appendChild(el('h4', '', icon + ' ' + head));
    if (lines.length === 1 && head !== ui('pc') && head !== ui('phone') && head !== ui('two')) s.appendChild(el('p', '', lines[0]));
    else { const ul = el('ul'); lines.forEach(l => ul.appendChild(el('li', '', l))); s.appendChild(ul); }
    body.appendChild(s);
  }
  // הטקסט של משחק g2d בשפה הנוכחית (או עברית), אחרי שהקובץ שלו נטען
  function g2dText(id, key) {
    const sp = window.GK && GK.games && GK.games[id];
    if (!sp || !sp.text) return null;
    const L = lang(), t = sp.text;
    const v = (t[L] && t[L][key]) || (t.en && t.en[key]) || (t.he && t.he[key]);
    return v ? (Array.isArray(v) ? v : [v]) : null;
  }
  function aboutText(id) {
    const card = document.querySelector('#grid [data-gid="' + id + '"] .gbody p');
    return card ? card.textContent : '';
  }

  // הכיתוב על הכפתורים, בשפה של האתר
  function labels() {
    const t = ui('title');
    if (lbl) lbl.textContent = t;
    [btn, fab].forEach(b => { if (b) { b.title = t; b.setAttribute('aria-label', t); } });
    if (btn) btn.setAttribute('aria-expanded', isOpen() ? 'true' : 'false');
  }

  function draw() {
    const id = curId;
    const keepScroll = box.querySelector('.ht-body') ? box.querySelector('.ht-body').scrollTop : 0;
    box.innerHTML = '';
    labels();
    if (!id) return;
    const head = el('div', 'ht-head');
    head.appendChild(el('h3', '', '💡 ' + ui('title')));
    const x = el('button', 'ht-x', '✕');
    x.type = 'button';
    x.title = ui('close'); x.setAttribute('aria-label', ui('close'));
    x.onclick = () => show(false);
    head.appendChild(x);
    box.appendChild(head);
    const body = el('div', 'ht-body');
    const about = aboutText(id);
    const m = MANUAL[id];
    if (m) {
      const t = m[lang()] || (lang() === 'he' ? m.he : m.en) || m.en;
      section(body, '📖', ui('about'), about ? [about] : []);
      section(body, '🎯', ui('goal'), t.goal ? [t.goal] : []);
      section(body, '⌨️', ui('pc'), t.keys);
      section(body, '📱', ui('phone'), t.touch);
      section(body, '👥', ui('two'), t.two);
    } else {
      section(body, '📖', ui('about'), about ? [about] : []);
      const help = g2dText(id, 'help'), touch = g2dText(id, 'helpTouch');
      if (help) {
        section(body, '⌨️', ui('pc'), help);
        if (touch && touch.join('|') !== help.join('|')) section(body, '📱', ui('phone'), touch);
      } else if (window.G2D_CATALOG && G2D_CATALOG.some(c => c.id === id)) {
        // הקובץ של המשחק עוד נטען — מנסים שוב עוד רגע
        clearTimeout(timer);
        timer = setTimeout(() => { if (curId === id) draw(); }, 250);
      }
    }
    box.appendChild(body);
    body.scrollTop = keepScroll;
  }

  // פתיחה וסגירה של החלון. המשחק עצמו נשאר כמו שהוא מתחת.
  function show(on) {
    if (!curId) on = false;
    box.hidden = !on;
    labels();
    if (on) { const x = box.querySelector('.ht-x'); if (x) x.focus({ preventScroll: true }); }
  }
  const toggle = e => { if (e) e.currentTarget.blur(); show(!isOpen()); };
  if (btn) btn.onclick = toggle;
  if (fab) fab.onclick = toggle;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { e.stopPropagation(); show(false); } }, true);

  // hub.js קורא לזה כשמשחק נפתח או נסגר (id) וכשהשפה משתנה (אותו id)
  window.flrotHowto = function (id) {
    clearTimeout(timer);
    const same = id === curId;
    curId = id || null;
    if (!same) box.hidden = true;   // משחק חדש מתחיל נקי, בלי החלון
    draw();
  };
  window.FLROT_HOWTO = { MANUAL, UI, show };
  labels();
})();
