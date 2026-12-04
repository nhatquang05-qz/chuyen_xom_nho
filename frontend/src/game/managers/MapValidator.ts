import type Phaser from 'phaser'
import { AssetRegistry, assetRegistry } from '../assets/AssetRegistry'
import { collectMapAssetKeys } from '../assets/AssetManager'
import type { Area, Point, WorldMap } from '../types/world'

export interface MapValidationIssue {
  level: 'error' | 'warning'
  mapId: string
  code: string
  message: string
}

export interface MapValidationReport {
  valid: boolean
  errors: MapValidationIssue[]
  warnings: MapValidationIssue[]
}

function isPositiveFinite(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0
}

function isFiniteNumber(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n)
}

function isValidArea(area: Area): boolean {
  return (
    isFiniteNumber(area.x) &&
    isFiniteNumber(area.y) &&
    isPositiveFinite(area.width) &&
    isPositiveFinite(area.height)
  )
}

function pointInArea(p: Point, a: Area): boolean {
  return p.x >= a.x && p.x < a.x + a.width && p.y >= a.y && p.y < a.y + a.height
}

export function validateMap(
  map: WorldMap,
  allMaps: Record<string, WorldMap>,
  registry: AssetRegistry = assetRegistry,
): MapValidationReport {
  const errors: MapValidationIssue[] = []
  const warnings: MapValidationIssue[] = []
  const mapId = map.id || '<missing-id>'

  if (!map.id || typeof map.id !== 'string' || !/^[a-z0-9][a-z0-9_-]*$/.test(map.id)) {
    errors.push({
      level: 'error',
      mapId,
      code: 'INVALID_MAP_ID',
      message: `Map ID "${map.id}" must be a non-empty lowercase ASCII identifier.`,
    })
  }

  if (!isPositiveFinite(map.width) || !isPositiveFinite(map.height)) {
    errors.push({
      level: 'error',
      mapId,
      code: 'INVALID_MAP_DIMENSIONS',
      message: `Map "${mapId}" has invalid dimensions (${map.width}x${map.height}).`,
    })
  }

  // Asset keys referenced by surface & objects must exist in AssetRegistry
  for (const key of collectMapAssetKeys(map, registry)) {
    if (!registry.has(key)) {
      errors.push({
        level: 'error',
        mapId,
        code: 'MISSING_ASSET_KEY',
        message: `Map "${mapId}" references unregistered asset key "${key}".`,
      })
    }
  }

  // Surface-specific checks
  if (map.surface.kind === 'tiled') {
    if (!map.surface.tilemapKey) {
      errors.push({ level: 'error', mapId, code: 'MISSING_TILEMAP_KEY', message: `Tiled map "${mapId}" requires tilemapKey.` })
    }
    if (!map.surface.tilesets.length) {
      errors.push({ level: 'error', mapId, code: 'MISSING_TILESETS', message: `Tiled map "${mapId}" requires at least one tileset binding.` })
    }
  } else if (map.surface.kind === 'background') {
    if (!map.surface.image && !(map.surface.tiles && map.surface.tiles.length > 0)) {
      errors.push({ level: 'error', mapId, code: 'MISSING_BACKGROUND_IMAGE', message: `Background map "${mapId}" requires image or tiles.` })
    }
  } else if (map.surface.kind === 'hybrid') {
    if (!map.surface.backgroundImages.length && !map.surface.tilemapKey) {
      errors.push({ level: 'error', mapId, code: 'EMPTY_HYBRID_SURFACE', message: `Hybrid map "${mapId}" requires backgroundImages or tilemapKey.` })
    }
  }

  // Collect all collisions (including object-relative collisions)
  const allCollisions: Area[] = []
  for (const rect of map.collisions) {
    if (!isValidArea(rect)) {
      errors.push({
        level: 'error',
        mapId,
        code: 'INVALID_COLLISION_RECT',
        message: `Map "${mapId}" contains an invalid collision rectangle (${JSON.stringify(rect)}).`,
      })
    } else {
      allCollisions.push(rect)
    }
  }

  // Object IDs & relative rectangles
  const objectIds = new Set<string>()
  const interactionIds = new Set<string>()
  for (const zone of map.interactions) {
    if (!zone.id) {
      errors.push({ level: 'error', mapId, code: 'MISSING_INTERACTION_ID', message: `Interaction zone on "${mapId}" is missing id.` })
    } else if (interactionIds.has(zone.id)) {
      errors.push({ level: 'error', mapId, code: 'DUPLICATE_INTERACTION_ID', message: `Duplicate interaction ID "${zone.id}" on map "${mapId}".` })
    } else {
      interactionIds.add(zone.id)
    }
    if (!isValidArea(zone)) {
      errors.push({ level: 'error', mapId, code: 'INVALID_INTERACTION_RECT', message: `Interaction "${zone.id}" on "${mapId}" has invalid area.` })
    }
  }

  for (const obj of map.objects ?? []) {
    if (!obj.id) {
      errors.push({ level: 'error', mapId, code: 'MISSING_OBJECT_ID', message: `Object on "${mapId}" is missing id.` })
    } else if (objectIds.has(obj.id)) {
      errors.push({ level: 'error', mapId, code: 'DUPLICATE_OBJECT_ID', message: `Duplicate object ID "${obj.id}" on map "${mapId}".` })
    } else {
      objectIds.add(obj.id)
    }
    if (!isFiniteNumber(obj.x) || !isFiniteNumber(obj.y)) {
      errors.push({ level: 'error', mapId, code: 'INVALID_OBJECT_POSITION', message: `Object "${obj.id}" on "${mapId}" has non-finite position.` })
    }
    if (obj.collision) {
      const colArea: Area = {
        x: obj.x + obj.collision.offsetX,
        y: obj.y + obj.collision.offsetY,
        width: obj.collision.width,
        height: obj.collision.height,
      }
      if (!isValidArea(colArea)) {
        errors.push({ level: 'error', mapId, code: 'INVALID_OBJECT_COLLISION', message: `Object "${obj.id}" on "${mapId}" has invalid collision rectangle.` })
      } else {
        allCollisions.push(colArea)
      }
    }
    if (obj.interaction) {
      if (interactionIds.has(obj.interaction.id)) {
        errors.push({ level: 'error', mapId, code: 'DUPLICATE_INTERACTION_ID', message: `Duplicate interaction ID "${obj.interaction.id}" on map "${mapId}".` })
      } else {
        interactionIds.add(obj.interaction.id)
      }
      const intArea: Area = {
        x: obj.x + obj.interaction.offsetX,
        y: obj.y + obj.interaction.offsetY,
        width: obj.interaction.width,
        height: obj.interaction.height,
      }
      if (!isValidArea(intArea)) {
        errors.push({ level: 'error', mapId, code: 'INVALID_OBJECT_INTERACTION', message: `Object "${obj.id}" interaction on "${mapId}" has invalid area.` })
      }
    }
  }

  // Spawns validation
  if (!map.spawns || !map.spawns.entry) {
    errors.push({ level: 'error', mapId, code: 'MISSING_ENTRY_SPAWN', message: `Map "${mapId}" must define a default "entry" spawn.` })
  }
  for (const [spawnId, point] of Object.entries(map.spawns ?? {})) {
    if (!isFiniteNumber(point.x) || !isFiniteNumber(point.y)) {
      errors.push({ level: 'error', mapId, code: 'INVALID_SPAWN_COORDS', message: `Spawn "${spawnId}" on "${mapId}" has invalid coordinates.` })
      continue
    }
    if (point.x < 0 || point.x > map.width || point.y < 0 || point.y > map.height) {
      errors.push({
        level: 'error',
        mapId,
        code: 'SPAWN_OUT_OF_BOUNDS',
        message: `Spawn "${spawnId}" (${point.x},${point.y}) is outside map "${mapId}" bounds (${map.width}x${map.height}).`,
      })
    }
    if (allCollisions.some(rect => pointInArea(point, rect))) {
      errors.push({
        level: 'error',
        mapId,
        code: 'SPAWN_INSIDE_COLLISION',
        message: `Spawn "${spawnId}" (${point.x},${point.y}) on "${mapId}" overlaps a collision obstacle.`,
      })
    }
  }

  // Portals validation
  for (const portal of map.portals) {
    if (!isValidArea(portal)) {
      errors.push({ level: 'error', mapId, code: 'INVALID_PORTAL_RECT', message: `Portal on "${mapId}" has invalid area.` })
    }
    const targetMap = allMaps[portal.mapId]
    if (!targetMap) {
      errors.push({
        level: 'error',
        mapId,
        code: 'BROKEN_PORTAL_TARGET',
        message: `Portal on "${mapId}" points to unknown map "${portal.mapId}".`,
      })
    } else if (!Object.hasOwn(targetMap.spawns, portal.spawn)) {
      errors.push({
        level: 'error',
        mapId,
        code: 'BROKEN_PORTAL_SPAWN',
        message: `Portal on "${mapId}" points to missing spawn "${portal.spawn}" on map "${portal.mapId}".`,
      })
    }
  }

  return { valid: errors.length === 0, errors, warnings }
}

export function validateAllMaps(
  allMaps: Record<string, WorldMap>,
  registry: AssetRegistry = assetRegistry,
): MapValidationReport {
  const errors: MapValidationIssue[] = []
  const warnings: MapValidationIssue[] = []
  const seenIds = new Set<string>()

  for (const [key, map] of Object.entries(allMaps)) {
    if (key !== map.id) {
      errors.push({
        level: 'error',
        mapId: map.id,
        code: 'MAP_KEY_MISMATCH',
        message: `Map registry key "${key}" does not match map.id "${map.id}".`,
      })
    }
    if (seenIds.has(map.id)) {
      errors.push({
        level: 'error',
        mapId: map.id,
        code: 'DUPLICATE_MAP_ID',
        message: `Duplicate map ID "${map.id}".`,
      })
    }
    seenIds.add(map.id)

    const report = validateMap(map, allMaps, registry)
    errors.push(...report.errors)
    warnings.push(...report.warnings)
  }

  return { valid: errors.length === 0, errors, warnings }
}

export function validateLoadedMapTextures(scene: Phaser.Scene, map: WorldMap): MapValidationIssue[] {
  const issues: MapValidationIssue[] = []
  const check = (key: string, expectedW?: number, expectedH?: number) => {
    if (!scene.textures.exists(key)) return
    const img = scene.textures.get(key).getSourceImage() as { width?: number; height?: number } | undefined
    if (!img?.width || !img?.height) return
    if (expectedW && expectedH && (img.width !== expectedW || img.height !== expectedH)) {
      issues.push({
        level: 'warning',
        mapId: map.id,
        code: 'TEXTURE_DIMENSION_MISMATCH',
        message: `Texture "${key}" is ${img.width}x${img.height}, expected ${expectedW}x${expectedH} for map "${map.id}".`,
      })
    }
  }

  if (map.surface.kind === 'background' && map.surface.image && !map.surface.tiles?.length) {
    check(map.surface.image, map.width, map.height)
    if (map.surface.foregroundImage) check(map.surface.foregroundImage, map.width, map.height)
  } else if (map.surface.kind === 'hybrid' && map.surface.backgroundImages.length === 1) {
    const first = map.surface.backgroundImages[0]
    if ((first.x ?? 0) === 0 && (first.y ?? 0) === 0) {
      check(first.key, map.width, map.height)
    }
  }

  return issues
}
