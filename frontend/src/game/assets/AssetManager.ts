import type Phaser from 'phaser'
import { AssetRegistry, assetRegistry, resolveAssetUrl } from './AssetRegistry'
import { registerAssetAnimations } from './AnimationRegistry'
import type { AssetDefinition } from '../types/assets'
import type { WorldMap } from '../types/world'

export const FALLBACK_TEXTURE_KEY = '__fallback_missing__'
const PROTECTED_TEXTURE_KEYS = new Set([
  '__DEFAULT',
  '__MISSING',
  '__WHITE',
  'grass',
  'player',
  'player_idle',
  'player_walk',
  'player_run',
  FALLBACK_TEXTURE_KEY,
])

export interface AssetLoadResult {
  requested: string[]
  loaded: string[]
  skipped: string[]
  failed: string[]
  warnings: string[]
}

export function collectMapAssetKeys(map: WorldMap, registry: AssetRegistry = assetRegistry): string[] {
  const keys = new Set<string>()
  const { surface } = map

  if (surface.kind === 'background') {
    if (surface.image) keys.add(surface.image)
    if (surface.foregroundImage) keys.add(surface.foregroundImage)
    for (const tile of surface.tiles ?? []) keys.add(tile.key)
  } else if (surface.kind === 'tiled') {
    if (surface.tilemapKey) keys.add(surface.tilemapKey)
    for (const ts of surface.tilesets) keys.add(ts.imageKey)
  } else if (surface.kind === 'hybrid') {
    for (const bg of surface.backgroundImages) keys.add(bg.key)
    for (const fg of surface.foregroundImages ?? []) keys.add(fg.key)
    if (surface.tilemapKey) keys.add(surface.tilemapKey)
    for (const ts of surface.tilesets ?? []) keys.add(ts.imageKey)
  }

  for (const obj of map.objects ?? []) {
    if (obj.assetKey) keys.add(obj.assetKey)
  }
  for (const extra of map.assetKeys ?? []) {
    keys.add(extra)
  }
  for (const reg of registry.getByMap(map.id)) {
    keys.add(reg.key)
  }

  return [...keys]
}

export class AssetManager {
  private readonly loadedByMap = new Map<string, Set<string>>()
  private readonly recentWarnings: string[] = []

  constructor(private readonly registry: AssetRegistry = assetRegistry) {}

  getWarnings(): readonly string[] {
    return this.recentWarnings
  }

  clearWarnings(): void {
    this.recentWarnings.length = 0
  }

  isLoaded(scene: Phaser.Scene, asset: AssetDefinition): boolean {
    switch (asset.type) {
      case 'image':
      case 'spritesheet':
      case 'atlas':
        return scene.textures.exists(asset.key)
      case 'tilemapTiledJSON':
        return scene.cache.tilemap.exists(asset.key)
      case 'json':
        return scene.cache.json.exists(asset.key)
      case 'audio':
        return scene.cache.audio.exists(asset.key)
      default:
        return false
    }
  }

  /**
   * Queues all shared assets that are not already loaded into the scene's loader.
   * Intended for use inside `PreloadScene.preload()`.
   */
  enqueueShared(scene: Phaser.Scene): string[] {
    const queued: string[] = []
    for (const asset of this.registry.getByGroup('shared')) {
      if (this.isLoaded(scene, asset)) continue
      this.queueAsset(scene, asset)
      queued.push(asset.key)
    }
    return queued
  }

  /**
   * Registers animations for all already-loaded shared assets.
   */
  registerSharedAnimations(scene: Phaser.Scene): void {
    for (const asset of this.registry.getByGroup('shared')) {
      if (this.isLoaded(scene, asset)) {
        registerAssetAnimations(scene, asset)
      }
    }
  }

  /**
   * Loads all assets required by `map` that are not already cached.
   * Safe against duplicate listeners and missing files.
   */
  async loadForMap(
    scene: Phaser.Scene,
    map: WorldMap,
    onProgress?: (value: number) => void,
  ): Promise<AssetLoadResult> {
    const requested = collectMapAssetKeys(map, this.registry)
    const result = await this.loadKeys(scene, requested, onProgress)

    const mapSet = this.loadedByMap.get(map.id) ?? new Set<string>()
    for (const key of [...result.loaded, ...result.skipped]) {
      const def = this.registry.get(key)
      if (def && def.group !== 'shared') {
        mapSet.add(key)
      }
    }
    this.loadedByMap.set(map.id, mapSet)
    return result
  }

  async loadKeys(
    scene: Phaser.Scene,
    keys: readonly string[],
    onProgress?: (value: number) => void,
  ): Promise<AssetLoadResult> {
    const requested = [...new Set(keys)]
    const loaded: string[] = []
    const skipped: string[] = []
    const failed: string[] = []
    const warnings: string[] = []
    const toQueue: AssetDefinition[] = []

    this.ensureDefaultFallbackTexture(scene)

    for (const key of requested) {
      const def = this.registry.get(key)
      if (!def) {
        const msg = `[AssetManager] Unregistered asset key "${key}".`
        warnings.push(msg)
        this.recordWarning(msg)
        failed.push(key)
        continue
      }
      if (this.isLoaded(scene, def)) {
        skipped.push(key)
        registerAssetAnimations(scene, def)
        continue
      }
      toQueue.push(def)
    }

    if (toQueue.length === 0) {
      onProgress?.(1)
      return { requested, loaded, skipped, failed, warnings }
    }

    await new Promise<void>(resolve => {
      const failedSet = new Set<string>()

      const handleProgress = (value: number) => {
        onProgress?.(value)
      }

      const handleError = (file: Phaser.Loader.File) => {
        failedSet.add(file.key)
        const msg = `[AssetManager] Failed to load asset "${file.key}" (${file.url ?? 'unknown url'}).`
        warnings.push(msg)
        this.recordWarning(msg)
        console.warn(msg)
      }

      const cleanup = () => {
        scene.load.off('progress', handleProgress)
        scene.load.off('loaderror', handleError)
        scene.load.off('complete', handleComplete)
      }

      const handleComplete = () => {
        cleanup()
        for (const def of toQueue) {
          if (failedSet.has(def.key) || !this.isLoaded(scene, def)) {
            failed.push(def.key)
            if (def.type === 'image' || def.type === 'spritesheet' || def.type === 'atlas') {
              this.ensureFallbackTextureForAsset(scene, def)
            }
          } else {
            loaded.push(def.key)
            registerAssetAnimations(scene, def)
          }
        }
        onProgress?.(1)
        resolve()
      }

      scene.load.on('progress', handleProgress)
      scene.load.on('loaderror', handleError)
      scene.load.once('complete', handleComplete)

      for (const def of toQueue) {
        this.queueAsset(scene, def)
      }

      if (!scene.load.isLoading()) {
        scene.load.start()
      }
    })

    return { requested, loaded, skipped, failed, warnings }
  }

  /**
   * Releases map-specific assets that are not shared and not required by `activeMap`.
   * Never removes shared or protected textures.
   */
  releaseUnusedMapAssets(scene: Phaser.Scene, activeMap: WorldMap): string[] {
    const activeKeys = new Set(collectMapAssetKeys(activeMap, this.registry))
    const released: string[] = []

    for (const [mapId, keys] of this.loadedByMap.entries()) {
      if (mapId === activeMap.id) continue
      for (const key of keys) {
        if (activeKeys.has(key) || PROTECTED_TEXTURE_KEYS.has(key) || this.registry.isShared(key)) continue
        const def = this.registry.get(key)
        if (!def) continue
        if (def.type === 'image' || def.type === 'spritesheet' || def.type === 'atlas') {
          if (scene.textures.exists(key)) {
            scene.textures.remove(key)
            released.push(key)
          }
        } else if (def.type === 'tilemapTiledJSON') {
          if (scene.cache.tilemap.exists(key)) {
            scene.cache.tilemap.remove(key)
            released.push(key)
          }
        } else if (def.type === 'json') {
          if (scene.cache.json.exists(key)) {
            scene.cache.json.remove(key)
            released.push(key)
          }
        }
      }
      this.loadedByMap.delete(mapId)
    }

    return released
  }

  ensureDefaultFallbackTexture(scene: Phaser.Scene): string {
    if (!scene.textures.exists(FALLBACK_TEXTURE_KEY)) {
      const g = scene.make.graphics()
      g.fillStyle(0xc85a5a, 1).fillRect(0, 0, 16, 16)
      g.fillStyle(0xf2d16b, 1).fillRect(0, 0, 8, 8).fillRect(8, 8, 8, 8)
      g.generateTexture(FALLBACK_TEXTURE_KEY, 16, 16)
      g.destroy()
    }
    return FALLBACK_TEXTURE_KEY
  }

  ensureFallbackTextureForAsset(scene: Phaser.Scene, asset: AssetDefinition): string {
    if (scene.textures.exists(asset.key)) return asset.key
    const width = Math.min(Math.max(asset.expectedWidth ?? asset.frameWidth ?? 32, 16), 256)
    const height = Math.min(Math.max(asset.expectedHeight ?? asset.frameHeight ?? 32, 16), 256)
    const color = asset.fallbackColor ?? 0xc85a5a
    const g = scene.make.graphics()
    g.fillStyle(color, 0.85).fillRect(0, 0, width, height)
    g.lineStyle(2, 0x3b2820, 1).strokeRect(1, 1, width - 2, height - 2)
    g.generateTexture(asset.key, width, height)
    g.destroy()
    return asset.key
  }

  private queueAsset(scene: Phaser.Scene, asset: AssetDefinition): void {
    const url = resolveAssetUrl(asset.path)
    switch (asset.type) {
      case 'image':
        scene.load.image(asset.key, url)
        break
      case 'spritesheet':
        scene.load.spritesheet(asset.key, url, {
          frameWidth: asset.frameWidth ?? 16,
          frameHeight: asset.frameHeight ?? 16,
        })
        break
      case 'atlas':
        scene.load.atlas(asset.key, url, resolveAssetUrl(asset.atlasPath ?? asset.path))
        break
      case 'tilemapTiledJSON':
        scene.load.tilemapTiledJSON(asset.key, url)
        break
      case 'json':
        scene.load.json(asset.key, url)
        break
      case 'audio':
        scene.load.audio(asset.key, url)
        break
    }
  }

  private recordWarning(message: string): void {
    this.recentWarnings.push(message)
    if (this.recentWarnings.length > 30) {
      this.recentWarnings.shift()
    }
  }
}

export const assetManager = new AssetManager(assetRegistry)
