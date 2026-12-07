import Phaser from 'phaser'
import { playerConfig as config } from '../config/engine'
import { getAnimationKey } from '../assets/AnimationRegistry'
import {
  MOVEMENT_STATE_TO_ACTION,
  resolveFacingDirection,
  resolvePostPhysicsAnimation,
  shouldPreserveStridePhase,
  type PlayerMovementState,
} from './playerAnimation'
import type { CardinalDirection } from '../types/assets'
import type { InputManager } from '../managers/InputManager'
import type { Point } from '../types/world'

export class Player extends Phaser.Physics.Arcade.Sprite {
  state: PlayerMovementState = 'idle'
  facing: CardinalDirection = 'down'
  readonly actualVelocity: Point = { x: 0, y: 0 }
  private readonly usesSpriteSheet: boolean
  private inputX = 0
  private inputY = 0
  private runningRequested = false
  private lastMovementEnabled = false
  private previewAnimationKey: string | null = null
  private lastMeasuredX = 0
  private lastMeasuredY = 0

  constructor(scene: Phaser.Scene, spawn: Point, facing: CardinalDirection = 'down') {
    const hasSpriteSheet = scene.textures.exists('player_idle')
    super(scene, spawn.x, spawn.y, hasSpriteSheet ? 'player_idle' : 'player', hasSpriteSheet ? 0 : undefined)
    this.usesSpriteSheet = hasSpriteSheet
    this.facing = facing
    scene.add.existing(this)
    scene.physics.add.existing(this)

    const body = this.body as Phaser.Physics.Arcade.Body
    const bounds = scene.physics.world.bounds

    if (hasSpriteSheet) {
      const meta = config.sprite.active
      this.setOrigin(meta.originX, meta.originY)
      body
        .setSize(meta.bodyWidth, meta.bodyHeight)
        .setOffset(meta.footAnchorX - meta.bodyWidth / 2, meta.footAnchorY - meta.bodyHeight)
      const leftMargin = meta.footAnchorX - meta.bodyWidth / 2
      const rightMargin = meta.spriteWidth - meta.footAnchorX - meta.bodyWidth / 2
      const topMargin = meta.footAnchorY - meta.bodyHeight
      const bottomMargin = meta.spriteHeight - meta.footAnchorY
      body.setBoundsRectangle(new Phaser.Geom.Rectangle(
        bounds.x + leftMargin,
        bounds.y + topMargin,
        bounds.width - leftMargin - rightMargin,
        bounds.height - topMargin - bottomMargin,
      ))
    } else {
      const meta = config.sprite.placeholder
      this.setOrigin(meta.originX, meta.originY).setDisplaySize(meta.spriteWidth, meta.spriteHeight)
      const width = meta.bodyWidth / this.scaleX
      const height = meta.bodyHeight / this.scaleY
      body.setSize(width, height).setOffset((this.width - width) / 2, this.height - height)
      const sideMargin = (meta.spriteWidth - meta.bodyWidth) / 2
      const topMargin = meta.spriteHeight - meta.bodyHeight
      body.setBoundsRectangle(new Phaser.Geom.Rectangle(
        bounds.x + sideMargin, bounds.y + topMargin, bounds.width - 2 * sideMargin, bounds.height - topMargin,
      ))
    }

    this.setCollideWorldBounds(true).setDepth(Math.round(spawn.y))
    this.lastMeasuredX = body.position.x
    this.lastMeasuredY = body.position.y
    this.syncAnimation()
  }

  setFacing(facing: CardinalDirection) {
    if (this.facing === facing) return
    this.facing = facing
    this.syncAnimation()
  }

  getPreviewAnimationKey(): string | null {
    return this.previewAnimationKey
  }

  setAnimationPreview(key: string | null) {
    this.previewAnimationKey = key
    if (key) {
      this.inputX = 0
      this.inputY = 0
      this.runningRequested = false
      this.state = 'idle'
      this.actualVelocity.x = 0
      this.actualVelocity.y = 0
      this.setVelocity(0, 0)
      this.anims.timeScale = 1
      if (this.usesSpriteSheet && this.scene.anims.exists(key)) {
        if (this.anims.currentAnim?.key !== key || !this.anims.isPlaying) {
          this.anims.play(key, true)
        }
      }
      return
    }
    this.anims.timeScale = 1
    this.syncAnimation()
  }

  pauseAnimation() {
    this.inputX = 0
    this.inputY = 0
    this.runningRequested = false
    this.state = 'idle'
    this.actualVelocity.x = 0
    this.actualVelocity.y = 0
    this.setVelocity(0, 0)
    this.anims.timeScale = 1
    this.syncAnimation()
    if (this.usesSpriteSheet && this.anims.isPlaying) {
      this.anims.pause()
    }
  }

  resumeAnimation() {
    if (this.usesSpriteSheet && this.anims.isPaused) {
      this.anims.resume()
    }
    this.syncAnimation()
  }

  stopAnimation() {
    if (this.usesSpriteSheet && this.anims) {
      this.anims.stop()
    }
  }

  syncAnimation() {
    if (!this.usesSpriteSheet) return
    if (this.previewAnimationKey) {
      if (this.scene.anims.exists(this.previewAnimationKey)) {
        if (this.anims.currentAnim?.key !== this.previewAnimationKey || !this.anims.isPlaying) {
          this.anims.timeScale = 1
          this.anims.play(this.previewAnimationKey, true)
        }
      }
      return
    }

    const action = MOVEMENT_STATE_TO_ACTION[this.state]
    const targetKey = getAnimationKey('player', action, this.facing)
    const fallbackKey = getAnimationKey('player', 'idle', this.facing)
    const animKey = this.scene.anims.exists(targetKey) ? targetKey : fallbackKey
    if (!this.scene.anims.exists(animKey)) return

    const currentKey = this.anims.currentAnim?.key
    if (currentKey === animKey && this.anims.isPlaying) return

    const currentIndex = this.anims.currentFrame ? Math.max(0, this.anims.currentFrame.index - 1) : 0
    if (shouldPreserveStridePhase(currentKey, action, this.facing) && currentIndex > 0) {
      this.anims.play({ key: animKey, startFrame: currentIndex }, true)
    } else {
      this.anims.play(animKey, true)
    }
  }

  move(input: InputManager) {
    if (this.previewAnimationKey) {
      this.setVelocity(0, 0)
      this.actualVelocity.x = 0
      this.actualVelocity.y = 0
      this.syncAnimation()
      return
    }

    let x = 0, y = 0
    if (input.movementEnabled) {
      x = Number(input.held('right') || input.held('d')) - Number(input.held('left') || input.held('a'))
      y = Number(input.held('down') || input.held('s')) - Number(input.held('up') || input.held('w'))
    }
    this.inputX = x
    this.inputY = y
    this.runningRequested = input.held('run')
    this.lastMovementEnabled = input.movementEnabled

    const length = Math.hypot(x, y)
    if (length > 0) {
      this.facing = resolveFacingDirection(x, y, this.facing)
    }

    const speed = (this.runningRequested ? config.run : config.walk) / (length || 1)
    this.setVelocity(x * speed, y * speed)

    if (!input.movementEnabled || length === 0) {
      const body = this.body as Phaser.Physics.Arcade.Body | null
      this.state = 'idle'
      this.actualVelocity.x = 0
      this.actualVelocity.y = 0
      if (body) {
        this.lastMeasuredX = body.position.x
        this.lastMeasuredY = body.position.y
      }
      this.anims.timeScale = 1
      this.syncAnimation()
    }
  }

  onPhysicsStep(fixedDeltaSeconds: number) {
    if (this.previewAnimationKey || !this.active) return
    const body = this.body as Phaser.Physics.Arcade.Body | null
    if (!body) return

    const hasInput = this.lastMovementEnabled && (this.inputX !== 0 || this.inputY !== 0)
    const dt = fixedDeltaSeconds > 0 ? fixedDeltaSeconds : 1 / (this.scene.physics.world.fps || 60)

    let actualVx = 0
    let actualVy = 0
    if (hasInput) {
      actualVx = (body.position.x - this.lastMeasuredX) / dt
      actualVy = (body.position.y - this.lastMeasuredY) / dt
    }
    this.lastMeasuredX = body.position.x
    this.lastMeasuredY = body.position.y

    const resolved = resolvePostPhysicsAnimation({
      inputX: this.inputX,
      inputY: this.inputY,
      runningRequested: this.runningRequested,
      movementEnabled: this.lastMovementEnabled,
      actualVx,
      actualVy,
      currentFacing: this.facing,
      walkSpeed: config.walk,
      runSpeed: config.run,
    })

    this.state = resolved.state
    this.facing = resolved.facing
    this.actualVelocity.x = resolved.actualSpeed === 0 ? 0 : actualVx
    this.actualVelocity.y = resolved.actualSpeed === 0 ? 0 : actualVy
    if (this.anims.timeScale !== resolved.timeScale) {
      this.anims.timeScale = resolved.timeScale
    }
    this.syncAnimation()
  }

  syncDepth() {
    const depth = Math.round(this.y)
    if (this.depth !== depth) this.setDepth(depth)
  }
}
