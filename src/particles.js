export class ParticleSystem {
  constructor(maxParticles = 350) {
    this.maxParticles = maxParticles;
    this.particles = [];
    this.shockwaves = [];
  }

  clear() {
    this.particles.length = 0;
    this.shockwaves.length = 0;
  }

  spawn(opts) {
    if (this.particles.length >= this.maxParticles) {
      this.particles.shift();
    }
    this.particles.push({
      x: opts.x || 0,
      y: opts.y || 0,
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      size: opts.size ?? 3,
      endSize: opts.endSize ?? 0.5,
      life: opts.life ?? 0.6,
      maxLife: opts.life ?? 0.6,
      gravity: opts.gravity ?? 0,
      color: opts.color || '#ff9d2e',
      glow: opts.glow ?? false,
      kind: opts.kind || 'spark',
    });
  }

  spawnBurst(x, y, count = 12, config = {}) {
    const speedMin = config.speedMin ?? 40;
    const speedMax = config.speedMax ?? 180;
    const angleMin = config.angleMin ?? 0;
    const angleMax = config.angleMax ?? Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const a = angleMin + Math.random() * (angleMax - angleMin);
      const s = speedMin + Math.random() * (speedMax - speedMin);
      this.spawn({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        size: (config.size ?? 3.5) * (0.7 + Math.random() * 0.6),
        endSize: config.endSize ?? 0.4,
        life: (config.life ?? 0.55) * (0.75 + Math.random() * 0.5),
        gravity: config.gravity ?? 260,
        color: config.color || '#ffaa2b',
        glow: config.glow ?? true,
        kind: config.kind || 'spark',
      });
    }
  }

  spawnShockwave(x, y, color = '#5ce1e6', maxRadius = 110) {
    this.shockwaves.push({
      x,
      y,
      radius: 10,
      maxRadius,
      life: 0.45,
      maxLife: 0.45,
      color,
    });
  }

  spawnSmoke(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      this.spawn({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 26,
        vy: -25 - Math.random() * 35,
        size: 6 + Math.random() * 6,
        endSize: 16 + Math.random() * 8,
        life: 0.9 + Math.random() * 0.5,
        gravity: -15,
        color: 'rgba(88, 78, 86, 0.42)',
        glow: false,
        kind: 'smoke',
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const progress = 1 - sw.life / sw.maxLife;
      sw.radius = 12 + (sw.maxRadius - 12) * progress;
    }
  }

  render(ctx) {
    if (!ctx) return;

    for (const sw of this.shockwaves) {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.75;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      const t = 1 - p.life / p.maxLife;
      const alpha = Math.max(0, 1 - t);
      const radius = p.size + (p.endSize - p.size) * t;
      if (radius <= 0.1) continue;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.glow) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
      }
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
