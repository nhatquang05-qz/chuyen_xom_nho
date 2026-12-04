import type Phaser from 'phaser'
import { FALLBACK_TEXTURE_KEY } from '../assets/AssetManager'
import { DEPTH_LAYERS, type WorldMap } from '../types/world'
import {
  checkBackgroundTextureSize,
  createEmptyRenderResult,
  renderMapObjects,
  type MapRenderer,
  type MapRenderResult,
} from './MapRenderer'
import { renderTiledLayersInto } from './TiledMapRenderer'

export class HybridMapRenderer implements MapRenderer {
  readonly kind = 'hybrid' as const

  render(scene: Phaser.Scene, map: WorldMap): MapRenderResult {
    if (map.surface.kind !== 'hybrid') {
      throw new Error(`HybridMapRenderer cannot render surface kind "${map.surface.kind}".`)
    }

    const result = createEmptyRenderResult('hybrid')
    const { surface } = map

    if (surface.backgroundColor !== undefined) {
      scene.cameras.main.setBackgroundColor(surface.backgroundColor)
    }

    // 1. Background PNGs (single full-map PNG or multiple pieces placed at pixel coords)
    const expectFullSize = surface.backgroundImages.length === 1 &&
      (surface.backgroundImages[0].x ?? 0) === 0 &&
      (surface.backgroundImages[0].y ?? 0) === 0

    surface.backgroundImages.forEach((bgSpec, index) => {
      const hasBg = scene.textures.exists(bgSpec.key)
      const bgKey = hasBg ? bgSpec.key : FALLBACK_TEXTURE_KEY
      if (!hasBg) {
        const msg = `[HybridMapRenderer] Missing background image "${bgSpec.key}" on map "${map.id}".`
        result.warnings.push(msg)
        console.warn(msg)
      } else {
        checkBackgroundTextureSize(scene, map, bgSpec.key, result.warnings, expectFullSize)
      }
      const img = scene.add
        .image(bgSpec.x ?? 0, bgSpec.y ?? 0, bgKey)
        .setOrigin(0, 0)
        .setDepth(bgSpec.depth ?? DEPTH_LAYERS.BACKGROUND + index)
      result.displayObjects.push(img)
    })

    // 2. Optional Tiled tile layers & object layers
    if (surface.tilemapKey) {
      renderTiledLayersInto(scene, map, surface.tilemapKey, surface.tilesets ?? [], result)
    }

    // 3. Free-positioned static decorations, interactive sprites, dynamic entities, foreground sprites
    if (map.objects?.length) {
      renderMapObjects(scene, map, map.objects, result)
    }

    // 4. Dedicated foreground overlay images (e.g. porch roofs, overhead canopies)
    (surface.foregroundImages ?? []).forEach((fgSpec, index) => {
      const hasFg = scene.textures.exists(fgSpec.key)
      if (!hasFg) {
        const msg = `[HybridMapRenderer] Missing foreground image "${fgSpec.key}" on map "${map.id}".`
        result.warnings.push(msg)
        console.warn(msg)
        return
      }
      checkBackgroundTextureSize(scene, map, fgSpec.key, result.warnings, false)
      const fg = scene.add
        .image(fgSpec.x ?? 0, fgSpec.y ?? 0, fgSpec.key)
        .setOrigin(0, 0)
        .setDepth(fgSpec.depth ?? map.height + DEPTH_LAYERS.FOREGROUND_OFFSET + index)
      result.displayObjects.push(fg)
    })

    return result
  }
}
