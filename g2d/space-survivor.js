// ============================================================
//  שורד הגלקסיה — משחק 2D של URotation (המנוע: g2d/kit.js)
//  חללית קטנה שיורה לבד, גלים של בועות חלל חמודות, אבני ניסיון ושדרוגים.
//  שורדים 5 דקות — ואז מגיע מלך הג'לי.
// ============================================================
(function () {
  const W = 800, H = 600;
  const GOAL = 300;                       // שניות עד הבוס
  const DIFF = [0.66, 0.84, 1.02];        // איזון: קל / בינוני / קשה (כמות, חוזק ומהירות האויבים). נמדד מול "אדם רגיל" (HumanBot 0.6):
                                          // הילד מנצח קל ~75%, בינוני ~50%, קשה ~30% (tools/hb-b/ss.js; קודם 86% / 46% / 19%)
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const TAU = Math.PI * 2;

  const ENEMY = {
    green: { r: 16, hp: 12, spd: 1.0, dmg: 8, xp: 1, col: '#7be37b', dark: '#3c9b4a' },
    pink: { r: 13, hp: 9, spd: 1.85, dmg: 6, xp: 1, col: '#ff8fc8', dark: '#c4508e' },
    purple: { r: 27, hp: 62, spd: 0.68, dmg: 14, xp: 5, col: '#b18cff', dark: '#6c4bc4' },
    orange: { r: 20, hp: 30, spd: 1.1, dmg: 10, xp: 2, col: '#ffb054', dark: '#c9702a', split: 1 },
    mini: { r: 10, hp: 7, spd: 1.65, dmg: 5, xp: 1, col: '#ffd08a', dark: '#c9902a' },
    teal: { r: 18, hp: 26, spd: 0.85, dmg: 8, xp: 2, col: '#5ee0d6', dark: '#24968e', shoot: 1 },
  };
  const UPS = ['dmg', 'rate', 'multi', 'speed', 'magnet', 'orbit', 'pierce', 'heal', 'nova', 'missile'];
  const UP_COL = { dmg: '#ff6b6b', rate: '#ffd166', multi: '#4dabf7', speed: '#51cf66', magnet: '#b197fc', orbit: '#63e6be', pierce: '#ff922b', heal: '#ff8fab', nova: '#74c0fc', missile: '#ffa94d' };
  const MAXLV = 5;

  function newState(g) {
    const dm = DIFF[g.diff] != null ? DIFF[g.diff] : 1;
    const S = {
      dm, t: 0, sec: 0, frame: 0,
      ship: { x: 0, y: 0, vx: 0, vy: 0, ang: -Math.PI / 2, hp: 100, max: 100, inv: 0, fire: 0, nova: 0, mis: 0 },
      up: {}, lv: 1, xp: 0, need: 9, kills: 0,
      foes: [], shots: [], bubbles: [], gems: [], missiles: [], novaFx: [],
      cam: { x: 0, y: 0 }, stick: null, spawnAcc: 0, swarmAt: 60,
      choosing: null, sel: 0, boss: null, bossDone: false, over: false, won: false, flashT: 0,
      stars: [],
    };
    UPS.forEach(u => (S.up[u] = 0));
    const rnd = GK.U.seeded(7);
    for (let i = 0; i < 160; i++) S.stars.push({ x: rnd() * 1600, y: rnd() * 1200, z: 0.2 + rnd() * 0.8, tw: rnd() * 6 });
    return S;
  }

  // ----- שדרוגים -----
  const fireCd = S => Math.max(7, 30 * Math.pow(0.84, S.up.rate));
  const dmgOf = S => 10 * (1 + 0.32 * S.up.dmg);
  const speedOf = S => 3.1 * (1 + 0.11 * S.up.speed);
  const magnetR = S => 95 + 45 * S.up.magnet;
  function offerUpgrades(g, S) {
    const pool = UPS.filter(u => u === 'heal' || S.up[u] < MAXLV);
    GK.U.shuffle(pool);
    let pick = pool.filter(u => u !== 'heal').slice(0, 3);
    if (pick.length < 3 || (S.ship.hp < S.ship.max * 0.5 && Math.random() < 0.6)) { pick = pick.slice(0, 2); pick.push('heal'); }
    while (pick.length < 3) pick.push('heal');
    S.choosing = pick; S.sel = 0; S.chooseT = 0;
    g.sfx('power');
  }
  function choose(g, S, i) {
    if (!S.choosing || S.chooseT < 20) return;
    const u = S.choosing[i];
    if (!u) return;
    if (u === 'heal') { S.ship.max += 15; S.ship.hp = Math.min(S.ship.max, S.ship.hp + S.ship.max * 0.35); S.up.heal++; }
    else S.up[u] = Math.min(MAXLV, S.up[u] + 1);
    S.choosing = null;
    g.sfx('coin', { p: 1.2 });
    g.burst(W / 2, H / 2, { n: 30, color: [UP_COL[u], '#ffffff'], speed: 5, life: 34 });
    g.float(W / 2, H / 2 - 60, g.t('u_' + u), { color: UP_COL[u], size: 26 });
    S.ship.inv = Math.max(S.ship.inv, 60);
  }

  // ----- אויבים -----
  function spawn(S, kind, x, y) {
    const E = ENEMY[kind], hpMul = (1 + S.sec / 110) * S.dm;
    S.foes.push({ kind, x, y, vx: 0, vy: 0, r: E.r, hp: E.hp * hpMul, max: E.hp * hpMul, spd: E.spd * (0.9 + Math.random() * 0.2) * (0.85 + S.dm * 0.15), hit: 0, ph: Math.random() * TAU, cd: 90 + Math.random() * 90, oh: 0 });
  }
  function spawnAround(S, kind, R) {
    const a = Math.random() * TAU, r = R || 520 + Math.random() * 60;
    spawn(S, kind, S.ship.x + Math.cos(a) * r, S.ship.y + Math.sin(a) * r * 0.85);
  }
  function pickKind(S) {
    const t = S.sec, opts = [['green', 10]];
    if (t > 40) opts.push(['pink', 6 + t / 30]);
    if (t > 90) opts.push(['purple', 2 + t / 80]);
    if (t > 135) opts.push(['orange', 3 + t / 60]);
    if (t > 180) opts.push(['teal', 2 + t / 90]);
    let sum = opts.reduce((a, o) => a + o[1], 0), r = Math.random() * sum;
    for (const [k, w] of opts) { r -= w; if (r <= 0) return k; }
    return 'green';
  }
  function spawner(g, S) {
    if (S.boss || S.bossDone) return;
    const rate = (0.85 + S.sec / 38) * S.dm;
    S.spawnAcc += rate / 60;
    while (S.spawnAcc >= 1 && S.foes.length < 150) { S.spawnAcc--; spawnAround(S, pickKind(S)); }
    if (S.sec >= S.swarmAt && S.sec < GOAL - 5) {
      S.swarmAt += 60;
      const n = 14 + Math.floor(S.sec / 20), kind = S.sec > 150 ? 'pink' : 'green';
      for (let i = 0; i < n; i++) { const a = i / n * TAU; spawn(S, kind, S.ship.x + Math.cos(a) * 470, S.ship.y + Math.sin(a) * 380); }
      g.msg(g.t('swarm'), 1300, '#ff8fc8'); g.sfx('laser');
    }
  }
  // ----- מלך הג'לי משחק כמו בן אדם (HumanBot מ-g2d/human.js; המחקר: GameResearch\human-like-bots) -----
  // כל רמה היא בן אדם: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק.
  // הוא רואה את החללית רק כמו שהייתה לפני רגע (Trail), ורק גיימר חזק מכוון קצת לפני הדרך שלה (expects).
  // לאן לזחול הוא מחליט כעשר פעמים בשנייה, באחד מ-8 כיוונים (steer). את טבעת הבועות הוא "זורק" כך שבועה אחת
  // תטוס לאן שהוא רואה את החללית, עם טעות של יד (aim). העוזרים שהוא קורא רצים לאן שהוא רואה אותה, לא לאן שהיא באמת.
  // בלי HumanBot (לא אמור לקרות) — המלך הישן: רודף אחרי החללית האמיתית וטבעת בזווית אקראית
  const SHIP_SEEN_MAX = 600;              // פיקסלים לשנייה: קפיצה מהירה מזה בתמונה היא לא תנועה
  function startBoss(g, S) {
    const hp = 1600 * S.dm;               // איזון: קרב בוס של כחצי דקה, לא דקות ארוכות
    S.boss = { x: S.ship.x, y: S.ship.y - 520, vx: 0, vy: 0, r: 72, hp, max: hp, hit: 0, ph: 0, ring: 160, call: 300, enter: 120 };
    const HB = window.HumanBot;
    if (HB) { S.boss.H = new HB.Human(HB.Human.SKILLS[g.diff] ?? HB.Human.SKILLS[1]); S.boss.want = [0, 0]; S.trShip = new HB.Trail(); }
    g.msg(g.t('bossIn'), 2200, '#ffd166');
    g.sfx('boom'); g.shake(10);
    // הבועות הקטנות בורחות
    for (const f of S.foes) { f.flee = 1; }
  }

  function hurtFoe(g, S, f, d, kx, ky) {
    f.hp -= d; f.hit = 6;
    if (kx != null) { f.vx += kx; f.vy += ky; }
    if (f.hp <= 0 && !f.dead) {
      f.dead = true; S.kills++;
      const E = ENEMY[f.kind];
      g.score += 4 * E.xp;
      const sx = f.x - S.cam.x, sy = f.y - S.cam.y;
      if (sx > -40 && sx < W + 40 && sy > -40 && sy < H + 40) {
        g.burst(sx, sy, { n: 10 + f.r / 2, color: [E.col, '#ffffff', E.dark], speed: 3, life: 26, gravity: 0 });
        g.sfx('pop', { p: 0.7 + Math.random() * 0.6 - f.r / 80 });
      }
      dropGem(S, f.x, f.y, E.xp);
      if (E.split) for (let i = 0; i < 2; i++) spawn(S, 'mini', f.x + (i ? 12 : -12), f.y);
    }
  }
  function dropGem(S, x, y, v) {
    S.gems.push({ x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, v, pull: false });
    if (S.gems.length > 260) { const old = S.gems.shift(); S.gems[S.gems.length - 1].v += old.v; }
  }
  function hurtShip(g, S, d) {
    const sh = S.ship;
    if (sh.inv > 0 || S.over || S.won) return;
    sh.hp -= d; sh.inv = 40;
    g.shake(5); g.flash('#ff4d6d', 0.16); g.sfx('hit');
    if (sh.hp <= 0) {
      sh.hp = 0; S.over = true;
      g.burst(W / 2, H / 2, { n: 60, color: ['#ffffff', '#4dabf7', '#ffd166'], speed: 6, life: 50, gravity: 0 });
      g.sfx('boom');
      const text = g.t('stats', { t: mmss(S.sec), l: S.lv, k: S.kills });
      g.after(1.3, () => { if (g.s === S) g.end({ result: 'lose', title: g.t('downT'), score: g.score, text }); });
    }
  }
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  // ----- נשקים -----
  function nearestFoe(S, x, y, maxD) {
    let best = null, bd = maxD * maxD;
    for (const f of S.foes) { if (f.dead) continue; const d = (f.x - x) ** 2 + (f.y - y) ** 2; if (d < bd) { bd = d; best = f; } }
    if (S.boss && S.boss.enter <= 0) { const d = (S.boss.x - x) ** 2 + (S.boss.y - y) ** 2; if (d < bd || (d < 680 * 680 && !best)) best = S.boss; }
    return best;
  }
  function weapons(g, S) {
    const sh = S.ship;
    if (--sh.fire <= 0) {
      const tg = nearestFoe(S, sh.x, sh.y, 480);
      if (tg) {
        sh.fire = fireCd(S);
        if (tg === S.boss) S.bossSeen = 1;
        const a0 = Math.atan2(tg.y - sh.y, tg.x - sh.x), n = 1 + S.up.multi;
        for (let i = 0; i < n; i++) {
          const a = a0 + (i - (n - 1) / 2) * 0.16;
          S.shots.push({ x: sh.x + Math.cos(a) * 16, y: sh.y + Math.sin(a) * 16, vx: Math.cos(a) * 9.5, vy: Math.sin(a) * 9.5, life: tg === S.boss ? 80 : 64, pierce: S.up.pierce, hitSet: [] });
        }
        sh.ang = a0;
        g.sfx('laser', { p: 1.4 + Math.random() * 0.2 });
      } else sh.fire = 4;
    }
    // גל הלם
    if (S.up.nova) {
      if (--sh.nova <= 0) {
        sh.nova = 250 - S.up.nova * 26;
        const R = 110 + S.up.nova * 16, d = 22 + S.up.nova * 10;
        S.novaFx.push({ x: sh.x, y: sh.y, r: 10, R, life: 24 });
        for (const f of S.foes) { const dx = f.x - sh.x, dy = f.y - sh.y, dd = Math.hypot(dx, dy) || 1; if (dd < R + f.r) hurtFoe(g, S, f, d, dx / dd * 6, dy / dd * 6); }
        if (S.boss && Math.hypot(S.boss.x - sh.x, S.boss.y - sh.y) < R + S.boss.r) hurtBoss(g, S, d);
        for (const b of S.bubbles) if (Math.hypot(b.x - sh.x, b.y - sh.y) < R) b.life = 0;
        g.sfx('boom', { p: 1.8 });
      }
    }
    // טילים
    if (S.up.missile) {
      if (--sh.mis <= 0) {
        sh.mis = 160 - S.up.missile * 16;
        for (let i = 0; i < S.up.missile; i++) {
          const a = sh.ang + Math.PI + (i - (S.up.missile - 1) / 2) * 0.6;
          S.missiles.push({ x: sh.x, y: sh.y, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, life: 200, tgt: null });
        }
        g.sfx('whoosh');
      }
    }
  }
  function hurtBoss(g, S, d) {
    const B = S.boss;
    if (!B || B.enter > 0) return;
    B.hp -= d; B.hit = 5;
    if (B.hp <= 0 && !S.won) {
      S.won = true; S.bossDone = true;
      const bx = B.x - S.cam.x, by = B.y - S.cam.y;
      for (let i = 0; i < 5; i++) g.after(i * 0.15, () => { g.burst(bx + (Math.random() - 0.5) * 120, by + (Math.random() - 0.5) * 120, { n: 40, color: ['#b18cff', '#ffd166', '#ffffff', '#ff8fc8'], speed: 6, life: 50, gravity: 0 }); g.sfx('boom'); });
      g.shake(14); g.flash('#ffffff', 0.4);
      g.score += 1500;
      for (let i = 0; i < 30; i++) dropGem(S, B.x + (Math.random() - 0.5) * 140, B.y + (Math.random() - 0.5) * 140, 5);
      S.boss = null;
      for (const f of S.foes) f.flee = 1;
      const text = g.t('stats', { t: mmss(S.sec), l: S.lv, k: S.kills });
      g.after(2, () => { if (g.s === S) g.end({ result: 'win', title: g.t('winT'), score: g.score, text }); });
    }
  }

  // ----- צעד אחד של העולם -----
  function world(g, S) {
    const sh = S.ship;
    // תנועה
    let ax = 0, ay = 0;
    const k = g.axis();
    if (k.x || k.y) { ax = k.x; ay = k.y; }
    else if (S.stick && (Math.abs(S.stick.dx) > 6 || Math.abs(S.stick.dy) > 6)) { const d = Math.hypot(S.stick.dx, S.stick.dy); ax = S.stick.dx / d * Math.min(1, d / 50); ay = S.stick.dy / d * Math.min(1, d / 50); }
    const n = Math.hypot(ax, ay);
    if (n > 1) { ax /= n; ay /= n; }
    const sp = speedOf(S);
    sh.vx += (ax * sp - sh.vx) * 0.2; sh.vy += (ay * sp - sh.vy) * 0.2;
    sh.x += sh.vx; sh.y += sh.vy;
    if (Math.hypot(sh.vx, sh.vy) > 0.5 && !nearestFoe(S, sh.x, sh.y, 480)) sh.ang = Math.atan2(sh.vy, sh.vx);
    if (sh.inv > 0) sh.inv--;
    S.cam.x += (sh.x - W / 2 - S.cam.x) * 0.12; S.cam.y += (sh.y - H / 2 - S.cam.y) * 0.12;

    weapons(g, S);

    // יריות
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const s = S.shots[i];
      s.x += s.vx; s.y += s.vy;
      let dead = --s.life <= 0;
      if (!dead) for (const f of S.foes) {
        if (f.dead || s.hitSet.includes(f)) continue;
        if ((f.x - s.x) ** 2 + (f.y - s.y) ** 2 < (f.r + 5) ** 2) {
          hurtFoe(g, S, f, dmgOf(S), s.vx * 0.15, s.vy * 0.15);
          s.hitSet.push(f);
          if (s.pierce-- <= 0) { dead = true; break; }
        }
      }
      if (!dead && S.boss && S.boss.enter <= 0 && (S.boss.x - s.x) ** 2 + (S.boss.y - s.y) ** 2 < (S.boss.r + 5) ** 2) { hurtBoss(g, S, dmgOf(S)); dead = true; }
      if (dead) S.shots.splice(i, 1);
    }
    // טילים מחפשי מטרה
    for (let i = S.missiles.length - 1; i >= 0; i--) {
      const m = S.missiles[i];
      if (!m.tgt || m.tgt.dead || (m.tgt !== S.boss && m.tgt.hp <= 0)) m.tgt = nearestFoe(S, m.x, m.y, 600);
      if (m.tgt) { const a = Math.atan2(m.tgt.y - m.y, m.tgt.x - m.x); m.vx += Math.cos(a) * 0.55; m.vy += Math.sin(a) * 0.55; }
      const v = Math.hypot(m.vx, m.vy); if (v > 7.5) { m.vx *= 7.5 / v; m.vy *= 7.5 / v; }
      m.x += m.vx; m.y += m.vy;
      let hit = false;
      if (m.tgt && Math.hypot(m.tgt.x - m.x, m.tgt.y - m.y) < m.tgt.r + 6) {
        hit = true;
        const R = 60;
        for (const f of S.foes) if (Math.hypot(f.x - m.x, f.y - m.y) < R + f.r) hurtFoe(g, S, f, 30 + S.up.dmg * 6);
        if (S.boss && Math.hypot(S.boss.x - m.x, S.boss.y - m.y) < R + S.boss.r) hurtBoss(g, S, 30 + S.up.dmg * 6);
        g.burst(m.x - S.cam.x, m.y - S.cam.y, { n: 16, color: ['#ffa94d', '#ffd166', '#fff'], speed: 4, life: 22, gravity: 0 });
      }
      if (hit || --m.life <= 0) S.missiles.splice(i, 1);
    }
    // מגני מסלול
    if (S.up.orbit) {
      const n = S.up.orbit, R = 72 + n * 4;
      for (let i = 0; i < n; i++) {
        const a = S.frame * 0.065 + i / n * TAU, ox = sh.x + Math.cos(a) * R, oy = sh.y + Math.sin(a) * R;
        for (const f of S.foes) if (!f.dead && f.oh <= 0 && (f.x - ox) ** 2 + (f.y - oy) ** 2 < (f.r + 11) ** 2) { f.oh = 22; hurtFoe(g, S, f, 9 + n * 2, (f.x - sh.x) * 0.04, (f.y - sh.y) * 0.04); }
        if (S.boss && S.boss.enter <= 0 && (S.boss.oh || 0) <= 0 && Math.hypot(S.boss.x - ox, S.boss.y - oy) < S.boss.r + 11) { S.boss.oh = 22; hurtBoss(g, S, 9 + n * 2); }
        for (const b of S.bubbles) if ((b.x - ox) ** 2 + (b.y - oy) ** 2 < 300) b.life = 0;
      }
      if (S.boss && S.boss.oh > 0) S.boss.oh--;
    }
    // אויבים
    for (const f of S.foes) {
      if (f.dead) continue;
      if (f.oh > 0) f.oh--;
      if (f.hit > 0) f.hit--;
      const E = ENEMY[f.kind];
      const dx = sh.x - f.x, dy = sh.y - f.y, d = Math.hypot(dx, dy) || 1;
      let tx = dx / d, ty = dy / d, sp = f.spd;
      // עוזר של המלך: רץ לאן שהמלך רואה את החללית (תמונה בת רגע)
      if (f.hb && S.boss && S.boss.H) { const at = S.boss.H.sees(S.trShip, S.frame / 60), ex = at[0] - f.x, ey = at[1] - f.y, ed = Math.hypot(ex, ey) || 1; tx = ex / ed; ty = ey / ed; }
      if (f.flee) { tx = -tx; ty = -ty; sp *= 2; }
      else if (E.shoot) {
        if (d < 240) { tx = -tx; ty = -ty; sp *= 0.7; }
        else if (d < 300) sp *= 0.1;
        if (--f.cd <= 0 && d < 420) {
          f.cd = 150 + Math.random() * 60;
          S.bubbles.push({ x: f.x, y: f.y, vx: dx / d * 2.6, vy: dy / d * 2.6, life: 240, r: 8 });
        }
      }
      f.vx += (tx * sp - f.vx) * 0.08; f.vy += (ty * sp - f.vy) * 0.08;
      f.x += f.vx; f.y += f.vy; f.ph += 0.12;
      if (!f.flee && d < f.r + 14) hurtShip(g, S, E.dmg);
      if (d > 900) { if (f.flee) f.dead = true; else { const a = Math.random() * TAU; f.x = sh.x + Math.cos(a) * 520; f.y = sh.y + Math.sin(a) * 440; } }
    }
    // דחייה עדינה בין בועות כדי שלא יידחסו לנקודה אחת
    for (let i = 0; i < S.foes.length; i += 2) {
      const a = S.foes[i], b = S.foes[(i + 1 + (S.frame % 7)) % S.foes.length];
      if (!a || !b || a === b) continue;
      const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1, m = a.r + b.r;
      if (d < m) { const p = (m - d) / d * 0.25; a.x += dx * p; a.y += dy * p; b.x -= dx * p; b.y -= dy * p; }
    }
    S.foes = S.foes.filter(f => !f.dead);
    // בועות יריקה
    for (let i = S.bubbles.length - 1; i >= 0; i--) {
      const b = S.bubbles[i];
      b.x += b.vx; b.y += b.vy;
      if (Math.hypot(b.x - sh.x, b.y - sh.y) < b.r + 12) { hurtShip(g, S, 8); b.life = 0; }
      if (--b.life <= 0) S.bubbles.splice(i, 1);
    }
    // אבני ניסיון
    const MR = magnetR(S);
    for (let i = S.gems.length - 1; i >= 0; i--) {
      const gm = S.gems[i];
      const dx = sh.x - gm.x, dy = sh.y - gm.y, d = Math.hypot(dx, dy);
      if (d < MR || gm.pull) { gm.pull = true; const v = Math.min(12, 3 + (MR - Math.min(d, MR)) * 0.08 + (gm.pv = (gm.pv || 0) + 0.4)); gm.x += dx / (d || 1) * v; gm.y += dy / (d || 1) * v; }
      if (d < 18) {
        S.gems.splice(i, 1);
        S.xp += gm.v; g.score += gm.v;
        g.sfx('coin', { p: 1.4 + Math.min(0.6, S.xp / S.need * 0.6) });
        if (S.xp >= S.need && !S.choosing) {
          S.xp -= S.need; S.lv++; S.need = Math.round(3 + S.lv * 2.6 + S.lv * S.lv * 0.08);
          g.flash('#ffd166', 0.15);
          offerUpgrades(g, S);
          break;
        }
      }
    }
    // גלי הלם (ציור)
    for (let i = S.novaFx.length - 1; i >= 0; i--) { const n = S.novaFx[i]; n.r += (n.R - n.r) * 0.25; if (--n.life <= 0) S.novaFx.splice(i, 1); }
    // הבוס
    if (S.boss) bossStep(g, S);
  }

  function bossStep(g, S) {
    const B = S.boss, sh = S.ship, H = B.H, now = S.frame / 60;
    if (H) S.trShip.remember([sh.x, sh.y], now);
    B.ph += 0.05;
    if (B.hit > 0) B.hit--;
    const dx = sh.x - B.x, dy = sh.y - B.y, d = Math.hypot(dx, dy) || 1;
    if (B.enter > 0) { B.enter--; B.x += (sh.x - B.x) * 0.01; B.y += (sh.y - 240 - B.y) * 0.03; return; }
    const sp = (0.75 + (1 - B.hp / B.max) * 0.6) * (d > 560 ? 2.5 : 1);   // רחוק מדי? המלך ממהר לחזור
    let ux = dx / d, uy = dy / d;
    if (H) {
      // אדם: לאן שהוא רואה (ומנחש) את החללית, מתקן את הכיוון רק בלולאה שלו
      const decide = now >= H.nextKeys;
      if (decide) { const at = H.expects(S.trShip, now, SHIP_SEEN_MAX); B.want = [at[0] - B.x, at[1] - B.y]; }
      const k = H.steer(B.want, now, decide); ux = k.x; uy = k.y;
    }
    B.vx += (ux * sp - B.vx) * 0.03; B.vy += (uy * sp - B.vy) * 0.03;
    B.x += B.vx; B.y += B.vy;
    if (d < B.r + 14) hurtShip(g, S, 18);
    if (--B.ring <= 0) {
      B.ring = Math.max(90, 170 - (1 - B.hp / B.max) * 80);
      const n = 14;
      let off = Math.random();
      if (H) { const at = H.expects(S.trShip, now, SHIP_SEEN_MAX); off = H.aim(Math.atan2(at[1] - B.y, at[0] - B.x)) / TAU * n; }   // בועה אחת אל החללית, עם טעות של יד
      for (let i = 0; i < n; i++) { const a = (i + off) / n * TAU; S.bubbles.push({ x: B.x + Math.cos(a) * B.r, y: B.y + Math.sin(a) * B.r, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4, life: 260, r: 10 }); }
      g.sfx('pop', { p: 0.5 });
    }
    if (--B.call <= 0) {
      B.call = 540;                       // איזון: עוזרים פחות תכופים, וקטנים (בלי חיזוק הזמן), כדי שהיריות יגיעו גם למלך
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; spawn(S, i % 2 ? 'pink' : 'green', B.x + Math.cos(a) * 110, B.y + Math.sin(a) * 110); const m = S.foes[S.foes.length - 1]; m.hp = m.max = ENEMY[m.kind].hp * S.dm; m.hb = 1; }
      g.sfx('laser', { p: 0.6 });
    }
  }

  // ================= ציור =================
  function drawSpace(ctx, S, cx, cy, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#141033'); gr.addColorStop(1, '#0a1a3a');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // ערפיליות
    const neb = [[300, 200, '#7a3cff'], [1100, 700, '#ff4f9a'], [700, -300, '#2ad4ff'], [-500, 600, '#4fff9d']];
    for (const [nx, ny, c] of neb) {
      const x = ((nx - cx * 0.3) % 1800 + 1800) % 1800 - 500, y = ((ny - cy * 0.3) % 1400 + 1400) % 1400 - 400;
      const rg = ctx.createRadialGradient(x, y, 10, x, y, 320);
      rg.addColorStop(0, c + '38'); rg.addColorStop(1, c + '00');
      ctx.fillStyle = rg; ctx.fillRect(x - 320, y - 320, 640, 640);
    }
    for (const s of S.stars) {
      const x = ((s.x - cx * s.z) % 1600 + 1600) % 1600 * (W / 1600) * 2 - 0, y = ((s.y - cy * s.z) % 1200 + 1200) % 1200 * (H / 1200) * 2;
      if (x > W || y > H) continue;
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + s.tw)) * s.z;
      ctx.fillStyle = '#fff';
      ctx.fillRect(x, y, s.z * 2.4, s.z * 2.4);
    }
    ctx.globalAlpha = 1;
  }
  function drawBlob(ctx, x, y, r, col, dark, ph, lookA, hit, o) {
    o = o || {};
    const sq = Math.sin(ph) * 0.08;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, r * 0.9, r * 0.8, r * 0.22, 0, 0, TAU); ctx.fill();
    ctx.scale(1 + sq, 1 - sq);
    const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
    gr.addColorStop(0, hit ? '#ffffff' : GK.U.shade(col, 0.35)); gr.addColorStop(0.7, hit ? '#ffffff' : col); gr.addColorStop(1, hit ? '#ffe3e3' : dark);
    ctx.fillStyle = gr;
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU, rr = r * (1 + Math.sin(a * 3 + ph * 1.5) * 0.05); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
    // ברק
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.45, r * 0.22, r * 0.13, -0.6, 0, TAU); ctx.fill();
    // עיניים מסתכלות על החללית
    const ex = Math.cos(lookA) * r * 0.08, ey = Math.sin(lookA) * r * 0.08;
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s * r * 0.3 + ex, -r * 0.08 + ey, r * 0.2, r * 0.24, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1b1035'; ctx.beginPath(); ctx.arc(s * r * 0.3 + ex * 2, -r * 0.05 + ey * 2, r * 0.11, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(30,15,50,.7)'; ctx.lineWidth = Math.max(1.2, r * 0.07); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(ex, r * 0.25 + ey, r * 0.18, 0.15, Math.PI - 0.15); ctx.stroke();
    if (o.crown) {
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath(); ctx.moveTo(-r * 0.45, -r * 0.78); ctx.lineTo(-r * 0.45, -r * 1.15); ctx.lineTo(-r * 0.22, -r * 0.95); ctx.lineTo(0, -r * 1.25); ctx.lineTo(r * 0.22, -r * 0.95); ctx.lineTo(r * 0.45, -r * 1.15); ctx.lineTo(r * 0.45, -r * 0.78); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.arc(0, -r * 0.92, r * 0.07, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function drawShip(ctx, x, y, ang, t, thrust, blink) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang + Math.PI / 2);
    if (blink) ctx.globalAlpha = 0.45;
    // להבה
    if (thrust) {
      const fl = 10 + Math.sin(t * 40) * 4;
      ctx.fillStyle = '#ff922b'; ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(0, 14 + fl + 6); ctx.lineTo(6, 14); ctx.fill();
      ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.moveTo(-3, 14); ctx.lineTo(0, 14 + fl); ctx.lineTo(3, 14); ctx.fill();
    }
    // כנפיים
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(-19, 15); ctx.lineTo(-7, 13); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, 2); ctx.lineTo(19, 15); ctx.lineTo(7, 13); ctx.closePath(); ctx.fill();
    // גוף
    const gr = ctx.createLinearGradient(-10, 0, 10, 0);
    gr.addColorStop(0, '#d0d8e8'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#aab6cc');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(12, -10, 10, 15); ctx.lineTo(-10, 15); ctx.quadraticCurveTo(-12, -10, 0, -22); ctx.fill();
    // חלון וטייס קטן
    ctx.fillStyle = '#4dabf7'; ctx.beginPath(); ctx.arc(0, -6, 6.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd8b5'; ctx.beginPath(); ctx.arc(0, -5, 3.5, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(-2.5, -8.5, 2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff6b6b'; ctx.fillRect(-10, 10, 20, 4);
    ctx.restore();
  }
  function drawGem(ctx, x, y, v, t) {
    const col = v >= 20 ? '#ffd43b' : v >= 5 ? '#69db7c' : '#74c0fc', s = v >= 20 ? 10 : v >= 5 ? 8.5 : 6.5;
    const bob = Math.sin(t * 4 + x * 0.1) * 1.5;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x, y - s + bob); ctx.lineTo(x + s * 0.75, y + bob); ctx.lineTo(x, y + s + bob); ctx.lineTo(x - s * 0.75, y + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.beginPath(); ctx.moveTo(x, y - s + bob); ctx.lineTo(x + s * 0.3, y - s * 0.1 + bob); ctx.lineTo(x - s * 0.3, y - s * 0.1 + bob); ctx.fill();
  }
  function drawUpIcon(ctx, u, x, y, s) {
    const c = UP_COL[u];
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.lineCap = 'round';
    switch (u) {
      case 'dmg': for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill(); break;
      case 'rate': for (let i = 0; i < 3; i++) { GK.U.rr(ctx, -14 + i * 10, -4, 8, 8, 4); ctx.fill(); } break;
      case 'multi': for (const a of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(Math.sin(a) * 18, 12 - Math.cos(a) * 24); ctx.stroke(); } break;
      case 'speed': ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(2, 0); ctx.lineTo(-14, 10); ctx.moveTo(-2, -10); ctx.lineTo(14, 0); ctx.lineTo(-2, 10); ctx.stroke(); break;
      case 'magnet': ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, -2, 10, Math.PI, 0); ctx.lineTo(10, 12); ctx.moveTo(-10, -2); ctx.lineTo(-10, 12); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(-13, 8, 6, 5); ctx.fillRect(7, 8, 6, 5); break;
      case 'orbit': ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.stroke(); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * 13, Math.sin(a) * 13, 4.5, 0, TAU); ctx.fill(); } break;
      case 'pierce': ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.moveTo(8, -7); ctx.lineTo(16, 0); ctx.lineTo(8, 7); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-2, 0, 7, 0, TAU); ctx.stroke(); break;
      case 'heal': ctx.beginPath(); ctx.moveTo(0, 14); ctx.bezierCurveTo(-20, 0, -12, -16, 0, -6); ctx.bezierCurveTo(12, -16, 20, 0, 0, 14); ctx.fill(); break;
      case 'nova': ctx.lineWidth = 2.5; for (const r of [5, 10, 15]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); } break;
      case 'missile': ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(6, -4); ctx.lineTo(6, 10); ctx.lineTo(-6, 10); ctx.lineTo(-6, -4); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff3bf'; ctx.beginPath(); ctx.moveTo(-4, 10); ctx.lineTo(0, 17); ctx.lineTo(4, 10); ctx.fill(); break;
    }
    ctx.restore();
  }

  function cardRect(i) { return { x: W / 2 - 375 + i * 255, y: 170, w: 240, h: 270 }; }

  function drawScene(g, ctx, S) {
    const t = S.frame / 60, cx = S.cam.x, cy = S.cam.y, sh = S.ship;
    drawSpace(ctx, S, cx, cy, t);
    // גלי הלם
    for (const n of S.novaFx) { ctx.strokeStyle = `rgba(116,192,252,${n.life / 24})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(n.x - cx, n.y - cy, n.r, 0, TAU); ctx.stroke(); }
    for (const gm of S.gems) { const x = gm.x - cx, y = gm.y - cy; if (x > -10 && x < W + 10 && y > -10 && y < H + 10) drawGem(ctx, x, y, gm.v, t); }
    for (const f of S.foes) {
      const x = f.x - cx, y = f.y - cy;
      if (x < -50 || x > W + 50 || y < -50 || y > H + 50) continue;
      const E = ENEMY[f.kind];
      drawBlob(ctx, x, y, f.r, E.col, E.dark, f.ph, Math.atan2(sh.y - f.y, sh.x - f.x), f.hit > 0);
      if (f.hp < f.max && f.r >= 20) { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x - f.r, y - f.r - 10, f.r * 2, 4); ctx.fillStyle = E.col; ctx.fillRect(x - f.r, y - f.r - 10, f.r * 2 * Math.max(0, f.hp / f.max), 4); }
    }
    if (S.boss) {
      const B = S.boss;
      drawBlob(ctx, B.x - cx, B.y - cy, B.r, '#b18cff', '#5b3aa8', B.ph, Math.atan2(sh.y - B.y, sh.x - B.x), B.hit > 0, { crown: true });
      const bx = B.x - cx, by = B.y - cy;
      if (bx < -B.r || bx > W + B.r || by < -B.r || by > H + B.r) {
        // חץ שמראה איפה הבוס
        const a = Math.atan2(by - H / 2, bx - W / 2), ex = clamp(W / 2 + Math.cos(a) * 1000, 24, W - 24), ey = clamp(H / 2 + Math.sin(a) * 1000, 60, H - 24);
        ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
        ctx.fillStyle = '#b18cff'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -11); ctx.lineTo(-8, 11); ctx.closePath(); ctx.fill();
        ctx.restore();
        g.text(ctx, '👑', ex - Math.cos(a) * 26, ey - Math.sin(a) * 26, { size: 18 });
      }
    }
    // בועות יריקה
    for (const b of S.bubbles) {
      const x = b.x - cx, y = b.y - cy;
      ctx.fillStyle = 'rgba(94,224,214,.35)'; ctx.beginPath(); ctx.arc(x, y, b.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#5ee0d6'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(x - b.r * 0.35, y - b.r * 0.35, b.r * 0.25, 0, TAU); ctx.fill();
    }
    // יריות
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const s of S.shots) {
      const x = s.x - cx, y = s.y - cy, a = Math.atan2(s.vy, s.vx);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.fillStyle = 'rgba(255,214,102,.35)'; GK.U.rr(ctx, -12, -5, 24, 10, 5); ctx.fill();
      ctx.fillStyle = '#fff3bf'; GK.U.rr(ctx, -8, -2.5, 16, 5, 2.5); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    for (const m of S.missiles) {
      const x = m.x - cx, y = m.y - cy, a = Math.atan2(m.vy, m.vx);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.fillStyle = '#ffa94d'; GK.U.rr(ctx, -7, -3.5, 14, 7, 3.5); ctx.fill();
      ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.moveTo(-7, -2.5); ctx.lineTo(-13 - Math.random() * 4, 0); ctx.lineTo(-7, 2.5); ctx.fill();
      ctx.restore();
    }
    // מגנים
    if (S.up.orbit) {
      const n = S.up.orbit, R = 72 + n * 4;
      for (let i = 0; i < n; i++) {
        const a = S.frame * 0.065 + i / n * TAU, x = sh.x - cx + Math.cos(a) * R, y = sh.y - cy + Math.sin(a) * R;
        const rg = ctx.createRadialGradient(x, y, 1, x, y, 14);
        rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.5, '#63e6be'); rg.addColorStop(1, 'rgba(99,230,190,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, 14, 0, TAU); ctx.fill();
      }
    }
    // טווח המגנט
    if (S.up.magnet) { ctx.strokeStyle = 'rgba(177,151,252,.12)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sh.x - cx, sh.y - cy, magnetR(S), 0, TAU); ctx.stroke(); }
    if (!S.over) drawShip(ctx, sh.x - cx, sh.y - cy, sh.ang, t, Math.hypot(sh.vx, sh.vy) > 0.6, sh.inv > 0 && Math.floor(sh.inv / 4) % 2 === 0);
    // אנרגיה מתחת לחללית
    if (!S.over) {
      const bx = sh.x - cx - 22, by = sh.y - cy + 28;
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(bx, by, 44, 5);
      ctx.fillStyle = sh.hp / sh.max < 0.3 ? '#ff6b6b' : '#69db7c'; ctx.fillRect(bx, by, 44 * sh.hp / sh.max, 5);
    }
    // פס ניסיון למעלה
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, 12);
    const xg = ctx.createLinearGradient(0, 0, W, 0); xg.addColorStop(0, '#4dabf7'); xg.addColorStop(1, '#b197fc');
    ctx.fillStyle = xg; ctx.fillRect(0, 0, W * clamp(S.xp / S.need, 0, 1), 12);
    g.text(ctx, g.t('lvN', { n: S.lv }), 40, 24, { size: 14, color: '#fff', stroke: 'rgba(0,0,0,.6)', strokeW: 3 });
    // שעון גדול / מד הבוס
    if (S.boss) {
      const B = S.boss;
      g.rr(ctx, W / 2 - 200, 22, 400, 18, 9); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fill();
      g.rr(ctx, W / 2 - 198, 24, 396 * Math.max(0, B.hp / B.max), 14, 7); ctx.fillStyle = '#b18cff'; ctx.fill();
      g.text(ctx, g.t('boss'), W / 2, 52, { size: 16, color: '#ffd43b', stroke: 'rgba(0,0,0,.6)', strokeW: 4 });
    } else if (!S.bossDone) {
      g.text(ctx, mmss(Math.max(0, GOAL - S.sec)), W / 2, 34, { size: 26, color: S.sec > GOAL - 15 ? '#ffd43b' : '#ffffff', stroke: 'rgba(0,0,0,.6)', strokeW: 5, weight: 900 });
    }
    // ג'ויסטיק מגע
    if (S.stick && !S.stick.bot && !g.demo) {
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(S.stick.x, S.stick.y, 50, 0, TAU); ctx.stroke();
      const d = Math.hypot(S.stick.dx, S.stick.dy), k = d > 50 ? 50 / d : 1;
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(S.stick.x + S.stick.dx * k, S.stick.y + S.stick.dy * k, 22, 0, TAU); ctx.fill();
    }
    // בחירת שדרוג
    if (S.choosing) {
      ctx.fillStyle = 'rgba(8,6,25,.72)'; ctx.fillRect(0, 0, W, H);
      g.text(ctx, g.t('levelUp'), W / 2, 100, { size: 42, color: '#ffd43b', stroke: 'rgba(0,0,0,.6)', strokeW: 6 });
      g.text(ctx, g.t(g.touch ? 'pickT' : 'pick'), W / 2, 142, { size: 17, color: '#dee2ff' });
      S.choosing.forEach((u, i) => {
        const r = cardRect(i), on = i === S.sel, pop = Math.min(1, S.chooseT / 15);
        ctx.save();
        ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.scale(pop * (on ? 1.05 : 1), pop * (on ? 1.05 : 1)); ctx.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
        g.rr(ctx, r.x, r.y, r.w, r.h, 18); ctx.fillStyle = on ? '#2a2463' : '#1c1946'; ctx.fill();
        ctx.lineWidth = on ? 4 : 2; ctx.strokeStyle = on ? UP_COL[u] : 'rgba(255,255,255,.2)'; ctx.stroke();
        ctx.fillStyle = UP_COL[u] + '33'; ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 70, 40, 0, TAU); ctx.fill();
        drawUpIcon(ctx, u, r.x + r.w / 2, r.y + 70, 1.6);
        g.text(ctx, g.t('u_' + u), r.x + r.w / 2, r.y + 140, { size: 22, color: '#fff', maxW: r.w - 20 });
        g.text(ctx, g.t('d_' + u), r.x + r.w / 2, r.y + 175, { size: 14, color: '#c5c9ff', weight: 600, maxW: r.w - 24 });
        if (u !== 'heal') for (let k = 0; k < MAXLV; k++) { ctx.fillStyle = k < S.up[u] ? UP_COL[u] : k === S.up[u] ? '#ffffff' : 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(r.x + r.w / 2 + (k - 2) * 18, r.y + 215, 6, 0, TAU); ctx.fill(); }
        g.text(ctx, String(i + 1), r.x + 22, r.y + 22, { size: 16, color: 'rgba(255,255,255,.5)' });
        ctx.restore();
      });
    }
  }

  // ================= טקסטים =================
  const TXT = {
    he: { title: 'שורד הגלקסיה', help: ['חצים או WASD — לטוס. החללית יורה לבד על הבועה הכי קרובה', 'בועות שמתפוצצות משאירות אבני ניסיון — אסוף אותן כדי לעלות רמה', 'בכל רמה בחר שדרוג אחד מתוך 3 (מקשים 1, 2, 3 או לחיצה)', 'שרוד 5 דקות — ואז מגיע מלך הג׳לי. נצח אותו!', 'אל תתנגש בבועות ובבועות היריקה הטורקיז'], helpTouch: ['גע במסך וגרור — ג׳ויסטיק לטיסה. החללית יורה לבד', 'בועות שמתפוצצות משאירות אבני ניסיון — אסוף אותן כדי לעלות רמה', 'בכל רמה גע בשדרוג אחד מתוך 3', 'שרוד 5 דקות — ואז מגיע מלך הג׳לי. נצח אותו!'], lvN: 'רמה {n}', levelUp: 'עלית רמה!', pick: 'בחר שדרוג: 1, 2, 3 או חצים + Enter', pickT: 'גע בשדרוג שאתה רוצה', boss: 'מלך הג׳לי', bossIn: 'מלך הג׳לי הגיע! 👑', swarm: 'להקת בועות!', winT: 'ניצחת את מלך הג׳לי!', downT: 'החללית נפגעה', stats: 'זמן: {t} · רמה {l} · {k} בועות', kills: 'בועות', hp: 'אנרגיה',
      u_dmg: 'כוח פיצוץ', d_dmg: 'יריות חזקות יותר', u_rate: 'ירי מהיר', d_rate: 'יורים לעיתים קרובות יותר', u_multi: 'ירי מפוצל', d_multi: 'עוד קרן בכל ירייה', u_speed: 'מנוע טורבו', d_speed: 'החללית טסה מהר יותר', u_magnet: 'מגנט', d_magnet: 'אוסף אבנים מרחוק', u_orbit: 'מגני מסלול', d_orbit: 'כדורים שמסתובבים סביבך', u_pierce: 'קרן חודרת', d_pierce: 'יריות עוברות דרך בועות', u_heal: 'ארוחת צוות', d_heal: 'מחזיר אנרגיה ומגדיל אותה', u_nova: 'גל הלם', d_nova: 'פולס שהודף את כולם', u_missile: 'טילים חכמים', d_missile: 'טילים שמוצאים מטרה לבד' },
    en: { title: 'Galaxy Survivor', help: ['Arrows or WASD — fly. Your ship fires at the nearest blob by itself', 'Popped blobs leave XP gems — collect them to level up', 'At each level pick 1 of 3 upgrades (keys 1, 2, 3 or click)', 'Survive 5 minutes — then the Jelly King arrives. Beat him!', "Don't bump into blobs or the teal spit bubbles"], helpTouch: ['Touch and drag — a joystick to fly. Your ship fires by itself', 'Popped blobs leave XP gems — collect them to level up', 'At each level tap 1 of 3 upgrades', 'Survive 5 minutes — then the Jelly King arrives. Beat him!'], lvN: 'Level {n}', levelUp: 'Level up!', pick: 'Pick an upgrade: 1, 2, 3 or arrows + Enter', pickT: 'Tap the upgrade you want', boss: 'Jelly King', bossIn: 'The Jelly King is here! 👑', swarm: 'Blob swarm!', winT: 'You beat the Jelly King!', downT: 'Your ship got bonked', stats: 'Time: {t} · level {l} · {k} blobs', kills: 'Blobs', hp: 'Energy',
      u_dmg: 'Blast power', d_dmg: 'Stronger shots', u_rate: 'Rapid fire', d_rate: 'Shoot more often', u_multi: 'Split shot', d_multi: 'One more beam per shot', u_speed: 'Turbo engine', d_speed: 'Your ship flies faster', u_magnet: 'Magnet', d_magnet: 'Grab gems from afar', u_orbit: 'Orbit shields', d_orbit: 'Orbs that spin around you', u_pierce: 'Piercing beam', d_pierce: 'Shots go through blobs', u_heal: 'Crew snack', d_heal: 'Restores and boosts energy', u_nova: 'Shockwave', d_nova: 'A pulse that pushes all back', u_missile: 'Smart missiles', d_missile: 'Missiles that find targets' },
    ar: { title: 'ناجي المجرة', help: ['الأسهم أو WASD — الطيران. المركبة تطلق النار وحدها على أقرب فقاعة', 'الفقاعات المنفجرة تترك جواهر خبرة — اجمعها لترتقي', 'في كل مستوى اختر ترقية من 3 (المفاتيح 1، 2، 3 أو النقر)', 'انجُ 5 دقائق — ثم يأتي ملك الهلام. اهزمه!', 'لا تصطدم بالفقاعات ولا بفقاعات البصق الفيروزية'], helpTouch: ['المس واسحب — عصا تحكم للطيران. المركبة تطلق النار وحدها', 'الفقاعات المنفجرة تترك جواهر خبرة — اجمعها لترتقي', 'في كل مستوى المس ترقية من 3', 'انجُ 5 دقائق — ثم يأتي ملك الهلام. اهزمه!'], lvN: 'المستوى {n}', levelUp: 'ارتقيت!', pick: 'اختر ترقية: 1، 2، 3 أو الأسهم + Enter', pickT: 'المس الترقية التي تريدها', boss: 'ملك الهلام', bossIn: 'وصل ملك الهلام! 👑', swarm: 'سرب فقاعات!', winT: 'هزمت ملك الهلام!', downT: 'أصيبت مركبتك', stats: 'الوقت: {t} · المستوى {l} · {k} فقاعة', kills: 'الفقاعات', hp: 'الطاقة',
      u_dmg: 'قوة الانفجار', d_dmg: 'طلقات أقوى', u_rate: 'إطلاق سريع', d_rate: 'إطلاق أكثر تكراراً', u_multi: 'طلقة مقسومة', d_multi: 'شعاع إضافي في كل طلقة', u_speed: 'محرك توربو', d_speed: 'المركبة تطير أسرع', u_magnet: 'مغناطيس', d_magnet: 'يجمع الجواهر من بعيد', u_orbit: 'دروع مدارية', d_orbit: 'كرات تدور حولك', u_pierce: 'شعاع خارق', d_pierce: 'الطلقات تخترق الفقاعات', u_heal: 'وجبة الطاقم', d_heal: 'تعيد الطاقة وتزيدها', u_nova: 'موجة صدمة', d_nova: 'نبضة تدفع الجميع', u_missile: 'صواريخ ذكية', d_missile: 'صواريخ تجد أهدافها' },
    es: { title: 'Superviviente Galáctico', help: ['Flechas o WASD — volar. Tu nave dispara sola a la burbuja más cercana', 'Las burbujas reventadas dejan gemas de experiencia: recógelas para subir de nivel', 'En cada nivel elige 1 de 3 mejoras (teclas 1, 2, 3 o clic)', 'Sobrevive 5 minutos y llegará el Rey Gelatina. ¡Derrótalo!', 'No choques con las burbujas ni con las burbujas turquesa que escupen'], helpTouch: ['Toca y arrastra: un joystick para volar. Tu nave dispara sola', 'Las burbujas reventadas dejan gemas: recógelas para subir de nivel', 'En cada nivel toca 1 de 3 mejoras', 'Sobrevive 5 minutos y llegará el Rey Gelatina. ¡Derrótalo!'], lvN: 'Nivel {n}', levelUp: '¡Subiste de nivel!', pick: 'Elige una mejora: 1, 2, 3 o flechas + Enter', pickT: 'Toca la mejora que quieras', boss: 'Rey Gelatina', bossIn: '¡Llegó el Rey Gelatina! 👑', swarm: '¡Enjambre de burbujas!', winT: '¡Derrotaste al Rey Gelatina!', downT: 'Tu nave recibió un golpe', stats: 'Tiempo: {t} · nivel {l} · {k} burbujas', kills: 'Burbujas', hp: 'Energía',
      u_dmg: 'Potencia', d_dmg: 'Disparos más fuertes', u_rate: 'Fuego rápido', d_rate: 'Disparas más seguido', u_multi: 'Disparo doble', d_multi: 'Un rayo más por disparo', u_speed: 'Motor turbo', d_speed: 'Tu nave vuela más rápido', u_magnet: 'Imán', d_magnet: 'Atrae gemas de lejos', u_orbit: 'Escudos orbitales', d_orbit: 'Esferas que giran a tu alrededor', u_pierce: 'Rayo perforante', d_pierce: 'Los disparos atraviesan burbujas', u_heal: 'Merienda', d_heal: 'Recupera y aumenta la energía', u_nova: 'Onda expansiva', d_nova: 'Un pulso que empuja a todos', u_missile: 'Misiles listos', d_missile: 'Misiles que buscan blancos' },
    fr: { title: 'Survivant Galactique', help: ['Flèches ou WASD — voler. Ton vaisseau tire tout seul sur la bulle la plus proche', "Les bulles éclatées laissent des gemmes d'expérience : ramasse-les pour monter de niveau", 'À chaque niveau, choisis 1 amélioration sur 3 (touches 1, 2, 3 ou clic)', 'Survis 5 minutes, puis le Roi Gelée arrive. Bats-le !', 'Évite les bulles et les bulles crachées turquoise'], helpTouch: ['Touche et glisse : un joystick pour voler. Le vaisseau tire tout seul', 'Les bulles éclatées laissent des gemmes : ramasse-les pour monter de niveau', 'À chaque niveau, touche 1 amélioration sur 3', 'Survis 5 minutes, puis le Roi Gelée arrive. Bats-le !'], lvN: 'Niveau {n}', levelUp: 'Niveau supérieur !', pick: 'Choisis : 1, 2, 3 ou flèches + Entrée', pickT: "Touche l'amélioration voulue", boss: 'Roi Gelée', bossIn: 'Le Roi Gelée est là ! 👑', swarm: 'Essaim de bulles !', winT: 'Tu as battu le Roi Gelée !', downT: 'Ton vaisseau a été touché', stats: 'Temps : {t} · niveau {l} · {k} bulles', kills: 'Bulles', hp: 'Énergie',
      u_dmg: 'Puissance', d_dmg: 'Des tirs plus forts', u_rate: 'Tir rapide', d_rate: 'Tirer plus souvent', u_multi: 'Tir divisé', d_multi: 'Un rayon de plus par tir', u_speed: 'Moteur turbo', d_speed: 'Le vaisseau vole plus vite', u_magnet: 'Aimant', d_magnet: 'Attire les gemmes de loin', u_orbit: 'Boucliers orbitaux', d_orbit: 'Des orbes tournent autour de toi', u_pierce: 'Rayon perçant', d_pierce: 'Les tirs traversent les bulles', u_heal: 'Goûter', d_heal: "Rend et augmente l'énergie", u_nova: 'Onde de choc', d_nova: 'Une onde qui repousse tout', u_missile: 'Missiles malins', d_missile: 'Des missiles qui trouvent leur cible' },
    pt: { title: 'Sobrevivente da Galáxia', help: ['Setas ou WASD — voar. A nave atira sozinha na bolha mais próxima', 'Bolhas estouradas deixam gemas de experiência: pegue-as para subir de nível', 'A cada nível escolha 1 de 3 melhorias (teclas 1, 2, 3 ou clique)', 'Sobreviva 5 minutos e o Rei Gelatina chega. Vença-o!', 'Não bata nas bolhas nem nas bolhas turquesa que elas cospem'], helpTouch: ['Toque e arraste: um joystick para voar. A nave atira sozinha', 'Bolhas estouradas deixam gemas: pegue-as para subir de nível', 'A cada nível toque 1 de 3 melhorias', 'Sobreviva 5 minutos e o Rei Gelatina chega. Vença-o!'], lvN: 'Nível {n}', levelUp: 'Subiu de nível!', pick: 'Escolha: 1, 2, 3 ou setas + Enter', pickT: 'Toque na melhoria que quiser', boss: 'Rei Gelatina', bossIn: 'O Rei Gelatina chegou! 👑', swarm: 'Enxame de bolhas!', winT: 'Você venceu o Rei Gelatina!', downT: 'Sua nave foi atingida', stats: 'Tempo: {t} · nível {l} · {k} bolhas', kills: 'Bolhas', hp: 'Energia',
      u_dmg: 'Poder de explosão', d_dmg: 'Tiros mais fortes', u_rate: 'Tiro rápido', d_rate: 'Atira com mais frequência', u_multi: 'Tiro dividido', d_multi: 'Mais um raio por tiro', u_speed: 'Motor turbo', d_speed: 'A nave voa mais rápido', u_magnet: 'Ímã', d_magnet: 'Puxa gemas de longe', u_orbit: 'Escudos em órbita', d_orbit: 'Esferas girando ao seu redor', u_pierce: 'Raio perfurante', d_pierce: 'Tiros atravessam bolhas', u_heal: 'Lanche da tripulação', d_heal: 'Recupera e aumenta a energia', u_nova: 'Onda de choque', d_nova: 'Um pulso que empurra todos', u_missile: 'Mísseis espertos', d_missile: 'Mísseis que acham o alvo' },
    ru: { title: 'Галактический выживальщик', help: ['Стрелки или WASD — лететь. Корабль сам стреляет в ближайший пузырь', 'Лопнувшие пузыри оставляют кристаллы опыта — собирай их, чтобы расти в уровне', 'На каждом уровне выбери 1 из 3 улучшений (клавиши 1, 2, 3 или клик)', 'Продержись 5 минут — потом прилетит Желейный король. Победи его!', 'Не врезайся в пузыри и в бирюзовые плевки'], helpTouch: ['Коснись и веди — джойстик для полёта. Корабль стреляет сам', 'Лопнувшие пузыри оставляют кристаллы — собирай их', 'На каждом уровне выбери 1 из 3 улучшений касанием', 'Продержись 5 минут — потом прилетит Желейный король. Победи его!'], lvN: 'Уровень {n}', levelUp: 'Новый уровень!', pick: 'Выбери: 1, 2, 3 или стрелки + Enter', pickT: 'Коснись нужного улучшения', boss: 'Желейный король', bossIn: 'Прилетел Желейный король! 👑', swarm: 'Стая пузырей!', winT: 'Ты победил Желейного короля!', downT: 'Корабль подбит', stats: 'Время: {t} · уровень {l} · пузырей: {k}', kills: 'Пузыри', hp: 'Энергия',
      u_dmg: 'Мощность', d_dmg: 'Выстрелы сильнее', u_rate: 'Скорострельность', d_rate: 'Стреляешь чаще', u_multi: 'Двойной выстрел', d_multi: 'Ещё один луч за выстрел', u_speed: 'Турбодвигатель', d_speed: 'Корабль летает быстрее', u_magnet: 'Магнит', d_magnet: 'Притягивает кристаллы издалека', u_orbit: 'Щиты-спутники', d_orbit: 'Шары кружат вокруг тебя', u_pierce: 'Пробивной луч', d_pierce: 'Выстрелы пробивают пузыри', u_heal: 'Перекус экипажа', d_heal: 'Восстанавливает и увеличивает энергию', u_nova: 'Ударная волна', d_nova: 'Импульс, который отталкивает всех', u_missile: 'Умные ракеты', d_missile: 'Ракеты сами находят цель' },
    de: { title: 'Galaxie-Überlebender', help: ['Pfeile oder WASD — fliegen. Dein Schiff schießt von selbst auf die nächste Blase', 'Geplatzte Blasen lassen Erfahrungssteine fallen — sammle sie, um aufzusteigen', 'Bei jedem Level wählst du 1 von 3 Upgrades (Tasten 1, 2, 3 oder Klick)', 'Überlebe 5 Minuten — dann kommt der Wackelpudding-König. Besiege ihn!', 'Stoß nicht mit Blasen oder den türkisen Spuckblasen zusammen'], helpTouch: ['Tippen und ziehen — ein Joystick zum Fliegen. Das Schiff schießt von selbst', 'Geplatzte Blasen lassen Steine fallen — sammle sie, um aufzusteigen', 'Bei jedem Level tippst du 1 von 3 Upgrades an', 'Überlebe 5 Minuten — dann kommt der Wackelpudding-König. Besiege ihn!'], lvN: 'Level {n}', levelUp: 'Level aufgestiegen!', pick: 'Wähle: 1, 2, 3 oder Pfeile + Enter', pickT: 'Tippe auf dein Upgrade', boss: 'Wackelpudding-König', bossIn: 'Der Wackelpudding-König ist da! 👑', swarm: 'Blasenschwarm!', winT: 'Du hast den Wackelpudding-König besiegt!', downT: 'Dein Schiff wurde getroffen', stats: 'Zeit: {t} · Level {l} · {k} Blasen', kills: 'Blasen', hp: 'Energie',
      u_dmg: 'Schusskraft', d_dmg: 'Stärkere Schüsse', u_rate: 'Schnellfeuer', d_rate: 'Öfter schießen', u_multi: 'Fächerschuss', d_multi: 'Ein Strahl mehr pro Schuss', u_speed: 'Turbo-Antrieb', d_speed: 'Dein Schiff fliegt schneller', u_magnet: 'Magnet', d_magnet: 'Holt Steine von weit her', u_orbit: 'Orbit-Schilde', d_orbit: 'Kugeln kreisen um dich', u_pierce: 'Durchschlagstrahl', d_pierce: 'Schüsse gehen durch Blasen', u_heal: 'Crew-Snack', d_heal: 'Füllt Energie auf und erhöht sie', u_nova: 'Schockwelle', d_nova: 'Ein Puls, der alle wegschiebt', u_missile: 'Schlaue Raketen', d_missile: 'Raketen finden ihr Ziel' },
  };

  GK.register('space-survivor', {
    w: W, h: H, bg: '#10112e', accent: '#b197fc',
    diffs: true, diffDefault: 1,
    touch: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['ArrowRight', '▶']],
    text: TXT,

    init(g) {
      g.s = newState(g);
      if (g.demo) {
        const S = g.s;
        S.sec = 140; S.frame = 600; S.up.orbit = 2; S.up.multi = 1;
        for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = 160 + (i % 3) * 70; spawn(S, ['green', 'pink', 'purple', 'orange'][i % 4], Math.cos(a) * r, Math.sin(a) * r * 0.8); }
        for (let i = 0; i < 30; i++) dropGem(S, (Math.random() - 0.5) * 600, (Math.random() - 0.5) * 400, [1, 1, 5, 20][i % 4]);
        S.cam.x = -W / 2; S.cam.y = -H / 2;
      }
    },

    step(g) {
      const S = g.s;
      // בחירת שדרוג: המשחק עוצר
      if (S.choosing) {
        S.chooseT++;
        if (g.hit('Digit1') || g.hit('Numpad1')) choose(g, S, 0);
        else if (g.hit('Digit2') || g.hit('Numpad2')) choose(g, S, 1);
        else if (g.hit('Digit3') || g.hit('Numpad3')) choose(g, S, 2);
        else if (g.hit('ArrowLeft') || g.hit('KeyA')) { S.sel = (S.sel + 2) % 3; g.sfx('move'); }
        else if (g.hit('ArrowRight') || g.hit('KeyD')) { S.sel = (S.sel + 1) % 3; g.sfx('move'); }
        else if (g.hit('Enter') || g.hit('Space')) choose(g, S, S.sel);
        return;
      }
      S.frame++;
      if (!S.over && !S.won) {
        S.t++; S.sec = S.t / 60;
        if (S.sec >= GOAL && !S.boss && !S.bossDone) startBoss(g, S);
        spawner(g, S);
      }
      if (!S.over) world(g, S);
      else for (const f of S.foes) { f.ph += 0.1; }
      g.hud([[g.t('time'), mmss(S.sec)], [g.t('hp'), Math.ceil(S.ship.hp) + '/' + S.ship.max, S.ship.hp < S.ship.max * 0.3 ? '#ff6b6b' : '#69db7c'], [g.t('kills'), S.kills], [g.t('score'), g.score]]);
    },

    idle(g) { const S = g.s; if (S) { S.frame++; for (const f of S.foes) f.ph += 0.12; } },

    // בוט לבדיקות: מתרחק מבועות, אוסף אבנים דרך אותו ג׳ויסטיק, ובוחר שדרוגים במקשים
    bot(g) {
      const S = g.s;
      if (!S) return;
      if (S.choosing) { if (S.chooseT > 25) g.hits.add('Digit' + (1 + Math.floor(Math.random() * 3))); return; }
      const sh = S.ship;
      let fx = 0, fy = 0;
      for (const f of S.foes) { const dx = sh.x - f.x, dy = sh.y - f.y, d2 = dx * dx + dy * dy + 1; if (d2 < 220 * 220) { fx += dx / d2 * 900; fy += dy / d2 * 900; } }
      if (S.boss) { const dx = sh.x - S.boss.x, dy = sh.y - S.boss.y, d = Math.hypot(dx, dy) + 1; const k = d < 300 ? 0.05 : d > 420 ? -0.03 : 0; fx += dx / d * k * 40; fy += dy / d * k * 40; if (d < 300) { fx += -dy / d * 0.8; fy += dx / d * 0.8; } }
      for (const b of S.bubbles) { const dx = sh.x - b.x, dy = sh.y - b.y, d2 = dx * dx + dy * dy + 1; if (d2 < 120 * 120) { fx += dx / d2 * 500; fy += dy / d2 * 500; } }
      const gm = S.gems.reduce((b, o) => (!b || (o.x - sh.x) ** 2 + (o.y - sh.y) ** 2 < (b.x - sh.x) ** 2 + (b.y - sh.y) ** 2 ? o : b), null);
      if (gm) { const dx = gm.x - sh.x, dy = gm.y - sh.y, d = Math.hypot(dx, dy) + 1; fx += dx / d * 3; fy += dy / d * 3; }
      S.stick = { x: W / 2, y: H / 2, dx: fx * 40, dy: fy * 40, bot: true };
    },

    onPause(g) { if (g.s) g.s.stick = null; },

    onPointer(g, type, p) {
      const S = g.s;
      if (!S) return;
      if (S.choosing) {
        if (type === 'down') for (let i = 0; i < 3; i++) { const r = cardRect(i); if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { if (S.sel === i || p.kind !== 'mouse' || true) { S.sel = i; choose(g, S, i); } } }
        else if (type === 'move' && p.kind === 'mouse') for (let i = 0; i < 3; i++) { const r = cardRect(i); if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) S.sel = i; }
        return;
      }
      if (type === 'down') S.stick = { id: p.id, x: p.x, y: p.y, dx: 0, dy: 0 };
      else if (type === 'move' && S.stick && S.stick.id === p.id) { S.stick.dx = p.x - S.stick.x; S.stick.dy = p.y - S.stick.y; }
      else if (type === 'up' && S.stick && S.stick.id === p.id) S.stick = null;
    },

    draw(g, ctx) { if (g.s) drawScene(g, ctx, g.s); },

    cover(ctx, w, h, k) {
      const S = newState({ diff: 1 });
      S.up.orbit = 3; S.up.multi = 2; S.frame = 50;
      const blobs = [['purple', 250, 120], ['green', 160, 300], ['pink', 330, 250], ['orange', 620, 150], ['green', 690, 330], ['teal', 560, 440], ['pink', 240, 470], ['green', 120, 120], ['mini', 450, 520], ['green', 760, 80]];
      ctx.save();
      const sc = w / W; ctx.scale(sc, sc); ctx.translate(0, -(H * sc - h) / 2 / sc);
      drawSpace(ctx, S, 0, 0, 0.3);
      for (let i = 0; i < 26; i++) drawGem(ctx, 80 + (i * 137) % 640, 90 + (i * 91) % 420, [1, 1, 5, 20][i % 4], i);
      // יריות לכיוון הבועות
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const [bx, by] of [[250, 120], [330, 250], [620, 150]]) { const a = Math.atan2(by - 300, bx - 420); for (let j = 1; j < 4; j++) { const x = 420 + Math.cos(a) * j * 45, y = 300 + Math.sin(a) * j * 45; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = 'rgba(255,214,102,.4)'; k.rr(ctx, -12, -5, 24, 10, 5); ctx.fill(); ctx.fillStyle = '#fff3bf'; k.rr(ctx, -8, -2.5, 16, 5, 2.5); ctx.fill(); ctx.restore(); } }
      ctx.restore();
      for (const [kind, x, y] of blobs) { const E = ENEMY[kind]; drawBlob(ctx, x, y, E.r * 1.5, E.col, E.dark, x, Math.atan2(300 - y, 420 - x), false); }
      drawBlob(ctx, 790, 470, 80, '#b18cff', '#5b3aa8', 1, Math.PI, false, { crown: true });
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4, x = 420 + Math.cos(a) * 80, y = 300 + Math.sin(a) * 80; const rg = ctx.createRadialGradient(x, y, 1, x, y, 16); rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.5, '#63e6be'); rg.addColorStop(1, 'rgba(99,230,190,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, 16, 0, TAU); ctx.fill(); }
      ctx.save(); ctx.translate(420, 300); ctx.scale(1.8, 1.8); drawShip(ctx, 0, 0, -1.9, 0.2, true, false); ctx.restore();
      ctx.restore();
    },
  });
})();
