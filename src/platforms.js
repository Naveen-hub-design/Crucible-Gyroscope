export class Platform {
  constructor(config) {
    this.id = config.id;
    this.x = config.x;
    this.y = config.y;
    this.width = config.width;
    this.height = config.height ?? 24;
    this.tilting = Boolean(config.tilting);
    this.oneWay = Boolean(config.oneWay);
    this.tiltDirection = config.tiltDirection ?? 1; // +1 or -1 lean bias
    this.maxTiltAngle = config.maxTiltAngle ?? 0.28;

    this.moving = Boolean(config.moving);
    this.startX = config.x;
    this.startY = config.y;
    this.endX = config.endX ?? config.x;
    this.endY = config.endY ?? config.y;
    this.moveSpeed = config.moveSpeed ?? 1.05;
    this.movePhase = config.movePhase ?? 0;
    this.moveElapsed = 0;
    this.dx = 0;
    this.dy = 0;

    this.stability = config.initialStability ?? 100;
    this.tiltAngle = 0;
    this.tiltPhase = config.tiltPhase ?? 0;
    this.joltWobble = 0;
    this.landingDip = 0;
  }

  getPivot() {
    return {
      x: this.x + this.width * 0.5,
      y: this.y,
    };
  }

  getHorizontalSpan() {
    const pivotX = this.x + this.width * 0.5;
    const halfW = (this.width * 0.5) * Math.cos(this.tiltAngle);
    return {
      left: pivotX - halfW,
      right: pivotX + halfW,
    };
  }

  getSurfaceYAt(px) {
    if (!this.tilting || Math.abs(this.tiltAngle) < 0.0005) {
      return this.y;
    }
    const pivotX = this.x + this.width * 0.5;
    return this.y + (px - pivotX) * Math.tan(this.tiltAngle);
  }

  triggerJoltWobble() {
    this.joltWobble = 1.0;
  }

  applyLandingImpulse(impactX, impactVy = 300) {
    if (!this.tilting) return;
    const pivotX = this.x + this.width * 0.5;
    const lever = Math.max(-1, Math.min(1, (impactX - pivotX) / (this.width * 0.5)));
    const strength = Math.min(1, impactVy / 600);
    // Stabilized platforms resist landing dip more strongly
    const resistance = 0.35 + 0.65 * (1 - this.stability / 100);
    this.landingDip = lever * 0.065 * strength * resistance;
  }

  update(dt, stability, time = 0) {
    this.dx = 0;
    this.dy = 0;
    if (this.moving) {
      const prevX = this.x;
      const prevY = this.y;
      this.moveElapsed += dt;
      const t = 0.5 - 0.5 * Math.cos(this.moveElapsed * this.moveSpeed + this.movePhase);
      this.x = this.startX + (this.endX - this.startX) * t;
      this.y = this.startY + (this.endY - this.startY) * t;
      this.dx = this.x - prevX;
      this.dy = this.y - prevY;
    }

    if (!this.tilting) {
      this.stability = 100;
      this.tiltAngle = 0;
      return;
    }

    this.stability = stability;
    if (this.joltWobble > 0) {
      this.joltWobble = Math.max(0, this.joltWobble - dt * 1.6);
    }
    if (Math.abs(this.landingDip) > 0.0005) {
      this.landingDip *= Math.pow(0.08, dt);
    } else {
      this.landingDip = 0;
    }

    // Instability determines how much the platform tilts and sways
    const instability = Math.max(0, (100 - stability) / 100);
    let targetAngle = 0;

    if (instability > 0.25) {
      // Gentle lean + slow sway; steeper as stability falls
      const normalized = (instability - 0.25) / 0.75;
      const baseTilt = normalized * this.maxTiltAngle * this.tiltDirection;
      const sway = Math.sin(time * 2.1 + this.tiltPhase) * (0.045 * normalized);
      targetAngle = baseTilt + sway;
    } else {
      // Very subtle micro-hum when stabilized
      targetAngle = Math.sin(time * 1.5 + this.tiltPhase) * 0.008;
    }

    if (this.joltWobble > 0) {
      targetAngle += Math.sin(time * 24) * 0.07 * this.joltWobble;
    }
    targetAngle += this.landingDip;

    this.tiltAngle += (targetAngle - this.tiltAngle) * Math.min(1, dt * 6);
  }

  render(ctx) {
    if (!ctx) return;
    ctx.save();

    // Draw guide rail for moving platforms behind the platform body
    if (this.moving) {
      ctx.save();
      ctx.strokeStyle = 'rgba(205, 127, 50, 0.32)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(this.startX + this.width * 0.5, this.startY + this.height * 0.5);
      ctx.lineTo(this.endX + this.width * 0.5, this.endY + this.height * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const pivotX = this.x + this.width * 0.5;
    const pivotY = this.y;

    ctx.translate(pivotX, pivotY);
    ctx.rotate(this.tiltAngle);

    const x0 = -this.width * 0.5;
    const y0 = 0;

    if (this.tilting) {
      const stabilized = this.stability >= 70;
      const critical = this.stability < 40;

      // Hydraulic vertical support struts beneath pivot
      ctx.strokeStyle = 'rgba(130, 88, 52, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, this.height);
      ctx.lineTo(-22, this.height + 24);
      ctx.moveTo(14, this.height);
      ctx.lineTo(22, this.height + 24);
      ctx.stroke();

      // Platform girder body
      ctx.fillStyle = '#2a2228';
      ctx.strokeStyle = stabilized ? '#5ce1e6' : critical ? '#ff4a3d' : '#d48435';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x0, y0, this.width, this.height, 4);
      ctx.fill();
      ctx.stroke();

      // End status warning lamps
      const lampColor = stabilized ? '#5ce1e6' : critical ? '#ff3b30' : '#ffaa2b';
      ctx.fillStyle = lampColor;
      ctx.beginPath();
      ctx.arc(x0 + 8, y0 + this.height * 0.5, 3, 0, Math.PI * 2);
      ctx.arc(x0 + this.width - 8, y0 + this.height * 0.5, 3, 0, Math.PI * 2);
      ctx.fill();

      // Top molten-trimmed deck stripe
      ctx.fillStyle = stabilized ? 'rgba(92, 225, 230, 0.35)' : critical ? 'rgba(255, 59, 48, 0.45)' : 'rgba(255, 160, 40, 0.4)';
      ctx.fillRect(x0 + 3, y0 + 2, this.width - 6, 4);

      // Center pivot axle
      ctx.fillStyle = '#cd7f32';
      ctx.beginPath();
      ctx.arc(0, this.height * 0.5, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = stabilized ? '#5ce1e6' : '#ff8c1a';
      ctx.beginPath();
      ctx.arc(0, this.height * 0.5, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Trusses along span
      ctx.strokeStyle = 'rgba(205, 127, 50, 0.35)';
      ctx.lineWidth = 1.5;
      const step = 32;
      for (let tx = x0 + 16; tx < x0 + this.width - 16; tx += step) {
        ctx.beginPath();
        ctx.moveTo(tx, y0 + 6);
        ctx.lineTo(tx + step * 0.5, y0 + this.height - 4);
        ctx.lineTo(tx + step, y0 + 6);
        ctx.stroke();
      }
    } else {
      // Heavy foundry iron platform
      const grad = ctx.createLinearGradient(0, y0, 0, y0 + this.height);
      grad.addColorStop(0, '#362e35');
      grad.addColorStop(0.25, '#241e24');
      grad.addColorStop(1, '#141015');
      ctx.fillStyle = grad;
      ctx.fillRect(x0, y0, this.width, this.height);

      // Bronze top rim
      ctx.fillStyle = '#8b572a';
      ctx.fillRect(x0, y0, this.width, 4);
      ctx.fillStyle = '#cd7f32';
      ctx.fillRect(x0, y0, this.width, 1.5);

      ctx.strokeStyle = '#100c10';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x0, y0, this.width, this.height);

      // Rivets along top edge
      ctx.fillStyle = '#b9773a';
      for (let rx = x0 + 12; rx < x0 + this.width - 8; rx += 28) {
        ctx.beginPath();
        ctx.arc(rx, y0 + 10, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
