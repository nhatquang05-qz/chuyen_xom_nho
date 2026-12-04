import test from 'node:test'
import assert from 'node:assert/strict'
import { sessions } from '../frontend/src/game/state/GameSessionManager'
import { GameStateStore } from '../frontend/src/game/state/GameStateStore'
import { newSnapshot } from '../frontend/src/game/state/schema'
import { maps } from '../frontend/src/game/data/maps'

test('new session uses map entry and independent defaults', () => {
  const s = newSnapshot()
  assert.deepEqual(s.player, { playerId: 'player', name: 'Bé', mapId: maps.yard.id, position: maps.yard.spawns.entry,
    facingDirection: 'down', money: 0, energy: 100, maxEnergy: 100 })
  assert.deepEqual(s.time, { day: 1, hour: 6, minute: 0 })
  assert.deepEqual(s.inventory, { slots: [], capacity: 24, selectedSlot: 0 })
  assert.equal(s.metadata.revision, 0)
  assert.notEqual(s.metadata.saveId, newSnapshot().metadata.saveId)
  s.player.position.x = -1
  assert.notEqual(maps.yard.spawns.entry.x, -1)
})

test('invalid and unchanged actions preserve revision and subscriptions', () => {
  const store = new GameStateStore(newSnapshot())
  const initial = store.snapshot()
  let changes = 0
  const off = store.subscribe(() => changes++)
  for (const bad of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(store.addMoney(bad), false)
    assert.equal(store.spendMoney(bad), false)
  }
  assert.equal(store.spendMoney(1), false)
  for (const bad of [-1, 101, NaN, Infinity]) assert.equal(store.setEnergy(bad), false)
  for (const bad of [{ day: 0, hour: 1, minute: 0 }, { day: 1, hour: 24, minute: 0 }, { day: 1, hour: 0, minute: 60 }]) {
    assert.equal(store.setGameTime(bad), false)
  }
  assert.equal(store.setEnergy(100), false)
  assert.equal(store.setSelectedSlot(24), false)
  assert.equal(store.updateSettings({ master: Infinity }), false)
  assert.equal(store.updateSettings({ music: -1 }), false)
  assert.equal(store.updatePlayerLocation('yard', { x: NaN, y: 1 }, 'up'), false)
  assert.deepEqual(store.snapshot(), initial)
  assert.equal(changes, 0)
  assert(store.addMoney(10)); assert(store.spendMoney(10)); assert(store.setEnergy(0))
  assert(store.setSelectedSlot(23)); assert(store.setGameTime({ day: 2, hour: 23, minute: 59 }))
  assert(store.updateSettings({ ambient: 0 }))
  assert.equal(store.getMetadata().revision, 6)
  assert.equal(changes, 6)
  off()
  assert(store.setPlayerName('An'))
  assert.equal(changes, 6)
})

test('session lifecycle, object and JSON restore, map IDs and isolation', () => {
  const store = sessions.createNewGame()!
  const hud = store.getHud()
  store.updatePlayerLocation('canal', { x: 194, y: 248 }, 'left')
  assert.notEqual(hud, store.getHud())
  const nextHud = store.getHud()
  store.updatePlayerLocation('canal', { x: 188, y: 248 }, 'left')
  assert.equal(nextHud, store.getHud())
  store.setMapObjectState('yard', 'interacted', 'sign', true)
  store.setMapObjectState('canal', 'interacted', 'sign', false)
  store.setWorldFlag('visited', true)
  const s = sessions.exportSnapshot()!
  const json = sessions.serialize()
  s.world.maps.yard.interacted.sign = false
  assert.equal(store.snapshot().world.maps.yard.interacted.sign, true)
  assert.equal(sessions.createNewGame(), null)
  assert.equal(sessions.resetSession(false), false)
  assert(sessions.resetSession(true))
  assert.equal(sessions.exportSnapshot(), null)
  const restored = sessions.restoreSnapshot(json)
  assert.deepEqual(restored.snapshot(), JSON.parse(json))
  assert.equal(sessions.restoreSnapshot(JSON.parse(json)), restored)
  assert.equal(sessions.restoreSnapshot(s).snapshot().world.maps.yard.interacted.sign, false)
  assert(sessions.createNewGame(true))
  assert.deepEqual(sessions.continueGame()?.position, maps.yard.spawns.entry)
  sessions.resetSession(true)
})

test('invalid restore leaves the current session intact', () => {
  const store = sessions.createNewGame()!
  const s = store.snapshot()
  for (const bad of [null, '{', {}, { ...s, metadata: { ...s.metadata, schemaVersion: 2 } },
    { ...s, player: { ...s.player, energy: 101 } }, { ...s, settings: { ...s.settings, master: NaN } },
    { ...s, inventory: { ...s.inventory, selectedSlot: 24 } },
    { ...s, progress: { ...s.progress, achievements: [() => 1] } },
    { ...s, world: { flags: {}, maps: { yard: 10 } } }]) {
    assert.throws(() => sessions.restoreSnapshot(bad))
    assert.equal(sessions.getCurrentSession(), store)
    assert.deepEqual(store.snapshot(), s)
  }
  sessions.resetSession(true)
})
