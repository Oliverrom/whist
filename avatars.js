// Top-down players sitting around the table. Drawn facing "up" (towards the table) in a
// 100x100 box and rotated per seat. Each archetype adds its own look on top.

// Distinguished gentlemen: dark tailcoats, white shirt front, bow tie, slicked hair, moustache.
// Regency card room: rich coat colours, index 2 and 8 are red officer's coats with epaulettes.
const SUITS = ['#24406e', '#5a3220', '#a3262a', '#2f5a3a', '#4a2a4f', '#1c2a3a', '#6b4a1e', '#3a3f6b', '#9a2a2a', '#2a4a3a', '#5a2030', '#33302a'];
const OFFICER = [2, 8];
const TIES = ['#b3261e', '#d4a441', '#1d1d1d', '#6b2fa0', '#1f6b4a', '#b3261e', '#d4a441', '#2a4a8a', '#1d1d1d', '#d4a441', '#b3261e', '#6b2fa0'];
const HAIRS = ['#3b2414', '#6b4423', '#2b1d14', '#9a9a9a', '#8c3b1e', '#1b1b1b', '#5a3a20', '#c8a26a', '#3b2414', '#d9d9d9', '#2b1d14', '#b5651d'];
const SKIN = '#f0c9a0';

// Lighten (amt > 0) or darken (amt < 0) a hex colour.
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = c => Math.max(0, Math.min(255, Math.round(c + (amt > 0 ? (255 - c) : c) * amt)));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

function avatarSvg(i, archId) {
  const suit = SUITS[i % SUITS.length];
  const tie = TIES[i % TIES.length];
  let hair = HAIRS[i % HAIRS.length];
  if (archId === 'fox') hair = '#e0702a';
  if (archId === 'clown') hair = '#ff7a1a';
  const id = 'av' + i + (archId || '');

  // Lit from above: gradients give the coat and head a rounded, 3D look.
  const defs = `<defs>
    <radialGradient id="${id}c" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="${shade(suit, .35)}"/><stop offset=".55" stop-color="${suit}"/><stop offset="1" stop-color="${shade(suit, -.55)}"/></radialGradient>
    <radialGradient id="${id}h" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="${shade(hair, .45)}"/><stop offset=".5" stop-color="${hair}"/><stop offset="1" stop-color="${shade(hair, -.5)}"/></radialGradient>
    <radialGradient id="${id}s" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#ffe2c4"/><stop offset="1" stop-color="#d9a77a"/></radialGradient>
    <radialGradient id="${id}o" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="rgba(0,0,0,.45)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></radialGradient>
  </defs>`;

  const base = `${defs}
    <ellipse cx="50" cy="70" rx="40" ry="26" fill="url(#${id}o)"/>
    <!-- wooden chair with a curved back, behind him -->
    <path d="M18 74 Q50 98 82 74" stroke="#4a2a14" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M18 74 Q50 98 82 74" stroke="#8a5630" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="18" cy="74" r="3.6" fill="#5a3519"/><circle cx="82" cy="74" r="3.6" fill="#5a3519"/>
    <!-- arms in coat sleeves -->
    <path d="M24 68 Q20 46 31 35" stroke="${shade(suit, -.25)}" stroke-width="11" fill="none" stroke-linecap="round"/>
    <path d="M76 68 Q80 46 69 35" stroke="${shade(suit, -.25)}" stroke-width="11" fill="none" stroke-linecap="round"/>
    <path d="M24 66 Q21 47 31 36" stroke="${shade(suit, .2)}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>
    <!-- white cuffs -->
    <circle cx="31.5" cy="35.5" r="5" fill="#f4f1ea"/><circle cx="68.5" cy="35.5" r="5" fill="#f4f1ea"/>
    <circle cx="31.5" cy="35.5" r="1.1" fill="#d4a441"/><circle cx="68.5" cy="35.5" r="1.1" fill="#d4a441"/>
    <!-- a hand of cards -->
    <g transform="translate(50 25)">
      <rect x="-9" y="-8" width="10" height="14" rx="1.5" fill="#fffdf6" stroke="#bbb" stroke-width=".6" transform="rotate(-22)"/>
      <rect x="-5" y="-9" width="10" height="14" rx="1.5" fill="#fffdf6" stroke="#bbb" stroke-width=".6"/>
      <rect x="-1" y="-8" width="10" height="14" rx="1.5" fill="#fffdf6" stroke="#bbb" stroke-width=".6" transform="rotate(22)"/>
      <text x="0" y="0" font-size="6" text-anchor="middle" fill="#c0392b">♥</text>
    </g>
    <circle cx="32" cy="31" r="4.6" fill="url(#${id}s)"/><circle cx="68" cy="31" r="4.6" fill="url(#${id}s)"/>
    <!-- tailcoat shoulders -->
    <ellipse cx="50" cy="65" rx="30" ry="16" fill="url(#${id}c)"/>
    <path d="M22 64 Q50 56 78 64" stroke="${shade(suit, .3)}" stroke-width="1.2" fill="none" opacity=".45"/>
    ${OFFICER.includes(i % SUITS.length) ? `<g fill="#e0b84f" stroke="#9c7022" stroke-width=".6">
      <ellipse cx="25" cy="62" rx="7" ry="4.2"/><ellipse cx="75" cy="62" rx="7" ry="4.2"/>
      ${[19,22,25,28,31].map(x => `<line x1="${x}" y1="65" x2="${x}" y2="69" stroke="#e0b84f" stroke-width="1.2"/>`).join('')}
      ${[69,72,75,78,81].map(x => `<line x1="${x}" y1="65" x2="${x}" y2="69" stroke="#e0b84f" stroke-width="1.2"/>`).join('')}</g>` : ''}
    <!-- shirt front, lapels and bow tie (towards the table) -->
    <path d="M40 58 L50 39 L60 58 Z" fill="#f4f1ea"/>
    <path d="M40 58 L50 39 L46 58 Z" fill="${shade(suit, -.35)}"/><path d="M60 58 L50 39 L54 58 Z" fill="${shade(suit, -.35)}"/>
    <!-- white cravat with high collar points -->
    <path d="M43 50 Q44 42 50 41 Q56 42 57 50 Q53 47 50 48 Q47 47 43 50 Z" fill="#fbf8f0"/>
    <path d="M46 44 Q50 46.5 54 44" stroke="#d8d2c2" stroke-width=".9" fill="none"/>
    <path d="M42 51 L44.5 44.5 L47 51 Z" fill="#fff"/><path d="M58 51 L55.5 44.5 L53 51 Z" fill="#fff"/>
    <circle cx="50" cy="45" r="1.1" fill="${tie}"/>
    <!-- face at the front, moustache -->
    <ellipse cx="50" cy="49" rx="7.5" ry="4.5" fill="url(#${id}s)"/>
    <path d="M44.5 47.2 Q47 45.4 50 47 Q53 45.4 55.5 47.2 Q53 46.6 50 48.2 Q47 46.6 44.5 47.2 Z" fill="${shade(hair, -.2)}"/>
    <!-- head: slicked hair with a side parting and a shine -->
    <circle cx="50" cy="59" r="13" fill="url(#${id}h)"/>
    <g fill="${hair}">${[[38,54],[37,61],[40,67],[46,71],[53,71],[59,67],[62,61],[61,54],[44,50],[56,50]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="3.6"/>`).join('')}</g>
    <g fill="${shade(hair, .4)}" opacity=".55">${[[40,58],[46,66],[56,63],[58,55]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>
    <path d="M42.5 47 Q41 51 42 55" stroke="${hair}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M57.5 47 Q59 51 58 55" stroke="${hair}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    `;

  const acc = {
    // 🎩 top hat seen from above
    high: `<circle cx="50" cy="57" r="17" fill="#141414"/><circle cx="50" cy="57" r="11" fill="#262626"/>
           <circle cx="50" cy="57" r="11" fill="none" stroke="#d4a441" stroke-width="2.2"/>`,
    // 🃏 jester hat: three coloured points with bells
    joker: `<path d="M50 58 L30 44 L38 62 Z" fill="#c0392b"/><path d="M50 58 L70 44 L62 62 Z" fill="#6b2fa0"/>
            <path d="M50 58 L50 76 L41 66 L59 66 Z" fill="#d4a441"/><circle cx="50" cy="58" r="9" fill="#2f6b4a"/>
            <circle cx="30" cy="44" r="3.2" fill="#f6df92"/><circle cx="70" cy="44" r="3.2" fill="#f6df92"/><circle cx="50" cy="77" r="3.2" fill="#f6df92"/>`,
    // 🎲 green dealer visor + dice in hand
    gambler: `<path d="M38 50 Q50 40 62 50 L60 54 Q50 47 40 54 Z" fill="#2fa36b" opacity=".9"/>
              <rect x="70" y="40" width="9" height="9" rx="2" fill="#fff" stroke="#333" stroke-width=".8" transform="rotate(15 74 44)"/>
              <circle cx="72.5" cy="42.5" r="1" fill="#111"/><circle cx="75.5" cy="45.5" r="1" fill="#111"/>`,
    // 🤡 wild orange curls + red nose
    clown: `<circle cx="37" cy="58" r="7" fill="#ff7a1a"/><circle cx="63" cy="58" r="7" fill="#ff7a1a"/>
            <circle cx="42" cy="68" r="6" fill="#ff9a3a"/><circle cx="58" cy="68" r="6" fill="#ff9a3a"/>
            <circle cx="50" cy="44" r="4" fill="#e02020"/>`,
    // 🍀 green cap with a clover on top
    lucky: `<circle cx="50" cy="58" r="13.5" fill="#2f8a3a"/><path d="M40 50 Q50 42 60 50" fill="#2f8a3a" stroke="#1e5e26" stroke-width="2"/>
            <g fill="#7fd36a"><circle cx="47" cy="55" r="3"/><circle cx="53" cy="55" r="3"/><circle cx="47" cy="61" r="3"/><circle cx="53" cy="61" r="3"/></g>`,
    // 👻 a white sheet over everything, with eyes
    // 👻 the gentleman himself turns pale and see-through (CSS); here just a few cold wisps around him
    ghost: `<g fill="none" stroke="#e6f0ff" stroke-linecap="round" opacity=".8">
              <path d="M22 50 Q16 42 22 34" stroke-width="2"/><path d="M78 50 Q84 42 78 34" stroke-width="2"/>
              <path d="M30 80 Q24 86 30 92" stroke-width="1.6"/><path d="M70 80 Q76 86 70 92" stroke-width="1.6"/>
            </g>`,
    // 👑 Comeback-kongen: a small gold crown with red stones
    comeback: `<path d="M38 62 L38 50 L43 56 L50 46 L57 56 L62 50 L62 62 Z" fill="#e0b84f" stroke="#9c7022" stroke-width="1.2" stroke-linejoin="round"/>
               <rect x="38" y="60" width="24" height="4" rx="1" fill="#d4a441" stroke="#9c7022" stroke-width=".8"/>
               <circle cx="50" cy="52" r="1.8" fill="#c0392b"/><circle cx="43" cy="58" r="1.3" fill="#2a6ab0"/><circle cx="57" cy="58" r="1.3" fill="#2a6ab0"/>`,
    // 🧐 Den Snu: a gold monocle on a chain
    sly: `<circle cx="54" cy="47.5" r="3.6" fill="rgba(220,240,255,.55)" stroke="#d4a441" stroke-width="1.4"/>
          <path d="M57.4 49 Q63 55 61 64" stroke="#d4a441" stroke-width=".8" fill="none"/>`,
    // 🦊 fox ears (hair already orange)
    fox: `<path d="M38 52 L33 40 L45 47 Z" fill="#e0702a" stroke="#7a3a10" stroke-width="1"/>
          <path d="M62 52 L67 40 L55 47 Z" fill="#e0702a" stroke="#7a3a10" stroke-width="1"/>
          <path d="M38 50 L36 44 L42 47 Z" fill="#fff"/><path d="M62 50 L64 44 L58 47 Z" fill="#fff"/>`,
    // 🧲 horseshoe magnet on the head + little hearts
    magnet: `<path d="M41 52 L41 60 A9 9 0 0 0 59 60 L59 52" fill="none" stroke="#d02a2a" stroke-width="5.5"/>
             <rect x="38.3" y="48" width="5.4" height="5" fill="#cfd6dc"/><rect x="56.3" y="48" width="5.4" height="5" fill="#cfd6dc"/>
             <text x="28" y="56" font-size="8" fill="#e0467a">♥</text><text x="66" y="56" font-size="8" fill="#e0467a">♥</text>`,
    // 🛡️ knight helmet + shield held in front
    wall: `<circle cx="50" cy="58" r="14" fill="#9aa4ad"/><circle cx="50" cy="58" r="14" fill="none" stroke="#6b737a" stroke-width="2"/>
           <rect x="48.5" y="44" width="3" height="28" fill="#6b737a"/>
           <path d="M38 30 L62 30 L62 40 Q50 50 38 40 Z" fill="#3a6ea5" stroke="#d4a441" stroke-width="2"/>`,
    // 🐍 green snake around the shoulders
    // 🐍 a green snake coiled like a scarf around his neck, head resting on his shoulder
    snake: `<circle cx="50" cy="60" r="17.5" fill="none" stroke="#1f6b2a" stroke-width="6"/>
            <circle cx="50" cy="60" r="17.5" fill="none" stroke="#3f9b45" stroke-width="4.2"/>
            <circle cx="50" cy="60" r="17.5" fill="none" stroke="#a8e06a" stroke-width="1.3" stroke-dasharray="1.6 3.2"/>
            <path d="M64 51 Q70 46 73 42" stroke="#3f9b45" stroke-width="4.2" fill="none" stroke-linecap="round"/>
            <ellipse cx="74.5" cy="40" rx="4.6" ry="3.3" fill="#3f9b45" stroke="#1f6b2a" stroke-width=".8" transform="rotate(-35 74.5 40)"/>
            <circle cx="73.5" cy="38.6" r=".9" fill="#ffd23a"/><circle cx="76.4" cy="40.2" r=".9" fill="#ffd23a"/>
            <path d="M77 36.5 L79 33.5 M77 36.5 L80.4 35" stroke="#d02a2a" stroke-width=".8" stroke-linecap="round"/>`,
  }[archId] || '';

  return `<svg viewBox="0 0 100 100" class="avatar-svg ${archId ? 'arch-' + archId : ''}">${base}${acc}</svg>`;
}

// Rotation for seat i of n so the person faces the middle of the table.
const seatRotation = (i, n) => (i * 360) / n;
// Unit vector from the seat towards the centre (used to nudge the person in over the table edge).
function seatInward(i, n) {
  const a = Math.PI / 2 + (i * 2 * Math.PI) / n;
  return { x: -Math.cos(a), y: -Math.sin(a) };
}
