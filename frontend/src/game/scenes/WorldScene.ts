import Phaser from 'phaser'
import { engine } from '../config/engine'
import { onSceneExit } from '../core/sceneLifetime'
import { Player } from '../entities/Player'
import { onEvent, signal } from '../events/EventBus'
import { InputManager } from '../managers/InputManager'
import { MapManager, resolveArrival } from '../managers/MapManager'
import { validateLoadedMapTextures, validateMap } from '../managers/MapValidator'
import { assetManager } from '../assets/AssetManager'
import { maps } from '../data/maps'
import { CameraController } from '../systems/CameraController'
import { DebugOverlay } from '../systems/DebugOverlay'
import { sessions } from '../state/GameSessionManager'
import type { WorldMap } from '../types/world'

interface Runtime {
  manager: MapManager
  player: Player
  controls: InputManager
  camera: CameraController
  transition: 'entering' | 'ready' | 'leaving'
}

function hasCriticalAssetFailure(map: WorldMap, failedKeys: readonly string[]): boolean {
  if (failedKeys.length === 0) return false
  if (map.surface.kind === 'tiled') {
    return failedKeys.includes(map.surface.tilemapKey)
  }
  if (map.surface.kind === 'hybrid' && map.surface.tilemapKey) {
    return failedKeys.includes(map.surface.tilemapKey)
  }
  return false
}

export class WorldScene extends Phaser.Scene {
  runtime?: Runtime
  private debug?: DebugOverlay
  private portalArmed = false
  private interaction?: string
  private paused = false
  private lastStableMapId = 'yard'

  constructor() { super('World') }

  create({ mapId, spawn, resume }: { mapId?: string; spawn?: string; resume?: boolean } = {}) {
    const store = sessions.getCurrentSession()
    if (!store) { this.scene.start('MainMenu'); return }

    let active = true
    const cleanups: (() => void)[] = []
    onSceneExit(this, () => {
      active = false
      for (const fn of cleanups) fn()
      cleanups.length = 0
      this.endInteraction()
      this.debug?.destroy()
      this.debug = undefined
      this.runtime?.player.stopAnimation()
      this.runtime?.manager.destroy()
      this.runtime = undefined
    })

    const saved = store.getPlayer()
    let arrival = resolveArrival(resume ? saved.mapId : mapId, spawn)
    const validation = validateMap(arrival.map, maps)
    if (!validation.valid) {
      console.error(`[WorldScene] Map "${arrival.map.id}" failed validation:`, validation.errors)
      arrival = resolveArrival(this.lastStableMapId, 'entry')
    }

    const loadingText = this.add
      .text(engine.width / 2, engine.height / 2, 'Đang tải bản đồ…', {
        fontFamily: 'monospace', fontSize: '12px', color: '#fffbe6', backgroundColor: '#233a32', padding: { x: 6, y: 4 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(100001)

    void this.initializeWorld(arrival.map, spawn, Boolean(resume), loadingText, cleanups, () => active)
  }

  private async initializeWorld(
    targetMap: WorldMap,
    requestedSpawn: string | undefined,
    resume: boolean,
    loadingText: Phaser.GameObjects.Text,
    cleanups: (() => void)[],
    isActive: () => boolean,
  ) {
    const store = sessions.getCurrentSession()
    if (!store || !isActive()) return

    let activeMap = targetMap
    let loadResult = await assetManager.loadForMap(this, activeMap, value => {
      if (isActive() && loadingText.active) {
        loadingText.setText(`Đang tải bản đồ… ${Math.round(value * 100)}%`)
      }
    })
    if (!isActive()) return

    if (hasCriticalAssetFailure(activeMap, loadResult.failed)) {
      console.error(`[WorldScene] Critical assets failed for map "${activeMap.id}", falling back to "${this.lastStableMapId}".`)
      activeMap = resolveArrival(this.lastStableMapId, 'entry').map
      requestedSpawn = 'entry'
      resume = false
      loadResult = await assetManager.loadForMap(this, activeMap)
      if (!isActive()) return
    }

    let manager: MapManager
    try {
      manager = new MapManager(this, activeMap)
    } catch (error) {
      console.error(`[WorldScene] Failed to initialize map "${activeMap.id}":`, error)
      if (activeMap.id !== 'yard') {
        activeMap = maps.yard
        requestedSpawn = 'entry'
        resume = false
        manager = new MapManager(this, activeMap)
      } else {
        loadingText.destroy()
        this.scene.start('MainMenu')
        return
      }
    }

    if (loadingText.active) loadingText.destroy()

    const textureIssues = validateLoadedMapTextures(this, activeMap)
    for (const issue of textureIssues) {
      manager.warnings.push(issue.message)
      console.warn(issue.message)
    }

    // Release unused map-specific textures only after new map is built
    assetManager.releaseUnusedMapAssets(this, activeMap)

    const saved = store.getPlayer()
    const resolvedSpawn = manager.getSpawn(requestedSpawn)
    const position = resume && saved.mapId === activeMap.id
      ? manager.safeRestore(saved.position, resolvedSpawn)
      : resolvedSpawn
    const player = new Player(this, position, saved.facingDirection)
    manager.attach(player)

    const controls = new InputManager(this)
    controls.movementEnabled = false
    const camera = new CameraController(this.cameras.main, activeMap, player)
    const runtime: Runtime = { manager, player, controls, camera, transition: 'entering' }

    this.paused = false
    this.runtime = runtime
    this.portalArmed = false
    this.lastStableMapId = activeMap.id

    if (engine.debug) this.debug = new DebugOverlay(this)

    const sync = () => {
      if (this.runtime === runtime) {
        store.updatePlayerLocation(activeMap.id, player, player.facing)
      }
    }

    let wasMoving = false
    let lastSync = 0
    const onWorldStep = (deltaSeconds: number) => {
      if (!this.paused) {
        player.onPhysicsStep(deltaSeconds)
      }
    }
    const afterPhysics = (time: number) => {
      player.syncDepth()
      const moving = player.state !== 'idle'
      if ((!moving && wasMoving) || (moving && time - lastSync >= 1000)) {
        sync()
        lastSync = time
      }
      wasMoving = moving
    }
    this.physics.world.on(Phaser.Physics.Arcade.Events.WORLD_STEP, onWorldStep)
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, afterPhysics)

    const unsubscribeMenu = onEvent('OPEN_MENU', () => this.leave(() => this.scene.start('MainMenu')))
    const stopExport = onEvent('SYNC_PLAYER', sync)
    const stopDebugSwitch = onEvent('DEBUG_SWITCH_MAP', target => {
      if (engine.debug) this.transitionToMap(target.mapId, target.spawn)
    })
    const pause = onEvent('GAME_PAUSED', () => {
      if (runtime.transition !== 'ready') return
      this.paused = true
      this.debug?.stopPreview()
      controls.movementEnabled = false
      player.pauseAnimation()
      this.physics.pause()
      this.tweens.pauseAll()
      sync()
    })
    const resumeGame = onEvent('GAME_RESUMED', () => {
      if (!this.paused) return
      this.paused = false
      this.physics.resume()
      this.tweens.resumeAll()
      player.resumeAnimation()
      controls.movementEnabled = true
    })
    const stopSession = sessions.subscribe(() => {
      this.cameras.main.resetFX()
      if (sessions.hasActiveSession()) this.scene.restart({ resume: true })
      else this.scene.start('MainMenu')
    })

    cleanups.push(() => {
      sync()
      this.physics.world.off(Phaser.Physics.Arcade.Events.WORLD_STEP, onWorldStep)
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, afterPhysics)
      stopExport()
      stopDebugSwitch()
      pause()
      resumeGame()
      stopSession()
      unsubscribeMenu()
    })

    // Commit new map state ONLY after target map is successfully initialized
    sync()
    signal('SCENE_CHANGED', 'World')
    signal('MAP_CHANGED', { id: activeMap.id, name: activeMap.name })
    signal('PLAYER_SPAWNED', { x: player.x, y: player.y })
    camera.fadeIn(() => {
      if (this.runtime === runtime) {
        runtime.transition = 'ready'
        controls.movementEnabled = true
      }
    })
  }

  private transitionToMap(targetMapId: string, targetSpawn?: string) {
    const runtime = this.runtime
    if (!runtime || runtime.transition !== 'ready') return

    const targetMap = maps[targetMapId]
    if (!targetMap) {
      console.error(`[WorldScene] Cannot transition to unknown map "${targetMapId}". Staying on "${runtime.manager.map.id}".`)
      return
    }
    const report = validateMap(targetMap, maps)
    if (!report.valid) {
      console.error(`[WorldScene] Target map "${targetMapId}" is invalid:`, report.errors)
      return
    }

    this.leave(async () => {
      const loadResult = await assetManager.loadForMap(this, targetMap)
      if (!this.runtime || this.runtime !== runtime) return

      if (hasCriticalAssetFailure(targetMap, loadResult.failed)) {
        console.error(`[WorldScene] Failed to load critical assets for "${targetMapId}". Restoring "${runtime.manager.map.id}".`)
        runtime.camera.fadeIn(() => {
          if (this.runtime === runtime) {
            runtime.transition = 'ready'
            runtime.controls.movementEnabled = true
          }
        })
        return
      }

      this.scene.restart({ mapId: targetMapId, spawn: targetSpawn })
    })
  }

  private leave(next: () => void) {
    const runtime = this.runtime
    if (!runtime || runtime.transition !== 'ready') return
    if (this.paused) {
      this.paused = false
      this.physics.resume()
      this.tweens.resumeAll()
      runtime.player.resumeAnimation()
    }
    this.debug?.stopPreview()
    this.endInteraction()
    runtime.transition = 'leaving'
    runtime.controls.movementEnabled = false
    runtime.player.move(runtime.controls)
    runtime.camera.fadeOut(next)
  }

  private endInteraction() {
    if (this.interaction) signal('INTERACTION_ENDED', this.interaction)
    this.interaction = undefined
  }

  update(time: number) {
    const runtime = this.runtime
    if (!runtime) return
    const { controls, player, manager } = runtime
    if (this.debug && controls.pressed('debug')) this.debug.toggle()
    if (this.debug?.isVisible() && !this.paused && runtime.transition === 'ready') {
      if (controls.pressed('previewToggle')) this.debug.togglePreview()
      if (controls.pressed('previewNext')) this.debug.nextPreview()
    }
    this.debug?.update(time)
    if (this.paused) return
    player.move(controls)
    if (runtime.transition !== 'ready') return
    if (controls.pressed('escape')) {
      this.leave(() => this.scene.start('MainMenu'))
      return
    }
    const zone = manager.interactions.find(area => manager.contains(area, player))
    if (this.interaction && (!zone || !controls.held('interact'))) this.endInteraction()
    if (controls.pressed('interact') && zone && !this.interaction) {
      this.interaction = zone.id
      sessions.getCurrentSession()?.setMapObjectState(manager.map.id, 'interacted', zone.id, true)
      signal('INTERACTION_STARTED', zone.id)
    }
    const portal = manager.portals.find(area => manager.contains(area, player))
    if (!portal) this.portalArmed = true
    else if (this.portalArmed) this.transitionToMap(portal.mapId, portal.spawn)
  }
}
