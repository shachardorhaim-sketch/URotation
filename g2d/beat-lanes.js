// ============================================================
//  מסלולי קצב — משחק 2D של URotation (המנוע: g2d/kit.js)
//  ארבעה נתיבים, תווים מחליקים למטה, ולוחצים D F J K (או נוגעים בנתיב) בדיוק כשהם מגיעים לקו.
//  ארבעה שירים מקוריים שנבנים מקוד (מנגינה, בס ותופים דרך g.tone ו-g.noise).
//  המנגינה מתנגנת רק כשפוגעים בתו — כך שומעים בדיוק מה הצלחת. מושלם / טוב / בסדר / פספוס, רצף ודירוג.
// ============================================================
(function () {
  'use strict';
  const W = 800, H = 600;
  const LX = 230, LW = 85, NL = 4, HIT_Y = 492;
  const LEAD = 2.2;                                   // שניות ספירה לאחור לפני השיר
  const WIN = { perfect: 0.05, good: 0.1, ok: 0.16 };
  const SPEED = [290, 370, 450];
  const LANE_COL = [['#ff5fa2', '#b8206a'], ['#4fe0ff', '#1a7fb0'], ['#b6ff5c', '#4f9e12'], ['#ffb547', '#c0661a']];
  const KEYS = [['KeyD', 'ArrowLeft'], ['KeyF', 'ArrowDown'], ['KeyJ', 'ArrowUp'], ['KeyK', 'ArrowRight']];
  const KEY_LBL = ['D', 'F', 'J', 'K'];
  const MAJOR = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16], MINOR = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15];

  // ----- השירים: כל תיבה = 8 שמיניות. ספרה = מדרגה בסולם, נקודה = שקט -----
  const SONGS = [
    { id: 's1', bpm: 100, root: 261.6, scale: MAJOR, wave: 'triangle', kick5: false, sky: ['#3a1e6e', '#ff8a5c'],
      sec: {
        A: { m: ['0.2.4.4.', '5.4.2...', '3.3.2.2.', '1.1.0...'], c: [0, 5, 3, 4] },
        B: { m: ['4.4.5.7.', '7.5.4...', '3.4.5.4.', '2.12.0..'], c: [3, 0, 3, 4] },
      }, arr: ['A', 'A', 'B', 'A'] },
    { id: 's2', bpm: 112, root: 293.7, scale: MAJOR, wave: 'square', kick5: false, sky: ['#14164a', '#2dd4bf'],
      sec: {
        A: { m: ['0.240.24', '5.3.1...', '0.24.7.6', '5.4.2...'], c: [0, 3, 0, 4] },
        B: { m: ['7.7.9.7.', '6.5.4...', '5.5.7.5.', '4.2.0...'], c: [5, 3, 3, 0] },
      }, arr: ['A', 'B', 'A', 'B'] },
    { id: 's3', bpm: 120, root: 220, scale: MINOR, wave: 'sawtooth', kick5: true, sky: ['#0c1f2e', '#7c4dff'],
      sec: {
        A: { m: ['0.0.3.0.', '4.3.2.0.', '0.0.3.5.', '4...2...'], c: [0, 0, 5, 4] },
        B: { m: ['7.6.5.4.', '5.4.3.2.', '3.4.5.7.', '6.5.4...'], c: [5, 3, 0, 4] },
      }, arr: ['A', 'A', 'B', 'B', 'A'] },
    { id: 's4', bpm: 132, root: 246.9, scale: MINOR, wave: 'square', kick5: true, openHat: true, sky: ['#1a0b2e', '#ff3d7f'],
      sec: {
        A: { m: ['02040204', '52504...', '02040757', '6.5.4.2.'], c: [0, 5, 0, 6] },
        B: { m: ['7.97.5.4', '5.75.4.2', '3.53.2.1', '2.4.7...'], c: [5, 3, 6, 4] },
      }, arr: ['A', 'B', 'A', 'B', 'B'] },
  ];

  const TEXT = {
    he: { title: 'מסלולי קצב', help: ['תווים צבעוניים מחליקים למטה בארבעה נתיבים', 'לחץ D F J K (או החצים) בדיוק כשהתו נוגע בקו', 'כל פגיעה מנגנת את המנגינה. ככל שתדייק — יותר נקודות ורצף ארוך', 'בבינוני ובקשה: יותר מדי פספוסים והשיר נעצר'], helpTouch: ['תווים צבעוניים מחליקים למטה בארבעה נתיבים', 'גע בנתיב בדיוק כשהתו נוגע בקו', 'כל פגיעה מנגנת את המנגינה. ככל שתדייק — יותר נקודות', 'בבינוני ובקשה: יותר מדי פספוסים והשיר נעצר'], song1: 'צעדי שמש', song2: 'קפיצת ניאון', song3: 'ריקוד הרובוט', song4: 'מרדף השביט', perfect: 'מושלם!', good: 'טוב', ok: 'בסדר', miss: 'פספוס', combo: 'רצף', grade: 'דירוג {g}', acc: 'דיוק {n}% · רצף הכי ארוך {c}', failed: 'האנרגיה נגמרה', energy: 'אנרגיה' },
    en: { title: 'Beat Lanes', help: ['Colourful notes slide down four lanes', 'Press D F J K (or the arrows) right when a note touches the line', 'Every hit plays the melody. The more exact, the more points and the longer your streak', 'On medium and hard: too many misses and the song stops'], helpTouch: ['Colourful notes slide down four lanes', 'Tap the lane right when a note touches the line', 'Every hit plays the melody. The more exact, the more points', 'On medium and hard: too many misses and the song stops'], song1: 'Sunny Steps', song2: 'Neon Hop', song3: 'Robot Groove', song4: 'Comet Chase', perfect: 'Perfect!', good: 'Good', ok: 'OK', miss: 'Miss', combo: 'Combo', grade: 'Grade {g}', acc: 'Accuracy {n}% · Best combo {c}', failed: 'Out of energy', energy: 'Energy' },
    ar: { title: 'ممرات الإيقاع', help: ['نوتات ملونة تنزلق إلى الأسفل في أربعة ممرات', 'اضغط D F J K (أو الأسهم) عندما تلمس النوتة الخط تماماً', 'كل إصابة تعزف اللحن. كلما كنت أدق — نقاط أكثر وسلسلة أطول', 'في المتوسط والصعب: كثرة الأخطاء توقف الأغنية'], helpTouch: ['نوتات ملونة تنزلق إلى الأسفل في أربعة ممرات', 'المس الممر عندما تلمس النوتة الخط تماماً', 'كل إصابة تعزف اللحن. كلما كنت أدق — نقاط أكثر', 'في المتوسط والصعب: كثرة الأخطاء توقف الأغنية'], song1: 'خطوات مشمسة', song2: 'قفزة النيون', song3: 'رقصة الروبوت', song4: 'مطاردة المذنّب', perfect: 'ممتاز!', good: 'جيد', ok: 'مقبول', miss: 'فاتتك', combo: 'سلسلة', grade: 'التقدير {g}', acc: 'الدقة {n}% · أطول سلسلة {c}', failed: 'نفدت الطاقة', energy: 'الطاقة' },
    es: { title: 'Carriles del Ritmo', help: ['Notas de colores bajan por cuatro carriles', 'Pulsa D F J K (o las flechas) justo cuando la nota toca la línea', 'Cada acierto toca la melodía. Cuanto más preciso, más puntos y más racha', 'En medio y difícil: demasiados fallos y la canción se para'], helpTouch: ['Notas de colores bajan por cuatro carriles', 'Toca el carril justo cuando la nota toca la línea', 'Cada acierto toca la melodía. Cuanto más preciso, más puntos', 'En medio y difícil: demasiados fallos y la canción se para'], song1: 'Pasos de Sol', song2: 'Salto Neón', song3: 'Baile Robot', song4: 'Tras el Cometa', perfect: '¡Perfecto!', good: 'Bien', ok: 'Vale', miss: 'Fallo', combo: 'Combo', grade: 'Nota {g}', acc: 'Precisión {n}% · Mejor combo {c}', failed: 'Sin energía', energy: 'Energía' },
    fr: { title: 'Couloirs du Rythme', help: ['Des notes colorées descendent dans quatre couloirs', 'Appuie sur D F J K (ou les flèches) quand la note touche la ligne', 'Chaque note réussie joue la mélodie. Plus tu es précis, plus tu marques', 'En moyen et difficile : trop de ratés et la chanson s’arrête'], helpTouch: ['Des notes colorées descendent dans quatre couloirs', 'Touche le couloir quand la note touche la ligne', 'Chaque note réussie joue la mélodie. Plus tu es précis, plus tu marques', 'En moyen et difficile : trop de ratés et la chanson s’arrête'], song1: 'Pas de Soleil', song2: 'Saut Néon', song3: 'Danse du Robot', song4: 'La Comète', perfect: 'Parfait !', good: 'Bien', ok: 'OK', miss: 'Raté', combo: 'Combo', grade: 'Note {g}', acc: 'Précision {n} % · Meilleur combo {c}', failed: 'Plus d’énergie', energy: 'Énergie' },
    pt: { title: 'Pistas do Ritmo', help: ['Notas coloridas deslizam por quatro pistas', 'Aperte D F J K (ou as setas) bem quando a nota toca a linha', 'Cada acerto toca a melodia. Quanto mais preciso, mais pontos e sequência', 'No médio e no difícil: erros demais e a música para'], helpTouch: ['Notas coloridas deslizam por quatro pistas', 'Toque a pista bem quando a nota toca a linha', 'Cada acerto toca a melodia. Quanto mais preciso, mais pontos', 'No médio e no difícil: erros demais e a música para'], song1: 'Passos de Sol', song2: 'Pulo Neon', song3: 'Dança do Robô', song4: 'Caça ao Cometa', perfect: 'Perfeito!', good: 'Bom', ok: 'Ok', miss: 'Errou', combo: 'Combo', grade: 'Nota {g}', acc: 'Precisão {n}% · Maior combo {c}', failed: 'Sem energia', energy: 'Energia' },
    ru: { title: 'Ритм-дорожки', help: ['Цветные ноты скользят вниз по четырём дорожкам', 'Жми D F J K (или стрелки), когда нота касается линии', 'Каждое попадание играет мелодию. Чем точнее — тем больше очков', 'На среднем и сложном: много промахов — песня остановится'], helpTouch: ['Цветные ноты скользят вниз по четырём дорожкам', 'Нажимай на дорожку, когда нота касается линии', 'Каждое попадание играет мелодию. Чем точнее — тем больше очков', 'На среднем и сложном: много промахов — песня остановится'], song1: 'Солнечные шаги', song2: 'Неоновый прыжок', song3: 'Танец робота', song4: 'Погоня за кометой', perfect: 'Идеально!', good: 'Хорошо', ok: 'Норм', miss: 'Мимо', combo: 'Комбо', grade: 'Оценка {g}', acc: 'Точность {n}% · Лучшее комбо {c}', failed: 'Энергия кончилась', energy: 'Энергия' },
    de: { title: 'Beat-Bahnen', help: ['Bunte Noten gleiten vier Bahnen hinunter', 'Drücke D F J K (oder die Pfeile), wenn die Note die Linie berührt', 'Jeder Treffer spielt die Melodie. Je genauer, desto mehr Punkte', 'Auf Mittel und Schwer: zu viele Fehler und das Lied stoppt'], helpTouch: ['Bunte Noten gleiten vier Bahnen hinunter', 'Tippe auf die Bahn, wenn die Note die Linie berührt', 'Jeder Treffer spielt die Melodie. Je genauer, desto mehr Punkte', 'Auf Mittel und Schwer: zu viele Fehler und das Lied stoppt'], song1: 'Sonnenschritte', song2: 'Neon-Hüpfer', song3: 'Roboter-Tanz', song4: 'Kometenjagd', perfect: 'Perfekt!', good: 'Gut', ok: 'Okay', miss: 'Daneben', combo: 'Kombo', grade: 'Note {g}', acc: 'Genauigkeit {n} % · Beste Kombo {c}', failed: 'Keine Energie mehr', energy: 'Energie' },
  };

  // ================= בניית שיר =================
  function songOf(g) { return SONGS.find(s => s.id === g.mode) || SONGS[0]; }
  function freqOf(song, deg, oct) { const n = song.scale[((deg % 10) + 10) % 10] + (oct || 0) * 12; return song.root * Math.pow(2, n / 12); }

  function buildSong(song, diff) {
    const beat = 60 / song.bpm, e8 = beat / 2, bar = beat * 4;
    const bars = [];
    bars.push({ m: '........', c: 0, intro: true });                  // תיבת פתיחה: רק תופים
    for (const k of song.arr) song.sec[k].m.forEach((m, i) => bars.push({ m, c: song.sec[k].c[i] }));
    bars.push({ m: '0.......', c: 0, end: true });
    const notes = [], back = [];
    let lastT = -9;
    const minGap = [0.42, 0.2, 0.17][diff];
    bars.forEach((b, bi) => {
      const t0 = bi * bar;
      for (let p = 0; p < 8; p++) {
        const t = t0 + p * e8;
        // תופים ובס
        if (!b.end || p === 0) {
          if (p === 0 || p === 4 || (song.kick5 && p === 5)) back.push({ t, k: 'kick' });
          if (p === 2 || p === 6) back.push({ t, k: 'snare' });
          back.push({ t, k: song.openHat && p === 7 ? 'open' : 'hat' });
          if (p % 2 === 0 && !b.intro) back.push({ t, k: 'bass', f: freqOf(song, b.c, -2) * (p === 4 ? 1.5 : 1) });
          if (p === 0 && !b.intro) back.push({ t, k: 'pad', f: freqOf(song, b.c, -1) });
        }
        const ch = b.m[p];
        if (ch === '.' || ch === undefined) continue;
        const deg = +ch;
        if (diff === 0 && p % 2 === 1) continue;
        if (t - lastT < minGap - 1e-6) continue;
        lastT = t;
        const lane = deg % NL;
        notes.push({ t, lane, f: freqOf(song, deg, 0), j: null });
        if (diff === 2 && (p === 0 || p === 4) && !b.end) notes.push({ t, lane: (lane + 2) % NL, f: freqOf(song, deg + 2, 0), j: null, twin: true });
      }
    });
    back.sort((a, b) => a.t - b.t);
    return { notes, back, beat, bar, len: bars.length * bar };
  }

  // ================= צלילים =================
  function playBack(g, ev, song) {
    if (ev.k === 'kick') { g.tone({ f: 150, f2: 45, dur: 0.16, vol: 0.32 }); }
    else if (ev.k === 'snare') { g.noise({ filter: 'bandpass', f: 1900, f2: 900, dur: 0.12, vol: 0.18, q: 0.7 }); g.tone({ type: 'triangle', f: 220, f2: 160, dur: 0.06, vol: 0.08 }); }
    else if (ev.k === 'hat') g.noise({ filter: 'highpass', f: 7000, dur: 0.035, vol: 0.06 });
    else if (ev.k === 'open') g.noise({ filter: 'highpass', f: 6000, dur: 0.16, vol: 0.07 });
    else if (ev.k === 'bass') g.tone({ type: 'triangle', f: ev.f, dur: 0.22, vol: 0.2 });
    else if (ev.k === 'pad') { g.tone({ type: 'sine', f: ev.f, dur: 1.2, vol: 0.05, att: 0.08 }); g.tone({ type: 'sine', f: ev.f * 1.5, dur: 1.2, vol: 0.035, att: 0.08 }); }
  }

  // ================= משחק =================
  const songTime = g => g.time - LEAD;

  function judge(g, n, kind) {
    const S = g.s;
    n.j = kind;
    S.cnt[kind]++;
    const x = LX + n.lane * LW + LW / 2;
    if (kind === 'miss') {
      S.combo = 0;
      S.energy = Math.max(g.diff === 0 ? 0.15 : 0, S.energy - [0.05, 0.09, 0.11][g.diff]);
      S.mood = -1; S.moodT = g.time;
      g.sfx('tick', { p: 0.5 });
    } else {
      S.combo++;
      S.maxCombo = Math.max(S.maxCombo, S.combo);
      const base = kind === 'perfect' ? 100 : kind === 'good' ? 60 : 30;
      g.score += Math.round(base * (1 + Math.min(10, Math.floor(S.combo / 10)) * 0.1));
      S.energy = Math.min(1, S.energy + (kind === 'ok' ? 0.01 : 0.025));
      S.mood = 1; S.moodT = g.time;
      const song = songOf(g);
      g.tone({ type: song.wave, f: n.f, dur: 0.26, vol: song.wave === 'triangle' ? 0.22 : 0.07 });
      if (!n.twin) g.tone({ type: 'sine', f: n.f * 2, dur: 0.12, vol: 0.05 });
      const c = LANE_COL[n.lane];
      g.burst(x, HIT_Y, { n: kind === 'perfect' ? 20 : 10, color: [c[0], '#ffffff'], speed: kind === 'perfect' ? 5 : 3, life: 28, gravity: 0.05, size: 5 });
      S.ring[n.lane] = { t: g.time, kind };
      if (S.combo > 0 && S.combo % 25 === 0) { g.msg(S.combo + ' ' + g.t('combo') + '!', 900, '#fff27a'); g.flash('#ffffff', 0.12); }
    }
    S.judgeTxt = { k: kind, t: g.time, lane: n.lane };
  }

  function press(g, lane) {
    const S = g.s;
    if (!S || S.over) return;
    S.press[lane] = g.time;
    const st = songTime(g);
    let best = null, bd = 1e9;
    for (let i = S.first; i < S.song.notes.length; i++) {
      const n = S.song.notes[i];
      if (n.t - st > WIN.ok) break;
      if (n.j || n.lane !== lane) continue;
      const d = Math.abs(n.t - st);
      if (d <= WIN.ok && d < bd) { best = n; bd = d; }
    }
    if (!best) return;
    judge(g, best, bd <= WIN.perfect ? 'perfect' : bd <= WIN.good ? 'good' : 'ok');
  }

  function finish(g, failed) {
    const S = g.s;
    if (S.over) return;
    S.over = true;
    const total = S.song.notes.length || 1;
    const acc = (S.cnt.perfect + S.cnt.good * 0.7 + S.cnt.ok * 0.4) / total;
    const pct = Math.round(acc * 100);
    const grade = failed ? 'F' : acc >= 0.95 ? 'S' : acc >= 0.85 ? 'A' : acc >= 0.7 ? 'B' : acc >= 0.5 ? 'C' : 'D';
    S.grade = grade;
    const text = g.t('acc', { n: pct, c: S.maxCombo });
    if (failed) g.after(1.2, () => g.end({ result: 'lose', title: g.t('failed'), score: g.score, text }));
    else g.after(0.4, () => g.end({ result: grade === 'D' ? 'lose' : 'win', title: g.t('grade', { g: grade }), score: g.score, text }));
  }

  // ================= ציור =================
  function drawStage(g, ctx, song, t, beatPh, energy) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, song.sky[0]); gr.addColorStop(1, '#090614');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // כוכבים
    for (let i = 0; i < 50; i++) {
      const x = (i * 137.5) % W, y = (i * 71.3) % 330;
      ctx.globalAlpha = 0.3 + 0.4 * Math.abs(Math.sin(t * 1.3 + i));
      ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    // אלומות אור
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const a = Math.sin(t * 0.7 + i * 1.7) * 0.5, bx = 80 + i * 210;
      ctx.save(); ctx.translate(bx, -10); ctx.rotate(a);
      const lg = ctx.createLinearGradient(0, 0, 0, 520);
      lg.addColorStop(0, i % 2 ? 'rgba(79,224,255,.22)' : 'rgba(255,95,162,.22)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.lineTo(90, 520); ctx.lineTo(-90, 520); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    // רצפת במה
    const fy = 540;
    const fg = ctx.createLinearGradient(0, fy, 0, H);
    fg.addColorStop(0, '#2a1a4a'); fg.addColorStop(1, '#120a22');
    ctx.fillStyle = fg; ctx.fillRect(0, fy, W, H - fy);
    for (let i = 0; i < 16; i++) {
      const lit = Math.floor(t * 4 + i) % 5 === 0;
      ctx.fillStyle = lit ? song.sky[1] : 'rgba(255,255,255,.06)';
      ctx.globalAlpha = lit ? 0.5 + beatPh * 0.4 : 1;
      ctx.fillRect(i * 50 + 3, fy + 8, 44, 10);
    }
    ctx.globalAlpha = 1;
    // אקולייזר בצדדים
    for (const side of [0, 1]) for (let i = 0; i < 6; i++) {
      const x = side ? 608 + i * 30 : 26 + i * 30;
      const hgt = 20 + Math.abs(Math.sin(t * (2 + i * 0.7) + side * 2 + i)) * 60 * (0.4 + energy * 0.6) + beatPh * 30;
      for (let y = 0; y < hgt; y += 9) {
        ctx.fillStyle = y > 70 ? '#ff5fa2' : y > 40 ? '#ffd84d' : '#4fe0ff';
        ctx.globalAlpha = 0.65;
        ctx.fillRect(x, fy - 6 - y, 22, 6);
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawDancer(g, ctx, x, y, beatPh, mood, col) {
    const bob = beatPh * 14, squash = 1 + beatPh * 0.12;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, 34, 40, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, -bob); ctx.scale(squash, 2 - squash);
    // ידיים
    ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round';
    const arm = mood > 0 ? -1 : 0.6;
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-50, -10 + arm * 30 * (0.5 + beatPh)); ctx.moveTo(30, 0); ctx.lineTo(50, -10 + arm * 30 * (1.5 - beatPh)); ctx.stroke();
    const bg = ctx.createRadialGradient(-10, -14, 4, 0, 0, 40);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.3, col); bg.addColorStop(1, '#3b1670');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 0, 34, 36, 0, 0, Math.PI * 2); ctx.fill();
    // אוזניות
    ctx.strokeStyle = '#222'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -6, 33, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = '#2b2b3a'; g.rr(ctx, -40, -16, 12, 22, 5); ctx.fill(); g.rr(ctx, 28, -16, 12, 22, 5); ctx.fill();
    // פנים
    ctx.fillStyle = '#1b1030';
    ctx.beginPath(); ctx.ellipse(-11, -6, 5, mood < 0 ? 2 : 6, 0, 0, Math.PI * 2); ctx.ellipse(11, -6, 5, mood < 0 ? 2 : 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b1030'; ctx.lineWidth = 3;
    ctx.beginPath();
    if (mood < 0) ctx.arc(0, 16, 8, Math.PI * 1.15, Math.PI * 1.85); else ctx.arc(0, 6, 10, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();
  }
  function noteShape(g, ctx, x, y, lane, glow) {
    const c = LANE_COL[lane], w = LW - 14, h = 24;
    ctx.save();
    if (glow) { ctx.shadowColor = c[0]; ctx.shadowBlur = 16; }
    g.rr(ctx, x - w / 2, y - h / 2, w, h, 12);
    const gr = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, c[0]); gr.addColorStop(1, c[1]);
    ctx.fillStyle = gr; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawLanes(g, ctx, S, t, st, speed, beat) {
    // רקע הנתיבים
    g.rr(ctx, LX - 8, -10, LW * NL + 16, HIT_Y + 60, 14);
    ctx.fillStyle = 'rgba(8,4,20,.62)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2; ctx.stroke();
    for (let l = 0; l < NL; l++) {
      const x = LX + l * LW, pr = Math.max(0, 1 - (t - (S.press[l] || -9)) * 5);
      if (pr > 0) {
        const lg = ctx.createLinearGradient(0, HIT_Y, 0, HIT_Y - 260);
        lg.addColorStop(0, LANE_COL[l][0]); lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = pr * 0.35; ctx.fillStyle = lg; ctx.fillRect(x + 2, HIT_Y - 260, LW - 4, 260); ctx.globalAlpha = 1;
      }
      if (l) { ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(x - 1, 0, 2, HIT_Y + 40); }
    }
    // קווי פעמה
    if (beat) {
      const b0 = Math.ceil(st / beat);
      for (let b = b0; b < b0 + 12; b++) {
        const y = HIT_Y - (b * beat - st) * speed;
        if (y < -10) break;
        ctx.fillStyle = b % 4 === 0 ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.06)';
        ctx.fillRect(LX, y - 1, LW * NL, b % 4 === 0 ? 2 : 1);
      }
    }
    // קו הפגיעה והמקלטים
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(LX - 4, HIT_Y - 2, LW * NL + 8, 4);
    for (let l = 0; l < NL; l++) {
      const x = LX + l * LW + LW / 2, pr = Math.max(0, 1 - (t - (S.press[l] || -9)) * 6);
      const c = LANE_COL[l];
      ctx.save();
      ctx.lineWidth = 4; ctx.strokeStyle = c[0]; ctx.globalAlpha = 0.6 + pr * 0.4;
      g.rr(ctx, x - (LW - 14) / 2 - pr * 3, HIT_Y - 14 - pr * 3, LW - 14 + pr * 6, 28 + pr * 6, 14); ctx.stroke();
      if (pr > 0) { ctx.globalAlpha = pr * 0.5; ctx.fillStyle = c[0]; ctx.fill(); }
      ctx.restore();
      const rg = S.ring[l];
      if (rg && t - rg.t < 0.3) {
        const k = (t - rg.t) / 0.3;
        ctx.strokeStyle = rg.kind === 'perfect' ? '#fff8a8' : c[0]; ctx.globalAlpha = 1 - k; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(x, HIT_Y, 30 + k * 30, 14 + k * 14, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      }
      g.text(ctx, KEY_LBL[l], x, HIT_Y + 34, { size: 18, weight: 900, color: c[0], alpha: 0.8, dir: 'ltr' });
    }
    // תווים
    const notes = S.song.notes;
    for (let i = S.first; i < notes.length; i++) {
      const n = notes[i];
      const y = HIT_Y - (n.t - st) * speed;
      if (y < -30) break;
      if (n.j && n.j !== 'miss') continue;
      const x = LX + n.lane * LW + LW / 2;
      ctx.globalAlpha = n.j === 'miss' ? 0.3 : 1;
      noteShape(g, ctx, x, y, n.lane, !n.j);
      ctx.globalAlpha = 1;
    }
  }

  GK.register('beat-lanes', {
    w: W, h: H, bg: '#14092a', accent: '#ff5fa2',
    modes: SONGS.map((s, i) => ({ id: s.id, label: 'song' + (i + 1) })),
    diffs: true,
    text: TEXT,

    init(g) {
      const song = songOf(g);
      g.s = { song: buildSong(song, g.diff), def: song, next: 0, first: 0, press: [-9, -9, -9, -9], ring: [], cnt: { perfect: 0, good: 0, ok: 0, miss: 0 },
        combo: 0, maxCombo: 0, energy: 0.6, over: false, mood: 0, moodT: -9, judgeTxt: null, count: 3, grade: null, botErr: new Map() };
    },

    step(g) {
      const S = g.s, st = songTime(g);
      // ספירה לאחור
      if (st < 0) {
        const c = Math.ceil(-st / (LEAD / 3));
        if (c !== S.count && c <= 3) { S.count = c; g.sfx('tick', { p: 1 + (3 - c) * 0.2 }); }
      } else if (S.count > 0) { S.count = 0; }
      // ליווי
      const back = S.song.back;
      while (S.next < back.length && back[S.next].t <= st) {
        if (!S.over && st - back[S.next].t < 0.1) playBack(g, back[S.next], S.def);
        S.next++;
      }
      if (!S.over) {
        // לחיצות
        for (let l = 0; l < NL; l++) if (KEYS[l].some(k => g.hit(k))) press(g, l);
        // פספוסים
        const notes = S.song.notes;
        for (let i = S.first; i < notes.length; i++) {
          const n = notes[i];
          if (n.t - st > 0) break;
          if (!n.j && st - n.t > WIN.ok) judge(g, n, 'miss');
        }
        while (S.first < notes.length && notes[S.first].j && st - notes[S.first].t > 0.5) S.first++;
        if (g.diff > 0 && S.energy <= 0) finish(g, true);
        else if (st > S.song.len + 0.4) finish(g, false);
      }
      const b = g.getBest();
      g.hud([['♪', g.t('song' + (SONGS.indexOf(songOf(g)) + 1))], [g.t('score'), g.score], [g.t('combo'), S.combo], [g.t('best'), b === null ? '—' : Math.max(b, g.score)]]);
    },

    onPointer(g, type, p) {
      if (type !== 'down') return;
      if (p.x < LX - 30 || p.x > LX + LW * NL + 30) return;
      const lane = Math.max(0, Math.min(NL - 1, Math.floor((p.x - LX) / LW)));
      press(g, lane);
    },

    // בוט לבדיקות: לוחץ בנתיב הנכון עם טעות תזמון קטנה, ולפעמים מפספס
    bot(g) {
      const S = g.s, st = songTime(g);
      if (S.over) return;
      const notes = S.song.notes;
      for (let i = S.first; i < notes.length; i++) {
        const n = notes[i];
        if (n.t - st > 0.2) break;
        if (n.j) continue;
        if (!S.botErr.has(n)) S.botErr.set(n, Math.random() < 0.06 ? 9 : g.rnd(-0.06, 0.07));
        if (st >= n.t + S.botErr.get(n)) { S.botErr.set(n, 99); press(g, n.lane); }
      }
    },

    draw(g, ctx) {
      const S = g.s, song = S.def;
      const t = g.demo ? performance.now() / 1000 : g.time;
      const st = g.demo ? (t % 20) : songTime(g);
      const beat = S.song.beat, ph = st >= 0 ? (st / beat) % 1 : 0, beatPh = Math.pow(1 - ph, 3);
      drawStage(g, ctx, song, t, beatPh, S.energy);
      drawDancer(g, ctx, 118, 470, beatPh, t - S.moodT < 0.6 ? S.mood : 0, LANE_COL[(Math.floor(Math.max(0, st) / beat)) % 4][0]);
      // רמקול
      ctx.save(); ctx.translate(690, 440);
      ctx.fillStyle = '#1d1430'; g.rr(ctx, -42, -70, 84, 140, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 2; ctx.stroke();
      for (const [cy, r] of [[-34, 18], [22, 30]]) {
        ctx.fillStyle = '#0b0714'; ctx.beginPath(); ctx.arc(0, cy, r + 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3a2c5c'; ctx.beginPath(); ctx.arc(0, cy, r * (0.85 + beatPh * 0.15), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7a62b8'; ctx.beginPath(); ctx.arc(0, cy, r * 0.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      const speed = SPEED[g.diff];
      drawLanes(g, ctx, S, t, st, speed, beat);
      // התקדמות ואנרגיה
      const prog = Math.max(0, Math.min(1, st / S.song.len));
      ctx.fillStyle = 'rgba(255,255,255,.12)'; g.rr(ctx, LX, 8, LW * NL, 8, 4); ctx.fill();
      ctx.fillStyle = song.sky[1]; g.rr(ctx, LX, 8, LW * NL * prog, 8, 4); ctx.fill();
      const ex = LX + LW * NL + 22;
      ctx.fillStyle = 'rgba(255,255,255,.12)'; g.rr(ctx, ex, 120, 14, 300, 7); ctx.fill();
      const eh = 300 * S.energy;
      ctx.fillStyle = S.energy < 0.25 ? '#ff4d6d' : S.energy < 0.5 ? '#ffd84d' : '#6dff9e';
      g.rr(ctx, ex, 420 - eh, 14, eh, 7); ctx.fill();
      g.text(ctx, '⚡', ex + 7, 104, { size: 18 });
      // רצף ושיפוט
      if (S.combo >= 5) g.text(ctx, String(S.combo), LX + LW * 2, 190, { size: 64, weight: 900, color: 'rgba(255,255,255,.22)' });
      const jt = S.judgeTxt;
      if (jt && g.time - jt.t < 0.6) {
        const k = (g.time - jt.t) / 0.6;
        const col = { perfect: '#fff27a', good: '#6dff9e', ok: '#4fe0ff', miss: '#ff6b8a' }[jt.k];
        g.text(ctx, g.t(jt.k), LX + LW * 2, HIT_Y - 90 - k * 20, { size: 34 * (1 + (1 - k) * 0.2), weight: 900, color: col, stroke: 'rgba(0,0,0,.6)', strokeW: 6, alpha: 1 - k * k });
      }
      if (!g.demo && st < 0) {
        const c = Math.ceil(-st / (LEAD / 3));
        g.text(ctx, c > 0 ? String(c) : '', LX + LW * 2, 300, { size: 110, weight: 900, color: '#ffffff', stroke: song.sky[1], strokeW: 8, alpha: 0.9 });
      }
    },

    cover(ctx, w, h, k) {
      ctx.save(); ctx.scale(w / W, h / H);
      const S = { song: buildSong(SONGS[3], 1), press: [-9, 0.9, -9, 1], ring: [null, { t: 0.95, kind: 'perfect' }], first: 0, energy: 0.8 };
      drawStage(k, ctx, SONGS[3], 2.3, 0.8, 1);
      drawDancer(k, ctx, 118, 470, 0.7, 1, '#ff5fa2');
      ctx.fillStyle = '#1d1430'; k.rr(ctx, 648, 370, 84, 140, 12); ctx.fill();
      for (const [cy, r] of [[406, 18], [462, 30]]) { ctx.fillStyle = '#3a2c5c'; ctx.beginPath(); ctx.arc(690, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#7a62b8'; ctx.beginPath(); ctx.arc(690, cy, r * 0.3, 0, Math.PI * 2); ctx.fill(); }
      for (const n of S.song.notes) if (n.t < 3.0) n.j = 'perfect';
      drawLanes(k, ctx, S, 1, 3.05, 360, S.song.beat);
      // תווים מעופפים ונוצצים
      for (let i = 0; i < 18; i++) {
        const a = i / 18 * Math.PI * 2;
        ctx.fillStyle = LANE_COL[i % 4][0];
        ctx.beginPath(); ctx.arc(LX + LW * 1.5 + Math.cos(a) * 60, HIT_Y + Math.sin(a) * 26, 4, 0, Math.PI * 2); ctx.fill();
      }
      for (const [x, y, s, c] of [[90, 120, 1.2, 0], [700, 150, 1, 1], [620, 260, 0.8, 2], [170, 260, 0.9, 3]]) {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = LANE_COL[c][0];
        ctx.beginPath(); ctx.ellipse(0, 20, 12, 9, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(9, -20, 5, 40); ctx.beginPath(); ctx.moveTo(14, -20); ctx.quadraticCurveTo(34, -10, 26, 6); ctx.lineTo(14, -6); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    },
  });
})();
