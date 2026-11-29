[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kaamuhdi/fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kaamuhdi/fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# Ember Clash — Duel Api & Hujan

A complete, original two-player fighting game that plays offline in a desktop
browser from its own static files. Built for the make.fun competition
[Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

**Bara**, a quick fire-fox spirit, fights **Rinai**, a tall rain heron with the
longer reach, on a bamboo stage under the night moon. Best of 3 rounds, 60
seconds a round. Jab, kick, block, jump — and a special move each: Bara's
**Fire Dash** and Rinai's **Rain Slash**.

## Play

Serve `game/` with any static server — `node serve.ts` puts it on
http://localhost:8080 — and open `game/index.html`. No build step, no network
requests, no files outside `game/`.

- **Player 1 (Bara):** `A`/`D` move, `W` jump, `S` block, `F` jab, `G` kick, `H` special
- **Player 2 (Rinai):** `←`/`→` move, `↑` jump, `↓` block, `,` jab, `.` kick, `/` special
- **Mouse:** click the menu buttons (2 Players / VS AI / Rematch)
- **Phone:** on-screen buttons appear on touch devices and narrow screens
- **Pause:** `P` or `Esc`

## Modes

- **2 Players** — local versus on one keyboard (or one phone, two button clusters)
- **VS AI** — you play Bara against a computer Rinai that approaches, keeps
  distance, strikes in range and blocks

## Mechanics

- Jab (fast, short), kick (further, harder), special (slowest, strongest,
  4-second cooldown) — each with distinct startup, reach and recovery
- Blocking absorbs a hit for small chip damage; hits land with hit-stop,
  screen shake, sparks, and ember/rain particle bursts
- Best of 3 rounds, 60-second timer, K.O. and time-up round ends, winner
  screen with rematch
- Synthesized WebAudio sound (no audio files): hits, blocks, specials, K.O.,
  and a quiet title theme

## Screenshots

`1-fight.jpg` (cover) is a mid-fight frame, `2-start.jpg` the title screen,
`3-special.jpg` Bara's Fire Dash, `4-win.jpg` the winner screen on a phone
viewport. Each is a real render of this game's own code, staged
deterministically with `?shot=<name>&seed=7` (see `shots.json`).

## Layout

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json`
- `serve.ts` — tiny static server for local play
- `game/index.html` + `game/src/*.js` — the game (Canvas 2D, ES modules)
- `vendor/makefun-game.ts` — the kit's vendored library, unchanged
- `shots.json` — the deterministic screenshot scenes

## License

MIT — see `LICENSE`.
