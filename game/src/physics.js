// Movement: walking, jumping, gravity, the arena's walls, and the two bodies
// never passing through each other. Fighters always face each other while both
// are standing, the way a fighting game should.
import { ARENA_LEFT, ARENA_RIGHT, FIGHTER_W, GRAVITY, GROUND_Y, WALK_SPEED } from './config.js';

/** Move one fighter for a step from its pad input (left/right/jump/block held). */
export function stepMovement(fighter, pad, foe) {
  const speed = fighter.def.speed || WALK_SPEED;
  const canAct = fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'crouch';
  if (!canAct) return;

  let dir = 0;
  if (pad.left && !pad.right) dir = -1;
  if (pad.right && !pad.left) dir = 1;
  // Blocking roots the fighter; jumping leaves the ground.
  if (pad.block && fighter.onGround) {
    fighter.state = 'block';
    fighter.vx = 0;
  } else if (dir !== 0) {
    fighter.state = 'walk';
    fighter.vx = dir * speed;
    fighter.walkPhase += 0.22;
  } else {
    fighter.state = fighter.onGround ? 'idle' : 'jump';
    fighter.vx = 0;
  }
  if (pad.jump && fighter.onGround && fighter.state !== 'block') {
    fighter.vy = fighter.def.jump;
    fighter.onGround = false;
    fighter.state = 'jump';
  }
  // Face the foe while standing.
  if (foe && fighter.onGround) fighter.facing = foe.x >= fighter.x ? 1 : -1;
}

/** Apply velocity and gravity, land on the floor, and stay inside the arena. */
export function stepPhysics(fighter) {
  fighter.x += fighter.vx;
  fighter.y += fighter.vy;
  if (!fighter.onGround) {
    fighter.vy += GRAVITY;
    if (fighter.y >= 0) {
      fighter.y = 0;
      fighter.vy = 0;
      fighter.onGround = true;
      if (fighter.state === 'jump') fighter.state = 'idle';
    }
  }
  const half = FIGHTER_W / 2;
  if (fighter.x < ARENA_LEFT + half) fighter.x = ARENA_LEFT + half;
  if (fighter.x > ARENA_RIGHT - half) fighter.x = ARENA_RIGHT - half;
}

/** Push two overlapping fighters apart so their bodies never cross. */
export function separate(a, b) {
  const gap = Math.abs(a.x - b.x);
  const minGap = FIGHTER_W * 0.78;
  if (gap >= minGap) return;
  const push = (minGap - gap) / 2;
  const dir = a.x <= b.x ? -1 : 1;
  a.x += dir * push;
  b.x -= dir * push;
  const half = FIGHTER_W / 2;
  a.x = Math.max(ARENA_LEFT + half, Math.min(ARENA_RIGHT - half, a.x));
  b.x = Math.max(ARENA_LEFT + half, Math.min(ARENA_RIGHT - half, b.x));
}

/** The fighter's feet on screen, in canvas pixels. */
export function feetY(fighter) {
  return GROUND_Y - fighter.y;
}
