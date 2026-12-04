export type SceneName = 'Boot' | 'Preload' | 'MainMenu' | 'World'
type GameEvents = {
  GAME_READY: void
  SCENE_CHANGED: SceneName
  MAP_CHANGED: { id: string; name: string }
  PLAYER_SPAWNED: { x: number; y: number }
  INTERACTION_STARTED: string
  INTERACTION_ENDED: string
  GAME_PAUSED: void
  GAME_RESUMED: void
  OPEN_WORLD: 'new' | 'continue'
  OPEN_MENU: void
  SESSION_CHANGED: void
  SYNC_PLAYER: void
  DEBUG_SWITCH_MAP: { mapId: string; spawn?: string }
}
const bus = new EventTarget()

export function onEvent<K extends keyof GameEvents>(name: K, listener: (data: GameEvents[K]) => void) {
  const handler = (event: Event) => listener((event as CustomEvent<GameEvents[K]>).detail)
  bus.addEventListener(name, handler)
  return () => bus.removeEventListener(name, handler)
}

export function signal<K extends keyof GameEvents>(name: K, ...args: GameEvents[K] extends void ? [] : [GameEvents[K]]) {
  bus.dispatchEvent(new CustomEvent(name, { detail: args[0] }))
}
