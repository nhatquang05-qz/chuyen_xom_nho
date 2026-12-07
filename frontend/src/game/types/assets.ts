export type AssetType = 'image' | 'spritesheet' | 'atlas' | 'tilemapTiledJSON' | 'audio' | 'json'

export type AssetGroup = 'shared' | 'map' | 'optional' | 'test'

export type AssetCategory =
  | 'characters'
  | 'animals'
  | 'trees'
  | 'plants'
  | 'buildings'
  | 'decorations'
  | 'tilesets'
  | 'maps'
  | 'items'
  | 'tools'
  | 'portraits'
  | 'effects'
  | 'audio'
  | 'ui'
  | 'test'

export type CharacterAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'interact'
  | 'sit'
  | 'fishing'
  | 'watering'
  | 'feeding'
  | 'sleeping'
export type CardinalDirection = 'down' | 'left' | 'right' | 'up'

export const DIRECTION_ROW_ORDER: readonly CardinalDirection[] = ['down', 'left', 'right', 'up'] as const

export interface AnimationDefinition {
  key: string
  action: CharacterAction
  direction: CardinalDirection
  startFrame: number
  endFrame: number
  frameRate: number
  repeat: number
}

export interface AssetAnchor {
  x: number
  y: number
}

export interface AssetDefinition {
  key: string
  /** Path relative to `public/assets/`, e.g. `test/test_tree_chuoi.png`. */
  path: string
  /** Relative path to atlas JSON when `type === 'atlas'`. */
  atlasPath?: string
  type: AssetType
  group: AssetGroup
  category: AssetCategory
  mapIds?: string[]
  frameWidth?: number
  frameHeight?: number
  frameCount?: number
  animations?: AnimationDefinition[]
  origin?: AssetAnchor
  /** Y offset in pixels from object position to its depth sorting line (default 0). */
  depthAnchor?: number
  expectedWidth?: number
  expectedHeight?: number
  fallbackColor?: number
}

export interface AssetValidationIssue {
  level: 'error' | 'warning'
  key: string
  code: string
  message: string
}

export interface SpriteBodyMetadata {
  spriteWidth: number
  spriteHeight: number
  originX: number
  originY: number
  bodyWidth: number
  bodyHeight: number
}
