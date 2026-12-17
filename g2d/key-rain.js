// ============================================================
//  גשם של אותיות — משחק 2D של URotation (המנוע: g2d/kit.js)
//  אותיות לועזיות (ואחר כך מילים קצרות באנגלית) יורדות כמו טיפות גשם על כפר קטן.
//  מקלידים אותן לפני שהן נוחתות על הגגות. כל טיפה שנוחתת מעלה את המים בכפר.
//  12 שלבים: משורת הבית ועד כל המקלדת, ואז מילים. רמת הקושי קובעת את המהירות.
//  במגע (או אחרי נגיעה במסך) מופיעה שורת מקשים עם האותיות שעל המסך.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const ROOF_Y = 468, GROUND_Y = 532, KB_Y = 556;
  const R = 25;                                   // רדיוס טיפה של אות אחת
  const ALL = 'abcdefghijklmnopqrstuvwxyz';
  const W2 = ['go', 'up', 'me', 'we', 'no', 'is', 'it', 'at', 'on', 'in', 'to', 'hi', 'my', 'so', 'be', 'do', 'us', 'an', 'am', 'ox'];
  const W3 = ['cat', 'dog', 'sun', 'run', 'hat', 'red', 'big', 'cup', 'fox', 'bee', 'map', 'pig', 'box', 'toy', 'sky', 'fun', 'joy', 'egg', 'ant', 'bus', 'owl', 'hop'];
  const W4 = ['rain', 'home', 'tree', 'frog', 'star', 'fish', 'ball', 'cake', 'jump', 'moon', 'ship', 'kite', 'snow', 'bird', 'game', 'play', 'blue', 'gold', 'wind', 'lamp'];
  const W5 = ['happy', 'cloud', 'apple', 'water', 'light', 'music', 'smile', 'green', 'robot', 'tiger', 'house', 'bread', 'river', 'pizza', 'dance', 'magic'];
  // [אותיות או מילים, כמה טיפות, מהירות נפילה (פיקסלים לשנייה), שניות בין טיפות, מקסימום טיפות יחד]
  const LV = [
    { set: 'fjdk', n: 16, v: 42, gap: 1.6, max: 3 },
    { set: 'asdfjkl', n: 20, v: 48, gap: 1.45, max: 3 },
    { set: 'asdfjklghei', n: 22, v: 52, gap: 1.35, max: 4 },
    { set: 'asdfjklgheirtuy', n: 24, v: 56, gap: 1.25, max: 4 },
    { set: 'asdfjklgheirtuywopq', n: 26, v: 60, gap: 1.15, max: 5 },
    { set: ALL, n: 28, v: 64, gap: 1.05, max: 5 },
    { set: ALL, n: 32, v: 76, gap: 0.85, max: 6 },
    { words: W2, n: 16, v: 42, gap: 1.9, max: 3 },
    { words: W3, n: 16, v: 40, gap: 2.1, max: 3 },
    { words: W4, n: 16, v: 38, gap: 2.4, max: 3 },
    { words: W5, n: 15, v: 36, gap: 2.7, max: 3 },
    { set: ALL, words: W3.concat(W4), mix: 0.4, n: 30, v: 52, gap: 1.35, max: 5 },
  ];
  const SPEED = [0.72, 1, 1.32], GAPK = [1.2, 1, 0.85], FLOOD = [7, 5, 4];
  const DROP_COL = [['#7fd4ff', '#2a86d6'], ['#9ef0d2', '#21a37e'], ['#c9b5ff', '#7552d6'], ['#ffc7e3', '#d4558f'], ['#ffe08a', '#d39a16']];
  const HOUSES = [
    { x: 40, w: 96, h: 70, roof: '#e2574c', wall: '#ffe2b8' },
    { x: 166, w: 80, h: 88, roof: '#4c8fe2', wall: '#fff4d6' },
    { x: 282, w: 110, h: 64, roof: '#f0a23b', wall: '#ffd9d0' },
    { x: 430, w: 84, h: 92, roof: '#6cc05a', wall: '#e8f1ff' },
    { x: 548, w: 104, h: 72, roof: '#b465d8', wall: '#fff0c4' },
    { x: 686, w: 82, h: 84, roof: '#e2574c', wall: '#dff7e5' },
  ];

  const TEXT = {
    he: { title: 'גשם של אותיות', help: ['אותיות באנגלית יורדות מהעננים כמו טיפות גשם', 'הקלד כל אות לפני שהיא נוחתת על הגגות של הכפר', 'כל טיפה שנוחתת מעלה את המים. אם המים מגיעים לחלונות — נגמר', 'משלב 8 יורדות מילים שלמות: הקלד אותן אות אחרי אות'], helpTouch: ['אותיות באנגלית יורדות מהעננים כמו טיפות גשם', 'לחץ על האות הנכונה בשורת המקשים למטה לפני שהטיפה נוחתת', 'כל טיפה שנוחתת מעלה את המים בכפר', 'משלב 8 יורדות מילים שלמות: אות אחרי אות'], flood: 'מים', lvl: 'שלב {n}', words: 'עכשיו מילים!', clear: 'השמיים התבהרו!', combo: 'רצף {n}!', lost: 'המים הציפו את הכפר', typed: 'הקלדת {n} אותיות' },
    en: { title: 'Letter Rain', help: ['English letters fall from the clouds like raindrops', 'Type each letter before it lands on the village roofs', 'Every drop that lands raises the water. If it reaches the windows — game over', 'From level 8 whole words fall: type them letter by letter'], helpTouch: ['English letters fall from the clouds like raindrops', 'Tap the right letter in the key row below before the drop lands', 'Every drop that lands raises the water in the village', 'From level 8 whole words fall: letter by letter'], flood: 'Water', lvl: 'Level {n}', words: 'Now words!', clear: 'The sky cleared up!', combo: 'Streak {n}!', lost: 'The water flooded the village', typed: 'You typed {n} letters' },
    ar: { title: 'مطر الحروف', help: ['حروف إنجليزية تتساقط من الغيوم مثل قطرات المطر', 'اكتب كل حرف قبل أن يهبط على أسطح القرية', 'كل قطرة تهبط ترفع الماء. إذا وصل الماء إلى النوافذ تنتهي اللعبة', 'من المرحلة 8 تتساقط كلمات كاملة: اكتبها حرفاً بعد حرف'], helpTouch: ['حروف إنجليزية تتساقط من الغيوم مثل قطرات المطر', 'اضغط الحرف الصحيح في صف المفاتيح بالأسفل قبل أن تهبط القطرة', 'كل قطرة تهبط ترفع الماء في القرية', 'من المرحلة 8 تتساقط كلمات كاملة: حرفاً بعد حرف'], flood: 'الماء', lvl: 'المرحلة {n}', words: 'والآن كلمات!', clear: 'صفت السماء!', combo: 'سلسلة {n}!', lost: 'الماء أغرق القرية', typed: 'كتبت {n} حرفاً' },
    es: { title: 'Lluvia de Letras', help: ['Letras en inglés caen de las nubes como gotas de lluvia', 'Escribe cada letra antes de que caiga sobre los tejados del pueblo', 'Cada gota que cae sube el agua. Si llega a las ventanas, se acaba', 'Desde el nivel 8 caen palabras enteras: escríbelas letra a letra'], helpTouch: ['Letras en inglés caen de las nubes como gotas de lluvia', 'Toca la letra correcta en la fila de teclas antes de que caiga la gota', 'Cada gota que cae sube el agua del pueblo', 'Desde el nivel 8 caen palabras: letra a letra'], flood: 'Agua', lvl: 'Nivel {n}', words: '¡Ahora palabras!', clear: '¡Se despejó el cielo!', combo: '¡Racha {n}!', lost: 'El agua inundó el pueblo', typed: 'Escribiste {n} letras' },
    fr: { title: 'Pluie de Lettres', help: ['Des lettres anglaises tombent des nuages comme des gouttes', 'Tape chaque lettre avant qu’elle touche les toits du village', 'Chaque goutte qui tombe fait monter l’eau. Aux fenêtres, c’est perdu', 'Dès le niveau 8, des mots entiers tombent : tape-les lettre par lettre'], helpTouch: ['Des lettres anglaises tombent des nuages comme des gouttes', 'Touche la bonne lettre dans la rangée de touches avant que la goutte tombe', 'Chaque goutte qui tombe fait monter l’eau', 'Dès le niveau 8, des mots entiers : lettre par lettre'], flood: 'Eau', lvl: 'Niveau {n}', words: 'Maintenant des mots !', clear: 'Le ciel s’est dégagé !', combo: 'Série {n} !', lost: 'L’eau a inondé le village', typed: 'Tu as tapé {n} lettres' },
    pt: { title: 'Chuva de Letras', help: ['Letras em inglês caem das nuvens como gotas de chuva', 'Digite cada letra antes que ela caia nos telhados da vila', 'Cada gota que cai sobe a água. Se chegar às janelas, acabou', 'A partir da fase 8 caem palavras inteiras: digite letra por letra'], helpTouch: ['Letras em inglês caem das nuvens como gotas de chuva', 'Toque a letra certa na fileira de teclas antes que a gota caia', 'Cada gota que cai sobe a água da vila', 'A partir da fase 8 caem palavras: letra por letra'], flood: 'Água', lvl: 'Fase {n}', words: 'Agora palavras!', clear: 'O céu abriu!', combo: 'Sequência {n}!', lost: 'A água inundou a vila', typed: 'Você digitou {n} letras' },
    ru: { title: 'Буквенный дождь', help: ['Английские буквы падают из облаков, как капли дождя', 'Напечатай каждую букву, пока она не упала на крыши деревни', 'Каждая упавшая капля поднимает воду. Дойдёт до окон — конец', 'С 8-го уровня падают целые слова: печатай их по буквам'], helpTouch: ['Английские буквы падают из облаков, как капли дождя', 'Нажми нужную букву в ряду клавиш внизу, пока капля не упала', 'Каждая упавшая капля поднимает воду', 'С 8-го уровня падают слова: по буквам'], flood: 'Вода', lvl: 'Уровень {n}', words: 'Теперь слова!', clear: 'Небо прояснилось!', combo: 'Серия {n}!', lost: 'Вода затопила деревню', typed: 'Ты напечатал {n} букв' },
    de: { title: 'Buchstabenregen', help: ['Englische Buchstaben fallen wie Regentropfen aus den Wolken', 'Tippe jeden Buchstaben, bevor er auf den Dächern landet', 'Jeder gelandete Tropfen lässt das Wasser steigen. Erreicht es die Fenster, ist Schluss', 'Ab Level 8 fallen ganze Wörter: tippe sie Buchstabe für Buchstabe'], helpTouch: ['Englische Buchstaben fallen wie Regentropfen aus den Wolken', 'Tippe den richtigen Buchstaben in der Tastenreihe unten, bevor er landet', 'Jeder gelandete Tropfen lässt das Wasser steigen', 'Ab Level 8 fallen Wörter: Buchstabe für Buchstabe'], flood: 'Wasser', lvl: 'Level {n}', words: 'Jetzt Wörter!', clear: 'Der Himmel klart auf!', combo: 'Serie {n}!', lost: 'Das Wasser hat das Dorf überflutet', typed: 'Du hast {n} Buchstaben getippt' },
  };

  // ================= מצב המשחק =================
  function lvDef(g) { return LV[Math.max(0, Math.min(LV.length - 1, g.level - 1))]; }
  function maxFlood(g) { return FLOOD[g.diff] || 5; }

  function pickText(g) {
    const L = lvDef(g), S = g.s;
    let s;
    const useWord = L.words && (!L.set || Math.random() < (L.mix || 1));
    for (let tries = 0; tries < 8; tries++) {
      s = useWord ? g.pick(L.words) : g.pick(L.set.split(''));
      // לא שתי טיפות זהות על המסך בבת אחת, ולא אותה התחלה למילים (כדי שיהיה ברור לאיזו מקלידים)
      if (!S.drops.some(d => d.txt[0] === s[0])) break;
    }
    return s;
  }
  function spawn(g) {
    const S = g.s, L = lvDef(g);
    const txt = pickText(g);
    const word = txt.length > 1;
    const hw = word ? 18 + txt.length * 13 : R;
    let x = 0;
    for (let tries = 0; tries < 20; tries++) {
      x = g.rnd(40 + hw, W - 40 - hw);
      if (!S.drops.some(d => d.y < 220 && Math.abs(d.x - x) < d.hw + hw + 20) && Math.abs(x - S.lastX) > 60) break;
    }
    S.lastX = x;
    const v = L.v * SPEED[g.diff] * (1 + S.spawned / L.n * 0.18);
    S.drops.push({ txt, x, y: 58, hw, v, done: 0, col: g.ri(0, DROP_COL.length - 1), wob: g.rnd(0, 6), born: g.time, hitT: -9 });
    S.spawned++;
  }

  function popDrop(g, d) {
    const S = g.s;
    S.drops.splice(S.drops.indexOf(d), 1);
    if (S.lock === d) S.lock = null;
    S.combo++;
    S.bestCombo = Math.max(S.bestCombo, S.combo);
    const pts = 10 * d.txt.length + Math.min(S.combo, 20) * 2;
    g.score += pts;
    S.cleared++;
    const c = DROP_COL[d.col];
    g.burst(d.x, d.y, { n: 18 + d.txt.length * 4, color: [c[0], '#ffffff', c[1]], speed: 3.4, life: 34, gravity: 0.14, size: 5 });
    g.float(d.x, d.y - 26, '+' + pts, { color: '#fff7c2', size: 22 });
    g.sfx('pop', { p: 1 + Math.min(S.combo, 16) * 0.035 });
    if (S.combo > 0 && S.combo % 10 === 0) { g.msg(g.t('combo', { n: S.combo }), 900, '#ffe27a'); g.sfx('coin'); }
    S.sunny = Math.min(1, S.sunny + 0.04);
  }

  function wrong(g) {
    const S = g.s;
    S.wrong++;
    S.combo = 0;
    S.errT = g.time;
    g.sfx('error');
    g.shake(3);
  }

  // אות אחת שהוקלדה (מהמקלדת, משורת המקשים או מהבוט)
  function typeChar(g, ch) {
    const S = g.s;
    if (!S || S.over || g.state !== 'play') return;
    S.typed++;
    S.lastKey = { ch, t: g.time };
    if (S.lock && S.drops.includes(S.lock)) {
      const d = S.lock;
      if (d.txt[d.done] === ch) {
        d.done++; d.hitT = g.time;
        g.sfx('tick', { p: 1 + d.done * 0.08 });
        if (d.done >= d.txt.length) popDrop(g, d);
        return;
      }
      wrong(g); return;
    }
    S.lock = null;
    let best = null;
    for (const d of S.drops) if (d.txt[0] === ch && (!best || d.y > best.y)) best = d;
    if (!best) { wrong(g); return; }
    best.done = 1; best.hitT = g.time;
    if (best.txt.length === 1) popDrop(g, best);
    else { S.lock = best; g.sfx('tick', { p: 1.08 }); }
  }

  function land(g, d) {
    const S = g.s;
    S.drops.splice(S.drops.indexOf(d), 1);
    if (S.lock === d) S.lock = null;
    S.flood++;
    S.combo = 0;
    S.waveT = g.time;
    const c = DROP_COL[d.col];
    g.burst(d.x, ROOF_Y, { n: 22, color: [c[0], '#d8f1ff'], speed: 3.2, life: 30, gravity: 0.2, dir: -Math.PI / 2, spread: Math.PI * 0.9 });
    g.sfx('splash');
    g.shake(5);
    S.sunny = Math.max(0, S.sunny - 0.15);
    if (S.flood >= maxFlood(g)) {
      S.over = true;
      g.flash('#3a7bd5', 0.3);
      g.after(1.1, () => g.end({ result: 'lose', title: g.t('lost'), text: g.t('typed', { n: S.cleared }) }));
    }
  }

  function keysOnScreen(g) {
    const S = g.s, set = new Set();
    if (S.lock && S.drops.includes(S.lock)) set.add(S.lock.txt[S.lock.done]);
    for (const d of S.drops) if (d !== S.lock && d.y > 40) set.add(d.txt[0]);
    return [...set].sort().slice(0, 10);
  }
  function layoutKeys(g) {
    const ks = keysOnScreen(g), bw = 62, gap = 10, total = ks.length * bw + Math.max(0, ks.length - 1) * gap;
    let x = W / 2 - total / 2;
    return ks.map(ch => { const b = { ch, x, y: KB_Y, w: bw, h: 40 }; x += bw + gap; return b; });
  }

  // ================= ציור =================
  function sky(ctx, w, h, sunny, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    const top = mix('#2c3a6b', '#4fa3f0', sunny), mid = mix('#5a74b0', '#a8dcff', sunny);
    gr.addColorStop(0, top); gr.addColorStop(0.75, mid); gr.addColorStop(1, mix('#8aa3cf', '#e5f6ff', sunny));
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    const sa = Math.max(0, (sunny - 0.3) / 0.7);
    if (sa > 0.01) {
      ctx.save(); ctx.globalAlpha = sa;
      const sx = w * 0.86, sy = h * 0.2;
      const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 120);
      sg.addColorStop(0, 'rgba(255,240,170,.9)'); sg.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = sg; ctx.fillRect(sx - 120, sy - 120, 240, 240);
      ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fillStyle = '#ffe36e'; ctx.fill();
      ctx.restore();
    }
  }
  function mix(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = s => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  }
  function rainbow(ctx, cx, cy, r, a) {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a * 0.7; ctx.lineWidth = 12;
    ['#ff5d5d', '#ffa64d', '#ffe74d', '#6ddc6d', '#5db8ff', '#8c6dff'].forEach((c, i) => {
      ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r - i * 12, Math.PI, Math.PI * 2); ctx.stroke();
    });
    ctx.restore();
  }
  function cloud(ctx, x, y, s, dark) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = dark ? 'rgba(60,72,110,.55)' : 'rgba(255,255,255,.25)';
    ctx.beginPath(); ctx.ellipse(4, 18, 82, 18, 0, 0, Math.PI * 2); ctx.fill();
    const body = dark ? '#d4dcf0' : '#ffffff';
    ctx.fillStyle = body;
    [[-50, 6, 30], [-16, -10, 40], [26, -4, 34], [58, 8, 26], [0, 12, 44]].forEach(([cx, cy, r]) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.beginPath(); ctx.arc(-22, -18, 16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawVillage(g, ctx, flood, t, waveT) {
    // גבעות
    ctx.fillStyle = '#4f9a58';
    ctx.beginPath(); ctx.moveTo(0, 470); ctx.quadraticCurveTo(180, 400, 380, 460); ctx.quadraticCurveTo(600, 410, 800, 455); ctx.lineTo(800, 600); ctx.lineTo(0, 600); ctx.fill();
    ctx.fillStyle = '#62b56a';
    ctx.fillRect(0, GROUND_Y - 12, W, H);
    ctx.fillStyle = '#58a85f';
    for (let x = 0; x < W; x += 26) ctx.fillRect(x, GROUND_Y - 12, 13, 4);
    // עצים קטנים
    for (const tx of [146, 262, 412, 528, 668]) {
      ctx.fillStyle = '#7a4f2c'; ctx.fillRect(tx - 3, GROUND_Y - 34, 6, 24);
      ctx.fillStyle = '#3f8e47'; ctx.beginPath(); ctx.arc(tx, GROUND_Y - 42, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#56ad5d'; ctx.beginPath(); ctx.arc(tx - 4, GROUND_Y - 46, 7, 0, Math.PI * 2); ctx.fill();
    }
    for (const h of HOUSES) drawHouse(g, ctx, h, t);
    // מים
    if (flood > 0) {
      const lvl = GROUND_Y - 4 - flood * 13;
      const amp = 3 + Math.max(0, 1 - (t - waveT)) * 6;
      ctx.save();
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 10) ctx.lineTo(x, lvl + Math.sin(x * 0.04 + t * 3) * amp);
      ctx.lineTo(W, H); ctx.closePath();
      const wg = ctx.createLinearGradient(0, lvl, 0, H);
      wg.addColorStop(0, 'rgba(90,170,240,.78)'); wg.addColorStop(1, 'rgba(30,90,170,.9)');
      ctx.fillStyle = wg; ctx.fill();
      ctx.strokeStyle = 'rgba(230,248,255,.8)'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 10) { const y = lvl + Math.sin(x * 0.04 + t * 3) * amp; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.restore();
    }
  }
  function drawHouse(g, ctx, h, t) {
    const base = GROUND_Y - 8, top = base - h.h, rx = h.x, rw = h.w;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(rx + 4, top + 4, rw, h.h);
    ctx.fillStyle = h.wall; ctx.fillRect(rx, top, rw, h.h);
    ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(rx + rw * 0.65, top, rw * 0.35, h.h);
    // גג
    ctx.fillStyle = h.roof;
    ctx.beginPath(); ctx.moveTo(rx - 10, top + 2); ctx.lineTo(rx + rw / 2, top - 38); ctx.lineTo(rx + rw + 10, top + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.moveTo(rx - 10, top + 2); ctx.lineTo(rx + rw / 2, top - 38); ctx.lineTo(rx + rw / 2, top - 30); ctx.lineTo(rx + 2, top + 2); ctx.closePath(); ctx.fill();
    // ארובה
    ctx.fillStyle = '#9c5a3c'; ctx.fillRect(rx + rw * 0.7, top - 34, 10, 20);
    // חלונות מוארים
    const glow = 0.75 + Math.sin(t * 2 + rx) * 0.08;
    for (const wx of [rx + rw * 0.22, rx + rw * 0.62]) {
      ctx.fillStyle = 'rgba(255,214,102,' + glow + ')';
      g.rr(ctx, wx - 9, top + 16, 18, 18, 3); ctx.fill();
      ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(wx, top + 16); ctx.lineTo(wx, top + 34); ctx.moveTo(wx - 9, top + 25); ctx.lineTo(wx + 9, top + 25); ctx.stroke();
    }
    // דלת
    ctx.fillStyle = '#8a5530';
    g.rr(ctx, rx + rw / 2 - 9, base - 26, 18, 26, 6); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(rx + rw / 2 + 4, base - 13, 2, 0, Math.PI * 2); ctx.fill();
  }
  function dropPath(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.75);
    ctx.bezierCurveTo(x + r * 0.35, y - r * 1.1, x + r, y - r * 0.55, x + r, y);
    ctx.arc(x, y, r, 0, Math.PI);
    ctx.bezierCurveTo(x - r, y - r * 0.55, x - r * 0.35, y - r * 1.1, x, y - r * 1.75);
    ctx.closePath();
  }
  function drawDrop(g, ctx, d, t, locked) {
    const c = DROP_COL[d.col];
    const wob = Math.sin(t * 3 + d.wob) * 2.5;
    const x = d.x + wob, y = d.y;
    const pulse = Math.max(0, 1 - (t - d.hitT) * 5);
    ctx.save();
    if (locked) { ctx.shadowColor = '#fff59a'; ctx.shadowBlur = 22; }
    if (d.txt.length === 1) {
      const r = R * (1 + pulse * 0.12);
      dropPath(ctx, x, y, r);
      const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 2, x, y, r * 1.4);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, c[0]); gr.addColorStop(1, c[1]);
      ctx.fillStyle = gr; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath(); ctx.ellipse(x - r * 0.45, y - r * 0.35, r * 0.13, r * 0.28, 0.5, 0, Math.PI * 2); ctx.fill();
      g.text(ctx, d.txt.toUpperCase(), x, y + 2, { size: 28, weight: 900, color: '#ffffff', stroke: 'rgba(10,30,70,.65)', strokeW: 5, dir: 'ltr' });
    } else {
      const hw = d.hw, hh = 22;
      // ענן-טיפה קטן עם המילה
      g.rr(ctx, x - hw, y - hh, hw * 2, hh * 2, hh);
      const gr = ctx.createLinearGradient(0, y - hh, 0, y + hh);
      gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
      ctx.fillStyle = gr; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.stroke();
      // זנב טיפה
      ctx.fillStyle = c[0];
      ctx.beginPath(); ctx.moveTo(x - 8, y - hh + 1); ctx.lineTo(x, y - hh - 14); ctx.lineTo(x + 8, y - hh + 1); ctx.fill();
      ctx.font = '900 26px Heebo, Arial, sans-serif';
      const s = d.txt.toUpperCase(), full = ctx.measureText(s).width;
      let cx = x - full / 2;
      for (let i = 0; i < s.length; i++) {
        const cw = ctx.measureText(s[i]).width;
        const done = i < d.done;
        g.text(ctx, s[i], cx + cw / 2, y + 2, { size: 26, weight: 900, color: done ? '#ffe86b' : '#ffffff', stroke: 'rgba(10,30,70,.65)', strokeW: 5, dir: 'ltr', alpha: done ? 0.95 : 1 });
        if (i === d.done && locked) { ctx.fillStyle = '#fff59a'; ctx.fillRect(cx, y + 15, cw, 3); }
        cx += cw;
      }
    }
    ctx.restore();
    // קו נפילה דק
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y + 28); ctx.lineTo(x, ROOF_Y); ctx.stroke();
  }
  function drawRain(ctx, t, n, alpha) {
    ctx.strokeStyle = 'rgba(200,225,255,' + alpha + ')'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = (i * 97.3 + t * 40) % (W + 40) - 20, y = (i * 53.7 + t * 420) % (H - 60) + 30;
      ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12);
    }
    ctx.stroke();
  }
  function drawKeys(g, ctx, keys, t) {
    if (!keys.length) return;
    ctx.fillStyle = 'rgba(8,20,45,.55)';
    g.rr(ctx, 6, KB_Y - 8, W - 12, 56, 14); ctx.fill();
    const S = g.s;
    for (const b of keys) {
      const pressed = S.lastKey && S.lastKey.ch === b.ch && t - S.lastKey.t < 0.12;
      g.rr(ctx, b.x, b.y + (pressed ? 2 : 0), b.w, b.h, 9);
      ctx.fillStyle = pressed ? '#ffe27a' : '#f4f7ff'; ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(b.x + 4, b.y + b.h - 4 + (pressed ? 2 : 0), b.w - 8, 3);
      g.text(ctx, b.ch.toUpperCase(), b.x + b.w / 2, b.y + b.h / 2 + 1 + (pressed ? 2 : 0), { size: 24, weight: 900, color: '#1d3566', dir: 'ltr' });
    }
  }

  GK.register('key-rain', {
    w: W, h: H, bg: '#2c3a6b', accent: '#7fd4ff',
    levels: LV.length,
    diffs: true,
    diffDefault: 0,
    typing: true,
    text: TEXT,

    init(g) {
      g.s = { drops: [], spawned: 0, cleared: 0, flood: 0, combo: 0, bestCombo: 0, wrong: 0, typed: 0, lock: null, nextT: 1.4, lastX: -999,
        over: false, done: false, errT: -9, waveT: -9, sunny: 0.15, rainbow: 0, keys: [], usedPtr: false, lastKey: null, botT: 0, clouds: [0, 1, 2, 3].map(i => ({ x: 90 + i * 210, s: 0.8 + (i % 2) * 0.25 })) };
      if (!g.demo) {
        g.msg(g.t('lvl', { n: g.level }), 1300, '#bfe8ff');
        if (g.level === 8) g.after(1.4, () => g.msg(g.t('words'), 1300, '#ffe27a'));
      }
    },

    step(g) {
      const S = g.s, L = lvDef(g), t = g.time;
      for (const c of S.clouds) { c.x += 0.15; if (c.x > W + 120) c.x = -120; }
      if (!S.over && !S.done) {
        // טיפות חדשות
        if (S.spawned < L.n && t >= S.nextT && S.drops.length < L.max) {
          spawn(g);
          S.nextT = t + L.gap * GAPK[g.diff] * g.rnd(0.8, 1.15);
        }
        // נפילה
        for (const d of S.drops.slice()) {
          d.y += d.v / 60;
          if (d.y + (d.txt.length > 1 ? 22 : R) >= ROOF_Y) land(g, d);
        }
        if (!S.over && S.spawned >= L.n && !S.drops.length) {
          S.done = true;
          const stars = S.flood === 0 && S.wrong <= 3 ? 3 : S.flood <= 2 ? 2 : 1;
          g.msg(g.t('clear'), 1400, '#fff3a0');
          g.sfx('win');
          g.burst(W / 2, 200, { n: 60, color: ['#ff5d5d', '#ffe74d', '#6ddc6d', '#5db8ff', '#8c6dff'], speed: 6, life: 70, gravity: 0.06 });
          g.after(1.8, () => g.completeLevel(stars, { text: g.t('score') + ': ' + g.score }));
        }
      }
      if (S.done) { S.sunny = Math.min(1, S.sunny + 0.02); S.rainbow = Math.min(1, S.rainbow + 0.02); }
      S.keys = (g.touch || S.usedPtr) ? layoutKeys(g) : [];
      const left = Math.max(0, maxFlood(g) - S.flood);
      g.hud([[g.t('level'), g.level + '/' + LV.length], [g.t('score'), g.score], [g.t('flood'), '💧'.repeat(S.flood) + '·'.repeat(left), S.flood >= maxFlood(g) - 1 ? '#ff8080' : '#7fd4ff']]);
    },

    onKey(g, e) {
      if (e.repeat) return;
      const m = /^Key([A-Z])$/.exec(e.code || '');
      if (m) typeChar(g, m[1].toLowerCase());
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type !== 'down') return;
      if (!S.usedPtr) { S.usedPtr = true; S.keys = layoutKeys(g); }
      for (const b of S.keys) if (p.x >= b.x - 4 && p.x <= b.x + b.w + 4 && p.y >= b.y - 8 && p.y <= b.y + b.h + 8) { typeChar(g, b.ch); return; }
    },

    // בוט לבדיקות: מקליד את האות הבאה של הטיפה הנמוכה, לפעמים טועה, לפעמים איטי
    bot(g) {
      const S = g.s;
      if (S.over || S.done) return;
      if (++S.botT < [16, 12, 9][g.diff]) return;
      S.botT = g.ri(-4, 2);
      let d = S.lock && S.drops.includes(S.lock) ? S.lock : null;
      if (!d) for (const o of S.drops) if (!d || o.y > d.y) d = o;
      if (!d) return;
      if (Math.random() < 0.07) typeChar(g, g.pick(ALL.split('')));
      else typeChar(g, d.txt[d.done]);
    },

    draw(g, ctx) {
      const S = g.s, t = g.frame / 60 + (g.demo ? performance.now() / 1000 : 0);
      sky(ctx, W, H, S.sunny, t);
      rainbow(ctx, W / 2, 470, 330, S.rainbow);
      drawRain(ctx, t, S.done ? 0 : 70, 0.35 * (1 - S.sunny));
      for (const c of S.clouds) cloud(ctx, c.x, 46, c.s, !S.done);
      drawVillage(g, ctx, S.flood, t, S.waveT);
      if (g.demo) {
        // תפריט: כמה טיפות לדוגמה
        const demo = [{ txt: 'a', x: 200, y: 200 + Math.sin(t) * 10, col: 0 }, { txt: 'k', x: 600, y: 160 + Math.cos(t) * 12, col: 2 }, { txt: 'rain', x: 400, y: 300, col: 1 }];
        for (const d of demo) drawDrop(g, ctx, Object.assign({ wob: 0, hitT: -9, done: d.txt === 'rain' ? 2 : 0, hw: d.txt.length > 1 ? 18 + d.txt.length * 13 : R }, d), t, d.txt === 'rain');
      }
      for (const d of S.drops) drawDrop(g, ctx, d, t, d === S.lock);
      if (t - S.errT < 0.25) { ctx.fillStyle = 'rgba(255,60,60,' + (0.25 - (t - S.errT)) + ')'; ctx.fillRect(0, 0, W, H); }
      drawKeys(g, ctx, S.keys, g.time);
    },

    cover(ctx, w, h, k) {
      ctx.save();
      ctx.scale(w / W, h / H * 1.0);
      ctx.translate(0, 0);
      sky(ctx, W, H, 0.6, 1);
      rainbow(ctx, 560, 470, 300, 0.6);
      drawRain(ctx, 2, 60, 0.3);
      cloud(ctx, 120, 50, 1.05, true); cloud(ctx, 400, 36, 0.9, true); cloud(ctx, 680, 54, 1.1, true);
      drawVillage(k, ctx, 1, 0.7, -9);
      const drops = [
        { txt: 'a', x: 130, y: 170, col: 0 }, { txt: 'f', x: 300, y: 300, col: 3 }, { txt: 'j', x: 640, y: 210, col: 2 },
        { txt: 'k', x: 730, y: 360, col: 4 }, { txt: 'rain', x: 470, y: 150, col: 1, done: 2 }, { txt: 's', x: 220, y: 400, col: 1 },
      ];
      for (const d of drops) drawDrop(k, ctx, Object.assign({ wob: 0, hitT: -9, done: 0, hw: d.txt.length > 1 ? 18 + d.txt.length * 13 : R }, d), 0, d.txt === 'rain');
      // פיצוץ טיפה
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        ctx.fillStyle = i % 2 ? '#ffffff' : '#7fd4ff';
        ctx.beginPath(); ctx.arc(560 + Math.cos(a) * 36, 290 + Math.sin(a) * 30, 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    },
  });
})();
