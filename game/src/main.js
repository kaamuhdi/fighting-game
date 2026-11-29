// Boot and the one loop: input is read every frame, the match advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// the title screen, the fight, pause and the winner screen.
//
// ?seed=N fixes the random pattern. ?shot=start|fight|special|win (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?touch=1 forces the on-screen buttons.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createMatch, startMatch, stepMatch } from './combat.js';
import { aiControl, createAi } from './ai.js';
import { createAudio } from './audio.js';
import { burst, createParticles, stepParticles } from './particles.js';
import { buttonsFor, createRenderer, SCREEN_FIGHT, SCREEN_MATCH_END, SCREEN_PAUSED, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createInput } from './input.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const forceTouch = params.get('touch') === '1';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const particles = createParticles(random);
const audio = createAudio();
const ai = createAi(createRandom(seed + 101));
let state = createMatch(random, '2p');
const renderer = createRenderer(canvas);
const input = createInput(canvas);

function announce(message) {
  status.textContent = message;
}

function drainEvents() {
  for (const event of state.events) {
    if (event.type === 'hit') {
      burst(particles, event.x, event.y, event.special ? (event.who === 'bara' ? 'ember' : 'rain') : 'spark', event.heavy ? 16 : 10);
      audio.hit(event.heavy);
    } else if (event.type === 'block') {
      burst(particles, event.x, event.y, 'spark', 6);
      audio.block();
    } else if (event.type === 'special') {
      burst(particles, event.x, event.y, event.who === 'bara' ? 'ember' : 'rain', 16);
      audio.special();
    } else if (event.type === 'ko') {
      burst(particles, event.x, event.y, 'spark', 26);
      audio.ko();
    } else if (event.type === 'round' || event.type === 'fight') {
      audio.round();
    }
  }
  state.events.length = 0;
}

function exposeDebug(screen) {
  window.__ember = {
    screen,
    phase: state.phase,
    mode: state.mode,
    round: state.round,
    timer: state.timer,
    winner: state.winner,
    hp: state.fighters.map((f) => f.hp),
    wins: state.fighters.map((f) => f.wins),
    x: state.fighters.map((f) => Math.round(f.x)),
    fighterState: state.fighters.map((f) => f.state),
    banner: state.banner,
  };
}

function runShot(name) {
  const scene = stageShot(name, state, particles);
  let painted = 0;
  function paint() {
    // A fixed clock keeps the staged frame identical on every load.
    renderer.draw(state, scene.screen, 120, { x: -1, y: -1 }, particles);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      exposeDebug(scene.screen);
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let time = 0;
  let accumulator = 0;
  let last = performance.now();

  function goMenu() {
    state = createMatch(random, state.mode);
    screen = SCREEN_TITLE;
    audio.startMusic();
    announce('Ember Clash. Two player fighting. Press Enter or click to start.');
  }

  function start(mode) {
    audio.unlock();
    audio.stopMusic();
    audio.click();
    startMatch(state, mode);
    screen = SCREEN_FIGHT;
    announce(`Round 1. ${mode === 'ai' ? 'You are Bara, against the computer Rinai.' : 'Two players. Bara versus Rinai.'}`);
  }

  function handleButtons(actions) {
    if (!actions.mouse.clicked) return false;
    const mouse = actions.mouse;
    for (const button of buttonsFor(screen)) {
      if (mouse.x >= button.x && mouse.x <= button.x + button.w && mouse.y >= button.y && mouse.y <= button.y + button.h) {
        audio.unlock();
        audio.click();
        if (button.id === '2p') start('2p');
        else if (button.id === 'ai') start('ai');
        else if (button.id === 'rematch') start(state.mode);
        else if (button.id === 'menu') goMenu();
        return true;
      }
    }
    return false;
  }

  function handleActions(actions) {
    if (actions.confirm && screen === SCREEN_TITLE) {
      start('2p');
      return;
    }
    if (actions.confirm && screen === SCREEN_MATCH_END) {
      start(state.mode);
      return;
    }
    if (actions.pause && screen === SCREEN_FIGHT) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if ((actions.pause || actions.confirm) && screen === SCREEN_PAUSED) {
      screen = SCREEN_FIGHT;
      announce('Playing.');
    }
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      // The title fighters idle; the arena breathes behind the logo.
      return;
    }
    if (screen === SCREEN_PAUSED) return;
    let pads = actions.players.map((p) => ({ left: p.left, right: p.right, jump: p.jump, block: p.block }));
    let acts = actions.players.map((p) => ({ jab: p.jab, kick: p.kick, special: p.special, jump: p.jump }));
    if (state.mode === 'ai' && state.phase === 'fight') {
      const decision = aiControl(ai, state.fighters[1], state.fighters[0]);
      pads[1] = decision.pad;
      acts[1] = decision.act;
    }
    stepMatch(state, pads, acts);
    drainEvents();
    stepParticles(particles);
    if (state.screen === SCREEN_MATCH_END && screen !== SCREEN_MATCH_END) {
      screen = SCREEN_MATCH_END;
      const winner = state.fighters[state.winner];
      announce(`${winner.def.name} wins the match, ${winner.wins} rounds to ${state.fighters[1 - state.winner].wins}.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += 1;
    const actions = input.takeActions();
    handleButtons(actions);
    handleActions(actions);
    while (accumulator >= STEP && screen !== SCREEN_PAUSED) {
      step(actions);
      accumulator -= STEP;
      if (screen === SCREEN_TITLE) break;
    }
    if (screen === SCREEN_TITLE) accumulator = 0;
    renderer.draw(state, screen, time, actions.mouse, particles);
    exposeDebug(screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_FIGHT) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  audio.startMusic();
  announce('Ember Clash. Two player fighting. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

// The on-screen touch buttons, shown on touch devices, narrow screens, or ?touch=1.
function setupTouch() {
  const overlay = document.getElementById('touch');
  const narrow = window.innerWidth < 700;
  if (!forceTouch && !narrow && !input.isTouchDevice()) return;
  overlay.classList.add('show');
  const buttons = overlay.querySelectorAll('[data-player][data-control]');
  for (const button of buttons) {
    const player = Number(button.dataset.player);
    const control = button.dataset.control;
    const down = (event) => {
      event.preventDefault();
      audio.unlock();
      input.setTouch(player, control, true);
      button.classList.add('down');
    };
    const up = (event) => {
      event.preventDefault();
      input.setTouch(player, control, false);
      button.classList.remove('down');
    };
    button.addEventListener('pointerdown', down);
    button.addEventListener('pointerup', up);
    button.addEventListener('pointerleave', up);
    button.addEventListener('pointercancel', up);
  }
}

setupTouch();
if (shot) runShot(shot);
else runGame();
