import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'

test('HTTP health, readiness failure, auth guard, parser and body limit', async () => {
  const server = createApp(async () => { throw Error('secret database credentials') }).listen(0)
  await new Promise<void>(resolve => server.once('listening', resolve))
  const address = server.address() as { port: number }
  const url = 'http://127.0.0.1:' + address.port
  try {
    const health = await fetch(url + '/api/health')
    assert.equal(health.status, 200); assert.deepEqual(await health.json(), { status: 'ok' })
    assert(health.headers.get('x-request-id'))
    const ready = await fetch(url + '/api/ready')
    assert.equal(ready.status, 503)
    assert.equal((await ready.json()).error.code, 'DATABASE_UNAVAILABLE')
    assert.equal((await fetch(url + '/api/v1/saves/0')).status, 401)
    assert.equal((await fetch(url + '/api/v1/saves/0', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 401)
    assert.equal((await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' })).status, 400)
    assert.equal((await fetch(url, { method: 'POST', body: '{}' })).status, 415)
    assert.equal((await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify('a'.repeat(1024 * 1024)) })).status, 413)
  } finally { await new Promise<void>(resolve => server.close(() => resolve())) }
})
