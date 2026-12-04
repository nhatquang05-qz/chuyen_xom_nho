export type SceneName = 'menu' | 'world'
export const eventBus = new EventTarget()

export function onEvent(name: 'open-world' | 'open-menu' | SceneName, listener: () => void) {
  eventBus.addEventListener(name, listener)
  return () => eventBus.removeEventListener(name, listener)
}

export function signal(name: 'open-world' | 'open-menu' | SceneName) {
  eventBus.dispatchEvent(new Event(name))
}
