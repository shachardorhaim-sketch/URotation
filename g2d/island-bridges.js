// ============================================================
//  איי הגשרים — משחק 2D של URotation (המנוע: g2d/kit.js)
//  חידת ההיגיון הקלאסית "גשרים" (נחלת הכלל): מחברים איים עם גשרי עץ.
//  המספר על כל אי = כמה גשרים יוצאים ממנו. בין שני איים יש לכל היותר 2 גשרים,
//  גשרים רק ישרים, לא חוצים זה את זה, ובסוף כל האיים מחוברים לרשת אחת.
//  40 שלבים. כל שלב נוצר מראש ונבדק בפותר שמשתמש רק בהיגיון (בלי ניחושים),
//  ולכן לכל שלב יש פתרון אחד, ואפשר להגיע אליו בחשיבה בלבד.
// ============================================================
(function () {
  'use strict';
  const LEVELS = [
    "6x6:335312532132153452:0.2.2,1.0.2,3.0.1,3.4.1,4.5.2",
    "6x6:002403023443141322:0.1.1,0.2.1,1.3.2,2.5.2,4.3.1",
    "6x6:314352113142513533553:0.4.2,0.1.1,1.6.1,2.0.1,2.3.2,4.5.1,5.6.2",
    "6x6:013042213442423122511:0.2.2,0.1.1,1.3.1,2.6.1,4.3.1,5.4.2",
    "7x7:064036464334004532402442:0.2.2,1.3.2,1.0.2,3.5.2,4.6.2,4.1.2,7.2.2",
    "7x7:224624261642603441024003202:0.1.1,0.2.1,1.3.1,4.1.2,5.3.1,6.0.2,7.8.1,7.6.2,8.4.1",
    "7x7:435233403103144454342212252:0.5.2,1.0.1,2.0.2,3.2.1,3.4.2,4.6.2,7.1.2,8.5.2",
    "7x7:653254613414113142053343021542:1.0.2,2.0.1,3.2.2,4.3.2,4.5.1,5.7.1,6.1.2,7.9.2,8.6.1",
    "7x7:645614663463343262303003033231412:0.2.2,1.0.2,3.2.1,4.0.1,5.3.2,6.4.2,7.6.1,7.8.2,8.9.1,a.1.2",
    "7x7:136114434152314463062514552043002:0.2.2,0.3.2,1.4.2,1.0.2,2.5.2,4.7.2,6.5.1,7.8.2,9.6.1,a.9.2",
    "8x7:564264215061713014751546042523342321:1.0.2,2.4.2,2.1.1,3.1.1,4.6.1,5.2.2,5.8.2,7.0.2,9.7.2,a.7.2,b.9.1",
    "8x7:413463063112763151613633022743721651:0.6.1,0.1.1,1.4.1,2.1.1,3.0.1,3.5.1,6.7.2,7.b.1,8.2.2,9.4.2,a.9.1",
    "8x7:024053256004302323556503232753342702722:0.5.1,0.1.1,1.2.2,2.6.2,3.4.2,3.0.2,5.a.2,6.9.2,7.b.1,7.6.2,8.2.2,b.c.1,c.9.1",
    "8x7:437134455112253414753721054631004203501612:0.9.1,0.2.2,1.0.2,2.6.2,3.1.2,4.2.1,5.d.2,5.0.2,7.6.1,8.4.2,a.b.2,a.8.2,b.c.1",
    "8x7:203504238553252703035051723752002435461412:0.1.1,0.2.2,1.5.1,1.3.2,2.b.2,2.4.2,3.9.1,5.8.2,6.2.2,6.7.1,8.9.1,a.6.2,b.c.1,d.b.2",
    "8x7:633231652152613102403312703742762463063033012:0.2.1,1.0.1,3.2.1,4.0.1,5.6.1,5.3.1,6.8.2,7.4.2,8.9.1,9.a.1,b.a.1,c.b.2,d.c.1,e.d.2",
    "9x8:304702344741544575046273024222102062253452871521:0.1.1,0.2.1,1.3.1,2.4.1,4.5.2,5.e.1,6.2.2,6.b.2,7.5.2,8.9.2,8.6.2,a.0.2,c.d.2,c.7.1,f.4.1",
    "9x8:802824303853334872374534511551173152111621003022:0.1.1,1.3.2,2.0.1,2.4.1,3.5.1,4.7.2,4.6.1,6.5.1,7.9.1,8.7.1,a.6.2,b.a.1,c.b.1,d.1.1,e.2.1,e.f.2",
    "9x8:804606406436824852663034073001262473871204241452222:0.4.2,1.0.2,1.6.2,2.1.2,2.3.2,3.f.2,4.5.2,7.3.2,7.8.1,8.b.2,9.7.1,a.6.1,b.c.1,d.2.2,d.g.2,e.a.1",
    "9x8:605644673104145803441164564534853871332511311372071:0.5.1,0.1.2,1.2.2,3.0.2,3.4.2,4.6.1,4.7.2,5.a.2,7.8.2,9.8.2,a.b.1,c.9.1,d.9.1,e.c.1,f.2.1,g.f.1",
    "9x8:655634615813853213673173245123352542871103701431263562:0.4.1,0.6.1,1.0.1,2.3.2,2.1.2,3.4.1,4.c.1,5.2.1,5.8.2,7.6.2,8.b.2,8.g.1,9.7.1,a.0.2,d.e.1,d.9.2,f.1.1,g.h.2",
    "9x8:573554524253213872724372831743172131612012041811322761341:0.5.1,1.0.1,2.6.2,2.1.1,3.1.2,4.c.1,4.3.1,6.9.2,7.0.1,8.5.1,9.h.1,a.7.1,b.a.1,c.f.1,d.4.1,d.e.1,g.2.1,g.i.1",
    "10x8:233273732072673051703032903922873103844441011123323812622:0.2.1,0.1.1,1.4.1,3.1.1,4.a.2,5.3.1,6.8.1,6.2.1,7.0.1,8.9.2,b.6.1,b.f.2,c.a.1,d.c.1,e.7.1,f.g.1,g.i.2,h.c.2",
    "10x8:544575774143523172973722943025741062372922004203802351862661:0.1.2,1.2.2,2.6.2,3.0.1,3.5.2,4.7.1,4.0.1,7.a.1,8.6.1,9.4.1,9.b.2,c.1.1,d.8.2,e.f.2,e.9.2,f.g.1,g.i.1,h.c.1,j.i.1",
    "10x8:963464266913513245542221314062043843431003824622204802351114132:1.0.1,2.1.2,3.0.2,4.3.1,4.6.1,5.2.2,6.b.1,7.5.1,8.4.1,8.i.1,9.2.2,a.5.2,c.1.1,d.g.2,d.a.1,e.b.2,f.e.2,g.h.2,j.8.2,j.k.2",
    "10x8:624646123945904303444153101664263242353552861974064014512822472:0.j.2,0.1.1,1.3.1,1.9.2,2.0.1,2.7.2,3.f.2,4.3.2,5.4.2,6.1.2,7.c.1,8.5.1,9.e.1,a.9.1,b.6.2,c.d.2,g.a.2,h.i.2,h.g.2,k.f.2",
    "10x8:814614313862674074364111163973024953002922502132223903242703564522:0.3.2,1.0.2,1.4.1,2.1.1,2.6.1,4.9.1,5.4.2,6.k.2,7.2.1,8.6.1,a.g.1,a.5.2,b.9.2,c.e.1,c.a.1,d.b.1,e.j.1,f.8.2,g.i.2,h.d.1,j.h.2,l.k.2",
    "10x8:344044022304844062374673862972505952461221813931101902532171611731:0.4.1,0.6.1,1.0.1,1.5.2,2.d.1,2.1.1,3.a.2,3.0.1,4.8.1,6.7.2,7.9.1,a.h.2,a.i.1,b.9.1,c.8.1,e.4.2,f.b.1,g.3.1,i.l.1,j.6.1,k.e.1",
    "11x9:626822685982221182843144442a46604a02a64472763731302a23003062272112251:0.1.1,0.2.2,1.6.1,2.3.2,4.0.1,5.2.1,6.9.2,7.8.1,7.5.1,8.d.1,9.c.2,a.b.1,a.0.2,b.h.1,e.c.2,f.e.1,g.a.1,h.9.2,i.g.1,i.j.2,k.d.1,l.7.2,m.k.1",
    "11x9:226625605263023102063645561441804833885584283a02a43a81a62083673172152131:0.1.2,0.3.2,1.7.2,2.a.2,2.1.1,3.8.1,4.0.2,4.6.1,5.2.2,6.j.2,7.k.2,9.7.1,a.f.1,a.b.1,b.c.2,c.h.1,d.c.2,e.d.2,f.g.1,g.i.2,j.e.1,l.k.1,m.l.1,n.m.1",
    "11x9:845825a25a82644322245a03045874703273003683302502213073383181662412461612911:0.9.2,1.2.2,1.0.1,2.3.1,4.0.2,4.k.1,5.1.2,6.4.1,7.2.2,8.6.2,8.h.2,a.7.1,b.9.2,c.e.2,c.8.1,d.3.1,f.a.2,g.l.1,g.6.2,h.b.1,i.d.2,j.i.1,l.n.1,m.k.1,n.o.1",
    "11x9:357055002336384783536082303955904514933732a82813843a43763a22643441462133111972:0.9.2,0.4.2,1.0.2,1.7.1,2.1.2,3.6.2,3.0.1,4.5.1,5.e.1,6.d.2,7.4.1,8.a.2,8.3.1,9.p.2,a.c.2,b.f.2,b.6.2,c.9.1,f.g.1,h.e.1,i.5.1,j.h.2,k.g.2,l.k.1,m.i.2,n.3.2,o.n.1",
    "11x9:954914755982454424622223733242482154114512773312172531403603822282841801082062023002:0.3.1,1.0.2,2.0.1,2.e.1,4.2.1,5.6.1,5.4.1,6.k.1,7.5.1,7.9.2,8.2.2,a.3.1,b.4.2,c.f.2,c.b.2,d.1.2,g.e.2,h.8.1,i.j.2,i.5.1,j.n.1,k.m.1,l.a.1,o.l.1,p.o.1,q.p.1,r.q.2",
    "11x9:124173574625925875534643853944a74662962a54234a34264903831704a12503203463003033084441482:0.3.2,0.1.2,1.2.1,2.5.1,3.4.2,3.7.1,4.9.2,5.a.2,6.2.2,7.b.2,8.5.2,9.c.2,d.a.2,e.6.2,e.g.2,f.d.2,g.n.2,h.4.1,i.8.1,j.h.2,k.f.2,l.j.2,m.l.1,o.m.2,o.p.1,p.q.2,q.s.2,r.n.1",
    "13x10:c36c83734c13a85683436475281712074405012213235602a62093872494762511793843b44a01252102561b72b91:0.1.2,2.0.2,2.k.1,3.0.2,4.1.1,5.4.2,6.2.1,6.7.2,7.i.1,8.5.1,9.3.1,a.7.2,a.h.1,b.f.1,b.6.2,c.d.1,c.a.1,d.e.2,e.6.1,e.q.2,f.p.1,g.4.2,h.j.2,j.m.2,l.9.1,m.u.1,n.o.2,n.i.1,o.t.2,r.b.2,s.k.1",
    "13x10:254554234284523202083804022865001a03b63882b43b12b81912462432321951751721c04c54c75773c93a93592572:0.1.2,0.3.1,1.m.1,2.j.2,2.0.1,3.d.1,4.n.1,4.1.1,5.7.1,5.2.1,6.3.2,7.b.1,7.9.2,8.6.1,9.c.1,a.8.1,b.o.2,d.g.1,e.c.2,f.e.1,h.f.1,h.l.1,i.9.2,k.4.1,o.p.2,p.q.2,q.s.2,r.q.1,t.s.1,u.t.2,v.r.2",
    "13x10:433474133975925725112c24631c75275612c43c93693a11745222295493542152092764074351a44562c03043a62022001901:0.8.1,0.1.1,1.3.2,2.0.1,2.l.1,3.9.2,4.7.2,4.3.1,5.4.2,5.g.1,6.b.1,6.2.1,9.d.2,a.1.1,a.i.2,b.f.1,c.9.1,e.d.1,g.n.2,h.5.2,i.j.1,j.e.2,k.g.2,l.p.1,m.i.2,o.a.2,q.c.2,q.u.2,r.n.2,s.7.2,t.o.2,v.t.1,w.v.1,x.s.1",
    "13x10:648445685145624181104825803986221a22302461846c21161c42871501c73b01a71953b82b51c92792592393093075012573551:0.e.2,0.2.2,1.0.2,1.d.1,2.9.2,3.1.2,3.g.1,4.7.1,4.0.2,5.2.1,6.c.2,6.3.2,7.b.1,7.e.2,8.l.1,8.7.1,9.o.2,a.4.1,b.f.1,e.h.1,e.i.1,h.k.1,j.8.1,k.q.1,m.k.1,n.p.1,n.9.2,r.q.1,s.r.1,t.s.1,u.t.2,v.x.2,v.u.1,w.v.2,y.x.1",
    "13x10:583883535383502364235b03065011b25094824201864693a64341b42662a83a34643622b72c83733942c53c34971993c12181b92252:0.1.1,1.k.1,2.q.1,2.0.1,3.0.1,4.7.1,4.2.1,5.3.1,6.2.2,6.z.2,7.a.2,8.5.2,8.b.2,9.8.1,a.i.1,b.f.2,c.a.2,d.6.1,e.g.2,e.1.1,f.v.1,h.5.1,i.o.1,j.e.1,k.p.2,l.g.2,m.r.2,m.j.1,n.c.2,q.l.2,s.p.1,t.s.2,u.o.1,v.y.2,w.t.2,x.3.1",
    "13x10:275233293694994673954472c93626323441073013b26756b45c75b61533c11214564412604b04a72782124804101144162091842732584382:0.7.1,0.2.1,1.j.1,1.0.2,2.3.2,3.4.1,4.8.1,5.3.1,6.4.2,9.e.2,9.5.2,a.9.1,b.7.1,c.0.1,c.x.1,d.l.2,d.c.1,e.g.2,f.6.2,f.r.2,g.i.1,h.8.2,j.m.2,k.h.1,l.n.2,m.10.2,o.t.2,o.9.1,p.e.2,q.h.2,s.a.2,s.v.2,t.p.2,u.o.1,v.w.2,y.g.2,z.f.2,11.10.2"

  ];
  const PORT = () => { try { return window.innerHeight > window.innerWidth * 1.15; } catch (e) { return false; } };

  // ----- פענוח שלב: "WxH:איים:פתרון" -----
  function parse(str) {
    const [wh, isl, sol] = str.split(':');
    const [W, H] = wh.split('x').map(Number);
    const islands = [];
    for (let i = 0; i < isl.length; i += 3) islands.push({ x: parseInt(isl[i], 36), y: parseInt(isl[i + 1], 36), n: +isl[i + 2] });
    const grid = new Int16Array(W * H).fill(-1);
    islands.forEach((p, i) => (grid[p.y * W + p.x] = i));
    // קשתות אפשריות: כל אי והאי הקרוב אליו ימינה ולמטה
    const edges = [];
    islands.forEach((p, a) => {
      for (const h of [true, false]) {
        const cells = [];
        let x = p.x + (h ? 1 : 0), y = p.y + (h ? 0 : 1);
        while (x < W && y < H) {
          const q = grid[y * W + x];
          if (q >= 0) { if (cells.length) edges.push({ a, b: q, h, cells, val: 0, sol: 0, anim: 0, glow: 0, wob: 0 }); break; }
          cells.push(y * W + x);
          if (h) x++; else y++;
        }
      }
    });
    for (const s of sol.split(',')) {
      const [a, b, v] = s.split('.');
      const ia = parseInt(a, 36), ib = parseInt(b, 36);
      const e = edges.find(e => (e.a === ia && e.b === ib) || (e.a === ib && e.b === ia));
      if (e) e.sol = +v;
    }
    const cross = edges.map(() => []);
    for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
      if (edges[i].h === edges[j].h) continue;
      const s = new Set(edges[i].cells);
      if (edges[j].cells.some(c => s.has(c))) { cross[i].push(j); cross[j].push(i); }
    }
    const adj = islands.map(() => []);
    edges.forEach((e, i) => { adj[e.a].push(i); adj[e.b].push(i); });
    return { W, H, islands, edges, cross, adj };
  }

  // ----- מצב -----
  function makeState(g, lvIndex, solved) {
    const P = parse(LEVELS[lvIndex]);
    const S = {
      P, lv: lvIndex, sel: -1, cur: 0, kbd: false, bmode: false, drag: null, hoverE: -1, hoverI: -1, hoverBtn: null,
      hist: [], hints: 0, time: 0, t: 0, won: false, winT: 0, pop: P.islands.map(() => 0), msgT: 0, press: null, pressT: 0, botT: 0, intro: solved ? 99 : 0,
    };
    if (solved) P.edges.forEach(e => { e.val = e.sol; e.anim = 1; });
    layout(g, S);
    return S;
  }
  function layout(g, S) {
    const W = g.W, H = g.H, P = S.P;
    if (W >= H) {
      const side = 150, c = Math.floor(Math.min((W - side - 50) / P.W, (H - 50) / P.H, 76));
      S.c = c; S.bx = Math.round((W - side - c * P.W) / 2 + 10); S.by = Math.round((H - c * P.H) / 2);
      const sx = Math.round((S.bx + c * P.W + W) / 2) + 4;
      S.btns = [{ id: 'undo', x: sx - 42, y: H / 2 - 150, w: 84, h: 84, key: 'Z' }, { id: 'hint', x: sx - 42, y: H / 2 - 42, w: 84, h: 84, key: 'H' }, { id: 'restart', x: sx - 42, y: H / 2 + 66, w: 84, h: 84, key: 'R' }];
    } else {
      const c = Math.floor(Math.min((W - 30) / P.W, (H - 230) / P.H, 76));
      S.c = c; S.bx = Math.round((W - c * P.W) / 2); S.by = Math.round(20 + (H - 210 - c * P.H) / 2);
      const y = H - 140;
      S.btns = [{ id: 'undo', x: W / 2 - 150, y, w: 88, h: 88, key: 'Z' }, { id: 'hint', x: W / 2 - 44, y, w: 88, h: 88, key: 'H' }, { id: 'restart', x: W / 2 + 62, y, w: 88, h: 88, key: 'R' }];
    }
  }
  const ix = (S, i) => S.bx + (S.P.islands[i].x + 0.5) * S.c;
  const iy = (S, i) => S.by + (S.P.islands[i].y + 0.5) * S.c;
  const count = (S, i) => S.P.adj[i].reduce((s, k) => s + S.P.edges[k].val, 0);

  // ----- חוקים -----
  function blocker(S, k) {
    for (const j of S.P.cross[k]) if (S.P.edges[j].val > 0) return j;
    return -1;
  }
  function connected(S) {
    const P = S.P, n = P.islands.length, seen = new Uint8Array(n), st = [0];
    seen[0] = 1;
    let c = 1;
    while (st.length) {
      const a = st.pop();
      for (const k of P.adj[a]) {
        const e = P.edges[k];
        if (!e.val) continue;
        const b = e.a === a ? e.b : e.a;
        if (!seen[b]) { seen[b] = 1; c++; st.push(b); }
      }
    }
    return c === n;
  }
  function solvedNow(S) {
    const P = S.P;
    for (let i = 0; i < P.islands.length; i++) if (count(S, i) !== P.islands[i].n) return false;
    return connected(S);
  }
  // מוסיף גשר (0 → 1 → 2 → 0). זו הפעולה היחידה שמשנה את הלוח: עכבר, מגע, מקלדת, רמז ובוט
  function cycle(g, k, o) {
    const S = g.s, e = S.P.edges[k];
    if (S.won || !e) return false;
    o = o || {};
    const nv = o.to != null ? o.to : (e.val + 1) % 3;
    if (nv > 0 && e.val === 0) {
      const b = blocker(S, k);
      if (b >= 0) {
        S.P.edges[b].wob = 1;
        g.sfx('error');
        msg(g, 'cross');
        return false;
      }
    }
    if (!o.noHist) S.hist.push({ k, v: e.val });
    const was = e.val;
    e.val = nv;
    if (nv > was) { e.anim = was ? 1 : 0; g.sfx('place', { p: nv === 2 ? 1.25 : 1 }); }
    else { e.anim = nv ? 1 : 0; g.tone({ f: 300, f2: 160, dur: 0.12, type: 'triangle', vol: 0.12 }); }
    for (const i of [e.a, e.b]) {
      const c = count(S, i), n = S.P.islands[i].n;
      if (c === n && nv > was) { S.pop[i] = 1; g.tone({ f: 620 + n * 40, f2: 900 + n * 40, dur: 0.12, type: 'sine', vol: 0.11, delay: 0.05 }); }
      if (c > n && nv > was) S.pop[i] = -1;
    }
    hud(g);
    if (solvedNow(S)) win(g);
    return true;
  }
  function undo(g) {
    const S = g.s;
    if (S.won || !S.hist.length) { g.sfx('error'); return; }
    const h = S.hist.pop(), e = S.P.edges[h.k];
    e.val = h.v; e.anim = 1;
    g.sfx('move', { p: 0.8 });
    hud(g);
  }
  function hint(g) {
    const S = g.s;
    if (S.won) return;
    const E = S.P.edges;
    let k = E.findIndex(e => e.val > e.sol);
    if (k < 0) k = E.findIndex(e => e.val < e.sol);
    if (k < 0) return;
    S.hints++;
    const e = E[k];
    S.hist.push({ k, v: e.val });
    const up = e.sol > e.val;
    e.val = e.sol; e.anim = up ? 0 : 1; e.glow = 1;
    g.sfx('power');
    const x = (ix(S, e.a) + ix(S, e.b)) / 2, y = (iy(S, e.a) + iy(S, e.b)) / 2;
    g.burst(x, y, { n: 18, color: ['#fff6b0', '#ffd84d', '#ffffff'], speed: 3, life: 30, gravity: 0 });
    hud(g);
    if (solvedNow(S)) win(g);
  }
  function win(g) {
    const S = g.s;
    S.won = true; S.winT = 0; S.sel = -1; S.bmode = false;
    const stars = S.hints === 0 ? 3 : S.hints <= 2 ? 2 : 1;
    if (!g.demo) g.completeLevel(stars, { text: g.t('result', { t: mmss(S.time), h: S.hints }), delay: 1500 });
  }
  function msg(g, key) { if (!g.demo) g.msg(g.t(key), 1300, '#ffd166'); }
  const mmss = s => { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function hud(g) {
    const S = g.s;
    if (g.demo) return;
    g.hud([[g.t('level'), g.level], [g.t('time'), mmss(S.time)], [g.t('hints'), S.hints]]);
  }
  function press(g, id) {
    const S = g.s;
    S.press = id; S.pressT = 8;
    if (id === 'restart') { g.sfx('click'); g.start(g.level); }
    else if (id === 'undo') undo(g);
    else if (id === 'hint') hint(g);
  }

  // ----- קלט: איזה אי / איזה גשר נמצא בנקודה -----
  function islandAt(S, x, y) {
    const r = S.c * 0.48;
    for (let i = 0; i < S.P.islands.length; i++) if ((ix(S, i) - x) ** 2 + (iy(S, i) - y) ** 2 < r * r) return i;
    return -1;
  }
  function edgeAt(S, x, y) {
    const P = S.P, c = S.c;
    let best = -1, bd = c * 0.4;
    P.edges.forEach((e, k) => {
      const ax = ix(S, e.a), ay = iy(S, e.a), bx = ix(S, e.b), by = iy(S, e.b);
      if (e.h) { if (x > ax + c * 0.3 && x < bx - c * 0.3) { const d = Math.abs(y - ay); if (d < bd) { bd = d; best = k; } } }
      else if (y > ay + c * 0.3 && y < by - c * 0.3) { const d = Math.abs(x - ax); if (d < bd) { bd = d; best = k; } }
    });
    return best;
  }
  const edgeBetween = (S, a, b) => S.P.edges.findIndex(e => (e.a === a && e.b === b) || (e.a === b && e.b === a));
  // השכן באותו כיוון (0 ימינה, 1 למטה, 2 שמאלה, 3 למעלה)
  function edgeDir(S, i, d) {
    const P = S.P;
    for (const k of P.adj[i]) {
      const e = P.edges[k];
      if (d === 0 && e.h && e.a === i) return k;
      if (d === 2 && e.h && e.b === i) return k;
      if (d === 1 && !e.h && e.a === i) return k;
      if (d === 3 && !e.h && e.b === i) return k;
    }
    return -1;
  }
  // תזוזת סמן המקלדת: לאי הכי קרוב בכיוון החץ
  function moveCursor(S, d) {
    const P = S.P, a = P.islands[S.cur];
    const k = edgeDir(S, S.cur, d);
    if (k >= 0) { const e = P.edges[k]; S.cur = e.a === S.cur ? e.b : e.a; return true; }
    let best = -1, bs = 1e9;
    P.islands.forEach((p, i) => {
      const dx = p.x - a.x, dy = p.y - a.y;
      const along = d === 0 ? dx : d === 2 ? -dx : d === 1 ? dy : -dy, side = d % 2 === 0 ? Math.abs(dy) : Math.abs(dx);
      if (along <= 0) return;
      const sc = along + side * 2;
      if (sc < bs) { bs = sc; best = i; }
    });
    if (best >= 0) { S.cur = best; return true; }
    return false;
  }
  const btnAt = (S, x, y) => S.btns.find(b => x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 6 && y <= b.y + b.h + 6) || null;

  // ----- בוט לבדיקות: מתקן גשר אחד בכל פעם, דרך אותה פעולה של הוספת גשר -----
  function botStep(g) {
    const S = g.s;
    if (S.won || ++S.botT < 8) return;
    S.botT = 0;
    const E = S.P.edges;
    let k = E.findIndex(e => e.val > e.sol);
    if (k < 0) k = E.findIndex(e => e.val < e.sol);
    if (k >= 0) cycle(g, k);
  }

  // ----- ציור -----
  function drawSea(g, ctx, W, H, t) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#2bb6d6'); gr.addColorStop(1, '#0d6f9e');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W * 0.35, H * 0.3, 30, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
    rg.addColorStop(0, 'rgba(255,255,255,.18)'); rg.addColorStop(1, 'rgba(0,30,60,.25)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let r = 0; r < 14; r++) {
      const y = (r + 0.5) * H / 14;
      for (let k = 0; k < 7; k++) {
        const x = ((k * 160 + r * 73 + t * (0.25 + (r % 3) * 0.08)) % (W + 120)) - 60;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 12, y - 7, x + 24, y); ctx.quadraticCurveTo(x + 36, y + 7, x + 48, y); ctx.stroke();
      }
    }
  }
  function bridgeLine(g, ctx, x1, y1, x2, y2, w, prog, tone) {
    const len = Math.hypot(x2 - x1, y2 - y1) * prog;
    if (len < 1) return;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.translate(x1, y1); ctx.rotate(ang);
    ctx.fillStyle = 'rgba(0,40,70,.28)'; ctx.fillRect(0, -w / 2 + w * 0.35, len, w);
    const step = w * 0.62;
    for (let s = 0, i = 0; s < len - 1; s += step, i++) {
      ctx.fillStyle = i % 2 ? tone[0] : tone[1];
      g.rr(ctx, s + 1, -w / 2, Math.min(step - 2, len - s - 1), w, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(s + 1, -w / 2, Math.min(step - 2, len - s - 1), w * 0.18);
    }
    ctx.strokeStyle = tone[2]; ctx.lineWidth = Math.max(1.5, w * 0.13);
    ctx.beginPath(); ctx.moveTo(0, -w / 2); ctx.lineTo(len, -w / 2); ctx.moveTo(0, w / 2); ctx.lineTo(len, w / 2); ctx.stroke();
    ctx.restore();
  }
  const WOOD = ['#c98b4c', '#b67a3f', '#5b3417'], WOOD_HINT = ['#ffd86b', '#f2c14e', '#8a5a12'], WOOD_GHOST = ['rgba(255,255,255,.35)', 'rgba(255,255,255,.28)', 'rgba(255,255,255,.5)'];
  function drawEdge(g, ctx, S, k, e, ghost) {
    const c = S.c, r = c * 0.36;
    let x1 = ix(S, e.a), y1 = iy(S, e.a), x2 = ix(S, e.b), y2 = iy(S, e.b);
    if (e.h) { x1 += r; x2 -= r; } else { y1 += r; y2 -= r; }
    const v = ghost ? ghost : e.val;
    if (!v) return;
    const prog = ghost ? 1 : g.ease.out(Math.min(1, e.anim));
    const tone = ghost ? WOOD_GHOST : e.glow > 0.05 ? WOOD_HINT : WOOD;
    const w = c * (v === 2 ? 0.17 : 0.24), off = v === 2 ? c * 0.13 : 0;
    const wob = e.wob > 0 ? Math.sin(e.wob * 20) * e.wob * c * 0.05 : 0;
    ctx.save();
    if (e.wob > 0) ctx.translate(e.h ? 0 : wob, e.h ? wob : 0);
    if (v === 2) {
      if (e.h) { bridgeLine(g, ctx, x1, y1 - off, x2, y2 - off, w, prog, tone); bridgeLine(g, ctx, x1, y1 + off, x2, y2 + off, w, prog, tone); }
      else { bridgeLine(g, ctx, x1 - off, y1, x2 - off, y2, w, prog, tone); bridgeLine(g, ctx, x1 + off, y1, x2 + off, y2, w, prog, tone); }
    } else bridgeLine(g, ctx, x1, y1, x2, y2, w, prog, tone);
    if (e.glow > 0.05) {
      ctx.globalAlpha = e.glow * 0.6; ctx.strokeStyle = '#fff3a0'; ctx.lineWidth = c * 0.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = e.glow * 0.25; ctx.stroke();
    }
    ctx.restore();
  }
  function drawIsland(g, ctx, S, i, sc) {
    const P = S.P, c = S.c, x = ix(S, i), y = iy(S, i), n = P.islands[i].n, cnt = count(S, i);
    const pop = S.pop[i], k = sc * (1 + (pop > 0 ? Math.sin(pop * Math.PI) * 0.18 : 0));
    const shake = pop < 0 ? Math.sin(pop * 25) * c * 0.04 : 0;
    const r = c * 0.4 * k;
    ctx.save(); ctx.translate(x + shake, y);
    // קצף וצל
    ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + Math.sin(S.t * 0.05 + i) * 0.1).toFixed(3) + ')';
    g.circle(ctx, 0, 0, r * 1.14 + Math.sin(S.t * 0.06 + i * 2) * 1.5); ctx.fill();
    ctx.fillStyle = 'rgba(0,40,70,.3)'; g.circle(ctx, r * 0.08, r * 0.14, r); ctx.fill();
    // חול
    const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    gr.addColorStop(0, '#fff1c4'); gr.addColorStop(1, '#e4b964');
    ctx.fillStyle = gr; g.circle(ctx, 0, 0, r); ctx.fill();
    // מרכז: ירוק כשהאי מושלם, אדום כשיש יותר מדי
    const done = cnt === n, over = cnt > n;
    const ir = r * 0.74;
    const gi = ctx.createLinearGradient(0, -ir, 0, ir);
    if (over) { gi.addColorStop(0, '#ff8a7a'); gi.addColorStop(1, '#e0453a'); }
    else if (done) { gi.addColorStop(0, '#9be36f'); gi.addColorStop(1, '#43a63b'); }
    else { gi.addColorStop(0, '#fffaf0'); gi.addColorStop(1, '#f3e2bb'); }
    ctx.fillStyle = gi; g.circle(ctx, 0, 0, ir); ctx.fill();
    ctx.strokeStyle = over ? '#9b1f1a' : done ? '#2c6e2a' : '#b98d45'; ctx.lineWidth = Math.max(2, c * 0.04); ctx.stroke();
    // עץ דקל קטן
    if (c >= 40) {
      ctx.save(); ctx.translate(r * 0.62, -r * 0.58);
      ctx.strokeStyle = '#7a4b22'; ctx.lineWidth = c * 0.045; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, r * 0.35); ctx.quadraticCurveTo(r * 0.05, 0, r * 0.12, -r * 0.25); ctx.stroke();
      ctx.fillStyle = '#2f9e44';
      for (let a = 0; a < 5; a++) {
        const an = -Math.PI / 2 + (a - 2) * 0.62 + Math.sin(S.t * 0.04 + i) * 0.06;
        ctx.save(); ctx.translate(r * 0.12, -r * 0.25); ctx.rotate(an);
        ctx.beginPath(); ctx.ellipse(r * 0.2, 0, r * 0.22, r * 0.07, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    g.text(ctx, n, 0, c * 0.015, { size: Math.round(c * 0.42), weight: 900, color: over || done ? '#ffffff' : '#4a2c10', dir: 'ltr' });
    ctx.restore();
  }
  function drawBoard(g, ctx, S) {
    const P = S.P, c = S.c;
    // נקודות רשת עדינות שעוזרות לראות קווים ישרים
    ctx.fillStyle = 'rgba(255,255,255,.13)';
    for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) { g.circle(ctx, S.bx + (x + 0.5) * c, S.by + (y + 0.5) * c, Math.max(1.5, c * 0.035)); ctx.fill(); }
    // גשר רפאים מתחת לעכבר
    if (!S.won && g.state === 'play') {
      let gk = -1;
      if (S.drag && S.drag.k >= 0) gk = S.drag.k;
      else if (S.hoverE >= 0 && !S.drag) gk = S.hoverE;
      if (gk >= 0) { const e = P.edges[gk]; const nv = (e.val + 1) % 3; if (nv > 0 && (e.val > 0 || blocker(S, gk) < 0)) drawEdge(g, ctx, S, gk, e, nv); }
    }
    P.edges.forEach((e, k) => drawEdge(g, ctx, S, k, e, 0));
    P.islands.forEach((p, i) => {
      let sc = 1;
      if (S.intro < 99) { const u = Math.max(0, Math.min(1, (S.intro - i * 1.3) / 14)); sc = u <= 0 ? 0 : g.ease.back(u); }
      if (sc > 0.01) drawIsland(g, ctx, S, i, sc);
    });
    // בחירה וסמן
    const ring = (i, col, wd) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.globalAlpha = 0.75 + Math.sin(S.t * 0.15) * 0.25; g.circle(ctx, ix(S, i), iy(S, i), c * 0.5); ctx.stroke(); ctx.restore(); };
    if (!S.won && g.state === 'play') {
      if (S.sel >= 0) ring(S.sel, '#ffe14d', 4);
      if (S.kbd) {
        ring(S.cur, S.bmode ? '#ffe14d' : '#ffffff', 3);
        if (S.bmode) {
          for (let d = 0; d < 4; d++) {
            const k = edgeDir(S, S.cur, d);
            if (k < 0) continue;
            const ang = [0, Math.PI / 2, Math.PI, -Math.PI / 2][d], x = ix(S, S.cur) + Math.cos(ang) * c * 0.62, y = iy(S, S.cur) + Math.sin(ang) * c * 0.62;
            ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = '#ffe14d';
            ctx.beginPath(); ctx.moveTo(c * 0.1, 0); ctx.lineTo(-c * 0.06, -c * 0.09); ctx.lineTo(-c * 0.06, c * 0.09); ctx.closePath(); ctx.fill(); ctx.restore();
          }
        }
      }
      if (S.drag && S.drag.moved) {
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.setLineDash([8, 8]); ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ix(S, S.drag.i), iy(S, S.drag.i)); ctx.lineTo(S.drag.x, S.drag.y); ctx.stroke(); ctx.restore();
      }
    }
  }
  function drawIcon(g, ctx, id, x, y, s, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'restart') {
      ctx.lineWidth = s * 0.13;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.34, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
      const a = -Math.PI * 0.35, ax = Math.cos(a) * s * 0.34, ay = Math.sin(a) * s * 0.34;
      ctx.beginPath(); ctx.moveTo(ax + s * 0.19, ay - s * 0.02); ctx.lineTo(ax - s * 0.04, ay - s * 0.19); ctx.lineTo(ax - s * 0.03, ay + s * 0.12); ctx.closePath(); ctx.fill();
    } else if (id === 'undo') {
      ctx.lineWidth = s * 0.13;
      ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.12); ctx.lineTo(s * 0.12, -s * 0.12); ctx.arc(s * 0.12, s * 0.08, s * 0.2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-s * 0.1, s * 0.28); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.36, -s * 0.12); ctx.lineTo(-s * 0.14, -s * 0.32); ctx.lineTo(-s * 0.14, s * 0.08); ctx.closePath(); ctx.fill();
    } else if (id === 'hint') {
      g.circle(ctx, 0, -s * 0.08, s * 0.26); ctx.fill();
      ctx.fillRect(-s * 0.12, s * 0.12, s * 0.24, s * 0.11);
      g.rr(ctx, -s * 0.1, s * 0.26, s * 0.2, s * 0.08, s * 0.03); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; g.circle(ctx, -s * 0.09, -s * 0.15, s * 0.07); ctx.fill();
    }
    ctx.restore();
  }
  function drawButton(g, ctx, S, b) {
    const hot = S.hoverBtn === b.id, down = S.press === b.id && S.pressT > 0, dy = down ? 4 : 0;
    g.rr(ctx, b.x, b.y + 6, b.w, b.h, 22); ctx.fillStyle = 'rgba(0,30,60,.3)'; ctx.fill();
    g.rr(ctx, b.x, b.y + dy, b.w, b.h, 22);
    const gr = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    gr.addColorStop(0, hot ? '#fffdf2' : '#fff4d6'); gr.addColorStop(1, hot ? '#ffe0a0' : '#f0cf86');
    ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3; ctx.stroke();
    drawIcon(g, ctx, b.id, b.x + b.w / 2, b.y + b.h / 2 + dy - (g.touch ? 0 : 6), b.w * 0.62, '#6b3f1d');
    if (!g.touch) g.text(ctx, b.key, b.x + b.w / 2, b.y + b.h - 12 + dy, { size: 14, weight: 800, color: '#8a5a2b' });
  }
  function drawBoat(g, ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y + Math.sin(t * 0.05) * s * 0.05); ctx.rotate(Math.sin(t * 0.04) * 0.05);
    ctx.fillStyle = '#b5532c'; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.lineTo(s * 0.7, s * 0.35); ctx.lineTo(-s * 0.7, s * 0.35); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a3418'; ctx.fillRect(-s * 0.05, -s * 1.3, s * 0.08, s * 1.3);
    ctx.fillStyle = '#fff8e8'; ctx.beginPath(); ctx.moveTo(s * 0.06, -s * 1.25); ctx.lineTo(s * 0.8, -s * 0.15); ctx.lineTo(s * 0.06, -s * 0.15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.moveTo(-s * 0.02, -s * 1.1); ctx.lineTo(-s * 0.6, -s * 0.2); ctx.lineTo(-s * 0.02, -s * 0.2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  const T = {
    he: { title: 'איי הגשרים', help: ['חבר את האיים בגשרים: המספר על כל אי = כמה גשרים יוצאים ממנו', 'גשרים רק ישרים, עד 2 בין שני איים, ואסור שיחצו זה את זה', 'בסוף כל האיים צריכים להיות מחוברים לרשת אחת', 'לחץ על המים בין שני איים (או גרור מאי לאי) כדי להוסיף גשר; לחיצה שלישית מוחקת', 'מקלדת: חצים לזוז בין איים, רווח ואז חץ — גשר, Z ביטול, H רמז'], helpTouch: ['חבר את האיים בגשרים: המספר על כל אי = כמה גשרים יוצאים ממנו', 'גשרים רק ישרים, עד 2 בין שני איים, ואסור שיחצו זה את זה', 'בסוף כל האיים צריכים להיות מחוברים לרשת אחת', 'הקש על המים בין שני איים (או גרור מאי לאי) כדי להוסיף גשר; הקשה שלישית מוחקת'], hints: 'רמזים', cross: 'גשרים לא יכולים לחצות זה את זה!', result: 'זמן: {t} · רמזים: {h}' },
    en: { title: 'Bridge Islands', help: ['Connect the islands with bridges: each number = how many bridges leave that island', 'Bridges are straight, at most 2 between two islands, and they never cross', 'In the end every island must be linked into one network', 'Click the water between two islands (or drag island to island) to add a bridge; a third click removes it', 'Keys: arrows move between islands, Space then an arrow builds, Z undo, H hint'], helpTouch: ['Connect the islands with bridges: each number = how many bridges leave that island', 'Bridges are straight, at most 2 between two islands, and they never cross', 'In the end every island must be linked into one network', 'Tap the water between two islands (or drag island to island) to add a bridge; a third tap removes it'], hints: 'Hints', cross: "Bridges can't cross each other!", result: 'Time: {t} · Hints: {h}' },
    ar: { title: 'جزر الجسور', help: ['صِل الجزر بالجسور: الرقم على كل جزيرة = عدد الجسور الخارجة منها', 'الجسور مستقيمة، جسران على الأكثر بين جزيرتين، ولا تتقاطع أبداً', 'في النهاية يجب أن تتصل كل الجزر في شبكة واحدة', 'انقر على الماء بين جزيرتين (أو اسحب من جزيرة لأخرى) لإضافة جسر؛ النقرة الثالثة تحذفه', 'المفاتيح: الأسهم للتنقل، المسافة ثم سهم للبناء، Z تراجع، H تلميح'], helpTouch: ['صِل الجزر بالجسور: الرقم على كل جزيرة = عدد الجسور الخارجة منها', 'الجسور مستقيمة، جسران على الأكثر بين جزيرتين، ولا تتقاطع أبداً', 'في النهاية يجب أن تتصل كل الجزر في شبكة واحدة', 'المس الماء بين جزيرتين (أو اسحب من جزيرة لأخرى) لإضافة جسر؛ اللمسة الثالثة تحذفه'], hints: 'تلميحات', cross: 'الجسور لا يمكن أن تتقاطع!', result: 'الوقت: {t} · التلميحات: {h}' },
    es: { title: 'Islas y Puentes', help: ['Une las islas con puentes: cada número = cuántos puentes salen de esa isla', 'Los puentes son rectos, máximo 2 entre dos islas, y nunca se cruzan', 'Al final todas las islas deben quedar unidas en una sola red', 'Haz clic en el agua entre dos islas (o arrastra de isla a isla) para poner un puente; el tercer clic lo quita', 'Teclas: flechas para moverte, Espacio y una flecha para construir, Z deshacer, H pista'], helpTouch: ['Une las islas con puentes: cada número = cuántos puentes salen de esa isla', 'Los puentes son rectos, máximo 2 entre dos islas, y nunca se cruzan', 'Al final todas las islas deben quedar unidas en una sola red', 'Toca el agua entre dos islas (o arrastra de isla a isla) para poner un puente; el tercer toque lo quita'], hints: 'Pistas', cross: '¡Los puentes no pueden cruzarse!', result: 'Tiempo: {t} · Pistas: {h}' },
    fr: { title: 'Les Îles aux Ponts', help: ["Relie les îles par des ponts : chaque nombre = le nombre de ponts qui partent de l'île", 'Les ponts sont droits, 2 au maximum entre deux îles, et ne se croisent jamais', 'À la fin, toutes les îles doivent former un seul réseau', "Clique sur l'eau entre deux îles (ou glisse d'île en île) pour ajouter un pont ; le 3e clic l'enlève", 'Touches : flèches pour bouger, Espace puis une flèche pour construire, Z annuler, H indice'], helpTouch: ["Relie les îles par des ponts : chaque nombre = le nombre de ponts qui partent de l'île", 'Les ponts sont droits, 2 au maximum entre deux îles, et ne se croisent jamais', 'À la fin, toutes les îles doivent former un seul réseau', "Touche l'eau entre deux îles (ou glisse d'île en île) pour ajouter un pont ; le 3e appui l'enlève"], hints: 'Indices', cross: 'Les ponts ne peuvent pas se croiser !', result: 'Temps : {t} · Indices : {h}' },
    pt: { title: 'Ilhas e Pontes', help: ['Ligue as ilhas com pontes: cada número = quantas pontes saem daquela ilha', 'As pontes são retas, no máximo 2 entre duas ilhas, e nunca se cruzam', 'No final todas as ilhas precisam formar uma só rede', 'Clique na água entre duas ilhas (ou arraste de ilha a ilha) para pôr uma ponte; o 3º clique a remove', 'Teclas: setas para mover, Espaço e uma seta para construir, Z desfazer, H dica'], helpTouch: ['Ligue as ilhas com pontes: cada número = quantas pontes saem daquela ilha', 'As pontes são retas, no máximo 2 entre duas ilhas, e nunca se cruzam', 'No final todas as ilhas precisam formar uma só rede', 'Toque na água entre duas ilhas (ou arraste de ilha a ilha) para pôr uma ponte; o 3º toque a remove'], hints: 'Dicas', cross: 'As pontes não podem se cruzar!', result: 'Tempo: {t} · Dicas: {h}' },
    ru: { title: 'Острова и мосты', help: ['Соедини острова мостами: число на острове = сколько мостов от него отходит', 'Мосты прямые, не больше 2 между двумя островами, и они не пересекаются', 'В конце все острова должны быть связаны в одну сеть', 'Нажми на воду между островами (или протяни от острова к острову), чтобы построить мост; 3-е нажатие убирает его', 'Клавиши: стрелки — ходить, пробел и стрелка — строить, Z — отмена, H — подсказка'], helpTouch: ['Соедини острова мостами: число на острове = сколько мостов от него отходит', 'Мосты прямые, не больше 2 между двумя островами, и они не пересекаются', 'В конце все острова должны быть связаны в одну сеть', 'Коснись воды между островами (или протяни от острова к острову), чтобы построить мост; 3-е касание убирает его'], hints: 'Подсказки', cross: 'Мосты не могут пересекаться!', result: 'Время: {t} · Подсказки: {h}' },
    de: { title: 'Brückeninseln', help: ['Verbinde die Inseln mit Brücken: jede Zahl = so viele Brücken gehen von der Insel ab', 'Brücken sind gerade, höchstens 2 zwischen zwei Inseln, und sie kreuzen sich nie', 'Am Ende müssen alle Inseln ein einziges Netz bilden', 'Klicke aufs Wasser zwischen zwei Inseln (oder zieh von Insel zu Insel) für eine Brücke; der 3. Klick entfernt sie', 'Tasten: Pfeile zum Bewegen, Leertaste und Pfeil zum Bauen, Z zurück, H Tipp'], helpTouch: ['Verbinde die Inseln mit Brücken: jede Zahl = so viele Brücken gehen von der Insel ab', 'Brücken sind gerade, höchstens 2 zwischen zwei Inseln, und sie kreuzen sich nie', 'Am Ende müssen alle Inseln ein einziges Netz bilden', 'Tippe aufs Wasser zwischen zwei Inseln (oder zieh von Insel zu Insel) für eine Brücke; das 3. Tippen entfernt sie'], hints: 'Tipps', cross: 'Brücken dürfen sich nicht kreuzen!', result: 'Zeit: {t} · Tipps: {h}' },
  };

  const DIRK = { ArrowRight: 0, KeyD: 0, ArrowDown: 1, KeyS: 1, ArrowLeft: 2, KeyA: 2, ArrowUp: 3, KeyW: 3 };

  GK.register('island-bridges', {
    get w() { return PORT() ? 600 : 880; },
    get h() { return PORT() ? 860 : 620; },
    bg: '#0d6f9e', accent: '#ffd166',
    levels: LEVELS.length,
    text: T,

    init(g) {
      g.s = makeState(g, g.demo ? 7 : g.level - 1, g.demo);
      g.score = 0;
      hud(g);
    },
    step(g) {
      const S = g.s;
      S.t++;
      if (S.intro < 99) S.intro++;
      if (S.pressT > 0) S.pressT--;
      if (!S.won) S.time += 1 / 60;
      for (const e of S.P.edges) {
        if (e.anim < 1) e.anim = Math.min(1, e.anim + 0.09);
        if (e.glow > 0) e.glow = Math.max(0, e.glow - 0.012);
        if (e.wob > 0) e.wob = Math.max(0, e.wob - 0.04);
      }
      for (let i = 0; i < S.pop.length; i++) {
        if (S.pop[i] > 0) S.pop[i] = Math.max(0, S.pop[i] - 0.06);
        else if (S.pop[i] < 0) S.pop[i] = Math.min(0, S.pop[i] + 0.04);
      }
      if (S.won) {
        S.winT++;
        const P = S.P;
        if (S.winT % 5 === 0 && S.winT / 5 <= P.islands.length) {
          const i = S.winT / 5 - 1;
          S.pop[i] = 1;
          g.burst(ix(S, i), iy(S, i), { n: 12, color: ['#ffd166', '#9be36f', '#ffffff', '#ff8fab'], speed: 3, life: 34, gravity: 0.05 });
          g.tone({ f: 520 + (i % 8) * 70, dur: 0.08, type: 'triangle', vol: 0.08 });
        }
      }
      if (S.time - (S.lastHud || 0) >= 1) { S.lastHud = Math.floor(S.time); hud(g); }
    },
    idle(g) { const S = g.s; if (S) { S.t++; if (S.intro < 99) S.intro++; } },
    bot: botStep,

    onKey(g, e) {
      const S = g.s, c = e.code;
      if (S.won) return;
      const d = DIRK[c];
      if (d !== undefined) {
        if (!S.kbd) { S.kbd = true; return; }
        if (S.bmode) {
          const k = edgeDir(S, S.cur, d);
          if (k >= 0) cycle(g, k); else g.sfx('error');
          S.bmode = false;
        } else if (moveCursor(S, d)) g.sfx('tick');
        return;
      }
      if (e.repeat) return;
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') { if (!S.kbd) { S.kbd = true; return; } S.bmode = !S.bmode; g.sfx('click'); }
      else if (c === 'KeyZ' || c === 'KeyU' || c === 'Backspace') press(g, 'undo');
      else if (c === 'KeyH') press(g, 'hint');
      else if (c === 'KeyR') press(g, 'restart');
    },

    onPointer(g, type, p) {
      const S = g.s;
      if (type === 'move') {
        if (p.kind === 'mouse') S.kbd = false;
        const b = btnAt(S, p.x, p.y);
        S.hoverBtn = b && p.kind !== 'touch' ? b.id : null;
        S.hoverE = p.kind === 'touch' || islandAt(S, p.x, p.y) >= 0 ? -1 : edgeAt(S, p.x, p.y);
        if (S.drag && p.down) {
          S.drag.x = p.x; S.drag.y = p.y;
          const dx = p.x - ix(S, S.drag.i), dy = p.y - iy(S, S.drag.i);
          if (Math.hypot(dx, dy) > S.c * 0.45) {
            S.drag.moved = true;
            const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
            S.drag.k = edgeDir(S, S.drag.i, d);
          } else S.drag.k = -1;
        }
        return;
      }
      if (S.won) return;
      if (type === 'down') {
        const b = btnAt(S, p.x, p.y);
        if (b) { press(g, b.id); return; }
        const i = islandAt(S, p.x, p.y);
        if (i >= 0) { S.drag = { i, x: p.x, y: p.y, moved: false, k: -1 }; return; }
        const k = edgeAt(S, p.x, p.y);
        if (k >= 0) { S.sel = -1; cycle(g, k); }
        else S.sel = -1;
        return;
      }
      if (type === 'up' && S.drag) {
        const D = S.drag;
        S.drag = null;
        if (D.moved) { if (D.k >= 0) cycle(g, D.k); else g.sfx('error'); S.sel = -1; return; }
        // הקשה על אי: בוחרים אותו, והקשה על אי שכן בונה גשר ביניהם
        if (S.sel >= 0 && S.sel !== D.i) {
          const k = edgeBetween(S, S.sel, D.i);
          if (k >= 0) { cycle(g, k); S.sel = -1; return; }
        }
        S.sel = S.sel === D.i ? -1 : D.i;
        S.cur = D.i;
        g.sfx('tick');
      }
    },

    draw(g, ctx) {
      const S = g.s;
      if (!S) return;
      drawSea(g, ctx, g.W, g.H, S.t);
      if (g.demo) { drawBoat(g, ctx, g.W * 0.12, g.H * 0.88, 26, S.t); drawBoat(g, ctx, g.W * 0.9, g.H * 0.12, 20, S.t + 50); }
      drawBoard(g, ctx, S);
      if (!g.demo) for (const b of S.btns) drawButton(g, ctx, S, b);
    },

    cover(ctx, w, h, k) {
      const S = makeState({ W: w, H: h }, 12, true);
      const P = S.P;
      S.c = Math.floor(Math.min((w - 60) / P.W, (h - 40) / P.H)); S.bx = (w - S.c * P.W) / 2; S.by = (h - S.c * P.H) / 2; S.t = 30;
      drawSea(k, ctx, w, h, 40);
      drawBoat(k, ctx, 70, h - 60, 30, 10);
      drawBoat(k, ctx, w - 60, 70, 24, 70);
      // גשר אחד נשאר רפאים, כמו באמצע משחק
      const gk = P.edges.findIndex(e => e.sol === 2);
      P.edges[gk].val = 0;
      P.edges.forEach((e, i) => drawEdge(k, ctx, S, i, e, 0));
      drawEdge(k, ctx, S, gk, P.edges[gk], 2);
      P.islands.forEach((p, i) => drawIsland(k, ctx, S, i, 1));
      const gr = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,20,40,.35)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    },
  });
})();
