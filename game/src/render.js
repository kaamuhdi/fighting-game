// Everything on screen: the night bamboo arena, the two fighters drawn from
// simple shapes (no image files), the health bars and timer, the title and
// winner screens, and the round banners. The canvas is always 960x540 inside
// and scaled by CSS, so every coordinate here is in that space.
import { ARENA_LEFT, ARENA_RIGHT, FIGHTER_H, GROUND_Y, MAX_HP, VIEW_H, VIEW_W } from './config.js';
import { MOVES, movePhase } from './moves.js';
import { drawParticles } from './particles.js';

const MOVES_SPECIAL = MOVES.special;

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_MATCH_END = 'matchEnd';

/** Clickable buttons for a screen, in canvas coordinates. */
export function buttonsFor(screen) {
  if (screen === SCREEN_TITLE) {
    return [
      { id: '2p', x: 250, y: 372, w: 200, h: 56, label: '2 PLAYERS' },
      { id: 'ai', x: 510, y: 372, w: 200, h: 56, label: 'VS AI · 1P' },
    ];
  }
  if (screen === SCREEN_MATCH_END) {
    return [
      { id: 'rematch', x: 280, y: 400, w: 180, h: 52, label: 'REMATCH' },
      { id: 'menu', x: 500, y: 400, w: 180, h: 52, label: 'MENU' },
    ];
  }
  return [];
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lanterns = [
    { x: 90, y: 150, r: 16, phase: 0 },
    { x: 170, y: 110, r: 12, phase: 1.4 },
    { x: 800, y: 120, r: 13, phase: 2.6 },
    { x: 880, y: 170, r: 16, phase: 0.8 },
  ];

  function drawArena(time) {
    // Night sky.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#0b1026');
    sky.addColorStop(0.55, '#1b2340');
    sky.addColorStop(1, '#2a1f3d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 40; i += 1) {
      const sx = (i * 137.5) % VIEW_W;
      const sy = (i * 71.3) % 210;
      ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(time * 0.02 + i));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;

    // Moon, high and small so it never sits behind the HUD text.
    ctx.fillStyle = '#f5e9c8';
    ctx.beginPath();
    ctx.arc(480, 100, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2d3a4';
    ctx.beginPath();
    ctx.arc(466, 90, 8, 0, Math.PI * 2);
    ctx.arc(492, 112, 6, 0, Math.PI * 2);
    ctx.fill();

    // Bamboo stalks at the edges.
    ctx.strokeStyle = '#1e4d2b';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    const stalks = [24, 52, 84, 908, 934];
    for (const sx of stalks) {
      ctx.beginPath();
      ctx.moveTo(sx, VIEW_H);
      ctx.quadraticCurveTo(sx + (sx < 480 ? 14 : -14), 300, sx + (sx < 480 ? 26 : -26), 60);
      ctx.stroke();
    }
    ctx.strokeStyle = '#2c6b3c';
    ctx.lineWidth = 2;
    for (const sx of stalks) {
      for (const sy of [180, 300, 410]) {
        ctx.beginPath();
        ctx.moveTo(sx - 8, sy);
        ctx.lineTo(sx + 8, sy);
        ctx.stroke();
      }
    }
    // Leaves.
    ctx.fillStyle = '#2c6b3c';
    for (let i = 0; i < 14; i += 1) {
      const lx = 40 + ((i * 67) % 880);
      const ly = 60 + ((i * 41) % 120);
      const sway = Math.sin(time * 0.03 + i) * 4;
      ctx.beginPath();
      ctx.ellipse(lx + sway, ly, 16, 4, -0.5 + (i % 3) * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lanterns, gently swinging.
    for (const lamp of lanterns) {
      const sway = Math.sin(time * 0.02 + lamp.phase) * 5;
      ctx.strokeStyle = '#3a2c1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lamp.x + sway, lamp.y - 34);
      ctx.lineTo(lamp.x + sway, lamp.y - lamp.r);
      ctx.stroke();
      const glow = ctx.createRadialGradient(lamp.x + sway, lamp.y, 2, lamp.x + sway, lamp.y, lamp.r + 26);
      glow.addColorStop(0, 'rgba(255,170,60,0.5)');
      glow.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lamp.x + sway, lamp.y, lamp.r + 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff5a3c';
      ctx.beginPath();
      ctx.ellipse(lamp.x + sway, lamp.y, lamp.r * 0.72, lamp.r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(lamp.x + sway - lamp.r * 0.4, lamp.y - lamp.r * 0.5, lamp.r * 0.8, lamp.r);
    }

    // Wooden stage.
    const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
    floor.addColorStop(0, '#6b4a2c');
    floor.addColorStop(1, '#3d2716');
    ctx.fillStyle = floor;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let y = GROUND_Y + 18; y < VIEW_H; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW_W, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a653c';
    ctx.fillRect(ARENA_LEFT - 8, GROUND_Y - 6, ARENA_RIGHT - ARENA_LEFT + 16, 8);
    // Mist.
    ctx.fillStyle = 'rgba(180,200,255,0.06)';
    ctx.fillRect(0, GROUND_Y - 40, VIEW_W, 40);
  }

  function drawShadow(fighter) {
    const feet = GROUND_Y - fighter.y;
    const squash = fighter.onGround ? 1 : Math.max(0.4, 1 - fighter.y / 260);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, GROUND_Y + 8, 42 * squash, 8 * squash, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function limb(x0, y0, x1, y1, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  function drawFighter(fighter, time) {
    const def = fighter.def;
    const feet = GROUND_Y - fighter.y;
    const bob = fighter.state === 'walk' ? Math.sin(fighter.walkPhase * 2) * 3 : Math.sin(time * 0.05 + fighter.x) * 1.5;
    const flash = fighter.state === 'hit' && fighter.stateT < 6;
    ctx.save();
    ctx.translate(fighter.x, feet);
    ctx.scale(1.22, 1.22);
    if (fighter.state === 'ko') {
      ctx.rotate(fighter.facing * -Math.PI / 2 * 0.94);
      ctx.translate(0, 6);
    } else {
      ctx.scale(fighter.facing, 1);
    }
    if (flash) ctx.filter = 'brightness(2.2) saturate(0.4)';

    const hipY = -58 + bob * 0.4;
    const lean = fighter.state === 'hit' ? -0.18 : fighter.state === 'attack' ? 0.14 : fighter.state === 'block' ? -0.08 : 0;
    ctx.rotate(lean);

    if (def.id === 'bara') {
      // Bushy tail with a flame tip, swaying.
      const sway = Math.sin(time * 0.06 + fighter.x * 0.01) * 6;
      ctx.fillStyle = def.body;
      ctx.beginPath();
      ctx.moveTo(-14, hipY + 6);
      ctx.quadraticCurveTo(-52, hipY - 6 + sway, -58, hipY - 34 + sway);
      ctx.quadraticCurveTo(-40, hipY - 44 + sway, -22, hipY - 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.moveTo(-52, hipY - 26 + sway);
      ctx.quadraticCurveTo(-60, hipY - 36 + sway, -52, hipY - 42 + sway);
      ctx.quadraticCurveTo(-44, hipY - 34 + sway, -44, hipY - 24 + sway);
      ctx.closePath();
      ctx.fill();
      // Legs.
      const step = fighter.state === 'walk' ? Math.sin(fighter.walkPhase * 2) * 12 : 0;
      limb(-6, hipY + 2, -10 + step, 0, 9, def.bodyDark);
      limb(8, hipY + 2, 12 - step, 0, 9, def.bodyDark);
      // Body.
      ctx.fillStyle = def.body;
      ctx.beginPath();
      ctx.ellipse(2, hipY - 26, 24, 32, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.belly;
      ctx.beginPath();
      ctx.ellipse(10, hipY - 20, 13, 22, 0.08, 0, Math.PI * 2);
      ctx.fill();
      // Head with fox ears.
      const headY = hipY - 66 + bob * 0.5;
      ctx.fillStyle = def.body;
      ctx.beginPath();
      ctx.moveTo(-12, headY + 2);
      ctx.lineTo(-16, headY - 22);
      ctx.lineTo(-2, headY - 8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, headY - 8);
      ctx.lineTo(12, headY - 22);
      ctx.lineTo(18, headY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = def.bodyDark;
      ctx.beginPath();
      ctx.moveTo(-14, headY - 14);
      ctx.lineTo(-15, headY - 20);
      ctx.lineTo(-9, headY - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = def.body;
      ctx.beginPath();
      ctx.arc(4, headY, 17, 0, Math.PI * 2);
      ctx.fill();
      // Snout + eye.
      ctx.fillStyle = def.belly;
      ctx.beginPath();
      ctx.ellipse(16, headY + 4, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a0d05';
      ctx.beginPath();
      ctx.arc(23, headY + 3, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.glow;
      ctx.beginPath();
      ctx.arc(9, headY - 3, 3.4, 0, Math.PI * 2);
      ctx.fill();
      // Arms — reach changes with the attack.
      const reach = attackReach(fighter);
      limb(6, hipY - 40, 16 + reach, hipY - 34, 8, def.body);
      limb(-4, hipY - 38, -14, hipY - 20, 8, def.bodyDark);
      if (fighter.state === 'block') {
        limb(6, hipY - 40, 26, hipY - 52, 8, def.body);
      }
    } else {
      // Rinai, the rain heron: long legs, long neck, crest feather.
      const step = fighter.state === 'walk' ? Math.sin(fighter.walkPhase * 2) * 10 : 0;
      limb(-4, hipY + 2, -8 + step, 0, 6, def.bodyDark);
      limb(6, hipY + 2, 10 - step, 0, 6, def.bodyDark);
      // Tail feathers.
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.moveTo(-16, hipY - 6);
      ctx.lineTo(-44, hipY + 2);
      ctx.lineTo(-16, hipY + 8);
      ctx.closePath();
      ctx.fill();
      // Body.
      ctx.fillStyle = def.body;
      ctx.beginPath();
      ctx.ellipse(0, hipY - 28, 20, 30, -0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.belly;
      ctx.beginPath();
      ctx.ellipse(8, hipY - 22, 11, 20, -0.12, 0, Math.PI * 2);
      ctx.fill();
      // Long neck and head.
      const headY = hipY - 78 + bob * 0.5;
      ctx.strokeStyle = def.body;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2, hipY - 52);
      ctx.quadraticCurveTo(14, hipY - 66, 10, headY + 4);
      ctx.stroke();
      ctx.fillStyle = def.body;
      ctx.beginPath();
      ctx.arc(12, headY, 12, 0, Math.PI * 2);
      ctx.fill();
      // Beak.
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.moveTo(20, headY - 3);
      ctx.lineTo(44, headY + 2);
      ctx.lineTo(20, headY + 6);
      ctx.closePath();
      ctx.fill();
      // Crest feather.
      ctx.strokeStyle = def.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(6, headY - 10);
      ctx.quadraticCurveTo(-2, headY - 26, 6, headY - 30);
      ctx.stroke();
      // Eye.
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(15, headY - 3, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0a1a2a';
      ctx.beginPath();
      ctx.arc(16, headY - 3, 1.7, 0, Math.PI * 2);
      ctx.fill();
      // Wing arms.
      const reach = attackReach(fighter);
      ctx.fillStyle = def.bodyDark;
      ctx.beginPath();
      ctx.moveTo(4, hipY - 44);
      ctx.quadraticCurveTo(20 + reach, hipY - 46, 26 + reach, hipY - 30);
      ctx.quadraticCurveTo(12, hipY - 30, 2, hipY - 32);
      ctx.closePath();
      ctx.fill();
      if (fighter.state === 'block') {
        ctx.fillStyle = def.body;
        ctx.beginPath();
        ctx.ellipse(24, hipY - 44, 12, 18, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Attack slash arc while the move is active.
    if (fighter.state === 'attack' && fighter.move && movePhase(fighter.move, fighter.moveT) === 'active') {
      const special = fighter.move === MOVES_SPECIAL;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = special ? def.glow : '#ffffff';
      ctx.lineWidth = special ? 10 : 6;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(30, -70, special ? 64 : 44, -0.9, 0.9);
      ctx.stroke();
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(30, -70, special ? 78 : 54, -0.9, 0.9);
      ctx.stroke();
      ctx.restore();
    }
    // Special glow, steady so a staged frame always shows it.
    if (fighter.state === 'attack' && fighter.move === MOVES_SPECIAL) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = def.glow;
      ctx.beginPath();
      ctx.arc(0, -56, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Imported lazily to avoid a cycle note: the special move object from moves.js.
  function attackReach(fighter) {
    if (fighter.state !== 'attack' || !fighter.move) return 0;
    const phase = movePhase(fighter.move, fighter.moveT);
    if (phase === 'startup') return 6;
    if (phase === 'active') return fighter.move === MOVES_SPECIAL ? 34 : fighter.move.range * 0.32;
    return 10;
  }

  function bar(x, y, w, h, frac, color, flip) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    if (flip) {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w - 12, y + h);
      ctx.lineTo(x + 12, y + h);
    } else {
      ctx.moveTo(x + 12, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w - 12, y + h);
      ctx.lineTo(x, y + h);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = color;
    const inner = Math.max(0, w - 24) * Math.max(0, Math.min(1, frac));
    ctx.beginPath();
    if (flip) {
      ctx.moveTo(x + 12, y + 3);
      ctx.lineTo(x + 12 + inner, y + 3);
      ctx.lineTo(x + 12 + inner - 6, y + h - 3);
      ctx.lineTo(x + 12 + 6, y + h - 3);
    } else {
      ctx.moveTo(x + w - 12 - inner, y + 3);
      ctx.lineTo(x + w - 12, y + 3);
      ctx.lineTo(x + w - 18, y + h - 3);
      ctx.lineTo(x + w - 6 - inner, y + h - 3);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHud(state) {
    const [a, b] = state.fighters;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Names.
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(a.def.name, 28, 30);
    ctx.textAlign = 'right';
    ctx.fillText(b.def.name, VIEW_W - 28, 30);
    ctx.textAlign = 'left';
    // Health bars.
    bar(24, 38, 380, 18, a.hp / MAX_HP, a.hp > 30 ? '#ffb347' : '#ff5a3c', false);
    bar(VIEW_W - 24 - 380, 38, 380, 18, b.hp / MAX_HP, b.hp > 30 ? '#7fd4ff' : '#ff5a3c', true);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < a.wins ? '#ffb347' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(40 + i * 22, 68, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < b.wins ? '#7fd4ff' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(VIEW_W - 40 - i * 22, 68, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Special cooldown dots.
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = a.cooldown > 0 ? 'rgba(255,255,255,0.4)' : a.def.glow;
    ctx.fillText(a.cooldown > 0 ? `🔥 ${Math.ceil(a.cooldown / 60)}s` : '🔥 READY', 28, 90);
    ctx.textAlign = 'right';
    ctx.fillStyle = b.cooldown > 0 ? 'rgba(255,255,255,0.4)' : b.def.glow;
    ctx.fillText(b.cooldown > 0 ? `💧 ${Math.ceil(b.cooldown / 60)}s` : '💧 READY', VIEW_W - 28, 90);
    ctx.textAlign = 'left';
    // Timer.
    const seconds = Math.ceil(state.timer / 60);
    ctx.fillStyle = '#0b1026';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2, 52, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(seconds), VIEW_W / 2, 61);
    ctx.textAlign = 'left';
    // Controls hint.
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText('P1: A/D gerak · W lompat · S block · F jab · G kick · H special', 24, VIEW_H - 12);
    ctx.textAlign = 'right';
    ctx.fillText('P2: ←/→ · ↑ lompat · ↓ block · , jab · . kick · / special', VIEW_W - 24, VIEW_H - 12);
    ctx.textAlign = 'left';
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const t = state.phaseT;
    const scale = t < 8 ? 0.6 + (t / 8) * 0.4 : 1;
    ctx.save();
    ctx.translate(VIEW_W / 2, 210);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.strokeText(state.banner, 0, 0);
    ctx.fillStyle = state.banner === 'K.O.!' ? '#ff5a3c' : '#ffd23f';
    ctx.fillText(state.banner, 0, 0);
    if (state.bannerSub) {
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(state.bannerSub, 0, 36);
    }
    ctx.restore();
    ctx.textAlign = 'left';
  }

  function drawButton(button, hover) {
    ctx.save();
    ctx.fillStyle = hover ? '#ffb347' : 'rgba(255,255,255,0.12)';
    ctx.strokeStyle = hover ? '#ffd23f' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(button.x, button.y, button.w, button.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hover ? '#1a0d05' : '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 7);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  function drawTitle(state, time, mouse) {
    drawArena(time);
    // The two fighters pose on the stage behind the logo.
    const a = state.fighters[0];
    const b = state.fighters[1];
    const savedA = { ...a };
    const savedB = { ...b };
    a.x = 210;
    a.y = 0;
    a.facing = 1;
    a.state = 'idle';
    b.x = 750;
    b.y = 0;
    b.facing = -1;
    b.state = 'idle';
    drawShadow(a);
    drawShadow(b);
    drawFighter(a, time);
    drawFighter(b, time);
    Object.assign(a, savedA);
    Object.assign(b, savedB);

    ctx.fillStyle = 'rgba(5,8,20,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText('EMBER CLASH', VIEW_W / 2, 150);
    const grad = ctx.createLinearGradient(0, 90, 0, 150);
    grad.addColorStop(0, '#ffd23f');
    grad.addColorStop(0.5, '#ff7a1a');
    grad.addColorStop(1, '#7fd4ff');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', VIEW_W / 2, 150);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Duel Api & Hujan — Bara vs Rinai', VIEW_W / 2, 190);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('Best of 3 · 60 detik per ronde · blok, tendang, dan lepaskan special', VIEW_W / 2, 222);
    ctx.fillText('Bara si rubah api: cepat, jarak dekat · Rinai si bangau hujan: jangkauan panjang', VIEW_W / 2, 246);

    for (const button of buttonsFor(SCREEN_TITLE)) {
      const hover = mouse.x >= button.x && mouse.x <= button.x + button.w && mouse.y >= button.y && mouse.y <= button.y + button.h;
      drawButton(button, hover);
    }
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('P1 — A/D gerak · W lompat · S block · F jab · G kick · H special', VIEW_W / 2, 462);
    ctx.fillText('P2 — ←/→ gerak · ↑ lompat · ↓ block · , jab · . kick · / special', VIEW_W / 2, 486);
    ctx.fillText('Klik tombol atau tekan Enter untuk mulai · P = jeda', VIEW_W / 2, 510);
    ctx.textAlign = 'left';
  }

  function drawMatchEnd(state, time, mouse) {
    drawArena(time);
    const winner = state.fighters[state.winner];
    const loser = state.fighters[1 - state.winner];
    const savedW = { ...winner };
    const savedL = { ...loser };
    winner.x = VIEW_W / 2;
    winner.y = 0;
    winner.facing = 1;
    winner.state = 'win';
    loser.x = VIEW_W / 2 + 220;
    loser.state = 'ko';
    drawShadow(winner);
    drawShadow(loser);
    drawFighter(winner, time);
    drawFighter(loser, time);
    Object.assign(winner, savedW);
    Object.assign(loser, savedL);

    ctx.fillStyle = 'rgba(5,8,20,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText(`${winner.def.name} WINS!`, VIEW_W / 2, 150);
    ctx.fillStyle = winner.def.glow;
    ctx.fillText(`${winner.def.name} WINS!`, VIEW_W / 2, 150);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${winner.def.name} ${winner.wins} — ${loser.wins} ${loser.def.name} · ${winner.def.specialName} takes the night`, VIEW_W / 2, 196);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('Mode 2 pemain atau lawan AI — tekan Rematch untuk bertarung lagi', VIEW_W / 2, 224);
    for (const button of buttonsFor(SCREEN_MATCH_END)) {
      const hover = mouse.x >= button.x && mouse.x <= button.x + button.w && mouse.y >= button.y && mouse.y <= button.y + button.h;
      drawButton(button, hover);
    }
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5,8,20,0.65)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED', VIEW_W / 2, 250);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('Tekan P atau Enter untuk lanjut', VIEW_W / 2, 290);
    ctx.textAlign = 'left';
  }

  return {
    draw(state, screen, time, mouse, particles) {
      ctx.save();
      if (state.shake > 0.5) {
        // Deterministic wobble from the frame clock, so a staged screenshot
        // replays the same offset on every load (no Math.random here).
        ctx.translate(Math.sin(time * 12.9898) * state.shake, Math.sin(time * 7.233) * state.shake);
      }
      if (screen === SCREEN_TITLE) {
        drawTitle(state, time, mouse);
      } else if (screen === SCREEN_MATCH_END) {
        drawMatchEnd(state, time, mouse);
      } else {
        drawArena(time);
        drawShadow(state.fighters[0]);
        drawShadow(state.fighters[1]);
        drawFighter(state.fighters[0], time);
        drawFighter(state.fighters[1], time);
        drawParticles(ctx, particles);
        drawHud(state);
        drawBanner(state);
        if (screen === SCREEN_PAUSED) drawPaused();
      }
      ctx.restore();
    },
  };
}
