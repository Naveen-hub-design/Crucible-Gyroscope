export class Gyroscope {
  constructor(config) {
    this.id = config.id;
    this.label = config.label || 'Gyroscope';
    this.x = config.x;
    this.y = config.y;
    this.radius = config.radius ?? 34;
    this.interactRadius = config.interactRadius ?? 86;

    this.stability = config.initialStability ?? 55;
    this.minStability = config.minStability ?? 20;
    this.stabilityDecayRate = config.stabilityDecayRate ?? 3.5;

    this.rotationDirection = config.rotationDirection ?? 1;
    this.innerAngle = config.innerAngle ?? 0;
    this.outerAngle = config.outerAngle ?? 0.6;
    this.spinVelocity = this.rotationDirection * (0.45 + (this.stability / 100) * 1.45);
    this.precessionAngle = 0;
    this.precessionVelocity = 0;
    this.harmonicBoost = false;

    this.connectedPlatformIds = config.connectedPlatformIds ? [...config.connectedPlatformIds] : [];
    this.adjacentConveyorIds = config.adjacentConveyorIds ? [...config.adjacentConveyorIds] : [];

    this.lockTimer = config.initialLockTimer ?? 0;
    this.activationCooldown = 0;
    this.pulseTimer = 0;
    this.active = this.stability >= 70;
    this.activationCount = 0;
  }

  canInteractWithPlayer(player) {
    if (!player || !player.alive) return false;
    const center = player.getCenter();
    const dist = Math.hypot(center.x - this.x, center.y - this.y);
    return dist <= this.interactRadius;
  }

  containsPoint(wx, wy) {
    return Math.hypot(wx - this.x, wy - this.y) <= this.radius + 18;
  }

  /**
   * Activates the gyroscope, spinning up its gimbal rings, realigning precession,
   * restoring stability, and locking it steady for several seconds.
   * Returns true if activation occurred (respecting short anti-bounce cooldown).
   */
  activate({ reverseDirection = true, force = false } = {}) {
    if (!force && this.activationCooldown > 0) {
      return false;
    }

    this.activationCooldown = 0.35;
    this.activationCount += 1;
    if (reverseDirection) {
      this.rotationDirection *= -1;
    }

    // Boost stability strongly so one activation makes connected bridges safe to cross
    this.stability = Math.min(100, Math.max(88, this.stability + 60));
    this.lockTimer = 5.2;
    this.pulseTimer = 0.85;
    this.precessionAngle *= 0.25;
    this.precessionVelocity *= 0.2;
    this.spinVelocity = this.rotationDirection * Math.max(2.1, Math.abs(this.spinVelocity) + 0.7);
    this.active = true;
    return true;
  }

  reverseSpinOnly() {
    this.rotationDirection *= -1;
    this.pulseTimer = 0.45;
  }

  applyJolt(amount = 24) {
    this.stability = Math.max(this.minStability, this.stability - amount);
    this.lockTimer = Math.max(0, this.lockTimer - 1.8);
    this.precessionVelocity += this.rotationDirection * 1.85;
    this.spinVelocity *= 0.65;
    this.active = this.stability >= 65;
  }

  update(dt) {
    if (this.activationCooldown > 0) {
      this.activationCooldown = Math.max(0, this.activationCooldown - dt);
    }
    if (this.pulseTimer > 0) {
      this.pulseTimer = Math.max(0, this.pulseTimer - dt);
    }

    if (this.lockTimer > 0) {
      this.lockTimer = Math.max(0, this.lockTimer - dt);
      if (this.stability < 100 && this.pulseTimer > 0) {
        this.stability = Math.min(100, this.stability + 22 * dt);
      }
    } else if (this.stability > this.minStability) {
      const decayMultiplier = this.harmonicBoost ? 0.6 : 1.0;
      this.stability = Math.max(
        this.minStability,
        this.stability - this.stabilityDecayRate * decayMultiplier * dt
      );
    }

    this.active = this.stability >= 65;

    // Smooth angular inertia toward target spin velocity
    const targetSpin = this.rotationDirection * (0.45 + (this.stability / 100) * 1.45);
    this.spinVelocity += (targetSpin - this.spinVelocity) * Math.min(1, dt * 5.0);
    this.outerAngle += 1.8 * this.spinVelocity * dt;
    this.innerAngle -= 3.1 * this.spinVelocity * dt;

    // Damped spring precession physics
    const instabilityRatio = 1 - this.stability / 100;
    const targetPrecession = instabilityRatio * 0.45 * this.rotationDirection;
    const springAccel = (targetPrecession - this.precessionAngle) * 28 - this.precessionVelocity * 5.5;
    this.precessionVelocity += springAccel * dt;
    this.precessionAngle += this.precessionVelocity * dt;
  }

  renderConduits(ctx, platforms, conveyors, time) {
    if (!ctx) return;

    const stabilized = this.stability >= 70;
    const pipeColor = stabilized ? '#5ce1e6' : '#ff7b24';

    // Conduit lines to connected platforms
    for (const pid of this.connectedPlatformIds) {
      const plat = platforms.find((p) => p.id === pid);
      if (!plat) continue;
      const targetX = plat.x + plat.width * 0.5;
      const targetY = plat.y + plat.height * 0.5;
      this._drawConduitLine(ctx, this.x, this.y + 18, targetX, targetY, pipeColor, stabilized, time);
    }

    // Dashed amber conduits to adjacent conveyors
    for (const cid of this.adjacentConveyorIds) {
      const conv = conveyors.find((c) => c.id === cid);
      if (!conv) continue;
      const targetX = conv.x + conv.width * 0.5;
      const targetY = conv.y + conv.height * 0.5;
      this._drawConduitLine(ctx, this.x, this.y + 18, targetX, targetY, '#ffaa2b', false, time, true);
    }
  }

  _drawConduitLine(ctx, x1, y1, x2, y2, color, energized, time, dashed = false) {
    ctx.save();
    ctx.strokeStyle = 'rgba(42, 34, 38, 0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1, (y1 + y2) * 0.5);
    ctx.lineTo(x2, (y1 + y2) * 0.5);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.globalAlpha = energized ? 0.65 : 0.35;
    ctx.lineWidth = 2;
    if (dashed) {
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -time * 24;
    }
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1, (y1 + y2) * 0.5);
    ctx.lineTo(x2, (y1 + y2) * 0.5);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Traveling energy pulse along the 3-segment conduit path
    const midY = (y1 + y2) * 0.5;
    const t = (time * (energized ? 0.9 : 0.45)) % 1;
    let px = x1;
    let py = y1;
    if (t < 0.25) {
      const u = t / 0.25;
      py = y1 + (midY - y1) * u;
    } else if (t < 0.75) {
      const u = (t - 0.25) / 0.5;
      px = x1 + (x2 - x1) * u;
      py = midY;
    } else {
      const u = (t - 0.75) / 0.25;
      px = x2;
      py = midY + (y2 - midY) * u;
    }

    ctx.globalAlpha = energized ? 0.95 : 0.55;
    ctx.fillStyle = energized ? '#bff8fa' : color;
    ctx.beginPath();
    ctx.arc(px, py, energized ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  render(ctx, playerNearby = false, hovered = false) {
    if (!ctx) return;
    ctx.save();

    // Pedestal base
    ctx.fillStyle = '#251f24';
    ctx.strokeStyle = '#8c5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.x - 26, this.y + 42);
    ctx.lineTo(this.x - 16, this.y + 16);
    ctx.lineTo(this.x + 16, this.y + 16);
    ctx.lineTo(this.x + 26, this.y + 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Interaction highlight halo when player is in range
    if (playerNearby || hovered || this.harmonicBoost) {
      ctx.save();
      ctx.strokeStyle = this.harmonicBoost
        ? 'rgba(92, 225, 230, 0.72)'
        : this.stability >= 70
          ? 'rgba(92, 225, 230, 0.55)'
          : 'rgba(255, 170, 43, 0.75)';
      ctx.lineWidth = this.harmonicBoost ? 2.5 : 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + (this.harmonicBoost ? 17 : 14), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Activation pulse flash
    if (this.pulseTimer > 0) {
      ctx.save();
      ctx.globalAlpha = this.pulseTimer * 0.7;
      ctx.strokeStyle = '#5ce1e6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + (1 - this.pulseTimer) * 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.translate(this.x, this.y);
    ctx.rotate(this.precessionAngle);

    // Precession axis rod + top/bottom pivot caps
    ctx.strokeStyle = '#a8703b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -this.radius - 7);
    ctx.lineTo(0, this.radius + 7);
    ctx.stroke();

    // Subtle horizontal equatorial precession ring
    ctx.strokeStyle = 'rgba(255, 217, 142, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.radius * 0.94, 6, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffd98e';
    ctx.beginPath();
    ctx.arc(0, -this.radius - 7, 3, 0, Math.PI * 2);
    ctx.arc(0, this.radius + 7, 3, 0, Math.PI * 2);
    ctx.fill();

    // Outer bronze gimbal ring (3D foreshortened ellipse)
    const outerTilt = Math.max(0.28, Math.abs(Math.cos(this.outerAngle)));
    ctx.save();
    ctx.rotate(this.outerAngle * 0.35);
    ctx.strokeStyle = '#cd7f32';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.radius, this.radius * outerTilt, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffd089';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.radius - 2, (this.radius - 2) * outerTilt, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner copper gimbal ring
    const innerTilt = Math.max(0.24, Math.abs(Math.sin(this.innerAngle)));
    ctx.save();
    ctx.rotate(-this.innerAngle * 0.45);
    ctx.strokeStyle = '#e09145';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, this.radius * 0.72, this.radius * 0.72 * innerTilt, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Bright molten core
    const coreColor = this.stability >= 70 ? '#ffd98e' : '#ff6a00';
    const glowColor = this.stability >= 70 ? '#5ce1e6' : '#ff4500';
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 14);
    grad.addColorStop(0, '#fff7db');
    grad.addColorStop(0.55, coreColor);
    grad.addColorStop(1, '#c94300');

    ctx.shadowBlur = 16;
    ctx.shadowColor = glowColor;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Dual direction chevrons on outer poles
    const dirSign = this.rotationDirection;
    ctx.fillStyle = '#ffd98e';
    ctx.beginPath();
    ctx.moveTo(dirSign * 7, -this.radius - 11);
    ctx.lineTo(-dirSign * 4, -this.radius - 15);
    ctx.lineTo(-dirSign * 4, -this.radius - 7);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-dirSign * 7, this.radius + 11);
    ctx.lineTo(dirSign * 4, this.radius + 15);
    ctx.lineTo(dirSign * 4, this.radius + 7);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Stability mini-arc & interact hint
    ctx.save();
    const frac = this.stability / 100;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 8, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();

    ctx.strokeStyle = this.stability >= 70 ? '#5ce1e6' : this.stability >= 40 ? '#ffaa2b' : '#ff3b30';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(
      this.x,
      this.y,
      this.radius + 8,
      Math.PI * 0.75,
      Math.PI * 0.75 + Math.PI * 1.5 * frac
    );
    ctx.stroke();

    if (playerNearby || hovered) {
      const pct = Math.round(this.stability);
      const hint = playerNearby
        ? `${this.label} (${pct}%) · [E] or Click: Stabilize`
        : `${this.label} (${pct}%) · Move closer`;
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      const w = ctx.measureText(hint).width + 18;
      ctx.fillStyle = 'rgba(16, 13, 18, 0.94)';
      ctx.strokeStyle = playerNearby ? '#ffaa2b' : 'rgba(205, 127, 50, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(this.x - w / 2, this.y - this.radius - 38, w, 22, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = playerNearby ? '#ffd98e' : '#cbbca9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hint, this.x, this.y - this.radius - 27);
    }
    ctx.restore();
  }
}
