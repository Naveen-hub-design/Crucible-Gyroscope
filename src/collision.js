export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function distance(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.hypot(dx, dy);
}

/**
 * Resolve player against solid platforms, tilting bridges, and conveyor belts.
 * Returns { landed: boolean, groundPlatform: object|null, groundConveyor: object|null, impactVy: number }
 */
export function resolveWorldCollisions(player, prevX, prevY, platforms, conveyors, levelBounds) {
  const result = {
    landed: false,
    groundPlatform: null,
    groundConveyor: null,
    impactVy: 0,
  };

  const wasGrounded = player.grounded;
  const prevGroundedPlatform = player.groundPlatform;
  const prevGroundedConveyor = player.groundConveyor;
  const preImpactVy = player.vy;

  player.grounded = false;
  player.groundPlatform = null;
  player.groundConveyor = null;

  // 1. Clamp horizontal world bounds
  if (levelBounds) {
    if (player.x < 0) {
      player.x = 0;
      if (player.vx < 0) player.vx = 0;
    }
    if (player.x + player.width > levelBounds.width) {
      player.x = levelBounds.width - player.width;
      if (player.vx > 0) player.vx = 0;
    }
  }

  // 2. Solid full-box platforms (non-tilting, non-oneWay)
  for (const plat of platforms) {
    if (plat.tilting || plat.oneWay) continue;
    if (!rectsOverlap(player, plat)) continue;

    const prevBottom = prevY + player.height;
    const prevTop = prevY;
    const prevRight = prevX + player.width;
    const prevLeft = prevX;

    // Land on top
    if (prevBottom <= plat.y + 12 && player.vy >= 0) {
      player.y = plat.y - player.height;
      player.vy = 0;
      player.grounded = true;
      player.groundPlatform = plat;
      if (!wasGrounded) {
        result.landed = true;
        result.impactVy = preImpactVy;
      }
      continue;
    }

    // Hit ceiling
    if (prevTop >= plat.y + plat.height - 10 && player.vy < 0) {
      player.y = plat.y + plat.height;
      player.vy = 0;
      continue;
    }

    // Ledge-step forgiveness when player's boots graze the very top edge of a solid platform
    const currBottomSolid = player.y + player.height;
    if (
      currBottomSolid <= plat.y + 10 &&
      player.vy >= -40 &&
      player.x + player.width > plat.x + 2 &&
      player.x < plat.x + plat.width - 2
    ) {
      player.y = plat.y - player.height;
      player.vy = 0;
      player.grounded = true;
      player.groundPlatform = plat;
      if (!wasGrounded) {
        result.landed = true;
        result.impactVy = preImpactVy;
      }
      continue;
    }

    // Side wall push-out
    if (prevRight <= plat.x + 10) {
      player.x = plat.x - player.width;
      if (player.vx > 0) player.vx = 0;
    } else if (prevLeft >= plat.x + plat.width - 10) {
      player.x = plat.x + plat.width;
      if (player.vx < 0) player.vx = 0;
    }
  }

  // 3. Tilting and one-way platforms (top surface with slope tracking)
  const playerCenterX = player.x + player.width * 0.5;
  const prevBottom = prevY + player.height;
  const currBottom = player.y + player.height;

  for (const plat of platforms) {
    if (!plat.tilting && !plat.oneWay) continue;
    if (player.vy < 0) continue; // Can jump up through tilting/one-way surfaces

    const span = plat.getHorizontalSpan();
    // Small 4px edge grace for comfortable footing
    if (player.x + player.width < span.left - 3 || player.x > span.right + 3) {
      continue;
    }

    const sampleX = clamp(playerCenterX, span.left, span.right);
    const surfaceY = plat.getSurfaceYAt(sampleX);

    const onThisBefore = prevGroundedPlatform === plat;
    const snapTolerance = onThisBefore ? 24 : 14;

    if (prevBottom <= surfaceY + snapTolerance && currBottom >= surfaceY - 4) {
      player.y = surfaceY - player.height;
      player.vy = 0;
      player.grounded = true;
      player.groundPlatform = plat;
      if (!wasGrounded) {
        result.landed = true;
        result.impactVy = preImpactVy;
      }
    }
  }

  // 4. Conveyor belts (solid top + side boxes)
  for (const conv of conveyors) {
    const prevRight = prevX + player.width;
    const prevLeft = prevX;

    // Top landing or staying glued to conveyor
    const onThisBefore = prevGroundedConveyor === conv;
    const snapTol = onThisBefore ? 14 : 10;

    if (
      player.x + player.width > conv.x + 2 &&
      player.x < conv.x + conv.width - 2 &&
      player.vy >= 0 &&
      prevBottom <= conv.y + snapTol &&
      currBottom >= conv.y - 2
    ) {
      player.y = conv.y - player.height;
      player.vy = 0;
      player.grounded = true;
      player.groundConveyor = conv;
      if (!wasGrounded) {
        result.landed = true;
        result.impactVy = preImpactVy;
      }
      continue;
    }

    if (!rectsOverlap(player, conv)) continue;

    if (prevY >= conv.y + conv.height - 8 && player.vy < 0) {
      player.y = conv.y + conv.height;
      player.vy = 0;
    } else if (prevRight <= conv.x + 10) {
      player.x = conv.x - player.width;
      if (player.vx > 0) player.vx = 0;
    } else if (prevLeft >= conv.x + conv.width - 10) {
      player.x = conv.x + conv.width;
      if (player.vx < 0) player.vx = 0;
    }
  }

  result.groundPlatform = player.groundPlatform;
  result.groundConveyor = player.groundConveyor;
  return result;
}
