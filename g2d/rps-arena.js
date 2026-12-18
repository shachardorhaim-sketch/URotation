// ============================================================
//  זירת אבן נייר ומספריים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  טורניר מול 5 יריבים מצחיקים (הראשון ל-3 ניצחונות בכל קרב, 3 לבבות), או 2 שחקנים עם בחירה סודית.
//  המחשב לא מציץ: הוא בוחר לפני שהוא יודע מה בחרת, רק לפי ההרגלים שלו ומה שהוא זוכר ממך.
// ============================================================
(function () {
  'use strict';

  const W = 800, H = 600, TAU = Math.PI * 2;
  const ROCK = 0, PAPER = 1, SCISSORS = 2;
  const WIN_AT = 3, NOPP = 5, HEARTS = 3;
  const beats = m => (m + 1) % 3;                          // המהלך שמנצח את m
  const res = (a, b) => (a === b ? 0 : (a - b + 3) % 3 === 1 ? 1 : -1);   // 1 = a ניצח
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- טקסטים ----------
  const T = {
    he: {
      title: 'זירת אבן נייר ומספריים',
      help: ['בחר אבן, נייר או מספריים. היריב בוחר באותו זמן, בלי לראות מה בחרת.', 'אבן שוברת מספריים, מספריים גוזרים נייר, נייר עוטף אבן.', 'הראשון ל-3 ניצחונות לוקח את הקרב. נצח 5 יריבים מצחיקים, יש לך 3 לבבות.', 'למחשב יש הרגלים כמו לבני אדם — הסתכל ברצועת המהלכים ותפוס אותו!', 'מתחילים פותחים את היד מוקדם: בזמן הספירה אפשר עוד להחליף! (אבל חזקים יודעים לעבוד עליך)', 'מקשים: 1 2 3 או A S D או ← ↓ →. שני שחקנים: A S D מול J K L.'],
      helpTouch: ['גע באבן, בנייר או במספריים למטה. היריב בוחר באותו זמן.', 'אבן שוברת מספריים, מספריים גוזרים נייר, נייר עוטף אבן.', 'הראשון ל-3 ניצחונות לוקח את הקרב. נצח 5 יריבים, יש לך 3 לבבות.', 'למחשב יש הרגלים כמו לבני אדם — הסתכל ברצועת המהלכים!', 'מתחילים פותחים את היד מוקדם: בזמן הספירה אפשר עוד להחליף! (אבל חזקים יודעים לעבוד עליך)', 'שני שחקנים: כל אחד נוגע בכפתורים בצד שלו, בסוד.'],
      rock: 'אבן', paper: 'נייר', scissors: 'מספריים',
      b0: 'אבן שוברת מספריים!', b1: 'נייר עוטף אבן!', b2: 'מספריים גוזרים נייר!', tie: 'תיקו! עוד פעם!',
      pick: 'בחר!', picked: '✓ בחרת', you: 'אתה', rival: 'יריב', rivalN: 'יריב {n}/5', firstTo: 'הראשון ל-3 מנצח',
      matchWin: 'ניצחת את {name}!', matchLose: 'הפסדת מול {name}...', rematch: 'נשארו {n} ❤ — שוב לקרב!', champ: 'אלוף הזירה!',
      champText: 'ניצחת את כל 5 היריבים!', outText: 'הגעת עד יריב {n} מתוך 5.', fooled: 'עבדתי עליך!', gotcha: 'חה! ידעתי!', tap: 'לחץ כדי להתחיל', secret: 'בחרו בסוד!', final: 'הקרב האחרון!',
      n0: 'לולו הלאמה', q0: 'אבן זה כמו כרית. רק קשה יותר.', l0: 'מה? רציתי רק לנמנם...',
      n1: 'טוסטי הרובוט', q1: 'ביפ בופ! מחשב... מחשב... עדיין מחשב.', l1: 'שגיאה 404: הטוסט נשרף!',
      n2: 'קפטן מלפפון', q2: 'אררר! המספריים שלי חדים כמו חמוץ!', l2: 'הפסד חמוץ... אני חוזר לצנצנת.',
      n3: 'סבתא דיסקו', q3: 'אבן, נייר, מספריים... זה הריקוד שלי, מותק!', l3: 'אוי, רקדתי יותר מדי — הגב!',
      n4: 'מלך הגבינה', q4: 'אף אחד לא מנצח את הגבינה. אף. אחד.', l4: 'אני... נמס. כמו על פיצה.',
    },
    en: {
      title: 'Rock Paper Scissors Arena',
      help: ['Pick rock, paper or scissors. Your rival picks at the same time, without seeing yours.', 'Rock smashes scissors, scissors snip paper, paper wraps rock.', 'First to 3 wins takes the battle. Beat 5 funny rivals with 3 hearts.', 'The computer has habits like real people — watch the move strip and catch it!', 'Beginners open their hand too early: you can still switch during the chant! (Strong ones may fake it.)', 'Keys: 1 2 3 or A S D or ← ↓ →. Two players: A S D vs J K L.'],
      helpTouch: ['Tap rock, paper or scissors at the bottom. Your rival picks at the same time.', 'Rock smashes scissors, scissors snip paper, paper wraps rock.', 'First to 3 wins takes the battle. Beat 5 rivals with 3 hearts.', 'The computer has habits like real people — watch the move strip!', 'Beginners open their hand too early: you can still switch during the chant! (Strong ones may fake it.)', 'Two players: each taps the buttons on their own side, in secret.'],
      rock: 'Rock', paper: 'Paper', scissors: 'Scissors',
      b0: 'Rock smashes scissors!', b1: 'Paper wraps rock!', b2: 'Scissors snip paper!', tie: 'Tie! Again!',
      pick: 'Pick!', picked: '✓ Picked', you: 'You', rival: 'Rival', rivalN: 'Rival {n}/5', firstTo: 'First to 3 wins',
      matchWin: 'You beat {name}!', matchLose: '{name} won the battle...', rematch: '{n} ❤ left — rematch!', champ: 'Arena Champion!',
      champText: 'You beat all 5 rivals!', outText: 'You reached rival {n} of 5.', fooled: 'Fooled ya!', gotcha: 'Ha! Knew it!', tap: 'Tap to start', secret: 'Pick in secret!', final: 'The final battle!',
      n0: 'Lulu the Llama', q0: 'Rock is like a pillow. Just harder.', l0: 'What? I just wanted a nap...',
      n1: 'Toasty the Robot', q1: 'Beep boop! Calculating... still calculating.', l1: 'Error 404: toast burned!',
      n2: 'Captain Pickle', q2: 'Arrr! My scissors be sharp as a pickle!', l2: 'A sour loss... back to my jar.',
      n3: 'Granny Disco', q3: "Rock, paper, scissors... that's my dance, sweetie!", l3: 'Oops, I danced my back out!',
      n4: 'The Cheese King', q4: 'Nobody beats the cheese. No. Body.', l4: "I'm... melting. Like on a pizza.",
    },
    ar: {
      title: 'ساحة حجر ورقة مقص',
      help: ['اختر حجراً أو ورقة أو مقصاً. خصمك يختار في نفس الوقت دون أن يرى اختيارك.', 'الحجر يكسر المقص، المقص يقص الورقة، الورقة تلف الحجر.', 'أول من يفوز 3 مرات يربح المعركة. اهزم 5 خصوم مضحكين ولديك 3 قلوب.', 'للكمبيوتر عادات مثل البشر — راقب شريط الحركات واكشفه!', 'المبتدئون يفتحون أيديهم مبكراً: يمكنك التبديل أثناء العدّ! (والأقوياء قد يخدعونك)', 'المفاتيح: 1 2 3 أو A S D أو ← ↓ →. لاعبان: A S D ضد J K L.'],
      helpTouch: ['المس الحجر أو الورقة أو المقص في الأسفل. خصمك يختار في نفس الوقت.', 'الحجر يكسر المقص، المقص يقص الورقة، الورقة تلف الحجر.', 'أول من يفوز 3 مرات يربح المعركة. اهزم 5 خصوم ولديك 3 قلوب.', 'للكمبيوتر عادات مثل البشر — راقب شريط الحركات!', 'المبتدئون يفتحون أيديهم مبكراً: يمكنك التبديل أثناء العدّ! (والأقوياء قد يخدعونك)', 'لاعبان: كل واحد يلمس الأزرار في جهته، سراً.'],
      rock: 'حجر', paper: 'ورقة', scissors: 'مقص',
      b0: 'الحجر يكسر المقص!', b1: 'الورقة تلف الحجر!', b2: 'المقص يقص الورقة!', tie: 'تعادل! مرة أخرى!',
      pick: 'اختر!', picked: '✓ اخترت', you: 'أنت', rival: 'الخصم', rivalN: 'الخصم {n}/5', firstTo: 'الأول إلى 3 يفوز',
      matchWin: 'هزمت {name}!', matchLose: 'خسرت أمام {name}...', rematch: 'بقي {n} ❤ — مباراة أخرى!', champ: 'بطل الساحة!',
      champText: 'هزمت كل الخصوم الخمسة!', outText: 'وصلت إلى الخصم {n} من 5.', fooled: 'خدعتك!', gotcha: 'ها! كنت أعرف!', tap: 'اضغط للبدء', secret: 'اختارا سراً!', final: 'المعركة الأخيرة!',
      n0: 'لولو اللاما', q0: 'الحجر مثل الوسادة، لكنه أقسى.', l0: 'ماذا؟ أردت أن أغفو فقط...',
      n1: 'توستي الروبوت', q1: 'بيب بوب! أحسب... ما زلت أحسب.', l1: 'خطأ 404: احترق الخبز!',
      n2: 'القبطان مخلل', q2: 'أررر! مقصي حاد مثل المخلل!', l2: 'خسارة حامضة... سأعود إلى برطماني.',
      n3: 'الجدة ديسكو', q3: 'حجر، ورقة، مقص... هذه رقصتي يا عزيزي!', l3: 'آه، ظهري تعب من الرقص!',
      n4: 'ملك الجبن', q4: 'لا أحد يهزم الجبن. لا. أحد.', l4: 'أنا... أذوب. كما على البيتزا.',
    },
    es: {
      title: 'Arena Piedra Papel Tijera',
      help: ['Elige piedra, papel o tijera. Tu rival elige a la vez, sin ver lo tuyo.', 'Piedra rompe tijera, tijera corta papel, papel envuelve piedra.', 'Quien gane 3 rondas gana el duelo. Vence a 5 rivales graciosos con 3 corazones.', 'La computadora tiene costumbres como la gente: ¡mira la tira de jugadas y descúbrela!', 'Los novatos abren la mano antes de tiempo: ¡puedes cambiar durante el canto! (Los fuertes pueden engañarte.)', 'Teclas: 1 2 3 o A S D o ← ↓ →. Dos jugadores: A S D contra J K L.'],
      helpTouch: ['Toca piedra, papel o tijera abajo. Tu rival elige a la vez.', 'Piedra rompe tijera, tijera corta papel, papel envuelve piedra.', 'Quien gane 3 rondas gana el duelo. Vence a 5 rivales con 3 corazones.', 'La computadora tiene costumbres como la gente: ¡mira la tira de jugadas!', 'Los novatos abren la mano antes de tiempo: ¡puedes cambiar durante el canto! (Los fuertes pueden engañarte.)', 'Dos jugadores: cada uno toca los botones de su lado, en secreto.'],
      rock: 'Piedra', paper: 'Papel', scissors: 'Tijera',
      b0: '¡Piedra rompe tijera!', b1: '¡Papel envuelve piedra!', b2: '¡Tijera corta papel!', tie: '¡Empate! ¡Otra vez!',
      pick: '¡Elige!', picked: '✓ Elegido', you: 'Tú', rival: 'Rival', rivalN: 'Rival {n}/5', firstTo: 'Gana quien llegue a 3',
      matchWin: '¡Venciste a {name}!', matchLose: 'Perdiste contra {name}...', rematch: 'Quedan {n} ❤ — ¡revancha!', champ: '¡Campeón de la Arena!',
      champText: '¡Venciste a los 5 rivales!', outText: 'Llegaste al rival {n} de 5.', fooled: '¡Te engañé!', gotcha: '¡Ja! ¡Lo sabía!', tap: 'Toca para empezar', secret: '¡Elijan en secreto!', final: '¡El duelo final!',
      n0: 'Lulú la Llama', q0: 'Una piedra es como una almohada. Pero más dura.', l0: '¿Qué? Solo quería una siesta...',
      n1: 'Tostín el Robot', q1: '¡Bip bup! Calculando... sigo calculando.', l1: '¡Error 404: tostada quemada!',
      n2: 'Capitán Pepinillo', q2: '¡Arrr! ¡Mis tijeras son afiladas como un pepinillo!', l2: 'Qué derrota tan agria... me vuelvo a mi frasco.',
      n3: 'Abuela Disco', q3: 'Piedra, papel, tijera... ¡ese es mi baile, cariño!', l3: '¡Ay, bailé tanto que me duele la espalda!',
      n4: 'El Rey Queso', q4: 'Nadie le gana al queso. Na. Die.', l4: 'Me... derrito. Como en una pizza.',
    },
    fr: {
      title: "L'Arène Pierre Feuille Ciseaux",
      help: ["Choisis pierre, feuille ou ciseaux. L'adversaire choisit en même temps, sans voir ton choix.", 'La pierre casse les ciseaux, les ciseaux coupent la feuille, la feuille enveloppe la pierre.', 'Le premier à 3 victoires gagne le duel. Bats 5 adversaires rigolos avec 3 cœurs.', "L'ordinateur a des habitudes comme les gens : regarde la bande des coups et démasque-le !", 'Les débutants ouvrent la main trop tôt : tu peux encore changer pendant le compte ! (Les forts peuvent bluffer.)', 'Touches : 1 2 3 ou A S D ou ← ↓ →. À deux : A S D contre J K L.'],
      helpTouch: ["Touche pierre, feuille ou ciseaux en bas. L'adversaire choisit en même temps.", 'La pierre casse les ciseaux, les ciseaux coupent la feuille, la feuille enveloppe la pierre.', 'Le premier à 3 victoires gagne le duel. Bats 5 adversaires avec 3 cœurs.', "L'ordinateur a des habitudes comme les gens : regarde la bande des coups !", 'Les débutants ouvrent la main trop tôt : tu peux encore changer pendant le compte ! (Les forts peuvent bluffer.)', 'À deux : chacun touche les boutons de son côté, en secret.'],
      rock: 'Pierre', paper: 'Feuille', scissors: 'Ciseaux',
      b0: 'La pierre casse les ciseaux !', b1: 'La feuille enveloppe la pierre !', b2: 'Les ciseaux coupent la feuille !', tie: 'Égalité ! Encore !',
      pick: 'Choisis !', picked: '✓ Choisi', you: 'Toi', rival: 'Adversaire', rivalN: 'Adversaire {n}/5', firstTo: 'Le premier à 3 gagne',
      matchWin: 'Tu as battu {name} !', matchLose: 'Perdu contre {name}...', rematch: 'Il reste {n} ❤ — revanche !', champ: "Champion de l'arène !",
      champText: 'Tu as battu les 5 adversaires !', outText: "Tu as atteint l'adversaire {n} sur 5.", fooled: "Je t'ai eu !", gotcha: 'Ha ! Je le savais !', tap: 'Touche pour commencer', secret: 'Choisissez en secret !', final: 'Le duel final !',
      n0: 'Lulu le Lama', q0: "Un caillou, c'est comme un oreiller. En plus dur.", l0: 'Quoi ? Je voulais juste une sieste...',
      n1: 'Grillou le Robot', q1: 'Bip boup ! Calcul en cours... toujours en cours.', l1: 'Erreur 404 : tartine brûlée !',
      n2: 'Capitaine Cornichon', q2: 'Arrr ! Mes ciseaux sont piquants comme un cornichon !', l2: 'Défaite bien aigre... je retourne dans mon bocal.',
      n3: 'Mamie Disco', q3: "Pierre, feuille, ciseaux... c'est ma danse, mon chou !", l3: "Aïe, j'ai trop dansé, mon dos !",
      n4: 'Le Roi Fromage', q4: 'Personne ne bat le fromage. Per. Sonne.', l4: 'Je... fonds. Comme sur une pizza.',
    },
    pt: {
      title: 'Arena Pedra Papel Tesoura',
      help: ['Escolha pedra, papel ou tesoura. O rival escolhe ao mesmo tempo, sem ver a sua.', 'Pedra quebra tesoura, tesoura corta papel, papel embrulha pedra.', 'Quem vencer 3 rodadas leva o duelo. Vença 5 rivais engraçados com 3 corações.', 'O computador tem manias como gente de verdade — olhe a faixa de jogadas e descubra!', 'Iniciantes abrem a mão cedo demais: dá para trocar durante a contagem! (Os fortes podem blefar.)', 'Teclas: 1 2 3 ou A S D ou ← ↓ →. Dois jogadores: A S D contra J K L.'],
      helpTouch: ['Toque em pedra, papel ou tesoura embaixo. O rival escolhe ao mesmo tempo.', 'Pedra quebra tesoura, tesoura corta papel, papel embrulha pedra.', 'Quem vencer 3 rodadas leva o duelo. Vença 5 rivais com 3 corações.', 'O computador tem manias como gente de verdade — olhe a faixa de jogadas!', 'Iniciantes abrem a mão cedo demais: dá para trocar durante a contagem! (Os fortes podem blefar.)', 'Dois jogadores: cada um toca os botões do seu lado, em segredo.'],
      rock: 'Pedra', paper: 'Papel', scissors: 'Tesoura',
      b0: 'Pedra quebra tesoura!', b1: 'Papel embrulha pedra!', b2: 'Tesoura corta papel!', tie: 'Empate! De novo!',
      pick: 'Escolha!', picked: '✓ Escolhido', you: 'Você', rival: 'Rival', rivalN: 'Rival {n}/5', firstTo: 'Quem fizer 3 primeiro vence',
      matchWin: 'Você venceu {name}!', matchLose: 'Você perdeu para {name}...', rematch: 'Restam {n} ❤ — revanche!', champ: 'Campeão da Arena!',
      champText: 'Você venceu os 5 rivais!', outText: 'Você chegou ao rival {n} de 5.', fooled: 'Te enganei!', gotcha: 'Rá! Eu sabia!', tap: 'Toque para começar', secret: 'Escolham em segredo!', final: 'O duelo final!',
      n0: 'Lulu a Lhama', q0: 'Pedra é tipo travesseiro. Só que mais dura.', l0: 'Quê? Eu só queria um cochilo...',
      n1: 'Torradinho o Robô', q1: 'Bip bup! Calculando... ainda calculando.', l1: 'Erro 404: torrada queimada!',
      n2: 'Capitão Picles', q2: 'Arrr! Minha tesoura é afiada como um picles!', l2: 'Que derrota azeda... vou voltar pro meu pote.',
      n3: 'Vovó Disco', q3: 'Pedra, papel, tesoura... essa é a minha dança, querido!', l3: 'Ai, dancei demais, minhas costas!',
      n4: 'O Rei Queijo', q4: 'Ninguém vence o queijo. Nin. Guém.', l4: 'Estou... derretendo. Como na pizza.',
    },
    ru: {
      title: 'Арена Камень Ножницы Бумага',
      help: ['Выбери камень, бумагу или ножницы. Соперник выбирает одновременно и не видит твой выбор.', 'Камень ломает ножницы, ножницы режут бумагу, бумага накрывает камень.', 'Кто первым выиграет 3 раунда, тот выиграл бой. Победи 5 смешных соперников, у тебя 3 сердца.', 'У компьютера есть привычки, как у людей — следи за полоской ходов и разгадай его!', 'Новички раскрывают руку слишком рано: можно сменить ход во время счёта! (Сильные могут обмануть.)', 'Клавиши: 1 2 3, A S D или ← ↓ →. Вдвоём: A S D против J K L.'],
      helpTouch: ['Нажми камень, бумагу или ножницы внизу. Соперник выбирает одновременно.', 'Камень ломает ножницы, ножницы режут бумагу, бумага накрывает камень.', 'Кто первым выиграет 3 раунда, тот выиграл бой. Победи 5 соперников, у тебя 3 сердца.', 'У компьютера есть привычки, как у людей — следи за полоской ходов!', 'Новички раскрывают руку слишком рано: можно сменить ход во время счёта! (Сильные могут обмануть.)', 'Вдвоём: каждый тайно нажимает кнопки на своей стороне.'],
      rock: 'Камень', paper: 'Бумага', scissors: 'Ножницы',
      b0: 'Камень ломает ножницы!', b1: 'Бумага накрывает камень!', b2: 'Ножницы режут бумагу!', tie: 'Ничья! Ещё раз!',
      pick: 'Выбирай!', picked: '✓ Выбрано', you: 'Ты', rival: 'Соперник', rivalN: 'Соперник {n}/5', firstTo: 'До 3 побед',
      matchWin: 'Победа над: {name}!', matchLose: 'Бой выиграл: {name}...', rematch: 'Осталось {n} ❤ — реванш!', champ: 'Чемпион арены!',
      champText: 'Все 5 соперников побеждены!', outText: 'Ты дошёл до соперника {n} из 5.', fooled: 'Обман! Ха-ха!', gotcha: 'Ха! Попался!', tap: 'Нажми, чтобы начать', secret: 'Выбирайте тайно!', final: 'Финальный бой!',
      n0: 'Лама Лулу', q0: 'Камень — как подушка. Только твёрже.', l0: 'Что? Я просто хотела вздремнуть...',
      n1: 'Робот Тостик', q1: 'Бип-буп! Вычисляю... всё ещё вычисляю.', l1: 'Ошибка 404: тост сгорел!',
      n2: 'Капитан Огурчик', q2: 'Арр! Мои ножницы остры, как огурец!', l2: 'Кислое поражение... пойду в банку.',
      n3: 'Бабушка Диско', q3: 'Камень, бумага, ножницы... это мой танец, дорогуша!', l3: 'Ой, дотанцевалась — спина!',
      n4: 'Сырный Король', q4: 'Никто не победит сыр. Ни. Кто.', l4: 'Я... плавлюсь. Как на пицце.',
    },
    de: {
      title: 'Schere-Stein-Papier-Arena',
      help: ['Wähle Stein, Papier oder Schere. Dein Gegner wählt gleichzeitig und sieht deine Wahl nicht.', 'Stein zerdeppert Schere, Schere schneidet Papier, Papier wickelt Stein ein.', 'Wer zuerst 3 Runden gewinnt, gewinnt das Duell. Besiege 5 lustige Gegner mit 3 Herzen.', 'Der Computer hat Gewohnheiten wie echte Menschen — beobachte die Zugleiste und durchschau ihn!', 'Anfänger öffnen die Hand zu früh: Du kannst beim Zählen noch wechseln! (Starke Gegner bluffen.)', 'Tasten: 1 2 3 oder A S D oder ← ↓ →. Zu zweit: A S D gegen J K L.'],
      helpTouch: ['Tippe unten auf Stein, Papier oder Schere. Dein Gegner wählt gleichzeitig.', 'Stein zerdeppert Schere, Schere schneidet Papier, Papier wickelt Stein ein.', 'Wer zuerst 3 Runden gewinnt, gewinnt das Duell. Besiege 5 Gegner mit 3 Herzen.', 'Der Computer hat Gewohnheiten wie echte Menschen — beobachte die Zugleiste!', 'Anfänger öffnen die Hand zu früh: Du kannst beim Zählen noch wechseln! (Starke Gegner bluffen.)', 'Zu zweit: Jeder tippt heimlich die Knöpfe auf seiner Seite.'],
      rock: 'Stein', paper: 'Papier', scissors: 'Schere',
      b0: 'Stein zerdeppert Schere!', b1: 'Papier wickelt Stein ein!', b2: 'Schere schneidet Papier!', tie: 'Gleichstand! Nochmal!',
      pick: 'Wähl!', picked: '✓ Gewählt', you: 'Du', rival: 'Gegner', rivalN: 'Gegner {n}/5', firstTo: 'Wer zuerst 3 hat, gewinnt',
      matchWin: 'Du hast {name} besiegt!', matchLose: '{name} hat das Duell gewonnen...', rematch: 'Noch {n} ❤ — Revanche!', champ: 'Arena-Champion!',
      champText: 'Du hast alle 5 Gegner besiegt!', outText: 'Du hast Gegner {n} von 5 erreicht.', fooled: 'Reingelegt!', gotcha: "Ha! Wusst ich's!", tap: 'Tippen zum Starten', secret: 'Wählt geheim!', final: 'Das letzte Duell!',
      n0: 'Lulu das Lama', q0: 'Ein Stein ist wie ein Kissen. Nur härter.', l0: 'Was? Ich wollte doch nur ein Nickerchen...',
      n1: 'Toasti der Roboter', q1: 'Piep piep! Berechne... berechne immer noch.', l1: 'Fehler 404: Toast verbrannt!',
      n2: "Käpt'n Gurke", q2: "Arrr! Meine Schere ist scharf wie 'ne Gurke!", l2: 'Saure Niederlage... ab ins Glas.',
      n3: 'Oma Disco', q3: 'Stein, Papier, Schere... das ist mein Tanz, Schätzchen!', l3: 'Autsch, zu viel getanzt — mein Rücken!',
      n4: 'Der Käsekönig', q4: 'Niemand schlägt den Käse. Nie. Mand.', l4: 'Ich... schmelze. Wie auf einer Pizza.',
    },
  };
  const MOVE_KEY = ['rock', 'paper', 'scissors'];

  // ---------- היריבים: כל אחד עם הרגל משלו ----------
  // fav = המהלך האהוב (favP = כמה הוא נמשך אליו), cyc = נטייה לרקוד אבן→נייר→מספריים, resp = נטייה לשחק מה שמנצח את המהלך הקודם שלך,
  // plus = קצת יותר חכם (הבוסים בסוף). כל הרגל חזק אצל מתחיל וחלש אצל גיימר — ילד שם לב אליו ומנצח.
  const CHARS = [
    { fav: ROCK, favP: 0.3, plus: 0, col: '#f3e2c2', dark: '#b89660' },
    { fav: PAPER, favP: 0.26, plus: 0, col: '#c9d3dd', dark: '#7d8a99' },
    { fav: SCISSORS, favP: 0.26, plus: 0.03, col: '#7cc35a', dark: '#3f7f2c' },
    { fav: -1, cyc: 0.3, plus: 0.05, col: '#b77be0', dark: '#6f3d99' },
    { fav: -1, resp: 0.3, plus: 0.1, col: '#ffd34d', dark: '#c99412' },
  ];

  // ---------- המחשב משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רמה היא "בן אדם" (HumanBot.Human, הכישרון לפי HumanBot.Human.SKILLS): קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // זמן מחשבה: H.ponder(3) — שלוש אפשרויות, מתחיל חושב יותר לאט; אף פעם לא מיד.
  // הרגלים של בני אדם באבן-נייר-מספריים: מי שניצח חוזר על אותו מהלך, מי שהפסיד עובר למהלך הבא (אבן→נייר→מספריים),
  // ולא משחקים אותו דבר 3 פעמים ברצף. לכל יריב יש גם הרגל אישי (CHARS). מתחיל נשען על ההרגלים,
  // ומי שמנוסה יותר "קורא" את השחקן: הוא מכיר כמה "טריקים" (TRICKS), זוכר אילו מהם צדקו לאחרונה
  // (זיכרון קצר אצל מתחיל), סופר בעין לא מדויקת (H.gauss), ומשחק נגד הטריק שהכי עבד — אם הוא באמת עבד מספיק.
  // מתחיל גם "קורא" לפעמים — אבל הפוך (P.naive): בטוח שמי שניצח עכשיו יחליף מהלך, כמו הרבה אנשים.
  // רק גיימר חזק מכיר את הטריק "הוא חושב שאני אחזור, אז..." (רמה 2). H.lapse = רגע שהוא לא מרוכז וזורק משהו.
  // המחשב אף פעם לא רואה מה בחרת בסיבוב הזה. רמות נבדקו מול "ילד" = Human(0.6) עם אותם הרגלים, ראה tools/b2b/rps-sim.js.
  const TUNE = { naive: [0.55, 0], stay: [0.75, 0.15], shift: [0.7, 0.15], read: [0.0, 1], mem: [3, 14], need: [0.6, 0.4], noTriple: [0.85, 0.3], blur: [1.2, 0.15], quirk: [2.6, 0.35] };
  function params(s) {
    const o = {};
    for (const k in TUNE) o[k] = lerp(TUNE[k][0], TUNE[k][1], s);
    o.mem = Math.round(o.mem);
    return o;
  }
  function fallbackHuman(skill) {
    return { skill, lapse: lerp(0.08, 0.02, skill), uniform: Math.random, gauss: () => { const u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); }, ponder: () => 0.6 + Math.random() * 0.8 };
  }
  // quirk: הרגל אישי (מהלך אהוב / ריקוד / תגובה), חלש יותר אצל שחקן חזק
  function newMind(skill, seed, quirk) {
    const H = window.HumanBot ? new HumanBot.Human(skill, seed) : fallbackHuman(skill);
    return { H, P: params(H.skill), q: quirk || { fav: -1, favW: 0, cyc: 0 } };
  }
  // הטריקים: כל אחד מנחש מה היריב ישחק בסיבוב i (me/op עד i, לא כולל). skill = מאיזה כישרון מכירים אותו.
  const habitOf = (x, y, i) => { const r = res(x[i - 1], y[i - 1]); return r < 0 ? beats(x[i - 1]) : x[i - 1]; };
  const TRICKS = [
    { skill: 0, guess: (me, op, i, f) => f },                                  // "הוא אוהב את המהלך הזה"
    { skill: 0, guess: (me, op, i) => habitOf(op, me, i) },                    // ניצח = חוזר, הפסיד = עולה אחד
    { skill: 0.4, guess: (me, op, i) => beats(op[i - 1]) },                    // רוקד אבן→נייר→מספריים
    { skill: 0.4, guess: (me, op, i) => beats(me[i - 1]) },                    // משחק מה שמנצח את המהלך הקודם שלי
    { skill: 0.7, guess: (me, op, i) => beats(habitOf(me, op, i)) },          // רמה 2: הוא מנחש שאני על ההרגל, ומנצח אותו
    { skill: 0.7, guess: (me, op, i) => op[i - 1] },                           // נתקע על אותו מהלך
    { skill: 0.8, guess: (me, op, i) => { const p = readOf(me, op, i, 10, 0.6); return p == null ? -1 : beats(p); } },  // "מה הוא חושב שאני אשחק?" — הוא ישחק נגד זה
  ];
  // מה "אדם רגיל" היה מנחש שאני (me) אשחק בסיבוב i — לפי הטריק שהכי צדק עליי (בלי רעש)
  function readOf(me, op, i, mem, skill) {
    // כאן me = מי שקוראים אותו, op = מי שקורא; הטריקים מקבלים (הקורא, הנקרא)
    const from = Math.max(1, i - mem);
    let best = -1, bh = -1;
    for (const T of TRICKS) {
      if (T.skill > skill) continue;
      let hit = 0;
      for (let k = from; k < i; k++) if (T.guess(op, me, k, favAt(me, k, mem)) === me[k]) hit++;
      if (hit > bh) { bh = hit; best = T.guess(op, me, i, favAt(me, i, mem)); }
    }
    return i - from >= 2 && bh >= (i - from) * 0.45 ? best : null;
  }
  function favAt(x, i, mem) {
    const c = [0, 0, 0];
    for (let j = Math.max(0, i - mem); j < i; j++) c[x[j]]++;
    return c.indexOf(Math.max(...c));
  }
  // ניחוש: מה היריב ישחק עכשיו. מחזיר { move, hit } — hit = כמה הטריק צדק לאחרונה (0..1), או null
  function predict(M, me, op) {
    const H = M.H, P = M.P, n = op.length, from = Math.max(1, n - P.mem);
    let best = null;
    for (const T of TRICKS) {
      if (T.skill > H.skill) continue;
      let hit = 0, tot = 0;
      for (let i = from; i < n; i++) {
        const f = favAt(op, i, P.mem);
        const wgt = 0.75 + 0.25 * (i - from) / Math.max(1, n - from);      // מה שקרה עכשיו בולט יותר
        tot += wgt; if (T.guess(me, op, i, f) === op[i]) hit += wgt;
      }
      if (tot < 1.5) continue;
      const seen = hit / tot + 0.1 * P.blur * H.gauss();                    // עין לא מדויקת
      if (!best || seen > best.hit) {
        const g = T.guess(me, op, n, favAt(op, n, P.mem));
        if (g >= 0) best = { move: g, hit: seen };
      }
    }
    return best;
  }
  // היד בזמן "אבן... נייר... מספריים!": מתחיל מגלה את היד שלו מוקדם (lead שניות לפני הסוף), גיימר חזק מסתיר עד הרגע האחרון —
  // ולפעמים גם עובד עליך: מראה מוקדם מהלך אחד (shown) ובסוף זורק את המהלך שמנצח את מה שתחליף אליו.
  const CHANT = 66, BEAT = 22, FEINT = 0.5;
  function handPlan(M, move) {
    const H = M.H, s = H.skill;
    if (H.uniform() < Math.max(0, (s - 0.6) / 0.4) * FEINT) return { shown: beats(move), lead: Math.max(0.3, 0.45 + 0.06 * H.gauss()), feint: true };
    return { shown: move, lead: Math.max(0, Math.min(1, lerp(0.5, 0, s) + 0.06 * H.gauss())), feint: false };
  }
  // הבחירה של "בן אדם": me = המהלכים שלו, op = של היריב (רק סיבובים שכבר נגמרו)
  function think(M, me, op) {
    const H = M.H, P = M.P, q = M.q, n = me.length, u = () => H.uniform();
    const w = [1, 1, 1];
    const sample = () => { const s = w[0] + w[1] + w[2]; let r = u() * s; for (let i = 0; i < 3; i++) { r -= w[i]; if (r < 0) return i; } return 2; };
    if (u() < H.lapse * 2) return { move: q.fav >= 0 ? q.fav : sample(), how: 'lapse' };
    if (n >= 3 && u() < P.read) {
      const p = predict(M, me, op);
      if (p && p.hit >= P.need) return { move: beats(p.move), how: 'read' };
    }
    // טעות של מתחיל ("הוא לא יעשה אותו דבר פעמיים"): בטוח שמי שניצח יחליף ומי שהפסיד ינסה שוב — ומשחק נגד זה
    if (n >= 1 && u() < P.naive) { const r = res(op[n - 1], me[n - 1]); if (r !== 0) return { move: beats(r > 0 ? beats(op[n - 1]) : op[n - 1]), how: 'naive' }; }
    // ההרגל האישי שלו (חזק אצל מתחיל)
    if (q.fav >= 0 && u() < q.favP * P.quirk) return { move: q.fav, how: 'quirk' };
    if (n >= 1 && q.cyc && u() < q.cyc * P.quirk) return { move: beats(me[n - 1]), how: 'quirk' };
    if (n >= 1 && q.resp && u() < q.resp * P.quirk) return { move: beats(op[n - 1]), how: 'quirk' };
    if (n >= 1) {
      const r = res(me[n - 1], op[n - 1]), last = me[n - 1];
      let cand = -1;
      if (r > 0 && u() < P.stay) cand = last;
      else if (r < 0 && u() < P.shift) cand = beats(last);
      const triple = n >= 2 && me[n - 2] === last;
      if (cand >= 0 && !(triple && cand === last)) return { move: cand, how: 'habit' };
      if (triple && u() < P.noTriple) w[last] = 0.08;
    }
    return { move: sample(), how: 'gut' };
  }

  // ---------- פריסה ----------
  const CX = [150, 650], CY = 250, CR = 70;
  const IX = [318, 482], IY = 250;
  function buttons(g) {
    if (g.mode === '2p') {
      const out = [];
      for (let side = 0; side < 2; side++) for (let m = 0; m < 3; m++) out.push({ side, m, x: (side ? 515 : 15) + m * 92, y: 488, w: 86, h: 96 });
      return out;
    }
    return [0, 1, 2].map(m => ({ side: 0, m, x: 205 + m * 135, y: 478, w: 120, h: 108 }));
  }
  const KEYS = [
    { Digit1: 0, KeyA: 0, ArrowLeft: 0, Digit2: 1, KeyS: 1, ArrowDown: 1, ArrowUp: 1, Digit3: 2, KeyD: 2, ArrowRight: 2, KeyJ: 0, KeyK: 1, KeyL: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 },
  ];
  const KEYS_2P = [
    { KeyA: 0, KeyS: 1, KeyD: 2, Digit1: 0, Digit2: 1, Digit3: 2 },
    { KeyJ: 0, KeyK: 1, KeyL: 2, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 1, ArrowRight: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 },
  ];

  // ---------- ציור: חפצים ----------
  function drawRock(ctx, s, o) {
    const pts = [1, 0.86, 0.95, 0.8, 0.93, 1, 0.88, 0.97, 0.9];
    ctx.beginPath();
    pts.forEach((r, i) => { const a = i / pts.length * TAU - 0.3; const x = Math.cos(a) * r * s, y = Math.sin(a) * r * s * 0.82; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath();
    const gr = ctx.createRadialGradient(-s * 0.3, -s * 0.35, s * 0.1, 0, 0, s * 1.1);
    gr.addColorStop(0, '#d5dbe2'); gr.addColorStop(0.55, '#9aa3ae'); gr.addColorStop(1, '#5f6874');
    ctx.fillStyle = gr; ctx.fill();
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, s * 0.07); ctx.strokeStyle = '#3e4651'; ctx.stroke();
    ctx.fillStyle = 'rgba(60,68,80,.45)';
    for (const [x, y, r] of [[0.45, 0.25, 0.08], [-0.5, 0.3, 0.06], [0.15, -0.45, 0.05], [0.6, -0.2, 0.05]]) { ctx.beginPath(); ctx.arc(x * s, y * s, r * s, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.ellipse(-s * 0.35, -s * 0.4, s * 0.25, s * 0.1, -0.4, 0, TAU); ctx.fill();
    if (o.face) itemFace(ctx, 0, s * 0.05, s, o.face);
  }
  function drawPaper(ctx, s, o) {
    ctx.save(); ctx.rotate(-0.1);
    const w = s * 1.4, h = s * 1.8, x = -w / 2, y = -h / 2, f = s * 0.38;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w - f, y); ctx.lineTo(x + w, y + f); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
    ctx.fillStyle = '#fbfcff'; ctx.fill();
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, s * 0.06); ctx.strokeStyle = '#7c8aa6'; ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(90,140,230,.45)'; ctx.lineWidth = Math.max(1, s * 0.035);
    for (let i = 1; i < 8; i++) { const yy = y + h * i / 8.5 + s * 0.1; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(240,90,90,.55)'; ctx.beginPath(); ctx.moveTo(x + w * 0.2, y); ctx.lineTo(x + w * 0.2, y + h); ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(x + w - f, y); ctx.lineTo(x + w - f, y + f); ctx.lineTo(x + w, y + f); ctx.closePath();
    ctx.fillStyle = '#dfe5f0'; ctx.fill(); ctx.stroke();
    if (o.face) itemFace(ctx, s * 0.05, 0, s, o.face);
    ctx.restore();
  }
  function drawScissors(ctx, s, o) {
    const open = o.open != null ? o.open : 0.32;
    ctx.save(); ctx.rotate(-0.55);
    for (const sg of [-1, 1]) {
      ctx.save(); ctx.rotate(sg * open);
      ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.1); ctx.lineTo(s * 1.15, -s * 0.03 * sg); ctx.lineTo(s * 0.05, s * 0.12); ctx.closePath();
      const gr = ctx.createLinearGradient(0, -s * 0.1, 0, s * 0.12);
      gr.addColorStop(0, '#f4f7fb'); gr.addColorStop(1, '#8a96a6');
      ctx.fillStyle = gr; ctx.fill();
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.5, s * 0.045); ctx.strokeStyle = '#4b5563'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-s * 0.35, 0); ctx.lineWidth = s * 0.14; ctx.strokeStyle = '#e24c4c'; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-s * 0.62, 0, s * 0.3, s * 0.22, 0, 0, TAU);
      ctx.lineWidth = s * 0.13; ctx.strokeStyle = '#e24c4c'; ctx.stroke();
      ctx.lineWidth = s * 0.04; ctx.strokeStyle = '#9b2323'; ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(0, 0, s * 0.09, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7a5a00'; ctx.lineWidth = Math.max(1, s * 0.03); ctx.stroke();
    ctx.restore();
    if (o.face) itemFace(ctx, -s * 0.35, s * 0.42, s * 0.7, o.face);
  }
  function itemFace(ctx, x, y, s, mood) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#1b1f2a'; ctx.strokeStyle = '#1b1f2a'; ctx.lineWidth = Math.max(1.5, s * 0.06); ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      if (mood === 'sad') { ctx.beginPath(); ctx.moveTo(sx * s * 0.22 - s * 0.07, -s * 0.12); ctx.lineTo(sx * s * 0.22 + s * 0.07, -s * 0.02); ctx.moveTo(sx * s * 0.22 + s * 0.07, -s * 0.12); ctx.lineTo(sx * s * 0.22 - s * 0.07, -s * 0.02); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(sx * s * 0.22, -s * 0.07, s * 0.07, 0, TAU); ctx.fill(); }
    }
    ctx.beginPath();
    if (mood === 'sad') ctx.arc(0, s * 0.22, s * 0.12, Math.PI * 1.15, Math.PI * 1.85);
    else ctx.arc(0, s * 0.06, s * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }
  function drawItem(ctx, m, x, y, s, o) {
    o = o || {};
    ctx.save(); ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    if (o.sx || o.sy) ctx.scale(o.sx || 1, o.sy || 1);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    if (o.shadow !== false) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, s * 1.05, s * 0.8, s * 0.16, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    if (m === ROCK) drawRock(ctx, s, o); else if (m === PAPER) drawPaper(ctx, s, o); else drawScissors(ctx, s, o);
    ctx.restore();
  }

  // ---------- ציור: דמויות ----------
  function eyes(ctx, R, mood, look, t) {
    const ex = R * 0.3, ey = -R * 0.12, er = R * 0.2;
    const blink = mood !== 'dizzy' && mood !== 'happy' && (t % 3.7) < 0.12;
    for (const sx of [-1, 1]) {
      const x = sx * ex;
      if (mood === 'happy') { ctx.strokeStyle = '#1b1f2a'; ctx.lineWidth = R * 0.07; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, ey + er * 0.3, er * 0.7, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); continue; }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, ey, er, blink ? er * 0.15 : er * 1.1, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = R * 0.03; ctx.stroke();
      if (blink) continue;
      if (mood === 'dizzy') {
        ctx.strokeStyle = '#1b1f2a'; ctx.lineWidth = R * 0.04; ctx.beginPath();
        for (let a = 0; a < 9; a += 0.3) { const r = er * 0.08 * a, aa = a + t * 8 * sx; ctx.lineTo(x + Math.cos(aa) * r, ey + Math.sin(aa) * r); }
        ctx.stroke(); continue;
      }
      ctx.fillStyle = '#1b1f2a'; ctx.beginPath(); ctx.arc(x + look * er * 0.4, ey + (mood === 'think' ? -er * 0.4 : er * 0.1), er * 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + look * er * 0.4 - er * 0.18, ey - er * 0.2 + (mood === 'think' ? -er * 0.4 : 0), er * 0.16, 0, TAU); ctx.fill();
      if (mood === 'sad' || mood === 'mad') {
        ctx.strokeStyle = '#1b1f2a'; ctx.lineWidth = R * 0.06; ctx.beginPath();
        const tilt = mood === 'sad' ? -1 : 1;
        ctx.moveTo(x - er, ey - er * 1.35 - tilt * sx * er * 0.3); ctx.lineTo(x + er, ey - er * 1.35 + tilt * sx * er * 0.3); ctx.stroke();
      }
    }
  }
  function mouth(ctx, R, mood, t) {
    ctx.strokeStyle = '#1b1f2a'; ctx.fillStyle = '#5a1d24'; ctx.lineWidth = R * 0.06; ctx.lineCap = 'round';
    const y = R * 0.32;
    ctx.beginPath();
    if (mood === 'happy') { ctx.arc(0, y - R * 0.06, R * 0.24, 0.05 * Math.PI, 0.95 * Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff7f8e'; ctx.beginPath(); ctx.ellipse(0, y + R * 0.1, R * 0.1, R * 0.05, 0, 0, TAU); ctx.fill(); }
    else if (mood === 'sad') { ctx.arc(0, y + R * 0.16, R * 0.16, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
    else if (mood === 'dizzy') { ctx.moveTo(-R * 0.16, y); for (let i = 1; i <= 6; i++) ctx.lineTo(-R * 0.16 + i * R * 0.055, y + (i % 2 ? -1 : 1) * R * 0.04); ctx.stroke(); }
    else if (mood === 'think') { ctx.ellipse(R * 0.1, y, R * 0.07, R * 0.05 + Math.sin(t * 6) * R * 0.01, 0, 0, TAU); ctx.fill(); }
    else if (mood === 'wow') { ctx.ellipse(0, y, R * 0.1, R * 0.13, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
    else { ctx.arc(0, y - R * 0.05, R * 0.15, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
  }
  function blobBody(ctx, R, col, dark, sq) {
    const gr = ctx.createRadialGradient(-R * 0.35, -R * 0.45, R * 0.1, 0, 0, R * 1.1);
    gr.addColorStop(0, GK.U.shade(col, 0.35)); gr.addColorStop(0.6, col); gr.addColorStop(1, dark);
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, R * (1 + sq * 0.5), R * (1 - sq), 0, 0, TAU); ctx.fill();
    ctx.lineWidth = R * 0.05; ctx.strokeStyle = GK.U.shade(dark, -0.35); ctx.stroke();
  }
  function cheeks(ctx, R) { ctx.fillStyle = 'rgba(255,110,130,.35)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * R * 0.52, R * 0.18, R * 0.13, R * 0.08, 0, 0, TAU); ctx.fill(); } }
  // who: 'p0' / 'p1' (שחקנים) או 0..4 (היריבים). face = -1/1: לאן הוא מסתכל
  function drawChar(ctx, who, x, y, R, mood, t, face, bob) {
    ctx.save();
    const hop = mood === 'happy' ? Math.abs(Math.sin(t * 9)) * R * 0.18 : 0;
    const sq = (bob || 0) + (mood === 'happy' ? -Math.abs(Math.sin(t * 9)) * 0.04 : 0) + Math.sin(t * 2.4) * 0.015;
    ctx.translate(x, y - hop);
    if (mood === 'sad') ctx.rotate(face * -0.06);
    if (mood === 'dizzy') ctx.rotate(Math.sin(t * 7) * 0.12);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, R * 1.02 + hop, R * 0.9, R * 0.18, 0, 0, TAU); ctx.fill();
    const look = face * 0.6;
    if (who === 'p0' || who === 'p1') {
      const col = who === 'p0' ? '#ff9f43' : '#4fb6ff', dark = who === 'p0' ? '#c4621a' : '#2066a8';
      blobBody(ctx, R, col, dark, sq);
      if (who === 'p0') {
        // סרט ספורט על הראש
        ctx.fillStyle = '#e6394a'; ctx.beginPath(); ctx.ellipse(0, -R * 0.55, R * 0.86, R * 0.16, 0, Math.PI, TAU); ctx.lineTo(R * 0.86, -R * 0.42); ctx.ellipse(0, -R * 0.42, R * 0.86, R * 0.14, 0, 0, Math.PI, true); ctx.fill();
        ctx.fillRect(-R * 0.82, -R * 0.62, R * 1.64, R * 0.22);
        const tx = -face * R * 0.85;
        ctx.beginPath(); ctx.moveTo(tx, -R * 0.55); ctx.quadraticCurveTo(tx - face * R * 0.35, -R * 0.5 + Math.sin(t * 6) * R * 0.1, tx - face * R * 0.55, -R * 0.25); ctx.lineTo(tx - face * R * 0.4, -R * 0.2); ctx.quadraticCurveTo(tx - face * R * 0.2, -R * 0.4, tx, -R * 0.42); ctx.fill();
      } else {
        // כובע גרב עם פונפון
        ctx.fillStyle = '#7d5cff'; ctx.beginPath(); ctx.ellipse(0, -R * 0.52, R * 0.82, R * 0.55, 0, Math.PI, TAU); ctx.fill();
        ctx.fillStyle = '#5a3fd1'; GK.U.rr(ctx, -R * 0.86, -R * 0.6, R * 1.72, R * 0.22, R * 0.1); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -R * 1.1, R * 0.17, 0, TAU); ctx.fill();
      }
      eyes(ctx, R, mood, look, t); cheeks(ctx, R); mouth(ctx, R, mood, t);
    } else if (who === 0) {
      // לולו הלאמה: צוואר ארוך, אוזניים, פוני מתולתל
      const c = CHARS[0];
      ctx.fillStyle = c.dark; for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * R * 0.45, -R * 0.95); ctx.rotate(s * 0.35 + Math.sin(t * 3 + s) * 0.08); ctx.beginPath(); ctx.ellipse(0, 0, R * 0.13, R * 0.34, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#f6b8c4'; ctx.beginPath(); ctx.ellipse(0, R * 0.04, R * 0.06, R * 0.22, 0, 0, TAU); ctx.fill(); ctx.restore(); ctx.fillStyle = c.dark; }
      ctx.save(); ctx.scale(0.88, 1.12); blobBody(ctx, R, c.col, c.dark, sq); ctx.restore();
      ctx.fillStyle = '#fff6e6'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-R * 0.36 + i * R * 0.18, -R * 0.92 + (i % 2) * R * 0.08, R * 0.17, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#e9cfa3'; ctx.beginPath(); ctx.ellipse(0, R * 0.36, R * 0.38, R * 0.26, 0, 0, TAU); ctx.fill();
      eyes(ctx, R * 0.92, mood, look, t);
      ctx.fillStyle = '#5a3a20'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * R * 0.1, R * 0.28, R * 0.04, R * 0.03, 0, 0, TAU); ctx.fill(); }
      ctx.save(); ctx.translate(0, R * 0.12); mouth(ctx, R * 0.85, mood, t); ctx.restore();
      cheeks(ctx, R);
    } else if (who === 1) {
      // טוסטי: טוסטר עם שתי פרוסות שקופצות
      const c = CHARS[1], pop = Math.max(0, Math.sin(t * 2.2)) * R * 0.18 + (mood === 'happy' ? R * 0.25 : 0);
      for (const s of [-1, 1]) {
        ctx.fillStyle = '#e8b062'; GK.U.rr(ctx, s * R * 0.36 - R * 0.27, -R * 0.95 - pop * (s > 0 ? 1 : 0.7), R * 0.54, R * 0.6, R * 0.2); ctx.fill();
        ctx.fillStyle = '#c47f2e'; GK.U.rr(ctx, s * R * 0.36 - R * 0.27, -R * 0.95 - pop * (s > 0 ? 1 : 0.7), R * 0.54, R * 0.6, R * 0.2); ctx.lineWidth = R * 0.05; ctx.strokeStyle = '#a5651f'; ctx.stroke();
        ctx.fillStyle = '#f7d79a'; GK.U.rr(ctx, s * R * 0.36 - R * 0.19, -R * 0.87 - pop * (s > 0 ? 1 : 0.7), R * 0.38, R * 0.4, R * 0.14); ctx.fill();
      }
      const gr = ctx.createLinearGradient(-R, -R, R, R);
      gr.addColorStop(0, '#f3f6fa'); gr.addColorStop(0.5, c.col); gr.addColorStop(1, c.dark);
      ctx.fillStyle = gr; GK.U.rr(ctx, -R * 0.95, -R * 0.62 + sq * R, R * 1.9, R * 1.55 - sq * R, R * 0.3); ctx.fill();
      ctx.lineWidth = R * 0.05; ctx.strokeStyle = '#56606d'; ctx.stroke();
      ctx.fillStyle = '#1b1f2a'; ctx.fillRect(-R * 0.75, -R * 0.62, R * 0.6, R * 0.06); ctx.fillRect(R * 0.15, -R * 0.62, R * 0.6, R * 0.06);
      ctx.fillStyle = '#56606d'; GK.U.rr(ctx, -face * R * 0.95 - R * 0.1, -R * 0.1, R * 0.2, R * 0.12, R * 0.04); ctx.fill();
      ctx.fillStyle = '#bfefff'; GK.U.rr(ctx, -R * 0.68, -R * 0.42, R * 1.36, R * 0.62, R * 0.16); ctx.fill(); ctx.lineWidth = R * 0.06; ctx.strokeStyle = '#2b3240'; ctx.stroke();
      ctx.save(); ctx.translate(0, -R * 0.05); ctx.scale(0.85, 0.75);
      eyes(ctx, R, mood, look, t); ctx.restore();
      ctx.fillStyle = mood === 'sad' || mood === 'dizzy' ? '#ff5d5d' : '#5dffb0';
      for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.5 + 0.5 * ((Math.floor(t * 4) + i) % 2); ctx.beginPath(); ctx.arc(-R * 0.45 + i * R * 0.3, R * 0.55, R * 0.06, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(0, R * 0.05); mouth(ctx, R * 0.8, mood, t); ctx.restore();
    } else if (who === 2) {
      // קפטן מלפפון: מלפפון עם כובע פיראטים ורטייה
      const c = CHARS[2];
      ctx.save(); ctx.scale(0.72, 1.18); blobBody(ctx, R, c.col, c.dark, sq); ctx.restore();
      ctx.fillStyle = 'rgba(40,100,30,.5)'; for (const [a, b] of [[-0.4, -0.2], [0.35, 0.05], [-0.25, 0.6], [0.4, 0.65], [0.1, -0.55], [-0.5, 0.25]]) { ctx.beginPath(); ctx.arc(a * R, b * R, R * 0.06, 0, TAU); ctx.fill(); }
      eyes(ctx, R * 0.85, mood, look, t);
      ctx.fillStyle = '#1b1f2a'; ctx.beginPath(); ctx.ellipse(face * R * 0.26, -R * 0.1, R * 0.2, R * 0.19, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#1b1f2a'; ctx.lineWidth = R * 0.04; ctx.beginPath(); ctx.moveTo(-R * 0.7, -R * 0.45); ctx.lineTo(face * R * 0.26, -R * 0.1); ctx.lineTo(R * 0.7, -R * 0.38); ctx.stroke();
      ctx.save(); ctx.translate(0, -R * 1.0); ctx.rotate(Math.sin(t * 2) * 0.05);
      ctx.fillStyle = '#26232e'; ctx.beginPath(); ctx.moveTo(-R * 0.85, R * 0.15); ctx.quadraticCurveTo(0, -R * 0.75, R * 0.85, R * 0.15); ctx.quadraticCurveTo(0, -R * 0.05, -R * 0.85, R * 0.15); ctx.fill();
      ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = R * 0.05; ctx.beginPath(); ctx.moveTo(-R * 0.7, R * 0.08); ctx.quadraticCurveTo(0, -R * 0.1, R * 0.7, R * 0.08); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -R * 0.25, R * 0.1, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(0, R * 0.08); mouth(ctx, R * 0.85, mood, t); ctx.restore();
    } else if (who === 3) {
      // סבתא דיסקו: שיער לבן מתולתל, משקפי שמש ורודים, כדור דיסקו
      const c = CHARS[3];
      blobBody(ctx, R, c.col, c.dark, sq);
      ctx.fillStyle = '#f4f1fb'; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i * 0.11); ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.85, Math.sin(a) * R * 0.85 - R * 0.05, R * 0.24, 0, TAU); ctx.fill(); }
      ctx.beginPath(); ctx.arc(0, -R * 1.05, R * 0.3, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(0, -R * 0.1);
      const glow = mood === 'happy' ? '#ff4fd8' : '#ff79c9';
      for (const s of [-1, 1]) { ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(s * R * 0.32, 0, R * 0.27, R * 0.2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a1033'; ctx.beginPath(); ctx.ellipse(s * R * 0.32, 0, R * 0.2, R * 0.14, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(s * R * 0.32 - R * 0.07, -R * 0.05, R * 0.07, R * 0.03, -0.4, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = glow; ctx.lineWidth = R * 0.05; ctx.beginPath(); ctx.moveTo(-R * 0.06, 0); ctx.lineTo(R * 0.06, 0); ctx.stroke();
      if (mood === 'dizzy') { g2dStars(ctx, R, t); }
      ctx.restore();
      cheeks(ctx, R); mouth(ctx, R, mood, t);
      // עגיל כדור דיסקו
      const ex = -face * R * 0.95, ey = R * 0.2 + Math.sin(t * 3) * R * 0.03;
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = R * 0.02; ctx.beginPath(); ctx.moveTo(ex, ey - R * 0.2); ctx.lineTo(ex, ey - R * 0.1); ctx.stroke();
      ctx.fillStyle = '#c9d2e3'; ctx.beginPath(); ctx.arc(ex, ey, R * 0.11, 0, TAU); ctx.fill();
      ctx.fillStyle = ['#fff', '#7ee8ff', '#ff9bf0'][Math.floor(t * 5) % 3]; ctx.fillRect(ex - R * 0.05, ey - R * 0.05, R * 0.05, R * 0.05);
    } else {
      // מלך הגבינה: משולש גבינה עם חורים, כתר וגלימה
      const c = CHARS[4];
      ctx.fillStyle = '#c0283a'; ctx.beginPath(); ctx.moveTo(-R * 0.7, -R * 0.3); ctx.quadraticCurveTo(-R * 1.25, R * 0.5, -R * 1.05, R * 0.95); ctx.lineTo(R * 1.05, R * 0.95); ctx.quadraticCurveTo(R * 1.25, R * 0.5, R * 0.7, -R * 0.3); ctx.fill();
      ctx.save(); ctx.scale(1, 1 - sq);
      ctx.beginPath(); ctx.moveTo(-R * 0.95, R * 0.9); ctx.lineTo(R * 0.95, R * 0.9); ctx.lineTo(R * 0.85, -R * 0.55); ctx.quadraticCurveTo(0, -R * 0.95, -R * 0.85, -R * 0.55); ctx.closePath();
      const gr = ctx.createLinearGradient(0, -R, 0, R);
      gr.addColorStop(0, '#fff09a'); gr.addColorStop(0.5, c.col); gr.addColorStop(1, c.dark);
      ctx.fillStyle = gr; ctx.fill(); ctx.lineJoin = 'round'; ctx.lineWidth = R * 0.05; ctx.strokeStyle = '#9a6d00'; ctx.stroke();
      ctx.fillStyle = 'rgba(190,130,0,.55)'; for (const [a, b, r] of [[-0.6, 0.55, 0.13], [0.62, 0.4, 0.1], [0.5, -0.4, 0.08], [-0.55, -0.35, 0.07], [0.15, 0.7, 0.07]]) { ctx.beginPath(); ctx.arc(a * R, b * R, r * R, 0, TAU); ctx.fill(); }
      ctx.restore();
      ctx.save(); ctx.translate(0, -R * 0.98);
      ctx.fillStyle = '#ffcf3a'; ctx.beginPath(); ctx.moveTo(-R * 0.45, R * 0.18); ctx.lineTo(-R * 0.45, -R * 0.12); ctx.lineTo(-R * 0.22, R * 0.04); ctx.lineTo(0, -R * 0.22); ctx.lineTo(R * 0.22, R * 0.04); ctx.lineTo(R * 0.45, -R * 0.12); ctx.lineTo(R * 0.45, R * 0.18); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a67800'; ctx.lineWidth = R * 0.03; ctx.stroke();
      ctx.fillStyle = '#e6394a'; ctx.beginPath(); ctx.arc(0, R * 0.06, R * 0.06, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4fd1c5'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * R * 0.28, R * 0.08, R * 0.045, 0, TAU); ctx.fill(); }
      ctx.restore();
      eyes(ctx, R * 0.9, mood === 'idle' ? 'mad' : mood, look, t);
      ctx.strokeStyle = '#6b4a00'; ctx.lineWidth = R * 0.07; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-R * 0.08, R * 0.2); ctx.quadraticCurveTo(-R * 0.3, R * 0.12, -R * 0.42, R * 0.26); ctx.moveTo(R * 0.08, R * 0.2); ctx.quadraticCurveTo(R * 0.3, R * 0.12, R * 0.42, R * 0.26); ctx.stroke();
      ctx.save(); ctx.translate(0, R * 0.1); mouth(ctx, R * 0.8, mood, t); ctx.restore();
    }
    if (mood === 'dizzy') g2dStars(ctx, R, t);
    if (mood === 'sad') { ctx.fillStyle = 'rgba(120,190,255,.9)'; const k = (t * 1.5) % 1; ctx.beginPath(); ctx.ellipse(R * 0.3, -R * 0.05 + k * R * 0.5, R * 0.05, R * 0.08, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function g2dStars(ctx, R, t) {
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + i * TAU / 3, x = Math.cos(a) * R * 0.7, y = -R * 1.15 + Math.sin(a) * R * 0.18;
      ctx.fillStyle = '#ffe066'; ctx.beginPath();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? R * 0.05 : R * 0.12, b = k * Math.PI / 5 - Math.PI / 2; ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); }
      ctx.fill();
    }
  }
  function fist(ctx, x, y, R, col, face) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = col; ctx.strokeStyle = GK.U.shade(col, -0.45); ctx.lineWidth = R * 0.08;
    ctx.beginPath(); ctx.ellipse(0, 0, R * 0.5, R * 0.42, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); for (let i = -1; i <= 1; i++) { ctx.moveTo(face * R * 0.18, i * R * 0.15); ctx.lineTo(face * R * 0.42, i * R * 0.15); } ctx.stroke();
    ctx.restore();
  }
  function bubble(g, ctx, x, y, s, o) {
    o = o || {};
    ctx.save();
    ctx.font = '800 ' + (o.size || 17) + 'px Heebo, Arial, sans-serif';
    const w = Math.min(o.maxW || 300, ctx.measureText(s).width + 28), h = (o.size || 17) + 20;
    const bx = Math.max(6, Math.min(W - 6 - w, x - w / 2));
    ctx.fillStyle = o.bg || '#fff'; GK.U.rr(ctx, bx, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 9, y + h / 2 - 2); ctx.lineTo(x + (o.tail || 0), y + h / 2 + 13); ctx.lineTo(x + 9, y + h / 2 - 2); ctx.fill();
    ctx.restore();
    g.text(ctx, s, bx + w / 2, y + 1, { size: o.size || 17, weight: 800, color: o.color || '#20263a', maxW: w - 18 });
  }
  function drawArena(ctx, w, h, t, glow) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#2a1450'); bg.addColorStop(0.55, '#431b6b'); bg.addColorStop(1, '#1a0d33');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    // קהל: עיגולים מקפצים
    const crowdY = h * 0.36;
    for (let row = 0; row < 3; row++) for (let i = 0; i < 26; i++) {
      const x = (i + (row % 2) * 0.5) * w / 25, y = crowdY - row * h * 0.07 + Math.sin(t * (3 + (i % 3)) + i * 1.7) * 3 * (glow || 1);
      ctx.fillStyle = ['#5d2c8c', '#6a3299', '#4c2275'][(i + row) % 3];
      ctx.beginPath(); ctx.arc(x, y, h * 0.035, 0, TAU); ctx.fill();
      ctx.fillRect(x - h * 0.033, y, h * 0.066, h * 0.06);
    }
    // זרקורים
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [sx, a] of [[0.1, 0.35], [0.9, -0.35], [0.5, Math.sin(t * 0.7) * 0.25]]) {
      ctx.save(); ctx.translate(sx * w, -10); ctx.rotate(a + Math.sin(t * 0.9 + sx * 5) * 0.08);
      const gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(255,240,200,.22)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.lineTo(w * 0.16, h); ctx.lineTo(-w * 0.16, h); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    // במה
    const fy = h * 0.6;
    const fl = ctx.createLinearGradient(0, fy, 0, h);
    fl.addColorStop(0, '#e08a3c'); fl.addColorStop(1, '#8c4a1c');
    ctx.fillStyle = fl; ctx.beginPath(); ctx.moveTo(-20, h); ctx.lineTo(w * 0.04, fy); ctx.lineTo(w * 0.96, fy); ctx.lineTo(w + 20, h); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) { const y = fy + (h - fy) * (i / 6) ** 1.4; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.fillStyle = '#ffd34d'; ctx.fillRect(w * 0.04, fy - 4, w * 0.92, 6);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(w / 2, fy + (h - fy) * 0.35, w * 0.2, (h - fy) * 0.18, 0, 0, TAU); ctx.stroke();
  }

  // ---------- זרימת המשחק ----------
  function oppIdOf(g) { return g.mode === '2p' ? 'p1' : g.s.opp; }
  function newMatch(g) {
    const S = g.s;
    S.wins = [0, 0]; S.hist = [[], []]; S.round = 0; S.lastRes = null;
    S.moods = ['idle', 'idle'];
    if (g.mode !== '2p') {
      const c = CHARS[S.opp];
      const sk = Math.min(1, (window.HumanBot ? HumanBot.Human.SKILLS[g.diff] : [0.2, 0.55, 0.9][g.diff]) + c.plus);
      S.cpu = newMind(sk, 1000 + S.opp * 77 + S.tries * 13 + ((Math.random() * 1e6) | 0), c);
      S.phase = 'intro'; S.pt = 0;
    } else { S.phase = 'pick'; S.pt = 0; newRound(g); }
  }
  function newRound(g) {
    const S = g.s;
    S.pick = [-1, -1]; S.reveal = null; S.phase = 'pick'; S.pt = 0; S.how = null;
    S.moods = ['idle', 'idle'];
    S.botPlan = [null, null];
    if (g.mode !== '2p') {
      const r = think(S.cpu, S.hist[1], S.hist[0]);
      S.cpuPick = r.move; S.how = r.how;
      S.cpuReadyAt = S.t + S.cpu.H.ponder(3, { base: 0.35, max: 1.9 });
      S.moods[1] = 'think';
    }
  }
  function choose(g, side, m) {
    const S = g.s;
    if (g.mode !== '2p' && side !== 0) return;
    // לפני הספירה בוחרים פעם אחת; בזמן "אבן... נייר... מספריים!" אפשר עוד להחליף עד הרגע האחרון
    if (S.phase === 'pick') { if (S.pick[side] >= 0) return; }
    else if (S.phase !== 'shake' || S.pt >= CHANT - 2 || S.pick[side] === m) return;
    S.pick[side] = m;
    g.sfx('pop', { p: 0.9 + side * 0.15 });
    const b = buttons(g).find(q => q.side === side && q.m === m);
    if (b) g.burst(b.x + b.w / 2, b.y + b.h / 2, { n: 10, color: ['#fff', '#ffd34d'], speed: 3, life: 24, size: 4 });
  }
  function startShake(g) {
    const S = g.s;
    S.phase = 'shake'; S.pt = 0; S.moods = ['idle', 'idle'];
    S.hand = g.mode === '2p' ? null : Object.assign(handPlan(S.cpu, S.cpuPick), {});
    if (S.hand) S.hand.at = Math.round(CHANT - S.hand.lead * 60);   // הפריים שבו היד שלו מתחילה להיפתח
  }
  function doReveal(g) {
    const S = g.s, a = S.pick[0], b = S.pick[1], r = res(a, b);
    S.phase = 'reveal'; S.pt = 0;
    S.reveal = { a, b, r };
    if (S.hand && S.hand.feint && S.hand.at < CHANT && r < 0) S.fooled = 80;
    S.hist[0].push(a); S.hist[1].push(b); S.round++;
    if (r === 0) {
      S.moods = ['wow', 'wow'];
      g.sfx('bounce'); g.float(400, 175, g.t('tie'), { color: '#fff', size: 30, life: 70 });
      if (g.mode !== '2p') g.score += 10;
      return;
    }
    const wi = r > 0 ? 0 : 1, wm = r > 0 ? a : b;
    S.wins[wi]++;
    S.moods[wi] = 'happy'; S.moods[1 - wi] = 'sad';
    S.lastRes = wi;
    if (g.mode !== '2p') {
      if (wi === 0) { const pts = 50 + S.opp * 15; g.score += pts; g.after(0.45, () => g.float(CX[0], CY - 110, '+' + pts, { color: '#ffd34d', size: 30 })); }
      else if (S.how === 'read' && S.cpu.H.skill > 0.5) S.gotcha = 70;
    }
  }
  function endMatch(g) {
    const S = g.s, wi = S.wins[0] >= WIN_AT ? 0 : 1;
    S.phase = 'matchEnd'; S.pt = 0; S.matchWinner = wi;
    S.moods[wi] = 'happy'; S.moods[1 - wi] = 'dizzy';
    if (g.mode === '2p') { S.tally[wi]++; g.sfx('win'); confetti(g, CX[wi]); return; }
    if (wi === 0) {
      const pts = 200 * (S.opp + 1);
      g.score += pts; S.beaten = S.opp + 1;
      g.sfx('power'); confetti(g, CX[0]);
      g.after(0.3, () => g.float(CX[0], CY - 120, '+' + pts, { color: '#ffd34d', size: 36, life: 80 }));
    } else { S.hearts--; g.sfx('lose'); g.shake(8); }
  }
  function confetti(g, x) {
    g.burst(x, CY - 40, { n: 50, color: ['#ffd34d', '#ff5ea8', '#4fd1c5', '#7d5cff', '#fff'], speed: 7, life: 70, size: 7, gravity: 0.15, shape: 'square', spread: Math.PI * 1.2, dir: -Math.PI / 2 });
  }
  function afterMatch(g) {
    const S = g.s;
    if (g.mode === '2p') {
      const wi = S.matchWinner;
      g.end({ winner: g.t(wi ? 'p2' : 'p1'), score: null, text: S.wins[0] + ' : ' + S.wins[1] + '   (🏆 ' + S.tally[0] + ' : ' + S.tally[1] + ')' });
      return;
    }
    if (S.matchWinner === 0) {
      if (S.opp >= NOPP - 1) {
        g.score += 500 + S.hearts * 250;
        g.end({ result: 'win', title: g.t('champ'), text: g.t('champText'), score: g.score });
        return;
      }
      S.opp++; S.tries = 0;
    } else {
      if (S.hearts <= 0) { g.end({ result: 'lose', text: g.t('outText', { n: S.opp + 1 }), score: g.score }); return; }
      S.tries++;
    }
    newMatch(g);
  }
  function canAct(g) { return g.state === 'play' && (g.s.phase === 'pick' || (g.s.phase === 'shake' && g.s.pt < CHANT - 2)); }

  function stepGame(g) {
    const S = g.s;
    S.t += 1 / 60; S.pt++;
    if (S.gotcha > 0) S.gotcha--;
    if (S.fooled > 0) S.fooled--;
    if (S.phase === 'intro') {
      if (S.pt === 1) g.sfx('whoosh');
      if (S.pt > 150 || (S.pt > 25 && S.skip)) { S.skip = false; newRound(g); }
    } else if (S.phase === 'pick') {
      if (g.mode !== '2p' && S.pick[1] < 0 && S.t >= S.cpuReadyAt) { S.pick[1] = S.cpuPick; S.moods[1] = 'idle'; g.sfx('tick'); }
      if (S.pick[0] >= 0 && S.pick[1] >= 0) startShake(g);
    } else if (S.phase === 'shake') {
      if (S.pt % BEAT === 1) g.sfx('move', { p: 1 + Math.floor(S.pt / BEAT) * 0.2 });
      if (S.hand && S.pt === S.hand.at) g.sfx('tick', { p: 1.4 });
      if (S.pt >= CHANT) doReveal(g);
    } else if (S.phase === 'reveal') {
      const R = S.reveal;
      if (S.pt === 16 && R.r !== 0) {
        const wm = R.r > 0 ? R.a : R.b, li = R.r > 0 ? 1 : 0;
        g.sfx(wm === ROCK ? 'hit' : wm === PAPER ? 'whoosh' : 'break');
        g.shake(wm === ROCK ? 9 : 4);
        g.burst(IX[li], IY, { n: 22, color: wm === ROCK ? ['#9aa3ae', '#d5dbe2', '#ffe066'] : wm === PAPER ? ['#fff', '#cfe0ff'] : ['#fff', '#e24c4c', '#ffe066'], speed: 5, life: 40, size: 6 });
      }
      if (S.pt === 16 && R.r !== 0) g.sfx(R.r > 0 ? 'score' : 'error');
      if (S.pt >= 105) { if (S.wins[0] >= WIN_AT || S.wins[1] >= WIN_AT) endMatch(g); else newRound(g); }
    } else if (S.phase === 'matchEnd') {
      if (S.pt >= 150) afterMatch(g);
    }
  }

  // ---------- ציור המשחק ----------
  function nameOf(g, who) { return who === 'p0' ? (g.mode === '2p' ? g.t('p1') : g.t('you')) : who === 'p1' ? g.t('p2') : g.t('n' + who); }
  function drawHeader(g, ctx, S) {
    const opp = oppIdOf(g);
    for (let side = 0; side < 2; side++) {
      const who = side ? opp : 'p0', x = CX[side];
      ctx.fillStyle = 'rgba(10,4,26,.55)'; GK.U.rr(ctx, x - 130, 10, 260, 78, 18); ctx.fill();
      ctx.strokeStyle = side ? (g.mode === '2p' ? '#4fb6ff' : CHARS[opp].col) : '#ff9f43'; ctx.lineWidth = 2; ctx.stroke();
      g.text(ctx, nameOf(g, who), x, 32, { size: 21, weight: 900, color: '#fff', maxW: 240 });
      for (let i = 0; i < WIN_AT; i++) {
        const px = x + (i - 1) * 34, on = i < S.wins[side];
        ctx.save(); ctx.translate(px, 64);
        ctx.fillStyle = on ? '#ffd34d' : 'rgba(255,255,255,.18)'; ctx.beginPath();
        for (let k = 0; k < 10; k++) { const r = k % 2 ? 6 : 13, b = k * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(b) * r, Math.sin(b) * r); }
        ctx.fill();
        if (on) { ctx.strokeStyle = '#a07000'; ctx.lineWidth = 1.5; ctx.stroke(); }
        ctx.restore();
      }
    }
    // באמצע: מספר היריב / הסבב
    ctx.fillStyle = 'rgba(10,4,26,.55)'; GK.U.rr(ctx, 318, 18, 164, 62, 16); ctx.fill();
    g.text(ctx, 'VS', 400, 40, { size: 26, weight: 900, color: '#ff5ea8', stroke: '#2a0f40', strokeW: 5, dir: 'ltr' });
    const sub = g.mode === '2p' ? g.t('firstTo') : (S.opp === NOPP - 1 ? g.t('final') : g.t('rivalN', { n: S.opp + 1 }));
    g.text(ctx, sub, 400, 66, { size: 13, weight: 800, color: '#ffe9a8', maxW: 150 });
  }
  function drawHistory(g, ctx, S) {
    // רצועת המהלכים: 8 המהלכים האחרונים של כל צד, הכי חדש קרוב לאמצע
    const n = S.hist[0].length, show = Math.min(8, n);
    for (let side = 0; side < 2; side++) {
      const x0 = CX[side], y = 360;
      ctx.fillStyle = 'rgba(10,4,26,.4)'; GK.U.rr(ctx, x0 - 132, y - 19, 264, 38, 19); ctx.fill();
      for (let k = 0; k < show; k++) {
        const i = n - 1 - k, m = S.hist[side][i], r = res(m, S.hist[1 - side][i]);
        const x = side === 0 ? x0 + 112 - k * 32 : x0 - 112 + k * 32;
        ctx.fillStyle = r > 0 ? 'rgba(90,220,140,.45)' : r < 0 ? 'rgba(255,90,110,.35)' : 'rgba(255,255,255,.15)';
        ctx.beginPath(); ctx.arc(x, y, 14, 0, TAU); ctx.fill();
        drawItem(ctx, m, x, y, 8.5, { shadow: false, alpha: 1 - k * 0.08 });
      }
    }
  }
  function drawButtons(g, ctx, S, t) {
    const bs = buttons(g);
    const hide2p = g.mode === '2p';
    for (const b of bs) {
      const picked = S.pick[b.side] >= 0, mine = S.pick[b.side] === b.m;
      const active = (S.phase === 'pick' && !picked) || (S.phase === 'shake' && S.pt < CHANT - 2);
      const hover = active && g.ptr.over && g.ptr.x >= b.x && g.ptr.x <= b.x + b.w && g.ptr.y >= b.y && g.ptr.y <= b.y + b.h;
      const lift = hover ? -4 : 0;
      ctx.save();
      ctx.globalAlpha = active ? (picked && !mine && !hide2p ? 0.8 : 1) : (mine && !hide2p ? 1 : 0.45);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; GK.U.rr(ctx, b.x + 2, b.y + 6, b.w, b.h, 18); ctx.fill();
      const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
      const base = b.side ? '#2f6fb3' : (g.mode === '2p' ? '#c4621a' : '#6a35b5');
      gr.addColorStop(0, GK.U.shade(base, 0.3)); gr.addColorStop(1, base);
      ctx.fillStyle = gr; GK.U.rr(ctx, b.x, b.y + lift, b.w, b.h, 18); ctx.fill();
      ctx.lineWidth = mine && !hide2p ? 4 : 2; ctx.strokeStyle = mine && !hide2p ? '#ffd34d' : 'rgba(255,255,255,.35)'; ctx.stroke();
      const s = b.w * 0.2;
      const wob = hover ? Math.sin(t * 10) * 0.08 : 0;
      drawItem(ctx, b.m, b.x + b.w / 2, b.y + lift + b.h * 0.4, s, { shadow: false, rot: wob });
      const keyHint = g.mode === '2p' ? (b.side ? 'JKL' : 'ASD')[b.m] : String(b.m + 1);
      if (!g.touch) {
        ctx.fillStyle = 'rgba(0,0,0,.4)'; GK.U.rr(ctx, b.x + 6, b.y + lift + 6, 22, 22, 6); ctx.fill();
        g.text(ctx, keyHint, b.x + 17, b.y + lift + 18, { size: 14, weight: 900, color: '#fff', dir: 'ltr' });
      }
      g.text(ctx, g.t(MOVE_KEY[b.m]), b.x + b.w / 2, b.y + lift + b.h - 16, { size: b.w > 100 ? 18 : 15, weight: 900, color: '#fff', maxW: b.w - 8 });
      ctx.restore();
    }
    if (g.mode === '2p') {
      for (let side = 0; side < 2; side++) {
        if (S.phase !== 'pick') continue;
        const x = side ? 653 : 147;
        g.text(ctx, S.pick[side] >= 0 ? g.t('picked') : g.t('pick'), x, 470, { size: 17, weight: 900, color: S.pick[side] >= 0 ? '#7dffb0' : '#fff', alpha: S.pick[side] >= 0 ? 1 : 0.7 + 0.3 * Math.sin(t * 6), maxW: 270 });
      }
    }
  }
  function drawCenter(g, ctx, S, t, alpha) {
    const opp = oppIdOf(g);
    const handCol = ['#ffb877', g.mode === '2p' ? '#86c9ff' : CHARS[opp].col];
    if (S.phase === 'pick' || S.phase === 'shake') {
      for (let side = 0; side < 2; side++) {
        const f = side ? -1 : 1;
        let y = IY + 20;
        if (S.phase === 'shake') { const k = ((S.pt + alpha) % BEAT) / BEAT; y = IY + 20 - Math.sin(k * Math.PI) * 55; }
        else if (S.pick[side] >= 0) y = IY + 20 + Math.sin(t * 5 + side) * 3;
        else y = IY + 20 + Math.sin(t * 3 + side) * 6;
        const hd = side === 1 && S.phase === 'shake' && S.hand && S.pt >= S.hand.at ? Math.min(1, (S.pt + alpha - S.hand.at) / 8) : 0;
        if (hd > 0) {
          // היד שלו כבר נפתחת — מי ששם לב יכול עוד להחליף!
          const hx = IX[side] - f * 30;
          ctx.save(); ctx.globalAlpha = 0.35 * hd; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, y, 52, 0, TAU); ctx.fill(); ctx.restore();
          drawItem(ctx, S.hand.shown, hx, y, 34 * g.ease.back(hd), { shadow: false, rot: Math.sin(t * 20) * 0.08 });
        } else fist(ctx, IX[side] - f * 30, y, 60, handCol[side], f);
      }
      if (S.phase === 'shake') {
        const beat = Math.min(2, Math.floor(S.pt / BEAT)), k = (S.pt % BEAT) / BEAT;
        g.text(ctx, g.t(MOVE_KEY[beat]) + '!', 400, 150, { size: 40 + (1 - k) * 18, weight: 900, color: ['#ffd34d', '#ff5ea8', '#4fd1c5'][beat], stroke: '#2a0f40', strokeW: 7 });
      }
      if (S.phase === 'shake' && g.mode !== '2p') drawItem(ctx, S.pick[0], 400, 205, 16, { shadow: false, alpha: 0.9 });
      if (S.phase === 'shake') { /* כבר צויר */ } else if (g.mode !== '2p') {
        if (S.pick[0] < 0) g.text(ctx, g.t('pick'), 400, 150, { size: 34, weight: 900, color: '#fff', stroke: '#2a0f40', strokeW: 6, alpha: 0.75 + 0.25 * Math.sin(t * 5) });
        else { const sel = S.pick[0]; drawItem(ctx, sel, 400, 158, 18, { shadow: false, alpha: 0.85 }); }
      } else g.text(ctx, g.t('secret'), 400, 150, { size: 30, weight: 900, color: '#fff', stroke: '#2a0f40', strokeW: 6 });
    } else if (S.phase === 'reveal' || S.phase === 'matchEnd') {
      const R = S.reveal;
      if (!R) return;
      const pt = S.pt + alpha, pop = Math.min(1, pt / 12), e = g.ease.back(pop);
      const k = S.phase === 'matchEnd' ? 1 : Math.max(0, Math.min(1, (pt - 10) / 8));
      const wi = R.r > 0 ? 0 : R.r < 0 ? 1 : -1;
      const ms = [R.a, R.b];
      if (S.phase === 'matchEnd') {
        // הסיבוב האחרון נשאר על המסך, קטן יותר
        for (let side = 0; side < 2; side++) drawItem(ctx, ms[side], IX[side], IY, 30, { alpha: side === wi ? 1 : 0.4, face: side === wi ? 'happy' : 'sad' });
        return;
      }
      for (let side = 0; side < 2; side++) {
        const m = ms[side], f = side ? -1 : 1;
        let x = IX[side], y = IY, o = { face: pt > 18 ? (wi === side ? 'happy' : wi === -1 ? null : 'sad') : null };
        let sc = 46 * e;
        if (wi === -1) { const b = Math.sin(Math.min(1, pt / 22) * Math.PI); x += f * b * 50; o.rot = f * b * 0.2; }
        else if (side === wi) {
          // המנצח קופץ על המפסיד
          const lunge = Math.sin(Math.min(1, k) * Math.PI * 0.5) * (pt < 30 ? 1 : Math.max(0, 1 - (pt - 30) / 20));
          x += f * lunge * (m === PAPER ? 150 : 95);
          if (m === ROCK) y -= Math.sin(Math.min(1, pt / 16) * Math.PI) * 70;
          if (m === SCISSORS) o.open = 0.35 * Math.abs(Math.cos(pt * 0.5));
          o.rot = f * lunge * 0.25;
        } else {
          const hit = Math.max(0, Math.min(1, (pt - 16) / 10));
          const wm = ms[1 - side];
          if (wm === ROCK) { o.sy = 1 - hit * 0.55; o.sx = 1 + hit * 0.35; y += hit * 22; }
          else if (wm === SCISSORS) {
            // הנייר נחתך לשניים ונופל
            if (hit > 0) {
              const fall = Math.max(0, pt - 16);
              for (const s of [-1, 1]) {
                ctx.save(); ctx.translate(x + s * fall * 1.2, y + fall * fall * 0.04); ctx.rotate(s * fall * 0.02);
                ctx.beginPath(); ctx.rect(s > 0 ? 0 : -200, -200, 200, 400); ctx.clip();
                drawItem(ctx, m, 0, 0, sc, { shadow: false, face: 'sad' }); ctx.restore();
              }
              continue;
            }
          } else if (wm === PAPER) { sc *= 1 - hit * 0.35; o.alpha = 1 - hit * 0.5; }
        }
        drawItem(ctx, m, x, y, sc, o);
      }
      // הנייר המנצח מכסה את האבן (מצויר שוב מלמעלה)
      if (wi >= 0 && ms[wi] === PAPER && k > 0.5) {
        const f = wi ? -1 : 1, lunge = pt < 30 ? 1 : Math.max(0, 1 - (pt - 30) / 20);
        drawItem(ctx, PAPER, IX[wi] + f * lunge * 150, IY, 46, { face: pt > 18 ? 'happy' : null, rot: f * lunge * 0.25 });
      }
      if (pt > 14) {
        const msg = wi === -1 ? '' : g.t('b' + ms[wi]);
        if (msg) g.text(ctx, msg, 400, 150, { size: 32, weight: 900, color: wi === 0 ? '#7dffb0' : (g.mode === '2p' ? '#86c9ff' : '#ff8a9a'), stroke: '#2a0f40', strokeW: 6, alpha: Math.min(1, (pt - 14) / 8), maxW: 560 });
      }
    }
  }
  function drawScene(g, ctx, alpha) {
    const S = g.s, t = S.t + alpha / 60;
    drawArena(ctx, W, H, t, S.phase === 'matchEnd' ? 3 : 1);
    const opp = oppIdOf(g);
    if (S.phase === 'intro') {
      const k = Math.min(1, (S.pt + alpha) / 30), e = g.ease.back(k);
      drawChar(ctx, 'p0', lerp(-120, CX[0], e), CY, CR, 'idle', t, 1);
      drawChar(ctx, opp, lerp(W + 140, CX[1], e), CY, CR * 1.25, 'idle', t, -1);
      ctx.save(); ctx.globalAlpha = Math.min(1, S.pt / 20);
      ctx.fillStyle = 'rgba(10,4,26,.6)'; GK.U.rr(ctx, 230, 396, 340, 70, 20); ctx.fill();
      ctx.restore();
      const vs = Math.max(0, Math.min(1, (S.pt - 15) / 15));
      g.text(ctx, 'VS', 400, 250, { size: 40 + 70 * g.ease.elastic(vs), weight: 900, color: '#ff5ea8', stroke: '#fff', strokeW: 6, alpha: vs, dir: 'ltr' });
      g.text(ctx, g.t('n' + opp), 400, 420, { size: 30, weight: 900, color: CHARS[opp].col, stroke: '#2a0f40', strokeW: 6, alpha: Math.min(1, S.pt / 20), maxW: 330 });
      g.text(ctx, S.tries ? g.t('rematch', { n: S.hearts }) : g.t('rivalN', { n: opp + 1 }), 400, 450, { size: 16, weight: 800, color: '#ffe9a8', alpha: Math.min(1, S.pt / 20), maxW: 330 });
      if (S.pt > 30) bubble(g, ctx, CX[1] - 40, CY - 150, g.t('q' + opp), { size: 17, maxW: 420, tail: 20 });
      if (S.pt > 40) g.text(ctx, g.t('tap'), 400, 540, { size: 18, weight: 800, color: '#fff', alpha: 0.5 + 0.5 * Math.sin(t * 5) });
      return;
    }
    drawHeader(g, ctx, S);
    drawChar(ctx, 'p0', CX[0], CY, CR, S.moods[0], t, 1);
    drawChar(ctx, opp, CX[1], CY, g.mode === '2p' ? CR : CR * 1.1, S.moods[1], t + 1.3, -1);
    drawHistory(g, ctx, S);
    drawCenter(g, ctx, S, t, alpha);
    if (g.mode !== '2p' && S.phase === 'pick' && S.pick[1] < 0) {
      const dots = '.'.repeat(1 + Math.floor(t * 3) % 3);
      bubble(g, ctx, CX[1] - 30, CY - 118, dots, { size: 22, tail: 10 });
    } else if (g.mode !== '2p' && S.phase === 'pick') {
      bubble(g, ctx, CX[1] - 30, CY - 118, '✓', { size: 22, tail: 10, color: '#1f9a55' });
    }
    if (S.fooled > 0 && S.phase === 'reveal') bubble(g, ctx, CX[1] - 20, CY - 118, g.t('fooled'), { size: 18, tail: 10 });
    else if (S.gotcha > 0 && S.phase === 'reveal') bubble(g, ctx, CX[1] - 20, CY - 118, g.t('gotcha'), { size: 18, tail: 10 });
    if (S.phase === 'matchEnd') {
      const wi = S.matchWinner, k = Math.min(1, S.pt / 20);
      ctx.fillStyle = `rgba(10,4,26,${0.55 * k})`; GK.U.rr(ctx, 160, 120, 480, 76, 22); ctx.fill();
      let msg;
      if (g.mode === '2p') msg = g.t('wins', { name: g.t(wi ? 'p2' : 'p1') });
      else msg = wi === 0 ? g.t('matchWin', { name: g.t('n' + opp) }) : g.t('matchLose', { name: g.t('n' + opp) });
      g.text(ctx, msg, 400, 158, { size: 30 * g.ease.back(k), weight: 900, color: wi === 0 ? '#ffd34d' : (g.mode === '2p' ? '#86c9ff' : '#ff8a9a'), stroke: '#2a0f40', strokeW: 6, maxW: 460 });
      if (g.mode !== '2p' && wi === 0 && S.pt > 25) bubble(g, ctx, CX[1], CY - 128, g.t('l' + opp), { size: 16, maxW: 300 });
    }
    drawButtons(g, ctx, S, t);
  }

  // ---------- כיסא השחקן בבדיקות: "ילד" = Human(0.6) עם הרגלים של בן אדם ----------
  function botMove(g) {
    const S = g.s;
    if (!S) return;
    if (S.phase === 'intro' && S.pt > 40) S.skip = true;
    if (S.phase === 'shake' && g.mode !== '2p' && S.hand && S.botMinds[0]) {
      // הילד מסתכל על היד של היריב: אם היא נפתחה מוקדם והוא הספיק להגיב — מחליף למהלך שמנצח אותה
      const M = S.botMinds[0];
      if (S.pt === S.hand.at && !S.botSaw) S.botSaw = { at: S.pt + Math.round((M.H.reaction(true) + 0.1) * 60), watch: M.H.uniform() < 0.85 };
      if (S.botSaw && S.botSaw.watch && S.pt === S.botSaw.at) choose(g, 0, beats(S.hand.shown));
    }
    if (S.phase !== 'pick') { if (S.phase !== 'shake') S.botSaw = null; return; }
    const sides = g.mode === '2p' ? [0, 1] : [0];
    for (const side of sides) {
      if (S.pick[side] >= 0) continue;
      if (!S.botMinds[side]) S.botMinds[side] = newMind(0.6, 31 + side * 17, { fav: side, favP: 0.12 });
      const M = S.botMinds[side];
      if (!S.botPlan[side]) S.botPlan[side] = { m: think(M, S.hist[side], S.hist[1 - side]).move, at: S.t + M.H.ponder(3, { base: 0.3, max: 1.5 }) };
      if (S.t >= S.botPlan[side].at) choose(g, side, S.botPlan[side].m);
    }
  }

  GK.register('rps-arena', {
    w: W, h: H, bg: '#2a1450', accent: '#ff5ea8',
    modes: ['cpu', '2p'],
    diffs: true, diffDefault: 0, diffModes: ['cpu'],
    text: T,

    setup(g) { g.s = { tally: [0, 0] }; },

    init(g) {
      const tally = g.s && g.s.tally ? g.s.tally : [0, 0];
      const S = g.s = { tally, t: 0, pt: 0, opp: 0, tries: 0, hearts: HEARTS, beaten: 0, phase: 'pick', pick: [-1, -1], hist: [[], []], wins: [0, 0], moods: ['idle', 'idle'], botMinds: [null, null], botPlan: [null, null], fooled: 'Reingelegt!', gotcha: 0, fooled: 0, hand: null, skip: false };
      if (g.demo) {
        // תמונה מאחורי התפריט: סיבוב באמצע
        S.hist = [[0, 1, 2, 1], [2, 1, 0, 0]]; S.wins = [2, 1]; S.round = 4;
        S.phase = 'pick'; S.pick = [-1, -1]; S.moods = ['idle', 'think']; S.cpuReadyAt = 1e9;
        return;
      }
      newMatch(g);
    },

    idle(g) { if (g.s) g.s.t += 1 / 60; },

    step(g) {
      const S = g.s;
      stepGame(g);
      if (g.mode === '2p') g.hud([[g.t('p1'), S.wins[0], '#ff9f43'], [g.t('p2'), S.wins[1], '#4fb6ff'], ['🏆', S.tally[0] + ' : ' + S.tally[1]]]);
      else {
        const b = g.getBest();
        g.hud([[g.t('score'), g.score], [g.t('best'), b == null ? '-' : b], ['❤', '❤'.repeat(Math.max(0, S.hearts)) || '0', '#ff5e7e'], [g.t('rival'), (S.opp + 1) + '/' + NOPP]]);
      }
    },

    onKey(g, e) {
      const S = g.s;
      if (!S) return;
      if (S.phase === 'intro') { if (['Space', 'Enter', 'NumpadEnter'].includes(e.code) || /^(Digit|Key|Arrow)/.test(e.code)) S.skip = true; return; }
      if (g.mode === '2p') {
        for (let side = 0; side < 2; side++) { const m = KEYS_2P[side][e.code]; if (m != null) choose(g, side, m); }
      } else { const m = KEYS[0][e.code]; if (m != null) choose(g, 0, m); }
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || type !== 'down') {
        if (S && type === 'move') {
          const on = canAct(g) && buttons(g).some(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
          g.canvas.style.cursor = on ? 'pointer' : 'default';
        }
        return;
      }
      if (S.phase === 'intro') { S.skip = true; return; }
      for (const b of buttons(g)) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { choose(g, b.side, b.m); return; }
    },

    bot(g) { botMove(g); },

    draw(g, ctx, alpha) { drawScene(g, ctx, alpha); },

    destroy(g) { try { g.canvas.style.cursor = ''; } catch (e) {} },

    cover(ctx, w, h, k) {
      const t = 1.3;
      drawArena(ctx, w, h, t, 1);
      // שני יריבים, וביניהם אבן פוגשת מספריים
      drawChar(ctx, 'p0', 170, 300, 105, 'happy', 0.17, 1);
      drawChar(ctx, 4, 790, 285, 120, 'wow', 2.2, -1);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gl = ctx.createRadialGradient(480, 250, 10, 480, 250, 210);
      gl.addColorStop(0, 'rgba(255,230,120,.65)'); gl.addColorStop(1, 'rgba(255,230,120,0)');
      ctx.fillStyle = gl; ctx.fillRect(250, 30, 460, 440);
      ctx.restore();
      // ברק
      ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#a06b00'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(470, 60); ctx.lineTo(430, 200); ctx.lineTo(485, 195); ctx.lineTo(445, 330); ctx.lineTo(540, 165); ctx.lineTo(485, 172); ctx.lineTo(525, 60); ctx.closePath(); ctx.fill(); ctx.stroke();
      drawItem(ctx, PAPER, 360, 175, 52, { rot: -0.25, face: 'happy' });
      drawItem(ctx, ROCK, 405, 330, 70, { rot: 0.25, face: 'happy' });
      drawItem(ctx, SCISSORS, 595, 320, 62, { rot: -0.3, face: 'sad', sx: 1.25, sy: 0.6 });
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39, r = 70 + (i * 37) % 150;
        ctx.fillStyle = ['#ffd34d', '#ff5ea8', '#4fd1c5', '#fff'][i % 4];
        ctx.save(); ctx.translate(500 + Math.cos(a) * r * 1.3, 260 + Math.sin(a) * r * 0.8); ctx.rotate(a);
        ctx.fillRect(-5, -3, 10 + (i % 3) * 3, 6); ctx.restore();
      }
      const vg = ctx.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0.65, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.4)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    },

    // לבדיקות בלבד
    dev: { think, newMind, predict, handPlan, params, TUNE, TRICKS, CHARS, res, beats, WIN_AT, CHANT },
  });
})();
