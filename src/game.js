import { Player } from './player.js';
import { createLevel, TOTAL_ROUNDS } from './levels.js';
import { ParticleSystem } from './particles.js';
import { rectsOverlap, clamp, distance } from './collision.js';

export const VIRTUAL_WIDTH = 1280;
export const VIRTUAL_HEIGHT = 720;

export class Game {
  constructor(options = {}) {
    this.storage = options.storage;
    this.audio = options.audio;
    this.input = options.input;
    this.hud = options.hud;
    this.onStateChange = options.onStateChange || (() => {});

    this.state = 'menu'; // menu | levelSelect | settings | playing | paused | levelComplete | gameOver
    this.currentLevelId = 1;
    this.level = null;
    this.player = null;
    this.particles = new ParticleSystem();

    this.maxLives = 5;
    this.lives = this.maxLives;
    this.deaths = 0;
    this.lastDeathReason = null;
    this.levelTime = 0;
    this.activationCount = 0;
    this.lastConveyorReversalAt = -1;

    this.activeCheckpoint = null;
    this.joltTimer = 0;
    this.joltWarningTimer = 0;
    this.roundIntroTimer = 0;
    this.wasHarmonicLocked = false;
    this.warningTickTimer = 0;
    this.bubbleTimer = 0;
    this.ambientTimer = 0;
    this.globalTime = 0;

    this.camera = { x: 0, y: 0, shake: 0 };
    this.viewport = { scale: 1, offsetX: 0, offsetY: 0, cssWidth: VIRTUAL_WIDTH, cssHeight: VIRTUAL_HEIGHT };

    this._bgGears = [
      { x: 260, y: 200, r: 95, teeth: 14, speed: 0.18 },
      { x: 430, y: 270, r: 62, teeth: 10, speed: -0.28 },
      { x: 960, y: 180, r: 110, teeth: 16, speed: 0.14 },
      { x: 1580, y: 210, r: 85, teeth: 12, speed: -0.22 },
      { x: 2240, y: 195, r: 105, teeth: 15, speed: 0.16 },
      { x: 2880, y: 220, r: 92, teeth: 14, speed: -0.2 },
    ];
  }

  setState(nextState) {
    this.state = nextState;
    if (nextState !== 'playing' && this.input) {
      this.input.clearAll();
    }
    if (this.hud) {
      this.hud.setVisible(nextState === 'playing' || nextState === 'paused');
    }
    this.onStateChange(nextState, this);
  }

  startLevel(levelId = 1) {
    this.currentLevelId = levelId;
    this.level = createLevel(levelId);
    this.player = new Player(this.level.spawn.x, this.level.spawn.y - 44);
    this.particles.clear();

    this.lives = this.maxLives;
    this.deaths = 0;
    this.lastDeathReason = null;
    this.levelTime = 0;
    this.activationCount = 0;
    this.lastConveyorReversalAt = -1;
    this.activeCheckpoint = { x: this.level.spawn.x, y: this.level.spawn.y };
    this.joltTimer = this.level.joltInterval;
    this.joltWarningTimer = 0;
    this.roundIntroTimer = 3.4;
    this.wasHarmonicLocked = false;
    this.warningTickTimer = 0;
    this.camera = { x: 0, y: 0, shake: 0 };

    this.setState('playing');
    this.syncHud(0);
  }

  restartLevel() {
    this.startLevel(this.currentLevelId);
  }

  togglePause() {
    if (this.state === 'playing') {
      this.setState('paused');
    } else if (this.state === 'paused') {
      this.setState('playing');
    }
  }

  /**
   * Returns the nearest gyroscope within player interaction range, or hovered by mouse if close enough.
   */
  getInteractableGyroscope() {
    if (!this.level || !this.player) return null;
    const center = this.player.getCenter();
    let best = null;
    let bestDist = Infinity;

    for (const gyro of this.level.gyroscopes) {
      if (gyro.canInteractWithPlayer(this.player)) {
        const d = distance(center.x, center.y, gyro.x, gyro.y);
        if (d < bestDist) {
          best = gyro;
          bestDist = d;
        }
      }
    }
    return best;
  }

  /**
   * Activates a gyroscope, increments activation count, and reverses adjacent conveyors
   * on every 3rd activation (activationCount % 3 === 0).
   */
  activateGyroscope(gyro, { reverseDirection = true, force = false } = {}) {
    if (!gyro) return { activated: false, reversedConveyors: [] };

    const ok = gyro.activate({ reverseDirection, force });
    if (!ok) return { activated: false, reversedConveyors: [] };

    this.activationCount += 1;
    this.particles.spawnShockwave(gyro.x, gyro.y, '#5ce1e6', 105);
    this.particles.spawnBurst(gyro.x, gyro.y, 14, {
      color: '#ffd98e',
      speedMin: 60,
      speedMax: 190,
      gravity: 160,
    });

    if (this.audio) {
      this.audio.playGyroActivate();
      this.audio.playStabilize();
    }

    const reversedConveyors = [];
    if (this.activationCount % 3 === 0 && this.level.conveyors.length > 0) {
      for (const conv of this.level.conveyors) {
        if (conv.isAdjacentToGyro(gyro.id)) {
          conv.reverse();
          reversedConveyors.push(conv);
          this.particles.spawnShockwave(
            conv.x + conv.width * 0.5,
            conv.y + conv.height * 0.5,
            '#ffaa2b',
            85
          );
        }
      }
      if (reversedConveyors.length > 0) {
        this.lastConveyorReversalAt = this.activationCount;
        if (this.audio) this.audio.playConveyorReverse();
        if (this.hud) this.hud.showToast('3RD ACTIVATION · CONVEYORS REVERSED!', 2.2);
      }
    }

    return { activated: true, reversedConveyors };
  }

  _canShake() {
    const s = this.storage?.data?.settings;
    return s?.screenShake !== false && !s?.reducedMotion;
  }

  triggerExternalJolt() {
    if (!this.level) return;
    const strength = this.level.joltStrength ?? 18;
    for (const gyro of this.level.gyroscopes) {
      gyro.applyJolt(strength);
    }
    for (const plat of this.level.platforms) {
      if (plat.tilting) {
        plat.triggerJoltWobble();
      }
    }

    if (this._canShake()) {
      this.camera.shake = Math.max(this.camera.shake, 9);
    }
    if (this.audio) {
      this.audio.playJolt();
    }
    if (this.hud) {
      this.hud.showToast('FOUNDRY JOLT! STABILITY DROPPED', 1.6);
    }
  }

  _handlePlayerDeath(reason = 'molten') {
    if (!this.player || !this.player.die()) return;

    this.deaths += 1;
    this.lives = Math.max(0, this.lives - 1);
    this.lastDeathReason = reason;

    const deathMessages = {
      molten: 'CONSUMED BY MOLTEN SLAG!',
      crust: 'SCORCHED BY COOLING CRUST!',
      hazard: 'STRUCK BY FOUNDRY CRUCIBLE!',
      fall: 'FELL INTO THE SMELTING ABYSS!',
    };
    if (this.hud && this.lives > 0) {
      this.hud.showToast(deathMessages[reason] || 'SHIELD BREACHED · RESPAWNING', 1.6);
    }

    const c = this.player.getCenter();
    this.particles.spawnBurst(c.x, c.y, 24, {
      color: reason === 'crust' ? '#ff8c1a' : '#ff5500',
      speedMin: 70,
      speedMax: 240,
      gravity: 340,
    });
    this.particles.spawnSmoke(c.x, c.y, 8);

    if (this._canShake()) {
      this.camera.shake = Math.max(this.camera.shake, 11);
    }
    if (this.audio) {
      this.audio.playDeath();
    }
  }

  _completeLevel() {
    if (this.state !== 'playing') return;
    if (this.audio) {
      this.audio.playLevelComplete();
    }
    if (this.storage) {
      const relics = (this.level?.relics || []).filter((r) => r.collected).length;
      this.storage.recordLevelCompletion(this.currentLevelId, {
        time: this.levelTime,
        deaths: this.deaths,
        activations: this.activationCount,
        relics,
      });
    }
    this.setState(this.currentLevelId >= TOTAL_ROUNDS ? 'campaignVictory' : 'levelComplete');
  }

  update(rawDt) {
    const dt = Math.min(0.05, Math.max(0, rawDt));
    this.globalTime += dt;

    if (this.input) {
      if (this.input.wasMutePressed() && this.audio && this.storage) {
        const nextMuted = !this.storage.data.settings.muted;
        this.storage.updateSettings({ muted: nextMuted });
        this.audio.setMuted(nextMuted);
      }

      if (this.input.wasPausePressed() && (this.state === 'playing' || this.state === 'paused')) {
        this.togglePause();
        this.input.consumeFrameEvents();
        return;
      }

      if (this.input.wasRestartPressed() && this.state === 'playing') {
        this.restartLevel();
        this.input.consumeFrameEvents();
        return;
      }
    }

    if (this.state !== 'playing' || !this.level || !this.player) {
      if (this.state === 'menu' || this.state === 'levelSelect' || this.state === 'settings') {
        this.camera.x = (this.globalTime * 18) % 960;
        this.ambientTimer += dt;
        if (this.ambientTimer >= 0.16) {
          this.ambientTimer = 0;
          this.particles.spawn({
            x: Math.random() * VIRTUAL_WIDTH,
            y: VIRTUAL_HEIGHT - 8,
            vx: (Math.random() - 0.5) * 24,
            vy: -40 - Math.random() * 50,
            size: 2.0 + Math.random() * 2,
            endSize: 0.2,
            life: 2.4 + Math.random() * 1.2,
            gravity: -12,
            color: Math.random() > 0.3 ? '#ff9d2e' : '#ffd98e',
            glow: true,
          });
        }
        this.particles.update(dt);
      }
      if (this.input) this.input.consumeFrameEvents();
      return;
    }

    this.levelTime += dt;
    if (this.roundIntroTimer > 0) {
      this.roundIntroTimer = Math.max(0, this.roundIntroTimer - dt);
    }

    // Update world mouse coordinates
    if (this.input) {
      this.input.updateWorldMouse(this.viewport, this.camera);
    }

    // Handle player death respawn countdown
    if (!this.player.alive) {
      this.player.respawnTimer -= dt;
      this.particles.update(dt);
      if (this.player.respawnTimer <= 0) {
        if (this.lives <= 0) {
          this.setState('gameOver');
        } else {
          this.player.resetToCheckpoint(this.activeCheckpoint.x, this.activeCheckpoint.y);
          // Prevent softlocks/unfair bridge drops right after checkpoint respawn
          for (const gyro of this.level.gyroscopes) {
            if (Math.abs(gyro.x - this.activeCheckpoint.x) < 420 && gyro.stability < 65) {
              gyro.stability = 72;
              gyro.lockTimer = Math.max(gyro.lockTimer, 2.5);
            }
          }
          this.particles.spawnShockwave(this.activeCheckpoint.x + 14, this.activeCheckpoint.y - 20, '#ffd27d', 60);
        }
      }
      if (this.input) this.input.consumeFrameEvents();
      this.syncHud(dt);
      return;
    }

    // Periodic external foundry jolts
    this.joltTimer -= dt;
    if (this.joltTimer <= 1.2 && this.joltTimer > 0) {
      this.joltWarningTimer = this.joltTimer;
    } else {
      this.joltWarningTimer = 0;
    }
    if (this.joltTimer <= 0) {
      this.joltTimer = this.level.joltInterval;
      this.triggerExternalJolt();
    }

    // Update gyroscopes & synced platforms
    const harmonicLocked =
      this.level.gyroscopes.length >= 2 &&
      this.level.gyroscopes.every((g) => g.stability >= 80);

    if (harmonicLocked && !this.wasHarmonicLocked) {
      if (this.audio) this.audio.playHarmonicLock();
      if (this.hud) this.hud.showToast('HARMONIC LOCK ENGAGED · DECAY SLOWED', 1.8);
    }
    this.wasHarmonicLocked = harmonicLocked;

    for (const gyro of this.level.gyroscopes) {
      gyro.harmonicBoost = harmonicLocked;
      gyro.update(dt);
    }

    if (this.joltWarningTimer > 0) {
      this.warningTickTimer -= dt;
      if (this.warningTickTimer <= 0) {
        this.warningTickTimer = 0.4;
        if (this.audio) this.audio.playWarningTick();
      }
    } else {
      this.warningTickTimer = 0;
    }

    for (const plat of this.level.platforms) {
      let linkedStability = 100;
      if (plat.tilting) {
        const linked = this.level.gyroscopes.filter((g) => g.connectedPlatformIds.includes(plat.id));
        if (linked.length > 0) {
          linkedStability = linked.reduce((sum, g) => sum + g.stability, 0) / linked.length;
        }
      }
      plat.update(dt, linkedStability, this.globalTime);
    }

    // Update conveyors & hazards
    const reversalNext = this.activationCount % 3 === 2;
    for (const conv of this.level.conveyors) {
      conv.imminentReversal = reversalNext;
      conv.update(dt);
    }
    for (const crust of this.level.coolingCrusts) {
      crust.update(dt);
      for (const seg of crust.segments) {
        if (seg.state === 'warning' && Math.random() < dt * 4.5) {
          this.particles.spawn({
            x: seg.x + Math.random() * seg.width,
            y: crust.y - 4,
            vx: (Math.random() - 0.5) * 18,
            vy: -28 - Math.random() * 24,
            size: 3.5,
            endSize: 8,
            life: 0.45,
            gravity: -10,
            color: 'rgba(220, 195, 165, 0.35)',
          });
        } else if (seg.state === 'active' && Math.random() < dt * 6) {
          this.particles.spawn({
            x: seg.x + Math.random() * seg.width,
            y: seg.y + 2,
            vx: (Math.random() - 0.5) * 32,
            vy: -45 - Math.random() * 40,
            size: 2.2,
            endSize: 0.4,
            life: 0.4,
            gravity: 120,
            color: '#ff9d2e',
            glow: true,
          });
        }
      }
    }
    for (const haz of this.level.movingHazards) {
      haz.update(dt);
    }
    for (const sp of this.level.slagSplashes) {
      sp.update(dt);
      if (sp.justErupted) {
        if (this.audio && this.player && Math.abs(sp.x - this.player.x) < 620) {
          this.audio.playSplashErupt();
        }
        this.particles.spawnBurst(sp.x, sp.baseY - 4, 10, {
          color: '#ffaa2b',
          speedMin: 60,
          speedMax: 185,
          angleMin: -Math.PI * 0.8,
          angleMax: -Math.PI * 0.2,
          gravity: 420,
          life: 0.65,
        });
      }
    }

    // Handle gyroscope interaction (Keyboard [E]/[F]/[Q] or Mouse Click on gyroscope)
    if (this.input) {
      const nearbyGyro = this.getInteractableGyroscope();

      if (this.input.wasInteractPressed() && nearbyGyro) {
        this.activateGyroscope(nearbyGyro, { reverseDirection: true });
      } else if (this.input.wasReversePressed() && nearbyGyro) {
        nearbyGyro.reverseSpinOnly();
        if (this.audio) this.audio.playMetalRotate();
      } else if (this.input.mouse.leftClicked || this.input.mouse.rightClicked) {
        const wx = this.input.mouse.worldX;
        const wy = this.input.mouse.worldY;
        const clickedGyro = this.level.gyroscopes.find((g) => g.containsPoint(wx, wy));
        if (clickedGyro && clickedGyro.canInteractWithPlayer(this.player)) {
          if (this.input.mouse.rightClicked) {
            clickedGyro.reverseSpinOnly();
            if (this.audio) this.audio.playMetalRotate();
          } else {
            this.activateGyroscope(clickedGyro, { reverseDirection: true });
          }
        }
      }
    }

    // Update player physics & collisions
    this.player.update(dt, this.input, this.level, {
      onJump: () => {
        if (this.audio) this.audio.playJump();
        this.particles.spawnBurst(this.player.x + this.player.width * 0.5, this.player.y + this.player.height, 6, {
          color: '#d9a468',
          speedMin: 25,
          speedMax: 85,
          angleMin: Math.PI,
          angleMax: Math.PI * 2,
          gravity: 220,
          life: 0.3,
        });
      },
      onLand: (player, impactVy) => {
        if (player.groundPlatform?.tilting) {
          player.groundPlatform.applyLandingImpulse(player.x + player.width * 0.5, impactVy);
        }
        if (impactVy > 460 && this._canShake()) {
          this.camera.shake = Math.max(this.camera.shake, 3.2);
        }
        if (this.audio) this.audio.playLand(impactVy);
        this.particles.spawnBurst(this.player.x + this.player.width * 0.5, this.player.y + this.player.height, 5, {
          color: '#b89472',
          speedMin: 20,
          speedMax: 75,
          angleMin: Math.PI,
          angleMax: Math.PI * 2,
          gravity: 180,
          life: 0.25,
        });
      },
      onSprintStep: (player) => {
        this.particles.spawn({
          x: player.x + (player.facing > 0 ? 4 : player.width - 4),
          y: player.y + player.height - 2,
          vx: -player.facing * (35 + Math.random() * 45),
          vy: -25 - Math.random() * 35,
          size: 2.2,
          endSize: 0.3,
          life: 0.28,
          gravity: 280,
          color: '#ffaa2b',
          glow: true,
        });
      },
    });

    // Checkpoints
    for (const cp of this.level.checkpoints) {
      if (!cp.activated) {
        const cpBox = { x: cp.x - 28, y: cp.y - 72, width: 56, height: 72 };
        if (rectsOverlap(this.player, cpBox)) {
          cp.activated = true;
          this.activeCheckpoint = { x: cp.x - this.player.width * 0.5, y: cp.y };
          this.particles.spawnShockwave(cp.x, cp.y - 26, '#5ce1e6', 75);
          if (this.audio) this.audio.playCheckpoint();
          if (this.hud) this.hud.showToast('CHECKPOINT ACTIVATED', 1.8);
        }
      }
    }

    // Collectible Forge Relics
    const allRelics = this.level.relics || [];
    for (const relic of allRelics) {
      if (!relic.collected) {
        const relicBox = { x: relic.x - 14, y: relic.y - 14, width: 28, height: 28 };
        if (rectsOverlap(this.player, relicBox)) {
          relic.collected = true;
          const count = allRelics.filter((r) => r.collected).length;
          this.particles.spawnShockwave(relic.x, relic.y, '#ffd98e', 55);
          this.particles.spawnBurst(relic.x, relic.y, 12, { color: '#ffd98e', speedMin: 50, speedMax: 150 });
          if (this.audio) this.audio.playRelicPickup();
          if (this.hud) this.hud.showToast(`FORGE RELIC FOUND (${count}/${allRelics.length})`, 1.7);
        }
      }
    }

    // Hazard checks (skip while invulnerable right after respawn, except out-of-bounds fall)
    const canTakeHazardDamage = this.player.invulnTimer <= 0;

    if (this.player.y > this.level.bounds.height + 40) {
      this._handlePlayerDeath('fall');
    } else if (canTakeHazardDamage) {
      let diedReason = null;

      for (const pool of this.level.moltenPools) {
        if (rectsOverlap(this.player, pool.getHitbox())) {
          diedReason = 'molten';
          break;
        }
      }

      if (!diedReason) {
        for (const crust of this.level.coolingCrusts) {
          for (const rect of crust.getHazardousRects()) {
            if (rectsOverlap(this.player, rect)) {
              diedReason = 'crust';
              break;
            }
          }
          if (diedReason) break;
        }
      }

      if (!diedReason) {
        for (const haz of this.level.movingHazards) {
          if (rectsOverlap(this.player, haz.getHitbox())) {
            diedReason = 'hazard';
            break;
          }
        }
      }

      if (!diedReason) {
        for (const sp of this.level.slagSplashes) {
          const box = sp.getHitbox();
          if (box && rectsOverlap(this.player, box)) {
            diedReason = 'molten';
            break;
          }
        }
      }

      if (diedReason) {
        this._handlePlayerDeath(diedReason);
      }
    }

    // Exit Gate check
    if (this.player.alive && rectsOverlap(this.player, this.level.exitGate)) {
      this._completeLevel();
    }

    // Ambient molten embers & bubbling audio
    this.ambientTimer += dt;
    if (this.ambientTimer >= 0.14) {
      this.ambientTimer = 0;
      const minX = this.camera.x - 40;
      const maxX = this.camera.x + VIRTUAL_WIDTH + 40;
      this.particles.spawn({
        x: minX + Math.random() * (maxX - minX),
        y: VIRTUAL_HEIGHT - 10,
        vx: (Math.random() - 0.5) * 28,
        vy: -35 - Math.random() * 55,
        size: 1.8 + Math.random() * 2,
        endSize: 0.2,
        life: 2.2 + Math.random() * 1.4,
        gravity: -10,
        color: Math.random() > 0.3 ? '#ff9d2e' : '#ffd98e',
        glow: true,
      });
    }

    this.bubbleTimer += dt;
    if (this.bubbleTimer >= 2.1) {
      this.bubbleTimer = 0;
      if (this.audio && Math.random() < 0.65) {
        this.audio.playMoltenBubble();
      }
    }

    this.particles.update(dt);

    // Smooth camera follow with gentle directional lookahead
    const lookAheadOffset = this.player.facing * 55;
    const targetCamX = clamp(
      this.player.x + this.player.width * 0.5 + lookAheadOffset - VIRTUAL_WIDTH * 0.42,
      0,
      Math.max(0, this.level.bounds.width - VIRTUAL_WIDTH)
    );
    this.camera.x += (targetCamX - this.camera.x) * Math.min(1, dt * 6.5);
    if (this.camera.shake > 0) {
      this.camera.shake = Math.max(0, this.camera.shake - dt * 24);
    }

    this.syncHud(dt);
    if (this.input) this.input.consumeFrameEvents();
  }

  getHudSnapshot() {
    const campaignCompleted = this.storage ? this.storage.getCompletedCount() : 0;
    if (!this.level) {
      return {
        levelId: 1,
        levelName: '',
        difficulty: 'Beginner',
        introQuote: '',
        subtitle: '',
        accentColor: '#ffaa2b',
        showIntro: false,
        lives: this.maxLives,
        maxLives: this.maxLives,
        stability: 100,
        activeGyros: 0,
        totalGyros: 0,
        activationCount: 0,
        hasConveyors: false,
        conveyorSummary: '',
        tutorialText: '',
        hazardWarning: '',
        checkpointsActivated: 0,
        checkpointsTotal: 0,
        relicsCollected: 0,
        relicsTotal: 0,
        levelTime: 0,
        campaignCompleted,
        totalRounds: TOTAL_ROUNDS,
        muted: Boolean(this.storage?.data?.settings?.muted),
      };
    }

    // Track stability of nearest gyroscope (or average of level gyroscopes)
    let displayStability = 100;
    const nearby = this.getInteractableGyroscope();
    if (nearby) {
      displayStability = nearby.stability;
    } else if (this.level.gyroscopes.length > 0 && this.player) {
      const pc = this.player.getCenter();
      let closest = this.level.gyroscopes[0];
      let closestD = Infinity;
      for (const g of this.level.gyroscopes) {
        const d = distance(pc.x, pc.y, g.x, g.y);
        if (d < closestD) {
          closest = g;
          closestD = d;
        }
      }
      displayStability = closest.stability;
    }

    let conveyorSummary = '';
    if (this.level.conveyors.length > 0 && this.player) {
      const pc = this.player.getCenter();
      let nearestConv = this.level.conveyors[0];
      let minDist = Infinity;
      for (const c of this.level.conveyors) {
        const d = Math.abs(pc.x - (c.x + c.width * 0.5));
        if (d < minDist) {
          minDist = d;
          nearestConv = c;
        }
      }
      conveyorSummary = nearestConv.direction > 0 ? '→ RIGHT' : '← LEFT';
    }

    let tutorialText = '';
    if (this.player && this.level.tutorials) {
      const px = this.player.x;
      for (const tut of this.level.tutorials) {
        if (px >= tut.minX && px <= tut.maxX) {
          if (tut.requireUnactivated && this.activationCount > 0) continue;
          if (tut.requireActivated && this.activationCount === 0) continue;
          tutorialText = tut.text;
          break;
        }
      }
    }

    let hazardWarning = '';
    if (this.joltWarningTimer > 0) {
      hazardWarning = 'JOLT IMMINENT';
    } else if (this.player) {
      const px = this.player.x + this.player.width * 0.5;
      for (const sp of this.level.slagSplashes) {
        if ((sp.state === 'warning' || sp.state === 'erupting') && Math.abs(sp.x - px) < 260) {
          hazardWarning = sp.state === 'erupting' ? 'SLAG ERUPTION!' : 'SLAG BUBBLING';
          break;
        }
      }
      if (!hazardWarning) {
        for (const crust of this.level.coolingCrusts) {
          if (px >= crust.x - 150 && px <= crust.x + crust.width + 150) {
            const hasWarn = crust.segments.some((s) => s.state === 'warning' || s.state === 'active');
            if (hasWarn) {
              hazardWarning = 'CRUST SURGE!';
              break;
            }
          }
        }
      }
      if (!hazardWarning && displayStability < 45) {
        hazardWarning = 'LOW STABILITY!';
      }
    }

    const checkpointsActivated = this.level.checkpoints.filter((c) => c.activated).length;
    const checkpointsTotal = this.level.checkpoints.length;
    const relicsCollected = (this.level.relics || []).filter((r) => r.collected).length;
    const relicsTotal = (this.level.relics || []).length;

    return {
      levelId: this.level.id,
      levelName: this.level.name,
      difficulty: this.level.difficulty || 'Easy',
      introQuote: this.level.meta?.introQuote || '',
      subtitle: this.level.meta?.subtitle || '',
      accentColor: this.level.theme?.accent || '#ffaa2b',
      showIntro: this.roundIntroTimer > 0,
      lives: this.lives,
      maxLives: this.maxLives,
      stability: displayStability,
      harmonicLocked:
        this.level.gyroscopes.length >= 2 &&
        this.level.gyroscopes.every((g) => g.stability >= 80),
      activeGyros: this.level.gyroscopes.filter((g) => g.active).length,
      totalGyros: this.level.gyroscopes.length,
      activationCount: this.activationCount,
      hasConveyors: this.level.conveyors.length > 0,
      conveyorSummary,
      tutorialText,
      hazardWarning,
      checkpointsActivated,
      checkpointsTotal,
      relicsCollected,
      relicsTotal,
      levelTime: this.levelTime,
      campaignCompleted,
      totalRounds: TOTAL_ROUNDS,
      muted: Boolean(this.storage?.data?.settings?.muted),
    };
  }

  syncHud(dt) {
    if (!this.hud) return;
    this.hud.update(dt, this.getHudSnapshot());
  }

  isInView(x, width = 0, margin = 160) {
    const viewLeft = this.camera.x - margin;
    const viewRight = this.camera.x + VIRTUAL_WIDTH + margin;
    return x + width >= viewLeft && x <= viewRight;
  }

  render(ctx, canvasWidth, canvasHeight) {
    if (!ctx) return;

    // Fit 1280x720 virtual arena responsively inside the high-DPI canvas
    const scale = Math.min(canvasWidth / VIRTUAL_WIDTH, canvasHeight / VIRTUAL_HEIGHT);
    const offsetX = (canvasWidth - VIRTUAL_WIDTH * scale) * 0.5;
    const offsetY = (canvasHeight - VIRTUAL_HEIGHT * scale) * 0.5;
    this.viewport = { scale, offsetX, offsetY, cssWidth: canvasWidth, cssHeight: canvasHeight };

    ctx.save();
    ctx.fillStyle = '#09070a';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Clip to virtual viewport
    ctx.beginPath();
    ctx.rect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    ctx.clip();

    this._renderBackground(ctx);

    if (!this.level) {
      this.particles.render(ctx);
    }

    if (this.level) {
      const shakeX = this.camera.shake > 0 ? (Math.random() - 0.5) * this.camera.shake : 0;
      const shakeY = this.camera.shake > 0 ? (Math.random() - 0.5) * this.camera.shake : 0;

      ctx.save();
      ctx.translate(-this.camera.x + shakeX, -this.camera.y + shakeY);

      // Conduits & environmental foundry props behind platforms (culled to camera view)
      for (const prop of this.level.props || []) {
        if (this.isInView(prop.x - 60, 120)) {
          this._renderProp(ctx, prop);
        }
      }
      for (const gyro of this.level.gyroscopes) {
        gyro.renderConduits(ctx, this.level.platforms, this.level.conveyors, this.globalTime);
      }

      // Molten pools & slag splashes
      for (const pool of this.level.moltenPools) {
        if (this.isInView(pool.x, pool.width)) pool.render(ctx, this.globalTime);
      }
      for (const sp of this.level.slagSplashes) {
        if (this.isInView(sp.x - 40, 80)) sp.render(ctx, this.globalTime);
      }

      // Platforms
      for (const plat of this.level.platforms) {
        const minX = plat.moving ? Math.min(plat.startX, plat.endX) : plat.x;
        const maxSpan = plat.moving ? Math.abs(plat.endX - plat.startX) + plat.width : plat.width;
        if (this.isInView(minX, maxSpan)) plat.render(ctx);
      }

      // Conveyors
      for (const conv of this.level.conveyors) {
        if (this.isInView(conv.x, conv.width)) conv.render(ctx);
      }

      // Cooling slag crusts
      for (const crust of this.level.coolingCrusts) {
        if (this.isInView(crust.x, crust.width)) crust.render(ctx, this.globalTime);
      }

      // Checkpoints
      for (const cp of this.level.checkpoints) {
        if (this.isInView(cp.x - 30, 60)) this._renderCheckpoint(ctx, cp);
      }

      // Collectible Forge Relics
      for (const relic of this.level.relics || []) {
        if (!relic.collected && this.isInView(relic.x - 24, 48)) {
          this._renderRelic(ctx, relic);
        }
      }

      // Exit Gate
      if (this.isInView(this.level.exitGate.x, this.level.exitGate.width)) {
        this._renderExitGate(ctx, this.level.exitGate);
      }

      // Gyroscopes
      const wx = this.input ? this.input.mouse.worldX : -9999;
      const wy = this.input ? this.input.mouse.worldY : -9999;
      for (const gyro of this.level.gyroscopes) {
        const nearby = gyro.canInteractWithPlayer(this.player);
        const hovered = gyro.containsPoint(wx, wy);
        gyro.render(ctx, nearby, hovered);
      }

      // Moving Hazards
      for (const haz of this.level.movingHazards) {
        haz.render(ctx);
      }

      // Player
      if (this.player) {
        this.player.render(ctx);
      }

      // Particles & Shockwaves
      this.particles.render(ctx);

      ctx.restore();

      const reducedMotion = Boolean(this.storage?.data?.settings?.reducedMotion);
      // Low-integrity molten danger vignette
      if (this.lives > 0 && this.lives <= 2) {
        const pulse = reducedMotion ? 0.16 : 0.14 + 0.08 * Math.sin(this.globalTime * 6);
        const vig = ctx.createRadialGradient(
          VIRTUAL_WIDTH * 0.5,
          VIRTUAL_HEIGHT * 0.5,
          VIRTUAL_WIDTH * 0.28,
          VIRTUAL_WIDTH * 0.5,
          VIRTUAL_HEIGHT * 0.5,
          VIRTUAL_WIDTH * 0.65
        );
        vig.addColorStop(0, 'rgba(255, 50, 20, 0)');
        vig.addColorStop(1, `rgba(210, 35, 10, ${this.lives === 1 ? pulse * 1.45 : pulse})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      }

      // Subtle jolt telegraph border pulse
      if (this.joltWarningTimer > 0 && !reducedMotion) {
        const alpha = 0.14 + 0.14 * Math.sin(this.globalTime * 18);
        ctx.strokeStyle = `rgba(255, 106, 0, ${alpha})`;
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, VIRTUAL_WIDTH - 10, VIRTUAL_HEIGHT - 10);
      }
    }

    ctx.restore();
  }

  _renderBackground(ctx) {
    const theme = this.level?.theme || {
      skyTop: '#0d0b0f',
      skyMid: '#191318',
      skyBot: '#2d1610',
    };
    // Deep obsidian foundry sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(0.55, theme.skyMid);
    sky.addColorStop(1, theme.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

    const parallax1 = this.camera.x * 0.22;
    const parallax2 = this.camera.x * 0.45;

    // Distant glowing furnace arches
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const fx = i * 480 - (parallax1 % 480) + 120;
      const glow = ctx.createRadialGradient(fx, 480, 15, fx, 480, 190);
      glow.addColorStop(0, 'rgba(255, 120, 20, 0.24)');
      glow.addColorStop(1, 'rgba(255, 80, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fx, 480, 190, 0, Math.PI * 2);
      ctx.fill();

      // Furnace arch silhouette + molten hearth glow
      ctx.fillStyle = 'rgba(20, 16, 20, 0.85)';
      ctx.beginPath();
      ctx.arc(fx, 420, 74, Math.PI, 0);
      ctx.lineTo(fx + 74, 720);
      ctx.lineTo(fx - 74, 720);
      ctx.closePath();
      ctx.fill();

      // Inner furnace grate firelight & rising smoke plume
      const flame = 0.45 + 0.25 * Math.sin(this.globalTime * 4 + i * 1.7);
      ctx.fillStyle = `rgba(255, 118, 28, ${flame})`;
      ctx.beginPath();
      ctx.arc(fx, 495, 26, Math.PI, 0);
      ctx.lineTo(fx + 26, 545);
      ctx.lineTo(fx - 26, 545);
      ctx.closePath();
      ctx.fill();

      for (let p = 0; p < 3; p++) {
        const py = ((this.globalTime * 28 + p * 65 + i * 31) % 210);
        const px = fx + Math.sin(this.globalTime * 1.3 + p + i) * 14;
        ctx.fillStyle = `rgba(92, 82, 86, ${(1 - py / 210) * 0.22})`;
        ctx.beginPath();
        ctx.arc(px, 340 - py, 14 + py * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Giant turning foundry gears in midground
    for (const g of this._bgGears) {
      const gx = g.x - parallax2;
      if (gx < -180 || gx > VIRTUAL_WIDTH + 180) continue;
      this._drawGear(ctx, gx, g.y, g.r, g.teeth, this.globalTime * g.speed);
    }

    // Hanging industrial chains & steel girders
    ctx.save();
    for (let i = 0; i < 8; i++) {
      const gx = i * 360 - (parallax2 % 360) + 70;
      // Vertical girder
      ctx.fillStyle = 'rgba(24, 19, 24, 0.72)';
      ctx.fillRect(gx, 0, 22, VIRTUAL_HEIGHT);
      ctx.strokeStyle = 'rgba(85, 58, 36, 0.28)';
      ctx.lineWidth = 1;
      ctx.strokeRect(gx, 0, 22, VIRTUAL_HEIGHT);

      // Hanging chain
      ctx.strokeStyle = 'rgba(92, 78, 70, 0.45)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(gx + 130, 0);
      ctx.lineTo(gx + 130, 210 + (i % 3) * 45);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  _drawGear(ctx, x, y, radius, teeth, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(30, 24, 28, 0.75)';
    ctx.strokeStyle = 'rgba(130, 82, 42, 0.25)';
    ctx.lineWidth = 2;

    ctx.beginPath();
    const innerR = radius * 0.82;
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.35) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.85) / teeth) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _renderProp(ctx, prop) {
    ctx.save();
    const { kind, x, y, label } = prop;
    if (kind === 'gauge') {
      // Brass pressure pipe & oscillating dial gauge
      ctx.strokeStyle = '#5c4132';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 46);
      ctx.stroke();

      ctx.fillStyle = '#1f191d';
      ctx.strokeStyle = '#cd7f32';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y - 56, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const needle = -0.6 + Math.sin(this.globalTime * 2.5 + x * 0.01) * 0.85;
      ctx.strokeStyle = '#ff9d2e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y - 56);
      ctx.lineTo(x + Math.cos(needle) * 9, y - 56 + Math.sin(needle) * 9);
      ctx.stroke();
    } else if (kind === 'vent') {
      // Steam exhaust chimney with glowing grate
      ctx.fillStyle = '#251e22';
      ctx.strokeStyle = '#8c5a2b';
      ctx.lineWidth = 1.5;
      ctx.fillRect(x - 12, y - 34, 24, 34);
      ctx.strokeRect(x - 12, y - 34, 24, 34);
      ctx.fillStyle = 'rgba(255, 130, 30, 0.45)';
      ctx.fillRect(x - 8, y - 28, 16, 4);
      ctx.fillRect(x - 8, y - 20, 16, 4);
    } else if (kind === 'beacon') {
      // Tremor / warning signal tower
      ctx.fillStyle = '#292126';
      ctx.fillRect(x - 4, y - 62, 8, 62);
      const blink = 0.4 + 0.6 * Math.abs(Math.sin(this.globalTime * 4 + x * 0.02));
      ctx.fillStyle = `rgba(255, 90, 30, ${blink})`;
      ctx.beginPath();
      ctx.arc(x, y - 66, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'pylon') {
      // Twin-circuit / Core obsidian obelisk with cyan rune core
      ctx.fillStyle = '#1b1822';
      ctx.strokeStyle = '#62e6e0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - 10, y);
      ctx.lineTo(x - 6, y - 72);
      ctx.lineTo(x, y - 84);
      ctx.lineTo(x + 6, y - 72);
      ctx.lineTo(x + 10, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'sign' && label) {
      ctx.fillStyle = 'rgba(20, 16, 20, 0.85)';
      ctx.strokeStyle = '#9e6530';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x - 42, y - 54, 84, 22, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd98e';
      ctx.font = 'bold 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y - 43);
    }
    ctx.restore();
  }

  _renderRelic(ctx, relic) {
    ctx.save();
    const bob = Math.sin(this.globalTime * 4 + relic.x * 0.03) * 5;
    const cx = relic.x;
    const cy = relic.y + bob;

    ctx.shadowBlur = 14;
    ctx.shadowColor = '#ffd98e';
    ctx.fillStyle = '#ffaa2b';
    ctx.strokeStyle = '#fff3cc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx + 9, cy);
    ctx.lineTo(cx, cy + 12);
    ctx.lineTo(cx - 9, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff9df';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  _renderCheckpoint(ctx, cp) {
    ctx.save();
    const lit = cp.activated;
    // Iron post
    ctx.fillStyle = '#382f35';
    ctx.strokeStyle = '#9e6530';
    ctx.lineWidth = 2;
    ctx.fillRect(cp.x - 5, cp.y - 54, 10, 54);
    ctx.strokeRect(cp.x - 5, cp.y - 54, 10, 54);

    // Beacon brazier
    ctx.fillStyle = lit ? '#5ce1e6' : '#63493a';
    if (lit) {
      ctx.shadowBlur = 16;
      ctx.shadowColor = '#5ce1e6';
    }
    ctx.beginPath();
    ctx.arc(cp.x, cp.y - 58, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.font = 'bold 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = lit ? '#5ce1e6' : '#a8998a';
    ctx.fillText(lit ? 'SAVED' : 'ANVIL', cp.x, cp.y - 74);
    ctx.restore();
  }

  _renderExitGate(ctx, gate) {
    ctx.save();
    const cx = gate.x + gate.width * 0.5;
    const cy = gate.y + gate.height * 0.5;

    // Portal glow
    const grad = ctx.createRadialGradient(cx, cy + 8, 6, cx, cy + 8, gate.width * 0.7);
    grad.addColorStop(0, '#fff7db');
    grad.addColorStop(0.45, '#5ce1e6');
    grad.addColorStop(1, 'rgba(92, 225, 230, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(gate.x + 8, gate.y + 12, gate.width - 16, gate.height - 12, [24, 24, 0, 0]);
    ctx.fill();

    // Bronze archway frame
    ctx.strokeStyle = '#cd7f32';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(gate.x + 4, gate.y + gate.height);
    ctx.lineTo(gate.x + 4, gate.y + 28);
    ctx.arc(cx, gate.y + 28, gate.width * 0.5 - 4, Math.PI, 0);
    ctx.lineTo(gate.x + gate.width - 4, gate.y + gate.height);
    ctx.stroke();

    // Spinning crown gear above exit
    this._drawGear(ctx, cx, gate.y - 6, 16, 8, this.globalTime * 1.4);

    ctx.fillStyle = '#ffd98e';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT GATE', cx, gate.y - 26);

    ctx.restore();
  }
}
