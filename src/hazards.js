export class MoltenPool {
  constructor(config) {
    this.id = config.id || 'molten';
    this.x = config.x;
    this.y = config.y;
    this.width = config.width;
    this.height = config.height;
    this.phase = config.phase ?? 0;
  }

  getHitbox() {
    return {
      x: this.x + 4,
      y: this.y + 8,
      width: Math.max(4, this.width - 8),
      height: Math.max(4, this.height - 8),
    };
  }

  render(ctx, time) {
    if (!ctx) return;
    ctx.save();

    // Molten glow
    const grad = ctx.createLinearGradient(0, this.y, 0, this.y + this.height);
    grad.addColorStop(0, '#ffd27d');
    grad.addColorStop(0.22, '#ff6a00');
    grad.addColorStop(0.75, '#b82800');
    grad.addColorStop(1, '#591000');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y + this.height);
    for (let sx = this.x; sx <= this.x + this.width; sx += 16) {
      const wave = Math.sin(sx * 0.04 + time * 3.4 + this.phase) * 3.5;
      ctx.lineTo(sx, this.y + wave);
    }
    ctx.lineTo(this.x + this.width, this.y + this.height);
    ctx.closePath();
    ctx.fill();

    // Bright surface crust streaks
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let sx = this.x; sx <= this.x + this.width; sx += 16) {
      const wave = Math.sin(sx * 0.04 + time * 3.4 + this.phase) * 3.5;
      if (sx === this.x) ctx.moveTo(sx, this.y + wave);
      else ctx.lineTo(sx, this.y + wave);
    }
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Cooling Slag Crust:
 * Spreads across selected platform surfaces in sequential segments with 4 distinct states:
 * - 'clear'   : Safe clean iron
 * - 'warning' : Glowing heat cracks + steam warning (Safe, telegraphing spread!)
 * - 'active'  : Spreading hot molten crust plates (HAZARDOUS!)
 * - 'cooling' : Darkened fractured basalt crust cooling down (Safe!)
 */
export class CoolingCrust {
  constructor(config) {
    this.id = config.id;
    this.x = config.x;
    this.y = config.y;
    this.width = config.width;
    this.height = config.height ?? 14;
    this.segmentCount = config.segmentCount ?? 3;
    this.staggerDelay = config.staggerDelay ?? 0.65;
    this.clearDuration = config.clearDuration ?? 2.2;
    this.warningDuration = config.warningDuration ?? 1.4;
    this.activeDuration = config.activeDuration ?? 2.3;
    this.coolingDuration = config.coolingDuration ?? 1.3;
    this.initialOffset = config.initialOffset ?? 0;

    this.cycleDuration =
      this.clearDuration +
      this.warningDuration +
      this.activeDuration +
      this.coolingDuration;

    this.elapsed = this.initialOffset;
    this.segments = [];
    this._rebuildSegments();
  }

  _rebuildSegments() {
    const segW = this.width / this.segmentCount;
    this.segments = [];
    for (let i = 0; i < this.segmentCount; i++) {
      this.segments.push({
        index: i,
        x: this.x + i * segW,
        y: this.y - this.height,
        width: segW,
        height: this.height,
        state: 'clear',
        stateProgress: 0,
      });
    }
  }

  _computeStateAtTime(t) {
    if (t < 0) {
      return { state: 'clear', progress: 0 };
    }
    const mod = t % this.cycleDuration;
    if (mod < this.clearDuration) {
      return { state: 'clear', progress: mod / this.clearDuration };
    }
    const tWarn = mod - this.clearDuration;
    if (tWarn < this.warningDuration) {
      return { state: 'warning', progress: tWarn / this.warningDuration };
    }
    const tActive = tWarn - this.warningDuration;
    if (tActive < this.activeDuration) {
      return { state: 'active', progress: tActive / this.activeDuration };
    }
    const tCool = tActive - this.activeDuration;
    return { state: 'cooling', progress: tCool / this.coolingDuration };
  }

  update(dt) {
    this.elapsed += dt;
    for (let i = 0; i < this.segments.length; i++) {
      const seg = this.segments[i];
      // Stagger backward in time so segment 0 erupts first, then 1, then 2...
      const segTime = this.elapsed - i * this.staggerDelay;
      const { state, progress } = this._computeStateAtTime(segTime);
      seg.state = state;
      seg.stateProgress = progress;
    }
  }

  getHazardousRects() {
    const rects = [];
    for (const seg of this.segments) {
      if (seg.state === 'active') {
        rects.push({
          x: seg.x + 5,
          y: seg.y + 3,
          width: Math.max(4, seg.width - 10),
          height: Math.max(4, seg.height - 3),
        });
      }
    }
    return rects;
  }

  render(ctx, time) {
    if (!ctx) return;
    ctx.save();

    for (const seg of this.segments) {
      if (seg.state === 'clear') {
        // Subtle vent seam on surface
        ctx.fillStyle = 'rgba(255, 130, 30, 0.14)';
        ctx.fillRect(seg.x + 2, this.y - 2, seg.width - 4, 2);
      } else if (seg.state === 'warning') {
        // Pulsing amber heat fissures warning player to move
        const pulse = 0.45 + 0.55 * Math.abs(Math.sin(time * 12));
        ctx.fillStyle = `rgba(255, 170, 43, ${0.35 + pulse * 0.45})`;
        ctx.fillRect(seg.x + 2, this.y - 5, seg.width - 4, 5);
        ctx.strokeStyle = '#ffd98e';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(seg.x + 2, this.y - 5, seg.width - 4, 5);
        // Warning countdown fill bar
        ctx.fillStyle = '#ffd98e';
        ctx.fillRect(seg.x + 3, this.y + 1, (seg.width - 6) * seg.stateProgress, 2);
      } else if (seg.state === 'active') {
        // Thick glowing molten slag crust hazard
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#ff5500';
        ctx.fillStyle = '#4c1808';
        ctx.beginPath();
        ctx.roundRect(seg.x + 1, seg.y, seg.width - 2, seg.height, [5, 5, 0, 0]);
        ctx.fill();

        ctx.fillStyle = '#ff6a00';
        ctx.fillRect(seg.x + 4, seg.y + 3, seg.width - 8, seg.height - 6);
        ctx.fillStyle = '#ffe08a';
        ctx.fillRect(seg.x + 8, seg.y + 5, seg.width - 16, 3);
        ctx.shadowBlur = 0;
        // Remaining active timer bar
        ctx.fillStyle = 'rgba(255, 224, 138, 0.75)';
        ctx.fillRect(seg.x + 3, this.y + 1, (seg.width - 6) * (1 - seg.stateProgress), 2);
      } else if (seg.state === 'cooling') {
        // Hardened cooling basalt crust with dark fracture cracks fading away safely
        const fade = 1 - seg.stateProgress * 0.65;
        ctx.globalAlpha = fade;
        ctx.fillStyle = '#3a343b';
        ctx.strokeStyle = '#6c5a56';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(seg.x + 2, seg.y + 4, seg.width - 4, seg.height - 4, [4, 4, 0, 0]);
        ctx.fill();
        ctx.stroke();

        // Basalt fracture lines
        ctx.strokeStyle = 'rgba(255, 120, 40, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(seg.x + seg.width * 0.3, seg.y + 5);
        ctx.lineTo(seg.x + seg.width * 0.42, this.y - 1);
        ctx.moveTo(seg.x + seg.width * 0.68, seg.y + 5);
        ctx.lineTo(seg.x + seg.width * 0.58, this.y - 1);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();
  }
}

export class MovingHazard {
  constructor(config) {
    this.id = config.id;
    this.startX = config.x;
    this.startY = config.y;
    this.endX = config.endX ?? config.x;
    this.endY = config.endY ?? config.y;
    this.width = config.width ?? 36;
    this.height = config.height ?? 36;
    this.speed = config.speed ?? 1.2; // radians/s
    this.phase = config.phase ?? 0;

    this.x = this.startX;
    this.y = this.startY;
    this.elapsed = 0;
  }

  update(dt) {
    this.elapsed += dt;
    const t = 0.5 - 0.5 * Math.cos(this.elapsed * this.speed + this.phase);
    this.x = this.startX + (this.endX - this.startX) * t;
    this.y = this.startY + (this.endY - this.startY) * t;
  }

  getHitbox() {
    return {
      x: this.x + 5,
      y: this.y + 5,
      width: Math.max(4, this.width - 10),
      height: Math.max(4, this.height - 10),
    };
  }

  render(ctx) {
    if (!ctx) return;
    ctx.save();

    // Subtle patrol travel track between start and end positions
    ctx.strokeStyle = 'rgba(255, 110, 40, 0.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(this.startX + this.width * 0.5, this.startY + this.height * 0.5);
    ctx.lineTo(this.endX + this.width * 0.5, this.endY + this.height * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    const cx = this.x + this.width * 0.5;
    const cy = this.y + this.height * 0.5;

    // Outer thermal danger aura
    ctx.fillStyle = 'rgba(255, 90, 20, 0.14)';
    ctx.beginPath();
    ctx.arc(cx, cy, this.width * 0.68, 0, Math.PI * 2);
    ctx.fill();

    // Overhead support chain
    ctx.strokeStyle = '#5e504c';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, this.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Molten crucible bucket / slag sphere
    ctx.shadowBlur = 14;
    ctx.shadowColor = '#ff5a00';
    ctx.fillStyle = '#2d2224';
    ctx.strokeStyle = '#cd7f32';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, this.width * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing molten interior
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, this.width * 0.34);
    grad.addColorStop(0, '#fff2bd');
    grad.addColorStop(0.5, '#ff8811');
    grad.addColorStop(1, '#b82500');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, this.width * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  }
}

/**
 * Molten Slag Splash:
 * Periodically bubbles at a molten pool surface ('warning') before erupting upward ('erupting').
 * - 'idle'     : calm (no hazard)
 * - 'warning'  : bubbling amber hotspot (telegraph, safe)
 * - 'erupting' : molten column/globules arc upward and fall back (HAZARDOUS!)
 */
export class SlagSplash {
  constructor(config) {
    this.id = config.id;
    this.x = config.x;
    this.baseY = config.baseY ?? 655;
    this.peakHeight = config.peakHeight ?? 230;
    this.width = config.width ?? 30;
    this.idleDuration = config.idleDuration ?? 1.8;
    this.warningDuration = config.warningDuration ?? 1.0;
    this.eruptDuration = config.eruptDuration ?? 1.4;
    this.initialOffset = config.initialOffset ?? 0;

    this.cycleDuration = this.idleDuration + this.warningDuration + this.eruptDuration;
    this.elapsed = this.initialOffset;
    this.state = 'idle';
    this.justErupted = false;
    this.currentY = this.baseY;
    this.progress = 0;
  }

  update(dt) {
    const prevState = this.state;
    this.justErupted = false;
    this.elapsed += dt;
    const mod = ((this.elapsed % this.cycleDuration) + this.cycleDuration) % this.cycleDuration;
    if (mod < this.idleDuration) {
      this.state = 'idle';
      this.progress = mod / this.idleDuration;
      this.currentY = this.baseY;
    } else if (mod < this.idleDuration + this.warningDuration) {
      this.state = 'warning';
      this.progress = (mod - this.idleDuration) / this.warningDuration;
      this.currentY = this.baseY;
    } else {
      this.state = 'erupting';
      this.progress = (mod - this.idleDuration - this.warningDuration) / this.eruptDuration;
      // Parabolic arc 4*p*(1-p) peaking at p=0.5
      const arc = 4 * this.progress * (1 - this.progress);
      this.currentY = this.baseY - arc * this.peakHeight;
      if (prevState !== 'erupting') {
        this.justErupted = true;
      }
    }
  }

  getHitbox() {
    if (this.state !== 'erupting') return null;
    return {
      x: this.x - this.width * 0.4,
      y: this.currentY - 14,
      width: this.width * 0.8,
      height: 30,
    };
  }

  render(ctx, time) {
    if (!ctx) return;
    ctx.save();

    if (this.state === 'warning') {
      const pulse = 0.5 + 0.5 * Math.sin(time * 20);
      ctx.fillStyle = `rgba(255, 190, 60, ${0.45 + pulse * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(this.x, this.baseY - 2, 18 + pulse * 6, 7 + pulse * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.state === 'erupting') {
      // Rising slag plume tail
      const grad = ctx.createLinearGradient(0, this.currentY, 0, this.baseY);
      grad.addColorStop(0, '#ffd98e');
      grad.addColorStop(0.5, '#ff6a00');
      grad.addColorStop(1, 'rgba(180, 40, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(this.x - 9, this.baseY);
      ctx.lineTo(this.x - 5, this.currentY);
      ctx.lineTo(this.x + 5, this.currentY);
      ctx.lineTo(this.x + 9, this.baseY);
      ctx.closePath();
      ctx.fill();

      // Main molten splash orb
      ctx.shadowBlur = 16;
      ctx.shadowColor = '#ff5500';
      ctx.fillStyle = '#ff9922';
      ctx.beginPath();
      ctx.arc(this.x, this.currentY, this.width * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(this.x, this.currentY - 2, this.width * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }
}
