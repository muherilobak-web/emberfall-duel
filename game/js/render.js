// render.js — draws the whole Emberfall table from state: both Keepers,
// three hearth lanes, both hands, HUD, intent, prompts and overlays.
// Pure string building; input.js owns every click and key.

import { CARD_BY_ID, KEYWORD_LABEL, SUITS } from './cards.js';
import {
  DIFFICULTIES, LANES, attackTargets, cardCost, currentAttunement,
  effectiveHealth, effectivePower, nextAttunement, playableTargets,
} from './state.js';
import { cardArt, cardBackArt, flameIcon, keeperPortrait, shieldIcon, suitIcon, swordIcon } from './art.js';
import { readIntent } from './ai.js';

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

export function cardHtml(def, opts = {}) {
  const suit = SUITS[def.suit];
  const classes = ['card', `suit-${def.suit}`, opts.size || 'hand'];
  if (opts.selected) classes.push('selected');
  if (opts.playable) classes.push('playable');
  if (opts.unaffordable) classes.push('unaffordable');
  if (opts.ready) classes.push('ready');
  if (opts.frozen) classes.push('frozen');
  if (opts.justPlayed) classes.push('just-played');
  if (opts.targetable) classes.push('targetable');
  const cost = opts.cost ?? def.cost;
  const discounted = cost < def.cost;
  const stats = def.kind === 'creature'
    ? `<div class="card-stats">
         <span class="stat power ${opts.powerBuffed ? 'buffed' : ''}">${swordIcon(17)}<b>${opts.power ?? def.power}</b></span>
         <span class="stat health ${opts.damaged ? 'hurt' : ''}">${shieldIcon(17)}<b>${opts.health ?? def.health}</b></span>
       </div>`
    : `<div class="card-stats spell-stats"><span class="keyword">${suit.name} Spell</span></div>`;
  const badges = [
    def.kind === 'creature'
      ? `<span class="mini-badge keyword-badge">${def.keyword ? KEYWORD_LABEL[def.keyword] : suit.name}</span>` : '',
    opts.wardUp ? '<span class="mini-badge ward-badge" title="Ward ready">Ward</span>' : '',
    opts.frozen ? '<span class="mini-badge frozen-badge">Frozen</span>' : '',
    opts.attuned ? `<span class="mini-badge attuned-badge">${suitIcon(def.suit, 13)} +1/+1</span>` : '',
  ].join('');
  return `<article class="${classes.join(' ')}" ${opts.attrs || ''} title="${esc(def.name)} — ${esc(def.text)}">
    <div class="card-top">
      <span class="cost-gem ${discounted ? 'discounted' : ''}">${cost}</span>
      <span class="card-suit">${suitIcon(def.suit, 26)}</span>
    </div>
    <div class="card-art">${cardArt(def)}${badges}</div>
    <h3 class="card-name">${esc(def.name)}</h3>
    ${opts.size === 'hand' ? `<p class="card-text">${esc(def.text)}</p>` : ''}
    ${stats}
  </article>`;
}

function guardianSlotHtml(state, side, lane, view) {
  const guardian = state.keepers[side].lanes[lane];
  const att = currentAttunement(state);
  const isAttunedLane = att.lane === lane;
  let inner;
  if (!guardian) {
    const canDrop = view.dropLanes.has(`${side}:${lane}`);
    inner = `<div class="empty-slot ${canDrop ? 'drop-target' : ''}" data-action="lane" data-side="${side}" data-lane="${lane}">
      <span class="slot-flame">${flameIcon(30, isAttunedLane)}</span>
      <span class="slot-label">${side === 'player' ? 'Your guardian' : 'Foe guardian'}</span>
    </div>`;
  } else {
    const def = CARD_BY_ID[guardian.id];
    const power = effectivePower(state, side, lane);
    const health = effectiveHealth(state, side, lane);
    inner = cardHtml(def, {
      size: 'board', power, health,
      powerBuffed: power > def.power,
      damaged: guardian.damage > 0,
      ready: side === 'player' && guardian.ready && !guardian.frozen && state.active === 'player',
      frozen: guardian.frozen,
      justPlayed: guardian.justPlayed,
      wardUp: def.keyword === 'ward' && !guardian.wardUsed,
      attuned: isAttunedLane && att.suit === def.suit,
      selected: view.selection?.type === 'guardian' && view.selection.lane === lane && side === 'player',
      targetable: view.dropLanes.has(`${side}:${lane}`),
      attrs: `data-action="lane" data-side="${side}" data-lane="${lane}"`,
    });
  }
  return `<div class="slot slot-${side}">${inner}</div>`;
}

function laneHtml(state, lane, view) {
  const att = currentAttunement(state);
  const isAttuned = att.lane === lane;
  return `<section class="lane ${isAttuned ? `attuned attuned-${att.suit}` : ''}">
    ${isAttuned ? `<div class="attune-watermark" aria-hidden="true">${suitIcon(att.suit, 168)}</div>` : ''}
    ${guardianSlotHtml(state, 'foe', lane, view)}
    <div class="hearth">
      ${isAttuned
        ? `<span class="attune-icon" title="${SUITS[att.suit].name} attunement">${suitIcon(att.suit, 42)}</span>`
        : `<span class="hearth-flames">${flameIcon(17, true)}${flameIcon(23, true)}${flameIcon(17, true)}</span>`}
      <span class="lane-name">${LANES[lane]}</span>
      ${isAttuned
        ? `<span class="attune-badge">${SUITS[att.suit].name} +1/+1</span>`
        : ''}
    </div>
    ${guardianSlotHtml(state, 'player', lane, view)}
  </section>`;
}

function emberGems(keeper) {
  let gems = '';
  for (let i = 0; i < Math.max(keeper.emberMax, keeper.ember); i += 1) {
    gems += `<span class="gem ${i < keeper.ember ? 'lit' : ''}"></span>`;
  }
  return `<div class="ember-row" title="Ember: spend it to play cards">${gems}<b>${keeper.ember}/${keeper.emberMax}</b></div>`;
}

function foeHandHtml(state) {
  const count = state.keepers.foe.hand.length;
  let backs = '';
  for (let i = 0; i < count; i += 1) {
    const tilt = (i - (count - 1) / 2) * 4;
    backs += `<div class="foe-card" style="transform:rotate(${tilt}deg) translateY(${Math.abs(i - (count - 1) / 2) * 3}px)">${cardBackArt()}</div>`;
  }
  return `<div class="foe-hand" title="The Ashen Keeper holds ${count} cards">${backs}<span class="hand-count">${count}</span></div>`;
}

function playerHandHtml(state, view) {
  const keeper = state.keepers.player;
  const count = keeper.hand.length;
  const cards = keeper.hand.map((card, index) => {
    const def = CARD_BY_ID[card.id];
    const cost = cardCost(state, 'player', card.id);
    const playable = state.active === 'player' && playableTargets(state, 'player', index).length > 0;
    const tilt = (index - (count - 1) / 2) * 2.1;
    const lift = Math.abs(index - (count - 1) / 2) * 3;
    const overlap = count <= 5 ? -3 : count <= 6 ? -15 : -27;
    return `<div class="hand-slot" style="transform:rotate(${tilt}deg) translateY(${lift}px);z-index:${index + 1};margin:0 ${overlap}px">
      ${cardHtml(def, {
        size: 'hand', cost, playable,
        unaffordable: cost > keeper.ember,
        selected: view.selection?.type === 'hand' && view.selection.index === index,
        attrs: `data-action="hand" data-index="${index}"`,
      })}
      <span class="key-hint">${index + 1}</span>
    </div>`;
  }).join('');
  return `<div class="player-hand">${cards || '<p class="empty-hand">No cards in hand</p>'}</div>`;
}

function kindlePromptHtml(state) {
  if (state.pendingKindle !== 'player') return '';
  return `<div class="kindle-prompt" role="dialog" aria-label="Kindle gift">
    <div class="kindle-title">${flameIcon(26, true)} KINDLE! <span>Two of a suit — choose your gift</span></div>
    <div class="kindle-choices">
      <button data-action="kindle" data-gift="flame">${flameIcon(22, true)}<b>+2 Flame</b><small>heal your hearth</small></button>
      <button data-action="kindle" data-gift="draw">${suitIcon('star', 22)}<b>Draw 1</b><small>a fresh card</small></button>
      <button data-action="kindle" data-gift="strength">${swordIcon(22)}<b>+1/+1</b><small>your weakest guardian</small></button>
    </div>
  </div>`;
}

function promptBarHtml(state, view) {
  if (state.pendingKindle === 'player') return '';
  const lastLog = state.log[state.log.length - 1] || '';
  const castButton = view.canCast
    ? `<button class="cast-button" data-action="cast">Cast ${esc(view.canCast)}</button>` : '';
  return `<div class="prompt-bar">
    <span class="prompt-text">${esc(view.prompt || lastLog)}</span>${castButton}
  </div>`;
}

function tutorialHtml(view) {
  if (view.tutorialStep === null || view.tutorialStep === undefined) return '';
  const steps = [
    'Welcome, Keeper. Click a glowing card in your hand, then click a hearth lane to play its guardian there. Ember gems pay the cost.',
    'Guardians attack from the next turn (Swift ones right away). Click your ready guardian, then its target: the foe opposite, or the Ashen Keeper when that lane is open.',
    'Two cards of one suit in a turn kindle a gift. Watch the foe intent marker and the attuned lane, then press End Turn.',
  ];
  const step = Math.min(view.tutorialStep, steps.length - 1);
  return `<aside class="tutorial">
    <b>First duel — ${step + 1} of 3</b>
    <p>${steps[step]}</p>
    <div><button data-action="tutorial-next">${step === 2 ? 'Begin!' : 'Next'}</button>
    <button data-action="tutorial-skip" class="ghost">Skip</button></div>
  </aside>`;
}

function duelHtml(state, view) {
  const player = state.keepers.player;
  const foe = state.keepers.foe;
  const next = nextAttunement(state);
  const intent = view.intent;
  const yourTurn = state.active === 'player' && !state.winner;
  return `
  <header class="foe-bar">
    <div class="keeper-panel foe-panel ${view.faceTargetable ? 'face-targetable' : ''}" data-action="foe-face" title="The Ashen Keeper">
      ${keeperPortrait('foe', 58)}
      <div class="keeper-meta">
        <span class="keeper-name">The Ashen Keeper</span>
        <span class="life-total">${flameIcon(24, foe.life > 0)}<b>${Math.max(foe.life, 0)}</b><small>flame</small></span>
      </div>
    </div>
    <div class="foe-center">
      ${foeHandHtml(state)}
      <div class="intent-badge" title="Honest intent: computed from the same scoring the foe will use">
        ${suitIcon('ember', 17)} Intent: <b>${LANES[intent.lane]}</b>${intent.holdingBurn ? `<span class="burn-flag">${flameIcon(16, true)} holding burn</span>` : ''}
      </div>
    </div>
    <div class="top-right">
      <div class="round-chip">Round <b>${state.round}</b></div>
      <div class="next-chip">Next attunement ${suitIcon(next.suit, 16)} ${SUITS[next.suit].name} → ${LANES[next.lane].replace(' Hearth', '')}</div>
      <div class="deck-chip">Foe deck ${foe.deck.length} · Your deck ${player.deck.length}</div>
      <div class="icon-buttons">
        <button data-action="help" title="How to play (H)">? Help</button>
        <button data-action="mute" title="Sound on/off (M)">${view.muted ? 'Sound off' : 'Sound on'}</button>
      </div>
    </div>
  </header>
  <main class="lanes">${[0, 1, 2].map((lane) => laneHtml(state, lane, view)).join('')}</main>
  ${kindlePromptHtml(state)}
  ${promptBarHtml(state, view)}
  <footer class="player-bar">
    <div class="keeper-panel player-panel">
      ${keeperPortrait('player', 58)}
      <div class="keeper-meta">
        <span class="keeper-name">You, Hearth Keeper</span>
        <span class="life-total">${flameIcon(24, player.life > 0)}<b>${Math.max(player.life, 0)}</b><small>flame</small></span>
        ${emberGems(player)}
      </div>
    </div>
    ${playerHandHtml(state, view)}
    <div class="turn-panel">
      <button class="end-turn" data-action="end-turn" ${yourTurn && !state.pendingKindle ? '' : 'disabled'}>
        ${state.winner ? 'Duel over' : state.pendingKindle ? 'Kindle first!' : yourTurn ? 'End Turn' : 'Foe is thinking…'}
      </button>
      <span class="turn-hint">${yourTurn ? 'Space / Enter ends turn' : 'watch the intent marker'}</span>
    </div>
  </footer>
  ${tutorialHtml(view)}`;
}

function titleHtml(view) {
  const suits = ['ember', 'tide', 'thorn', 'star'].map((suit) =>
    `<span class="title-suit suit-${suit}">${suitIcon(suit, 34)}<b>${SUITS[suit].name}</b></span>`).join('');
  const difficulties = Object.values(DIFFICULTIES).map((d) => `
    <button class="difficulty ${view.difficulty === d.id ? 'chosen' : ''}" data-action="difficulty" data-id="${d.id}">
      <b>${d.name}</b><small>foe flame ${d.foeLife}</small><span>${d.blurb}</span>
    </button>`).join('');
  return `<div class="overlay title-screen">
    <div class="title-inner">
      <div class="title-flames">${flameIcon(34, true)}${flameIcon(48, true)}${flameIcon(34, true)}</div>
      <h1>EMBERFALL</h1>
      <p class="tagline">Duel of the Three Hearths — guard your lanes, kindle your suits,<br>and snuff the Ashen Keeper's flame from ${DIFFICULTIES[view.difficulty].foeLife} to 0.</p>
      <div class="title-suits">${suits}</div>
      <p class="triangle-line">Ember burns Thorn · Thorn chokes Tide · Tide douses Ember · Star is wild</p>
      <div class="difficulty-row">${difficulties}</div>
      <div class="title-fan" aria-hidden="true">${['ember-phoenix', 'river-serpent', 'briar-witch', 'astral-sphinx']
        .map((id, i) => `<div class="fan-slot" style="transform:rotate(${(i - 1.5) * 5}deg) translateY(${Math.abs(i - 1.5) * 7}px)">${cardHtml(CARD_BY_ID[id], { size: 'mini' })}</div>`)
        .join('')}</div>
      <div class="title-buttons">
        <button class="start-button" data-action="start">Start the Duel</button>
        <button class="how-button" data-action="help">How to Play</button>
      </div>
      <p class="controls-line">Mouse or keys: 1–8 pick a card · Q W E pick a lane · Space ends turn · H help · M mute</p>
    </div>
  </div>`;
}

function helpHtml() {
  return `<div class="overlay help-screen">
    <div class="help-panel">
      <h2>How to Play Emberfall</h2>
      <div class="help-grid">
        <section><h3>${flameIcon(20, true)} The duel</h3>
          <p>Both Keepers start with a flame of life. Play guardians into the three hearth lanes — one per lane — and attack across: the guardian opposite, or the Keeper when that lane stands open. First flame to 0 loses.</p></section>
        <section><h3>${suitIcon('ember', 20)} Ember &amp; cards</h3>
          <p>Ember gems pay card costs and refill bigger each turn (3, 4, 5… up to 8). Draw a card each turn. Cost is the gem, power the sword, health the shield.</p></section>
        <section><h3>${suitIcon('thorn', 20)} The suit triangle</h3>
          <p>Ember beats Thorn, Thorn beats Tide, Tide beats Ember: the winner strikes for +2 in battle. Star is neutral — and wild for Kindle.</p></section>
        <section><h3>${suitIcon('star', 20)} Kindle combos</h3>
          <p>Play two cards of one suit in a turn to Kindle: choose +2 flame, draw a card, or +1/+1 to your weakest guardian. A third matching card grants all three.</p></section>
        <section><h3>${suitIcon('tide', 20)} Attunement</h3>
          <p>Each round one hearth attunes to a suit; a matching guardian there gains +1/+1. The next attunement is shown up top — plan a round ahead.</p></section>
        <section><h3>${flameIcon(20, true)} Honest intent</h3>
          <p>The badge by the Ashen Keeper names the lane it wants and whether it holds burn. It is computed from the foe's real scoring — counter it.</p></section>
      </div>
      <p class="help-keys">Keywords: <b>Swift</b> attacks at once · <b>Guard</b> blocks face spells · <b>Kindler</b> discounts your next card · <b>Ward</b> shrugs off one spell · <b>Bloom</b> draws on death · <b>Surge</b> grants ember.</p>
      <button class="start-button" data-action="close-help">Back</button>
    </div>
  </div>`;
}

function endHtml(state, view) {
  const won = state.winner === 'player';
  const draw = state.winner === 'draw';
  const stats = state.stats;
  const rows = [
    ['Rounds fought', state.round],
    ['Damage to the Ashen Keeper', stats.damageDealt],
    ['Kindles lit', stats.kindles],
    ['Cards played', stats.cardsPlayed],
    ['Guardians lost', stats.guardiansLost],
    ['Your flame remaining', Math.max(state.keepers.player.life, 0)],
    ['Foe flame remaining', Math.max(state.keepers.foe.life, 0)],
  ].map(([label, value]) => `<div class="stat-row"><span>${label}</span><b>${value}</b></div>`).join('');
  return `<div class="overlay end-screen ${won ? 'victory' : 'defeat'}">
    ${won ? '<div class="victory-rays" aria-hidden="true"></div>' : ''}
    <div class="end-inner">
      <div class="title-flames ${won ? 'flickering' : ''}">${flameIcon(40, won)}${flameIcon(58, won)}${flameIcon(40, won)}</div>
      <h1>${draw ? 'BOTH FLAMES DIE' : won ? 'VICTORY' : 'DEFEAT'}</h1>
      <p class="tagline">${draw
        ? 'Two hearths, one gust of wind. Neither Keeper stands.'
        : won
          ? 'The Ashen Keeper\'s flame gutters out. The three hearths burn for you.'
          : 'Your hearths go dark, one by one. The Ashen Keeper keeps the night — this time.'}</p>
      <div class="end-stats">${rows}</div>
      <div class="title-buttons">
        <button class="start-button" data-action="rematch">Rematch</button>
        <button class="how-button" data-action="to-title">Title Screen</button>
      </div>
      <p class="controls-line">Difficulty: ${DIFFICULTIES[state.difficulty].name} · Seed ${state.seed}</p>
    </div>
  </div>`;
  void view;
}

export function computeDropLanes(state, selection) {
  const drops = new Set();
  if (!selection || state.active !== 'player' || state.pendingKindle) return drops;
  if (selection.type === 'hand') {
    for (const target of playableTargets(state, 'player', selection.index)) {
      if (target.lane !== undefined) drops.add(`player:${target.lane}`);
      if (target.targetLane !== undefined && target.targetLane >= 0) {
        drops.add(`${target.targetSide}:${target.targetLane}`);
      }
    }
  } else if (selection.type === 'guardian') {
    for (const target of attackTargets(state, 'player', selection.lane)) {
      if (target.targetLane >= 0) drops.add(`foe:${target.targetLane}`);
    }
  }
  return drops;
}

export function renderStage(stage, view) {
  const state = view.state;
  let html = '';
  if (view.screen === 'title') {
    html = titleHtml(view);
  } else if (state) {
    const enriched = {
      ...view,
      intent: readIntent(state),
      dropLanes: computeDropLanes(state, view.selection),
      faceTargetable: Boolean(
        (view.selection?.type === 'guardian'
          && attackTargets(state, 'player', view.selection.lane).some((t) => t.targetLane === -1))
        || (view.selection?.type === 'hand'
          && playableTargets(state, 'player', view.selection.index)
            .some((t) => t.targetSide === 'foe' && t.targetLane === -1))),
    };
    html = duelHtml(state, enriched);
    if (view.screen === 'end') html += endHtml(state, view);
  }
  if (view.showHelp) html += helpHtml();
  stage.querySelector('#ui').innerHTML = html;
}
