// ============================================================
//  ריצת ה-100 — משחק 2D של URotation (המנוע: g2d/kit.js)
//  לוחצים לסירוגין על שני מקשים כדי לרוץ, קופצים מעל משוכות.
//  רצים ממוחשבים, שיא אישי, ושני שחקנים על אותה מקלדת.
// ============================================================
(function () {
  const W = 800, H = 600;
  const PX = 46;                         // פיקסלים למטר
  const RACE = 100;
  const LANE_Y = [344, 416, 488, 560];   // קו הרגליים בכל מסלול
  const HURDLES = [13, 21.5, 30, 38.5, 47, 55.5, 64, 72.5, 81, 89.5];
  const AIR = 30;                        // פריימים באוויר בקפיצה
  // כוונון רמות לפי סימולציה מול ילד/ה שלוחץ/ת 6–9 פעמים בשנייה: בקל ילד רגיל מנצח ברוב המרוצים, בבינוני בערך חצי, בקשה צריך להתאמץ
  const CPU_V = [[6.6, 6.9, 7.2], [7.2, 7.5, 7.75], [7.85, 8.05, 8.3]];   // מהירות שיא של הרצים הממוחשבים
  const CPU_HJ = [0.7, 0.82, 0.88];     // סיכוי לקפיצה מושלמת
  const CPU_REACT = [0.4, 0.28, 0.18];   // זמן תגובה ליריית הזינוק (שניות)
  const CPU_SLIP = [0.12, 0.06, 0.02];   // סיכוי בכל שנייה למעידה קטנה בריצה
  // ---------- הרצים הממוחשבים רצים כמו בני אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) ----------
  // כל רץ הוא בן אדם: קל = מתחילים, בינוני = אנשים רגילים, קשה = גיימרים חזקים (HumanBot.Human.SKILLS), וכל אחד
  // בקצב משלו (pace). הוא עושה מה שהשחקן עושה: מגיב ליריית הזינוק בזמן של אדם (answerAt), לוחץ על הרגל הבאה
  // פעם בכמה תיקונים (loop — מתחיל לאט יותר), לפעמים לוחץ פעמיים על אותה רגל (נפילת קשב), ורואה את המשוכה
  // כמו שהיא הייתה לפני רגע (sees; רק שחקן טוב מקדים — expects), ולכן מתחיל קופץ קצת מאוחר.
  // אותו "בן אדם" ברמה 0.6 רץ בשבילך בבדיקות (bot) — כך נמדד האיזון.
  const TAP = 1.35;      // כמה תיקונים (loop) בין לחיצה ללחיצה (אדם רגיל: בערך 7 לחיצות בשנייה)
  const SLIP = 0.3;      // איזה חלק מנפילות הקשב הופך ללחיצה על אותה רגל
  const GAP = 0.3;       // ההבדל בקצב ההקשה בין הרמות קטן יותר מההבדל בתיקונים (1 = כל ההבדל, 0 = כולם באותו קצב)
  const EARLY = 0.1;     // שניות: כל אחד יודע שהמשוכה מתקרבת וקופץ קצת לפני "הרגע המושלם" (קופצים מוקדם מדי פחות כואב)
  const HB_ = () => window.HumanBot;
  const raceT = S => (S.rt != null ? S.rt : S.clock);   // פריימים מהיריה, גם אחרי שהשחקן סיים
  // מה בן אדם עושה עכשיו בריצה: { tap: 'L' | 'R' | null, jump: true/false }
  function humanRun(S, r, H) {
    const now = raceT(S) / 60, out = { tap: null, jump: false };
    if (r.fin != null) return out;
    if (r.go == null) r.go = H.answerAt(0, false);            // התגובה ליריית הזינוק
    if (now < r.go) return out;
    if (r.nextTap == null || now >= r.nextTap) {
      r.nextTap = now + TAP * 0.105 * Math.pow(H.loop / 0.105, GAP) * (0.8 + 0.4 * H.uniform());   // 0.105 = התיקון של אדם רגיל
      const wrong = r.last && H.uniform() < H.lapse * SLIP;
      out.tap = wrong ? r.last : r.last === 'L' ? 'R' : 'L';
    }
    // משוכות: התמונה שלו של המרחק למשוכה הבאה
    const h = S.hs.find(hh => hh.m > r.d && !hh.down[r.lane]);
    if (!h || r.air > 0 || r.stumble > 0) { if (!h) r.seenH = null; return out; }
    if (!r.tr) r.tr = new (HB_().Trail)();
    if (r.seenH !== h) { r.seenH = h; r.tr.reset(); r.jumpAt = null; }
    r.tr.remember([h.m - r.d], now);
    if (r.jumpAt != null) { if (now >= r.jumpAt) { r.jumpAt = null; out.jump = true; } return out; }
    if (!H.loopDue(now)) return out;
    const dist = H.expects(r.tr, now, 30)[0];
    if (dist <= 0.25 + r.v * ((AIR / 2) / 60 + EARLY)) {
      if (H.uniform() < H.lapse) r.jumpAt = now + H.reaction();   // נפילת קשב: קופץ מאוחר
      else out.jump = true;
    }
    return out;
  }
  const LOOK = [
    { shirt: '#ff5d5d', shorts: '#2b2d42', skin: '#f2c299', hair: '#3b2a1d', band: '#ffe066' },
    { shirt: '#4dabf7', shorts: '#1b3a5c', skin: '#c68a5c', hair: '#1d1410', band: '#ffffff' },
    { shirt: '#51cf66', shorts: '#234d2c', skin: '#e8b48a', hair: '#9a5b2a', band: '#ff8fab' },
    { shirt: '#b197fc', shorts: '#3b2a66', skin: '#8d5b3c', hair: '#120c08', band: '#7dffb0' },
  ];
  const L_KEYS = { ArrowLeft: 'L', ArrowRight: 'R', KeyA: 'L', KeyD: 'R' };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const isH = g => g.mode === 'hurdles' || g.mode === '2ph';
  const is2 = g => g.mode === '2p' || g.mode === '2ph';
  let LIVE = null;

  function newRunner(lane, look, human, who) {
    return { lane, look, human, who, d: 0, v: 0, last: null, steps: 0, air: 0, stumble: 0, fin: null, phase: Math.random() * 6, vmax: 0, hj: 1, nextH: 0, hitH: 0, false: 0, tapT: [] };
  }

  function newState(g) {
    const R = [];
    if (is2(g)) {
      R.push(newRunner(1, 0, true, 0), newRunner(2, 1, true, 1));
      const cv = CPU_V[1];
      const lv = { hj: CPU_HJ[1], react: CPU_REACT[1], slip: CPU_SLIP[1] };
      R.push(Object.assign(newRunner(0, 2, false), lv, { vmax: cv[0] }), Object.assign(newRunner(3, 3, false), lv, { vmax: cv[2] - 0.3 }));
    } else {
      R.push(newRunner(1, 0, true, 0));
      const cv = CPU_V[g.diff] || CPU_V[1];
      const order = GK.U.shuffle([0, 1, 2]);
      const d = CPU_V[g.diff] ? g.diff : 1;
      [0, 2, 3].forEach((lane, i) => R.push(Object.assign(newRunner(lane, i + 1, false), { vmax: cv[order[i]], hj: CPU_HJ[d], react: CPU_REACT[d] * (0.8 + Math.random() * 0.4), slip: CPU_SLIP[d] })));
    }
    const HB = HB_();
    if (HB) for (const r of R) if (!r.human) r.H = new HB.Human(HB.Human.SKILLS[is2(g) || !CPU_V[g.diff] ? 1 : g.diff]);
    for (const r of R) r.d = 0;
    const hs = isH(g) ? HURDLES.map(m => ({ m, down: [0, 0, 0, 0], ang: [0, 0, 0, 0] })) : [];
    return { R, hs, t: 0, phase: 'ready', cd: 0, clock: 0, cam: 0, crowd: [], done: false, placeN: 0, flash: 0 };
  }

  // ----- צעדים וקפיצות -----
  function step(g, S, r, foot) {
    if (r.fin != null && r.d > RACE + 3) return;
    if (S.phase !== 'run') {
      if (S.phase === 'set' || S.phase === 'marks') { if (!r.false) { r.false = 40; g.sfx('error'); g.float(laneX(S, r), LANE_Y[r.lane] - 110, g.t('early'), { color: '#ff8a8a', size: 22 }); } }
      return;
    }
    if (r.stumble > 0) return;
    if (r.last === foot) { r.v *= 0.9; r.wrong = 10; return; }   // אותה רגל פעמיים — מאט
    r.last = foot; r.steps++;
    const a = 0.92 * (1 - r.v / 13.5);
    r.v += Math.max(0.05, a) * (r.air > 0 ? 0.3 : 1);
    if (r.human && r.steps % 2 === 0) g.sfx('tick', { p: 0.6 + r.v * 0.05 });
  }
  function jump(g, S, r) {
    if (S.phase !== 'run' || r.air > 0 || r.stumble > 0 || r.fin != null) return;
    r.air = AIR;
    g.sfx('jump', { p: 0.9 });
  }
  function moveRunner(g, S, r, idx) {
    if (r.false > 0) r.false--;
    if (r.wrong > 0) r.wrong--;
    if (S.phase !== 'run' && S.phase !== 'end') return;
    if (!r.human) cpuThink(g, S, r);
    if (r.stumble > 0) { r.stumble--; r.v *= 0.96; }
    r.v *= r.air > 0 ? 0.998 : 0.9952;
    if (r.fin != null) r.v *= 0.95;
    const prev = r.d;
    r.d += r.v / 60;
    r.phase += r.v * 0.045 + (r.v > 0.2 ? 0.02 : 0);
    if (r.air > 0) r.air--;
    // משוכות
    for (const h of S.hs) {
      if (h.down[r.lane]) continue;
      if (prev < h.m - 0.25 && r.d >= h.m - 0.25) {
        if (r.air > 4 && r.air < AIR - 2) {   // מעל המשוכה
          if (r.human) { r.v += 0.15; }
        } else {
          h.down[r.lane] = 1;
          r.stumble = 24; r.v *= 0.5; r.hitH++;
          const x = (h.m - S.cam) * PX + 120;
          if (r.human || Math.abs(x - W / 2) < W) {
            g.sfx('break', { p: 0.8 }); if (r.human) g.shake(4);
            g.burst(x, LANE_Y[r.lane] - 20, { n: 10, color: ['#ffffff', '#ff6b6b'], speed: 3, life: 26 });
          }
        }
      }
    }
    if (r.fin == null && r.d >= RACE) {
      r.fin = raceT(S) / 60 - ((r.d - RACE) / Math.max(0.1, r.v));
      r.place = ++S.placeN;
      if (r.human) {
        g.sfx(r.place === 1 ? 'win' : 'score');
        g.burst(laneX(S, r), LANE_Y[r.lane] - 50, { n: 30, color: [LOOK[r.look].shirt, '#ffd166', '#ffffff'], speed: 4, life: 40 });
        g.float(laneX(S, r), LANE_Y[r.lane] - 110, r.fin.toFixed(2), { color: '#ffd166', size: 30 });
      }
    }
  }
  function cpuThink(g, S, r) {
    if (r.H) {   // בן אדם: לוחץ על הרגליים וקופץ דרך אותם step ו-jump של השחקן
      const a = humanRun(S, r, r.H);
      if (a.tap) step(g, S, r, a.tap);
      if (a.jump) jump(g, S, r);
      return;
    }
    if (r.fin != null || r.stumble > 0) return;
    if (S.clock < r.react * 60) return;                                   // עוד לא הגיב ליריה
    if (r.v > 3 && Math.random() < r.slip / 60) { r.stumble = 10; return; }   // מעידה קטנה
    // מאיצים בהתחלה ושומרים קצב עם רעש קטן
    const target = r.vmax * (0.97 + 0.05 * Math.sin(S.clock * 0.03 + r.lane));
    if (r.v < target) r.v += ((target - r.v) * 0.035 + 0.02) * (r.air > 0 ? 0.3 : 1);   // באוויר מאיצים פחות, כמו השחקן
    const h = S.hs.find(hh => hh.m > r.d && !hh.down[r.lane]);
    if (h && r.air <= 0) {
      if (r.plan == null) r.plan = Math.random() < r.hj ? 0 : (Math.random() < 0.5 ? -1 : 1);
      const ideal = h.m - 0.25 - r.v * (AIR / 2) / 60;   // לקפוץ כך שאמצע הקפיצה מעל המשוכה
      const at = ideal + r.plan * 1.6;
      if (r.d >= at) { r.air = AIR; r.plan = null; }
    }
  }

  function laneX(S, r) { return (r.d - S.cam) * PX + 120; }

  function finishCheck(g, S) {
    const humans = S.R.filter(r => r.human);
    if (S.phase !== 'run' || !humans.every(r => r.fin != null)) return;
    S.phase = 'end';
    g.after(1.6, () => {
      if (g.s !== S) return;
      const others = S.R.filter(r => !r.human);
      for (const o of others) if (o.fin == null) o.fin = raceT(S) / 60 + (RACE - o.d) / Math.max(1, o.H ? Math.max(o.v, o.d / Math.max(1, raceT(S) / 60)) : o.vmax);   // מי שעוד רץ — לפי הקצב שלו
      const all = S.R.slice().sort((a, b) => a.fin - b.fin);
      if (is2(g)) {
        const [a, b] = humans;
        const wName = g.t(a.fin <= b.fin ? 'p1' : 'p2');
        g.end({ winner: wName, score: null, text: g.t('p1') + ': ' + a.fin.toFixed(2) + ' · ' + g.t('p2') + ': ' + b.fin.toFixed(2) });
      } else {
        const me = humans[0], place = all.indexOf(me) + 1;
        const time = Math.round(me.fin * 100);
        g.end({ result: place === 1 ? 'win' : 'lose', title: g.t('placeT', { n: place }), score: time, scoreLabel: g.t('time'), text: me.hitH ? g.t('hitN', { n: me.hitH }) : g.t(place === 1 ? 'champ' : 'tryAgain'), sound: place === 1 ? 'win' : 'score' });
      }
    });
  }

  // ================= ציור =================
  function drawStadium(g, ctx, cam, t, crowdJump) {
    const sky = ctx.createLinearGradient(0, 0, 0, 120);
    sky.addColorStop(0, '#5aa9ff'); sky.addColorStop(1, '#a8d8ff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 120);
    // יציעים
    const off = -(cam * PX * 0.35) % 40;
    ctx.fillStyle = '#3c4a66'; ctx.fillRect(0, 60, W, 160);
    for (let row = 0; row < 7; row++) {
      ctx.fillStyle = row % 2 ? '#47577a' : '#40506f';
      ctx.fillRect(0, 66 + row * 21, W, 19);
      for (let i = -1; i < 22; i++) {
        const x = off + i * 40 + (row % 2) * 20, seed = (i * 7 + row * 13 + Math.floor((cam * PX * 0.35) / 40)) & 255;
        const col = ['#ff6b6b', '#ffd166', '#4dabf7', '#51cf66', '#f783ac', '#ffffff', '#ff922b'][seed % 7];
        const jy = crowdJump ? Math.abs(Math.sin(t * 9 + i + row)) * 4 : Math.sin(t * 2 + i * 1.7 + row) * 1;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(x, 76 + row * 21 - jy, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(x - 6, 80 + row * 21 - jy, 12, 6);
      }
    }
    // קיר פרסומות צבעוני (בלי מילים)
    const off2 = -(cam * PX * 0.8) % 160;
    for (let i = -1; i < 7; i++) {
      const x = off2 + i * 160;
      g.rr(ctx, x + 4, 218, 152, 34, 6);
      ctx.fillStyle = ['#ff6b6b', '#1c7ed6', '#fcc419', '#37b24d'][((i + Math.floor(cam * PX * 0.8 / 160)) % 4 + 4) % 4]; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.arc(x + 34, 235, 10, 0, Math.PI * 2); ctx.fill();
      g.rr(ctx, x + 54, 229, 84, 12, 6); ctx.fill();
    }
    // דשא ומסלול
    ctx.fillStyle = '#4caf50'; ctx.fillRect(0, 252, W, 22);
    const tr = ctx.createLinearGradient(0, 274, 0, H);
    tr.addColorStop(0, '#d8643f'); tr.addColorStop(1, '#c4512e');
    ctx.fillStyle = tr; ctx.fillRect(0, 274, W, H - 274);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3;
    for (const y of [278, 354, 426, 498, 570]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // סימני מרחק
    const m0 = Math.floor(cam / 10) * 10;
    for (let m = m0 - 10; m <= m0 + 30; m += 10) {
      if (m <= 0 || m >= RACE) continue;
      const x = (m - cam) * PX + 120;
      if (x < -40 || x > W + 40) continue;
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, 278); ctx.lineTo(x, 570); ctx.stroke();
      g.rr(ctx, x - 22, 256, 44, 18, 5); ctx.fillStyle = '#fff'; ctx.fill();
      g.text(ctx, m + 'm', x, 266, { size: 13, color: '#c4512e', weight: 900 });
    }
    // קו זינוק וקו סיום
    for (const m of [0, RACE]) {
      const x = (m - cam) * PX + 120;
      if (x < -40 || x > W + 40) continue;
      if (m === 0) { ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, 278, 6, 292); }
      else {
        for (let y = 278; y < 570; y += 12) for (let k = 0; k < 2; k++) { ctx.fillStyle = ((y / 12 + k) | 0) % 2 ? '#222' : '#fff'; ctx.fillRect(x - 6 + k * 6, y, 6, 12); }
        // שער סיום
        ctx.fillStyle = '#e03131'; ctx.fillRect(x - 4, 150, 8, 128);
        g.rr(ctx, x - 70, 132, 140, 28, 8); ctx.fillStyle = '#e03131'; ctx.fill();
        g.text(ctx, g.t ? g.t('finish') : 'FINISH', x, 147, { size: 16, color: '#fff' });
      }
    }
  }

  function drawHurdle(ctx, x, y, down, ang) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.ellipse(0, 2, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (down) ctx.rotate(-1.35 * Math.min(1, ang));
    ctx.strokeStyle = '#495057'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-10, -46); ctx.moveTo(14, 0); ctx.lineTo(10, -46); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-6, 0); ctx.moveTo(6, 0); ctx.lineTo(18, 0); ctx.stroke();
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#e03131'; ctx.fillRect(-16 + i * 8, -54, 8, 10); }
    ctx.restore();
  }

  function drawRunner(ctx, x, y, look, ph, o) {
    o = o || {};
    const L = LOOK[look], sc = o.sc || 1, air = o.air || 0, stum = o.stumble || 0, still = o.still;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(0, 2, 22 * sc - air * 0.1, 5 * sc, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, -air);
    ctx.scale(sc, sc);
    if (stum) ctx.rotate(Math.sin(stum * 0.5) * 0.25 + 0.2);
    const lean = still ? 0 : 0.18;
    const sw = still ? 0 : Math.sin(ph), sw2 = still ? 0 : Math.cos(ph);
    const hipY = -38 + (still ? 0 : Math.abs(sw2) * -3);
    const leg = (s, back) => {
      const th = (air ? (back ? -0.9 : 0.9) : s * 0.9) + lean;
      const kx = Math.sin(th) * 18, ky = hipY + Math.cos(th) * 18;
      const shin = th - (air ? 1.2 : (s > 0 ? 0.2 : 1.1 + s * 0.4));
      const fx = kx + Math.sin(shin) * 18, fy = ky + Math.cos(shin) * 18;
      ctx.strokeStyle = back ? L.shorts : L.skin; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.strokeStyle = back ? shade(L.skin) : L.skin;
      ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.fillStyle = back ? '#868e96' : '#f8f9fa';
      ctx.beginPath(); ctx.ellipse(fx + 4, fy + 1, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    };
    const arm = (s, back) => {
      const th = -s * 1.1;
      const ex = Math.sin(th) * 13, ey = -62 + Math.cos(th) * 13;
      const fx = ex + Math.sin(th + 1.4) * 12, fy = ey + Math.cos(th + 1.4) * 12 - 6;
      ctx.strokeStyle = back ? shade(L.skin) : L.skin; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(4, -62); ctx.lineTo(ex + 4, ey); ctx.lineTo(fx + 4, fy); ctx.stroke();
    };
    arm(sw, true); leg(-sw, true);
    // גוף
    ctx.save(); ctx.rotate(lean);
    ctx.fillStyle = L.shorts; GK.U.rr(ctx, -9, hipY - 6, 18, 12, 4); ctx.fill();
    ctx.fillStyle = L.shirt; GK.U.rr(ctx, -10, -70, 20, 32, 7); ctx.fill();
    ctx.fillStyle = '#fff'; GK.U.rr(ctx, -6, -62, 12, 10, 2); ctx.fill();
    ctx.fillStyle = L.shirt; ctx.font = '800 8px Arial'; ctx.textAlign = 'center'; ctx.fillText(String(o.num || 1), 0, -54);
    // ראש
    ctx.fillStyle = L.skin; ctx.beginPath(); ctx.arc(3, -82, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = L.hair; ctx.beginPath(); ctx.arc(1, -85, 10, Math.PI * 0.9, Math.PI * 2.05); ctx.fill();
    ctx.fillStyle = L.band; ctx.fillRect(-7, -88, 20, 4);
    ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(8, -82, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(8, -77, 3, 0.2, Math.PI * 0.8); ctx.stroke();
    ctx.restore();
    leg(sw, false); arm(-sw, false);
    ctx.restore();
  }
  const shade = c => GK.U.shade(c, -0.25);

  function drawScene(g, ctx, S) {
    const t = S.t / 60;
    drawStadium(g, ctx, S.cam, t, S.phase === 'end');
    // מסלול אחרי מסלול, מאחור לפנים
    const byLane = S.R.slice().sort((a, b) => a.lane - b.lane);
    for (const r of byLane) {
      for (const h of S.hs) {
        const x = (h.m - S.cam) * PX + 120;
        if (x < -40 || x > W + 40) continue;
        if (h.down[r.lane] && h.ang[r.lane] < 1) h.ang[r.lane] = Math.min(1, h.ang[r.lane] + 0.12);
        drawHurdle(ctx, x, LANE_Y[r.lane] - 4, h.down[r.lane], h.ang[r.lane]);
      }
      const x = laneX(S, r);
      const air = r.air > 0 ? Math.sin((1 - r.air / AIR) * Math.PI) * 48 : 0;
      if (x > -60 && x < W + 60) {
        drawRunner(ctx, x, LANE_Y[r.lane] - 4, r.look, r.phase, { air, stumble: r.stumble, still: S.phase !== 'run' && S.phase !== 'end' || r.v < 0.15, num: r.lane + 1 });
        if (r.human) {
          const lbl = is2(g) ? g.t(r.who ? 'p2' : 'p1') : g.t('you');
          g.text(ctx, '▼ ' + lbl, x + 2, LANE_Y[r.lane] - 112 - air, { size: 15, color: LOOK[r.look].band === '#ffffff' ? '#e7f5ff' : '#fff3bf', stroke: 'rgba(0,0,0,.55)', strokeW: 4 });
          if (r.wrong > 0) g.text(ctx, g.t('alt'), x, LANE_Y[r.lane] - 132 - air, { size: 14, color: '#ffc9c9', stroke: 'rgba(0,0,0,.5)', strokeW: 4 });
        }
      } else if (r.human || x > W) {
        // חץ לרץ שמחוץ למסך
        const left = x < 0, ax = left ? 18 : W - 18, ay = LANE_Y[r.lane] - 40;
        ctx.fillStyle = LOOK[r.look].shirt;
        ctx.beginPath(); ctx.moveTo(ax + (left ? -10 : 10), ay); ctx.lineTo(ax + (left ? 6 : -6), ay - 10); ctx.lineTo(ax + (left ? 6 : -6), ay + 10); ctx.fill();
        g.text(ctx, Math.round(Math.abs(r.d - (S.cam + (left ? -120 / PX : (W - 120) / PX)))) + 'm', ax + (left ? 26 : -30), ay, { size: 13, color: '#fff', stroke: 'rgba(0,0,0,.5)', strokeW: 3 });
      }
    }
    // זינוק
    if (S.phase === 'marks' || S.phase === 'set') g.text(ctx, g.t(S.phase === 'marks' ? 'marks' : 'set'), W / 2, 190, { size: 46, color: '#fff', stroke: 'rgba(0,0,0,.55)', strokeW: 8 });
    if (S.phase === 'ready') g.text(ctx, g.t(is2(g) ? 'ready2' : g.touch ? 'readyT' : 'ready1'), W / 2, 190, { size: 26, color: '#fff', stroke: 'rgba(0,0,0,.6)', strokeW: 6, maxW: W - 40, alpha: 0.75 + 0.25 * Math.sin(t * 5) });
    if (S.phase === 'run' && S.clock < 50) g.text(ctx, g.t('go'), W / 2, 190, { size: 70 + S.clock * 0.6, color: '#ffe066', stroke: 'rgba(0,0,0,.6)', strokeW: 8, alpha: 1 - S.clock / 50 });
    // שעון
    g.rr(ctx, W / 2 - 70, 8, 140, 40, 12); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fill();
    g.text(ctx, (S.clock / 60).toFixed(2), W / 2, 29, { size: 26, color: '#ffe066', weight: 900 });
    // מד מהירות של השחקנים
    S.R.filter(r => r.human).forEach((r, i) => {
      const x = is2(g) ? (i ? W - 180 : 20) : 20, y = 12;
      g.rr(ctx, x, y, 160, 16, 8); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fill();
      g.rr(ctx, x + 2, y + 2, 156 * clamp(r.v / 11, 0, 1), 12, 6); ctx.fillStyle = LOOK[r.look].shirt; ctx.fill();
      g.text(ctx, '⚡', x + 172, y + 8, { size: 14 });
    });
  }

  // ================= טקסטים =================
  const TXT = {
    he: { title: 'ריצת ה-100', help: ['לחץ לסירוגין ← ו-→ (או A ו-D) כדי לרוץ — כמה שיותר מהר!', 'אותו מקש פעמיים ברצף מאט אותך', 'במשוכות: ↑ או רווח (או W) — קפיצה. קפוץ קצת לפני המשוכה', 'אל תלחץ לפני "צא!" — זה זינוק מוקדם', '2 שחקנים: שחקן 1 — A, D ו-W · שחקן 2 — ←, → ו-↑'], helpTouch: ['לחץ לסירוגין על L ו-R כדי לרוץ — כמה שיותר מהר!', 'אותו כפתור פעמיים ברצף מאט אותך', 'במשוכות: ⤒ — קפיצה. קפוץ קצת לפני המשוכה', '2 שחקנים: כל שחקן מקיש על חצי המסך שלו, ולמעלה — קפיצה'], m_run: '100 מטר', m_hur: '100 מטר משוכות', m_2p: '2 שחקנים · ריצה', m_2ph: '2 שחקנים · משוכות', marks: 'לעמדות…', set: 'היכון…', ready1: 'לחץ רווח או Enter כדי להתחיל', readyT: 'גע במסך כדי להתחיל', ready2: 'לחצו רווח או געו במסך כדי להתחיל', early: 'זינוק מוקדם!', finish: 'סיום', you: 'אתה', alt: 'לסירוגין!', placeT: 'מקום {n}!', hitN: 'פגעת ב-{n} משוכות', champ: 'אלוף המסלול!', tryAgain: 'עוד קצת מהירות וזה שלך!' },
    en: { title: 'Sprint 100', help: ['Alternate ← and → (or A and D) to run — as fast as you can!', 'The same key twice in a row slows you down', 'Hurdles: ↑ or Space (or W) — jump. Jump a little before the hurdle', 'Don’t press before “Go!” — that’s a false start', '2 players: player 1 — A, D and W · player 2 — ←, → and ↑'], helpTouch: ['Tap L and R one after the other to run — as fast as you can!', 'The same button twice in a row slows you down', 'Hurdles: ⤒ — jump. Jump a little before the hurdle', '2 players: each taps their half of the screen, top part — jump'], m_run: '100 meters', m_hur: '100 m hurdles', m_2p: '2 players · sprint', m_2ph: '2 players · hurdles', marks: 'On your marks…', set: 'Set…', ready1: 'Press Space or Enter to start', readyT: 'Touch the screen to start', ready2: 'Press Space or touch the screen to start', early: 'False start!', finish: 'FINISH', you: 'You', alt: 'Alternate!', placeT: 'Place {n}!', hitN: 'You hit {n} hurdles', champ: 'Track champion!', tryAgain: 'A bit more speed and it’s yours!' },
    ar: { title: 'سباق المئة', help: ['اضغط ← و → بالتناوب (أو A و D) لتركض — بأسرع ما يمكن!', 'نفس المفتاح مرتين متتاليتين يبطئك', 'في الحواجز: ↑ أو المسافة (أو W) — قفزة. اقفز قبل الحاجز بقليل', 'لا تضغط قبل "انطلق!" — هذه انطلاقة خاطئة', 'لاعبان: اللاعب 1 — A و D و W · اللاعب 2 — ← و → و ↑'], helpTouch: ['اضغط L و R بالتناوب لتركض — بأسرع ما يمكن!', 'نفس الزر مرتين متتاليتين يبطئك', 'في الحواجز: ⤒ — قفزة. اقفز قبل الحاجز بقليل', 'لاعبان: كل لاعب ينقر نصف الشاشة الخاص به، والجزء العلوي — قفزة'], m_run: '100 متر', m_hur: '100 م حواجز', m_2p: 'لاعبان · ركض', m_2ph: 'لاعبان · حواجز', marks: 'خذوا أماكنكم…', set: 'استعداد…', ready1: 'اضغط المسافة أو Enter للبدء', readyT: 'المس الشاشة للبدء', ready2: 'اضغطوا المسافة أو المسوا الشاشة للبدء', early: 'انطلاقة خاطئة!', finish: 'النهاية', you: 'أنت', alt: 'بالتناوب!', placeT: 'المركز {n}!', hitN: 'أصبت {n} حواجز', champ: 'بطل المضمار!', tryAgain: 'قليل من السرعة بعد وتفوز!' },
    es: { title: 'Carrera de 100', help: ['Alterna ← y → (o A y D) para correr, ¡lo más rápido posible!', 'La misma tecla dos veces seguidas te frena', 'Vallas: ↑ o Espacio (o W) — saltar. Salta un poco antes de la valla', 'No pulses antes de «¡Ya!»: sería salida en falso', '2 jugadores: jugador 1 — A, D y W · jugador 2 — ←, → y ↑'], helpTouch: ['Toca L y R alternando para correr, ¡lo más rápido posible!', 'El mismo botón dos veces seguidas te frena', 'Vallas: ⤒ — saltar. Salta un poco antes de la valla', '2 jugadores: cada uno toca su mitad de la pantalla; arriba — saltar'], m_run: '100 metros', m_hur: '100 m vallas', m_2p: '2 jugadores · carrera', m_2ph: '2 jugadores · vallas', marks: 'En sus marcas…', set: 'Listos…', ready1: 'Pulsa Espacio o Enter para empezar', readyT: 'Toca la pantalla para empezar', ready2: 'Pulsad Espacio o tocad la pantalla para empezar', early: '¡Salida en falso!', finish: 'META', you: 'Tú', alt: '¡Alterna!', placeT: '¡Puesto {n}!', hitN: 'Tocaste {n} vallas', champ: '¡Campeón de la pista!', tryAgain: '¡Un poco más de velocidad y es tuyo!' },
    fr: { title: 'Sprint 100', help: ['Alterne ← et → (ou A et D) pour courir, le plus vite possible !', 'La même touche deux fois de suite te ralentit', 'Haies : ↑ ou Espace (ou W) — sauter. Saute un peu avant la haie', 'N’appuie pas avant « Partez ! » : ce serait un faux départ', '2 joueurs : joueur 1 — A, D et W · joueur 2 — ←, → et ↑'], helpTouch: ['Touche L et R en alternance pour courir, le plus vite possible !', 'Le même bouton deux fois de suite te ralentit', 'Haies : ⤒ — sauter. Saute un peu avant la haie', '2 joueurs : chacun touche sa moitié de l’écran ; en haut — sauter'], m_run: '100 mètres', m_hur: '100 m haies', m_2p: '2 joueurs · sprint', m_2ph: '2 joueurs · haies', marks: 'À vos marques…', set: 'Prêts…', ready1: 'Appuie sur Espace ou Entrée pour commencer', readyT: "Touche l'écran pour commencer", ready2: "Appuyez sur Espace ou touchez l'écran pour commencer", early: 'Faux départ !', finish: 'ARRIVÉE', you: 'Toi', alt: 'Alterne !', placeT: '{n}e place !', hitN: 'Tu as touché {n} haies', champ: 'Champion de la piste !', tryAgain: 'Encore un peu de vitesse et c’est gagné !' },
    pt: { title: 'Corrida dos 100', help: ['Alterne ← e → (ou A e D) para correr, o mais rápido possível!', 'A mesma tecla duas vezes seguidas te deixa mais lento', 'Barreiras: ↑ ou Espaço (ou W) — pular. Pule um pouco antes da barreira', 'Não aperte antes do “Já!” — é largada queimada', '2 jogadores: jogador 1 — A, D e W · jogador 2 — ←, → e ↑'], helpTouch: ['Toque L e R alternando para correr, o mais rápido possível!', 'O mesmo botão duas vezes seguidas te deixa mais lento', 'Barreiras: ⤒ — pular. Pule um pouco antes da barreira', '2 jogadores: cada um toca a sua metade da tela; em cima — pular'], m_run: '100 metros', m_hur: '100 m com barreiras', m_2p: '2 jogadores · corrida', m_2ph: '2 jogadores · barreiras', marks: 'Em suas marcas…', set: 'Preparar…', ready1: 'Aperte Espaço ou Enter para começar', readyT: 'Toque na tela para começar', ready2: 'Apertem Espaço ou toquem na tela para começar', early: 'Largada queimada!', finish: 'CHEGADA', you: 'Você', alt: 'Alterne!', placeT: '{n}º lugar!', hitN: 'Você bateu em {n} barreiras', champ: 'Campeão da pista!', tryAgain: 'Mais um pouco de velocidade e é seu!' },
    ru: { title: 'Спринт 100', help: ['Нажимай ← и → по очереди (или A и D), чтобы бежать как можно быстрее!', 'Одна и та же клавиша два раза подряд замедляет', 'Барьеры: ↑ или Пробел (или W) — прыжок. Прыгай чуть раньше барьера', 'Не жми до «Вперёд!» — это фальстарт', '2 игрока: игрок 1 — A, D и W · игрок 2 — ←, → и ↑'], helpTouch: ['Нажимай L и R по очереди, чтобы бежать как можно быстрее!', 'Одна и та же кнопка два раза подряд замедляет', 'Барьеры: ⤒ — прыжок. Прыгай чуть раньше барьера', '2 игрока: каждый нажимает на свою половину экрана, вверху — прыжок'], m_run: '100 метров', m_hur: '100 м с барьерами', m_2p: '2 игрока · бег', m_2ph: '2 игрока · барьеры', marks: 'На старт…', set: 'Внимание…', ready1: 'Нажми Пробел или Enter, чтобы начать', readyT: 'Коснись экрана, чтобы начать', ready2: 'Нажмите Пробел или коснитесь экрана, чтобы начать', early: 'Фальстарт!', finish: 'ФИНИШ', you: 'Ты', alt: 'По очереди!', placeT: '{n}-е место!', hitN: 'Сбито барьеров: {n}', champ: 'Чемпион дорожки!', tryAgain: 'Ещё чуть-чуть быстрее — и победа твоя!' },
    de: { title: 'Sprint 100', help: ['Drück abwechselnd ← und → (oder A und D), um zu rennen – so schnell du kannst!', 'Dieselbe Taste zweimal hintereinander bremst dich', 'Hürden: ↑ oder Leertaste (oder W) — springen. Spring kurz vor der Hürde', 'Nicht vor „Los!“ drücken – das ist ein Fehlstart', '2 Spieler: Spieler 1 — A, D und W · Spieler 2 — ←, → und ↑'], helpTouch: ['Tippe abwechselnd L und R, um zu rennen – so schnell du kannst!', 'Dieselbe Taste zweimal hintereinander bremst dich', 'Hürden: ⤒ — springen. Spring kurz vor der Hürde', '2 Spieler: jeder tippt auf seine Bildschirmhälfte, oben — springen'], m_run: '100 Meter', m_hur: '100 m Hürden', m_2p: '2 Spieler · Sprint', m_2ph: '2 Spieler · Hürden', marks: 'Auf die Plätze…', set: 'Fertig…', ready1: 'Drück Leertaste oder Enter zum Start', readyT: 'Tippe auf den Bildschirm zum Start', ready2: 'Leertaste drücken oder auf den Bildschirm tippen zum Start', early: 'Fehlstart!', finish: 'ZIEL', you: 'Du', alt: 'Abwechseln!', placeT: 'Platz {n}!', hitN: 'Du hast {n} Hürden gerissen', champ: 'Bahn-Champion!', tryAgain: 'Noch etwas schneller und du gewinnst!' },
  };

  function startRace(g, S) {
    if (S.phase !== 'ready') return;
    S.phase = 'marks'; S.cd = 0;
    g.sfx('click');
  }

  GK.register('sprint-race', {
    w: W, h: H, bg: '#3c4a66', accent: '#ffe066',
    modes: [{ id: 'run', label: 'm_run' }, { id: 'hurdles', label: 'm_hur' }, { id: '2p', label: 'm_2p' }, { id: '2ph', label: 'm_2ph' }],
    diffs: true, diffModes: ['run', 'hurdles'], diffDefault: 1,
    get lowerIsBetter() { return true; },
    fmt: v => (v / 100).toFixed(2),
    touch: [['ArrowLeft', 'L'], ['ArrowRight', 'R'], null, ['ArrowUp', '⤒']],
    text: TXT,

    init(g) {
      LIVE = g;
      g.s = newState(g);
      if (g.demo) {
        const S = g.s;
        S.phase = 'run'; S.clock = 300; S.cam = 30;
        S.R.forEach((r, i) => { r.d = 34 + i * 1.3 - (i === 0 ? 0 : 1.5); r.v = 8; r.phase = i * 1.7; });
      }
    },

    step(g) {
      const S = g.s;
      S.t++;
      // קלט
      for (const c of g.hits) {
        if (S.phase === 'ready' && (c === 'Space' || c === 'Enter' || c === 'ArrowUp' || c === 'KeyW')) { startRace(g, S); continue; }
        const foot = L_KEYS[c];
        const hs = S.R.filter(r => r.human);
        if (is2(g)) {
          if (c === 'KeyA' || c === 'KeyD') step(g, S, hs[0], foot);
          else if (c === 'ArrowLeft' || c === 'ArrowRight') step(g, S, hs[1], foot);
          else if (c === 'KeyW') jump(g, S, hs[0]);
          else if (c === 'ArrowUp') jump(g, S, hs[1]);
        } else {
          if (foot) step(g, S, hs[0], foot);
          else if (c === 'ArrowUp' || c === 'KeyW' || c === 'Space') jump(g, S, hs[0]);
        }
      }
      // ספירה לזינוק
      if (S.phase === 'marks' || S.phase === 'set') {
        S.cd++;
        if (S.cd === 60) { S.phase = 'set'; g.sfx('tick', { p: 1.1 }); }
        if (S.phase === 'set' && S.cd >= 110 + (S.waitR || (S.waitR = 20 + Math.floor(Math.random() * 50)))) {
          S.phase = 'run'; S.clock = 0;
          g.sfx('shoot'); g.sfx('start'); g.flash('#ffffff', 0.2);
        }
      }
      if (S.phase === 'run' || S.phase === 'end') {
        if (S.phase === 'run') S.clock++;
        S.rt = S.phase === 'run' ? S.clock : raceT(S) + 1;   // זמן המרוץ ממשיך גם אחרי שסיימת (השעון על המסך נעצר)
        S.R.forEach((r, i) => moveRunner(g, S, r, i));
        finishCheck(g, S);
      }
      // מצלמה: אחרי השחקן (או המוביל מבין השניים)
      const hs = S.R.filter(r => r.human);
      const lead = Math.max(...hs.map(r => r.d)), trail = Math.min(...hs.map(r => r.d));
      let want = is2(g) ? Math.max(trail - 2, lead - (W - 220) / PX) : lead - 1;
      want = clamp(want, 0, RACE + 6);
      S.cam += (want - S.cam) * 0.15;
      // שורת מידע
      if (is2(g)) g.hud([[g.t('p1'), hs[0].fin != null ? hs[0].fin.toFixed(2) : hs[0].d.toFixed(0) + 'm', LOOK[0].shirt], [g.t('p2'), hs[1].fin != null ? hs[1].fin.toFixed(2) : hs[1].d.toFixed(0) + 'm', LOOK[1].shirt]]);
      else { const b = g.getBest(); g.hud([[g.t('time'), (S.clock / 60).toFixed(2)], [g.t('best'), b === null ? '—' : (b / 100).toFixed(2)]]); }
    },

    idle(g) { const S = g.s; if (S) { S.t++; for (const r of S.R) r.phase += 0.35; } },

    // בוט לבדיקות (GK.bot): "אדם רגיל" (HumanBot ברמה 0.6) רץ בשביל כל שחקן — אותה ריצה של בן אדם כמו
    // הרצים הממוחשבים, דרך המקשים של השחקן
    bot(g) {
      const S = g.s, HB = HB_();
      if (!S) return;
      if (S.phase === 'ready') { g.hits.add('Space'); return; }
      if (S.phase !== 'run') return;
      const hs = S.R.filter(r => r.human);
      hs.forEach((r, i) => {
        if (r.fin != null) return;
        const L = is2(g) ? (i ? 'ArrowLeft' : 'KeyA') : 'ArrowLeft', Rk = is2(g) ? (i ? 'ArrowRight' : 'KeyD') : 'ArrowRight', J = is2(g) ? (i ? 'ArrowUp' : 'KeyW') : 'ArrowUp';
        if (HB) {
          if (!r.botH) r.botH = new HB.Human(0.6);
          const a = humanRun(S, r, r.botH);
          if (a.tap) g.hits.add(a.tap === 'L' ? L : Rk);
          if (a.jump) g.hits.add(J);
          return;
        }
        if (S.t % (5 + i) === 0) g.hits.add(r.last === 'L' ? Rk : L);
        const h = S.hs.find(hh => hh.m > r.d && !hh.down[r.lane]);
        if (h && r.air <= 0 && h.m - r.d < 0.1 + r.v * (AIR / 2) / 60 + 0.25) g.hits.add(J);
      });
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S || type !== 'down') return;
      if (S.phase === 'ready') { startRace(g, S); return; }
      const hs = S.R.filter(r => r.human);
      let r = hs[0];
      if (is2(g)) r = p.x < W / 2 ? hs[0] : hs[1];
      if (p.y < 230) jump(g, S, r);
      else step(g, S, r, r.last === 'L' ? 'R' : 'L');   // נגיעה במסך: כל נגיעה היא הרגל הבאה
    },

    draw(g, ctx) { if (g.s) drawScene(g, ctx, g.s); },

    cover(ctx, w, h, k) {
      ctx.save();
      ctx.scale(w / W, h / H);
      ctx.translate(0, -60);
      ctx.scale(1, 1.12);
      drawStadium(k, ctx, 22, 0.4, true);
      // משוכות ורצים באמצע ריצה
      drawHurdle(ctx, (21.5 - 22) * PX + 120 + 300, LANE_Y[0] - 4, 0, 0);
      const pos = [[0, 2, 430, 1.4, 40], [1, 0, 540, 0.2, 0], [2, 1, 470, 2.6, 0], [3, 3, 380, 4.1, 0]];
      for (const [lane, look, x, ph, air] of pos) {
        if (lane === 2) drawHurdle(ctx, 610, LANE_Y[lane] - 4, 0, 0);
        drawRunner(ctx, x, LANE_Y[lane] - 4, look, ph, { air, num: lane + 1, sc: 1.15 });
      }
      // קווי מהירות
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) { const y = 330 + i * 30; ctx.beginPath(); ctx.moveTo(150 + (i % 3) * 30, y); ctx.lineTo(260 + (i % 3) * 30, y); ctx.stroke(); }
      ctx.restore();
    },
  });
})();
