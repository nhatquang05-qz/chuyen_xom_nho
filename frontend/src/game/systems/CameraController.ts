import Phaser from 'phaser'
import { engine } from '../config/engine'
import type { Player } from '../entities/Player'
import type { WorldMap } from '../types/world'

export class CameraController {
  constructor(private camera: Phaser.Cameras.Scene2D.Camera, map: WorldMap, player: Player) {
    camera.resetFX().setZoom(Math.max(engine.zoom, camera.width / map.width, camera.height / map.height))
    camera.setBounds(0, 0, map.width, map.height).centerOn(player.x, player.y)
    camera.startFollow(player, true)
  }
  fadeIn(done: () => void) {
    this.camera.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, done)
    this.camera.fadeIn(engine.fadeMs)
  }
  fadeOut(done: () => void) {
    this.camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, done)
    this.camera.fadeOut(engine.fadeMs)
  }
}
