import type { Facing, MapState, Snapshot } from './schema'
import { facing, finite, id, integer, readSnapshot, validSettings, validTime } from './snapshot'
import type { Point } from '../types/world'

function hudOf({ player, time }: Snapshot) {
  return Object.freeze({ name: player.name, mapId: player.mapId, money: player.money,
    energy: player.energy, maxEnergy: player.maxEnergy, ...time })
}

export class GameStateStore {
  private state: Snapshot
  private hud: ReturnType<typeof hudOf>
  private listeners = new Set<() => void>()

  constructor(initial: unknown) {
    this.state = readSnapshot(initial)
    this.hud = hudOf(this.state)
  }
  snapshot() { return structuredClone(this.state) }
  getMetadata() { return { ...this.state.metadata } }
  getPlayer() { return structuredClone(this.state.player) }
  getHud = () => this.hud
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }
  subscribeHud = (listener: () => void) => {
    let previous = this.hud
    return this.subscribe(() => {
      if (previous === this.hud) return
      previous = this.hud
      listener()
    })
  }

  private commit(change: Partial<Omit<Snapshot, 'metadata'>>, refreshHud = false) {
    const meta = this.state.metadata
    if (!integer(meta.revision + 1)) throw Error('Revision overflow')
    this.state = { ...this.state, ...change, metadata: { ...meta, revision: meta.revision + 1,
      updatedAt: new Date(Math.max(Date.now(), Date.parse(meta.updatedAt))).toISOString() } }
    if (refreshHud) this.hud = hudOf(this.state)
    this.listeners.forEach(notify => notify())
    return true
  }
  updatePlayerLocation(mapId: string, position: Point, direction: Facing) {
    if (!id(mapId) || !finite(position?.x) || !finite(position?.y) || !facing(direction)) return false
    const p = this.state.player
    if (p.mapId === mapId && p.position.x === position.x && p.position.y === position.y && p.facingDirection === direction) return false
    return this.commit({ player: { ...p, mapId, position: { x: position.x, y: position.y }, facingDirection: direction } }, p.mapId !== mapId)
  }
  setFacingDirection(direction: Facing) {
    const p = this.state.player
    return this.updatePlayerLocation(p.mapId, p.position, direction)
  }
  setPlayerName(name: string) {
    if (!id(name) || this.state.player.name === name.trim()) return false
    return this.commit({ player: { ...this.state.player, name: name.trim() } }, true)
  }
  addMoney(amount: number) {
    const money = this.state.player.money + amount
    if (!integer(amount, 1) || !integer(money)) return false
    return this.commit({ player: { ...this.state.player, money } }, true)
  }
  spendMoney(amount: number) {
    if (!integer(amount, 1, this.state.player.money)) return false
    return this.commit({ player: { ...this.state.player, money: this.state.player.money - amount } }, true)
  }
  setEnergy(energy: number) {
    if (!finite(energy) || energy < 0 || energy > this.state.player.maxEnergy || energy === this.state.player.energy) return false
    return this.commit({ player: { ...this.state.player, energy } }, true)
  }
  setGameTime(time: Snapshot['time']) {
    if (!validTime(time)) return false
    const old = this.state.time
    if (old.day === time.day && old.hour === time.hour && old.minute === time.minute) return false
    return this.commit({ time: { ...time } }, true)
  }
  setSelectedSlot(index: number) {
    const inv = this.state.inventory
    if (!integer(index, 0, inv.capacity - 1) || index === inv.selectedSlot) return false
    return this.commit({ inventory: { ...inv, selectedSlot: index } })
  }
  updateSettings(patch: Partial<Snapshot['settings']>) {
    const settings = { ...this.state.settings, ...patch }
    if (!validSettings(settings) || JSON.stringify(settings) === JSON.stringify(this.state.settings)) return false
    return this.commit({ settings })
  }
  setWorldFlag(key: string, value: boolean) {
    const world = this.state.world
    if (!id(key) || typeof value !== 'boolean' || world.flags[key] === value) return false
    return this.commit({ world: { ...world, flags: { ...world.flags, [key]: value } } })
  }
  setMapObjectState<K extends keyof MapState>(mapId: string, group: K, objectId: string, value: MapState[K][string]) {
    if (!id(mapId) || !id(objectId) || !['animals', 'interacted', 'harvested'].includes(group)) return false
    if (group === 'animals' ? !id(value) : typeof value !== 'boolean') return false
    const world = this.state.world
    const map = Object.hasOwn(world.maps, mapId) ? world.maps[mapId] : { harvested: {}, animals: {}, interacted: {} }
    if (map[group][objectId] === value) return false
    const changed = { ...map, [group]: { ...map[group], [objectId]: value } }
    return this.commit({ world: { ...world, maps: { ...world.maps, [mapId]: changed } } })
  }
}
