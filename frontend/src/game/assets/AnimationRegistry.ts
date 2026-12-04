import type Phaser from 'phaser'
import {
  DIRECTION_ROW_ORDER,
  type AnimationDefinition,
  type AssetDefinition,
  type CardinalDirection,
  type CharacterAction,
} from '../types/assets'

export interface ActionAnimationSpec {
  action: CharacterAction
  framesPerRow: number
  frameRate: number
  repeat: number
  /** Starting frame column offset within each row (defaults to 0). */
  startCol?: number
  /** Total columns in the spritesheet row (defaults to `framesPerRow`). */
  rowStride?: number
}

/**
 * Generates directional animation metadata following the project spritesheet rule:
 * row 0 = down, row 1 = left, row 2 = right, row 3 = up.
 */
export function buildDirectionalAnimations(
  prefix: string,
  spec: ActionAnimationSpec,
  directions: readonly CardinalDirection[] = DIRECTION_ROW_ORDER,
): AnimationDefinition[] {
  const startCol = spec.startCol ?? 0
  const stride = spec.rowStride ?? spec.framesPerRow
  return directions.map((direction, rowIndex) => {
    const startFrame = rowIndex * stride + startCol
    const endFrame = startFrame + Math.max(0, spec.framesPerRow - 1)
    return {
      key: `${prefix}_${spec.action}_${direction}`,
      action: spec.action,
      direction,
      startFrame,
      endFrame,
      frameRate: spec.frameRate,
      repeat: spec.repeat,
    }
  })
}

export function getAnimationKey(prefix: string, action: CharacterAction, direction: CardinalDirection): string {
  return `${prefix}_${action}_${direction}`
}

/**
 * Registers animations declared on an asset entry once per Phaser game instance.
 * Never creates duplicate animation keys across scene restarts.
 */
export function registerAssetAnimations(scene: Phaser.Scene, asset: AssetDefinition): string[] {
  if (!asset.animations?.length) return []
  if (!scene.textures.exists(asset.key)) return []

  const texture = scene.textures.get(asset.key)
  const availableFrames = Math.max(0, texture.frameTotal - 1) // exclude __BASE
  const registered: string[] = []

  for (const anim of asset.animations) {
    if (scene.anims.exists(anim.key)) {
      registered.push(anim.key)
      continue
    }
    if (availableFrames > 0 && anim.endFrame >= availableFrames) {
      console.warn(
        `[AnimationRegistry] Skipping animation "${anim.key}" for "${asset.key}": endFrame ${anim.endFrame} exceeds available frames (${availableFrames}).`,
      )
      continue
    }
    scene.anims.create({
      key: anim.key,
      frames: scene.anims.generateFrameNumbers(asset.key, {
        start: anim.startFrame,
        end: anim.endFrame,
      }),
      frameRate: anim.frameRate,
      repeat: anim.repeat,
    })
    registered.push(anim.key)
  }

  return registered
}
