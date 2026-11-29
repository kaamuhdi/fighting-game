// The two fighters of Ember Clash, both original: Bara, a quick fire-fox spirit
// who fights up close, and Rinai, a tall rain heron whose reach keeps foes away.
// Each fighter carries its palette, its walk speed and its special move; the move
// table itself lives in moves.js.
export const FIGHTERS = [
  {
    id: 'bara',
    name: 'BARA',
    title: 'Roh Rubah Api',
    body: '#e8641c',
    bodyDark: '#a83c08',
    belly: '#ffd9a0',
    accent: '#ffb347',
    glow: '#ff7a1a',
    speed: 3.7,
    jump: -12.8,
    specialName: 'Fire Dash',
    specialBlurb: 'Melesat diselimuti api — jauh, cepat, keras.',
  },
  {
    id: 'rinai',
    name: 'RINAI',
    title: 'Bangau Hujan',
    body: '#2f7fc9',
    bodyDark: '#174a7d',
    belly: '#cfe8ff',
    accent: '#7fd4ff',
    glow: '#4db2ff',
    speed: 3.2,
    jump: -12.2,
    specialName: 'Rain Slash',
    specialBlurb: 'Tebasan hujan beruntun — jangkauan paling jauh.',
  },
];

/** A fresh fighter in the neutral stance, standing at x and facing the foe. */
export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0, // height above the ground; 0 means feet on the floor
    vx: 0,
    vy: 0,
    facing, // 1 faces right, -1 faces left
    hp: 100,
    state: 'idle', // idle | walk | jump | crouch | block | attack | hit | ko | win
    stateT: 0,
    move: null, // the active move from moves.js, while attacking
    moveT: 0,
    moveHasHit: false,
    cooldown: 0, // special cooldown, in steps
    walkPhase: 0,
    onGround: true,
    wins: 0,
  };
}
