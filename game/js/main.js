// main.js — Emberfall bootstrap and game flow.
// Owns the screen (title / duel / end), selection, prompts, the foe's
// animated turn, event-to-effect translation, and the deterministic
// screenshot scenes (?scene=duel|title|victory|defeat&seed=N), which reach
// their states by playing real turns through the same rules functions.

import { CARD_BY_ID } from './cards.js';
import {
  attack, attackTargets, chooseKindle, clearJustPlayed, createMatch,
  drainEvents, endTurn, playCard, playableTargets,
} from './state.js';
import { applyAction, chooseAction, listActions, runAiTurn } from './ai.js';
import { renderStage } from './render.js';
import { bindInput } from './input.js';
import {
  burstAt, floatingText, goldenRain, isMuted, shakeStage, sounds,
  startEmberCanvas, toggleMute,
} from './effects.js';

const LANE_X = [318, 640, 962];
const view = {
  screen: 'title', state: null, difficulty: 'flame', selection: null,
  prompt: '', showHelp: false, tutorialStep: null, muted: false, canCast: null,
};
let stage = null;
let floatLayer = null;
let foeTimer = 0;
let rainTimer = 0;

function render() {
  if (stage) renderStage(stage, view);
}

function setPrompt(text) { view.prompt = text; }

function lanePoint(side, lane) {
  return { x: LANE_X[lane], y: side === 'foe' ? 205 : 462 };
}

// Translate state events into floating numbers, bursts and synth sounds.
function playEvents() {
  if (!view.state || !stage) { drainEvents(view.state || { events: [] }); return; }
  for (const event of drainEvents(view.state)) {
    if (event.type === 'guardianDamage') {
      const p = lanePoint(event.side, event.lane);
      floatingText(floatLayer, p.x, p.y - 40, `-${event.amount}`, 'damage');
      burstAt(stage, p.x, p.y, '#ff7a2f', 14);
    } else if (event.type === 'faceDamage') {
      const x = event.side === 'foe' ? 150 : 150;
      const y = event.side === 'foe' ? 58 : 640;
      floatingText(floatLayer, x, y, `-${event.amount} flame`, 'damage big');
      burstAt(stage, x, y + 20, '#ff5a2f', 26);
      if (event.side === 'player') { shakeStage(stage); sounds.hurt(); }
    } else if (event.type === 'heal') {
      const y = event.side === 'foe' ? 58 : 640;
      floatingText(floatLayer, 150, y, `+${event.amount} flame`, 'heal');
      sounds.heal();
    } else if (event.type === 'play') {
      sounds.play();
      if (event.lane !== null && event.lane !== undefined) {
        const p = lanePoint(event.side, event.lane);
        burstAt(stage, p.x, p.y + 60, '#ffb35e', 18);
      }
    } else if (event.type === 'attackGuardian' || event.type === 'attackFace') {
      sounds.attack();
    } else if (event.type === 'death') {
      const p = lanePoint(event.side, event.lane);
      burstAt(stage, p.x, p.y, '#9a8a7a', 30);
      floatingText(floatLayer, p.x, p.y - 60, 'ash', 'ash');
      sounds.death();
    } else if (event.type === 'kindle' || event.type === 'tripleKindle') {
      sounds.kindle();
      burstAt(stage, 640, 330, '#ffd95e', 36);
    } else if (event.type === 'ward') {
      const p = lanePoint(event.side, event.lane);
      floatingText(floatLayer, p.x, p.y - 60, 'ward!', 'heal');
    } else if (event.type === 'freeze') {
      const p = lanePoint(event.side, event.lane);
      floatingText(floatLayer, p.x, p.y - 60, 'frozen', 'frost');
      sounds.spell();
    } else if (event.type === 'buff') {
      const p = lanePoint(event.side, event.lane);
      floatingText(floatLayer, p.x, p.y - 60, '+power', 'heal');
    } else if (event.type === 'draw' && event.side === 'player') {
      sounds.draw();
    } else if (event.type === 'gameOver') {
      if (event.winner === 'player') { sounds.win(); goldenRain(stage); }
      else sounds.lose();
    }
  }
}

function afterAction() {
  render();
  playEvents();
  const state = view.state;
  if (state && state.winner && view.screen === 'duel') {
    setTimeout(() => {
      view.screen = 'end';
      render();
      playEvents();
      if (state.winner === 'player') startVictoryRain();
    }, 900);
  }
  setTimeout(() => { if (view.state) clearJustPlayed(view.state); }, 650);
}

// Golden ember rain keeps falling around the victory panel until the
// player leaves it; defeat gets no such flourish.
function startVictoryRain() {
  stopVictoryRain();
  goldenRain(stage);
  rainTimer = setInterval(() => goldenRain(stage), 1150);
}
function stopVictoryRain() {
  if (rainTimer) clearInterval(rainTimer);
  rainTimer = 0;
}

function startDuel(seed, withTutorial = true) {
  stopVictoryRain();
  view.state = createMatch(seed, view.difficulty);
  view.screen = 'duel';
  view.selection = null;
  view.canCast = null;
  view.tutorialStep = withTutorial ? 0 : null;
  setPrompt('Your move, Keeper. Play guardians to the hearth lanes, then End Turn.');
  drainEvents(view.state);
  afterAction();
}

function foeStep() {
  const state = view.state;
  if (!state || state.winner || state.active !== 'foe') return;
  const action = chooseAction(state, 'foe', state.difficulty);
  if (action && applyAction(state, 'foe', action)) {
    afterAction();
    foeTimer = setTimeout(foeStep, 820);
    return;
  }
  endTurn(state, 'foe');
  setPrompt(`Round ${state.round}. The attuned hearth glows — plan around the foe intent.`);
  sounds.turn();
  afterAction();
}

function finishPlayerTurn() {
  const state = view.state;
  if (!state || state.active !== 'player' || state.pendingKindle || state.winner) return;
  view.selection = null;
  view.canCast = null;
  endTurn(state, 'player');
  setPrompt('The Ashen Keeper stirs…');
  afterAction();
  foeTimer = setTimeout(foeStep, 700);
}

function selectHandCard(index) {
  const state = view.state;
  if (!state || state.active !== 'player' || state.pendingKindle) return;
  const card = state.keepers.player.hand[index];
  if (!card) return;
  const def = CARD_BY_ID[card.id];
  const targets = playableTargets(state, 'player', index);
  if (targets.length === 0) {
    setPrompt(def.kind === 'creature'
      ? `${def.name} cannot be played now — check ember and open lanes.`
      : `${def.name} has no valid target right now.`);
    view.selection = null;
    view.canCast = null;
    render();
    return;
  }
  if (view.selection?.type === 'hand' && view.selection.index === index && def.target === 'none') {
    castSelected();
    return;
  }
  view.selection = { type: 'hand', index };
  view.canCast = def.target === 'none' ? def.name : null;
  sounds.click();
  setPrompt(def.kind === 'creature'
    ? `${def.name}: choose a glowing hearth lane.`
    : def.target === 'none'
      ? `${def.name}: press Cast (or click it again).`
      : def.target === 'ownMove'
        ? `${def.name}: choose your guardian, then its new lane.`
        : `${def.name}: choose a glowing target.`);
  render();
}

function castSelected() {
  const state = view.state;
  if (!state || view.selection?.type !== 'hand') return;
  const index = view.selection.index;
  view.selection = null;
  view.canCast = null;
  if (playCard(state, 'player', index, { cast: true })) {
    sounds.spell();
    setPrompt(state.pendingKindle ? 'Kindle! Choose your gift.' : 'The spell settles over the table.');
  }
  afterAction();
}

function clickLane(side, lane) {
  const state = view.state;
  if (!state || state.active !== 'player' || state.pendingKindle || state.winner) return;
  const selection = view.selection;
  if (selection?.type === 'hand') {
    const def = CARD_BY_ID[state.keepers.player.hand[selection.index].id];
    const targets = playableTargets(state, 'player', selection.index);
    if (def.target === 'ownMove' && side === 'player' && state.keepers.player.lanes[lane]
        && selection.fromLane === undefined) {
      selection.fromLane = lane;
      setPrompt(`${def.name}: now choose the empty lane to move to.`);
      render();
      return;
    }
    const choice = targets.find((t) =>
      (t.lane !== undefined && side === 'player' && t.lane === lane)
      || (t.targetLane === lane && t.targetSide === side && t.destLane === undefined)
      || (t.destLane === lane && side === 'player' && t.targetLane === selection.fromLane));
    if (choice) {
      const index = selection.index;
      view.selection = null;
      view.canCast = null;
      if (playCard(state, 'player', index, choice)) {
        if (def.kind === 'spell') sounds.spell();
        setPrompt(state.pendingKindle ? 'Kindle! Choose your gift.' : 'Played. Anything else before End Turn?');
      }
      afterAction();
      return;
    }
    setPrompt('That lane is not a legal target for the selected card.');
    render();
    return;
  }
  if (selection?.type === 'guardian') {
    if (side === 'foe' && attackTargets(state, 'player', selection.lane).some((t) => t.targetLane === lane)) {
      const from = selection.lane;
      view.selection = null;
      attack(state, 'player', from, lane);
      setPrompt('Steel, claw and suit advantage decide it.');
      afterAction();
      return;
    }
    if (side === 'player' && lane !== selection.lane) {
      selectGuardian(lane);
      return;
    }
    view.selection = null;
    render();
    return;
  }
  if (side === 'player') selectGuardian(lane);
}

function selectGuardian(lane) {
  const state = view.state;
  const guardian = state.keepers.player.lanes[lane];
  if (!guardian) return;
  const def = CARD_BY_ID[guardian.id];
  if (!guardian.ready || guardian.frozen) {
    setPrompt(guardian.frozen
      ? `${def.name} is frozen and cannot attack this turn.`
      : `${def.name} just arrived — it attacks from next turn (Swift aside).`);
    view.selection = null;
    render();
    return;
  }
  view.selection = { type: 'guardian', lane };
  const targets = attackTargets(state, 'player', lane);
  setPrompt(targets.some((t) => t.targetLane === -1)
    ? `${def.name} can strike the Ashen Keeper directly — click the foe portrait!`
    : `${def.name} is ready — click the guardian opposite to battle.`);
  sounds.click();
  render();
}

function clickFoeFace() {
  const state = view.state;
  if (!state || state.active !== 'player' || state.pendingKindle) return;
  const selection = view.selection;
  if (selection?.type === 'guardian'
      && attackTargets(state, 'player', selection.lane).some((t) => t.targetLane === -1)) {
    const from = selection.lane;
    view.selection = null;
    attack(state, 'player', from, -1);
    setPrompt('A direct strike on the Ashen Keeper\'s flame!');
    afterAction();
    return;
  }
  if (selection?.type === 'hand') {
    const choice = playableTargets(state, 'player', selection.index)
      .find((t) => t.targetSide === 'foe' && t.targetLane === -1);
    if (choice) {
      const index = selection.index;
      view.selection = null;
      view.canCast = null;
      playCard(state, 'player', index, choice);
      sounds.spell();
      setPrompt(state.pendingKindle ? 'Kindle! Choose your gift.' : 'Burn straight to the flame.');
      afterAction();
      return;
    }
    setPrompt('A Guard stands in the way — face spells cannot slip past it.');
    render();
  }
}

const controller = {
  onAction(action, data) {
    if (action === 'start') {
      sounds.click();
      startDuel(Math.floor(Math.random() * 1e9));
    } else if (action === 'difficulty') {
      view.difficulty = data.id;
      sounds.click();
      render();
    } else if (action === 'help') {
      view.showHelp = true;
      render();
    } else if (action === 'close-help') {
      view.showHelp = false;
      render();
    } else if (action === 'mute') {
      view.muted = toggleMute();
      render();
    } else if (action === 'hand') {
      selectHandCard(Number(data.index));
    } else if (action === 'lane') {
      clickLane(data.side, Number(data.lane));
    } else if (action === 'foe-face') {
      clickFoeFace();
    } else if (action === 'cast') {
      castSelected();
    } else if (action === 'kindle') {
      if (view.state && chooseKindle(view.state, 'player', data.gift)) {
        setPrompt('The kindle gift settles. Keep the pressure on.');
        afterAction();
      }
    } else if (action === 'end-turn') {
      finishPlayerTurn();
    } else if (action === 'rematch') {
      startDuel(Math.floor(Math.random() * 1e9), false);
    } else if (action === 'to-title') {
      clearTimeout(foeTimer);
      stopVictoryRain();
      view.screen = 'title';
      view.state = null;
      render();
    } else if (action === 'tutorial-next') {
      view.tutorialStep = view.tutorialStep >= 2 ? null : view.tutorialStep + 1;
      render();
    } else if (action === 'tutorial-skip') {
      view.tutorialStep = null;
      render();
    } else if (action === 'background') {
      if (view.selection) { view.selection = null; view.canCast = null; render(); }
    }
  },
  onKey(key) {
    if (view.showHelp) {
      if (key === 'escape' || key === 'help' || key === 'confirm') {
        view.showHelp = false;
        render();
      }
      return;
    }
    if (view.screen === 'title') {
      if (key === 'confirm') startDuel(Math.floor(Math.random() * 1e9));
      else if (key === 'help') { view.showHelp = true; render(); }
      return;
    }
    if (view.screen === 'end') {
      if (key === 'confirm') startDuel(Math.floor(Math.random() * 1e9), false);
      return;
    }
    if (key.startsWith('hand-')) {
      selectHandCard(Number(key.slice(5)));
    } else if (key.startsWith('lane-')) {
      const lane = Number(key.slice(5));
      const selection = view.selection;
      if (selection?.type === 'hand') {
        const state = view.state;
        const targets = playableTargets(state, 'player', selection.index);
        const preferred = targets.find((t) => t.lane === lane)
          || targets.find((t) => t.targetLane === lane && t.targetSide === 'foe')
          || targets.find((t) => t.targetLane === lane && t.targetSide === 'player')
          || targets.find((t) => t.destLane === lane);
        if (preferred) clickLane(preferred.targetSide || 'player', preferred.destLane ?? lane);
        else { setPrompt('No legal play in that lane for the selected card.'); render(); }
      } else if (selection?.type === 'guardian') {
        clickLane('foe', lane);
      } else {
        selectGuardian(lane);
      }
    } else if (key === 'confirm') {
      if (view.canCast) castSelected();
      else finishPlayerTurn();
    } else if (key === 'escape') {
      view.selection = null;
      view.canCast = null;
      render();
    } else if (key === 'help') {
      view.showHelp = true;
      render();
    } else if (key === 'mute') {
      view.muted = toggleMute();
      render();
    }
  },
};

// --- deterministic screenshot scenes --------------------------------------
// Each scene plays real turns through state.js/ai.js, so the screenshot is
// an honest render of a reachable position, never a staged picture.

function advanceToRichPosition(seed) {
  const state = createMatch(seed, 'flame');
  let guard = 0;
  const boardCount = () => ['player', 'foe']
    .reduce((n, side) => n + state.keepers[side].lanes.filter(Boolean).length, 0);
  while (!state.winner && guard < 30) {
    guard += 1;
    if (state.active === 'player' && state.round >= 5 && boardCount() >= 4
        && state.keepers.player.hand.length >= 4) break;
    runAiTurn(state, state.active, 'flame');
  }
  return state;
}

export function buildDuelScene(seed) {
  const base = advanceToRichPosition(seed);
  // Try to light a Kindle so the choice prompt shows: play two affordable
  // cards that share a suit (Star wild) through the real rules. Each pair is
  // attempted on a fresh replay of the same seed, so a failed pair never
  // disturbs the position.
  if (!base.winner && base.active === 'player') {
    const handIds = base.keepers.player.hand.map((card) => card.id);
    for (let i = 0; i < handIds.length; i += 1) {
      for (let j = 0; j < handIds.length; j += 1) {
        if (i === j) continue;
        const a = CARD_BY_ID[handIds[i]];
        const b = CARD_BY_ID[handIds[j]];
        if (!(a.suit === b.suit || a.suit === 'star' || b.suit === 'star')) continue;
        const trial = advanceToRichPosition(seed);
        const firstIndex = trial.keepers.player.hand.findIndex((c) => c.id === a.id);
        const first = listActions(trial, 'player')
          .find((act) => act.kind === 'play' && act.handIndex === firstIndex);
        if (!first || !applyAction(trial, 'player', first)) continue;
        if (trial.pendingKindle) { drainEvents(trial); clearJustPlayed(trial); return trial; }
        const secondIndex = trial.keepers.player.hand.findIndex((c) => c.id === b.id);
        if (secondIndex < 0) continue;
        const second = listActions(trial, 'player')
          .find((act) => act.kind === 'play' && act.handIndex === secondIndex);
        if (second && applyAction(trial, 'player', second) && trial.pendingKindle) {
          drainEvents(trial);
          clearJustPlayed(trial);
          return trial;
        }
      }
    }
  }
  drainEvents(base);
  clearJustPlayed(base);
  return base;
}

export function buildEndScene(seed, wantWinner) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const difficulty = wantWinner === 'player' ? 'ember' : 'inferno';
    const state = createMatch(seed + attempt, difficulty);
    let guard = 0;
    while (!state.winner && guard < 80) {
      guard += 1;
      const side = state.active;
      const quality = (side === 'player') === (wantWinner === 'player') ? 'inferno' : 'ember';
      runAiTurn(state, side, quality);
    }
    if (state.winner === wantWinner) {
      drainEvents(state);
      clearJustPlayed(state);
      return state;
    }
  }
  return createMatch(seed, 'flame');
}

function bootstrap() {
  stage = document.getElementById('stage');
  floatLayer = document.getElementById('float-layer');
  startEmberCanvas(document.getElementById('embers'));
  bindInput(stage, controller);
  const params = new URLSearchParams(window.location.search);
  const scene = params.get('scene');
  const seed = Number(params.get('seed') || 20261218);
  if (params.get('difficulty')) view.difficulty = params.get('difficulty');
  if (scene === 'duel') {
    view.state = buildDuelScene(seed);
    view.screen = 'duel';
    setPrompt(view.state.pendingKindle
      ? 'Kindle! Two of a suit — choose your gift.'
      : 'Your move, Keeper. Read the foe intent, then strike.');
  } else if (scene === 'victory' || scene === 'defeat') {
    view.state = buildEndScene(seed, scene === 'victory' ? 'player' : 'foe');
    view.screen = 'end';
    if (scene === 'victory') setTimeout(startVictoryRain, 60);
  } else {
    view.screen = 'title';
  }
  view.muted = isMuted();
  render();
  // Fit the fixed 1280x720 stage into any window while keeping proportions.
  const fit = () => {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  };
  window.addEventListener('resize', fit);
  fit();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
}
