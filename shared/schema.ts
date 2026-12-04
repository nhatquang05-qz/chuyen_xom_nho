type Point = { x: number; y: number }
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

