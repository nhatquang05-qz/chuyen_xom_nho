export type Point = { x: number; y: number }
export type Area = Point & { width: number; height: number }

export const DEPTH_LAYERS = {
  BACKGROUND: -1000,
  GROUND_DETAILS: -500,
  PORTALS: -100,
  WORLD_OBJECTS_BASE: 0,
  FOREGROUND_OFFSET: 1000,
  EFFECTS_OFFSET: 2000,
  DEBUG_WORLD: 90000,
  DEBUG_OVERLAY: 100000,
} as const

export interface ImagePlacement {
  key: string
  x?: number
  y?: number
  depth?: number
}

export interface TilesetBinding {
  /** Tileset name inside Tiled JSON. */
  name: string
  /** Registered image asset key in AssetRegistry. */
  imageKey: string
}

export type Surface =
  | { kind: 'placeholder'; grass: number; paths: Area[] }
  | {
      kind: 'background'
      image: string
      foregroundImage?: string
      /** Optional chunked background images for very large maps exceeding GPU texture limits. */
      tiles?: ImagePlacement[]
      backgroundColor?: number
    }
  | {
      kind: 'tiled'
      tilemapKey: string
      tilesets: TilesetBinding[]
      backgroundColor?: number
    }
  | {
      kind: 'hybrid'
      backgroundImages: ImagePlacement[]
      tilemapKey?: string
      tilesets?: TilesetBinding[]
      foregroundImages?: ImagePlacement[]
      backgroundColor?: number
    }

export type EntityKind = 'player' | 'npc' | 'animal' | 'interactive' | 'decorative'

export type Portal = Area & {
  id?: string
  mapId: string
  spawn: string
  label?: string
}

export type InteractionZone = Area & {
  id: string
  label?: string
}

export interface RelativeArea {
  offsetX: number
  offsetY: number
  width: number
  height: number
}

export interface MapObjectSpec {
  id: string
  assetKey: string
  kind: 'static' | 'interactive' | 'foreground' | 'dynamic'
  x: number
  y: number
  origin?: { x: number; y: number }
  /** Y offset in pixels added to `y` to compute depth sort anchor (defaults to asset or 0). */
  depthAnchor?: number
  layer?: 'ground_details' | 'world' | 'foreground'
  frame?: string | number
  /** Collision rectangle relative to `(x, y)`. */
  collision?: RelativeArea
  /** Interaction zone relative to `(x, y)`. */
  interaction?: RelativeArea & { id: string; label?: string }
  initialState?: Record<string, unknown>
}

export interface WorldMap {
  id: string
  name: string
  width: number
  height: number
  surface: Surface
  spawns: { entry: Point } & Record<string, Point>
  collisions: Area[]
  decorations: (Point & { kind: 'tree' | 'reeds'; foreground?: boolean })[]
  interactions: InteractionZone[]
  portals: Portal[]
  objects?: MapObjectSpec[]
  /** Extra asset keys required by this map beyond surface and objects. */
  assetKeys?: string[]
  isDemo?: boolean
}
