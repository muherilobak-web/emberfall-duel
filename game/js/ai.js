// ai.js — the Ashen Keeper's brain, and the honest intent shown to the player.
// The intent badge is computed by the very same scoring the AI will use on
// its turn, so what you read is what you can counter. The AI never sees the
// player's hand; difficulty changes only its life total and pick quality.

import { CARD_BY_ID, suitBeats } from './cards.js';
import {
  attack, attackTargets, chooseKindle, currentAttunement, effectiveHealth,
  effectivePower, endTurn, foeOf, playCard, playableTargets,
} from './state.js';

function laneValue(state, side, lane) {
  const guardian = state.keepers[side].lanes[lane];
  if (!guardian) return 0;
  return effectivePower(state, side, lane) * 1.4 + effectiveHealth(state, side, lane);
}

// Score one candidate action for `side`. Higher is better for that side.
function scorePlay(state, side, handIndex, choice) {
  const foe = foeOf(side);
  const def = CARD_BY_ID[state.keepers[side].hand[handIndex].id];
  const att = currentAttunement(state);
  let score = def.cost * 1.6; // spend ember, do not waste the turn
  if (def.kind === 'creature') {
    score += def.power * 1.3 + def.health;
    const enemy = state.keepers[foe].lanes[choice.lane];
    if (!enemy) score += 4.5; // an open lane threatens face damage next turn
    if (enemy) {
      const enemyDef = CARD_BY_ID[enemy.id];
      if (suitBeats(def.suit, enemyDef.suit)) score += 3.5;
      if (suitBeats(enemyDef.suit, def.suit)) score -= 2.5;
      if (def.power >= effectiveHealth(state, foe, choice.lane)) score += 3;
    }
    if (att.lane === choice.lane && att.suit === def.suit) score += 3;
    if (def.keyword === 'swift' && !enemy) score += def.power * 1.2;
    if (def.keyword === 'guard') score += 1.5;
    if (def.keyword === 'kindler' || def.keyword === 'surge') score += 1.2;
  } else if (def.spell === 'bolt') {
    if (choice.targetLane === -1) {
      score += state.keepers[foe].life <= 3 ? 100 : 2.5; // burn only for lethal
    } else if (choice.targetSide === foe) {
      const targetPower = effectivePower(state, foe, choice.targetLane);
      const kills = effectiveHealth(state, foe, choice.targetLane) <= 3;
      score += kills ? 3 + targetPower * 1.5 : targetPower * 0.4;
      if (targetPower < 4 && !kills) score -= 4; // save removal for real threats
    } else score -= 20;
  } else if (def.spell === 'starfall') {
    let hits = 0;
    for (let lane = 0; lane < 3; lane += 1) {
      if (state.keepers[foe].lanes[lane]) {
        hits += 1;
        if (effectiveHealth(state, foe, lane) <= 2) score += 5;
      }
    }
    score += hits * 2 - (hits === 0 ? 12 : 0);
  } else if (def.spell === 'rain') {
    score += state.keepers[side].life <= 12 ? 6 : 1.5;
  } else if (def.spell === 'snare') {
    score += effectivePower(state, foe, choice.targetLane) * 1.1;
  } else if (def.spell === 'blessing') {
    score += 4 + (state.keepers[foe].lanes[choice.targetLane] ? 0 : 2);
  } else if (def.spell === 'shift') {
    const moving = state.keepers[side].lanes[choice.targetLane];
    const destEnemy = state.keepers[foe].lanes[choice.destLane];
    score += destEnemy ? -2 : 3.5; // sidestep into an open lane
    if (moving && att.lane === choice.destLane && att.suit === CARD_BY_ID[moving.id].suit) score += 3;
  }
  // Kindle synergy: a second card of a suit already played is worth a gift.
  const played = state.keepers[side].suitsPlayed;
  if (!state.keepers[side].kindleFired && ((played[def.suit] || 0) > 0 || (played.star || 0) > 0 || def.suit === 'star' && Object.keys(played).length > 0)) {
    score += 3.2;
  }
  return score;
}

function scoreAttack(state, side, lane, targetLane) {
  const foe = foeOf(side);
  const power = effectivePower(state, side, lane);
  if (targetLane === -1) {
    if (power >= state.keepers[foe].life) return 200; // lethal first
    return 6 + power * 1.6;
  }
  const myHealth = effectiveHealth(state, side, lane);
  const theirHealth = effectiveHealth(state, foe, targetLane);
  const theirPower = effectivePower(state, foe, targetLane);
  const myDef = CARD_BY_ID[state.keepers[side].lanes[lane].id];
  const theirDef = CARD_BY_ID[state.keepers[foe].lanes[targetLane].id];
  const myHit = power + (suitBeats(myDef.suit, theirDef.suit) ? 2 : 0);
  const theirHit = theirPower + (suitBeats(theirDef.suit, myDef.suit) ? 2 : 0);
  const kills = myHit >= theirHealth;
  const dies = theirHit >= myHealth;
  let score = 2;
  if (kills && !dies) score += 9 + theirPower;
  else if (kills && dies) score += 3 + (theirPower - power) * 0.8;
  else if (!kills && dies) score -= 7;
  else score += myHit * 0.5;
  return score;
}

export function listActions(state, side) {
  const actions = [];
  if (state.winner || state.active !== side) return actions;
  if (state.pendingKindle === side) {
    return [{ kind: 'kindle', gift: bestKindleGift(state, side), score: 50 }];
  }
  const keeper = state.keepers[side];
  for (let i = 0; i < keeper.hand.length; i += 1) {
    for (const choice of playableTargets(state, side, i)) {
      actions.push({ kind: 'play', handIndex: i, choice, score: scorePlay(state, side, i, choice) });
    }
  }
  for (let lane = 0; lane < 3; lane += 1) {
    for (const target of attackTargets(state, side, lane)) {
      actions.push({ kind: 'attack', lane, targetLane: target.targetLane, score: scoreAttack(state, side, lane, target.targetLane) });
    }
  }
  actions.sort((a, b) => b.score - a.score);
  return actions;
}

export function bestKindleGift(state, side) {
  const keeper = state.keepers[side];
  if (keeper.life <= 8) return 'flame';
  if (keeper.hand.length <= 2) return 'draw';
  if (keeper.lanes.some(Boolean)) return 'strength';
  return 'draw';
}

// Pick the next action. Ember difficulty sometimes takes a lesser line;
// Inferno always takes the best and presses face harder.
export function chooseAction(state, side, difficulty = 'flame') {
  const actions = listActions(state, side);
  if (actions.length === 0) return null;
  const best = actions[0];
  if (best.score < 1.2) return null; // nothing worth doing: end the turn
  if (difficulty === 'ember' && actions.length > 1 && state.rng() < 0.45) {
    const decent = actions.filter((a) => a.score > 1.2).slice(0, 4);
    return decent[Math.floor(state.rng() * decent.length)];
  }
  return best;
}

export function applyAction(state, side, action) {
  if (!action) return false;
  if (action.kind === 'play') return playCard(state, side, action.handIndex, action.choice);
  if (action.kind === 'attack') return attack(state, side, action.lane, action.targetLane);
  if (action.kind === 'kindle') return chooseKindle(state, side, action.gift);
  return false;
}

// Run a whole AI turn at once (tests, screenshot scenes). The live game
// instead steps chooseAction/applyAction with delays so it can be watched.
export function runAiTurn(state, side, difficulty = 'flame') {
  let guard = 0;
  while (!state.winner && guard < 40) {
    guard += 1;
    const action = chooseAction(state, side, difficulty);
    if (!action) break;
    if (!applyAction(state, side, action)) break;
  }
  if (!state.winner) endTurn(state, side);
}

// The readable intent: which lane the foe most wants, and whether it is
// holding burn. Computed from the same scoring used on its real turn,
// projected onto its next ember total.
export function readIntent(state) {
  const foe = state.keepers.foe;
  const nextEmber = Math.min(2 + foe.turnCount + 1, 8);
  let bestLane = -1;
  let bestScore = -Infinity;
  let holdingBurn = false;
  for (const card of foe.hand) {
    const def = CARD_BY_ID[card.id];
    if (def.spell === 'bolt') holdingBurn = true;
    if (def.kind !== 'creature' || def.cost > nextEmber) continue;
    for (let lane = 0; lane < 3; lane += 1) {
      if (foe.lanes[lane]) continue;
      const savedEmber = foe.ember;
      foe.ember = nextEmber;
      const score = scorePlay(state, 'foe', foe.hand.indexOf(card), { lane });
      foe.ember = savedEmber;
      if (score > bestScore) { bestScore = score; bestLane = lane; }
    }
  }
  if (bestLane === -1) {
    // No creature coming: it wants the lane where it already stands strongest.
    let strongest = -1;
    for (let lane = 0; lane < 3; lane += 1) {
      const value = laneValue(state, 'foe', lane);
      if (value > strongest) { strongest = value; bestLane = lane; }
    }
    if (strongest <= 0) bestLane = currentAttunement(state).lane;
  }
  return { lane: bestLane, holdingBurn };
}
