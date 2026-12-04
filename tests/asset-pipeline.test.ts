import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { AssetRegistry, assetRegistry, resolveAssetUrl } from '../frontend/src/game/assets/AssetRegistry'
import { buildDirectionalAnimations, getAnimationKey } from '../frontend/src/game/assets/AnimationRegistry'
import { collectMapAssetKeys } from '../frontend/src/game/assets/AssetManager'
import { validateAllMaps, validateMap } from '../frontend/src/game/managers/MapValidator'
import { extractTiledObjects, inspectTiledJson, type TiledMapRaw } from '../frontend/src/game/renderers/TiledMapRenderer'
import { maps } from '../frontend/src/game/data/maps'
import type { WorldMap } from '../frontend/src/game/types/world'

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath)
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${filePath} must be a valid PNG`)
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

test('AssetRegistry validates keys, detects duplicates, and resolves subpath URLs', () => {
  assert.equal(assetRegistry.validateAll().length, 0)
  assert.equal(resolveAssetUrl('test/test_tree_chuoi.png', '/'), '/assets/test/test_tree_chuoi.png')
  assert.equal(resolveAssetUrl('test/test_tree_chuoi.png', '/chuyen-xom-nho/'), '/chuyen-xom-nho/assets/test/test_tree_chuoi.png')
  assert.equal(resolveAssetUrl('/assets/test/test_tree_chuoi.png', '/subpath'), '/subpath/assets/test/test_tree_chuoi.png')

  const reg = new AssetRegistry()
  reg.register({
    key: 'tree_chuoi',
    path: 'trees/tree_chuoi.png',
    type: 'image',
    group: 'map',
    category: 'trees',
    mapIds: ['yard'],
  })

  // Duplicate key rejected
  assert.throws(() => {
    reg.register({
      key: 'tree_chuoi',
      path: 'trees/tree_chuoi_alt.png',
      type: 'image',
      group: 'map',
      category: 'trees',
    })
  }, /Duplicate asset key/)

  // Invalid key / spaces / traversal rejected
  assert.throws(() => {
    reg.register({
      key: 'Bad Key',
      path: 'trees/bad.png',
      type: 'image',
      group: 'map',
      category: 'trees',
    })
  }, /Invalid asset/)

  assert.throws(() => {
    reg.register({
      key: 'bad_path',
      path: '../secret.png',
      type: 'image',
      group: 'map',
      category: 'trees',
    })
  }, /Invalid asset/)

  // Spritesheet requires positive frame dimensions
  assert.throws(() => {
    reg.register({
      key: 'player_walk',
      path: 'characters/player/player_walk.png',
      type: 'spritesheet',
      group: 'shared',
      category: 'characters',
    })
  }, /frameWidth/)

  // Atlas requires atlasPath
  assert.throws(() => {
    reg.register({
      key: 'village_atlas',
      path: 'decorations/village_atlas.png',
      type: 'atlas',
      group: 'map',
      category: 'decorations',
    })
  }, /atlasPath/)
})

test('AnimationRegistry builds 4-direction animations in down/left/right/up row order', () => {
  const walkAnims = buildDirectionalAnimations('player', {
    action: 'walk',
    framesPerRow: 4,
    frameRate: 8,
    repeat: -1,
  })
  assert.equal(walkAnims.length, 4)
  assert.deepEqual(
    walkAnims.map(a => ({ key: a.key, dir: a.direction, start: a.startFrame, end: a.endFrame })),
    [
      { key: getAnimationKey('player', 'walk', 'down'), dir: 'down', start: 0, end: 3 },
      { key: getAnimationKey('player', 'walk', 'left'), dir: 'left', start: 4, end: 7 },
      { key: getAnimationKey('player', 'walk', 'right'), dir: 'right', start: 8, end: 11 },
      { key: getAnimationKey('player', 'walk', 'up'), dir: 'up', start: 12, end: 15 },
    ],
  )
})

test('All registered maps pass MapValidator and collect expected asset dependencies', () => {
  const report = validateAllMaps(maps, assetRegistry)
  assert.equal(report.valid, true, `Map validation errors: ${report.errors.map(e => e.message).join('; ')}`)
  assert.equal(report.errors.length, 0)

  // Yard and canal remain placeholder and keep exact original dimensions for save compatibility
  assert.equal(maps.yard.surface.kind, 'placeholder')
  assert.equal(maps.yard.width, 1024)
  assert.equal(maps.yard.height, 768)
  assert.equal(maps.canal.surface.kind, 'placeholder')
  assert.equal(maps.canal.width, 768)
  assert.equal(maps.canal.height, 512)

  // Demo maps collect their map-specific asset keys
  assert.deepEqual(
    collectMapAssetKeys(maps.demo_background, assetRegistry).sort(),
    ['test_bg_background', 'test_bg_foreground'],
  )
  assert.deepEqual(
    collectMapAssetKeys(maps.demo_tiled, assetRegistry).sort(),
    ['test_tiled_map', 'test_tileset'],
  )
  assert.deepEqual(
    collectMapAssetKeys(maps.demo_hybrid, assetRegistry).sort(),
    ['test_hybrid_bg', 'test_hybrid_fg', 'test_post_sign', 'test_tree_chuoi'],
  )
})

test('MapValidator catches invalid dimensions, missing assets, bad spawns, broken portals, and duplicate object IDs', () => {
  const brokenMap: WorldMap = {
    id: 'broken_map',
    name: 'Broken',
    width: -10,
    height: 0,
    surface: { kind: 'background', image: 'nonexistent_bg' },
    spawns: {
      entry: { x: 999, y: 999 },
      trapped: { x: 20, y: 20 },
    },
    collisions: [
      { x: 10, y: 10, width: 30, height: 30 },
      { x: 0, y: 0, width: -5, height: 10 },
    ],
    decorations: [],
    objects: [
      { id: 'dup_obj', assetKey: 'missing_tree', kind: 'static', x: 50, y: 50 },
      { id: 'dup_obj', assetKey: 'test_tree_chuoi', kind: 'static', x: 80, y: 80 },
    ],
    interactions: [],
    portals: [
      { x: 0, y: 0, width: 20, height: 20, mapId: 'unknown_map', spawn: 'entry' },
      { x: 0, y: 0, width: 20, height: 20, mapId: 'yard', spawn: 'missing_spawn' },
    ],
  }

  const report = validateMap(brokenMap, { ...maps, broken_map: brokenMap }, assetRegistry)
  assert.equal(report.valid, false)
  const codes = new Set(report.errors.map(e => e.code))
  assert(codes.has('INVALID_MAP_DIMENSIONS'))
  assert(codes.has('MISSING_ASSET_KEY'))
  assert(codes.has('SPAWN_OUT_OF_BOUNDS'))
  assert(codes.has('SPAWN_INSIDE_COLLISION'))
  assert(codes.has('INVALID_COLLISION_RECT'))
  assert(codes.has('DUPLICATE_OBJECT_ID'))
  assert(codes.has('BROKEN_PORTAL_TARGET'))
  assert(codes.has('BROKEN_PORTAL_SPAWN'))
})

test('Test PNG fixtures and Tiled JSON fixture match expected dimensions and layer conventions', () => {
  const testDir = path.resolve('frontend/public/assets/test')
  assert.deepEqual(readPngDimensions(path.join(testDir, 'test_bg_background.png')), { width: 640, height: 360 })
  assert.deepEqual(readPngDimensions(path.join(testDir, 'test_bg_foreground.png')), { width: 640, height: 360 })
  assert.deepEqual(readPngDimensions(path.join(testDir, 'test_tileset.png')), { width: 64, height: 16 })
  assert.deepEqual(readPngDimensions(path.join(testDir, 'test_hybrid_bg.png')), { width: 768, height: 512 })
  assert.deepEqual(readPngDimensions(path.join(testDir, 'test_hybrid_fg.png')), { width: 768, height: 512 })
  assert.deepEqual(readPngDimensions(path.join(testDir, 'test_tree_chuoi.png')), { width: 48, height: 64 })
  assert.deepEqual(readPngDimensions(path.join(testDir, 'test_post_sign.png')), { width: 16, height: 24 })

  const tiledRaw = JSON.parse(fs.readFileSync(path.join(testDir, 'test_tiled_map.json'), 'utf8')) as TiledMapRaw
  const inspected = inspectTiledJson(tiledRaw)
  assert.deepEqual(inspected.errors, [])
  assert.deepEqual(inspected.warnings, [])

  const extracted = extractTiledObjects(tiledRaw)
  assert.equal(extracted.collisions.length, 2)
  assert.deepEqual(extracted.spawns.entry, { x: 320, y: 192 })
  assert.equal(extracted.portals.length, 1)
  assert.equal(extracted.portals[0].mapId, 'yard')
  assert.equal(extracted.interactions.length, 1)
  assert.equal(extracted.interactions[0].id, 'demo-tiled-sign')

  // Unsupported Tiled features are flagged clearly
  const badTiled = inspectTiledJson({
    orientation: 'isometric',
    infinite: true,
    tilewidth: 32,
    tileheight: 32,
    tilesets: [{ source: 'external.tsx' }],
    layers: [{ name: 'ground', type: 'tilelayer', data: [0x80000001] }],
  })
  assert.equal(badTiled.errors.length, 3)
  assert.equal(badTiled.warnings.length, 2)
})
