import Phaser from 'phaser'
import { maps } from '../data/maps'
import type { Area, EntityKind, InteractionZone, Point, Portal, Surface, WorldMap } from '../types/world'
import type { Player } from '../entities/Player'
import { playerConfig } from '../config/engine'
import type { DepthAnchorPoint, MapRenderer } from '../renderers/MapRenderer'
import { PlaceholderMapRenderer } from '../renderers/PlaceholderMapRenderer'
import { BackgroundMapRenderer } from '../renderers/BackgroundMapRenderer'
import { TiledMapRenderer } from '../renderers/TiledMapRenderer'
import { HybridMapRenderer } from '../renderers/HybridMapRenderer'

export function resolveArrival(mapId?: string, spawnId?: string) {
  const map = mapId && Object.hasOwn(maps, mapId) ? maps[mapId] : maps.yard
  const spawn = spawnId && Object.hasOwn(map.spawns, spawnId) ? map.spawns[spawnId] : map.spawns.entry
  return { map, spawn }
}

export function createMapRenderer(surface: Surface): MapRenderer {
  switch (surface.kind) {
    case 'placeholder':
      return new PlaceholderMapRenderer()
    case 'background':
      return new BackgroundMapRenderer()
    case 'tiled':
      return new TiledMapRenderer()
    case 'hybrid':
      return new HybridMapRenderer()
    default: {
      const exhaustive: never = surface
      throw new Error(`Unsupported map surface: ${String(exhaustive)}`)
    }
  }
}

export class MapManager {
  readonly entities = new Map<Phaser.GameObjects.GameObject, EntityKind>()
  readonly rendererKind: Surface['kind']
  readonly collisions: Area[] = []
  readonly interactions: InteractionZone[] = []
  readonly portals: Portal[] = []
  readonly spawns: Record<string, Point>
  readonly depthAnchors: DepthAnchorPoint[] = []
  readonly warnings: string[] = []

  private solids: Phaser.Physics.Arcade.StaticGroup
  private displayObjects: Phaser.GameObjects.GameObject[] = []

  constructor(private scene: Phaser.Scene, readonly map: WorldMap) {
    scene.physics.world.setBounds(0, 0, map.width, map.height)
    this.solids = scene.physics.add.staticGroup()

    const renderer = createMapRenderer(map.surface)
    const rendered = renderer.render(scene, map)
    this.rendererKind = rendered.rendererKind
    this.displayObjects = rendered.displayObjects
    this.depthAnchors.push(...rendered.depthAnchors)
    this.warnings.push(...rendered.warnings)

    for (const [obj, kind] of rendered.entities.entries()) {
      this.entities.set(obj, kind)
    }

    this.spawns = { ...map.spawns, ...rendered.extraSpawns }
    this.collisions.push(...map.collisions, ...rendered.extraCollisions)
    this.interactions.push(...map.interactions, ...rendered.extraInteractions)
    this.portals.push(...map.portals, ...rendered.extraPortals)

    for (const area of this.collisions) {
      const zone = scene.add.zone(area.x + area.width / 2, area.y + area.height / 2, area.width, area.height)
      this.solids.add(zone)
      this.displayObjects.push(zone)
    }
  }

  getSpawn(spawnId?: string): Point {
    if (spawnId && Object.hasOwn(this.spawns, spawnId)) {
      return this.spawns[spawnId]
    }
    return this.spawns.entry ?? this.map.spawns.entry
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

  destroy() {
    this.entities.clear()
    this.displayObjects.length = 0
  }
}
