import assert from 'node:assert/strict'
import test from 'node:test'
import { Readable } from 'node:stream'
import { applyClose } from '../packages/close/index.js'
import { applyRestart } from '../packages/restart/index.js'

const OWNER = { principal: { kind: 'owner' } }
const GUEST = { principal: { kind: 'user' } }

function setup(apply, deps) {
  const routes = new Map()
  const ctx = {
    webServer: {
      register(route) {
        routes.set(route.path, route)
        return () => routes.delete(route.path)
      },
    },
    effect(fn) { return fn() },
  }
  apply(ctx, deps)
  return routes
}

function request(method, body = '', headers = { 'content-type': 'application/json' }) {
  const stream = Readable.from(body ? [Buffer.from(body)] : [])
  stream.method = method
  stream.headers = headers
  return stream
}

function response() {
  return {
    statusCode: 0,
    headers: {},
    body: null,
    setHeader(name, value) { this.headers[name] = value },
    end(chunk = '') { this.body = chunk },
  }
}

const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms))

test('close status requires owner and returns boot identity to owner', async () => {
  const routes = setup(applyClose, { resolvePlan: () => ({ mode: 'self' }), exit: () => {}, launch: () => {}, delay: 0 })
  const status = routes.get('/api/dsh-web-close/status')
  assert.ok(status)
  const forbidden = response()
  await status.handler(request('GET'), forbidden, GUEST)
  assert.equal(forbidden.statusCode, 403)
  const ok = response()
  await status.handler(request('GET'), ok, OWNER)
  assert.equal(ok.statusCode, 200)
  const payload = JSON.parse(ok.body)
  assert.equal(payload.ok, true)
  assert.equal(typeof payload.bootId, 'string')
})

test('close POST validates JSON, exits in self mode, and ignores duplicates while pending', async () => {
  let exits = 0
  const routes = setup(applyClose, { resolvePlan: () => ({ mode: 'self' }), exit: () => { exits += 1 }, launch: () => {}, delay: 20 })
  const close = routes.get('/api/dsh-web-close/close')
  const wrongType = response()
  await close.handler(request('POST', '{}', { 'content-type': 'text/plain' }), wrongType, OWNER)
  assert.equal(wrongType.statusCode, 415)
  const forbidden = response()
  await close.handler(request('POST', '{}'), forbidden, GUEST)
  assert.equal(forbidden.statusCode, 403)
  const first = response()
  await close.handler(request('POST', '{}'), first, OWNER)
  assert.equal(first.statusCode, 202)
  assert.equal(JSON.parse(first.body).mode, 'self')
  const second = response()
  await close.handler(request('POST', '{}'), second, OWNER)
  assert.equal(second.statusCode, 202)
  assert.equal(JSON.parse(second.body).alreadyScheduled, true)
  await wait(40)
  assert.equal(exits, 1)
})

test('close POST launches systemctl stop in systemd mode without exiting the process', async () => {
  let exits = 0
  const launches = []
  const plan = { mode: 'systemd', command: 'systemctl', args: ['--user', '--no-block', 'stop', 'dsh-web.service'] }
  const routes = setup(applyClose, { resolvePlan: () => plan, exit: () => { exits += 1 }, launch: (value) => launches.push(value), delay: 0 })
  const close = routes.get('/api/dsh-web-close/close')
  const res = response()
  await close.handler(request('POST', '{}'), res, OWNER)
  assert.equal(res.statusCode, 202)
  await wait(15)
  assert.equal(exits, 0)
  assert.equal(launches.length, 1)
  assert.equal(launches[0], plan)
})

test('restart POST launches the plan and exits only in self mode', async () => {
  const launches = []
  let exits = 0
  const plan = { mode: 'self', command: '/usr/bin/node', args: ['-e', 'x'] }
  const routes = setup(applyRestart, {
    resolvePlan: () => plan,
    launch: (value) => launches.push(value),
    exit: () => { exits += 1 },
    delay: 0,
    selfExitDelay: 0,
  })
  const restart = routes.get('/api/dsh-web-restart/restart')
  const res = response()
  await restart.handler(request('POST', '{}'), res, OWNER)
  assert.equal(res.statusCode, 202)
  await wait(20)
  assert.equal(launches.length, 1)
  assert.equal(exits, 1)
  const status = routes.get('/api/dsh-web-restart/status')
  const statusRes = response()
  await status.handler(request('GET'), statusRes, OWNER)
  assert.equal(statusRes.statusCode, 200)
  assert.equal(JSON.parse(statusRes.body).ok, true)
})