// ============================================================
//  URotation — בוט שמשחק כמו בן אדם (HumanBot)
//  המחקר מאחורי כל מספר: C:\Users\Shach\GameResearch\human-like-bots\README.md (העתק של Human.cs ל-JS).
//  בוט רגיל רואה הכול ברגע שזה קורה ומגיב באותה שנייה. אדם רואה תמונה בת רגע, מגיב אחרי רבע שנייה בערך,
//  מתקן את התנועה כעשר פעמים בשנייה, עונה להפתעה אחת בכל פעם, ולפעמים "נרדם" לחצי שנייה.
//
//  איך משתמשים:
//    const H = new HumanBot.Human(skill, seed);   // skill 0 = מתחיל, 0.6 = אדם רגיל, 1 = גיימר חזק
//    const tr = new HumanBot.Trail();  tr.remember([x, y], now);  // כל דבר שזז, פעם בצעד
//    H.sees(tr, now) / H.seesMoving(tr, now, maxSpeed) / H.expects(tr, now, maxSpeed)  → מה הבוט רואה
//    H.answerAt(when, choose)  → מתי הוא עונה להפתעה שקרתה ב-when (אף פעם לא מהר מ-0.15 שנ')
//    H.steer({x, y}, now)      → המקשים שהוא מחזיק: 8 כיוונים, תיקון כל ~0.1 שנ'
//    H.loopDue(now)            → במשחק עכבר: האם הגיע הזמן לעדכן את המטרה
//    H.aim(angle) / H.ponder(options)  → טעות כיוון של יד; זמן מחשבה במשחק תורות
//  בבדיקת איזון: בכיסא של השחקן יושב Human ברמה 0.6 (אדם רגיל), לעולם לא בוט מושלם.
// ============================================================
(function () {
  'use strict';
  if (window.HumanBot) return;

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const invLerp = (a, b, v) => clamp01((v - a) / (b - a));

  // מה שמשהו שזז עשה בשנייה האחרונה בערך (מיקום = מערך מספרים: [x, y] או [x, y, z])
  class Trail {
    constructor() { this.len = 64; this.step = 0.02; this.at = []; this.when = []; this.head = -1; this.count = 0; this.latest = null; }
    remember(pos, now) {
      this.latest = pos.slice();
      if (this.head >= 0 && now >= this.when[this.head] && now - this.when[this.head] < this.step) return;
      if (this.head >= 0 && now < this.when[this.head]) this.count = 0;   // השעון חזר אחורה: סבב חדש
      this.head = (this.head + 1) % this.len;
      this.at[this.head] = pos.slice();
      this.when[this.head] = now;
      this.count = Math.min(this.count + 1, this.len);
    }
    wasAt(t) {
      if (!this.count || t >= this.when[this.head]) return this.latest ? this.latest.slice() : [0, 0];
      for (let k = 0; k < this.count - 1; k++) {
        const i = (this.head - k + this.len) % this.len, j = (i - 1 + this.len) % this.len;
        if (t < this.when[j]) continue;
        const span = this.when[i] - this.when[j], u = span > 1e-5 ? (t - this.when[j]) / span : 1;
        return this.at[j].map((v, n) => v + (this.at[i][n] - v) * u);
      }
      return this.at[(this.head - this.count + 1 + this.len) % this.len].slice();
    }
    reset() { this.head = -1; this.count = 0; this.latest = null; }
  }

  class Human {
    constructor(skill, seed) {
      this.skill = clamp01(skill == null ? 0.6 : skill);
      let a = (seed >>> 0) || ((Math.random() * 4294967296) >>> 0) || 1;
      this.rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const s = this.skill;
      // הקצב של האדם הזה: קצת מהיר או איטי מאחרים באותה רמה
      const pace = Math.min(1.15, Math.max(0.85, 1 + 0.07 * this.gauss()));
      this.typical = lerp(0.27, 0.19, s) * pace;   // תגובה רגילה (שניות)
      this.spread = lerp(0.04, 0.02, s);
      this.tail = lerp(0.08, 0.04, s);            // הזנב האיטי
      this.choosing = lerp(0.12, 0.05, s);        // תוספת כשצריך לבחור מה לעשות (חוק היק)
      this.lapse = lerp(0.08, 0.02, s);           // סיכוי לנפילת קשב
      this.loop = lerp(0.13, 0.09, s) * pace;     // כל כמה זמן מתקן את המקשים
      this.seeDelay = lerp(0.16, 0.10, s) * pace; // בן כמה הוא התמונה שהוא רואה
      this.glance = lerp(2.2, 0.6, s);            // זמן ממוצע עד שהוא שם לב לדבר שלא הסתכל עליו
      this.lead = invLerp(0.4, 0.95, s) * (this.seeDelay + 0.5 * this.loop);   // מכוון קצת לפני מי שזז (רק שחקן טוב)
      this.aimSpread = lerp(0.10, 0.025, s);      // טעות כיוון של יד (רדיאנים) בעכבר או בגרירה
      this.keys = [0, 0];
      this.nextKeys = -Infinity;
      this.busyUntil = -Infinity;
    }
    uniform() { return this.rnd(); }
    gauss() { const u = 1 - this.rnd(), v = this.rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
    exponential(mean) { return -mean * Math.log(Math.max(1e-6, 1 - this.rnd())); }

    // כמה זמן לוקח לו לענות על משהו שהוא רואה: זמן "אקס-גאוסיאני", ולפעמים נפילת קשב
    reaction(choose) {
      let t = this.typical + this.spread * this.gauss() + this.exponential(this.tail);
      if (choose) t += this.choosing;
      if (this.uniform() < this.lapse) t += 0.3 + 0.6 * this.uniform();
      return Math.max(Human.FASTEST, t);
    }
    // מתי מגיעה התשובה למשהו שקרה ב-at: הפתעה אחת בכל פעם
    answerAt(at, choose) {
      const answer = Math.max(at + this.reaction(choose), this.busyUntil);
      this.busyUntil = answer + Human.BOTTLENECK;
      return answer;
    }
    // מתי הוא מסתכל על משהו שלא הסתכל עליו
    noticeAt(at) { return at + this.exponential(this.glance); }
    // כמה זמן דבר חדש צריך להיות שם עד שהוא סופר עליו
    get noticeNew() { return this.typical + this.tail + 0.4 * this.glance; }

    // המקשים שהוא מחזיק: פעם בלולאה, הכי קרוב מ-8 הכיוונים לאן שהוא רוצה ללכת ({x, y} או [x, y])
    steer(want, now, decideNow) {
      const w = Array.isArray(want) ? want : [want.x, want.y];
      if (now < this.nextKeys && !decideNow) return { x: this.keys[0], y: this.keys[1] };
      this.nextKeys = now + this.loop * (0.8 + 0.4 * this.uniform());
      if (w[0] * w[0] + w[1] * w[1] < 0.04) { this.keys = [0, 0]; return { x: 0, y: 0 }; }
      const k = this.keys, km = Math.hypot(k[0], k[1]);
      if (km > 0.7) {
        const cos = (k[0] * w[0] + k[1] * w[1]) / (km * Math.hypot(w[0], w[1]));
        if (cos >= Math.cos(Math.PI / 6)) return { x: k[0], y: k[1] };   // עד 30° — ממשיך באותם מקשים
      }
      const e = Human.eight(w);
      this.keys = [e.x, e.y];
      return e;
    }
    // במשחק עכבר או גרירה: האם הגיע הזמן לתקן שוב (בערך 10 פעמים בשנייה)
    loopDue(now) {
      if (now < this.nextKeys) return false;
      this.nextKeys = now + this.loop * (0.8 + 0.4 * this.uniform());
      return true;
    }
    static eight(v) {
      const w = Array.isArray(v) ? v : [v.x, v.y];
      const a = Math.round(Math.atan2(w[1], w[0]) / (Math.PI / 4)) * (Math.PI / 4);
      let x = Math.round(Math.cos(a)), y = Math.round(Math.sin(a));
      const m = Math.hypot(x, y) || 1;
      return { x: x / m, y: y / m };
    }

    // איפה הוא רואה את האחר: איפה שהוא היה לפני רגע
    sees(trail, now) { return trail.wasAt(now - this.seeDelay); }
    // איך הוא רואה את האחר זז (יחידות לשנייה); קפיצה מהירה מ-maxSpeed (שיגור) לא נחשבת ריצה
    seesMoving(trail, now, maxSpeed) {
      const t = now - this.seeDelay, a = trail.wasAt(t), b = trail.wasAt(t - 0.1);
      const v = a.map((x, n) => (x - b[n]) / 0.1);
      return maxSpeed && Math.hypot(...v) > maxSpeed ? v.map(() => 0) : v;
    }
    // לאן הוא מכוון: איפה שהוא רואה את האחר, ושחקן טוב גם קצת קדימה בדרך שלו
    expects(trail, now, maxSpeed) {
      const at = this.sees(trail, now);
      if (this.lead <= 0.001) return at;
      const v = this.seesMoving(trail, now, maxSpeed);
      return at.map((x, n) => x + v[n] * this.lead);
    }

    // טעות של יד בכיוון (רדיאנים): מוסיפים לזווית שהבוט רוצה
    aim(angle) { return angle + this.aimSpread * this.gauss(); }
    // זמן מחשבה לפני מהלך במשחק תורות (שניות): יותר אפשרויות = יותר זמן (חוק היק), פחות מנוסה = יותר לאט.
    // { base, max } לפי המשחק; ברירת המחדל 0.6 עד 2.8 שנ', כדי שילד לא ישתעמם.
    ponder(options, o) {
      o = o || {};
      const base = (o.base != null ? o.base : 0.6) * lerp(1.35, 0.8, this.skill);
      let t = base + this.choosing * 2.2 * Math.log2(Math.max(1, options || 1) + 1) + this.exponential(this.tail * 3);
      if (this.uniform() < this.lapse) t += 0.4 + 0.8 * this.uniform();
      return Math.min(o.max != null ? o.max : 2.8, Math.max(Human.FASTEST * 2, t));
    }
  }
  Human.FASTEST = 0.15;      // אף תגובה להפתעה לא מהירה מזה
  Human.BOTTLENECK = 0.12;   // אחרי תשובה אחת, הבאה מחכה לפחות כך (הפתעה אחת בכל פעם)
  // רמת הבוט לפי רמת הקושי של המשחק: קל = מתחיל, בינוני = אדם רגיל, קשה = גיימר חזק
  Human.SKILLS = [0.2, 0.55, 0.9];

  window.HumanBot = { Human, Trail };
})();
