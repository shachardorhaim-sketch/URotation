// ============================================================
//  URotation — תמונות לשאלוני הטריוויה
//  כל שאלון מקבל ציור משלו, מצויר בקוד (SVG), בגודל 320×180.
//  trivia.js משתמש בזה לכרטיס ולפס שבראש השאלון.
// ============================================================
(function () {
  // מספרים "אקראיים" קבועים, כדי שהכוכבים והבועות יהיו תמיד באותו מקום
  function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function dots(seed, n, x0, y0, w, h, rMin, rMax, fill, op) {
    const r = rnd(seed); let out = '';
    for (let i = 0; i < n; i++) {
      out += '<circle cx="' + (x0 + r() * w).toFixed(1) + '" cy="' + (y0 + r() * h).toFixed(1) + '" r="' + (rMin + r() * (rMax - rMin)).toFixed(2) +
        '" fill="' + fill + '" opacity="' + (op * (0.45 + r() * 0.55)).toFixed(2) + '"/>';
    }
    return out;
  }
  const svg = (id, body) =>
    '<svg class="tq-art" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
    body.replace(/#\$/g, '#' + id + '-').replace(/\$/g, id + '-') + '</svg>';
  const sky = (a, b, c) => '<defs><linearGradient id="$sky" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="' + a + '"/>' +
    (c ? '<stop offset=".6" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/>' : '<stop offset="1" stop-color="' + b + '"/>') +
    '</linearGradient></defs><rect width="320" height="180" fill="url(#$sky)"/>';
  const glow = (cx, cy, r, color, op) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + color + '" opacity="' + op + '" filter="url(#$blur)"/>';
  const blurDef = d => '<defs><filter id="$blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="' + d + '"/></filter></defs>';

  const ART = {
    // 🚀 חלל: כוכבים, כוכב לכת עם טבעת, ירח וחללית
    space: svg('space',
      sky('#0d0a2b', '#2a1a78', '#5b3fd0') + blurDef(14) +
      glow(70, 150, 70, '#a78bfa', 0.45) + glow(270, 40, 40, '#fde68a', 0.25) +
      dots(7, 70, 0, 0, 320, 180, 0.4, 1.6, '#ffffff', 1) +
      // שביט
      '<path d="M40 30 L92 52" stroke="#c4b5fd" stroke-width="2" stroke-linecap="round" opacity=".55"/><circle cx="94" cy="53" r="2.6" fill="#fff"/>' +
      // ירח
      '<circle cx="268" cy="40" r="20" fill="#fef3c7"/><circle cx="276" cy="34" r="18" fill="#2a1a78" opacity=".92"/>' +
      // כוכב לכת עם טבעת
      '<defs><radialGradient id="$pl" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffd6a5"/><stop offset=".55" stop-color="#ff8fab"/><stop offset="1" stop-color="#7c3aed"/></radialGradient></defs>' +
      '<defs><clipPath id="$front"><rect x="-20" y="140" width="200" height="40"/></clipPath></defs>' +
      '<ellipse cx="68" cy="140" rx="74" ry="16" fill="none" stroke="#fde68a" stroke-width="5" opacity=".5" transform="rotate(-14 68 140)"/>' +
      '<circle cx="68" cy="140" r="44" fill="url(#$pl)"/>' +
      '<path d="M30 128 Q68 118 106 132" stroke="#fff" stroke-width="5" fill="none" opacity=".18"/><path d="M28 148 Q70 140 110 152" stroke="#4c1d95" stroke-width="6" fill="none" opacity=".18"/>' +
      '<g transform="rotate(-14 68 140)" clip-path="url(#$front)"><ellipse cx="68" cy="140" rx="74" ry="16" fill="none" stroke="#fde68a" stroke-width="5" opacity=".95"/></g>' +
      // חללית
      '<g transform="translate(206 92) rotate(38)">' +
        '<path d="M-7 30 Q0 74 7 30 Z" fill="#fb923c"/><path d="M-4 30 Q0 56 4 30 Z" fill="#fde047"/>' +
        '<path d="M-11 12 L-25 34 L-10 30 Z" fill="#f43f5e"/><path d="M11 12 L25 34 L10 30 Z" fill="#f43f5e"/>' +
        '<path d="M0 -42 C17 -26 16 12 11 30 L-11 30 C-16 12 -17 -26 0 -42 Z" fill="#f8fafc"/>' +
        '<path d="M0 -42 C17 -26 16 12 11 30 L4 30 C8 10 8 -24 0 -42 Z" fill="#cbd5e1"/>' +
        '<path d="M0 -42 C7 -36 10 -30 12 -24 L-12 -24 C-10 -30 -7 -36 0 -42 Z" fill="#f43f5e"/>' +
        '<circle cx="0" cy="-6" r="7.5" fill="#38bdf8" stroke="#334155" stroke-width="3"/><circle cx="-2.5" cy="-8.5" r="2.2" fill="#fff" opacity=".8"/>' +
      '</g>' +
      '<path d="M150 150 Q170 140 182 126" stroke="#fff" stroke-width="2" fill="none" opacity=".25" stroke-dasharray="3 6"/>'),

    // 🐾 בעלי חיים: סוואנה, עץ שיטה, ג'ירפה וציפורים
    animals: svg('animals',
      sky('#bbf7d0', '#4ade80', '#15803d') + blurDef(12) +
      glow(250, 52, 34, '#fef9c3', 0.9) + '<circle cx="250" cy="52" r="20" fill="#fef08a"/>' +
      '<path d="M60 40 q6 -6 12 0 q6 -6 12 0" stroke="#14532d" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M96 28 q4 -4 8 0 q4 -4 8 0" stroke="#14532d" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
      '<path d="M0 132 Q70 104 150 124 T320 116 V180 H0 Z" fill="#16a34a"/>' +
      // עץ שיטה
      '<path d="M252 128 L256 82 L260 128 Z" fill="#3f2a14"/><path d="M256 92 L236 78 M256 96 L276 80" stroke="#3f2a14" stroke-width="4" stroke-linecap="round"/>' +
      '<ellipse cx="256" cy="74" rx="46" ry="11" fill="#166534"/><ellipse cx="240" cy="70" rx="24" ry="8" fill="#15803d"/><ellipse cx="276" cy="71" rx="22" ry="7" fill="#15803d"/>' +
      // ג'ירפה
      '<g fill="#f59e0b">' +
        '<rect x="96" y="118" width="6" height="36" rx="3"/><rect x="108" y="120" width="6" height="34" rx="3"/><rect x="134" y="118" width="6" height="36" rx="3"/><rect x="144" y="116" width="6" height="38" rx="3"/>' +
        '<ellipse cx="122" cy="112" rx="32" ry="16"/>' +
        '<path d="M140 104 L162 46 L174 50 L154 110 Z"/>' +
        '<ellipse cx="174" cy="44" rx="15" ry="8" transform="rotate(18 174 44)"/>' +
        '<path d="M98 108 Q84 118 86 132" stroke="#f59e0b" stroke-width="3" fill="none"/>' +
      '</g>' +
      '<g fill="#92400e" opacity=".85">' +
        '<circle cx="110" cy="108" r="5"/><circle cx="126" cy="104" r="4"/><circle cx="138" cy="114" r="4.5"/><circle cx="118" cy="118" r="4"/><circle cx="102" cy="117" r="3"/>' +
        '<circle cx="152" cy="92" r="3.5"/><circle cx="157" cy="76" r="3"/><circle cx="162" cy="62" r="2.6"/>' +
        '<rect x="165" y="30" width="2.5" height="8" rx="1.2"/><rect x="171" y="30" width="2.5" height="8" rx="1.2"/>' +
      '</g>' +
      '<circle cx="178" cy="42" r="1.8" fill="#1c1917"/>' +
      '<path d="M0 156 Q90 140 180 154 T320 148 V180 H0 Z" fill="#15803d"/>' +
      // עקבות
      '<g fill="#14532d" opacity=".55"><ellipse cx="34" cy="166" rx="5" ry="4"/><circle cx="29" cy="160" r="1.8"/><circle cx="34" cy="158.5" r="1.8"/><circle cx="39" cy="160" r="1.8"/>' +
      '<ellipse cx="58" cy="172" rx="5" ry="4"/><circle cx="53" cy="166" r="1.8"/><circle cx="58" cy="164.5" r="1.8"/><circle cx="63" cy="166" r="1.8"/></g>'),

    // 🫀 גוף האדם: לב, קו דופק וסליל DNA
    body: svg('body',
      sky('#3b0a12', '#9f1239', '#ef4444') + blurDef(16) +
      dots(31, 26, 0, 0, 320, 180, 2, 7, '#fecdd3', 0.22) +
      // DNA
      (function () {
        let a = '', b = '', rungs = '';
        for (let y = -10; y <= 190; y += 4) {
          const x1 = 44 + Math.sin(y / 18) * 18, x2 = 44 - Math.sin(y / 18) * 18;
          a += (y === -10 ? 'M' : 'L') + x1.toFixed(1) + ' ' + y; b += (y === -10 ? 'M' : 'L') + x2.toFixed(1) + ' ' + y;
          if (y % 12 === 2) rungs += '<line x1="' + x1.toFixed(1) + '" y1="' + y + '" x2="' + x2.toFixed(1) + '" y2="' + y + '"/>';
        }
        return '<g opacity=".55"><g stroke="#fda4af" stroke-width="2.4">' + rungs + '</g><path d="' + a + '" stroke="#fff1f2" stroke-width="3.5" fill="none"/><path d="' + b + '" stroke="#fb7185" stroke-width="3.5" fill="none"/></g>';
      })() +
      glow(172, 92, 56, '#fb7185', 0.6) +
      // לב
      '<defs><radialGradient id="$h" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#ffe4e6"/><stop offset=".35" stop-color="#fb7185"/><stop offset="1" stop-color="#be123c"/></radialGradient></defs>' +
      '<path d="M172 146 C122 116 104 86 116 64 C128 42 158 46 172 68 C186 46 216 42 228 64 C240 86 222 116 172 146 Z" fill="url(#$h)"/>' +
      '<path d="M134 66 Q140 54 152 56" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/>' +
      // קו דופק
      '<path d="M0 100 H96 L106 100 L114 76 L124 124 L134 60 L144 112 L152 100 H210 L218 100 L224 88 L230 108 L236 100 H320" stroke="#fff" stroke-width="3.2" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity=".92"/>' +
      '<circle cx="298" cy="100" r="4" fill="#fff"/>' + glow(298, 100, 10, '#fff', 0.6)),

    // 🏛️ בירות העולם: קו רקיע של עיר עם בניין כיפה וסיכה על המפה
    capitals: svg('capitals',
      sky('#fde68a', '#f59e0b', '#9a3412') + blurDef(14) +
      glow(160, 112, 70, '#fff7ed', 0.75) + '<circle cx="160" cy="112" r="40" fill="#fffbeb" opacity=".9"/>' +
      '<g fill="#fff7ed" opacity=".6"><ellipse cx="60" cy="40" rx="26" ry="6"/><ellipse cx="80" cy="34" rx="16" ry="6"/><ellipse cx="262" cy="52" rx="30" ry="6"/></g>' +
      // רקיע רחוק
      '<g fill="#c2410c" opacity=".55"><rect x="0" y="104" width="22" height="80"/><rect x="26" y="88" width="18" height="96"/><rect x="48" y="112" width="26" height="70"/><rect x="230" y="96" width="20" height="90"/><rect x="254" y="110" width="30" height="70"/><rect x="288" y="84" width="16" height="100"/><rect x="306" y="118" width="20" height="70"/>' +
      '<path d="M262 110 L269 78 L276 110 Z"/></g>' +
      // רקיע קרוב
      '<g fill="#7c2d12">' +
        '<rect x="0" y="128" width="34" height="60"/><rect x="38" y="112" width="24" height="70"/><rect x="66" y="134" width="30" height="50"/>' +
        '<rect x="222" y="126" width="28" height="60"/><rect x="254" y="138" width="22" height="50"/><rect x="280" y="118" width="40" height="70"/>' +
        // בניין עם כיפה ועמודים
        '<rect x="104" y="140" width="112" height="40"/><path d="M98 142 L160 124 L222 142 Z"/>' +
        '<rect x="132" y="104" width="56" height="22"/><path d="M134 106 A26 26 0 0 1 186 106 Z"/><rect x="157" y="64" width="6" height="18"/><circle cx="160" cy="62" r="4"/>' +
        '<path d="M140 80 Q160 60 180 80 L180 106 L140 106 Z"/>' +
      '</g>' +
      '<g fill="#fdba74">' +
        '<rect x="114" y="146" width="6" height="28"/><rect x="128" y="146" width="6" height="28"/><rect x="142" y="146" width="6" height="28"/><rect x="172" y="146" width="6" height="28"/><rect x="186" y="146" width="6" height="28"/><rect x="200" y="146" width="6" height="28"/>' +
        '<rect x="154" y="152" width="12" height="22" rx="6"/>' +
      '</g>' +
      dots(47, 22, 0, 116, 96, 60, 1.2, 1.2, '#fde68a', 1) +
      dots(53, 22, 222, 122, 98, 56, 1.2, 1.2, '#fde68a', 1) +
      // סיכה
      '<g transform="translate(244 40)"><path d="M0 34 C-6 22 -16 14 -16 2 A16 16 0 0 1 16 2 C16 14 6 22 0 34 Z" fill="#dc2626"/><circle cx="0" cy="1" r="6.5" fill="#fff"/></g>' +
      '<ellipse cx="244" cy="76" rx="8" ry="2.5" fill="#7c2d12" opacity=".35"/>'),

    // 🌍 כדור הארץ: הגלובוס עם יבשות, עננים, ירח ושמש
    earth: svg('earth',
      sky('#020617', '#0c4a6e', '#0ea5e9') + blurDef(14) +
      dots(11, 50, 0, 0, 320, 180, 0.4, 1.4, '#ffffff', 0.9) +
      glow(160, 92, 70, '#38bdf8', 0.7) +
      '<defs><radialGradient id="$o" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#7dd3fc"/><stop offset=".5" stop-color="#0284c7"/><stop offset="1" stop-color="#0c4a6e"/></radialGradient>' +
      '<clipPath id="$c"><circle cx="160" cy="92" r="62"/></clipPath>' +
      '<radialGradient id="$sh" cx=".75" cy=".75" r=".7"><stop offset=".4" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>' +
      '<circle cx="160" cy="92" r="62" fill="url(#$o)"/>' +
      '<g clip-path="url(#$c)">' +
        '<g fill="#4ade80">' +
          '<path d="M104 52 C118 40 140 42 146 54 C152 64 140 70 144 82 C148 96 132 100 126 112 C118 124 104 118 106 104 C108 92 96 86 98 74 C99 64 98 58 104 52 Z"/>' +
          '<path d="M168 44 C182 36 202 42 206 52 C210 60 198 62 200 70 C202 78 214 80 216 92 C218 108 204 128 190 134 C182 138 178 128 182 118 C186 106 172 104 168 94 C164 84 172 80 168 72 C164 64 156 52 168 44 Z"/>' +
          '<path d="M150 132 C158 126 170 130 168 140 C166 150 152 152 148 146 C144 140 146 136 150 132 Z"/>' +
        '</g>' +
        '<g fill="#22c55e"><path d="M116 64 C124 58 134 62 132 70 C130 78 120 80 116 74 Z"/><path d="M184 58 C192 54 198 60 196 66 C192 72 184 70 184 58 Z"/></g>' +
        '<g fill="#fff" opacity=".85"><ellipse cx="128" cy="78" rx="20" ry="5"/><ellipse cx="190" cy="104" rx="24" ry="5"/><ellipse cx="170" cy="58" rx="14" ry="4"/><ellipse cx="146" cy="122" rx="16" ry="4"/></g>' +
        '<g fill="none" stroke="#e0f2fe" stroke-width="1" opacity=".25"><ellipse cx="160" cy="92" rx="62" ry="20"/><ellipse cx="160" cy="92" rx="62" ry="44"/><ellipse cx="160" cy="92" rx="24" ry="62"/></g>' +
        '<circle cx="160" cy="92" r="62" fill="url(#$sh)"/>' +
      '</g>' +
      '<circle cx="160" cy="92" r="64" fill="none" stroke="#7dd3fc" stroke-width="2" opacity=".6"/>' +
      '<ellipse cx="160" cy="92" rx="112" ry="26" fill="none" stroke="#e0f2fe" stroke-width="1.4" opacity=".35" stroke-dasharray="2 6" transform="rotate(-12 160 92)"/>' +
      '<circle cx="262" cy="60" r="11" fill="#e2e8f0"/><circle cx="258" cy="57" r="2.4" fill="#94a3b8"/><circle cx="266" cy="64" r="1.8" fill="#94a3b8"/>' +
      glow(30, 30, 26, '#fde68a', 0.7) + '<circle cx="30" cy="30" r="12" fill="#fef08a"/>'),

    // 🔬 מדע: בקבוק מעבדה עם בועות, מבחנה ואטום
    science: svg('science',
      sky('#042f2e', '#0f766e', '#14b8a6') + blurDef(12) +
      // משושים ברקע
      (function () {
        let h = '';
        for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
          const x = c * 40 + (r % 2) * 20, y = r * 36 + 10;
          h += '<path d="M' + (x - 14) + ' ' + y + ' l7 -12 h14 l7 12 l-7 12 h-14 Z"/>';
        }
        return '<g fill="none" stroke="#5eead4" stroke-width="1" opacity=".14">' + h + '</g>';
      })() +
      glow(112, 120, 50, '#5eead4', 0.55) +
      // בקבוק
      '<defs><linearGradient id="$liq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3e635"/><stop offset="1" stop-color="#16a34a"/></linearGradient></defs>' +
      '<path d="M100 46 H124 V86 L156 148 Q160 158 150 158 H74 Q64 158 68 148 L100 86 Z" fill="#ecfeff" opacity=".22" stroke="#ccfbf1" stroke-width="3"/>' +
      '<path d="M88 112 H136 L154 146 Q157 154 150 154 H74 Q67 154 70 146 Z" fill="url(#$liq)"/>' +
      '<path d="M88 112 Q100 106 112 112 T136 112" fill="#d9f99d" opacity=".7"/>' +
      '<rect x="96" y="40" width="32" height="8" rx="3" fill="#ccfbf1"/>' +
      '<path d="M82 136 L92 118" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45"/>' +
      '<g fill="#ecfccb"><circle cx="104" cy="132" r="4"/><circle cx="122" cy="140" r="3"/><circle cx="114" cy="122" r="2.5"/><circle cx="112" cy="94" r="4" opacity=".8"/><circle cx="118" cy="74" r="3" opacity=".6"/><circle cx="108" cy="58" r="5" opacity=".45"/><circle cx="120" cy="30" r="6" opacity=".3"/></g>' +
      // מבחנה
      '<g transform="rotate(14 186 120)"><rect x="176" y="70" width="20" height="78" rx="10" fill="#ecfeff" opacity=".22" stroke="#ccfbf1" stroke-width="3"/><rect x="179" y="110" width="14" height="35" rx="7" fill="#f472b6"/><rect x="172" y="66" width="28" height="7" rx="3" fill="#ccfbf1"/></g>' +
      // אטום
      '<g transform="translate(258 70)" fill="none" stroke="#fde68a" stroke-width="2.6" opacity=".95">' +
        '<ellipse rx="38" ry="13"/><ellipse rx="38" ry="13" transform="rotate(60)"/><ellipse rx="38" ry="13" transform="rotate(-60)"/>' +
      '</g>' +
      '<circle cx="258" cy="70" r="7" fill="#fb923c"/>' + glow(258, 70, 12, '#fdba74', 0.7) +
      '<circle cx="296" cy="70" r="3.6" fill="#fef08a"/><circle cx="239" cy="37" r="3.6" fill="#fef08a"/><circle cx="239" cy="103" r="3.6" fill="#fef08a"/>' +
      '<g fill="#ccfbf1" opacity=".8"><path d="M44 40 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 Z"/><path d="M290 140 l1.5 4.5 l4.5 1.5 l-4.5 1.5 l-1.5 4.5 l-1.5 -4.5 l-4.5 -1.5 l4.5 -1.5 Z"/></g>'),

    // ➗ מתמטיקה: דף משבצות, סימנים ומספרים, משולש וסרגל
    math: svg('math',
      sky('#172554', '#1d4ed8', '#3b82f6') + blurDef(12) +
      '<defs><pattern id="$grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0 H0 V16" fill="none" stroke="#bfdbfe" stroke-width=".7" opacity=".35"/></pattern></defs>' +
      '<rect width="320" height="180" fill="url(#$grid)"/>' +
      glow(160, 96, 60, '#93c5fd', 0.5) +
      // גרף
      '<path d="M18 160 H150 M24 166 V60" stroke="#dbeafe" stroke-width="2" opacity=".6"/>' +
      '<path d="M24 150 Q60 146 80 120 T140 66" stroke="#fde047" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<circle cx="80" cy="120" r="3.5" fill="#fde047"/><circle cx="140" cy="66" r="3.5" fill="#fde047"/>' +
      // משולש וסרגל
      '<path d="M206 150 L282 150 L206 72 Z" fill="#fbbf24" opacity=".92"/><path d="M220 136 L250 136 L220 106 Z" fill="#1d4ed8" opacity=".9"/>' +
      '<rect x="196" y="156" width="104" height="14" rx="3" fill="#f8fafc"/>' +
      '<g stroke="#334155" stroke-width="1.4">' + Array.from({ length: 13 }, (_, i) => '<line x1="' + (202 + i * 8) + '" y1="156" x2="' + (202 + i * 8) + '" y2="' + (i % 2 ? 161 : 164) + '"/>').join('') + '</g>' +
      // סימנים
      '<g font-family="Heebo,Arial,sans-serif" font-weight="900" fill="#fff" text-anchor="middle">' +
        '<text x="168" y="70" font-size="54">π</text>' +
        '<text x="118" y="44" font-size="30" opacity=".85">+</text>' +
        '<text x="250" y="48" font-size="34" opacity=".9">÷</text>' +
        '<text x="292" y="98" font-size="26" opacity=".75">=</text>' +
        '<text x="60" y="50" font-size="28" opacity=".8">7</text>' +
        '<text x="168" y="130" font-size="26" opacity=".85">√9</text>' +
        '<text x="296" y="34" font-size="18" opacity=".6">%</text>' +
        '<text x="62" y="96" font-size="20" opacity=".7">x²</text>' +
      '</g>'),

    // 🗼 מקומות מפורסמים: פירמידות במדבר, דקל ושקיעה
    places: svg('places',
      sky('#4c1d95', '#be185d', '#fb923c') + blurDef(14) +
      dots(23, 26, 0, 0, 320, 70, 0.4, 1.2, '#fff', 0.8) +
      glow(220, 108, 60, '#fde68a', 0.7) + '<circle cx="220" cy="108" r="34" fill="#fef3c7"/>' +
      '<g fill="#fde68a" opacity=".35"><rect x="170" y="102" width="100" height="3" rx="1.5"/><rect x="178" y="112" width="84" height="3" rx="1.5"/></g>' +
      // פירמידות
      '<path d="M88 140 L150 70 L212 140 Z" fill="#f59e0b"/><path d="M150 70 L212 140 L164 140 Z" fill="#b45309"/>' +
      '<path d="M190 140 L232 92 L274 140 Z" fill="#fbbf24"/><path d="M232 92 L274 140 L242 140 Z" fill="#c2410c"/>' +
      '<path d="M40 140 L70 106 L100 140 Z" fill="#fbbf24"/><path d="M70 106 L100 140 L78 140 Z" fill="#c2410c"/>' +
      '<g stroke="#92400e" stroke-width="1" opacity=".35"><path d="M112 114 H176 M124 100 H164 M100 128 H192"/></g>' +
      '<path d="M0 140 Q80 128 160 140 T320 136 V180 H0 Z" fill="#fdba74"/>' +
      '<path d="M0 156 Q100 144 200 158 T320 152 V180 H0 Z" fill="#fb923c"/>' +
      // דקל
      '<path d="M290 160 Q284 130 292 104" stroke="#7c2d12" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<g fill="#14532d"><path d="M292 104 Q270 92 256 104 Q274 96 292 106 Z"/><path d="M292 104 Q314 90 326 102 Q308 96 292 106 Z"/><path d="M292 104 Q282 80 264 78 Q284 88 290 106 Z"/><path d="M292 104 Q304 80 320 80 Q302 90 294 106 Z"/></g>' +
      // ציפורים
      '<path d="M100 50 q5 -5 10 0 q5 -5 10 0 M130 38 q4 -4 8 0 q4 -4 8 0" stroke="#fdf2f8" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".8"/>'),

    // ⚽ ספורט ומשחקים: מגרש, שער, כדור וגביע
    sports: svg('sports',
      '<defs><linearGradient id="$sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2e05"/><stop offset="1" stop-color="#4d7c0f"/></linearGradient></defs>' +
      '<rect width="320" height="180" fill="url(#$sky)"/>' + blurDef(14) +
      Array.from({ length: 8 }, (_, i) => '<rect x="' + (i * 40) + '" y="0" width="20" height="180" fill="#84cc16" opacity=".12"/>').join('') +
      '<g fill="none" stroke="#ecfccb" stroke-width="2.5" opacity=".55"><circle cx="54" cy="92" r="40"/><line x1="54" y1="0" x2="54" y2="180"/><rect x="236" y="40" width="96" height="104"/></g>' +
      glow(270, 30, 50, '#fef9c3', 0.35) + glow(30, 20, 40, '#fef9c3', 0.3) +
      // שער
      '<g stroke="#f8fafc" stroke-linecap="round"><path d="M250 132 V58 H316" stroke-width="5" fill="none"/>' +
      '<g stroke-width="1" opacity=".5">' +
        Array.from({ length: 8 }, (_, i) => '<line x1="' + (258 + i * 8) + '" y1="58" x2="' + (262 + i * 8) + '" y2="132"/>').join('') +
        Array.from({ length: 9 }, (_, i) => '<line x1="250" y1="' + (66 + i * 8) + '" x2="320" y2="' + (68 + i * 8) + '"/>').join('') +
      '</g></g>' +
      // גביע
      '<g transform="translate(54 92)">' + glow(0, -6, 30, '#fde047', 0.55) +
        '<path d="M-26 -36 Q-40 -36 -38 -22 Q-36 -10 -20 -8" stroke="#facc15" stroke-width="5" fill="none"/><path d="M26 -36 Q40 -36 38 -22 Q36 -10 20 -8" stroke="#facc15" stroke-width="5" fill="none"/>' +
        '<path d="M-26 -40 H26 Q26 -2 0 6 Q-26 -2 -26 -40 Z" fill="#facc15"/><path d="M8 -40 H26 Q26 -2 0 6 Q12 -8 8 -40 Z" fill="#ca8a04"/>' +
        '<rect x="-5" y="6" width="10" height="14" fill="#ca8a04"/><rect x="-18" y="20" width="36" height="10" rx="3" fill="#a16207"/>' +
        '<path d="M0 -30 l3 6 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5 l7 -1 Z" fill="#fff" opacity=".85"/>' +
      '</g>' +
      // כדור עם קווי תנועה
      '<g stroke="#ecfccb" stroke-width="3" stroke-linecap="round" opacity=".6"><line x1="128" y1="86" x2="160" y2="86"/><line x1="134" y1="100" x2="158" y2="100"/><line x1="140" y1="114" x2="162" y2="114"/></g>' +
      '<g transform="translate(196 100)"><circle r="26" fill="#f8fafc"/>' +
        '<path d="M0 -9 L8.6 -2.8 L5.3 7.3 L-5.3 7.3 L-8.6 -2.8 Z" fill="#111827"/>' +
        '<path d="M0 -26 L0 -9 M8.6 -2.8 L24 -8 M5.3 7.3 L15 21 M-5.3 7.3 L-15 21 M-8.6 -2.8 L-24 -8" stroke="#111827" stroke-width="1.6"/>' +
        '<path d="M-7 -26 L0 -21 L7 -26 Z M20 -15 L24 -8 L26 -3 L20 -6 Z M-20 -15 L-24 -8 L-26 -3 L-20 -6 Z M-15 21 L-8 25 L-12 17 Z M15 21 L8 25 L12 17 Z" fill="#111827"/>' +
        '<circle r="26" fill="none" stroke="#cbd5e1" stroke-width="1.5"/><ellipse cx="-9" cy="-12" rx="7" ry="4" fill="#fff" opacity=".7" transform="rotate(-30 -9 -12)"/>' +
      '</g>' +
      '<ellipse cx="196" cy="132" rx="22" ry="4" fill="#000" opacity=".25"/>'),
  };

  window.URO_TRIVIA_ART = ART;
})();
