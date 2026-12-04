import Phaser from 'phaser'
import { drawVillage } from '../utils/drawVillage'
import { onEvent, signal } from '../events/EventBus'

export class MainMenuScene extends Phaser.Scene {
  constructor() { super('MainMenu') }
  create() {
    drawVillage(this)
    const unsubscribe = onEvent('open-world', () => this.scene.start('World', { mapId: 'san-nha' }))
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe)
    signal('menu')
  }
}
