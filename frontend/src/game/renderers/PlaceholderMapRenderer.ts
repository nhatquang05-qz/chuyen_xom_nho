import type Phaser from 'phaser'
import { DEPTH_LAYERS, type WorldMap } from '../types/world'
import { createEmptyRenderResult, type MapRenderer, type MapRenderResult } from './MapRenderer'

export class PlaceholderMapRenderer implements MapRenderer {
  readonly kind = 'placeholder' as const

  render(scene: Phaser.Scene, map: WorldMap): MapRenderResult {
    if (map.surface.kind !== 'placeholder') {
      throw new Error(`PlaceholderMapRenderer cannot render surface kind "${map.surface.kind}".`)
    }

    const result = createEmptyRenderResult('placeholder')
    result.renderedCollisionVisuals = true

    const grass = scene.add
      .tileSprite(0, 0, map.width, map.height, 'grass')
      .setOrigin(0)
      .setDepth(DEPTH_LAYERS.BACKGROUND)
      .setAlpha(0.55)
    result.displayObjects.push(grass)
    scene.cameras.main.setBackgroundColor(map.surface.grass)

    for (const area of map.surface.paths) {
      const pathRect = scene.add
        .rectangle(area.x, area.y, area.width, area.height, 0xdfc18d)
        .setOrigin(0)
        .setDepth(DEPTH_LAYERS.GROUND_DETAILS)
      result.displayObjects.push(pathRect)
    }

    for (const area of map.collisions) {
      const fence = scene.add
        .rectangle(area.x, area.y, area.width, area.height, 0x926b46)
        .setOrigin(0)
        .setDepth(Math.round(area.y + area.height))
      result.displayObjects.push(fence)
    }

    map.decorations.forEach((item, index) => {
      const g = scene.add.graphics().setPosition(item.x, item.y)
      if (item.kind === 'tree') {
        g.fillStyle(0x886747).fillRect(-5, -24, 10, 24)
        g.fillStyle(0x547f52).fillRect(-20, -48, 40, 26).fillRect(-15, -53, 30, 35)
        g.fillStyle(0x779950).fillRect(-17, -47, 22, 15).fillRect(-12, -52, 18, 10)
        result.extraCollisions.push({ x: item.x - 5, y: item.y - 6, width: 10, height: 6 })
      } else {
        g.fillStyle(0x66894c).fillRect(-3, -12, 3, 12).fillRect(2, -18, 3, 18)
      }
      const depth = item.foreground ? map.height + DEPTH_LAYERS.FOREGROUND_OFFSET : Math.round(item.y)
      g.setDepth(depth)
      result.displayObjects.push(g)
      result.entities.set(g, 'decorative')
      if (!item.foreground) {
        result.depthAnchors.push({ id: `${item.kind}_${index}`, x: item.x, y: item.y, depth })
      }
    })

    for (const zone of map.interactions) {
      const sign = scene.add.text(zone.x, zone.y, ' E ', { fontSize: '12px', backgroundColor: '#745737' })
      sign.setDepth(Math.round(zone.y))
      result.displayObjects.push(sign)
      result.entities.set(sign, 'interactive')
    }

    for (const gate of map.portals) {
      const pad = scene.add
        .rectangle(gate.x, gate.y, gate.width, gate.height, 0x739d91)
        .setOrigin(0)
        .setDepth(DEPTH_LAYERS.PORTALS)
        .setStrokeStyle(2, 0x52776c)
      const label = scene.add
        .text(gate.x + gate.width / 2, gate.y + 10, gate.label ?? 'LỐI', { fontSize: '12px', color: '#173d34' })
        .setOrigin(0.5)
        .setDepth(DEPTH_LAYERS.PORTALS + 1)
      result.displayObjects.push(pad, label)
    }

    return result
  }
}
