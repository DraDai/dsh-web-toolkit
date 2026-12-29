import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { effectiveUpdateState, isRunningState } from '../packages/updater/index.js'

const NOW = Date.parse('2026-12-29T08:00:00.000Z')

test('stale running state is expired and no longer blocks the UI', () => {
  const stale = { status: 'running', step: 'restarting', startedAt: '2026-12-28T18:19:52.862Z' }
  assert.equal(isRunningState(stale, NOW), false)
  assert.deepEqual(effectiveUpdateState(stale, NOW), { ...stale, status: 'expired' })
})

test('fresh running state stays running within the ten minute window', () => {
  const fresh = { status: 'running', step: 'installing', startedAt: new Date(NOW - 60_000).toISOString() }
  assert.equal(isRunningState(fresh, NOW), true)
  assert.equal(effectiveUpdateState(fresh, NOW), fresh)
})

test('done, failed and missing states are returned unchanged', () => {
  for (const status of ['done', 'failed']) {
    const state = { status, startedAt: '2026-12-28T18:19:52.862Z' }
    assert.equal(effectiveUpdateState(state, NOW), state)
  }
  assert.equal(effectiveUpdateState(null, NOW), null)
  assert.equal(effectiveUpdateState(undefined, NOW), undefined)
})

test('updater client starts polling from the server updateInProgress flag only', () => {
  const root = dirname(dirname(fileURLToPath(import.meta.url)))
  const client = readFileSync(join(root, 'packages', 'updater', 'client.js'), 'utf8')
  assert.match(client, /if \(data\.updateInProgress\) \{/)
  assert.doesNotMatch(client, /data\.state\?\.status === 'running'/)
})