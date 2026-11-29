// The fight itself: starting attacks, landing hits, blocking, knock-outs, the
// round timer and the best-of-three. Every visible event (a hit, a block, a KO)
// is pushed onto state.events for the renderer and the sound synth to consume;
// the simulation never draws or plays anything itself.
import { CHIP_DAMAGE, FIGHTER_H, FIGHTER_W, GROUND_Y, HITSTOP_FRAMES, MAX_HP, ROUNDS_TO_WIN, ROUND_SECONDS, SPAWN_GAP, VIEW_W } from './config.js';
import { createFighter, FIGHTERS } from './fighters.js';
import { moveLength, movePhase, MOVES } from './moves.js';
import { separate, stepMovement, stepPhysics } from './physics.js';

const INTRO_STEPS = 70;
const KO_STEPS = 100;
const WIN_STEPS = 150;

export function createMatch(random, mode) {
  const state = {
    random,
    mode, // '2p' or 'ai'
    screen: 'title',
    fighters: [createFighter(FIGHTERS[0], VIEW_W / 2 - SPAWN_GAP / 2, 1), createFighter(FIGHTERS[1], VIEW_W / 2 + SPAWN_GAP / 2, -1)],
    round: 1,
    timer: ROUND_SECONDS * 60,
    phase: 'intro',
    phaseT: 0,
    banner: '',
    bannerSub: '',
    winner: -1, // index of the match winner, -1 while the match runs
    roundWinner: -1,
    hitstop: 0,
    shake: 0,
    events: [],
  };
  state.fighters[0].wins = 0;
  state.fighters[1].wins = 0;
  return state;
}

/** Put both fighters back on their marks for a new round. */
export function startRound(state) {
  const [a, b] = state.fighters;
  a.x = VIEW_W / 2 - SPAWN_GAP / 2;
  b.x = VIEW_W / 2 + SPAWN_GAP / 2;
  for (const fighter of state.fighters) {
    fighter.y = 0;
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.hp = MAX_HP;
    fighter.state = 'idle';
    fighter.stateT = 0;
    fighter.move = null;
    fighter.moveT = 0;
    fighter.cooldown = 0;
    fighter.onGround = true;
  }
  a.facing = 1;
  b.facing = -1;
  state.timer = ROUND_SECONDS * 60;
  state.phase = 'intro';
  state.phaseT = 0;
  state.banner = `ROUND ${state.round}`;
  state.bannerSub = state.round === 1 ? 'Bara vs Rinai — best of 3' : '';
  state.roundWinner = -1;
  state.events.push({ type: 'round', round: state.round });
}

/** Begin a whole match from the title screen. */
export function startMatch(state, mode) {
  state.mode = mode;
  state.round = 1;
  state.winner = -1;
  state.fighters[0].wins = 0;
  state.fighters[1].wins = 0;
  state.screen = 'fight';
  startRound(state);
}

/** Try to start an attack for a fighter that is free to act. */
function tryAttack(fighter, kind) {
  if (!fighter || fighter.cooldown > 0 && kind === 'special') return false;
  if (fighter.state !== 'idle' && fighter.state !== 'walk' && fighter.state !== 'crouch' && fighter.state !== 'block') return false;
  if (!fighter.onGround) return false;
  const move = MOVES[kind];
  fighter.state = 'attack';
  fighter.stateT = 0;
  fighter.move = move;
  fighter.moveT = 0;
  fighter.moveHasHit = false;
  fighter.vx = 0;
  if (kind === 'special') fighter.cooldown = move.cooldown;
  return true;
}

/** The attack box of a fighter mid-swing, in canvas pixels, or null. */
function attackBox(fighter) {
  if (fighter.state !== 'attack' || !fighter.move) return null;
  if (movePhase(fighter.move, fighter.moveT) !== 'active') return null;
  const front = fighter.x + fighter.facing * (FIGHTER_W / 2);
  const reach = fighter.move.range;
  const x0 = fighter.facing === 1 ? front : front - reach;
  const top = GROUND_Y - fighter.y - fighter.move.height - 18;
  return { x: x0, y: top, w: reach, h: fighter.move.height };
}

function hurtBox(fighter) {
  return {
    x: fighter.x - FIGHTER_W / 2,
    y: GROUND_Y - fighter.y - FIGHTER_H,
    w: FIGHTER_W,
    h: FIGHTER_H,
  };
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function landHit(state, attacker, defender, box) {
  const move = attacker.move;
  attacker.moveHasHit = true;
  const blocked = defender.state === 'block' && defender.facing === -attacker.facing && defender.onGround;
  const hx = defender.x - attacker.facing * 10;
  const hy = GROUND_Y - defender.y - 70;
  if (blocked) {
    defender.hp = Math.max(1, defender.hp - CHIP_DAMAGE);
    defender.state = 'hit';
    defender.stateT = 0;
    defender.vx = attacker.facing * 1.6;
    state.events.push({ type: 'block', x: hx, y: hy, attacker: attacker.def.id });
    state.shake = Math.max(state.shake, 2);
  } else {
    defender.hp = Math.max(0, defender.hp - move.damage);
    defender.state = 'hit';
    defender.stateT = 0;
    defender.vx = attacker.facing * move.knockback;
    defender.vy = move.damage >= 18 ? -3 : 0;
    if (defender.vy !== 0) defender.onGround = false;
    state.hitstop = HITSTOP_FRAMES;
    state.shake = Math.max(state.shake, move.damage >= 18 ? 7 : 4);
    state.events.push({ type: 'hit', x: hx, y: hy, heavy: move.damage >= 10, special: attacker.move === MOVES.special, who: attacker.def.id });
    if (defender.hp <= 0) endRound(state, attacker);
  }
  // The attacker keeps a little forward momentum through the hit.
  attacker.vx = attacker.facing * 0.8;
}

function endRound(state, winnerFighter) {
  const winnerIndex = state.fighters.indexOf(winnerFighter);
  state.roundWinner = winnerIndex;
  state.fighters[winnerIndex].wins += 1;
  state.phase = 'ko';
  state.phaseT = 0;
  state.banner = 'K.O.!';
  state.bannerSub = `${winnerFighter.def.name} takes round ${state.round}`;
  const loser = state.fighters[1 - winnerIndex];
  loser.state = 'ko';
  loser.stateT = 0;
  loser.hp = 0;
  winnerFighter.state = 'win';
  winnerFighter.stateT = 0;
  state.events.push({ type: 'ko', x: loser.x, y: GROUND_Y - 60, winner: winnerFighter.def.id });
}

function endRoundTimeout(state) {
  const [a, b] = state.fighters;
  if (a.hp === b.hp) {
    // A drawn round is replayed, nobody scores.
    state.phase = 'ko';
    state.phaseT = 0;
    state.banner = 'DRAW';
    state.bannerSub = 'Round replayed — nobody scores';
    state.roundWinner = -2;
    state.events.push({ type: 'draw' });
    return;
  }
  endRound(state, a.hp > b.hp ? a : b);
  state.banner = 'TIME UP';
}

/** Advance the fight one 1/60 s step. pads: [{left,right,jump,block}], acts: [{jab,kick,special}]. */
export function stepMatch(state, pads, acts) {
  if (state.hitstop > 0) {
    state.hitstop -= 1;
    return;
  }
  if (state.shake > 0) state.shake *= 0.82;
  if (state.shake < 0.3) state.shake = 0;

  const [a, b] = state.fighters;
  for (const fighter of state.fighters) {
    if (fighter.cooldown > 0) fighter.cooldown -= 1;
    fighter.stateT += 1;
    if (fighter.state === 'hit' && fighter.stateT >= (fighter.hp <= 0 ? 9999 : 16)) {
      fighter.state = 'idle';
      fighter.stateT = 0;
      fighter.vx = 0;
    }
  }

  if (state.phase === 'intro') {
    state.phaseT += 1;
    if (state.phaseT === 45) {
      state.banner = 'FIGHT!';
      state.bannerSub = '';
      state.events.push({ type: 'fight' });
    }
    if (state.phaseT >= INTRO_STEPS) {
      state.phase = 'fight';
      state.phaseT = 0;
      state.banner = '';
    }
    return;
  }

  if (state.phase === 'ko') {
    state.phaseT += 1;
    // The loser stays down; the winner idles in triumph.
    for (const fighter of state.fighters) {
      if (fighter.state === 'ko') continue;
      fighter.vx *= 0.9;
      stepPhysics(fighter);
    }
    if (state.phaseT < KO_STEPS) return;
    if (state.roundWinner === -2) {
      startRound(state);
      return;
    }
    const winner = state.fighters[state.roundWinner];
    if (winner.wins >= ROUNDS_TO_WIN) {
      state.winner = state.roundWinner;
      state.screen = 'matchEnd';
      state.phase = 'done';
      state.phaseT = 0;
      state.banner = `${winner.def.name} WINS!`;
      state.bannerSub = `${winner.def.wins} — ${state.fighters[1 - state.roundWinner].wins} · ${winner.def.specialName} takes the night`;
      state.events.push({ type: 'win', winner: winner.def.id });
      return;
    }
    state.round += 1;
    startRound(state);
    return;
  }

  if (state.phase !== 'fight') return;

  // The round clock.
  state.timer -= 1;
  if (state.timer <= 0) {
    state.timer = 0;
    endRoundTimeout(state);
    return;
  }

  // Attacks, then movement, then the bodies.
  const fighters = [a, b];
  for (let i = 0; i < 2; i += 1) {
    const fighter = fighters[i];
    const act = acts[i];
    if (act) {
      if (act.jab) tryAttack(fighter, 'jab');
      else if (act.kick) tryAttack(fighter, 'kick');
      else if (act.special) {
        if (tryAttack(fighter, 'special')) state.events.push({ type: 'special', x: fighter.x, y: GROUND_Y - 60, who: fighter.def.id });
      }
    }
  }
  for (let i = 0; i < 2; i += 1) {
    const fighter = fighters[i];
    if (fighter.state === 'attack') {
      fighter.moveT += 1;
      // A lunge carries the attacker forward through the swing.
      if (movePhase(fighter.move, fighter.moveT) !== 'recovery') {
        fighter.vx = fighter.facing * fighter.move.lunge * 0.55;
      } else {
        fighter.vx *= 0.6;
      }
      if (fighter.moveT >= moveLength(fighter.move)) {
        fighter.state = 'idle';
        fighter.stateT = 0;
        fighter.move = null;
        fighter.vx = 0;
      }
    } else {
      stepMovement(fighter, pads[i], fighters[1 - i]);
    }
  }
  for (const fighter of fighters) stepPhysics(fighter);
  separate(a, b);

  // Hits land now that everyone has moved.
  for (let i = 0; i < 2; i += 1) {
    const attacker = fighters[i];
    const defender = fighters[1 - i];
    if (attacker.state !== 'attack' || attacker.moveHasHit) continue;
    const box = attackBox(attacker);
    if (!box) continue;
    if (defender.state !== 'ko' && overlaps(box, hurtBox(defender))) landHit(state, attacker, defender, box);
  }
}
