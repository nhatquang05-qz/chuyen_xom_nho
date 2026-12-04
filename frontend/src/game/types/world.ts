export type Point = { x: number; y: number }
export type Area = Point & { width: number; height: number }
export type Surface = { kind: 'placeholder'; grass: number; paths: Area[] }
  | { kind: 'tiled'; json: string }
  | { kind: 'background'; image: string }
  | { kind: 'hybrid'; image: string; json: string }
export type EntityKind = 'player' | 'npc' | 'animal' | 'interactive' | 'decorative'
export type Portal = Area & { mapId: string; spawn: string }
export interface WorldMap {
  id: string
  name: string
  width: number
  height: number
  surface: Surface
  spawns: { entry: Point } & Record<string, Point>
  collisions: Area[]
  decorations: (Point & { kind: 'tree' | 'reeds'; foreground?: boolean })[]
  interactions: (Area & { id: string })[]
  portals: Portal[]
}
