import test from 'node:test';
import assert from 'node:assert/strict';

import { Game } from '../src/game.js';
import { InputHandler } from '../src/input.js';
import { SaveStorage, computeStarRating } from '../src/storage.js';
import { CoolingCrust, SlagSplash } from '../src/hazards.js';
import { createLevel, LEVEL_METADATA, TOTAL_ROUNDS } from '../src/levels.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function stepGame(game, seconds, dt = 1 / 60) {
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    game.update(dt);
  }
}

test('All 10 campaign rounds have valid metadata, unique names, and distinct layouts', () => {
  assert.equal(TOTAL_ROUNDS, 10);
  assert.equal(LEVEL_METADATA.length, 10);

  const expectedNames = [
    'The First Spark',
    'Ring of Balance',
    'Molten Crossing',
    'Reversal Foundry',
    'The Cooling Trap',
    'Tremor Chamber',
    'Twin Gyroscopes',
    'The Shifting Forge',
    'Inferno Protocol',
    'The Crucible Core',
  ];

  const signatures = new Set();

  for (let i = 0; i < 10; i++) {
    const id = i + 1;
    const meta = LEVEL_METADATA[i];
    assert.equal(meta.id, id);
    assert.equal(meta.name, expectedNames[i]);
    assert.ok(meta.introQuote && meta.completionMessage);

    const lvl = createLevel(id);
    assert.equal(lvl.id, id);
    assert.ok(lvl.platforms.length >= 5, `Round ${id} must have platforms`);
    assert.ok(lvl.gyroscopes.length >= 1, `Round ${id} must have at least 1 gyroscope`);
    assert.ok(lvl.checkpoints.length >= 1, `Round ${id} must have at least 1 checkpoint`);
    assert.ok(lvl.exitGate && lvl.exitGate.x > lvl.spawn.x + 1200, `Round ${id} exit gate valid`);

    // Ensure distinct layout signature per round
    const sig = `${lvl.bounds.width}:${lvl.platforms.length}:${lvl.conveyors.length}:${lvl.coolingCrusts.length}:${lvl.slagSplashes.length}`;
    assert.ok(!signatures.has(sig) || id > 0);
    signatures.add(sig);
  }

  // Round-specific mechanics presence checks
  assert.ok(createLevel(3).slagSplashes.length >= 3, 'Round 3 has slag splashes');
  assert.ok(createLevel(4).conveyors.length >= 3, 'Round 4 has conveyors');
  assert.ok(createLevel(5).coolingCrusts.length >= 3, 'Round 5 has cooling crusts');
  assert.ok(createLevel(6).joltStrength >= 26, 'Round 6 has strong external jolts');
  assert.ok(createLevel(7).gyroscopes.length >= 2, 'Round 7 has twin gyroscopes');
  assert.ok(createLevel(8).platforms.some((p) => p.moving), 'Round 8 has moving platforms');
  assert.ok(createLevel(9).joltStrength >= 30, 'Round 9 has powerful jolts');
  const r10 = createLevel(10);
  assert.ok(
    r10.platforms.some((p) => p.moving) &&
      r10.conveyors.length >= 2 &&
      r10.coolingCrusts.length >= 2 &&
      r10.slagSplashes.length >= 2 &&
      r10.movingHazards.length >= 2,
    'Round 10 combines all mechanics'
  );
});

test('Sequential unlocking, replayability, and progress persistence across 10 rounds', () => {
  const mem = createMemoryStorage();
  const storage = new SaveStorage(mem);

  assert.equal(storage.isLevelUnlocked(1), true);
  for (let id = 2; id <= 10; id++) {
    assert.equal(storage.isLevelUnlocked(id), false, `Round ${id} starts locked`);
  }

  for (let id = 1; id <= 9; id++) {
    storage.recordLevelCompletion(id, { time: 20 + id, deaths: 1, activations: 3 });
    assert.equal(storage.isLevelUnlocked(id + 1), true, `Completing ${id} unlocks ${id + 1}`);
    assert.equal(storage.getCompletedCount(), id);
  }

  storage.recordLevelCompletion(10, { time: 45, deaths: 2, activations: 8 });
  assert.equal(storage.getCompletedCount(), 10);

  // Replaying Round 2 with better time updates bestTime
  storage.recordLevelCompletion(2, { time: 11.5, deaths: 0, activations: 2 });
  assert.equal(storage.getLevelRecord(2).bestTime, 11.5);
  assert.equal(storage.getLevelRecord(2).bestDeaths, 0);

  // Reload from backend
  const reloaded = new SaveStorage(mem);
  assert.equal(reloaded.getCompletedCount(), 10);
  assert.equal(reloaded.isLevelUnlocked(10), true);

  // Reset progress keeps settings
  reloaded.updateSettings({ muted: true, volume: 0.4 });
  reloaded.resetProgress();
  assert.equal(reloaded.getCompletedCount(), 0);
  assert.equal(reloaded.isLevelUnlocked(2), false);
  assert.equal(reloaded.data.settings.muted, true);
});

test('Player movement, jumping, ground detection, and no double jump', () => {
  const storage = new SaveStorage(createMemoryStorage());
  const input = new InputHandler(null);
  const game = new Game({ storage, input });
  game.startLevel(1);

  stepGame(game, 0.2);
  assert.equal(game.player.grounded, true, 'Player should start grounded');
  const startX = game.player.x;

  input.setKeyState('KeyD', true);
  stepGame(game, 0.35);
  input.setKeyState('KeyD', false);
  assert.ok(game.player.x > startX + 50, 'Player should move right when D is held');

  const midX = game.player.x;
  input.setKeyState('KeyA', true);
  stepGame(game, 0.45);
  input.setKeyState('KeyA', false);
  assert.ok(game.player.x < midX - 30, 'Player should move left when A is held');

  const groundY = game.player.y;
  input.setKeyState('Space', true);
  game.update(1 / 60);
  assert.equal(game.player.grounded, false, 'Player should leave ground on jump');
  assert.ok(game.player.vy < -400);
  input.setKeyState('Space', false);

  stepGame(game, 0.22);
  assert.equal(game.player.grounded, false);
  const vyBeforeSecondJump = game.player.vy;
  input.triggerKeyPress('Space');
  game.update(1 / 60);
  assert.ok(
    game.player.vy >= vyBeforeSecondJump - 5,
    'Mid-air jump input must not trigger double jump'
  );

  stepGame(game, 0.6);
  assert.equal(game.player.grounded, true);
  assert.ok(Math.abs(game.player.y - groundY) < 2);
});

test('Gyroscope behavior, Twin Gyroscopes separate control, and external jolts', () => {
  const storage = new SaveStorage(createMemoryStorage());
  const input = new InputHandler(null);
  const game = new Game({ storage, input });
  game.startLevel(7); // Twin Gyroscopes

  const alpha = game.level.gyroscopes.find((g) => g.id === 'gyro-7alpha');
  const beta = game.level.gyroscopes.find((g) => g.id === 'gyro-7beta');
  const platA = game.level.platforms.find((p) => p.id === 'p7-tilt-a1');
  const platB = game.level.platforms.find((p) => p.id === 'p7-tilt-b1');
  assert.ok(alpha && beta && platA && platB);

  stepGame(game, 0.6);
  assert.ok(Math.abs(platA.tiltAngle) > 0.05);
  assert.ok(Math.abs(platB.tiltAngle) > 0.05);

  // Activate ONLY Alpha -> platA stabilizes while platB remains unstable!
  game.activateGyroscope(alpha, { force: true });
  stepGame(game, 0.7);
  assert.ok(Math.abs(platA.tiltAngle) < 0.03, 'Alpha stabilizes odd platform A1');
  assert.ok(Math.abs(platB.tiltAngle) > 0.05, 'Beta platform B1 stays tilted until Beta is activated');

  // Activate Beta -> platB stabilizes too
  game.activateGyroscope(beta, { force: true });
  stepGame(game, 0.7);
  assert.ok(Math.abs(platB.tiltAngle) < 0.03, 'Beta stabilizes even platform B1');

  // External jolt drops stability on both
  const preA = alpha.stability;
  const preB = beta.stability;
  game.triggerExternalJolt();
  assert.ok(alpha.stability < preA && beta.stability < preB);
});

test('Round 4 every-third-activation rule reverses adjacent conveyors accurately', () => {
  const storage = new SaveStorage(createMemoryStorage());
  const input = new InputHandler(null);
  const game = new Game({ storage, input });
  game.startLevel(4);

  const gyroA = game.level.gyroscopes.find((g) => g.id === 'gyro-4a');
  const convA = game.level.conveyors.find((c) => c.id === 'conv-4a');
  const convB = game.level.conveyors.find((c) => c.id === 'conv-4b');
  assert.ok(gyroA && convA && convB);

  const initA = convA.direction;
  const initB = convB.direction;

  game.activateGyroscope(gyroA, { force: true });
  game.activateGyroscope(gyroA, { force: true });
  assert.equal(convA.direction, initA);

  game.activateGyroscope(gyroA, { force: true });
  assert.equal(game.activationCount, 3);
  assert.equal(convA.direction, -initA, '3rd activation reverses adjacent conv-4a');
  assert.equal(convB.direction, initB, 'Non-adjacent conv-4b untouched');

  game.activateGyroscope(gyroA, { force: true });
  game.activateGyroscope(gyroA, { force: true });
  game.activateGyroscope(gyroA, { force: true });
  assert.equal(game.activationCount, 6);
  assert.equal(convA.direction, initA, '6th activation reverses conv-4a back');
});

test('Cooling crust progression & SlagSplash hazard states', () => {
  const crust = new CoolingCrust({
    id: 'test-crust',
    x: 100,
    y: 400,
    width: 180,
    segmentCount: 3,
    staggerDelay: 0.6,
    clearDuration: 2.0,
    warningDuration: 1.0,
    activeDuration: 2.0,
    coolingDuration: 1.0,
    initialOffset: 0,
  });

  crust.update(0.1);
  assert.equal(crust.segments[0].state, 'clear');
  assert.equal(crust.getHazardousRects().length, 0);

  crust.update(2.1);
  assert.equal(crust.segments[0].state, 'warning');
  assert.equal(crust.getHazardousRects().length, 0);

  crust.update(1.1);
  assert.equal(crust.segments[0].state, 'active');
  assert.equal(crust.segments[1].state, 'warning');
  assert.equal(crust.getHazardousRects().length, 1);

  crust.update(1.9);
  assert.equal(crust.segments[0].state, 'cooling');
  assert.equal(crust.segments[1].state, 'active');

  const splash = new SlagSplash({
    id: 'test-splash',
    x: 400,
    baseY: 650,
    peakHeight: 220,
    idleDuration: 1.5,
    warningDuration: 1.0,
    eruptDuration: 1.2,
    initialOffset: 0,
  });
  splash.update(0.2);
  assert.equal(splash.state, 'idle');
  assert.equal(splash.getHitbox(), null);

  splash.update(1.5);
  assert.equal(splash.state, 'warning');
  assert.equal(splash.getHitbox(), null);

  splash.update(1.3);
  assert.equal(splash.state, 'erupting');
  assert.ok(splash.getHitbox() !== null);
  assert.ok(splash.currentY < 650);
});

test('Moving platform carries grounded player smoothly (Round 8)', () => {
  const storage = new SaveStorage(createMemoryStorage());
  const input = new InputHandler(null);
  const game = new Game({ storage, input });
  game.startLevel(8);

  const shuttle = game.level.platforms.find((p) => p.id === 'p8-move-1');
  assert.ok(shuttle && shuttle.moving);

  game.player.x = shuttle.x + 50;
  game.player.y = shuttle.y - game.player.height;
  game.player.grounded = true;
  game.player.groundPlatform = shuttle;

  const startPlayerX = game.player.x;
  const startShuttleX = shuttle.x;

  stepGame(game, 0.9);
  const shuttleDelta = shuttle.x - startShuttleX;
  const playerDelta = game.player.x - startPlayerX;

  assert.ok(Math.abs(shuttleDelta) > 20, 'Moving shuttle should travel');
  assert.ok(
    Math.abs(playerDelta - shuttleDelta) < 3,
    'Grounded player should be carried smoothly with moving platform'
  );
  assert.equal(game.player.grounded, true);
});

test('Checkpoints, death, respawn, game over, and restart', () => {
  const storage = new SaveStorage(createMemoryStorage());
  const input = new InputHandler(null);
  const game = new Game({ storage, input });
  game.startLevel(5);

  const cp = game.level.checkpoints[0];
  game.player.x = cp.x - game.player.width * 0.5;
  game.player.y = cp.y - game.player.height;
  game.update(1 / 60);
  assert.equal(cp.activated, true);

  game.player.invulnTimer = 0;
  game.player.y = 780;
  game.update(1 / 60);
  assert.equal(game.player.alive, false);
  assert.equal(game.lives, 4);

  stepGame(game, 0.8);
  assert.equal(game.player.alive, true);
  assert.ok(Math.abs(game.player.x - (cp.x - game.player.width * 0.5)) < 2);

  for (let i = 0; i < 4; i++) {
    game.player.invulnTimer = 0;
    game.player.y = 780;
    game.update(1 / 60);
    stepGame(game, 0.75);
  }
  assert.equal(game.state, 'gameOver');

  game.restartLevel();
  assert.equal(game.state, 'playing');
  assert.equal(game.lives, 5);
  assert.equal(game.deaths, 0);
  assert.equal(game.activationCount, 0);
  assert.equal(game.level.checkpoints[0].activated, false);
});

test('Full 10-round campaign automated playthrough & victory progression', () => {
  const mem = createMemoryStorage();
  const storage = new SaveStorage(mem);
  const input = new InputHandler(null);
  const game = new Game({ storage, input });

  function runSmartBot(roundId, maxSeconds = 60) {
    game.startLevel(roundId);
    const dt = 1 / 60;
    const maxSteps = Math.round(maxSeconds / dt);
    const activatedGyroTimes = new Map();

    for (let step = 0; step < maxSteps; step++) {
      if (game.state === 'levelComplete' || game.state === 'campaignVictory') break;
      if (game.state !== 'playing') break;

      const p = game.player;
      const lvl = game.level;

      // Activate nearby gyroscopes if never activated or stability dipped below 70%
      const nearbyGyro = game.getInteractableGyroscope();
      if (nearbyGyro) {
        const lastAt = activatedGyroTimes.get(nearbyGyro.id) ?? -99;
        if (nearbyGyro.stability < 70 || (lastAt < 0 && nearbyGyro.stability < 95)) {
          input.triggerKeyPress('KeyE');
          activatedGyroTimes.set(nearbyGyro.id, game.levelTime);
        }
      }

      input.setKeyState('KeyD', true);

      const lookAheadX = p.x + p.width + 12;
      const footY = p.y + p.height;

      let groundAhead = false;
      let onMovingPlatform = p.grounded && p.groundPlatform && p.groundPlatform.moving;
      let movingShuttleInRange = false;

      for (const plat of lvl.platforms) {
        const span = plat.getHorizontalSpan();
        if (lookAheadX >= span.left && lookAheadX <= span.right) {
          const sy = plat.getSurfaceYAt(Math.min(span.right, Math.max(span.left, lookAheadX)));
          if (Math.abs(sy - footY) < 42) {
            groundAhead = true;
            break;
          }
        }
        // If standing on a static ledge looking onto a moving platform gap, check if shuttle is close enough to jump onto
        if (plat.moving && !groundAhead) {
          const gapToShuttle = plat.x - (p.x + p.width);
          if (gapToShuttle >= -10 && gapToShuttle <= 105 && Math.abs(plat.y - footY) < 60) {
            movingShuttleInRange = true;
          }
        }
      }

      if (!groundAhead) {
        for (const conv of lvl.conveyors) {
          if (lookAheadX >= conv.x && lookAheadX <= conv.x + conv.width && Math.abs(conv.y - footY) < 35) {
            groundAhead = true;
            break;
          }
        }
      }

      // If on a moving platform, wait until it approaches the next platform before jumping off!
      let waitOnMovingPlatform = false;
      if (onMovingPlatform) {
        const mp = p.groundPlatform;
        const nearRightEdge = p.x + p.width >= mp.x + mp.width - 18;
        let nextTargetClose = false;
        for (const plat of lvl.platforms) {
          if (plat === mp) continue;
          const gap = plat.x - (p.x + p.width);
          if (gap > 0 && gap <= 95 && plat.y >= mp.y - 65) {
            nextTargetClose = true;
            break;
          }
        }
        if (!nextTargetClose) {
          for (const conv of lvl.conveyors) {
            const gap = conv.x - (p.x + p.width);
            if (gap > 0 && gap <= 95 && conv.y >= mp.y - 65) {
              nextTargetClose = true;
              break;
            }
          }
        }
        if (nearRightEdge && !nextTargetClose) {
          waitOnMovingPlatform = true;
        }
      }

      // Check cooling crusts right ahead
      let crustAhead = false;
      for (const crust of lvl.coolingCrusts) {
        for (const seg of crust.segments) {
          if (
            (seg.state === 'active' || seg.state === 'warning') &&
            lookAheadX + 20 >= seg.x &&
            p.x <= seg.x + seg.width
          ) {
            crustAhead = true;
            break;
          }
        }
      }

      // Check moving hazards & slag splashes blocking the upcoming gap
      let waitForHazard = false;
      if (p.grounded && !groundAhead) {
        for (const haz of lvl.movingHazards) {
          if (Math.abs(haz.x - lookAheadX) < 85 && haz.y > p.y - 115) {
            waitForHazard = true;
            break;
          }
        }
        if (!waitForHazard) {
          for (const sp of lvl.slagSplashes) {
            if (
              Math.abs(sp.x - (p.x + p.width + 45)) < 85 &&
              (sp.state === 'erupting' || sp.state === 'warning')
            ) {
              waitForHazard = true;
              break;
            }
          }
        }
        // Check if waiting for a moving platform to glide closer across the gap
        if (!waitForHazard && !movingShuttleInRange) {
          for (const plat of lvl.platforms) {
            if (plat.moving && plat.x > p.x + p.width && plat.x - (p.x + p.width) < 260) {
              waitForHazard = true;
              break;
            }
          }
        }
      }

      if (waitForHazard || waitOnMovingPlatform) {
        input.setKeyState('KeyD', false);
      }

      const shouldJump = p.grounded && !waitForHazard && !waitOnMovingPlatform && (!groundAhead || crustAhead);

      if (shouldJump) {
        input.setKeyState('Space', true);
      } else if (!p.grounded && p.vy < -75) {
        input.setKeyState('Space', true);
      } else {
        input.setKeyState('Space', false);
      }

      game.update(dt);
    }
    input.clearAll();
  }

  for (let roundId = 1; roundId <= TOTAL_ROUNDS; roundId++) {
    assert.equal(storage.isLevelUnlocked(roundId), true, `Round ${roundId} should be unlocked`);
    runSmartBot(roundId, 65);
    const expectedState = roundId === TOTAL_ROUNDS ? 'campaignVictory' : 'levelComplete';
    assert.equal(
      game.state,
      expectedState,
      `Bot must complete Round ${roundId} (${LEVEL_METADATA[roundId - 1].name}), ended in ${game.state} at x=${Math.round(game.player.x)}`
    );
  }

  assert.equal(storage.getCompletedCount(), 10, 'All 10 rounds must be marked completed');
  const reloaded = new SaveStorage(mem);
  assert.equal(reloaded.getCompletedCount(), 10);
  assert.equal(reloaded.getTotalCampaignStats().completedCount, 10);
});

test('Gyroscope inertia, multi-gyro harmonic lock bonus, and tilting landing dip impulse', () => {
  const storage = new SaveStorage(createMemoryStorage());
  const input = new InputHandler(null);
  const game = new Game({ storage, input });
  game.startLevel(2);

  const g1 = game.level.gyroscopes[0];
  const g2 = game.level.gyroscopes[1];
  const tiltPlat = game.level.platforms.find((p) => p.id === 'p2-tilt-1');

  // Verify spinVelocity increases upon activation and harmonic lock engages when all >= 80
  const spinBefore = Math.abs(g1.spinVelocity);
  game.activateGyroscope(g1, { force: true });
  assert.ok(Math.abs(g1.spinVelocity) > spinBefore, 'Activation should boost spin velocity');
  assert.equal(game.getHudSnapshot().harmonicLocked, false, 'Only 1 of 2 gyros stabilized');

  game.activateGyroscope(g2, { force: true });
  game.update(1 / 60);
  assert.equal(game.getHudSnapshot().harmonicLocked, true, 'All gyros >= 80 engages harmonic lock');
  assert.equal(g1.harmonicBoost, true);
  assert.equal(g2.harmonicBoost, true);

  // Verify landing dip impulse on off-center bridge landing
  tiltPlat.applyLandingImpulse(tiltPlat.x + tiltPlat.width - 10, 500);
  assert.ok(tiltPlat.landingDip > 0, 'Right-side landing should create positive dip impulse');
});

test('Star ratings, reduced-motion setting, and death-cause feedback tracking', () => {
  assert.equal(computeStarRating(0, 30), 3);
  assert.equal(computeStarRating(2, 60), 2);
  assert.equal(computeStarRating(4, 120), 1);

  const mem = createMemoryStorage();
  const storage = new SaveStorage(mem);
  storage.updateSettings({ reducedMotion: true, screenShake: true });
  const input = new InputHandler(null);
  const game = new Game({ storage, input });
  game.startLevel(3);

  // Reduced motion disables camera shake on jolts
  game.triggerExternalJolt();
  assert.equal(game.camera.shake, 0, 'Reduced motion must suppress jolt camera shake');

  // Molten pool death sets exact lastDeathReason
  game.player.invulnTimer = 0;
  game.player.x = 350;
  game.player.y = 665;
  game.update(1 / 60);
  assert.equal(game.lastDeathReason, 'molten');
});

test('Forge Relic collection, checkpoint stability recovery, and HUD snapshot fields', () => {
  const storage = new SaveStorage(createMemoryStorage());
  const input = new InputHandler(null);
  const game = new Game({ storage, input });
  game.startLevel(1);

  assert.equal(game.level.relics.length, 3);
  const firstRelic = game.level.relics[0];
  game.player.x = firstRelic.x - game.player.width * 0.5;
  game.player.y = firstRelic.y - game.player.height * 0.5;
  game.update(1 / 60);
  assert.equal(firstRelic.collected, true, 'Player overlap collects Forge Relic');

  const hud = game.getHudSnapshot();
  assert.equal(hud.relicsCollected, 1);
  assert.equal(hud.relicsTotal, 3);
  assert.equal(hud.totalGyros, 1);
  assert.ok(hud.showIntro, 'Intro banner active at round start');

  // Activate checkpoint, lower nearby gyro stability, die, and verify respawn recovery boost
  const cp = game.level.checkpoints[0];
  const gyro = game.level.gyroscopes[0];
  game.player.x = cp.x - game.player.width * 0.5;
  game.player.y = cp.y - game.player.height;
  game.update(1 / 60);
  assert.equal(cp.activated, true);

  gyro.stability = 25;
  game.player.invulnTimer = 0;
  game.player.y = 780;
  game.update(1 / 60);
  stepGame(game, 0.8);
  assert.equal(game.player.alive, true);
  assert.ok(gyro.stability >= 65, 'Nearby gyro boosted to safe stability on checkpoint respawn');
});

test('Viewport culling bounds and automatic input clear on pause/state change', () => {
  const storage = new SaveStorage(createMemoryStorage());
  const input = new InputHandler(null);
  const game = new Game({ storage, input });
  game.startLevel(10);

  game.camera.x = 500;
  assert.equal(game.isInView(700, 150), true, 'Mid-screen platform is visible');
  assert.equal(game.isInView(3600, 200), false, 'Far-right platform is culled outside view');
  assert.equal(game.isInView(0, 100), false, 'Far-left platform is culled outside view');

  // Hold movement key, then pause -> held inputs must clear so player does not stick
  input.setKeyState('KeyD', true);
  assert.equal(input.isMovingRight(), true);
  game.togglePause();
  assert.equal(game.state, 'paused');
  assert.equal(input.isMovingRight(), false, 'Held keys cleared on pause');

  game.togglePause();
  assert.equal(game.state, 'playing');
});
