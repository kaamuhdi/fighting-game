// Ember Clash — shared constants. One arena, two fighters, best of three rounds.
// All speeds are pixels per 1/60 s step; all times are in steps unless named seconds.
export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 452;
export const ARENA_LEFT = 56;
export const ARENA_RIGHT = VIEW_W - 56;
export const STEP = 1 / 60;

export const GRAVITY = 0.55;
export const JUMP_VELOCITY = -12.5;
export const WALK_SPEED = 3.4;
export const FIGHTER_W = 78;
export const FIGHTER_H = 168;
export const MAX_HP = 100;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const HITSTOP_FRAMES = 3;
export const CHIP_DAMAGE = 2;

/** How far apart the fighters stand when a round starts. */
export const SPAWN_GAP = 260;

export const BEST_KEY = 'ember-clash-wins';
