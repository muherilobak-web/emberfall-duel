// cards.js — the Emberfall card pool: four suits, twenty cards, one shared deck recipe.
// Suits differ by colour AND icon shape. The triangle: Ember beats Thorn,
// Thorn beats Tide, Tide beats Ember. Star is neutral and wild for Kindle.

export const SUITS = {
  ember: { id: 'ember', name: 'Ember', color: '#ff7a2f', deep: '#8a2408', pale: '#ffd9a8', beats: 'thorn' },
  tide: { id: 'tide', name: 'Tide', color: '#2fb7c9', deep: '#0a4a63', pale: '#c4f2f7', beats: 'ember' },
  thorn: { id: 'thorn', name: 'Thorn', color: '#7ac74f', deep: '#274d12', pale: '#e2f5c8', beats: 'tide' },
  star: { id: 'star', name: 'Star', color: '#b78bff', deep: '#3c1d73', pale: '#ffe9a8', beats: null },
};

export const SUIT_ORDER = ['ember', 'tide', 'thorn', 'star'];

// kind: 'creature' guards one hearth lane; 'spell' resolves and leaves.
// keyword: swift | guard | kindler | ward | bloom | surge (creatures).
// spell: bolt | rain | snare | starfall | blessing | shift, with its target rule.
export const CARD_POOL = [
  { id: 'cinder-imp', name: 'Cinder Imp', suit: 'ember', kind: 'creature', cost: 1, power: 2, health: 1, keyword: 'swift', art: 'imp', text: 'Swift — may attack the turn it is played.' },
  { id: 'forge-hound', name: 'Forge Hound', suit: 'ember', kind: 'creature', cost: 2, power: 3, health: 2, keyword: 'kindler', art: 'hound', text: 'Kindler — your next card this turn costs 1 less.' },
  { id: 'magma-brute', name: 'Magma Brute', suit: 'ember', kind: 'creature', cost: 4, power: 5, health: 4, keyword: null, art: 'brute', text: 'A walking kiln. Hits like a falling chimney.' },
  { id: 'ember-phoenix', name: 'Ember Phoenix', suit: 'ember', kind: 'creature', cost: 6, power: 6, health: 5, keyword: 'bloom', art: 'phoenix', text: 'Bloom — when it dies, draw a card.' },
  { id: 'mist-sprite', name: 'Mist Sprite', suit: 'tide', kind: 'creature', cost: 1, power: 1, health: 3, keyword: 'ward', art: 'sprite', text: 'Ward — shrugs off the first spell damage.' },
  { id: 'tide-caller', name: 'Tide Caller', suit: 'tide', kind: 'creature', cost: 2, power: 2, health: 3, keyword: 'surge', art: 'caller', text: 'Surge — gain 1 ember when played.' },
  { id: 'river-serpent', name: 'River Serpent', suit: 'tide', kind: 'creature', cost: 3, power: 3, health: 5, keyword: 'guard', art: 'serpent', text: 'Guard — face spells cannot slip past it.' },
  { id: 'tidal-leviathan', name: 'Tidal Leviathan', suit: 'tide', kind: 'creature', cost: 7, power: 7, health: 9, keyword: null, art: 'leviathan', text: 'The deep, given a lane to hold.' },
  { id: 'bramble-cub', name: 'Bramble Cub', suit: 'thorn', kind: 'creature', cost: 2, power: 2, health: 3, keyword: 'bloom', art: 'cub', text: 'Bloom — when it dies, draw a card.' },
  { id: 'briar-witch', name: 'Briar Witch', suit: 'thorn', kind: 'creature', cost: 3, power: 4, health: 3, keyword: 'kindler', art: 'witch', text: 'Kindler — your next card this turn costs 1 less.' },
  { id: 'thornback-elder', name: 'Thornback Elder', suit: 'thorn', kind: 'creature', cost: 5, power: 4, health: 8, keyword: 'guard', art: 'elder', text: 'Guard — face spells cannot slip past it.' },
  { id: 'comet-herald', name: 'Comet Herald', suit: 'star', kind: 'creature', cost: 2, power: 3, health: 2, keyword: 'surge', art: 'herald', text: 'Surge — gain 1 ember when played.' },
  { id: 'star-falcon', name: 'Star Falcon', suit: 'star', kind: 'creature', cost: 3, power: 4, health: 2, keyword: 'swift', art: 'falcon', text: 'Swift — may attack the turn it is played.' },
  { id: 'astral-sphinx', name: 'Astral Sphinx', suit: 'star', kind: 'creature', cost: 6, power: 5, health: 7, keyword: 'ward', art: 'sphinx', text: 'Ward — shrugs off the first spell damage.' },
  { id: 'kindle-bolt', name: 'Kindle Bolt', suit: 'ember', kind: 'spell', cost: 2, spell: 'bolt', target: 'any', art: 'bolt', text: 'Deal 3 damage to a guardian or a Keeper.' },
  { id: 'healing-rain', name: 'Healing Rain', suit: 'tide', kind: 'spell', cost: 2, spell: 'rain', target: 'none', art: 'rain', text: 'Restore 4 flame to your hearth and draw a card.' },
  { id: 'thorn-snare', name: 'Thorn Snare', suit: 'thorn', kind: 'spell', cost: 1, spell: 'snare', target: 'enemy', art: 'snare', text: 'Freeze an enemy guardian: it cannot attack next turn.' },
  { id: 'starfall', name: 'Starfall', suit: 'star', kind: 'spell', cost: 4, spell: 'starfall', target: 'none', art: 'starfall', text: 'Deal 2 damage to every enemy guardian.' },
  { id: 'ember-blessing', name: 'Ember Blessing', suit: 'ember', kind: 'spell', cost: 2, spell: 'blessing', target: 'own', art: 'blessing', text: 'Give one of your guardians +2 power and +2 health.' },
  { id: 'hearth-shift', name: 'Hearth Shift', suit: 'star', kind: 'spell', cost: 1, spell: 'shift', target: 'ownMove', art: 'shift', text: 'Move one of your guardians to an empty lane. Draw a card.' },
];

export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((card) => [card.id, card]));

// Both Keepers draw from the same 30-card recipe: a healthy cost curve with
// every suit present, so Kindle pairs and triangle trades come up often.
const DECK_RECIPE = [
  ['cinder-imp', 2], ['forge-hound', 2], ['magma-brute', 2], ['ember-phoenix', 1],
  ['mist-sprite', 2], ['tide-caller', 2], ['river-serpent', 2], ['tidal-leviathan', 1],
  ['bramble-cub', 2], ['briar-witch', 2], ['thornback-elder', 1],
  ['comet-herald', 2], ['star-falcon', 1], ['astral-sphinx', 1],
  ['kindle-bolt', 2], ['healing-rain', 1], ['thorn-snare', 1],
  ['starfall', 1], ['ember-blessing', 1], ['hearth-shift', 1],
];

export function buildDeckList() {
  const deck = [];
  for (const [id, copies] of DECK_RECIPE) {
    for (let i = 0; i < copies; i += 1) deck.push(id);
  }
  return deck;
}

export function suitBeats(attackerSuit, defenderSuit) {
  return SUITS[attackerSuit].beats === defenderSuit;
}

export const KEYWORD_LABEL = {
  swift: 'Swift', guard: 'Guard', kindler: 'Kindler',
  ward: 'Ward', bloom: 'Bloom', surge: 'Surge',
};
