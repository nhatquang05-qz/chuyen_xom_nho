import type Phaser from 'phaser'
import { assetRegistry } from '../assets/AssetRegistry'
import { FALLBACK_TEXTURE_KEY } from '../assets/AssetManager'
import {
  DEPTH_LAYERS,
  type Area,
  type EntityKind,
  type InteractionZone,
  type MapObjectSpec,
  type Point,
  type Portal,
  type Surface,
  type WorldMap,
} from '../types/world'

export interface DepthAnchorPoint {
  id: string
  x: number
  y: number
  depth: number
}

export interface MapRenderResult {
  rendererKind: Surface['kind']
  displayObjects: Phaser.GameObjects.GameObject[]
  entities: Map<Phaser.GameObjects.GameObject, EntityKind>
  depthAnchors: DepthAnchorPoint[]
  extraCollisions: Area[]
  extraInteractions: InteractionZone[]
  extraPortals: Portal[]
  extraSpawns: Record<string, Point>
  /** True when the renderer already rendered visual geometry for map.collisions (Placeholder). */
  renderedCollisionVisuals: boolean
  warnings: string[]
}

export interface MapRenderer {
  readonly kind: Surface['kind']
  render(scene: Phaser.Scene, map: WorldMap): MapRenderResult
}

export function createEmptyRenderResult(kind: Surface['kind']): MapRenderResult {
  return {
    rendererKind: kind,
    displayObjects: [],
    entities: new Map(),
    depthAnchors: [],
    extraCollisions: [],
    extraInteractions: [],
    extraPortals: [],
    extraSpawns: {},
    renderedCollisionVisuals: false,
    warnings: [],
  }
}

export function getMaxTextureSize(scene: Phaser.Scene): number {
  const renderer = scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer | undefined
  if (renderer && 'gl' in renderer && renderer.gl) {
    try {
      const maxSize = renderer.gl.getParameter(renderer.gl.MAX_TEXTURE_SIZE)
      if (typeof maxSize === 'number' && maxSize > 0) return maxSize
    } catch {
      // Fallback for canvas or mocked contexts
    }
  }
  return 4096
}

export function checkBackgroundTextureSize(
  scene: Phaser.Scene,
  map: WorldMap,
  textureKey: string,
  warnings: string[],
  expectFullMapSize = true,
): void {
  if (!scene.textures.exists(textureKey)) return
  const source = scene.textures.get(textureKey).getSourceImage() as { width?: number; height?: number } | undefined
  const width = source?.width ?? 0
  const height = source?.height ?? 0
  const maxTex = getMaxTextureSize(scene)

  if (width > maxTex || height > maxTex) {
    const msg = `[MapRenderer] Texture "${textureKey}" (${width}x${height}) exceeds GPU MAX_TEXTURE_SIZE (${maxTex}). Split it into tiles.`
    warnings.push(msg)
    console.warn(msg)
  }

  if (expectFullMapSize && width > 0 && height > 0 && (width !== map.width || height !== map.height)) {
    const msg = `[MapRenderer] Background texture "${textureKey}" is ${width}x${height}, expected map dimensions ${map.width}x${map.height}. Rendering at 1:1 without stretching.`
    warnings.push(msg)
    console.warn(msg)
  }
}

export function renderMapObjects(
  scene: Phaser.Scene,
  map: WorldMap,
  objects: readonly MapObjectSpec[],
  result: MapRenderResult,
): void {
  for (const obj of objects) {
    const assetDef = assetRegistry.get(obj.assetKey)
    const hasTexture = scene.textures.exists(obj.assetKey)
    const textureKey = hasTexture ? obj.assetKey : FALLBACK_TEXTURE_KEY
    if (!hasTexture) {
      const msg = `[MapRenderer] Missing texture "${obj.assetKey}" for object "${obj.id}" on map "${map.id}", using fallback.`
      result.warnings.push(msg)
      console.warn(msg)
    }

    const origin = obj.origin ?? assetDef?.origin ?? { x: 0.5, y: 1 }
    const depthAnchorOffset = obj.depthAnchor ?? assetDef?.depthAnchor ?? 0
    const layer = obj.layer ?? (obj.kind === 'foreground' ? 'foreground' : 'world')

    const sprite = scene.add.image(obj.x, obj.y, textureKey, obj.frame)
    sprite.setOrigin(origin.x, origin.y)

    let depth: number
    if (layer === 'ground_details') {
      depth = DEPTH_LAYERS.GROUND_DETAILS
    } else if (layer === 'foreground') {
      depth = map.height + DEPTH_LAYERS.FOREGROUND_OFFSET
    } else {
      depth = Math.round(obj.y + depthAnchorOffset)
    }
    sprite.setDepth(depth)

    result.displayObjects.push(sprite)
    const entityKind: EntityKind =
      obj.kind === 'interactive' ? 'interactive' : 'decorative'
    result.entities.set(sprite, entityKind)

    if (layer === 'world') {
      result.depthAnchors.push({
        id: obj.id,
        x: obj.x,
        y: Math.round(obj.y + depthAnchorOffset),
        depth,
      })
    }

    if (obj.collision) {
      result.extraCollisions.push({
        x: obj.x + obj.collision.offsetX,
        y: obj.y + obj.collision.offsetY,
        width: obj.collision.width,
        height: obj.collision.height,
      })
    }

    if (obj.interaction) {
      result.extraInteractions.push({
        id: obj.interaction.id,
        label: obj.interaction.label,
        x: obj.x + obj.interaction.offsetX,
        y: obj.y + obj.interaction.offsetY,
        width: obj.interaction.width,
        height: obj.interaction.height,
      })
    }
  }
}
