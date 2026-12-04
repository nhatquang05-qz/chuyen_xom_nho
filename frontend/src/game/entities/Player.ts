import Phaser from 'phaser'
import { playerConfig as config } from '../config/engine'
import type { InputManager } from '../managers/InputManager'
import type { Point } from '../types/world'

export class Player extends Phaser.Physics.Arcade.Sprite {
  state: 'idle' | 'walking' | 'running' = 'idle'
  facing: 'up' | 'down' | 'left' | 'right' = 'down'
  constructor(scene: Phaser.Scene, spawn: Point) {
    super(scene, spawn.x, spawn.y, 'player')
    scene.add.existing(this)
    scene.physics.add.existing(this)
    this.setOrigin(0.5, 1).setDisplaySize(config.width, config.height)
    const body = this.body as Phaser.Physics.Arcade.Body
    const width = config.footWidth / this.scaleX
    const height = config.footHeight / this.scaleY
    body.setSize(width, height).setOffset((this.width - width) / 2, this.height - height)
    const sideMargin = (config.width - config.footWidth) / 2
    const topMargin = config.height - config.footHeight
    const bounds = scene.physics.world.bounds
    body.setBoundsRectangle(new Phaser.Geom.Rectangle(
      bounds.x + sideMargin, bounds.y + topMargin, bounds.width - 2 * sideMargin, bounds.height - topMargin,
    ))
    this.setCollideWorldBounds(true).setDepth(spawn.y)
  }
  move(input: InputManager) {
    let x = 0, y = 0
    if (input.movementEnabled) {
      x = Number(input.held('right') || input.held('d')) - Number(input.held('left') || input.held('a'))
      y = Number(input.held('down') || input.held('s')) - Number(input.held('up') || input.held('w'))
    }
    const length = Math.hypot(x, y)
    const running = input.held('run')
    this.state = length ? (running ? 'running' : 'walking') : 'idle'
    if (length) this.facing = x ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up')
    const speed = (running ? config.run : config.walk) / (length || 1)
    this.setVelocity(x * speed, y * speed)
    const depth = Math.round(this.y)
    if (this.depth !== depth) this.setDepth(depth)
  }
}
