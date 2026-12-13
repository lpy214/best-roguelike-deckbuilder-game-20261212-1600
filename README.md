# best-roguelike-deckbuilder-game-20261212-1600

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/lpy214/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/lpy214/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Tidebinder — Descent of the Drowned Bell.** An original roguelike deckbuilder that plays offline in a desktop browser. The harbour bell sank a century ago and rings every night, calling the tide higher. You are Wren, last of the tidebinders: descend thirteen depths of branching rooms — fights, elites, shrines, shops, rests — drafting a deck of Salt, Ember and Gale cards, and silence the bell before the town drowns.

## How it plays

- **Turn-based card combat** — a fanned hand, 3 Energy a turn, draw and discard piles, and honest enemy **intents** above every foe's head, so each turn is a planning puzzle.
- **The tide turns** — rounds alternate **Flood** (attacks surge) and **Ebb** (guards hold); many cards are stronger on their tide, so timing is a resource.
- **Suit Resonance** — play 3 cards of one suit in a turn: Salt walls you in Block, Ember burns every foe, Gale draws and energises.
- **Deckbuilding** — draft 1 of 3 cards after fights (skipping is often right), remove weak cards at shops, upgrade at rests, collect charms from elites and treasure, and spend flasks at the crucial moment.
- **A run that ends** — a branching map of rooms leads down to the Drowned Bell boss; death ends the run, and a new seed deals a new tower. Statuses include Brine (damage over time), Weak, Exposed and Might; powers, exhaust and card upgrades round out 28 original cards, 12 charms, 6 flasks and 11 foes.
- **Controls** — mouse, or keyboard: `1`–`9` select/play a card, `Space` ends the turn, `D` deck, `Tab` map, `H` help, `M` mute. Sound is synthesized in code; all art is CSS and inline SVG. No network requests, no build step.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in desktop Chrome
```

Or open `game/index.html` directly in a browser. To produce the hand-in output (`game/`, `screenshots/`, `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/styles.css` — the page and its deep-sea styling
- `game/src/data-cards.js` — the card pool, charms and flasks
- `game/src/data-foes.js` — the bestiary, encounters and events
- `game/src/engine.js` — map generation, combat rules, rewards, shop/rest/event logic
- `game/src/render.js` — every screen: title, map, combat, reward, shop, rest, event, endings
- `game/src/art.js` — hero, foes and card art, all drawn as inline SVG
- `game/src/audio.js` — synthesized sound effects (WebAudio, no audio files)
- `game/src/rng.js` — seeded randomness, so every run is reproducible from its seed
- `game/src/main.js` — boot, mouse/keyboard input, staged screenshot scenes
- `main.ts` — the hand-in program; `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game (combat, map, reward draft, boss)

---

<sub>Entered on [make.fun](https://make.fun/?ref=g0cnq9c3&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
