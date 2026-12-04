import Phaser from 'phaser'
import { engine } from '../config/engine'
import { onSceneExit } from '../core/sceneLifetime'
import { Player } from '../entities/Player'
import { onEvent, signal } from '../events/EventBus'
import { InputManager } from '../managers/InputManager'
import { MapManager, resolveArrival } from '../managers/MapManager'
import { CameraController } from '../systems/CameraController'
import { DebugOverlay } from '../systems/DebugOverlay'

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
  constructor() { super('World') }

  create({ mapId, spawn }: { mapId?: string; spawn?: string } = {}) {
    const arrival = resolveArrival(mapId, spawn)
    const manager = new MapManager(this, arrival.map)
    const player = new Player(this, arrival.spawn)
    manager.attach(player)
    const controls = new InputManager(this)
    controls.movementEnabled = false
    const camera = new CameraController(this.cameras.main, arrival.map, player)
    const runtime: Runtime = { manager, player, controls, camera, transition: 'entering' }
    this.runtime = runtime
    this.portalArmed = false
    if (engine.debug) this.debug = new DebugOverlay(this)
    const unsubscribe = onEvent('OPEN_MENU', () => this.leave(() => this.scene.start('MainMenu')))
    onSceneExit(this, () => {
      unsubscribe()
      this.endInteraction()
      manager.entities.clear()
      this.runtime = undefined
      this.debug = undefined
    })
    signal('SCENE_CHANGED', 'World')
    signal('MAP_CHANGED', { id: arrival.map.id, name: arrival.map.name })
    signal('PLAYER_SPAWNED', arrival.spawn)
    camera.fadeIn(() => { runtime.transition = 'ready'; controls.movementEnabled = true })
  }

  private leave(next: () => void) {
    const runtime = this.runtime
    if (!runtime || runtime.transition !== 'ready') return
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
      signal('INTERACTION_STARTED', zone.id)
    }
    const portal = manager.map.portals.find(area => manager.contains(area, player))
    if (!portal) this.portalArmed = true
    else if (this.portalArmed) this.leave(() => this.scene.restart({ mapId: portal.mapId, spawn: portal.spawn }))
  }
}
