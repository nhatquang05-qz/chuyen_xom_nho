import Phaser from 'phaser'

// Removing the entire game can destroy an active scene without a prior shutdown.
export function onSceneExit(scene: Phaser.Scene, cleanup: () => void) {
  const { SHUTDOWN, DESTROY } = Phaser.Scenes.Events
  function finish() {
    scene.events.off(SHUTDOWN, finish)
    scene.events.off(DESTROY, finish)
    cleanup()
  }
  scene.events.once(SHUTDOWN, finish)
  scene.events.once(DESTROY, finish)
}
