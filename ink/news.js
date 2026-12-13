/* Floating Ink: newspapers. This file loads only when a newspaper is opened or made (loadNewsKit in index.html).
   A newspaper is a document in the same list, store, versions, trash and backup, whose meta.kind is 'news' and whose
   body is JSON (README "עיתון"):
   { v: 1, dir: 'rtl' | 'ltr', size: 'a4' | 'a3' | 'letter' | 'a5', look (fonts, colors and rules: LOOKS), cols (the grid: columns
     across a page), name, tag (a line under the name), issue, date (all as written), and when set: paper (PAPERS), pb (a border
     around each page: PBORDERS), pnum (how pages are numbered: PNUMS), hdate (the Hebrew date), price, next (a line about the
     next issue), logo (a picture beside the name),
     pages: [{ id, sec (the page's section, in its running head), solp (the page of answers), fr: [frames, back to front] }] }
   A frame: { id, t, x, w (grid columns, counted from where a line starts: the right in Hebrew), y, h (millimetres from the
   top margin), ...what each kind has }
     mast   the newspaper's name across the top (its words are the newspaper's own: name, tag, issue, date)
     art    an article: kick (a small label over the title), head, sub (a line under it), by (who wrote it), body (HTML <p>s),
            c (columns of text in the frame), hs (the title's size in pt, when set), nx (the frame the article goes on in)
     cont   where an article goes on: of (the article), c, nx (the next one). Its words are the article's: the text runs
            from frame to frame, and each says on which page it goes on ("המשך בעמוד")
     pic    src, cap (the words under it), fit ('cover' | 'contain'), credit (the photographer), flt ('bw' | 'sepia'),
            pos (which part shows: t b s e), ov (the caption over the picture)
     gal    a gallery: ims [{ src }] (2 to 4), cap, credit, flt
     quote  text, who        box  head, body        rule  (a line)
     wx     the weather: city, days [{ d, i (sun part cloud rain storm snow wind), hi, lo }]
     cx     a crossword: head, cw, ch (squares across and down), ws [{ a (answer), c (clue), r, k (row and square from where a
            line starts), d ('a' across | 'd' down) }], sol (show the answers)
     strip  a comic strip: head, pn [{ src, text }]
     ad     an advertisement: head, body, price, src, v (1..3, its border)
   An article can also have al, fs, lh, dc, cr (its text) and hc, ha, ks (its title). Any frame but a line can have st (its
   border, background, corners, shadow, padding), and any frame lk (locked). README "עיתון" has what each one means
   The sections (sudoku, word search, poll, interview, QR code, the yellow note that never prints and the rest) are kinds of
   their own, each described in SEC
   Pages are laid out in HTML (columns, text and right to left come from the browser) and drawn to pictures for PDF, printing,
   pictures and the list through an SVG with the fonts inside (pageCanvas).
   It works with the app's own helpers from index.html (h, T, N_, toast, modal, markDirty, S, PREFS...) */
(() => {
'use strict';

/* =========================================================
   sizes, looks, kinds
   ========================================================= */
const SIZES = {
  a4: { n: 'A4', w: 210, h: 297, mt: 12, mb: 12, ms: 11, gut: 4 },
  a3: { n: 'A3', w: 297, h: 420, mt: 15, mb: 15, ms: 14, gut: 5 },
  letter: { n: 'Letter', w: 215.9, h: 279.4, mt: 12, mb: 12, ms: 11, gut: 4 },
  a5: { n: 'A5', w: 148, h: 210, mt: 9, mb: 9, ms: 8, gut: 3 },
};
const SIZE_K = { a3: 1.3, a5: 0.72 };   // titles grow and shrink with the page
const SIZE_T = { a4: N_('דף רגיל להדפסה'), a3: N_('דף כפול, כמו עיתון גדול'), letter: N_('הדף הרגיל באמריקה'), a5: N_('חצי דף, כמו חוברת קטנה') };
/* the whole newspaper's paper, a border around each page, and how pages are numbered (README "עיתון", "עמודים") */
const PAPERS = ['', 'cream', 'old', 'gray'], PAPER_N = { '': N_('לבן'), cream: N_('שמנת'), old: N_('נייר ישן'), gray: N_('אפור') };
const PBORDERS = ['', 'thin', 'double', 'dots'];
const PNUMS = ['', 'dash', 'word', 'end', 'none'];
/* a look: the fonts of the name, titles, text and small labels, its color (ac), a light tint for boxes, and its rules.
   All the fonts are loaded by the app already (#docFonts) */
const LOOKS = {
  classic: { n: N_('קלאסי'), mast: 'Frank Ruhl Libre', mw: 900, head: 'Frank Ruhl Libre', hw: 700, body: 'David Libre', kick: 'Heebo', ac: '#1d1d1f', tint: '#f2f0ea', rule: 'double' },
  school: { n: N_('בית ספר'), mast: 'Secular One', mw: 400, head: 'Rubik', hw: 700, body: 'Assistant', kick: 'Rubik', ac: '#1f5fd1', tint: '#e9f0ff', rule: 'band' },
  sport: { n: N_('ספורט'), mast: 'Karantina', mw: 700, head: 'Karantina', hw: 700, body: 'Heebo', kick: 'Heebo', ac: '#d62828', tint: '#fdeceb', rule: 'thick', hk: 1.35 },
  science: { n: N_('מדע וטבע'), mast: 'Rubik', mw: 700, head: 'Rubik', hw: 700, body: 'Assistant', kick: 'Rubik', ac: '#0f7a64', tint: '#e7f5f0', rule: 'thin' },
  kids: { n: N_('ילדים'), mast: 'Fredoka', mw: 700, head: 'Varela Round', hw: 400, body: 'Varela Round', kick: 'Fredoka', ac: '#e8590c', tint: '#fff3e2', rule: 'dots', round: true },
  magazine: { n: N_('מגזין'), mast: 'Bellefair', mw: 400, head: 'Frank Ruhl Libre', hw: 700, body: 'Assistant', kick: 'Assistant', ac: '#6f2dbd', tint: '#f3ecfb', rule: 'thin' },
  vintage: { n: N_('וינטג׳'), mast: 'Frank Ruhl Libre', mw: 900, head: 'Frank Ruhl Libre', hw: 700, body: 'David Libre', kick: 'Frank Ruhl Libre', ac: '#7b4a1e', tint: '#f1e6cc', rule: 'double' },
  pastel: { n: N_('פסטל'), mast: 'Fredoka', mw: 700, head: 'Rubik', hw: 700, body: 'Assistant', kick: 'Rubik', ac: '#ae3ec9', tint: '#fdeef8', rule: 'thin', round: true },
  tabloid: { n: N_('צהובון'), mast: 'Suez One', mw: 400, head: 'Suez One', hw: 400, body: 'Heebo', kick: 'Heebo', ac: '#e03131', tint: '#fff3bf', rule: 'thick', hk: 1.2 },
  comic: { n: N_('קומיקס'), mast: 'Amatic SC', mw: 700, head: 'Fredoka', hw: 700, body: 'Varela Round', kick: 'Fredoka', ac: '#1971c2', tint: '#e7f5ff', rule: 'thick', round: true },
  minimal: { n: N_('מינימלי'), mast: 'IBM Plex Sans Hebrew', mw: 700, head: 'IBM Plex Sans Hebrew', hw: 600, body: 'IBM Plex Sans Hebrew', kick: 'IBM Plex Sans Hebrew', ac: '#343a40', tint: '#f8f9fa', rule: 'none' },
};
const LOOK_KEYS = Object.keys(LOOKS);
const KINDS = {
  mast: { n: N_('שם העיתון'), ic: 'title' },
  art: { n: N_('כתבה'), ic: 'article', w: 3, h: 90 },
  cont: { n: N_('המשך כתבה'), ic: 'link' },
  pic: { n: N_('תמונה'), ic: 'image', w: 2, h: 56 },
  gal: { n: N_('גלריה'), ic: 'photo_library', w: 4, h: 62 },
  quote: { n: N_('ציטוט'), ic: 'format_quote', w: 2, h: 40 },
  box: { n: N_('תיבה'), ic: 'sticky_note_2', w: 2, h: 56 },
  rule: { n: N_('קו'), ic: 'horizontal_rule', w: 6, h: 4 },
  wx: { n: N_('מזג אוויר'), ic: 'thermostat', w: 2, h: 46, d: N_('תחזית לכמה ימים. לחיצה על תמונה של יום מחליפה אותה') },
  cx: { n: N_('תשבץ'), ic: 'grid_on', w: 4, h: 84, d: N_('כותבים מילים והגדרות, והתשבץ נבנה לבד') },
  strip: { n: N_('רצועת קומיקס'), ic: 'view_column', w: 6, h: 62, d: N_('רצועת קומיקס: משבצות עם ציור או תמונה ובלון דיבור') },
  ad: { n: N_('פרסומת'), ic: 'sell', w: 2, h: 52, d: N_('מודעה במסגרת, עם מחיר ותמונה') },
};
const ICONS = ['sun', 'part', 'cloud', 'rain', 'storm', 'snow', 'wind'];
const ICON_N = { sun: N_('שמש'), part: N_('מעונן חלקית'), cloud: N_('מעונן'), rain: N_('גשם'), storm: N_('סערה'), snow: N_('שלג'), wind: N_('רוח') };
const MAX_PAGES = 40, MAX_FRAMES = 60, MAX_TEXT = 60000, MIN_H = 8, SNAP = 2;
const PT = 25.4 / 72;   // millimetres in a point

/* how a frame itself looks (st): bd its border, bg its background, rd round corners, sh a shadow, pd its padding in mm.
   Kinds with padding of their own (PADDED) keep it unless pd is set; the others get some once they have a border or a background */
const BORDERS = ['none', 'thin', 'thick', 'double', 'dashed'];
const BORDER_N = { none: N_('בלי@border'), thin: N_('דקה@border'), thick: N_('עבה@border'), double: N_('כפולה@border'), dashed: N_('מקווקו@border') };
const PADDED = new Set(['box', 'wx', 'ad', 'quote']);
const BG_COLORS = ['#fff8e1', '#fff3e0', '#fce4ec', '#f3e5f5', '#e3f2fd', '#e0f7fa', '#e8f5e9', '#eceff1', '#212529'];
const HEAD_COLORS = ['#c62828', '#d9480f', '#2b8a3e', '#1864ab', '#5f3dc4', '#a61e4d', '#495057'];
const okColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const isDark = c => { const v = parseInt(c.slice(1), 16); return ((v >> 16) * 299 + ((v >> 8) & 255) * 587 + (v & 255) * 114) / 1000 < 120; };
/* an article's text (al, fs, lh, cr: the lines between its columns), its title (hc color, ha 'c' centered, ks the label's
   style) and a big first letter (dc) */
const ALIGNS = { j: 'justify', s: 'start', c: 'center' };
const SPACING = [[1.15, N_('צפוף')], [1.32, N_('רגיל@spacing')], [1.6, N_('מרווח')]];
const KICKS = [['', N_('רגיל@kicker')], ['pill', N_('תווית')], ['bar', N_('פס בצד')], ['line', N_('קו מתחת')]];
const BODY_PT = 9.5, READ_WPM = 180;   // the text's size, and the words read in a minute (for the reading time)
/* a picture's place in its frame (pos) as object-position: s and e are the sides where lines start and end */
const POS_KEYS = ['c', 't', 'b', 's', 'e'];
const objPos = (p, dir) => ({ t: 'center top', b: 'center bottom', s: (dir === 'rtl' ? 'right' : 'left') + ' center', e: (dir === 'rtl' ? 'left' : 'right') + ' center' })[p] || 'center';
const num = (v, lo, hi, d) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const str = (v, max = 400) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, max);
const snapH = v => Math.round(v / SNAP) * SNAP;

/* the grid of a page: where column x starts and how wide w columns are, in millimetres from the page's start edge */
function grid(N) {
  const z = SIZES[N.size] || SIZES.a4;
  const inner = z.w - 2 * z.ms, colW = (inner - (N.cols - 1) * z.gut) / N.cols;
  return { z, colW, inner, H: z.h - z.mt - z.mb, at: x => z.ms + x * (colW + z.gut), span: w => w * colW + (w - 1) * z.gut };
}

/* =========================================================
   weather pictures: plain lines, so they print in black and white too
   ========================================================= */
const CLOUD = 'M7 18h10.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.4 9.6 4.2 4.2 0 0 0 7 18z';
const WX_SVG = {
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/>',
  part: '<circle cx="9" cy="8.5" r="3.4"/><path d="M9 2.2v1.6M3 8.5h1.6M4.7 4.2l1.1 1.1M13.3 4.2l-1.1 1.1"/><path d="M9.5 20h8.3a3.4 3.4 0 0 0 .5-6.75 4.6 4.6 0 0 0-8.8-1.2A3.6 3.6 0 0 0 9.5 20z"/>',
  cloud: '<path d="' + CLOUD + '"/>',
  rain: '<path d="M7 15h10.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.4 6.6 4.2 4.2 0 0 0 7 15z"/><path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5"/>',
  storm: '<path d="M7 14.5h10.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.4 6.1 4.2 4.2 0 0 0 7 14.5z"/><path d="M12.5 14.5 10 18.5h3.5L11 22.5"/>',
  snow: '<path d="M7 14.5h10.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.4 6.1 4.2 4.2 0 0 0 7 14.5z"/><path d="M8.5 18v3M7 19.5h3M15.5 18v3M14 19.5h3M12 19.5v3M10.5 21h3"/>',
  wind: '<path d="M3 9h11.5a2.5 2.5 0 1 0-2.5-2.5M3 13h15.5a2.5 2.5 0 1 1-2.5 2.5M3 17h8"/>',
};
const wxSvg = i => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (WX_SVG[i] || WX_SVG.sun) + '</svg>';

/* =========================================================
   crosswords: words and clues in, a grid out (README "עיתון", "תשבץ")
   ========================================================= */
// Hebrew crosswords write the end letters (ך ם ן ף ץ) like the others, so a word can cross another at its last letter
const FINALS = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const cxNorm = s => [...String(s || '').toLocaleUpperCase()].map(ch => FINALS[ch] || ch).filter(ch => /\p{L}/u.test(ch)).join('');
/* builds a crossword from [{ a, c }]: each word crosses one already placed, no two words touch side by side, and it stays
   within max squares each way. Tries several orders and keeps the one that holds the most words in the smallest box */
function cxBuild(list, max = 13) {
  const seen = new Set(), words = [];
  for (const o of list || []) {
    const a = cxNorm(o && o.a);
    if (a.length < 2 || a.length > max || seen.has(a)) continue;
    seen.add(a); words.push({ a, c: str(o.c, 200).trim() });
  }
  if (!words.length) return { cw: 0, ch: 0, ws: [], left: [] };
  let best = null, seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let tr = 0; tr < 60; tr++) {
    const order = [...words].sort((p, q) => q.a.length - p.a.length);
    if (tr) for (let i = order.length - 1; i > 1; i--) { const j = 1 + Math.floor(rnd() * i); [order[i], order[j]] = [order[j], order[i]]; }
    const r = cxTry(order, max);
    const score = r.ws.length * 10000 - r.cw * r.ch;
    if (!best || score > best.score) best = { ...r, score };
    if (best.ws.length === words.length && tr >= 12) break;
  }
  const inGrid = new Set(best.ws.map(w => w.a));
  return { cw: best.cw, ch: best.ch, ws: best.ws, left: words.filter(w => !inGrid.has(w.a)) };
}
function cxTry(order, max) {
  const g = new Map(), placed = [];
  const key = (r, k) => r * 1000 + k;
  const at = (r, k) => g.get(key(r, k));
  let r0 = 0, r1 = 0, k0 = 0, k1 = 0;
  const fits = (w, r, k, d) => {
    const dr = d === 'd' ? 1 : 0, dk = d === 'a' ? 1 : 0, n = w.length;
    if (at(r - dr, k - dk) || at(r + dr * n, k + dk * n)) return -1;
    let cross = 0;
    for (let i = 0; i < n; i++) {
      const rr = r + dr * i, kk = k + dk * i, c = at(rr, kk);
      if (c) { if (c !== w[i]) return -1; cross++; continue; }
      if (at(rr + dk, kk + dr) || at(rr - dk, kk - dr)) return -1;   // a letter beside it would make a word that isn't there
    }
    const nr0 = Math.min(r0, r), nr1 = Math.max(r1, r + dr * (n - 1)), nk0 = Math.min(k0, k), nk1 = Math.max(k1, k + dk * (n - 1));
    if (nr1 - nr0 + 1 > max || nk1 - nk0 + 1 > max) return -1;
    return cross === n ? -1 : cross;
  };
  const put = (o, r, k, d) => {
    const dr = d === 'd' ? 1 : 0, dk = d === 'a' ? 1 : 0;
    for (let i = 0; i < o.a.length; i++) g.set(key(r + dr * i, k + dk * i), o.a[i]);
    placed.push({ a: o.a, c: o.c, r, k, d });
    r0 = Math.min(r0, r); r1 = Math.max(r1, r + dr * (o.a.length - 1)); k0 = Math.min(k0, k); k1 = Math.max(k1, k + dk * (o.a.length - 1));
  };
  const rest = [];
  put(order[0], 0, 0, 'a');
  for (const o of order.slice(1)) {
    let pick = null;
    for (const p of placed) for (let i = 0; i < p.a.length; i++) for (let j = 0; j < o.a.length; j++) {
      if (p.a[i] !== o.a[j]) continue;
      const d = p.d === 'a' ? 'd' : 'a';
      const pr = p.r + (p.d === 'd' ? i : 0), pk = p.k + (p.d === 'a' ? i : 0);
      const r = d === 'd' ? pr - j : pr, k = d === 'a' ? pk - j : pk;
      const c = fits(o.a, r, k, d);
      if (c < 1) continue;
      const area = (Math.max(r1, r + (d === 'd' ? o.a.length - 1 : 0)) - Math.min(r0, r) + 1) * (Math.max(k1, k + (d === 'a' ? o.a.length - 1 : 0)) - Math.min(k0, k) + 1);
      const sc = c * 1000 - area;
      if (!pick || sc > pick.sc) pick = { r, k, d, sc };
    }
    if (pick) put(o, pick.r, pick.k, pick.d); else rest.push(o);
  }
  // a second chance for the ones left out, now that more letters stand in the grid
  for (const o of rest) {
    let pick = null;
    for (const p of placed) for (let i = 0; i < p.a.length; i++) for (let j = 0; j < o.a.length; j++) {
      if (p.a[i] !== o.a[j]) continue;
      const d = p.d === 'a' ? 'd' : 'a';
      const pr = p.r + (p.d === 'd' ? i : 0), pk = p.k + (p.d === 'a' ? i : 0);
      const r = d === 'd' ? pr - j : pr, k = d === 'a' ? pk - j : pk;
      const c = fits(o.a, r, k, d);
      if (c >= 1 && (!pick || c > pick.c)) pick = { r, k, d, c };
    }
    if (pick) put(o, pick.r, pick.k, pick.d);
  }
  return { cw: k1 - k0 + 1, ch: r1 - r0 + 1, ws: placed.map(w => ({ ...w, r: w.r - r0, k: w.k - k0 })) };
}
/* the numbers: every square where a word starts, in reading order (top to bottom, from where a line starts) */
function cxNumbers(F) {
  const starts = new Map();
  for (const w of F.ws) starts.set(w.r * 1000 + w.k, 0);
  const order = [...starts.keys()].sort((p, q) => p - q);
  order.forEach((key, i) => starts.set(key, i + 1));
  return starts;
}
function cxLetters(F) {
  const g = new Map();
  for (const w of F.ws) for (let i = 0; i < w.a.length; i++) g.set((w.r + (w.d === 'd' ? i : 0)) * 1000 + w.k + (w.d === 'a' ? i : 0), w.a[i]);
  return g;
}

/* =========================================================
   reading a newspaper safely: from the store, a backup, a .fink file or Claude
   ========================================================= */
const okId = (v, ids) => { let id = typeof v === 'string' && /^[\w-]{1,40}$/.test(v) && !ids.has(v) ? v : uid(); ids.add(id); return id; };
const okSrc = v => (typeof v === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,/.test(v) && v.length < 9e6 ? v : '');
const textCols = (c, w) => Math.round(num(c, 1, 4, Math.max(1, Math.min(3, Math.ceil(w / 2)))));
const INLINE = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'SUB', 'SUP', 'BR', 'MARK']);
/* an article's text as paragraphs and subheadings (h3): bold, italic, underline, the highlighter and line breaks stay,
   everything else becomes its words */
function cleanHtml(html, max = MAX_TEXT) {
  const src = h('div');
  src.innerHTML = typeof html === 'string' ? html.slice(0, max * 3) : '';
  const out = h('div');
  let p = null;
  const para = () => { if (!p) { p = h('p'); out.append(p); } return p; };
  const end = () => { p = null; };
  // a span that the browser styled (bold, slanted, underlined, crossed out, colored behind) becomes those tags
  const styled = n => {
    if (n.tagName !== 'SPAN') return null;
    const s = n.style, t = [], d = s.textDecorationLine || s.textDecoration || '', bg = s.backgroundColor;
    if (/^(bold|bolder|[6-9]00)$/.test(s.fontWeight)) t.push('b');
    if (/^(italic|oblique)/.test(s.fontStyle)) t.push('i');
    if (/underline/.test(d)) t.push('u');
    if (/line-through/.test(d)) t.push('s');
    if (bg && bg !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(bg)) t.push('mark');
    return t.length ? t : null;
  };
  const walk = (node, into) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) { if (n.data) (into || para()).append(n.data); continue; }
      if (n.nodeType !== 1) continue;
      const tags = styled(n);
      if (tags) {
        let outer = null, inner = null;
        for (const t of tags) { const e = document.createElement(t); if (inner) inner.append(e); else outer = e; inner = e; }
        walk(n, inner);
        (into || para()).append(outer);
        continue;
      }
      const tag = n.tagName;
      if (INLINE.has(tag)) {
        if (tag === 'BR') { (into || para()).append(h('br')); continue; }
        const e = document.createElement(tag === 'STRONG' ? 'b' : tag === 'EM' ? 'i' : tag.toLowerCase());
        walk(n, e);
        (into || para()).append(e);
        continue;
      }
      if (into) { walk(n, into); continue; }
      if (/^H[1-6]$/.test(tag)) { end(); const s = h('h3'); out.append(s); walk(n, s); end(); }
      else if (/^(P|DIV|LI|BLOCKQUOTE|PRE|TR|SECTION|ARTICLE)$/.test(tag)) { end(); walk(n, null); end(); }
      else walk(n, null);
    }
  };
  walk(src, null);
  for (const q of [...out.children]) if (!q.textContent.trim() && !q.querySelector('br')) q.remove();
  let s = out.innerHTML;
  if (s.length > max * 2) s = s.slice(0, max * 2).replace(/<[^>]*$/, '');
  return s;
}
/* plain words (from Claude or a pasted list) as paragraphs: an empty line or a new line starts the next */
function textToHtml(t) {
  return str(t, MAX_TEXT).split(/\n+/).map(s => s.trim()).filter(Boolean).map(s => '<p>' + esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>') + '</p>').join('');
}
function defDays(start = new Date()) {
  const f = new Intl.DateTimeFormat(I18N_LANG(), { weekday: 'short' });
  const icons = ['sun', 'part', 'sun', 'cloud', 'rain'], hi = [24, 22, 25, 20, 18], lo = [14, 13, 15, 12, 11];
  return icons.map((i, n) => ({ d: f.format(new Date(start.getTime() + n * 864e5)), i, hi: String(hi[n]), lo: String(lo[n]) }));
}
function I18N_LANG() { return (document.documentElement.lang || 'he'); }
function normFrame(f, N, ids) {
  if (!f || typeof f !== 'object' || !KINDS[f.t]) return null;
  const g = grid(N), K = KINDS[f.t];
  const F = { id: okId(f.id, ids), t: f.t };
  F.w = Math.round(num(f.w, 1, N.cols, K.w || N.cols));
  F.x = Math.round(num(f.x, 0, N.cols - F.w, 0));
  F.h = num(f.h, f.t === 'rule' ? 2 : MIN_H, g.H, K.h || 40);
  F.y = num(f.y, 0, g.H - F.h, 0);
  switch (f.t) {
    case 'art':
      F.kick = str(f.kick, 80); F.head = str(f.head, 300); F.sub = str(f.sub, 400); F.by = str(f.by, 120);
      F.body = cleanHtml(f.body); F.c = textCols(f.c, F.w);
      if (f.hs != null && +f.hs > 0) F.hs = num(f.hs, 8, 120, 24);
      if (f.nx) F.nx = str(f.nx, 40);
      if (ALIGNS[f.al] && f.al !== 'j') F.al = f.al;
      if (f.fs != null && +f.fs > 0) F.fs = num(f.fs, 6, 16, BODY_PT);
      if (f.lh != null && +f.lh > 0) F.lh = num(f.lh, 1, 2.2, 1.32);
      if (f.dc) F.dc = true;
      if (okColor(f.hc)) F.hc = f.hc.toLowerCase();
      if (f.ha === 'c') F.ha = 'c';
      if (f.ks && KICKS.some(k => k[0] === f.ks)) F.ks = f.ks;
      if (f.cr === false) F.cr = false;
      break;
    case 'cont': F.of = str(f.of, 40); F.c = textCols(f.c, F.w); if (f.nx) F.nx = str(f.nx, 40); break;
    case 'pic':
      F.src = okSrc(f.src); F.cap = str(f.cap, 400); F.fit = f.fit === 'contain' ? 'contain' : 'cover'; picLook(F, f);
      if (POS_KEYS.includes(f.pos) && f.pos !== 'c') F.pos = f.pos;
      if (f.ov) F.ov = true;
      break;
    case 'gal':
      F.ims = (Array.isArray(f.ims) ? f.ims : []).slice(0, 4).map(p => ({ src: okSrc(p && p.src) }));
      while (F.ims.length < 2) F.ims.push({ src: '' });
      F.cap = str(f.cap, 400); picLook(F, f);
      break;
    case 'quote': F.text = str(f.text, 600); F.who = str(f.who, 120); break;
    case 'box': F.head = str(f.head, 200); F.body = cleanHtml(f.body, 4000); break;
    case 'wx':
      F.city = str(f.city, 60);
      F.days = (Array.isArray(f.days) ? f.days : []).slice(0, 7).map(d => ({ d: str(d && d.d, 20), i: ICONS.includes(d && d.i) ? d.i : 'sun', hi: str(d && d.hi, 6), lo: str(d && d.lo, 6) }));
      if (!F.days.length) F.days = defDays();
      break;
    case 'cx': {
      F.head = str(f.head, 80); F.sol = !!f.sol;
      const ws = (Array.isArray(f.ws) ? f.ws : []).slice(0, 40).map(w => ({ a: cxNorm(w && w.a), c: str(w && w.c, 200), r: Math.round(num(w && w.r, 0, 30, 0)), k: Math.round(num(w && w.k, 0, 30, 0)), d: w && w.d === 'd' ? 'd' : 'a' })).filter(w => w.a.length >= 2);
      // the words must agree where they cross; when they don't, the grid is built again from the words and clues
      const g2 = new Map();
      let ok = true;
      for (const w of ws) for (let i = 0; i < w.a.length && ok; i++) {
        const key = (w.r + (w.d === 'd' ? i : 0)) * 1000 + w.k + (w.d === 'a' ? i : 0);
        if (g2.has(key) && g2.get(key) !== w.a[i]) ok = false;
        g2.set(key, w.a[i]);
      }
      const b = ok && ws.length ? { ws } : cxBuild(ws.map(w => ({ a: w.a, c: w.c })));
      F.ws = b.ws;
      F.cw = F.ws.reduce((m, w) => Math.max(m, w.k + (w.d === 'a' ? w.a.length : 1)), 0);
      F.ch = F.ws.reduce((m, w) => Math.max(m, w.r + (w.d === 'd' ? w.a.length : 1)), 0);
      break;
    }
    case 'strip':
      F.head = str(f.head, 120);
      F.pn = (Array.isArray(f.pn) ? f.pn : []).slice(0, 6).map(p => ({ src: okSrc(p && p.src), text: str(p && p.text, 300) }));
      while (F.pn.length < 2) F.pn.push({ src: '', text: '' });
      break;
    case 'ad': F.head = str(f.head, 120); F.body = str(f.body, 600); F.price = str(f.price, 40); F.src = okSrc(f.src); F.v = Math.round(num(f.v, 1, 3, 1)); break;
    default: if (SEC[f.t]) SEC[f.t].norm(F, f, N);
  }
  const st = f.t !== 'rule' && normSt(f.st);
  if (st) F.st = st;
  if (f.lk) F.lk = true;   // locked: it can't be moved, sized or taken away until it is unlocked (its words can still be written)
  return F;
}
/* what pictures and galleries share: the photographer's name and black and white or sepia */
function picLook(F, f) {
  F.credit = str(f.credit, 120);
  if (f.flt === 'bw' || f.flt === 'sepia') F.flt = f.flt;
}
function normSt(s) {
  if (!s || typeof s !== 'object') return null;
  const o = {};
  if (BORDERS.includes(s.bd)) o.bd = s.bd;
  if (okColor(s.bg)) o.bg = s.bg.toLowerCase();
  if (s.rd) o.rd = true;
  if (s.sh) o.sh = true;
  if (s.pd != null && s.pd !== '' && Number.isFinite(+s.pd)) o.pd = Math.round(num(s.pd, 0, 8, 2));
  return Object.keys(o).length ? o : null;
}
function norm(raw) {
  let o = raw;
  if (typeof o === 'string') { try { o = JSON.parse(o); } catch { o = null; } }
  if (!o || typeof o !== 'object') o = {};
  const N = {
    v: 1,
    dir: o.dir === 'ltr' || o.dir === 'rtl' ? o.dir : (UI_DIR === 'ltr' ? 'ltr' : 'rtl'),
    size: SIZES[o.size] ? o.size : 'a4',
    look: LOOKS[o.look] ? o.look : 'classic',
    cols: Math.round(num(o.cols, 3, 8, 6)),
    name: str(o.name, 120), tag: str(o.tag, 200), issue: str(o.issue, 60), date: str(o.date, 60),
    pages: [],
  };
  // what only some newspapers have is kept only when it is set
  if (PAPERS.includes(o.paper) && o.paper) N.paper = o.paper;
  if (PBORDERS.includes(o.pb) && o.pb) N.pb = o.pb;
  if (PNUMS.includes(o.pnum) && o.pnum) N.pnum = o.pnum;
  for (const [k, max] of [['hdate', 60], ['price', 60], ['next', 200]]) { const v = str(o[k], max).trim(); if (v) N[k] = v; }
  const logo = okSrc(o.logo);
  if (logo) N.logo = logo;
  const ids = new Set();
  for (const pg of (Array.isArray(o.pages) ? o.pages : []).slice(0, MAX_PAGES)) {
    const P = { id: okId(pg && pg.id, ids), fr: [] };
    const sec = str(pg && pg.sec, 40).trim();
    if (sec) P.sec = sec;   // the page's section ("ספורט"), on its running head
    if (pg && pg.solp) P.solp = true;   // the page of answers, made again each time
    for (const f of (Array.isArray(pg && pg.fr) ? pg.fr : []).slice(0, MAX_FRAMES)) { const F = normFrame(f, N, ids); if (F) P.fr.push(F); }
    N.pages.push(P);
  }
  if (!N.pages.length) N.pages.push({ id: uid(), fr: [] });
  fixChains(N);
  return N;
}
/* every frame stays inside its page's grid (after any change that moves or sizes frames) */
function clampGeom(n) {
  const g = grid(n);
  for (const P of n.pages) for (const F of P.fr) {
    F.w = Math.round(clamp(F.w, 1, n.cols)); F.x = Math.round(clamp(F.x, 0, n.cols - F.w));
    F.h = clamp(F.h, F.t === 'rule' ? 2 : MIN_H, g.H); F.y = clamp(F.y, 0, g.H - F.h);
  }
  return n;
}
/* every frame by its id, with its page */
function index(N) {
  const m = new Map();
  N.pages.forEach((P, pi) => P.fr.forEach(F => m.set(F.id, { F, P, pi })));
  return m;
}
/* an article goes on from frame to frame: art -> cont -> cont. Links that point nowhere, back, or at someone else's
   frame are cut, and a cont that belongs to no article is taken away (it holds no words of its own) */
function fixChains(N) {
  const m = index(N), used = new Set();
  for (const { F } of m.values()) {
    if (F.t !== 'art') continue;
    let cur = F;
    used.add(F.id);
    while (cur.nx) {
      const nx = m.get(cur.nx);
      if (!nx || nx.F.t !== 'cont' || used.has(nx.F.id)) { delete cur.nx; break; }
      nx.F.of = F.id; used.add(nx.F.id); cur = nx.F;
    }
  }
  for (const P of N.pages) P.fr = P.fr.filter(F => F.t !== 'cont' || used.has(F.id));
}
/* the frames an article fills, in order */
function chainOf(N, art, m = index(N)) {
  const out = [art];
  let cur = art;
  while (cur.nx && m.has(cur.nx) && out.length < 30) { cur = m.get(cur.nx).F; out.push(cur); }
  return out;
}

/* =========================================================
   new newspapers: the ready ones (TEMPLATES) start with two full pages
   ========================================================= */
const TEMPLATES = [
  { k: 'school', look: 'school', n: N_('עיתון בית ספר'), name: N_('העיתון של הכיתה'), tag: N_('כל מה שקורה אצלנו'), kicks: [N_('חדשות הכיתה'), N_('טיול שנתי'), N_('ספורט'), N_('ראיון')] },
  { k: 'news', look: 'classic', n: N_('חדשות'), name: N_('החדשות שלנו'), tag: N_('העיתון שיוצא כל שבוע'), kicks: [N_('חדשות'), N_('בעולם'), N_('כלכלה'), N_('תרבות')] },
  { k: 'sport', look: 'sport', n: N_('ספורט'), name: N_('שער ספורט'), tag: N_('כל התוצאות, כל המשחקים'), kicks: [N_('כדורגל'), N_('כדורסל'), N_('ג׳ודו'), N_('אתלטיקה')] },
  { k: 'science', look: 'science', n: N_('מדע וטבע'), name: N_('גלילאו הצעיר'), tag: N_('עיתון המדע והטבע'), kicks: [N_('חלל'), N_('בעלי חיים'), N_('המצאות'), N_('כדור הארץ')] },
  { k: 'kids', look: 'kids', n: N_('עיתון ילדים'), name: N_('עיתון הילדים'), tag: N_('חדשות, חידות וצחוקים'), kicks: [N_('חדשות'), N_('חידון'), N_('טבע'), N_('יצירה')] },
  { k: 'magazine', look: 'magazine', n: N_('מגזין'), name: N_('המגזין'), tag: N_('סיפורים, אנשים ורעיונות'), kicks: [N_('כתבת שער'), N_('אנשים'), N_('עיצוב@kicker'), N_('מוזיקה')] },
  { k: 'holiday', look: 'pastel', n: N_('חגים'), name: N_('עיתון החג'), tag: N_('כל מה שצריך לדעת לפני החג'), kicks: [N_('חג שמח'), N_('מתכונים'), N_('משחקים'), N_('יצירה')],
    side: () => [['cd', 46, { what: T('עד החג') }], ['quote', 42, { text: T('חג זה הזמן להיות ביחד'), who: T('המערכת') }], ['box', 70, BOX()]],
    p2: art => [['art', 0, 4, 0, 94, art()], ['rc', 4, 2, 0, 120], ['cg', 0, 4, 96, 60], ['wsr', 0, 4, 158, 115], ['jk', 4, 2, 122, 50], ['pl', 4, 2, 174, 99]] },
  { k: 'yearbook', look: 'school', n: N_('ספר מחזור'), name: N_('ספר המחזור'), tag: N_('השנה שלנו ביחד'), kicks: [N_('רגעים מהשנה'), N_('המורים'), N_('הטיול השנתי'), N_('חלומות')],
    side: () => [['big', 46, { num: '32', text: T('תלמידים בכיתה') }], ['quote', 42, { text: T('היינו כיתה אחת גדולה'), who: T('המחנכת') }], ['box', 70, BOX()]],
    p2: () => [['tl', 0, 2, 0, 120], ['gal', 2, 4, 0, 80, { ims: [{}, {}, {}], cap: T('רגעים מהשנה') }], ['iv', 2, 4, 82, 92], ['cg', 0, 2, 122, 52], ['drw', 0, 2, 176, 97], ['edn', 2, 4, 176, 97]] },
  { k: 'family', look: 'pastel', n: N_('עיתון משפחתי'), name: N_('חדשות המשפחה'), tag: N_('מה קרה אצלנו החודש'), kicks: [N_('חדשות הבית'), N_('טיולים'), N_('מטבח'), N_('סבא וסבתא')],
    side: () => [['cd', 46, { what: T('ליום ההולדת של סבתא') }], ['quote', 42, { text: T('בית זה המקום שבו צוחקים הכי הרבה'), who: T('אבא') }], ['box', 70, BOX()]],
    p2: art => [['art', 0, 4, 0, 94, art()], ['rc', 4, 2, 0, 120], ['ev', 0, 2, 96, 80], ['cg', 2, 2, 96, 80], ['jk', 4, 2, 122, 50], ['ba', 0, 4, 178, 95], ['pl', 4, 2, 174, 99]] },
  { k: 'gaming', look: 'comic', n: N_('גיימינג'), name: N_('גיימינג היום'), tag: N_('משחקים, טיפים ותוצאות'), kicks: [N_('משחק החודש'), N_('טיפים'), N_('תחרויות'), N_('חדש בחנות')],
    side: () => [['pl', 56], ['big', 40, { num: '1,000,000', text: T('שחקנים ביום הראשון') }], ['box', 62, BOX()]],
    p2: art => [['art', 0, 4, 0, 94, art()], ['lg', 4, 2, 0, 60], ['scr', 4, 2, 62, 46], ['iv', 0, 4, 96, 90], ['su', 4, 2, 110, 86], ['bc', 0, 4, 188, 85], ['jk', 4, 2, 198, 75]] },
  { k: 'books', look: 'vintage', n: N_('ספרים'), name: N_('פינת הקריאה'), tag: N_('ספרים שאהבנו וספרים שמחכים לנו'), kicks: [N_('ספר החודש'), N_('המלצות'), N_('ראיון עם סופרת'), N_('קלאסיקה')],
    side: () => [['bc', 56], ['quote', 42, { text: T('ספר הוא חבר שתמיד מחכה לך'), who: T('פתגם') }], ['box', 60, BOX()]],
    p2: art => [['art', 0, 4, 0, 94, art()], ['pl', 4, 2, 0, 64, { head: T('איזה סוג ספרים אתם הכי אוהבים?'), opts: [{ t: T('הרפתקאות'), v: '14' }, { t: T('קומיקס'), v: '11' }, { t: T('מדע'), v: '6' }] }],
      ['iv', 0, 4, 96, 100, { head: T('ראיון עם סופרת') }], ['rdl', 4, 2, 66, 50], ['edn', 4, 2, 118, 76], ['toc', 4, 2, 196, 77], ['cx', 0, 4, 198, 75, CXT()]] },
  { k: 'blank', look: 'classic', n: N_('ריק'), name: N_('שם העיתון'), tag: '' },
];
/* what the ready newspapers and pages put in a quote, a box and a crossword */
const QUOTE = () => ({ text: T('עיתון טוב מתחיל בשאלה טובה'), who: T('העורך הראשי') });
const BOX = () => ({ head: T('הידעת?'), body: '<p>' + esc(T('כאן כותבים עובדה מעניינת וקצרה, שתגרום לקוראים להגיד וואו.')) + '</p>' });
const CXT = () => ({ head: T('תשבץ'), ws: cxBuild(CX_WORDS.map(([a, c]) => ({ a: T(a), c: T(c) })), 11).ws });
const secMake = t => (SEC[t] && SEC[t].make ? SEC[t].make() : {});
const P1 = N_('זו כתבה לדוגמה. לוחצים על הטקסט וכותבים במקומו את הכתבה שלכם.');
const P2 = N_('אפשר לגרור את המסגרת למקום אחר בעמוד, לשנות את הגודל שלה מהידיות, ולבחור כמה עמודות טקסט יהיו בה.');
const P3 = N_('כשכתבה ארוכה מהמסגרת שלה, היא ממשיכה למסגרת אחרת או לעמוד הבא, והעיתון כותב לבד באיזה עמוד היא ממשיכה.');
const sample = n => Array.from({ length: n }, (_, i) => '<p>' + esc(T([P1, P2, P3][i % 3])) + '</p>').join('');
const CX_WORDS = [[N_('עיתון'), N_('יוצא לאור כל יום או כל שבוע')], [N_('כתבה'), N_('מה שהכתב כותב')], [N_('כותרת@cx'), N_('השורה הגדולה מעל הכתבה')],
  [N_('תמונה@cx'), N_('שווה אלף מילים')], [N_('עמוד@cx'), N_('בעיתון יש כמה כאלה')], [N_('ראיון'), N_('שאלות ותשובות עם מישהו')], [N_('מערכת'), N_('האנשים שעושים את העיתון')]];
function newsDate() {
  try { return new Intl.DateTimeFormat(I18N_LANG(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch { return new Date().toLocaleDateString(); }
}
/* the body of a new newspaper from a ready one */
function fromTemplate(k = 'school', o = {}) {
  const tp = TEMPLATES.find(t => t.k === k) || TEMPLATES[0];
  const N = norm({ look: tp.look, size: o.size || 'a4', cols: 6, dir: o.dir, name: T(tp.name), tag: tp.tag ? T(tp.tag) : '', issue: T('גיליון {0}', 1), date: newsDate(), pages: [{}] });
  const p1 = N.pages[0].fr, F = (t, x, w, y, hh, rest = {}) => normFrame({ t, x, w, y, h: hh, ...secMake(t), ...rest }, N, new Set());
  p1.push(F('mast', 0, 6, 0, 34));
  if (tp.k === 'blank') return scaleTo(N);
  const kick = i => T(tp.kicks[i % tp.kicks.length]);
  p1.push(F('pic', 0, 4, 36, 66, { cap: T('כאן כותבים מה רואים בתמונה') }));
  p1.push(F('art', 0, 4, 104, 94, { kick: kick(0), head: T('כאן כותבים את הכותרת הראשית'), sub: T('שורה קצרה שמספרת במה מדובר'), by: T('מאת: שם הכותב'), body: sample(6), hs: 26 }));
  // the column beside the lead story: the weather, a quote and a box, unless the ready one has its own
  let sy = 36;
  for (const [t, hh, rest] of (tp.side ? tp.side() : [['wx', 46, { city: T('העיר שלנו'), days: defDays() }], ['quote', 42, QUOTE()], ['box', 70, BOX()]])) { p1.push(F(t, 4, 2, sy, hh, rest)); sy += hh + 2; }
  p1.push(F('art', 0, 3, 200, 75, { kick: kick(1), head: T('עוד כתבה מעניינת'), by: T('מאת: שם הכותב'), body: sample(3) }));
  p1.push(F('art', 3, 3, 200, 75, { kick: kick(2), head: T('כותרת של כתבה'), by: T('מאת: שם הכותב'), body: sample(3) }));
  const p2 = { id: uid(), fr: [] };
  N.pages.push(p2);
  const F2 = (t, x, w, y, hh, rest = {}) => normFrame({ t, x, w, y, h: hh, ...secMake(t), ...rest }, N, new Set());
  const art2 = () => ({ kick: kick(3), head: T('כתבה בעמוד השני'), sub: T('שורה קצרה שמספרת במה מדובר'), by: T('מאת: שם הכותב'), body: sample(5) });
  if (tp.p2) { for (const [t, x, w, y, hh, rest] of tp.p2(art2)) p2.fr.push(F2(t, x, w, y, hh, rest)); return scaleTo(N); }
  p2.fr.push(F2('art', 0, 4, 0, 92, art2()));
  p2.fr.push(F2('pic', 4, 2, 0, 50, { cap: T('כאן כותבים מה רואים בתמונה') }));
  p2.fr.push(F2('ad', 4, 2, 52, 40, { head: T('מכירת עוגות'), body: T('ביום חמישי בהפסקה הגדולה, ליד הספרייה. כל הכסף הולך לטיול השנתי.'), price: T('5 שקלים'), v: 2 }));
  p2.fr.push(F2('strip', 0, 6, 96, 62, { head: T('הקומיקס של השבוע'), pn: [{ text: T('שלום! ראית את העיתון החדש?') }, { text: T('ברור! יש בו אפילו תשבץ.') }, { text: T('אז למה אתה עדיין פה?') }] }));
  const cx = cxBuild(CX_WORDS.map(([a, c]) => ({ a: T(a), c: T(c) })), 11);
  p2.fr.push(F2('cx', 0, 4, 162, 113, { head: T('תשבץ'), ws: cx.ws }));
  p2.fr.push(F2('box', 4, 2, 162, 113, { head: T('מכתבים למערכת'), body: '<p>' + esc(T('יש לכם רעיון לכתבה? כתבו לנו, ואולי היא תופיע בגיליון הבא.')) + '</p>' }));
  return scaleTo(N);
}
/* the ready ones are drawn for A4: on a bigger page every frame grows down with it */
function scaleTo(N) { return resizeTo(N, N.size, 'a4'); }
/* a newspaper onto another size of page: each frame keeps its place down the page, and a title's own size grows or shrinks
   with the page */
function resizeTo(n, sz, from = n.size) {
  const inner = z => z.h - z.mt - z.mb, k = inner(SIZES[sz]) / inner(SIZES[from]), kh = (SIZE_K[sz] || 1) / (SIZE_K[from] || 1);
  n.size = sz;
  for (const P of n.pages) for (const F of P.fr) {
    if (Math.abs(k - 1) > 0.001) { F.y = snapH(F.y * k); F.h = Math.max(F.t === 'rule' ? 2 : MIN_H, snapH(F.h * k)); }
    if (F.hs && Math.abs(kh - 1) > 0.001) F.hs = clamp(Math.round(F.hs * kh), 8, 120);
  }
  return clampGeom(n);
}

/* =========================================================
   how a page looks: one stylesheet for the editor, printing and the pictures (it goes inside the SVG too)
   ========================================================= */
const CSS = `
.np-page{position:relative;background:#fff;color:#151515;overflow:hidden;font-family:var(--np-bodyf),serif;font-size:9.5pt;line-height:1.32;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.np-page *{box-sizing:border-box}
.np-f{position:absolute;display:flex;flex-direction:column;overflow:hidden}
.np-run{position:absolute;top:4.2mm;display:flex;justify-content:space-between;gap:4mm;font:600 7.5pt/1 var(--np-kickf),sans-serif;color:#555;border-bottom:.25mm solid #9a9a9a;padding-bottom:1mm}
.np-foot{position:absolute;bottom:4.5mm;left:0;right:0;text-align:center;font:600 7.5pt/1 var(--np-kickf),sans-serif;color:#666}
.np-ce{outline:none}
.np-ce:empty::before{content:attr(data-ph);color:#9aa0aa;font-style:italic}
.np-page:not(.np-ed) .np-opt:empty{display:none}
.np-ed .np-f:not(.np-sel) .np-opt:empty{display:none}
/* the name across the top */
.np-mast{justify-content:center;text-align:center;gap:1.6mm}
.np-mname{font-family:var(--np-mastf),serif;font-weight:var(--np-mw);font-size:var(--np-ms,46pt);line-height:1;color:var(--np-ink);white-space:nowrap}
.np-mbar{display:flex;justify-content:space-between;align-items:center;gap:3mm;font:600 8.5pt/1.2 var(--np-kickf),sans-serif;padding:1.2mm 0;border-top:.35mm solid var(--np-ink);border-bottom:.35mm solid var(--np-ink)}
.np-mbar>*{flex:1 1 0;min-width:0}
.np-mbar .np-mtag{text-align:center;font-weight:400;font-style:italic}
.np-mbar .np-mdate{text-align:end}
/* an article */
.np-art,.np-cont{padding-top:1.6mm;border-top:.3mm solid #222}
.np-kick{font:700 7.5pt/1.2 var(--np-kickf),sans-serif;color:var(--np-ac);margin-bottom:.8mm}
.np-head{font-family:var(--np-headf),serif;font-weight:var(--np-hw);font-size:var(--hs,16pt);line-height:var(--np-hl,1.08);margin:0 0 1.3mm;color:var(--np-hc,#111)}
.np-sub{font-size:10pt;line-height:1.3;color:#333;margin-bottom:1.3mm}
.np-by{font:600 7.5pt/1.2 var(--np-kickf),sans-serif;color:#555;margin-bottom:1.6mm}
.np-txt{flex:1 1 0;min-height:4mm;column-fill:auto;column-gap:3.6mm;column-rule:.2mm solid #d7d7d7;text-align:justify;overflow:hidden;hyphens:auto;orphans:2;widows:2}
.np-txt p{margin:0}
.np-txt p+p{text-indent:1.1em}
.np-txt p.np-cp{text-indent:0}
.np-txt h3,.np-bb h3{font-family:var(--np-headf),serif;font-weight:var(--np-hw);font-size:1.2em;line-height:1.15;margin:1.6mm 0 .8mm;color:var(--np-hc,#111);text-align:start;text-indent:0;break-after:avoid}
.np-txt h3:first-child,.np-txt h3.np-cp,.np-bb h3:first-child{margin-top:0}
.np-txt mark,.np-bb mark{background:#ffe066;color:#111;padding:0 .3mm;border-radius:.4mm}
.np-dc>p:first-child::first-letter{float:inline-start;font-family:var(--np-headf),serif;font-weight:700;font-size:3.3em;line-height:.8;margin-block-start:.08em;margin-inline-end:.1em;color:var(--np-ac)}
.np-jump,.np-from{font:italic 600 7.5pt/1.3 var(--np-kickf),sans-serif;color:var(--np-ac)}
.np-jump{text-align:end;margin-top:1mm;flex:none}
.np-from{margin-bottom:1.2mm}
.np-over{position:absolute;bottom:0;inset-inline-end:0;width:4.5mm;height:4.5mm;background:#e03131;color:#fff;font:700 10pt/4.5mm sans-serif;text-align:center;border-radius:1mm;cursor:pointer}
/* a picture */
.np-pic{gap:1.2mm}
.np-img{flex:1 1 0;min-height:0;position:relative;background:#e9ebef;overflow:hidden}
.np-img img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.np-img.np-contain img{object-fit:contain}
.np-img .np-ph,.np-gi .np-ph,.np-drwi .np-ph{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1mm;color:#7a808c;font:600 8pt/1.2 var(--np-kickf),sans-serif;text-align:center;padding:2mm}
.np-cap{font:italic 7.5pt/1.3 var(--np-kickf),sans-serif;color:#444;flex:none}
.np-credit{font:600 6.2pt/1.2 var(--np-kickf),sans-serif;color:#666;text-align:end;flex:none}
.np-page:not(.np-ed) .np-credit:has(.np-ce:empty),.np-ed .np-f:not(.np-sel) .np-credit:has(.np-ce:empty){display:none}
.np-img .np-cap{position:absolute;inset-inline:0;bottom:0;z-index:1;padding:5mm 2.2mm 1.8mm;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.78));color:#fff;font-style:normal}
.np-img .np-credit{position:absolute;top:1.4mm;inset-inline-end:1.8mm;z-index:1;color:#fff;text-shadow:0 0 1.2mm #000}
.np-bw img{filter:grayscale(1)}
.np-sepia img{filter:sepia(.9) contrast(1.05)}
/* a gallery: 2 pictures side by side, 3 with a big one, 4 in a square */
.np-gg{flex:1 1 0;min-height:0;display:grid;gap:1.2mm;grid-template-columns:1fr 1fr;grid-template-rows:1fr}
.np-g3{grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr}
.np-g3>.np-gi:first-child{grid-row:span 2}
.np-g4{grid-template-rows:1fr 1fr}
.np-gi{position:relative;min-width:0;min-height:0;background:#e9ebef;overflow:hidden}
.np-gi img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
/* a quote, a box, a line */
.np-quote{justify-content:center;padding:2mm 1mm;border-top:.6mm solid var(--np-ac);border-bottom:.6mm solid var(--np-ac)}
.np-qt{font-family:var(--np-headf),serif;font-weight:var(--np-hw);font-size:13pt;line-height:1.2;color:#111}
.np-qt::before{content:"\\201C";color:var(--np-ac);font-size:24pt;line-height:0;vertical-align:-.4em;margin-inline-end:.8mm}
.np-qw{font:600 7.5pt/1.3 var(--np-kickf),sans-serif;color:#555;margin-top:1.5mm}
.np-box{background:var(--np-tint);padding:2.6mm 2.8mm;gap:1.4mm}
.np-bh{font:700 10pt/1.2 var(--np-kickf),sans-serif;color:var(--np-ac)}
.np-bb{font-size:9pt;line-height:1.35;flex:1 1 0;min-height:0;overflow:hidden}
.np-bb p{margin:0 0 1mm}
.np-rule{justify-content:center}
.np-rule i{display:block;border-top:.45mm solid var(--np-ink)}
/* the weather */
.np-wx{border:.35mm solid #222;padding:2mm;gap:1.5mm}
.np-wxh{display:flex;gap:1.5mm;align-items:baseline;font:700 9pt/1.2 var(--np-kickf),sans-serif}
.np-wxh .np-wxt{color:var(--np-ac)}
.np-wxd{flex:1 1 0;min-height:0;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:1mm}
.np-day{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6mm;font:600 7pt/1.15 var(--np-kickf),sans-serif;text-align:center;min-width:0}
.np-day .np-ic{width:7mm;height:7mm;color:#222;cursor:pointer}
.np-day .np-ic svg{width:100%;height:100%;display:block}
.np-day .np-hi{font-size:8.5pt;font-weight:700}
.np-day .np-lo{color:#666}
/* a crossword */
.np-cx{gap:1.6mm}
.np-cxh{font:700 10pt/1.2 var(--np-kickf),sans-serif;color:var(--np-ac);flex:none}
.np-cxm{flex:1 1 0;min-height:0;display:flex;gap:2.4mm}
.np-cxm.np-tall{flex-direction:column}
.np-cxg{display:grid;flex:none;align-self:flex-start}
.np-cxg i{position:relative;border:.25mm solid #222;margin:-.125mm;background:#fff;font:700 calc(var(--cell) * .55)/var(--cell) var(--np-kickf),sans-serif;text-align:center;font-style:normal;color:#111}
.np-cxg i b{position:absolute;top:.2mm;inset-inline-start:.4mm;font:600 4.6pt/1 var(--np-kickf),sans-serif;color:#333}
.np-cxl{flex:1 1 0;min-width:0;min-height:0;font:7.2pt/1.3 var(--np-kickf),sans-serif;overflow:hidden;columns:2;column-gap:2.4mm}
.np-cxl h4{margin:0 0 .6mm;font:700 7.6pt/1.2 var(--np-kickf),sans-serif;color:var(--np-ac);break-after:avoid}
.np-cxl ol{margin:0 0 1.4mm;padding:0;list-style:none}
.np-cxl li{margin:0 0 .5mm;break-inside:avoid}
.np-cxl li b{margin-inline-end:.8mm}
.np-cxl .np-len{color:#777}
/* a comic strip */
.np-strip{gap:1.4mm}
.np-sth{font:700 9pt/1.2 var(--np-kickf),sans-serif;color:var(--np-ac);flex:none}
.np-stp{flex:1 1 0;min-height:0;display:flex;gap:2mm}
.np-pan{flex:1 1 0;min-width:0;position:relative;border:.45mm solid #111;background:#fafafa;overflow:hidden}
.np-pan img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.np-pan .np-ph{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;padding:2mm;color:#8a909b;font:600 7pt/1.2 var(--np-kickf),sans-serif;text-align:center}
.np-bub{position:absolute;top:1.6mm;left:1.6mm;right:1.6mm;background:#fff;border:.35mm solid #111;border-radius:2.6mm;padding:1.2mm 1.8mm;font:600 7.6pt/1.25 var(--np-kickf),sans-serif;text-align:center;color:#111}
.np-bub:empty{display:none}
.np-ed .np-sel .np-bub:empty{display:block}
/* an advertisement */
.np-ad{padding:2.4mm;gap:1.2mm;text-align:center;align-items:center;justify-content:center;border:.6mm solid #111}
.np-ad.np-v2{border:.5mm dashed #111}
.np-ad.np-v3{border:1.4mm double #111}
.np-adh{font-family:var(--np-headf),serif;font-weight:var(--np-hw);font-size:15pt;line-height:1.05;color:#111}
.np-adi{flex:1 1 0;min-height:0;width:100%;position:relative}
.np-adi img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.np-adb{font-size:8.5pt;line-height:1.3}
.np-adp{font:800 11pt/1 var(--np-kickf),sans-serif;color:#fff;background:var(--np-ac);border-radius:1.2mm;padding:1.2mm 2.4mm}
.np-adp:empty{display:none}
.np-ed .np-sel .np-adp:empty{display:inline-block}
/* sections (SEC) */
.np-sec{gap:1.2mm}
.np-sech{font:700 10pt/1.2 var(--np-kickf),sans-serif;color:var(--np-ac);flex:none}
.np-secb{flex:1 1 0;min-height:0;overflow:hidden}
.np-sug{display:grid;grid-template-columns:repeat(9,var(--cell));grid-auto-rows:var(--cell);border:.6mm solid #111;align-self:center;direction:ltr;flex:none;background:#fff}
.np-sug i{border:.15mm solid #9a9a9a;font:600 calc(var(--cell)*.58)/var(--cell) var(--np-kickf),sans-serif;text-align:center;font-style:normal;color:#111}
.np-sug i.np-sur{border-right:.55mm solid #111}
.np-sug i.np-sub{border-bottom:.55mm solid #111}
.np-sug em{font-style:normal;font-weight:400;color:#8a909b}
.np-sul{font:600 7pt/1 var(--np-kickf),sans-serif;color:#666;text-align:center;flex:none}
.np-wsm{flex:1 1 0;min-height:0;display:flex;gap:2.4mm;align-items:flex-start}
.np-wsm.np-tall{flex-direction:column;align-items:center}
.np-wsg{display:grid;grid-auto-rows:var(--cell);direction:ltr;flex:none;border:.3mm solid #111;background:#fff}
.np-wsg i{font:700 calc(var(--cell)*.6)/var(--cell) var(--np-kickf),sans-serif;text-align:center;font-style:normal;color:#111}
.np-wsg i.np-wsh{background:#ffe066;border-radius:.8mm}
.np-wsl{margin:0;padding:0;list-style:none;columns:2;column-gap:3mm;font:600 7.6pt/1.55 var(--np-kickf),sans-serif;flex:1 1 0;min-width:0}
.np-wsm.np-tall .np-wsl{columns:3;width:100%;flex:none}
.np-rdlq{font-size:10pt;line-height:1.35}
.np-rdla{transform:rotate(180deg);font:600 7.5pt/1.3 var(--np-kickf),sans-serif;color:#666;border-bottom:.25mm dashed #999;padding-bottom:1mm;flex:none}
.np-jk{background:var(--np-tint);padding:2.4mm;border-radius:1.6mm}
.np-jkh{display:flex;align-items:center;gap:1.6mm;flex:none}
.np-jkh svg{width:6mm;height:6mm;flex:none;color:var(--np-ac)}
.np-jk .np-secb{font-size:9.5pt;line-height:1.35}
.np-jk .np-secb p,.np-edn .np-secb p{margin:0 0 .8mm}
.np-plr{margin-bottom:1.6mm}
.np-plh{display:flex;justify-content:space-between;gap:2mm;font:600 8pt/1.25 var(--np-kickf),sans-serif}
.np-plp{color:var(--np-ac);font-weight:800;flex:none}
.np-plb{height:2.6mm;background:#e9ecef;border-radius:1.3mm;overflow:hidden;margin:.6mm 0}
.np-plb i{display:block;height:100%;background:var(--np-ac);border-radius:1.3mm}
.np-pln{font:7pt/1.2 var(--np-kickf),sans-serif;color:#666}
.np-bcg{flex:1 1 0;min-height:0;display:flex;gap:2mm}
.np-bcc{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center}
.np-bcv{font:800 7.5pt/1.3 var(--np-kickf),sans-serif;flex:none}
.np-bcb{align-self:stretch;flex:1 1 0;min-height:0;display:flex;align-items:flex-end;justify-content:center;border-bottom:.35mm solid #111}
.np-bcb i{display:block;width:70%;background:var(--np-ac);border-radius:.8mm .8mm 0 0}
.np-bct{font:600 7pt/1.2 var(--np-kickf),sans-serif;text-align:center;flex:none;margin-top:.6mm;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.np-lgt{width:100%;border-collapse:collapse;font:7.5pt/1.3 var(--np-kickf),sans-serif}
.np-lgt th{font-weight:800;color:var(--np-ac);border-bottom:.35mm solid #111;padding:.6mm .8mm;text-align:center}
.np-lgt td{border-bottom:.2mm solid #ddd;padding:.6mm .8mm;text-align:center}
.np-lgt .np-lgn{text-align:start;width:42%}
.np-lgt .np-lgp{font-weight:800}
.np-brk{background:#e03131;color:#fff;flex-direction:row;align-items:center;gap:2mm;padding:0 2.4mm}
.np-brkt{background:#111;color:#fff;font:800 8.5pt/1 var(--np-kickf),sans-serif;padding:1.2mm 2mm;border-radius:.6mm;flex:none}
.np-brkx{font:700 10pt/1.2 var(--np-headf),serif;flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.np-stk{align-items:center;justify-content:center}
.np-stk1{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center}
.np-stk1 svg{position:absolute;inset:0;width:100%;height:100%}
.np-stkt{position:relative;font:900 11pt/1.05 var(--np-kickf),sans-serif;text-align:center;max-width:68%;color:#fff}
.np-stky .np-stkt{color:#111}
.np-tocl{margin:0;padding:0;list-style:none;font:7.8pt/1.35 var(--np-kickf),sans-serif}
.np-tocl li{display:flex;align-items:baseline;gap:1mm;margin-bottom:1mm}
.np-tch{flex:0 1 auto;min-width:0}
.np-tcd{flex:1 1 auto;min-width:3mm;border-bottom:.3mm dotted #888}
.np-tcp{font-weight:800;color:var(--np-ac);flex:none}
.np-tc0{color:#888;font-style:italic}
.np-cd{align-items:center;justify-content:center;text-align:center;border:.5mm solid var(--np-ac);border-radius:2mm;padding:2mm;gap:.8mm}
.np-cdx{font:600 10pt/1.15 var(--np-kickf),sans-serif}
.np-cdx b{display:block;font:900 28pt/1 var(--np-headf),serif;color:var(--np-ac)}
.np-cdw{font:700 9pt/1.25 var(--np-kickf),sans-serif}
.np-cdd{font:7pt/1.2 var(--np-kickf),sans-serif;color:#666}
.np-ivh{font-family:var(--np-headf),serif;font-weight:var(--np-hw);font-size:15pt;line-height:1.1;color:var(--np-hc,#111);flex:none}
.np-ivw{font-style:italic;font-size:8.5pt;color:#444;flex:none}
.np-iv .np-secb{column-gap:3.6mm;column-fill:auto;font-size:9pt;line-height:1.35}
.np-ivq{font-weight:700;color:var(--np-ac);margin:0 0 .4mm;break-after:avoid}
.np-iva{margin:0 0 1.6mm}
.np-rcm{font:600 7.5pt/1.2 var(--np-kickf),sans-serif;color:#555;flex:none}
.np-rcb{display:flex;gap:3mm}
.np-rcb>div{flex:1 1 0;min-width:0}
.np-rcb h4{margin:0 0 .8mm;font:700 8pt/1.2 var(--np-kickf),sans-serif;color:var(--np-ac)}
.np-rcb p{margin:0 0 .6mm;font-size:8.5pt;line-height:1.3}
.np-rci p::before{content:"•";color:var(--np-ac);margin-inline-end:1mm}
.np-rcs .np-ce{counter-reset:st}
.np-rcs p{counter-increment:st}
.np-rcs p::before{content:counter(st) ".";font-weight:800;color:var(--np-ac);margin-inline-end:1mm}
.np-scrr{display:flex;align-items:center;gap:1.6mm;padding:1mm 0;border-bottom:.2mm solid #ddd;font:600 8pt/1.2 var(--np-kickf),sans-serif}
.np-scra,.np-scrb{flex:1 1 0;min-width:0}
.np-scrb{text-align:end}
.np-scrs{flex:none;display:flex;align-items:center;gap:.8mm;background:#111;color:#fff;border-radius:1mm;padding:.6mm 1.6mm;font-weight:800}
.np-scrs i{font-style:normal}
.np-tlo{margin:0;padding:0;list-style:none;border-inline-start:.5mm solid var(--np-ac);padding-inline-start:3mm}
.np-tlo li{position:relative;margin-bottom:1.6mm;font-size:8.5pt;line-height:1.3}
.np-tlo li::before{content:"";position:absolute;inset-inline-start:-4.15mm;top:.8mm;width:2.3mm;height:2.3mm;border-radius:50%;background:var(--np-ac);box-shadow:0 0 0 .4mm #fff}
.np-tld{font:800 8pt/1.2 var(--np-kickf),sans-serif;color:var(--np-ac)}
.np-evr{display:flex;gap:2mm;margin-bottom:1.6mm;font-size:8.5pt;line-height:1.3}
.np-evd{flex:none;width:15mm;background:var(--np-ac);color:#fff;border-radius:1mm;padding:.8mm 1mm;font:800 7.2pt/1.2 var(--np-kickf),sans-serif;text-align:center;align-self:flex-start}
.np-evm{flex:1 1 0;min-width:0}
.np-evt{font-weight:700}
.np-evp{font:7pt/1.2 var(--np-kickf),sans-serif;color:#666}
.np-clg{display:grid;grid-template-columns:repeat(auto-fill,minmax(28mm,1fr));gap:1.6mm;align-content:start}
.np-cli{border:.3mm dashed #555;padding:1.2mm 1.6mm;font-size:7.8pt;line-height:1.3}
.np-clt{font:800 8pt/1.2 var(--np-kickf),sans-serif}
.np-clc{font:600 7pt/1.2 var(--np-kickf),sans-serif;color:var(--np-ac);margin-top:.6mm}
.np-cpn{border:.5mm dashed #111;padding:2.4mm;align-items:center;justify-content:center;text-align:center;gap:.8mm}
.np-cpns{position:absolute;top:.6mm;inset-inline-start:1.2mm;font-size:10pt;line-height:1;color:#111}
.np-cpnh{font:800 8pt/1.2 var(--np-kickf),sans-serif;color:var(--np-ac);letter-spacing:.06em}
.np-cpnx{font:900 14pt/1.1 var(--np-headf),serif}
.np-cpnc{font:700 8pt/1 ui-monospace,Consolas,monospace;border:.3mm solid #111;padding:1mm 2mm;letter-spacing:.1em}
.np-cg{background:radial-gradient(circle,#ffd43b 0 .5mm,transparent .6mm) 0 0/7mm 7mm,radial-gradient(circle,#ff8787 0 .5mm,transparent .6mm) 3.5mm 3.5mm/7mm 7mm,#fffdf5;padding:2.4mm;border-radius:1.6mm}
.np-cgr{margin:0 0 1.2mm;font-size:8.5pt;line-height:1.3;background:rgba(255,255,255,.88);border-radius:1mm;padding:.6mm 1mm}
.np-cgt{color:var(--np-ac)}
.np-edn .np-secb{font-size:9pt;line-height:1.4;font-style:italic}
.np-ednsig{font:700 8pt/1.2 var(--np-kickf),sans-serif;text-align:end;border-top:.25mm solid #999;padding-top:1mm;flex:none}
.np-zodg{display:grid;grid-template-columns:repeat(var(--zc,2),1fr);gap:1.2mm 2.4mm;align-content:start}
.np-zodi{font-size:7.6pt;line-height:1.3;min-width:0}
.np-zodi b{display:block;font:800 7.8pt/1.25 var(--np-kickf),sans-serif;color:var(--np-ac)}
.np-big{align-items:center;justify-content:center;text-align:center}
.np-bign{font:900 32pt/1 var(--np-headf),serif;color:var(--np-ac);white-space:nowrap}
.np-bigt{font:600 8.5pt/1.3 var(--np-kickf),sans-serif;margin-top:1mm}
.np-bag{flex:1 1 0;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:1.6mm}
.np-bal{position:absolute;top:1.2mm;inset-inline-start:1.2mm;z-index:1;background:#111;color:#fff;font:800 7.5pt/1 var(--np-kickf),sans-serif;padding:.8mm 1.6mm;border-radius:.8mm}
.np-qr{align-items:center}
.np-qrc{flex:none;display:flex;align-items:center;justify-content:center}
.np-qrc svg{width:100%;height:100%;display:block}
.np-qrph{font:600 7pt/1.2 var(--np-kickf),sans-serif;color:#7a808c;text-align:center;border:.3mm dashed #aaa;padding:1.6mm;width:100%;height:100%;display:flex;align-items:center;justify-content:center}
.np-qru{font:6.5pt/1.2 ui-monospace,Consolas,monospace;color:#555;width:100%;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:ltr;flex:none}
.np-qr .np-cap{text-align:center}
.np-page:not(.np-ed) .np-edonly,.np-ed .np-f:not(.np-sel) .np-edonly{display:none}
.np-drwi{flex:1 1 0;min-height:0;position:relative;border:1mm dashed;border-color:#e8590c #1c7ed6 #2f9e44 #f59f00;border-radius:2mm;background:#fff;overflow:hidden}
.np-drwi img{position:absolute;inset:1mm;width:calc(100% - 2mm);height:calc(100% - 2mm);object-fit:contain}
.np-drwn{font:700 8pt/1.2 var(--np-kickf),sans-serif;text-align:center;flex:none}
.np-drwa:has(.np-ce:not(:empty))::before{content:"· "}
/* the looks */
.np-l-classic .np-mbar{border-top:1.1mm double #111;border-bottom:1.1mm double #111}
.np-l-classic .np-art,.np-l-classic .np-cont{border-top:.25mm solid #111}
.np-l-school .np-mast{background:var(--np-ac);color:#fff;border-radius:2mm;padding:2mm 4mm}
.np-l-school .np-mname{color:#fff}
.np-l-school .np-mbar{border-color:rgba(255,255,255,.7)}
.np-l-school .np-art,.np-l-school .np-cont{border-top:.8mm solid var(--np-ac)}
.np-l-school .np-kick{display:inline-block;align-self:flex-start;background:var(--np-ac);color:#fff;border-radius:1mm;padding:.4mm 1.4mm}
.np-l-sport .np-mast{background:#111;color:#fff;padding:1.5mm 4mm}
.np-l-sport .np-mname{color:#fff;letter-spacing:.02em}
.np-l-sport .np-mbar{border-color:var(--np-ac);border-width:.8mm}
.np-l-sport .np-art,.np-l-sport .np-cont{border-top:1.2mm solid var(--np-ac)}
.np-l-sport .np-kick{text-transform:uppercase;font-style:italic}
.np-l-science .np-mbar,.np-l-magazine .np-mbar{border-color:var(--np-ac)}
.np-l-science .np-art,.np-l-science .np-cont,.np-l-magazine .np-art,.np-l-magazine .np-cont{border-top:.35mm solid var(--np-ac)}
.np-l-science .np-mname{color:var(--np-ac)}
.np-l-kids .np-mname{color:var(--np-ac)}
.np-l-kids .np-mbar{border:.5mm dashed var(--np-ac);border-radius:2mm;padding:1.2mm 2mm}
.np-l-kids .np-art,.np-l-kids .np-cont{border-top:.7mm dotted var(--np-ac)}
.np-l-kids .np-box,.np-l-kids .np-wx,.np-l-kids .np-pan,.np-l-kids .np-img,.np-l-kids .np-gi{border-radius:2.4mm}
.np-l-magazine .np-mname{letter-spacing:.06em}
.np-l-magazine .np-head{font-style:italic}
.np-l-vintage .np-mname{letter-spacing:.03em;text-shadow:.35mm .35mm 0 rgba(123,74,30,.25)}
.np-l-vintage .np-mbar{border-top:1.1mm double #5a3a1a;border-bottom:1.1mm double #5a3a1a;font-style:italic}
.np-l-vintage .np-art,.np-l-vintage .np-cont{border-top:.25mm solid #5a3a1a}
.np-l-vintage .np-kick{font-style:italic;letter-spacing:.04em}
.np-l-vintage .np-img img,.np-l-vintage .np-gi img{filter:sepia(.35)}
.np-l-pastel .np-mast{background:linear-gradient(90deg,#ffe3f1,#e5dbff,#d0ebff);border-radius:3mm;padding:2mm 4mm}
.np-l-pastel .np-mname{color:#9c36b5}
.np-l-pastel .np-mbar{border-color:#d0bfff}
.np-l-pastel .np-art,.np-l-pastel .np-cont{border-top:.7mm solid #e5dbff}
.np-l-pastel .np-box,.np-l-pastel .np-img,.np-l-pastel .np-gi,.np-l-pastel .np-wx{border-radius:3mm}
.np-l-tabloid .np-mast{background:var(--np-ac);padding:1.5mm 4mm}
.np-l-tabloid .np-mname{color:#fff;font-style:italic}
.np-l-tabloid .np-mbar{background:#ffe066;color:#111;border:0;padding:1.2mm 2mm}
.np-l-tabloid .np-kick{background:#111;color:#ffe066;display:inline-block;align-self:flex-start;padding:.4mm 1.4mm}
.np-l-tabloid .np-art,.np-l-tabloid .np-cont{border-top:1.4mm solid var(--np-ac)}
.np-l-comic .np-mname{color:var(--np-ac);text-shadow:.7mm .7mm 0 #ffd43b}
.np-l-comic .np-mbar{border:.6mm solid #111;border-radius:2mm;padding:1.2mm 2mm}
.np-l-comic .np-art,.np-l-comic .np-cont{border-top:0}
.np-l-comic .np-box,.np-l-comic .np-wx,.np-l-comic .np-quote{border:.6mm solid #111;border-radius:2.4mm;box-shadow:.8mm .8mm 0 #111}
.np-l-comic .np-img,.np-l-comic .np-gi{border:.6mm solid #111;border-radius:1.6mm}
.np-l-minimal .np-mbar{border-top:.2mm solid #adb5bd;border-bottom:.2mm solid #adb5bd;font-weight:400}
.np-l-minimal .np-art,.np-l-minimal .np-cont{border-top:.2mm solid #dee2e6}
.np-l-minimal .np-kick{letter-spacing:.12em;font-weight:600;color:#868e96}
.np-l-minimal .np-txt{column-rule-color:transparent}
/* the paper, a border around the page, the page's section, the line about the next issue, the masthead's logo, price and Hebrew date */
.np-pp-cream{background:#fbf5e6}
.np-pp-old{background:radial-gradient(ellipse at 50% 45%,#f7eed6 0%,#efe0bb 70%,#e2cc98 100%)}
.np-pp-gray{background:#f1f3f5}
.np-pb-thin::after,.np-pb-double::after,.np-pb-dots::after{content:"";position:absolute;inset:3mm;pointer-events:none}
.np-pb-thin::after{border:.35mm solid var(--np-ink)}
.np-pb-double::after{border:1.3mm double var(--np-ink)}
.np-pb-dots::after{border:.8mm dotted var(--np-ac)}
.np-foot.np-foot-e{text-align:end}
.np-next{position:absolute;bottom:4.5mm;max-width:45%;font:italic 600 7pt/1.15 var(--np-kickf),sans-serif;color:var(--np-ac);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.np-rn{display:flex;align-items:center;gap:1.6mm;min-width:0}
.np-rsec{background:var(--np-ac);color:#fff;padding:.5mm 1.6mm;border-radius:.6mm;font-weight:800}
.np-page:not(.np-ed) .np-rsec:empty{display:none}
.np-ed .np-rsec:empty{background:none;color:#9aa0aa;border:.2mm dashed #c0c4cc}
.np-ed:not(:hover) .np-rsec:empty:not(:focus),.np-ed:not(:hover) .np-next .np-ce:empty:not(:focus){opacity:0}
.np-mrow{display:flex;align-items:center;justify-content:center;gap:3mm;min-width:0}
.np-mrow .np-mname{min-width:0;overflow:hidden}
.np-mlogo{flex:none;width:auto;max-width:40%;object-fit:contain}
.np-mcell{min-width:0}
.np-mdot{color:#888}
.np-note{background:#fff3a0;padding:2mm 2.4mm;box-shadow:.4mm .8mm 1.6mm rgba(0,0,0,.25);transform:rotate(-1.2deg);font:600 8.5pt/1.35 var(--np-kickf),sans-serif;color:#5c4a00}
.np-gridov{display:none;position:absolute;inset:0;pointer-events:none}
.np-gridov i{position:absolute;background:rgba(39,67,216,.05);border-inline:.25mm dashed rgba(39,67,216,.4)}
.np-sheet{width:297mm;height:210mm;display:flex;direction:ltr;background:#fff;break-after:page;page-break-after:always}
.np-slot{width:148.5mm;height:210mm;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center}
.np-slotin{flex:none;transform-origin:center center}
.np-bwp .np-page{filter:grayscale(1)}
/* a frame's own look (st) and its title's, over the kind's and the style's */
.np-page .np-f.np-bd-none{border:0}
.np-page .np-f.np-bd-thin{border:.3mm solid var(--np-ink)}
.np-page .np-f.np-bd-thick{border:1.1mm solid var(--np-ac)}
.np-page .np-f.np-bd-double{border:1.3mm double var(--np-ink)}
.np-page .np-f.np-bd-dashed{border:.45mm dashed var(--np-ink)}
.np-page .np-f.np-rd{border-radius:2.6mm}
.np-page .np-f.np-sh{box-shadow:.6mm .9mm 1.8mm rgba(0,0,0,.32)}
.np-page .np-f.np-dark{--np-ink:#fff;--np-hc:#fff;color:#f1f3f5}
.np-f.np-dark :is(.np-qt,.np-adh,.np-sub,.np-by,.np-qw,.np-cap,.np-bb,.np-day .np-ic,.np-day .np-lo,.np-credit,.np-cxl){color:#fff}
.np-f.np-dark .np-txt{column-rule-color:rgba(255,255,255,.3)}
.np-page .np-f:is(.np-ks-pill,.np-ks-bar,.np-ks-line) .np-kick{background:none;color:var(--np-ac);border:0;border-radius:0;padding:0;text-transform:none;font-style:normal}
.np-page .np-f.np-ks-pill .np-kick{display:inline-block;align-self:flex-start;background:var(--np-ac);color:#fff;border-radius:1mm;padding:.4mm 1.5mm}
.np-page .np-f.np-ks-bar .np-kick{border-inline-start:1.2mm solid var(--np-ac);padding-inline-start:1.5mm}
.np-page .np-f.np-ks-line .np-kick{display:inline-block;align-self:flex-start;border-bottom:.5mm solid var(--np-ac);padding-bottom:.5mm}
.np-page .np-f.np-hac :is(.np-kick,.np-head,.np-sub,.np-by){text-align:center}
.np-page .np-f.np-hac .np-kick{align-self:center}
`;
let cssDone = false;
function ensureCss() {
  if (cssDone) return;
  cssDone = true;
  document.head.append(h('style', { id: 'news-css', text: CSS }));
}
/* the look of a page as CSS variables */
function lookVars(N) {
  const L = LOOKS[N.look] || LOOKS.classic;
  // single quotes: this goes inside a style="..." attribute
  return `--np-mastf:'${L.mast}';--np-mw:${L.mw};--np-headf:'${L.head}';--np-hw:${L.hw};--np-bodyf:'${L.body}';--np-kickf:'${L.kick}';--np-ac:${L.ac};--np-tint:${L.tint};--np-ink:#111;--np-hl:${L.hk ? 0.95 : 1.08}`;
}
/* the size of a title in a frame w columns wide, when no size was chosen */
const headSize = (F, N) => F.hs || [0, 13, 16, 20, 24, 28, 32, 34, 36][Math.min(8, F.w)] * (SIZE_K[N.size] || 1);

/* =========================================================
   sections (README "עיתון", "מדורים"): games, numbers, columns and corners. Each kind in SEC says how it is read (norm),
   drawn (html), what its bar has (tools), which words it holds (words), what Claude reads of it (info) and what a new one
   starts with (make). A kind with a list of rows (list) gets − and + for them. A kind whose numbers change what is drawn
   (live) updates as they are typed. Pictures go in ims (before and after) or src (a reader's drawing)
   ========================================================= */
const row0 = keys => Object.fromEntries(keys.map(k => [k, '']));
function rowsOf(a, L) {
  const out = (Array.isArray(a) ? a : []).slice(0, L.max).map(r => Object.fromEntries(L.keys.map((k, i) => [k, str(r && r[k], (L.lens && L.lens[i]) || 300)])));
  while (out.length < L.min) out.push(row0(L.keys));
  return out;
}
const numOf = v => { const x = parseFloat(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')); return Number.isFinite(x) ? x : 0; };
const htmlList = (items, max = 4000) => cleanHtml(items.map(s => '<p>' + esc(s) + '</p>').join(''), max);
const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* sudoku: a full grid filled at random, then digits taken away while the answer stays the only one */
const SU_LVL = [N_('קל'), N_('בינוני'), N_('קשה')], SU_KEEP = [40, 32, 26];
const suBox = i => ((i / 27) | 0) * 3 + (((i % 9) / 3) | 0);
function suCount(g0, limit = 2) {
  const g = g0.slice(), R = Array(9).fill(0), C = Array(9).fill(0), B = Array(9).fill(0);
  for (let i = 0; i < 81; i++) if (g[i]) { const d = 1 << g[i]; R[(i / 9) | 0] |= d; C[i % 9] |= d; B[suBox(i)] |= d; }
  let found = 0;
  const go = () => {
    let best = -1, opts = 0, bestN = 10;
    for (let i = 0; i < 81 && bestN > 1; i++) if (!g[i]) {
      const o = ~(R[(i / 9) | 0] | C[i % 9] | B[suBox(i)]) & 0x3FE;
      let n = 0; for (let x = o; x; x &= x - 1) n++;
      if (n < bestN) { bestN = n; best = i; opts = o; }
    }
    if (best < 0) return ++found >= limit;
    if (!bestN) return false;
    const r = (best / 9) | 0, c = best % 9, b = suBox(best);
    for (let d = 1; d <= 9; d++) if (opts & (1 << d)) {
      g[best] = d; R[r] |= 1 << d; C[c] |= 1 << d; B[b] |= 1 << d;
      if (go()) return true;
      g[best] = 0; R[r] &= ~(1 << d); C[c] &= ~(1 << d); B[b] &= ~(1 << d);
    }
    return false;
  };
  go();
  return found;
}
function suMake(lvl = 1) {
  const g = Array(81).fill(0), R = Array(9).fill(0), C = Array(9).fill(0), B = Array(9).fill(0);
  const fill = i => {
    if (i === 81) return true;
    const r = (i / 9) | 0, c = i % 9, b = suBox(i), used = R[r] | C[c] | B[b];
    for (const d of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
      if (used & (1 << d)) continue;
      g[i] = d; R[r] |= 1 << d; C[c] |= 1 << d; B[b] |= 1 << d;
      if (fill(i + 1)) return true;
      R[r] &= ~(1 << d); C[c] &= ~(1 << d); B[b] &= ~(1 << d);
    }
    g[i] = 0;
    return false;
  };
  fill(0);
  const s = g.join(''), keep = SU_KEEP[clamp(lvl, 1, 3) - 1];
  let left = 81;
  for (const i of shuffle([...Array(81).keys()])) {
    if (left <= keep) break;
    const v = g[i];
    g[i] = 0;
    if (suCount(g) === 1) left--; else g[i] = v;
  }
  return { g: g.join(''), s };
}

/* word search: the words hidden in a square of letters, in all eight directions, and the rest filled with letters of the
   same alphabet. Words are written as in crosswords (cxNorm: capitals, no final letters) */
const WS_ABC = [[/[֐-׿]/, 'אבגדהוזחטיכלמנסעפצקרשת'], [/[؀-ۿ]/, 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'], [/[Ѐ-ӿ]/, 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ']];
const WS_DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
function wsBuild(words) {
  const W = [...new Set((words || []).map(cxNorm).filter(w => [...w].length >= 2 && [...w].length <= 14))].slice(0, 16);
  const n = clamp(Math.max(9, ...W.map(w => [...w].length + 1)), 6, 15);
  const all = W.join('');
  const abc = [...((WS_ABC.find(([re]) => re.test(all)) || [null, /[぀-鿿]/.test(all) ? all : 'ABCDEFGHIJKLMNOPRSTUVWY'])[1])];
  let best = null;
  for (let tr = 0; tr < 30 && !(best && best.pl.length === W.length); tr++) {
    const g = Array(n * n).fill(''), pl = [];
    for (const w of [...W].sort((p, q) => q.length - p.length)) {
      const ch = [...w];
      for (let k = 0; k < 300; k++) {
        const [dr, dc] = WS_DIRS[Math.floor(Math.random() * 8)], r = Math.floor(Math.random() * n), c = Math.floor(Math.random() * n);
        const er = r + dr * (ch.length - 1), ec = c + dc * (ch.length - 1);
        if (er < 0 || er >= n || ec < 0 || ec >= n) continue;
        if (ch.some((x, i) => { const y = g[(r + dr * i) * n + c + dc * i]; return y && y !== x; })) continue;
        ch.forEach((x, i) => { g[(r + dr * i) * n + c + dc * i] = x; });
        pl.push({ w, r, c, dr, dc });
        break;
      }
    }
    if (!best || pl.length > best.pl.length) best = { g, pl };
  }
  const g = best ? best.g.map(x => x || abc[Math.floor(Math.random() * abc.length)]) : [];
  return { n, g, pl: best ? best.pl : [], left: W.filter(w => !(best && best.pl.some(p => p.w === w))) };
}
function wsOk(F) {
  if (!Array.isArray(F.g) || F.g.length !== F.n * F.n) return false;
  return F.pl.every(p => { const ch = [...p.w]; return ch.every((x, i) => { const r = p.r + p.dr * i, c = p.c + p.dc * i; return r >= 0 && r < F.n && c >= 0 && c < F.n && F.g[r * F.n + c] === x; }); });
}
function wsApply(F, words) { const b = wsBuild(words); Object.assign(F, { words, n: b.n, g: b.g, pl: b.pl }); return b.left; }

/* a QR code, drawn by qrcode-generator (loaded the first time one is needed) */
const QR_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
let QR_WANT = null;
function qrLoad() {
  if (!QR_WANT) QR_WANT = loadScript(QR_LIB).then(() => { const q = window.qrcode; if (q && q.stringToBytesFuncs && q.stringToBytesFuncs['UTF-8']) q.stringToBytes = q.stringToBytesFuncs['UTF-8']; }).catch(e => { QR_WANT = null; throw e; });
  return QR_WANT;
}
const hasQr = n => n.pages.some(P => P.fr.some(F => F.t === 'qr' && F.url));
function qrSvg(text) {
  if (!text) return `<div class="np-qrph">${esc(T('כותבים כתובת, והקוד נוצר לבד'))}</div>`;
  if (!window.qrcode) {
    qrLoad().then(() => { if (!N || !V.pages) return; for (const P of N.pages) for (const F of P.fr) if (F.t === 'qr') { const el = frameEl(F.id), c = el && el.querySelector('.np-qrc'); if (c) c.innerHTML = qrSvg(F.url); } }).catch(() => {});
    return '<div class="np-qrph">…</div>';
  }
  let q;
  try { q = window.qrcode(0, 'M'); q.addData(text); q.make(); } catch { return `<div class="np-qrph">${esc(T('הכתובת ארוכה מדי לקוד'))}</div>`; }
  const n = q.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges" aria-hidden="true"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#111"/></svg>`;
}

/* the articles of the newspaper, by page and place: the table of contents, always up to date */
function tocRows(N) {
  const out = [];
  N.pages.forEach((P, pi) => { for (const F of [...P.fr].sort((a, b) => a.y - b.y || a.x - b.x)) if (F.t === 'art' && (F.head || '').trim()) out.push({ h: F.head.trim(), p: pi + 1 }); });
  return out;
}
const tocHtml = N => tocRows(N).map(o => `<li><span class="np-tch">${esc(o.h)}</span><span class="np-tcd"></span><span class="np-tcp">${o.p}</span></li>`).join('') || `<li class="np-tc0">${esc(T('עוד אין כתבות עם כותרת'))}</li>`;
/* days until a day (yyyy-mm-dd), counted from today */
function cdDays(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const t = new Date();
  return Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())) / 864e5);
}
const lgPts = r => 3 * numOf(r.w) + numOf(r.d);
const STAR = (() => { const p = []; for (let i = 0; i < 32; i++) { const a = Math.PI * i / 16 - Math.PI / 2, r = i % 2 ? 39 : 49; p.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1)); } return p.join(' '); })();
const STK_COL = ['#e03131', '#fcc419', '#1c7ed6', '#2f9e44'], STK_ROT = [-12, 0, 12, -20, 20];
const ZOD = [N_('טלה@zod'), N_('שור@zod'), N_('תאומים@zod'), N_('סרטן@zod'), N_('אריה@zod'), N_('בתולה@zod'), N_('מאזניים@zod'), N_('עקרב@zod'), N_('קשת@zod'), N_('גדי@zod'), N_('דלי@zod'), N_('דגים@zod')];
const ZOD_AI = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
const ZOD_SYM = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
const SMILE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M8 14.5c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4"/><circle cx="9" cy="9.6" r=".6" fill="currentColor"/><circle cx="15" cy="9.6" r=".6" fill="currentColor"/></svg>';
const solBtn = F => tb(F.sol ? 'visibility_off' : 'visibility', F.sol ? T('הסתרת הפתרון') : T('הצגת הפתרון'), () => edit(() => { F.sol = !F.sol; }), { on: F.sol });

const SEC = {
  su: { n: N_('סודוקו'), ic: 'grid_3x3', w: 3, h: 78, ai: 'sudoku', d: N_('משחק מספרים: בכל שורה, עמודה וריבוע מ-1 עד 9'),
    make: () => ({ head: T('סודוקו'), lvl: 1 }),
    norm: (F, f) => {
      F.head = str(f.head, 80); F.lvl = Math.round(num(f.lvl, 1, 3, 1)); F.sol = !!f.sol;
      const g = str(f.g, 81), s = str(f.s, 81);
      const ok = /^[0-9]{81}$/.test(g) && /^[1-9]{81}$/.test(s) && [...g].every((x, i) => x === '0' || x === s[i]);
      Object.assign(F, ok ? { g, s } : suMake(F.lvl));
    },
    html: (F, N, ed, ce) => {
      const gr = grid(N), cell = Math.max(3, Math.min(gr.span(F.w) - 1, F.h - 12) / 9);
      let cells = '';
      for (let i = 0; i < 81; i++) {
        const v = F.g[i], r = (i / 9) | 0, c = i % 9, cls = (c % 3 === 2 && c < 8 ? ' np-sur' : '') + (r % 3 === 2 && r < 8 ? ' np-sub' : '');
        cells += `<i${cls ? ` class="${cls.trim()}"` : ''}>${v !== '0' ? v : F.sol ? `<em>${F.s[i]}</em>` : ''}</i>`;
      }
      return ce('head', N_('סודוקו'), 'np-sech', F.head) + `<div class="np-sug" style="--cell:${cell.toFixed(2)}mm">${cells}</div><div class="np-sul">${esc(T(SU_LVL[F.lvl - 1]))}</div>`;
    },
    tools: F => [tb('refresh', T('סודוקו חדש'), () => edit(() => { Object.assign(F, suMake(F.lvl)); F.sol = false; }), { text: T('חדש') }),
      tb(null, T('רמת הקושי'), () => edit(() => { F.lvl = F.lvl % 3 + 1; Object.assign(F, suMake(F.lvl)); F.sol = false; }), { text: T(SU_LVL[F.lvl - 1]) }), solBtn(F)],
    words: F => [F.head],
    info: F => ({ title: F.head, level: ['easy', 'medium', 'hard'][F.lvl - 1], show_answers: F.sol }),
  },
  wsr: { n: N_('תפזורת'), ic: 'manage_search', w: 4, h: 90, ai: 'word_search', d: N_('מילים מוסתרות בין האותיות, לכל הכיוונים'),
    make: () => ({ head: T('תפזורת'), words: CX_WORDS.map(([a]) => T(a)) }),
    norm: (F, f) => {
      F.head = str(f.head, 80); F.sol = !!f.sol;
      F.words = (Array.isArray(f.words) ? f.words : []).map(w => str(w, 20).trim()).filter(Boolean).slice(0, 16);
      F.n = Math.round(num(f.n, 6, 15, 10));
      F.g = Array.isArray(f.g) ? f.g.map(x => str(x, 2)) : [];
      F.pl = (Array.isArray(f.pl) ? f.pl : []).slice(0, 16).map(p => ({ w: cxNorm(p && p.w), r: Math.round(num(p && p.r, 0, 14, 0)), c: Math.round(num(p && p.c, 0, 14, 0)), dr: Math.sign(num(p && p.dr, -1, 1, 0)), dc: Math.sign(num(p && p.dc, -1, 1, 0)) })).filter(p => p.w && (p.dr || p.dc));
      if (!wsOk(F) || !F.pl.length) wsApply(F, F.words.length ? F.words : CX_WORDS.map(([a]) => T(a)));
    },
    html: (F, N, ed, ce) => {
      const gr = grid(N), W = gr.span(F.w), H = F.h - 9, wide = W > H * 1.25;
      const cell = Math.max(2.6, Math.min(wide ? W * 0.62 / F.n : W / F.n, (wide ? H : H * 0.74) / F.n));
      const hit = new Set();
      if (F.sol) for (const p of F.pl) [...p.w].forEach((_, i) => hit.add((p.r + p.dr * i) * F.n + p.c + p.dc * i));
      const shown = F.words.filter(w => F.pl.some(p => p.w === cxNorm(w)));
      return ce('head', N_('תפזורת'), 'np-sech', F.head) + `<div class="np-wsm${wide ? '' : ' np-tall'}"><div class="np-wsg" style="--cell:${cell.toFixed(2)}mm;grid-template-columns:repeat(${F.n},var(--cell))">` +
        F.g.map((x, i) => `<i${hit.has(i) ? ' class="np-wsh"' : ''}>${esc(x)}</i>`).join('') + `</div><ul class="np-wsl">${shown.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
    },
    tools: F => [tb('edit_note', T('המילים בתפזורת'), () => wsDialog(F.id), { text: T('מילים@cx') }), tb('shuffle', T('לערבב מחדש את האותיות'), () => edit(() => { wsApply(F, F.words); })), solBtn(F)],
    dbl: F => wsDialog(F.id),
    words: F => [F.head, ...F.words],
    info: F => ({ title: F.head, words: F.words, show_answers: F.sol }),
  },
  rdl: { n: N_('חידה'), ic: 'quiz', w: 2, h: 44, ai: 'riddle', d: N_('שאלה, והתשובה כתובה הפוך בתחתית'),
    make: () => ({ head: T('חידה'), q: T('יש לו עמודים ושורות, אבל הוא לא בניין. מה זה?'), a: T('עיתון') }),
    norm: (F, f) => { F.head = str(f.head, 80); F.q = str(f.q, 600); F.a = str(f.a, 300); },
    html: (F, N, ed, ce) => ce('head', N_('חידה'), 'np-sech', F.head) + ce('q', N_('החידה'), 'np-rdlq np-secb', F.q) +
      `<div class="np-rdla"><span>${esc(T('תשובה:'))}</span> ${ce('a', N_('התשובה'), '', F.a, { tag: 'span' })}</div>`,
    words: F => [F.head, F.q, F.a],
    info: F => ({ title: F.head, question: F.q, answer: F.a }),
  },
  jk: { n: N_('בדיחה'), ic: 'sentiment_very_satisfied', w: 2, h: 38, ai: 'joke', d: N_('משהו מצחיק לקוראים'),
    make: () => ({ head: T('בדיחה'), body: htmlList(['— ' + T('מה אמר האפס לשמונה?'), '— ' + T('איזו חגורה יפה!')]) }),
    norm: (F, f) => { F.head = str(f.head, 80); F.body = cleanHtml(f.body, 2000); },
    html: (F, N, ed, ce) => `<div class="np-jkh">${SMILE}${ce('head', N_('בדיחה'), 'np-sech', F.head)}</div>` + ce('body', N_('הבדיחה'), 'np-secb', F.body, { html: true, multi: true }),
    words: F => [F.head, htmlText(F.body)],
    info: F => ({ title: F.head, text: htmlText(F.body) }),
  },
  pl: { n: N_('סקר'), ic: 'how_to_vote', w: 2, h: 56, ai: 'poll', d: N_('שאלה, תשובות, וגרף של מי שהצביע'),
    list: { key: 'opts', keys: ['t', 'v'], lens: [80, 8], min: 2, max: 6 },
    make: () => ({ head: T('איזה מדור אתם הכי אוהבים?'), opts: [{ t: T('חדשות'), v: '12' }, { t: T('ספורט'), v: '9' }, { t: T('חידות'), v: '15' }] }),
    norm: (F, f) => { F.head = str(f.head, 200); F.opts = rowsOf(f.opts, SEC.pl.list); },
    html: (F, N, ed, ce) => {
      const tot = F.opts.reduce((s, o) => s + Math.max(0, numOf(o.v)), 0);
      return ce('head', N_('השאלה'), 'np-sech', F.head) + '<div class="np-secb">' + F.opts.map((o, i) => {
        const pc = tot ? Math.round(Math.max(0, numOf(o.v)) / tot * 100) : 0;
        return `<div class="np-plr"><div class="np-plh">${ce('opts.' + i + '.t', N_('תשובה'), 'np-plt', o.t, { tag: 'span' })}<span class="np-plp">${pc}%</span></div><div class="np-plb"><i style="width:${pc}%"></i></div>` +
          `<div class="np-pln">${ce('opts.' + i + '.v', '0', 'np-plv', o.v, { tag: 'span' })} ${esc(T('קולות'))}</div></div>`;
      }).join('') + '</div>';
    },
    live: (F, el) => {
      const tot = F.opts.reduce((s, o) => s + Math.max(0, numOf(o.v)), 0);
      el.querySelectorAll('.np-plr').forEach((r, i) => { const pc = tot && F.opts[i] ? Math.round(Math.max(0, numOf(F.opts[i].v)) / tot * 100) : 0; r.querySelector('.np-plp').textContent = pc + '%'; r.querySelector('.np-plb i').style.width = pc + '%'; });
    },
    words: F => [F.head, ...F.opts.map(o => o.t)],
    info: F => ({ question: F.head, options: F.opts.map(o => ({ text: o.t, votes: numOf(o.v) })) }),
  },
  bc: { n: N_('גרף עמודות'), ic: 'bar_chart', w: 3, h: 60, ai: 'bar_chart', d: N_('מספרים שנראים כעמודות'),
    list: { key: 'rows', keys: ['t', 'v'], lens: [40, 10], min: 2, max: 10 },
    make: () => ({ head: T('ספרים שקראנו'), rows: [1, 2, 3, 4].map((i, k) => ({ t: T('שבוע {0}', i), v: String([8, 12, 10, 15][k]) })) }),
    norm: (F, f) => { F.head = str(f.head, 120); F.rows = rowsOf(f.rows, SEC.bc.list); },
    html: (F, N, ed, ce) => {
      const max = Math.max(1, ...F.rows.map(r => numOf(r.v)));
      return ce('head', N_('שם הגרף'), 'np-sech', F.head) + '<div class="np-bcg">' + F.rows.map((r, i) =>
        `<div class="np-bcc">${ce('rows.' + i + '.v', '0', 'np-bcv', r.v, { tag: 'span' })}<div class="np-bcb"><i style="height:${Math.max(0, numOf(r.v)) / max * 100}%"></i></div>${ce('rows.' + i + '.t', N_('שם'), 'np-bct', r.t, { tag: 'span' })}</div>`).join('') + '</div>';
    },
    live: (F, el) => { const max = Math.max(1, ...F.rows.map(r => numOf(r.v))); el.querySelectorAll('.np-bcb i').forEach((b, i) => { b.style.height = (F.rows[i] ? Math.max(0, numOf(F.rows[i].v)) / max * 100 : 0) + '%'; }); },
    words: F => [F.head, ...F.rows.map(r => r.t)],
    info: F => ({ title: F.head, bars: F.rows.map(r => ({ label: r.t, value: numOf(r.v) })) }),
  },
  lg: { n: N_('טבלת ליגה'), ic: 'emoji_events', w: 3, h: 50, ai: 'league_table', d: N_('קבוצות, ניצחונות ונקודות'),
    list: { key: 'rows', keys: ['n', 'w', 'd', 'l'], lens: [40, 4, 4, 4], min: 2, max: 12 },
    make: () => ({ head: T('טבלת הליגה'), rows: [{ n: T('הכחולים'), w: '5', d: '1', l: '0' }, { n: T('האדומים'), w: '3', d: '2', l: '1' }, { n: T('הירוקים'), w: '1', d: '1', l: '4' }] }),
    norm: (F, f) => { F.head = str(f.head, 120); F.rows = rowsOf(f.rows, SEC.lg.list); },
    html: (F, N, ed, ce) => ce('head', N_('שם הטבלה'), 'np-sech', F.head) +
      `<table class="np-lgt"><thead><tr><th>#</th><th class="np-lgn">${esc(T('קבוצה@lg'))}</th><th>${esc(T('מש׳@lg'))}</th><th>${esc(T('נ׳@lg'))}</th><th>${esc(T('ת׳@lg'))}</th><th>${esc(T('ה׳@lg'))}</th><th>${esc(T('נק׳@lg'))}</th></tr></thead><tbody>` +
      F.rows.map((r, i) => `<tr><td>${i + 1}</td><td class="np-lgn">${ce('rows.' + i + '.n', N_('שם הקבוצה'), '', r.n, { tag: 'span' })}</td><td class="np-lgg">${numOf(r.w) + numOf(r.d) + numOf(r.l)}</td>` +
        ['w', 'd', 'l'].map(k => `<td>${ce('rows.' + i + '.' + k, '0', '', r[k], { tag: 'span' })}</td>`).join('') + `<td class="np-lgp">${lgPts(r)}</td></tr>`).join('') + '</tbody></table>',
    live: (F, el) => el.querySelectorAll('.np-lgt tbody tr').forEach((tr, i) => { const r = F.rows[i]; if (!r) return; tr.querySelector('.np-lgg').textContent = numOf(r.w) + numOf(r.d) + numOf(r.l); tr.querySelector('.np-lgp').textContent = lgPts(r); }),
    tools: F => [tb('sort', T('מיון לפי הנקודות'), () => edit(() => { F.rows.sort((a, b) => lgPts(b) - lgPts(a)); }))],
    words: F => [F.head, ...F.rows.map(r => r.n)],
    info: F => ({ title: F.head, teams: F.rows.map(r => ({ team: r.n, wins: numOf(r.w), draws: numOf(r.d), losses: numOf(r.l), points: lgPts(r) })) }),
  },
  brk: { n: N_('מבזק'), ic: 'campaign', w: 6, h: 12, ai: 'breaking_news', d: N_('פס אדום לחדשות חמות'),
    make: () => ({ tag: T('מבזק'), text: T('ההפסקה הגדולה תהיה היום ארוכה בעשר דקות!') }),
    norm: (F, f) => { F.tag = str(f.tag, 30); F.text = str(f.text, 300); },
    html: (F, N, ed, ce) => ce('tag', N_('מבזק'), 'np-brkt', F.tag, { tag: 'span' }) + ce('text', N_('מה קרה'), 'np-brkx', F.text, { tag: 'span' }),
    words: F => [F.tag, F.text],
    info: F => ({ label: F.tag, text: F.text }),
  },
  stk: { n: N_('מדבקה'), ic: 'new_releases', w: 1, h: 26, ai: 'sticker', d: N_('כוכב צבעוני ומסובב עם מילה אחת'),
    make: () => ({ text: T('חדש!'), c: 0, r: -12 }),
    norm: (F, f) => { F.text = str(f.text, 30); F.c = Math.round(num(f.c, 0, STK_COL.length - 1, 0)); F.r = STK_ROT.includes(+f.r) ? +f.r : -12; },
    html: (F, N, ed, ce) => `<div class="np-stk1${F.c === 1 ? ' np-stky' : ''}" style="transform:rotate(${F.r}deg)"><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><polygon points="${STAR}" fill="${STK_COL[F.c]}" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>` +
      ce('text', N_('מילה'), 'np-stkt', F.text) + '</div>',
    tools: F => [tb('format_color_fill', T('הצבע של המדבקה'), () => edit(() => { F.c = (F.c + 1) % STK_COL.length; })), tb('rotate_right', T('לסובב את המדבקה'), () => edit(() => { F.r = STK_ROT[(STK_ROT.indexOf(F.r) + 1) % STK_ROT.length]; }))],
    words: F => [F.text],
    info: F => ({ text: F.text }),
  },
  toc: { n: N_('תוכן עניינים'), ic: 'toc', w: 2, h: 50, ai: 'table_of_contents', d: N_('הכתבות של העיתון והעמוד של כל אחת, מתעדכן לבד'),
    make: () => ({ head: T('בגיליון הזה') }),
    norm: (F, f) => { F.head = str(f.head, 80); },
    html: (F, N, ed, ce) => ce('head', N_('כותרת'), 'np-sech', F.head) + `<ol class="np-tocl np-secb">${tocHtml(N)}</ol>`,
    words: F => [F.head],
    info: F => ({ title: F.head }),
  },
  cd: { n: N_('ספירה לאחור'), ic: 'timer', w: 2, h: 40, ai: 'countdown', d: N_('כמה ימים נשארו עד יום חשוב'),
    make: () => ({ what: T('לטיול השנתי'), date: isoDay(new Date(Date.now() + 30 * 864e5)) }),
    norm: (F, f) => { F.what = str(f.what, 120); F.date = /^\d{4}-\d{2}-\d{2}$/.test(f.date || '') ? f.date : isoDay(new Date(Date.now() + 30 * 864e5)); },
    html: (F, N, ed, ce) => {
      const d = cdDays(F.date), [y, m, dd] = F.date.split('-').map(Number);
      const big = d == null ? '' : d > 0 ? esc(TN('עוד {n} ימים', d)).replace(String(d), `<b>${d}</b>`) : d === 0 ? `<b>${esc(T('היום!'))}</b>` : esc(T('התאריך כבר עבר'));
      let when = '';
      try { when = new Intl.DateTimeFormat(I18N_LANG(), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m - 1, dd)); } catch { when = F.date; }
      return `<div class="np-cdx">${big}</div>` + ce('what', N_('עד מה סופרים'), 'np-cdw', F.what) + `<div class="np-cdd">${esc(when)}</div>`;
    },
    tools: F => [tb('calendar_month', T('בחירת התאריך'), () => cdDialog(F.id), { text: T('תאריך') })],
    dbl: F => cdDialog(F.id),
    words: F => [F.what],
    info: F => ({ what: F.what, date: F.date, days_left: cdDays(F.date) }),
  },
  iv: { n: N_('ראיון'), ic: 'mic', w: 3, h: 80, ai: 'interview', d: N_('שאלות ותשובות עם מישהו מעניין'),
    list: { key: 'rows', keys: ['q', 'a'], lens: [300, 1500], min: 1, max: 12 },
    make: () => ({ head: T('ראיון עם המורה'), who: T('שאלנו את המורה כמה שאלות על בית הספר'), rows: [{ q: T('מה הכי אהבת כשהיית ילד?'), a: T('לקרוא ספרים מתחת לשמיכה, עם פנס.') }, { q: T('מה הכי כיף ללמד?'), a: T('שיעור שבו התלמידים שואלים שאלות טובות.') }] }),
    norm: (F, f) => { F.head = str(f.head, 200); F.who = str(f.who, 300); F.rows = rowsOf(f.rows, SEC.iv.list); },
    html: (F, N, ed, ce) => ce('head', N_('ראיון עם…'), 'np-ivh', F.head) + ce('who', N_('כמה מילים על המרואיין (לא חובה)'), 'np-ivw np-opt', F.who) +
      `<div class="np-secb" style="column-count:${F.w >= 4 ? 2 : 1}">` + F.rows.map((r, i) => ce('rows.' + i + '.q', N_('שאלה'), 'np-ivq', r.q, { tag: 'p' }) + ce('rows.' + i + '.a', N_('תשובה'), 'np-iva', r.a, { tag: 'p' })).join('') + '</div>',
    words: F => [F.head, F.who, ...F.rows.flatMap(r => [r.q, r.a])],
    info: F => ({ title: F.head, intro: F.who, questions: F.rows.map(r => ({ question: r.q, answer: r.a })) }),
  },
  rc: { n: N_('מתכון'), ic: 'restaurant', w: 3, h: 84, ai: 'recipe', d: N_('מצרכים ושלבים, מסודרים'),
    make: () => ({ head: T('עוגיות שוקולד'), meta: T('20 עוגיות · 30 דקות'), ing: htmlList([T('2 כוסות קמח'), T('כוס סוכר'), T('2 ביצים'), T('חבילת שוקולד צ׳יפס')]), steps: htmlList([T('מערבבים הכול בקערה.'), T('יוצרים כדורים ומניחים בתבנית.'), T('אופים 12 דקות.')]) }),
    norm: (F, f) => { F.head = str(f.head, 120); F.meta = str(f.meta, 120); F.ing = cleanHtml(f.ing, 3000); F.steps = cleanHtml(f.steps, 4000); },
    html: (F, N, ed, ce) => ce('head', N_('שם המאכל'), 'np-ivh', F.head) + ce('meta', N_('כמה מנות וכמה זמן (לא חובה)'), 'np-rcm np-opt', F.meta) +
      `<div class="np-secb np-rcb"><div class="np-rci"><h4>${esc(T('מצרכים'))}</h4>${ce('ing', N_('מצרך בכל שורה'), '', F.ing, { html: true, multi: true })}</div>` +
      `<div class="np-rcs"><h4>${esc(T('אופן ההכנה'))}</h4>${ce('steps', N_('שלב בכל שורה'), '', F.steps, { html: true, multi: true })}</div></div>`,
    words: F => [F.head, F.meta, htmlText(F.ing), htmlText(F.steps)],
    info: F => ({ title: F.head, info: F.meta, ingredients: htmlText(F.ing), steps: htmlText(F.steps) }),
  },
  scr: { n: N_('תוצאות'), ic: 'scoreboard', w: 2, h: 44, ai: 'scores', d: N_('תוצאות המשחקים'),
    list: { key: 'rows', keys: ['a', 'x', 'y', 'b'], lens: [40, 4, 4, 40], min: 1, max: 10 },
    make: () => ({ head: T('תוצאות'), rows: [{ a: T('הכחולים'), x: '2', y: '1', b: T('האדומים') }, { a: T('הירוקים'), x: '0', y: '0', b: T('הצהובים') }] }),
    norm: (F, f) => { F.head = str(f.head, 80); F.rows = rowsOf(f.rows, SEC.scr.list); },
    html: (F, N, ed, ce) => ce('head', N_('תוצאות'), 'np-sech', F.head) + '<div class="np-secb">' + F.rows.map((r, i) =>
      `<div class="np-scrr">${ce('rows.' + i + '.a', N_('קבוצה@lg'), 'np-scra', r.a, { tag: 'span' })}<span class="np-scrs">${ce('rows.' + i + '.x', '0', '', r.x, { tag: 'span' })}<i>:</i>${ce('rows.' + i + '.y', '0', '', r.y, { tag: 'span' })}</span>${ce('rows.' + i + '.b', N_('קבוצה@lg'), 'np-scrb', r.b, { tag: 'span' })}</div>`).join('') + '</div>',
    words: F => [F.head, ...F.rows.flatMap(r => [r.a, r.b])],
    info: F => ({ title: F.head, games: F.rows.map(r => ({ home: r.a, home_score: r.x, away: r.b, away_score: r.y })) }),
  },
  tl: { n: N_('ציר זמן'), ic: 'timeline', w: 2, h: 70, ai: 'timeline', d: N_('מה קרה ומתי, לפי הסדר'),
    list: { key: 'rows', keys: ['d', 't'], lens: [40, 400], min: 2, max: 12 },
    make: () => ({ head: T('השנה שלנו'), rows: [{ d: T('ספטמבר'), t: T('פתיחת שנת הלימודים') }, { d: T('דצמבר'), t: T('מסיבת חנוכה') }, { d: T('יוני'), t: T('הטיול השנתי') }] }),
    norm: (F, f) => { F.head = str(f.head, 120); F.rows = rowsOf(f.rows, SEC.tl.list); },
    html: (F, N, ed, ce) => ce('head', N_('כותרת'), 'np-sech', F.head) + '<ol class="np-tlo np-secb">' + F.rows.map((r, i) => `<li>${ce('rows.' + i + '.d', N_('מתי'), 'np-tld', r.d)}${ce('rows.' + i + '.t', N_('מה קרה'), '', r.t)}</li>`).join('') + '</ol>',
    words: F => [F.head, ...F.rows.flatMap(r => [r.d, r.t])],
    info: F => ({ title: F.head, events: F.rows.map(r => ({ when: r.d, what: r.t })) }),
  },
  ev: { n: N_('לוח אירועים'), ic: 'event', w: 2, h: 60, ai: 'events', d: N_('מה קורה, מתי ואיפה'),
    list: { key: 'rows', keys: ['d', 't', 'p'], lens: [40, 200, 80], min: 1, max: 10 },
    make: () => ({ head: T('לוח אירועים'), rows: [{ d: T('יום ראשון'), t: T('טורניר כדורגל'), p: T('במגרש') }, { d: T('יום שלישי'), t: T('הצגה של השכבה'), p: T('באולם') }] }),
    norm: (F, f) => { F.head = str(f.head, 120); F.rows = rowsOf(f.rows, SEC.ev.list); },
    html: (F, N, ed, ce) => ce('head', N_('כותרת'), 'np-sech', F.head) + '<div class="np-secb">' + F.rows.map((r, i) =>
      `<div class="np-evr">${ce('rows.' + i + '.d', N_('מתי'), 'np-evd', r.d)}<div class="np-evm">${ce('rows.' + i + '.t', N_('מה'), 'np-evt', r.t)}${ce('rows.' + i + '.p', N_('איפה (לא חובה)'), 'np-evp np-opt', r.p)}</div></div>`).join('') + '</div>',
    words: F => [F.head, ...F.rows.flatMap(r => [r.d, r.t, r.p])],
    info: F => ({ title: F.head, events: F.rows.map(r => ({ when: r.d, what: r.t, where: r.p })) }),
  },
  cl: { n: N_('מודעות קטנות'), ic: 'feed', w: 3, h: 56, ai: 'small_ads', d: N_('מוכרים, מחפשים, מצאו ואיבדו'),
    list: { key: 'rows', keys: ['t', 'b', 'c'], lens: [60, 300, 80], min: 1, max: 9 },
    make: () => ({ head: T('מודעות קטנות'), rows: [{ t: T('למכירה'), b: T('אופניים כחולים, כמו חדשים'), c: T('לדבר עם דני') }, { t: T('נמצא'), b: T('קלמר ירוק ליד הספרייה'), c: T('אצל המזכירה') }] }),
    norm: (F, f) => { F.head = str(f.head, 120); F.rows = rowsOf(f.rows, SEC.cl.list); },
    html: (F, N, ed, ce) => ce('head', N_('כותרת'), 'np-sech', F.head) + '<div class="np-clg np-secb">' + F.rows.map((r, i) =>
      `<div class="np-cli">${ce('rows.' + i + '.t', N_('כותרת'), 'np-clt', r.t)}${ce('rows.' + i + '.b', N_('המודעה'), '', r.b)}${ce('rows.' + i + '.c', N_('למי פונים (לא חובה)'), 'np-clc np-opt', r.c)}</div>`).join('') + '</div>',
    words: F => [F.head, ...F.rows.flatMap(r => [r.t, r.b, r.c])],
    info: F => ({ title: F.head, ads: F.rows.map(r => ({ title: r.t, text: r.b, contact: r.c })) }),
  },
  cpn: { n: N_('קופון'), ic: 'content_cut', w: 2, h: 40, ai: 'coupon', d: N_('גוזרים ומקבלים משהו'),
    make: () => ({ head: T('קופון'), text: T('שתייה חינם בהפסקה'), code: 'NEWS2026' }),
    norm: (F, f) => { F.head = str(f.head, 60); F.text = str(f.text, 200); F.code = str(f.code, 30); },
    html: (F, N, ed, ce) => '<span class="np-cpns" aria-hidden="true">✂</span>' + ce('head', N_('קופון'), 'np-cpnh', F.head) + ce('text', N_('מה מקבלים'), 'np-cpnx', F.text) + ce('code', N_('קוד (לא חובה)'), 'np-cpnc np-opt', F.code),
    words: F => [F.head, F.text, F.code],
    info: F => ({ title: F.head, text: F.text, code: F.code }),
  },
  cg: { n: N_('פינת הברכות'), ic: 'celebration', w: 2, h: 54, ai: 'greetings', d: N_('ברכות ליום הולדת, להצלחה ולכל דבר'),
    list: { key: 'rows', keys: ['to', 't'], lens: [60, 400], min: 1, max: 10 },
    make: () => ({ head: T('פינת הברכות'), rows: [{ to: T('לנועה'), t: T('מזל טוב ליום ההולדת!') }, { to: T('לקבוצת הכדורסל'), t: T('כל הכבוד על הניצחון!') }] }),
    norm: (F, f) => { F.head = str(f.head, 120); F.rows = rowsOf(f.rows, SEC.cg.list); },
    html: (F, N, ed, ce) => ce('head', N_('כותרת'), 'np-sech', F.head) + '<div class="np-secb">' + F.rows.map((r, i) =>
      `<p class="np-cgr">${ce('rows.' + i + '.to', N_('למי'), 'np-cgt', r.to, { tag: 'b' })} ${ce('rows.' + i + '.t', N_('הברכה'), '', r.t, { tag: 'span' })}</p>`).join('') + '</div>',
    words: F => [F.head, ...F.rows.flatMap(r => [r.to, r.t])],
    info: F => ({ title: F.head, greetings: F.rows.map(r => ({ to: r.to, text: r.t })) }),
  },
  edn: { n: N_('דבר העורך'), ic: 'history_edu', w: 2, h: 60, ai: 'editors_note', d: N_('כמה מילים מהעורך לקוראים'),
    make: () => ({ head: T('דבר העורך'), body: htmlList([T('ברוכים הבאים לגיליון החדש! עבדנו קשה כדי להביא לכם כתבות, חידות והפתעות. קריאה נעימה!')]), sig: T('העורך הראשי') }),
    norm: (F, f) => { F.head = str(f.head, 80); F.body = cleanHtml(f.body, 4000); F.sig = str(f.sig, 120); },
    html: (F, N, ed, ce) => ce('head', N_('דבר העורך'), 'np-sech', F.head) + ce('body', N_('מה העורך רוצה להגיד'), 'np-secb', F.body, { html: true, multi: true }) + ce('sig', N_('החתימה'), 'np-ednsig', F.sig),
    words: F => [F.head, htmlText(F.body), F.sig],
    info: F => ({ title: F.head, text: htmlText(F.body), signature: F.sig }),
  },
  zod: { n: N_('מזלות'), ic: 'auto_awesome', w: 3, h: 92, ai: 'horoscopes', d: N_('מה מחכה השבוע לכל אחד מ-12 המזלות'),
    make: () => ({ head: T('המזלות'), rows: ZOD.map((_, i) => ({ t: T([N_('שבוע מלא בהפתעות טובות.'), N_('זה הזמן לנסות משהו חדש.'), N_('חבר טוב יבקש ממך עזרה.')][i % 3]) })) }),
    norm: (F, f) => { F.head = str(f.head, 80); F.rows = rowsOf(f.rows, { keys: ['t'], lens: [300], min: 12, max: 12 }); },
    html: (F, N, ed, ce) => ce('head', N_('המזלות'), 'np-sech', F.head) + `<div class="np-zodg np-secb" style="--zc:${F.w >= 4 ? 3 : 2}">` + F.rows.map((r, i) =>
      `<div class="np-zodi"><b>${ZOD_SYM[i]}︎ ${esc(T(ZOD[i]))}</b>${ce('rows.' + i + '.t', N_('מה מחכה השבוע'), '', r.t)}</div>`).join('') + '</div>',
    words: F => [F.head, ...F.rows.map(r => r.t)],
    info: F => ({ title: F.head, signs: F.rows.map((r, i) => ({ sign: ZOD_AI[i], text: r.t })) }),
  },
  big: { n: N_('מספר גדול'), ic: '123', w: 2, h: 36, ai: 'big_number', d: N_('עובדה אחת, במספר ענק'),
    make: () => ({ num: '1,000', text: T('ילדים קראו את הגיליון הקודם') }),
    norm: (F, f) => { F.num = str(f.num, 16); F.text = str(f.text, 200); },
    html: (F, N, ed, ce) => ce('num', '0', 'np-bign', F.num) + ce('text', N_('מה המספר אומר'), 'np-bigt', F.text),
    words: F => [F.num, F.text],
    info: F => ({ number: F.num, text: F.text }),
  },
  ba: { n: N_('לפני ואחרי'), ic: 'compare', w: 4, h: 56, ai: 'before_after', d: N_('שתי תמונות זו ליד זו'),
    make: () => ({ ims: [{ t: T('לפני') }, { t: T('אחרי') }] }),
    norm: (F, f) => { F.head = str(f.head, 120); F.cap = str(f.cap, 400); F.ims = [0, 1].map(i => { const p = (Array.isArray(f.ims) && f.ims[i]) || {}; return { src: okSrc(p.src), t: str(p.t, 30) }; }); },
    html: (F, N, ed, ce) => ce('head', N_('כותרת (לא חובה)'), 'np-sech np-opt', F.head) + '<div class="np-bag">' + F.ims.map((p, i) =>
      `<div class="np-gi" data-gi="${i}">${p.src ? `<img src="${p.src}" alt="">` : ed ? `<div class="np-ph">${esc(T('לחיצה כפולה להוספת תמונה'))}</div>` : ''}${ce('ims.' + i + '.t', '', 'np-bal', p.t, { tag: 'span' })}</div>`).join('') + '</div>' +
      ce('cap', N_('מה רואים בתמונות (לא חובה)'), 'np-cap np-opt', F.cap),
    tools: F => [tb('add_photo_alternate', T('הוספת תמונה'), () => pickImage(F.id)), tb('swap_horiz', T('החלפת הצדדים'), () => edit(() => { F.ims.reverse(); }))],
    dbl: (F, e) => { const gi = e.target.closest('.np-gi'); pickImage(F.id, gi ? +gi.dataset.gi : undefined); },
    words: F => [F.head, F.cap, ...F.ims.map(p => p.t)],
    info: F => ({ title: F.head, caption: F.cap, labels: F.ims.map(p => p.t), with_picture: F.ims.filter(p => p.src).length }),
  },
  qr: { n: N_('קוד QR'), ic: 'qr_code_2', w: 1, h: 36, ai: 'qr_code', d: N_('קוד שהטלפון סורק ומגיע לאתר'),
    make: () => ({ url: 'https://floatingrotations.com/ink/', cap: T('סורקים ומגיעים לאתר') }),
    norm: (F, f) => { F.url = str(f.url, 300).trim(); F.cap = str(f.cap, 120); },
    html: (F, N, ed, ce) => {
      const s = Math.max(8, Math.min(grid(N).span(F.w), F.h - (F.cap || ed ? 6 : 1)));
      return `<div class="np-qrc" style="width:${s.toFixed(2)}mm;height:${s.toFixed(2)}mm">${qrSvg(F.url)}</div>` + ce('url', N_('כתובת אתר'), 'np-qru np-edonly', F.url) + ce('cap', N_('מה יש שם (לא חובה)'), 'np-cap np-opt', F.cap);
    },
    live: (F, el, f) => { if (f !== 'url') return; clearTimeout(qrLive); qrLive = setTimeout(() => { const c = el.querySelector('.np-qrc'); if (c) c.innerHTML = qrSvg(F.url); }, 250); },
    words: F => [F.cap],
    info: F => ({ url: F.url, caption: F.cap }),
  },
  drw: { n: N_('פינת הציורים'), ic: 'brush', w: 2, h: 70, ai: 'readers_drawing', d: N_('ציור של קורא, עם השם והגיל'),
    make: () => ({ head: T('פינת הציורים') }),
    norm: (F, f) => { F.head = str(f.head, 80); F.src = okSrc(f.src); F.name = str(f.name, 60); F.age = str(f.age, 20); },
    html: (F, N, ed, ce) => ce('head', N_('פינת הציורים'), 'np-sech', F.head) + `<div class="np-drwi">${F.src ? `<img src="${F.src}" alt="">` : ed ? `<div class="np-ph">${esc(T('לחיצה כפולה להוספת ציור'))}</div>` : ''}</div>` +
      `<div class="np-drwn">${ce('name', N_('מי צייר'), '', F.name, { tag: 'span' })} <span class="np-drwa">${ce('age', N_('גיל'), '', F.age, { tag: 'span' })}</span></div>`,
    tools: F => [tb('add_photo_alternate', F.src ? T('החלפת הציור') : T('הוספת ציור'), () => pickImage(F.id)), ...(F.src ? [tb('broken_image', T('הסרת הציור'), () => edit(() => { F.src = ''; }))] : [])],
    dbl: F => pickImage(F.id),
    words: F => [F.head, F.name, F.age],
    info: F => ({ title: F.head, by: F.name, age: F.age, has_picture: !!F.src }),
  },
};
let qrLive = 0;
/* a yellow note for the people making the newspaper: seen while working, never printed (noPrint) */
SEC.note = { n: N_('הערה'), ic: 'comment', w: 2, h: 28, ai: 'note', d: N_('פתק צהוב שרואים רק כאן, לא בהדפסה'), noPrint: true,
  make: () => ({ text: T('לא לשכוח להוסיף תמונה') }),
  norm: (F, f) => { F.text = str(f.text, 600); },
  html: (F, N, ed, ce) => ce('text', N_('מה רוצים לזכור'), 'np-notet', F.text),
  words: () => [],
  info: F => ({ text: F.text }),
};
for (const [k, s] of Object.entries(SEC)) KINDS[k] = { n: s.n, ic: s.ic, w: s.w, h: s.h, d: s.d };
/* kinds whose text decides how tall they should be ("לפי הטקסט") */
const SEC_FITS = ['rdl', 'jk', 'pl', 'lg', 'toc', 'iv', 'rc', 'scr', 'tl', 'ev', 'cl', 'cg', 'edn', 'zod'];

/* the words of a word search, and the day a countdown counts to */
function wsDialog(id) {
  const it = at(id);
  if (!it || it.F.t !== 'wsr') return;
  const ta = h('textarea', { class: 'field', rows: '9', 'aria-label': T('המילים בתפזורת') });
  ta.value = it.F.words.join('\n');
  modal({ title: T('המילים בתפזורת'), body: h('div', { class: 'nw-cxd' }, h('p', { class: 'muted small', text: T('מילה בכל שורה, עד 16 מילים. התפזורת מסתירה אותן לבד.') }), ta),
    actions: [{ label: T('בניית התפזורת'), kind: 'primary', icon: 'manage_search', run: () => {
      const words = ta.value.split(/\n+/).map(s => s.trim()).filter(Boolean).slice(0, 16);
      if (!words.some(w => [...cxNorm(w)].length >= 2)) { toast(T('צריך לפחות מילה אחת עם שתי אותיות')); return false; }
      const cur = at(id);
      if (!cur) return;
      let left = [];
      edit(() => { left = wsApply(cur.F, words); });
      if (left.length) toast(TN('{n} מילים לא נכנסו לתפזורת', left.length) + ': ' + left.join(', '), { ms: 8000 });
    } }, { label: T('ביטול'), value: false }] });
}
function cdDialog(id) {
  const it = at(id);
  if (!it || it.F.t !== 'cd') return;
  const inp = h('input', { class: 'field', type: 'date', value: it.F.date, 'aria-label': T('תאריך') });
  modal({ title: T('עד איזה יום סופרים'), body: h('div', {}, inp), actions: [{ label: T('שמירה'), kind: 'primary', run: () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inp.value)) { toast(T('צריך לבחור תאריך')); return false; }
    const cur = at(id);
    if (cur) edit(() => { cur.F.date = inp.value; });
  } }, { label: T('ביטול'), value: false }] });
}
/* every section, to choose from ("עוד מדורים") */
function secDialog() {
  let m = null;
  const kinds = ['wx', 'cx', 'strip', 'ad', ...Object.keys(SEC)];
  const list = h('div', { class: 'nw-secs', role: 'list' }, kinds.map(k => h('button', { class: 'nw-seci', type: 'button', role: 'listitem', 'data-kind': k, onclick: () => { m.close(true); COMMANDS.nwAdd(k); } },
    icon(KINDS[k].ic), h('b', { text: T(KINDS[k].n) }), h('span', { class: 'muted', text: KINDS[k].d ? T(KINDS[k].d) : '' }))));
  m = modal({ title: T('מדורים'), wide: true, body: list });
}

/* =========================================================
   pages in HTML. ed: the editor's page (words can be written in, empty fields show what goes there)
   ========================================================= */
function frameHtml(N, F, ed) {
  const g = grid(N), z = g.z, St = F.st || {};
  let st = `inset-inline-start:${g.at(F.x).toFixed(2)}mm;top:${(z.mt + F.y).toFixed(2)}mm;width:${g.span(F.w).toFixed(2)}mm;height:${F.h.toFixed(2)}mm`;
  if (St.bg) st += `;background-color:${St.bg}`;
  if (St.pd != null) st += `;padding:${St.pd}mm`;
  else if (((St.bd && St.bd !== 'none') || St.bg) && !PADDED.has(F.t)) st += ';padding:2.4mm';
  const fcls = (St.bd ? ' np-bd-' + St.bd : '') + (St.rd ? ' np-rd' : '') + (St.sh ? ' np-sh' : '') + (St.bg && isDark(St.bg) ? ' np-dark' : '');
  // a field that is written in place: its words (plain, or the HTML of a text with paragraphs)
  const ce = (field, ph, cls, val, o = {}) => {
    const tag = o.tag || 'div', inner = o.html ? val : esc(val);
    return `<${tag} class="${cls} np-ce"${ed ? ` contenteditable="true" spellcheck="true" data-f="${field}"${ph ? ` data-ph="${esc(T(ph))}"` : ''}${o.multi ? ' data-multi="1"' : ''}` : ''}>${inner || ''}</${tag}>`;
  };
  const open = (cls, extra = '') => `<div class="np-f ${cls}${fcls}" data-id="${F.id}" data-t="${F.t}" style="${st}${extra}">`;
  // an article's words, in its first frame or in one it goes on in: they look the same in all of them (A is the article)
  const txt = (A, first) => {
    let s = `column-count:${F.c}`;
    if (A && A.al) s += `;text-align:${ALIGNS[A.al]}`;
    if (A && A.fs) s += `;font-size:${A.fs}pt`;
    if (A && A.lh) s += `;line-height:${A.lh}`;
    if (A && A.cr === false) s += ';column-rule-style:none';
    return `<div class="np-txt np-ce${first && A && A.dc ? ' np-dc' : ''}" style="${s}"`;
  };
  const hc = A => A && A.hc ? `;--np-hc:${A.hc}` : '';
  const credit = () => `<div class="np-credit"><span>${esc(T('צילום:'))}</span> ${ce('credit', N_('שם הצלם'), 'np-crn', F.credit, { tag: 'span' })}</div>`;
  const ph = () => ed ? `<div class="np-ph">${esc(T('לחיצה כפולה להוספת תמונה'))}</div>` : '';
  switch (F.t) {
    case 'mast':
      return open('np-mast') + `<div class="np-mrow">${N.logo ? `<img class="np-mlogo" src="${N.logo}" alt="">` : ''}${ce('name', N_('שם העיתון'), 'np-mname', N.name)}</div>` +
        `<div class="np-mbar"><div class="np-mcell">${ce('issue', N_('גיליון@issue'), 'np-missue', N.issue, { tag: 'span' })}${N.price ? ` <span class="np-mdot">·</span> ${ce('price', N_('מחיר@issue'), 'np-mprice', N.price, { tag: 'span' })}` : ''}</div>` +
        `${ce('tag', N_('שורה מתחת לשם'), 'np-mtag', N.tag)}<div class="np-mcell np-mdate">${ce('date', N_('תאריך'), '', N.date, { tag: 'span' })}${N.hdate ? ` <span class="np-mdot">·</span> ${ce('hdate', N_('תאריך עברי'), 'np-mhd', N.hdate, { tag: 'span' })}` : ''}</div></div></div>`;
    case 'art':
      return open('np-art' + (F.ha ? ' np-hac' : '') + (F.ks ? ' np-ks-' + F.ks : ''), `;--hs:${headSize(F, N)}pt` + hc(F)) + ce('kick', N_('נושא (לא חובה)'), 'np-kick np-opt', F.kick) + ce('head', N_('כותרת'), 'np-head', F.head, { tag: 'h2' }) +
        ce('sub', N_('שורת משנה (לא חובה)'), 'np-sub np-opt', F.sub) + ce('by', N_('מי כתב (לא חובה)'), 'np-by np-opt', F.by) +
        txt(F, true) + `${ed ? ` contenteditable="true" spellcheck="true" data-f="body" data-ph="${esc(T('כאן כותבים את הכתבה'))}"` : ''}></div><div class="np-jump" hidden></div></div>`;
    case 'cont': {
      const A = N.pages.flatMap(P => P.fr).find(G => G.id === F.of);
      return open('np-cont', hc(A)) + '<div class="np-from" hidden></div>' + txt(A, false) + `${ed ? ' contenteditable="true" spellcheck="true" data-f="body"' : ''}></div><div class="np-jump" hidden></div></div>`;
    }
    case 'pic': {
      const cap = ce('cap', N_('מה רואים בתמונה (לא חובה)'), 'np-cap np-opt', F.cap);
      const img = F.src ? `<img src="${F.src}" alt=""${F.pos ? ` style="object-position:${objPos(F.pos, N.dir)}"` : ''}>` : ph();
      // the caption and the photographer's name go under the picture, or over its bottom and its corner
      return open('np-pic') + `<div class="np-img${F.fit === 'contain' ? ' np-contain' : ''}${F.flt ? ' np-' + F.flt : ''}">${img}${F.ov ? credit() + cap : ''}</div>` + (F.ov ? '' : credit() + cap) + '</div>';
    }
    case 'gal':
      return open('np-pic np-gal') + `<div class="np-gg np-g${F.ims.length}${F.flt ? ' np-' + F.flt : ''}">` +
        F.ims.map((p, i) => `<div class="np-gi" data-gi="${i}">${p.src ? `<img src="${p.src}" alt="">` : ph()}</div>`).join('') + '</div>' +
        credit() + ce('cap', N_('מה רואים בתמונות (לא חובה)'), 'np-cap np-opt', F.cap) + '</div>';
    case 'quote':
      return open('np-quote') + ce('text', N_('הציטוט'), 'np-qt', F.text) + ce('who', N_('מי אמר (לא חובה)'), 'np-qw np-opt', F.who) + '</div>';
    case 'box':
      return open('np-box') + ce('head', N_('כותרת התיבה'), 'np-bh', F.head) + ce('body', N_('מה כתוב בתיבה'), 'np-bb', F.body, { html: true, multi: true }) + '</div>';
    case 'rule':
      return open('np-rule') + '<i></i></div>';
    case 'wx':
      return open('np-wx') + `<div class="np-wxh"><span class="np-wxt">${esc(T('מזג האוויר'))}</span>${ce('city', N_('עיר'), 'np-wxc', F.city, { tag: 'span' })}</div><div class="np-wxd">` +
        F.days.map((d, i) => `<div class="np-day">${ce('days.' + i + '.d', '', 'np-dn', d.d)}<span class="np-ic"${ed ? ` data-ic="${i}" title="${esc(T(ICON_N[d.i]) + ' · ' + T('לחיצה מחליפה את התמונה'))}"` : ''}>${wxSvg(d.i)}</span>` +
          `<span class="np-hi">${ce('days.' + i + '.hi', '', '', d.hi, { tag: 'span' })}°</span><span class="np-lo">${ce('days.' + i + '.lo', '', '', d.lo, { tag: 'span' })}°</span></div>`).join('') + '</div></div>';
    case 'cx': return open('np-cx') + ce('head', N_('תשבץ'), 'np-cxh', F.head) + cxHtml(N, F, ed, ce) + '</div>';
    case 'strip':
      return open('np-strip') + ce('head', N_('שם הרצועה (לא חובה)'), 'np-sth np-opt', F.head) + '<div class="np-stp">' +
        F.pn.map((p, i) => `<div class="np-pan" data-pn="${i}">${p.src ? `<img src="${p.src}" alt="">` : ed ? `<div class="np-ph">${esc(T('לחיצה כפולה להוספת ציור או תמונה'))}</div>` : ''}${ce('pn.' + i + '.text', N_('מה אומרים כאן'), 'np-bub', p.text)}</div>`).join('') + '</div></div>';
    case 'ad':
      return open('np-ad np-v' + F.v) + ce('head', N_('כותרת הפרסומת'), 'np-adh', F.head) + (F.src ? `<div class="np-adi"><img src="${F.src}" alt=""></div>` : '') +
        ce('body', N_('מה מפרסמים'), 'np-adb', F.body) + ce('price', N_('מחיר (לא חובה)'), 'np-adp', F.price, { tag: 'span' }) + '</div>';
    default: if (SEC[F.t]) return open('np-' + F.t + ' np-sec') + SEC[F.t].html(F, N, ed, ce) + '</div>';
  }
  return '';
}
/* a crossword's squares and clues. Its squares are as big as fit: beside the clues in a wide frame, above them in a tall one */
function cxHtml(N, F, ed, ce) {
  const g = grid(N), W = g.span(F.w), H = F.h - 7;
  if (!F.ws.length) return `<div class="np-cxm"><div class="np-cxl">${esc(T('אין עדיין מילים בתשבץ'))}</div></div>`;
  const wide = W >= H * 1.15;
  const cell = Math.max(3, Math.min(8, wide ? Math.min((W * 0.52) / F.cw, H / F.ch) : Math.min(W / F.cw, (H * 0.58) / F.ch)));
  const nums = cxNumbers(F), lets = cxLetters(F);
  let cells = '';
  for (const [key, ch] of lets) {
    const r = Math.floor(key / 1000), k = key % 1000, n = nums.get(key);
    cells += `<i style="grid-row:${r + 1};grid-column:${k + 1}">${n ? `<b>${n}</b>` : ''}${F.sol ? esc(ch) : ''}</i>`;
  }
  const list = d => F.ws.map((w, i) => ({ w, i, n: nums.get(w.r * 1000 + w.k) })).filter(o => o.w.d === d).sort((p, q) => p.n - q.n)
    .map(o => `<li><b>${o.n}</b>${ce('ws.' + o.i + '.c', N_('הגדרה@cx'), '', o.w.c, { tag: 'span' })} <span class="np-len">(${o.w.a.length})</span></li>`).join('');
  return `<div class="np-cxm${wide ? '' : ' np-tall'}"><div class="np-cxg" style="--cell:${cell.toFixed(2)}mm;grid-template-columns:repeat(${F.cw},${cell.toFixed(2)}mm);grid-auto-rows:${cell.toFixed(2)}mm">${cells}</div>` +
    `<div class="np-cxl"><h4>${esc(T('מאוזן'))}</h4><ol>${list('a')}</ol><h4>${esc(T('מאונך'))}</h4><ol>${list('d')}</ol></div></div>`;
}
function pageHtml(N, pi, ed) {
  const P = N.pages[pi], z = (SIZES[N.size] || SIZES.a4), sec = P.sec || '';
  const field = (attr, ph, val, cls = '') => `<span class="np-ce${cls}" contenteditable="true" spellcheck="true" ${attr} data-ph="${esc(T(ph))}">${esc(val)}</span>`;
  const secEl = ed ? field('data-pf="sec"', N_('מדור לעמוד'), sec, ' np-rsec') : sec ? `<span class="np-rsec">${esc(sec)}</span>` : '';
  const run = pi > 0 ? `<div class="np-run" style="inset-inline:${z.ms}mm"><span class="np-rn">${secEl}<span class="np-rnm">${esc(N.name)}</span></span><span class="np-rdt">${esc(N.date)}</span><span>${esc(T('עמוד {0}', pi + 1))}</span></div>` : '';
  const n = pi + 1, pn = N.pnum || '';
  const num = pn === 'none' ? '' : pn === 'word' ? T('עמוד {0}', n) : pn === 'dash' ? `— ${n} —` : String(n);
  const foot = num ? `<div class="np-foot${pn === 'end' ? ' np-foot-e' : ''}"${pn === 'end' ? ` style="inset-inline:${z.ms}mm"` : ''}>${esc(num)}</div>` : '';
  const next = pi === N.pages.length - 1 && (ed || N.next) ? `<div class="np-next" style="inset-inline-start:${z.ms}mm">${ed ? field('data-nf="next"', N_('הגיליון הבא (לא חובה)'), N.next || '') : esc(N.next)}</div>` : '';
  const g = grid(N), cols = ed ? `<div class="np-gridov" aria-hidden="true">${Array.from({ length: N.cols }, (_, c) => `<i style="inset-inline-start:${g.at(c).toFixed(2)}mm;width:${g.span(1).toFixed(2)}mm;top:${z.mt}mm;height:${g.H.toFixed(2)}mm"></i>`).join('')}</div>` : '';
  return `<div class="np-page np-l-${N.look}${ed ? ' np-ed' : ''}${N.paper ? ' np-pp-' + N.paper : ''}${N.pb ? ' np-pb-' + N.pb : ''}" data-pg="${pi}" dir="${N.dir}" lang="${esc(I18N_LANG())}" style="width:${z.w}mm;height:${z.h}mm;${lookVars(N)}">` +
    run + cols + P.fr.filter(F => ed || !(SEC[F.t] && SEC[F.t].noPrint)).map(F => frameHtml(N, F, ed)).join('') + next + foot + '</div>';
}
/* the name across the top gets as big as fits its frame */
function fitMast(el) {
  const name = el.querySelector('.np-mname');
  if (!name) return;
  const fh = el.clientHeight, bar = el.querySelector('.np-mbar'), logo = el.querySelector('.np-mlogo');
  let pt = Math.min(64, Math.max(14, (fh - (bar ? bar.offsetHeight : 0)) / 1.333 * 0.62));
  const size = () => { name.style.fontSize = pt.toFixed(1) + 'pt'; if (logo) logo.style.height = (pt * PT * 1.15).toFixed(2) + 'mm'; };   // the logo as tall as the name
  size();
  for (let i = 0; i < 30 && pt > 12 && (name.scrollWidth > name.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1); i++) { pt *= 0.94; size(); }
}

/* =========================================================
   the flow of an article from frame to frame (README "עיתון", "כתבה שממשיכה")
   Each frame of an article holds as much of the text as fits its columns, and the rest goes on in the next frame
   ========================================================= */
/* the first word that fell outside the frame: past its last column (in the way the lines run) or below it */
function findCut(area) {
  if (area.scrollWidth <= area.clientWidth + 1 && area.scrollHeight <= area.clientHeight + 1) return null;
  const box = area.getBoundingClientRect(), rtl = getComputedStyle(area).direction === 'rtl';
  const words = [];
  const tw = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { const re = /\S+/g; let m; while ((m = re.exec(n.data))) words.push([n, m.index, m.index + m[0].length]); }
  const range = document.createRange();
  const out = i => {
    const [n, a, b] = words[i];
    range.setStart(n, a); range.setEnd(n, b);
    const q = range.getClientRects()[0];
    if (!q) return false;
    return (rtl ? q.right <= box.left + 0.6 : q.left >= box.right - 0.6) || q.top >= box.bottom - 0.6;
  };
  let lo = 0, hi = words.length;   // the first word outside: words run in order, so once one is out, all after it are
  while (lo < hi) { const mid = (lo + hi) >> 1; if (out(mid)) hi = mid; else lo = mid + 1; }
  if (lo >= words.length) return null;
  const [n, a] = words[lo], p = n.parentElement && n.parentElement.closest('p,h3');
  let mid = false;
  if (p) { const r = document.createRange(); r.setStart(p, 0); r.setEnd(n, a); mid = r.toString().trim() !== ''; }
  return { node: n, off: a, mid };
}
/* fills one frame's text with what is left, and returns what didn't fit (or null) */
function fillArea(area, frag) {
  area.replaceChildren(frag);
  const cut = findCut(area);
  if (!cut) return null;
  const r = document.createRange();
  r.setStart(cut.node, cut.off);
  r.setEnd(area, area.childNodes.length);
  const rest = r.extractContents();
  const first = rest.firstElementChild;
  if (first && (first.tagName === 'P' || first.tagName === 'H3') && cut.mid) first.classList.add('np-cp');
  // what stays: no empty paragraph at the end, no space after the last word
  let last = area.lastElementChild;
  while (last && (last.tagName === 'P' || last.tagName === 'H3') && !last.textContent.trim()) { last.remove(); last = area.lastElementChild; }
  if (last) { const t = last.lastChild; if (t && t.nodeType === 3) t.data = t.data.replace(/\s+$/, ''); }
  return rest.textContent.trim() ? rest : null;
}
/* lays out one article through its frames on the pages under root. Returns true when words are left over */
function flowChain(root, N, art, m) {
  const chain = chainOf(N, art, m), els = chain.map(F => root.querySelector(`.np-f[data-id="${F.id}"]`));
  if (els.some(e => !e)) return false;
  const story = h('div');
  story.innerHTML = art.body || '';
  let rest = document.createDocumentFragment();
  while (story.firstChild) rest.append(story.firstChild);
  const head = art.head ? ': ' + art.head : '';
  els.forEach((el, i) => {
    const area = el.querySelector('.np-txt'), jump = el.querySelector('.np-jump'), from = el.querySelector('.np-from');
    const pg = j => m.get(chain[j].id).pi;
    if (from) {
      const other = i > 0 && pg(i - 1) !== pg(i);
      from.hidden = !other;
      if (other) from.textContent = T('המשך מעמוד {0}', pg(i - 1) + 1) + head;
    }
    if (jump) jump.hidden = true;
    if (!rest) { area.replaceChildren(); return; }
    let left = fillArea(area, rest);
    // when it goes on, it says where, and the line takes room: fill again around it
    if (left && i < els.length - 1 && pg(i + 1) !== pg(i) && jump) {
      jump.textContent = T('המשך בעמוד {0}', pg(i + 1) + 1);
      jump.hidden = false;
      const back = document.createDocumentFragment();
      while (area.firstChild) back.append(area.firstChild);
      const joined = joinParts([back, left]);
      left = fillArea(area, joined);
    }
    rest = left;
  });
  els.forEach(el => { const o = el.querySelector('.np-over'); if (o) o.remove(); });
  if (root.classList.contains('np-edroot') && !root.classList.contains('nw-clean')) {
    // the words that fit nowhere are kept here, so writing in the frames (which hold only what fits) doesn't lose them
    if (rest) { const d = h('div'); d.append(rest); LEFT.set(art.id, d.innerHTML); } else LEFT.delete(art.id);
    if (rest) els[els.length - 1].append(h('div', { class: 'np-over', 'data-over': art.id, title: T('הכתבה ארוכה מהמסגרת. לחיצה ממשיכה אותה בעמוד הבא') }, '+'));
  }
  return !!rest;
}
const LEFT = new Map();   // an article's id -> the HTML of its words that didn't fit in its frames (in the editor)
/* text that was cut in two goes back together: the paragraph or subheading that goes on (np-cp) joins the one before it */
function joinParts(parts) {
  const out = document.createDocumentFragment();
  for (const part of parts) {
    if (!part) continue;
    const kids = [...part.childNodes];
    kids.forEach((k, i) => {
      const prev = out.lastChild;
      if (i === 0 && k.nodeType === 1 && k.classList.contains('np-cp') && prev && prev.nodeType === 1 && prev.tagName === k.tagName) {
        const t = prev.lastChild;
        if (!(t && t.nodeType === 3 && /\s$/.test(t.data))) prev.append(' ');
        while (k.firstChild) prev.append(k.firstChild);
      } else out.append(k);
    });
  }
  return out;
}
/* every article on the pages under root, after the fonts are in */
function flowAll(root, N) {
  const m = index(N);
  let over = 0;
  for (const el of root.querySelectorAll('.np-mast')) fitMast(el);
  for (const P of N.pages) for (const F of P.fr) if (F.t === 'art') over += flowChain(root, N, F, m) ? 1 : 0;
  return over;
}

/* =========================================================
   places in an article's text: letters from its start, the end of a paragraph counting as one. The same count works on
   the text cut between frames: a paragraph that goes on (np-cp) is joined to the one before by a space, which also counts one
   ========================================================= */
function blocks(areas) {
  const out = [];
  for (const a of areas) for (const b of a.childNodes) if (b.nodeType === 1 || (b.nodeType === 3 && b.data.trim())) out.push(b);
  return out;
}
const blockLen = b => b.textContent.length;
const gapBefore = (b, prev) => !prev ? 0 : (b.nodeType === 1 && b.classList.contains('np-cp') && /\s$/.test(prev.textContent)) ? 0 : 1;
function storyOffset(areas, node, off) {
  const bs = blocks(areas);
  let n = 0;
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i];
    n += gapBefore(b, bs[i - 1]);
    if (b === node || b.contains(node)) {
      const r = document.createRange();
      r.setStart(b, 0); r.setEnd(node, off);
      return n + r.toString().length;
    }
    n += blockLen(b);
  }
  // the caret is on an area itself (an empty frame): at the start of what that area holds
  for (const a of areas) if (a === node) { let m = 0; for (const b of bs) { if (a.contains(b)) return m; m += gapBefore(b, bs[bs.indexOf(b) - 1]) + blockLen(b); } return m; }
  return n;
}
function posAt(areas, s) {
  const bs = blocks(areas);
  let n = 0;
  for (let i = 0; i < bs.length; i++) {
    const b = bs[i];
    n += gapBefore(b, bs[i - 1]);
    const len = blockLen(b);
    if (s <= n + len) {
      let left = Math.max(0, s - n);
      if (b.nodeType === 3) return { node: b, off: left };
      const tw = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
      for (let t = tw.nextNode(); t; t = tw.nextNode()) { if (left <= t.data.length) return { node: t, off: left }; left -= t.data.length; }
      return { node: b, off: 0 };
    }
    n += len;
  }
  const last = areas[areas.length - 1];
  return last ? { node: last, off: last.childNodes.length } : null;
}

/* =========================================================
   the newspaper on screen
   ========================================================= */
let N = null, LOADED = null, SEL = null, PG = 0, ZOOM = 0, GEN = 0;
const V = {};
let UNDO = [], REDO = [];
let TYPING = null;   // the newspaper before the words being written now: one step that can be undone
let ACT = null;      // a frame being moved or sized
let CHAIN = null;    // the article being written in: its frames flow again as it is typed
const MM = 96 / 25.4;   // CSS pixels in a millimetre
const nprefs = () => (PREFS.news && typeof PREFS.news === 'object') ? PREFS.news : (PREFS.news = {});
const clone = o => Array.isArray(o) ? o.map(clone) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, clone(v)])) : o;   // the pictures' long strings are shared, not copied
const live = () => !!N && !!LOADED && S.cur === LOADED;
const at = id => index(N).get(id);
const frameEl = id => V.pages && V.pages.querySelector(`.np-f[data-id="${id}"]`);
const kScale = () => ZOOM || fitZoom();

/* steps that can be undone: the whole newspaper before each change */
const typingIdle = debounce(() => endTyping(), 1500);
function startTyping() { if (!TYPING) TYPING = clone(N); typingIdle(); }
function endTyping() { if (!TYPING) return; const b = TYPING; TYPING = null; typingIdle.cancel(); commit(b); }
function commit(before) { UNDO.push(before); if (UNDO.length > 200) UNDO.shift(); REDO = []; changed(); }
function edit(fn, o = {}) {
  if (!N) return;
  flushText();
  endTyping();
  const before = clone(N);
  fn();
  fixChains(N);
  clampGeom(N);
  commit(before);
  if (o.render !== false) render();
}
function undo() { flushText(); endTyping(); if (!UNDO.length) return; REDO.push(clone(N)); N = UNDO.pop(); restored(); }
function redo() { flushText(); endTyping(); if (!REDO.length) return; UNDO.push(clone(N)); N = REDO.pop(); restored(); }
function restored() { if (SEL && !at(SEL)) SEL = null; PG = clamp(PG, 0, N.pages.length - 1); render(); ribbonUI(); changed(); }
function changed() { if (live()) markDirty(); undoUI(); stat(); stripSoon(); }
function undoUI() {
  for (const b of document.querySelectorAll('[data-cmd="nwUndo"]')) b.disabled = !UNDO.length && !TYPING;
  for (const b of document.querySelectorAll('[data-cmd="nwRedo"]')) b.disabled = !REDO.length;
}

/* the pages, as big as fits the window (or as zoomed) */
function fitZoom() {
  const z = SIZES[N.size] || SIZES.a4, wv = V.vp ? V.vp.clientWidth - 56 : 800;
  return clamp(wv / (z.w * MM * (spread() ? 2 : 1)), 0.2, 1.6);
}
function layoutZoom() {
  const z = SIZES[N.size] || SIZES.a4, k = kScale(), pw0 = z.w * MM * k;
  V.pages.style.setProperty('--k', k);
  V.pages.style.setProperty('--iz', 1 / k);
  V.pages.style.setProperty('--pw', pw0.toFixed(1) + 'px');
  V.pages.classList.toggle('nw-spread', spread());
  V.pages.style.width = spread() ? (2 * pw0).toFixed(1) + 'px' : '';
  for (const pw of V.pages.children) { pw.style.width = pw0.toFixed(1) + 'px'; pw.style.height = (z.h * MM * k).toFixed(1) + 'px'; }
  if (V.zp) V.zp.textContent = Math.round(k * 100) + '%';
}
/* the words of an article being written go into the newspaper now (they reach it a moment after each key otherwise) */
function flushText() { if (CHAIN && V.pages && V.pages.contains(document.activeElement)) { reflowSoon.cancel(); reflowChain(CHAIN); } }
let RENDERING = false;   // while the pages are drawn again: the field that had the caret goes away, and that is not the writer leaving it
function render() {
  if (!V.pages || !N) return;
  const keep = V.vp.scrollTop, a = document.activeElement;
  RENDERING = true;
  try {
    if (a && V.pages.contains(a)) { flushText(); const b = document.activeElement; if (b && b.blur) b.blur(); }
    V.pages.innerHTML = N.pages.map((_, i) => `<div class="nw-pw" data-pw="${i}">${pageHtml(N, i, !CLEAN)}</div>`).join('');
  } finally { RENDERING = false; }
  viewUI();
  layoutZoom();
  flowAll(V.pages, N);
  selUI();
  V.vp.scrollTop = keep;
  stat();
}
/* the line at the top of the inner pages: the newspaper's name and date */
function runUI() {
  for (const run of V.pages.querySelectorAll('.np-run')) { const nm = run.querySelector('.np-rnm'), dt = run.querySelector('.np-rdt'); if (nm) nm.textContent = N.name; if (dt) dt.textContent = N.date; }
}

/* =========================================================
   choosing a frame: a box with handles, and a small bar of what it can do
   ========================================================= */
function select(id, keep = false) {
  if (!keep) MULTI.clear();
  if (SEL === id) { selUI(); return; }
  SEL = id;
  const it = id && at(id);
  if (it) PG = it.pi;
  selUI();
  stat();
}
function selUI() {
  if (!V.pages) return;
  V.pages.querySelectorAll('.np-sel').forEach(e => e.classList.remove('np-sel'));
  V.pages.querySelectorAll('.nw-selbox').forEach(e => e.remove());
  const it = SEL && at(SEL), el = it && frameEl(SEL);
  if (!el) { SEL = null; toolsUI(); return; }
  el.classList.add('np-sel');
  const lk = !!it.F.lk;   // a locked frame shows a lock and no handles
  const sb = h('div', { class: 'nw-selbox nw-k-' + it.F.t + (lk ? ' nw-lkd' : ''), 'aria-hidden': 'true' },
    h('div', { class: 'nw-grip', title: lk ? T('המסגרת נעולה') : T('גרירה מזיזה את המסגרת') }, icon(lk ? 'lock' : 'open_with')));
  if (it.F.t !== 'mast' && !lk && !MULTI.size) for (const k of ['n', 's', 'is', 'ie', 'n-is', 'n-ie', 's-is', 's-ie']) sb.append(h('div', { class: 'nw-h nw-h-' + k, 'data-h': k }));
  placeBox(sb, it.F);
  el.parentElement.append(sb);
  for (const mid of [...MULTI]) {   // the others chosen with it: a box each, without handles
    const m = at(mid), mel = frameEl(mid);
    if (!m || !mel || m.pi !== it.pi) { MULTI.delete(mid); continue; }
    mel.classList.add('np-sel');
    const b = h('div', { class: 'nw-selbox nw-multi', 'data-for': mid, 'aria-hidden': 'true' });
    placeBox(b, m.F);
    mel.parentElement.append(b);
  }
  toolsUI();
}
function placeBox(el, F) {
  const g = grid(N);
  el.style.insetInlineStart = g.at(F.x).toFixed(2) + 'mm';
  el.style.top = (g.z.mt + F.y).toFixed(2) + 'mm';
  el.style.width = g.span(F.w).toFixed(2) + 'mm';
  el.style.height = F.h.toFixed(2) + 'mm';
}
const tb = (ic, label, run, o = {}) => h('button', { class: 'nw-tb' + (o.on ? ' on' : ''), type: 'button', title: label, 'aria-label': label, disabled: o.off || null,
  onmousedown: e => e.preventDefault(),   // the words being written keep the caret, and what is marked in them
  onclick: e => { e.preventDefault(); run(); } }, typeof ic === 'string' ? icon(ic) : ic, o.text ? h('span', { text: o.text }) : null);
const fb = (cmd, ic, label) => { const b = tb(ic, label, () => fmt(cmd)); b.dataset.fmt = cmd; return b; };
/* the article a frame shows the words of: its own, or the one it goes on (a 'cont') */
const artOfFrame = F => F.t === 'art' ? F : F.t === 'cont' ? ((at(F.of) || {}).F || null) : null;
const lastOf = art => { const ch = chainOf(N, art); return ch[ch.length - 1]; };
/* how many words an article has, and about how long it takes to read */
function wcText(art) {
  const w = countWords(htmlText(art.body));
  return w ? wordsLabel(w) + ' · ' + TN('{n} דקות קריאה', Math.max(1, Math.round(w / READ_WPM))) : wordsLabel(0);
}
function wcUI(art) { const el = V.tools && V.tools.querySelector('.nw-wc'); if (el && art) el.textContent = wcText(art); }
function toolsUI() {
  const t = V.tools;
  if (!t) return;
  const it = SEL && at(SEL);
  if (!it || ACT) { t.hidden = true; popUI(); return; }
  const F = it.F, kids = [], art = artOfFrame(F);
  const sep = () => h('i', { class: 'nw-sep' });
  if (MULTI.size) {
    const n = MULTI.size + 1, rtl = N.dir === 'rtl';
    t.replaceChildren(h('span', { class: 'nw-tn' }, icon('select_all'), TN('{n} מסגרות נבחרו', n)), sep(),
      tb('vertical_align_top', T('יישור לפי הלמעלה של כולן'), () => alignSel('top')), tb('vertical_align_bottom', T('יישור לפי הלמטה של כולן'), () => alignSel('bottom')),
      tb(rtl ? 'align_horizontal_right' : 'align_horizontal_left', T('יישור לתחילת השורה'), () => alignSel('start')), tb(rtl ? 'align_horizontal_left' : 'align_horizontal_right', T('יישור לסוף השורה'), () => alignSel('end')),
      tb('height', T('לכולן הגובה של הראשונה'), () => alignSel('height')), ...(n === 2 ? [tb('swap_horiz', T('החלפת המקומות של שתי המסגרות'), () => swapSel())] : []), sep(),
      tb('content_copy', T('העתקה (Ctrl+C)'), () => copySel()), tb('content_cut', T('גזירה (Ctrl+X)'), () => copySel(true)), tb('delete', T('מחיקה (Delete)'), () => delFrames([SEL, ...MULTI])));
    t.hidden = false;
    placeTools();
    popUI();
    return;
  }
  if (F.t === 'art' && !htmlText(F.body).trim()) kids.push(tb('notes', T('כמה פסקאות לדוגמה, כדי לראות איך הכתבה תיראה'), () => edit(() => { F.body = sample(4); }), { text: T('טקסט לדוגמה') }), sep());
  if (art) kids.push(h('span', { class: 'nw-tl nw-wc', text: wcText(art) }), sep());
  if (art || F.t === 'box') {
    kids.push(fb('bold', 'format_bold', T('מודגש (Ctrl+B)')), fb('italic', 'format_italic', T('נטוי (Ctrl+I)')), fb('underline', 'format_underlined', T('קו תחתון (Ctrl+U)')),
      fb('mark', 'ink_highlighter', T('מרקר צהוב: מסמנים מילים ולוחצים')));
    if (art) kids.push(fb('h3', 'title', T('כותרת משנה בתוך הכתבה')));
    kids.push(sep());
  }
  if (art) {
    kids.push(tb('remove', T('פחות עמודות טקסט'), () => edit(() => { F.c = Math.max(1, F.c - 1); }), { off: F.c <= 1 }),
      h('span', { class: 'nw-tl', text: TN('{n} עמודות', F.c) }),
      tb('add', T('יותר עמודות טקסט'), () => edit(() => { F.c = Math.min(4, F.c + 1); }), { off: F.c >= 4 }), sep());
    kids.push(tb('insert_page_break', T('המשך הכתבה בעמוד הבא'), () => contArticle(art.id), { text: T('המשך@news') }));
    if (chainOf(N, art).length > 1) kids.push(tb('link_off', T('ביטול ההמשך: כל הכתבה חוזרת למסגרת הראשונה'), () => unlinkArticle(art.id)));
    if (F.t === 'cont') kids.push(tb('arrow_upward', T('לתחילת הכתבה'), () => goFrame(art.id)));
    kids.push(sep());
  }
  if (F.t === 'pic' || F.t === 'ad') {
    kids.push(tb('add_photo_alternate', F.src ? T('החלפת התמונה') : T('הוספת תמונה'), () => pickImage(F.id)));
    if (F.src) kids.push(...(F.t === 'pic' ? [tb(F.fit === 'contain' ? 'crop_free' : 'crop', F.fit === 'contain' ? T('מילוי המסגרת (חיתוך)') : T('כל התמונה, בלי חיתוך'), () => edit(() => { F.fit = F.fit === 'contain' ? 'cover' : 'contain'; }))] : []),
      tb('broken_image', T('הסרת התמונה'), () => edit(() => { F.src = ''; })));
    kids.push(sep());
  }
  if (F.t === 'gal') kids.push(tb('add_photo_alternate', T('הוספת תמונות'), () => pickImage(F.id)),
    tb('remove', T('תמונה אחת פחות'), () => edit(() => { F.ims.pop(); }), { off: F.ims.length <= 2 }), h('span', { class: 'nw-tl', text: TN('{n} תמונות', F.ims.length) }),
    tb('add', T('עוד תמונה'), () => edit(() => { F.ims.push({ src: '' }); }), { off: F.ims.length >= 4 }), sep());
  if (F.t === 'ad') kids.push(tb('border_style', T('סגנון המסגרת'), () => edit(() => { F.v = F.v % 3 + 1; })), sep());
  if (F.t === 'cx') kids.push(tb('edit_note', T('המילים וההגדרות'), () => cxDialog(F.id), { text: T('מילים@cx') }), tb(F.sol ? 'visibility_off' : 'visibility', F.sol ? T('הסתרת הפתרון') : T('הצגת הפתרון'), () => edit(() => { F.sol = !F.sol; }), { on: F.sol }), sep());
  if (F.t === 'strip') kids.push(tb('remove', T('משבצת אחת פחות'), () => edit(() => { F.pn.pop(); }), { off: F.pn.length <= 2 }), h('span', { class: 'nw-tl', text: TN('{n} משבצות', F.pn.length) }),
    tb('add', T('עוד משבצת'), () => edit(() => { F.pn.push({ src: '', text: '' }); }), { off: F.pn.length >= 6 }), sep());
  if (F.t === 'wx') kids.push(tb('remove', T('יום אחד פחות'), () => edit(() => { F.days.pop(); }), { off: F.days.length <= 1 }),
    tb('add', T('עוד יום'), () => edit(() => { const d = defDays(new Date(Date.now() + F.days.length * 864e5))[0]; F.days.push(d); }), { off: F.days.length >= 7 }),
    tb('cloud_download', T('התחזית האמיתית מהאינטרנט, לעיר שכתובה'), () => realWeather(F.id), { text: T('תחזית אמיתית') }), sep());
  if (F.t === 'mast') kids.push(...mastTools(F), sep());
  const SK = SEC[F.t];
  if (SK) {
    const L = SK.list, n0 = kids.length;
    if (L) kids.push(tb('remove', T('שורה אחת פחות'), () => edit(() => { F[L.key].pop(); }), { off: F[L.key].length <= L.min }), h('span', { class: 'nw-tl', text: TN('{n} שורות', F[L.key].length) }),
      tb('add', T('עוד שורה'), () => edit(() => { F[L.key].push(row0(L.keys)); }), { off: F[L.key].length >= L.max }));
    if (SK.tools) kids.push(...SK.tools(F));
    if (kids.length > n0) kids.push(sep());
  }
  if (F.t !== 'rule') kids.push(tb('palette', T('עיצוב: קו, רקע, טקסט, כותרת ותמונה'), () => { POP = !POP; toolsUI(); }, { on: POP, text: T('עיצוב@news') }));
  if (F.t !== 'rule') kids.push(tb('format_paint', T('מברשת עיצוב: לוחצים כאן ואז על מסגרת אחרת, והיא מקבלת את העיצוב הזה'), () => (PAINT ? (paintOff(), toolsUI()) : paintFrom(F.id)), { on: !!PAINT }));
  kids.push(tb(F.lk ? 'lock' : 'lock_open', F.lk ? T('שחרור המסגרת') : T('נעילה: אי אפשר להזיז את המסגרת, לשנות את הגודל שלה או למחוק אותה'), () => edit(() => { if (F.lk) delete F.lk; else F.lk = true; }), { on: !!F.lk }));
  kids.push(tb('flip_to_front', T('הבאה קדימה'), () => orderFrame(F.id, 1)), tb('flip_to_back', T('שליחה אחורה'), () => orderFrame(F.id, -1)));
  if (F.t !== 'mast' && F.t !== 'cont') kids.push(tb('content_copy', T('שכפול (Ctrl+D)'), () => dupFrame(F.id)));
  kids.push(tb('delete', T('מחיקה (Delete)'), () => delFrame(F.id), { off: !!F.lk }));
  t.replaceChildren(h('span', { class: 'nw-tn' }, icon(KINDS[F.t].ic), T(KINDS[F.t].n)), ...kids);
  t.hidden = false;
  placeTools();
  fmtUI();
  popUI();
}
function placeTools() {
  const t = V.tools, sb = V.pages && V.pages.querySelector('.nw-selbox:not(.nw-multi)');
  if (!t || !sb || !SEL || ACT) { if (t) t.hidden = true; placePop(); return; }
  const r = sb.getBoundingClientRect(), m = V.main.getBoundingClientRect();
  const off = r.bottom < m.top + 40 || r.top > m.bottom - 40;
  t.hidden = off;
  if (off) { placePop(); return; }
  let top = r.top - m.top - t.offsetHeight - 34;
  if (top < 6) top = Math.min(m.height - t.offsetHeight - 50, r.bottom - m.top + 10);
  let left = UI_DIR === 'rtl' ? r.right - m.left - t.offsetWidth : r.left - m.left;
  left = clamp(left, 6, Math.max(6, m.width - t.offsetWidth - 6));
  t.style.top = Math.max(6, top) + 'px';
  t.style.left = left + 'px';
  placePop();
}

/* =========================================================
   the design window ("עיצוב") of the chosen frame: its title, its text, its pictures, its border and background, its
   height. It stays open as other frames are chosen, and every change in it is one step that can be undone
   ========================================================= */
let POP = false;
const psec = (title, ...rows) => h('section', { class: 'nw-psec' }, h('h5', { text: title }), ...rows);
const prow = (label, ...kids) => h('div', { class: 'nw-prow' }, label ? h('span', { class: 'nw-pl', text: label }) : null, ...kids);
const noFocus = e => e.preventDefault();
const pseg = (items, cur, set) => h('div', { class: 'nw-pseg', role: 'radiogroup' }, items.map(([v, ic, label]) =>
  h('button', { type: 'button', role: 'radio', 'aria-checked': String(cur === v), title: label, 'aria-label': label, onmousedown: noFocus, onclick: () => { if (cur !== v) set(v); } }, ic ? icon(ic) : h('span', { text: label }))));
const pchk = (label, on, set) => h('button', { type: 'button', class: 'nw-pchk', role: 'switch', 'aria-checked': String(!!on), onmousedown: noFocus, onclick: () => set(!on) }, h('i', { 'aria-hidden': 'true' }), h('span', { text: label }));
const pstep = (text, dec, inc, o = {}) => h('div', { class: 'nw-pstep' }, tb('remove', o.less, dec, { off: o.min }), h('span', { class: 'nw-tl', text }), tb('add', o.more, inc, { off: o.max }));
const pswatch = (colors, cur, set, none) => h('div', { class: 'nw-psw', role: 'radiogroup' },
  h('button', { type: 'button', class: 'nw-sw nw-sw0', role: 'radio', 'aria-checked': String(!cur), title: none, 'aria-label': none, onmousedown: noFocus, onclick: () => { if (cur) set(''); } }),
  colors.map(c => h('button', { type: 'button', class: 'nw-sw', role: 'radio', 'aria-checked': String(cur === c), title: c, 'aria-label': c, style: { background: c }, onmousedown: noFocus, onclick: () => { if (cur !== c) set(c); } })));
const FITS = ['art', 'cont', 'box', 'quote', ...SEC_FITS];
function popParts(F) {
  const out = [], A = artOfFrame(F), set = fn => edit(fn);
  if (F.t === 'art') {
    const hs = Math.round(headSize(F, N)), ac = (LOOKS[N.look] || LOOKS.classic).ac;
    out.push(psec(T('כותרת'),
      prow(T('גודל'), pstep(hs + ' pt', () => set(() => { F.hs = Math.max(8, hs - 2); }), () => set(() => { F.hs = Math.min(120, hs + 2); }), { min: hs <= 8, max: hs >= 120, less: T('כותרת קטנה יותר'), more: T('כותרת גדולה יותר') })),
      prow(T('צבע'), pswatch([ac, ...HEAD_COLORS.filter(c => c !== ac)], F.hc || '', v => set(() => { if (v) F.hc = v; else delete F.hc; }), T('שחור, כמו בסגנון'))),
      prow(T('הנושא מעליה'), pseg(KICKS.map(([v, n]) => [v, null, T(n)]), F.ks || '', v => set(() => { if (v) F.ks = v; else delete F.ks; }))),
      prow('', pchk(T('כותרת במרכז'), F.ha === 'c', v => set(() => { if (v) F.ha = 'c'; else delete F.ha; })))));
  }
  if (A) {
    const fs = A.fs || BODY_PT, lh = A.lh || 1.32;
    const near = SPACING.reduce((b, s) => Math.abs(s[0] - lh) < Math.abs(b[0] - lh) ? s : b)[0];
    const size = v => set(() => { if (v === BODY_PT) delete A.fs; else A.fs = v; });
    out.push(psec(T('טקסט'),
      prow(T('יישור'), pseg([['j', 'format_align_justify', T('לשני הצדדים')], ['s', N.dir === 'rtl' ? 'format_align_right' : 'format_align_left', T('לתחילת השורה')], ['c', 'format_align_center', T('למרכז')]],
        A.al || 'j', v => set(() => { if (v === 'j') delete A.al; else A.al = v; }))),
      prow(T('גודל'), pstep(fs + ' pt', () => size(Math.max(6, fs - 0.5)), () => size(Math.min(16, fs + 0.5)), { min: fs <= 6, max: fs >= 16, less: T('טקסט קטן יותר'), more: T('טקסט גדול יותר') })),
      prow(T('ריווח שורות'), pseg(SPACING.map(([v, n]) => [v, null, T(n)]), near, v => set(() => { if (v === 1.32) delete A.lh; else A.lh = v; }))),
      F.t === 'art' ? prow('', pchk(T('אות ראשונה גדולה'), !!A.dc, v => set(() => { if (v) A.dc = true; else delete A.dc; }))) : null,
      prow('', pchk(T('קווים בין העמודות'), A.cr !== false, v => set(() => { if (v) delete A.cr; else A.cr = false; })))));
  }
  if (F.t === 'pic' || F.t === 'gal') {
    const side = k => (k === 's') === (N.dir === 'rtl') ? T('ימין') : T('שמאל');
    out.push(psec(F.t === 'gal' ? T('התמונות') : T('התמונה'),
      prow(T('צבעים'), pseg([['', null, T('בצבע')], ['bw', null, T('שחור-לבן')], ['sepia', null, T('חום של פעם')]], F.flt || '', v => set(() => { if (v) F.flt = v; else delete F.flt; }))),
      F.t === 'pic' ? prow(T('מה רואים'), pseg([['c', null, T('מרכז')], ['t', null, T('למעלה@pos')], ['b', null, T('למטה@pos')], ['s', null, side('s')], ['e', null, side('e')]],
        F.pos || 'c', v => set(() => { if (v === 'c') delete F.pos; else F.pos = v; }))) : null,
      F.t === 'pic' ? prow('', pchk(T('הכיתוב על התמונה'), !!F.ov, v => set(() => { if (v) F.ov = true; else delete F.ov; }))) : null));
  }
  const St = F.st || {}, pd = St.pd;
  const setSt = (k, v) => set(() => { const s = { ...(F.st || {}) }; if (v === '' || v == null || v === false) delete s[k]; else s[k] = v; if (Object.keys(s).length) F.st = s; else delete F.st; });
  out.push(psec(T('מסגרת'),
    prow(T('קו'), pseg([['', null, T('רגיל@border')], ...BORDERS.map(b => [b, null, T(BORDER_N[b])])], St.bd || '', v => setSt('bd', v))),
    prow(T('רקע'), pswatch(BG_COLORS, St.bg || '', v => setSt('bg', v), T('בלי רקע'))),
    prow('', pchk(T('פינות עגולות'), !!St.rd, v => setSt('rd', v)), pchk(T('צל'), !!St.sh, v => setSt('sh', v))),
    prow(T('ריווח פנימי'), pstep(pd == null ? T('אוטומטי') : T('{0} מ״מ', pd), () => setSt('pd', pd == null ? 1 : Math.max(0, pd - 1)), () => setSt('pd', pd == null ? 3 : Math.min(8, pd + 1)), { min: pd === 0, max: pd >= 8, less: T('פחות ריווח פנימי'), more: T('יותר ריווח פנימי') }))));
  if (F.t !== 'mast') {
    const fit = FITS.includes(F.t) && (!A || lastOf(A) === F);
    out.push(psec(T('גובה'), prow('',
      fit ? tb('unfold_more', T('הגובה של המסגרת כגובה הטקסט שבה'), () => fitText(F.id), { text: T('לפי הטקסט'), off: !!F.lk }) : null,
      tb('vertical_align_bottom', T('המסגרת יורדת עד המסגרת שמתחתיה, או עד סוף העמוד'), () => fillDown(F.id), { text: T('עד למטה'), off: !!F.lk }))));
  }
  // what is on top of what on this page, the top first: a click chooses one, the arrows move it up and down
  const here = at(F.id);
  if (here && here.P.fr.length > 1) {
    const list = [...here.P.fr].reverse(), last = list.length - 1;
    out.push(psec(T('שכבות'), h('div', { class: 'nw-layers' }, list.map((G, i) => h('div', { class: 'nw-layer' + (G === F ? ' on' : '') },
      h('button', { type: 'button', class: 'nw-lyn', onmousedown: noFocus, onclick: () => select(G.id) }, icon(KINDS[G.t].ic), h('span', { text: (G.head || G.text || G.cap || G.q || T(KINDS[G.t].n)).slice(0, 40) })),
      tb('arrow_upward', T('שכבה אחת למעלה'), () => orderFrame(G.id, 1), { off: i === 0 }), tb('arrow_downward', T('שכבה אחת למטה'), () => orderFrame(G.id, -1), { off: i === last }))))));
  }
  return out;
}
function popUI() {
  const p = V.pop;
  if (!p) return;
  const it = SEL && at(SEL);
  if (!it || it.F.t === 'rule') POP = false;
  if (!POP || !it) { p.hidden = true; p.textContent = ''; return; }
  const sc = p.scrollTop;
  p.replaceChildren(...popParts(it.F));
  p.scrollTop = sc;
  placePop();
}
/* beside the frame, on the side with room; when there is none, at the edge of the window away from the frame. Never over
   the frame's bar: under it when they would meet, and only as tall as the room left below */
function placePop() {
  const p = V.pop;
  if (!p) return;
  const sb = V.pages && V.pages.querySelector('.nw-selbox:not(.nw-multi)');
  p.hidden = !POP || !sb || !!ACT || !V.tools || V.tools.hidden || !p.firstChild || MULTI.size > 0;
  if (p.hidden) return;
  p.style.maxHeight = '';
  const r = sb.getBoundingClientRect(), m = V.main.getBoundingClientRect(), t = V.tools.getBoundingClientRect(), pw = p.offsetWidth, ph = p.offsetHeight;
  let left;
  if (m.right - r.right >= pw + 24) left = r.right - m.left + 12;
  else if (r.left - m.left >= pw + 24) left = r.left - m.left - pw - 12;
  else left = (r.left + r.right) / 2 - m.left < m.width / 2 ? m.width - pw - 8 : 8;
  let top = clamp(r.top - m.top, 8, Math.max(8, m.height - ph - 56));
  if (left + m.left < t.right + 6 && t.left - 6 < left + m.left + pw && top + m.top < t.bottom + 6) top = t.bottom - m.top + 8;
  p.style.left = left + 'px';
  p.style.top = top + 'px';
  p.style.maxHeight = Math.max(140, m.height - top - 56) + 'px';
}

/* =========================================================
   bold, slanted, underlined, the yellow marker and subheadings, in an article's text or a box's
   ========================================================= */
function txtField() { const a = document.activeElement; return a && V.pages && V.pages.contains(a) && a.matches('.np-txt,.np-bb') ? a : null; }
const selEl = () => { const s = getSelection(), n = s.rangeCount ? s.anchorNode : null; return n ? (n.nodeType === 1 ? n : n.parentElement) : null; };
const blockAt = () => { const e = selEl(); return e && e.closest('p,h3'); };
const markAt = () => { const e = selEl(); return e && e.closest('mark'); };
function fmt(cmd) {
  const el = txtField();
  if (!el) { toast(T('קודם לוחצים בתוך הטקסט ומסמנים מילים')); return; }
  if (cmd === 'mark') marker(el);
  else if (cmd === 'h3') { const b = blockAt(); exec('formatBlock', b && b.tagName === 'H3' ? 'p' : 'h3'); }
  else exec(cmd);
  fmtUI();
}
/* the document editor leaves the browser writing styles (spans) instead of <b>, <i> and <u>; here it writes the tags,
   so taking bold off takes the <b> away */
function exec(cmd, v) {
  let css = false;
  try { css = document.queryCommandState('styleWithCSS'); } catch {}
  document.execCommand('styleWithCSS', false, false);
  document.execCommand(cmd, false, v);
  if (css) document.execCommand('styleWithCSS', false, true);
}
/* the marker goes on what is marked, or comes off the marked words that the caret or the marking touches */
function marker(el) {
  const sel = getSelection();
  if (!sel.rangeCount) return;
  const r = sel.getRangeAt(0), on = new Set([...el.querySelectorAll('mark')].filter(m => r.intersectsNode(m)));
  const m0 = markAt();
  if (m0) on.add(m0);
  if (on.size) {
    for (const m of on) m.replaceWith(...m.childNodes);
    el.dispatchEvent(new InputEvent('input', { bubbles: true }));
  } else if (!sel.isCollapsed) document.execCommand('hiliteColor', false, '#ffe066');   // a colored span, which cleanHtml keeps as <mark>
  else toast(T('קודם מסמנים מילים, ואז לוחצים על המרקר'));
}
function fmtUI() {
  const bs = V.tools ? V.tools.querySelectorAll('[data-fmt]') : [];
  if (!bs.length) return;
  const el = txtField();
  for (const b of bs) {
    const c = b.dataset.fmt;
    let on = false;
    if (el) try { on = c === 'mark' ? !!markAt() : c === 'h3' ? !!(blockAt() && blockAt().tagName === 'H3') : document.queryCommandState(c); } catch {}
    b.classList.toggle('on', !!on);
  }
}
const fmtSoon = (() => { let q = false; return () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; fmtUI(); }); }; })();
function goFrame(id) {
  select(id);
  const el = frameEl(id);
  if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

/* =========================================================
   moving and sizing frames with the mouse, a finger or a pen
   ========================================================= */
function pageAt(y) {
  const pws = [...V.pages.children];
  let best = 0, bd = Infinity;
  pws.forEach((pw, i) => { const r = pw.getBoundingClientRect(), d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0; if (d < bd) { bd = d; best = i; } });
  return best;
}
const minH = F => F.t === 'rule' ? 2 : MIN_H;
function onDown(e) {
  if (!N || CLEAN || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const hd = e.target.closest('.nw-h'), grip = e.target.closest('.nw-grip');
  const fr = e.target.closest('.np-f'), pg = e.target.closest('.np-page');
  if (pg) PG = +pg.dataset.pg;
  if (hd || grip) {
    e.preventDefault();
    if (SEL && at(SEL) && at(SEL).F.lk) { toast(T('המסגרת נעולה. המנעול שבסרגל משחרר אותה')); return; }
    startAct(e, grip ? 'move' : 'size', hd && hd.dataset.h);
    return;
  }
  if (e.target.closest('.np-over,.np-ic[data-ic]')) return;
  if (!fr) { if (PAINT) paintOff(); if (e.target.closest('.np-ce')) return; blurField(); select(null); return; }   // a page's own field takes the caret
  const id = fr.dataset.id;
  if (PAINT) { e.preventDefault(); blurField(); applyPaint(id); return; }
  if (e.shiftKey && (!e.target.closest('.np-ce') || !fr.contains(document.activeElement))) { e.preventDefault(); blurField(); toggleMulti(id); return; }   // Shift in the text being written marks words instead
  if (id !== SEL && !MULTI.has(id)) select(id);
  else if (id !== SEL) { MULTI.delete(id); MULTI.add(SEL); SEL = id; selUI(); }   // one of the chosen: it leads, and they move together
  if (e.target.closest('.np-ce')) { if (MULTI.size) { MULTI.clear(); selUI(); } return; }   // writing: the caret goes where the click was
  e.preventDefault();
  blurField();
  if (at(id) && at(id).F.lk) return;   // chosen, but it stays where it is
  startAct(e, 'move', null, true);
}
function blurField() { const a = document.activeElement; if (a && V.pages && V.pages.contains(a) && a.blur) a.blur(); }
function startAct(e, k, hk, pending = false) {
  const it = SEL && at(SEL);
  if (!it) return;
  endTyping();
  const el = frameEl(SEL), r = el.getBoundingClientRect(), k2 = kScale();
  ACT = { k, hk, id: SEL, x0: e.clientX, y0: e.clientY, gy: (e.clientY - r.top) / (MM * k2), o: { x: it.F.x, w: it.F.w, y: it.F.y, h: it.F.h }, pi: it.pi, pending, before: clone(N), moved: false, pid: e.pointerId,
    grp: k === 'move' ? [...MULTI].map(at).filter(m => m && !m.F.lk).map(m => ({ F: m.F, x: m.F.x, y: m.F.y })) : [] };
  // a press that may only be a click takes the pointer once it moves: taken now, the click and the double click would go
  // to the pages instead of the frame (a double click adds a picture, opens a crossword's words)
  if (!pending) try { V.pages.setPointerCapture(e.pointerId); } catch {}
  V.tools.hidden = true;
  if (V.pop) V.pop.hidden = true;
}
function onMove(e) {
  if (!ACT || e.pointerId !== ACT.pid) return;
  const dx = e.clientX - ACT.x0, dy = e.clientY - ACT.y0;
  if (ACT.pending) {
    if (Math.hypot(dx, dy) < 5) return;
    try { V.pages.setPointerCapture(ACT.pid); } catch {}
  }
  ACT.pending = false;
  ACT.moved = true;
  const it = at(ACT.id);
  if (!it) return;
  const F = it.F, g = grid(N), pxmm = MM * kScale(), pitch = (g.colW + g.z.gut) * pxmm, o = ACT.o;
  const dc = (N.dir === 'rtl' ? -dx : dx) / pitch;
  if (ACT.k === 'move') {
    F.x = clamp(Math.round(o.x + dc), 0, N.cols - F.w);
    const pi = pageAt(e.clientY), pr = V.pages.children[pi].getBoundingClientRect();
    F.y = clamp(snapH((e.clientY - pr.top) / pxmm - g.z.mt - ACT.gy), 0, g.H - F.h);
    if (pi === it.pi) {   // its top or bottom snaps to a frame beside it
      const skip = new Set(ACT.grp.map(m => m.F)), sT = snapY(F, it.P, skip, 'top'), sB = snapY(F, it.P, skip, 'bottom');
      if (sT && (!sB || sT.d <= sB.d)) { F.y = clamp(sT.v, 0, g.H - F.h); guideUI(it.pi, [sT.line]); }
      else if (sB) { F.y = clamp(sB.v - F.h, 0, g.H - F.h); guideUI(it.pi, [sB.line]); }
      else guideUI(it.pi, []);
    }
    for (const m of ACT.grp) {   // the others chosen move with it
      const G = m.F, gel = frameEl(G.id), gsb = V.pages.querySelector(`.nw-multi[data-for="${G.id}"]`);
      G.x = clamp(m.x + F.x - o.x, 0, N.cols - G.w); G.y = clamp(m.y + F.y - o.y, 0, g.H - G.h);
      if (gel) placeBox(gel, G);
      if (gsb) placeBox(gsb, G);
    }
    if (pi !== it.pi && F.t !== 'mast' && !ACT.grp.length) {   // onto another page
      it.P.fr = it.P.fr.filter(x => x !== F);
      N.pages[pi].fr.push(F);
      PG = pi;
      render();
      return;
    }
  } else {
    const hk = ACT.hk, dmm = dy / pxmm;
    let { x, w, y, h: hh } = o;
    if (hk.includes('ie')) w = clamp(Math.round(o.w + dc), 1, N.cols - o.x);
    if (hk.includes('is')) { const nx = clamp(Math.round(o.x + dc), 0, o.x + o.w - 1); w = o.w + (o.x - nx); x = nx; }
    if (hk[0] === 's') {
      hh = clamp(snapH(o.h + dmm), minH(F), g.H - o.y);
      const sB = snapY({ y: o.y, h: hh }, it.P, new Set([F]), 'bottom');
      if (sB && sB.v - o.y >= minH(F)) { hh = Math.min(g.H - o.y, sB.v - o.y); guideUI(it.pi, [sB.line]); } else guideUI(it.pi, []);
    }
    if (hk[0] === 'n') { const ny = clamp(snapH(o.y + dmm), 0, o.y + o.h - minH(F)); hh = o.h + (o.y - ny); y = ny; }
    Object.assign(F, { x, w, y, h: hh });
  }
  const el = frameEl(F.id), sb = V.pages.querySelector('.nw-selbox:not(.nw-multi)');
  if (el) placeBox(el, F);
  if (sb) placeBox(sb, F);
  if (F.t === 'art' || F.t === 'cont' || F.t === 'cx') flowSoon(F);
}
const flowSoon = (() => {
  let q = null;
  return F => {
    if (q) { q.F = F; return; }
    q = { F };
    requestAnimationFrame(() => {
      const f = q.F; q = null;
      if (!N) return;
      if (f.t === 'cx') { const el = frameEl(f.id); if (el) { el.outerHTML = frameHtml(N, f, true); selUI(); } return; }
      const art = f.t === 'art' ? f : at(f.of) && at(f.of).F;
      if (art) flowChain(V.pages, N, art, index(N));
    });
  };
})();
function onUp(e) {
  if (!ACT || (e && e.pointerId !== ACT.pid)) return;
  const a = ACT;
  ACT = null;
  try { V.pages.releasePointerCapture(a.pid); } catch {}
  for (const x of V.pages.querySelectorAll('.nw-guide')) x.remove();
  if (a.moved) { fixChains(N); commit(a.before); render(); }
  else toolsUI();
}
function onClick(e) {
  if (CLEAN) return;
  const over = e.target.closest('.np-over');
  if (over) { contArticle(over.dataset.over); return; }
  const ic = e.target.closest('.np-ic[data-ic]'), fr = e.target.closest('.np-f');
  if (ic && fr) {
    const it = at(fr.dataset.id), i = +ic.dataset.ic;
    if (it && it.F.days && it.F.days[i]) edit(() => { const d = it.F.days[i]; d.i = ICONS[(ICONS.indexOf(d.i) + 1) % ICONS.length]; });
  }
}
function onDbl(e) {
  if (CLEAN) return;
  const fr = e.target.closest('.np-f');
  if (!fr || e.target.closest('.np-ce')) return;
  const it = at(fr.dataset.id);
  if (!it) return;
  const pan = e.target.closest('.np-pan'), gi = e.target.closest('.np-gi');
  if (it.F.t === 'pic' || it.F.t === 'ad') pickImage(it.F.id);
  else if (it.F.t === 'strip' && pan) pickImage(it.F.id, +pan.dataset.pn);
  else if (it.F.t === 'gal') pickImage(it.F.id, gi ? +gi.dataset.gi : undefined);
  else if (SEC[it.F.t] && SEC[it.F.t].dbl) SEC[it.F.t].dbl(it.F, e);
  else if (it.F.t === 'cx') cxDialog(it.F.id);
}

/* =========================================================
   writing in the page: every field changes the newspaper as it is typed
   ========================================================= */
const plain = el => el.innerText.replace(/\s+/g, ' ').trim();
function setPath(F, path, v) {
  const ks = path.split('.');
  let o = F;
  for (let i = 0; i < ks.length - 1; i++) { o = o[ks[i]]; if (o == null) return; }
  o[ks[ks.length - 1]] = v;
}
const reflowSoon = debounce(() => { if (CHAIN) reflowChain(CHAIN); }, 110);
const tocSoon = debounce(() => { if (N && V.pages) for (const el of V.pages.querySelectorAll('.np-toc .np-tocl')) el.innerHTML = tocHtml(N); }, 300);
function chainAreas(art) {
  return chainOf(N, art).map(F => { const el = frameEl(F.id); return el && el.querySelector('.np-txt'); }).filter(Boolean);
}
/* the article's text back into one piece from its frames, and laid out again, with the caret kept in its place */
function reflowChain(id) {
  const it = at(id);
  if (!it || it.F.t !== 'art') return;
  const art = it.F, areas = chainAreas(art), sel = getSelection();
  let off = null;
  if (sel.rangeCount && areas.includes(document.activeElement)) { const r = sel.getRangeAt(0); off = storyOffset(areas, r.startContainer, r.startOffset); }
  const parts = areas.map(a => { const f = document.createDocumentFragment(); for (const c of a.childNodes) f.append(c.cloneNode(true)); return f; });
  if (LEFT.get(id)) { const t = document.createElement('template'); t.innerHTML = LEFT.get(id); parts.push(t.content); }   // and what fits nowhere yet
  const div = h('div');
  div.append(joinParts(parts));
  art.body = cleanHtml(div.innerHTML);
  flowChain(V.pages, N, art, index(N));
  if (off != null) caretAt(chainAreas(art), off);
  wcUI(art);
}
function caretAt(areas, s) {
  const p = posAt(areas, s);
  if (!p) return;
  const area = (p.node.nodeType === 1 && p.node.classList && p.node.classList.contains('np-txt')) ? p.node : p.node.parentElement && p.node.parentElement.closest('.np-txt');
  if (area && document.activeElement !== area) area.focus({ preventScroll: true });
  const r = document.createRange();
  r.setStart(p.node, p.off); r.collapse(true);
  const sel = getSelection();
  sel.removeAllRanges(); sel.addRange(r);
  const rc = r.getClientRects()[0] || (area && area.getBoundingClientRect()), vr = V.vp.getBoundingClientRect();
  if (rc && (rc.bottom > vr.bottom || rc.top < vr.top)) V.vp.scrollTop += rc.top - vr.top - vr.height / 3;
}
/* Backspace at the very start of a frame (or Delete at its very end) reaches into the frame before (or after) */
function storyDelete(art, a, b) {
  const div = h('div');
  div.innerHTML = art.body || '';
  const p1 = posAt([div], a), p2 = posAt([div], b);
  if (!p1 || !p2) return;
  const top = n => { while (n && n.parentNode !== div) n = n.parentNode; return n; };
  const b1 = top(p1.node), b2 = top(p2.node), r = document.createRange();
  r.setStart(p1.node, p1.off); r.setEnd(p2.node, p2.off);
  r.deleteContents();
  if (b1 && b2 && b1 !== b2 && b2.parentNode === div && b1.nodeType === 1) { while (b2.firstChild) b1.append(b2.firstChild); b2.remove(); }
  art.body = cleanHtml(div.innerHTML);
  flowChain(V.pages, N, art, index(N));
  caretAt(chainAreas(art), a);
  wcUI(art);
  changed();
}
function onInput(e) {
  const pf = e.target.closest && e.target.closest('.np-ce[data-pf],.np-ce[data-nf]');
  if (pf) {
    startTyping();
    const pg = pf.closest('.np-page'), P = pg && N.pages[+pg.dataset.pg];
    if (pf.dataset.pf && P) { const v = plain(pf).slice(0, 40); if (v) P.sec = v; else delete P.sec; }
    else if (pf.dataset.nf) { const v = plain(pf).slice(0, 200); if (v) N.next = v; else delete N.next; }
    changed();
    return;
  }
  const el = e.target.closest && e.target.closest('.np-ce[data-f]');
  const fr = el && el.closest('.np-f'), it = fr && at(fr.dataset.id);
  if (!it) return;
  startTyping();
  const F = it.F, f = el.dataset.f;
  if (f === 'body' && (F.t === 'art' || F.t === 'cont')) { CHAIN = F.t === 'art' ? F.id : F.of; reflowSoon(); }
  else if (el.dataset.multi) setPath(F, f, cleanHtml(el.innerHTML, 4000));   // a box, a joke, a recipe: paragraphs
  else if (F.t === 'mast') { N[f] = plain(el); if (f === 'name') fitMast(fr); runUI(); }
  else setPath(F, f, plain(el));
  if (F.t === 'art' && f === 'head') { flowChain(V.pages, N, F, index(N)); tocSoon(); }   // the frames it goes on in repeat its title, and the contents list it
  if (SEC[F.t] && SEC[F.t].live) SEC[F.t].live(F, fr, f);
  changed();
}
function onPaste(e) {
  const el = e.target.closest && e.target.closest('.np-ce[data-f]');
  if (!el) return;
  const dt = e.clipboardData, img = [...((dt && dt.items) || [])].find(i => i.kind === 'file' && /^image\//.test(i.type));
  const txt = dt && dt.getData('text/plain');
  e.preventDefault();
  if (img && !txt) { const fr = el.closest('.np-f'); if (fr) image(img.getAsFile()); return; }
  if (!txt) return;
  const multi = el.classList.contains('np-txt') || el.dataset.multi;
  if (!multi) { document.execCommand('insertText', false, txt.replace(/\s+/g, ' ')); return; }
  txt.replace(/\r/g, '').split('\n').forEach((ln, i) => { if (i) document.execCommand('insertParagraph'); if (ln) document.execCommand('insertText', false, ln); });
}
function onFocusIn(e) {
  if (RENDERING) return;
  const el = e.target.closest && e.target.closest('.np-ce');
  const fr = el && el.closest('.np-f');
  if (fr && fr.dataset.id !== SEL) select(fr.dataset.id);
}
function onFocusOut(e) {
  if (RENDERING) return;
  const el = e.target.closest && e.target.closest('.np-ce');
  if (!el) return;
  if (el.classList.contains('np-txt') && CHAIN) { reflowSoon.cancel(); reflowChain(CHAIN); }
  setTimeout(() => { if (!V.pages || !V.pages.contains(document.activeElement)) endTyping(); }, 0);
}
/* keys while writing: Enter ends a one-line field, and Backspace or Delete at the edge of a frame reach the next */
function fieldKey(e, el) {
  const multi = el.classList.contains('np-txt') || el.dataset.multi;
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && /^Key[BIU]$/.test(e.code)) {
    e.preventDefault();   // the same as the bar's buttons in a text; a one-line field stays plain
    if (el.matches('.np-txt,.np-bb')) fmt({ KeyB: 'bold', KeyI: 'italic', KeyU: 'underline' }[e.code]);
    return true;
  }
  if (e.key === 'Enter' && !multi) { e.preventDefault(); el.blur(); return true; }
  if (e.key === 'Escape') { e.preventDefault(); el.blur(); return true; }
  if (!el.classList.contains('np-txt') || (e.key !== 'Backspace' && e.key !== 'Delete') || e.ctrlKey || e.metaKey || e.altKey) return false;
  const sel = getSelection();
  if (!sel.rangeCount || !sel.isCollapsed) return false;
  const fr = el.closest('.np-f'), it = fr && at(fr.dataset.id);
  if (!it) return false;
  const art = it.F.t === 'art' ? it.F : at(it.F.of) && at(it.F.of).F;
  if (!art) return false;
  const areas = chainAreas(art), ai = areas.indexOf(el), r = sel.getRangeAt(0);
  const before = document.createRange(); before.selectNodeContents(el); before.setEnd(r.startContainer, r.startOffset);
  const after = document.createRange(); after.selectNodeContents(el); after.setStart(r.startContainer, r.startOffset);
  if (e.key === 'Backspace' && ai > 0 && !before.toString().length) {
    e.preventDefault(); reflowSoon.cancel(); startTyping();
    const s = storyOffset(areas, r.startContainer, r.startOffset);
    if (s > 0) storyDelete(art, s - 1, s);
    return true;
  }
  if (e.key === 'Delete' && ai < areas.length - 1 && !after.toString().length) {
    e.preventDefault(); reflowSoon.cancel(); startTyping();
    const s = storyOffset(areas, r.startContainer, r.startOffset);
    storyDelete(art, s, s + 1);
    return true;
  }
  return false;
}

/* =========================================================
   frames and pages: adding, copying, ordering, taking away
   ========================================================= */
const allIds = () => new Set(index(N).keys());
/* the first free place on a page for a frame w columns wide and hh tall, from the top and from where lines start */
function freeSpot(P, w, hh, n = N) {
  const g = grid(n);
  for (let y = 0; y + hh <= g.H + 0.01; y += SNAP) for (let x = 0; x + w <= n.cols; x++)
    if (!P.fr.some(F => F.x < x + w && x < F.x + F.w && F.y < y + hh && y < F.y + F.h)) return { x, y };
  return null;
}
/* a place for a new frame: on the page being worked on, smaller if it must be, or on a new page after it */
function findPlace(w, hh, pi = PG, n = N) {
  const P = n.pages[pi];
  for (const k of [1, 0.75, 0.5]) { const hk = Math.max(MIN_H, snapH(hh * k)), s = P && freeSpot(P, w, hk, n); if (s) return { pi, ...s, h: hk }; }
  for (let i = pi + 1; i < n.pages.length; i++) { const s = freeSpot(n.pages[i], w, hh, n); if (s) return { pi: i, ...s, h: hh }; }
  if (n.pages.length >= MAX_PAGES) return null;
  n.pages.splice(pi + 1, 0, { id: uid(), fr: [] });
  return { pi: pi + 1, x: 0, y: 0, h: hh };
}
function newFrame(t, rest = {}) {
  const K = KINDS[t], g = grid(N);
  const w = Math.min(N.cols, rest.w || K.w || 2), hh = Math.min(g.H, rest.h || K.h || 40);
  const base = { t, w, h: hh, x: 0, y: 0, ...(t === 'wx' ? { days: defDays() } : {}), ...(t === 'strip' ? { pn: [{}, {}, {}] } : {}), ...(t === 'gal' ? { ims: [{}, {}, {}] } : {}), ...(SEC[t] && SEC[t].make ? SEC[t].make() : {}), ...rest };
  return normFrame(base, N, allIds());
}
function addFrame(t, o = {}) {
  if (!N) return null;
  if (t === 'mast' && N.pages.some(P => P.fr.some(F => F.t === 'mast'))) { goFrame(N.pages.flatMap(P => P.fr).find(F => F.t === 'mast').id); return null; }
  let F = null;
  edit(() => {
    F = newFrame(t, o);
    const p = t === 'mast' ? { pi: 0, x: 0, y: 0, h: F.h } : findPlace(F.w, F.h);
    if (!p) { F = null; return; }
    Object.assign(F, { x: p.x, y: p.y, h: p.h });
    if (t === 'mast') { F.w = N.cols; for (const G of N.pages[0].fr) if (G.y < F.h + 2) G.y = Math.min(grid(N).H - G.h, G.y + F.h + 2); N.pages[0].fr.unshift(F); }
    else N.pages[p.pi].fr.push(F);
    PG = p.pi;
  });
  if (!F) { toast(T('אין מקום לעוד מסגרות בעיתון הזה')); return null; }
  goFrame(F.id);
  return F;
}
function delFrame(id) { delFrames([id]); }
function dupFrame(id) {
  const it = at(id);
  if (!it || it.F.t === 'mast' || it.F.t === 'cont') return;
  let C = null;
  edit(() => {
    C = clone(it.F);
    delete C.id; delete C.nx; delete C.lk;
    C = normFrame(C, N, allIds());
    const p = freeSpot(it.P, C.w, C.h);
    if (p) Object.assign(C, p); else C.y = Math.min(grid(N).H - C.h, C.y + 6);
    it.P.fr.push(C);
  });
  if (C) goFrame(C.id);
}
function orderFrame(id, d) {
  const it = at(id);
  if (!it) return;
  const i = it.P.fr.indexOf(it.F), j = clamp(i + d, 0, it.P.fr.length - 1);
  if (i === j) return;
  edit(() => { it.P.fr.splice(i, 1); it.P.fr.splice(j, 0, it.F); });
}
function nudge(key, big) {
  const its = chosen().filter(i => i.F.t !== 'mast');
  if (!its.length) return;
  if (its.every(i => i.F.lk)) { toast(T('המסגרת נעולה. המנעול שבסרגל משחרר אותה')); return; }
  const g = grid(N), dy = big ? 10 : SNAP;
  const side = (key === 'ArrowRight') === (N.dir === 'rtl') ? -1 : 1;
  edit(() => {
    for (const { F } of its) {
      if (F.lk) continue;
      if (key === 'ArrowUp') F.y = Math.max(0, F.y - dy);
      else if (key === 'ArrowDown') F.y = Math.min(g.H - F.h, F.y + dy);
      else F.x = clamp(F.x + side, 0, N.cols - F.w);
    }
  });
}
/* how far down a frame may reach: the top of the next frame under it (in any of its columns), or the page's end */
function roomBelow(P, F) {
  let lim = grid(N).H;
  for (const G of P.fr) if (G !== F && G.x < F.x + F.w && F.x < G.x + G.w && G.y >= F.y + F.h - 0.01) lim = Math.min(lim, G.y - SNAP);
  return Math.max(F.y + minH(F), lim);
}
function fillDown(id) {
  const it = at(id);
  if (!it || it.F.lk || it.F.t === 'mast') return;
  const hh = roomBelow(it.P, it.F) - it.F.y;
  if (Math.abs(hh - it.F.h) < 0.01) { toast(T('המסגרת כבר מגיעה עד למטה')); return; }
  edit(() => { it.F.h = hh; });
}
/* the frame as tall as its words: the smallest height (in steps of SNAP) that holds them all, as far as it has room to grow.
   An article fits in its last frame, so only that one can do it */
/* do the frame's words all fit when it is hh tall (it is drawn that tall to see) */
function fitsAt(F, el, hh, m) {
  el.style.height = hh + 'mm';
  const art = artOfFrame(F);
  if (art) return !flowChain(V.pages, N, art, m);
  return [el, ...el.querySelectorAll('.np-bb,.np-secb')].every(e => e.scrollHeight <= e.clientHeight + 1 && (!e.classList.contains('np-secb') || e.scrollWidth <= e.clientWidth + 1));
}
function fitText(id) {
  const it = at(id), el = frameEl(id);
  if (!it || !el || it.F.lk || !FITS.includes(it.F.t)) return;
  flushText();
  const F = it.F, art = artOfFrame(F), m = index(N), max = roomBelow(it.P, F) - F.y;
  if (art && lastOf(art) !== F) return;
  const fits = hh => fitsAt(F, el, hh, m);
  let best = max;
  const roomy = fits(max);
  if (roomy) {
    let lo = Math.ceil(minH(F) / SNAP), hi = Math.floor(max / SNAP);
    while (lo < hi) { const mid = (lo + hi) >> 1; if (fits(mid * SNAP)) hi = mid; else lo = mid + 1; }
    if (lo * SNAP <= max && fits(lo * SNAP)) best = lo * SNAP;
  }
  el.style.height = F.h.toFixed(2) + 'mm';
  if (art) flowChain(V.pages, N, art, m);
  if (Math.abs(best - F.h) > 0.01) edit(() => { F.h = best; });
  if (!roomy) toast(art ? T('הכתבה ארוכה גם מהמסגרת הכי גבוהה שיש לה מקום. אפשר להמשיך אותה בעמוד הבא.') : T('הטקסט ארוך גם מהמסגרת הכי גבוהה שיש לה מקום'), { ms: 6000 });
}
/* an article goes on in a new frame on the next page (a new page when there is none, or no room) */
function contArticle(id, o = {}) {
  const it = at(id);
  if (!it || it.F.t !== 'art') return null;
  let C = null;
  const run = () => {
    const chain = chainOf(N, it.F), last = chain[chain.length - 1], lp = at(last.id).pi, g = grid(N);
    const w = clamp(last.w, 2, N.cols);
    let p = null;
    for (let pi = lp + 1; pi < N.pages.length && !p; pi++) { const s = freeSpot(N.pages[pi], w, 60) || freeSpot(N.pages[pi], 2, 60); if (s) p = { pi, ...s }; }
    if (!p) { if (N.pages.length >= MAX_PAGES) return; N.pages.splice(lp + 1, 0, { id: uid(), fr: [] }); p = { pi: lp + 1, x: 0, y: 0 }; }
    const P = N.pages[p.pi], fit = s => !P.fr.some(F => F.x < p.x + w && p.x < F.x + F.w && F.y < p.y + s && p.y < F.y + F.h);
    let hh = 60;
    while (hh + 10 <= g.H - p.y && fit(hh + 10)) hh += 10;
    C = normFrame({ t: 'cont', of: it.F.id, x: p.x, y: p.y, w: Math.min(w, N.cols - p.x), h: hh, c: last.c }, N, allIds());
    P.fr.push(C);
    last.nx = C.id;
    PG = p.pi;
  };
  if (o.quiet) { run(); fixChains(N); } else edit(run);
  if (!C) { if (!o.quiet) toast(T('אין מקום לעוד עמודים בעיתון הזה')); return null; }
  if (!o.quiet) { goFrame(C.id); toast(T('הכתבה ממשיכה בעמוד {0}', at(C.id).pi + 1), { icon: 'insert_page_break' }); }
  return C;
}
function unlinkArticle(id) {
  const it = at(id);
  if (!it || it.F.t !== 'art') return;
  edit(() => {
    const m = index(N);
    for (const C of chainOf(N, it.F, m).slice(1)) { const c = m.get(C.id); c.P.fr = c.P.fr.filter(x => x !== C); }
    delete it.F.nx;
    SEL = it.F.id;
  });
}
function addPage(dup = false) {
  if (!N || N.pages.length >= MAX_PAGES) return;
  edit(() => {
    const src = N.pages[PG], P = { id: uid(), fr: [] };
    if (dup && src) {
      const ids = allIds();
      for (const F of src.fr) { if (F.t === 'cont' || F.t === 'mast') continue; const C = clone(F); delete C.id; delete C.nx; P.fr.push(normFrame(C, N, ids)); }
    }
    N.pages.splice(PG + 1, 0, P);
    PG++;
    SEL = null;
  });
  const pw = V.pages.children[PG];
  if (pw) pw.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
function delPage() {
  if (!N || N.pages.length < 2) { toast(T('בעיתון צריך להישאר לפחות עמוד אחד')); return; }
  edit(() => { N.pages.splice(PG, 1); PG = Math.min(PG, N.pages.length - 1); SEL = null; });
}
function setSize(sz) {
  if (!N || !SIZES[sz] || N.size === sz) return;
  edit(() => { resizeTo(N, sz); });
}

/* =========================================================
   pictures: from the computer, a paste or a drop. Kept as JPEG on white, at most 1800 pixels across
   ========================================================= */
function readImage(f) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight, 1));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k));
      const cx = cv.getContext('2d');
      cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
      cx.drawImage(im, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      res(cv.toDataURL('image/jpeg', 0.88));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    im.src = url;
  });
}
/* a gallery takes several pictures at once (pn: the one square of a strip or a gallery the picture goes in) */
function pickImage(id, pn) {
  const it = at(id), multi = !!it && it.F.t === 'gal' && pn == null;
  const inp = h('input', { type: 'file', accept: 'image/*', hidden: true, multiple: multi || null });
  inp.addEventListener('change', () => { const fs = [...(inp.files || [])]; inp.remove(); if (!fs.length) return; if (multi) putImages(fs, id); else putImage(fs[0], id, pn); });
  document.body.append(inp);
  inp.click();
}
const PICTURED = ['pic', 'ad', 'strip', 'gal', 'ba', 'drw', 'mast'];
async function putImage(f, id, pn) {
  let src;
  try { src = await readImage(f); } catch { toast(T('לא הצלחתי לפתוח את התמונה')); return; }
  const it = at(id);
  if (!it || !live()) return;
  edit(() => {
    const F = it.F, list = F.t === 'strip' ? F.pn : F.t === 'gal' || F.t === 'ba' ? F.ims : null;
    if (list) { const i = pn != null ? pn : Math.max(0, list.findIndex(p => !p.src)); if (list[i]) list[i].src = src; }
    else if (F.t === 'mast') N.logo = src;
    else F.src = src;
  });
}
/* pictures into a gallery: its empty squares first, then new ones, up to four */
async function putImages(files, id) {
  const srcs = [];
  for (const f of files.slice(0, 4)) { try { srcs.push(await readImage(f)); } catch {} }
  if (!srcs.length) { toast(T('לא הצלחתי לפתוח את התמונה')); return; }
  const it = at(id);
  if (!it || !live() || it.F.t !== 'gal') return;
  edit(() => {
    const F = it.F;
    for (const src of srcs) {
      let i = F.ims.findIndex(p => !p.src);
      if (i < 0 && F.ims.length < 4) { F.ims.push({ src: '' }); i = F.ims.length - 1; }
      if (i < 0) break;
      F.ims[i].src = src;
    }
  });
}
/* a picture dropped on the window or pasted: into the chosen picture, ad, strip or gallery, or a new picture frame */
function image(f) {
  if (!live() || !f) return;
  const it = SEL && at(SEL);
  if (it && PICTURED.includes(it.F.t)) { putImage(f, it.F.id); return; }
  const F = addFrame('pic');
  if (F) putImage(f, F.id);
}

/* =========================================================
   the crossword's words and clues (README "עיתון", "תשבץ")
   ========================================================= */
function cxDialog(id) {
  const it = at(id);
  if (!it || it.F.t !== 'cx') return;
  const rows = h('div', { class: 'nw-cxrows' });
  const row = (a = '', c = '') => {
    const r = h('div', { class: 'nw-cxrow' },
      h('input', { class: 'field', type: 'text', value: a, placeholder: T('מילה'), 'aria-label': T('מילה'), maxlength: '13' }),
      h('input', { class: 'field', type: 'text', value: c, placeholder: T('הגדרה@cx'), 'aria-label': T('הגדרה@cx'), maxlength: '200' }),
      h('button', { class: 'icon-btn', type: 'button', title: T('מחיקת השורה'), 'aria-label': T('מחיקת השורה'), onclick: () => r.remove() }, icon('close')));
    rows.append(r);
  };
  for (const w of it.F.ws) row(w.a, w.c);
  for (let i = it.F.ws.length; i < 8; i++) row();
  const body = h('div', { class: 'nw-cxd' },
    h('p', { class: 'muted small', text: T('כותבים מילה והגדרה בכל שורה. התשבץ מסדר לבד את המילים כך שיצטלבו.') }),
    rows, h('button', { class: 'btn small', type: 'button', onclick: () => row() }, icon('add'), T('עוד מילה')));
  modal({ title: T('המילים בתשבץ'), wide: true, body, actions: [{ label: T('בניית התשבץ'), kind: 'primary', icon: 'grid_on', run: () => {
    const list = [...rows.children].map(r => { const [a, c] = r.querySelectorAll('input'); return { a: a.value, c: c.value }; }).filter(o => cxNorm(o.a).length >= 2);
    if (!list.length) { toast(T('צריך לפחות מילה אחת עם שתי אותיות')); return false; }
    let left = [];
    const cur = at(id);
    if (!cur) return;
    edit(() => { left = cxApply(cur.F, list); });
    if (left.length) toast(TN('{n} מילים לא נכנסו לתשבץ', left.length) + ': ' + left.map(w => w.a).join(', '), { ms: 8000 });
  } }, { label: T('ביטול'), value: false }] });
}
function cxApply(F, list) {
  const b = cxBuild(list, 13);
  F.ws = b.ws;
  F.cw = b.cw; F.ch = b.ch;
  return b.left;
}

/* =========================================================
   the masthead's own buttons: today's date, the Hebrew date, a price, a logo, and a line about the next issue
   ========================================================= */
const HEB_1 = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'], HEB_10 = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'], HEB_100 = ['', 'ק', 'ר', 'ש', 'ת', 'תק', 'תר', 'תש', 'תת', 'תתק'];
/* a number in Hebrew letters, as dates are written: 21 כ״א, 15 ט״ו, 5787 תשפ״ז */
function gematria(n) {
  n %= 1000;
  const r = n % 100;
  const s = HEB_100[Math.floor(n / 100)] + (r === 15 ? 'טו' : r === 16 ? 'טז' : HEB_10[Math.floor(r / 10)] + HEB_1[r % 10]);
  return s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s + '׳';
}
/* the date in the Hebrew calendar: in Hebrew letters in a Hebrew newspaper, in the language's own words otherwise */
function hebDate(d) {
  try {
    const lang = I18N_LANG();
    if (lang !== 'he') return new Intl.DateTimeFormat(lang + '-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    const parts = new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(d);
    const get = t => (parts.find(p => p.type === t) || {}).value || '';
    return `${gematria(+get('day'))} ב${get('month')} ${gematria(+get('year'))}`;
  } catch { return ''; }
}
function mastTools(F) {
  return [
    tb('today', T('התאריך של היום'), () => edit(() => { N.date = newsDate(); }), { text: T('היום') }),
    tb(null, N.hdate ? T('הסרת התאריך העברי') : T('הוספת התאריך העברי של היום'), () => edit(() => { if (N.hdate) delete N.hdate; else N.hdate = hebDate(new Date()); }), { text: T('תאריך עברי'), on: !!N.hdate }),
    tb('sell', N.price ? T('הסרת המחיר') : T('מחיר לגיליון, ליד המספר שלו'), () => edit(() => { if (N.price) delete N.price; else N.price = T('מחיר: חינם'); }), { on: !!N.price }),
    tb('add_photo_alternate', N.logo ? T('החלפת הלוגו') : T('לוגו ליד שם העיתון'), () => pickImage(F.id)),
    ...(N.logo ? [tb('broken_image', T('הסרת הלוגו'), () => edit(() => { delete N.logo; }))] : []),
    tb('update', N.next ? T('הסרת השורה על הגיליון הבא') : T('שורה על הגיליון הבא, בתחתית העמוד האחרון'), () => edit(() => { if (N.next) delete N.next; else N.next = T('הגיליון הבא יוצא בעוד שבוע'); }), { on: !!N.next }),
  ];
}

/* =========================================================
   the real weather: the city found by Open-Meteo, then its forecast for as many days as the frame shows
   ========================================================= */
const WMO = c => c === 0 ? 'sun' : c <= 2 ? 'part' : c <= 48 ? 'cloud' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 95 ? 'storm' : 'rain';
async function realWeather(id) {
  const it = at(id);
  if (!it || it.F.t !== 'wx') return;
  let city = (it.F.city || '').trim();
  if (!city || city === T('העיר שלנו')) city = ((await promptBox(T('התחזית האמיתית'), T('באיזו עיר?'), '', T('הבאת התחזית'))) || '').trim();
  if (!city) return;
  const t = toast(T('מביא את התחזית…'), { icon: 'hourglass_top', ms: 30000 });
  try {
    const g = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&format=json&language=' + encodeURIComponent(I18N_LANG()) + '&name=' + encodeURIComponent(city))).json();
    const p = g && Array.isArray(g.results) && g.results[0];
    if (!p) { t.remove(); toast(T('לא מצאתי עיר בשם "{0}"', city)); return; }
    const cur = at(id);
    if (!cur) { t.remove(); return; }
    const f = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${+p.latitude}&longitude=${+p.longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max&timezone=auto&forecast_days=${clamp(cur.F.days.length, 1, 7)}`)).json();
    const d = f && f.daily;
    if (!d || !Array.isArray(d.time)) throw new Error('weather');
    const wd = new Intl.DateTimeFormat(I18N_LANG(), { weekday: 'short' }), now = at(id);
    t.remove();
    if (!now || !live()) return;
    edit(() => {
      now.F.city = str(p.name, 60);
      now.F.days = d.time.slice(0, 7).map((day, i) => ({ d: str(wd.format(new Date(day + 'T12:00:00')), 20), i: d.wind_speed_10m_max[i] >= 40 && d.weather_code[i] <= 3 ? 'wind' : WMO(d.weather_code[i]),
        hi: String(Math.round(d.temperature_2m_max[i])), lo: String(Math.round(d.temperature_2m_min[i])) }));
    });
    toast(T('התחזית של {0} נכנסה', p.name), { icon: 'cloud_download' });
  } catch { t.remove(); toast(T('לא הצלחתי להביא את התחזית. אולי אין אינטרנט?'), { ms: 6000 }); }
}

/* =========================================================
   the pages: their paper, border, numbers and columns ("הדף"), ready pages, moving them, and the strip of them beside
   ========================================================= */
/* a newspaper onto 4 to 8 columns: each frame moves to the columns that cover the same part of the page */
function colsTo(n, nc) {
  nc = clamp(Math.round(+nc || n.cols), 4, 8);
  if (nc === n.cols) return;
  const k = nc / n.cols;
  for (const P of n.pages) for (const F of P.fr) {
    if (F.t === 'mast' || F.w >= n.cols) { F.x = 0; F.w = nc; continue; }
    const x2 = Math.round(F.x * k), w2 = Math.max(1, Math.round((F.x + F.w) * k) - x2);
    F.x = clamp(x2, 0, nc - 1); F.w = clamp(w2, 1, nc - F.x);
  }
  n.cols = nc;
}
function setCols(nc) {
  if (!N) return;
  nc = clamp(Math.round(nc), 4, 8);
  if (nc !== N.cols) edit(() => colsTo(N, nc));
}
function pageDialog() {
  if (!N) return;
  const body = h('div', { class: 'nw-pgd' });
  const set = (k, v) => { edit(() => { if (v) N[k] = v; else delete N[k]; }); draw(); };
  const draw = () => body.replaceChildren(
    prow(T('נייר'), pseg(PAPERS.map(k => [k, null, T(PAPER_N[k])]), N.paper || '', v => set('paper', v))),
    prow(T('מסגרת לדף'), pseg([['', null, T('בלי@border')], ['thin', null, T('דקה@border')], ['double', null, T('כפולה@border')], ['dots', null, T('מנוקדת')]], N.pb || '', v => set('pb', v))),
    prow(T('מספרי עמודים'), pseg([['', null, '3'], ['dash', null, '— 3 —'], ['word', null, T('עמוד {0}', 3)], ['end', null, T('בצד')], ['none', null, T('בלי@border')]], N.pnum || '', v => set('pnum', v))),
    prow(T('עמודות ברשת'), pstep(String(N.cols), () => { setCols(N.cols - 1); draw(); }, () => { setCols(N.cols + 1); draw(); }, { min: N.cols <= 4, max: N.cols >= 8, less: T('פחות עמודות ברשת'), more: T('יותר עמודות ברשת') })));
  draw();
  modal({ title: T('הדף@pg'), body, actions: [{ label: T('סגירה'), value: false }] });
}
/* ready pages: each frame is [kind, column, columns, top, height (mm on an A4 page of 6 columns), its words] */
const READY = [
  { k: 'news', n: N_('עמוד חדשות'), d: N_('כתבה ראשית עם תמונה, ועוד כתבות'), fr: [['pic', 0, 4, 0, 70], ['art', 0, 4, 72, 110], ['art', 4, 2, 0, 100], ['quote', 4, 2, 102, 44], ['box', 4, 2, 148, 34], ['art', 0, 3, 184, 89], ['art', 3, 3, 184, 89]] },
  { k: 'games', n: N_('עמוד משחקים'), d: N_('סודוקו, תפזורת, תשבץ, חידה ובדיחה'), fr: [['su', 0, 3, 0, 92], ['wsr', 3, 3, 0, 92], ['cx', 0, 4, 94, 179], ['rdl', 4, 2, 94, 88], ['jk', 4, 2, 184, 89]] },
  { k: 'sport', n: N_('עמוד ספורט'), d: N_('כתבה, טבלת ליגה, תוצאות וסקר'), fr: [['art', 0, 4, 0, 120], ['pic', 4, 2, 0, 58], ['lg', 4, 2, 60, 60], ['scr', 0, 3, 122, 56], ['pl', 3, 3, 122, 56], ['art', 0, 4, 180, 79], ['big', 4, 2, 180, 79], ['brk', 0, 6, 261, 12]] },
  { k: 'back', n: N_('העמוד האחורי'), d: N_('מזלות, בדיחה, חידה, מודעות, קופון וברכות'), fr: [['zod', 0, 4, 0, 100], ['jk', 4, 2, 0, 48], ['rdl', 4, 2, 50, 50], ['cl', 0, 6, 102, 64], ['cg', 0, 3, 168, 70], ['cpn', 3, 3, 168, 40], ['ev', 3, 3, 210, 63], ['big', 0, 3, 240, 33]] },
];
const readyRest = t => t === 'art' ? { head: T('כותרת של כתבה'), by: T('מאת: שם הכותב'), body: sample(3) } : t === 'pic' ? { cap: T('כאן כותבים מה רואים בתמונה') } : t === 'quote' ? QUOTE() : t === 'box' ? BOX() : t === 'cx' ? CXT() : t === 'wx' ? { city: T('העיר שלנו'), days: defDays() } : {};
function readyPage(R, n) {
  const g = grid(n), ky = g.H / 273, kx = n.cols / 6, ids = new Set(), P = { id: uid(), fr: [] };
  for (const [t, x, w, y, hh, rest] of R.fr) {
    const x2 = Math.round(x * kx), w2 = Math.max(1, Math.round((x + w) * kx) - x2);
    const F = normFrame({ ...secMake(t), ...readyRest(t), ...(rest || {}), t, x: x2, w: w2, y: snapH(y * ky), h: Math.max(t === 'rule' ? 2 : MIN_H, snapH(hh * ky)) }, n, ids);
    if (F) P.fr.push(F);
  }
  return P;
}
function addReadyPage(k) {
  const R = READY.find(r => r.k === k);
  if (!R || !N) return;
  if (N.pages.length >= MAX_PAGES) { toast(T('אין מקום לעוד עמודים בעיתון הזה')); return; }
  edit(() => { N.pages.splice(PG + 1, 0, readyPage(R, N)); PG++; SEL = null; });
  goPage(PG);
}
function readyDialog() {
  if (!N) return;
  let m = null;
  const base = norm({ look: N.look, size: N.size, cols: N.cols, dir: N.dir, name: N.name, date: N.date, paper: N.paper, pb: N.pb, pages: [{}, {}] });
  const cards = READY.map(R => h('button', { class: 'nw-tpl', type: 'button', 'data-ready': R.k, onclick: () => { m.close(true); addReadyPage(R.k); } },
    minis({ ...base, pages: [base.pages[0], readyPage(R, base)] }, 0.2, 1), h('b', { text: T(R.n) }), h('span', { class: 'muted small', text: T(R.d) })));
  m = modal({ title: T('עמוד מוכן'), wide: true, body: h('div', { class: 'nw-gal' }, cards) });
}
function movePage(from, to) {
  if (!N || from === to || from < 0 || to < 0 || from >= N.pages.length || to >= N.pages.length) return;
  edit(() => { const [P] = N.pages.splice(from, 1); N.pages.splice(to, 0, P); PG = to; SEL = null; });
  goPage(to);
}
function goPage(i) {
  if (!N) return;
  PG = clamp(i, 0, N.pages.length - 1);
  const pw = V.pages && V.pages.children[PG];
  if (pw) pw.scrollIntoView({ block: 'start', behavior: 'smooth' });
  stat();
}
/* the strip: every page small, in order. A click goes to it, dragging it moves it */
const STRIP_W = 96;
function stripUI() {
  if (!V.strip || !N) return;
  const on = nprefs().strip !== false;
  V.strip.hidden = !on;
  for (const b of document.querySelectorAll('[data-cmd="nwStrip"]')) b.classList.toggle('on', on);
  if (!on) return;
  const z = SIZES[N.size] || SIZES.a4, k = STRIP_W / (z.w * MM);
  V.strip.replaceChildren(...N.pages.map((P, i) => {
    const pw = h('div', { class: 'nw-pw', style: { width: STRIP_W + 'px', height: (z.h * MM * k).toFixed(1) + 'px' } });
    pw.style.setProperty('--k', k);
    pw.innerHTML = pageHtml(N, i, false);
    return h('button', { class: 'nw-th' + (i === PG ? ' on' : ''), type: 'button', draggable: 'true', 'data-pg': i, title: T('עמוד {0}', i + 1) }, pw, h('span', { text: P.sec ? `${i + 1} · ${P.sec}` : String(i + 1) }));
  }));
  whenIn(V.strip, () => flowAll(V.strip, N));
}
const stripSoon = debounce(() => stripUI(), 600);
function stripMark() { if (V.strip) V.strip.querySelectorAll('.nw-th').forEach((b, i) => b.classList.toggle('on', i === PG)); }

/* =========================================================
   several frames at once (Shift+click, Ctrl+A): moved, aligned, swapped, copied and deleted together, all on one page
   ========================================================= */
let MULTI = new Set(), CLIP = null;
const chosen = () => (SEL ? [SEL, ...MULTI] : []).map(at).filter(Boolean);
function toggleMulti(id) {
  if (!SEL) { select(id); return; }
  if (id === SEL) { const next = [...MULTI][0]; MULTI.delete(next); SEL = next || null; }
  else if (MULTI.has(id)) MULTI.delete(id);
  else if (at(id) && at(SEL) && at(id).pi === at(SEL).pi) MULTI.add(id);
  else { toast(T('אפשר לבחור יחד רק מסגרות באותו עמוד')); return; }
  selUI();
}
function selectAll() {
  const P = N && N.pages[PG];
  if (!P || !P.fr.length) return;
  SEL = P.fr[P.fr.length - 1].id;
  MULTI = new Set(P.fr.slice(0, -1).map(F => F.id));
  selUI();
}
function alignSel(how) {
  const its = chosen().filter(i => !i.F.lk);
  if (its.length < 2) return;
  edit(() => {
    const Fs = its.map(i => i.F), H = grid(N).H, lead = Fs[0];
    const top = Math.min(...Fs.map(F => F.y)), bot = Math.max(...Fs.map(F => F.y + F.h)), st = Math.min(...Fs.map(F => F.x)), en = Math.max(...Fs.map(F => F.x + F.w));
    for (const F of Fs) {
      if (how === 'top') F.y = top;
      else if (how === 'bottom') F.y = Math.max(0, bot - F.h);
      else if (how === 'start') F.x = st;
      else if (how === 'end') F.x = Math.max(0, en - F.w);
      else if (how === 'height') F.h = Math.min(lead.h, H - F.y);
    }
  });
}
function swapSel() {
  const its = chosen();
  if (its.length !== 2 || its.some(i => i.F.lk)) return;
  const [a, b] = its.map(i => i.F);
  edit(() => { for (const k of ['x', 'y', 'w', 'h']) [a[k], b[k]] = [b[k], a[k]]; });
}
/* frames taken away in one step; an article takes its continuations with it, and a locked frame stays */
function delFrames(ids) {
  const its = ids.map(at).filter(Boolean);
  if (!its.length) return;
  if (its.every(i => i.F.lk)) { toast(T('המסגרת נעולה. המנעול שבסרגל משחרר אותה')); return; }
  edit(() => {
    for (const { F } of its) {
      if (F.lk) continue;
      const m = index(N), it = m.get(F.id);
      if (!it) continue;
      if (F.t === 'art') for (const C of chainOf(N, F, m).slice(1)) { const c = m.get(C.id); c.P.fr = c.P.fr.filter(x => x !== C); }
      if (F.t === 'cont') for (const { F: G } of m.values()) if (G.nx === F.id) { if (F.nx) G.nx = F.nx; else delete G.nx; }
      it.P.fr = it.P.fr.filter(x => x !== F);
    }
    SEL = null; MULTI.clear();
  });
}
function copySel(cut = false) {
  const its = chosen().filter(i => i.F.t !== 'cont' && i.F.t !== 'mast');
  if (!its.length) return;
  CLIP = its.map(i => { const C = clone(i.F); delete C.id; delete C.nx; delete C.lk; return C; });
  if (cut) delFrames(its.map(i => i.F.id));
  toast(cut ? TN('{n} מסגרות נגזרו', CLIP.length) : TN('{n} מסגרות הועתקו', CLIP.length), { icon: cut ? 'content_cut' : 'content_copy' });
}
/* the copied frames onto the page being worked on: where they were, or the first free place */
function pasteClip() {
  if (!CLIP || !N) return;
  const made = [];
  edit(() => {
    const P = N.pages[PG], g = grid(N), ids = allIds();
    for (const C of CLIP) {
      const F = normFrame(clone(C), N, ids);
      if (!F) continue;
      if (P.fr.some(G => G.x < F.x + F.w && F.x < G.x + G.w && G.y < F.y + F.h && F.y < G.y + G.h)) { const s = freeSpot(P, F.w, F.h); if (s) Object.assign(F, s); else F.y = clamp(F.y + 6, 0, g.H - F.h); }
      P.fr.push(F);
      made.push(F.id);
    }
  });
  if (!made.length) return;
  SEL = made[0]; MULTI = new Set(made.slice(1));
  selUI();
}
/* while a frame is dragged, its top or bottom snaps to a frame beside it, and a line shows where */
function snapY(F, P, skip, edge) {
  let best = null;
  for (const G of P.fr) {
    if (G === F || skip.has(G)) continue;
    const cand = edge === 'bottom' ? [[G.y + G.h, G.y + G.h], [G.y - SNAP, G.y]] : [[G.y, G.y], [G.y + G.h + SNAP, G.y + G.h]];
    for (const [v, line] of cand) { const d = Math.abs(v - (edge === 'bottom' ? F.y + F.h : F.y)); if (d <= 2.5 && (!best || d < best.d)) best = { d, v, line }; }
  }
  return best;
}
function guideUI(pi, ys) {
  for (const x of V.pages.querySelectorAll('.nw-guide')) x.remove();
  const pg = V.pages.children[pi] && V.pages.children[pi].firstElementChild, mt = (SIZES[N.size] || SIZES.a4).mt;
  if (pg) for (const y of ys) pg.append(h('div', { class: 'nw-guide', style: { top: (mt + y).toFixed(2) + 'mm' } }));
}

/* =========================================================
   find and replace, everywhere words are written: the masthead, the pages' sections, every frame and its rows
   ========================================================= */
const FIND_KEYS = ['kick', 'head', 'sub', 'by', 'body', 'cap', 'credit', 'text', 'who', 'city', 'price', 'q', 'a', 'meta', 'ing', 'steps', 'sig', 'num', 'what', 'code', 'tag', 'name', 'age', 'url'];
const FIND_ROWS = [['days', ['d']], ['ws', ['c']], ['pn', ['text']], ['opts', ['t']], ['ims', ['t']], ['rows', null]];
function textSpots(n) {
  const out = [];
  for (const k of ['name', 'tag', 'issue', 'date', 'hdate', 'price', 'next']) if (n[k]) out.push({ o: n, k });
  for (const P of n.pages) {
    if (P.sec) out.push({ o: P, k: 'sec', P });
    for (const F of P.fr) {
      for (const k of FIND_KEYS) if (typeof F[k] === 'string' && F[k]) out.push({ o: F, k, F, html: (k === 'body' && F.t !== 'ad') || k === 'ing' || k === 'steps' });
      for (const [arr, keys] of FIND_ROWS) if (Array.isArray(F[arr])) for (const r of F[arr]) for (const k of keys || Object.keys(r)) if (typeof r[k] === 'string' && r[k] && k !== 'src') out.push({ o: r, k, F });
    }
  }
  return out;
}
const countIn = (s, q) => { let n = 0; for (let i = s.indexOf(q); i >= 0; i = s.indexOf(q, i + q.length)) n++; return n; };
/* in HTML only its words are searched (never its tags); with rep they are replaced */
function htmlFind(html, q, rep) {
  const d = h('div');
  d.innerHTML = html;
  let n = 0;
  const tw = document.createTreeWalker(d, NodeFilter.SHOW_TEXT);
  for (let t = tw.nextNode(); t; t = tw.nextNode()) { const c = countIn(t.data, q); if (c) { n += c; if (rep != null) t.data = t.data.split(q).join(rep); } }
  return { n, html: rep != null ? cleanHtml(d.innerHTML) : html };
}
function findAll(q) {
  const out = [];
  if (!q) return out;
  for (const s of textSpots(N)) { const v = s.o[s.k], n = s.html ? htmlFind(v, q).n : countIn(v, q); if (n) out.push({ ...s, n, text: s.html ? htmlText(v) : v }); }
  return out;
}
function replaceAll(q, r) {
  let total = 0;
  if (!q || !findAll(q).length) return 0;
  edit(() => {
    for (const s of textSpots(N)) {
      const v = s.o[s.k];
      if (s.html) { const x = htmlFind(v, q, r); if (x.n) { s.o[s.k] = x.html; total += x.n; } }
      else { const c = countIn(v, q); if (c) { s.o[s.k] = v.split(q).join(r); total += c; } }
    }
  });
  return total;
}
function findDialog(withReplace = false) {
  if (!N) return;
  flushText(); endTyping();
  const q = h('input', { class: 'field', type: 'search', placeholder: T('מה מחפשים'), 'aria-label': T('מה מחפשים'), autofocus: true });
  const r = h('input', { class: 'field', type: 'text', placeholder: T('במה מחליפים'), 'aria-label': T('במה מחליפים') });
  const res = h('div', { class: 'nw-found' });
  let m = null;
  const show = () => {
    res.textContent = '';
    const v = q.value;
    if (!v) return;
    const list = findAll(v), total = list.reduce((s, o) => s + o.n, 0);
    res.append(h('p', { class: 'muted small', text: total ? TN('{n} מקומות', total) : T('לא נמצא') }));
    for (const o of list.slice(0, 40)) {
      const i = o.text.indexOf(v), snip = (i > 24 ? '…' : '') + o.text.slice(Math.max(0, i - 24), i + v.length + 30);
      res.append(h('button', { type: 'button', class: 'nw-fitem', onclick: () => { m.close(true); if (o.F) goFrame(o.F.id); else if (o.P) goPage(N.pages.indexOf(o.P)); else goPage(0); } },
        icon(o.F ? KINDS[o.F.t].ic : 'title'), h('span', { text: snip })));
    }
  };
  q.addEventListener('input', debounce(show, 180));
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); show(); } });
  m = modal({ title: withReplace ? T('חיפוש והחלפה') : T('חיפוש בעיתון'), wide: true, body: h('div', { class: 'nw-find' }, q, withReplace ? r : null, res), actions: [
    ...(withReplace ? [{ label: T('החלפת הכול'), kind: 'primary', icon: 'find_replace', run: () => { if (!q.value) return false; const n = replaceAll(q.value, r.value); toast(n ? TN('{n} מקומות הוחלפו', n) : T('לא נמצא')); return n ? undefined : false; } }] : []),
    { label: T('סגירה'), value: false }] });
}

/* =========================================================
   checking the newspaper before printing: articles too long, empty frames and pages, sample text, frames on top of others, notes
   ========================================================= */
function checkList() {
  const out = [], m = index(N), sample0 = T(P1).slice(0, 24);
  const title = F => F.head || T('בלי כותרת');
  for (const id of new Set(V.pages ? [...V.pages.querySelectorAll('.np-over')].map(e => e.dataset.over) : [])) { const it = m.get(id); if (it) out.push({ id, ic: 'insert_page_break', text: T('הכתבה "{0}" ארוכה מהמסגרות שלה', title(it.F)), fix: [T('המשך@news'), () => contArticle(id)] }); }
  N.pages.forEach((P, pi) => {
    if (!P.fr.length) out.push({ pg: pi, ic: 'note_add', text: T('עמוד {0} ריק', pi + 1) });
    for (const F of P.fr) {
      if (F.t === 'art' && !htmlText(F.body).trim()) out.push({ id: F.id, ic: 'article', text: T('הכתבה "{0}" עוד בלי טקסט', title(F)) });
      else if (F.t === 'art' && htmlText(F.body).includes(sample0)) out.push({ id: F.id, ic: 'article', text: T('בכתבה "{0}" עדיין יש טקסט לדוגמה', title(F)) });
      if ((F.t === 'pic' || F.t === 'drw') && !F.src) out.push({ id: F.id, ic: 'image', text: T('בעמוד {0} יש מסגרת של תמונה בלי תמונה', pi + 1) });
      if ((F.t === 'gal' || F.t === 'ba') && F.ims.some(p => !p.src)) out.push({ id: F.id, ic: 'photo_library', text: T('בעמוד {0} יש משבצת של תמונה בלי תמונה', pi + 1) });
      if (F.t === 'note') out.push({ id: F.id, ic: 'comment', text: T('הערה: {0}', F.text) });
    }
    const fr = P.fr.filter(F => F.t !== 'note' && F.t !== 'stk');
    for (let i = 0; i < fr.length; i++) for (let j = i + 1; j < fr.length; j++) {
      const a = fr[i], b = fr[j];
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01) out.push({ id: b.id, ic: 'layers', text: T('בעמוד {0} יש שתי מסגרות אחת על השנייה', pi + 1) });
    }
  });
  return out;
}
function checkDialog() {
  if (!N) return;
  flushText(); endTyping();
  const items = checkList();
  let m = null;
  const body = items.length ? h('div', { class: 'nw-found' }, items.map(o => h('div', { class: 'nw-chk' },
    h('button', { type: 'button', class: 'nw-fitem', onclick: () => { m.close(true); if (o.id) goFrame(o.id); else goPage(o.pg); } }, icon(o.ic), h('span', { text: o.text })),
    o.fix ? h('button', { type: 'button', class: 'btn small', onclick: () => { m.close(true); o.fix[1](); } }, o.fix[0]) : null)))
    : h('p', { class: 'nw-allgood', text: T('הכול נראה מצוין. אפשר להדפיס!') });
  m = modal({ title: T('בדיקת העיתון'), wide: true, body, actions: [{ label: T('סגירה'), value: false }] });
}

/* =========================================================
   the newspaper's numbers, and the keys it knows
   ========================================================= */
function statsDialog() {
  if (!N) return;
  flushText();
  const fr = N.pages.flatMap(P => P.fr), arts = fr.filter(F => F.t === 'art'), words = countWords(textOf(N));
  const pics = fr.reduce((s, F) => s + (F.src ? 1 : 0) + (F.ims ? F.ims.filter(p => p.src).length : 0) + (F.pn ? F.pn.filter(p => p.src).length : 0), N.logo ? 1 : 0);
  const longest = arts.map(F => ({ F, w: countWords(htmlText(F.body)) })).sort((a, b) => b.w - a.w)[0];
  const rows = [[T('עמודים'), N.pages.length], [T('מסגרות'), fr.filter(F => F.t !== 'note').length], [T('כתבות'), arts.length], [T('מילים'), words],
    [T('זמן קריאה של כל העיתון'), TN('{n} דקות קריאה', Math.max(1, Math.round(words / READ_WPM)))], [T('תמונות'), pics],
    [T('מדורים'), fr.filter(F => (SEC[F.t] && F.t !== 'note') || ['wx', 'cx', 'strip', 'ad', 'quote', 'box'].includes(F.t)).length],
    [T('הכתבה הארוכה ביותר'), longest && longest.w ? `${longest.F.head || T('בלי כותרת')} (${wordsLabel(longest.w)})` : '—']];
  modal({ title: T('נתוני העיתון'), body: h('table', { class: 'nw-stats' }, rows.map(([k, v]) => h('tr', {}, h('th', { text: k }), h('td', { text: String(v) })))), actions: [{ label: T('סגירה'), value: false }] });
}
const KEYS_LIST = [['Ctrl+Z · Ctrl+Y', N_('ביטול וחזרה')], ['Ctrl+B · Ctrl+I · Ctrl+U', N_('מודגש, נטוי וקו תחתון בטקסט')], ['Delete', N_('מחיקת המסגרות שבחרת')],
  ['Ctrl+D', N_('שכפול המסגרת')], ['Ctrl+C · Ctrl+X · Ctrl+V', N_('העתקה, גזירה והדבקה של מסגרות')], ['Ctrl+A', N_('בחירת כל המסגרות בעמוד')],
  [N_('Shift + לחיצה'), N_('עוד מסגרת לבחירה')], ['← ↑ → ↓', N_('הזזת המסגרת. עם Shift, בצעדים גדולים')], ['Ctrl+F · Ctrl+H', N_('חיפוש, וחיפוש והחלפה')],
  [N_('לחיצה כפולה'), N_('תמונה חדשה, או המילים של תשבץ')], [N_('Ctrl + גלגלת'), N_('הגדלה והקטנה')], ['Esc', N_('יציאה מהטקסט, ואחר כך מהבחירה')], ['Ctrl+/ · ?', N_('החלון הזה')]];
function keysDialog() {
  modal({ title: T('קיצורי מקלדת'), body: h('table', { class: 'nw-stats nw-keys' }, KEYS_LIST.map(([k, v]) => h('tr', {}, h('th', {}, h('kbd', { text: /[֐-׿]/.test(k) ? T(k) : k })), h('td', { text: T(v) })))), actions: [{ label: T('סגירה'), value: false }] });
}

/* =========================================================
   the format painter: a frame's look (its border and background, its text, its picture) goes onto the next frame clicked
   ========================================================= */
let PAINT = null;
const TEXT_LOOK = ['al', 'fs', 'lh', 'dc', 'hc', 'ha', 'ks', 'cr'];
function paintFrom(id) {
  const it = at(id);
  if (!it) return;
  const F = it.F, A = artOfFrame(F);
  PAINT = { from: id, st: F.st ? clone(F.st) : null, tx: A ? Object.fromEntries(TEXT_LOOK.map(k => [k, A[k]])) : null, pic: F.t === 'pic' || F.t === 'gal' ? { flt: F.flt, pos: F.pos, ov: F.ov } : null };
  if (V.pages) V.pages.classList.add('nw-painting');
  toast(T('עכשיו לוחצים על המסגרת שתקבל את העיצוב'), { icon: 'format_paint' });
  toolsUI();
}
function paintOff() { PAINT = null; if (V.pages) V.pages.classList.remove('nw-painting'); }
function applyPaint(id) {
  const it = at(id), p = PAINT;
  paintOff();
  if (!it || !p || id === p.from) { toolsUI(); return; }
  if (it.F.lk) { toast(T('המסגרת נעולה. המנעול שבסרגל משחרר אותה')); return; }
  edit(() => {
    const F = it.F, A = artOfFrame(F);
    if (F.t !== 'rule') { if (p.st) F.st = clone(p.st); else delete F.st; }
    if (A && p.tx) for (const k of TEXT_LOOK) { if (p.tx[k] != null) A[k] = p.tx[k]; else delete A[k]; }
    if ((F.t === 'pic' || F.t === 'gal') && p.pic) for (const k of F.t === 'gal' ? ['flt'] : ['flt', 'pos', 'ov']) { if (p.pic[k] != null) F[k] = p.pic[k]; else delete F[k]; }
  });
  select(id);
}

/* =========================================================
   views: the pages as they print (no handles, nothing to write in), two pages side by side, the grid of columns
   ========================================================= */
let CLEAN = false;
const spread = () => !!nprefs().spread;
function setClean(on) {
  CLEAN = !!on;
  if (CLEAN) { blurField(); SEL = null; MULTI.clear(); POP = false; paintOff(); }
  render();
  viewUI();
}
function viewUI() {
  const p = nprefs();
  for (const [cmd, on] of [['nwClean', CLEAN], ['nwSpread', !!p.spread], ['nwGrid', !!p.grid]]) for (const b of document.querySelectorAll(`[data-cmd="${cmd}"]`)) b.classList.toggle('on', on);
  if (V.pages) { V.pages.classList.toggle('nw-clean', CLEAN); V.pages.classList.toggle('nw-showgrid', !!p.grid); }
}
function toggleView(k) { const p = nprefs(); p[k] = !p[k]; savePrefs(); if (k === 'spread') { ZOOM = 0; layoutZoom(); placeTools(); } viewUI(); }

/* =========================================================
   printing: in black and white, as a folded booklet (two pages on each side of a sheet, in the order that folds right),
   a page of answers, and the page as a picture to paste anywhere
   ========================================================= */
let BOOKLET = false;
/* sheets of A4 turned on their side: printed on both sides (flipped on the short edge) and folded, the pages come in order.
   A Hebrew booklet opens from the other side, so its pages sit the other way on each sheet */
function bookletHtml(n) {
  const z = SIZES[n.size] || SIZES.a4, k = Math.min(148.5 / z.w, 210 / z.h), cnt = Math.ceil(n.pages.length / 4) * 4, rtl = n.dir === 'rtl';
  const slot = i => `<div class="np-slot">${i < n.pages.length ? `<div class="np-slotin" style="width:${z.w}mm;height:${z.h}mm;transform:scale(${k.toFixed(4)})">${pageHtml(n, i, false)}</div>` : ''}</div>`;
  let out = '';
  for (let s = 0; s < cnt / 4; s++) {
    const a = cnt - 1 - 2 * s, b = 2 * s, c = 2 * s + 1, d = cnt - 2 - 2 * s;   // pages counted from 0: the outside of the sheet, then its inside
    const front = rtl ? [b, a] : [a, b], back = rtl ? [d, c] : [c, d];
    out += `<div class="np-sheet">${slot(front[0])}${slot(front[1])}</div><div class="np-sheet">${slot(back[0])}${slot(back[1])}</div>`;
  }
  return out;
}
/* a page (or more) at the end with every puzzle solved: crosswords, sudokus and word searches with their answers, and the riddles' answers */
function solutionsPage() {
  if (!N) return;
  const src = [];
  for (const P of N.pages) if (!P.solp) for (const F of P.fr) if (['cx', 'su', 'wsr', 'rdl'].includes(F.t)) src.push(F);
  if (!src.length) { toast(T('אין בעיתון תשבץ, סודוקו, תפזורת או חידה')); return; }
  let first = -1;
  edit(() => {
    N.pages = N.pages.filter(P => !P.solp);
    const g = grid(N), ids = allIds();
    const page = () => { const P = { id: uid(), fr: [], sec: T('פתרונות'), solp: true }; N.pages.push(P); return P; };
    let P = page();
    for (const F of src) {
      const C = F.t === 'rdl' ? normFrame({ t: 'box', w: F.w, h: Math.max(30, Math.min(F.h, 50)), head: F.head || T('חידה'), body: '<p>' + esc(F.q) + '</p><p><b>' + esc(T('תשובה:')) + '</b> ' + esc(F.a) + '</p>' }, N, ids)
        : normFrame({ ...clone(F), id: undefined, nx: undefined, lk: undefined, sol: true }, N, ids);
      if (!C) continue;
      C.h = Math.min(C.h, g.H);
      let s = freeSpot(P, C.w, C.h);
      if (!s) { if (N.pages.length >= MAX_PAGES) break; P = page(); s = { x: 0, y: 0 }; }
      Object.assign(C, s);
      P.fr.push(C);
    }
    first = N.pages.findIndex(Q => Q.solp);
  });
  if (first >= 0) { goPage(first); toast(T('דף הפתרונות בסוף העיתון. כשמשנים משחק, לוחצים שוב והוא מתעדכן.'), { ms: 6000 }); }
}
async function copyPagePng() {
  if (!N) return;
  flush();
  const n = clone(N), host = await offscreen(n);
  try {
    const cv = await pageCanvas(host, n, PG, 2), b = await new Promise(r => cv.toBlob(r, 'image/png'));
    freeCv(cv);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]);
    toast(T('העמוד הועתק כתמונה. אפשר להדביק אותו בכל מקום.'), { icon: 'content_copy' });
  } catch { toast(T('לא הצלחתי להעתיק את התמונה')); } finally { host.remove(); }
}

/* =========================================================
   an article from a file (text, Markdown, Word or a web page): its first short line is the title, and words that don't fit
   go on in frames on the next pages
   ========================================================= */
function importArticle() {
  const inp = h('input', { type: 'file', accept: '.txt,.md,.docx,.html,.htm', hidden: true });
  inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.remove(); if (f) articleFromFile(f); });
  document.body.append(inp);
  inp.click();
}
async function articleFromFile(f) {
  let html = '';
  try {
    if (/\.docx$/i.test(f.name)) { await loadScript(LIB.mammoth); html = (await window.mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() })).value; }
    else if (/\.html?$/i.test(f.name)) html = await f.text();
    else html = textToHtml((await f.text()).replace(/^#+\s*/gm, ''));
  } catch { toast(T('לא הצלחתי לקרוא את הקובץ')); return; }
  const d = h('div');
  d.innerHTML = cleanHtml(html);
  const first = d.firstElementChild;
  let head = '';
  if (first && first.textContent.trim().length <= 120) { head = first.textContent.trim(); first.remove(); }
  if (!head && !d.textContent.trim()) { toast(T('הקובץ ריק')); return; }
  const F = addFrame('art', { head: head || f.name.replace(/\.[^.]+$/, ''), body: d.innerHTML, w: Math.min(4, N.cols), h: 150 });
  if (!F) return;
  let added = 0;
  for (let i = 0; i < 12 && LEFT.get(F.id); i++) { if (!contArticle(F.id, { quiet: true })) break; added++; render(); }
  if (added) { changed(); toast(TN('הכתבה ממשיכה ב-{n} מסגרות נוספות', added), { icon: 'insert_page_break' }); }
  goFrame(F.id);
}

/* =========================================================
   arranging a page by itself: each frame in reading order to the highest free place, with a gap between frames; locked
   frames and the masthead stay. Text frames with nothing under them then reach down to the next frame or the page's end
   ========================================================= */
function arrangePage(pi) {
  const P = N && N.pages[pi];
  if (!P) return;
  const g = grid(N), placed = P.fr.filter(F => F.lk || F.t === 'mast'), moving = P.fr.filter(F => !F.lk && F.t !== 'mast' && F.t !== 'note').sort((a, b) => a.y - b.y || a.x - b.x);
  const spot = (w, hh) => {
    for (let y = 0; y + hh <= g.H + 0.01; y += SNAP) for (let x = 0; x + w <= N.cols; x++)
      if (!placed.some(G => G.x < x + w && x < G.x + G.w && G.y < y + hh + SNAP && y < G.y + G.h + SNAP)) return { x, y };
    return null;
  };
  const rest = [];
  for (const F of moving) {
    let s = null, hh = F.h;
    for (const k of [1, 0.8, 0.6, 0.45]) { hh = Math.max(minH(F), snapH(F.h * k)); s = spot(F.w, hh); if (s) break; }
    if (s) { F.x = s.x; F.y = s.y; F.h = hh; placed.push(F); } else rest.push(F);
  }
  // what doesn't fit at all goes to the first free place on the next pages (a new page when there is none), each one from the
  // page the one before it went to, so they stay in reading order
  if (rest.length) {
    P.fr = P.fr.filter(F => !rest.includes(F));
    let from = pi;
    for (const F of rest) { const p = findPlace(F.w, F.h, from); if (!p) { P.fr.push(F); continue; } Object.assign(F, { x: p.x, y: p.y, h: p.h }); N.pages[p.pi].fr.push(F); from = p.pi; }
  }
  for (const F of moving) {
    if (!P.fr.includes(F) || !['art', 'cont', 'box', 'cx', ...SEC_FITS].includes(F.t)) continue;   // one that went to another page keeps its height there
    let lim = g.H;
    for (const G of P.fr) if (G !== F && G.x < F.x + F.w && F.x < G.x + G.w && G.y >= F.y + F.h - 0.01) lim = Math.min(lim, G.y - SNAP);
    if (lim - F.y > F.h) F.h = lim - F.y;
  }
  return rest.length;
}

/* =========================================================
   the keyboard
   ========================================================= */
function onKey(e) {
  if (!live() || MODALS.length) return false;
  const mod = e.ctrlKey || e.metaKey;
  const el = e.target && e.target.closest && e.target.closest('.np-ce');
  if (mod && !e.altKey && e.code === 'KeyZ') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return true; }
  if (mod && !e.altKey && e.code === 'KeyY') { e.preventDefault(); redo(); return true; }
  if (mod && !e.altKey && !e.shiftKey && (e.code === 'KeyF' || e.code === 'KeyH')) { e.preventDefault(); findDialog(e.code === 'KeyH'); return true; }
  if (mod && !e.altKey && e.code === 'Slash') { e.preventDefault(); keysDialog(); return true; }
  if (el && V.pages && V.pages.contains(el)) return fieldKey(e, el);
  if (e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"]')) return false;
  if (CLEAN) return false;
  if (e.key === '?' && !mod) { e.preventDefault(); keysDialog(); return true; }
  if (mod && !e.altKey && e.code === 'KeyV' && CLIP) { e.preventDefault(); pasteClip(); return true; }
  if (mod && !e.altKey && e.code === 'KeyA') { e.preventDefault(); selectAll(); return true; }
  if (!SEL) return false;
  if (mod && !e.altKey && (e.code === 'KeyC' || e.code === 'KeyX')) { e.preventDefault(); copySel(e.code === 'KeyX'); return true; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && !mod) { e.preventDefault(); delFrames([SEL, ...MULTI]); return true; }
  if (mod && !e.altKey && e.code === 'KeyD') { e.preventDefault(); dupFrame(SEL); return true; }
  if (/^Arrow/.test(e.key) && !mod && !e.altKey) { e.preventDefault(); nudge(e.key, e.shiftKey); return true; }
  return false;
}
function onEsc() {
  if (!live()) return false;
  const a = document.activeElement;
  if (a && V.pages && V.pages.contains(a) && a.closest('.np-ce')) { a.blur(); return true; }
  if (PAINT) { paintOff(); toolsUI(); return true; }
  if (CLEAN) { setClean(false); return true; }
  if (POP) { POP = false; toolsUI(); return true; }
  if (MULTI.size) { MULTI.clear(); selUI(); return true; }
  if (SEL) { select(null); return true; }
  return false;
}

/* =========================================================
   the ribbon and the view
   ========================================================= */
const rbtn = (cmd, ic, label, o = {}) => h('button', { class: 'rb' + (o.big ? ' big' : '') + (o.cls ? ' ' + o.cls : ''), type: 'button', 'data-cmd': cmd, 'data-arg': o.arg, title: o.title || label, 'aria-label': label },
  ic ? (typeof ic === 'string' ? icon(ic, o.flip ? 'flip' : null) : ic) : null, o.big || o.text ? h('span', { text: o.text || label }) : null);
/* a group of the ribbon. 'fit-1', 'fit-2' or 'fit-3' in cls goes on the group itself: when the tab is too wide for the window,
   the big buttons of its fit-1 groups turn small first, then fit-2, then fit-3 (fitRibbon in index.html) */
const group = (name, cls, ...kids) => {
  const fit = /\bfit-\d\b/.exec(cls || ''), rest = (cls || '').replace(/\bfit-\d\b/, '').trim();
  return h('div', { class: 'grp' + (fit ? ' ' + fit[0] : '') }, h('div', { class: 'gb' + (rest ? ' ' + rest : '') }, kids), h('div', { class: 'gn', text: name }));
};
const lookIcon = k => { const L = LOOKS[k]; return h('span', { class: 'nw-lk', style: { fontFamily: `"${L.mast}"`, color: L.ac, fontWeight: String(L.mw) }, 'aria-hidden': 'true', text: T('אב@lookicon') }); };
function ribbonPanels() {
  const undoGrp = () => group(T('ביטול@undo'), 'col', rbtn('nwUndo', 'undo', T('ביטול (Ctrl+Z)'), { flip: true }), rbtn('nwRedo', 'redo', T('חזרה (Ctrl+Y)'), { flip: true }));
  V.home = h('div', { class: 'panel news-only', 'data-panel': 'nwhome', hidden: true },
    undoGrp(),
    group(T('הוספה'), 'fit-3', rbtn('nwAdd', 'article', T('כתבה'), { big: true, arg: 'art', title: T('כתבה עם כותרת וטקסט בעמודות') }),
      rbtn('nwAdd', 'image', T('תמונה'), { big: true, arg: 'pic', title: T('תמונה מהמחשב, עם שורה מתחתיה') }),
      rbtn('nwAdd', 'photo_library', T('גלריה'), { big: true, arg: 'gal', title: T('שתיים עד ארבע תמונות במסגרת אחת') }),
      h('div', { class: 'nw-col' }, rbtn('nwAdd', 'format_quote', T('ציטוט'), { arg: 'quote', text: T('ציטוט'), cls: 'txt', title: T('משפט גדול שמישהו אמר') }),
        rbtn('nwAdd', 'sticky_note_2', T('תיבה'), { arg: 'box', text: T('תיבה'), cls: 'txt', title: T('תיבה צבועה, למשל "הידעת?"') }),
        rbtn('nwAdd', 'horizontal_rule', T('קו'), { arg: 'rule', text: T('קו'), cls: 'txt', title: T('קו שמפריד בין כתבות') })),
      h('div', { class: 'nw-col' }, rbtn('nwAdd', 'comment', T('הערה'), { arg: 'note', text: T('הערה'), cls: 'txt', title: T('פתק צהוב שרואים רק כאן, לא בהדפסה') }),
        rbtn('nwImport', 'upload_file', T('כתבה מקובץ'), { text: T('כתבה מקובץ'), cls: 'txt', title: T('כתבה מקובץ טקסט, Word או דף אינטרנט') }),
        rbtn('nwAdd', 'title', T('שם העיתון'), { arg: 'mast', text: T('שם העיתון'), cls: 'txt', title: T('השם הגדול בראש העמוד הראשון, עם הגיליון והתאריך') }))),
    group(T('מדורים'), 'fit-2', rbtn('nwAdd', 'thermostat', T('מזג אוויר'), { big: true, arg: 'wx', title: T('תחזית לכמה ימים. לחיצה על תמונה של יום מחליפה אותה') }),
      rbtn('nwAdd', 'grid_on', T('תשבץ'), { big: true, arg: 'cx', title: T('כותבים מילים והגדרות, והתשבץ נבנה לבד') }),
      rbtn('nwAdd', 'view_column', T('קומיקס'), { big: true, arg: 'strip', title: T('רצועת קומיקס: משבצות עם ציור או תמונה ובלון דיבור') }),
      rbtn('nwAdd', 'sell', T('פרסומת'), { big: true, arg: 'ad', title: T('מודעה במסגרת, עם מחיר ותמונה') }),
      rbtn('nwSecs', 'widgets', T('עוד מדורים'), { big: true, title: T('סודוקו, תפזורת, סקר, ראיון, מתכון ועוד הרבה מדורים') })),
    group(T('עמודים'), 'fit-1', rbtn('nwPageAdd', 'note_add', T('עמוד חדש'), { big: true, title: T('עמוד חדש אחרי העמוד הזה') }),
      rbtn('nwReady', 'dashboard', T('עמוד מוכן'), { big: true, title: T('עמוד שלם עם מדורים: חדשות, משחקים, ספורט או העמוד האחורי') }),
      h('div', { class: 'nw-col' }, rbtn('nwPageDup', 'content_copy', T('שכפול העמוד'), { text: T('שכפול'), cls: 'txt' }), rbtn('nwPageDel', 'delete', T('מחיקת העמוד'), { text: T('מחיקה'), cls: 'txt' })),
      h('div', { class: 'nw-col' }, rbtn('nwPageMove', 'arrow_upward', T('להזיז את העמוד מקום אחד קדימה'), { arg: 'up', text: T('קדימה@page'), cls: 'txt' }), rbtn('nwPageMove', 'arrow_downward', T('להזיז את העמוד מקום אחד אחורה'), { arg: 'down', text: T('אחורה@page'), cls: 'txt' }),
        rbtn('nwArrange', 'auto_awesome_mosaic', T('כל מסגרת בעמוד עולה למקום הפנוי הגבוה ביותר, בלי חורים'), { text: T('סידור אוטומטי'), cls: 'txt' }))),
    group(T('כלים'), '', h('div', { class: 'nw-col' }, rbtn('nwFind', 'find_replace', T('חיפוש והחלפה (Ctrl+H)'), { text: T('חיפוש'), cls: 'txt' }), rbtn('nwCheck', 'checklist', T('מה עוד חסר לפני ההדפסה'), { text: T('בדיקה'), cls: 'txt' })),
      h('div', { class: 'nw-col' }, rbtn('nwStats', 'analytics', T('כמה עמודים, כתבות, מילים ותמונות'), { text: T('נתונים'), cls: 'txt' }), rbtn('nwKeys', 'keyboard', T('קיצורי מקלדת (Ctrl+/)'), { text: T('קיצורים'), cls: 'txt' }))));
  V.look = h('div', { class: 'panel news-only', 'data-panel': 'nwlook', hidden: true },
    undoGrp(),
    group(T('סגנון'), 'nw-looks fit-3', LOOK_KEYS.map(k => rbtn('nwLook', lookIcon(k), T(LOOKS[k].n), { arg: k, cls: 'txt nw-lkb', text: T(LOOKS[k].n), title: T('הגופנים, הצבע והקווים של כל העיתון') }))),
    group(T('גודל הדף'), 'nw-sizes', Object.keys(SIZES).map(k => rbtn('nwSize', 'crop_portrait', SIZES[k].n, { arg: k, cls: 'txt nw-szb', text: SIZES[k].n, title: T(SIZE_T[k]) }))),
    group(T('הדף@pg'), 'fit-1', rbtn('nwPage', 'texture', T('הדף@pg'), { big: true, title: T('נייר, מסגרת לדף, מספרי עמודים ועמודות') })),
    group(T('כיוון'), 'fit-1', rbtn('nwDir', 'format_textdirection_r_to_l', T('מימין לשמאל'), { big: true, arg: 'rtl', cls: 'nw-dirb', title: T('עיתון בעברית: הכתבות מתחילות מימין') }),
      rbtn('nwDir', 'format_textdirection_l_to_r', T('משמאל לימין'), { big: true, arg: 'ltr', cls: 'nw-dirb', title: T('עיתון באנגלית: הכתבות מתחילות משמאל') })),
    group(T('הדפסה'), 'fit-2', rbtn('nwBooklet', 'print', T('חוברת מקופלת'), { big: true, title: T('שני עמודים בכל צד של דף A4 שוכב. מדפיסים משני הצדדים, מקפלים, ויש חוברת') }),
      h('div', { class: 'nw-col' }, rbtn('nwBw', 'contrast', T('הדפסה ו-PDF בשחור-לבן'), { text: T('שחור-לבן'), cls: 'txt' }), rbtn('nwSolutions', 'checklist', T('עמוד בסוף עם כל הפתרונות'), { text: T('דף פתרונות'), cls: 'txt' }))),
    group(T('שמירה כקובץ'), 'fit-2', rbtn('exportAs', 'picture_as_pdf', 'PDF', { big: true, arg: 'pdf', title: T('כל העיתון כקובץ PDF, עמוד אחרי עמוד') }),
      rbtn('nwPng', 'image', T('תמונות'), { big: true, title: T('כל עמוד כתמונת PNG') })));
  return [V.home, V.look];
}
function ribbonUI() {
  if (!N || !V.look) return;
  for (const b of V.look.querySelectorAll('.nw-lkb')) b.classList.toggle('on', b.dataset.arg === N.look);
  for (const b of V.look.querySelectorAll('.nw-szb')) b.classList.toggle('on', b.dataset.arg === N.size);
  for (const b of V.look.querySelectorAll('.nw-dirb')) b.classList.toggle('on', b.dataset.arg === N.dir);
  for (const b of document.querySelectorAll('[data-cmd="nwBw"]')) b.classList.toggle('on', !!nprefs().bw);
  viewUI();
  undoUI();
}
const EDCSS = `
#newsView .nw-main{position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.nw-vp{flex:1 1 auto;min-height:0;overflow:auto;background:var(--desk);padding:26px 0 48px;outline:none}
.nw-pages{display:flex;flex-direction:column;align-items:center;gap:24px;min-width:min-content;padding:0 28px}
.nw-pw{position:relative;flex:none;background:#fff;box-shadow:var(--shadow)}
.nw-pw>.np-page{position:absolute;top:0;left:0;transform-origin:0 0;transform:scale(var(--k,1))}
.np-ed{overflow:visible}
.np-ed .np-f{cursor:move}
.np-ed .np-f:hover:not(.np-sel){box-shadow:0 0 0 calc(1px*var(--iz)) rgba(39,67,216,.45)}
.np-ed .np-ce{cursor:text}
.np-ed .np-ce:focus{box-shadow:inset 0 0 0 calc(1px*var(--iz)) rgba(39,67,216,.25)}
.np-ed .np-ic[data-ic]{cursor:pointer}
.nw-selbox{position:absolute;pointer-events:none;box-shadow:0 0 0 calc(1.6px*var(--iz)) #2743d8;z-index:6}
.nw-h{position:absolute;width:calc(12px*var(--iz));height:calc(12px*var(--iz));margin:calc(-6px*var(--iz));background:#fff;border:calc(1.6px*var(--iz)) solid #2743d8;border-radius:50%;pointer-events:auto;touch-action:none}
.nw-h-n{top:0;inset-inline-start:50%;cursor:ns-resize}.nw-h-s{top:100%;inset-inline-start:50%;cursor:ns-resize}
.nw-h-is{top:50%;inset-inline-start:0;cursor:ew-resize}.nw-h-ie{top:50%;inset-inline-start:100%;cursor:ew-resize}
.nw-h-n-is{top:0;inset-inline-start:0}.nw-h-n-ie{top:0;inset-inline-start:100%}.nw-h-s-is{top:100%;inset-inline-start:0}.nw-h-s-ie{top:100%;inset-inline-start:100%}
.np-page[dir=ltr] .nw-h-n-is,.np-page[dir=ltr] .nw-h-s-ie,.np-page[dir=rtl] .nw-h-n-ie,.np-page[dir=rtl] .nw-h-s-is{cursor:nwse-resize}
.np-page[dir=ltr] .nw-h-n-ie,.np-page[dir=ltr] .nw-h-s-is,.np-page[dir=rtl] .nw-h-n-is,.np-page[dir=rtl] .nw-h-s-ie{cursor:nesw-resize}
.nw-grip{position:absolute;bottom:100%;inset-inline-start:calc(-1.6px*var(--iz));width:calc(30px*var(--iz));height:calc(22px*var(--iz));margin-bottom:calc(2px*var(--iz));background:#2743d8;color:#fff;border-radius:calc(6px*var(--iz)) calc(6px*var(--iz)) 0 0;display:flex;align-items:center;justify-content:center;pointer-events:auto;cursor:move;touch-action:none}
.nw-grip .ms{font-size:calc(17px*var(--iz))}
.nw-k-mast .nw-grip{display:none}
.nw-tools{position:absolute;z-index:30;display:flex;align-items:center;gap:2px;background:var(--surface);color:var(--text);border:1px solid var(--line);border-radius:11px;box-shadow:var(--pop);padding:3px 6px;max-width:calc(100% - 12px);overflow-x:auto;scrollbar-width:none}
.nw-tb{display:inline-flex;align-items:center;gap:3px;border:0;background:none;color:inherit;font:inherit;font-size:13px;padding:5px 6px;border-radius:7px;cursor:pointer;white-space:nowrap}
.nw-tb:hover:not(:disabled){background:var(--surface-3)}
.nw-tb.on{background:var(--accent-soft);color:var(--accent)}
.nw-tb:disabled{opacity:.4;cursor:default}
.nw-tb .ms{font-size:20px}
.nw-tn{display:inline-flex;align-items:center;gap:4px;font-size:13px;font-weight:600;color:var(--text-2);padding:0 6px 0 2px;white-space:nowrap}
.nw-tn .ms{font-size:18px}
.nw-tl{font-size:12px;color:var(--text-2);white-space:nowrap;padding:0 2px}
.nw-sep{width:1px;height:22px;background:var(--line);margin:0 3px;flex:none}
.nw-bar{display:flex;align-items:center;gap:4px;padding:3px 8px;border-top:1px solid var(--line);background:var(--surface)}
.nw-bar .grow{flex:1}
.nw-col{display:flex;flex-direction:column;justify-content:center;gap:1px}
.panel.fit1 .fit-1>.gb>.nw-col,.panel.fit2 .fit-2>.gb>.nw-col,.panel.fit3 .fit-3>.gb>.nw-col{grid-row:1/span 2}
.nw-lk{display:block;font-size:22px;line-height:1.15;min-width:30px;text-align:center}
.rb.on .nw-lk{text-decoration:underline}
.nw-off,#newsPrint{position:fixed;left:-100000px;top:0;pointer-events:none}
@media print{
  html.news-print #app{display:none!important}
  html.news-print #newsPrint{position:static;left:auto}
  html.news-print #newsPrint .np-page{break-after:page;page-break-after:always}
  html.news-print #newsPrint .np-slot .np-page{break-after:auto;page-break-after:auto}
}
.nw-verpages{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;padding:6px}
.nw-verpages .nw-pw,.nw-mini .nw-pw{position:relative;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,.18)}
.nw-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:12px;max-height:min(56vh,560px);overflow-y:auto;overflow-x:hidden;padding:4px}
.nw-tpl{display:flex;flex-direction:column;align-items:center;gap:7px;min-width:0;overflow:hidden;border:2px solid var(--line);border-radius:12px;padding:9px 6px 8px;background:var(--surface);color:var(--text);font:inherit;cursor:pointer}
.nw-tpl:hover{border-color:var(--text-3)}
.nw-tpl[aria-selected="true"]{border-color:var(--accent);background:var(--accent-soft)}
.nw-mini{pointer-events:none}
.nw-opts{display:flex;flex-wrap:wrap;gap:10px 22px;margin:12px 0 4px;align-items:center}
.nw-opts .seg{display:inline-flex}
.nw-h4{font-weight:700;margin:4px 0 8px}
.nw-go{display:flex;align-items:center;gap:12px;margin-top:12px}
.nw-go .grow{flex:1}
.nw-cxrows{display:grid;gap:6px;max-height:46vh;overflow:auto;padding:2px}
.nw-cxrow{display:grid;grid-template-columns:minmax(90px,1fr) minmax(160px,2.4fr) auto;gap:6px;align-items:center}
.nw-cxd>.btn{margin-top:8px}
.nw-lkd{box-shadow:0 0 0 calc(1.6px*var(--iz)) #868e96}
.nw-lkd .nw-grip{background:#868e96;cursor:default}
.nw-wc{font-variant-numeric:tabular-nums}
.nw-pop{position:absolute;z-index:31;width:312px;max-height:calc(100% - 64px);overflow:auto;background:var(--surface);color:var(--text);border:1px solid var(--line);border-radius:12px;box-shadow:var(--pop);padding:4px 12px 10px;font-size:13px}
.nw-psec{padding:7px 0 4px;border-top:1px solid var(--line)}
.nw-psec:first-child{border-top:0}
.nw-psec h5{margin:2px 0 6px;font-size:12px;font-weight:700;color:var(--text-2)}
.nw-prow{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;margin:5px 0}
.nw-pl{min-width:70px;color:var(--text-2);font-size:12.5px}
.nw-pseg{display:inline-flex;flex-wrap:wrap;gap:2px;background:var(--surface-3);border-radius:8px;padding:2px}
.nw-pseg button{border:0;background:none;color:inherit;font:inherit;font-size:12.5px;padding:4px 7px;border-radius:6px;cursor:pointer;display:inline-flex;align-items:center}
.nw-pseg button .ms{font-size:18px}
.nw-pseg button[aria-checked="true"]{background:var(--surface);color:var(--accent);box-shadow:0 1px 2px rgba(0,0,0,.18);font-weight:600}
.nw-pchk{display:inline-flex;align-items:center;gap:6px;border:0;background:none;color:inherit;font:inherit;font-size:13px;padding:3px 2px;cursor:pointer}
.nw-pchk i{width:16px;height:16px;border:2px solid var(--text-3);border-radius:4px;display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box}
.nw-pchk[aria-checked="true"] i{background:var(--accent);border-color:var(--accent)}
.nw-pchk[aria-checked="true"] i::after{content:"";width:4px;height:8px;border:solid #fff;border-width:0 2px 2px 0;transform:translateY(-1px) rotate(45deg)}
.nw-pstep{display:inline-flex;align-items:center;gap:2px}
.nw-pstep .nw-tl{min-width:58px;text-align:center}
.nw-psw{display:inline-flex;flex-wrap:wrap;gap:6px}
.nw-sw{width:22px;height:22px;border-radius:50%;border:1px solid rgba(0,0,0,.22);cursor:pointer;padding:0;background:#fff}
.nw-sw[aria-checked="true"]{outline:2px solid var(--accent);outline-offset:2px}
.nw-sw0{background:linear-gradient(135deg,#fff 44%,#e03131 44%,#e03131 56%,#fff 56%)}
.nw-showgrid .np-gridov{display:block}
.nw-clean .np-page{box-shadow:none}
.nw-selbox.nw-multi{box-shadow:0 0 0 calc(1.6px*var(--iz)) #2743d8;outline:calc(1.6px*var(--iz)) dashed #fff;outline-offset:calc(-1.6px*var(--iz))}
.nw-guide{position:absolute;left:0;right:0;height:0;border-top:calc(1px*var(--iz)) solid #e8590c;z-index:7;pointer-events:none}
.nw-painting .np-f,.nw-painting .np-ce{cursor:copy!important}
.nw-pages.nw-spread{flex-direction:row;flex-wrap:wrap;align-items:flex-start;align-content:flex-start;gap:24px 0;margin:0 auto;box-sizing:content-box}
.nw-pages.nw-spread>.nw-pw:first-child{margin-inline-start:var(--pw)}
.nw-find{display:grid;gap:8px}
.nw-found{display:grid;gap:4px;max-height:50vh;overflow:auto}
.nw-fitem{display:flex;align-items:center;gap:8px;text-align:start;border:0;background:none;color:inherit;font:inherit;padding:6px 8px;border-radius:8px;cursor:pointer;min-width:0}
.nw-fitem:hover{background:var(--surface-3)}
.nw-fitem span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nw-chk{display:flex;align-items:center;justify-content:space-between;gap:8px}
.nw-allgood{font-size:15px;padding:10px 4px}
.nw-stats{border-collapse:collapse;min-width:min(420px,80vw)}
.nw-stats th{text-align:start;font-weight:500;color:var(--text-2);padding:6px 10px 6px 0}
.nw-stats td{font-weight:700;padding:6px 0}
.nw-keys kbd{font:600 12px/1 ui-monospace,Consolas,monospace;background:var(--surface-3);border:1px solid var(--line);border-radius:5px;padding:3px 6px;white-space:nowrap}
.nw-layers{display:grid;gap:2px;max-height:180px;overflow:auto}
.nw-layer{display:flex;align-items:center;gap:2px;border-radius:7px}
.nw-layer.on{background:var(--accent-soft)}
.nw-lyn{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px;border:0;background:none;color:inherit;font:inherit;font-size:12.5px;padding:4px 6px;cursor:pointer;text-align:start}
.nw-lyn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nw-lyn .ms{font-size:18px}
.nw-body{flex:1 1 auto;min-height:0;display:flex}
.nw-body>.nw-vp{flex:1 1 auto;min-width:0}
.nw-strip{order:-1;flex:none;width:122px;overflow-y:auto;overflow-x:hidden;background:var(--surface);border-inline-end:1px solid var(--line);padding:10px 6px 16px;display:flex;flex-direction:column;align-items:center;gap:10px}
.nw-strip[hidden]{display:none}
.nw-th{flex:none;display:flex;flex-direction:column;align-items:center;gap:4px;border:2px solid transparent;border-radius:6px;padding:3px;background:none;color:var(--text-2);font:inherit;font-size:11.5px;cursor:pointer;max-width:112px}
.nw-th:hover{border-color:var(--line)}
.nw-th.on{border-color:var(--accent);color:var(--accent)}
.nw-th.drop{box-shadow:0 -4px 0 var(--accent)}
.nw-th .nw-pw{pointer-events:none;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.2)}
.nw-th>span{max-width:104px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gb.nw-looks,.gb.nw-sizes{display:grid;grid-template-rows:repeat(2,auto);grid-auto-flow:column;gap:1px 2px;align-content:center}
.panel.fit3 .fit-3>.gb.nw-looks:not(.col){grid-template-rows:repeat(3,30px);gap:1px 2px}
.nw-lkb .nw-lk{font-size:15px;min-width:22px;line-height:1.1}
.nw-pgd{display:grid;gap:6px;min-width:min(440px,80vw)}
.nw-pgd .nw-pl{min-width:110px}
.nw-secs{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;max-height:min(62vh,640px);overflow:auto;padding:2px}
.nw-seci{display:grid;grid-template-columns:auto 1fr;column-gap:10px;row-gap:2px;align-items:center;text-align:start;border:1px solid var(--line);border-radius:10px;padding:9px 10px;background:var(--surface);color:var(--text);font:inherit;cursor:pointer}
.nw-seci .ms{grid-row:span 2;font-size:28px;color:var(--accent)}
.nw-seci b{font-size:13.5px}
.nw-seci span:not(.ms){font-size:12px;line-height:1.3}
.nw-seci:hover{border-color:var(--accent);background:var(--accent-soft)}
`;
let edDone = false;
function edCss() { if (edDone) return; edDone = true; document.head.append(h('style', { id: 'news-ed-css', text: EDCSS })); }
function zoomBy(f) { if (!N) return; ZOOM = clamp(kScale() * f, 0.3, 3); layoutZoom(); placeTools(); }
const COMMANDS = {
  nwUndo: () => undo(), nwRedo: () => redo(),
  nwAdd: a => {
    if (!KINDS[a] || a === 'cont') return;
    const F = addFrame(a);
    if (!F) return;
    if (a === 'pic' || a === 'gal' || a === 'drw') pickImage(F.id);
    else if (a === 'cx') cxDialog(F.id);
    else setTimeout(() => { const el = frameEl(F.id), f = el && el.querySelector('.np-ce'); if (f) f.focus(); }, 30);
  },
  nwPageAdd: () => addPage(), nwPageDup: () => addPage(true), nwPageDel: () => delPage(),
  nwLook: a => { if (N && LOOKS[a] && N.look !== a) edit(() => { N.look = a; }); ribbonUI(); },
  nwSize: a => { setSize(a); ribbonUI(); },
  nwDir: a => { if (N && (a === 'rtl' || a === 'ltr') && N.dir !== a) edit(() => { N.dir = a; }); ribbonUI(); },
  nwZoom: a => {
    if (a === 'in') zoomBy(1.2);
    else if (a === 'out') zoomBy(1 / 1.2);
    else if (a === 'page' && N) { const z = SIZES[N.size] || SIZES.a4; ZOOM = clamp(Math.min((V.vp.clientHeight - 60) / (z.h * MM), (V.vp.clientWidth - 56) / (z.w * MM * (spread() ? 2 : 1))), 0.2, 3); layoutZoom(); placeTools(); }
    else { ZOOM = 0; layoutZoom(); placeTools(); }
  },
  nwPng: () => pngDialog(),
  nwSecs: () => secDialog(),
  nwPage: () => pageDialog(),
  nwReady: () => readyDialog(),
  nwPageMove: a => { if (N) movePage(PG, PG + (a === 'up' ? -1 : 1)); },
  nwStrip: () => { const p = nprefs(); p.strip = p.strip === false; savePrefs(); stripUI(); },
  nwSpread: () => toggleView('spread'), nwGrid: () => toggleView('grid'), nwClean: () => setClean(!CLEAN),
  nwFind: () => findDialog(true), nwCheck: () => checkDialog(), nwStats: () => statsDialog(), nwKeys: () => keysDialog(),
  nwImport: () => importArticle(),
  nwArrange: () => { if (!N) return; let moved = 0; edit(() => { moved = arrangePage(PG); }); if (moved) toast(TN('{n} מסגרות לא נכנסו ועברו לעמוד הבא', moved), { ms: 6000 }); },
  nwBooklet: () => { if (N) { BOOKLET = true; doPrint(); } },
  nwBw: () => { toggleView('bw'); for (const b of document.querySelectorAll('[data-cmd="nwBw"]')) b.classList.toggle('on', !!nprefs().bw); toast(nprefs().bw ? T('הדפסה ו-PDF בשחור-לבן') : T('הדפסה ו-PDF בצבע')); },
  nwSolutions: () => solutionsPage(),
};
function mount() {
  if (V.vp) return;
  ensureCss(); edCss();
  const tabs = $('#tabs');
  for (const [k, label] of [['nwhome', T('עיתון')], ['nwlook', T('עיצוב@news')]]) tabs.append(h('button', { class: 'tab news-only', role: 'tab', 'data-tab': k, 'aria-selected': 'false' }, label));
  const rb = $('#ribbon');
  for (const p of ribbonPanels()) rb.append(p);
  const view = $('#newsView');
  view.querySelectorAll('.nw-wait').forEach(n => n.remove());
  V.pages = h('div', { class: 'nw-pages np-edroot' });
  V.vp = h('div', { class: 'nw-vp', tabindex: '-1', 'aria-label': T('עמודי העיתון') }, V.pages);
  V.tools = h('div', { class: 'nw-tools', role: 'toolbar', 'aria-label': T('המסגרת שבחרת'), hidden: true });
  V.zp = h('button', { class: 'rb', type: 'button', 'data-cmd': 'nwZoom', 'data-arg': 'fit', title: T('כל רוחב הדף') }, '100%');
  V.bar = h('div', { class: 'nw-bar' }, rbtn('nwPageAdd', 'note_add', T('עמוד חדש'), { text: T('עמוד חדש') }), rbtn('nwStrip', 'view_sidebar', T('העמודים בקטן, בצד'), { text: T('עמודים') }),
    rbtn('nwSpread', 'auto_stories', T('שני עמודים זה ליד זה, כמו בעיתון פתוח'), { text: T('שני עמודים') }), rbtn('nwGrid', 'grid_4x4', T('העמודות של הרשת על הדף (לא מודפס)'), { text: T('רשת') }),
    rbtn('nwClean', 'visibility', T('העמודים כמו בהדפסה, בלי ידיות ובלי הערות'), { text: T('תצוגה נקייה') }), h('i', { class: 'grow' }),
    rbtn('nwZoom', 'fit_screen', T('כל העמוד במסך'), { arg: 'page' }), rbtn('nwZoom', 'remove', T('הקטנה'), { arg: 'out' }), V.zp, rbtn('nwZoom', 'add', T('הגדלה@zoom'), { arg: 'in' }));
  V.pop = h('div', { class: 'nw-pop', role: 'dialog', 'aria-label': T('עיצוב המסגרת'), hidden: true });
  V.strip = h('div', { class: 'nw-strip', role: 'navigation', 'aria-label': T('עמודים') });
  V.main = h('div', { class: 'nw-main' }, h('div', { class: 'nw-body' }, V.vp, V.strip), V.tools, V.pop, V.bar);
  V.strip.addEventListener('click', e => { const b = e.target.closest('.nw-th'); if (b) goPage(+b.dataset.pg); });
  V.strip.addEventListener('dragstart', e => { const b = e.target.closest('.nw-th'); if (!b) return; e.dataTransfer.setData('text/x-nw-page', b.dataset.pg); e.dataTransfer.effectAllowed = 'move'; });
  V.strip.addEventListener('dragover', e => { const b = e.target.closest('.nw-th'); if (!b || ![...e.dataTransfer.types].includes('text/x-nw-page')) return; e.preventDefault(); for (const x of V.strip.querySelectorAll('.nw-th.drop')) if (x !== b) x.classList.remove('drop'); b.classList.add('drop'); });
  V.strip.addEventListener('drop', e => {
    const b = e.target.closest('.nw-th'), from = parseInt(e.dataTransfer.getData('text/x-nw-page'), 10);
    for (const x of V.strip.querySelectorAll('.nw-th.drop')) x.classList.remove('drop');
    if (!b || Number.isNaN(from)) return;
    e.preventDefault(); e.stopPropagation();
    movePage(from, +b.dataset.pg);
  });
  view.append(V.main);
  document.body.append(V.print = h('div', { id: 'newsPrint', 'aria-hidden': 'true' }));
  const pg = V.pages;
  pg.addEventListener('pointerdown', onDown);
  pg.addEventListener('pointermove', onMove);
  pg.addEventListener('pointerup', onUp);
  pg.addEventListener('pointercancel', onUp);
  pg.addEventListener('click', onClick);
  pg.addEventListener('dblclick', onDbl);
  pg.addEventListener('input', onInput);
  pg.addEventListener('paste', onPaste);
  pg.addEventListener('focusin', onFocusIn);
  pg.addEventListener('focusout', onFocusOut);
  pg.addEventListener('dragstart', e => e.preventDefault());
  V.vp.addEventListener('scroll', () => placeTools(), { passive: true });
  V.vp.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1); } }, { passive: false });
  V.vp.addEventListener('dragover', e => { if ([...(e.dataTransfer.items || [])].some(i => i.kind === 'file' && /^image\//.test(i.type))) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  V.vp.addEventListener('drop', e => {
    const f = [...(e.dataTransfer.files || [])].find(x => /^image\//.test(x.type));
    if (!f || !N) return;
    e.preventDefault(); e.stopPropagation();
    const fr = e.target.closest && e.target.closest('.np-f'), it = fr && at(fr.dataset.id), cell = e.target.closest && e.target.closest('.np-pan,.np-gi');
    if (it && PICTURED.includes(it.F.t)) putImage(f, it.F.id, cell ? +(cell.dataset.pn != null ? cell.dataset.pn : cell.dataset.gi) : undefined);
    else image(f);
  });
  document.addEventListener('selectionchange', () => { if (N && V.pages.contains(document.activeElement)) fmtSoon(); });
  if (window.ResizeObserver) new ResizeObserver(() => { if (N && !ZOOM) { layoutZoom(); placeTools(); } }).observe(V.vp);
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => { if (N && !ACT && !(V.pages.contains(document.activeElement))) { flowAll(V.pages, N); selUI(); } });
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch {}
  Object.assign(CMD, COMMANDS);
  if (NEWS_TABS.includes(S.tab)) selectTab(S.tab);
}
function stat() {
  if (!live()) return;
  $('#stPage').textContent = T('עמוד {0} מתוך {1}', PG + 1, N.pages.length);
  stripMark();
  $('#stWords').textContent = wordsLabel(countWords(textOf(N)));
}
const htmlText = s => { const d = h('div'); d.innerHTML = s || ''; return [...d.children].length ? [...d.children].map(p => p.textContent).join('\n') : d.textContent; };
/* all the words in a newspaper: for the list, the search and the word count */
function textOf(n) {
  const out = [n.name, n.tag, n.next];
  for (const P of n.pages) out.push(P.sec);
  for (const P of n.pages) for (const F of P.fr) {
    if (SEC[F.t]) { out.push(...SEC[F.t].words(F)); continue; }
    out.push(F.kick, F.head, F.sub, F.by, F.cap, F.credit, F.text, F.who, F.city, F.price);
    if (F.t === 'art' || F.t === 'box') out.push(htmlText(F.body));
    else if (F.t === 'ad') out.push(F.body);
    if (F.ws) out.push(...F.ws.map(w => w.c));
    if (F.pn) out.push(...F.pn.map(p => p.text));
  }
  return out.filter(s => typeof s === 'string' && s.trim()).join('\n');
}

/* =========================================================
   opening and closing a newspaper
   ========================================================= */
function reset() {
  reflowSoon.cancel(); typingIdle.cancel();
  N = null; LOADED = null; SEL = null; ACT = null; CHAIN = null; TYPING = null; POP = false; CLEAN = false;
  MULTI.clear(); paintOff();
  UNDO = []; REDO = [];
  if (V.pages) V.pages.textContent = '';
  if (V.tools) V.tools.hidden = true;
  if (V.pop) { V.pop.hidden = true; V.pop.textContent = ''; }
}
async function load(html, cur) {
  mount();
  GEN++;
  reset();
  LOADED = cur;
  N = norm(html);
  ZOOM = 0; PG = 0;
  render();
  ribbonUI(); stat(); stripUI();
  const gen = GEN;
  if (document.fonts) document.fonts.ready.then(() => { if (gen === GEN && N && !V.pages.contains(document.activeElement)) { flowAll(V.pages, N); selUI(); } });
}
/* another body in place of this one (a version brought back, a draft found), as one step that can be undone */
function replace(html) {
  if (!N) return;
  edit(() => { N = norm(html); SEL = null; PG = clamp(PG, 0, N.pages.length - 1); });
  ribbonUI();
}
const body = cur => N && LOADED === cur ? JSON.stringify(N) : null;
/* the words being written go in now */
function flush() {
  if (!N) return false;
  if (CHAIN && V.pages) { reflowSoon.cancel(); reflowChain(CHAIN); }
  return true;
}
function whenIn(el, fn, n = 0) { if (el.isConnected) { requestAnimationFrame(() => fn()); return; } if (n < 300) requestAnimationFrame(() => whenIn(el, fn, n + 1)); }
/* small pages of a newspaper (the versions window, the New window) */
function minis(n, k, only) {
  ensureCss(); edCss();
  const z = SIZES[n.size] || SIZES.a4, box = h('div', { class: only != null ? 'nw-mini' : 'nw-verpages' });
  box.style.setProperty('--k', k);
  box.innerHTML = n.pages.map((_, i) => only != null && i !== only ? '' : `<div class="nw-pw" style="width:${(z.w * MM * k).toFixed(1)}px;height:${(z.h * MM * k).toFixed(1)}px">${pageHtml(n, i, false)}</div>`).join('');
  whenIn(box, () => { flowAll(box, n); if (document.fonts) document.fonts.ready.then(() => flowAll(box, n)); });
  return box;
}
const preview = html => minis(norm(html), 0.28);

/* =========================================================
   files: PDF and pictures (the pages drawn through an SVG with their fonts inside), and printing (the pages themselves)
   ========================================================= */
const FONT_CACHE = new Map();
const dataUrl = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
/* the look's fonts as CSS with the font files inside, so a page drawn as a picture looks like the page on screen */
async function fontFaces(n) {
  const L = LOOKS[n.look] || LOOKS.classic, fams = [...new Set([L.mast, L.head, L.body, L.kick])], key = fams.join('|');
  if (FONT_CACHE.has(key)) return FONT_CACHE.get(key);
  let css = '';
  try {
    // the same fonts under another address: the copy the page loaded may be kept without CORS (opaque), which can't be read
    const href = document.getElementById('docFonts').href, url = /display=swap/.test(href) ? href.replace('display=swap', 'display=block') : href + '&display=block';
    const all = await (await fetch(url)).text();
    const faces = all.split('@font-face').slice(1).map(s => '@font-face' + s.slice(0, s.indexOf('}') + 1)).filter(f => fams.some(x => f.includes(`'${x}'`)));
    css = (await Promise.all(faces.map(async f => {
      const m = f.match(/url\((https:\/\/[^)]+)\)/);
      if (!m) return '';
      try { return f.replace(m[1], await dataUrl(await (await fetch(m[1])).blob())); } catch { return ''; }
    }))).join('\n');
  } catch {}
  if (css) FONT_CACHE.set(key, css);
  return css;
}
/* the pages laid out out of sight, for pictures, PDF and Claude's look */
async function offscreen(n) {
  ensureCss(); edCss();
  if (hasQr(n)) await qrLoad().catch(() => {});
  const host = h('div', { class: 'nw-off', 'aria-hidden': 'true' });
  host.innerHTML = n.pages.map((_, i) => pageHtml(n, i, false)).join('');
  document.body.append(host);
  if (document.fonts) await document.fonts.ready;
  flowAll(host, n);
  return host;
}
async function pageCanvas(host, n, pi, scale, bw = false) {
  const z = SIZES[n.size] || SIZES.a4, W = z.w * MM, H = z.h * MM;
  const pg = host.querySelectorAll('.np-page')[pi].cloneNode(true);
  const fonts = await fontFaces(n);
  const xml = new XMLSerializer().serializeToString(pg);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W * scale)}" height="${Math.round(H * scale)}" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}"><foreignObject x="0" y="0" width="${W.toFixed(2)}" height="${H.toFixed(2)}"><div xmlns="http://www.w3.org/1999/xhtml"><style>${fonts}\n${CSS}</style>${xml}</div></foreignObject></svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  await sleep(40);
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const cx = cv.getContext('2d');
  cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
  if (bw) cx.filter = 'grayscale(1)';
  cx.drawImage(img, 0, 0, cv.width, cv.height);
  return cv;
}
const freeCv = cv => { cv.width = cv.height = 0; };
async function pdf() {
  flush();
  await loadScript(LIB.jspdf);
  const J = window.jspdf && window.jspdf.jsPDF;
  if (!J || !N) throw new Error('lib');
  const n = clone(N), z = SIZES[n.size] || SIZES.a4, host = await offscreen(n);
  try {
    const doc = new J({ orientation: 'portrait', unit: 'mm', format: [z.w, z.h], compress: true });
    for (let i = 0; i < n.pages.length; i++) {
      const cv = await pageCanvas(host, n, i, z.w > 250 ? 2 : 2.6, !!nprefs().bw);
      if (i) doc.addPage([z.w, z.h], 'portrait');
      doc.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, z.w, z.h);
      freeCv(cv);
    }
    return doc.output('blob');
  } finally { host.remove(); }
}
function pngDialog() {
  if (!N) return;
  flush();
  let all = N.pages.length > 1;
  const seg = h('div', { class: 'seg', role: 'tablist' });
  const draw = () => {
    seg.textContent = '';
    for (const [k, ic, label] of [[false, 'image', T('העמוד הזה')], [true, 'photo_library', T('כל העמודים')]]) seg.append(h('button', { type: 'button', role: 'tab', 'aria-selected': String(all === k), onclick: () => { all = k; draw(); } }, icon(ic), label));
  };
  draw();
  modal({ title: T('שמירה כתמונות'), body: h('div', {}, seg, h('p', { class: 'muted small', text: T('כל עמוד נשמר כתמונת PNG חדה. כמה עמודים נשמרים יחד בקובץ ZIP.') })),
    actions: [{ label: T('שמירה'), kind: 'primary', icon: 'download', run: () => { savePngs(all); } }, { label: T('העתקת העמוד הזה'), icon: 'content_copy', run: () => { copyPagePng(); } }, { label: T('ביטול'), value: false }] });
}
async function savePngs(all) {
  const n = clone(N), list = all ? n.pages.map((_, i) => i) : [PG], name = safeName(displayTitle(LOADED.meta)), what = T('מכין את התמונות…');
  const t = toast(what, { icon: 'hourglass_top', ms: 900000 }), txt = t.querySelector('span:not(.ms)');
  let host = null;
  try {
    host = await offscreen(n);
    const files = [];
    for (const [k, i] of list.entries()) {
      const cv = await pageCanvas(host, n, i, 2);
      files.push([i, await new Promise(r => cv.toBlob(r, 'image/png'))]);
      freeCv(cv);
      if (txt) txt.textContent = `${what} ${Math.round((k + 1) / list.length * 100)}%`;
    }
    const num = i => String(i + 1).padStart(String(n.pages.length).length, '0');
    if (files.length === 1) { t.remove(); await offerFile(`${name} ${num(files[0][0])}.png`, files[0][1]); return; }
    await loadScript(LIB.pptx);   // JSZip comes with it
    const zip = new window.JSZip();
    for (const [i, b] of files) zip.file(`${name} ${num(i)}.png`, b);
    const blob = await zip.generateAsync({ type: 'blob' });
    t.remove();
    await offerFile(`${name}.zip`, blob);
  } catch (e) {
    console.error(e); t.remove();
    toast(T('לא הצלחתי להכין את הקובץ. כדאי לנסות שוב.'), { ms: 7000 });
  } finally { if (host) host.remove(); }
}
/* printing: the pages themselves, each on its own sheet of its own size, with the text as text */
async function print() {
  if (!N) return null;
  flush();
  const z = SIZES[N.size] || SIZES.a4, rule = $('#pageRule'), before = rule.textContent, booklet = BOOKLET;
  BOOKLET = false;
  if (hasQr(N)) await qrLoad().catch(() => {});
  V.print.innerHTML = booklet ? bookletHtml(N) : N.pages.map((_, i) => pageHtml(N, i, false)).join('');
  V.print.classList.toggle('np-bwp', !!nprefs().bw);
  if (document.fonts) await document.fonts.ready;
  flowAll(V.print, N);
  rule.textContent = booklet ? '@page{size:297mm 210mm;margin:0}' : `@page{size:${z.w}mm ${z.h}mm;margin:0}`;
  document.documentElement.classList.add('news-print');
  return () => { document.documentElement.classList.remove('news-print'); V.print.textContent = ''; rule.textContent = before; };
}

/* =========================================================
   a new newspaper: the "New" window's part (a ready one, the page's size, which way it reads)
   ========================================================= */
function chooser(box, close) {
  ensureCss(); edCss();
  box.textContent = '';
  const p = nprefs();
  let tpl = TEMPLATES.some(t => t.k === p.tpl) ? p.tpl : 'school', size = SIZES[p.size] ? p.size : 'a4', dir = p.dir === 'ltr' || p.dir === 'rtl' ? p.dir : UI_DIR;
  const gal = h('div', { class: 'nw-gal', role: 'listbox', 'aria-label': T('תבניות') });
  const cards = TEMPLATES.map(t => {
    const b = h('button', { class: 'nw-tpl', type: 'button', role: 'option', 'aria-selected': String(tpl === t.k), onclick: () => { tpl = t.k; for (const c of cards) c.setAttribute('aria-selected', String(c === b)); } },
      minis(fromTemplate(t.k, { dir }), 0.2, 0), h('b', { text: T(t.n) }));
    gal.append(b);
    return b;
  });
  const seg = (items, get, set) => {
    const s = h('div', { class: 'seg', role: 'radiogroup' });
    const draw = () => { s.textContent = ''; for (const [k, ic, label] of items) s.append(h('button', { type: 'button', role: 'radio', 'aria-checked': String(get() === k), onclick: () => { set(k); draw(); } }, icon(ic), label)); };
    draw();
    return s;
  };
  const opts = h('div', { class: 'nw-opts' },
    h('span', { class: 'muted', text: T('גודל הדף') }), seg(Object.keys(SIZES).map(k => [k, 'crop_portrait', SIZES[k].n]), () => size, v => { size = v; }),
    h('span', { class: 'muted', text: T('כיוון') }), seg([['rtl', 'format_textdirection_r_to_l', T('מימין לשמאל')], ['ltr', 'format_textdirection_l_to_r', T('משמאל לימין')]], () => dir, v => { dir = v; }));
  const go = h('button', { class: 'btn primary', type: 'button' }, icon('newspaper'), T('יצירת עיתון'));
  go.addEventListener('click', async () => {
    Object.assign(p, { tpl, size, dir }); savePrefs(); close();
    const n = fromTemplate(tpl, { size, dir });
    await createDoc({ title: n.name, html: JSON.stringify(n), kind: 'news', page: { dir } });
  });
  box.append(h('div', { class: 'nw-h4', text: T('איזה עיתון') }), gal, opts,
    h('div', { class: 'nw-go' }, h('span', { class: 'muted small grow', text: T('את הסגנון, הגודל וכל מסגרת אפשר לשנות גם אחר כך') }), go));
}

/* =========================================================
   Claude (README "עיתון", "קלוד"): a whole newspaper from its articles, reading it, and changing it in steps
   ========================================================= */
const AI_KINDS = { mast: 'masthead', art: 'article', cont: 'continuation', pic: 'picture', gal: 'gallery', quote: 'quote', box: 'box', rule: 'line', wx: 'weather', cx: 'crossword', strip: 'comic_strip', ad: 'ad', ...Object.fromEntries(Object.entries(SEC).map(([k, s]) => [k, s.ai])) };
const FROM_AI = Object.fromEntries(Object.entries(AI_KINDS).map(([k, v]) => [v, k]));
const ICON_AI = { sun: 'sun', sunny: 'sun', clear: 'sun', partly_cloudy: 'part', part: 'part', cloud: 'cloud', cloudy: 'cloud', rain: 'rain', rainy: 'rain', storm: 'storm', thunder: 'storm', snow: 'snow', wind: 'wind', windy: 'wind' };
const ICON_NAME = { sun: 'sunny', part: 'partly_cloudy', cloud: 'cloudy', rain: 'rain', storm: 'storm', snow: 'snow', wind: 'windy' };
const S_ = (v, max) => str(v, max).trim();
/* how tall an article must be for its words, about: Claude's newspaper is laid out before it is on screen, and settle()
   then gives any article that is still too long a frame on the next page */
function estH(n, F) {
  const g = grid(n), span = g.span(F.w), colW = (span - (F.c - 1) * 3.6) / F.c;
  const text = htmlText(F.body), paras = Math.max(1, text.split('\n').length);
  const perLine = Math.max(8, colW / (9.5 * PT * 0.48));
  const lines = Math.ceil(text.length / perLine) + paras * 0.5;
  const hs = headSize(F, n) * PT, headLines = Math.max(1, Math.ceil((F.head || '').length * hs * 0.5 / span));
  const head = headLines * hs * 1.12 + 2 + (F.kick ? 4.5 : 0) + (F.sub ? 6 : 0) + (F.by ? 4.5 : 0) + 3;
  return head + Math.ceil(lines / F.c) * 9.5 * PT * 1.32 + 4;
}
function aiArticle(a) {
  if (!a || typeof a !== 'object') throw new Error('Each article needs a headline and text.');
  const head = S_(a.headline, 300), body = textToHtml(a.text || '');
  if (!head && !body) throw new Error('Each article needs a headline or text.');
  return { kick: S_(a.kicker, 80), head, sub: S_(a.subheadline, 400), by: S_(a.byline, 120), body, imp: ['lead', 'major', 'minor'].includes(a.importance) ? a.importance : '', cap: a.picture_caption != null ? S_(a.picture_caption, 400) : null };
}
/* frames that end with nothing under them grow to the bottom of the page, so no column ends in white */
function stretch(n) {
  const H = grid(n).H;
  for (const P of n.pages) for (const F of P.fr) {
    if (!['art', 'cont', 'box', 'cx'].includes(F.t)) continue;
    const below = P.fr.some(G => G !== F && G.y >= F.y + F.h - 0.01 && G.x < F.x + F.w && F.x < G.x + G.w);
    if (!below) F.h = Math.max(F.h, H - F.y);
  }
  clampGeom(n);
}
/* a whole newspaper from its parts: the name across the top, the lead story with its picture, a side column, the other
   stories under them, and the sections at the end. Each frame takes the highest free place on the first page with room */
function aiBlank(a = {}) {
  const look = LOOKS[a.style] ? a.style : 'classic', size = SIZES[a.size] ? a.size : 'a4';
  const dir = a.direction === 'ltr' || a.direction === 'left_to_right' ? 'ltr' : a.direction === 'rtl' || a.direction === 'right_to_left' ? 'rtl' : UI_DIR;
  const arts = (Array.isArray(a.articles) ? a.articles : []).slice(0, 40).map(aiArticle);
  const n = norm({ look, size, dir, cols: 6, name: S_(a.name || a.title, 120) || T('שם העיתון'), tag: S_(a.tagline, 200), issue: S_(a.issue, 60), date: S_(a.date, 60) || newsDate(), pages: [{}] });
  const Hh = grid(n).H, k = Hh / 273, ids = new Set(), sky = [Array(n.cols).fill(0)];
  const page = i => { while (n.pages.length <= i) { n.pages.push({ id: uid(), fr: [] }); sky.push(Array(n.cols).fill(0)); } };
  const spot = (pi, w, hh, xs) => {
    let best = null;
    for (let x = 0; x + w <= n.cols; x++) {
      if (xs && !xs.includes(x)) continue;
      const y = Math.max(...sky[pi].slice(x, x + w));
      if (y + hh <= Hh + 0.01 && (!best || y < best.y - 0.01)) best = { x, y };
    }
    return best;
  };
  const put = (t, w, hh, rest, o = {}) => {
    hh = Math.min(Hh, Math.max(MIN_H, snapH(hh)));
    for (let pi = o.from || 0; pi < MAX_PAGES; pi++) {
      page(pi);
      let s = spot(pi, w, hh, o.xs), hk = hh;
      if (!s && o.shrink) { s = spot(pi, w, o.shrink, o.xs); if (s) hk = Math.max(o.shrink, Math.floor((Hh - s.y) / SNAP) * SNAP); }
      if (!s) continue;
      const F = normFrame({ ...rest, t, x: s.x, y: s.y, w, h: hk }, n, ids);
      n.pages[pi].fr.push(F);
      for (let x = s.x; x < s.x + w; x++) sky[pi][x] = s.y + hk + 2;
      return F;
    }
    throw new Error('The newspaper is full: it can have at most ' + MAX_PAGES + ' pages.');
  };
  put('mast', n.cols, 34 * Math.min(k, 1.3), {});
  const lead = arts.find(x => x.imp === 'lead') || arts[0], side = [];
  if (a.weather && typeof a.weather === 'object') side.push(['wx', 46, { city: S_(a.weather.city, 60), days: (Array.isArray(a.weather.days) ? a.weather.days : []).slice(0, 7).map(d => ({ d: S_(d && d.day, 20), i: ICON_AI[d && d.icon] || 'sun', hi: S_(d && d.high, 6), lo: S_(d && d.low, 6) })) }]);
  if (a.quote && typeof a.quote === 'object' && S_(a.quote.text, 600)) side.push(['quote', 42, { text: S_(a.quote.text, 600), who: S_(a.quote.by, 120) }]);
  if (a.fact_box && typeof a.fact_box === 'object') side.push(['box', 64, { head: S_(a.fact_box.title, 200), body: textToHtml(a.fact_box.text || '') }]);
  const mainW = side.length ? 4 : n.cols;
  if (lead) {
    if (lead.cap != null || lead.imp === 'lead') put('pic', mainW, 66 * k, { cap: lead.cap || '' }, { xs: [0] });
    const F = normFrame({ t: 'art', w: mainW, ...lead, c: mainW >= 6 ? 3 : 2, hs: mainW >= 6 ? 30 : 26 }, n, new Set());
    put('art', mainW, Math.min(Hh * 0.55, estH(n, F)), { ...lead, c: F.c, hs: F.hs }, { xs: [0], shrink: 60 });
  }
  for (const [t, hh, rest] of side) put(t, 2, hh * k, rest, { xs: [mainW] });
  for (const x of arts) {
    if (x === lead) continue;
    const w = x.imp === 'major' || (!x.imp && htmlText(x.body).length > 900) ? 3 : 2;
    if (x.cap != null) put('pic', w, 48 * k, { cap: x.cap });
    const F = normFrame({ t: 'art', w, ...x }, n, new Set());
    put('art', w, Math.min(Hh * 0.7, estH(n, F)), { ...x, c: F.c }, { shrink: 50 });
  }
  const last = n.pages.length - 1;
  if (a.comic_strip && typeof a.comic_strip === 'object') put('strip', n.cols, 62 * k, { head: S_(a.comic_strip.title, 120), pn: (Array.isArray(a.comic_strip.panels) ? a.comic_strip.panels : []).slice(0, 6).map(p => ({ text: S_(p && p.text, 300) })) }, { from: last });
  if (a.crossword && typeof a.crossword === 'object') {
    const b = cxBuild((Array.isArray(a.crossword.words) ? a.crossword.words : []).map(w => ({ a: w && w.answer, c: w && w.clue })), 13);
    if (!b.ws.length) throw new Error('The crossword needs words of at least two letters (words: [{ answer, clue }]).');
    put('cx', 4, Math.max(84, b.ch * 6 + 30) * k, { head: S_(a.crossword.title, 80) || T('תשבץ'), ws: b.ws }, { from: last });
  }
  if (a.ad && typeof a.ad === 'object') put('ad', 2, 52 * k, { head: S_(a.ad.title, 120), body: S_(a.ad.text, 600), price: S_(a.ad.price, 40), v: 2 }, { from: last });
  stretch(n);
  return JSON.stringify(n);
}
/* any article still too long once it is on screen goes on in a frame on the next page (part of making it, not a step) */
function settle() {
  if (!live()) return 0;
  let added = 0;
  for (let round = 0; round < 12; round++) {
    const over = [...new Set([...V.pages.querySelectorAll('.np-over')].map(e => e.dataset.over))];
    if (!over.length) break;
    let any = false;
    for (const id of over) if (contArticle(id, { quiet: true })) { added++; any = true; }
    stretch(N);
    render();
    if (!any) break;
  }
  if (added) changed();
  return added;
}
const noEmpty = o => { for (const k of Object.keys(o)) if (o[k] === '' || o[k] == null || (Array.isArray(o[k]) && !o[k].length)) delete o[k]; return o; };
/* the newspaper as Claude reads it: every page's frames with where they stand and what they say */
function aiInfo() {
  const over = new Set(V.pages ? [...V.pages.querySelectorAll('.np-over')].map(e => e.dataset.over) : []);
  return { name: N.name, tagline: N.tag, issue: N.issue, date: N.date, hebrew_date: N.hdate, price: N.price, next_issue: N.next, has_logo: N.logo ? true : undefined,
    style: N.look, styles: LOOK_KEYS.join(', '), size: N.size, sizes: Object.keys(SIZES).join(', '),
    paper: N.paper || 'white', page_border: N.pb || 'none', page_numbers: ({ '': 'center', end: 'side' })[N.pnum || ''] || N.pnum,
    direction: N.dir === 'rtl' ? 'right_to_left' : 'left_to_right', columns: N.cols, page_height_mm: Math.round(grid(N).H),
    pages: N.pages.map((P, i) => ({ page: i + 1, section: P.sec, frames: P.fr.map(F => {
      const o = { id: F.id, kind: AI_KINDS[F.t], column: F.x + 1, width_columns: F.w, top_mm: Math.round(F.y), height_mm: Math.round(F.h) };
      if (F.t === 'art') Object.assign(o, { kicker: F.kick, headline: F.head, subheadline: F.sub, byline: F.by, text: htmlText(F.body), text_columns: F.c, continues_in: F.nx, too_long: over.has(F.id) || undefined });
      else if (F.t === 'cont') Object.assign(o, { continues_article: F.of, text_columns: F.c, continues_in: F.nx });
      else if (F.t === 'pic') Object.assign(o, { caption: F.cap, credit: F.credit, has_picture: !!F.src });
      else if (F.t === 'gal') Object.assign(o, { caption: F.cap, credit: F.credit, pictures: F.ims.length, with_picture: F.ims.filter(p => p.src).length });
      else if (F.t === 'quote') Object.assign(o, { text: F.text, by: F.who });
      else if (F.t === 'box') Object.assign(o, { title: F.head, text: htmlText(F.body) });
      else if (F.t === 'wx') Object.assign(o, { city: F.city, days: F.days.map(d => ({ day: d.d, icon: ICON_NAME[d.i], high: d.hi, low: d.lo })) });
      else if (F.t === 'cx') Object.assign(o, { title: F.head, words: F.ws.map(w => ({ answer: w.a, clue: w.c, direction: w.d === 'a' ? 'across' : 'down' })), show_answers: F.sol });
      else if (F.t === 'strip') Object.assign(o, { title: F.head, panels: F.pn.map(p => ({ text: p.text, has_picture: !!p.src })) });
      else if (F.t === 'ad') Object.assign(o, { title: F.head, text: F.body, price: F.price, has_picture: !!F.src });
      else if (SEC[F.t]) Object.assign(o, SEC[F.t].info(F));
      if (F.lk) o.locked = true;
      if (F.st) o.frame_style = noEmpty({ border: F.st.bd, background: F.st.bg, rounded: F.st.rd, shadow: F.st.sh, padding_mm: F.st.pd });
      if (F.t === 'art') { const ts = noEmpty({ text_align: ({ s: 'start', c: 'center' })[F.al], text_size: F.fs, line_spacing: F.lh, drop_cap: F.dc, column_rules: F.cr === false ? false : undefined, headline_color: F.hc, headline_centered: F.ha === 'c' || undefined, kicker_style: F.ks }); if (Object.keys(ts).length) o.text_style = ts; }
      if (F.t === 'pic' || F.t === 'gal') Object.assign(o, noEmpty({ picture_filter: F.flt, picture_position: ({ t: 'top', b: 'bottom', s: 'start', e: 'end' })[F.pos], caption_on_picture: F.ov }));
      return noEmpty(o);
    }) })) };
}
/* where a frame stands, from Claude's words: page, column, width_columns, top_mm, height_mm (each one optional) */
function aiPlace(F, x, pi0) {
  const g = grid(N), m = index(N), cur = m.get(F.id);
  if (x.width_columns != null) F.w = Math.round(num(x.width_columns, 1, N.cols, F.w));
  if (x.column != null) F.x = Math.round(num(x.column, 1, N.cols, 1)) - 1;
  F.x = clamp(F.x, 0, N.cols - F.w);
  if (x.height_mm != null) F.h = num(x.height_mm, minH(F), g.H, F.h);
  if (x.top_mm != null) F.y = num(x.top_mm, 0, g.H, 0);
  F.y = clamp(F.y, 0, g.H - F.h);
  const pi = x.page != null ? Math.round(num(x.page, 1, N.pages.length, 1)) - 1 : pi0;
  if (cur && pi != null && pi !== cur.pi) { cur.P.fr = cur.P.fr.filter(G => G !== F); N.pages[pi].fr.push(F); }
  return pi != null ? pi : cur && cur.pi;
}
const placed = x => ['page', 'column', 'width_columns', 'top_mm', 'height_mm'].some(k => x[k] != null);
/* what Claude writes into a frame of each kind */
function aiFill(F, x) {
  const has = k => x[k] != null, s = (k, max) => S_(x[k], max);
  if (has('text_columns') && (F.t === 'art' || F.t === 'cont')) F.c = Math.round(num(x.text_columns, 1, 4, F.c));
  switch (F.t) {
    case 'mast': break;
    case 'art':
      if (has('kicker')) F.kick = s('kicker', 80); if (has('headline')) F.head = s('headline', 300); if (has('subheadline')) F.sub = s('subheadline', 400);
      if (has('byline')) F.by = s('byline', 120); if (has('text')) F.body = textToHtml(x.text); if (has('headline_size')) F.hs = num(x.headline_size, 8, 120, headSize(F, N));
      break;
    case 'pic': case 'gal': if (has('caption')) F.cap = s('caption', 400); if (has('credit')) F.credit = s('credit', 120); break;
    case 'quote': if (has('text')) F.text = s('text', 600); if (has('by')) F.who = s('by', 120); break;
    case 'box': if (has('title')) F.head = s('title', 200); if (has('text')) F.body = textToHtml(x.text); break;
    case 'wx':
      if (has('city')) F.city = s('city', 60);
      if (Array.isArray(x.days) && x.days.length) F.days = x.days.slice(0, 7).map(d => ({ d: S_(d && d.day, 20), i: ICON_AI[d && d.icon] || 'sun', hi: S_(d && d.high, 6), lo: S_(d && d.low, 6) }));
      break;
    case 'cx':
      if (has('title')) F.head = s('title', 80);
      if (Array.isArray(x.words)) { const left = cxApply(F, x.words.map(w => ({ a: w && w.answer, c: w && w.clue }))); if (!F.ws.length) throw new Error('none of the words could be placed (each needs at least two letters)'); if (left.length) F.left = left.map(w => w.a); }
      if (has('show_answers')) F.sol = !!x.show_answers;
      break;
    case 'strip':
      if (has('title')) F.head = s('title', 120);
      if (Array.isArray(x.panels) && x.panels.length) F.pn = x.panels.slice(0, 6).map((p, i) => ({ src: (F.pn[i] && F.pn[i].src) || '', text: S_(p && p.text, 300) }));
      while (F.pn.length < 2) F.pn.push({ src: '', text: '' });
      break;
    case 'ad': if (has('title')) F.head = s('title', 120); if (has('text')) F.body = s('text', 600); if (has('price')) F.price = s('price', 40); break;
    default: if (FILL[F.t]) FILL[F.t](F, x);
  }
}
const lines = v => (Array.isArray(v) ? v : String(v == null ? '' : v).split(/\n+/)).map(t => S_(t, 400)).filter(Boolean);
const rowsFrom = (arr, map, L) => rowsOf((Array.isArray(arr) ? arr : []).map(o => map(o && typeof o === 'object' ? o : {})), L);
const numText = (v, lo, hi) => String(Math.round(num(v, lo, hi, 0)));
const FILL = {
  su: (F, x) => {
    if (x.title != null) F.head = S_(x.title, 80);
    if (x.level != null) { const l = { easy: 1, medium: 2, hard: 3 }[x.level]; if (!l) throw new Error('level must be easy, medium or hard'); F.lvl = l; Object.assign(F, suMake(l)); F.sol = false; }
    if (x.show_answers != null) F.sol = !!x.show_answers;
  },
  wsr: (F, x) => {
    if (x.title != null) F.head = S_(x.title, 80);
    if (x.hidden_words != null) { const w = lines(x.hidden_words).map(t => t.slice(0, 20)).slice(0, 16); if (!w.some(t => [...cxNorm(t)].length >= 2)) throw new Error('hidden_words needs words of at least two letters'); const left = wsApply(F, w); if (left.length) F.left = left; }
    if (x.show_answers != null) F.sol = !!x.show_answers;
  },
  rdl: (F, x) => { if (x.title != null) F.head = S_(x.title, 80); if (x.question != null) F.q = S_(x.question, 600); if (x.answer != null) F.a = S_(x.answer, 300); },
  jk: (F, x) => { if (x.title != null) F.head = S_(x.title, 80); if (x.text != null) F.body = textToHtml(x.text); },
  pl: (F, x) => { if (x.question != null) F.head = S_(x.question, 200); if (x.options != null) F.opts = rowsFrom(x.options, o => ({ t: S_(o.text, 80), v: numText(o.votes, 0, 1e9) }), SEC.pl.list); },
  bc: (F, x) => { if (x.title != null) F.head = S_(x.title, 120); if (x.bars != null) F.rows = rowsFrom(x.bars, o => ({ t: S_(o.label, 40), v: String(num(o.value, -1e9, 1e9, 0)) }), SEC.bc.list); },
  lg: (F, x) => { if (x.title != null) F.head = S_(x.title, 120); if (x.teams != null) F.rows = rowsFrom(x.teams, o => ({ n: S_(o.team, 40), w: numText(o.wins, 0, 999), d: numText(o.draws, 0, 999), l: numText(o.losses, 0, 999) }), SEC.lg.list); },
  brk: (F, x) => { if (x.label != null) F.tag = S_(x.label, 30); if (x.text != null) F.text = S_(x.text, 300); },
  stk: (F, x) => { if (x.text != null) F.text = S_(x.text, 30); },
  toc: (F, x) => { if (x.title != null) F.head = S_(x.title, 80); },
  cd: (F, x) => { if (x.what != null) F.what = S_(x.what, 120); if (x.date != null) { if (!/^\d{4}-\d{2}-\d{2}$/.test(x.date)) throw new Error('a countdown\'s date looks like 2027-06-30'); F.date = x.date; } },
  iv: (F, x) => { if (x.title != null) F.head = S_(x.title, 200); if (x.intro != null) F.who = S_(x.intro, 300); if (x.questions != null) F.rows = rowsFrom(x.questions, o => ({ q: S_(o.question, 300), a: S_(o.answer, 1500) }), SEC.iv.list); },
  rc: (F, x) => { if (x.title != null) F.head = S_(x.title, 120); if (x.info != null) F.meta = S_(x.info, 120); if (x.ingredients != null) F.ing = htmlList(lines(x.ingredients), 3000); if (x.steps != null) F.steps = htmlList(lines(x.steps)); },
  scr: (F, x) => { if (x.title != null) F.head = S_(x.title, 80); if (x.games != null) F.rows = rowsFrom(x.games, o => ({ a: S_(o.home, 40), x: S_(o.home_score, 4), y: S_(o.away_score, 4), b: S_(o.away, 40) }), SEC.scr.list); },
  tl: (F, x) => { if (x.title != null) F.head = S_(x.title, 120); if (x.events != null) F.rows = rowsFrom(x.events, o => ({ d: S_(o.when, 40), t: S_(o.what, 400) }), SEC.tl.list); },
  ev: (F, x) => { if (x.title != null) F.head = S_(x.title, 120); if (x.events != null) F.rows = rowsFrom(x.events, o => ({ d: S_(o.when, 40), t: S_(o.what, 200), p: S_(o.where, 80) }), SEC.ev.list); },
  cl: (F, x) => { if (x.title != null) F.head = S_(x.title, 120); if (x.ads != null) F.rows = rowsFrom(x.ads, o => ({ t: S_(o.title, 60), b: S_(o.text, 300), c: S_(o.contact, 80) }), SEC.cl.list); },
  cpn: (F, x) => { if (x.title != null) F.head = S_(x.title, 60); if (x.text != null) F.text = S_(x.text, 200); if (x.code != null) F.code = S_(x.code, 30); },
  cg: (F, x) => { if (x.title != null) F.head = S_(x.title, 120); if (x.greetings != null) F.rows = rowsFrom(x.greetings, o => ({ to: S_(o.to, 60), t: S_(o.text, 400) }), SEC.cg.list); },
  edn: (F, x) => { if (x.title != null) F.head = S_(x.title, 80); if (x.text != null) F.body = textToHtml(x.text); if (x.signature != null) F.sig = S_(x.signature, 120); },
  zod: (F, x) => {
    if (x.title != null) F.head = S_(x.title, 80);
    if (Array.isArray(x.signs)) x.signs.forEach((o, i) => { const j = o && o.sign ? ZOD_AI.indexOf(String(o.sign).toLowerCase()) : i; if (j < 0 || j > 11) throw new Error('a sign is one of ' + ZOD_AI.join(', ')); F.rows[j].t = S_(o && o.text, 300); });
  },
  big: (F, x) => { if (x.number != null) F.num = S_(x.number, 16); if (x.text != null) F.text = S_(x.text, 200); },
  ba: (F, x) => { if (x.title != null) F.head = S_(x.title, 120); if (x.caption != null) F.cap = S_(x.caption, 400); if (Array.isArray(x.labels)) x.labels.slice(0, 2).forEach((t, i) => { F.ims[i].t = S_(t, 30); }); },
  qr: (F, x) => { if (x.url != null) F.url = S_(x.url, 300); if (x.caption != null) F.cap = S_(x.caption, 120); },
  drw: (F, x) => { if (x.title != null) F.head = S_(x.title, 80); if (x.by != null) F.name = S_(x.by, 60); if (x.age != null) F.age = S_(x.age, 20); },
  note: (F, x) => { if (x.text != null) F.text = S_(x.text, 600); },
};
/* a frame's look, its article's text and title, and its picture, from Claude's words (set_frame_style) */
function aiStyle(F, x) {
  const one = (v, map, what) => { if (!(v in map)) throw new Error(`${what} must be one of ${Object.keys(map).join(', ')}`); return map[v]; };
  const St = { ...(F.st || {}) };
  if (x.border != null) { const v = one(x.border, { default: '', none: 'none', thin: 'thin', thick: 'thick', double: 'double', dashed: 'dashed' }, 'border'); if (v) St.bd = v; else delete St.bd; }
  if (x.background != null) { if (!x.background) delete St.bg; else if (okColor(x.background)) St.bg = x.background.toLowerCase(); else throw new Error('background is a color like #ffe3e3, or "" for none'); }
  if (x.rounded != null) { if (x.rounded) St.rd = true; else delete St.rd; }
  if (x.shadow != null) { if (x.shadow) St.sh = true; else delete St.sh; }
  if (x.padding_mm !== undefined) { if (x.padding_mm == null) delete St.pd; else St.pd = Math.round(num(x.padding_mm, 0, 8, 2)); }
  if (F.t !== 'rule') { if (Object.keys(St).length) F.st = St; else delete F.st; }
  if (x.locked != null) { if (x.locked) F.lk = true; else delete F.lk; }
  const A = artOfFrame(F), flag = (o, k, on) => { if (on) o[k] = true; else delete o[k]; };
  if (A) {
    if (x.text_align != null) { const v = one(x.text_align, { justify: '', start: 's', center: 'c' }, 'text_align'); if (v) A.al = v; else delete A.al; }
    if (x.text_size != null) { const v = Math.round(num(x.text_size, 6, 16, BODY_PT) * 2) / 2; if (v === BODY_PT) delete A.fs; else A.fs = v; }
    if (x.line_spacing != null) { const v = num(x.line_spacing, 1, 2.2, 1.32); if (Math.abs(v - 1.32) < 0.01) delete A.lh; else A.lh = v; }
    if (x.drop_cap != null) flag(A, 'dc', x.drop_cap);
    if (x.column_rules != null) { if (x.column_rules) delete A.cr; else A.cr = false; }
    if (x.headline_color != null) { if (!x.headline_color) delete A.hc; else if (okColor(x.headline_color)) A.hc = x.headline_color.toLowerCase(); else throw new Error('headline_color is a color like #c62828, or "" for black'); }
    if (x.headline_centered != null) { if (x.headline_centered) A.ha = 'c'; else delete A.ha; }
    if (x.kicker_style != null) { const v = one(x.kicker_style, { default: '', pill: 'pill', bar: 'bar', line: 'line' }, 'kicker_style'); if (v) A.ks = v; else delete A.ks; }
  }
  if (F.t === 'pic' || F.t === 'gal') {
    if (x.picture_filter != null) { const v = one(x.picture_filter, { color: '', bw: 'bw', sepia: 'sepia' }, 'picture_filter'); if (v) F.flt = v; else delete F.flt; }
    if (F.t === 'pic' && x.picture_position != null) { const v = one(x.picture_position, { center: '', top: 't', bottom: 'b', start: 's', end: 'e' }, 'picture_position'); if (v) F.pos = v; else delete F.pos; }
    if (F.t === 'pic' && x.caption_on_picture != null) flag(F, 'ov', x.caption_on_picture);
  }
}
/* the newspaper's paper, page border, numbers, columns, a page's section, the next issue, price and Hebrew date (set_page) */
function aiPage(x) {
  const one = (v, map, what) => { if (!(v in map)) throw new Error(`${what} must be one of ${Object.keys(map).join(', ')}`); return map[v]; };
  const put = (k, v) => { if (v) N[k] = v; else delete N[k]; };
  if (x.paper != null) put('paper', one(x.paper, { white: '', cream: 'cream', old: 'old', gray: 'gray' }, 'paper'));
  if (x.page_border != null) put('pb', one(x.page_border, { none: '', thin: 'thin', double: 'double', dots: 'dots' }, 'page_border'));
  if (x.page_numbers != null) put('pnum', one(x.page_numbers, { center: '', dash: 'dash', word: 'word', side: 'end', none: 'none' }, 'page_numbers'));
  if (x.columns != null) colsTo(N, x.columns);
  if (x.next_issue != null) put('next', S_(x.next_issue, 200));
  if (x.price != null) put('price', S_(x.price, 60));
  if (x.hebrew_date != null) put('hdate', x.hebrew_date ? hebDate(new Date()) : '');
  if (x.section != null) {
    if (x.page == null) throw new Error('section needs the page it belongs to');
    const P = N.pages[Math.round(num(x.page, 1, N.pages.length, 1)) - 1], v = S_(x.section, 40);
    if (v) P.sec = v; else delete P.sec;
  }
}
function aiAct(x) {
  const act = x.action, m = () => index(N), get = id => { const it = m().get(String(id || '')); if (!it) throw new Error(`there is no frame with id "${id}"`); return it; };
  switch (act) {
    case 'set_masthead':
      for (const [k, f, max] of [['name', 'name', 120], ['tagline', 'tag', 200], ['issue', 'issue', 60], ['date', 'date', 60]]) if (x[k] != null) N[f] = S_(x[k], max);
      return { action: act };
    case 'set_style':
      if (x.style != null) { if (!LOOKS[x.style]) throw new Error(`style must be one of ${LOOK_KEYS.join(', ')}`); N.look = x.style; }
      if (x.direction != null) N.dir = /^(rtl|right_to_left)$/.test(x.direction) ? 'rtl' : 'ltr';
      if (x.size != null && SIZES[x.size] && x.size !== N.size) resizeTo(N, x.size);
      return { action: act };
    case 'add_page': {
      if (N.pages.length >= MAX_PAGES) throw new Error(`a newspaper has at most ${MAX_PAGES} pages`);
      const after = x.after != null ? Math.round(num(x.after, 0, N.pages.length, N.pages.length)) : N.pages.length;
      N.pages.splice(after, 0, { id: uid(), fr: [] });
      return { action: act, page: after + 1 };
    }
    case 'delete_page': {
      if (N.pages.length < 2) throw new Error('a newspaper keeps at least one page');
      const i = Math.round(num(x.page, 1, N.pages.length, 0)) - 1;
      if (i < 0) throw new Error('page is needed');
      N.pages.splice(i, 1);
      return { action: act, page: i + 1 };
    }
    case 'add_article': case 'add_frame': {
      const t = act === 'add_article' ? 'art' : FROM_AI[x.kind];
      if (!t || t === 'cont' || t === 'mast' && N.pages.some(P => P.fr.some(F => F.t === 'mast'))) throw new Error(`kind must be one of ${Object.values(AI_KINDS).filter(k => k !== 'continuation' && k !== 'masthead').join(', ')}`);
      const F = newFrame(t);
      aiFill(F, x);
      if (t === 'art' && x.text_columns == null) F.c = textCols(null, F.w);
      let pi;
      const want = x.page != null ? Math.round(num(x.page, 1, N.pages.length, 1)) - 1 : 0;
      if (x.column != null || x.top_mm != null) { N.pages[want].fr.push(F); pi = aiPlace(F, x, want); }
      else {   // only a page, a width or a height: the first free place from that page on
        if (x.width_columns != null) F.w = Math.round(num(x.width_columns, 1, N.cols, F.w));
        if (x.height_mm != null) F.h = num(x.height_mm, minH(F), grid(N).H, F.h);
        else if (t === 'art') F.h = Math.min(grid(N).H * 0.7, Math.max(50, estH(N, F)));
        const p = findPlace(F.w, F.h, want);
        if (!p) throw new Error('there is no room for it');
        Object.assign(F, { x: p.x, y: p.y, h: p.h }); N.pages[p.pi].fr.push(F); pi = p.pi;
      }
      return { action: act, id: F.id, page: pi + 1, ...(F.left ? { words_left_out: F.left } : {}) };
    }
    case 'edit_frame': { const it = get(x.id); aiFill(it.F, x); const r = { action: act, id: it.F.id, ...(it.F.left ? { words_left_out: it.F.left } : {}) }; delete it.F.left; return r; }
    case 'move_frame': { const it = get(x.id); const pi = aiPlace(it.F, x, it.pi); return { action: act, id: it.F.id, page: pi + 1 }; }
    case 'delete_frame': {
      const it = get(x.id), F = it.F, mm = m();
      if (F.t === 'art') for (const C of chainOf(N, F, mm).slice(1)) { const c = mm.get(C.id); c.P.fr = c.P.fr.filter(G => G !== C); }
      if (F.t === 'cont') for (const { F: G } of mm.values()) if (G.nx === F.id) { if (F.nx) G.nx = F.nx; else delete G.nx; }
      it.P.fr = it.P.fr.filter(G => G !== F);
      return { action: act, id: F.id };
    }
    case 'continue_article': {
      const it = get(x.id);
      if (it.F.t !== 'art') throw new Error('only an article can go on in another frame');
      const C = contArticle(it.F.id, { quiet: true });
      if (!C) throw new Error('there is no room for another page');
      if (placed(x)) aiPlace(C, x, at(C.id).pi);
      return { action: act, id: C.id, page: at(C.id).pi + 1 };
    }
    case 'set_frame_style': { const it = get(x.id); aiStyle(it.F, x); return { action: act, id: it.F.id }; }
    case 'set_page': aiPage(x); return { action: act };
    case 'arrange_page': {
      const pi = Math.round(num(x.page, 1, N.pages.length, 0)) - 1;
      if (pi < 0) throw new Error('page is needed');
      const moved = arrangePage(pi);
      return { action: act, page: pi + 1, ...(moved ? { frames_moved_to_later_pages: moved } : {}) };
    }
    case 'set_crossword': {
      const it = get(x.id);
      if (it.F.t !== 'cx') throw new Error('that frame is not a crossword');
      aiFill(it.F, x);
      const r = { action: act, id: it.F.id, ...(it.F.left ? { words_left_out: it.F.left } : {}) };
      delete it.F.left;
      return r;
    }
  }
  throw new Error('unknown action');
}
function aiEdit(a = {}) {
  if (!N) throw new Error('No newspaper is open.');
  const acts = Array.isArray(a.actions) ? a.actions : [];
  if (!acts.length) throw new Error('actions is empty: nothing to do.');
  if (acts.length > 100) throw new Error('At most 100 actions at a time.');
  endTyping();
  const before = clone(N), keep = N, done = [];
  N = clone(N);
  try {
    acts.forEach((x, i) => { try { done.push(aiAct(x && typeof x === 'object' ? x : {})); } catch (e) { throw new Error(`Action ${i + 1} (${x && x.action}): ${e.message}`); } });
    for (const P of N.pages) for (const F of P.fr) delete F.left;
    fixChains(N);
    clampGeom(N);
  } catch (e) { N = keep; throw new Error(e.message + ' Nothing was changed.'); }
  if (SEL && !at(SEL)) SEL = null;
  commit(before);
  render();
  ribbonUI();
  if (a.settle !== false) settle();
  return { done, ...aiInfo() };
}
async function aiLook({ page: p, max = 1024 } = {}) {
  if (!N) throw new Error('No newspaper is open.');
  const i = p == null ? PG : clamp(Math.round(+p) - 1, 0, N.pages.length - 1);
  const n = clone(N), z = SIZES[n.size] || SIZES.a4, host = await offscreen(n);
  try {
    const k = clamp(Math.round(+max) || 1024, 256, 2048) / (z.h * MM);
    const cv = await pageCanvas(host, n, i, k), url = cv.toDataURL('image/jpeg', 0.86);
    freeCv(cv);
    return { data: url.slice(url.indexOf(',') + 1), mimeType: 'image/jpeg' };
  } finally { host.remove(); }
}

window.INK_NEWS = {
  load, unload: reset, replace, preview, chooser, flush, body,
  text: html => textOf(norm(html)), meta: html => ({ pages: norm(html).pages.length }),
  norm: html => JSON.stringify(norm(html)), blank: (k, o) => JSON.stringify(fromTemplate(k, o)),
  pdf, print, pngs: () => pngDialog(),
  key: onKey, esc: onEsc, stat, image,
  ready: cur => !!N && LOADED === cur, count: () => N ? N.pages.length : 0,
  // what is on screen, read only (for checking it from outside)
  peek: () => N && { sel: SEL, pg: PG, undo: UNDO.length, redo: REDO.length, typing: !!TYPING, over: V.pages ? [...V.pages.querySelectorAll('.np-over')].map(e => e.dataset.over) : [], n: JSON.parse(JSON.stringify(N)) },
  ai: { blank: aiBlank, info: () => aiInfo(), edit: aiEdit, look: aiLook, settle },
  _t: { cxBuild, cxNorm, norm, fromTemplate, cleanHtml, textToHtml, joinParts, storyOffset, posAt, pageCanvas, offscreen, suCount, wsOk, tocRows, gematria, hebDate, bookletHtml, findAll, checkList,
    printBooklet: async () => { BOOKLET = true; return print(); },
    // would the frame's words fit at height hh (it goes back to its own height after)
    fitsAt: (id, hh) => { const it = at(id), el = frameEl(id); if (!it || !el) return null; const r = fitsAt(it.F, el, hh, index(N)); fitsAt(it.F, el, it.F.h, index(N)); return r; } },
};

// ==NEWS-END==
})();
