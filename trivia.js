// ============================================================
//  URotation — טריוויה
//  שאלונים קצרים בנושאים שונים. כל שאלה היא עובדה ידועה ובדוקה.
//  השאלות בעברית ובאנגלית; בשאר השפות השאלות באנגלית והממשק בשפה.
//  נטען לפני hub.js — כדי שהתפריט יספור את השאלונים.
// ============================================================
(function () {

  // Q(עברית, אנגלית, [תשובה נכונה], [שגויה], [שגויה], [שגויה]) — כל תשובה היא [עברית, אנגלית]
  const Q = (he, en, ...a) => ({ q: { he, en }, a: a.map(x => ({ he: x[0], en: x[1] })) });

  const QUIZZES = [
    {
      id: 'space', icon: '🚀', color: '#7c5cff',
      name: { he: 'חלל', en: 'Space', ar: 'الفضاء', es: 'El espacio', fr: "L'espace", pt: 'Espaço', ru: 'Космос', de: 'Weltraum' },
      desc: { he: 'כוכבי לכת, אסטרונאוטים והירח', en: 'Planets, astronauts and the Moon' },
      qs: [
        Q('איזה כוכב לכת הכי קרוב לשמש?', 'Which planet is closest to the Sun?', ['כוכב חמה (מרקורי)', 'Mercury'], ['נוגה (ונוס)', 'Venus'], ['כדור הארץ', 'Earth'], ['מאדים', 'Mars']),
        Q('מהו כוכב הלכת הגדול ביותר במערכת השמש?', 'Which is the largest planet in the Solar System?', ['צדק', 'Jupiter'], ['שבתאי', 'Saturn'], ['נפטון', 'Neptune'], ['כדור הארץ', 'Earth']),
        Q('איזה כוכב לכת מכונה "הכוכב האדום"?', 'Which planet is called "the Red Planet"?', ['מאדים', 'Mars'], ['נוגה', 'Venus'], ['צדק', 'Jupiter'], ['כוכב חמה', 'Mercury']),
        Q('מה היא השמש?', 'What is the Sun?', ['כוכב', 'A star'], ['כוכב לכת', 'A planet'], ['ירח', 'A moon'], ['שביט', 'A comet']),
        Q('מי היה האדם הראשון שהלך על הירח?', 'Who was the first person to walk on the Moon?', ['ניל ארמסטרונג', 'Neil Armstrong'], ['יורי גגרין', 'Yuri Gagarin'], ['באז אולדרין', 'Buzz Aldrin'], ['אלן שפרד', 'Alan Shepard']),
        Q('באיזו שנה נחתו בני אדם על הירח בפעם הראשונה?', 'In what year did people first land on the Moon?', ['1969', '1969'], ['1959', '1959'], ['1979', '1979'], ['1989', '1989']),
        Q('מי היה האדם הראשון שטס לחלל?', 'Who was the first person to fly into space?', ['יורי גגרין', 'Yuri Gagarin'], ['ניל ארמסטרונג', 'Neil Armstrong'], ['באז אולדרין', 'Buzz Aldrin'], ['אלן שפרד', 'Alan Shepard']),
        Q('מהו כוכב הלכת החם ביותר במערכת השמש?', 'Which is the hottest planet in the Solar System?', ['נוגה (ונוס)', 'Venus'], ['כוכב חמה (מרקורי)', 'Mercury'], ['מאדים', 'Mars'], ['צדק', 'Jupiter']),
        Q('כמה זמן לוקח לכדור הארץ להקיף את השמש?', 'How long does it take Earth to go around the Sun?', ['בערך שנה', 'About a year'], ['יום אחד', 'One day'], ['חודש אחד', 'One month'], ['עשר שנים', 'Ten years']),
        Q('איזה כוח שומר על כוכבי הלכת במסלול סביב השמש?', 'Which force keeps the planets in orbit around the Sun?', ['כוח המשיכה', 'Gravity'], ['מגנטיות', 'Magnetism'], ['רוח', 'Wind'], ['חיכוך', 'Friction']),
      ]
    },
    {
      id: 'animals', icon: '🐾', color: '#22c55e',
      name: { he: 'בעלי חיים', en: 'Animals', ar: 'الحيوانات', es: 'Animales', fr: 'Animaux', pt: 'Animais', ru: 'Животные', de: 'Tiere' },
      desc: { he: 'עכבישים, לווייתנים, קנגורו ועוד', en: 'Spiders, whales, kangaroos and more' },
      qs: [
        Q('כמה רגליים יש לעכביש?', 'How many legs does a spider have?', ['8', '8'], ['6', '6'], ['10', '10'], ['4', '4']),
        Q('כמה רגליים יש לחרק?', 'How many legs does an insect have?', ['6', '6'], ['8', '8'], ['4', '4'], ['10', '10']),
        Q('מהי חיית היבשה המהירה ביותר?', 'What is the fastest land animal?', ['ברדלס', 'Cheetah'], ['אריה', 'Lion'], ['סוס', 'Horse'], ['זברה', 'Zebra']),
        Q('מהו בעל החיים הגדול ביותר שחי היום?', 'What is the largest animal alive today?', ['לווייתן כחול', 'Blue whale'], ['פיל אפריקני', 'African elephant'], ['כריש לבן', 'Great white shark'], ['ג׳ירפה', 'Giraffe']),
        Q('מי מאלה הוא יונק?', 'Which of these is a mammal?', ['דולפין', 'Dolphin'], ['כריש', 'Shark'], ['סלמון', 'Salmon'], ['תמנון', 'Octopus']),
        Q('מהו בעל החיים הגבוה ביותר בעולם?', 'What is the tallest animal in the world?', ['ג׳ירפה', 'Giraffe'], ['פיל', 'Elephant'], ['גמל', 'Camel'], ['יען', 'Ostrich']),
        Q('כמה זרועות יש לתמנון?', 'How many arms does an octopus have?', ['8', '8'], ['6', '6'], ['10', '10'], ['12', '12']),
        Q('איזה יונק יכול באמת לעוף?', 'Which mammal can truly fly?', ['עטלף', 'Bat'], ['סנאי מעופף', 'Flying squirrel'], ['פינגווין', 'Penguin'], ['יען', 'Ostrich']),
        Q('לאיזו קבוצה שייכת הצפרדע?', 'Which group does a frog belong to?', ['דו־חיים', 'Amphibians'], ['זוחלים', 'Reptiles'], ['דגים', 'Fish'], ['יונקים', 'Mammals']),
        Q('באיזו מדינה חיות קנגורו בטבע?', 'In which country do kangaroos live in the wild?', ['אוסטרליה', 'Australia'], ['ברזיל', 'Brazil'], ['הודו', 'India'], ['קנדה', 'Canada']),
      ]
    },
    {
      id: 'body', icon: '🫀', color: '#ef4444',
      name: { he: 'גוף האדם', en: 'The human body', ar: 'جسم الإنسان', es: 'El cuerpo humano', fr: 'Le corps humain', pt: 'O corpo humano', ru: 'Тело человека', de: 'Der menschliche Körper' },
      desc: { he: 'הלב, העצמות והדם שלנו', en: 'Our heart, bones and blood' },
      qs: [
        Q('איזה איבר מזרים את הדם בכל הגוף?', 'Which organ pumps blood around the body?', ['הלב', 'The heart'], ['הריאות', 'The lungs'], ['הכבד', 'The liver'], ['הקיבה', 'The stomach']),
        Q('מהו האיבר הגדול ביותר בגוף האדם?', 'What is the largest organ of the human body?', ['העור', 'The skin'], ['הכבד', 'The liver'], ['הלב', 'The heart'], ['המוח', 'The brain']),
        Q('כמה עצמות יש בשלד של אדם בוגר?', 'How many bones are in an adult human skeleton?', ['206', '206'], ['106', '106'], ['306', '306'], ['156', '156']),
        Q('מהי העצם הארוכה ביותר בגוף?', 'What is the longest bone in the body?', ['עצם הירך', 'The thigh bone (femur)'], ['עצם השוק', 'The shin bone (tibia)'], ['עצם הזרוע', 'The upper arm bone (humerus)'], ['צלע', 'A rib']),
        Q('איזה גז הגוף צריך מהאוויר כדי לחיות?', 'Which gas does the body need from the air to live?', ['חמצן', 'Oxygen'], ['פחמן דו־חמצני', 'Carbon dioxide'], ['הליום', 'Helium'], ['מימן', 'Hydrogen']),
        Q('כמה חדרים יש בלב של אדם?', 'How many chambers does the human heart have?', ['4', '4'], ['2', '2'], ['3', '3'], ['6', '6']),
        Q('איזה איבר אחראי על החשיבה?', 'Which organ do we think with?', ['המוח', 'The brain'], ['הלב', 'The heart'], ['הכבד', 'The liver'], ['הכליות', 'The kidneys']),
        Q('אילו איברים מסננים את הדם ומייצרים שתן?', 'Which organs filter the blood and make urine?', ['הכליות', 'The kidneys'], ['הריאות', 'The lungs'], ['הלב', 'The heart'], ['הקיבה', 'The stomach']),
        Q('אילו תאי דם נושאים חמצן בגוף?', 'Which blood cells carry oxygen around the body?', ['תאי דם אדומים', 'Red blood cells'], ['תאי דם לבנים', 'White blood cells'], ['טסיות', 'Platelets'], ['תאי עצב', 'Nerve cells']),
        Q('איפה נמצאת העצם הקטנה ביותר בגוף?', 'Where is the smallest bone in the body?', ['באוזן', 'In the ear'], ['באף', 'In the nose'], ['בכף הרגל', 'In the foot'], ['באצבע הקטנה', 'In the little finger']),
      ]
    },
    {
      id: 'capitals', icon: '🏛️', color: '#f59e0b',
      name: { he: 'בירות העולם', en: 'World capitals', ar: 'عواصم العالم', es: 'Capitales del mundo', fr: 'Capitales du monde', pt: 'Capitais do mundo', ru: 'Столицы мира', de: 'Hauptstädte der Welt' },
      desc: { he: 'איזו עיר היא הבירה?', en: 'Which city is the capital?' },
      qs: [
        Q('מהי בירת צרפת?', 'What is the capital of France?', ['פריז', 'Paris'], ['ליון', 'Lyon'], ['מרסיי', 'Marseille'], ['ניס', 'Nice']),
        Q('מהי בירת יפן?', 'What is the capital of Japan?', ['טוקיו', 'Tokyo'], ['קיוטו', 'Kyoto'], ['אוסקה', 'Osaka'], ['סיאול', 'Seoul']),
        Q('מהי בירת איטליה?', 'What is the capital of Italy?', ['רומא', 'Rome'], ['מילאנו', 'Milan'], ['ונציה', 'Venice'], ['נאפולי', 'Naples']),
        Q('מהי בירת בריטניה?', 'What is the capital of the United Kingdom?', ['לונדון', 'London'], ['מנצ׳סטר', 'Manchester'], ['דבלין', 'Dublin'], ['ליברפול', 'Liverpool']),
        Q('מהי בירת ספרד?', 'What is the capital of Spain?', ['מדריד', 'Madrid'], ['ברצלונה', 'Barcelona'], ['סביליה', 'Seville'], ['ליסבון', 'Lisbon']),
        Q('מהי בירת מצרים?', 'What is the capital of Egypt?', ['קהיר', 'Cairo'], ['אלכסנדריה', 'Alexandria'], ['לוקסור', 'Luxor'], ['קזבלנקה', 'Casablanca']),
        Q('מהי בירת אוסטרליה?', 'What is the capital of Australia?', ['קנברה', 'Canberra'], ['סידני', 'Sydney'], ['מלבורן', 'Melbourne'], ['פרת׳', 'Perth']),
        Q('מהי בירת קנדה?', 'What is the capital of Canada?', ['אוטווה', 'Ottawa'], ['טורונטו', 'Toronto'], ['ונקובר', 'Vancouver'], ['מונטריאול', 'Montreal']),
        Q('מהי בירת ארצות הברית?', 'What is the capital of the United States?', ['וושינגטון די. סי.', 'Washington, D.C.'], ['ניו יורק', 'New York'], ['לוס אנג׳לס', 'Los Angeles'], ['שיקגו', 'Chicago']),
        Q('מהי בירת ברזיל?', 'What is the capital of Brazil?', ['ברזיליה', 'Brasília'], ['ריו דה ז׳ניירו', 'Rio de Janeiro'], ['סאו פאולו', 'São Paulo'], ['בואנוס איירס', 'Buenos Aires']),
      ]
    },
    {
      id: 'earth', icon: '🌍', color: '#0ea5e9',
      name: { he: 'כדור הארץ', en: 'Planet Earth', ar: 'كوكب الأرض', es: 'El planeta Tierra', fr: 'La planète Terre', pt: 'O planeta Terra', ru: 'Планета Земля', de: 'Planet Erde' },
      desc: { he: 'אוקיינוסים, מדבריות והרי געש', en: 'Oceans, deserts and volcanoes' },
      qs: [
        Q('מהו האוקיינוס הגדול ביותר?', 'Which is the largest ocean?', ['האוקיינוס השקט', 'The Pacific Ocean'], ['האוקיינוס האטלנטי', 'The Atlantic Ocean'], ['האוקיינוס ההודי', 'The Indian Ocean'], ['אוקיינוס הקרח הצפוני', 'The Arctic Ocean']),
        Q('מהו ההר הגבוה ביותר מעל פני הים?', 'What is the highest mountain above sea level?', ['האוורסט', 'Mount Everest'], ['קילימנג׳רו', 'Kilimanjaro'], ['מון בלאן', 'Mont Blanc'], ['K2', 'K2']),
        Q('מהי המדינה הגדולה ביותר בשטחה?', 'Which country has the largest area?', ['רוסיה', 'Russia'], ['קנדה', 'Canada'], ['סין', 'China'], ['ארצות הברית', 'The United States']),
        Q('באיזו יבשת נמצא מדבר סהרה?', 'On which continent is the Sahara Desert?', ['אפריקה', 'Africa'], ['אסיה', 'Asia'], ['אוסטרליה', 'Australia'], ['דרום אמריקה', 'South America']),
        Q('באיזו יבשת נמצא יער הגשם של האמזונס?', 'On which continent is the Amazon rainforest?', ['דרום אמריקה', 'South America'], ['אפריקה', 'Africa'], ['אסיה', 'Asia'], ['אירופה', 'Europe']),
        Q('איזו מדינה נראית במפה כמו מגף?', 'Which country looks like a boot on the map?', ['איטליה', 'Italy'], ['ספרד', 'Spain'], ['יוון', 'Greece'], ['צרפת', 'France']),
        Q('איך נקרא הקו הדמיוני שעובר סביב אמצע כדור הארץ?', 'What is the imaginary line around the middle of the Earth called?', ['קו המשווה', 'The equator'], ['קו התאריך', 'The date line'], ['הקוטב הצפוני', 'The North Pole'], ['קו האופק', 'The horizon']),
        Q('מהי היבשת הקרה ביותר?', 'Which is the coldest continent?', ['אנטארקטיקה', 'Antarctica'], ['אירופה', 'Europe'], ['אסיה', 'Asia'], ['צפון אמריקה', 'North America']),
        Q('מהי היבשת הגדולה ביותר?', 'Which is the largest continent?', ['אסיה', 'Asia'], ['אפריקה', 'Africa'], ['אירופה', 'Europe'], ['צפון אמריקה', 'North America']),
        Q('איך נקרא הסלע הנוזלי והלוהט שיוצא מהר געש?', 'What is the hot liquid rock that comes out of a volcano called?', ['לבה', 'Lava'], ['חול', 'Sand'], ['קרח', 'Ice'], ['גומי', 'Rubber']),
      ]
    },
    {
      id: 'science', icon: '🔬', color: '#14b8a6',
      name: { he: 'מדע', en: 'Science', ar: 'العلوم', es: 'Ciencia', fr: 'Sciences', pt: 'Ciência', ru: 'Наука', de: 'Wissenschaft' },
      desc: { he: 'מים, יסודות והאטום', en: 'Water, elements and the atom' },
      qs: [
        Q('מהי הנוסחה הכימית של מים?', 'What is the chemical formula for water?', ['H₂O', 'H₂O'], ['CO₂', 'CO₂'], ['O₂', 'O₂'], ['NaCl', 'NaCl']),
        Q('בגובה פני הים, באיזו טמפרטורה מים טהורים רותחים?', 'At sea level, at what temperature does pure water boil?', ['100 מעלות צלזיוס', '100 °C'], ['50 מעלות צלזיוס', '50 °C'], ['0 מעלות צלזיוס', '0 °C'], ['200 מעלות צלזיוס', '200 °C']),
        Q('בגובה פני הים, באיזו טמפרטורה מים טהורים קופאים?', 'At sea level, at what temperature does pure water freeze?', ['0 מעלות צלזיוס', '0 °C'], ['10 מעלות צלזיוס', '10 °C'], ['מינוס 50 מעלות צלזיוס', '−50 °C'], ['100 מעלות צלזיוס', '100 °C']),
        Q('מה מהיר יותר?', 'Which of these is the fastest?', ['אור', 'Light'], ['קול', 'Sound'], ['מכונית מרוץ', 'A race car'], ['רוח', 'Wind']),
        Q('איזה גז צמחים קולטים מהאוויר כדי לעשות פוטוסינתזה?', 'Which gas do plants take from the air for photosynthesis?', ['פחמן דו־חמצני', 'Carbon dioxide'], ['חמצן', 'Oxygen'], ['הליום', 'Helium'], ['מימן', 'Hydrogen']),
        Q('מהו הסמל הכימי של זהב?', 'What is the chemical symbol for gold?', ['Au', 'Au'], ['Ag', 'Ag'], ['Go', 'Go'], ['Gd', 'Gd']),
        Q('איך קוראים למים במצב של גז?', 'What do we call water in its gas form?', ['אדי מים', 'Water vapor'], ['קרח', 'Ice'], ['שלג', 'Snow'], ['מלח', 'Salt']),
        Q('מה מאלה נמשך למגנט?', 'Which of these is pulled toward a magnet?', ['מסמר מברזל', 'An iron nail'], ['כף מעץ', 'A wooden spoon'], ['כוס זכוכית', 'A glass cup'], ['סרגל מפלסטיק', 'A plastic ruler']),
        Q('איך נקרא המרכז של האטום?', 'What is the center of an atom called?', ['גרעין', 'The nucleus'], ['אלקטרון', 'An electron'], ['מולקולה', 'A molecule'], ['תא', 'A cell']),
        Q('באיזה מכשיר מודדים טמפרטורה?', 'Which tool measures temperature?', ['מדחום', 'A thermometer'], ['מצפן', 'A compass'], ['סרגל', 'A ruler'], ['משקפת', 'Binoculars']),
      ]
    },
    {
      id: 'math', icon: '➗', color: '#3b82f6',
      name: { he: 'מתמטיקה', en: 'Math', ar: 'الرياضيات', es: 'Matemáticas', fr: 'Maths', pt: 'Matemática', ru: 'Математика', de: 'Mathe' },
      desc: { he: 'חשבון, צורות ואחוזים', en: 'Sums, shapes and percents' },
      qs: [
        Q('כמה זה 7 × 8?', 'What is 7 × 8?', ['56', '56'], ['54', '54'], ['48', '48'], ['64', '64']),
        Q('כמה זה 12 × 12?', 'What is 12 × 12?', ['144', '144'], ['124', '124'], ['132', '132'], ['154', '154']),
        Q('מהו השורש הריבועי של 81?', 'What is the square root of 81?', ['9', '9'], ['8', '8'], ['7', '7'], ['11', '11']),
        Q('מהו סכום הזוויות במשולש?', 'What do the angles of a triangle add up to?', ['180 מעלות', '180°'], ['90 מעלות', '90°'], ['270 מעלות', '270°'], ['360 מעלות', '360°']),
        Q('כמה צלעות יש למשושה?', 'How many sides does a hexagon have?', ['6', '6'], ['5', '5'], ['7', '7'], ['8', '8']),
        Q('מהו המספר הראשוני הקטן ביותר?', 'What is the smallest prime number?', ['2', '2'], ['1', '1'], ['3', '3'], ['0', '0']),
        Q('כמה זה 1000 חלקי 8?', 'What is 1000 ÷ 8?', ['125', '125'], ['120', '120'], ['150', '150'], ['108', '108']),
        Q('כמה זה 15% מ־200?', 'What is 15% of 200?', ['30', '30'], ['15', '15'], ['20', '20'], ['45', '45']),
        Q('כמה שווה האות L בספרות רומיות?', 'What is the Roman numeral L equal to?', ['50', '50'], ['5', '5'], ['100', '100'], ['500', '500']),
        Q('כמה שניות יש בשעה?', 'How many seconds are in an hour?', ['3,600', '3,600'], ['360', '360'], ['600', '600'], ['6,000', '6,000']),
      ]
    },
    {
      id: 'places', icon: '🗼', color: '#ec4899',
      name: { he: 'מקומות מפורסמים', en: 'Famous places', ar: 'أماكن مشهورة', es: 'Lugares famosos', fr: 'Lieux célèbres', pt: 'Lugares famosos', ru: 'Знаменитые места', de: 'Berühmte Orte' },
      desc: { he: 'מגדלים, פסלים ומבנים מפורסמים', en: 'Famous towers, statues and buildings' },
      qs: [
        Q('באיזו עיר נמצא מגדל אייפל?', 'In which city is the Eiffel Tower?', ['פריז', 'Paris'], ['לונדון', 'London'], ['רומא', 'Rome'], ['מדריד', 'Madrid']),
        Q('באיזו מדינה נמצאות הפירמידות של גיזה?', 'In which country are the Pyramids of Giza?', ['מצרים', 'Egypt'], ['מקסיקו', 'Mexico'], ['יוון', 'Greece'], ['עיראק', 'Iraq']),
        Q('באיזו מדינה נמצאת החומה הסינית?', 'In which country is the Great Wall?', ['סין', 'China'], ['יפן', 'Japan'], ['הודו', 'India'], ['רוסיה', 'Russia']),
        Q('באיזו עיר עומד פסל החירות?', 'In which city does the Statue of Liberty stand?', ['ניו יורק', 'New York'], ['וושינגטון', 'Washington'], ['לוס אנג׳לס', 'Los Angeles'], ['שיקגו', 'Chicago']),
        Q('באיזו עיר נמצא הקולוסיאום?', 'In which city is the Colosseum?', ['רומא', 'Rome'], ['אתונה', 'Athens'], ['פריז', 'Paris'], ['איסטנבול', 'Istanbul']),
        Q('באיזו מדינה נמצא הטאג׳ מהאל?', 'In which country is the Taj Mahal?', ['הודו', 'India'], ['מצרים', 'Egypt'], ['טורקיה', 'Turkey'], ['איראן', 'Iran']),
        Q('באיזו עיר נמצא הביג בן?', 'In which city is Big Ben?', ['לונדון', 'London'], ['פריז', 'Paris'], ['ברלין', 'Berlin'], ['דבלין', 'Dublin']),
        Q('באיזו מדינה נמצאת מאצ׳ו פיצ׳ו?', 'In which country is Machu Picchu?', ['פרו', 'Peru'], ['מקסיקו', 'Mexico'], ['צ׳ילה', 'Chile'], ['ספרד', 'Spain']),
        Q('מי צייר את המונה ליזה?', 'Who painted the Mona Lisa?', ['לאונרדו דה וינצ׳י', 'Leonardo da Vinci'], ['מיכלאנג׳לו', 'Michelangelo'], ['וינסנט ואן גוך', 'Vincent van Gogh'], ['פבלו פיקאסו', 'Pablo Picasso']),
        Q('באיזו עיר נמצא האקרופוליס?', 'In which city is the Acropolis?', ['אתונה', 'Athens'], ['רומא', 'Rome'], ['קהיר', 'Cairo'], ['איסטנבול', 'Istanbul']),
      ]
    },
    {
      id: 'sports', icon: '⚽', color: '#84cc16',
      name: { he: 'ספורט ומשחקים', en: 'Sports and games', ar: 'الرياضة والألعاب', es: 'Deportes y juegos', fr: 'Sports et jeux', pt: 'Esportes e jogos', ru: 'Спорт и игры', de: 'Sport und Spiele' },
      desc: { he: 'שחמט, אולימפיאדה, קוביות ועוד', en: 'Chess, the Olympics, dice and more' },
      qs: [
        Q('כמה שחקנים יש לכל קבוצה על המגרש בכדורגל?', 'How many players does each soccer team have on the field?', ['11', '11'], ['9', '9'], ['10', '10'], ['12', '12']),
        Q('כמה שחקנים יש לכל קבוצה על המגרש בכדורסל?', 'How many players does each basketball team have on the court?', ['5', '5'], ['4', '4'], ['6', '6'], ['7', '7']),
        Q('כמה משבצות יש בלוח שחמט?', 'How many squares are on a chessboard?', ['64', '64'], ['49', '49'], ['81', '81'], ['100', '100']),
        Q('איזה כלי בשחמט זז בצורת האות L?', 'Which chess piece moves in an L shape?', ['פרש', 'The knight'], ['רץ', 'The bishop'], ['צריח', 'The rook'], ['מלכה', 'The queen']),
        Q('כמה כלים יש לכל שחקן בתחילת משחק שחמט?', 'How many pieces does each player have at the start of a chess game?', ['16', '16'], ['8', '8'], ['12', '12'], ['20', '20']),
        Q('כמה טבעות יש בסמל האולימפי?', 'How many rings are in the Olympic symbol?', ['5', '5'], ['4', '4'], ['6', '6'], ['7', '7']),
        Q('באיזו ארץ התחילו המשחקים האולימפיים העתיקים?', 'Where did the ancient Olympic Games begin?', ['יוון', 'Greece'], ['איטליה', 'Italy'], ['מצרים', 'Egypt'], ['סין', 'China']),
        Q('בדרך כלל, כל כמה שנים מתקיימת אולימפיאדת הקיץ?', 'Usually, how often are the Summer Olympics held?', ['כל 4 שנים', 'Every 4 years'], ['כל שנתיים', 'Every 2 years'], ['כל 3 שנים', 'Every 3 years'], ['כל 5 שנים', 'Every 5 years']),
        Q('מה סכום כל הנקודות על קובייה רגילה עם 6 פאות?', 'What do all the dots on a normal six-sided die add up to?', ['21', '21'], ['18', '18'], ['20', '20'], ['24', '24']),
        Q('באיזה ענף ספורט עושים "סלאם דאנק"?', 'In which sport do players do a "slam dunk"?', ['כדורסל', 'Basketball'], ['כדורעף', 'Volleyball'], ['כדורגל', 'Soccer'], ['טניס', 'Tennis']),
      ]
    },
  ];

  // ---------- הממשק ב-8 השפות ----------
  const UI = {
    he: { best: 'שיא', newBest: 'שיא חדש!', keys: ['א', 'ב', 'ג', 'ד'], n: 'שאלות', play: 'שחק', of: 'מתוך', q: 'שאלה', next: 'הבא', finish: 'לתוצאה', again: 'שחק שוב', back: 'כל השאלונים', score: 'צדקת ב־', right: 'נכון!', wrong: 'לא נכון. התשובה הנכונה מסומנת בירוק.', great: 'מושלם! אתה אלוף.', good: 'כל הכבוד!', ok: 'לא רע, נסה שוב כדי לשפר.', low: 'אפשר לנסות שוב ולהצליח יותר.' },
    en: { best: 'Best', newBest: 'New best!', keys: ['A', 'B', 'C', 'D'], n: 'questions', play: 'Play', of: 'of', q: 'Question', next: 'Next', finish: 'See result', again: 'Play again', back: 'All quizzes', score: 'You got ', right: 'Correct!', wrong: 'Not quite. The right answer is in green.', great: 'Perfect! You are a champion.', good: 'Well done!', ok: 'Not bad, try again to do better.', low: 'Try again and you will do better.' },
    ar: { best: 'الأفضل', newBest: 'رقم قياسي جديد!', keys: ['أ', 'ب', 'ج', 'د'], n: 'أسئلة', play: 'العب', of: 'من', q: 'سؤال', next: 'التالي', finish: 'النتيجة', again: 'العب مرة أخرى', back: 'كل الاختبارات', score: 'أجبت بشكل صحيح عن ', right: 'صحيح!', wrong: 'ليس تمامًا. الإجابة الصحيحة باللون الأخضر.', great: 'ممتاز! أنت بطل.', good: 'أحسنت!', ok: 'ليس سيئًا، حاول مرة أخرى.', low: 'حاول مرة أخرى وستنجح أكثر.' },
    es: { best: 'Récord', newBest: '¡Nuevo récord!', keys: ['A', 'B', 'C', 'D'], n: 'preguntas', play: 'Jugar', of: 'de', q: 'Pregunta', next: 'Siguiente', finish: 'Ver resultado', again: 'Jugar otra vez', back: 'Todos los cuestionarios', score: 'Acertaste ', right: '¡Correcto!', wrong: 'No es así. La respuesta correcta está en verde.', great: '¡Perfecto! Eres un campeón.', good: '¡Muy bien!', ok: 'Nada mal, inténtalo otra vez.', low: 'Inténtalo otra vez y lo harás mejor.' },
    fr: { best: 'Record', newBest: 'Nouveau record !', keys: ['A', 'B', 'C', 'D'], n: 'questions', play: 'Jouer', of: 'sur', q: 'Question', next: 'Suivant', finish: 'Voir le résultat', again: 'Rejouer', back: 'Tous les quiz', score: 'Bonnes réponses : ', right: 'Bravo !', wrong: 'Pas tout à fait. La bonne réponse est en vert.', great: 'Parfait ! Tu es un champion.', good: 'Bien joué !', ok: 'Pas mal, réessaie pour faire mieux.', low: 'Réessaie, tu feras mieux.' },
    pt: { best: 'Recorde', newBest: 'Novo recorde!', keys: ['A', 'B', 'C', 'D'], n: 'perguntas', play: 'Jogar', of: 'de', q: 'Pergunta', next: 'Próxima', finish: 'Ver resultado', again: 'Jogar de novo', back: 'Todos os quizzes', score: 'Você acertou ', right: 'Certo!', wrong: 'Não foi dessa vez. A resposta certa está em verde.', great: 'Perfeito! Você é um campeão.', good: 'Muito bem!', ok: 'Nada mal, tente de novo.', low: 'Tente de novo e você vai melhorar.' },
    ru: { best: 'Рекорд', newBest: 'Новый рекорд!', keys: ['А', 'Б', 'В', 'Г'], n: 'вопросов', play: 'Играть', of: 'из', q: 'Вопрос', next: 'Дальше', finish: 'Результат', again: 'Ещё раз', back: 'Все викторины', score: 'Правильных ответов: ', right: 'Верно!', wrong: 'Не совсем. Правильный ответ отмечен зелёным.', great: 'Идеально! Ты чемпион.', good: 'Молодец!', ok: 'Неплохо, попробуй ещё раз.', low: 'Попробуй ещё раз, получится лучше.' },
    de: { best: 'Rekord', newBest: 'Neuer Rekord!', keys: ['A', 'B', 'C', 'D'], n: 'Fragen', play: 'Spielen', of: 'von', q: 'Frage', next: 'Weiter', finish: 'Ergebnis', again: 'Nochmal spielen', back: 'Alle Quizze', score: 'Richtig: ', right: 'Richtig!', wrong: 'Nicht ganz. Die richtige Antwort ist grün.', great: 'Perfekt! Du bist ein Champion.', good: 'Gut gemacht!', ok: 'Nicht schlecht, versuch es nochmal.', low: 'Versuch es nochmal, dann klappt es besser.' },
  };

  let lang = 'en';
  try { lang = localStorage.getItem('flrot:lang') || 'en'; } catch (e) {}
  const ui = k => (UI[lang] || UI.en)[k];
  const txt = o => o[lang] || (lang === 'he' ? o.he : o.en) || o.en;

  const grid = document.getElementById('triviaGrid');
  const panel = document.getElementById('triviaPlay');
  if (!grid || !panel) return;

  const shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  const ART = window.URO_TRIVIA_ART || {};
  // tag נותן מזהים אחרים לציור (בפס של השאלון), כדי שלא יתנגשו עם הציור שבכרטיס
  const art = (z, tag) => {
    const a = ART[z.id];
    if (!a) return '<span class="gicon">' + z.icon + '</span>';
    return tag ? a.split('id="' + z.id + '-').join('id="' + tag + z.id + '-').split('url(#' + z.id + '-').join('url(#' + tag + z.id + '-') : a;
  };

  // השיא בכל שאלון נשמר בדפדפן
  const BEST_KEY = 'flrot:trivia-best';
  function bests() { try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch (e) { return {}; } }
  function saveBest(id, score) {
    const b = bests();
    if (b[id] != null && b[id] >= score) return false;
    b[id] = score;
    try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) {}
    return true;
  }

  // ---------- כרטיסי השאלונים ----------
  QUIZZES.forEach(z => {
    const card = document.createElement('div');
    card.className = 'gcard tq-card';
    card.dataset.quiz = z.id;
    card.tabIndex = 0;
    card.style.setProperty('--c', z.color);
    card.innerHTML =
      '<div class="gthumb tq-thumb">' + art(z) + '<span class="tq-chip tq-count-chip"></span><span class="tq-chip tq-best" hidden></span></div>' +
      '<div class="gbody"><h3></h3><p></p><button class="gplay"></button></div>';
    card.onclick = () => start(z.id);
    card.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(z.id); } };
    grid.appendChild(card);
  });

  function paintCards() {
    const b = bests();
    grid.querySelectorAll('.tq-card').forEach(card => {
      const z = QUIZZES.find(x => x.id === card.dataset.quiz);
      card.querySelector('h3').textContent = txt(z.name);
      card.querySelector('p').textContent = txt(z.desc);
      card.querySelector('.tq-count-chip').textContent = '❓ ' + z.qs.length + ' ' + ui('n');
      const best = card.querySelector('.tq-best');
      best.hidden = b[z.id] == null;
      best.textContent = '⭐ ' + ui('best') + ' ' + (b[z.id] || 0) + '/' + z.qs.length;
      card.querySelector('.gplay').textContent = ui('play');
    });
  }

  // ---------- משחק בשאלון ----------
  let cur = null; // { z, order, i, score, answered, marks }

  function start(id) {
    const z = QUIZZES.find(x => x.id === id);
    if (!z) return;
    cur = { z, order: shuffle(z.qs).map(q => ({ q, opts: shuffle(q.a.map((a, k) => ({ a, ok: k === 0 }))) })), i: 0, score: 0, answered: false, marks: [] };
    grid.hidden = true;
    panel.hidden = false;
    panel.style.setProperty('--c', z.color);
    draw();
    panel.scrollIntoView({ block: 'start' });
  }

  function close() {
    cur = null;
    panel.hidden = true;
    panel.innerHTML = '';
    grid.hidden = false;
    paintCards();
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // הפס העליון: הציור של השאלון, השם וכפתור חזרה
  function hero(small) {
    const h = el('div', 'tq-hero' + (small ? ' small' : ''));
    h.innerHTML = art(cur.z, 'hx-');
    const shade = el('div', 'tq-shade');
    const back = el('button', 'tq-back', '← ' + ui('back'));
    back.onclick = close;
    shade.appendChild(back);
    shade.appendChild(el('h2', 'tq-name', txt(cur.z.name)));
    h.appendChild(shade);
    return h;
  }

  // התקדמות: נקודה לכל שאלה, ירוקה או אדומה אחרי שעונים
  function steps() {
    const total = cur.order.length;
    const row = el('div', 'tq-steps');
    for (let k = 0; k < total; k++) {
      const d = el('span', 'tq-step' + (cur.marks[k] === true ? ' ok' : cur.marks[k] === false ? ' bad' : k === cur.i ? ' cur' : ''));
      row.appendChild(d);
    }
    return row;
  }

  function draw() {
    if (!cur) return;
    panel.innerHTML = '';
    if (cur.i >= cur.order.length) return drawEnd();
    panel.appendChild(hero(true));

    const total = cur.order.length;
    const box = el('div', 'tq-inner');
    const meta = el('div', 'tq-meta');
    meta.appendChild(el('span', 'tq-count', ui('q') + ' ' + (cur.i + 1) + ' ' + ui('of') + ' ' + total));
    meta.appendChild(el('span', 'tq-pts', '⭐ ' + cur.score));
    box.appendChild(meta);
    box.appendChild(steps());

    const item = cur.order[cur.i];
    box.appendChild(el('h3', 'tq-q', txt(item.q.q)));
    const opts = el('div', 'tq-opts');
    const msg = el('div', 'tq-msg');
    const next = el('button', 'gplay tq-next', (cur.i + 1 < total ? ui('next') : ui('finish')) + ' →');
    next.hidden = true;
    next.onclick = () => { cur.i++; cur.answered = false; draw(); };

    const keys = ui('keys');
    item.opts.forEach((o, k) => {
      const b = el('button', 'tq-opt');
      b.appendChild(el('span', 'tq-key', keys[k]));
      b.appendChild(el('span', 'tq-txt', txt(o.a)));
      b.dataset.ok = o.ok ? '1' : '0';
      b.onclick = () => {
        if (cur.answered) return;
        cur.answered = true;
        cur.marks[cur.i] = o.ok;
        if (o.ok) cur.score++;
        opts.querySelectorAll('.tq-opt').forEach(x => {
          x.disabled = true;
          if (x.dataset.ok === '1') x.classList.add('ok');
          else if (x !== b) x.classList.add('dim');
        });
        if (!o.ok) b.classList.add('bad');
        msg.textContent = o.ok ? '✅ ' + ui('right') : '❌ ' + ui('wrong');
        msg.className = 'tq-msg ' + (o.ok ? 'ok' : 'bad');
        const old = box.querySelector('.tq-steps');
        old.replaceWith(steps());
        box.querySelector('.tq-pts').textContent = '⭐ ' + cur.score;
        next.hidden = false;
        next.focus({ preventScroll: true });
      };
      opts.appendChild(b);
    });
    box.appendChild(opts);
    box.appendChild(msg);
    box.appendChild(next);
    panel.appendChild(box);
  }

  function drawEnd() {
    const total = cur.order.length, s = cur.score;
    const isNew = saveBest(cur.z.id, s);
    panel.appendChild(hero(false));
    const box = el('div', 'tq-inner tq-end');
    const r = s / total;
    const stars = r >= 0.9 ? 3 : r >= 0.6 ? 2 : r >= 0.3 ? 1 : 0;
    const st = el('div', 'tq-stars');
    for (let k = 0; k < 3; k++) {
      const x = el('span', 'tq-star' + (k < stars ? ' on' : ''), '★');
      x.style.animationDelay = (0.15 + k * 0.18) + 's';
      st.appendChild(x);
    }
    box.appendChild(st);
    box.appendChild(el('div', 'tq-big', s + ' / ' + total));
    box.appendChild(el('p', 'tq-score', ui('score') + s + ' ' + ui('of') + ' ' + total));
    if (isNew && s > 0) box.appendChild(el('div', 'tq-new', '🏆 ' + ui('newBest')));
    box.appendChild(el('p', 'tq-say', r === 1 ? ui('great') : r >= 0.7 ? ui('good') : r >= 0.4 ? ui('ok') : ui('low')));
    box.appendChild(steps());
    const again = el('button', 'gplay', '↻ ' + ui('again'));
    const id = cur.z.id;
    again.onclick = () => start(id);
    const back = el('button', 'tq-back', ui('back'));
    back.onclick = close;
    const row = el('div', 'tq-row');
    row.appendChild(again);
    row.appendChild(back);
    box.appendChild(row);
    panel.appendChild(box);
  }

  // מקשים 1 עד 4 בוחרים תשובה, Enter עובר לשאלה הבאה
  document.addEventListener('keydown', e => {
    if (!cur || panel.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    const n = '1234'.indexOf(e.key);
    if (n >= 0 && !cur.answered) {
      const b = panel.querySelectorAll('.tq-opt')[n];
      if (b) { e.preventDefault(); b.click(); }
    }
  });

  // יוצאים מהשאלון כשעוברים למקום אחר באתר
  window.addEventListener('hashchange', () => { if (cur) close(); });
  window.addEventListener('popstate', () => { if (cur) close(); });

  document.addEventListener('flrot:lang', e => { lang = e.detail || 'en'; paintCards(); if (cur) draw(); });
  paintCards();

  // לבדיקות
  window.URO_TRIVIA = { QUIZZES, start, close, bests };
})();
