import test from 'node:test'
import assert from 'node:assert/strict'
import { runUpdate } from '../packages/updater/lib/updater.js'

const TOOLKIT_ROWS = [
  '# == @dradai/dsh-web-toolkit',
  '- id: web-close',
  "  name: '@dradai/dsh-web-toolkit-close'",
  '- id: web-restart',
  "  name: '@dradai/dsh-web-toolkit'",
  '- id: web-updater',
  "  name: '@dradai/dsh-web-toolkit'",
].join('\n')

function makeDeps({ target = '0.4.0-rc.1' } = {}) {
  const files = new Map()
  const commands = []
  const dump = [
    '# == @deepseek-ai/dsh-base',
    '- id: hmr',
    "  name: '@deepseek-ai/dsh-hmr'",
    TOOLKIT_ROWS,
    '# == dsh-better-sidebar',
    '- id: better-sidebar',
    '  name: dsh-better-sidebar',
    '# == demo-incompatible',
    '- id: demo-incompatible',
    '  name: demo-incompatible',
  ].join('\n')
  files.set('/profile/cordis.patch.yml', '- id: compact\n  disabled: false\n')
  files.set('/profile/package.json', JSON.stringify({ dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', '@dradai/dsh-web-toolkit', 'dsh-better-sidebar', 'demo-incompatible'] } } }))
  files.set('/profile/node_modules/@dradai/dsh-web-toolkit/package.json', JSON.stringify({ name: '@dradai/dsh-web-toolkit', engines: { dsh: '^0.3.0-rc.2 || ^0.4.0-rc.1' } }))
  files.set('/profile/node_modules/dsh-better-sidebar/package.json', JSON.stringify({ name: 'dsh-better-sidebar', engines: { dsh: '^0.3.0-rc.2 || ^0.4.0-rc.1' } }))
  files.set('/profile/node_modules/demo-incompatible/package.json', JSON.stringify({ name: 'demo-incompatible', engines: { dsh: '^0.3.0-rc.2' } }))
  const deps = {
    log: () => {},
    sleep: async () => {},
    now: () => '2026-12-29T00:00:00.000Z',
    mkdir: async () => {},
    readFile: async (p) => files.get(p) ?? null,
    writeFile: async (p, c) => { files.set(p, c) },
    copyFile: async (from, to) => { files.set(to, files.get(from)) },
    runCommand: async (cmd, args) => {
      commands.push([cmd, ...args])
      if (args.includes('--dump-config')) return { code: 0, stdout: dump, stderr: '' }
      return { code: 0, stdout: '', stderr: '' }
    },
    launchRestart: () => {},
    fetchStatus: async () => ({ ok: true, version: target }),
    cliVersion: async () => target,
    resolveManifest: (name) => `/profile/node_modules/${name}/package.json`,
  }
  return { deps, files, commands }
}

const CONTEXT = {
  targetVersion: '0.4.0-rc.1', currentVersion: '0.3.0-rc.2',
  profileDir: '/profile', profileName: 'web', cliPackageDir: '/cli/node_modules/@deepseek-ai/dsh',
  dshHome: '/home', stateFile: '/home/state.json', backupsDir: '/home/backups/1',
  port: 8080, pluginDir: '/plugin', startArgs: [],
}

test('runUpdate never disables the toolkit bundle and re-enables compatible plugins', async () => {
  const { deps, files, commands } = makeDeps()
  await runUpdate(CONTEXT, deps)
  const state = JSON.parse(files.get('/home/state.json'))
  assert.equal(state.status, 'done')
  assert.equal(state.to, '0.4.0-rc.1')
  assert.deepEqual(state.enabled, ['dsh-better-sidebar'])
  assert.equal(state.skipped.length, 1)
  assert.equal(state.skipped[0].name, 'demo-incompatible')
  const finalPatch = files.get('/profile/cordis.patch.yml')
  assert.ok(finalPatch.startsWith('- id: compact\n  disabled: false\n'))
  assert.equal(finalPatch.includes('- id: web-close'), false)
  assert.equal(finalPatch.includes('- id: web-restart'), false)
  assert.equal(finalPatch.includes('- id: web-updater'), false)
  assert.equal(finalPatch.includes('dsh-better-sidebar'), false)
  assert.equal(finalPatch.includes('# dsh-web-updater:disabled demo-incompatible'), true)
  assert.ok(commands.some(c => c[0] === 'npm' && c.includes('@deepseek-ai/dsh@0.4.0-rc.1')))
})

test('runUpdate restores patch and reports failure when install fails', async () => {
  const { deps, files } = makeDeps()
  deps.runCommand = async (cmd, args) => {
    if (args.includes('--dump-config')) return { code: 0, stdout: '# == demo-incompatible\n- id: demo-incompatible\n  name: demo-incompatible\n', stderr: '' }
    if (cmd === 'npm') return { code: 1, stdout: '', stderr: 'ENOTFOUND' }
    return { code: 0, stdout: '', stderr: '' }
  }
  await runUpdate(CONTEXT, deps)
  const state = JSON.parse(files.get('/home/state.json'))
  assert.equal(state.status, 'failed')
  assert.equal(files.get('/profile/cordis.patch.yml'), '- id: compact\n  disabled: false\n')
})

test('runUpdate re-enables compatible component rows individually and leaves incompatible ones disabled', async () => {
  const { deps, files } = makeDeps()
  deps.runCommand = async (cmd, args) => {
    if (args.includes('--dump-config')) return { code: 0, stdout: [
      '# == @deepseek-ai/dsh-base',
      '- id: hmr',
      '  name: @deepseek-ai/dsh-hmr',
      TOOLKIT_ROWS,
      '# == dsh-better-sidebar',
      '- id: better-sidebar',
      '  name: dsh-better-sidebar',
      '- id: better-sidebar-menu',
      '  name: dsh-better-sidebar',
      '# == demo-incompatible',
      '- id: demo-incompatible',
      '  name: demo-incompatible',
    ].join('\n'), stderr: '' }
    return { code: 0, stdout: '', stderr: '' }
  }
  await runUpdate(CONTEXT, deps)
  const state = JSON.parse(files.get('/home/state.json'))
  assert.deepEqual(state.enabled, ['dsh-better-sidebar', 'dsh-better-sidebar'])
  assert.equal(state.skipped[0].name, 'demo-incompatible')
  const patch = files.get('/profile/cordis.patch.yml')
  assert.equal(patch.includes('better-sidebar'), false)
  assert.equal(patch.includes('# dsh-web-updater:disabled demo-incompatible'), true)
})