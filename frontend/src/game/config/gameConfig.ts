import Phaser from 'phaser'
import { engine } from './engine'
import { BootScene } from '../scenes/BootScene'
import { PreloadScene } from '../scenes/PreloadScene'
import { MainMenuScene } from '../scenes/MainMenuScene'
import { WorldScene } from '../scenes/WorldScene'

export function gameConfig(parent: HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO, parent, width: engine.width, height: engine.height,
    backgroundColor: '#acd6cd', pixelArt: true, antialias: false, roundPixels: true,
    fps: { target: engine.fps }, audio: { noAudio: true },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, fps: engine.fps, fixedStep: true } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [BootScene, PreloadScene, MainMenuScene, WorldScene],
  }
}
