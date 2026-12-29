import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const rootPkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

test('root bundle depends on three distinct component packages', () => {
  const names = ['@dradai/dsh-web-toolkit-close', '@dradai/dsh-web-toolkit-restart', '@dradai/dsh-web-toolkit-updater']
  const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')
  for (const name of names) {
    assert.equal(typeof rootPkg.dependencies[name], 'string')
    assert.match(rootPkg.dependencies[name], /^file:\.\/packages\//)
    assert.ok(patch.includes("'" + name + "'"))
  }
  assert.equal(rootPkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(rootPkg.dsh.client, undefined)
})

test('each component package has distinct locale, icon, client id and dsh.client', () => {
  const dirs = ['close', 'restart', 'updater']
  const titles = { zh: new Set(), en: new Set() }
  const descriptions = { zh: new Set(), en: new Set() }
  const icons = new Set()
  const clientIds = new Set()
  for (const dir of dirs) {
    const pkgDir = join(root, 'packages', dir)
    const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
    assert.equal(pkg.dsh.client.platform, 'web')
    assert.deepEqual(pkg.dsh.client.inject, ['@deepseek-ai/dsh-client-locale'])
    assert.equal(pkg.exports['./client'], './client.js')
    assert.ok(existsSync(join(pkgDir, pkg.exports['./client'])))
    assert.ok(existsSync(join(pkgDir, pkg.exports['.'])))
    assert.equal(pkg.engines.dsh, rootPkg.engines.dsh)
    const icon = readFileSync(join(pkgDir, pkg.exports['./icon']), 'utf8')
    icons.add(icon)
    const client = readFileSync(join(pkgDir, pkg.exports['./client']), 'utf8')
    const idMatch = client.match(/id: '([^']+)'/)
    assert.equal(idMatch?.[1], pkg.name)
    clientIds.add(idMatch[1])
    for (const lang of ['zh', 'en']) {
      const meta = JSON.parse(readFileSync(join(pkgDir, 'locale', lang + '.json'), 'utf8')).meta
      assert.ok(meta.title.length > 0)
      assert.ok(meta.description.length > 0)
      titles[lang].add(meta.title)
      descriptions[lang].add(meta.description)
    }
  }
  assert.equal(titles.zh.size, dirs.length)
  assert.equal(titles.en.size, dirs.length)
  assert.equal(descriptions.zh.size, dirs.length)
  assert.equal(descriptions.en.size, dirs.length)
  assert.equal(icons.size, dirs.length)
  assert.equal(clientIds.size, dirs.length)
})
