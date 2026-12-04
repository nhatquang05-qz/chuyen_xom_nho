import Phaser from 'phaser'
import { drawVillage } from '../utils/drawVillage'
import { onEvent, signal } from '../events/EventBus'
import { onSceneExit } from '../core/sceneLifetime'
import { sessions } from '../state/GameSessionManager'

export class MainMenuScene extends Phaser.Scene {
  constructor() { super('MainMenu') }
  create() {
    drawVillage(this)
    onSceneExit(this, onEvent('OPEN_WORLD', mode => {
      const saved = sessions.continueGame()
      if (saved) this.scene.start('World', { mapId: saved.mapId, resume: mode === 'continue' })
    }))
    signal('SCENE_CHANGED', 'MainMenu')
  }
}
