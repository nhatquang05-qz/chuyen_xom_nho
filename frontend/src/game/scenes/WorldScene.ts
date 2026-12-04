import Phaser from 'phaser'
import { engine } from '../config/engine'
import { onSceneExit } from '../core/sceneLifetime'
import { Player } from '../entities/Player'
import { onEvent, signal } from '../events/EventBus'
import { InputManager } from '../managers/InputManager'
import { MapManager, resolveArrival } from '../managers/MapManager'
import { CameraController } from '../systems/CameraController'
import { DebugOverlay } from '../systems/DebugOverlay'
import { sessions } from '../state/GameSessionManager'

interface Runtime {
  manager: MapManager
  player: Player
  controls: InputManager
  camera: CameraController
  transition: 'entering' | 'ready' | 'leaving'
}

export class WorldScene extends Phaser.Scene {
  runtime?: Runtime
  private debug?: DebugOverlay
  private portalArmed = false
  private interaction?: string
  private paused = false
  constructor() { super('World') }

  create({ mapId, spawn, resume }: { mapId?: string; spawn?: string; resume?: boolean } = {}) {
    const store = sessions.getCurrentSession()
    if (!store) { this.scene.start('MainMenu'); return }
    const saved = store.getPlayer()
    const arrival = resolveArrival(resume ? saved.mapId : mapId, spawn)
    const manager = new MapManager(this, arrival.map)
    const position = resume && saved.mapId === arrival.map.id
      ? manager.safeRestore(saved.position, arrival.spawn) : arrival.spawn
    const player = new Player(this, position)
    player.facing = saved.facingDirection
    manager.attach(player)
    const controls = new InputManager(this)
    controls.movementEnabled = false
    const camera = new CameraController(this.cameras.main, arrival.map, player)
    const runtime: Runtime = { manager, player, controls, camera, transition: 'entering' }
    this.paused = false
    this.runtime = runtime
    this.portalArmed = false
    if (engine.debug) this.debug = new DebugOverlay(this)
    const unsubscribe = onEvent('OPEN_MENU', () => this.leave(() => this.scene.start('MainMenu')))
    const sync = () => store.updatePlayerLocation(arrival.map.id, player, player.facing)
    let wasMoving = false
    let lastSync = 0
    const afterPhysics = (time: number) => {
      const moving = player.state !== 'idle'
      if ((!moving && wasMoving) || (moving && time - lastSync >= 1000)) {
        sync()
        lastSync = time
      }
      wasMoving = moving
    }
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, afterPhysics)
    const stopExport = onEvent('SYNC_PLAYER', sync)
    const pause = onEvent('GAME_PAUSED', () => {
      if (runtime.transition !== 'ready') return
      this.paused = true
      controls.movementEnabled = false
      player.move(controls)
      this.physics.pause()
      this.tweens.pauseAll()
      sync()
    })
    const resumeGame = onEvent('GAME_RESUMED', () => {
      if (!this.paused) return
      this.paused = false
      this.physics.resume()
      this.tweens.resumeAll()
      controls.movementEnabled = true
    })
    const stopSession = sessions.subscribe(() => {
      this.cameras.main.resetFX()
      if (sessions.hasActiveSession()) this.scene.restart({ resume: true })
      else this.scene.start('MainMenu')
    })
    onSceneExit(this, () => {
      sync()
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, afterPhysics)
      stopExport()
      pause()
      resumeGame()
      stopSession()
      unsubscribe()
      this.endInteraction()
      manager.entities.clear()
      this.runtime = undefined
      this.debug = undefined
    })
    sync()
    signal('SCENE_CHANGED', 'World')
    signal('MAP_CHANGED', { id: arrival.map.id, name: arrival.map.name })
    signal('PLAYER_SPAWNED', { x: player.x, y: player.y })
    camera.fadeIn(() => { runtime.transition = 'ready'; controls.movementEnabled = true })
  }

  private leave(next: () => void) {
    const runtime = this.runtime
    if (!runtime || runtime.transition !== 'ready') return
    if (this.paused) {
      this.paused = false
      this.physics.resume()
      this.tweens.resumeAll()
    }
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
    this.debug?.update(time)
    if (this.paused) return
    player.move(controls)
    if (runtime.transition !== 'ready') return
    if (controls.pressed('escape')) {
      this.leave(() => this.scene.start('MainMenu'))
      return
    }
    const zone = manager.map.interactions.find(area => manager.contains(area, player))
    if (this.interaction && (!zone || !controls.held('interact'))) this.endInteraction()
    if (controls.pressed('interact') && zone && !this.interaction) {
      this.interaction = zone.id
      sessions.getCurrentSession()?.setMapObjectState(manager.map.id, 'interacted', zone.id, true)
      signal('INTERACTION_STARTED', zone.id)
    }
    const portal = manager.map.portals.find(area => manager.contains(area, player))
    if (!portal) this.portalArmed = true
    else if (this.portalArmed) this.leave(() => this.scene.restart({ mapId: portal.mapId, spawn: portal.spawn }))
  }
}
