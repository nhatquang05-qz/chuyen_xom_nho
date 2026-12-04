import Phaser from 'phaser'
import { gameConfig } from '../config/gameConfig'

// Phaser finishes destroy() on a game step. Wait before mounting the next canvas.
let released: Promise<void> = Promise.resolve()

export function mountGame(parent: HTMLElement) {
  let cancelled = false
  let game: Phaser.Game | undefined
  const previous = released
  let release!: () => void
  released = new Promise<void>(resolve => { release = resolve })
  previous.then(() => {
    if (cancelled) { release(); return }
    game = new Phaser.Game(gameConfig(parent))
    game.events.once(Phaser.Core.Events.DESTROY, release)
  })
  return () => {
    cancelled = true
    game?.destroy(true)
  }
}
