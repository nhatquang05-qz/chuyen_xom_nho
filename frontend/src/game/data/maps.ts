import type { WorldMap } from '../types/world'

export const maps: Record<string, WorldMap> = {
  yard: {
    id: 'yard', name: 'Sân nhà ngoại', width: 1024, height: 768,
    surface: { kind: 'placeholder', grass: 0xb6cb83, paths: [
      { x: 0, y: 348, width: 1024, height: 72 }, { x: 460, y: 0, width: 58, height: 768 },
    ] },
    spawns: { entry: { x: 480, y: 386 }, gate: { x: 746, y: 386 } },
    collisions: [{ x: 530, y: 310, width: 84, height: 12 }],
    decorations: [{ x: 550, y: 368, kind: 'tree' }, { x: 342, y: 432, kind: 'tree' },
      { x: 610, y: 250, kind: 'tree' }, { x: 252, y: 514, kind: 'reeds', foreground: true }],
    interactions: [{ id: 'yard-sign', x: 416, y: 408, width: 40, height: 32 }],
    portals: [{ x: 800, y: 354, width: 40, height: 62, mapId: 'canal', spawn: 'gate' }],
  },
  canal: {
    id: 'canal', name: 'Bờ kênh', width: 768, height: 512,
    surface: { kind: 'placeholder', grass: 0x9fbe80, paths: [
      { x: 104, y: 0, width: 62, height: 512 }, { x: 144, y: 220, width: 448, height: 56 },
    ] },
    spawns: { entry: { x: 356, y: 252 }, gate: { x: 198, y: 248 } },
    collisions: [{ x: 308, y: 290, width: 106, height: 12 }, { x: 590, y: 80, width: 14, height: 292 }],
    decorations: [{ x: 252, y: 202, kind: 'tree' }, { x: 392, y: 222, kind: 'tree' },
      { x: 480, y: 326, kind: 'reeds', foreground: true }],
    interactions: [{ id: 'canal-sign', x: 210, y: 260, width: 40, height: 32 }],
    portals: [{ x: 116, y: 220, width: 40, height: 62, mapId: 'yard', spawn: 'gate' }],
  },
}
