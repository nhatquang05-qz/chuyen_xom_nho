import Phaser from 'phaser'
import { drawVillage } from '../utils/drawVillage'
import { onEvent, signal } from '../events/EventBus'
import { onSceneExit } from '../core/sceneLifetime'

export class MainMenuScene extends Phaser.Scene {
  constructor() { super('MainMenu') }
  create() {
    drawVillage(this)
    onSceneExit(this, onEvent('OPEN_WORLD', () => this.scene.start('World', { mapId: 'yard' })))
    signal('SCENE_CHANGED', 'MainMenu')
  }
}
