// ============================================================
//  ציד מילים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  תפזורת: מילים לפי נושא מוסתרות בטבלת אותיות. גוררים מהאות הראשונה לאחרונה.
//  לכל אחת מ-8 השפות יש רשימות מילים אמיתיות משלה, באותיות של אותה שפה,
//  ובעברית ובערבית המילים כתובות מימין לשמאל. 3 גדלים: 8×8, 10×10, 12×12
//  (בגדול המילים יכולות להיות גם באלכסון ואפילו הפוכות).
// ============================================================
(function () {
  'use strict';
  const THEMES = ['animals', 'food', 'nature', 'school', 'transport'];
  // המילים כפי שהן מוצגות ברשימה; בטבלה הן נכתבות באותיות גדולות בלי סימני הטעמה
  const WORDS = {
    he: {
      animals: 'כלב חתול סוס פרה אריה נמר דוב זברה קוף ארנב פיל תנין ינשוף דולפין',
      food: 'לחם גבינה תפוח בננה ענבים אבטיח פיצה עוגה מרק אורז ביצה שוקולד תות גלידה',
      nature: 'שמש ירח כוכב ענן גשם שלג פרח נהר יער מדבר אגם קשת רוח סלע',
      school: 'ספר מחברת עיפרון מורה כיתה תיק לוח מחק סרגל שיעור הפסקה מספריים צבעים מבחן',
      transport: 'מכונית אוטובוס רכבת מטוס אופניים ספינה משאית מסוק סירה טרקטור קורקינט רקטה אמבולנס מונית',
    },
    en: {
      animals: 'dog cat horse cow lion tiger bear zebra monkey rabbit elephant owl dolphin snake',
      food: 'bread cheese apple banana grapes melon pizza cake soup rice egg cookie honey pasta',
      nature: 'sun moon star cloud rain snow mountain flower river forest lake rainbow wind rock',
      school: 'book pencil teacher class desk ruler eraser lesson paper chalk map glue paint backpack',
      transport: 'car bus train plane bicycle ship truck boat tractor rocket taxi scooter subway helicopter',
    },
    ar: {
      animals: 'كلب قطة حصان بقرة أسد نمر حمار قرد أرنب فيل تمساح بومة دلفين زرافة',
      food: 'خبز جبن تفاح موز عنب بطيخ بيتزا كعكة شوربة أرز بيض عسل حليب تمر',
      nature: 'شمس قمر نجمة غيمة مطر ثلج جبل زهرة نهر غابة بحيرة ريح صخرة بحر',
      school: 'كتاب دفتر قلم معلم حقيبة مسطرة ممحاة درس ورقة طباشير سبورة ألوان امتحان مدرسة',
      transport: 'سيارة حافلة قطار طائرة دراجة سفينة شاحنة قارب جرار صاروخ تاكسي مروحية مترو إسعاف',
    },
    es: {
      animals: 'perro gato caballo vaca león tigre oso cebra mono conejo elefante búho delfín serpiente',
      food: 'pan queso manzana plátano uvas sandía pizza pastel sopa arroz huevo miel leche galleta',
      nature: 'sol luna estrella nube lluvia nieve montaña flor río bosque lago arcoíris viento roca',
      school: 'libro lápiz maestro clase pupitre regla goma lección papel tiza mapa mochila pintura cuaderno',
      transport: 'coche autobús tren avión bicicleta barco camión lancha tractor cohete taxi patinete metro moto',
    },
    fr: {
      animals: 'chien chat cheval vache lion tigre ours zèbre singe lapin éléphant hibou dauphin serpent',
      food: 'pain fromage pomme banane raisin melon pizza gâteau soupe riz œuf miel lait biscuit',
      nature: 'soleil lune étoile nuage pluie neige montagne fleur rivière forêt lac arbre vent rocher',
      school: 'livre crayon prof classe bureau règle gomme leçon papier craie carte colle cahier cartable',
      transport: 'voiture bus train avion vélo bateau camion fusée tracteur taxi métro moto navire trottinette',
    },
    pt: {
      animals: 'cachorro gato cavalo vaca leão tigre urso zebra macaco coelho elefante coruja golfinho cobra',
      food: 'pão queijo maçã banana uva melancia pizza bolo sopa arroz ovo mel leite biscoito',
      nature: 'sol lua estrela nuvem chuva neve montanha flor rio floresta lago arco-íris vento pedra',
      school: 'livro lápis professor escola carteira régua borracha lição papel giz mapa cola caderno mochila',
      transport: 'carro ônibus trem avião bicicleta navio caminhão barco trator foguete táxi patinete metrô moto',
    },
    ru: {
      animals: 'собака кот лошадь корова лев тигр медведь зебра обезьяна кролик слон сова дельфин змея',
      food: 'хлеб сыр яблоко банан виноград арбуз пицца торт суп рис яйцо мёд молоко печенье',
      nature: 'солнце луна звезда облако дождь снег гора цветок река лес озеро радуга ветер камень',
      school: 'книга карандаш учитель класс парта линейка ластик урок бумага мел карта клей тетрадь рюкзак',
      transport: 'машина автобус поезд самолёт велосипед корабль грузовик лодка трактор ракета такси самокат метро вертолёт',
    },
    de: {
      animals: 'Hund Katze Pferd Kuh Löwe Tiger Bär Zebra Affe Hase Elefant Eule Delfin Schlange',
      food: 'Brot Käse Apfel Banane Traube Melone Pizza Kuchen Suppe Reis Honig Milch Keks Nudeln',
      nature: 'Sonne Mond Stern Wolke Regen Schnee Berg Blume Fluss Wald See Regenbogen Wind Felsen',
      school: 'Buch Stift Lehrer Klasse Tafel Lineal Radierer Stunde Papier Kreide Karte Kleber Heft Rucksack',
      transport: 'Auto Bus Zug Flugzeug Fahrrad Schiff Lastwagen Boot Traktor Rakete Taxi Roller U-Bahn Motorrad',
    },
  };
  const ALPHA = {
    he: 'אבגדהוזחטיכלמנסעפצקרשת',
    ar: 'ابتثجحخدذرسشصضطظعغفقكلمنهويةأ',
    ru: 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЬЭЮЯ',
    latin: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  };
  const RTL = { he: 1, ar: 1 };
  const SIZES = [8, 10, 12], COUNTS = [6, 8, 10];
  const HL = ['#ff8fab', '#ffd166', '#7bdff2', '#b9f18c', '#cdb4ff', '#ffb38a', '#8affc1', '#f7aef8', '#a0c4ff', '#ffe066'];
  const PORT = () => { try { return window.innerHeight > window.innerWidth * 1.15; } catch (e) { return false; } };

  // אותיות לטבלה: גדולות, בלי סימני הטעמה (חוץ מ-Ñ בספרדית ו-ÄÖÜ בגרמנית)
  function norm(w, L) {
    if (L === 'he' || L === 'ar') return w.replace(/[\u0591-\u05C7\u064B-\u065F\u0640'"׳״\s-]/g, '');
    let s = w.toUpperCase().replace(/[\s-]/g, '');
    if (L === 'ru') return s.replace(/Ё/g, 'Е');
    if (L === 'de') return s.replace(/ß/g, 'SS');
    s = s.replace(/Œ/g, 'OE');
    if (L === 'es') s = s.replace(/Ñ/g, '\u0001');
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return s.replace(/\u0001/g, 'Ñ');
  }
  const alphaOf = L => ALPHA[L] || ALPHA.latin;

  // ----- בניית תפזורת -----
  function build(L, theme, diff, R) {
    const N = SIZES[diff], want = COUNTS[diff];
    const themes = theme === 'mixed' ? THEMES : [theme];
    let pool = [];
    for (const th of themes) for (const w of WORDS[L][th].split(' ')) pool.push({ shown: w, s: norm(w, L) });
    pool = pool.filter(p => p.s.length >= 3 && p.s.length <= N);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    // כיוונים: [dx, dy]. "קדימה" בעברית ובערבית = מימין לשמאל
    const fw = RTL[L] ? -1 : 1;
    let dirs = [[fw, 0], [0, 1]];
    if (diff >= 1) dirs.push([fw, 1]);
    if (diff >= 2) dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    for (let attempt = 0; attempt < 30; attempt++) {
      const grid = new Array(N * N).fill(null), placed = [];
      const list = pool.slice(0, want + 4).sort((a, b) => b.s.length - a.s.length);
      for (const w of list) {
        if (placed.length >= want) break;
        const ch = [...w.s];
        let ok = false;
        for (let t = 0; t < 250 && !ok; t++) {
          const [dx, dy] = dirs[Math.floor(R() * dirs.length)];
          const x0 = Math.floor(R() * N), y0 = Math.floor(R() * N);
          const x1 = x0 + dx * (ch.length - 1), y1 = y0 + dy * (ch.length - 1);
          if (x1 < 0 || y1 < 0 || x1 >= N || y1 >= N) continue;
          let fit = true, overlap = 0;
          for (let i = 0; i < ch.length; i++) { const c = grid[(y0 + dy * i) * N + x0 + dx * i]; if (c && c !== ch[i]) { fit = false; break; } if (c) overlap++; }
          if (!fit || overlap === ch.length) continue;
          for (let i = 0; i < ch.length; i++) grid[(y0 + dy * i) * N + x0 + dx * i] = ch[i];
          placed.push({ shown: w.shown, s: w.s, x0, y0, dx, dy, len: ch.length, found: false, col: '' });
          ok = true;
        }
      }
      if (placed.length < Math.min(want, pool.length)) { pool.push(pool.shift()); continue; }
      // מילוי: חצי מאותיות המילים עצמן (כדי שיהיה מאתגר), חצי מכל האלף-בית
      const fromWords = placed.map(p => p.s).join(''), alpha = alphaOf(L);
      for (let i = 0; i < N * N; i++) if (!grid[i]) grid[i] = R() < 0.45 ? [...fromWords][Math.floor(R() * [...fromWords].length)] : alpha[Math.floor(R() * alpha.length)];
      // בעברית אות סופית באמצע מילה נראית מוזר: מחליפים אותה באות רגילה במילוי
      if (L === 'he') { const fin = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' }; const used = new Set(); placed.forEach(p => { for (let i = 0; i < p.len; i++) used.add((p.y0 + p.dy * i) * N + p.x0 + p.dx * i); }); for (let i = 0; i < N * N; i++) if (!used.has(i) && fin[grid[i]]) grid[i] = fin[grid[i]]; }
      placed.sort((a, b) => a.s.length - b.s.length || (a.shown < b.shown ? -1 : 1));
      return { N, grid, words: placed, L };
    }
    return null;
  }

  // ----- מצב -----
  function makeState(g, demo) {
    const L = g.lang || 'he', theme = demo ? 'animals' : g.mode || 'animals', diff = demo ? 1 : g.diff || 0;
    const R = demo ? g.seeded(77) : Math.random;
    const P = build(L, theme, diff, R);
    const S = { P, L, theme, time: 0, hints: 0, penalty: 0, sel: null, kbd: false, cur: 0, anchor: -1, t: 0, won: false, winT: 0, nCol: 0, pop: new Float32Array(P.N * P.N), hintCell: -1, hintT: 0, botT: 0, press: null, pressT: 0, hoverBtn: null, flashBad: 0, intro: demo ? 99 : 0, demo };
    if (demo) P.words.slice(0, 4).forEach((w, i) => { w.found = true; w.col = HL[i]; S.nCol = 4; });
    layout(g, S);
    return S;
  }
  function layout(g, S) {
    const W = g.W, H = g.H, N = S.P.N, rtl = RTL[S.L];
    if (W >= H) {
      const listW = 250, c = Math.floor(Math.min((W - listW - 60) / N, (H - 50) / N, 64));
      S.c = c;
      const gw = c * N;
      S.gx = rtl ? W - 25 - gw : 25; S.gy = Math.round((H - gw) / 2);
      S.lx = rtl ? 20 : S.gx + gw + 20; S.lw = W - gw - 65; S.ly = S.gy; S.cols = 1;
      S.btns = [{ id: 'hint', x: S.lx + S.lw / 2 - 98, y: H - 108, w: 88, h: 80, key: 'H' }, { id: 'restart', x: S.lx + S.lw / 2 + 10, y: H - 108, w: 88, h: 80, key: 'R' }];
    } else {
      const c = Math.floor(Math.min((W - 30) / N, 52));
      S.c = c;
      const gw = c * N;
      S.gx = Math.round((W - gw) / 2); S.gy = 18;
      S.lx = 20; S.lw = W - 40; S.ly = S.gy + gw + 18; S.cols = 2;
      S.btns = [{ id: 'hint', x: W / 2 - 98, y: H - 98, w: 88, h: 80, key: 'H' }, { id: 'restart', x: W / 2 + 10, y: H - 98, w: 88, h: 80, key: 'R' }];
    }
  }
  const mmss = s => { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function hud(g) {
    if (g.demo) return;
    const S = g.s, f = S.P.words.filter(w => w.found).length;
    g.hud([[g.t('found'), f + '/' + S.P.words.length], [g.t('time'), mmss(S.time + S.penalty)], g.getBest() != null ? [g.t('best'), mmss(g.getBest())] : null]);
  }
  const cellAt = (S, x, y) => {
    const gx = Math.floor((x - S.gx) / S.c), gy = Math.floor((y - S.gy) / S.c), N = S.P.N;
    return gx >= 0 && gy >= 0 && gx < N && gy < N ? gy * N + gx : -1;
  };
  // הקו בין שתי משבצות (רק ישר או אלכסון). מחזיר רשימת משבצות או null
  function lineCells(S, a, b) {
    const N = S.P.N, ax = a % N, ay = (a / N) | 0, bx = b % N, by = (b / N) | 0;
    const dx = Math.sign(bx - ax), dy = Math.sign(by - ay), n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    if (!(ax === bx || ay === by || Math.abs(bx - ax) === Math.abs(by - ay))) return null;
    const out = [];
    for (let i = 0; i <= n; i++) out.push((ay + dy * i) * N + ax + dx * i);
    return out;
  }
  // גרירה חופשית: מצמידים לכיוון הקרוב מבין 8 הכיוונים
  function snapEnd(S, a, x, y) {
    const N = S.P.N, ax = a % N, ay = (a / N) | 0;
    const px = (x - S.gx) / S.c - 0.5, py = (y - S.gy) / S.c - 0.5;
    const vx = px - ax, vy = py - ay, len = Math.hypot(vx, vy);
    if (len < 0.5) return a;
    const ang = Math.round(Math.atan2(vy, vx) / (Math.PI / 4)) * (Math.PI / 4);
    const dx = Math.round(Math.cos(ang)), dy = Math.round(Math.sin(ang));
    let n = Math.round(Math.abs(dx) && Math.abs(dy) ? Math.max(Math.abs(vx), Math.abs(vy)) : len);
    while (n > 0) { const ex = ax + dx * n, ey = ay + dy * n; if (ex >= 0 && ey >= 0 && ex < N && ey < N) break; n--; }
    return (ay + dy * n) * N + ax + dx * n;
  }

  // ----- הפעולה היחידה שמוצאת מילה: בחירה של קו מאות לאות (עכבר, מגע, מקלדת ובוט) -----
  function choose(g, a, b) {
    const S = g.s, P = S.P;
    if (S.won) return false;
    const cells = lineCells(S, a, b);
    if (!cells || cells.length < 2) return false;
    const N = P.N;
    for (const w of P.words) {
      if (w.found) continue;
      const s = w.y0 * N + w.x0, e = (w.y0 + w.dy * (w.len - 1)) * N + w.x0 + w.dx * (w.len - 1);
      if ((a === s && b === e) || (a === e && b === s)) {
        w.found = true; w.col = HL[S.nCol++ % HL.length];
        cells.forEach((k, i) => { S.pop[k] = 1 + i * 0.12; });
        const mx = S.gx + ((a % N + b % N) / 2 + 0.5) * S.c, my = S.gy + (((a / N | 0) + (b / N | 0)) / 2 + 0.5) * S.c;
        g.burst(mx, my, { n: 22, color: [w.col, '#ffffff', '#fff3a0'], speed: 3.4, life: 34, gravity: 0.03 });
        g.sfx('score', { p: 1 + (S.nCol % 5) * 0.08 });
        g.float(mx, my - S.c * 0.6, w.shown, { color: '#ffffff', size: 26 });
        S.hintCell = -1;
        hud(g);
        if (P.words.every(x => x.found)) win(g);
        return true;
      }
    }
    // לא מילה מהרשימה
    S.flashBad = 1; S.badCells = cells;
    g.sfx('error');
    return false;
  }
  function win(g) {
    const S = g.s;
    S.won = true; S.winT = 0;
    const total = Math.round(S.time + S.penalty);
    g.score = total;
    if (!g.demo) g.end({ result: 'win', score: total, title: g.t('allFound'), text: g.t('result', { t: mmss(total), h: S.hints }), delay: 1400 });
  }
  function hint(g) {
    const S = g.s;
    if (S.won) return;
    const left = S.P.words.filter(w => !w.found);
    if (!left.length) return;
    const w = left[Math.floor(Math.random() * left.length)];
    S.hintCell = w.y0 * S.P.N + w.x0; S.hintT = 0; S.hintWord = w;
    S.hints++; S.penalty += 15;
    g.sfx('power');
    g.float(S.btns[0].x + S.btns[0].w / 2, S.btns[0].y - 10, '+0:15', { color: '#ffd166', size: 22 });
    hud(g);
  }
  function press(g, id) {
    const S = g.s;
    S.press = id; S.pressT = 8;
    if (id === 'restart') { g.sfx('click'); g.start(); }
    else if (id === 'hint') hint(g);
  }
  const btnAt = (S, x, y) => S.btns.find(b => x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6) || null;

  // ----- בוט לבדיקות: גורר מהאות הראשונה לאחרונה של מילה שעוד לא נמצאה -----
  function botStep(g) {
    const S = g.s;
    if (S.won || ++S.botT < 25) return;
    S.botT = 0;
    const w = S.P.words.find(x => !x.found), N = S.P.N;
    if (!w) return;
    const a = w.y0 * N + w.x0, b = (w.y0 + w.dy * (w.len - 1)) * N + w.x0 + w.dx * (w.len - 1);
    if (Math.random() < 0.15) { choose(g, a, a + 1 < N * N ? a : a); return; }
    choose(g, Math.random() < 0.5 ? a : b, Math.random() < 0.5 ? b : a);
  }

  // ----- ציור -----
  function drawDesk(g, ctx, W, H) {
    const gr = ctx.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, '#2f6f8f'); gr.addColorStop(1, '#1d4660');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 2;
    for (let x = -H; x < W; x += 34) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke(); }
  }
  function capsule(g, ctx, S, a, b, col, alpha, wide) {
    const N = S.P.N, c = S.c;
    const x1 = S.gx + (a % N + 0.5) * c, y1 = S.gy + (((a / N) | 0) + 0.5) * c, x2 = S.gx + (b % N + 0.5) * c, y2 = S.gy + (((b / N) | 0) + 0.5) * c;
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = c * (wide || 0.74);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 + (x1 === x2 && y1 === y2 ? 0.01 : 0), y2); ctx.stroke(); ctx.restore();
  }
  function drawGrid(g, ctx, S) {
    const P = S.P, N = P.N, c = S.c, gw = N * c;
    // דף נייר
    g.rr(ctx, S.gx - 12, S.gy - 12 + 7, gw + 24, gw + 24, 18); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill();
    g.rr(ctx, S.gx - 12, S.gy - 12, gw + 24, gw + 24, 18);
    const pg = ctx.createLinearGradient(0, S.gy, 0, S.gy + gw);
    pg.addColorStop(0, '#fffdf6'); pg.addColorStop(1, '#f6ecd6');
    ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = 'rgba(80,120,200,.12)'; ctx.lineWidth = 1;
    for (let i = 1; i < N; i++) { ctx.beginPath(); ctx.moveTo(S.gx, S.gy + i * c); ctx.lineTo(S.gx + gw, S.gy + i * c); ctx.stroke(); }
    // מילים שנמצאו
    for (const w of P.words) if (w.found) capsule(g, ctx, S, w.y0 * N + w.x0, (w.y0 + w.dy * (w.len - 1)) * N + w.x0 + w.dx * (w.len - 1), w.col, 0.75);
    // הבחירה הנוכחית
    if (S.sel && S.sel.b >= 0) capsule(g, ctx, S, S.sel.a, S.sel.b, '#7aa8ff', 0.55);
    if (S.kbd && S.anchor >= 0) capsule(g, ctx, S, S.anchor, lineCells(S, S.anchor, S.cur) ? S.cur : S.anchor, '#7aa8ff', 0.55);
    if (S.flashBad > 0 && S.badCells) capsule(g, ctx, S, S.badCells[0], S.badCells[S.badCells.length - 1], '#ff5a5a', S.flashBad * 0.5);
    if (S.hintCell >= 0) { const a = 0.4 + Math.sin(S.hintT * 0.2) * 0.3; capsule(g, ctx, S, S.hintCell, S.hintCell, '#ffd166', a, 0.9); }
    // אותיות
    const fs = Math.round(c * (S.L === 'ar' ? 0.56 : 0.52));
    for (let i = 0; i < N * N; i++) {
      const x = S.gx + (i % N + 0.5) * c, y = S.gy + (((i / N) | 0) + 0.5) * c;
      let sc = 1;
      if (S.intro < 99) { const u = Math.max(0, Math.min(1, (S.intro - ((i % N) + ((i / N) | 0)) * 1.2) / 12)); sc = u <= 0 ? 0 : g.ease.back(u); }
      if (S.pop[i] > 0) sc *= 1 + Math.sin(Math.min(1, S.pop[i]) * Math.PI) * 0.35;
      if (sc < 0.05) continue;
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
      g.text(ctx, P.grid[i], 0, 1, { size: fs, weight: 800, color: '#2b2d42' });
      ctx.restore();
    }
    if (S.kbd && !S.won) {
      const x = S.gx + (S.cur % N) * c, y = S.gy + ((S.cur / N) | 0) * c;
      ctx.save(); ctx.strokeStyle = '#ff7a00'; ctx.lineWidth = 3; ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 8; g.rr(ctx, x + 2, y + 2, c - 4, c - 4, 8); ctx.stroke(); ctx.restore();
    }
  }
  function drawList(g, ctx, S) {
    const P = S.P, rtl = RTL[S.L];
    const head = g.t('th_' + S.theme);
    const lx = S.lx, lw = S.lw;
    g.rr(ctx, lx, S.ly - 6, lw, 50, 14); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fill();
    g.text(ctx, head, lx + lw / 2, S.ly + 19, { size: 24, weight: 900, color: '#ffe8a3', maxW: lw - 20 });
    const cols = S.cols, colW = lw / cols, rowH = Math.min(38, (S.btns[0].y - S.ly - 70) / Math.ceil(P.words.length / cols));
    P.words.forEach((w, i) => {
      const col = cols === 1 ? 0 : i % cols, row = cols === 1 ? i : Math.floor(i / cols);
      const cxp = rtl ? lx + lw - col * colW : lx + col * colW;
      const y = S.ly + 70 + row * rowH;
      const tx = rtl ? cxp - 44 : cxp + 44;
      // נקודה צבעונית
      ctx.fillStyle = w.found ? w.col : 'rgba(255,255,255,.25)';
      g.circle(ctx, rtl ? cxp - 24 : cxp + 24, y, 8); ctx.fill();
      g.text(ctx, w.shown, tx, y + 1, { size: 22, weight: w.found ? 600 : 800, color: w.found ? 'rgba(255,255,255,.45)' : '#ffffff', align: rtl ? 'right' : 'left', maxW: colW - 60 });
      if (w.found) {
        ctx.save(); ctx.font = '600 22px Heebo, Arial, sans-serif';
        const tw = Math.min(colW - 60, ctx.measureText(w.shown).width);
        ctx.strokeStyle = w.col; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tx, y + 1); ctx.lineTo(rtl ? tx - tw : tx + tw, y + 1); ctx.stroke(); ctx.restore();
      }
    });
  }
  function drawIcon(g, ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'restart') {
      ctx.lineWidth = s * 0.13;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.34, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.34, ay = Math.sin(a) * s * 0.34;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.19, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.19); ctx.lineTo(ax - s * 0.03, ay + s * 0.12); ctx.closePath(); ctx.fill();
    } else if (id === 'hint') {
      // זכוכית מגדלת
      ctx.lineWidth = s * 0.12;
      ctx.beginPath(); ctx.arc(-s * 0.06, -s * 0.06, s * 0.24, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = s * 0.16; ctx.beginPath(); ctx.moveTo(s * 0.12, s * 0.12); ctx.lineTo(s * 0.32, s * 0.32); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; g.circle(ctx, -s * 0.14, -s * 0.14, s * 0.07); ctx.fill();
    }
    ctx.restore();
  }
  function drawButton(g, ctx, S, b) {
    const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 4 : 0;
    g.rr(ctx, b.x, b.y + 6, b.w, b.h, 20); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
    g.rr(ctx, b.x, b.y + dy, b.w, b.h, 20);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#fffdf2' : '#fff6dc'); gr.addColorStop(1, hot ? '#ffe39a' : '#f6d27e');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#9a6a20'; ctx.lineWidth = 3; ctx.stroke();
    drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 6), b.h * 0.62, '#6b4510');
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 11 + dy, { size: 14, weight: 800, color: '#9a6a20' });
  }

  const T = {
    he: { title: 'ציד מילים', help: ['כל המילים ברשימה מוסתרות בטבלה — בשורות, בעמודות ובגודל הגדול גם באלכסון ובהפוך', 'גרור מהאות הראשונה של מילה עד האות האחרונה', 'בחר נושא וגודל. מצא את כל המילים כמה שיותר מהר!', 'רמז (H) מראה איפה מתחילה מילה, אבל מוסיף 15 שניות', 'מקלדת: חצים להזיז, רווח בתחילת המילה ורווח בסופה'], helpTouch: ['כל המילים ברשימה מוסתרות בטבלה — בשורות, בעמודות ובגודל הגדול גם באלכסון ובהפוך', 'גרור באצבע מהאות הראשונה של מילה עד האות האחרונה', 'בחר נושא וגודל. מצא את כל המילים כמה שיותר מהר!', 'הזכוכית המגדלת מראה איפה מתחילה מילה, אבל מוסיפה 15 שניות'], easy: 'קטן 8×8', medium: 'בינוני 10×10', hard: 'גדול 12×12', difficulty: 'גודל', mode: 'נושא', th_animals: 'חיות', th_food: 'אוכל', th_nature: 'טבע', th_school: 'בית ספר', th_transport: 'תחבורה', th_mixed: 'הכול ביחד', found: 'נמצאו', allFound: 'מצאת את כל המילים!', result: 'זמן: {t} · רמזים: {h}' },
    en: { title: 'Word Hunt', help: ['Every word on the list is hidden in the grid — across, down, and on the big size also diagonal and backwards', 'Drag from the first letter of a word to its last letter', 'Pick a topic and a size. Find all the words as fast as you can!', 'A hint (H) shows where a word starts, but adds 15 seconds', 'Keys: arrows to move, Space on the first letter and Space on the last'], helpTouch: ['Every word on the list is hidden in the grid — across, down, and on the big size also diagonal and backwards', 'Drag your finger from the first letter of a word to its last letter', 'Pick a topic and a size. Find all the words as fast as you can!', 'The magnifier shows where a word starts, but adds 15 seconds'], easy: 'Small 8×8', medium: 'Medium 10×10', hard: 'Big 12×12', difficulty: 'Size', mode: 'Topic', th_animals: 'Animals', th_food: 'Food', th_nature: 'Nature', th_school: 'School', th_transport: 'Transport', th_mixed: 'Everything', found: 'Found', allFound: 'You found every word!', result: 'Time: {t} · Hints: {h}' },
    ar: { title: 'صيد الكلمات', help: ['كل كلمات القائمة مخبأة في الجدول — أفقياً وعمودياً، وفي الحجم الكبير قطرياً ومعكوسة أيضاً', 'اسحب من الحرف الأول للكلمة حتى حرفها الأخير', 'اختر موضوعاً وحجماً. جد كل الكلمات بأسرع ما يمكن!', 'التلميح (H) يُظهر أين تبدأ كلمة، لكنه يضيف 15 ثانية', 'المفاتيح: الأسهم للتحرك، المسافة على الحرف الأول والمسافة على الأخير'], helpTouch: ['كل كلمات القائمة مخبأة في الجدول — أفقياً وعمودياً، وفي الحجم الكبير قطرياً ومعكوسة أيضاً', 'اسحب بإصبعك من الحرف الأول للكلمة حتى حرفها الأخير', 'اختر موضوعاً وحجماً. جد كل الكلمات بأسرع ما يمكن!', 'العدسة المكبرة تُظهر أين تبدأ كلمة، لكنها تضيف 15 ثانية'], easy: 'صغير 8×8', medium: 'متوسط 10×10', hard: 'كبير 12×12', difficulty: 'الحجم', mode: 'الموضوع', th_animals: 'حيوانات', th_food: 'طعام', th_nature: 'طبيعة', th_school: 'المدرسة', th_transport: 'مواصلات', th_mixed: 'كل شيء', found: 'وُجدت', allFound: 'وجدت كل الكلمات!', result: 'الوقت: {t} · التلميحات: {h}' },
    es: { title: 'Sopa de Letras', help: ['Todas las palabras de la lista están escondidas en la cuadrícula: en filas, columnas y, en la grande, en diagonal y al revés', 'Arrastra desde la primera letra de una palabra hasta la última', 'Elige un tema y un tamaño. ¡Encuentra todas las palabras lo más rápido posible!', 'Una pista (H) muestra dónde empieza una palabra, pero suma 15 segundos', 'Teclas: flechas para moverte, Espacio en la primera letra y Espacio en la última'], helpTouch: ['Todas las palabras de la lista están escondidas en la cuadrícula: en filas, columnas y, en la grande, en diagonal y al revés', 'Arrastra el dedo desde la primera letra de una palabra hasta la última', 'Elige un tema y un tamaño. ¡Encuentra todas las palabras lo más rápido posible!', 'La lupa muestra dónde empieza una palabra, pero suma 15 segundos'], easy: 'Pequeña 8×8', medium: 'Mediana 10×10', hard: 'Grande 12×12', difficulty: 'Tamaño', mode: 'Tema', th_animals: 'Animales', th_food: 'Comida', th_nature: 'Naturaleza', th_school: 'Escuela', th_transport: 'Transporte', th_mixed: 'De todo', found: 'Halladas', allFound: '¡Encontraste todas las palabras!', result: 'Tiempo: {t} · Pistas: {h}' },
    fr: { title: 'La Chasse aux Mots', help: ['Tous les mots de la liste sont cachés dans la grille : en ligne, en colonne et, en grand format, en diagonale et à l’envers', "Glisse de la première lettre d'un mot jusqu'à sa dernière lettre", 'Choisis un thème et une taille. Trouve tous les mots le plus vite possible !', 'Un indice (H) montre où commence un mot, mais ajoute 15 secondes', 'Touches : flèches pour bouger, Espace sur la première lettre puis sur la dernière'], helpTouch: ['Tous les mots de la liste sont cachés dans la grille : en ligne, en colonne et, en grand format, en diagonale et à l’envers', "Glisse le doigt de la première lettre d'un mot jusqu'à la dernière", 'Choisis un thème et une taille. Trouve tous les mots le plus vite possible !', 'La loupe montre où commence un mot, mais ajoute 15 secondes'], easy: 'Petite 8×8', medium: 'Moyenne 10×10', hard: 'Grande 12×12', difficulty: 'Taille', mode: 'Thème', th_animals: 'Animaux', th_food: 'Nourriture', th_nature: 'Nature', th_school: 'École', th_transport: 'Transports', th_mixed: 'Tout mélangé', found: 'Trouvés', allFound: 'Tu as trouvé tous les mots !', result: 'Temps : {t} · Indices : {h}' },
    pt: { title: 'Caça-Palavras', help: ['Todas as palavras da lista estão escondidas na grade: em linhas, colunas e, na grande, também na diagonal e ao contrário', 'Arraste da primeira letra de uma palavra até a última', 'Escolha um tema e um tamanho. Ache todas as palavras o mais rápido possível!', 'Uma dica (H) mostra onde uma palavra começa, mas soma 15 segundos', 'Teclas: setas para mover, Espaço na primeira letra e Espaço na última'], helpTouch: ['Todas as palavras da lista estão escondidas na grade: em linhas, colunas e, na grande, também na diagonal e ao contrário', 'Arraste o dedo da primeira letra de uma palavra até a última', 'Escolha um tema e um tamanho. Ache todas as palavras o mais rápido possível!', 'A lupa mostra onde uma palavra começa, mas soma 15 segundos'], easy: 'Pequena 8×8', medium: 'Média 10×10', hard: 'Grande 12×12', difficulty: 'Tamanho', mode: 'Tema', th_animals: 'Animais', th_food: 'Comida', th_nature: 'Natureza', th_school: 'Escola', th_transport: 'Transporte', th_mixed: 'De tudo', found: 'Achadas', allFound: 'Você achou todas as palavras!', result: 'Tempo: {t} · Dicas: {h}' },
    ru: { title: 'Охота за словами', help: ['Все слова из списка спрятаны в таблице — по строкам, столбцам, а в большой ещё по диагонали и задом наперёд', 'Проведи от первой буквы слова до последней', 'Выбери тему и размер. Найди все слова как можно быстрее!', 'Подсказка (H) показывает, где начинается слово, но добавляет 15 секунд', 'Клавиши: стрелки — двигаться, пробел на первой букве и пробел на последней'], helpTouch: ['Все слова из списка спрятаны в таблице — по строкам, столбцам, а в большой ещё по диагонали и задом наперёд', 'Проведи пальцем от первой буквы слова до последней', 'Выбери тему и размер. Найди все слова как можно быстрее!', 'Лупа показывает, где начинается слово, но добавляет 15 секунд'], easy: 'Малая 8×8', medium: 'Средняя 10×10', hard: 'Большая 12×12', difficulty: 'Размер', mode: 'Тема', th_animals: 'Животные', th_food: 'Еда', th_nature: 'Природа', th_school: 'Школа', th_transport: 'Транспорт', th_mixed: 'Всё вместе', found: 'Найдено', allFound: 'Ты нашёл все слова!', result: 'Время: {t} · Подсказки: {h}' },
    de: { title: 'Wörterjagd', help: ['Alle Wörter der Liste sind im Gitter versteckt – waagerecht, senkrecht und beim großen auch schräg und rückwärts', 'Zieh vom ersten Buchstaben eines Wortes bis zum letzten', 'Wähle ein Thema und eine Größe. Finde alle Wörter so schnell du kannst!', 'Ein Tipp (H) zeigt, wo ein Wort beginnt, kostet aber 15 Sekunden', 'Tasten: Pfeile zum Bewegen, Leertaste am ersten und am letzten Buchstaben'], helpTouch: ['Alle Wörter der Liste sind im Gitter versteckt – waagerecht, senkrecht und beim großen auch schräg und rückwärts', 'Zieh mit dem Finger vom ersten Buchstaben eines Wortes bis zum letzten', 'Wähle ein Thema und eine Größe. Finde alle Wörter so schnell du kannst!', 'Die Lupe zeigt, wo ein Wort beginnt, kostet aber 15 Sekunden'], easy: 'Klein 8×8', medium: 'Mittel 10×10', hard: 'Groß 12×12', difficulty: 'Größe', mode: 'Thema', th_animals: 'Tiere', th_food: 'Essen', th_nature: 'Natur', th_school: 'Schule', th_transport: 'Verkehr', th_mixed: 'Alles gemischt', found: 'Gefunden', allFound: 'Du hast alle Wörter gefunden!', result: 'Zeit: {t} · Tipps: {h}' },
  };
  const DIRK = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowRight: [1, 0], KeyD: [1, 0], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0] };

  GK.register('word-hunt', {
    get w() { return PORT() ? 600 : 880; },
    get h() { return PORT() ? 880 : 620; },
    bg: '#1d4660', accent: '#ffd166',
    modes: THEMES.concat(['mixed']).map(id => ({ id, label: 'th_' + id })),
    diffs: true,
    lowerIsBetter: true,
    fmt: v => mmss(v),
    text: T,

    init(g) {
      g.s = makeState(g, g.demo);
      g.score = 0;
      hud(g);
    },
    onLang(g) {
      // שפה חדשה = רשימת מילים חדשה באותה שפה
      if (!g.s) return;
      if (g.demo || g.state === 'play') { const was = g.s; g.s = makeState(g, g.demo); if (!g.demo) { g.s.time = was.time; g.s.penalty = was.penalty; g.s.hints = was.hints; hud(g); } }
    },
    step(g) {
      const S = g.s;
      S.t++; S.hintT++;
      if (S.intro < 99) S.intro++;
      if (S.pressT > 0) S.pressT--;
      if (S.flashBad > 0) S.flashBad = Math.max(0, S.flashBad - 0.04);
      for (let i = 0; i < S.pop.length; i++) if (S.pop[i] > 0) S.pop[i] = Math.max(0, S.pop[i] - 0.05);
      if (!S.won) { S.time += 1 / 60; if (S.t % 30 === 0) hud(g); }
      if (S.hintCell >= 0 && S.hintT > 240) S.hintCell = -1;
      if (S.won) {
        S.winT++;
        if (S.winT % 9 === 0 && S.winT < 80) g.burst(S.gx + Math.random() * S.P.N * S.c, S.gy + Math.random() * S.P.N * S.c, { n: 18, color: HL, speed: 3.5, life: 40, gravity: 0.05 });
      }
    },
    idle(g) { const S = g.s; if (S) { S.t++; if (S.intro < 99) S.intro++; } },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code, N = S.P.N;
      const d = DIRK[c];
      if (d) {
        if (!S.kbd) { S.kbd = true; return; }
        const x = S.cur % N + d[0], y = ((S.cur / N) | 0) + d[1];
        if (x >= 0 && y >= 0 && x < N && y < N) { S.cur = y * N + x; g.sfx('tick'); }
        return;
      }
      if (e.repeat) return;
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') {
        if (!S.kbd) { S.kbd = true; return; }
        if (S.anchor < 0) { S.anchor = S.cur; g.sfx('click'); }
        else { if (S.anchor !== S.cur) choose(g, S.anchor, S.cur); S.anchor = -1; }
      } else if (c === 'Escape' && S.anchor >= 0) S.anchor = -1;
      else if (c === 'KeyH') press(g, 'hint');
      else if (c === 'KeyR') press(g, 'restart');
    },
    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        if (p.kind === 'mouse') S.kbd = false;
        const b = btnAt(S, p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        if (S.sel && p.down) {
          const e = snapEnd(S, S.sel.a, p.x, p.y);
          if (e !== S.sel.b) { S.sel.b = e; g.sfx('tick', { p: 1 + (lineCells(S, S.sel.a, e) || []).length * 0.05 }); }
        }
        return;
      }
      if (type === 'down') {
        const b = btnAt(S, p.x, p.y);
        if (b) { press(g, b.id); return; }
        const k = cellAt(S, p.x, p.y);
        if (k >= 0 && !S.won) { S.sel = { a: k, b: k }; S.anchor = -1; g.sfx('click'); }
        return;
      }
      if (type === 'up' && S.sel) {
        const s = S.sel;
        S.sel = null;
        if (s.b !== s.a) choose(g, s.a, s.b);
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawDesk(g, ctx, g.W, g.H);
      drawGrid(g, ctx, S);
      drawList(g, ctx, S);
      if (!g.demo) for (const b of S.btns) drawButton(g, ctx, S, b);
    },

    cover(ctx, w, h, k) {
      drawDesk(k, ctx, w, h);
      const fake = Object.assign(Object.create(k), { lang: 'he', W: w, H: h, demo: true, mode: 'animals', diff: 0 });
      const P = build('he', 'animals', 1, k.seeded(2026));
      const S = { P, L: 'he', theme: 'animals', pop: new Float32Array(100), intro: 99, t: 0, hintCell: -1, flashBad: 0, sel: null, kbd: false, anchor: -1 };
      S.c = 48; S.gx = w - 60 - 480; S.gy = 30;
      P.words.slice(0, 5).forEach((x, i) => { x.found = true; x.col = HL[i]; });
      drawGrid(fake, ctx, S);
      // רשימה קטנה וזכוכית מגדלת גדולה
      S.lx = 40; S.lw = 330; S.ly = 50; S.cols = 1; S.btns = [{ y: h - 20 }];
      drawList(fake, ctx, S);
      ctx.save(); ctx.translate(S.gx + 300, S.gy + 300); ctx.rotate(-0.3);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(10, 14, 92, 92, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 28; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(70, 70); ctx.lineTo(150, 150); ctx.stroke();
      ctx.fillStyle = 'rgba(200,235,255,.25)'; ctx.beginPath(); ctx.arc(0, 0, 84, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffcf33'; ctx.lineWidth = 14; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-30, -34, 26, 14, -0.7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    },
    dev: { build, norm, WORDS },
  });
})();
