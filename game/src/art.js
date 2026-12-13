// Every picture in the game is drawn here as inline SVG — hero, foes and card art.
// No image files, no network: the whole bestiary is a few dozen paths.
window.TB = window.TB || {};
(function () {
  "use strict";

  const defs = (id, stops) =>
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">` +
    stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("") +
    `</linearGradient></defs>`;

  function heroArt() {
    return `<svg viewBox="0 0 200 220" width="196" height="216" role="img" aria-label="Wren the tidebinder">
      ${defs("hero-coat", [[0, "#1d7a6c"], [0.6, "#0f4a44"], [1, "#082e2e"]])}
      <path d="M100 62 C66 70 52 118 46 208 L154 208 C148 118 134 70 100 62Z" fill="url(#hero-coat)"/>
      <path d="M100 62 C84 68 76 96 74 208 L92 208 C92 140 94 92 100 62Z" fill="#2ea892" opacity=".55"/>
      <path d="M62 118 Q100 138 138 118 L134 140 Q100 156 66 140Z" fill="#c94f2e"/>
      <circle cx="100" cy="48" r="27" fill="#f0c8a0"/>
      <path d="M72 44 Q100 18 128 44 Q100 34 72 44Z" fill="#3a2a1c"/>
      <ellipse cx="100" cy="30" rx="46" ry="10" fill="#24404a"/>
      <path d="M76 30 Q80 4 100 4 Q120 4 124 30Z" fill="#2c525f"/>
      <circle cx="90" cy="50" r="3.4" fill="#20303a"/><circle cx="110" cy="50" r="3.4" fill="#20303a"/>
      <path d="M92 62 Q100 67 108 62" stroke="#8a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M132 108 Q162 118 166 146" stroke="#0f4a44" stroke-width="15" fill="none" stroke-linecap="round"/>
      <circle cx="168" cy="158" r="26" fill="#f2c14e" opacity=".28"/>
      <rect x="154" y="140" width="28" height="36" rx="7" fill="#33240a" stroke="#f2c14e" stroke-width="3"/>
      <circle cx="168" cy="158" r="9" fill="#ffe9a8"/>
      <path d="M154 140 Q168 126 182 140" stroke="#f2c14e" stroke-width="4" fill="none"/>
      <path d="M64 104 Q40 130 44 160" stroke="#0f4a44" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M30 168 Q44 156 58 168 Q44 180 30 168Z" fill="#7fe7d2" opacity=".85"/>
      <path d="M52 208 Q70 196 88 208 Q106 220 124 208 Q140 198 154 208 L154 220 L46 220Z" fill="#38b6a5" opacity=".5"/>
    </svg>`;
  }

  const FOE_ART = {
    husk: `<path d="M28 168 Q22 84 100 62 Q178 84 172 168Z" fill="url(#f)"/>
      <path d="M44 168 Q52 96 100 80 Q148 96 156 168Z" fill="#000" opacity=".22"/>
      <circle cx="66" cy="104" r="13" fill="#d8cfb8"/><circle cx="66" cy="104" r="6" fill="#8a7a5a"/>
      <circle cx="128" cy="92" r="16" fill="#d8cfb8"/><circle cx="128" cy="92" r="7" fill="#8a7a5a"/>
      <circle cx="104" cy="126" r="11" fill="#cfc2a4"/><circle cx="104" cy="126" r="5" fill="#7a6a4c"/>
      <path d="M78 66 Q70 40 56 34 M122 66 Q130 40 144 34" stroke="#5a6e5e" stroke-width="7" fill="none" stroke-linecap="round"/>
      <circle cx="54" cy="32" r="9" fill="#ffe9a8"/><circle cx="146" cy="32" r="9" fill="#ffe9a8"/>
      <circle cx="54" cy="32" r="4" fill="#20303a"/><circle cx="146" cy="32" r="4" fill="#20303a"/>
      <path d="M26 168 Q4 150 12 128 Q34 132 40 152Z M174 168 Q196 150 188 128 Q166 132 160 152Z" fill="#7a8a72"/>
      <path d="M70 168 Q100 154 130 168 L124 184 Q100 176 76 184Z" fill="#3d2c1e"/>`,
    eel: `<path d="M20 168 Q60 110 44 76 Q30 44 78 34 Q140 22 150 66 Q158 104 118 116 Q84 126 96 152" fill="none" stroke="url(#f)" stroke-width="34" stroke-linecap="round"/>
      <path d="M20 168 Q60 110 44 76" fill="none" stroke="#7fe7d2" stroke-width="6" opacity=".5" stroke-linecap="round"/>
      <path d="M96 34 Q110 8 140 10" stroke="#5a7a72" stroke-width="5" fill="none"/>
      <circle cx="146" cy="12" r="17" fill="#f2c14e" opacity=".3"/><circle cx="146" cy="12" r="8" fill="#ffe9a8"/>
      <circle cx="88" cy="44" r="6" fill="#fff"/><circle cx="90" cy="44" r="3" fill="#20303a"/>
      <path d="M104 58 L116 72 L126 56 L134 72 L142 54" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round"/>`,
    gull: `<ellipse cx="100" cy="122" rx="52" ry="58" fill="url(#f)"/>
      <path d="M52 96 Q6 70 2 30 Q44 40 62 78Z M148 96 Q194 70 198 30 Q156 40 138 78Z" fill="#9fb6bd"/>
      <circle cx="100" cy="52" r="30" fill="#eef4f2"/>
      <path d="M100 58 L146 70 L100 82Z" fill="#f2a03c"/>
      <circle cx="92" cy="48" r="5" fill="#20303a"/>
      <path d="M72 34 Q100 16 128 34 L122 24 Q100 12 78 24Z" fill="#24404a"/>
      <rect x="88" y="8" width="24" height="12" rx="3" fill="#c94f2e"/>
      <path d="M78 178 L74 198 M122 178 L126 198" stroke="#f2a03c" stroke-width="6" stroke-linecap="round"/>`,
    wraith: `<path d="M100 22 C58 34 44 84 50 150 L64 128 L78 156 L92 130 L106 158 L120 130 L134 154 L146 128 L152 152 C158 84 142 34 100 22Z" fill="url(#f)" opacity=".92"/>
      <path d="M62 60 Q50 120 66 176 M138 60 Q150 120 134 176 M100 44 Q96 120 104 182" stroke="#2e7a4e" stroke-width="7" fill="none" opacity=".65" stroke-linecap="round"/>
      <ellipse cx="82" cy="74" rx="8" ry="13" fill="#d8fff0"/><ellipse cx="118" cy="74" rx="8" ry="13" fill="#d8fff0"/>
      <ellipse cx="100" cy="108" rx="10" ry="16" fill="#06222b" opacity=".8"/>`,
    corsair: `<path d="M58 92 L142 92 L156 196 L44 196Z" fill="url(#f)"/>
      <path d="M100 92 L100 196" stroke="#f2c14e" stroke-width="4" stroke-dasharray="3 9"/>
      <circle cx="100" cy="58" r="30" fill="#e8e0cc"/>
      <circle cx="88" cy="56" r="7" fill="#20303a"/><circle cx="112" cy="56" r="7" fill="#20303a"/>
      <path d="M100 64 L94 76 L106 76Z" fill="#20303a"/>
      <path d="M84 86 L116 86 M90 80 L90 92 M100 80 L100 92 M110 80 L110 92" stroke="#8a7a5a" stroke-width="3"/>
      <path d="M58 40 Q100 8 142 40 L132 52 Q100 34 68 52Z" fill="#2c2118"/>
      <circle cx="100" cy="30" r="8" fill="#f2c14e"/>
      <path d="M142 110 Q182 96 190 58" stroke="#cfd8dc" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M56 112 Q26 130 30 162" stroke="#5a3a2a" stroke-width="14" fill="none" stroke-linecap="round"/>`,
    acolyte: `<path d="M100 30 C62 44 52 110 46 196 L154 196 C148 110 138 44 100 30Z" fill="url(#f)"/>
      <ellipse cx="100" cy="74" rx="27" ry="34" fill="#e8e0cc"/>
      <ellipse cx="89" cy="70" rx="5" ry="9" fill="#12303a"/><ellipse cx="111" cy="70" rx="5" ry="9" fill="#12303a"/>
      <path d="M88 96 Q100 88 112 96" stroke="#12303a" stroke-width="4" fill="none"/>
      <path d="M100 118 Q84 140 100 162 Q116 140 100 118Z" fill="#38b6a5"/>
      <path d="M152 196 L164 66" stroke="#6b4d2a" stroke-width="7" stroke-linecap="round"/>
      <circle cx="165" cy="54" r="20" fill="#7fe7d2" opacity=".3"/><circle cx="165" cy="54" r="10" fill="#bfe8d8"/>`,
    golem: `<path d="M100 30 L100 150 M52 74 Q52 150 100 158 Q148 150 148 74" fill="none" stroke="url(#f)" stroke-width="26" stroke-linecap="round"/>
      <path d="M52 74 L30 48 L66 52Z M148 74 L170 48 L134 52Z" fill="#5a6e7a"/>
      <circle cx="100" cy="30" r="17" fill="none" stroke="#7a8a94" stroke-width="11"/>
      <path d="M34 96 Q8 120 16 156 M166 96 Q192 120 184 156" stroke="#46565f" stroke-width="15" fill="none" stroke-linecap="round"/>
      <circle cx="100" cy="104" r="24" fill="#ff8a5c" opacity=".3"/><circle cx="100" cy="104" r="13" fill="#ffb08a"/>
      <circle cx="84" cy="66" r="5" fill="#ffe9a8"/><circle cx="116" cy="66" r="5" fill="#ffe9a8"/>`,
    hag: `<path d="M66 96 Q52 160 44 196 L152 196 Q140 140 126 96Z" fill="url(#f)"/>
      <circle cx="96" cy="66" r="28" fill="#c8b8a0"/>
      <path d="M70 52 Q60 10 96 8 Q132 10 122 52 Q140 30 156 44 Q128 44 124 74 Q110 40 96 42 Q82 40 68 74 Q64 44 38 44 Q54 30 70 52Z" fill="#9fb6bd"/>
      <circle cx="86" cy="66" r="4.5" fill="#20303a"/><circle cx="106" cy="66" r="4.5" fill="#20303a"/>
      <path d="M84 84 Q96 78 108 84" stroke="#6b4d3a" stroke-width="4" fill="none"/>
      <path d="M138 196 L150 58" stroke="#4a3626" stroke-width="7" stroke-linecap="round"/>
      <path d="M150 34 L138 62 L152 60 L140 90 L166 56 L152 58 L164 34Z" fill="#ffe9a8"/>`,
    harbourmaster: `<path d="M52 88 L148 88 L162 198 L38 198Z" fill="url(#f)"/>
      <circle cx="100" cy="54" r="29" fill="#e0b490"/>
      <path d="M76 66 Q100 108 124 66 Q118 96 100 100 Q82 96 76 66Z" fill="#d8d2c4"/>
      <ellipse cx="100" cy="30" rx="44" ry="9" fill="#1c2c34"/><path d="M76 30 Q80 6 100 6 Q120 6 124 30Z" fill="#24404a"/>
      <circle cx="89" cy="52" r="4" fill="#20303a"/><circle cx="111" cy="52" r="4" fill="#20303a"/>
      <rect x="118" y="116" width="52" height="64" rx="5" fill="#6b3a2a" transform="rotate(8 144 148)"/>
      <rect x="126" y="124" width="36" height="48" fill="#e8e0cc" transform="rotate(8 144 148)"/>
      <circle cx="62" cy="128" r="9" fill="none" stroke="#f2c14e" stroke-width="5"/>
      <path d="M62 137 L62 156 M62 148 L72 148 M62 156 L72 156" stroke="#f2c14e" stroke-width="5"/>`,
    diver: `<path d="M60 96 L140 96 L150 198 L50 198Z" fill="url(#f)"/>
      <circle cx="100" cy="58" r="40" fill="#b8863a"/>
      <circle cx="100" cy="58" r="27" fill="#12303a"/>
      <circle cx="100" cy="58" r="27" fill="none" stroke="#8a6414" stroke-width="5"/>
      <circle cx="90" cy="54" r="5" fill="#ffe9a8"/><circle cx="110" cy="54" r="5" fill="#ffe9a8"/>
      <path d="M84 74 Q100 82 116 74" stroke="#7fe7d2" stroke-width="4" fill="none"/>
      <path d="M64 34 L36 14 M136 34 L164 14" stroke="#8a6414" stroke-width="8" stroke-linecap="round"/>
      <path d="M146 120 L192 84 M178 78 L194 70 L188 90Z" stroke="#cfd8dc" stroke-width="6" fill="#cfd8dc"/>
      <rect x="78" y="118" width="44" height="12" rx="4" fill="#8a6414"/>`,
    bell: `<path d="M100 14 L100 40" stroke="#5a4a34" stroke-width="12"/>
      <path d="M100 36 C58 48 46 104 40 152 L160 152 C154 104 142 48 100 36Z" fill="url(#f)"/>
      <rect x="30" y="148" width="140" height="20" rx="9" fill="#8a6414"/>
      <path d="M58 60 Q50 110 54 146 M142 60 Q150 110 146 146" stroke="#f2c14e" stroke-width="5" fill="none" opacity=".55"/>
      <path d="M100 52 L92 84 L106 104 L96 136" stroke="#2c1e0e" stroke-width="5" fill="none"/>
      <circle cx="100" cy="186" r="19" fill="#5a4a34"/>
      <circle cx="100" cy="186" r="8" fill="#ff8a5c"/>
      <path d="M40 152 Q14 176 24 198 M160 152 Q186 176 176 198" stroke="#2e7a4e" stroke-width="10" fill="none" stroke-linecap="round"/>
      <circle cx="76" cy="92" r="6" fill="#ffe9a8"/><circle cx="124" cy="92" r="6" fill="#ffe9a8"/>`,
  };

  const FOE_GRADIENTS = {
    husk: [[0, "#7a9a7e"], [1, "#33503c"]], eel: [[0, "#2e8a7a"], [1, "#123f3a"]],
    gull: [[0, "#f4f8f6"], [1, "#a9c4bb"]], wraith: [[0, "#5aa87e"], [1, "#17402e"]],
    corsair: [[0, "#7a3a2e"], [1, "#33160f"]], acolyte: [[0, "#2c5a6e"], [1, "#10262e"]],
    golem: [[0, "#8a9aa4"], [1, "#3d4c55"]], hag: [[0, "#5a4a6e"], [1, "#241a33"]],
    harbourmaster: [[0, "#33566e"], [1, "#12242e"]], diver: [[0, "#8a7a52"], [1, "#3d3320"]],
    bell: [[0, "#d9a84e"], [0.6, "#a8781c"], [1, "#6b4d0e"]],
  };

  function foeArt(kind, big) {
    const size = big ? 250 : 188;
    return `<svg viewBox="0 0 200 205" width="${size}" height="${Math.round(size * 1.02)}" role="img">
      ${defs("f", FOE_GRADIENTS[kind] || FOE_GRADIENTS.husk)}${FOE_ART[kind] || FOE_ART.husk}</svg>`;
  }

  // Card illustrations: layered waves in the suit colour with a bold motif per card kind.
  const SUIT_SCENE = {
    salt: { sky: ["#1d6a5e", "#0a2e33"], wave: "#38b6a5", motif: "#bfe8d8" },
    ember: { sky: ["#8a4226", "#2c140e"], wave: "#ff8a5c", motif: "#ffe9a8" },
    gale: { sky: ["#2c5a7a", "#0a1e30"], wave: "#9fd8ff", motif: "#eaf6ff" },
  };
  const MOTIFS = {
    attack: `<path d="M58 14 L86 52 L74 56 L96 88 L60 62 L44 84 L48 54 L26 60 L52 40 L34 24Z"/>`,
    skill: `<path d="M64 12 L102 26 L102 54 Q102 88 64 104 Q26 88 26 54 L26 26Z"/><path d="M44 54 Q54 44 64 54 Q74 64 84 54" stroke="#0a2e33" stroke-width="6" fill="none"/>`,
    power: `<circle cx="64" cy="58" r="24"/><path d="M64 14 L70 34 L58 34Z M64 102 L58 82 L70 82Z M20 58 L40 52 L40 64Z M108 58 L88 64 L88 52Z"/>`,
    brine: `<path d="M64 10 C82 34 94 48 94 66 a30 28 0 1 1 -60 0 C34 48 46 34 64 10Z"/><circle cx="52" cy="66" r="6" fill="#0a2e33" opacity=".5"/>`,
    draw: `<path d="M18 38 Q60 22 96 38 Q112 46 104 60 Q96 72 84 62 M14 66 Q56 50 104 66 M24 92 Q62 78 96 90" stroke-width="8" fill="none" stroke-linecap="round"/>`,
    heal: `<path d="M54 22 L74 22 L74 46 L98 46 L98 66 L74 66 L74 94 L54 94 L54 66 L30 66 L30 46 L54 46Z"/>`,
  };

  function cardArt(card) {
    const scene = SUIT_SCENE[card.suit];
    const fx = card.fx || {};
    let motif = MOTIFS[card.type] || MOTIFS.skill;
    if (fx.brine || fx.aoeBrine || fx.brineBurst) motif = MOTIFS.brine;
    else if (fx.heal) motif = MOTIFS.heal;
    else if (fx.draw >= 2 || fx.energy >= 2) motif = MOTIFS.draw;
    const gid = "cg-" + card.id + (card.up ? "-up" : "");
    return `<svg viewBox="0 0 128 116" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      ${defs(gid, [[0, scene.sky[0]], [1, scene.sky[1]]])}
      <rect width="128" height="116" fill="url(#${gid})"/>
      <circle cx="104" cy="22" r="13" fill="#fdf6d8" opacity=".85"/>
      <path d="M0 84 Q22 70 44 84 Q66 98 88 84 Q110 70 128 84 L128 116 L0 116Z" fill="${scene.wave}" opacity=".5"/>
      <path d="M0 98 Q22 86 44 98 Q66 110 88 98 Q110 86 128 98 L128 116 L0 116Z" fill="${scene.wave}" opacity=".75"/>
      <g fill="${scene.motif}" stroke="${scene.motif}" transform="translate(0,2) scale(1)">${motif}</g>
    </svg>`;
  }

  TB.heroArt = heroArt;
  TB.foeArt = foeArt;
  TB.cardArt = cardArt;
})();
