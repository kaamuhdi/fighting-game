// The move table: every attack's startup, active and recovery frames, its reach,
// its damage and how far it shoves the foe. Jab is quick and short, kick reaches
// further and hits harder, and each fighter's special is the slowest, strongest
// move with a cooldown — the distinct reach and recovery the fight is judged on.
// Times are in 1/60 s steps; ranges in pixels from the attacker's front edge.
export const MOVES = {
  jab: {
    name: 'Jab',
    startup: 4,
    active: 3,
    recovery: 9,
    range: 46,
    height: 52,
    damage: 6,
    knockback: 2.5,
    hitstun: 14,
    blockstun: 7,
    lunge: 2.2,
  },
  kick: {
    name: 'Kick',
    startup: 8,
    active: 4,
    recovery: 14,
    range: 74,
    height: 46,
    damage: 10,
    knockback: 4.5,
    hitstun: 18,
    blockstun: 10,
    lunge: 3.4,
  },
  special: {
    name: 'Special',
    startup: 14,
    active: 6,
    recovery: 22,
    range: 96,
    height: 64,
    damage: 18,
    knockback: 8,
    hitstun: 26,
    blockstun: 14,
    lunge: 7.5,
    cooldown: 240, // 4 seconds before the special can be used again
  },
};

/** Total length of a move, startup + active + recovery. */
export function moveLength(move) {
  return move.startup + move.active + move.recovery;
}

/** Which phase of the move the attacker is in at moveT. */
export function movePhase(move, moveT) {
  if (moveT < move.startup) return 'startup';
  if (moveT < move.startup + move.active) return 'active';
  return 'recovery';
}
