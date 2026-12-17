// ============================================================
//  URotation — טריוויה
//  שאלונים בנושאים שונים, 100 שאלות בכל אחד. בכל סיבוב מוגרלות 10.
//  כל שאלה היא עובדה ידועה ובדוקה.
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
        Q("כמה כוכבי לכת יש במערכת השמש?", "How many planets are there in the Solar System?", ["8", "8"], ["7", "7"], ["9", "9"], ["10", "10"]),
        Q("איזה כוכב לכת מפורסם בטבעות הגדולות והבוהקות שלו?", "Which planet is famous for its big, bright rings?", ["שבתאי", "Saturn"], ["מאדים", "Mars"], ["נוגה", "Venus"], ["כוכב חמה", "Mercury"]),
        Q("איך נקראת הגלקסיה שבה אנחנו חיים?", "What is the name of the galaxy we live in?", ["שביל החלב", "The Milky Way"], ["אנדרומדה", "Andromeda"], ["סומבררו", "Sombrero"], ["המערבולת", "Whirlpool"]),
        Q("בערך כמה זמן לוקח לכדור הארץ להסתובב פעם אחת סביב צירו?", "About how long does Earth take to spin once on its axis?", ["בערך 24 שעות", "About 24 hours"], ["בערך 12 שעות", "About 12 hours"], ["בערך שבוע", "About a week"], ["בערך חודש", "About a month"]),
        Q("בערך כמה זמן לוקח לירח להקיף את כדור הארץ?", "About how long does the Moon take to orbit Earth?", ["בערך חודש", "About a month"], ["בערך יום", "About a day"], ["בערך שבוע", "About a week"], ["בערך שנה", "About a year"]),
        Q("מאז 2006, איך מוגדר פלוטו?", "Since 2006, how is Pluto classified?", ["כוכב לכת ננסי", "Dwarf planet"], ["כוכב לכת", "Planet"], ["כוכב", "Star"], ["שביט", "Comet"]),
        Q("איזה כוכב לכת הוא השלישי במרחקו מהשמש?", "Which planet is third from the Sun?", ["כדור הארץ", "Earth"], ["מאדים", "Mars"], ["נוגה", "Venus"], ["כוכב חמה", "Mercury"]),
        Q("איזה כוכב לכת הוא הרחוק ביותר מהשמש?", "Which planet is farthest from the Sun?", ["נפטון", "Neptune"], ["אוראנוס", "Uranus"], ["שבתאי", "Saturn"], ["צדק", "Jupiter"]),
        Q("מה גורם ליום וללילה על כדור הארץ?", "What causes day and night on Earth?", ["סיבוב כדור הארץ סביב צירו", "Earth spinning on its axis"], ["תנועת כדור הארץ סביב השמש", "Earth orbiting the Sun"], ["הירח מסתיר את השמש", "The Moon hiding the Sun"], ["השמש נכבית בלילה", "The Sun switching off"]),
        Q("מה זה בעצם כוכב נופל?", "What is a shooting star really?", ["סלע מהחלל שנשרף באוויר", "A space rock burning up"], ["כוכב שנופל מהשמיים", "A star falling from the sky"], ["כוכב לכת שזז מהר", "A fast-moving planet"], ["מטוס בגובה רב", "A very high airplane"]),
        Q("איך נקרא המסלול שבו כוכב לכת נע סביב השמש?", "What do we call the path a planet travels around the Sun?", ["מסלול", "Orbit"], ["ציר", "Axis"], ["קו המשווה", "Equator"], ["גלקסיה", "Galaxy"]),
        Q("איך נקרא הירח כשאנחנו רואים את כל הפנים המוארות שלו?", "What do we call the Moon when we see its whole lit-up face?", ["ירח מלא", "Full moon"], ["ירח חדש", "New moon"], ["חרמש", "Crescent"], ["רבע ירח", "Quarter moon"]),
        Q("איך נקרא דפוס של כוכבים שיוצר ציור בשמי הלילה?", "What do we call a group of stars that forms a picture in the sky?", ["קבוצת כוכבים", "Constellation"], ["גלקסיה", "Galaxy"], ["ערפילית", "Nebula"], ["שביט", "Comet"]),
        Q("מה נמצא במרכז מערכת השמש שלנו?", "What is at the center of our Solar System?", ["השמש", "The Sun"], ["כדור הארץ", "Earth"], ["הירח", "The Moon"], ["צדק", "Jupiter"]),
        Q("מהו כוכב הלכת הקטן ביותר במערכת השמש?", "Which is the smallest planet in the Solar System?", ["כוכב חמה", "Mercury"], ["מאדים", "Mars"], ["נוגה", "Venus"], ["כדור הארץ", "Earth"]),
        Q("מה נמצא בין המסלולים של מאדים וצדק?", "What lies between the orbits of Mars and Jupiter?", ["חגורת האסטרואידים", "The asteroid belt"], ["חגורת קויפר", "The Kuiper belt"], ["ענן אורט", "The Oort cloud"], ["טבעות שבתאי", "Saturn's rings"]),
        Q("איך נקראת התיאוריה המדעית על היווצרות היקום?", "What is the scientific theory of how the universe began called?", ["המפץ הגדול", "The Big Bang"], ["תורת היחסות", "Relativity"], ["תורת האבולוציה", "Evolution"], ["חוק הכבידה", "The law of gravity"]),
        Q("מי היה האסטרונאוט הישראלי הראשון?", "Who was the first Israeli astronaut?", ["אילן רמון", "Ilan Ramon"], ["איתן סטיבה", "Eytan Stibbe"], ["דן שכטמן", "Dan Shechtman"], ["עדה יונת", "Ada Yonath"]),
        Q("איך נקראים הבורות העגולים בירח שנוצרו מפגיעת סלעים מהחלל?", "What are the round holes on the Moon made by crashing space rocks called?", ["מכתשים", "Craters"], ["הרי געש", "Volcanoes"], ["מערות", "Caves"], ["תעלות", "Trenches"]),
        Q("למה הירח מאיר בלילה?", "Why does the Moon shine at night?", ["הוא מחזיר את אור השמש", "It reflects sunlight"], ["הוא מייצר אור משלו", "It makes its own light"], ["הוא בוער באש", "It is on fire"], ["אורות הערים מאירים אותו", "City lights light it up"]),
        Q("מה גורם בעיקר לגאות ולשפל בים?", "What mainly causes the ocean tides on Earth?", ["כוח המשיכה של הירח", "The Moon's gravity"], ["הרוח", "The wind"], ["רעידות אדמה", "Earthquakes"], ["הרי געש בים", "Undersea volcanoes"]),
        Q("איזה מכוכבי הלכת האלה הוא ענק גזים?", "Which of these planets is a gas giant?", ["שבתאי", "Saturn"], ["מאדים", "Mars"], ["נוגה", "Venus"], ["כוכב חמה", "Mercury"]),
        Q("לאיזה מכוכבי הלכת האלה יש פני שטח מוצקים וסלעיים?", "Which of these planets has a solid, rocky surface?", ["מאדים", "Mars"], ["צדק", "Jupiter"], ["שבתאי", "Saturn"], ["נפטון", "Neptune"]),
        Q("איך נקרא גוף טבעי שמקיף כוכב לכת?", "What do we call a natural object that orbits a planet?", ["ירח", "A moon"], ["כוכב", "A star"], ["שביט", "A comet"], ["גלקסיה", "A galaxy"]),
        Q("מה חוקר אסטרונום?", "What does an astronomer study?", ["כוכבים, כוכבי לכת והחלל", "Stars, planets and space"], ["סלעים ומינרלים", "Rocks and minerals"], ["מזג האוויר", "The weather"], ["היסטוריה עתיקה", "Ancient history"]),
        Q("איזו מדינה שלחה אסטרונאוטים לירח במשימות אפולו?", "Which country sent astronauts to the Moon on the Apollo missions?", ["ארצות הברית", "The United States"], ["ברית המועצות", "The Soviet Union"], ["סין", "China"], ["בריטניה", "Britain"]),
        Q("מהי גלקסיה?", "What is a galaxy?", ["אוסף של מיליארדי כוכבים", "Billions of stars together"], ["כוכב אחד גדול מאוד", "One very big star"], ["כוכבי לכת סביב כוכב אחד", "Planets around one star"], ["שביט ענק", "A giant comet"]),
        Q("איך נקראת סוכנות החלל של ארצות הברית?", "What is the name of the United States space agency?", ["נאס״א", "NASA"], ["רוסקוסמוס", "Roscosmos"], ["ג׳אקסה", "JAXA"], ["איסרו", "ISRO"]),
        Q("לאיזה כוכב לכת שלחה נאס״א את רכב החלל פרסברנס?", "To which planet did NASA send the Perseverance rover?", ["מאדים", "Mars"], ["נוגה", "Venus"], ["צדק", "Jupiter"], ["כוכב חמה", "Mercury"]),
        Q("למה קול לא יכול לעבור בחלל?", "Why can't sound travel through space?", ["אין שם אוויר שיעביר אותו", "There is no air to carry it"], ["קר שם מדי", "It is too cold"], ["חשוך שם מדי", "It is too dark"], ["השמש חוסמת אותו", "The Sun blocks it"]),
        Q("איזה כוכב לכת בא מיד אחרי מאדים, בהתרחקות מהשמש?", "Which planet comes right after Mars, moving away from the Sun?", ["צדק", "Jupiter"], ["שבתאי", "Saturn"], ["כדור הארץ", "Earth"], ["נוגה", "Venus"]),
        Q("מה הביאו אסטרונאוטים של אפולו מהירח לכדור הארץ?", "What did Apollo astronauts bring back from the Moon to Earth?", ["סלעי ירח", "Moon rocks"], ["מטילי זהב", "Gold bars"], ["בקבוקי מים מהירח", "Bottles of Moon water"], ["מאובנים של חייזרים", "Alien fossils"]),
        Q("למה עקבות של אסטרונאוטים נשארים על הירח זמן רב מאוד?", "Why do astronauts' footprints stay on the Moon for a very long time?", ["אין שם רוח וגשם", "There is no wind or rain"], ["תמיד חשוך שם", "It is always dark there"], ["האדמה שם דביקה מאוד", "The ground is very sticky"], ["כוח המשיכה שם חזק מאוד", "Gravity there is very strong"]),
        Q("מה היה הלוויין המלאכותי הראשון, ששוגר ב-1957?", "What was the first artificial satellite, launched in 1957?", ["ספוטניק 1", "Sputnik 1"], ["אקספלורר 1", "Explorer 1"], ["ווסטוק 1", "Vostok 1"], ["אפולו 1", "Apollo 1"]),
        Q("מהו הכתם האדום הגדול של צדק?", "What is Jupiter's Great Red Spot?", ["סופה ענקית", "A giant storm"], ["הר געש ענק", "A huge volcano"], ["אוקיינוס אדום", "A red ocean"], ["מכתש ענק", "A giant crater"]),
        Q("איזה כוכב לכת מכונה התאום של כדור הארץ, כי גודלו כמעט זהה?", "Which planet is called Earth's twin because it is almost the same size?", ["נוגה", "Venus"], ["מאדים", "Mars"], ["כוכב חמה", "Mercury"], ["נפטון", "Neptune"]),
        Q("איך נקראה החללית הישראלית שניסתה לנחות על הירח ב-2019?", "What was the Israeli spacecraft that tried to land on the Moon in 2019?", ["בראשית", "Beresheet"], ["אופק", "Ofek"], ["עמוס", "Amos"], ["שביט", "Shavit"]),
        Q("מהו הירח הגדול ביותר במערכת השמש?", "What is the largest moon in the Solar System?", ["גנימד", "Ganymede"], ["טיטאן", "Titan"], ["הירח שלנו", "Our Moon"], ["אירופה", "Europa"]),
        Q("איזה מדען גילה ב-1610 את ארבעת הירחים הגדולים של צדק?", "Which scientist discovered Jupiter's four largest moons in 1610?", ["גלילאו", "Galileo"], ["ניוטון", "Newton"], ["קופרניקוס", "Copernicus"], ["איינשטיין", "Einstein"]),
        Q("איזה אסטרונום פרסם ב-1543 ספר שבו השמש במרכז ולא כדור הארץ?", "Which astronomer published a book in 1543 putting the Sun, not Earth, at the center?", ["קופרניקוס", "Copernicus"], ["תלמי", "Ptolemy"], ["גלילאו", "Galileo"], ["ניוטון", "Newton"]),
        Q("איזה טלסקופ חלל מפורסם שוגר ב-1990?", "Which famous space telescope was launched in 1990?", ["האבל", "Hubble"], ["ג׳יימס ווב", "James Webb"], ["קפלר", "Kepler"], ["שפיצר", "Spitzer"]),
        Q("בערך כמה זמן לוקח לאור השמש להגיע לכדור הארץ?", "About how long does sunlight take to reach Earth?", ["בערך 8 דקות", "About 8 minutes"], ["בערך 8 שניות", "About 8 seconds"], ["בערך 8 שעות", "About 8 hours"], ["בערך 8 ימים", "About 8 days"]),
        Q("מה מודדת שנת אור?", "What does a light-year measure?", ["מרחק", "Distance"], ["זמן", "Time"], ["בהירות", "Brightness"], ["מהירות", "Speed"]),
        Q("על איזה כוכב לכת נמצא הר הגעש הענק אולימפוס מונס?", "On which planet is the giant volcano Olympus Mons?", ["מאדים", "Mars"], ["נוגה", "Venus"], ["כדור הארץ", "Earth"], ["כוכב חמה", "Mercury"]),
        Q("ממה עשוי בעיקר שביט?", "What is a comet mostly made of?", ["קרח ואבק", "Ice and dust"], ["ברזל מותך", "Molten iron"], ["לבה רותחת", "Hot lava"], ["זהב", "Gold"]),
        Q("איזה שביט מפורסם חוזר לקרבת כדור הארץ בערך כל 76 שנה?", "Which famous comet comes back near Earth about every 76 years?", ["השביט של האלי", "Halley's Comet"], ["הייל-בופ", "Hale-Bopp"], ["שומייקר-לוי 9", "Shoemaker-Levy 9"], ["אנקה", "Encke"]),
        Q("מה קורה בליקוי חמה?", "What happens during a solar eclipse?", ["הירח מסתיר את השמש", "The Moon blocks the Sun"], ["צל כדור הארץ מכסה את הירח", "Earth's shadow covers the Moon"], ["השמש נכבית לזמן קצר", "The Sun turns off briefly"], ["עננים מסתירים את השמש", "Clouds hide the Sun"]),
        Q("מהי הסיבה העיקרית לעונות השנה בכדור הארץ?", "What is the main cause of the seasons on Earth?", ["נטיית ציר כדור הארץ", "The tilt of Earth's axis"], ["שינוי המרחק מהשמש", "Changing distance from the Sun"], ["המופעים של הירח", "The phases of the Moon"], ["שינויים בחום השמש", "Changes in the Sun's heat"]),
        Q("איך נקרא הפיצוץ העצום של כוכב גדול בסוף חייו?", "What is the huge explosion of a massive star at the end of its life called?", ["סופרנובה", "Supernova"], ["המפץ הגדול", "The Big Bang"], ["התלקחות סולארית", "Solar flare"], ["מטר מטאורים", "Meteor shower"]),
        Q("איך נקרא גוף שכוח המשיכה שלו חזק כל כך שאפילו אור לא בורח ממנו?", "What is an object whose gravity is so strong that not even light escapes?", ["חור שחור", "Black hole"], ["ערפילית", "Nebula"], ["שביט", "Comet"], ["ענק אדום", "Red giant"]),
        Q("מי הייתה האישה הראשונה בחלל?", "Who was the first woman in space?", ["ולנטינה טרשקובה", "Valentina Tereshkova"], ["סאלי רייד", "Sally Ride"], ["מיי ג׳מיסון", "Mae Jemison"], ["סבטלנה סביצקאיה", "Svetlana Savitskaya"]),
        Q("איך נקראה המשימה שהנחיתה לראשונה בני אדם על הירח?", "What was the mission that first landed people on the Moon?", ["אפולו 11", "Apollo 11"], ["אפולו 13", "Apollo 13"], ["ג׳מיני 4", "Gemini 4"], ["ווסטוק 1", "Vostok 1"]),
        Q("מי היה האדם השני שהלך על הירח?", "Who was the second person to walk on the Moon?", ["באז אולדרין", "Buzz Aldrin"], ["מייקל קולינס", "Michael Collins"], ["יורי גגרין", "Yuri Gagarin"], ["ג׳ון גלן", "John Glenn"]),
        Q("איך נקראה הכלבה שהייתה בעל החיים הראשון שהקיף את כדור הארץ?", "What was the name of the dog that was the first animal to orbit Earth?", ["לייקה", "Laika"], ["בלקה", "Belka"], ["לאסי", "Lassie"], ["סנופי", "Snoopy"]),
        Q("איזו תחנת חלל נבנתה יחד בידי ארה״ב, רוסיה, אירופה, יפן וקנדה?", "Which space station was built together by the USA, Russia, Europe, Japan and Canada?", ["תחנת החלל הבינלאומית", "International Space Station"], ["מיר", "Mir"], ["סקיילאב", "Skylab"], ["טיאנגונג", "Tiangong"]),
        Q("לאיזה כוכב לכת צפיפות נמוכה מזו של מים, כך שבאמבטיה ענקית הוא היה צף?", "Which planet is less dense than water, so it would float in a giant bathtub?", ["שבתאי", "Saturn"], ["צדק", "Jupiter"], ["כדור הארץ", "Earth"], ["מאדים", "Mars"]),
        Q("איזה כוכב לכת נראה הכי בהיר בשמי הלילה?", "Which planet shines the brightest in our night sky?", ["נוגה", "Venus"], ["צדק", "Jupiter"], ["מאדים", "Mars"], ["שבתאי", "Saturn"]),
        Q("פובוס ודימוס הם ירחים של איזה כוכב לכת?", "Phobos and Deimos are moons of which planet?", ["מאדים", "Mars"], ["צדק", "Jupiter"], ["שבתאי", "Saturn"], ["נפטון", "Neptune"]),
        Q("מה שמו של כוכב הצפון?", "What is the name of the North Star?", ["פולריס", "Polaris"], ["סיריוס", "Sirius"], ["בטלגז", "Betelgeuse"], ["וגה", "Vega"]),
        Q("העגלה הגדולה היא חלק מאיזו קבוצת כוכבים?", "The Big Dipper is part of which constellation?", ["הדובה הגדולה", "Ursa Major"], ["הדובה הקטנה", "Ursa Minor"], ["אוריון", "Orion"], ["עקרב", "Scorpius"]),
        Q("מהי הגלקסיה הספירלית הגדולה הקרובה ביותר לשביל החלב?", "What is the nearest large spiral galaxy to the Milky Way?", ["אנדרומדה", "Andromeda"], ["סומבררו", "Sombrero"], ["המערבולת", "Whirlpool"], ["גלגל העגלה", "Cartwheel"]),
        Q("למה נראה לנו שהכוכבים מנצנצים?", "Why do stars seem to twinkle?", ["תנועת האוויר באטמוספרה", "Moving air in our atmosphere"], ["הם נדלקים ונכבים", "They switch on and off"], ["הם מסתובבים מהר מאוד", "They spin very fast"], ["ענני אבק בחלל", "Dust clouds in space"]),
        Q("למה מאדים נראה אדום?", "Why does Mars look red?", ["חלודה (תחמוצת ברזל) בקרקע", "Rust (iron oxide) in its soil"], ["חם עליו מאוד", "It is very hot"], ["יש עליו ימים אדומים", "It has red oceans"], ["לבה מכסה אותו", "Lava covers it"]),
        Q("מה יוצר את הזוהר הצפוני?", "What causes the northern lights (aurora)?", ["חלקיקים מהשמש", "Particles from the Sun"], ["אור ירח שמשתקף מקרח", "Moonlight reflecting off ice"], ["סופות ברקים", "Lightning storms"], ["אורות של ערים", "City lights"]),
        Q("איך נקראים האסטרונאוטים של רוסיה (וברית המועצות)?", "What are astronauts from Russia (and the Soviet Union) called?", ["קוסמונאוטים", "Cosmonauts"], ["טאיקונאוטים", "Taikonauts"], ["ארגונאוטים", "Argonauts"], ["אווירונאוטים", "Aeronauts"]),
        Q("איך נקרא כוכב לכת שמקיף כוכב אחר, לא את השמש?", "What do we call a planet that orbits a star other than the Sun?", ["כוכב לכת חוץ-שמשי", "Exoplanet"], ["כוכב לכת ננסי", "Dwarf planet"], ["אסטרואיד", "Asteroid"], ["ירח", "Moon"]),
        Q("בערך מה המרחק הממוצע בין כדור הארץ לשמש?", "About how far is Earth from the Sun on average?", ["כ-150 מיליון ק״מ", "About 150 million km"], ["כ-15 מיליון ק״מ", "About 15 million km"], ["כ-1.5 מיליארד ק״מ", "About 1.5 billion km"], ["כ-150 אלף ק״מ", "About 150,000 km"]),
        Q("בערך כמה חזק כוח המשיכה על הירח, בהשוואה לכדור הארץ?", "About how strong is gravity on the Moon compared to Earth?", ["בערך שישית", "About one sixth"], ["בערך חצי", "About half"], ["פי 2", "Twice as strong"], ["בדיוק אותו דבר", "Exactly the same"]),
        Q("איזו משימת אפולו נאלצה לחזור בלי לנחות על הירח אחרי פיצוץ בחללית?", "Which Apollo mission had to return without landing after an explosion on board?", ["אפולו 13", "Apollo 13"], ["אפולו 11", "Apollo 11"], ["אפולו 12", "Apollo 12"], ["אפולו 17", "Apollo 17"]),
        Q("איך נקרא הטיל ששיגר את אסטרונאוטי אפולו לירח?", "What was the rocket that launched the Apollo astronauts to the Moon?", ["סטורן 5", "Saturn V"], ["פאלקון 9", "Falcon 9"], ["סויוז", "Soyuz"], ["אריאן 5", "Ariane 5"]),
        Q("באיזו מעבורת חלל טס אילן רמון ב-2003?", "In which space shuttle did Ilan Ramon fly in 2003?", ["קולומביה", "Columbia"], ["צ׳לנג׳ר", "Challenger"], ["דיסקברי", "Discovery"], ["אטלנטיס", "Atlantis"]),
        Q("איזה כוכב לכת מסתובב כשהוא שוכב כמעט על הצד?", "Which planet spins while tipped over almost on its side?", ["אוראנוס", "Uranus"], ["נפטון", "Neptune"], ["שבתאי", "Saturn"], ["מאדים", "Mars"]),
        Q("לאיזה ירח, היחיד במערכת השמש, יש אטמוספרה סמיכה?", "Which moon is the only one in the Solar System with a thick atmosphere?", ["טיטאן", "Titan"], ["גנימד", "Ganymede"], ["הירח שלנו", "Our Moon"], ["פובוס", "Phobos"]),
        Q("איזה ירח של צדק מכוסה בהרי געש פעילים?", "Which moon of Jupiter is covered with active volcanoes?", ["איו", "Io"], ["אירופה", "Europa"], ["קליסטו", "Callisto"], ["גנימד", "Ganymede"]),
        Q("מהו הגוף הגדול ביותר בחגורת האסטרואידים?", "What is the largest object in the asteroid belt?", ["קרס", "Ceres"], ["וסטה", "Vesta"], ["פלוטו", "Pluto"], ["אריס", "Eris"]),
        Q("באיזה צבע זוהרים הכוכבים החמים ביותר?", "What colour are the hottest stars?", ["כחול", "Blue"], ["אדום", "Red"], ["צהוב", "Yellow"], ["כתום", "Orange"]),
        Q("בערך בת כמה מערכת השמש?", "About how old is the Solar System?", ["כ-4.6 מיליארד שנה", "About 4.6 billion years"], ["כ-4.6 מיליון שנה", "About 4.6 million years"], ["כ-46 מיליארד שנה", "About 46 billion years"], ["כ-460 אלף שנה", "About 460,000 years"]),
        Q("מי היה האמריקאי הראשון שטס לחלל?", "Who was the first American to fly into space?", ["אלן שפרד", "Alan Shepard"], ["ג׳ון גלן", "John Glenn"], ["ניל ארמסטרונג", "Neil Armstrong"], ["באז אולדרין", "Buzz Aldrin"]),
        Q("מי היה האדם הראשון שיצא מחללית לטיול בחלל, ב-1965?", "Who was the first person to leave a spacecraft for a spacewalk, in 1965?", ["אלכסיי לאונוב", "Alexei Leonov"], ["יורי גגרין", "Yuri Gagarin"], ["אד וייט", "Ed White"], ["ניל ארמסטרונג", "Neil Armstrong"]),
        Q("איזה כוכב לכת התגלה ב-1846 בזכות חישובים מתמטיים, עוד לפני שנצפה?", "Which planet was found in 1846 thanks to math, before anyone saw it?", ["נפטון", "Neptune"], ["אוראנוס", "Uranus"], ["שבתאי", "Saturn"], ["צדק", "Jupiter"]),
        Q("באיזו שנה התגלה פלוטו?", "In what year was Pluto discovered?", ["1930", "1930"], ["1880", "1880"], ["1905", "1905"], ["1955", "1955"]),
        Q("בערך כמה כדורי ארץ היו יכולים להיכנס בתוך השמש?", "About how many Earths could fit inside the Sun?", ["כ-1.3 מיליון", "About 1.3 million"], ["כ-1,300", "About 1,300"], ["כ-13,000", "About 13,000"], ["כ-1.3 מיליארד", "About 1.3 billion"]),
        Q("בערך מה המרחק הממוצע בין כדור הארץ לירח?", "About how far is the Moon from Earth on average?", ["כ-384,000 ק״מ", "About 384,000 km"], ["כ-38,400 ק״מ", "About 38,400 km"], ["כ-3.84 מיליון ק״מ", "About 3.84 million km"], ["כ-3,840 ק״מ", "About 3,840 km"]),
        Q("בערך כמה ימים של כדור הארץ נמשכת שנה אחת על מאדים?", "About how many Earth days long is one year on Mars?", ["687", "687"], ["365", "365"], ["225", "225"], ["88", "88"]),
        Q("איזה תהליך מייצר את האנרגיה של השמש?", "What process produces the Sun's energy?", ["היתוך גרעיני", "Nuclear fusion"], ["ביקוע גרעיני", "Nuclear fission"], ["שריפת פחם", "Burning coal"], ["שריפת גז", "Burning gas"]),
        Q("איזו שכבה חיצונית זוהרת של השמש אפשר לראות בליקוי חמה מלא?", "Which glowing outer layer of the Sun can be seen in a total solar eclipse?", ["הקורונה", "The corona"], ["הליבה", "The core"], ["הקרום", "The crust"], ["המעטפת", "The mantle"]),
        Q("איזו חללית הייתה הראשונה שהגיעה לחלל הבין-כוכבי?", "Which spacecraft was the first to reach interstellar space?", ["וויאג׳ר 1", "Voyager 1"], ["וויאג׳ר 2", "Voyager 2"], ["אפולו 11", "Apollo 11"], ["האבל", "Hubble"]),
        Q("איזו מדינה ביצעה ב-2019 את הנחיתה הרכה הראשונה בצד הרחוק של הירח?", "Which country made the first soft landing on the far side of the Moon, in 2019?", ["סין", "China"], ["ארצות הברית", "The United States"], ["רוסיה", "Russia"], ["הודו", "India"]),
        Q("בערך מהי מהירות האור?", "About how fast does light travel?", ["כ-300,000 ק״מ בשנייה", "About 300,000 km per second"], ["כ-300 ק״מ בשנייה", "About 300 km per second"], ["כ-3,000 ק״מ בשנייה", "About 3,000 km per second"], ["כ-30 מיליון ק״מ בשנייה", "About 30 million km per second"]),
        Q("חוץ מהשמש, מהו הכוכב הבהיר ביותר בשמי הלילה?", "Apart from the Sun, which is the brightest star in the night sky?", ["סיריוס", "Sirius"], ["פולריס", "Polaris"], ["בטלגז", "Betelgeuse"], ["וגה", "Vega"]),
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
        Q("למה הופך זחל?", "What does a caterpillar turn into?", ["פרפר", "Butterfly"], ["חיפושית", "Beetle"], ["דבורה", "Bee"], ["שפירית", "Dragonfly"]),
        Q("מהי הציפור הגדולה ביותר בעולם?", "What is the largest bird in the world?", ["יען", "Ostrich"], ["עיט", "Eagle"], ["ברבור", "Swan"], ["שקנאי", "Pelican"]),
        Q("מה מייצרות הדבורים?", "What do bees make?", ["דבש", "Honey"], ["משי", "Silk"], ["חלב", "Milk"], ["פנינים", "Pearls"]),
        Q("איך נקרא הגור של הצפרדע?", "What is a baby frog called?", ["ראשן", "Tadpole"], ["אפרוח", "Chick"], ["סייח", "Foal"], ["גדי", "Kid"]),
        Q("איך נקרא הגור של הפרה?", "What is a baby cow called?", ["עגל", "Calf"], ["סייח", "Foal"], ["טלה", "Lamb"], ["גדי", "Kid"]),
        Q("ממה ניזונות בעיקר הפנדות הענקיות?", "What do giant pandas mainly eat?", ["במבוק", "Bamboo"], ["דגים", "Fish"], ["אקליפטוס", "Eucalyptus"], ["חרקים", "Insects"]),
        Q("ממה ניזונות בעיקר הקואלות?", "What do koalas mainly eat?", ["עלי אקליפטוס", "Eucalyptus leaves"], ["במבוק", "Bamboo"], ["חרקים", "Insects"], ["דגים", "Fish"]),
        Q("באיזה אזור בעולם חיים דובי הקוטב?", "In which part of the world do polar bears live?", ["הקוטב הצפוני", "The Arctic"], ["אנטארקטיקה", "Antarctica"], ["מדבר סהרה", "The Sahara Desert"], ["יער האמזונס", "The Amazon rainforest"]),
        Q("איזו מהציפורים האלה אינה יכולה לעוף?", "Which of these birds cannot fly?", ["פינגווין", "Penguin"], ["עיט", "Eagle"], ["יונה", "Pigeon"], ["ינשוף", "Owl"]),
        Q("באמצעות מה נושמים רוב הדגים?", "What do most fish use to breathe?", ["זימים", "Gills"], ["ריאות", "Lungs"], ["סנפירים", "Fins"], ["קשקשים", "Scales"]),
        Q("איך נקרא בעל חיים שאוכל רק צמחים?", "What is an animal that eats only plants called?", ["אוכל עשב", "Herbivore"], ["טורף", "Carnivore"], ["אוכל כל", "Omnivore"], ["אוכל נבלות", "Scavenger"]),
        Q("איפה נושאת אם הקנגורו את הגור שלה?", "Where does a mother kangaroo carry her baby?", ["בכיס שעל בטנה", "In a pouch on her belly"], ["על הגב", "On her back"], ["בפה", "In her mouth"], ["על הזנב", "On her tail"]),
        Q("באיזו תנוחה נחים רוב העטלפים?", "How do most bats rest?", ["תלויים הפוך", "Hanging upside down"], ["שוכבים על הגב", "Lying on their backs"], ["עומדים על רגל אחת", "Standing on one leg"], ["צפים על המים", "Floating on water"]),
        Q("מהו בעל החיים הגדול ביותר שחי על היבשה?", "What is the largest land animal?", ["פיל אפריקני", "African elephant"], ["קרנף", "Rhinoceros"], ["היפופוטם", "Hippopotamus"], ["ג׳ירפה", "Giraffe"]),
        Q("איזה חרק מפיק אור בלילה?", "Which insect gives off light at night?", ["גחלילית", "Firefly"], ["יתוש", "Mosquito"], ["פרת משה רבנו", "Ladybug"], ["נמלה", "Ant"]),
        Q("מה יש לקיפוד על הגב?", "What does a hedgehog have on its back?", ["קוצים", "Spines"], ["נוצות", "Feathers"], ["קשקשים", "Scales"], ["שריון", "A shell"]),
        Q("איך נקרא מדען שחוקר בעלי חיים?", "What is a scientist who studies animals called?", ["זואולוג", "Zoologist"], ["בוטנאי", "Botanist"], ["גאולוג", "Geologist"], ["אסטרונום", "Astronomer"]),
        Q("איפה מטילים צבי הים את הביצים שלהם?", "Where do sea turtles lay their eggs?", ["בחול על החוף", "In the sand on a beach"], ["על קרקעית הים", "On the sea floor"], ["על אלמוגים", "On coral reefs"], ["על גבי אצות", "On floating seaweed"]),
        Q("מי מטילה את הביצים בכוורת דבורים?", "Who lays the eggs in a beehive?", ["המלכה", "The queen"], ["הזכרים", "The males"], ["הזחלים", "The larvae"], ["המלך", "The king"]),
        Q("איזה בעל חיים ידוע בכך שהוא בונה סכרים בנהרות?", "Which animal is famous for building dams in rivers?", ["בונה", "Beaver"], ["לוטרה", "Otter"], ["צפרדע", "Frog"], ["סנאי", "Squirrel"]),
        Q("איך נקראת השינה הארוכה של בעלי חיים כמו הקיפוד בחורף?", "What is the long winter sleep of animals like hedgehogs called?", ["תרדמת חורף", "Hibernation"], ["נדידה", "Migration"], ["הסוואה", "Camouflage"], ["התנשלות", "Molting"]),
        Q("במה משתמשת הזיקית כדי לתפוס חרקים?", "What does a chameleon use to catch insects?", ["לשון ארוכה", "A long tongue"], ["טפרים חדים", "Sharp claws"], ["הזנב", "Its tail"], ["קורי משי", "Silk threads"]),
        Q("במה מאכילות כל אמהות היונקים את הגורים שלהן?", "What do all mammal mothers feed their babies?", ["חלב", "Milk"], ["זרעים", "Seeds"], ["צוף", "Nectar"], ["חרקים", "Insects"]),
        Q("מה מכסה את רוב גופה של ציפור?", "What covers most of a bird's body?", ["נוצות", "Feathers"], ["פרווה", "Fur"], ["קשקשים", "Scales"], ["שריון", "A shell"]),
        Q("איך נחשים אוכלים את הטרף שלהם?", "How do snakes eat their prey?", ["בולעים אותו שלם", "They swallow it whole"], ["לועסים אותו לאט", "They chew it slowly"], ["חותכים בטפרים", "They cut it with claws"], ["מוצצים ממנו מיץ", "They suck out its juices"]),
        Q("לאיזו ציפור יש שק גדול מתחת למקור לדיג?", "Which bird has a big pouch under its beak for catching fish?", ["שקנאי", "Pelican"], ["חסידה", "Stork"], ["פלמינגו", "Flamingo"], ["תוכי", "Parrot"]),
        Q("איזה בעל חיים מתיז ריח רע כדי להגן על עצמו?", "Which animal sprays a bad smell to defend itself?", ["בואש", "Skunk"], ["ארנב", "Rabbit"], ["סנאי", "Squirrel"], ["דביבון", "Raccoon"]),
        Q("מאיזה בעל חיים בר התפתחו הכלבים?", "From which wild animal did dogs come?", ["זאב", "Wolf"], ["שועל", "Fox"], ["צבוע", "Hyena"], ["דוב", "Bear"]),
        Q("מהי הציפור הלאומית של ישראל?", "What is the national bird of Israel?", ["דוכיפת", "Hoopoe"], ["נשר", "Vulture"], ["חסידה", "Stork"], ["יונה", "Dove"]),
        Q("איזה דג מתנפח כמו כדור כשהוא בסכנה?", "Which fish puffs up like a ball when in danger?", ["אבו נפחא", "Pufferfish"], ["דג ליצן", "Clownfish"], ["טונה", "Tuna"], ["סלמון", "Salmon"]),
        Q("כמה דבשות יש לגמל הערבי?", "How many humps does an Arabian camel have?", ["1", "1"], ["2", "2"], ["3", "3"], ["0", "0"]),
        Q("איזה זחל מייצר חוטים שמהם מכינים בד יוקרתי?", "Which caterpillar makes threads used for fancy fabric?", ["תולעת משי", "Silkworm"], ["זחל דבורה", "Bee larva"], ["זחל נמלה", "Ant larva"], ["זחל יתוש", "Mosquito larva"]),
        Q("מהו החתול הגדול ביותר בעולם?", "What is the largest cat in the world?", ["טיגריס", "Tiger"], ["אריה", "Lion"], ["ברדלס", "Cheetah"], ["יגואר", "Jaguar"]),
        Q("מהו הדג הגדול ביותר בעולם?", "What is the largest fish in the world?", ["כריש לווייתני", "Whale shark"], ["כריש לבן", "Great white shark"], ["לווייתן כחול", "Blue whale"], ["טונה", "Tuna"]),
        Q("איזה מבעלי החיים האלה הוא יונק שמטיל ביצים?", "Which of these is a mammal that lays eggs?", ["ברווזן", "Platypus"], ["קנגורו", "Kangaroo"], ["קואלה", "Koala"], ["בונה", "Beaver"]),
        Q("איך נקרא בעל חיים שפעיל בעיקר בלילה?", "What is an animal that is active mainly at night called?", ["לילי", "Nocturnal"], ["יומי", "Diurnal"], ["נודד", "Migratory"], ["ימי", "Marine"]),
        Q("מי מאלה הוא זוחל?", "Which of these is a reptile?", ["תנין", "Crocodile"], ["צפרדע", "Frog"], ["סלמנדרה", "Salamander"], ["צלופח", "Eel"]),
        Q("כמה כנפיים יש לדבורה?", "How many wings does a bee have?", ["4", "4"], ["2", "2"], ["6", "6"], ["8", "8"]),
        Q("אצל איזה בעל חיים הזכר נושא את הביצים ו״יולד״ את הצאצאים?", "In which animal does the male carry the eggs and give birth?", ["סוסון ים", "Seahorse"], ["דולפין", "Dolphin"], ["דג ליצן", "Clownfish"], ["תמנון", "Octopus"]),
        Q("איזה בעל חיים יכול להשיר את זנבו ולגדל זנב חדש?", "Which animal can drop its tail and grow a new one?", ["לטאה", "Lizard"], ["נחש", "Snake"], ["צב", "Turtle"], ["כלב", "Dog"]),
        Q("איזו ציפור יכולה לעוף גם אחורה?", "Which bird can fly backwards?", ["יונק הדבש", "Hummingbird"], ["עיט", "Eagle"], ["סנונית", "Swallow"], ["ינשוף", "Owl"]),
        Q("מה גורם לפלמינגו להיות ורוד?", "What makes flamingos pink?", ["המזון שהם אוכלים", "The food they eat"], ["קרני השמש", "Sunlight"], ["המים הקרים", "Cold water"], ["הגיל שלהם", "Their age"]),
        Q("מהי הלטאה הגדולה ביותר בעולם?", "What is the largest lizard in the world?", ["דרקון קומודו", "Komodo dragon"], ["איגואנה", "Iguana"], ["זיקית", "Chameleon"], ["שממית", "Gecko"]),
        Q("ממה עשויים קורי העכביש?", "What is a spider's web made of?", ["משי", "Silk"], ["שיער", "Hair"], ["רוק", "Saliva"], ["סיבי צמחים", "Plant fibers"]),
        Q("איך מוצאים עטלפים רבים מזון בחושך?", "How do many bats find food in the dark?", ["בעזרת הדים", "By listening to echoes"], ["בעזרת זוהר מגופם", "By glowing"], ["לפי הכוכבים", "By following the stars"], ["בעזרת חום השמש", "By using the sun's heat"]),
        Q("לאיזה מבעלי החיים האלה אין מוח?", "Which of these animals has no brain?", ["מדוזה", "Jellyfish"], ["כריש", "Shark"], ["דולפין", "Dolphin"], ["תמנון", "Octopus"]),
        Q("מי מאלה הוא דג?", "Which of these is a fish?", ["סוסון ים", "Seahorse"], ["מדוזה", "Jellyfish"], ["כוכב ים", "Starfish"], ["צב ים", "Sea turtle"]),
        Q("ממה ניזון בעיקר הלווייתן הכחול?", "What does the blue whale mainly eat?", ["קריל", "Krill"], ["כרישים", "Sharks"], ["כלבי ים", "Seals"], ["אצות", "Seaweed"]),
        Q("היעל, שחי בעין גדי, הוא סוג של איזה בעל חיים?", "The ibex of Ein Gedi is a kind of which animal?", ["עז בר", "Wild goat"], ["צבי", "Gazelle"], ["אייל", "Deer"], ["סוס בר", "Wild horse"]),
        Q("מהו קוף האדם הגדול ביותר?", "What is the largest ape?", ["גורילה", "Gorilla"], ["שימפנזה", "Chimpanzee"], ["אורנגאוטן", "Orangutan"], ["בבון", "Baboon"]),
        Q("מהו המכרסם הגדול ביותר בעולם?", "What is the largest rodent in the world?", ["קפיברה", "Capybara"], ["בונה", "Beaver"], ["דורבן", "Porcupine"], ["חולדה", "Rat"]),
        Q("אילו יתושים עוקצים בני אדם כדי למצוץ דם?", "Which mosquitoes bite people to drink blood?", ["רק הנקבות", "Only the females"], ["רק הזכרים", "Only the males"], ["גם זכרים וגם נקבות", "Both males and females"], ["רק הזחלים", "Only the larvae"]),
        Q("מי מאלה הוא בעל דם קר?", "Which of these animals is cold-blooded?", ["נחש", "Snake"], ["כלב", "Dog"], ["עיט", "Eagle"], ["לווייתן", "Whale"]),
        Q("איזה בעל חיים ימי מתיז דיו כדי לברוח מאויבים?", "Which sea animal squirts ink to escape enemies?", ["דיונון", "Squid"], ["כריש", "Shark"], ["דולפין", "Dolphin"], ["סוסון ים", "Seahorse"]),
        Q("בתוך מה חי הדג הליצן?", "What does a clownfish live in?", ["שושנת ים", "A sea anemone"], ["ספוג ים", "A sea sponge"], ["צדפה", "A clam shell"], ["אצה", "Seaweed"]),
        Q("באיזו מדינה חי הקיווי בטבע?", "In which country does the kiwi bird live in the wild?", ["ניו זילנד", "New Zealand"], ["אוסטרליה", "Australia"], ["דרום אפריקה", "South Africa"], ["ברזיל", "Brazil"]),
        Q("איזו ציפור היא הסמל הלאומי של ארצות הברית?", "Which bird is the national symbol of the USA?", ["עיטם לבן־ראש", "Bald eagle"], ["תרנגול הודו", "Turkey"], ["ינשוף", "Owl"], ["תוכי", "Parrot"]),
        Q("פרת משה רבנו היא סוג של איזה חרק?", "A ladybug is a type of which insect?", ["חיפושית", "Beetle"], ["זבוב", "Fly"], ["דבורה", "Bee"], ["נמלה", "Ant"]),
        Q("שמו של איזה בעל חיים פירושו ביוונית ״סוס הנהר״?", "Which animal's name means 'river horse' in Greek?", ["היפופוטם", "Hippopotamus"], ["קרנף", "Rhinoceros"], ["תנין", "Crocodile"], ["ניבתן", "Walrus"]),
        Q("האם צב יכול לצאת מהשריון שלו?", "Can a turtle crawl out of its shell?", ["לא, השריון מחובר לשלד", "No, it is part of its skeleton"], ["כן, בלילה", "Yes, at night"], ["כן, כשהוא גדל", "Yes, when it grows"], ["כן, בחורף", "Yes, in winter"]),
        Q("איזה בעל חיים ימי יכול לגדל מחדש זרוע שאיבד?", "Which sea animal can regrow a lost arm?", ["כוכב ים", "Starfish"], ["כריש", "Shark"], ["דולפין", "Dolphin"], ["כלב ים", "Seal"]),
        Q("איזה חתול גדול חי בקבוצות משפחתיות גדולות?", "Which big cat lives in large family groups?", ["אריה", "Lion"], ["טיגריס", "Tiger"], ["נמר", "Leopard"], ["יגואר", "Jaguar"]),
        Q("למה אין דגים בים המלח?", "Why are there no fish in the Dead Sea?", ["המים מלוחים מדי", "The water is too salty"], ["המים קרים מדי", "The water is too cold"], ["הים עמוק מדי", "The sea is too deep"], ["אין שם אור", "There is no light"]),
        Q("לאיזו משפחה שייכת הפנדה הענקית?", "Which animal family does the giant panda belong to?", ["דובים", "Bears"], ["דביבונים", "Raccoons"], ["חתולים", "Cats"], ["קופים", "Monkeys"]),
        Q("הקואלה אינה דוב. לאיזו קבוצה היא שייכת?", "The koala is not a bear. Which group does it belong to?", ["חיות כיס", "Marsupials"], ["מכרסמים", "Rodents"], ["קופים", "Monkeys"], ["חתולים", "Cats"]),
        Q("למי מבעלי החיים האלה ההיריון הארוך ביותר?", "Which of these animals is pregnant the longest?", ["פיל", "Elephant"], ["פרה", "Cow"], ["סוס", "Horse"], ["אדם", "Human"]),
        Q("מהו מין הפינגווין הגדול ביותר?", "What is the largest kind of penguin?", ["פינגווין קיסרי", "Emperor penguin"], ["פינגווין מלכותי", "King penguin"], ["פינגווין אדלי", "Adélie penguin"], ["פינגווין גלפגוס", "Galápagos penguin"]),
        Q("מכמה חלקי גוף עיקריים בנוי חרק?", "How many main body parts does an insect have?", ["3", "3"], ["2", "2"], ["4", "4"], ["5", "5"]),
        Q("מה אגור בדבשת של הגמל?", "What is stored in a camel's hump?", ["שומן", "Fat"], ["מים", "Water"], ["חלב", "Milk"], ["אוויר", "Air"]),
        Q("אילו ציפורים נודדות מגיעות בעשרות אלפים לעמק החולה בחורף?", "Which migrating birds gather by the tens of thousands in the Hula Valley in winter?", ["עגורים", "Cranes"], ["פינגווינים", "Penguins"], ["תוכים", "Parrots"], ["טווסים", "Peacocks"]),
        Q("כמה לבבות יש לתמנון?", "How many hearts does an octopus have?", ["3", "3"], ["1", "1"], ["2", "2"], ["8", "8"]),
        Q("מה צבע העור של דוב הקוטב, מתחת לפרווה?", "What color is a polar bear's skin under its fur?", ["שחור", "Black"], ["לבן", "White"], ["ורוד", "Pink"], ["צהוב", "Yellow"]),
        Q("באיזה אי גדול ליד אפריקה חיים הלמורים בטבע?", "On which large island near Africa do lemurs live in the wild?", ["מדגסקר", "Madagascar"], ["איסלנד", "Iceland"], ["קפריסין", "Cyprus"], ["סיציליה", "Sicily"]),
        Q("איזו ציפור היא המהירה ביותר בצלילה?", "Which bird is the fastest when diving?", ["בז נודד", "Peregrine falcon"], ["יען", "Ostrich"], ["סנונית", "Swallow"], ["שקנאי", "Pelican"]),
        Q("כמה חדרים יש בלב של ציפור?", "How many chambers does a bird's heart have?", ["4", "4"], ["2", "2"], ["3", "3"], ["1", "1"]),
        Q("מהו הזוחל הגדול ביותר בעולם?", "What is the largest reptile in the world?", ["תנין מים מלוחים", "Saltwater crocodile"], ["אנקונדה", "Anaconda"], ["צב גלפגוס", "Galápagos tortoise"], ["איגואנה", "Iguana"]),
        Q("לאיזו ציפור מוטת הכנפיים הרחבה ביותר?", "Which bird has the widest wingspan?", ["אלבטרוס נודד", "Wandering albatross"], ["עיט זהוב", "Golden eagle"], ["חסידה לבנה", "White stork"], ["ברבור", "Swan"]),
        Q("לאיזו קבוצת בעלי חיים שייך התמנון?", "Which group of animals does the octopus belong to?", ["רכיכות", "Mollusks"], ["דגים", "Fish"], ["סרטנאים", "Crustaceans"], ["זוחלים", "Reptiles"]),
        Q("לאיזו קבוצת בעלי חיים שייך העקרב?", "Which group of animals does the scorpion belong to?", ["עכבישנאים", "Arachnids"], ["חרקים", "Insects"], ["סרטנאים", "Crustaceans"], ["זוחלים", "Reptiles"]),
        Q("ה״קרן״ הארוכה של הנרוול היא בעצם מה?", "What is the narwhal's long 'horn' really?", ["שן", "A tooth"], ["קרן", "A horn"], ["אף", "A nose"], ["סנפיר", "A fin"]),
        Q("לכמה חלקים מחולקת הקיבה של הפרה?", "How many parts is a cow's stomach divided into?", ["4", "4"], ["1", "1"], ["2", "2"], ["7", "7"]),
        Q("באילו איים חיים האורנגאוטנים בטבע?", "On which islands do orangutans live in the wild?", ["בורנאו וסומטרה", "Borneo and Sumatra"], ["מדגסקר וסרי לנקה", "Madagascar and Sri Lanka"], ["ניו זילנד וטסמניה", "New Zealand and Tasmania"], ["קובה וג׳מייקה", "Cuba and Jamaica"]),
        Q("מהו בעצם האלמוג?", "What is coral?", ["בעל חיים", "An animal"], ["צמח", "A plant"], ["אבן", "A rock"], ["אצה", "A seaweed"]),
        Q("כמה אצבעות יש ליען בכל רגל?", "How many toes does an ostrich have on each foot?", ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]),
        Q("איזו ציפור מטילה את ביציה בקינים של ציפורים אחרות?", "Which bird lays its eggs in other birds' nests?", ["קוקייה", "Cuckoo"], ["יונה", "Pigeon"], ["דרור", "Sparrow"], ["סנונית", "Swallow"]),
        Q("ממה עשויה הקרן של הקרנף?", "What is a rhino's horn made of?", ["קרטין, כמו ציפורניים", "Keratin, like fingernails"], ["עצם", "Bone"], ["שנהב", "Ivory"], ["שן", "Tooth"]),
        Q("ממה עשוי השלד של הכריש?", "What is a shark's skeleton made of?", ["סחוס", "Cartilage"], ["עצם", "Bone"], ["שנהב", "Ivory"], ["שריון", "Shell"]),
        Q("כמה חוליות צוואר יש לג׳ירפה?", "How many neck bones does a giraffe have?", ["7", "7"], ["14", "14"], ["21", "21"], ["30", "30"]),
        Q("מה מאפשר לשממית לטפס על קירות חלקים?", "What lets a gecko climb smooth walls?", ["שערות זעירות בכפות הרגליים", "Tiny hairs on its toes"], ["דבק שהיא מפרישה", "Glue it makes"], ["ציפורניים ארוכות", "Long claws"], ["זנב דביק", "A sticky tail"]),
        Q("מי הם הקרובים הגדולים של שפן הסלע?", "Which big animals are close relatives of the rock hyrax?", ["פילים", "Elephants"], ["ארנבים", "Rabbits"], ["חולדות", "Rats"], ["סנאים", "Squirrels"]),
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
        Q("איזה חלק בשלד מגן על המוח?", "Which part of the skeleton protects the brain?", ["הגולגולת", "The skull"], ["עמוד השדרה", "The spine"], ["בית החזה", "The rib cage"], ["האגן", "The pelvis"]),
        Q("אילו עצמות מגינות על הלב ועל הריאות?", "Which bones protect the heart and lungs?", ["הצלעות", "The ribs"], ["עצמות הירך", "The thigh bones"], ["הגולגולת", "The skull"], ["עצמות האגן", "The pelvic bones"]),
        Q("כמה ריאות יש לאדם?", "How many lungs does a person have?", ["2", "2"], ["1", "1"], ["3", "3"], ["4", "4"]),
        Q("האף הוא האיבר של איזה חוש?", "The nose is the organ of which sense?", ["חוש הריח", "Smell"], ["חוש הטעם", "Taste"], ["חוש השמיעה", "Hearing"], ["חוש המישוש", "Touch"]),
        Q("כמה חושים מונים באופן מסורתי?", "How many senses are traditionally counted?", ["5", "5"], ["3", "3"], ["4", "4"], ["2", "2"]),
        Q("איך נקרא החלק הצבעוני בעין?", "What is the colored part of the eye called?", ["הקשתית", "The iris"], ["האישון", "The pupil"], ["הרשתית", "The retina"], ["העדשה", "The lens"]),
        Q("איך נקרא הפתח השחור שבמרכז העין?", "What is the black opening in the center of the eye called?", ["האישון", "The pupil"], ["הקשתית", "The iris"], ["הקרנית", "The cornea"], ["העפעף", "The eyelid"]),
        Q("כמה שיניים יש במערכת מלאה של שיניים קבועות?", "How many teeth are in a full set of adult teeth?", ["32", "32"], ["20", "20"], ["26", "26"], ["40", "40"]),
        Q("כמה שיני חלב יש לילדים?", "How many baby teeth do children have?", ["20", "20"], ["16", "16"], ["24", "24"], ["32", "32"]),
        Q("מהו החומר הקשה ביותר בגוף האדם?", "What is the hardest substance in the human body?", ["אמייל השן", "Tooth enamel"], ["עצם", "Bone"], ["ציפורניים", "Fingernails"], ["סחוס", "Cartilage"]),
        Q("איפה מתחיל עיכול המזון?", "Where does the digestion of food begin?", ["בפה", "In the mouth"], ["בקיבה", "In the stomach"], ["במעי הדק", "In the small intestine"], ["בוושט", "In the esophagus"]),
        Q("איזה צינור מוביל את המזון מהפה אל הקיבה?", "Which tube carries food from the mouth to the stomach?", ["הוושט", "The esophagus"], ["קנה הנשימה", "The windpipe"], ["המעי הגס", "The large intestine"], ["המעי הדק", "The small intestine"]),
        Q("באיזה איבר נספגים רוב חומרי המזון אל הדם?", "In which organ are most nutrients absorbed into the blood?", ["המעי הדק", "The small intestine"], ["הקיבה", "The stomach"], ["המעי הגס", "The large intestine"], ["הוושט", "The esophagus"]),
        Q("איזה איבר מייצר את המרה, נוזל שעוזר לעכל שומנים?", "Which organ makes bile, a juice that helps digest fats?", ["הכבד", "The liver"], ["כיס המרה", "The gallbladder"], ["הקיבה", "The stomach"], ["הכליות", "The kidneys"]),
        Q("איזה שריר שנמצא מתחת לריאות עוזר לנו לנשום?", "Which muscle below the lungs helps us breathe?", ["הסרעפת", "The diaphragm"], ["שריר הלב", "The heart muscle"], ["השריר הדו־ראשי", "The biceps"], ["שריר הירך", "The thigh muscle"]),
        Q("איזה גז פסולת הגוף מוציא כשאנחנו נושפים?", "Which waste gas does the body get rid of when we breathe out?", ["פחמן דו־חמצני", "Carbon dioxide"], ["חמצן", "Oxygen"], ["הליום", "Helium"], ["ניאון", "Neon"]),
        Q("איך נקראות שקיות האוויר הזעירות שבריאות?", "What are the tiny air sacs in the lungs called?", ["נאדיות", "Alveoli"], ["נימים", "Capillaries"], ["סיסים", "Villi"], ["חוליות", "Vertebrae"]),
        Q("איזה צינור מוביל אוויר מהגרון אל הריאות?", "Which tube carries air from the throat to the lungs?", ["קנה הנשימה", "The windpipe"], ["הוושט", "The esophagus"], ["אבי העורקים", "The aorta"], ["חוט השדרה", "The spinal cord"]),
        Q("איך נקראים כלי הדם שמובילים דם מן הלב?", "What are the blood vessels that carry blood away from the heart?", ["עורקים", "Arteries"], ["ורידים", "Veins"], ["נימים", "Capillaries"], ["גידים", "Tendons"]),
        Q("איך נקראים כלי הדם הדקים ביותר בגוף?", "What are the thinnest blood vessels in the body called?", ["נימים", "Capillaries"], ["עורקים", "Arteries"], ["ורידים", "Veins"], ["אבי העורקים", "The aorta"]),
        Q("מהו העורק הגדול ביותר בגוף?", "What is the largest artery in the body?", ["אבי העורקים", "The aorta"], ["עורק התרדמה", "The carotid artery"], ["עורק הירך", "The femoral artery"], ["עורק הזרוע", "The brachial artery"]),
        Q("אילו תאי דם עוזרים להגן על הגוף מפני חיידקים?", "Which blood cells help protect the body from germs?", ["תאי דם לבנים", "White blood cells"], ["תאי דם אדומים", "Red blood cells"], ["טסיות", "Platelets"], ["תאי שומן", "Fat cells"]),
        Q("מה בדם אחראי בעיקר על קרישה שעוצרת דימום מחתך קטן?", "What in the blood mainly makes it clot to stop bleeding from a small cut?", ["טסיות", "Platelets"], ["תאי דם אדומים", "Red blood cells"], ["תאי דם לבנים", "White blood cells"], ["תאי עצב", "Nerve cells"]),
        Q("איך נקרא החלק הנוזלי של הדם?", "What is the liquid part of the blood called?", ["פלזמה", "Plasma"], ["לימפה", "Lymph"], ["רוק", "Saliva"], ["מרה", "Bile"]),
        Q("איזו מתכת נמצאת בהמוגלובין, החומר שנושא חמצן בדם?", "Which metal is in hemoglobin, the substance that carries oxygen in blood?", ["ברזל", "Iron"], ["נחושת", "Copper"], ["זהב", "Gold"], ["אלומיניום", "Aluminum"]),
        Q("מה מרגישים כשבודקים את הדופק בפרק כף היד?", "What do you feel when you check your pulse on your wrist?", ["פעימות הלב", "Heartbeats"], ["נשימות", "Breaths"], ["תנועת עצמות", "Bones moving"], ["רעד של שרירים", "Muscles shaking"]),
        Q("מהי בערך טמפרטורת הגוף התקינה של אדם?", "Roughly what is a normal human body temperature?", ["37 מעלות", "37°C"], ["33 מעלות", "33°C"], ["40 מעלות", "40°C"], ["30 מעלות", "30°C"]),
        Q("איך נקראת העצם הקטנה שבחזית הברך?", "What is the small bone at the front of the knee called?", ["פיקת הברך", "The kneecap"], ["עצם הבריח", "The collarbone"], ["עצם השכמה", "The shoulder blade"], ["עצם העקב", "The heel bone"]),
        Q("איך נקראות העצמות שמרכיבות את עמוד השדרה?", "What are the bones that make up the spine called?", ["חוליות", "Vertebrae"], ["צלעות", "Ribs"], ["גידים", "Tendons"], ["פרקים", "Joints"]),
        Q("על מה מגן עמוד השדרה?", "What does the spine protect?", ["על חוט השדרה", "The spinal cord"], ["על הקיבה", "The stomach"], ["על הכבד", "The liver"], ["על העיניים", "The eyes"]),
        Q("מה מחבר בין השרירים לעצמות?", "What connects muscles to bones?", ["גידים", "Tendons"], ["רצועות", "Ligaments"], ["כלי דם", "Blood vessels"], ["עצבים", "Nerves"]),
        Q("איזה סוג מפרק יש בכתף, שמאפשר לסובב את היד במעגל?", "What type of joint is the shoulder, letting the arm swing in a circle?", ["מפרק כדורי", "Ball-and-socket joint"], ["מפרק ציר", "Hinge joint"], ["מפרק סיבובי", "Pivot joint"], ["מפרק קבוע", "Fixed joint"]),
        Q("איך שרירים מזיזים את העצמות?", "How do muscles move bones?", ["הם מושכים אותן", "By pulling them"], ["הם דוחפים אותן", "By pushing them"], ["הם מתמלאים באוויר", "By filling with air"], ["הם מסתובבים", "By spinning"]),
        Q("איזה שריר בחלק הקדמי של הזרוע מכופף את המרפק?", "Which muscle on the front of the upper arm bends the elbow?", ["השריר הדו־ראשי", "The biceps"], ["השריר התלת־ראשי", "The triceps"], ["שריר השוק", "The calf muscle"], ["הסרעפת", "The diaphragm"]),
        Q("ממה עשוי הלב בעיקר?", "What is the heart mostly made of?", ["שריר", "Muscle"], ["עצם", "Bone"], ["סחוס", "Cartilage"], ["שומן", "Fat"]),
        Q("איך נקראים תאי העצב?", "What are nerve cells called?", ["נוירונים", "Neurons"], ["טסיות", "Platelets"], ["נאדיות", "Alveoli"], ["חוליות", "Vertebrae"]),
        Q("אילו שני איברים יוצרים יחד את מערכת העצבים המרכזית?", "Which two organs together form the central nervous system?", ["המוח וחוט השדרה", "Brain and spinal cord"], ["הלב והריאות", "Heart and lungs"], ["חוט השדרה והשרירים", "Spinal cord and muscles"], ["הכבד והכליות", "Liver and kidneys"]),
        Q("איזה חלק במוח עוזר לשמור על שיווי משקל ולתאם תנועות?", "Which part of the brain helps keep balance and coordinate movement?", ["המוח הקטן", "The cerebellum"], ["ההיפוקמפוס", "The hippocampus"], ["האונה העורפית", "The occipital lobe"], ["בלוטת יותרת המוח", "The pituitary gland"]),
        Q("הצד השמאלי של המוח שולט בעיקר בתנועה של איזה צד בגוף?", "The left side of the brain mainly controls movement of which side of the body?", ["הצד הימני", "The right side"], ["הצד השמאלי", "The left side"], ["רק הראש", "Only the head"], ["רק הרגליים", "Only the legs"]),
        Q("איך נקרא הקרום הדק באוזן שרוטט כשגלי קול פוגעים בו?", "What is the thin membrane in the ear that vibrates when sound waves hit it?", ["עור התוף", "The eardrum"], ["תנוך האוזן", "The earlobe"], ["שעוות האוזן", "Earwax"], ["עצב השמיעה", "The hearing nerve"]),
        Q("חוץ משמיעה, במה עוזרת לנו האוזן הפנימית?", "Besides hearing, what does the inner ear help us with?", ["שיווי משקל", "Balance"], ["ריח", "Smell"], ["טעם", "Taste"], ["נשימה", "Breathing"]),
        Q("איזו שכבה בעין מכילה את התאים שקולטים אור?", "Which layer of the eye has the cells that sense light?", ["הרשתית", "The retina"], ["הקרנית", "The cornea"], ["הקשתית", "The iris"], ["העפעף", "The eyelid"]),
        Q("מה קורה לאישון כשנכנסים לחדר חשוך?", "What happens to the pupil when you enter a dark room?", ["הוא מתרחב", "It gets bigger"], ["הוא מתכווץ", "It gets smaller"], ["הוא משנה צבע", "It changes color"], ["הוא נסגר", "It closes"]),
        Q("למה הגוף מזיע?", "Why does the body sweat?", ["כדי להתקרר", "To cool down"], ["כדי להתחמם", "To warm up"], ["כדי לנשום", "To breathe"], ["כדי לעכל מזון", "To digest food"]),
        Q("איזה חומר נותן לעור את צבעו בעיקר?", "Which substance mainly gives skin its color?", ["מלנין", "Melanin"], ["קרטין", "Keratin"], ["כלורופיל", "Chlorophyll"], ["סידן", "Calcium"]),
        Q("מאיזה חומר עשויים השיער והציפורניים?", "What material are hair and nails made of?", ["קרטין", "Keratin"], ["סידן", "Calcium"], ["אמייל", "Enamel"], ["סחוס", "Cartilage"]),
        Q("באיזה איבר יש חומצה חזקה שעוזרת לפרק את המזון?", "Which organ has a strong acid that helps break down food?", ["הקיבה", "The stomach"], ["הוושט", "The esophagus"], ["הלב", "The heart"], ["הריאות", "The lungs"]),
        Q("באיזה איבר אנחנו חשים טעמים?", "Which organ do we taste with?", ["הלשון", "The tongue"], ["השיניים", "The teeth"], ["האוזניים", "The ears"], ["העיניים", "The eyes"]),
        Q("אילו שיניים מחודדות עוזרות לקרוע מזון?", "Which pointed teeth help us tear food?", ["הניבים", "The canines"], ["הטוחנות", "The molars"], ["החותכות", "The incisors"], ["שיני הבינה", "The wisdom teeth"]),
        Q("איזה מינרל חשוב במיוחד לחיזוק העצמות והשיניים?", "Which mineral is especially important for strong bones and teeth?", ["סידן", "Calcium"], ["ברזל", "Iron"], ["נחושת", "Copper"], ["זהב", "Gold"]),
        Q("איזה ויטמין העור מייצר כשהוא נחשף לשמש?", "Which vitamin does the skin make in sunlight?", ["ויטמין D", "Vitamin D"], ["ויטמין C", "Vitamin C"], ["ויטמין A", "Vitamin A"], ["ויטמין K", "Vitamin K"]),
        Q("בערך כמה מגוף האדם עשוי ממים?", "Roughly how much of the human body is water?", ["יותר ממחצית", "More than half"], ["בערך עשירית", "About a tenth"], ["בערך רבע", "About a quarter"], ["כ־95%", "About 95%"]),
        Q("כמה זוגות צלעות יש לאדם?", "How many pairs of ribs does a person have?", ["12", "12"], ["8", "8"], ["10", "10"], ["16", "16"]),
        Q("איפה מיוצרים רוב תאי הדם בגוף?", "Where are most blood cells made in the body?", ["במח העצם", "In the bone marrow"], ["בלב", "In the heart"], ["בקיבה", "In the stomach"], ["בעור", "In the skin"]),
        Q("בהשוואה למבוגר, כמה עצמות יש לתינוק שזה עתה נולד?", "Compared to an adult, how many bones does a newborn baby have?", ["יותר", "More"], ["פחות", "Fewer"], ["אותו מספר", "The same number"], ["בדיוק חצי", "Exactly half"]),
        Q("איפה נמצא הלב?", "Where is the heart located?", ["בחזה, מעט משמאל למרכז", "In the chest, slightly left"], ["בבטן, ליד הקיבה", "In the belly, by the stomach"], ["בצוואר", "In the neck"], ["בגב, ליד הכליות", "In the back, by the kidneys"]),
        Q("מה התפקיד של המסתמים בלב?", "What do the valves in the heart do?", ["דואגים שהדם יזרום בכיוון אחד", "Keep blood flowing one way"], ["מייצרים תאי דם", "Make blood cells"], ["מוסיפים חמצן לדם", "Add oxygen to the blood"], ["מסננים את הדם", "Filter the blood"]),
        Q("לאן הדם זורם כדי לקבל חמצן?", "Where does blood go to pick up oxygen?", ["לריאות", "To the lungs"], ["לכבד", "To the liver"], ["לכליות", "To the kidneys"], ["לקיבה", "To the stomach"]),
        Q("איזה איבר פנימי שוקל הכי הרבה?", "Which internal organ is the heaviest?", ["הכבד", "The liver"], ["הלב", "The heart"], ["הקיבה", "The stomach"], ["הכליה", "A kidney"]),
        Q("איפה נאגר השתן לפני שהוא יוצא מהגוף?", "Where is urine stored before it leaves the body?", ["בשלפוחית השתן", "In the bladder"], ["בכליות", "In the kidneys"], ["בקיבה", "In the stomach"], ["בכבד", "In the liver"]),
        Q("מה התפקיד של השערות הקטנות והריר שבאף?", "What do the tiny hairs and mucus in the nose do?", ["לוכדים אבק", "Trap dust"], ["עוזרים לנו לטעום", "Help us taste"], ["יוצרים את הקול", "Make our voice"], ["שואבים אוויר לריאות", "Pump air into the lungs"]),
        Q("איך נקראת תגובה מהירה ואוטומטית, כמו משיכת היד ממשהו חם?", "What is a fast automatic reaction, like pulling your hand off something hot?", ["רפלקס", "A reflex"], ["החלטה", "A decision"], ["זיכרון", "A memory"], ["חלום", "A dream"]),
        Q("באיזו צורה עוברים מסרים לאורך העצבים?", "In what form do messages travel along nerves?", ["אותות חשמליים", "Electrical signals"], ["גלי קול", "Sound waves"], ["בועות אוויר", "Air bubbles"], ["קרני אור", "Light rays"]),
        Q("איזה מאלה הוא אחד הטעמים הבסיסיים שהלשון מזהה?", "Which of these is one of the basic tastes the tongue detects?", ["אומאמי", "Umami"], ["חריף", "Spicy"], ["מנטה", "Minty"], ["פריך", "Crunchy"]),
        Q("איזה טעם מרגישים בעיקר כשאוכלים לימון?", "Which taste do you mainly sense when eating a lemon?", ["חמוץ", "Sour"], ["מתוק", "Sweet"], ["מלוח", "Salty"], ["מר", "Bitter"]),
        Q("האם לתאומים זהים יש טביעות אצבע זהות?", "Do identical twins have the same fingerprints?", ["לא, הן שונות", "No, they differ"], ["כן, בדיוק אותן", "Yes, exactly the same"], ["רק באגודלים", "Only on the thumbs"], ["רק ביד שמאל", "Only on the left hand"]),
        Q("אילו ציפורניים גדלות מהר יותר?", "Which nails grow faster?", ["ציפורני הידיים", "Fingernails"], ["ציפורני הרגליים", "Toenails"], ["שתיהן באותו קצב", "Both at the same speed"], ["הן לא גדלות", "They don't grow"]),
        Q("מהו החלק הארוך ביותר במערכת העיכול?", "What is the longest part of the digestive tract?", ["המעי הדק", "The small intestine"], ["המעי הגס", "The large intestine"], ["הוושט", "The esophagus"], ["הקיבה", "The stomach"]),
        Q("איך נקראות הבליטות הזעירות שמכסות את דופן המעי הדק?", "What are the tiny finger-like bumps lining the small intestine called?", ["סיסים", "Villi"], ["נאדיות", "Alveoli"], ["ריסים", "Cilia"], ["נימים", "Capillaries"]),
        Q("מה מונע מהמזון להיכנס לקנה הנשימה כשאנחנו בולעים?", "What stops food from going into the windpipe when we swallow?", ["מכסה הגרון", "The epiglottis"], ["הענבל", "The uvula"], ["השקדים", "The tonsils"], ["הסרעפת", "The diaphragm"]),
        Q("איפה נמצאים מיתרי הקול?", "Where are the vocal cords?", ["בגרון", "In the throat"], ["באף", "In the nose"], ["בריאות", "In the lungs"], ["בלשון", "In the tongue"]),
        Q("איזה איבר מאפשר לנו להרגיש חום וקור?", "Which organ lets us feel heat and cold?", ["העור", "The skin"], ["האוזניים", "The ears"], ["העיניים", "The eyes"], ["השיער", "The hair"]),
        Q("איפה נמצאת הנקודה העיוורת שיש בכל עין?", "Where is the blind spot that each eye has?", ["במקום שבו העצב יוצא מהעין", "Where the nerve leaves the eye"], ["במרכז האישון", "In the center of the pupil"], ["על הקשתית", "On the iris"], ["על העפעף", "On the eyelid"]),
        Q("מה התפקיד של הדמעות?", "What is the job of tears?", ["לשמור על העין לחה ונקייה", "Keep the eye moist and clean"], ["לעזור לראות צבעים", "Help us see colors"], ["לשנות את צבע העין", "Change the eye's color"], ["לחמם את המוח", "Warm the brain"]),
        Q("איזה עצב מעביר מסרים מהעין אל המוח?", "Which nerve carries signals from the eye to the brain?", ["עצב הראייה", "The optic nerve"], ["עצב השמיעה", "The hearing nerve"], ["עצב הריח", "The smell nerve"], ["חוט השדרה", "The spinal cord"]),
        Q("איזה חלק באוזן הפנימית הופך רעידות של קול לאותות עצביים?", "Which part of the inner ear turns sound vibrations into nerve signals?", ["השבלול", "The cochlea"], ["עור התוף", "The eardrum"], ["תעלת האוזן", "The ear canal"], ["תנוך האוזן", "The earlobe"]),
        Q("איזה רכיב במזון הוא מקור האנרגיה המהיר והעיקרי של הגוף?", "Which nutrient is the body's main source of quick energy?", ["פחמימות", "Carbohydrates"], ["ויטמינים", "Vitamins"], ["מים", "Water"], ["מינרלים", "Minerals"]),
        Q("איזה רכיב במזון עוזר לבנות ולתקן שרירים?", "Which nutrient helps build and repair muscles?", ["חלבונים", "Proteins"], ["סוכר", "Sugar"], ["מלח", "Salt"], ["סיבים תזונתיים", "Dietary fiber"]),
        Q("מה קורה לקצב הלב בזמן ריצה?", "What happens to your heart rate when you run?", ["הוא עולה", "It speeds up"], ["הוא יורד", "It slows down"], ["הוא נעצר", "It stops"], ["הוא לא משתנה", "It stays the same"]),
        Q("מה רואים בבירור בעיקר בצילום רנטגן?", "What do X-ray images mainly show clearly?", ["עצמות", "Bones"], ["שיער", "Hair"], ["צבע העור", "Skin color"], ["טביעות אצבע", "Fingerprints"]),
        Q("כמה עצמות יש באגודל, בלי לספור את כף היד?", "How many bones are in the thumb, not counting the palm?", ["2", "2"], ["1", "1"], ["3", "3"], ["4", "4"]),
        Q("באיזה חלק בגוף לא צומח שיער בכלל?", "On which body part does no hair grow at all?", ["כפות הידיים", "The palms"], ["גב כף היד", "The back of the hand"], ["האמה", "The forearm"], ["הקרקפת", "The scalp"]),
        Q("איזה צד של הלב שואב דם אל הריאות?", "Which side of the heart pumps blood to the lungs?", ["הצד הימני", "The right side"], ["הצד השמאלי", "The left side"], ["שני הצדדים באותה מידה", "Both sides equally"], ["אף צד", "Neither side"]),
        Q("לאיזו צורה דומות הכליות?", "What shape are the kidneys?", ["שעועית", "A bean"], ["כוכב", "A star"], ["קובייה", "A cube"], ["טבעת", "A ring"]),
        Q("מהי יחידת הבסיס של כל היצורים החיים, כולל גוף האדם?", "What is the basic unit of all living things, including the human body?", ["התא", "The cell"], ["העצם", "The bone"], ["השריר", "The muscle"], ["טיפת הדם", "The drop of blood"]),
        Q("איזו עצם זזה כשאנחנו לועסים?", "Which bone moves when we chew?", ["הלסת התחתונה", "The lower jaw"], ["הלסת העליונה", "The upper jaw"], ["עצם האף", "The nose bone"], ["עצם המצח", "The forehead bone"]),
        Q("כמה פעמים ביום מומלץ לצחצח שיניים?", "How many times a day should you brush your teeth?", ["פעמיים", "Twice"], ["פעם בשבוע", "Once a week"], ["6 פעמים", "6 times"], ["10 פעמים", "10 times"]),
        Q("בערך מה הגודל של הלב של אדם?", "About how big is a person's heart?", ["כמו אגרוף", "About a fist"], ["כמו אפונה", "Like a pea"], ["כמו כדורגל", "Like a soccer ball"], ["כמו אבטיח", "Like a watermelon"]),
        Q("לאיזו מערכת בגוף שייכים הלב וכלי הדם?", "Which body system do the heart and blood vessels belong to?", ["מערכת מחזור הדם", "The circulatory system"], ["מערכת העיכול", "The digestive system"], ["מערכת הנשימה", "The respiratory system"], ["מערכת העצבים", "The nervous system"]),
        Q("איזו מערכת בגוף מעבירה מסרים בין המוח לשאר הגוף?", "Which body system carries messages between the brain and the body?", ["מערכת העצבים", "The nervous system"], ["מערכת העיכול", "The digestive system"], ["מערכת הנשימה", "The respiratory system"], ["מערכת השלד", "The skeletal system"]),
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
        Q("מהי בירת גרמניה?", "What is the capital of Germany?", ["ברלין", "Berlin"], ["מינכן", "Munich"], ["המבורג", "Hamburg"], ["פרנקפורט", "Frankfurt"]),
        Q("מוסקבה היא בירתה של איזו מדינה?", "Moscow is the capital of which country?", ["רוסיה", "Russia"], ["אוקראינה", "Ukraine"], ["בלארוס", "Belarus"], ["פולין", "Poland"]),
        Q("מהי בירת סין?", "What is the capital of China?", ["בייג׳ינג", "Beijing"], ["שאנגחאי", "Shanghai"], ["גואנגג׳ואו", "Guangzhou"], ["שנזן", "Shenzhen"]),
        Q("מהי בירת הודו?", "What is the capital of India?", ["ניו דלהי", "New Delhi"], ["מומבאי", "Mumbai"], ["כלכותה", "Kolkata"], ["בנגלור", "Bangalore"]),
        Q("אתונה היא בירתה של איזו מדינה?", "Athens is the capital of which country?", ["יוון", "Greece"], ["איטליה", "Italy"], ["קפריסין", "Cyprus"], ["טורקיה", "Turkey"]),
        Q("ליסבון היא בירתה של איזו מדינה?", "Lisbon is the capital of which country?", ["פורטוגל", "Portugal"], ["ספרד", "Spain"], ["ברזיל", "Brazil"], ["איטליה", "Italy"]),
        Q("בואנוס איירס היא בירתה של איזו מדינה?", "Buenos Aires is the capital of which country?", ["ארגנטינה", "Argentina"], ["אורוגוואי", "Uruguay"], ["ספרד", "Spain"], ["מקסיקו", "Mexico"]),
        Q("מהי בירת טורקיה?", "What is the capital of Turkey?", ["אנקרה", "Ankara"], ["איסטנבול", "Istanbul"], ["איזמיר", "Izmir"], ["אנטליה", "Antalya"]),
        Q("וינה היא בירתה של איזו מדינה?", "Vienna is the capital of which country?", ["אוסטריה", "Austria"], ["גרמניה", "Germany"], ["הונגריה", "Hungary"], ["צ׳כיה", "Czech Republic"]),
        Q("מהי בירת אירלנד?", "What is the capital of Ireland?", ["דבלין", "Dublin"], ["קורק", "Cork"], ["בלפסט", "Belfast"], ["אדינבורו", "Edinburgh"]),
        Q("מהי בירת שוודיה?", "What is the capital of Sweden?", ["שטוקהולם", "Stockholm"], ["אוסלו", "Oslo"], ["הלסינקי", "Helsinki"], ["קופנהגן", "Copenhagen"]),
        Q("אוסלו היא בירתה של איזו מדינה?", "Oslo is the capital of which country?", ["נורווגיה", "Norway"], ["שוודיה", "Sweden"], ["דנמרק", "Denmark"], ["פינלנד", "Finland"]),
        Q("מהי בירת דנמרק?", "What is the capital of Denmark?", ["קופנהגן", "Copenhagen"], ["שטוקהולם", "Stockholm"], ["אוסלו", "Oslo"], ["המבורג", "Hamburg"]),
        Q("מהי בירת פינלנד?", "What is the capital of Finland?", ["הלסינקי", "Helsinki"], ["טאלין", "Tallinn"], ["שטוקהולם", "Stockholm"], ["טורקו", "Turku"]),
        Q("מהי בירת פולין?", "What is the capital of Poland?", ["ורשה", "Warsaw"], ["קרקוב", "Kraków"], ["גדנסק", "Gdańsk"], ["פראג", "Prague"]),
        Q("מהי בירת בלגיה?", "What is the capital of Belgium?", ["בריסל", "Brussels"], ["אנטוורפן", "Antwerp"], ["גנט", "Ghent"], ["אמסטרדם", "Amsterdam"]),
        Q("בודפשט היא בירתה של איזו מדינה?", "Budapest is the capital of which country?", ["הונגריה", "Hungary"], ["רומניה", "Romania"], ["אוסטריה", "Austria"], ["צ׳כיה", "Czech Republic"]),
        Q("מהי בירת צ׳כיה?", "What is the capital of the Czech Republic?", ["פראג", "Prague"], ["ברנו", "Brno"], ["וינה", "Vienna"], ["ורשה", "Warsaw"]),
        Q("בנגקוק היא בירתה של איזו מדינה?", "Bangkok is the capital of which country?", ["תאילנד", "Thailand"], ["וייטנאם", "Vietnam"], ["קמבודיה", "Cambodia"], ["הפיליפינים", "the Philippines"]),
        Q("מהי בירת אוקראינה?", "What is the capital of Ukraine?", ["קייב", "Kyiv"], ["אודסה", "Odesa"], ["מינסק", "Minsk"], ["ורשה", "Warsaw"]),
        Q("הוואנה היא בירתה של איזו מדינה?", "Havana is the capital of which country?", ["קובה", "Cuba"], ["מקסיקו", "Mexico"], ["ג׳מייקה", "Jamaica"], ["ונצואלה", "Venezuela"]),
        Q("לימה היא בירתה של איזו מדינה?", "Lima is the capital of which country?", ["פרו", "Peru"], ["קולומביה", "Colombia"], ["אקוודור", "Ecuador"], ["ארגנטינה", "Argentina"]),
        Q("מהי בירת ערב הסעודית?", "What is the capital of Saudi Arabia?", ["ריאד", "Riyadh"], ["ג׳דה", "Jeddah"], ["מכה", "Mecca"], ["דובאי", "Dubai"]),
        Q("מהי בירת עיראק?", "What is the capital of Iraq?", ["בגדאד", "Baghdad"], ["בצרה", "Basra"], ["מוסול", "Mosul"], ["דמשק", "Damascus"]),
        Q("מהי בירת לבנון?", "What is the capital of Lebanon?", ["ביירות", "Beirut"], ["צידון", "Sidon"], ["צור", "Tyre"], ["דמשק", "Damascus"]),
        Q("מהי בירת ירדן?", "What is the capital of Jordan?", ["עמאן", "Amman"], ["עקבה", "Aqaba"], ["אירביד", "Irbid"], ["קהיר", "Cairo"]),
        Q("מהי בירת סוריה?", "What is the capital of Syria?", ["דמשק", "Damascus"], ["חלב", "Aleppo"], ["חומס", "Homs"], ["ביירות", "Beirut"]),
        Q("מהי בירת ניו זילנד?", "What is the capital of New Zealand?", ["ולינגטון", "Wellington"], ["אוקלנד", "Auckland"], ["קרייסטצ׳רץ׳", "Christchurch"], ["סידני", "Sydney"]),
        Q("מהי בירת קולומביה?", "What is the capital of Colombia?", ["בוגוטה", "Bogotá"], ["מדיין", "Medellín"], ["קאלי", "Cali"], ["קראקס", "Caracas"]),
        Q("מהי בירת מרוקו?", "What is the capital of Morocco?", ["רבאט", "Rabat"], ["קזבלנקה", "Casablanca"], ["מרקש", "Marrakesh"], ["פאס", "Fez"]),
        Q("מהי בירת וייטנאם?", "What is the capital of Vietnam?", ["האנוי", "Hanoi"], ["הו צ׳י מין סיטי", "Ho Chi Minh City"], ["בנגקוק", "Bangkok"], ["פנום פן", "Phnom Penh"]),
        Q("מהי בירת הפיליפינים?", "What is the capital of the Philippines?", ["מנילה", "Manila"], ["סבו", "Cebu"], ["דבאו", "Davao"], ["האנוי", "Hanoi"]),
        Q("ניירובי היא בירתה של איזו מדינה?", "Nairobi is the capital of which country?", ["קניה", "Kenya"], ["אוגנדה", "Uganda"], ["אתיופיה", "Ethiopia"], ["ניגריה", "Nigeria"]),
        Q("מהי בירת איחוד האמירויות?", "What is the capital of the United Arab Emirates?", ["אבו דאבי", "Abu Dhabi"], ["דובאי", "Dubai"], ["שארג׳ה", "Sharjah"], ["דוחא", "Doha"]),
        Q("מהי בירת איסלנד?", "What is the capital of Iceland?", ["רייקיאוויק", "Reykjavík"], ["אוסלו", "Oslo"], ["קופנהגן", "Copenhagen"], ["דבלין", "Dublin"]),
        Q("מהי בירת ניגריה?", "What is the capital of Nigeria?", ["אבוג׳ה", "Abuja"], ["לאגוס", "Lagos"], ["קאנו", "Kano"], ["אקרה", "Accra"]),
        Q("מהי בירת פקיסטן?", "What is the capital of Pakistan?", ["איסלאמאבאד", "Islamabad"], ["קראצ׳י", "Karachi"], ["לאהור", "Lahore"], ["ניו דלהי", "New Delhi"]),
        Q("מהי בירת רומניה?", "What is the capital of Romania?", ["בוקרשט", "Bucharest"], ["בודפשט", "Budapest"], ["סופיה", "Sofia"], ["בלגרד", "Belgrade"]),
        Q("מהי בירת בולגריה?", "What is the capital of Bulgaria?", ["סופיה", "Sofia"], ["פלובדיב", "Plovdiv"], ["ורנה", "Varna"], ["בוקרשט", "Bucharest"]),
        Q("מהי בירת סרביה?", "What is the capital of Serbia?", ["בלגרד", "Belgrade"], ["נובי סאד", "Novi Sad"], ["זאגרב", "Zagreb"], ["סרייבו", "Sarajevo"]),
        Q("מהי בירת קרואטיה?", "What is the capital of Croatia?", ["זאגרב", "Zagreb"], ["ספליט", "Split"], ["דוברובניק", "Dubrovnik"], ["לובליאנה", "Ljubljana"]),
        Q("מהי בירת סלובקיה?", "What is the capital of Slovakia?", ["ברטיסלבה", "Bratislava"], ["קושיצה", "Košice"], ["וינה", "Vienna"], ["פראג", "Prague"]),
        Q("מהי בירת ליטא?", "What is the capital of Lithuania?", ["וילנה", "Vilnius"], ["ריגה", "Riga"], ["טאלין", "Tallinn"], ["מינסק", "Minsk"]),
        Q("ריגה היא בירתה של איזו מדינה?", "Riga is the capital of which country?", ["לטביה", "Latvia"], ["ליטא", "Lithuania"], ["אסטוניה", "Estonia"], ["פינלנד", "Finland"]),
        Q("מהי בירת אסטוניה?", "What is the capital of Estonia?", ["טאלין", "Tallinn"], ["טרטו", "Tartu"], ["ריגה", "Riga"], ["הלסינקי", "Helsinki"]),
        Q("מהי בירת בלארוס?", "What is the capital of Belarus?", ["מינסק", "Minsk"], ["וילנה", "Vilnius"], ["קייב", "Kyiv"], ["ורשה", "Warsaw"]),
        Q("מהי בירת אתיופיה?", "What is the capital of Ethiopia?", ["אדיס אבבה", "Addis Ababa"], ["ניירובי", "Nairobi"], ["אסמרה", "Asmara"], ["חרטום", "Khartoum"]),
        Q("מהי בירת גאנה?", "What is the capital of Ghana?", ["אקרה", "Accra"], ["קומאסי", "Kumasi"], ["לאגוס", "Lagos"], ["דקאר", "Dakar"]),
        Q("דקאר היא בירתה של איזו מדינה?", "Dakar is the capital of which country?", ["סנגל", "Senegal"], ["מאלי", "Mali"], ["גאנה", "Ghana"], ["ניגריה", "Nigeria"]),
        Q("מהי בירת אלג׳יריה?", "What is the capital of Algeria?", ["אלג׳יר", "Algiers"], ["אוראן", "Oran"], ["תוניס", "Tunis"], ["רבאט", "Rabat"]),
        Q("מהי בירת תוניסיה?", "What is the capital of Tunisia?", ["תוניס", "Tunis"], ["ספאקס", "Sfax"], ["סוסה", "Sousse"], ["אלג׳יר", "Algiers"]),
        Q("קראקס היא בירתה של איזו מדינה?", "Caracas is the capital of which country?", ["ונצואלה", "Venezuela"], ["קולומביה", "Colombia"], ["פרו", "Peru"], ["קובה", "Cuba"]),
        Q("מהי בירת אקוודור?", "What is the capital of Ecuador?", ["קיטו", "Quito"], ["גואיאקיל", "Guayaquil"], ["לימה", "Lima"], ["בוגוטה", "Bogotá"]),
        Q("מהי בירת אורוגוואי?", "What is the capital of Uruguay?", ["מונטווידאו", "Montevideo"], ["פונטה דל אסטה", "Punta del Este"], ["בואנוס איירס", "Buenos Aires"], ["אסונסיון", "Asunción"]),
        Q("מהי בירת ג׳מייקה?", "What is the capital of Jamaica?", ["קינגסטון", "Kingston"], ["מונטגו ביי", "Montego Bay"], ["הוואנה", "Havana"], ["נסאו", "Nassau"]),
        Q("מהי בירת בנגלדש?", "What is the capital of Bangladesh?", ["דאקה", "Dhaka"], ["צ׳יטגונג", "Chittagong"], ["כלכותה", "Kolkata"], ["קטמנדו", "Kathmandu"]),
        Q("קטמנדו היא בירתה של איזו מדינה?", "Kathmandu is the capital of which country?", ["נפאל", "Nepal"], ["הודו", "India"], ["בהוטן", "Bhutan"], ["בנגלדש", "Bangladesh"]),
        Q("מהי בירת מונגוליה?", "What is the capital of Mongolia?", ["אולן בטור", "Ulaanbaatar"], ["בייג׳ינג", "Beijing"], ["אירקוטסק", "Irkutsk"], ["בישקק", "Bishkek"]),
        Q("דוחא היא בירתה של איזו מדינה?", "Doha is the capital of which country?", ["קטר", "Qatar"], ["כווית", "Kuwait"], ["בחריין", "Bahrain"], ["עומאן", "Oman"]),
        Q("מהי בירת קמבודיה?", "What is the capital of Cambodia?", ["פנום פן", "Phnom Penh"], ["סיאם ריפ", "Siem Reap"], ["בנגקוק", "Bangkok"], ["ויינטיאן", "Vientiane"]),
        Q("מהי בירת גאורגיה?", "What is the capital of the country Georgia?", ["טביליסי", "Tbilisi"], ["בטומי", "Batumi"], ["ירוואן", "Yerevan"], ["באקו", "Baku"]),
        Q("מהי בירת ארמניה?", "What is the capital of Armenia?", ["ירוואן", "Yerevan"], ["טביליסי", "Tbilisi"], ["באקו", "Baku"], ["מוסקבה", "Moscow"]),
        Q("מהי בירת אזרבייג׳ן?", "What is the capital of Azerbaijan?", ["באקו", "Baku"], ["טביליסי", "Tbilisi"], ["טהרן", "Tehran"], ["אנקרה", "Ankara"]),
        Q("מהי בירת אוזבקיסטן?", "What is the capital of Uzbekistan?", ["טשקנט", "Tashkent"], ["סמרקנד", "Samarkand"], ["בוכרה", "Bukhara"], ["בישקק", "Bishkek"]),
        Q("מהי בירת עומאן?", "What is the capital of Oman?", ["מוסקט", "Muscat"], ["דובאי", "Dubai"], ["דוחא", "Doha"], ["ריאד", "Riyadh"]),
        Q("מהי בירת אלבניה?", "What is the capital of Albania?", ["טירנה", "Tirana"], ["דורס", "Durrës"], ["סקופיה", "Skopje"], ["אתונה", "Athens"]),
        Q("מהי בירת סלובניה?", "What is the capital of Slovenia?", ["לובליאנה", "Ljubljana"], ["מריבור", "Maribor"], ["זאגרב", "Zagreb"], ["וינה", "Vienna"]),
        Q("מהי בירת מלטה?", "What is the capital of Malta?", ["ולטה", "Valletta"], ["פלרמו", "Palermo"], ["תוניס", "Tunis"], ["אתונה", "Athens"]),
        Q("מהי בירת אוגנדה?", "What is the capital of Uganda?", ["קמפלה", "Kampala"], ["אנטבה", "Entebbe"], ["ניירובי", "Nairobi"], ["קיגלי", "Kigali"]),
        Q("מהי בירת קוסטה ריקה?", "What is the capital of Costa Rica?", ["סן חוסה", "San José"], ["מנגואה", "Managua"], ["פנמה סיטי", "Panama City"], ["סן סלבדור", "San Salvador"]),
        Q("מהי בירת מדגסקר?", "What is the capital of Madagascar?", ["אנטננריבו", "Antananarivo"], ["טואמסינה", "Toamasina"], ["מאפוטו", "Maputo"], ["פורט לואי", "Port Louis"]),
        Q("מהי בירת פרגוואי?", "What is the capital of Paraguay?", ["אסונסיון", "Asunción"], ["מונטווידאו", "Montevideo"], ["בואנוס איירס", "Buenos Aires"], ["לימה", "Lima"]),
        Q("מהי בירת זימבבואה?", "What is the capital of Zimbabwe?", ["הרארה", "Harare"], ["בולאוויו", "Bulawayo"], ["לוסקה", "Lusaka"], ["גבורונה", "Gaborone"]),
        Q("מהי בירת פיג׳י?", "What is the capital of Fiji?", ["סובה", "Suva"], ["נאדי", "Nadi"], ["אפיה", "Apia"], ["פורט מורסבי", "Port Moresby"]),
        Q("מהי בירת פפואה גינאה החדשה?", "What is the capital of Papua New Guinea?", ["פורט מורסבי", "Port Moresby"], ["קנברה", "Canberra"], ["סובה", "Suva"], ["דרווין", "Darwin"]),
        Q("מהי בירת לאוס?", "What is the capital of Laos?", ["ויינטיאן", "Vientiane"], ["האנוי", "Hanoi"], ["בנגקוק", "Bangkok"], ["פנום פן", "Phnom Penh"]),
        Q("מהי בירת מולדובה?", "What is the capital of Moldova?", ["קישינב", "Chișinău"], ["אודסה", "Odesa"], ["בוקרשט", "Bucharest"], ["קייב", "Kyiv"]),
        Q("מהי בירת רואנדה?", "What is the capital of Rwanda?", ["קיגלי", "Kigali"], ["קמפלה", "Kampala"], ["ניירובי", "Nairobi"], ["קינשאסה", "Kinshasa"]),
        Q("מהי בירת אנגולה?", "What is the capital of Angola?", ["לואנדה", "Luanda"], ["קינשאסה", "Kinshasa"], ["מאפוטו", "Maputo"], ["וינדהוק", "Windhoek"]),
        Q("מהי בירת מוזמביק?", "What is the capital of Mozambique?", ["מאפוטו", "Maputo"], ["לואנדה", "Luanda"], ["הרארה", "Harare"], ["לוסקה", "Lusaka"]),
        Q("מהי בירת קמרון?", "What is the capital of Cameroon?", ["יאונדה", "Yaoundé"], ["דואלה", "Douala"], ["לאגוס", "Lagos"], ["אבוג׳ה", "Abuja"]),
        Q("מהי בירת הרפובליקה הדמוקרטית של קונגו?", "What is the capital of the Democratic Republic of the Congo?", ["קינשאסה", "Kinshasa"], ["לואנדה", "Luanda"], ["ניירובי", "Nairobi"], ["קמפלה", "Kampala"]),
        Q("מהי בירת הרפובליקה הדומיניקנית?", "What is the capital of the Dominican Republic?", ["סנטו דומינגו", "Santo Domingo"], ["פונטה קאנה", "Punta Cana"], ["הוואנה", "Havana"], ["סן חואן", "San Juan"]),
        Q("מהי בירת הונדורס?", "What is the capital of Honduras?", ["טגוסיגלפה", "Tegucigalpa"], ["מנגואה", "Managua"], ["סן סלבדור", "San Salvador"], ["סן חוסה", "San José"]),
        Q("מהי בירת ניקרגואה?", "What is the capital of Nicaragua?", ["מנגואה", "Managua"], ["טגוסיגלפה", "Tegucigalpa"], ["סן חוסה", "San José"], ["פנמה סיטי", "Panama City"]),
        Q("מהי בירת קירגיזסטן?", "What is the capital of Kyrgyzstan?", ["בישקק", "Bishkek"], ["טשקנט", "Tashkent"], ["אולן בטור", "Ulaanbaatar"], ["אוש", "Osh"]),
        Q("מהי בירת נמיביה?", "What is the capital of Namibia?", ["וינדהוק", "Windhoek"], ["לואנדה", "Luanda"], ["גבורונה", "Gaborone"], ["לוסקה", "Lusaka"]),
        Q("במאקו היא בירתה של איזו מדינה?", "Bamako is the capital of which country?", ["מאלי", "Mali"], ["ניז׳ר", "Niger"], ["סנגל", "Senegal"], ["בורקינה פאסו", "Burkina Faso"]),
        Q("מהי בירת בוסניה והרצגובינה?", "What is the capital of Bosnia and Herzegovina?", ["סרייבו", "Sarajevo"], ["מוסטאר", "Mostar"], ["זאגרב", "Zagreb"], ["בלגרד", "Belgrade"]),
        Q("מהי בירת בוטסואנה?", "What is the capital of Botswana?", ["גבורונה", "Gaborone"], ["וינדהוק", "Windhoek"], ["הרארה", "Harare"], ["לוסקה", "Lusaka"]),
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
        Q("באיזה כלי משתמשים כדי למצוא את כיוון הצפון?", "Which tool helps you find north?", ["מצפן", "A compass"], ["מדחום", "A thermometer"], ["טלסקופ", "A telescope"], ["מיקרוסקופ", "A microscope"]),
        Q("באיזה מכשיר מודדים את הטמפרטורה של האוויר?", "Which instrument measures air temperature?", ["מדחום", "A thermometer"], ["מצפן", "A compass"], ["מד גשם", "A rain gauge"], ["סרגל", "A ruler"]),
        Q("באיזה כיוון השמש זורחת?", "In which direction does the sun rise?", ["מזרח", "East"], ["מערב", "West"], ["צפון", "North"], ["דרום", "South"]),
        Q("איזה כיוון נמצא בדרך כלל בחלק העליון של מפה?", "Which direction is usually at the top of a map?", ["צפון", "North"], ["דרום", "South"], ["מזרח", "East"], ["מערב", "West"]),
        Q("אם אתם עומדים עם הפנים לצפון, איזה כיוון נמצא מימינכם?", "If you face north, which direction is on your right?", ["מזרח", "East"], ["מערב", "West"], ["דרום", "South"], ["צפון", "North"]),
        Q("מהו הכיוון ההפוך לצפון-מזרח?", "What is the opposite direction of north-east?", ["דרום-מערב", "South-west"], ["דרום-מזרח", "South-east"], ["צפון-מערב", "North-west"], ["מערב", "West"]),
        Q("מהי הצורה של כדור הארץ?", "What is the shape of the Earth?", ["כמעט כדור", "Almost a ball"], ["דיסקית שטוחה", "A flat disk"], ["קובייה", "A cube"], ["גליל", "A cylinder"]),
        Q("כמה זמן לוקח לכדור הארץ להסתובב פעם אחת סביב עצמו?", "About how long does Earth take to spin once around itself?", ["בערך 24 שעות", "About 24 hours"], ["שעה אחת", "1 hour"], ["שבוע", "A week"], ["שנה", "A year"]),
        Q("כמה זמן לוקח לכדור הארץ להקיף את השמש פעם אחת?", "About how long does Earth take to go once around the Sun?", ["בערך 365 ימים", "About 365 days"], ["24 שעות", "24 hours"], ["בערך 30 ימים", "About 30 days"], ["10 שנים", "10 years"]),
        Q("איך נקרא שטח יבשה שמוקף מים מכל הצדדים?", "What is land surrounded by water on all sides called?", ["אי", "An island"], ["חצי אי", "A peninsula"], ["מפרץ", "A bay"], ["דלתה", "A delta"]),
        Q("איך נקרא שטח יבשה שמוקף מים משלושה צדדים?", "What is land surrounded by water on three sides called?", ["חצי אי", "A peninsula"], ["אי", "An island"], ["מפרץ", "A bay"], ["מצר", "A strait"]),
        Q("איזה ים נמצא ממערב לישראל?", "Which sea lies to the west of Israel?", ["הים התיכון", "The Mediterranean Sea"], ["ים סוף", "The Red Sea"], ["ים המלח", "The Dead Sea"], ["הים הכספי", "The Caspian Sea"]),
        Q("לחוף איזה ים נמצאת העיר אילת?", "On the shore of which sea is the city of Eilat?", ["ים סוף", "The Red Sea"], ["הים התיכון", "The Mediterranean Sea"], ["ים המלח", "The Dead Sea"], ["הים השחור", "The Black Sea"]),
        Q("מהו אגם המים המתוקים הגדול ביותר בישראל?", "What is the largest freshwater lake in Israel?", ["הכנרת", "The Sea of Galilee"], ["ים המלח", "The Dead Sea"], ["אגמון החולה", "Hula Lake"], ["מפרץ אילת", "The Gulf of Eilat"]),
        Q("למה קל מאוד לצוף בים המלח?", "Why is it so easy to float in the Dead Sea?", ["המים מלוחים מאוד", "The water is very salty"], ["המים עמוקים מאוד", "The water is very deep"], ["המים חמים מאוד", "The water is very warm"], ["אין בו גלים", "It has no waves"]),
        Q("איפה נמצא המקום הנמוך ביותר ביבשה בכדור הארץ?", "Where is the lowest place on land on Earth?", ["חוף ים המלח", "The Dead Sea shore"], ["חוף הכנרת", "The Sea of Galilee shore"], ["מדבר סהרה", "The Sahara Desert"], ["עמק המוות", "Death Valley"]),
        Q("מהו המדבר הגדול ביותר בישראל?", "What is the largest desert in Israel?", ["הנגב", "The Negev"], ["מדבר יהודה", "The Judean Desert"], ["הגולן", "The Golan Heights"], ["הגליל", "The Galilee"]),
        Q("באיזו יבשת נמצאת ישראל?", "On which continent is Israel?", ["אסיה", "Asia"], ["אירופה", "Europe"], ["אפריקה", "Africa"], ["אוסטרליה", "Australia"]),
        Q("באיזו עונה יורד רוב הגשם בישראל?", "In which season does most of the rain fall in Israel?", ["חורף", "Winter"], ["קיץ", "Summer"], ["אביב", "Spring"], ["סתיו", "Autumn"]),
        Q("איזה נהר זורם במצרים?", "Which river flows through Egypt?", ["הנילוס", "The Nile"], ["הירדן", "The Jordan"], ["האמזונס", "The Amazon"], ["הדנובה", "The Danube"]),
        Q("באיזו יבשת נמצאים הרי האלפים?", "On which continent are the Alps?", ["אירופה", "Europe"], ["אסיה", "Asia"], ["אפריקה", "Africa"], ["דרום אמריקה", "South America"]),
        Q("באיזו מדינה נמצא הר הגעש פוג׳י?", "In which country is the volcano Mount Fuji?", ["יפן", "Japan"], ["סין", "China"], ["קוריאה", "Korea"], ["אינדונזיה", "Indonesia"]),
        Q("איך נקרא מקום במדבר שיש בו מים וצמחים?", "What is a place in the desert with water and plants called?", ["נווה מדבר", "An oasis"], ["מכתש", "A crater"], ["דיונה", "A dune"], ["רמה", "A plateau"]),
        Q("איך נקראת גבעת חול שהרוח בנתה?", "What is a hill of sand built by the wind called?", ["דיונה", "A dune"], ["מכתש", "A crater"], ["קרחון", "A glacier"], ["נטיף", "A stalactite"]),
        Q("איך נקראת כמות גדולה של שלג שמחליקה במהירות במורד הר?", "What is a big mass of snow sliding fast down a mountain called?", ["מפולת שלגים", "An avalanche"], ["קרחון", "A glacier"], ["גייזר", "A geyser"], ["צונאמי", "A tsunami"]),
        Q("איך נקראים כדורי הקרח שיורדים לפעמים מהעננים?", "What are the balls of ice that sometimes fall from clouds called?", ["ברד", "Hail"], ["טל", "Dew"], ["ערפל", "Fog"], ["גשם", "Rain"]),
        Q("איך נקראות טיפות המים שמופיעות על הדשא בבוקר מוקדם?", "What are the water drops found on grass early in the morning called?", ["טל", "Dew"], ["ברד", "Hail"], ["שלג", "Snow"], ["ערפל", "Fog"]),
        Q("איך נקרא ענן שנמצא קרוב מאוד לקרקע?", "What is a cloud very close to the ground called?", ["ערפל", "Fog"], ["טל", "Dew"], ["ברד", "Hail"], ["קשת", "A rainbow"]),
        Q("איך נקרא עמוד אוויר מסתובב שיורד מענן עד לקרקע?", "What is a spinning column of air reaching from a cloud to the ground?", ["טורנדו", "A tornado"], ["צונאמי", "A tsunami"], ["מונסון", "A monsoon"], ["שרב", "A heatwave"]),
        Q("איך נקרא גל ענק שנוצר בגלל רעידת אדמה מתחת לים?", "What is a giant wave caused by an undersea earthquake called?", ["צונאמי", "A tsunami"], ["גאות", "A high tide"], ["טורנדו", "A tornado"], ["מונסון", "A monsoon"]),
        Q("ממה עשויים העננים?", "What are clouds made of?", ["טיפות מים או קרח זעירים", "Tiny water drops or ice"], ["עשן", "Smoke"], ["אבק", "Dust"], ["צמר", "Wool"]),
        Q("באיזו טמפרטורה (במעלות צלזיוס) קופאים מים מתוקים?", "At what temperature (Celsius) does fresh water freeze?", ["0 מעלות", "0 degrees"], ["10 מעלות", "10 degrees"], ["100 מעלות", "100 degrees"], ["מינוס 50 מעלות", "Minus 50 degrees"]),
        Q("מה קורה בדרך כלל לטמפרטורה כשמטפסים על הר גבוה?", "What usually happens to the temperature as you climb a high mountain?", ["נעשה קר יותר", "It gets colder"], ["נעשה חם יותר", "It gets warmer"], ["היא לא משתנה", "It stays the same"], ["היא משתנה רק בחורף", "It changes only in winter"]),
        Q("ליד איזו מדינה נמצאת שונית המחסום הגדולה?", "Near which country is the Great Barrier Reef?", ["אוסטרליה", "Australia"], ["ברזיל", "Brazil"], ["נורווגיה", "Norway"], ["קנדה", "Canada"]),
        Q("לאן זורם נהר הירדן בסוף דרכו?", "Where does the Jordan River end up flowing into?", ["ים המלח", "The Dead Sea"], ["הים התיכון", "The Mediterranean Sea"], ["ים סוף", "The Red Sea"], ["הים השחור", "The Black Sea"]),
        Q("איך נקראת השכבה החיצונית והסלעית של כדור הארץ?", "What is the outer rocky layer of the Earth called?", ["הקרום", "The crust"], ["המעטפת", "The mantle"], ["הגלעין החיצוני", "The outer core"], ["הגלעין הפנימי", "The inner core"]),
        Q("איזו שכבה של כדור הארץ נמצאת בין הקרום לגלעין?", "Which layer of the Earth lies between the crust and the core?", ["המעטפת", "The mantle"], ["האטמוספרה", "The atmosphere"], ["שכבת האוזון", "The ozone layer"], ["הגלעין הפנימי", "The inner core"]),
        Q("איך נקרא סלע מותך כל עוד הוא נמצא מתחת לפני הקרקע?", "What is molten rock called while it is still underground?", ["מאגמה", "Magma"], ["לבה", "Lava"], ["בזלת", "Basalt"], ["גרניט", "Granite"]),
        Q("איך נקרא הר געש שלא יתפרץ יותר?", "What do we call a volcano that will not erupt again?", ["כבוי", "Extinct"], ["פעיל", "Active"], ["רדום", "Dormant"], ["מתפרץ", "Erupting"]),
        Q("איזה הר געש קבר תחתיו את העיר העתיקה פומפיי?", "Which volcano buried the ancient city of Pompeii?", ["וזוב", "Vesuvius"], ["אתנה", "Etna"], ["פוג׳י", "Fuji"], ["קרקטואה", "Krakatoa"]),
        Q("את איזה אוקיינוס מקיפה ״טבעת האש״ של הרי געש?", "Which ocean is surrounded by the volcanic Ring of Fire?", ["האוקיינוס השקט", "The Pacific Ocean"], ["האוקיינוס האטלנטי", "The Atlantic Ocean"], ["האוקיינוס ההודי", "The Indian Ocean"], ["אוקיינוס הקרח הצפוני", "The Arctic Ocean"]),
        Q("איך נוצרו איי הוואי?", "How were the Hawaiian Islands formed?", ["מהרי געש", "By volcanoes"], ["מקרחונים", "By glaciers"], ["מחול שהרוח הביאה", "By wind-blown sand"], ["מפגיעת מטאוריט", "By a meteorite"]),
        Q("איך נקראים החלקים הגדולים שמהם בנוי קרום כדור הארץ?", "What are the huge pieces that make up Earth's crust called?", ["לוחות טקטוניים", "Tectonic plates"], ["קרחונים", "Glaciers"], ["שוניות", "Reefs"], ["דיונות", "Dunes"]),
        Q("איזה סולם מפורסם במדידת עוצמה של רעידות אדמה?", "Which scale is famous for measuring earthquake strength?", ["סולם ריכטר", "The Richter scale"], ["סולם צלזיוס", "The Celsius scale"], ["סולם בופור", "The Beaufort scale"], ["סולם מוס", "The Mohs scale"]),
        Q("עמק הירדן וים המלח הם חלק מאיזה שבר גדול בקרום כדור הארץ?", "The Jordan Valley and Dead Sea are part of which great rift?", ["השבר הסורי-אפריקני", "The Syrian-African Rift"], ["הגרנד קניון", "The Grand Canyon"], ["שקע מריאנה", "The Mariana Trench"], ["טבעת האש", "The Ring of Fire"]),
        Q("איזה סלע געשי כהה נפוץ מאוד ברמת הגולן?", "Which dark volcanic rock is very common in the Golan Heights?", ["בזלת", "Basalt"], ["שיש", "Marble"], ["קירטון", "Chalk"], ["גרניט", "Granite"]),
        Q("מהו המינרל הטבעי הקשה ביותר?", "What is the hardest natural mineral?", ["יהלום", "Diamond"], ["זהב", "Gold"], ["ברזל", "Iron"], ["קוורץ", "Quartz"]),
        Q("איך נקראים ״קרחוני האבן״ שתלויים מתקרת מערה?", "What are the stone 'icicles' hanging from a cave ceiling called?", ["נטיפים", "Stalactites"], ["זקיפים", "Stalagmites"], ["מאובנים", "Fossils"], ["גייזרים", "Geysers"]),
        Q("איך נקרא שטח היבשה שנוצר בשפך נהר מבוץ שהנהר הביא?", "What is the land formed at a river's mouth from mud it carried?", ["דלתה", "A delta"], ["מכתש", "A crater"], ["רמה", "A plateau"], ["מפל", "A waterfall"]),
        Q("איך נקרא התהליך שבו אדי מים הופכים לטיפות מים?", "What is it called when water vapor turns into water drops?", ["התעבות", "Condensation"], ["התאדות", "Evaporation"], ["המסה", "Melting"], ["הקפאה", "Freezing"]),
        Q("מהו השם הכללי לגשם, שלג וברד?", "What is the general name for rain, snow and hail?", ["משקעים", "Precipitation"], ["עננים", "Clouds"], ["אדים", "Vapor"], ["רוחות", "Winds"]),
        Q("מה מודד ברומטר?", "What does a barometer measure?", ["לחץ אוויר", "Air pressure"], ["טמפרטורה", "Temperature"], ["כמות גשם", "Amount of rain"], ["גובה הר", "Mountain height"]),
        Q("איך נקרא מזג האוויר הממוצע במקום מסוים לאורך שנים רבות?", "What is the average weather in a place over many years called?", ["אקלים", "Climate"], ["תחזית", "A forecast"], ["עונה", "A season"], ["אטמוספרה", "Atmosphere"]),
        Q("איך נקרא בישראל מזג אוויר חם ויבש עם רוח מהמדבר?", "What is hot, dry weather with desert wind called in Israel?", ["שרב (חמסין)", "Sharav (hamsin)"], ["בריזה", "A sea breeze"], ["מונסון", "A monsoon"], ["טייפון", "A typhoon"]),
        Q("למה אנחנו רואים את הברק לפני שאנחנו שומעים את הרעם?", "Why do we see lightning before we hear thunder?", ["אור מהיר יותר מקול", "Light is faster than sound"], ["הרעם קורה מאוחר יותר", "Thunder happens later"], ["העיניים קרובות יותר", "Our eyes are closer"], ["הקול נתקע בעננים", "Sound gets stuck in clouds"]),
        Q("ממה מגינה עלינו שכבת האוזון?", "What does the ozone layer protect us from?", ["קרינה אולטרה-סגולה", "Ultraviolet radiation"], ["רעידות אדמה", "Earthquakes"], ["רוחות חזקות", "Strong winds"], ["קור", "Cold"]),
        Q("מה גורם בעיקר לגאות ולשפל בים?", "What mainly causes the tides in the sea?", ["כוח המשיכה של הירח", "The Moon's gravity"], ["הרוח", "The wind"], ["רעידות אדמה", "Earthquakes"], ["חום השמש", "The Sun's heat"]),
        Q("איזה חלק מקרחון צף נמצא בדרך כלל מתחת למים?", "What part of a floating iceberg is usually under water?", ["רובו", "Most of it"], ["רק חלק קטן", "Only a small part"], ["בדיוק חצי", "Exactly half"], ["אף חלק", "None of it"]),
        Q("בערך איזה חלק משטח כדור הארץ מכוסה במים?", "About how much of Earth's surface is covered by water?", ["בערך 70%", "About 70%"], ["בערך 30%", "About 30%"], ["בערך 50%", "About 50%"], ["בערך 90%", "About 90%"]),
        Q("מהו ההר הגבוה ביותר באפריקה?", "What is the highest mountain in Africa?", ["קילימנג׳רו", "Kilimanjaro"], ["הר קניה", "Mount Kenya"], ["מון בלאן", "Mont Blanc"], ["פוג׳י", "Mount Fuji"]),
        Q("איזה נהר מוביל את כמות המים הגדולה ביותר בעולם?", "Which river carries the most water in the world?", ["האמזונס", "The Amazon"], ["הנילוס", "The Nile"], ["המיסיסיפי", "The Mississippi"], ["היאנגצה", "The Yangtze"]),
        Q("איך נקרא המקום העמוק ביותר הידוע באוקיינוסים?", "What is the deepest known place in the oceans called?", ["שקע מריאנה", "The Mariana Trench"], ["ים המלח", "The Dead Sea"], ["הגרנד קניון", "The Grand Canyon"], ["משולש ברמודה", "The Bermuda Triangle"]),
        Q("מהו האי הגדול ביותר בעולם (לא כולל יבשות)?", "What is the largest island in the world (not counting continents)?", ["גרינלנד", "Greenland"], ["מדגסקר", "Madagascar"], ["בורנאו", "Borneo"], ["איסלנד", "Iceland"]),
        Q("איך נקראים הקווים במפה שעוברים מהקוטב הצפוני לקוטב הדרומי?", "What are the map lines running from the North Pole to the South Pole?", ["קווי אורך", "Lines of longitude"], ["קווי רוחב", "Lines of latitude"], ["קווי גובה", "Contour lines"], ["קווי חוף", "Coastlines"]),
        Q("איך נקראים קווים במפה שמחברים נקודות באותו גובה?", "What are map lines that join points of the same height called?", ["קווי גובה", "Contour lines"], ["קווי אורך", "Lines of longitude"], ["קווי רוחב", "Lines of latitude"], ["גבולות", "Borders"]),
        Q("איך נקרא ההסבר במפה שמפרט מה אומר כל סימן?", "What is the part of a map that explains its symbols called?", ["מקרא", "The legend"], ["קנה מידה", "The scale"], ["שושנת רוחות", "The compass rose"], ["כותרת", "The title"]),
        Q("מה גורם לעונות השנה?", "What causes the seasons?", ["נטיית ציר כדור הארץ", "The tilt of Earth's axis"], ["שינוי המרחק מהשמש", "Changing distance from the Sun"], ["מופעי הירח", "The Moon's phases"], ["זרמים באוקיינוס", "Ocean currents"]),
        Q("כשבישראל קיץ, איזו עונה באוסטרליה?", "When it is summer in Israel, what season is it in Australia?", ["חורף", "Winter"], ["קיץ", "Summer"], ["אביב", "Spring"], ["סתיו", "Autumn"]),
        Q("לפי המחקר, איך נוצר מכתש רמון?", "According to research, how was Makhtesh Ramon formed?", ["בליה וסחיפה", "By erosion"], ["פגיעת מטאוריט", "By a meteorite"], ["התפרצות הר געש", "By a volcanic eruption"], ["רעידת אדמה", "By an earthquake"]),
        Q("למה אנטארקטיקה נחשבת למדבר?", "Why is Antarctica considered a desert?", ["יורדים בה מעט משקעים", "Very little precipitation"], ["חם בה מאוד", "It is very hot"], ["היא מכוסה בחול", "It is covered in sand"], ["נושבות בה רוחות חזקות", "It has strong winds"]),
        Q("איזו שכבה של כדור הארץ עשויה ממתכת נוזלית?", "Which layer of the Earth is made of liquid metal?", ["הגלעין החיצוני", "The outer core"], ["הגלעין הפנימי", "The inner core"], ["הקרום", "The crust"], ["המעטפת", "The mantle"]),
        Q("שיש נוצר כשחום ולחץ משנים איזה סלע?", "Marble forms when heat and pressure change which rock?", ["אבן גיר", "Limestone"], ["בזלת", "Basalt"], ["גרניט", "Granite"], ["אבן חול", "Sandstone"]),
        Q("באיזה סוג סלעים מוצאים בדרך כלל מאובנים?", "In which type of rock are fossils usually found?", ["סלעי משקע", "Sedimentary rock"], ["סלעים מגמטיים", "Igneous rock"], ["סלעים מותמרים", "Metamorphic rock"], ["בזלת", "Basalt"]),
        Q("המילה ״גייזר״ באה משם של מקום באיזו מדינה?", "The word 'geyser' comes from a place in which country?", ["איסלנד", "Iceland"], ["איטליה", "Italy"], ["יפן", "Japan"], ["ארצות הברית", "The United States"]),
        Q("איך נקראת הנקודה על פני הקרקע שמעל מוקד רעידת אדמה?", "What is the point on the surface right above an earthquake's origin?", ["אפיצנטר", "The epicenter"], ["לוע", "The crater"], ["מאגמה", "The magma"], ["דלתה", "The delta"]),
        Q("איך נקראת סופה טרופית חזקה (הוריקן) במזרח אסיה?", "What is a strong tropical storm (hurricane) called in East Asia?", ["טייפון", "A typhoon"], ["טורנדו", "A tornado"], ["מונסון", "A monsoon"], ["שרב", "A sharav"]),
        Q("איזה גז מהווה את רוב האוויר שאנחנו נושמים?", "Which gas makes up most of the air we breathe?", ["חנקן", "Nitrogen"], ["חמצן", "Oxygen"], ["פחמן דו-חמצני", "Carbon dioxide"], ["מימן", "Hydrogen"]),
        Q("איך נקרא מישור קר וחסר עצים ליד אזור הקוטב הצפוני?", "What is a cold, treeless plain near the Arctic called?", ["טונדרה", "Tundra"], ["סוואנה", "Savanna"], ["ערבה", "Steppe"], ["יער גשם", "Rainforest"]),
        Q("אילו הרים נחשבים לגבול בין אירופה לאסיה?", "Which mountains are considered the border between Europe and Asia?", ["הרי אורל", "The Ural Mountains"], ["הרי האלפים", "The Alps"], ["הרי האנדים", "The Andes"], ["ההימלאיה", "The Himalayas"]),
        Q("מהו רכס ההרים הארוך ביותר על היבשה?", "What is the longest mountain range on land?", ["האנדים", "The Andes"], ["ההימלאיה", "The Himalayas"], ["האלפים", "The Alps"], ["הרי הרוקי", "The Rocky Mountains"]),
        Q("מהו ההר השני בגובהו בעולם?", "What is the second-highest mountain in the world?", ["K2", "K2"], ["קילימנג׳רו", "Kilimanjaro"], ["מון בלאן", "Mont Blanc"], ["פוג׳י", "Mount Fuji"]),
        Q("מהו הנהר הארוך ביותר באירופה?", "What is the longest river in Europe?", ["הוולגה", "The Volga"], ["הדנובה", "The Danube"], ["הריין", "The Rhine"], ["הסן", "The Seine"]),
        Q("מהו הנהר הארוך ביותר באסיה?", "What is the longest river in Asia?", ["היאנגצה", "The Yangtze"], ["הגנגס", "The Ganges"], ["המקונג", "The Mekong"], ["הפרת", "The Euphrates"]),
        Q("מהו האגם העמוק ביותר בעולם?", "What is the deepest lake in the world?", ["אגם באיקל", "Lake Baikal"], ["אגם ויקטוריה", "Lake Victoria"], ["אגם סופיריור", "Lake Superior"], ["הכנרת", "The Sea of Galilee"]),
        Q("מצר גיברלטר מחבר את הים התיכון לאיזה אוקיינוס?", "The Strait of Gibraltar connects the Mediterranean to which ocean?", ["האוקיינוס האטלנטי", "The Atlantic Ocean"], ["האוקיינוס ההודי", "The Indian Ocean"], ["האוקיינוס השקט", "The Pacific Ocean"], ["אוקיינוס הקרח הצפוני", "The Arctic Ocean"]),
        Q("איך נקרא קו הרוחב שנמצא בערך 23.5 מעלות צפונית לקו המשווה?", "What is the line of latitude about 23.5 degrees north of the equator?", ["חוג הסרטן", "The Tropic of Cancer"], ["חוג הגדי", "The Tropic of Capricorn"], ["חוג הקוטב הצפוני", "The Arctic Circle"], ["קו התאריך", "The date line"]),
        Q("במפה בקנה מידה 1:100,000, כמה הם 1 ס״מ במציאות?", "On a map with a scale of 1:100,000, what does 1 cm equal in reality?", ["1 קילומטר", "1 kilometer"], ["100 מטר", "100 meters"], ["10 קילומטרים", "10 kilometers"], ["100 קילומטרים", "100 kilometers"]),
        Q("איך נקראת היבשת הענקית שהייתה פעם, לפני שהתפרקה ליבשות של היום?", "What was the giant ancient supercontinent that broke into today's continents?", ["פנגיאה", "Pangaea"], ["אטלנטיס", "Atlantis"], ["אוראסיה", "Eurasia"], ["אוקיאניה", "Oceania"]),
        Q("בערך בן כמה כדור הארץ?", "About how old is the Earth?", ["4.5 מיליארד שנה", "4.5 billion years"], ["4.5 מיליון שנה", "4.5 million years"], ["450 מיליון שנה", "450 million years"], ["45 מיליארד שנה", "45 billion years"]),
        Q("היכן נמצאים רוב המים המתוקים של כדור הארץ?", "Where is most of Earth's fresh water found?", ["בקרחונים ובכיפות קרח", "In glaciers and ice caps"], ["בנהרות", "In rivers"], ["באגמים", "In lakes"], ["בעננים", "In clouds"]),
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
        Q("איזה מהחומרים האלה הוא גז בטמפרטורת החדר?", "Which of these is a gas at room temperature?", ["חמצן", "Oxygen"], ["ברזל", "Iron"], ["מלח", "Salt"], ["סוכר", "Sugar"]),
        Q("איך נקרא המעבר של חומר ממצב מוצק לנוזל?", "What do we call it when a solid turns into a liquid?", ["התכה", "Melting"], ["עיבוי", "Condensation"], ["קפיאה", "Freezing"], ["התאדות", "Evaporation"]),
        Q("שלולית נעלמת ביום חם. איזה תהליך גרם לכך?", "A puddle disappears on a hot day. Which process caused this?", ["התאדות", "Evaporation"], ["התכה", "Melting"], ["עיבוי", "Condensation"], ["קפיאה", "Freezing"]),
        Q("טיפות מים מופיעות על דופן של כוס קרה. איך נקרא התהליך?", "Water drops form on the outside of a cold glass. What is this process?", ["עיבוי", "Condensation"], ["התאדות", "Evaporation"], ["התכה", "Melting"], ["רתיחה", "Boiling"]),
        Q("לאיזה מצב צבירה יש צורה קבועה?", "Which state of matter has a fixed shape?", ["מוצק", "Solid"], ["נוזל", "Liquid"], ["גז", "Gas"], ["אדים", "Vapor"]),
        Q("מהו הסמל הכימי של חמצן?", "What is the chemical symbol for oxygen?", ["O", "O"], ["Ox", "Ox"], ["Om", "Om"], ["On", "On"]),
        Q("איזה יסוד מסומן בסמל Fe?", "Which element has the symbol Fe?", ["ברזל", "Iron"], ["עופרת", "Lead"], ["נחושת", "Copper"], ["פלואור", "Fluorine"]),
        Q("באיזה חלק של הצמח מתרחשת רוב הפוטוסינתזה?", "In which part of a plant does most photosynthesis happen?", ["העלים", "The leaves"], ["השורשים", "The roots"], ["הפרחים", "The flowers"], ["הזרעים", "The seeds"]),
        Q("איזה חלק של הצמח קולט מים מהאדמה?", "Which part of a plant takes in water from the soil?", ["השורשים", "The roots"], ["העלים", "The leaves"], ["הפרחים", "The flowers"], ["הפירות", "The fruits"]),
        Q("איזה גז צמחים משחררים לאוויר בתהליך הפוטוסינתזה?", "Which gas do plants release into the air during photosynthesis?", ["חמצן", "Oxygen"], ["חנקן", "Nitrogen"], ["הליום", "Helium"], ["מימן", "Hydrogen"]),
        Q("איזה מהחומרים האלה מוליך חשמל טוב?", "Which of these conducts electricity well?", ["נחושת", "Copper"], ["גומי", "Rubber"], ["עץ", "Wood"], ["זכוכית", "Glass"]),
        Q("שפשוף בלון בשיער גורם לו להיצמד לקיר. מה גורם לכך?", "Rubbing a balloon on your hair makes it stick to a wall. What causes this?", ["חשמל סטטי", "Static electricity"], ["מגנטיות", "Magnetism"], ["כוח הכבידה", "Gravity"], ["קול", "Sound"]),
        Q("באיזה מעגל חשמלי הנורה תדלוק?", "In which kind of circuit will a bulb light up?", ["מעגל סגור", "A closed circuit"], ["מעגל פתוח", "An open circuit"], ["מעגל בלי סוללה", "A circuit with no battery"], ["מעגל עם חוט קטוע", "A circuit with a cut wire"]),
        Q("באיזה רכיב מדליקים ומכבים מעגל חשמלי?", "Which part is used to turn a circuit on and off?", ["מפסק", "A switch"], ["סוללה", "A battery"], ["נורה", "A bulb"], ["חוט", "A wire"]),
        Q("מה קורה כשמקרבים זה לזה שני קטבים צפוניים של מגנטים?", "What happens when you bring two north poles of magnets together?", ["הם דוחים זה את זה", "They repel each other"], ["הם מושכים זה את זה", "They attract each other"], ["הם מאבדים את המגנטיות", "They lose their magnetism"], ["הם מתחממים", "They heat up"]),
        Q("לאיזה כיוון מצביעה מחט המצפן?", "Which direction does a compass needle point?", ["צפון", "North"], ["דרום", "South"], ["מזרח", "East"], ["מערב", "West"]),
        Q("איזה כוח מושך חפצים כלפי מטה, אל כדור הארץ?", "Which force pulls objects down toward Earth?", ["כוח הכבידה", "Gravity"], ["חיכוך", "Friction"], ["מגנטיות", "Magnetism"], ["כוח הציפה", "Buoyancy"]),
        Q("איזה כוח מאט כדור שמתגלגל על דשא עד שהוא נעצר?", "Which force slows a ball rolling on grass until it stops?", ["חיכוך", "Friction"], ["מגנטיות", "Magnetism"], ["כוח הציפה", "Buoyancy"], ["חשמל", "Electricity"]),
        Q("נדנדת קרש היא דוגמה לאיזו מכונה פשוטה?", "A seesaw is an example of which simple machine?", ["מנוף", "A lever"], ["גלגלת", "A pulley"], ["בורג", "A screw"], ["טריז", "A wedge"]),
        Q("איזה מאלה הוא מקור אנרגיה מתחדש?", "Which of these is a renewable energy source?", ["רוח", "Wind"], ["פחם", "Coal"], ["נפט", "Oil"], ["גז טבעי", "Natural gas"]),
        Q("למה הופך פאנל סולארי את אור השמש?", "What does a solar panel turn sunlight into?", ["חשמל", "Electricity"], ["קול", "Sound"], ["מים", "Water"], ["דלק", "Fuel"]),
        Q("באיזה מכשיר משתמשים כדי לראות דברים זעירים מקרוב?", "Which tool do we use to see tiny things up close?", ["מיקרוסקופ", "A microscope"], ["טלסקופ", "A telescope"], ["מצפן", "A compass"], ["מדחום", "A thermometer"]),
        Q("איך נקרא קול שפוגע בקיר וחוזר אלינו?", "What do we call a sound that bounces off a wall back to us?", ["הד", "An echo"], ["רעם", "Thunder"], ["לחישה", "A whisper"], ["מנגינה", "A melody"]),
        Q("מה גורם לחפצים להשמיע קול?", "What makes objects produce sound?", ["רטט", "Vibration"], ["חום", "Heat"], ["אור", "Light"], ["צבע", "Color"]),
        Q("איך נקרא חומר שאפשר לראות דרכו בבירור?", "What do we call a material you can see clearly through?", ["שקוף", "Transparent"], ["אטום", "Opaque"], ["מגנטי", "Magnetic"], ["גמיש", "Flexible"]),
        Q("איזה גז האש צריכה כדי לבעור?", "Which gas does a fire need in order to burn?", ["חמצן", "Oxygen"], ["חנקן", "Nitrogen"], ["הליום", "Helium"], ["פחמן דו־חמצני", "Carbon dioxide"]),
        Q("על איזו מתכת נוצרת חלודה?", "Which metal forms rust?", ["ברזל", "Iron"], ["זהב", "Gold"], ["כסף", "Silver"], ["פלטינה", "Platinum"]),
        Q("באיזה נוזל סוכר יתמוסס הכי מהר?", "In which liquid will sugar dissolve the fastest?", ["מים חמים", "Hot water"], ["מים קרים", "Cold water"], ["מי קרח", "Ice water"], ["שמן", "Oil"]),
        Q("מה הדרך הקלה ביותר להפריד גרגרי ברזל מחול?", "What is the easiest way to separate iron filings from sand?", ["בעזרת מגנט", "With a magnet"], ["בעזרת מדחום", "With a thermometer"], ["בעזרת מראה", "With a mirror"], ["בעזרת מנסרה", "With a prism"]),
        Q("באיזו יחידה מודדים מסה?", "Which unit is used to measure mass?", ["קילוגרם", "Kilogram"], ["ליטר", "Liter"], ["מטר", "Meter"], ["שנייה", "Second"]),
        Q("מאיזה חלק של הצמח מתפתח הפרי?", "Which part of a plant develops into a fruit?", ["הפרח", "The flower"], ["השורש", "The root"], ["הגבעול", "The stem"], ["העלה", "The leaf"]),
        Q("מה דבורים מעבירות מפרח לפרח ועוזרות כך לצמחים ליצור זרעים?", "What do bees carry between flowers that helps plants make seeds?", ["אבקה", "Pollen"], ["מים", "Water"], ["חול", "Sand"], ["טל", "Dew"]),
        Q("איזה מדען ניסח את חוק הכבידה העולמי?", "Which scientist formulated the law of universal gravitation?", ["אייזק ניוטון", "Isaac Newton"], ["צ׳ארלס דרווין", "Charles Darwin"], ["לואי פסטר", "Louis Pasteur"], ["תומאס אדיסון", "Thomas Edison"]),
        Q("איך נקרא השלב שבו זרע מתחיל לצמוח?", "What is it called when a seed starts to grow?", ["נביטה", "Germination"], ["האבקה", "Pollination"], ["פוטוסינתזה", "Photosynthesis"], ["התאדות", "Evaporation"]),
        Q("באיזה צבע נראה עצם שמחזיר את כל צבעי האור?", "What color does an object look if it reflects all colors of light?", ["לבן", "White"], ["שחור", "Black"], ["ירוק", "Green"], ["אדום", "Red"]),
        Q("איזה גז נמצא בכמות הגדולה ביותר באוויר?", "Which gas makes up most of the air we breathe?", ["חנקן", "Nitrogen"], ["חמצן", "Oxygen"], ["פחמן דו־חמצני", "Carbon dioxide"], ["ארגון", "Argon"]),
        Q("איזה יסוד מסומן בסמל Na?", "Which element has the symbol Na?", ["נתרן", "Sodium"], ["חנקן", "Nitrogen"], ["ניאון", "Neon"], ["ניקל", "Nickel"]),
        Q("מהי הנוסחה הכימית של פחמן דו־חמצני?", "What is the chemical formula for carbon dioxide?", ["CO₂", "CO₂"], ["CO", "CO"], ["C₂O", "C₂O"], ["CH₄", "CH₄"]),
        Q("מאילו יסודות בנוי מלח שולחן?", "Which elements make up table salt?", ["נתרן וכלור", "Sodium and chlorine"], ["סידן ופחמן", "Calcium and carbon"], ["ברזל וחמצן", "Iron and oxygen"], ["מימן וחמצן", "Hydrogen and oxygen"]),
        Q("איזה ערך בסולם ה־pH נחשב ניטרלי?", "Which value on the pH scale is neutral?", ["7", "7"], ["0", "0"], ["1", "1"], ["14", "14"]),
        Q("איזו מתכת נמצאת במצב נוזלי בטמפרטורת החדר?", "Which metal is a liquid at room temperature?", ["כספית", "Mercury"], ["ברזל", "Iron"], ["אלומיניום", "Aluminum"], ["נחושת", "Copper"]),
        Q("מאיזה יסוד עשוי יהלום?", "Which element are diamonds made of?", ["פחמן", "Carbon"], ["סיליקון", "Silicon"], ["זהב", "Gold"], ["ברזל", "Iron"]),
        Q("למה קרח צף על מים?", "Why does ice float on water?", ["הוא פחות צפוף מהמים", "It is less dense than water"], ["הוא צפוף יותר מהמים", "It is denser than water"], ["יש בו מלח", "It contains salt"], ["הוא מגנטי", "It is magnetic"]),
        Q("מה מאלה מקבל את צורת הכלי אבל שומר על נפח קבוע?", "Which of these takes the shape of its container but keeps the same volume?", ["מיץ", "Juice"], ["קוביית קרח", "An ice cube"], ["אוויר", "Air"], ["אבן", "A stone"]),
        Q("איזה סוג אנרגיה אגור בסוללה?", "What type of energy is stored in a battery?", ["אנרגיה כימית", "Chemical energy"], ["אנרגיה קינטית", "Kinetic energy"], ["אנרגיית קול", "Sound energy"], ["אנרגיית אור", "Light energy"]),
        Q("איך נקראת האנרגיה של גוף שנמצא בתנועה?", "What is the energy of a moving object called?", ["אנרגיה קינטית", "Kinetic energy"], ["אנרגיה פוטנציאלית", "Potential energy"], ["אנרגיה כימית", "Chemical energy"], ["אנרגיה חשמלית", "Electrical energy"]),
        Q("רמפה לכיסא גלגלים היא דוגמה לאיזו מכונה פשוטה?", "A wheelchair ramp is an example of which simple machine?", ["מישור משופע", "An inclined plane"], ["מנוף", "A lever"], ["גלגלת", "A pulley"], ["טריז", "A wedge"]),
        Q("איזו מכונה פשוטה עוזרת להניף דגל לראש התורן?", "Which simple machine helps raise a flag to the top of a pole?", ["גלגלת", "A pulley"], ["מנוף", "A lever"], ["טריז", "A wedge"], ["בורג", "A screw"]),
        Q("בעזרת איזה חפץ אפשר לפצל אור לבן לצבעי הקשת?", "Which object can split white light into rainbow colors?", ["מנסרה", "A prism"], ["מראה", "A mirror"], ["מגנט", "A magnet"], ["מצפן", "A compass"]),
        Q("איך נקראת התופעה שבה אור פוגע במראה וחוזר ממנה?", "What is it called when light bounces off a mirror?", ["החזרה", "Reflection"], ["שבירה", "Refraction"], ["בליעה", "Absorption"], ["רטט", "Vibration"]),
        Q("דרך מה הקול לא יכול לעבור?", "Through which of these can sound NOT travel?", ["ריק (ואקום)", "A vacuum"], ["מים", "Water"], ["אוויר", "Air"], ["עץ", "Wood"]),
        Q("באיזו יחידה מודדים זרם חשמלי?", "Which unit measures electric current?", ["אמפר", "Ampere"], ["וולט", "Volt"], ["ליטר", "Liter"], ["ניוטון", "Newton"]),
        Q("איזה מטען חשמלי יש לאלקטרון?", "What electric charge does an electron have?", ["שלילי", "Negative"], ["חיובי", "Positive"], ["אין לו מטען", "No charge"], ["משתנה כל הזמן", "It keeps changing"]),
        Q("מה נוצר כשזרם חשמלי עובר בתיל שמלופף סביב מסמר ברזל?", "What forms when current flows through a wire coiled around an iron nail?", ["אלקטרומגנט", "An electromagnet"], ["סוללה", "A battery"], ["נורה", "A light bulb"], ["מצפן", "A compass"]),
        Q("באיזה כוח משתמש מצנח כדי להאט את הנפילה?", "Which force does a parachute use to slow a fall?", ["התנגדות האוויר", "Air resistance"], ["כוח הכבידה", "Gravity"], ["מגנטיות", "Magnetism"], ["כוח חשמלי", "Electric force"]),
        Q("מכונית נסעה 120 ק״מ ב־2 שעות. מה הייתה מהירותה הממוצעת?", "A car drove 120 km in 2 hours. What was its average speed?", ["60 קמ״ש", "60 km/h"], ["240 קמ״ש", "240 km/h"], ["120 קמ״ש", "120 km/h"], ["30 קמ״ש", "30 km/h"]),
        Q("לאיזה כיוון עובר חום באופן טבעי?", "Which way does heat naturally flow?", ["מגוף חם לגוף קר", "From hot to cold"], ["מגוף קר לגוף חם", "From cold to hot"], ["רק מלמטה למעלה", "Only from bottom to top"], ["מגוף קטן לגוף גדול", "From small to big"]),
        Q("מה קורה לרוב החומרים כשמחממים אותם?", "What happens to most materials when they are heated?", ["הם מתפשטים", "They expand"], ["הם מתכווצים", "They shrink"], ["הם נעשים כבדים יותר", "They get heavier"], ["הם נעשים מגנטיים", "They become magnetic"]),
        Q("מי פיתח את תורת היחסות?", "Who developed the theory of relativity?", ["אלברט איינשטיין", "Albert Einstein"], ["אייזק ניוטון", "Isaac Newton"], ["צ׳רלס דרווין", "Charles Darwin"], ["מארי קירי", "Marie Curie"]),
        Q("מי הייתה האישה הראשונה שזכתה בפרס נובל?", "Who was the first woman to win a Nobel Prize?", ["מארי קירי", "Marie Curie"], ["עדה לאבלייס", "Ada Lovelace"], ["רוזלינד פרנקלין", "Rosalind Franklin"], ["ג׳יין גודול", "Jane Goodall"]),
        Q("איזה מדען יווני קדום גילה את חוק הציפה?", "Which ancient Greek scientist discovered the law of buoyancy?", ["ארכימדס", "Archimedes"], ["אריסטו", "Aristotle"], ["פיתגורס", "Pythagoras"], ["אוקלידס", "Euclid"]),
        Q("על שם איזה מדען נקראת יחידת המתח וולט?", "The unit of voltage, the volt, is named after which scientist?", ["אלסנדרו וולטה", "Alessandro Volta"], ["אייזק ניוטון", "Isaac Newton"], ["גלילאו גליליי", "Galileo Galilei"], ["תומאס אדיסון", "Thomas Edison"]),
        Q("מי המציא את הרשת העולמית (World Wide Web)?", "Who invented the World Wide Web?", ["טים ברנרס־לי", "Tim Berners-Lee"], ["ביל גייטס", "Bill Gates"], ["סטיב ג׳ובס", "Steve Jobs"], ["מארק צוקרברג", "Mark Zuckerberg"]),
        Q("באיזו שיטה מפרידים בקלות חול ממים?", "Which method easily separates sand from water?", ["סינון", "Filtering"], ["המסה", "Dissolving"], ["ערבוב", "Stirring"], ["התכה", "Melting"]),
        Q("איזה גז נוצר כשמערבבים סודה לשתייה עם חומץ?", "Which gas forms when you mix baking soda with vinegar?", ["פחמן דו־חמצני", "Carbon dioxide"], ["חמצן", "Oxygen"], ["הליום", "Helium"], ["ניאון", "Neon"]),
        Q("מה המסה של ליטר אחד של מים טהורים, בקירוב?", "Roughly, what is the mass of 1 liter of pure water?", ["1 קילוגרם", "1 kg"], ["10 קילוגרם", "10 kg"], ["100 גרם", "100 g"], ["5 קילוגרם", "5 kg"]),
        Q("איזה יסוד נמצא במקום הראשון בטבלה המחזורית?", "Which element is first in the periodic table?", ["מימן", "Hydrogen"], ["הליום", "Helium"], ["חמצן", "Oxygen"], ["פחמן", "Carbon"]),
        Q("איזה חלק של הצמח מוביל מים מהשורשים אל העלים?", "Which part of a plant carries water from the roots to the leaves?", ["הגבעול", "The stem"], ["הפרח", "The flower"], ["הזרע", "The seed"], ["הפרי", "The fruit"]),
        Q("איך נקרא החומר הירוק בעלים שקולט את אור השמש?", "What is the green substance in leaves that absorbs sunlight?", ["כלורופיל", "Chlorophyll"], ["המוגלובין", "Hemoglobin"], ["עמילן", "Starch"], ["צלולוזה", "Cellulose"]),
        Q("מהו ברק?", "What is lightning?", ["פריקה חשמלית ענקית", "A huge electric discharge"], ["גז בוער", "Burning gas"], ["אור שמש מוחזר", "Reflected sunlight"], ["מטאור נופל", "A falling meteor"]),
        Q("מהי בקירוב מהירות האור בריק?", "Roughly, what is the speed of light in a vacuum?", ["300,000 ק״מ בשנייה", "300,000 km/s"], ["3,000 ק״מ בשנייה", "3,000 km/s"], ["300 ק״מ בשנייה", "300 km/s"], ["30,000 ק״מ בשנייה", "30,000 km/s"]),
        Q("מהי בקירוב מהירות הקול באוויר?", "Roughly, what is the speed of sound in air?", ["340 מטר בשנייה", "340 m/s"], ["34 מטר בשנייה", "34 m/s"], ["3,400 מטר בשנייה", "3,400 m/s"], ["34,000 מטר בשנייה", "34,000 m/s"]),
        Q("איך נקראת התופעה שבה אור משנה כיוון במעבר מאוויר למים?", "What is it called when light bends as it passes from air into water?", ["שבירה", "Refraction"], ["החזרה", "Reflection"], ["בליעה", "Absorption"], ["התאדות", "Evaporation"]),
        Q("מה קובע אם צליל יהיה גבוה או נמוך?", "What determines whether a sound is high or low in pitch?", ["התדירות", "The frequency"], ["העוצמה", "The loudness"], ["המרחק מהשומע", "The distance to the listener"], ["צבע מקור הקול", "The color of the source"]),
        Q("באיזה מהחומרים האלה הקול מתקדם הכי מהר?", "In which of these does sound travel the fastest?", ["פלדה", "Steel"], ["אוויר", "Air"], ["מים", "Water"], ["הליום", "Helium"]),
        Q("איך נקרא מעבר של חומר ממצב מוצק ישירות לגז?", "What is it called when a solid turns directly into a gas?", ["המראה", "Sublimation"], ["התכה", "Melting"], ["עיבוי", "Condensation"], ["התאדות", "Evaporation"]),
        Q("כמה מעלות צלזיוס הם 0 קלווין, בקירוב?", "Roughly, how many degrees Celsius is 0 kelvin?", ["מינוס 273 מעלות צלזיוס", "−273 °C"], ["מינוס 100 מעלות צלזיוס", "−100 °C"], ["0 מעלות צלזיוס", "0 °C"], ["מינוס 459 מעלות צלזיוס", "−459 °C"]),
        Q("לאיזה חלקיק באטום אין מטען חשמלי?", "Which particle in an atom has no electric charge?", ["נייטרון", "The neutron"], ["פרוטון", "The proton"], ["אלקטרון", "The electron"], ["הגרעין", "The nucleus"]),
        Q("איזה מדען פרסם ב־1869 את הטבלה המחזורית המפורסמת?", "Which scientist published the famous periodic table in 1869?", ["דמיטרי מנדלייב", "Dmitri Mendeleev"], ["ג׳ון דלטון", "John Dalton"], ["מייקל פאראדיי", "Michael Faraday"], ["אייזק ניוטון", "Isaac Newton"]),
        Q("איך נקרא התהליך שבו צמח מאבד מים דרך העלים?", "What is the process of a plant losing water through its leaves called?", ["דיות", "Transpiration"], ["נביטה", "Germination"], ["האבקה", "Pollination"], ["עיבוי", "Condensation"]),
        Q("איך נקראים הפתחים הזעירים בעלה שדרכם עוברים גזים?", "What are the tiny openings in a leaf that let gases in and out called?", ["פיוניות", "Stomata"], ["שורשונים", "Root hairs"], ["ניצנים", "Buds"], ["קוצים", "Thorns"]),
        Q("כפית מתכת בתוך תה חם מתחממת. איך נקרא מעבר החום הזה?", "A metal spoon in hot tea gets hot. What is this kind of heat transfer called?", ["הולכה", "Conduction"], ["הסעה", "Convection"], ["קרינה", "Radiation"], ["החזרה", "Reflection"]),
        Q("איך מגיע חום השמש אל כדור הארץ?", "How does the Sun's heat reach Earth?", ["בקרינה", "By radiation"], ["בהולכה", "By conduction"], ["בהסעה", "By convection"], ["ברוח", "By wind"]),
        Q("בראש הר גבוה, באיזו טמפרטורה רותחים מים לעומת גובה פני הים?", "On a high mountain, how does water's boiling point compare to sea level?", ["נמוכה יותר", "It is lower"], ["גבוהה יותר", "It is higher"], ["בדיוק אותה טמפרטורה", "It is exactly the same"], ["מים לא רותחים שם", "Water can't boil there"]),
        Q("אם תגיעו לירח, מה יישאר אצלכם בדיוק אותו דבר?", "If you went to the Moon, what would stay exactly the same?", ["המסה שלכם", "Your mass"], ["המשקל שלכם", "Your weight"], ["גובה הקפיצה שלכם", "How high you can jump"], ["כוח המשיכה שפועל עליכם", "Gravity's pull on you"]),
        Q("איזה חוק של ניוטון קובע שלכל פעולה יש תגובה שווה והפוכה?", "Which of Newton's laws says every action has an equal and opposite reaction?", ["החוק השלישי", "The third law"], ["החוק הראשון", "The first law"], ["החוק השני", "The second law"], ["החוק הרביעי", "The fourth law"]),
        Q("להב של גרזן הוא דוגמה לאיזו מכונה פשוטה?", "An axe blade is an example of which simple machine?", ["טריז", "A wedge"], ["גלגלת", "A pulley"], ["מנוף", "A lever"], ["גלגל וציר", "A wheel and axle"]),
        Q("איזו עדשה יש בזכוכית מגדלת?", "What kind of lens is in a magnifying glass?", ["עדשה קמורה", "A convex lens"], ["עדשה קעורה", "A concave lens"], ["מראה שטוחה", "A flat mirror"], ["מנסרה", "A prism"]),
        Q("איזו מהמתכות האלה לא נמשכת למגנט?", "Which of these metals is NOT attracted to a magnet?", ["אלומיניום", "Aluminum"], ["ברזל", "Iron"], ["ניקל", "Nickel"], ["קובלט", "Cobalt"]),
        Q("מה תפקידו של נתיך במעגל חשמלי?", "What does a fuse do in an electric circuit?", ["מנתק זרם חזק מדי", "Cuts off too-strong current"], ["מגביר את הזרם", "Makes the current stronger"], ["אוגר חשמל", "Stores electricity"], ["מאיר כמו נורה", "Gives light like a bulb"]),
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
        Q("כמה זה 9 × 6?", "What is 9 × 6?", ["54", "54"], ["56", "56"], ["45", "45"], ["63", "63"]),
        Q("כמה זה 6 × 8?", "What is 6 × 8?", ["48", "48"], ["42", "42"], ["46", "46"], ["54", "54"]),
        Q("כמה זה 11 × 11?", "What is 11 × 11?", ["121", "121"], ["111", "111"], ["122", "122"], ["132", "132"]),
        Q("כמה זה 25 × 4?", "What is 25 × 4?", ["100", "100"], ["80", "80"], ["90", "90"], ["125", "125"]),
        Q("כמה זה 72 ÷ 8?", "What is 72 ÷ 8?", ["9", "9"], ["8", "8"], ["7", "7"], ["12", "12"]),
        Q("כמה זה 48 + 37?", "What is 48 + 37?", ["85", "85"], ["75", "75"], ["84", "84"], ["95", "95"]),
        Q("כמה זה 100 − 37?", "What is 100 − 37?", ["63", "63"], ["73", "73"], ["67", "67"], ["53", "53"]),
        Q("כמה זה חצי מ־150?", "What is half of 150?", ["75", "75"], ["50", "50"], ["70", "70"], ["65", "65"]),
        Q("כמה זה 10% מ־350?", "What is 10% of 350?", ["35", "35"], ["3.5", "3.5"], ["30", "30"], ["45", "45"]),
        Q("כמה צלעות יש למתומן?", "How many sides does an octagon have?", ["8", "8"], ["6", "6"], ["7", "7"], ["10", "10"]),
        Q("מהו סכום הזוויות במרובע?", "What do the angles of a quadrilateral add up to?", ["360 מעלות", "360°"], ["180 מעלות", "180°"], ["270 מעלות", "270°"], ["540 מעלות", "540°"]),
        Q("כמה מעלות יש בזווית ישרה?", "How many degrees are in a right angle?", ["90", "90"], ["45", "45"], ["180", "180"], ["100", "100"]),
        Q("כמה סנטימטרים יש במטר?", "How many centimeters are in a meter?", ["100", "100"], ["10", "10"], ["1,000", "1,000"], ["60", "60"]),
        Q("כמה גרמים יש בקילוגרם?", "How many grams are in a kilogram?", ["1,000", "1,000"], ["100", "100"], ["10", "10"], ["10,000", "10,000"]),
        Q("כמה דקות יש ב־3 שעות?", "How many minutes are in 3 hours?", ["180", "180"], ["120", "120"], ["300", "300"], ["360", "360"]),
        Q("כמה שווה XII בספרות רומיות?", "What is XII in Roman numerals equal to?", ["12", "12"], ["21", "21"], ["102", "102"], ["14", "14"]),
        Q("כמה זה 7 בריבוע?", "What is 7 squared?", ["49", "49"], ["14", "14"], ["42", "42"], ["56", "56"]),
        Q("איזה מהמספרים הבאים הוא מספר ראשוני?", "Which of these numbers is prime?", ["17", "17"], ["15", "15"], ["21", "21"], ["27", "27"]),
        Q("כמה זה 0.5 + 0.25?", "What is 0.5 + 0.25?", ["0.75", "0.75"], ["0.3", "0.3"], ["0.7", "0.7"], ["0.525", "0.525"]),
        Q("איזה שבר שווה ל־1/2?", "Which fraction is equal to 1/2?", ["4/8", "4/8"], ["3/8", "3/8"], ["2/3", "2/3"], ["5/8", "5/8"]),
        Q("מהו ההיקף של ריבוע שאורך צלעו 5 ס״מ?", "What is the perimeter of a square with 5 cm sides?", ["20 ס״מ", "20 cm"], ["25 ס״מ", "25 cm"], ["10 ס״מ", "10 cm"], ["15 ס״מ", "15 cm"]),
        Q("מהו השטח של מלבן שמידותיו 6 ס״מ על 4 ס״מ?", "What is the area of a 6 cm by 4 cm rectangle?", ["24 סמ״ר", "24 cm²"], ["20 סמ״ר", "20 cm²"], ["10 סמ״ר", "10 cm²"], ["48 סמ״ר", "48 cm²"]),
        Q("כמה אפסים יש במספר מיליון?", "How many zeros are in one million?", ["6", "6"], ["5", "5"], ["7", "7"], ["9", "9"]),
        Q("מהו המספר הבא בסדרה 2, 4, 8, 16?", "What comes next in the sequence 2, 4, 8, 16?", ["32", "32"], ["24", "24"], ["20", "20"], ["30", "30"]),
        Q("כמה זה רבע מ־60?", "What is a quarter of 60?", ["15", "15"], ["12", "12"], ["20", "20"], ["30", "30"]),
        Q("כמה זה 2 + 3 × 4?", "What is 2 + 3 × 4?", ["14", "14"], ["20", "20"], ["24", "24"], ["9", "9"]),
        Q("כמה זה פעמיים 45?", "What is double 45?", ["90", "90"], ["80", "80"], ["85", "85"], ["95", "95"]),
        Q("איך נקרא משולש שכל צלעותיו שוות?", "What is a triangle with all sides equal called?", ["שווה צלעות", "Equilateral"], ["שווה שוקיים", "Isosceles"], ["ישר זווית", "Right-angled"], ["קהה זווית", "Obtuse"]),
        Q("איזו מהזוויות הבאות היא זווית קהה?", "Which of these angles is obtuse?", ["120°", "120°"], ["45°", "45°"], ["90°", "90°"], ["30°", "30°"]),
        Q("איך כותבים את 0.1 באחוזים?", "How do you write 0.1 as a percent?", ["10%", "10%"], ["1%", "1%"], ["0.1%", "0.1%"], ["100%", "100%"]),
        Q("כמה זה 7 × 0?", "What is 7 × 0?", ["0", "0"], ["7", "7"], ["1", "1"], ["70", "70"]),
        Q("כמה פאות יש לקובייה?", "How many faces does a cube have?", ["6", "6"], ["4", "4"], ["8", "8"], ["12", "12"]),
        Q("כמה שווה IX בספרות רומיות?", "What is IX in Roman numerals equal to?", ["9", "9"], ["11", "11"], ["8", "8"], ["10", "10"]),
        Q("כמה קילוגרמים יש בטון אחד?", "How many kilograms are in one metric ton?", ["1,000", "1,000"], ["100", "100"], ["10,000", "10,000"], ["500", "500"]),
        Q("כמה רגליים יש ל־3 תרנגולות ו־2 פרות יחד?", "How many legs do 3 chickens and 2 cows have in total?", ["14", "14"], ["10", "10"], ["12", "12"], ["20", "20"]),
        Q("כמה זה 13 × 7?", "What is 13 × 7?", ["91", "91"], ["81", "81"], ["97", "97"], ["84", "84"]),
        Q("כמה זה 25% מ־84?", "What is 25% of 84?", ["21", "21"], ["20", "20"], ["24", "24"], ["42", "42"]),
        Q("כמה זה 3/4 מ־40?", "What is 3/4 of 40?", ["30", "30"], ["10", "10"], ["25", "25"], ["34", "34"]),
        Q("כמה זה 0.2 × 0.3?", "What is 0.2 × 0.3?", ["0.06", "0.06"], ["0.6", "0.6"], ["0.5", "0.5"], ["0.006", "0.006"]),
        Q("כמה זה 1/2 + 1/3?", "What is 1/2 + 1/3?", ["5/6", "5/6"], ["2/5", "2/5"], ["1/5", "1/5"], ["2/6", "2/6"]),
        Q("כמה זה 6 + 4 × (5 − 2)?", "What is 6 + 4 × (5 − 2)?", ["18", "18"], ["30", "30"], ["24", "24"], ["12", "12"]),
        Q("כמה זה 20 − 12 ÷ 4?", "What is 20 − 12 ÷ 4?", ["17", "17"], ["2", "2"], ["8", "8"], ["3", "3"]),
        Q("מהו סכום הזוויות במחומש?", "What do the angles of a pentagon add up to?", ["540 מעלות", "540°"], ["360 מעלות", "360°"], ["450 מעלות", "450°"], ["720 מעלות", "720°"]),
        Q("מהו שטח משולש שהבסיס שלו 10 ס״מ והגובה 6 ס״מ?", "What is the area of a triangle with base 10 cm and height 6 cm?", ["30 סמ״ר", "30 cm²"], ["60 סמ״ר", "60 cm²"], ["16 סמ״ר", "16 cm²"], ["32 סמ״ר", "32 cm²"]),
        Q("מהו ההיקף של מלבן שמידותיו 7 ס״מ על 3 ס״מ?", "What is the perimeter of a 7 cm by 3 cm rectangle?", ["20 ס״מ", "20 cm"], ["21 ס״מ", "21 cm"], ["10 ס״מ", "10 cm"], ["17 ס״מ", "17 cm"]),
        Q("כמה מספרים ראשוניים יש עד 20?", "How many prime numbers are there up to 20?", ["8", "8"], ["7", "7"], ["9", "9"], ["10", "10"]),
        Q("איך כותבים 2026 בספרות רומיות?", "How do you write 2026 in Roman numerals?", ["MMXXVI", "MMXXVI"], ["MMXXIV", "MMXXIV"], ["MMXVI", "MMXVI"], ["MXXVI", "MXXVI"]),
        Q("כמה דקות יש ביממה?", "How many minutes are in a whole day?", ["1,440", "1,440"], ["1,200", "1,200"], ["2,400", "2,400"], ["1,240", "1,240"]),
        Q("כמה מטרים יש ב־3.5 קילומטרים?", "How many meters are in 3.5 kilometers?", ["3,500", "3,500"], ["350", "350"], ["35,000", "35,000"], ["3,050", "3,050"]),
        Q("כמה דקות יש בשעתיים וחצי?", "How many minutes are in two and a half hours?", ["150", "150"], ["250", "250"], ["130", "130"], ["125", "125"]),
        Q("איזה מספר כפול עצמו שווה 169?", "Which number times itself equals 169?", ["13", "13"], ["12", "12"], ["14", "14"], ["17", "17"]),
        Q("כמה זה 2 בחזקת 5?", "What is 2 to the power of 5?", ["32", "32"], ["10", "10"], ["25", "25"], ["16", "16"]),
        Q("מהי הכפולה המשותפת הקטנה ביותר של 4 ו־6?", "What is the least common multiple of 4 and 6?", ["12", "12"], ["24", "24"], ["2", "2"], ["10", "10"]),
        Q("מהו המחלק המשותף הגדול ביותר של 18 ו־24?", "What is the greatest common divisor of 18 and 24?", ["6", "6"], ["3", "3"], ["4", "4"], ["12", "12"]),
        Q("כמה זה 45 ÷ 0.5?", "What is 45 ÷ 0.5?", ["90", "90"], ["22.5", "22.5"], ["45.5", "45.5"], ["9", "9"]),
        Q("זווית אחת היא 70°. כמה מעלות יש בזווית הצמודה לה?", "An angle is 70°. What is its supplementary angle?", ["110°", "110°"], ["20°", "20°"], ["290°", "290°"], ["70°", "70°"]),
        Q("מהו הממוצע של 4, 8 ו־9?", "What is the average of 4, 8 and 9?", ["7", "7"], ["21", "21"], ["8", "8"], ["6", "6"]),
        Q("חולצה עולה 80 ₪ ויש עליה 25% הנחה. כמה היא עולה אחרי ההנחה?", "A shirt costs ₪80 with a 25% discount. What does it cost now?", ["60 ₪", "₪60"], ["55 ₪", "₪55"], ["20 ₪", "₪20"], ["75 ₪", "₪75"]),
        Q("איזה מהמספרים הבאים הוא הגדול ביותר?", "Which of these numbers is the largest?", ["0.7", "0.7"], ["0.65", "0.65"], ["0.605", "0.605"], ["0.09", "0.09"]),
        Q("כמה מקצועות יש לקובייה?", "How many edges does a cube have?", ["12", "12"], ["6", "6"], ["8", "8"], ["10", "10"]),
        Q("היקף של ריבוע הוא 20 ס״מ. מה השטח שלו?", "A square has a perimeter of 20 cm. What is its area?", ["25 סמ״ר", "25 cm²"], ["20 סמ״ר", "20 cm²"], ["16 סמ״ר", "16 cm²"], ["100 סמ״ר", "100 cm²"]),
        Q("מהו המספר הבא בסדרה 1, 1, 2, 3, 5, 8?", "What comes next in the sequence 1, 1, 2, 3, 5, 8?", ["13", "13"], ["11", "11"], ["12", "12"], ["16", "16"]),
        Q("כמה זה 2 × 3²?", "What is 2 × 3²?", ["18", "18"], ["36", "36"], ["12", "12"], ["11", "11"]),
        Q("כמה שעות יש בשבוע?", "How many hours are in a week?", ["168", "168"], ["148", "148"], ["144", "144"], ["186", "186"]),
        Q("כמה פאות יש לפירמידה שהבסיס שלה ריבוע?", "How many faces does a square-based pyramid have?", ["5", "5"], ["4", "4"], ["6", "6"], ["8", "8"]),
        Q("כשמחברים שני מספרים אי־זוגיים, מה מתקבל תמיד?", "If you add two odd numbers, what do you always get?", ["מספר זוגי", "An even number"], ["מספר אי־זוגי", "An odd number"], ["מספר ראשוני", "A prime number"], ["מספר שמתחלק ב־4", "A multiple of 4"]),
        Q("במשולש יש זוויות של 50° ו־60°. כמה מעלות יש בזווית השלישית?", "A triangle has angles of 50° and 60°. What is the third angle?", ["70°", "70°"], ["80°", "80°"], ["110°", "110°"], ["60°", "60°"]),
        Q("כמה אחוזים מ־200 הם 40?", "What percent of 200 is 40?", ["20%", "20%"], ["40%", "40%"], ["5%", "5%"], ["25%", "25%"]),
        Q("היום יום שני. איזה יום יהיה בעוד 10 ימים?", "Today is Monday. What day will it be in 10 days?", ["יום חמישי", "Thursday"], ["יום רביעי", "Wednesday"], ["יום שישי", "Friday"], ["יום שני", "Monday"]),
        Q("בכיתה יש 25 תלמידים, ו־20% מהם חסרים היום. כמה תלמידים הגיעו?", "A class has 25 students and 20% are absent today. How many came?", ["20", "20"], ["5", "5"], ["15", "15"], ["22", "22"]),
        Q("כמה זה 48 × 25?", "What is 48 × 25?", ["1,200", "1,200"], ["1,000", "1,000"], ["1,250", "1,250"], ["960", "960"]),
        Q("כמה זה 2/3 × 3/4?", "What is 2/3 × 3/4?", ["1/2", "1/2"], ["5/7", "5/7"], ["8/9", "8/9"], ["1/3", "1/3"]),
        Q("כמה זה 0.75 ÷ 0.25?", "What is 0.75 ÷ 0.25?", ["3", "3"], ["0.3", "0.3"], ["0.5", "0.5"], ["30", "30"]),
        Q("מחיר של 100 ₪ עלה ב־10% ואז ירד ב־10%. מה המחיר עכשיו?", "A ₪100 price rises 10%, then drops 10%. What is the price now?", ["99 ₪", "₪99"], ["100 ₪", "₪100"], ["101 ₪", "₪101"], ["90 ₪", "₪90"]),
        Q("כמה מעלות יש בכל זווית של משושה משוכלל?", "How many degrees is each angle of a regular hexagon?", ["120°", "120°"], ["60°", "60°"], ["108°", "108°"], ["135°", "135°"]),
        Q("מהו הסכום 1 + 2 + 3 + ... + 10?", "What is 1 + 2 + 3 + ... + 10?", ["55", "55"], ["50", "50"], ["45", "45"], ["100", "100"]),
        Q("איזה מהמספרים הבאים אינו מספר ראשוני?", "Which of these numbers is NOT prime?", ["91", "91"], ["97", "97"], ["89", "89"], ["83", "83"]),
        Q("מהו השורש הריבועי של 0.25?", "What is the square root of 0.25?", ["0.5", "0.5"], ["0.05", "0.05"], ["0.125", "0.125"], ["5", "5"]),
        Q("כמה שווה MCMXC בספרות רומיות?", "What is MCMXC in Roman numerals equal to?", ["1990", "1990"], ["2210", "2210"], ["1910", "1910"], ["1890", "1890"]),
        Q("רכבת נוסעת במהירות 80 קמ״ש במשך שעתיים וחצי. כמה ק״מ עברה?", "A train goes 80 km/h for two and a half hours. How far does it travel?", ["200 ק״מ", "200 km"], ["160 ק״מ", "160 km"], ["180 ק״מ", "180 km"], ["250 ק״מ", "250 km"]),
        Q("בכיתה של 30 תלמידים היחס בין בנים לבנות הוא 3:2. כמה בנים בכיתה?", "In a class of 30, the ratio of boys to girls is 3:2. How many boys are there?", ["18", "18"], ["15", "15"], ["12", "12"], ["20", "20"]),
        Q("מהי הזווית הקטנה בין מחוגי השעון בשעה 4:00 בדיוק?", "What is the smaller angle between the clock hands at exactly 4:00?", ["120°", "120°"], ["90°", "90°"], ["100°", "100°"], ["150°", "150°"]),
        Q("מהו הנפח של קובייה שאורך צלעה 3 ס״מ?", "What is the volume of a cube with 3 cm edges?", ["27 סמ״ק", "27 cm³"], ["9 סמ״ק", "9 cm³"], ["18 סמ״ק", "18 cm³"], ["81 סמ״ק", "81 cm³"]),
        Q("כמה דקות עוברות מ־9:45 עד 11:20?", "How many minutes pass from 9:45 to 11:20?", ["95", "95"], ["75", "75"], ["85", "85"], ["135", "135"]),
        Q("איזה מהשברים הבאים הוא הגדול ביותר?", "Which of these fractions is the largest?", ["3/4", "3/4"], ["5/8", "5/8"], ["2/3", "2/3"], ["7/10", "7/10"]),
        Q("איזה מהמספרים הבאים מתחלק ב־9 בלי שארית?", "Which of these numbers is divisible by 9?", ["738", "738"], ["748", "748"], ["836", "836"], ["917", "917"]),
        Q("כמה סמ״ר יש במטר רבוע אחד?", "How many square centimeters are in one square meter?", ["10,000", "10,000"], ["100", "100"], ["1,000", "1,000"], ["100,000", "100,000"]),
        Q("5 חברים נפגשים וכל אחד לוחץ יד לכל האחרים פעם אחת. כמה לחיצות ידיים יש?", "5 friends meet and each shakes hands once with every other. How many handshakes?", ["10", "10"], ["20", "20"], ["25", "25"], ["5", "5"]),
        Q("סכום שלושה מספרים עוקבים הוא 33. מהו הקטן מביניהם?", "Three consecutive numbers add up to 33. What is the smallest?", ["10", "10"], ["11", "11"], ["9", "9"], ["12", "12"]),
        Q("שטח של ריבוע הוא 49 סמ״ר. מה ההיקף שלו?", "A square has an area of 49 cm². What is its perimeter?", ["28 ס״מ", "28 cm"], ["14 ס״מ", "14 cm"], ["49 ס״מ", "49 cm"], ["24 ס״מ", "24 cm"]),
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
        Q("באיזו עיר נמצא המגדל הנטוי המפורסם?", "In which city is the famous Leaning Tower?", ["פיזה", "Pisa"], ["פירנצה", "Florence"], ["ונציה", "Venice"], ["מילאנו", "Milan"]),
        Q("באיזו מדינה נמצא בית האופרה של סידני?", "In which country is the Sydney Opera House?", ["אוסטרליה", "Australia"], ["ניו זילנד", "New Zealand"], ["בריטניה", "Britain"], ["דרום אפריקה", "South Africa"]),
        Q("באיזו עיר עומד פסל ישו הגואל על ראש הר?", "In which city does the Christ the Redeemer statue stand on a mountain?", ["ריו דה ז׳ניירו", "Rio de Janeiro"], ["בואנוס איירס", "Buenos Aires"], ["לימה", "Lima"], ["מקסיקו סיטי", "Mexico City"]),
        Q("מהו ההר הגבוה ביותר בעולם?", "What is the highest mountain in the world?", ["האוורסט", "Everest"], ["הקילימנג׳רו", "Kilimanjaro"], ["מון בלאן", "Mont Blanc"], ["פוג׳י", "Fuji"]),
        Q("מפלי הניאגרה נמצאים על הגבול בין ארצות הברית לבין איזו מדינה?", "Niagara Falls are on the border between the USA and which country?", ["קנדה", "Canada"], ["מקסיקו", "Mexico"], ["ברזיל", "Brazil"], ["ארגנטינה", "Argentina"]),
        Q("מהו המקום הנמוך ביותר ביבשה בכדור הארץ?", "What is the lowest place on land on Earth?", ["ים המלח", "The Dead Sea"], ["הכנרת", "Sea of Galilee"], ["עמק המוות", "Death Valley"], ["מכתש רמון", "Ramon Crater"]),
        Q("ליד איזה ים נמצא המבצר העתיק מצדה?", "Near which sea is the ancient fortress of Masada?", ["ים המלח", "The Dead Sea"], ["הים התיכון", "Mediterranean Sea"], ["ים סוף", "The Red Sea"], ["הכנרת", "Sea of Galilee"]),
        Q("לחוף איזה ים שוכנת העיר אילת?", "On the shore of which sea is the city of Eilat?", ["ים סוף", "The Red Sea"], ["הים התיכון", "Mediterranean Sea"], ["ים המלח", "The Dead Sea"], ["הכנרת", "Sea of Galilee"]),
        Q("איזה נהר זורם אל הכנרת ויוצא ממנה?", "Which river flows into and out of the Sea of Galilee?", ["הירדן", "Jordan"], ["הירקון", "Yarkon"], ["הקישון", "Kishon"], ["הנילוס", "Nile"]),
        Q("איזו עיר באיטליה מפורסמת בתעלות ובגונדולות שלה?", "Which Italian city is famous for its canals and gondolas?", ["ונציה", "Venice"], ["רומא", "Rome"], ["מילאנו", "Milan"], ["נאפולי", "Naples"]),
        Q("באיזו יבשת נמצא מדבר סהרה?", "On which continent is the Sahara Desert?", ["אפריקה", "Africa"], ["אסיה", "Asia"], ["אוסטרליה", "Australia"], ["דרום אמריקה", "South America"]),
        Q("באיזו מדינה נמצא הר פוג׳י?", "In which country is Mount Fuji?", ["יפן", "Japan"], ["סין", "China"], ["קוריאה הדרומית", "South Korea"], ["תאילנד", "Thailand"]),
        Q("באיזו עיר נמצא גשר שער הזהב?", "In which city is the Golden Gate Bridge?", ["סן פרנסיסקו", "San Francisco"], ["לוס אנג׳לס", "Los Angeles"], ["ניו יורק", "New York"], ["סיאטל", "Seattle"]),
        Q("באיזו עיר נמצאת כיכר טיימס?", "In which city is Times Square?", ["ניו יורק", "New York"], ["שיקגו", "Chicago"], ["לאס וגאס", "Las Vegas"], ["בוסטון", "Boston"]),
        Q("באיזו עיר נמצא שלט ״הוליווד״ הענק שעל הגבעה?", "In which city is the giant Hollywood sign on the hill?", ["לוס אנג׳לס", "Los Angeles"], ["סן פרנסיסקו", "San Francisco"], ["לאס וגאס", "Las Vegas"], ["מיאמי", "Miami"]),
        Q("באיזו עיר נמצא הבית הלבן, ביתו של נשיא ארצות הברית?", "In which city is the White House, home of the US President?", ["וושינגטון", "Washington"], ["ניו יורק", "New York"], ["בוסטון", "Boston"], ["שיקגו", "Chicago"]),
        Q("באיזו עיר נמצא ארמון בקינגהאם?", "In which city is Buckingham Palace?", ["לונדון", "London"], ["אדינבורו", "Edinburgh"], ["דבלין", "Dublin"], ["פריז", "Paris"]),
        Q("באיזו עיר נמצא מוזיאון הלובר?", "In which city is the Louvre Museum?", ["פריז", "Paris"], ["לונדון", "London"], ["מדריד", "Madrid"], ["ברלין", "Berlin"]),
        Q("לאורך חופי איזו מדינה נמצאת שונית המחסום הגדולה?", "Along the coast of which country is the Great Barrier Reef?", ["אוסטרליה", "Australia"], ["ברזיל", "Brazil"], ["יפן", "Japan"], ["מקסיקו", "Mexico"]),
        Q("הוותיקן, המדינה הקטנה בעולם, נמצא בתוך איזו עיר?", "Vatican City, the smallest country in the world, is inside which city?", ["רומא", "Rome"], ["מילאנו", "Milan"], ["נאפולי", "Naples"], ["פירנצה", "Florence"]),
        Q("איך נקרא המדבר הגדול שבדרום ישראל?", "What is the large desert in southern Israel called?", ["הנגב", "The Negev"], ["סהרה", "The Sahara"], ["גובי", "The Gobi"], ["אטקמה", "The Atacama"]),
        Q("איזה ים נמצא לאורך החוף המערבי של ישראל?", "Which sea runs along Israel's western coast?", ["הים התיכון", "Mediterranean Sea"], ["ים סוף", "The Red Sea"], ["הים השחור", "The Black Sea"], ["ים המלח", "The Dead Sea"]),
        Q("מהו האוקיינוס הגדול ביותר בעולם?", "What is the largest ocean in the world?", ["האוקיינוס השקט", "Pacific Ocean"], ["האוקיינוס האטלנטי", "Atlantic Ocean"], ["האוקיינוס ההודי", "Indian Ocean"], ["האוקיינוס הארקטי", "Arctic Ocean"]),
        Q("איזו מדינה מפורסמת בטחנות רוח, בתעלות ובשדות צבעונים?", "Which country is famous for windmills, canals and tulip fields?", ["הולנד", "Netherlands"], ["שווייץ", "Switzerland"], ["יוון", "Greece"], ["פורטוגל", "Portugal"]),
        Q("באיזו יבשת נמצא הקוטב הדרומי?", "On which continent is the South Pole?", ["אנטארקטיקה", "Antarctica"], ["אוסטרליה", "Australia"], ["אפריקה", "Africa"], ["דרום אמריקה", "South America"]),
        Q("באיזו עיר נמצאים הגנים הבהאיים המפורסמים?", "In which city are the famous Bahá'í Gardens?", ["חיפה", "Haifa"], ["תל אביב", "Tel Aviv"], ["אילת", "Eilat"], ["באר שבע", "Beersheba"]),
        Q("באיזו מדינה נמצא רוב שטחו של יער הגשם של האמזונס?", "In which country is most of the Amazon rainforest?", ["ברזיל", "Brazil"], ["ארגנטינה", "Argentina"], ["מקסיקו", "Mexico"], ["צ׳ילה", "Chile"]),
        Q("באיזו עיר נמצאת הכיכר האדומה?", "In which city is Red Square?", ["מוסקבה", "Moscow"], ["סנט פטרבורג", "St. Petersburg"], ["ורשה", "Warsaw"], ["פראג", "Prague"]),
        Q("לספינקס הגדול במצרים יש ראש של אדם וגוף של איזו חיה?", "The Great Sphinx in Egypt has a human head and the body of which animal?", ["אריה", "Lion"], ["נשר", "Eagle"], ["סוס", "Horse"], ["פיל", "Elephant"]),
        Q("כמה פרצופים של נשיאים חצובים בהר ראשמור?", "How many presidents' faces are carved into Mount Rushmore?", ["4", "4"], ["3", "3"], ["5", "5"], ["6", "6"]),
        Q("לאיזו מדינה שייך האי סנטוריני, עם הבתים הלבנים והכיפות הכחולות?", "Which country does Santorini, with its white houses and blue domes, belong to?", ["יוון", "Greece"], ["איטליה", "Italy"], ["ספרד", "Spain"], ["קפריסין", "Cyprus"]),
        Q("לאיזו מדינה שייך האי באלי?", "Which country does the island of Bali belong to?", ["אינדונזיה", "Indonesia"], ["תאילנד", "Thailand"], ["הפיליפינים", "Philippines"], ["מלזיה", "Malaysia"]),
        Q("איזה נהר חצב לאורך מיליוני שנים את הגרנד קניון?", "Which river carved the Grand Canyon over millions of years?", ["הקולורדו", "Colorado"], ["המיסיסיפי", "Mississippi"], ["האמזונס", "Amazon"], ["ההדסון", "Hudson"]),
        Q("באיזו עיר נמצאת כנסיית הסגרדה פמיליה של גאודי?", "In which city is Gaudí's Sagrada Família?", ["ברצלונה", "Barcelona"], ["מדריד", "Madrid"], ["סביליה", "Seville"], ["ליסבון", "Lisbon"]),
        Q("באיזו עיר נמצא שער ברנדנבורג?", "In which city is the Brandenburg Gate?", ["ברלין", "Berlin"], ["מינכן", "Munich"], ["וינה", "Vienna"], ["המבורג", "Hamburg"]),
        Q("איזו עיירה בנגב שוכנת על שפת מכתש רמון?", "Which town in the Negev sits on the edge of the Ramon Crater?", ["מצפה רמון", "Mitzpe Ramon"], ["אילת", "Eilat"], ["דימונה", "Dimona"], ["ערד", "Arad"]),
        Q("באיזו מדינה נמצא מעגל האבנים העתיק סטונהנג׳?", "In which country is the ancient stone circle Stonehenge?", ["אנגליה", "England"], ["צרפת", "France"], ["אירלנד", "Ireland"], ["נורווגיה", "Norway"]),
        Q("באיזו מדינה נמצאת העיר העתיקה פטרה, החצובה בסלע אדום?", "In which country is the ancient city of Petra, carved in red rock?", ["ירדן", "Jordan"], ["מצרים", "Egypt"], ["מרוקו", "Morocco"], ["טורקיה", "Turkey"]),
        Q("מהו ההר הגבוה ביותר ביבשת אפריקה?", "What is the highest mountain in Africa?", ["הקילימנג׳רו", "Kilimanjaro"], ["מון בלאן", "Mont Blanc"], ["פוג׳י", "Fuji"], ["האולימפוס", "Olympus"]),
        Q("באיזו יבשת נמצאים מפלי ויקטוריה?", "On which continent are Victoria Falls?", ["אפריקה", "Africa"], ["דרום אמריקה", "South America"], ["אסיה", "Asia"], ["אוסטרליה", "Australia"]),
        Q("איזה הר געש קבר את העיר העתיקה פומפיי?", "Which volcano buried the ancient city of Pompeii?", ["וזוב", "Vesuvius"], ["אטנה", "Etna"], ["פוג׳י", "Fuji"], ["קילימנג׳רו", "Kilimanjaro"]),
        Q("באיזו עיר נמצא גורד השחקים בורג׳ ח׳ליפה?", "In which city is the Burj Khalifa skyscraper?", ["דובאי", "Dubai"], ["אבו דאבי", "Abu Dhabi"], ["דוחה", "Doha"], ["ריאד", "Riyadh"]),
        Q("באיזו עיר נמצאת ״העיר האסורה״, ארמון קיסרי סין?", "In which city is the Forbidden City, palace of China's emperors?", ["בייג׳ינג", "Beijing"], ["שנגחאי", "Shanghai"], ["טוקיו", "Tokyo"], ["סיאול", "Seoul"]),
        Q("באיזו מדינה התגלה צבא הטרקוטה, אלפי פסלי חיילים מחימר?", "In which country was the Terracotta Army of clay soldiers found?", ["סין", "China"], ["יפן", "Japan"], ["קוריאה הדרומית", "South Korea"], ["וייטנאם", "Vietnam"]),
        Q("על איזה הר גרו האלים לפי המיתולוגיה היוונית?", "On which mountain did the gods live in Greek mythology?", ["האולימפוס", "Olympus"], ["האוורסט", "Everest"], ["מון בלאן", "Mont Blanc"], ["פוג׳י", "Fuji"]),
        Q("איזו עיר גדולה שוכנת גם באירופה וגם באסיה?", "Which big city lies in both Europe and Asia?", ["איסטנבול", "Istanbul"], ["אתונה", "Athens"], ["קהיר", "Cairo"], ["רומא", "Rome"]),
        Q("איזו תעלה מחברת בין האוקיינוס האטלנטי לאוקיינוס השקט?", "Which canal connects the Atlantic Ocean and the Pacific Ocean?", ["תעלת פנמה", "Panama Canal"], ["תעלת סואץ", "Suez Canal"], ["תעלת קורינתוס", "Corinth Canal"], ["תעלת קיל", "Kiel Canal"]),
        Q("תעלת סואץ מחברת בין הים התיכון לבין איזה ים?", "The Suez Canal connects the Mediterranean with which sea?", ["ים סוף", "The Red Sea"], ["הים השחור", "The Black Sea"], ["ים המלח", "The Dead Sea"], ["הים הכספי", "Caspian Sea"]),
        Q("לאיזה ים נשפך נהר הנילוס?", "Into which sea does the Nile River flow?", ["הים התיכון", "Mediterranean Sea"], ["ים סוף", "The Red Sea"], ["הים השחור", "The Black Sea"], ["ים המלח", "The Dead Sea"]),
        Q("מה יצר את נקרות ראש הנקרה שבחוף הצפוני של ישראל?", "What created the Rosh HaNikra grottoes on Israel's northern coast?", ["גלי הים", "Sea waves"], ["הר געש", "A volcano"], ["רעידת אדמה", "An earthquake"], ["קרחונים", "Glaciers"]),
        Q("איזו עיר בישראל מכונה ״העיר הלבנה״ בזכות בנייני הבאוהאוס שלה?", "Which Israeli city is called the White City for its Bauhaus buildings?", ["תל אביב", "Tel Aviv"], ["חיפה", "Haifa"], ["נתניה", "Netanya"], ["אשדוד", "Ashdod"]),
        Q("איזו שמורת טבע עם מעיינות ומפלים נמצאת ליד ים המלח?", "Which nature reserve with springs and waterfalls is near the Dead Sea?", ["עין גדי", "Ein Gedi"], ["תל דן", "Tel Dan"], ["ראש הנקרה", "Rosh HaNikra"], ["הכרמל", "Mount Carmel"]),
        Q("באיזה עמק בצפון הארץ נראים בחורף אלפי עגורים נודדים?", "In which northern Israeli valley can thousands of cranes be seen in winter?", ["עמק החולה", "Hula Valley"], ["מכתש רמון", "Ramon Crater"], ["הערבה", "The Arava"], ["מדבר יהודה", "Judean Desert"]),
        Q("באיזו מדינה נמצאת טירת נוישוונשטיין המפורסמת?", "In which country is the famous Neuschwanstein Castle?", ["גרמניה", "Germany"], ["אוסטריה", "Austria"], ["שווייץ", "Switzerland"], ["צרפת", "France"]),
        Q("באיזו מדינה נמצא פארק ילוסטון, המפורסם בגייזרים שלו?", "In which country is Yellowstone Park, famous for its geysers?", ["ארצות הברית", "USA"], ["קנדה", "Canada"], ["אוסטרליה", "Australia"], ["ברזיל", "Brazil"]),
        Q("איזו מדינה בצפון אירופה מפורסמת בפיורדים שלה?", "Which Northern European country is famous for its fjords?", ["נורווגיה", "Norway"], ["הולנד", "Netherlands"], ["בלגיה", "Belgium"], ["פולין", "Poland"]),
        Q("באיזו עיר נמצא פסל הילד הקטן ״מנקן פיס״?", "In which city is the little boy statue Manneken Pis?", ["בריסל", "Brussels"], ["אמסטרדם", "Amsterdam"], ["וינה", "Vienna"], ["קופנהגן", "Copenhagen"]),
        Q("באיזו עיר יושב על סלע פסל בת הים הקטנה?", "In which city does the Little Mermaid statue sit on a rock?", ["קופנהגן", "Copenhagen"], ["אוסלו", "Oslo"], ["שטוקהולם", "Stockholm"], ["הלסינקי", "Helsinki"]),
        Q("באיזה רכס הרים נמצא ההר מון בלאן?", "In which mountain range is Mont Blanc?", ["האלפים", "The Alps"], ["ההימלאיה", "The Himalayas"], ["האנדים", "The Andes"], ["הרי הרוקי", "The Rockies"]),
        Q("איזה רכס הרים משתרע לאורך הצד המערבי של דרום אמריקה?", "Which mountain range runs along the western side of South America?", ["האנדים", "The Andes"], ["האלפים", "The Alps"], ["ההימלאיה", "The Himalayas"], ["הרי אורל", "The Urals"]),
        Q("באיזה אוקיינוס נמצא המקום העמוק ביותר בעולם, ליד איי מריאנה?", "In which ocean is the deepest place on Earth, near the Mariana Islands?", ["האוקיינוס השקט", "Pacific Ocean"], ["האוקיינוס האטלנטי", "Atlantic Ocean"], ["האוקיינוס ההודי", "Indian Ocean"], ["האוקיינוס הארקטי", "Arctic Ocean"]),
        Q("באיזו שנה נפלה חומת ברלין?", "In which year did the Berlin Wall fall?", ["1989", "1989"], ["1945", "1945"], ["1961", "1961"], ["1991", "1991"]),
        Q("באיזה חלק של בריטניה נמצאת טירת אדינבורו?", "In which part of the UK is Edinburgh Castle?", ["סקוטלנד", "Scotland"], ["ויילס", "Wales"], ["אנגליה", "England"], ["צפון אירלנד", "Northern Ireland"]),
        Q("באיזו מדינה נמצא אגם לוך נס, שלפי האגדה חיה בו מפלצת?", "In which country is Loch Ness, where a monster lives according to legend?", ["סקוטלנד", "Scotland"], ["אירלנד", "Ireland"], ["נורווגיה", "Norway"], ["שווייץ", "Switzerland"]),
        Q("באיזו מדינה נמצא הוביטון, כפר ההוביטים מסרטי ״שר הטבעות״?", "In which country is Hobbiton, the hobbit village from The Lord of the Rings films?", ["ניו זילנד", "New Zealand"], ["אוסטרליה", "Australia"], ["אירלנד", "Ireland"], ["סקוטלנד", "Scotland"]),
        Q("באיזו מדינה נמצא ארמון ורסאי?", "In which country is the Palace of Versailles?", ["צרפת", "France"], ["בלגיה", "Belgium"], ["אוסטריה", "Austria"], ["איטליה", "Italy"]),
        Q("איזו מדינה בדרום אמריקה קיבלה את שמה מקו המשווה?", "Which South American country is named after the equator?", ["אקוודור", "Ecuador"], ["קולומביה", "Colombia"], ["ברזיל", "Brazil"], ["פרו", "Peru"]),
        Q("באיזו מדינה נמצא המקדש העתיק אנגקור וואט?", "In which country is the ancient temple Angkor Wat?", ["קמבודיה", "Cambodia"], ["תאילנד", "Thailand"], ["יפן", "Japan"], ["הודו", "India"]),
        Q("באיזו מדינה נמצאת העיר העתיקה של בני המאיה צ׳יצ׳ן איצה?", "In which country is the ancient Maya city of Chichén Itzá?", ["מקסיקו", "Mexico"], ["פרו", "Peru"], ["ברזיל", "Brazil"], ["צ׳ילה", "Chile"]),
        Q("לאיזו מדינה שייך אי הפסחא, עם פסלי האבן הענקיים?", "Which country does Easter Island, with its giant stone statues, belong to?", ["צ׳ילה", "Chile"], ["ניו זילנד", "New Zealand"], ["אוסטרליה", "Australia"], ["פרו", "Peru"]),
        Q("באיזו מדינה נמצאים מגדלי פטרונס התאומים?", "In which country are the Petronas Twin Towers?", ["מלזיה", "Malaysia"], ["סינגפור", "Singapore"], ["יפן", "Japan"], ["סין", "China"]),
        Q("באיזו מדינה נמצא ארמון אלהמברה?", "In which country is the Alhambra palace?", ["ספרד", "Spain"], ["מרוקו", "Morocco"], ["מצרים", "Egypt"], ["טורקיה", "Turkey"]),
        Q("באיזו מדינה נמצא רובו של מדבר אטקמה, מהיבשים בעולם?", "In which country is most of the Atacama, one of the driest deserts?", ["צ׳ילה", "Chile"], ["מצרים", "Egypt"], ["מקסיקו", "Mexico"], ["אוסטרליה", "Australia"]),
        Q("לאיזו מדינה שייכים איי גלפגוס, שבהם חקר דרווין את בעלי החיים?", "Which country do the Galápagos Islands, where Darwin studied animals, belong to?", ["אקוודור", "Ecuador"], ["פרו", "Peru"], ["צ׳ילה", "Chile"], ["מקסיקו", "Mexico"]),
        Q("באיזו מדינה נמצא מפל אנחל (Angel Falls)?", "In which country is Angel Falls?", ["ונצואלה", "Venezuela"], ["ברזיל", "Brazil"], ["קולומביה", "Colombia"], ["פרו", "Peru"]),
        Q("באיזו מדינה נמצא הר השולחן, המתנשא מעל העיר קייפטאון?", "In which country is Table Mountain, rising above Cape Town?", ["דרום אפריקה", "South Africa"], ["קניה", "Kenya"], ["מצרים", "Egypt"], ["מרוקו", "Morocco"]),
        Q("איזה מלך בנה את העיר והנמל העתיקים בקיסריה?", "Which king built the ancient city and harbor of Caesarea?", ["הורדוס", "Herod"], ["דוד המלך", "King David"], ["שלמה המלך", "King Solomon"], ["אלכסנדר מוקדון", "Alexander the Great"]),
        Q("באיזו עיר נמצאים ״אולמות האבירים״ מתקופת הצלבנים?", "In which city are the Crusader-era Knights' Halls?", ["עכו", "Akko"], ["חיפה", "Haifa"], ["נתניה", "Netanya"], ["יפו", "Jaffa"]),
        Q("באיזה פארק בערבה נמצאים ״עמודי שלמה״?", "In which park in the Arava are Solomon's Pillars?", ["פארק תמנע", "Timna Park"], ["עין גדי", "Ein Gedi"], ["מכתש רמון", "Ramon Crater"], ["מצדה", "Masada"]),
        Q("באיזו מדינה נמצאים צוקי מוהר?", "In which country are the Cliffs of Moher?", ["אירלנד", "Ireland"], ["נורווגיה", "Norway"], ["איסלנד", "Iceland"], ["פורטוגל", "Portugal"]),
        Q("באיזה אי נמצא הר הגעש אטנה?", "On which island is the volcano Mount Etna?", ["סיציליה", "Sicily"], ["סרדיניה", "Sardinia"], ["כרתים", "Crete"], ["קפריסין", "Cyprus"]),
        Q("באיזו מדינה נמצא אגם באיקל, האגם העמוק ביותר בעולם?", "In which country is Lake Baikal, the deepest lake in the world?", ["רוסיה", "Russia"], ["קנדה", "Canada"], ["סין", "China"], ["ארצות הברית", "USA"]),
        Q("באיזו עיר נמצא מגדל CN?", "In which city is the CN Tower?", ["טורונטו", "Toronto"], ["ונקובר", "Vancouver"], ["מונטריאול", "Montreal"], ["אוטווה", "Ottawa"]),
        Q("באיזו מדינה נמצא מפרץ הא לונג, עם אלפי איי סלע?", "In which country is Ha Long Bay, with its thousands of rock islands?", ["וייטנאם", "Vietnam"], ["יפן", "Japan"], ["הפיליפינים", "Philippines"], ["תאילנד", "Thailand"]),
        Q("ליד איזו עיר עמד המגדלור העתיק שנחשב לאחד משבעת פלאי תבל?", "Near which city stood the ancient lighthouse that was one of the Seven Wonders?", ["אלכסנדריה", "Alexandria"], ["אתונה", "Athens"], ["רומא", "Rome"], ["טרויה", "Troy"]),
        Q("המילה ״גייזר״ באה משמו של מעיין חם באיזו מדינה?", "The word geyser comes from the name of a hot spring in which country?", ["איסלנד", "Iceland"], ["יפן", "Japan"], ["ניו זילנד", "New Zealand"], ["נורווגיה", "Norway"]),
        Q("איזה נהר זורם דרך וינה, בודפשט ובלגרד?", "Which river flows through Vienna, Budapest and Belgrade?", ["הדנובה", "Danube"], ["הריין", "Rhine"], ["הסן", "Seine"], ["התמזה", "Thames"]),
        Q("באיזו מדינה נמצא חבל קפדוקיה, המפורסם בטיסות כדורים פורחים?", "In which country is Cappadocia, famous for hot-air balloon flights?", ["טורקיה", "Turkey"], ["יוון", "Greece"], ["מצרים", "Egypt"], ["מרוקו", "Morocco"]),
        Q("היכן נמצא הקוטב הצפוני?", "Where is the North Pole?", ["באוקיינוס הארקטי", "In the Arctic Ocean"], ["בגרינלנד", "In Greenland"], ["באנטארקטיקה", "In Antarctica"], ["בקנדה", "In Canada"]),
        Q("קו האורך 0 עובר דרך גריניץ׳, שהיא חלק מאיזו עיר?", "Longitude 0 runs through Greenwich, which is part of which city?", ["לונדון", "London"], ["פריז", "Paris"], ["ניו יורק", "New York"], ["רומא", "Rome"]),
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
        Q("בכדורעף אולם, כמה שחקנים יש לכל קבוצה על המגרש?", "In indoor volleyball, how many players does each team have on the court?", ["6", "6"], ["5", "5"], ["7", "7"], ["8", "8"]),
        Q("כמה נקודות שווה קליעה לסל מעבר לקשת בכדורסל?", "In basketball, how many points is a basket from beyond the arc worth?", ["3", "3"], ["1", "1"], ["2", "2"], ["4", "4"]),
        Q("כמה נקודות שווה זריקת עונשין מוצלחת בכדורסל?", "In basketball, how many points is a successful free throw worth?", ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]),
        Q("איזה כלי בשחמט, אם הוא במט, השחקן מפסיד?", "In chess, which piece being checkmated means you lose?", ["המלך", "The king"], ["המלכה", "The queen"], ["הצריח", "The rook"], ["הרגלי", "The pawn"]),
        Q("בטניס זוגות, כמה שחקנים יש בכל צד של הרשת?", "In doubles tennis, how many players are on each side of the net?", ["2", "2"], ["1", "1"], ["3", "3"], ["4", "4"]),
        Q("באיזה ענף ספורט משחקים עם נוצה במקום כדור?", "In which sport do players hit a shuttlecock instead of a ball?", ["בדמינטון", "Badminton"], ["טניס", "Tennis"], ["סקווש", "Squash"], ["כדורעף", "Volleyball"]),
        Q("כמה קוביות זורקים בכל תור בשש־בש?", "How many dice do you roll each turn in backgammon?", ["2", "2"], ["1", "1"], ["3", "3"], ["4", "4"]),
        Q("כמה קלפים יש בחפיסה רגילה בלי ג׳וקרים?", "How many cards are in a standard deck without jokers?", ["52", "52"], ["48", "48"], ["54", "54"], ["56", "56"]),
        Q("כמה פינים עומדים בסוף המסלול בבאולינג רגיל?", "In standard bowling, how many pins stand at the end of the lane?", ["10", "10"], ["8", "8"], ["9", "9"], ["12", "12"]),
        Q("באיזה ענף ספורט משחקים עם דיסקית על הקרח?", "In which sport do players use a puck on ice?", ["הוקי קרח", "Ice hockey"], ["קרלינג", "Curling"], ["החלקה אמנותית", "Figure skating"], ["מזחלות", "Bobsleigh"]),
        Q("איזו מדליה מקבל במשחקים האולימפיים מי שמגיע למקום השלישי?", "At the Olympics, which medal does the third-place finisher get?", ["ארד", "Bronze"], ["כסף", "Silver"], ["זהב", "Gold"], ["פלטינה", "Platinum"]),
        Q("בכדורגל, איזה שחקן מותר לו לגעת בכדור בידיים ברחבה שלו?", "In soccer, which player may touch the ball with their hands in their own box?", ["השוער", "The goalkeeper"], ["הקפטן", "The captain"], ["המגן", "The defender"], ["החלוץ", "The striker"]),
        Q("איזה כלי בשחמט זז רק באלכסון?", "Which chess piece moves only diagonally?", ["הרץ", "The bishop"], ["הצריח", "The rook"], ["הפרש", "The knight"], ["המלך", "The king"]),
        Q("כמה משבצות יש בלוח של איקס־עיגול?", "How many squares are on a tic-tac-toe board?", ["9", "9"], ["6", "6"], ["12", "12"], ["16", "16"]),
        Q("כמה דקות נמשך משחק כדורגל רגיל, בלי תוספת זמן והארכה?", "How many minutes is a regular soccer match, without added or extra time?", ["90", "90"], ["60", "60"], ["80", "80"], ["100", "100"]),
        Q("איזה כלי בשחמט יכול לזוז כמה משבצות שירצה בכל כיוון?", "Which chess piece can move any number of squares in any direction?", ["המלכה", "The queen"], ["המלך", "The king"], ["הרץ", "The bishop"], ["הצריח", "The rook"]),
        Q("בשחמט, איזה צבע מבצע את המהלך הראשון?", "In chess, which color makes the first move?", ["הלבן", "White"], ["השחור", "Black"], ["לפי הטלת מטבע", "Decided by coin toss"], ["השחקן הצעיר", "The younger player"]),
        Q("כמה רגלים יש לכל שחקן בתחילת משחק שחמט?", "How many pawns does each player have at the start of a chess game?", ["8", "8"], ["6", "6"], ["10", "10"], ["16", "16"]),
        Q("בדרך כלל, כמה משבצות יכול המלך בשחמט לזוז בתור אחד?", "Normally, how many squares can the king move in one chess turn?", ["1", "1"], ["2", "2"], ["3", "3"], ["כמה שירצה", "Any number"]),
        Q("מה המשמעות של ״שח״ בשחמט?", "What does \"check\" mean in chess?", ["המלך מאוים", "The king is under attack"], ["המשחק נגמר בתיקו", "The game is a draw"], ["המלכה נאכלה", "The queen was captured"], ["השחקן מוותר על תור", "The player skips a turn"]),
        Q("כשזורקים קובייה רגילה אחת, מה הסיכוי לקבל 6?", "When you roll one normal die, what is the chance of getting a 6?", ["1 מתוך 6", "1 in 6"], ["1 מתוך 2", "1 in 2"], ["1 מתוך 3", "1 in 3"], ["1 מתוך 12", "1 in 12"]),
        Q("מה הם המשחקים הפראלימפיים?", "What are the Paralympic Games?", ["לספורטאים עם מוגבלות", "For athletes with disabilities"], ["לילדים בלבד", "For children only"], ["לספורטאים בפנסיה", "For retired athletes"], ["לספורט ימי בלבד", "For water sports only"]),
        Q("מה מעבירים הרצים זה לזה במרוץ שליחים?", "What do runners pass to each other in a relay race?", ["מקל", "A baton"], ["כדור", "A ball"], ["דגל", "A flag"], ["לפיד", "A torch"]),
        Q("באיזה מקצוע קופצים מעל רף בעזרת מוט ארוך וגמיש?", "In which event do athletes jump over a bar using a long, bendy pole?", ["קפיצה במוט", "Pole vault"], ["קפיצה לגובה", "High jump"], ["קפיצה לרוחק", "Long jump"], ["קפיצה משולשת", "Triple jump"]),
        Q("איזה מאלה אינו סגנון שחייה בתחרויות?", "Which of these is NOT a competitive swimming stroke?", ["שחיית כלבלב", "Dog paddle"], ["פרפר", "Butterfly"], ["חזה", "Breaststroke"], ["גב", "Backstroke"]),
        Q("איך נקראת הקפצת הכדור ברצפה תוך כדי תנועה בכדורסל?", "What is bouncing the ball while moving called in basketball?", ["כדרור", "Dribbling"], ["מסירה", "Passing"], ["חסימה", "Blocking"], ["ריבאונד", "Rebounding"]),
        Q("איך נקרא גול ששחקן מבקיע בטעות לשער של הקבוצה שלו?", "What is a goal a player accidentally scores into their own net called?", ["גול עצמי", "An own goal"], ["גול זהב", "A golden goal"], ["גול חוזר", "A return goal"], ["גול כפול", "A double goal"]),
        Q("במשחק אבן־נייר־מספריים, מה מנצח את האבן?", "In rock-paper-scissors, what beats rock?", ["נייר", "Paper"], ["מספריים", "Scissors"], ["אבן", "Rock"], ["אף אחד", "Nothing"]),
        Q("איך נקרא המקום שבו מתקיים קרב אגרוף?", "What is the area where a boxing match takes place called?", ["זירה", "A ring"], ["מגרש", "A court"], ["מסלול", "A track"], ["בריכה", "A pool"]),
        Q("באיזה ענף ספורט מתחרים עם חרב?", "In which sport do competitors fight with swords?", ["סייף", "Fencing"], ["ג׳ודו", "Judo"], ["קשתות", "Archery"], ["היאבקות", "Wrestling"]),
        Q("במשחק סולמות ונחשים, מה קורה כשנוחתים בתחתית סולם?", "In snakes and ladders, what happens when you land at the bottom of a ladder?", ["עולים למעלה", "You climb up"], ["יורדים למטה", "You slide down"], ["מפסידים תור", "You lose a turn"], ["חוזרים להתחלה", "You go back to start"]),
        Q("באיזה מקצוע הודפים כדור ברזל כבד מהכתף?", "In which event do athletes push a heavy metal ball from the shoulder?", ["הדיפת כדור ברזל", "Shot put"], ["זריקת כידון", "Javelin throw"], ["זריקת דיסקוס", "Discus throw"], ["קפיצה לרוחק", "Long jump"]),
        Q("בכדורגל, איך מחזירים למשחק כדור שיצא מקו הצד?", "In soccer, how is play restarted when the ball goes over the sideline?", ["הוצאת חוץ", "A throw-in"], ["בעיטת קרן", "A corner kick"], ["בעיטת עונשין", "A penalty kick"], ["בעיטת שער", "A goal kick"]),
        Q("אילו ספרות ממלאים בסודוקו רגיל?", "Which numbers do you fill in on a standard sudoku?", ["1 עד 9", "1 to 9"], ["0 עד 9", "0 to 9"], ["1 עד 10", "1 to 10"], ["1 עד 6", "1 to 6"]),
        Q("איזה צבע אינו אחד מצבעי הטבעות האולימפיות?", "Which color is NOT one of the colors of the Olympic rings?", ["סגול", "Purple"], ["כחול", "Blue"], ["ירוק", "Green"], ["אדום", "Red"]),
        Q("מה האורך של ריצת מרתון?", "How long is a marathon race?", ["42.195 ק״מ", "42.195 km"], ["40 ק״מ", "40 km"], ["45.5 ק״מ", "45.5 km"], ["21.1 ק״מ", "21.1 km"]),
        Q("מה אורכה של בריכה אולימפית?", "How long is an Olympic swimming pool?", ["50 מטר", "50 meters"], ["25 מטר", "25 meters"], ["75 מטר", "75 meters"], ["100 מטר", "100 meters"]),
        Q("באיזה גובה מהרצפה תלויה טבעת הסל בכדורסל?", "How high above the floor is a basketball hoop?", ["3.05 מטר", "3.05 meters"], ["2.50 מטר", "2.50 meters"], ["3.50 מטר", "3.50 meters"], ["4 מטר", "4 meters"]),
        Q("בכדורגל, כמה מטרים מקו השער נמצאת נקודת הפנדל?", "In soccer, how many meters from the goal line is the penalty spot?", ["11", "11"], ["9", "9"], ["16", "16"], ["20", "20"]),
        Q("בכדורגל, מה קורה לשחקן שקיבל 2 כרטיסים צהובים באותו משחק?", "In soccer, what happens to a player who gets 2 yellow cards in one match?", ["מורחק מהמשחק", "They are sent off"], ["מקבל אזהרה נוספת", "They get another warning"], ["יוצא ל־10 דקות", "They sit out 10 minutes"], ["שום דבר", "Nothing happens"]),
        Q("בשחמט, מה קורה לרגלי שמגיע לשורה האחרונה בצד השני?", "In chess, what happens to a pawn that reaches the far end of the board?", ["הופך לכלי אחר", "It becomes another piece"], ["יוצא מהלוח", "It is removed"], ["חוזר להתחלה", "It goes back to start"], ["השחקן מנצח", "Its player wins"]),
        Q("בהצרחה בשחמט, המלך זז יחד עם איזה כלי?", "In chess castling, the king moves together with which piece?", ["צריח", "A rook"], ["רץ", "A bishop"], ["פרש", "A knight"], ["מלכה", "The queen"]),
        Q("איך אוכלים כלי של היריב בדמקה?", "How do you capture an opponent's piece in checkers?", ["מדלגים מעליו", "By jumping over it"], ["נעמדים עליו", "By landing on it"], ["מקיפים אותו", "By surrounding it"], ["זורקים קובייה", "By rolling a die"]),
        Q("כמה משולשים (נקודות) יש על לוח שש־בש?", "How many triangles (points) are on a backgammon board?", ["24", "24"], ["12", "12"], ["20", "20"], ["30", "30"]),
        Q("כמה אבנים יש לכל שחקן בתחילת משחק שש־בש?", "How many checkers does each player have at the start of backgammon?", ["15", "15"], ["12", "12"], ["16", "16"], ["20", "20"]),
        Q("בשש־בש, מה עושים כשיוצא דאבל (שני מספרים זהים)?", "In backgammon, what do you do when you roll doubles?", ["משחקים את המספר 4 פעמים", "Play the number 4 times"], ["מפסידים את התור", "Lose your turn"], ["משחקים רק פעם אחת", "Play it only once"], ["זורקים שוב לפני המהלך", "Roll again first"]),
        Q("כמה קלפים יש מכל סוג (צורה) בחפיסה רגילה?", "In a standard deck, how many cards are there of each suit?", ["13", "13"], ["10", "10"], ["12", "12"], ["14", "14"]),
        Q("איזה סמל אינו אחת מצורות הקלפים בחפיסה רגילה?", "Which symbol is NOT one of the suits in a standard deck?", ["כוכב", "Star"], ["לב", "Heart"], ["יהלום", "Diamond"], ["תלתן", "Club"]),
        Q("בקובייה רגילה, מה תמיד סכום המספרים בשתי פאות נגדיות?", "On a normal die, what do opposite faces always add up to?", ["7", "7"], ["6", "6"], ["8", "8"], ["9", "9"]),
        Q("באיזו עיר נערכו המשחקים האולימפיים המודרניים הראשונים?", "In which city were the first modern Olympic Games held?", ["אתונה", "Athens"], ["פריז", "Paris"], ["לונדון", "London"], ["רומא", "Rome"]),
        Q("איפה מדליקים את הלפיד האולימפי לפני המשחקים?", "Where is the Olympic flame lit before the Games?", ["אולימפיה שביוון", "Olympia, Greece"], ["רומא שבאיטליה", "Rome, Italy"], ["פריז שבצרפת", "Paris, France"], ["קהיר שבמצרים", "Cairo, Egypt"]),
        Q("מכמה מקצועות מורכב קרב עשר באתלטיקה?", "How many events make up the decathlon?", ["10", "10"], ["5", "5"], ["7", "7"], ["12", "12"]),
        Q("איזה ענף אינו חלק מטריאתלון?", "Which sport is NOT part of a triathlon?", ["חתירה", "Rowing"], ["שחייה", "Swimming"], ["רכיבה על אופניים", "Cycling"], ["ריצה", "Running"]),
        Q("מהו ״הטריק״ בכדורגל?", "What is a hat-trick in soccer?", ["3 גולים של שחקן במשחק", "3 goals by one player"], ["2 גולים של שחקן במשחק", "2 goals by one player"], ["גול ישיר מקרן", "A goal straight from a corner"], ["גול בנגיחה", "A goal with the head"]),
        Q("כמה שחקנים יש לכל קבוצה על המגרש בכדוריד, כולל השוער?", "In handball, how many players does each team have on court, including the goalkeeper?", ["7", "7"], ["5", "5"], ["6", "6"], ["9", "9"]),
        Q("כמה שחקנים יש לכל קבוצה על הקרח בהוקי קרח, כולל השוער?", "In ice hockey, how many players does each team have on the ice, including the goalie?", ["6", "6"], ["5", "5"], ["7", "7"], ["11", "11"]),
        Q("בכדורעף אולם, כמה נגיעות מותרות לקבוצה לפני שהכדור עובר את הרשת (בלי חסימה)?", "In indoor volleyball, how many touches may a team make before sending the ball over (not counting a block)?", ["3", "3"], ["2", "2"], ["4", "4"], ["5", "5"]),
        Q("מאיזו מדינה הגיע הג׳ודו?", "Which country does judo come from?", ["יפן", "Japan"], ["סין", "China"], ["תאילנד", "Thailand"], ["הודו", "India"]),
        Q("מאיזו מדינה הגיע הטאקוונדו?", "Which country does taekwondo come from?", ["קוריאה", "Korea"], ["יפן", "Japan"], ["ברזיל", "Brazil"], ["וייטנאם", "Vietnam"]),
        Q("באיזה צבע מסומן מרכז המטרה בתחרויות קשתות?", "What color is the center of the target in archery competitions?", ["צהוב", "Yellow"], ["אדום", "Red"], ["כחול", "Blue"], ["שחור", "Black"]),
        Q("כמה גומות יש בסבב גולף רגיל?", "How many holes are in a standard round of golf?", ["18", "18"], ["9", "9"], ["12", "12"], ["24", "24"]),
        Q("בשחמט, כמה משבצות קדימה יכול רגלי לזוז במהלך הראשון שלו?", "In chess, how far forward may a pawn move on its very first move?", ["1 או 2 משבצות", "1 or 2 squares"], ["רק משבצת 1", "Only 1 square"], ["עד 3 משבצות", "Up to 3 squares"], ["כמה שירצה", "Any number"]),
        Q("בכדורסל, איך נקראת עבירה של הליכה עם הכדור ביד בלי לכדרר?", "In basketball, what is it called when a player walks with the ball without dribbling?", ["צעדים", "Traveling"], ["כדרור כפול", "Double dribble"], ["נבדל", "Offside"], ["3 שניות", "3 seconds"]),
        Q("בכדורגל, מה מקבלת קבוצה כשהמגינים הוציאו את הכדור מעבר לקו השער שלהם (לא לתוך השער)?", "In soccer, what is given when defenders send the ball over their own goal line (not into the goal)?", ["בעיטת קרן", "A corner kick"], ["הוצאת חוץ", "A throw-in"], ["פנדל", "A penalty kick"], ["בעיטת שער", "A goal kick"]),
        Q("בטניס, כמה ניסיונות הגשה יש לשחקן בכל נקודה?", "In tennis, how many serve attempts does a player get for each point?", ["2", "2"], ["1", "1"], ["3", "3"], ["4", "4"]),
        Q("בכדורעף, איך נקראת מכה חזקה כלפי מטה מעל הרשת?", "In volleyball, what is a powerful downward hit over the net called?", ["הנחתה", "A spike"], ["הגשה", "A serve"], ["חסימה", "A block"], ["קבלה", "A pass"]),
        Q("מה אורכה של הקפה אחת במסלול ריצה סטנדרטי באצטדיון?", "How long is one lap of a standard stadium running track?", ["400 מטר", "400 meters"], ["200 מטר", "200 meters"], ["500 מטר", "500 meters"], ["1,000 מטר", "1,000 meters"]),
        Q("מי מתחרים במכביה?", "Who competes in the Maccabiah Games?", ["ספורטאים יהודים וישראלים", "Jewish and Israeli athletes"], ["רק חיילים", "Only soldiers"], ["רק תלמידי בתי ספר", "Only school students"], ["רק ספורטאים מאירופה", "Only European athletes"]),
        Q("באיזה ענף מחליקים אבן על הקרח ומטאטאים לפניה?", "In which sport do players slide a stone on ice and sweep in front of it?", ["קרלינג", "Curling"], ["הוקי קרח", "Ice hockey"], ["החלקה אמנותית", "Figure skating"], ["מזחלות", "Bobsleigh"]),
        Q("בטניס, מהו ״אייס״?", "In tennis, what is an \"ace\"?", ["הגשה שהיריב לא נגע בה", "An untouched serve"], ["הגשה שנתקעה ברשת", "A serve into the net"], ["נקודה בזמן שוויון", "A point at deuce"], ["ניצחון במערכה", "Winning a set"]),
        Q("מאיזו מדינה היה פייר דה קוברטן, מייסד המשחקים האולימפיים המודרניים?", "Which country was Pierre de Coubertin, founder of the modern Olympics, from?", ["צרפת", "France"], ["יוון", "Greece"], ["אנגליה", "England"], ["גרמניה", "Germany"]),
        Q("מה קיבלו המנצחים במשחקים האולימפיים העתיקים?", "What did winners receive at the ancient Olympic Games?", ["זר עלי זית", "An olive wreath"], ["מדליית זהב", "A gold medal"], ["גביע כסף", "A silver cup"], ["חרב", "A sword"]),
        Q("באיזו מדינה הומצא משחק הכדורסל?", "In which country was basketball invented?", ["ארצות הברית", "The USA"], ["אנגליה", "England"], ["צרפת", "France"], ["רוסיה", "Russia"]),
        Q("באיזו מדינה נערך המונדיאל הראשון בכדורגל, ב־1930?", "Which country hosted the first soccer World Cup, in 1930?", ["אורוגוואי", "Uruguay"], ["ברזיל", "Brazil"], ["איטליה", "Italy"], ["אנגליה", "England"]),
        Q("כמה שחקנים יש לכל קבוצה במים בכדורמים, כולל השוער?", "In water polo, how many players does each team have in the water, including the goalie?", ["7", "7"], ["5", "5"], ["6", "6"], ["11", "11"]),
        Q("לפי החוקים הרשמיים, עד כמה נקודות משחקים כל משחקון בטניס שולחן?", "Under the official rules, how many points is each game of table tennis played to?", ["11", "11"], ["15", "15"], ["25", "25"], ["30", "30"]),
        Q("מה התוצאה בשחמט כשלשחקן אין מהלך חוקי אבל המלך שלו לא מאוים (פט)?", "In chess, what is the result when a player has no legal move but isn't in check (stalemate)?", ["תיקו", "A draw"], ["השחקן מפסיד", "That player loses"], ["השחקן מנצח", "That player wins"], ["השחקן מדלג על תור", "That player skips a turn"]),
        Q("כשמניחים לוח שחמט נכון, איזו משבצת נמצאת בפינה הימנית הקרובה לכל שחקן?", "When a chessboard is set up correctly, what square is in each player's near right corner?", ["משבצת בהירה", "A light square"], ["משבצת כהה", "A dark square"], ["משבצת של המלך", "The king's square"], ["משבצת של המלכה", "The queen's square"]),
        Q("לפי רוב ההיסטוריונים, באיזו ארץ התפתח המשחק שממנו נולד השחמט?", "According to most historians, where did the game that became chess first develop?", ["הודו", "India"], ["אנגליה", "England"], ["ספרד", "Spain"], ["מקסיקו", "Mexico"]),
        Q("בתחילת משחק שחמט, מה נכון לגבי שני הרצים של כל שחקן?", "At the start of a chess game, what is true about each player's two bishops?", ["הם על משבצות בצבעים שונים", "They're on different colors"], ["שניהם על משבצות בהירות", "Both are on light squares"], ["שניהם על משבצות כהות", "Both are on dark squares"], ["הם עומדים זה ליד זה", "They stand side by side"]),
        Q("בשש־בש, לאן עוברת אבן שהיריב ״אכל״?", "In backgammon, where does a checker go when it is hit by the opponent?", ["לבר שבאמצע הלוח", "To the bar in the middle"], ["יוצאת מהמשחק לתמיד", "Out of the game forever"], ["עוברת ליריב", "To the opponent"], ["חוזרת לבית שלך", "To your home board"]),
        Q("כמה אבנים יש בסט דומינו רגיל (עד דאבל 6)?", "How many tiles are in a standard double-six domino set?", ["28", "28"], ["24", "24"], ["32", "32"], ["36", "36"]),
        Q("כשזורקים 2 קוביות רגילות, איזה סכום יוצא הכי הרבה?", "When rolling 2 normal dice, which total comes up most often?", ["7", "7"], ["6", "6"], ["8", "8"], ["12", "12"]),
        Q("כמה עמודים יש בחידת מגדלי האנוי הקלאסית?", "How many rods does the classic Tower of Hanoi puzzle have?", ["3", "3"], ["2", "2"], ["4", "4"], ["5", "5"]),
        Q("מה גודל הלוח בחידת ההזזה הקלאסית עם 15 האריחים הממוספרים?", "How big is the board in the classic sliding puzzle with 15 numbered tiles?", ["4 על 4", "4 by 4"], ["3 על 5", "3 by 5"], ["5 על 5", "5 by 5"], ["3 על 3", "3 by 3"]),
        Q("מכמה חלקים מורכב טנגרם קלאסי?", "How many pieces make up a classic tangram?", ["7", "7"], ["5", "5"], ["9", "9"], ["12", "12"]),
        Q("לכבוד איזה אל נערכו המשחקים האולימפיים העתיקים?", "In honor of which god were the ancient Olympic Games held?", ["זאוס", "Zeus"], ["פוסידון", "Poseidon"], ["אפולו", "Apollo"], ["הרמס", "Hermes"]),
        Q("בשחיית מעורב אישי, באיזה סגנון שוחים ראשון?", "In the individual medley swim, which stroke comes first?", ["פרפר", "Butterfly"], ["גב", "Backstroke"], ["חזה", "Breaststroke"], ["חופשי", "Freestyle"]),
        Q("בחצים (דארטס), מה הניקוד הגבוה ביותר שאפשר לקבל בחץ אחד?", "In darts, what is the highest score you can get with a single dart?", ["60", "60"], ["50", "50"], ["40", "40"], ["100", "100"]),
        Q("באיזה ענף ספורט זכתה ישראל במדליה האולימפית הראשונה שלה?", "In which sport did Israel win its first Olympic medal?", ["ג׳ודו", "Judo"], ["שיט", "Sailing"], ["אתלטיקה", "Athletics"], ["שחייה", "Swimming"]),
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

  // בכל סיבוב 10 שאלות מתוך המאגר. "חפיסה" לכל שאלון, כדי ששאלה לא תחזור עד שעוברים על כולן
  const ROUND = 10;
  const decks = {};
  function draw10(z) {
    let d = decks[z.id] || [];
    if (d.length < ROUND) d = d.concat(shuffle(z.qs.filter(q => d.indexOf(q) < 0)));
    decks[z.id] = d.slice(ROUND);
    return d.slice(0, ROUND);
  }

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
      best.textContent = '⭐ ' + ui('best') + ' ' + (b[z.id] || 0) + '/' + ROUND;
      card.querySelector('.gplay').textContent = ui('play');
    });
  }

  // ---------- משחק בשאלון ----------
  let cur = null; // { z, order, i, score, answered, marks }

  function start(id) {
    const z = QUIZZES.find(x => x.id === id);
    if (!z) return;
    cur = { z, order: draw10(z).map(q => ({ q, opts: shuffle(q.a.map((a, k) => ({ a, ok: k === 0 }))) })), i: 0, score: 0, answered: false, marks: [] };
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
  window.URO_TRIVIA = { ROUND, QUIZZES, start, close, bests };
})();
