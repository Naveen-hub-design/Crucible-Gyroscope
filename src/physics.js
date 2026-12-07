export const PHYSICS = {
  GRAVITY: 1450,
  MAX_FALL_SPEED: 780,
  MOVE_SPEED: 275,
  GROUND_ACCEL: 2100,
  GROUND_DECEL: 2200,
  AIR_ACCEL: 1450,
  AIR_DECEL: 700,
  JUMP_VELOCITY: -565,
  JUMP_CUT_MULTIPLIER: 0.74,
  COYOTE_TIME: 0.11,
  JUMP_BUFFER_TIME: 0.12,
  SLIDE_ANGLE_THRESHOLD: 0.11,
  SLIDE_FORCE: 680,
};

export function approach(current, target, maxDelta) {
  if (current < target) {
    return Math.min(current + maxDelta, target);
  }
  if (current > target) {
    return Math.max(current - maxDelta, target);
  }
  return target;
}

export function applyGravity(entity, dt, gravity = PHYSICS.GRAVITY, maxFall = PHYSICS.MAX_FALL_SPEED) {
  entity.vy = Math.min(maxFall, entity.vy + gravity * dt);
}

export function applyHorizontalMovement(entity, moveDir, dt, grounded, tiltAngle = 0) {
  const targetVx = moveDir * PHYSICS.MOVE_SPEED;
  const accel = grounded
    ? (moveDir !== 0 ? PHYSICS.GROUND_ACCEL : PHYSICS.GROUND_DECEL)
    : (moveDir !== 0 ? PHYSICS.AIR_ACCEL : PHYSICS.AIR_DECEL);

  entity.vx = approach(entity.vx, targetVx, accel * dt);

  if (grounded && Math.abs(tiltAngle) > PHYSICS.SLIDE_ANGLE_THRESHOLD) {
    const slideAccel = Math.sin(tiltAngle) * PHYSICS.SLIDE_FORCE;
    entity.vx += slideAccel * dt;
  }
}
