// Sparks, embers, rain and dust: short-lived particles spawned by combat
// events and by the fighters' specials, drawn additively over the arena.
// All motion comes from the seeded generator, so a staged scene replays the
// same burst every time.
export function createParticles(random) {
  return { random, list: [] };
}

export function burst(particles, x, y, kind, count) {
  const random = particles.random;
  for (let i = 0; i < count; i += 1) {
    const angle = random() * Math.PI * 2;
    const speed = kind === 'rain' ? 1 + random() * 2 : 1.5 + random() * 5;
    particles.list.push({
      x,
      y,
      vx: Math.cos(angle) * speed * (kind === 'rain' ? 0.4 : 1),
      vy: kind === 'rain' ? -2 - random() * 3 : Math.sin(angle) * speed - 1,
      life: 0,
      max: 18 + Math.floor(random() * 22),
      size: kind === 'ember' ? 4 + random() * 5 : 1.5 + random() * 2.5,
      kind,
      color:
        kind === 'ember'
          ? ['#ffb347', '#ff7a1a', '#ffd23f'][Math.floor(random() * 3)]
          : kind === 'rain'
            ? ['#7fd4ff', '#4db2ff', '#cfe8ff'][Math.floor(random() * 3)]
            : ['#ffe9a8', '#ffffff', '#ffb347'][Math.floor(random() * 3)],
    });
  }
}

export function dust(particles, x, y) {
  const random = particles.random;
  for (let i = 0; i < 5; i += 1) {
    particles.list.push({
      x: x + (random() - 0.5) * 30,
      y: y - random() * 4,
      vx: (random() - 0.5) * 1.2,
      vy: -0.4 - random() * 0.8,
      life: 0,
      max: 20 + Math.floor(random() * 10),
      size: 2 + random() * 3,
      kind: 'dust',
      color: '#8a7a63',
    });
  }
}

export function stepParticles(particles) {
  for (const p of particles.list) {
    p.life += 1;
    p.x += p.vx;
    p.y += p.vy;
    if (p.kind === 'spark' || p.kind === 'ember') p.vy += 0.12;
    if (p.kind === 'rain') p.vy -= 0.05;
    p.vx *= 0.98;
  }
  particles.list = particles.list.filter((p) => p.life < p.max);
}

export function drawParticles(ctx, particles) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of particles.list) {
    const alpha = 1 - p.life / p.max;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = p.color;
    if (p.kind === 'rain') {
      ctx.fillRect(p.x - 0.75, p.y - 5, 1.5, 10);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
