// state.js — Emberfall rules, pure and DOM-free.
// Two Keepers, three hearth lanes, one guardian per lane per side.
// Ember (mana) grows each turn; a rotating attunement blesses one lane;
// playing two cards of a suit in a turn kindles a bonus of your choice.
// Every mutation appends to state.events so the UI can animate what happened,
// and the same functions drive the AI, the screenshots and the Node tests.

import { makeRng, shuffleInPlace } from './rng.js';
import { CARD_BY_ID, SUIT_ORDER, buildDeckList, suitBeats } from './cards.js';

export const LANES = ['Left Hearth', 'Heart Hearth', 'Right Hearth'];
export const START_LIFE = 24;
export const HAND_LIMIT = 8;
export const DIFFICULTIES = {
  ember: { id: 'ember', name: 'Ember', foeLife: 20, blurb: 'A gentle first duel. The Ashen Keeper holds back.' },
  flame: { id: 'flame', name: 'Flame', foeLife: 24, blurb: 'The true duel. Even flame, honest intent.' },
  inferno: { id: 'inferno', name: 'Inferno', foeLife: 28, blurb: 'The Ashen Keeper at full blaze, hunting lethal.' },
};

let uidCounter = 1;
function nextUid() { uidCounter += 1; return uidCounter; }

function makeKeeper(life) {
  return {
    life, maxLife: Math.max(life, START_LIFE), deck: [], hand: [],
    lanes: [null, null, null], ember: 0, emberMax: 0, fatigue: 0,
    turnCount: 0, discount: 0, suitsPlayed: {}, kindleFired: false,
  };
}

export function createMatch(seed, difficultyId = 'flame') {
  const rng = makeRng(seed);
  const difficulty = DIFFICULTIES[difficultyId] || DIFFICULTIES.flame;
  const state = {
    seed, difficulty: difficulty.id, rng,
    round: 1, active: 'player', winner: null, pendingKindle: null,
    keepers: { player: makeKeeper(START_LIFE), foe: makeKeeper(difficulty.foeLife) },
    events: [], log: [],
    stats: { turns: 0, damageDealt: 0, kindles: 0, cardsPlayed: 0, guardiansLost: 0 },
  };
  for (const side of ['player', 'foe']) {
    const keeper = state.keepers[side];
    keeper.deck = shuffleInPlace(rng, buildDeckList()).map((id) => ({ uid: nextUid(), id }));
    for (let i = 0; i < 4; i += 1) drawCard(state, side, true);
  }
  beginTurn(state, 'player', true);
  return state;
}

export function foeOf(side) { return side === 'player' ? 'foe' : 'player'; }

// Attunement rotates deterministically: lane cycles left→heart→right while
// the suit cycles ember→tide→thorn→star, so pairs rarely repeat.
export function attunementForRound(round) {
  return { lane: (round - 1) % 3, suit: SUIT_ORDER[(round - 1) % 4] };
}
export function currentAttunement(state) { return attunementForRound(state.round); }
export function nextAttunement(state) { return attunementForRound(state.round + 1); }

function emit(state, event) { state.events.push(event); }
export function drainEvents(state) { const out = state.events; state.events = []; return out; }
function note(state, text) { state.log.push(text); if (state.log.length > 40) state.log.shift(); }

export function drawCard(state, side, silent = false) {
  const keeper = state.keepers[side];
  if (keeper.deck.length === 0) {
    keeper.fatigue += 1;
    damageKeeper(state, side, keeper.fatigue, 'fatigue');
    note(state, `${side === 'player' ? 'You' : 'The Ashen Keeper'} ${side === 'player' ? 'are' : 'is'} out of cards: fatigue ${keeper.fatigue}.`);
    return null;
  }
  const card = keeper.deck.pop();
  if (keeper.hand.length >= HAND_LIMIT) {
    emit(state, { type: 'burn', side, cardId: card.id });
    note(state, `A card burns away — hand is full.`);
    return null;
  }
  keeper.hand.push(card);
  if (!silent) emit(state, { type: 'draw', side, uid: card.uid });
  return card;
}

export function effectivePower(state, side, lane) {
  const guardian = state.keepers[side].lanes[lane];
  if (!guardian) return 0;
  const def = CARD_BY_ID[guardian.id];
  let power = def.power + guardian.powerBonus;
  const att = currentAttunement(state);
  if (att.lane === lane && att.suit === def.suit) power += 1;
  return power;
}

export function effectiveHealth(state, side, lane) {
  const guardian = state.keepers[side].lanes[lane];
  if (!guardian) return 0;
  const def = CARD_BY_ID[guardian.id];
  let health = def.health + guardian.healthBonus - guardian.damage;
  const att = currentAttunement(state);
  if (att.lane === lane && att.suit === def.suit) health += 1;
  return health;
}

export function cardCost(state, side, cardId) {
  const def = CARD_BY_ID[cardId];
  return Math.max(0, def.cost - state.keepers[side].discount);
}

function damageKeeper(state, side, amount, source) {
  const keeper = state.keepers[side];
  keeper.life -= amount;
  if (side === 'foe') state.stats.damageDealt += amount;
  emit(state, { type: 'faceDamage', side, amount, source });
  checkWinner(state);
}

function checkWinner(state) {
  if (state.winner) return;
  if (state.keepers.foe.life <= 0 && state.keepers.player.life <= 0) state.winner = 'draw';
  else if (state.keepers.foe.life <= 0) state.winner = 'player';
  else if (state.keepers.player.life <= 0) state.winner = 'foe';
  if (state.winner) emit(state, { type: 'gameOver', winner: state.winner });
}

function killGuardian(state, side, lane) {
  const keeper = state.keepers[side];
  const guardian = keeper.lanes[lane];
  if (!guardian) return;
  keeper.lanes[lane] = null;
  if (side === 'player') state.stats.guardiansLost += 1;
  emit(state, { type: 'death', side, lane, cardId: guardian.id });
  note(state, `${CARD_BY_ID[guardian.id].name} crumbles to ash.`);
  if (CARD_BY_ID[guardian.id].keyword === 'bloom') drawCard(state, side);
}

export function sweepDeaths(state) {
  for (const side of ['player', 'foe']) {
    for (let lane = 0; lane < 3; lane += 1) {
      if (state.keepers[side].lanes[lane] && effectiveHealth(state, side, lane) <= 0) {
        killGuardian(state, side, lane);
      }
    }
  }
}

function damageGuardian(state, side, lane, amount, fromSpell) {
  const guardian = state.keepers[side].lanes[lane];
  if (!guardian || amount <= 0) return;
  const def = CARD_BY_ID[guardian.id];
  if (fromSpell && def.keyword === 'ward' && !guardian.wardUsed) {
    guardian.wardUsed = true;
    emit(state, { type: 'ward', side, lane });
    note(state, `${def.name}'s ward swallows the spell.`);
    return;
  }
  guardian.damage += amount;
  emit(state, { type: 'guardianDamage', side, lane, amount });
}

export function beginTurn(state, side, isFirstTurn = false) {
  const keeper = state.keepers[side];
  state.active = side;
  keeper.turnCount += 1;
  keeper.emberMax = Math.min(2 + keeper.turnCount, 8);
  keeper.ember = keeper.emberMax;
  keeper.discount = 0;
  keeper.suitsPlayed = {};
  keeper.kindleFired = false;
  keeper.tripleKindleDone = false;
  for (const guardian of keeper.lanes) {
    if (guardian) { guardian.ready = true; guardian.frozen = false; }
  }
  state.stats.turns += 1;
  if (!isFirstTurn) drawCard(state, side);
  emit(state, { type: 'turnStart', side, round: state.round });
  sweepDeaths(state);
  checkWinner(state);
}

export function endTurn(state, side) {
  if (state.winner || state.pendingKindle) return false;
  if (side === 'player') {
    beginTurn(state, 'foe');
  } else {
    state.round += 1;
    const att = currentAttunement(state);
    emit(state, { type: 'attunement', lane: att.lane, suit: att.suit, round: state.round });
    note(state, `Round ${state.round}: the ${LANES[att.lane]} attunes to ${att.suit}.`);
    beginTurn(state, 'player');
  }
  return true;
}

// --- playing cards -------------------------------------------------------

export function playableTargets(state, side, handIndex) {
  const keeper = state.keepers[side];
  const card = keeper.hand[handIndex];
  if (!card || state.winner || state.pendingKindle || state.active !== side) return [];
  if (cardCost(state, side, card.id) > keeper.ember) return [];
  const def = CARD_BY_ID[card.id];
  const foe = foeOf(side);
  const targets = [];
  if (def.kind === 'creature') {
    for (let lane = 0; lane < 3; lane += 1) {
      if (!keeper.lanes[lane]) targets.push({ lane });
    }
  } else if (def.target === 'none') {
    targets.push({ cast: true });
  } else if (def.target === 'any') {
    for (let lane = 0; lane < 3; lane += 1) {
      if (state.keepers[foe].lanes[lane]) targets.push({ targetSide: foe, targetLane: lane });
      if (keeper.lanes[lane]) targets.push({ targetSide: side, targetLane: lane });
    }
    const guardUp = state.keepers[foe].lanes.some((g) => g && CARD_BY_ID[g.id].keyword === 'guard');
    if (!guardUp) targets.push({ targetSide: foe, targetLane: -1 });
  } else if (def.target === 'enemy') {
    for (let lane = 0; lane < 3; lane += 1) {
      if (state.keepers[foe].lanes[lane]) targets.push({ targetSide: foe, targetLane: lane });
    }
  } else if (def.target === 'own') {
    for (let lane = 0; lane < 3; lane += 1) {
      if (keeper.lanes[lane]) targets.push({ targetSide: side, targetLane: lane });
    }
  } else if (def.target === 'ownMove') {
    for (let lane = 0; lane < 3; lane += 1) {
      if (!keeper.lanes[lane]) continue;
      for (let dest = 0; dest < 3; dest += 1) {
        if (!keeper.lanes[dest]) targets.push({ targetSide: side, targetLane: lane, destLane: dest });
      }
    }
  }
  return targets;
}

export function playCard(state, side, handIndex, choice = {}) {
  const keeper = state.keepers[side];
  const foe = foeOf(side);
  const card = keeper.hand[handIndex];
  if (!card || state.winner || state.pendingKindle || state.active !== side) return false;
  const legal = playableTargets(state, side, handIndex);
  const chosen = legal.find((t) =>
    (t.lane ?? null) === (choice.lane ?? null) &&
    (t.targetSide ?? null) === (choice.targetSide ?? null) &&
    (t.targetLane ?? null) === (choice.targetLane ?? null) &&
    (t.destLane ?? null) === (choice.destLane ?? null) &&
    Boolean(t.cast) === Boolean(choice.cast));
  if (!chosen) return false;
  const def = CARD_BY_ID[card.id];
  keeper.ember -= cardCost(state, side, card.id);
  keeper.discount = 0;
  keeper.hand.splice(handIndex, 1);
  if (side === 'player') state.stats.cardsPlayed += 1;
  emit(state, { type: 'play', side, cardId: card.id, lane: choice.lane ?? null });

  if (def.kind === 'creature') {
    keeper.lanes[choice.lane] = {
      uid: card.uid, id: card.id, damage: 0, powerBonus: 0, healthBonus: 0,
      ready: def.keyword === 'swift', frozen: false, wardUsed: false, justPlayed: true,
    };
    note(state, `${side === 'player' ? 'You play' : 'The Ashen Keeper plays'} ${def.name} at the ${LANES[choice.lane]}.`);
    if (def.keyword === 'kindler') keeper.discount = 1;
    if (def.keyword === 'surge') keeper.ember = Math.min(keeper.ember + 1, 10);
  } else {
    resolveSpell(state, side, foe, def, choice);
  }
  registerKindle(state, side, def.suit);
  sweepDeaths(state);
  checkWinner(state);
  return true;
}

function resolveSpell(state, side, foe, def, choice) {
  const keeper = state.keepers[side];
  note(state, `${side === 'player' ? 'You cast' : 'The Ashen Keeper casts'} ${def.name}.`);
  if (def.spell === 'bolt') {
    if (choice.targetLane === -1) damageKeeper(state, foe, 3, 'bolt');
    else damageGuardian(state, choice.targetSide, choice.targetLane, 3, true);
  } else if (def.spell === 'rain') {
    keeper.life = Math.min(keeper.life + 4, keeper.maxLife);
    emit(state, { type: 'heal', side, amount: 4 });
    drawCard(state, side);
  } else if (def.spell === 'snare') {
    const guardian = state.keepers[foe].lanes[choice.targetLane];
    if (guardian) { guardian.frozen = true; guardian.ready = false; }
    emit(state, { type: 'freeze', side: foe, lane: choice.targetLane });
  } else if (def.spell === 'starfall') {
    for (let lane = 0; lane < 3; lane += 1) damageGuardian(state, foe, lane, 2, true);
  } else if (def.spell === 'blessing') {
    const guardian = keeper.lanes[choice.targetLane];
    if (guardian) { guardian.powerBonus += 2; guardian.healthBonus += 2; }
    emit(state, { type: 'buff', side, lane: choice.targetLane });
  } else if (def.spell === 'shift') {
    keeper.lanes[choice.destLane] = keeper.lanes[choice.targetLane];
    keeper.lanes[choice.targetLane] = null;
    emit(state, { type: 'shift', side, from: choice.targetLane, to: choice.destLane });
    drawCard(state, side);
  }
}

// Kindle: the second card of a suit in one turn (Star counts wild) offers a
// choice of three gifts; a third matching card grants all three at once.
function registerKindle(state, side, suit) {
  const keeper = state.keepers[side];
  const counts = keeper.suitsPlayed;
  counts[suit] = (counts[suit] || 0) + 1;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  // Best same-suit run, with every Star counting toward it as a wild.
  const matching = Math.max(
    counts.star || 0,
    ...['ember', 'tide', 'thorn'].map((s) => (counts[s] || 0) + (counts.star || 0)),
  );
  const kindleNow = !keeper.kindleFired && matching >= 2 && total >= 2;
  if (kindleNow) {
    keeper.kindleFired = true;
    state.pendingKindle = side;
    if (side === 'player') state.stats.kindles += 1;
    emit(state, { type: 'kindle', side, suit });
    note(state, `Kindle! ${side === 'player' ? 'Choose' : 'The Ashen Keeper chooses'} a gift of the ${suit} suit.`);
  } else if (keeper.kindleFired && matching >= 3) {
    if (!keeper.tripleKindleDone) {
      keeper.tripleKindleDone = true;
      emit(state, { type: 'tripleKindle', side, suit });
      applyKindleGift(state, side, 'flame');
      applyKindleGift(state, side, 'draw');
      applyKindleGift(state, side, 'strength');
      note(state, 'Triple Kindle — every gift at once!');
    }
  }
}

function applyKindleGift(state, side, gift) {
  const keeper = state.keepers[side];
  if (gift === 'flame') {
    keeper.life = Math.min(keeper.life + 2, keeper.maxLife);
    emit(state, { type: 'heal', side, amount: 2 });
  } else if (gift === 'draw') {
    drawCard(state, side);
  } else if (gift === 'strength') {
    let weakest = -1; let lowest = Infinity;
    for (let lane = 0; lane < 3; lane += 1) {
      if (keeper.lanes[lane] && effectiveHealth(state, side, lane) < lowest) {
        lowest = effectiveHealth(state, side, lane); weakest = lane;
      }
    }
    if (weakest >= 0) {
      keeper.lanes[weakest].powerBonus += 1;
      keeper.lanes[weakest].healthBonus += 1;
      emit(state, { type: 'buff', side, lane: weakest });
    } else {
      keeper.ember = Math.min(keeper.ember + 1, 10);
    }
  }
}

export function chooseKindle(state, side, gift) {
  if (state.pendingKindle !== side) return false;
  state.pendingKindle = null;
  applyKindleGift(state, side, gift);
  sweepDeaths(state);
  checkWinner(state);
  return true;
}

// --- combat --------------------------------------------------------------

export function attackTargets(state, side, lane) {
  const keeper = state.keepers[side];
  const foe = foeOf(side);
  const guardian = keeper.lanes[lane];
  if (!guardian || state.winner || state.pendingKindle || state.active !== side) return [];
  if (!guardian.ready || guardian.frozen) return [];
  if (state.keepers[foe].lanes[lane]) return [{ targetLane: lane }];
  return [{ targetLane: -1 }];
}

export function attack(state, side, lane, targetLane) {
  const legal = attackTargets(state, side, lane);
  if (!legal.some((t) => t.targetLane === targetLane)) return false;
  const foe = foeOf(side);
  const attacker = state.keepers[side].lanes[lane];
  const attackerDef = CARD_BY_ID[attacker.id];
  attacker.ready = false;
  let power = effectivePower(state, side, lane);
  if (targetLane === -1) {
    emit(state, { type: 'attackFace', side, lane, amount: power });
    note(state, `${attackerDef.name} strikes the ${side === 'player' ? 'Ashen Keeper' : 'your hearth'} for ${power}.`);
    damageKeeper(state, foe, power, 'attack');
  } else {
    const defender = state.keepers[foe].lanes[targetLane];
    const defenderDef = CARD_BY_ID[defender.id];
    let defenderPower = effectivePower(state, foe, targetLane);
    let bonusNote = '';
    if (suitBeats(attackerDef.suit, defenderDef.suit)) { power += 2; bonusNote = ' (suit advantage +2)'; }
    if (suitBeats(defenderDef.suit, attackerDef.suit)) defenderPower += 2;
    emit(state, { type: 'attackGuardian', side, lane, targetLane, amount: power, back: defenderPower });
    note(state, `${attackerDef.name} battles ${defenderDef.name}${bonusNote}.`);
    damageGuardian(state, foe, targetLane, power, false);
    damageGuardian(state, side, lane, defenderPower, false);
  }
  sweepDeaths(state);
  checkWinner(state);
  return true;
}

export function clearJustPlayed(state) {
  for (const side of ['player', 'foe']) {
    for (const guardian of state.keepers[side].lanes) {
      if (guardian) guardian.justPlayed = false;
    }
  }
}
