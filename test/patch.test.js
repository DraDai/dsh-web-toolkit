import test from 'node:test'
import assert from 'node:assert/strict'
import { parseDumpConfig, rowsToDisable, buildDisableBlocks, stripDisableBlocks, hasDisabledOverride } from '../packages/updater/lib/patch.js'

const DUMP = [
  '# == @deepseek-ai/dsh-base',
  '- id: hmr',
  "  name: '@deepseek-ai/dsh-hmr'",
  '  disabled: false',
  '# == @deepseek-ai/dsh-web-app',
  '- id: ui-settings-general',
  "  name: '@deepseek-ai/dsh-client-ui-settings-general'",
  '# == @dradai/dsh-web-toolkit',
  '- id: web-close',
  "  name: '@dradai/dsh-web-toolkit'",
  '# == dsh-market, patched by /home/aowu/.dsh/profiles/web/cordis.patch.yml',
  '- id: dsh-market-panel',
  '  name: dsh-market',
  '  disabled: true',
  '# == /home/aowu/.dsh/profiles/web/cordis.patch.yml',
  '- id: alert-trigger',
  '  disabled: false',
  "  name: '@dradai/dsh-alert-trigger'",
  '# == dsh-better-sidebar',
  '- id: better-sidebar',
  '  name: dsh-better-sidebar',
].join('\n')

test('parseDumpConfig extracts bundle grouping and disabled state', () => {
  const rows = parseDumpConfig(DUMP)
  assert.equal(rows.length, 6)
  assert.equal(rows[0].bundle, '@deepseek-ai/dsh-base')
  assert.equal(rows[2].bundle, '@dradai/dsh-web-toolkit')
  assert.equal(rows[3].disabled, true)
  assert.equal(rows[4].bundle, null)
})

test('rowsToDisable skips core bundles, self rows and already-disabled rows', () => {
  const rows = rowsToDisable(parseDumpConfig(DUMP))
  assert.deepEqual(rows.map(r => r.id), ['better-sidebar'])
})

test('disable blocks are removable per bundle without touching user patch', () => {
  const original = '- id: compact\n  disabled: false\n'
  const rows = [
    { id: 'better-sidebar', bundle: 'dsh-better-sidebar' },
    { id: 'market-card', bundle: 'dsh-market' },
  ]
  const patched = buildDisableBlocks(rows, original)
  assert.equal(hasDisabledOverride(patched, 'better-sidebar'), true)
  const afterOnlySidebar = stripDisableBlocks(patched, 'dsh-better-sidebar')
  assert.equal(hasDisabledOverride(afterOnlySidebar, 'better-sidebar'), false)
  assert.equal(hasDisabledOverride(afterOnlySidebar, 'market-card'), true)
  assert.equal(stripDisableBlocks(afterOnlySidebar), original)
})

test('stripDisableBlocks removes one row and cleans orphan markers', () => {
  const original = '- id: compact\n  disabled: false\n'
  const rows = [
    { id: 'better-sidebar', bundle: 'dsh-better-sidebar' },
    { id: 'forge-panel', bundle: '@deepseek-ai/dsh-experimental-forge-bundle' },
  ]
  const patched = buildDisableBlocks(rows, original)
  const after = stripDisableBlocks(patched, { id: 'better-sidebar' })
  assert.equal(after.includes('better-sidebar'), false)
  assert.equal(after.includes('# dsh-web-updater:disabled @deepseek-ai/dsh-experimental-forge-bundle'), true)
  assert.equal(after.includes('- id: forge-panel\n  disabled: true'), true)
  const withOrphan = after + '# dsh-web-updater:disabled dsh-everforest\n'
  const cleaned = stripDisableBlocks(withOrphan, null)
  assert.equal(cleaned.includes('dsh-web-updater:disabled'), false)
  assert.equal(cleaned.includes('forge-panel'), false)
  assert.equal(cleaned.trim(), original.trim())
})

test('rowsToDisable never disables any component of the toolkit bundle itself', () => {
  const rows = parseDumpConfig([
    '# == @dradai/dsh-web-toolkit',
    '- id: web-close',
    "  name: '@dradai/dsh-web-toolkit'",
    '- id: web-restart',
    "  name: '@dradai/dsh-web-toolkit'",
    '- id: web-updater',
    "  name: '@dradai/dsh-web-toolkit'",
    '# == dsh-better-sidebar',
    '- id: better-sidebar',
    '  name: dsh-better-sidebar',
  ].join('\n'))
  assert.deepEqual(rowsToDisable(rows).map(r => r.id), ['better-sidebar'])
})