// The deterministic screenshot scenes behind ?shot=start|fight|special|win.
// Each one plays the real rules forward from a fresh match, steered by a small
// pilot that walks the fighters together and swings, so the frame is what a
// real game looks like — and the same seed always gives the same frame.
import { SCREEN_FIGHT, SCREEN_MATCH_END, SCREEN_TITLE } from './render.js';
import { burst } from './particles.js';
import { startRound, stepMatch } from './combat.js';

function idlePad() {
  return { left: false, right: false, jump: false, block: false };
}

function idleAct() {
  return { jab: false, kick: false, special: false, jump: false };
}

/** One pilot decision for a fighter: approach, strike in range, sometimes block. */
function pilot(me, foe, random, opts) {
  const pad = idlePad();
  const act = idleAct();
  if (opts.idle) return { pad, act };
  if (me.state === 'ko' || me.state === 'hit' || me.state === 'attack' || me.state === 'win') return { pad, act };
  const distance = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  if (opts.block && foe.state === 'attack' && distance < 150 && random() < 0.5) {
    pad.block = true;
    return { pad, act };
  }
  // A special is worth throwing from further out: its reach is the longest.
  if (opts.special && me.cooldown === 0 && distance <= (opts.specialRange ?? 72) && random() < 0.5) {
    act.special = true;
    return { pad, act };
  }
  if (distance > 72) {
    pad[toward] = true;
    return { pad, act };
  }
  if (opts.special && me.cooldown === 0 && random() < 0.45) {
    act.special = true;
    return { pad, act };
  }
  if (random() < 0.55) act.kick = true;
  else act.jab = true;
  return { pad, act };
}

/** Run the match forward with both pilots until `done(state)` or the step cap. */
function runFor(state, particles, done, cap, p1Opts, p2Opts) {
  for (let step = 0; step < cap; step += 1) {
    const a = pilot(state.fighters[0], state.fighters[1], state.random, p1Opts);
    const b = pilot(state.fighters[1], state.fighters[0], state.random, p2Opts);
    stepMatch(state, [a.pad, b.pad], [a.act, b.act]);
    for (const event of state.events) {
      if (event.type === 'hit') burst(particles, event.x, event.y, event.special ? (event.who === 'bara' ? 'ember' : 'rain') : 'spark', event.heavy ? 16 : 10);
      if (event.type === 'block') burst(particles, event.x, event.y, 'spark', 6);
      if (event.type === 'special') burst(particles, event.x, event.y, event.x < 480 ? 'ember' : 'rain', 14);
      if (event.type === 'ko') burst(particles, event.x, event.y, 'spark', 24);
    }
    state.events.length = 0;
    if (done(state)) return true;
  }
  return false;
}

/**
 * Stage `name` on a fresh match and return the screen to draw. The match is
 * reset first, so every shot starts from the same state for the same seed.
 */
export function stageShot(name, state, particles) {
  state.mode = '2p';
  state.round = 1;
  state.winner = -1;
  state.fighters[0].wins = 0;
  state.fighters[1].wins = 0;
  state.screen = 'fight';
  startRound(state);
  state.phase = 'fight';
  state.phaseT = 0;
  state.banner = '';
  state.bannerSub = '';

  if (name === 'start') {
    return { screen: SCREEN_TITLE };
  }

  if (name === 'fight') {
    runFor(
      state,
      particles,
      (s) => {
        const a = s.fighters[0];
        const b = s.fighters[1];
        return s.phase === 'fight' && a.state === 'attack' && a.moveT >= a.move.startup && b.hp < 100;
      },
      500,
      { special: false, block: false },
      { special: false, block: true },
    );
    // A fresh spark burst at the point of contact, so the cover shows the hit.
    const a = state.fighters[0];
    const b = state.fighters[1];
    burst(particles, (a.x + b.x) / 2, 380, 'spark', 14);
    return { screen: SCREEN_FIGHT };
  }

  if (name === 'special') {
    runFor(
      state,
      particles,
      (s) => {
        const a = s.fighters[0];
        // Freeze on the first active frame: the slash arc is out, the glow
        // is up, and Rinai is about to be hit — the special at its peak.
        return a.state === 'attack' && a.move && a.move.name === 'Special' && a.moveT >= a.move.startup;
      },
      900,
      { special: true, specialRange: 130, block: false },
      { special: false, block: false, idle: true },
    );
    const a = state.fighters[0];
    burst(particles, a.x + a.facing * 90, 380, 'ember', 26);
    burst(particles, a.x + a.facing * 60, 340, 'ember', 12);
    return { screen: SCREEN_FIGHT };
  }

  // win: the full match, Bara pressing, Rinai standing idle, until the banner.
  runFor(
    state,
    particles,
    (s) => s.screen === SCREEN_MATCH_END,
    30000,
    { special: true, block: false },
    { special: false, block: false, idle: true },
  );
  return { screen: SCREEN_MATCH_END };
}
