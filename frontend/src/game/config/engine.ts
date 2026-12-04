export const engine = {
  width: 640, height: 360, tileSize: 16, fps: 60, zoom: 1, fadeMs: 220,
  debug: import.meta.env.DEV || import.meta.env.VITE_GAME_DEBUG === 'true',
}
export const playerConfig = {
  walk: 90, run: 145, width: 16, height: 24, footWidth: 10, footHeight: 6,
  /**
   * Decoupled sprite vs physics body metadata.
   * Active placeholder keeps 16x24 display & 10x6 foot body to preserve existing collisions and saves.
   * Official Phase 1.1 player sprite target is 32x48 with foot origin (0.5, 1) and 10x6 physics body.
   */
  sprite: {
    active: { spriteWidth: 16, spriteHeight: 24, originX: 0.5, originY: 1, bodyWidth: 10, bodyHeight: 6 },
    officialTarget: { spriteWidth: 32, spriteHeight: 48, originX: 0.5, originY: 1, bodyWidth: 10, bodyHeight: 6 },
  },
}
