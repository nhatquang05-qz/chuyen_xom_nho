import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PLAYER_PREVIEW_ANIMATIONS,
  resolveFacingDirection,
  resolvePostPhysicsAnimation,
  shouldPreserveStridePhase,
} from '../frontend/src/game/entities/playerAnimation'

test('resolveFacingDirection handles 4-way, 8-way diagonal hysteresis, and stop cleanly', () => {
  // Cardinal directions
  assert.equal(resolveFacingDirection(1, 0, 'down'), 'right')
  assert.equal(resolveFacingDirection(-1, 0, 'down'), 'left')
  assert.equal(resolveFacingDirection(0, 1, 'left'), 'down')
  assert.equal(resolveFacingDirection(0, -1, 'right'), 'up')

  // Zero input preserves last facing
  assert.equal(resolveFacingDirection(0, 0, 'left'), 'left')
  assert.equal(resolveFacingDirection(0, 0, 'up'), 'up')

  // Diagonal preserves current facing when compatible (no oscillation)
  assert.equal(resolveFacingDirection(1, 1, 'right'), 'right')
  assert.equal(resolveFacingDirection(1, 1, 'down'), 'down')
  assert.equal(resolveFacingDirection(-1, -1, 'left'), 'left')
  assert.equal(resolveFacingDirection(-1, -1, 'up'), 'up')

  // Releasing one axis updates to the remaining axis
  assert.equal(resolveFacingDirection(0, 1, 'right'), 'down')
  assert.equal(resolveFacingDirection(1, 0, 'down'), 'right')

  // Opposite diagonal deterministically picks horizontal axis
  assert.equal(resolveFacingDirection(1, 1, 'up'), 'right')
  assert.equal(resolveFacingDirection(-1, 1, 'right'), 'left')
})

test('resolvePostPhysicsAnimation uses actual physics velocity and prevents running in place when blocked', () => {
  // Normal walk at 90 px/s
  const walk = resolvePostPhysicsAnimation({
    inputX: 1,
    inputY: 0,
    runningRequested: false,
    movementEnabled: true,
    actualVx: 90,
    actualVy: 0,
    currentFacing: 'right',
    walkSpeed: 90,
    runSpeed: 145,
  })
  assert.equal(walk.state, 'walking')
  assert.equal(walk.facing, 'right')
  assert.equal(walk.timeScale, 1)

  // Normal run at 145 px/s
  const run = resolvePostPhysicsAnimation({
    inputX: 0,
    inputY: -1,
    runningRequested: true,
    movementEnabled: true,
    actualVx: 0,
    actualVy: -145,
    currentFacing: 'up',
    walkSpeed: 90,
    runSpeed: 145,
  })
  assert.equal(run.state, 'running')
  assert.equal(run.facing, 'up')
  assert.equal(run.timeScale, 1)

  // Fully blocked against wall while walking or running -> idle, keeps facing toward obstacle
  const blockedRun = resolvePostPhysicsAnimation({
    inputX: 1,
    inputY: 0,
    runningRequested: true,
    movementEnabled: true,
    actualVx: 0,
    actualVy: 0,
    currentFacing: 'right',
    walkSpeed: 90,
    runSpeed: 145,
  })
  assert.equal(blockedRun.state, 'idle')
  assert.equal(blockedRun.facing, 'right')
  assert.equal(blockedRun.timeScale, 1)
  assert.equal(blockedRun.actualSpeed, 0)

  // Diagonal input blocked on X, sliding freely on Y -> walking/running down with proportional timeScale
  const slideY = resolvePostPhysicsAnimation({
    inputX: 1,
    inputY: 1,
    runningRequested: false,
    movementEnabled: true,
    actualVx: 0,
    actualVy: 63.64,
    currentFacing: 'right',
    walkSpeed: 90,
    runSpeed: 145,
  })
  assert.equal(slideY.state, 'walking')
  assert.equal(slideY.facing, 'down')
  assert.equal(slideY.timeScale, 0.71)

  // Diagonal input blocked on Y, sliding freely on X -> running left
  const slideX = resolvePostPhysicsAnimation({
    inputX: -1,
    inputY: -1,
    runningRequested: true,
    movementEnabled: true,
    actualVx: -102.53,
    actualVy: 0,
    currentFacing: 'up',
    walkSpeed: 90,
    runSpeed: 145,
  })
  assert.equal(slideX.state, 'running')
  assert.equal(slideX.facing, 'left')
  assert.equal(slideX.timeScale, 0.71)

  // Locked movement -> idle
  const locked = resolvePostPhysicsAnimation({
    inputX: 1,
    inputY: 0,
    runningRequested: true,
    movementEnabled: false,
    actualVx: 90,
    actualVy: 0,
    currentFacing: 'right',
    walkSpeed: 90,
    runSpeed: 145,
  })
  assert.equal(locked.state, 'idle')
  assert.equal(locked.timeScale, 1)
})

test('shouldPreserveStridePhase and preview animation list match the 12 player animations', () => {
  assert.equal(shouldPreserveStridePhase('player_walk_right', 'run', 'right'), true)
  assert.equal(shouldPreserveStridePhase('player_run_left', 'walk', 'left'), true)
  assert.equal(shouldPreserveStridePhase('player_walk_right', 'run', 'left'), false)
  assert.equal(shouldPreserveStridePhase('player_idle_down', 'walk', 'down'), false)
  assert.equal(shouldPreserveStridePhase(undefined, 'walk', 'down'), false)

  assert.equal(PLAYER_PREVIEW_ANIMATIONS.length, 12)
  assert.equal(PLAYER_PREVIEW_ANIMATIONS[0], 'player_idle_down')
  assert.equal(PLAYER_PREVIEW_ANIMATIONS[11], 'player_run_up')
})
