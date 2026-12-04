import Phaser from 'phaser'
import { maps } from '../data/maps'
import type { Area, EntityKind, Point, WorldMap } from '../types/world'
import type { Player } from '../entities/Player'
import { playerConfig } from '../config/engine'

export function resolveArrival(mapId?: string, spawnId?: string) {
  const map = mapId && Object.hasOwn(maps, mapId) ? maps[mapId] : maps.yard
  const spawn = spawnId && Object.hasOwn(map.spawns, spawnId) ? map.spawns[spawnId] : map.spawns.entry
  return { map, spawn }
}

export class MapManager {
  readonly entities = new Map<Phaser.GameObjects.GameObject, EntityKind>()
  private solids: Phaser.Physics.Arcade.StaticGroup
  constructor(private scene: Phaser.Scene, readonly map: WorldMap) {
    scene.physics.world.setBounds(0, 0, map.width, map.height)
    this.solids = scene.physics.add.staticGroup()
    if (map.surface.kind !== 'placeholder') throw new Error(`Unsupported map surface: ${map.surface.kind}`)
    scene.add.tileSprite(0, 0, map.width, map.height, 'grass').setOrigin(0).setDepth(-2).setAlpha(0.55)
    scene.cameras.main.setBackgroundColor(map.surface.grass)
    for (const area of map.surface.paths) this.rect(area, 0xdfc18d).setDepth(-1)
    for (const area of map.collisions) {
      const fence = this.rect(area, 0x926b46).setDepth(area.y + area.height)
      this.solids.add(fence)
    }
    for (const item of map.decorations) {
      const g = scene.add.graphics().setPosition(item.x, item.y)
      if (item.kind === 'tree') {
        g.fillStyle(0x886747).fillRect(-5, -24, 10, 24)
        g.fillStyle(0x547f52).fillRect(-20, -48, 40, 26).fillRect(-15, -53, 30, 35)
        g.fillStyle(0x779950).fillRect(-17, -47, 22, 15).fillRect(-12, -52, 18, 10)
        this.solids.add(scene.add.zone(item.x, item.y - 3, 10, 6))
      } else {
        g.fillStyle(0x66894c).fillRect(-3, -12, 3, 12).fillRect(2, -18, 3, 18)
      }
      g.setDepth(item.foreground ? map.height + 1 : item.y)
      this.entities.set(g, 'decorative')
    }
    for (const zone of map.interactions) {
      const sign = scene.add.text(zone.x, zone.y, ' E ', { fontSize: '12px', backgroundColor: '#745737' })
      sign.setDepth(zone.y)
      this.entities.set(sign, 'interactive')
    }
    for (const gate of map.portals) {
      this.rect(gate, 0x739d91).setDepth(-0.5).setStrokeStyle(2, 0x52776c)
      scene.add.text(gate.x + gate.width / 2, gate.y + 10, 'LỐI', { fontSize: '12px', color: '#173d34' }).setOrigin(0.5)
    }
  }
  private rect(area: Area, color: number) {
    return this.scene.add.rectangle(area.x, area.y, area.width, area.height, color).setOrigin(0)
  }
  attach(player: Player) {
    this.entities.set(player, 'player')
    this.scene.physics.add.collider(player, this.solids)
  }
  safeRestore(position: Point, fallback: Point) {
    const { x, y } = position
    const { width, height, footWidth, footHeight } = playerConfig
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < width / 2 || x > this.map.width - width / 2 ||
        y < height || y > this.map.height) return fallback
    const blocked = this.solids.getChildren().some(solid => {
      const body = solid.body as Phaser.Physics.Arcade.StaticBody
      return x + footWidth / 2 > body.left && x - footWidth / 2 < body.right &&
        y > body.top && y - footHeight < body.bottom
    })
    return blocked ? fallback : position
  }
  contains(area: Area, foot: Point) {
    return foot.x >= area.x && foot.x < area.x + area.width && foot.y >= area.y && foot.y < area.y + area.height
  }
}
