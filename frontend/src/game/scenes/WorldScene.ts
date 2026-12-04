import Phaser from 'phaser'
import { maps, type MapId } from '../data/maps'
import { onEvent, signal } from '../events/EventBus'

export class WorldScene extends Phaser.Scene {
  constructor() { super('World') }

  create({ mapId }: { mapId: MapId }) {
    const map = maps[mapId]
    this.cameras.main.setBackgroundColor(map.groundColor)
    const grid = this.add.graphics().lineStyle(1, 0x577847, 0.35)
    for (let x = 0; x < 640; x += map.tileSize) grid.lineBetween(x, 0, x, 360)
    for (let y = 0; y < 360; y += map.tileSize) grid.lineBetween(0, y, 640, y)
    const marker = this.add.rectangle(320, 176, 16, 16, 0xbb6047)
    this.tweens.add({ targets: marker, y: 168, duration: 850, yoyo: true, repeat: -1 })
    this.add.text(320, 204, map.label, { fontFamily: 'monospace', fontSize: '14px', color: '#223f31' }).setOrigin(0.5)
    const unsubscribe = onEvent('open-menu', () => this.scene.start('MainMenu'))
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe)
    signal('world')
  }
}
