import Phaser from 'phaser'
import { signal } from '../events/EventBus'
import { onSceneExit } from '../core/sceneLifetime'
import { assetManager } from '../assets/AssetManager'

export class PreloadScene extends Phaser.Scene {
  constructor() { super('Preload') }

  preload() {
    signal('SCENE_CHANGED', 'Preload')
    const label = this.add.text(320, 180, 'Đang tải… 0%', { color: '#294936' }).setOrigin(0.5)
    const progress = (value: number) => label.setText(`Đang tải… ${Math.round(value * 100)}%`)
    const failed = (file: Phaser.Loader.File) => console.warn(`Asset ${file.key} unavailable, using placeholder`)
    this.load.on('progress', progress).on('loaderror', failed)
    onSceneExit(this, () => this.load.off('progress', progress).off('loaderror', failed))
    assetManager.enqueueShared(this)
  }

  create() {
    assetManager.ensureDefaultFallbackTexture(this)
    if (!this.textures.exists('player')) {
      const pattern = this.cache.json.get('player-pattern')
      const valid = Array.isArray(pattern) && pattern.length > 0 &&
        pattern.every(row => typeof row === 'string' && /^[.1-5]+$/.test(row) && row.length === pattern[0].length)
      this.textures.generate('player', {
        data: valid ? pattern : ['.11.', '.22.', '4444', '.55.'], pixelWidth: 2,
        palette: { ...Phaser.Create.Palettes.ARNE16, '1': '#493f39', '2': '#e5b182', '3': '#654e40', '4': '#b45d43', '5': '#475e55' },
      })
    }
    for (const key of ['player_idle', 'player_walk', 'player_run']) {
      if (this.textures.exists(key)) {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST)
      }
    }
    assetManager.registerSharedAnimations(this)
    signal('GAME_READY')
    this.scene.start('MainMenu')
  }
}
