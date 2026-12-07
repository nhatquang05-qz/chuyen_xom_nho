import { DIRECTION_ROW_ORDER, type CardinalDirection, type CharacterAction } from '../types/assets'
import { getAnimationKey } from '../assets/AnimationRegistry'

export type PlayerMovementState = 'idle' | 'walking' | 'running'

/**
 * Extensible player animation state union.
 * Future gameplay actions are reserved here and intentionally not implemented in Phase 1.2.
 */
export type PlayerAnimationState =
  | PlayerMovementState
  | 'interacting'
  | 'fishing'
  | 'watering'
  | 'feeding'
  | 'sitting'
  | 'sleeping'

export const MOVEMENT_STATE_TO_ACTION: Record<PlayerMovementState, CharacterAction> = {
  idle: 'idle',
  walking: 'walk',
  running: 'run',
}

export const PLAYER_PREVIEW_ANIMATIONS: readonly string[] = [
  ...DIRECTION_ROW_ORDER.map(dir => getAnimationKey('player', 'idle', dir)),
  ...DIRECTION_ROW_ORDER.map(dir => getAnimationKey('player', 'walk', dir)),
  ...DIRECTION_ROW_ORDER.map(dir => getAnimationKey('player', 'run', dir)),
]

const MIN_MOVEMENT_SPEED = 6
const MIN_AXIS_SLIDE_SPEED = 4
const TIMESCALE_MIN = 0.7
const TIMESCALE_MAX = 1.15
const TIMESCALE_UNIT_SNAP = 0.05

/**
 * Resolves 4-way facing direction from 8-way input with hysteresis:
 * - Cardinal input selects that exact direction.
 * - Diagonal input preserves `currentFacing` if it still matches an active input axis,
 *   preventing rapid oscillation when moving diagonally.
 * - Zero input preserves the last facing direction.
 */
export function resolveFacingDirection(
  inputX: number,
  inputY: number,
  currentFacing: CardinalDirection,
): CardinalDirection {
  if (inputX === 0 && inputY === 0) return currentFacing
  if (inputX !== 0 && inputY === 0) return inputX > 0 ? 'right' : 'left'
  if (inputY !== 0 && inputX === 0) return inputY > 0 ? 'down' : 'up'

  if (currentFacing === 'right' && inputX > 0) return 'right'
  if (currentFacing === 'left' && inputX < 0) return 'left'
  if (currentFacing === 'down' && inputY > 0) return 'down'
  if (currentFacing === 'up' && inputY < 0) return 'up'

  return inputX > 0 ? 'right' : 'left'
}

export interface PostPhysicsAnimationInput {
  inputX: number
  inputY: number
  runningRequested: boolean
  movementEnabled: boolean
  actualVx: number
  actualVy: number
  currentFacing: CardinalDirection
  walkSpeed: number
  runSpeed: number
}

export interface PostPhysicsAnimationResult {
  state: PlayerMovementState
  facing: CardinalDirection
  timeScale: number
  actualSpeed: number
}

/**
 * Resolves the authoritative movement state, facing direction, and animation timeScale
 * from post-physics velocity:
 * - Fully blocked against an obstacle -> `idle`, keeping facing toward the obstacle.
 * - Sliding freely along one axis while blocked on the other -> keeps walking/running
 *   with facing aligned to the sliding axis and smoothly scaled `timeScale`.
 * - Locked movement or zero input -> `idle` at `timeScale = 1`.
 */
export function resolvePostPhysicsAnimation(
  params: PostPhysicsAnimationInput,
): PostPhysicsAnimationResult {
  const {
    inputX,
    inputY,
    runningRequested,
    movementEnabled,
    actualVx,
    actualVy,
    currentFacing,
    walkSpeed,
    runSpeed,
  } = params

  const actualSpeed = Math.hypot(actualVx, actualVy)
  const hasInput = movementEnabled && (inputX !== 0 || inputY !== 0)

  if (!hasInput || actualSpeed < MIN_MOVEMENT_SPEED) {
    return {
      state: 'idle',
      facing: currentFacing,
      timeScale: 1,
      actualSpeed: actualSpeed < MIN_MOVEMENT_SPEED ? 0 : actualSpeed,
    }
  }

  let facing = currentFacing
  const movingX = Math.abs(actualVx) >= MIN_AXIS_SLIDE_SPEED
  const movingY = Math.abs(actualVy) >= MIN_AXIS_SLIDE_SPEED

  // When diagonal input is blocked on one axis, align facing with the actual sliding axis
  if (inputX !== 0 && inputY !== 0) {
    if (movingX && !movingY) {
      facing = actualVx > 0 ? 'right' : 'left'
    } else if (movingY && !movingX) {
      facing = actualVy > 0 ? 'down' : 'up'
    }
  }

  const state: PlayerMovementState = runningRequested ? 'running' : 'walking'
  const nominalSpeed = runningRequested ? runSpeed : walkSpeed
  const ratio = nominalSpeed > 0 ? actualSpeed / nominalSpeed : 1
  const snapped = Math.abs(ratio - 1) <= TIMESCALE_UNIT_SNAP ? 1 : ratio
  const timeScale = Number(Math.min(TIMESCALE_MAX, Math.max(TIMESCALE_MIN, snapped)).toFixed(2))

  return {
    state,
    facing,
    timeScale,
    actualSpeed,
  }
}

export function shouldPreserveStridePhase(
  previousKey: string | undefined,
  nextAction: CharacterAction,
  facing: CardinalDirection,
): boolean {
  if (!previousKey) return false
  return (
    (nextAction === 'walk' && previousKey === getAnimationKey('player', 'run', facing)) ||
    (nextAction === 'run' && previousKey === getAnimationKey('player', 'walk', facing))
  )
}
