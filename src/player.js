import { PHYSICS, applyGravity, applyHorizontalMovement } from './physics.js';
import { resolveWorldCollisions } from './collision.js';

export class Player {
  constructor(x = 80, y = 400) {
    this.width = 28;
    this.height = 44;
    this.spawnX = x;
    this.spawnY = y;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 right, -1 left

    this.grounded = false;
    this.groundPlatform = null;
    this.groundConveyor = null;

    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.hasJumped = false; // Enforces single jump (no double jump)

    this.alive = true;
    this.respawnTimer = 0;
    this.invulnTimer = 0;

    this.animTime = 0;
    this.runSparkTimer = 0;
    this.scaleX = 1;
    this.scaleY = 1;
    this.state = 'idle'; // idle | run | jump | fall | dead
  }

  resetToCheckpoint(checkpointX, checkpointY) {
    this.x = checkpointX;
    this.y = checkpointY - this.height;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.groundPlatform = null;
    this.groundConveyor = null;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.hasJumped = false;
    this.alive = true;
    this.respawnTimer = 0;
    this.invulnTimer = 1.0;
    this.scaleX = 1;
    this.scaleY = 1;
    this.state = 'idle';
  }

  die() {
    if (!this.alive) return false;
    this.alive = false;
    this.respawnTimer = 0.65;
    this.state = 'dead';
    this.vx = 0;
    this.vy = 0;
    return true;
  }

  getCenter() {
    return {
      x: this.x + this.width * 0.5,
      y: this.y + this.height * 0.5,
    };
  }

  update(dt, input, level, callbacks = {}) {
    this.animTime += dt;

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    if (!this.alive) {
      this.respawnTimer -= dt;
      return;
    }

    // Carry player smoothly if standing on a moving platform
    if (this.grounded && this.groundPlatform && this.groundPlatform.moving) {
      this.x += this.groundPlatform.dx;
      this.y += this.groundPlatform.dy;
    }

    const prevX = this.x;
    const prevY = this.y;

    // Input direction
    let moveDir = 0;
    if (input.isMovingLeft()) moveDir -= 1;
    if (input.isMovingRight()) moveDir += 1;

    if (moveDir !== 0) {
      this.facing = moveDir;
    }

    // Coyote & jump buffer timers
    if (this.grounded) {
      this.coyoteTimer = PHYSICS.COYOTE_TIME;
      this.hasJumped = false;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.wasJumpPressed()) {
      this.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Current platform tilt (if standing on a tilting platform)
    const tiltAngle = this.groundPlatform ? this.groundPlatform.tiltAngle : 0;

    // Horizontal velocity
    applyHorizontalMovement(this, moveDir, dt, this.grounded, tiltAngle);

    // Execute jump ONLY if grounded or within coyote window and hasn't jumped yet
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0 && !this.hasJumped) {
      this.vy = PHYSICS.JUMP_VELOCITY;
      this.grounded = false;
      this.groundPlatform = null;
      this.groundConveyor = null;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.hasJumped = true;
      this.scaleX = 0.84;
      this.scaleY = 1.18;
      if (callbacks.onJump) callbacks.onJump(this);
    }

    // Variable jump height cut when jump button released early
    if (!input.isJumpHeld() && this.vy < -260) {
      this.vy *= Math.pow(PHYSICS.JUMP_CUT_MULTIPLIER, dt * 8);
    }

    // Gravity
    applyGravity(this, dt);

    // Apply conveyor surface push if grounded on a conveyor
    let conveyorPush = 0;
    if (this.grounded && this.groundConveyor) {
      conveyorPush = this.groundConveyor.getSurfaceVelocity();
    }

    // Integrate position
    this.x += (this.vx + conveyorPush) * dt;
    this.y += this.vy * dt;

    // Resolve collisions
    const col = resolveWorldCollisions(
      this,
      prevX,
      prevY,
      level.platforms,
      level.conveyors,
      level.bounds
    );

    if (col.landed && col.impactVy > 180) {
      const squash = Math.min(0.24, (col.impactVy - 180) / 2200);
      this.scaleX = 1 + squash;
      this.scaleY = 1 - squash * 0.85;
      if (callbacks.onLand) callbacks.onLand(this, col.impactVy);
    }

    // Spring squash-and-stretch smoothly back to (1, 1)
    const relax = Math.min(1, dt * 14);
    this.scaleX += (1 - this.scaleX) * relax;
    this.scaleY += (1 - this.scaleY) * relax;

    // Animation state
    if (!this.grounded) {
      this.state = this.vy < 0 ? 'jump' : 'fall';
      this.runSparkTimer = 0;
    } else if (Math.abs(this.vx) > 25) {
      this.state = 'run';
      if (Math.abs(this.vx) > 210) {
        this.runSparkTimer += dt;
        if (this.runSparkTimer >= 0.14) {
          this.runSparkTimer = 0;
          if (callbacks.onSprintStep) callbacks.onSprintStep(this);
        }
      }
    } else {
      this.state = 'idle';
      this.runSparkTimer = 0;
    }
  }

  render(ctx) {
    if (!ctx || !this.alive) return;

    // Flicker subtly during post-respawn invulnerability
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.55;
    } else {
      ctx.save();
    }

    const cx = this.x + this.width * 0.5;
    const bottom = this.y + this.height;
    const bob = this.state === 'run'
      ? Math.abs(Math.sin(this.animTime * 14)) * 2.5
      : this.state === 'idle'
        ? Math.sin(this.animTime * 3.5) * 1.2
        : 0;

    // Drop shadow on ground
    if (this.grounded) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.beginPath();
      ctx.ellipse(cx, bottom + 1, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(cx, bottom - bob);
    ctx.scale(this.facing * this.scaleX, this.scaleY);

    // Flowing forge cloak
    const cloakSwing = this.state === 'run'
      ? Math.sin(this.animTime * 14) * 5
      : !this.grounded
        ? 6
        : Math.sin(this.animTime * 3) * 1.5;

    ctx.fillStyle = '#6c2214';
    ctx.beginPath();
    ctx.moveTo(-4, -33);
    ctx.lineTo(-14 - cloakSwing * 0.6, -12);
    ctx.lineTo(-5, -10);
    ctx.closePath();
    ctx.fill();

    // Boots / legs
    const legSwing = this.state === 'run' ? Math.sin(this.animTime * 14) * 5 : 0;
    ctx.fillStyle = '#2d262b';
    ctx.fillRect(-8 + legSwing, -12, 6, 12);
    ctx.fillRect(2 - legSwing, -12, 6, 12);
    // Copper boot cuffs
    ctx.fillStyle = '#cd7f32';
    ctx.fillRect(-8 + legSwing, -12, 6, 3);
    ctx.fillRect(2 - legSwing, -12, 6, 3);

    // Armored foundry tunic
    ctx.fillStyle = '#383037';
    ctx.strokeStyle = '#9e6530';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-10, -31, 20, 20, 4);
    ctx.fill();
    ctx.stroke();

    // Chest molten core emblem
    ctx.fillStyle = '#ff8c1a';
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#ff6a00';
    ctx.beginPath();
    ctx.arc(2, -21, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Artificer helmet
    ctx.fillStyle = '#473d45';
    ctx.strokeStyle = '#cd7f32';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-9, -44, 18, 14, 6);
    ctx.fill();
    ctx.stroke();

    // Glowing amber visor
    ctx.fillStyle = '#ffd27d';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ff8c1a';
    ctx.beginPath();
    ctx.roundRect(0, -40, 8, 4.5, 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  }
}
