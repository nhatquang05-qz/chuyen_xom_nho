import type Phaser from 'phaser'

// One original, static placeholder illustration drawn on the Phaser canvas.
export function drawVillage(scene: Phaser.Scene) {
  const g = scene.add.graphics()
  function block(x: number, y: number, w: number, h: number, color: number) {
    g.fillStyle(color).fillRect(x, y, w, h)
  }
  block(0, 0, 640, 360, 0xa9d7cf)
  block(0, 100, 640, 52, 0xc1dfc4)
  block(0, 152, 640, 32, 0xe3e5b7)
  block(475, 36, 32, 40, 0xffe2a2)
  block(471, 42, 40, 28, 0xffe2a2)
  for (const [x, y, w] of [[54, 50, 62], [154, 28, 36], [323, 72, 52], [526, 88, 64]]) {
    block(x, y, w, 7, 0xfaf0cc)
    block(x + 11, y - 5, w - 22, 6, 0xfaf0cc)
  }
  for (let x = 0; x < 640; x += 8) {
    const top = 155 + 8 * Math.round(Math.sin(x / 45) + Math.cos(x / 27))
    block(x, top, 8, 192 - top, 0x83ad8b)
    const near = 172 + 4 * Math.round(Math.sin(x / 13))
    block(x, near, 8, 192 - near, 0x65987b)
  }
  block(0, 190, 640, 170, 0xc7cf7a)
  // Field boundaries and canal follow the same terraced perspective.
  for (let y = 192; y < 360; y += 4) {
    const depth = y - 192
    const bend = Math.round((430 + Math.sin(depth / 38) * depth * 0.8) / 4) * 4
    const width = 12 + depth * 0.85
    block(bend, y, width, 4, 0x89bdb0)
    block(bend - 5, y, 6, 4, 0x75945c)
    block(bend + Math.floor(width), y, 8, 4, 0x9caa67)
    if (depth % 16 === 0) block(bend + 7, y, width / 2, 2, 0xc4d9bb)
    const path = Math.round((205 - depth * 0.78) / 4) * 4
    block(path, y, 12 + depth / 4, 4, 0xe3c48a)
    if (depth % 20 === 0) block(0, y, path, 3, 0x99b66a)
  }
  // Timber house, tiled roof and shaded veranda.
  block(208, 156, 96, 42, 0xc99159)
  block(219, 169, 16, 29, 0x684e3d)
  block(268, 169, 19, 16, 0x6e6147)
  block(275, 169, 3, 16, 0xc99159)
  for (let i = 0; i < 9; i++) {
    block(221 - i * 3, 127 + i * 4, 72 + i * 6, 4, i % 3 ? 0xb96749 : 0xcd8055)
  }
  block(195, 163, 125, 4, 0x82553e)
  block(307, 167, 4, 31, 0x865c42)
  block(203, 198, 113, 4, 0xa38956)
  function palm(x: number, y: number, height: number) {
    for (let i = 0; i < height; i += 4) {
      block(x + Math.floor(i / 16) * 2, y + i, 5, 4, 0x866d49)
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const offset = Math.round((i - 3) ** 2 / 4)
        block(x + side * i * 4, y - 8 + offset * 2, 6, 8, 0x497e58)
        block(x + side * i * 3, y + i * 2, 5, 7, 0x629255)
      }
    }
  }
  palm(174, 114, 84)
  palm(338, 141, 62)
  for (let i = 0; i < 22; i++) {
    const x = (i * 71) % 274
    const y = 218 + (i * 37) % 139
    block(x, y, 3, 5, 0x94a45c)
    block(x + 3, y - 2, 2, 5, 0x94a45c)
  }
}
