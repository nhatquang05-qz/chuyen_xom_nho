import type { Point } from '../types/world'
import { maps } from '../data/maps'

export type Facing = 'up' | 'down' | 'left' | 'right'
export interface MapState {
  harvested: Record<string, boolean>
  animals: Record<string, string>
  interacted: Record<string, boolean>
}
export interface Snapshot {
  metadata: { schemaVersion: 1; saveId: string; createdAt: string; updatedAt: string; revision: number }
  player: {
    playerId: string; name: string; mapId: string; position: Point; facingDirection: Facing
    money: number; energy: number; maxEnergy: number
  }
  time: { day: number; hour: number; minute: number }
  inventory: { slots: { index: number; itemId: string; quantity: number }[]; capacity: number; selectedSlot: number }
  world: { maps: Record<string, MapState>; flags: Record<string, boolean> }
  progress: {
    quests: Record<string, string>; relationships: Record<string, number>
    collections: string[]; achievements: string[]; storyFlags: Record<string, boolean>
  }
  settings: { master: number; music: number; sfx: number; ambient: number }
}

export function newSnapshot(): Snapshot {
  const timestamp = new Date().toISOString()
  const map = maps.yard
  return {
    metadata: { schemaVersion: 1, saveId: crypto.randomUUID(), createdAt: timestamp, updatedAt: timestamp, revision: 0 },
    player: { playerId: 'player', name: 'Bé', mapId: map.id, position: { ...map.spawns.entry },
      facingDirection: 'down', money: 0, energy: 100, maxEnergy: 100 },
    time: { day: 1, hour: 6, minute: 0 },
    inventory: { slots: [], capacity: 24, selectedSlot: 0 },
    world: { maps: {}, flags: {} },
    progress: { quests: {}, relationships: {}, collections: [], achievements: [], storyFlags: {} },
    settings: { master: 1, music: 1, sfx: 1, ambient: 1 },
  }
}
