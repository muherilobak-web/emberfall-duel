# Emberfall — Duel of the Three Hearths

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/muherilobak-web/emberfall-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/muherilobak-web/emberfall-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original lane-battler card game for the browser. Two Keepers tend three
hearths on a warm stone table. Play guardians into the lanes, kindle suit
combos, read the Ashen Keeper's honest intent, and snuff its flame from 24
to 0 before your own hearths go dark.

## How to play

- **Three hearth lanes.** Each lane holds one guardian per side. A guardian
  attacks the foe opposite it, or the enemy Keeper directly when that lane
  stands open. Battles are simultaneous: each side deals its power.
- **Ember is mana.** Your ember gems refill bigger every turn (3, 4, 5, …
  up to 8). Card cost is the amber gem, power the sword, health the shield.
- **Four suits, told apart by colour and shape:** Ember (flame), Tide
  (wave), Thorn (leaf) and Star. The triangle: Ember burns Thorn, Thorn
  chokes Tide, Tide douses Ember — the winning suit strikes for +2. Star is
  neutral and wild.
- **Kindle combos.** Play two cards of one suit in a turn and choose a gift:
  +2 flame, draw a card, or +1/+1 to your weakest guardian. A third matching
  card grants all three at once.
- **Attunement.** Every round one hearth attunes to a suit; a matching
  guardian there gains +1/+1. The next attunement is shown up top, so you
  can plan a round ahead.
- **Honest intent.** The badge beside the Ashen Keeper names the lane it
  most wants and whether it is holding burn. It is computed from the same
  scoring the foe will actually use — read it and counter it.
- **Keywords:** Swift attacks at once, Guard blocks face spells, Kindler
  discounts your next card, Ward shrugs off one spell, Bloom draws on death,
  Surge grants ember. Six spells round out the 20-card pool both Keepers
  share: a burn bolt, healing rain, a freezing snare, starfall, a blessing
  and a lane shift.

Three difficulties (Ember, Flame, Inferno) change the foe's starting flame
and how sharply it plays. A three-step tutorial opens your first duel, and
the How to Play panel explains everything with the suit icons.

## Controls

- Mouse: click a glowing card, then a glowing lane or target. Click a ready
  guardian, then its target — or the foe portrait for a direct strike.
- Keyboard: `1`–`8` pick a hand card, `Q` `W` `E` pick the left, heart and
  right lanes, `Space`/`Enter` casts or ends the turn, `Esc` cancels,
  `H` help, `M` mute.

Sound is synthesised live with WebAudio (no audio files), embers drift over
the table, and `prefers-reduced-motion` is respected.

## Running locally

The game is plain static files with no dependencies and no network use.
Serve the `game/` folder with any static server and open it in a desktop
browser, for example:

```sh
cd game
python3 -m http.server 8080
# then open http://localhost:8080
```

Deterministic scenes for screenshots: `?scene=title`, `?scene=duel`,
`?scene=victory` and `?scene=defeat`, each with an optional `&seed=N`. The
scene states are reached by playing real turns through the same rules code.

## Layout

- `game/index.html` — page shell
- `game/css/table.css` — table, cards and animation
- `game/js/rng.js` — seeded RNG and shuffling
- `game/js/cards.js` — suits and the 20-card pool
- `game/js/state.js` — pure rules: turns, combat, kindle, attunement
- `game/js/ai.js` — the Ashen Keeper's scoring and its honest intent
- `game/js/art.js` — procedural SVG card art, suit icons, portraits
- `game/js/render.js` — table, hands, HUD and overlays from state
- `game/js/effects.js` — ember particles, floating numbers, synth sound
- `game/js/input.js` — mouse and keyboard
- `game/js/main.js` — bootstrap, game flow, screenshot scenes
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library

MIT licensed; see `LICENSE`.
