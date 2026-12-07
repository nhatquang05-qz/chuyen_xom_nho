import Phaser from 'phaser'
import { onSceneExit } from '../core/sceneLifetime'

const bindings = {
  up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D',
  run: 'SHIFT', interact: 'E', space: 'SPACE', escape: 'ESC', debug: 'F2',
  previewToggle: 'F3', previewNext: 'F4',
  one: 'ONE', two: 'TWO', three: 'THREE', four: 'FOUR', five: 'FIVE',
  six: 'SIX', seven: 'SEVEN', eight: 'EIGHT', nine: 'NINE', zero: 'ZERO',
}
type Action = keyof typeof bindings

export class InputManager {
  enabled = true
  movementEnabled = true
  private keys: Record<Action, Phaser.Input.Keyboard.Key>
  private downEdges = new Set<Action>()
  private upEdges = new Set<Action>()
  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard!
    this.keys = keyboard.addKeys(bindings, false) as typeof this.keys
    const captures = Object.values(this.keys).map(key => key.keyCode)
    keyboard.addCapture(captures)
    for (const action of Object.keys(bindings) as Action[]) {
      this.keys[action].on('down', () => this.downEdges.add(action))
      this.keys[action].on('up', () => this.upEdges.add(action))
    }
    const clearEdges = () => { this.downEdges.clear(); this.upEdges.clear() }
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, clearEdges)
    const manager = keyboard.manager
    onSceneExit(scene, () => {
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, clearEdges)
      manager.removeCapture(captures)
      // The scene keyboard plugin destroys its owned keys and their listeners.
    })
  }
  held(action: Action) { return this.enabled && this.keys[action].isDown }
  pressed(action: Action) { return this.enabled && this.downEdges.has(action) }
  released(action: Action) { return this.enabled && this.upEdges.has(action) }
}
