import Phaser from 'phaser'
import { signal } from '../events/EventBus'

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot') }
  create() {
    signal('SCENE_CHANGED', 'Boot')
    // A transparent stamp lets each map supply its own ground color.
    const g = this.make.graphics()
    g.fillStyle(0x839758).fillRect(6, 14, 2, 3).fillRect(8, 12, 1, 3).fillRect(25, 28, 2, 1)
    g.generateTexture('grass', 32, 32)
    g.destroy()
    this.scene.start('Preload')
  }
}
