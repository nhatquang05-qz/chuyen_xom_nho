import Phaser from 'phaser'
import { BootScene } from '../scenes/BootScene'
import { PreloadScene } from '../scenes/PreloadScene'
import { MainMenuScene } from '../scenes/MainMenuScene'
import { WorldScene } from '../scenes/WorldScene'

export function gameConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO, parent, width: 640, height: 360,
    backgroundColor: '#acd6cd', pixelArt: true, antialias: false, roundPixels: true,
    fps: { target: 60 }, audio: { noAudio: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [BootScene, PreloadScene, MainMenuScene, WorldScene],
  }
}
