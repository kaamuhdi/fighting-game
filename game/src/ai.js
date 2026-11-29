// The computer opponent for the 1P mode: it walks toward its foe, keeps a
// fighting distance, strikes when in range, and sometimes blocks or hops back.
// It thinks in whole decisions every few steps, so it feels like a player
// rather than a frame-perfect machine.
import { MOVES } from './moves.js';

export function createAi(random) {
  return {
    random,
    thinkT: 0,
    plan: 'approach',
    planT: 0,
  };
}

/** Fill one pad + action set for the AI fighter from the live match state. */
export function aiControl(ai, me, foe) {
  const pad = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
  const act = { jab: false, kick: false, special: false, jump: false };
  if (me.state === 'ko' || me.state === 'hit' || me.state === 'attack') return { pad, act };
  if (me.state === 'win') return { pad, act };

  ai.thinkT -= 1;
  ai.planT -= 1;
  const distance = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  const random = ai.random;

  if (ai.thinkT <= 0) {
    ai.thinkT = 8 + Math.floor(random() * 10);
    const roll = random();
    if (foe.state === 'attack' && distance < 130 && roll < 0.45) {
      ai.plan = 'block';
      ai.planT = 14 + Math.floor(random() * 12);
    } else if (distance < MOVES.kick.range + 20 && roll < 0.6) {
      ai.plan = roll < 0.25 && me.cooldown === 0 ? 'special' : roll < 0.6 ? 'kick' : 'jab';
      ai.planT = 6;
    } else if (distance > 200 && roll < 0.2) {
      ai.plan = 'jump-in';
      ai.planT = 20;
    } else if (distance < 60 && roll < 0.3) {
      ai.plan = 'retreat';
      ai.planT = 16 + Math.floor(random() * 10);
    } else {
      ai.plan = 'approach';
      ai.planT = 18 + Math.floor(random() * 14);
    }
  }
  if (ai.planT <= 0) ai.plan = 'approach';

  if (ai.plan === 'block') {
    pad.block = true;
  } else if (ai.plan === 'approach' || ai.plan === 'jump-in') {
    pad[toward] = true;
    if (ai.plan === 'jump-in' && me.onGround && random() < 0.12) act.jump = true;
  } else if (ai.plan === 'retreat') {
    pad[away] = true;
  } else if (ai.plan === 'jab') {
    act.jab = true;
  } else if (ai.plan === 'kick') {
    act.kick = true;
  } else if (ai.plan === 'special') {
    act.special = true;
  }
  // A little hop now and then keeps the AI from looking glued to the floor.
  if (me.onGround && ai.plan === 'approach' && random() < 0.004) act.jump = true;
  return { pad, act };
}
