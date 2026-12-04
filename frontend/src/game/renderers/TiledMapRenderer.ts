import type Phaser from 'phaser'
import { DEPTH_LAYERS, type Area, type InteractionZone, type Point, type Portal, type WorldMap } from '../types/world'
import { createEmptyRenderResult, renderMapObjects, type MapRenderer, type MapRenderResult } from './MapRenderer'

export interface TiledProperty {
  name: string
  type?: string
  value: unknown
}

export interface TiledObjectRaw {
  id?: number
  name?: string
  type?: string
  x: number
  y: number
  width?: number
  height?: number
  visible?: boolean
  point?: boolean
  properties?: TiledProperty[]
}

export interface TiledLayerRaw {
  name: string
  type: 'tilelayer' | 'objectgroup' | 'imagelayer' | 'group' | string
  visible?: boolean
  opacity?: number
  data?: number[] | string
  objects?: TiledObjectRaw[]
}

export interface TiledTilesetRaw {
  name?: string
  source?: string
  firstgid?: number
  tilewidth?: number
  tileheight?: number
}

export interface TiledMapRaw {
  orientation?: string
  infinite?: boolean
  width?: number
  height?: number
  tilewidth?: number
  tileheight?: number
  layers?: TiledLayerRaw[]
  tilesets?: TiledTilesetRaw[]
}

const FLIPPED_TILE_MASK = 0xe0000000

export function inspectTiledJson(raw: unknown): { errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []
  if (!raw || typeof raw !== 'object') {
    errors.push('Tiled JSON payload is missing or not an object.')
    return { errors, warnings }
  }
  const map = raw as TiledMapRaw
  if (map.orientation !== 'orthogonal') {
    errors.push(`Unsupported Tiled orientation "${String(map.orientation)}". Only "orthogonal" is supported.`)
  }
  if (map.infinite) {
    errors.push('Infinite Tiled maps are not supported in Phase 0.6. Use a finite map.')
  }
  if (map.tilewidth !== 16 || map.tileheight !== 16) {
    warnings.push(`Expected 16x16 tiles, got ${map.tilewidth}x${map.tileheight}.`)
  }
  for (const ts of map.tilesets ?? []) {
    if (ts.source) {
      errors.push(`External tileset "${ts.source}" is not supported. Embed the tileset in the Tiled JSON map.`)
    }
  }
  for (const layer of map.layers ?? []) {
    if (layer.type === 'tilelayer' && Array.isArray(layer.data)) {
      const hasFlipped = layer.data.some(gid => typeof gid === 'number' && (gid & FLIPPED_TILE_MASK) !== 0)
      if (hasFlipped) {
        warnings.push(`Layer "${layer.name}" contains flipped/rotated tiles, which are not officially supported.`)
      }
    }
  }
  return { errors, warnings }
}

function getTiledProp(obj: TiledObjectRaw, propName: string): unknown {
  const props = obj.properties
  if (!Array.isArray(props)) return undefined
  return props.find(p => p.name === propName)?.value
}

export function extractTiledObjects(raw: TiledMapRaw): {
  collisions: Area[]
  spawns: Record<string, Point>
  portals: Portal[]
  interactions: InteractionZone[]
} {
  const collisions: Area[] = []
  const spawns: Record<string, Point> = {}
  const portals: Portal[] = []
  const interactions: InteractionZone[] = []

  for (const layer of raw.layers ?? []) {
    if (layer.type !== 'objectgroup' || layer.visible === false || !Array.isArray(layer.objects)) continue

    if (layer.name === 'collision') {
      for (const obj of layer.objects) {
        if (obj.visible === false) continue
        if ((obj.width ?? 0) > 0 && (obj.height ?? 0) > 0) {
          collisions.push({ x: obj.x, y: obj.y, width: obj.width!, height: obj.height! })
        }
      }
    } else if (layer.name === 'spawns') {
      for (const obj of layer.objects) {
        if (obj.visible === false) continue
        const id = String(getTiledProp(obj, 'id') ?? obj.name ?? '').trim()
        if (id) {
          spawns[id] = { x: Math.round(obj.x), y: Math.round(obj.y) }
        }
      }
    } else if (layer.name === 'portals') {
      for (const obj of layer.objects) {
        if (obj.visible === false) continue
        const mapId = String(getTiledProp(obj, 'mapId') ?? '').trim()
        const spawn = String(getTiledProp(obj, 'spawn') ?? 'entry').trim()
        if (mapId && (obj.width ?? 0) > 0 && (obj.height ?? 0) > 0) {
          portals.push({
            id: obj.name || undefined,
            x: obj.x,
            y: obj.y,
            width: obj.width!,
            height: obj.height!,
            mapId,
            spawn,
          })
        }
      }
    } else if (layer.name === 'interactions') {
      for (const obj of layer.objects) {
        if (obj.visible === false) continue
        const id = String(getTiledProp(obj, 'id') ?? obj.name ?? '').trim()
        if (id && (obj.width ?? 0) > 0 && (obj.height ?? 0) > 0) {
          interactions.push({
            id,
            x: obj.x,
            y: obj.y,
            width: obj.width!,
            height: obj.height!,
          })
        }
      }
    }
  }

  return { collisions, spawns, portals, interactions }
}

const TILE_LAYER_DEPTHS: Record<string, (mapHeight: number) => number> = {
  ground: () => DEPTH_LAYERS.BACKGROUND,
  ground_details: () => DEPTH_LAYERS.GROUND_DETAILS,
  objects: () => DEPTH_LAYERS.WORLD_OBJECTS_BASE,
  foreground: mapHeight => mapHeight + DEPTH_LAYERS.FOREGROUND_OFFSET,
}

export function renderTiledLayersInto(
  scene: Phaser.Scene,
  map: WorldMap,
  tilemapKey: string,
  tilesetBindings: readonly { name: string; imageKey: string }[],
  result: MapRenderResult,
): void {
  const cached = scene.cache.tilemap.get(tilemapKey)
  if (!cached || !cached.data) {
    throw new Error(`Tiled map "${tilemapKey}" is not loaded in cache.`)
  }

  const inspection = inspectTiledJson(cached.data)
  result.warnings.push(...inspection.warnings)
  if (inspection.errors.length > 0) {
    throw new Error(`Invalid Tiled map "${tilemapKey}": ${inspection.errors.join(' ')}`)
  }

  const tilemap = scene.make.tilemap({ key: tilemapKey })
  const tilesets: Phaser.Tilemaps.Tileset[] = []
  for (const binding of tilesetBindings) {
    const added = tilemap.addTilesetImage(binding.name, binding.imageKey)
    if (!added) {
      const msg = `[TiledMapRenderer] Could not bind tileset "${binding.name}" to image "${binding.imageKey}".`
      result.warnings.push(msg)
      console.warn(msg)
    } else {
      tilesets.push(added)
    }
  }

  for (const layerData of tilemap.layers) {
    const layer = tilemap.createLayer(layerData.name, tilesets, 0, 0)
    if (!layer) continue
    layer.setVisible(layerData.visible)
    const depthFn = TILE_LAYER_DEPTHS[layerData.name]
    const depth = depthFn ? depthFn(map.height) : DEPTH_LAYERS.GROUND_DETAILS
    layer.setDepth(depth)
    result.displayObjects.push(layer)
  }

  const extracted = extractTiledObjects(cached.data as TiledMapRaw)
  result.extraCollisions.push(...extracted.collisions)
  result.extraInteractions.push(...extracted.interactions)
  result.extraPortals.push(...extracted.portals)
  Object.assign(result.extraSpawns, extracted.spawns)
}

export class TiledMapRenderer implements MapRenderer {
  readonly kind = 'tiled' as const

  render(scene: Phaser.Scene, map: WorldMap): MapRenderResult {
    if (map.surface.kind !== 'tiled') {
      throw new Error(`TiledMapRenderer cannot render surface kind "${map.surface.kind}".`)
    }

    const result = createEmptyRenderResult('tiled')
    if (map.surface.backgroundColor !== undefined) {
      scene.cameras.main.setBackgroundColor(map.surface.backgroundColor)
    }

    renderTiledLayersInto(scene, map, map.surface.tilemapKey, map.surface.tilesets, result)

    if (map.objects?.length) {
      renderMapObjects(scene, map, map.objects, result)
    }

    return result
  }
}
