export class ConveyorBelt {
  constructor(config) {
    this.id = config.id;
    this.x = config.x;
    this.y = config.y;
    this.width = config.width;
    this.height = config.height ?? 26;
    this.direction = config.direction ?? 1; // 1 = right, -1 = left
    this.speed = config.speed ?? 120;
    this.adjacentGyroIds = config.adjacentGyroIds ? [...config.adjacentGyroIds] : [];
    this.treadOffset = 0;
    this.rollerAngle = 0;
    this.reverseFlashTimer = 0;
    this.imminentReversal = false;
  }

  getSurfaceVelocity() {
    return this.direction * this.speed;
  }

  isAdjacentToGyro(gyroId) {
    if (this.adjacentGyroIds.length === 0) return true;
    return this.adjacentGyroIds.includes(gyroId);
  }

  reverse() {
    this.direction *= -1;
    this.reverseFlashTimer = 0.8;
  }

  update(dt) {
    this.treadOffset = (this.treadOffset + this.direction * this.speed * dt) % 24;
    this.rollerAngle += (this.direction * this.speed * dt) / Math.max(8, this.height * 0.4);
    if (this.reverseFlashTimer > 0) {
      this.reverseFlashTimer = Math.max(0, this.reverseFlashTimer - dt);
    }
  }

  render(ctx) {
    if (!ctx) return;
    ctx.save();

    const flash = this.reverseFlashTimer > 0;
    const r = this.height * 0.5;

    // Belt casing
    ctx.fillStyle = '#221c22';
    ctx.strokeStyle = flash ? '#5ce1e6' : '#cd7f32';
    ctx.lineWidth = flash ? 2.5 : 2;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, r);
    ctx.fill();
    ctx.stroke();

    // Animated moving chevrons on top tread
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(this.x + 4, this.y + 2, this.width - 8, this.height - 4, r - 2);
    ctx.clip();

    ctx.strokeStyle = flash ? '#5ce1e6' : '#ff9d2e';
    ctx.lineWidth = 2;
    const dir = this.direction;
    for (let cx = this.x - 24; cx < this.x + this.width + 24; cx += 24) {
      const px = cx + this.treadOffset;
      ctx.beginPath();
      ctx.moveTo(px - dir * 5, this.y + 5);
      ctx.lineTo(px + dir * 4, this.y + this.height * 0.5);
      ctx.lineTo(px - dir * 5, this.y + this.height - 5);
      ctx.stroke();
    }
    ctx.restore();

    // Top/bottom friction rails
    ctx.fillStyle = flash ? 'rgba(92, 225, 230, 0.35)' : 'rgba(205, 127, 50, 0.25)';
    ctx.fillRect(this.x + r, this.y + 1, this.width - 2 * r, 2);
    ctx.fillRect(this.x + r, this.y + this.height - 3, this.width - 2 * r, 2);

    // End rollers with rotating spokes
    for (const rx of [this.x + r, this.x + this.width - r]) {
      const cy = this.y + r;
      ctx.fillStyle = '#3d3339';
      ctx.strokeStyle = '#9e6530';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rx, cy, r - 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 208, 137, 0.55)';
      ctx.lineWidth = 1.4;
      for (let s = 0; s < 3; s++) {
        const a = this.rollerAngle + (s * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(rx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
        ctx.lineTo(rx - Math.cos(a) * (r - 5), cy - Math.sin(a) * (r - 5));
        ctx.stroke();
      }

      ctx.fillStyle = '#ffd089';
      ctx.beginPath();
      ctx.arc(rx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating directional sign above belt center
    const midX = this.x + this.width * 0.5;
    const signY = this.y - 16;
    ctx.fillStyle = 'rgba(18, 14, 18, 0.85)';
    ctx.strokeStyle = flash ? '#5ce1e6' : this.imminentReversal ? '#ffd27d' : 'rgba(255, 170, 43, 0.7)';
    ctx.lineWidth = this.imminentReversal ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.roundRect(midX - 28, signY - 9, 56, 16, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = flash ? '#5ce1e6' : this.imminentReversal ? '#fff3cc' : '#ffd98e';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const arrows = this.direction > 0 ? '>>>' : '<<<';
    ctx.fillText(this.imminentReversal ? `${arrows} !` : arrows, midX, signY - 1);

    ctx.restore();
  }
}
