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

export class BackgroundMapRenderer implements MapRenderer {
  readonly kind = 'background' as const

  render(scene: Phaser.Scene, map: WorldMap): MapRenderResult {
    if (map.surface.kind !== 'background') {
      throw new Error(`BackgroundMapRenderer cannot render surface kind "${map.surface.kind}".`)
    }

    const result = createEmptyRenderResult('background')
    const { surface } = map

    if (surface.backgroundColor !== undefined) {
      scene.cameras.main.setBackgroundColor(surface.backgroundColor)
    }

    if (surface.tiles && surface.tiles.length > 0) {
      for (const tile of surface.tiles) {
        const key = scene.textures.exists(tile.key) ? tile.key : FALLBACK_TEXTURE_KEY
        if (key === FALLBACK_TEXTURE_KEY) {
          result.warnings.push(`[BackgroundMapRenderer] Missing background tile "${tile.key}" on map "${map.id}".`)
        } else {
          checkBackgroundTextureSize(scene, map, tile.key, result.warnings, false)
        }
        const img = scene.add
          .image(tile.x ?? 0, tile.y ?? 0, key)
          .setOrigin(0, 0)
          .setDepth(tile.depth ?? DEPTH_LAYERS.BACKGROUND)
        result.displayObjects.push(img)
      }
    } else {
      const hasBg = scene.textures.exists(surface.image)
      const bgKey = hasBg ? surface.image : FALLBACK_TEXTURE_KEY
      if (!hasBg) {
        const msg = `[BackgroundMapRenderer] Missing background image "${surface.image}" on map "${map.id}".`
        result.warnings.push(msg)
        console.warn(msg)
      } else {
        checkBackgroundTextureSize(scene, map, surface.image, result.warnings, true)
      }
      // Never stretch background image to distort pixel art aspect ratio.
      const bg = scene.add.image(0, 0, bgKey).setOrigin(0, 0).setDepth(DEPTH_LAYERS.BACKGROUND)
      result.displayObjects.push(bg)
    }

    if (surface.foregroundImage) {
      const hasFg = scene.textures.exists(surface.foregroundImage)
      if (!hasFg) {
        const msg = `[BackgroundMapRenderer] Missing foreground image "${surface.foregroundImage}" on map "${map.id}".`
        result.warnings.push(msg)
        console.warn(msg)
      } else {
        checkBackgroundTextureSize(scene, map, surface.foregroundImage, result.warnings, true)
        const fg = scene.add
          .image(0, 0, surface.foregroundImage)
          .setOrigin(0, 0)
          .setDepth(map.height + DEPTH_LAYERS.FOREGROUND_OFFSET)
        result.displayObjects.push(fg)
      }
    }

    if (map.objects?.length) {
      renderMapObjects(scene, map, map.objects, result)
    }

    return result
  }
}
