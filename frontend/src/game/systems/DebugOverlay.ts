import type Phaser from 'phaser'
import type { WorldScene } from '../scenes/WorldScene'
import { sessions } from '../state/GameSessionManager'
import { autosave } from '../managers/AutoSaveManager'
import { assetManager } from '../assets/AssetManager'
import { DEPTH_LAYERS } from '../types/world'

export class DebugOverlay {
  private text: Phaser.GameObjects.Text
  private worldGraphics: Phaser.GameObjects.Graphics
  private worldLabels: Phaser.GameObjects.Text[] = []
  private nextRefresh = 0

  constructor(private scene: WorldScene) {
    this.text = scene.add.text(6, 6, '', {
      fontFamily: 'monospace', fontSize: '11px', color: '#fffbe6', backgroundColor: '#233a32', padding: { x: 4, y: 3 },
    }).setScrollFactor(0).setDepth(DEPTH_LAYERS.DEBUG_OVERLAY)
    this.worldGraphics = scene.add.graphics().setDepth(DEPTH_LAYERS.DEBUG_WORLD)
    this.drawWorldDebug()
    this.show(Boolean(scene.registry.get('debugVisible')))
  }

  toggle() { this.show(!this.text.visible) }

  private show(visible: boolean) {
    this.scene.registry.set('debugVisible', visible)
    this.text.setVisible(visible)
    this.worldGraphics.setVisible(visible)
    for (const label of this.worldLabels) label.setVisible(visible)
    const world = this.scene.physics.world
    if (visible && !world.debugGraphic) world.createDebugGraphic()
    world.drawDebug = visible
    world.debugGraphic?.setVisible(visible)
    this.nextRefresh = 0
  }

  private drawWorldDebug() {
    const runtime = this.scene.runtime
    if (!runtime) return
    const { manager } = runtime
    const g = this.worldGraphics
    g.clear()
    for (const label of this.worldLabels) label.destroy()
    this.worldLabels.length = 0

    const addTag = (x: number, y: number, text: string, bg: string) => {
      const t = this.scene.add.text(x, y, text, {
        fontFamily: 'monospace', fontSize: '9px', color: '#ffffff', backgroundColor: bg, padding: { x: 2, y: 1 },
      }).setDepth(DEPTH_LAYERS.DEBUG_WORLD + 1)
      this.worldLabels.push(t)
    }

    // Collision bounds (red/orange)
    g.lineStyle(1, 0xff5a36, 0.9)
    g.fillStyle(0xff5a36, 0.16)
    for (const area of manager.collisions) {
      g.fillRect(area.x, area.y, area.width, area.height)
      g.strokeRect(area.x, area.y, area.width, area.height)
    }

    // Portal zones (cyan)
    g.lineStyle(1, 0x2de2e6, 0.95)
    g.fillStyle(0x2de2e6, 0.18)
    for (const portal of manager.portals) {
      g.fillRect(portal.x, portal.y, portal.width, portal.height)
      g.strokeRect(portal.x, portal.y, portal.width, portal.height)
      addTag(portal.x, Math.max(0, portal.y - 12), `P->${portal.mapId}:${portal.spawn}`, '#0e5a5c')
    }

    // Interaction zones (yellow)
    g.lineStyle(1, 0xffd166, 0.95)
    g.fillStyle(0xffd166, 0.16)
    for (const zone of manager.interactions) {
      g.fillRect(zone.x, zone.y, zone.width, zone.height)
      g.strokeRect(zone.x, zone.y, zone.width, zone.height)
      addTag(zone.x, Math.max(0, zone.y - 12), `I:${zone.id}`, '#705600')
    }

    // Spawn positions (green crosshair)
    g.lineStyle(1, 0x4dff88, 1)
    for (const [id, pt] of Object.entries(manager.spawns)) {
      g.lineBetween(pt.x - 5, pt.y, pt.x + 5, pt.y)
      g.lineBetween(pt.x, pt.y - 5, pt.x, pt.y + 5)
      addTag(pt.x + 4, pt.y - 10, `S:${id}`, '#125c2c')
    }

    // Depth anchors (magenta dot + horizontal guide)
    g.fillStyle(0xff4fd8, 1)
    g.lineStyle(1, 0xff4fd8, 0.85)
    for (const anchor of manager.depthAnchors) {
      g.fillCircle(anchor.x, anchor.y, 2.5)
      g.lineBetween(anchor.x - 8, anchor.y, anchor.x + 8, anchor.y)
    }
  }

  update(time: number) {
    const runtime = this.scene.runtime
    if (!runtime || !this.text.visible || time < this.nextRefresh) return
    this.nextRefresh = time + 125
    const { player, manager, transition } = runtime
    const camera = this.scene.cameras.main
    const metadata = sessions.getCurrentSession()?.getMetadata()
    const save = autosave.getStatus()
    const textureCount = this.scene.textures.getTextureKeys().length
    const warnings = manager.warnings.length + assetManager.getWarnings().length
    this.text.setText([
      `FPS ${Math.round(this.scene.game.loop.actualFps)} | ${this.scene.scene.key} | ${manager.map.id} [${manager.rendererKind}]`,
      `Player ${Math.round(player.x)},${Math.round(player.y)} d=${player.depth} | ${player.state} ${player.facing}`,
      `Camera ${Math.round(camera.scrollX)},${Math.round(camera.scrollY)} | Entities ${manager.entities.size} | Textures ${textureCount}`,
      `Transition: ${transition} | Warnings: ${warnings}`,
      `Session: ${metadata?.saveId} | v${metadata?.schemaVersion} r${metadata?.revision}`,
      `Save: ${save.status} | r${save.record?.revision ?? '-'} | ${save.record?.savedAt ?? '-'}`,
    ])
  }

  destroy() {
    this.text.destroy()
    this.worldGraphics.destroy()
    for (const label of this.worldLabels) label.destroy()
    this.worldLabels.length = 0
  }
}
