import type {
  AssetDefinition,
  AssetGroup,
  AssetValidationIssue,
} from '../types/assets'
import { buildDirectionalAnimations } from './AnimationRegistry'

const VALID_KEY_PATTERN = /^[a-z0-9][a-z0-9_-]*$/
const VALID_PATH_PATTERN = /^[a-z0-9_./-]+$/

export function resolveAssetUrl(relativePath: string, baseUrl?: string): string {
  const rawBase =
    baseUrl ??
    (typeof import.meta !== 'undefined' && import.meta.env && typeof import.meta.env.BASE_URL === 'string'
      ? import.meta.env.BASE_URL
      : '/')
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`
  const cleanPath = relativePath.replace(/^\/+/, '').replace(/^assets\//, '')
  return `${normalizedBase}assets/${cleanPath}`
}

export function validateAssetDefinition(entry: AssetDefinition): AssetValidationIssue[] {
  const issues: AssetValidationIssue[] = []
  const key = entry.key

  if (!key || !VALID_KEY_PATTERN.test(key)) {
    issues.push({
      level: 'error',
      key: key || '<empty>',
      code: 'INVALID_ASSET_KEY',
      message: `Asset key "${key}" must be lowercase ASCII (snake_case or kebab-case) with no spaces.`,
    })
  }

  if (!entry.path || entry.path.startsWith('/') || entry.path.includes('..') || !VALID_PATH_PATTERN.test(entry.path)) {
    issues.push({
      level: 'error',
      key,
      code: 'INVALID_ASSET_PATH',
      message: `Asset "${key}" has invalid relative path "${entry.path}". Use lowercase ASCII without spaces or leading slash.`,
    })
  }

  if (entry.type === 'spritesheet') {
    if (!Number.isInteger(entry.frameWidth) || (entry.frameWidth ?? 0) <= 0 ||
        !Number.isInteger(entry.frameHeight) || (entry.frameHeight ?? 0) <= 0) {
      issues.push({
        level: 'error',
        key,
        code: 'INVALID_SPRITESHEET_FRAME',
        message: `Spritesheet "${key}" must define positive integer frameWidth and frameHeight.`,
      })
    }
    if (entry.frameCount !== undefined && (!Number.isInteger(entry.frameCount) || entry.frameCount <= 0)) {
      issues.push({
        level: 'error',
        key,
        code: 'INVALID_FRAME_COUNT',
        message: `Spritesheet "${key}" has invalid frameCount (${entry.frameCount}).`,
      })
    }
  }

  if (entry.type === 'atlas') {
    if (!entry.atlasPath || entry.atlasPath.startsWith('/') || entry.atlasPath.includes('..') || !VALID_PATH_PATTERN.test(entry.atlasPath)) {
      issues.push({
        level: 'error',
        key,
        code: 'INVALID_ATLAS_PATH',
        message: `Atlas "${key}" must define a valid relative atlasPath.`,
      })
    }
  }

  if (entry.expectedWidth !== undefined && (!Number.isInteger(entry.expectedWidth) || entry.expectedWidth <= 0)) {
    issues.push({
      level: 'error',
      key,
      code: 'INVALID_DIMENSIONS',
      message: `Asset "${key}" has invalid expectedWidth (${entry.expectedWidth}).`,
    })
  }

  if (entry.expectedHeight !== undefined && (!Number.isInteger(entry.expectedHeight) || entry.expectedHeight <= 0)) {
    issues.push({
      level: 'error',
      key,
      code: 'INVALID_DIMENSIONS',
      message: `Asset "${key}" has invalid expectedHeight (${entry.expectedHeight}).`,
    })
  }

  if (entry.animations?.length) {
    const animKeys = new Set<string>()
    for (const anim of entry.animations) {
      if (animKeys.has(anim.key)) {
        issues.push({
          level: 'error',
          key,
          code: 'DUPLICATE_ANIMATION_KEY',
          message: `Asset "${key}" declares duplicate animation key "${anim.key}".`,
        })
      }
      animKeys.add(anim.key)
      if (anim.startFrame < 0 || anim.endFrame < anim.startFrame || anim.frameRate <= 0) {
        issues.push({
          level: 'error',
          key,
          code: 'INVALID_ANIMATION_RANGE',
          message: `Animation "${anim.key}" on "${key}" has invalid frame range or frameRate.`,
        })
      }
      if (entry.frameCount !== undefined && anim.endFrame >= entry.frameCount) {
        issues.push({
          level: 'error',
          key,
          code: 'ANIMATION_OUT_OF_BOUNDS',
          message: `Animation "${anim.key}" on "${key}" ends at frame ${anim.endFrame} but frameCount is ${entry.frameCount}.`,
        })
      }
    }
  }

  return issues
}

export class AssetRegistry {
  private readonly entries = new Map<string, AssetDefinition>()

  constructor(initialEntries: readonly AssetDefinition[] = []) {
    for (const entry of initialEntries) {
      this.register(entry)
    }
  }

  register(entry: AssetDefinition): void {
    if (this.entries.has(entry.key)) {
      throw new Error(`Duplicate asset key "${entry.key}" in AssetRegistry.`)
    }
    const issues = validateAssetDefinition(entry)
    const errors = issues.filter(issue => issue.level === 'error')
    if (errors.length > 0) {
      throw new Error(`Invalid asset "${entry.key}": ${errors.map(e => e.message).join(' ')}`)
    }
    this.entries.set(entry.key, Object.freeze({ ...entry }))
  }

  has(key: string): boolean {
    return this.entries.has(key)
  }

  get(key: string): AssetDefinition | undefined {
    return this.entries.get(key)
  }

  getAll(): AssetDefinition[] {
    return [...this.entries.values()]
  }

  getByGroup(group: AssetGroup): AssetDefinition[] {
    return [...this.entries.values()].filter(entry => entry.group === group)
  }

  getByMap(mapId: string): AssetDefinition[] {
    return [...this.entries.values()].filter(entry => entry.mapIds?.includes(mapId))
  }

  isShared(key: string): boolean {
    return this.entries.get(key)?.group === 'shared'
  }

  validateAll(): AssetValidationIssue[] {
    const issues: AssetValidationIssue[] = []
    for (const entry of this.entries.values()) {
      issues.push(...validateAssetDefinition(entry))
    }
    return issues
  }
}

export const defaultAssets: readonly AssetDefinition[] = [
  // Shared assets
  {
    key: 'player_idle',
    path: 'characters/player/player_idle.png',
    type: 'spritesheet',
    group: 'shared',
    category: 'characters',
    frameWidth: 32,
    frameHeight: 48,
    frameCount: 8,
    expectedWidth: 64,
    expectedHeight: 192,
    origin: { x: 16 / 32, y: 46 / 48 },
    animations: buildDirectionalAnimations('player', {
      action: 'idle',
      framesPerRow: 2,
      frameRate: 2,
      repeat: -1,
    }),
  },
  {
    key: 'player_walk',
    path: 'characters/player/player_walk.png',
    type: 'spritesheet',
    group: 'shared',
    category: 'characters',
    frameWidth: 32,
    frameHeight: 48,
    frameCount: 24,
    expectedWidth: 192,
    expectedHeight: 192,
    origin: { x: 16 / 32, y: 46 / 48 },
    animations: buildDirectionalAnimations('player', {
      action: 'walk',
      framesPerRow: 6,
      frameRate: 8,
      repeat: -1,
    }),
  },
  {
    key: 'player_run',
    path: 'characters/player/player_run.png',
    type: 'spritesheet',
    group: 'shared',
    category: 'characters',
    frameWidth: 32,
    frameHeight: 48,
    frameCount: 24,
    expectedWidth: 192,
    expectedHeight: 192,
    origin: { x: 16 / 32, y: 46 / 48 },
    animations: buildDirectionalAnimations('player', {
      action: 'run',
      framesPerRow: 6,
      frameRate: 12,
      repeat: -1,
    }),
  },
  {
    key: 'player-pattern',
    path: 'characters/test_player.json',
    type: 'json',
    group: 'shared',
    category: 'characters',
  },

  // Test / Demo Background Renderer assets
  {
    key: 'test_bg_background',
    path: 'test/test_bg_background.png',
    type: 'image',
    group: 'test',
    category: 'test',
    mapIds: ['demo_background'],
    origin: { x: 0, y: 0 },
    expectedWidth: 640,
    expectedHeight: 360,
    fallbackColor: 0xa6c478,
  },
  {
    key: 'test_bg_foreground',
    path: 'test/test_bg_foreground.png',
    type: 'image',
    group: 'test',
    category: 'test',
    mapIds: ['demo_background'],
    origin: { x: 0, y: 0 },
    expectedWidth: 640,
    expectedHeight: 360,
    fallbackColor: 0xb0664a,
  },

  // Test / Demo Tiled Renderer assets
  {
    key: 'test_tileset',
    path: 'test/test_tileset.png',
    type: 'image',
    group: 'test',
    category: 'tilesets',
    mapIds: ['demo_tiled'],
    expectedWidth: 64,
    expectedHeight: 16,
    fallbackColor: 0x8fb36b,
  },
  {
    key: 'test_tiled_map',
    path: 'test/test_tiled_map.json',
    type: 'tilemapTiledJSON',
    group: 'test',
    category: 'maps',
    mapIds: ['demo_tiled'],
  },

  // Test / Demo Hybrid Renderer assets
  {
    key: 'test_hybrid_bg',
    path: 'test/test_hybrid_bg.png',
    type: 'image',
    group: 'test',
    category: 'test',
    mapIds: ['demo_hybrid'],
    origin: { x: 0, y: 0 },
    expectedWidth: 768,
    expectedHeight: 512,
    fallbackColor: 0xa6c478,
  },
  {
    key: 'test_hybrid_fg',
    path: 'test/test_hybrid_fg.png',
    type: 'image',
    group: 'test',
    category: 'test',
    mapIds: ['demo_hybrid'],
    origin: { x: 0, y: 0 },
    expectedWidth: 768,
    expectedHeight: 512,
    fallbackColor: 0xb0664a,
  },
  {
    key: 'test_tree_chuoi',
    path: 'test/test_tree_chuoi.png',
    type: 'image',
    group: 'test',
    category: 'trees',
    mapIds: ['demo_hybrid'],
    origin: { x: 0.5, y: 1 },
    depthAnchor: -4,
    expectedWidth: 48,
    expectedHeight: 64,
    fallbackColor: 0x588c4a,
  },
  {
    key: 'test_post_sign',
    path: 'test/test_post_sign.png',
    type: 'image',
    group: 'test',
    category: 'decorations',
    mapIds: ['demo_hybrid'],
    origin: { x: 0.5, y: 1 },
    depthAnchor: -2,
    expectedWidth: 16,
    expectedHeight: 24,
    fallbackColor: 0x926b46,
  },
]

export const assetRegistry = new AssetRegistry(defaultAssets)
