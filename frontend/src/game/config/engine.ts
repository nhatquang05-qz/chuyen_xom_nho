export const engine = {
  width: 640, height: 360, fps: 60, zoom: 1, fadeMs: 220,
  debug: import.meta.env.DEV || import.meta.env.VITE_GAME_DEBUG === 'true',
}
export const playerConfig = {
  walk: 90, run: 145, width: 16, height: 24, footWidth: 10, footHeight: 6,
}
