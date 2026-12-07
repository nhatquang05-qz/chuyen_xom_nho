export const engine = {
  width: 640, height: 360, tileSize: 16, fps: 60, zoom: 1, fadeMs: 220,
  debug: Boolean(import.meta.env?.DEV || import.meta.env?.VITE_GAME_DEBUG === 'true'),
}
export const playerConfig = {
  walk: 90, run: 145, width: 16, height: 24, footWidth: 10, footHeight: 6,
  /**
   * Decoupled sprite vs physics body metadata.
   * Active Phase 1.1 player sprite is 32x48 with foot anchor (16, 46) and 10x6 foot physics body.
   * Placeholder 16x24 metadata is kept for graceful fallback and existing save boundary compatibility.
   */
  sprite: {
    active: {
      spriteWidth: 32,
      spriteHeight: 48,
      footAnchorX: 16,
      footAnchorY: 46,
      originX: 16 / 32,
      originY: 46 / 48,
      bodyWidth: 10,
      bodyHeight: 6,
    },
    placeholder: {
      spriteWidth: 16,
      spriteHeight: 24,
      footAnchorX: 8,
      footAnchorY: 24,
      originX: 0.5,
      originY: 1,
      bodyWidth: 10,
      bodyHeight: 6,
    },
  },
}
