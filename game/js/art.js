// art.js — every picture in Emberfall is drawn here as procedural SVG:
// suit icons (flame, wave, leaf, star — told apart by shape, not just
// colour), a silhouette scene per card, Keeper portraits and hearth flames.
// No image files, no network: gradients, hills and creatures from primitives.

import { SUITS } from './cards.js';

export function suitIcon(suit, size = 24) {
  const color = SUITS[suit].color;
  const paths = {
    ember: `<path d="M12 1.5c1.2 4.6 6.4 7 6.4 12a6.4 6.4 0 1 1-12.8 0c0-3 1.7-5 3.2-7 .4 1.8 1.3 3 2.7 3.9C11 7 11.2 4 12 1.5z" fill="${color}" stroke="#2a1206" stroke-width="1.1"/><path d="M12 20.6a3.1 3.1 0 0 1-3.1-3.1c0-2 1.8-3.1 3.1-5 1.3 1.9 3.1 3 3.1 5a3.1 3.1 0 0 1-3.1 3.1z" fill="#ffe9a8"/>`,
    tide: `<path d="M2 9c3.3-3.4 6.7-3.4 10 0s6.7 3.4 10 0v4.2c-3.3 3.4-6.7 3.4-10 0s-6.7-3.4-10 0z" fill="${color}" stroke="#062a33" stroke-width="1.1"/><path d="M2 16.5c3.3-3.4 6.7-3.4 10 0s6.7 3.4 10 0v3.4c-3.3 3.4-6.7 3.4-10 0s-6.7-3.4-10 0z" fill="#bff3fa" opacity=".85"/>`,
    thorn: `<path d="M20.5 3.5C11 4 4.6 9.6 4 19.6 14 19 19.6 12.6 20.5 3.5z" fill="${color}" stroke="#16290a" stroke-width="1.1"/><path d="M5.5 18.5C9 13 13.5 8.5 19 5" stroke="#eaffd2" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M9 14.5l-2.6-.4M12.5 11l-2.8-.3M15.8 7.8l-2.6-.2" stroke="#eaffd2" stroke-width="1.2" stroke-linecap="round"/>`,
    star: `<path d="M12 1.8l2.9 6.6 7.1.7-5.3 4.8 1.5 7L12 17.3l-6.2 3.6 1.5-7L2 9.1l7.1-.7z" fill="#ffd95e" stroke="#4a2d00" stroke-width="1.1" stroke-linejoin="round"/><circle cx="12" cy="11.4" r="2.1" fill="${color}"/>`,
  };
  return `<svg class="suit-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${paths[suit]}</svg>`;
}

export function flameIcon(size = 26, lit = true) {
  const body = lit ? '#ff8a3d' : '#5a4a42';
  const core = lit ? '#ffe9a8' : '#77665c';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c1.2 4.6 6.4 7 6.4 12a6.4 6.4 0 1 1-12.8 0c0-3 1.7-5 3.2-7 .4 1.8 1.3 3 2.7 3.9C11 7 11.2 4 12 1.5z" fill="${body}"/><path d="M12 20.6a3.1 3.1 0 0 1-3.1-3.1c0-2 1.8-3.1 3.1-5 1.3 1.9 3.1 3 3.1 5a3.1 3.1 0 0 1-3.1 3.1z" fill="${core}"/></svg>`;
}

export function swordIcon(size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l2.2-.6L19 6.6V3h-3.6L2.6 15.8z" fill="#f4e3c2" stroke="#3a2408" stroke-width="1"/><path d="M14.5 6l3.5 3.5M4.5 16l3.5 3.5" stroke="#8a5a1d" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}

export function shieldIcon(size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5.4-3.4 9.3-8 11-4.6-1.7-8-5.6-8-11V5z" fill="#7fd08a" stroke="#173d1e" stroke-width="1.2"/><path d="M12 4.6l5.6 2.1v4.4c0 4-2.4 7-5.6 8.4-3.2-1.4-5.6-4.4-5.6-8.4V6.7z" fill="#c9f2cd" opacity=".7"/></svg>`;
}

// Silhouette scenes. Each returns inner SVG for a 200x130 window; the
// creature stands dark against its suit sky with two glowing eyes.
function creatureScene(art, suit) {
  const ink = '#1d1026';
  const glow = SUITS[suit].pale;
  const eyes = (x, y, gap = 11) =>
    `<circle cx="${x - gap / 2}" cy="${y}" r="2.6" fill="${glow}"/><circle cx="${x + gap / 2}" cy="${y}" r="2.6" fill="${glow}"/>`;
  const scenes = {
    imp: `<path d="M78 108c-6-22 2-40 22-44 20 4 28 22 22 44z" fill="${ink}"/><path d="M84 66l-14-20 20 8zM116 66l14-20-20 8z" fill="${ink}"/><path d="M122 96c16 2 24-6 26-18l8 4c-4 16-16 24-32 22z" fill="${ink}"/>${eyes(100, 80)}`,
    hound: `<ellipse cx="98" cy="88" rx="42" ry="24" fill="${ink}"/><path d="M128 78l26-16 6 12-22 16z" fill="${ink}"/><path d="M138 62l4-16 10 12z" fill="${ink}"/><path d="M58 82c-14-4-20-16-18-30l10 2c0 10 4 16 12 20z" fill="${ink}"/><path d="M72 106v16M118 106v16" stroke="${ink}" stroke-width="9" stroke-linecap="round"/><path d="M66 70l6-20 8 16 8-22 8 18 9-20 7 18" fill="none" stroke="${SUITS.ember.color}" stroke-width="5" stroke-linejoin="round"/><path d="M122 70l12 16" stroke="${SUITS.ember.color}" stroke-width="6" stroke-linecap="round"/>${eyes(146, 72, 8)}`,
    brute: `<path d="M62 122V74c0-20 16-34 38-34s38 14 38 34v48z" fill="${ink}"/><path d="M44 122V88c0-10 8-16 18-14v48zM138 122V74c10-2 18 4 18 14v34z" fill="${ink}"/><path d="M78 62l10-18 12 14 10-20 12 22" fill="none" stroke="${SUITS.ember.color}" stroke-width="5" stroke-linejoin="round"/>${eyes(100, 78, 16)}<path d="M84 96h32" stroke="${SUITS.ember.color}" stroke-width="4" stroke-linecap="round"/>`,
    phoenix: `<path d="M100 118c-8-20-6-40 0-58 6 18 8 38 0 58z" fill="${ink}"/><path d="M96 84C70 60 44 52 18 58c16 22 42 34 74 38zM104 84c26-24 52-32 78-26-16 22-42 34-74 38z" fill="${ink}"/><path d="M100 62l-6-22 12 12 8-18 2 26z" fill="${ink}"/><path d="M88 114c-8 8-18 12-30 12M100 118c0 8-2 12-6 16M112 114c8 8 18 12 30 12" fill="none" stroke="${SUITS.ember.color}" stroke-width="4.5" stroke-linecap="round"/><path d="M92 46c-2-10 2-18 8-24 6 6 10 14 8 24" fill="none" stroke="${SUITS.ember.color}" stroke-width="4.5" stroke-linecap="round"/>${eyes(100, 66, 9)}`,
    sprite: `<circle cx="100" cy="62" r="17" fill="${ink}"/><path d="M88 76c-4 18 2 34 12 44 10-10 16-26 12-44z" fill="${ink}"/><path d="M86 58C64 40 44 38 28 48c14 14 36 20 56 18zM114 58c22-18 42-20 58-10-14 14-36 20-56 18z" fill="${ink}" opacity=".8"/>${eyes(100, 60, 10)}`,
    caller: `<path d="M84 122c0-26 4-46 16-62 12 16 16 36 16 62z" fill="${ink}"/><circle cx="100" cy="46" r="14" fill="${ink}"/><path d="M116 74l30-34" stroke="${ink}" stroke-width="7" stroke-linecap="round"/><circle cx="150" cy="36" r="8" fill="${SUITS.tide.color}"/>${eyes(100, 44, 10)}`,
    serpent: `<path d="M30 112c30-6 34-34 62-38 26-4 30 18 52 14 14-3 20-14 18-28l14 6c2 22-10 36-30 40-26 5-34-16-56-12-24 4-30 24-60 24z" fill="${ink}"/><path d="M158 44l22-12-4 20z" fill="${ink}"/><path d="M60 92l8-18 8 16M96 76l8-18 8 16" fill="${SUITS.tide.color}"/><path d="M178 40l14-6-8 8 10 2-14 4z" fill="#ff8a7a"/>${eyes(168, 46, 8)}`,
    leviathan: `<path d="M14 96c26-30 70-44 112-34 26 6 44 20 60 20-8 16-30 26-58 28-46 4-92 0-114-14z" fill="${ink}"/><path d="M70 66l14-30 14 26M112 62l16-26 12 28" fill="${ink}"/><path d="M178 84l14-6-6 14z" fill="${ink}"/><path d="M128 58c-2-14 4-26 14-34M138 62c2-12 10-20 20-24M118 62c-6-10-6-22 0-32" fill="none" stroke="#bff3fa" stroke-width="4.5" stroke-linecap="round"/>${eyes(158, 86, 10)}`,
    cub: `<ellipse cx="98" cy="94" rx="37" ry="27" fill="${ink}"/><circle cx="129" cy="76" r="20" fill="${ink}"/><path d="M115 62l-5-17 15 8zM141 60l7-16 8 14z" fill="${ink}"/><path d="M64 88c-15 0-25-9-27-22l11-3c3 9 9 14 18 15z" fill="${ink}"/><path d="M82 116v11M117 116v11" stroke="${ink}" stroke-width="9" stroke-linecap="round"/><path d="M128 56c0-10 6-16 16-18-1 10-6 16-16 18z" fill="${SUITS.thorn.color}"/><path d="M128 56c-8-4-10-12-8-20 8 3 11 10 8 20z" fill="#a5dd7e"/><circle cx="86" cy="88" r="5" fill="${SUITS.thorn.color}" opacity=".8"/><circle cx="104" cy="100" r="4" fill="${SUITS.thorn.color}" opacity=".8"/><circle cx="70" cy="102" r="3.4" fill="${SUITS.thorn.color}" opacity=".8"/>${eyes(133, 74, 10)}`,
    witch: `<path d="M78 122l10-52h24l10 52z" fill="${ink}"/><circle cx="100" cy="56" r="14" fill="${ink}"/><path d="M68 48l40-34 6 12-22 26z" fill="${ink}"/><ellipse cx="100" cy="50" rx="34" ry="7" fill="${ink}"/><path d="M118 84l34 22" stroke="${ink}" stroke-width="6" stroke-linecap="round"/><circle cx="156" cy="110" r="6" fill="${SUITS.thorn.color}"/>${eyes(100, 54, 10)}`,
    elder: `<ellipse cx="98" cy="96" rx="52" ry="30" fill="${ink}"/><path d="M58 82l-14-28 24 14M86 70l-6-32 22 20M116 68l8-32 16 24" fill="${ink}"/><circle cx="150" cy="98" r="15" fill="${ink}"/><path d="M146 86c-4-18 2-32 14-42M152 74l14-8M150 62l16-4" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/><path d="M78 122v9M124 122v9" stroke="${ink}" stroke-width="10" stroke-linecap="round"/><circle cx="76" cy="84" r="6" fill="${SUITS.thorn.color}" opacity=".75"/><circle cx="104" cy="76" r="5" fill="#a5dd7e" opacity=".8"/><circle cx="122" cy="92" r="4.4" fill="${SUITS.thorn.color}" opacity=".75"/>${eyes(154, 94, 9)}`,
    herald: `<path d="M84 122c0-24 4-44 16-60 12 16 16 36 16 60z" fill="${ink}"/><circle cx="100" cy="48" r="14" fill="${ink}"/><path d="M86 40l-18-24 24 10zM114 40l18-24-24 10z" fill="${ink}"/><path d="M116 80l36-8-4 12-30 6z" fill="${ink}"/>${eyes(100, 46, 10)}`,
    falcon: `<path d="M100 116c-6-18-4-36 0-52 4 16 6 34 0 52z" fill="${ink}"/><path d="M97 78C66 52 38 44 12 52c18 24 48 36 82 38zM103 78c31-26 59-34 85-26-18 24-48 36-82 38z" fill="${ink}"/><path d="M100 64l-5-16 11 9 7-14 1 20z" fill="${ink}"/><path d="M92 114l-10 14M108 114l10 14" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>${eyes(100, 62, 9)}`,
    sphinx: `<path d="M44 118c0-24 22-38 56-38s56 14 56 38z" fill="${ink}"/><circle cx="100" cy="56" r="20" fill="${ink}"/><path d="M80 48l-16-24 24 12zM120 48l16-24-24 12z" fill="${ink}"/><path d="M64 84C44 66 26 60 8 64c12 18 32 28 54 30zM136 84c20-18 38-24 56-20-12 18-32 28-54 30z" fill="${ink}" opacity=".85"/>${eyes(100, 54, 12)}`,
    bolt: `<path d="M112 8L52 76h34l-14 46 66-74H102z" fill="#ffd95e" stroke="#7a3c00" stroke-width="3" stroke-linejoin="round"/>`,
    rain: `<ellipse cx="78" cy="42" rx="34" ry="18" fill="${ink}"/><ellipse cx="118" cy="36" rx="30" ry="16" fill="${ink}"/><path d="M58 70l-6 20M86 74l-6 20M114 74l-6 20M142 70l-6 20" stroke="${SUITS.tide.color}" stroke-width="6" stroke-linecap="round"/><path d="M40 116c20-8 40 6 60 0s40-8 60 0" fill="none" stroke="${SUITS.tide.color}" stroke-width="5" stroke-linecap="round"/>`,
    snare: `<path d="M30 122c10-40 44-66 84-70M170 122c-8-34-36-56-70-62" fill="none" stroke="${ink}" stroke-width="9" stroke-linecap="round"/><path d="M58 84l-20-6 10 18M92 62l-16-14 2 22M138 76l18-12-4 22" fill="${ink}"/><circle cx="100" cy="96" r="17" fill="none" stroke="${SUITS.thorn.color}" stroke-width="6"/>`,
    starfall: `<path d="M52 16l4 12 12 1-9 8 3 12-10-7-10 7 3-12-9-8 12-1zM128 8l5 14 15 1-11 10 4 14-13-8-13 8 4-14-11-10 15-1zM96 62l4 11 12 1-9 8 3 11-10-6-10 6 3-11-9-8 12-1z" fill="#ffd95e"/><path d="M30 122c24-10 46 4 70-2s46-8 70 2" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`,
    blessing: `<path d="M100 116c-26-16-40-32-40-50 0-14 10-24 22-24 8 0 14 4 18 10 4-6 10-10 18-10 12 0 22 10 22 24 0 18-14 34-40 50z" fill="${SUITS.ember.color}" stroke="${ink}" stroke-width="3"/><path d="M100 44c2 10 12 14 12 24a12 12 0 1 1-24 0c0-10 10-14 12-24z" fill="#ffe9a8"/>`,
    shift: `<path d="M36 52h96M164 84H68" stroke="${ink}" stroke-width="10" stroke-linecap="round"/><path d="M118 34l26 18-26 18zM82 66L56 84l26 18z" fill="${SUITS.star.color}"/><circle cx="100" cy="68" r="9" fill="#ffe9a8"/>`,
  };
  return scenes[art] || scenes.imp;
}

let gradientCounter = 0;
export function cardArt(def) {
  const suit = SUITS[def.suit];
  gradientCounter += 1;
  const gid = `sky${gradientCounter}`;
  const stars = def.suit === 'star'
    ? '<circle cx="30" cy="22" r="2.4" fill="#fff3c4"/><circle cx="168" cy="18" r="2" fill="#fff3c4"/><circle cx="140" cy="40" r="1.7" fill="#fff3c4"/><circle cx="58" cy="14" r="1.7" fill="#fff3c4"/>'
    : '';
  return `<svg class="card-art-svg" viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
    + `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="${suit.deep}"/><stop offset=".62" stop-color="${suit.color}"/>`
    + `<stop offset="1" stop-color="${suit.pale}"/></linearGradient></defs>`
    + `<rect width="200" height="130" fill="url(#${gid})"/>${stars}`
    + `<circle cx="158" cy="34" r="17" fill="${suit.pale}" opacity=".9"/>`
    + `<path d="M0 104l44-26 38 18 40-30 42 26 36-16v54H0z" fill="#241430" opacity=".55"/>`
    + creatureScene(def.art, def.suit)
    + `<rect y="118" width="200" height="12" fill="#170c20" opacity=".65"/></svg>`;
}

export function keeperPortrait(who, size = 64) {
  const foe = who === 'foe';
  const robe = foe ? '#3a3f4a' : '#6b2d12';
  const trim = foe ? '#9fb4c7' : '#ffb35e';
  const skin = foe ? '#c9d4de' : '#f2c79b';
  return `<svg width="${size}" height="${size}" viewBox="0 0 80 80" aria-hidden="true">`
    + `<circle cx="40" cy="40" r="38" fill="${foe ? '#232833' : '#3d1c0c'}"/>`
    + `<path d="M14 80c2-20 12-30 26-30s24 10 26 30z" fill="${robe}"/>`
    + `<path d="M14 80c2-20 12-30 26-30s24 10 26 30" fill="none" stroke="${trim}" stroke-width="3"/>`
    + `<circle cx="40" cy="36" r="15" fill="${skin}"/>`
    + (foe
      ? `<path d="M24 34c0-14 7-22 16-22s16 8 16 22l-6-4c-2-7-6-10-10-10s-8 3-10 10z" fill="#14181f"/><circle cx="34" cy="37" r="2.4" fill="#7fd4ff"/><circle cx="46" cy="37" r="2.4" fill="#7fd4ff"/><path d="M34 47h12" stroke="#5a6a78" stroke-width="2.4" stroke-linecap="round"/>`
      : `<path d="M25 32c1-12 7-19 15-19s14 7 15 19c-4-7-9-10-15-10s-11 3-15 10z" fill="#4a2410"/><circle cx="34" cy="37" r="2.4" fill="#2a1608"/><circle cx="46" cy="37" r="2.4" fill="#2a1608"/><path d="M35 46c3 2 7 2 10 0" stroke="#8a4d22" stroke-width="2.4" fill="none" stroke-linecap="round"/>`)
    + `<path d="M40 58l4 7-4 7-4-7z" fill="${trim}"/></svg>`;
}

export function cardBackArt() {
  return `<svg class="card-back-svg" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
    + `<rect width="100" height="140" fill="#2c1836"/>`
    + `<rect x="7" y="7" width="86" height="126" rx="9" fill="none" stroke="#c98a3d" stroke-width="2.4"/>`
    + `<path d="M50 34c3 12 16 17 16 30a16 16 0 1 1-32 0c0-13 13-18 16-30z" fill="#ff8a3d"/>`
    + `<path d="M50 76a7.5 7.5 0 0 1-7.5-7.5c0-5 4.4-7.6 7.5-12 3.1 4.4 7.5 7 7.5 12A7.5 7.5 0 0 1 50 76z" fill="#ffe9a8"/>`
    + `<circle cx="24" cy="24" r="2.2" fill="#ffd95e"/><circle cx="76" cy="24" r="2.2" fill="#ffd95e"/>`
    + `<circle cx="24" cy="116" r="2.2" fill="#7fd4ff"/><circle cx="76" cy="116" r="2.2" fill="#7ac74f"/>`
    + `<path d="M22 104c9-6 19 4 28 0s19-6 28 0" fill="none" stroke="#2fb7c9" stroke-width="3" stroke-linecap="round"/></svg>`;
}
