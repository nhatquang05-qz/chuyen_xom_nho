import type Phaser from 'phaser'
import type { WorldScene } from '../scenes/WorldScene'
import { sessions } from '../state/GameSessionManager'
import { autosave } from '../managers/AutoSaveManager'

export class DebugOverlay {
  private text: Phaser.GameObjects.Text
  private nextRefresh = 0
  constructor(private scene: WorldScene) {
    this.text = scene.add.text(6, 6, '', {
      fontFamily: 'monospace', fontSize: '12px', color: '#fffbe6', backgroundColor: '#233a32', padding: { x: 4, y: 3 },
    }).setScrollFactor(0).setDepth(100000)
    this.show(Boolean(scene.registry.get('debugVisible')))
  }
  toggle() { this.show(!this.text.visible) }
  private show(visible: boolean) {
    this.scene.registry.set('debugVisible', visible)
    this.text.setVisible(visible)
    const world = this.scene.physics.world
    if (visible && !world.debugGraphic) world.createDebugGraphic()
    world.drawDebug = visible
    world.debugGraphic?.setVisible(visible)
    this.nextRefresh = 0
  }
  update(time: number) {
    const runtime = this.scene.runtime
    if (!runtime || !this.text.visible || time < this.nextRefresh) return
    this.nextRefresh = time + 125
    const { player, manager, transition } = runtime
    const camera = this.scene.cameras.main
    const metadata = sessions.getCurrentSession()?.getMetadata()
    const save = autosave.getStatus()
    this.text.setText([
      `FPS ${Math.round(this.scene.game.loop.actualFps)} | ${this.scene.scene.key} | ${manager.map.id}`,
      `Player ${Math.round(player.x)},${Math.round(player.y)} | ${player.state} ${player.facing}`,
      `Camera ${Math.round(camera.scrollX)},${Math.round(camera.scrollY)} | Entities ${manager.entities.size}`,
      `Transition: ${transition}`,
      `Session: ${metadata?.saveId} | v${metadata?.schemaVersion} r${metadata?.revision}`,
      `Save: ${save.status} | r${save.record?.revision ?? '-'} | ${save.record?.savedAt ?? '-'}`,
    ])
  }
}
