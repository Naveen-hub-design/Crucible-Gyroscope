import { createLevel, TOTAL_ROUNDS } from '../src/levels.js';
import { PHYSICS } from '../src/physics.js';

const MAX_SAFE_GAP = 140; // Well under theoretical max ~214px
const MAX_SAFE_RISE = 85; // Well under theoretical max ~110px

let errors = 0;
let warnings = 0;

function fail(roundId, msg) {
  console.error(`[FAIL] Round ${roundId}: ${msg}`);
  errors += 1;
}

function warn(roundId, msg) {
  console.warn(`[WARN] Round ${roundId}: ${msg}`);
  warnings += 1;
}

for (let id = 1; id <= TOTAL_ROUNDS; id++) {
  const lvl = createLevel(id);

  // Build ordered list of walkable surfaces (platforms + conveyors)
  const surfaces = [
    ...lvl.platforms.map((p) => ({
      id: p.id,
      minX: p.moving ? Math.min(p.startX, p.endX) : p.x,
      maxX: (p.moving ? Math.max(p.startX, p.endX) : p.x) + p.width,
      y: p.moving ? Math.min(p.startY, p.endY) : p.y,
      lowY: p.moving ? Math.max(p.startY, p.endY) : p.y,
      moving: p.moving,
    })),
    ...lvl.conveyors.map((c) => ({
      id: c.id,
      minX: c.x,
      maxX: c.x + c.width,
      y: c.y,
      lowY: c.y,
      moving: false,
    })),
  ].sort((a, b) => a.minX - b.minX);

  // Verify consecutive walkable spans are reachable
  let reachRight = surfaces[0].maxX;
  let prevY = surfaces[0].y;
  for (let i = 1; i < surfaces.length; i++) {
    const s = surfaces[i];
    const gap = s.minX - reachRight;
    const rise = prevY - s.lowY; // positive means climbing up
    if (gap > MAX_SAFE_GAP) {
      fail(id, `Gap before ${s.id} is ${gap}px (> ${MAX_SAFE_GAP}px)`);
    }
    if (rise > MAX_SAFE_RISE) {
      fail(id, `Vertical climb to ${s.id} is ${rise}px (> ${MAX_SAFE_RISE}px)`);
    }
    reachRight = Math.max(reachRight, s.maxX);
    prevY = s.y;
  }

  // Verify gyroscope platform/conveyor references exist
  const platIds = new Set(lvl.platforms.map((p) => p.id));
  const convIds = new Set(lvl.conveyors.map((c) => c.id));
  for (const g of lvl.gyroscopes) {
    for (const pid of g.connectedPlatformIds) {
      if (!platIds.has(pid)) fail(id, `Gyro ${g.id} references unknown platform ${pid}`);
    }
    for (const cid of g.adjacentConveyorIds) {
      if (!convIds.has(cid)) fail(id, `Gyro ${g.id} references unknown conveyor ${cid}`);
    }
  }

  // Verify relics sit within reachable vertical/horizontal proximity of a surface
  for (const r of lvl.relics || []) {
    const nearSurface = surfaces.some(
      (s) => r.x >= s.minX - 60 && r.x <= s.maxX + 60 && r.y >= s.y - 125 && r.y <= s.lowY + 20
    );
    if (!nearSurface) {
      warn(id, `Relic ${r.id} at (${r.x}, ${r.y}) may be out of comfortable jump reach`);
    }
  }

  // Verify exit gate rests on last platform
  const exitSurf = surfaces.find(
    (s) => lvl.exitGate.x >= s.minX && lvl.exitGate.x + lvl.exitGate.width <= s.maxX
  );
  if (!exitSurf) {
    fail(id, 'Exit gate does not sit cleanly on a platform');
  }

  // Verify spawn and all checkpoints rest on solid, non-tilting, non-moving platforms
  const solidPlats = lvl.platforms.filter((p) => !p.tilting && !p.moving);
  const spawnPlat = solidPlats.find(
    (p) => lvl.spawn.x >= p.x && lvl.spawn.x <= p.x + p.width && Math.abs(lvl.spawn.y - p.y) <= 2
  );
  if (!spawnPlat) {
    fail(id, 'Player spawn does not sit cleanly on a solid start platform');
  }

  for (const cp of lvl.checkpoints) {
    const cpPlat = solidPlats.find(
      (p) => cp.x >= p.x && cp.x <= p.x + p.width && Math.abs(cp.y - p.y) <= 2
    );
    if (!cpPlat) {
      fail(id, `Checkpoint ${cp.id} does not rest on a solid platform`);
    }
  }

  // Verify molten pools exist in every round
  if (lvl.moltenPools.length === 0) {
    fail(id, 'Round has no molten slag pools');
  }
}

console.log(
  `Campaign validation complete for ${TOTAL_ROUNDS} rounds (gravity=${PHYSICS.GRAVITY}, jumpV=${PHYSICS.JUMP_VELOCITY}): ${errors} error(s), ${warnings} warning(s).`
);

if (errors > 0) {
  process.exit(1);
}
