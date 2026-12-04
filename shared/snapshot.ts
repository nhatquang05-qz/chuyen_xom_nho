import type { Facing, Snapshot } from './schema.js'

type Check = (value: unknown) => boolean
function record(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && [Object.prototype, null].includes(Object.getPrototypeOf(v)) &&
    Reflect.ownKeys(v).every(key => {
      const property = Object.getOwnPropertyDescriptor(v, key)!
      return typeof key === 'string' && property.enumerable && Object.hasOwn(property, 'value')
    })
}
export const id = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0 &&
  !['__proto__', 'constructor', 'prototype'].includes(v)
export const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
export const integer = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  finite(v) && Number.isSafeInteger(v) && v >= min && v <= max
export const facing = (v: unknown): v is Facing => ['up', 'down', 'left', 'right'].some(d => d === v)
const volume = (v: unknown) => finite(v) && v >= 0 && v <= 1
const bool = (v: unknown) => typeof v === 'boolean'
const shape = (fields: Record<string, Check>): Check => value => record(value) &&
  Reflect.ownKeys(value).length === Object.keys(fields).length &&
  Object.entries(fields).every(([key, check]) => Object.hasOwn(value, key) && check(value[key]))
const dict = (check: Check): Check => v => record(v) && Reflect.ownKeys(v).every(k => id(k) && check(v[k]))
const array = (check: Check): Check => v => Array.isArray(v) && Reflect.ownKeys(v).length === v.length + 1 &&
  Array.from({ length: v.length }, (_, i) => Object.getOwnPropertyDescriptor(v, i))
    .every(property => property?.enumerable && Object.hasOwn(property, 'value') && check(property.value))
const date = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString() === v

export const validTime = shape({ day: v => integer(v, 1), hour: v => integer(v, 0, 23), minute: v => integer(v, 0, 59) })
export const validSettings = shape({ master: volume, music: volume, sfx: volume, ambient: volume })
const validV1 = shape({
  metadata: shape({ schemaVersion: v => v === 1, saveId: id, createdAt: date, updatedAt: date, revision: v => integer(v) }),
  player: shape({ playerId: id, name: id, mapId: id, position: shape({ x: finite, y: finite }), facingDirection: facing,
    money: v => integer(v), energy: finite, maxEnergy: finite }),
  time: validTime,
  inventory: shape({ slots: array(shape({ index: v => integer(v), itemId: id, quantity: v => integer(v, 1) })),
    capacity: v => integer(v, 1), selectedSlot: v => integer(v) }),
  world: shape({ maps: dict(shape({ harvested: dict(bool), animals: dict(id), interacted: dict(bool) })), flags: dict(bool) }),
  progress: shape({ quests: dict(id), relationships: dict(v => integer(v, Number.MIN_SAFE_INTEGER)),
    collections: array(id), achievements: array(id), storyFlags: dict(bool) }),
  settings: validSettings,
})

// Dispatch future migrations here before installing any state.
export function readSnapshot(input: unknown): Snapshot {
  const v: unknown = typeof input === 'string' ? JSON.parse(input) : input
  if (!record(v) || !record(v.metadata) || v.metadata.schemaVersion !== 1) throw Error('Unsupported snapshot version')
  if (!validV1(v)) throw Error('Invalid snapshot fields')
  const snapshot = structuredClone(v) as unknown as Snapshot
  const { inventory, player, metadata } = snapshot
  const indices = inventory.slots.map(s => s.index)
  if (player.energy < 0 || player.energy > player.maxEnergy || player.maxEnergy <= 0 ||
      metadata.updatedAt < metadata.createdAt || inventory.selectedSlot >= inventory.capacity ||
      indices.some(index => index >= inventory.capacity) || new Set(indices).size !== indices.length) {
    throw Error('Invalid snapshot values')
  }
  return snapshot
}
