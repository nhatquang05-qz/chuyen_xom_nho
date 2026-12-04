import type { Point } from '../types/world'
import { maps } from '../data/maps'

import type { Snapshot } from '../../../../shared/schema'
export type { Snapshot, Facing, MapState } from '../../../../shared/schema'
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
