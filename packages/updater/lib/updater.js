/** Detached update orchestration. */
import { join } from 'node:path'
import { pluginCompatibility } from './compatibility.js'
import { buildDisableBlocks, packageNameOf, parseDumpConfig, rowsToDisable, stripDisableBlocks } from './patch.js'
import { resolvePackageManifest } from './paths.js'

export async function runUpdate(context, deps) {
  const {
    targetVersion, currentVersion, profileDir, profileName, cliPackageDir,
    stateFile, backupsDir,
  } = context
  const patchPath = join(profileDir, 'cordis.patch.yml')
  const packagePath = join(profileDir, 'package.json')
  const lockPath = join(profileDir, 'pnpm-lock.yaml')
  const backupDir = join(backupsDir, (deps.now?.() ?? new Date().toISOString()).replace(/[:.]/g, '-'))
  let originalPatch = ''
  let installStarted = false
  let currentPatch = ''

  const setState = (patch) => deps.writeFile(stateFile, JSON.stringify({
    from: currentVersion,
    to: targetVersion,
    startedAt: context.startedAt ?? deps.now?.() ?? new Date().toISOString(),
    ...patch,
  }))

  try {
    await setState({ status: 'running', step: 'backup' })
    await deps.mkdir(backupDir)
    originalPatch = (await deps.readFile(patchPath)) ?? ''
    await deps.copyFile(patchPath, join(backupDir, 'cordis.patch.yml'))
    const packageText = await deps.readFile(packagePath)
    if (packageText !== null) await deps.copyFile(packagePath, join(backupDir, 'package.json'))
    const lockText = await deps.readFile(lockPath)
    if (lockText !== null) await deps.copyFile(lockPath, join(backupDir, 'pnpm-lock.yaml'))

    await setState({ status: 'running', step: 'disabling' })
    const dump = await deps.runCommand('dsh', ['--profile', profileName, '--dump-config'])
    if (dump.code !== 0) throw new Error(`dump-config failed: ${dump.stderr || `exit ${dump.code}`}`)
    const rows = rowsToDisable(parseDumpConfig(dump.stdout))
    currentPatch = buildDisableBlocks(rows, originalPatch)
    await deps.writeFile(patchPath, currentPatch)
    await deps.sleep(600)

    await setState({ status: 'running', step: 'installing' })
    installStarted = true
    const install = await deps.runCommand('npm', ['install', '-g', `@deepseek-ai/dsh@${targetVersion}`, '--no-audit', '--no-fund'])
    if (install.code !== 0) throw new Error(`npm install failed: ${install.stderr || `exit ${install.code}`}`)

    await setState({ status: 'running', step: 'restarting' })
    await deps.launchRestart(context)
    let ready = false
    for (let attempt = 0; attempt < 120; attempt++) {
      await deps.sleep(1000)
      try {
        const installed = await deps.cliVersion()
        if (installed !== targetVersion) continue
        const status = await deps.fetchStatus()
        if (status?.ok) { ready = true; break }
      } catch {}
    }
    if (!ready) throw new Error('DSH Web did not come back on the target version')

    await setState({ status: 'running', step: 'reenabling' })
    const enabled = []
    const skipped = []
    for (const row of rows) {
      const label = row.name ?? row.bundle ?? row.id
      const manifestPath = deps.resolveManifest
        ? deps.resolveManifest(packageNameOf(label), profileDir, cliPackageDir)
        : resolvePackageManifest(packageNameOf(label), profileDir, cliPackageDir)
      const manifestText = manifestPath ? await deps.readFile(manifestPath) : null
      let manifest = null
      if (manifestText) {
        try { manifest = JSON.parse(manifestText) } catch {}
      }
      const compat = pluginCompatibility(manifest, targetVersion)
      if (!compat.compatible) {
        skipped.push({ name: label, requirement: compat.requirement, source: compat.source })
        continue
      }
      const without = stripDisableBlocks(currentPatch, { id: row.id })
      if (without === currentPatch) continue
      currentPatch = without
      await deps.writeFile(patchPath, currentPatch)
      await deps.sleep(300)
      enabled.push(label)
    }

    await setState({ status: 'done', step: 'done', enabled, skipped, finishedAt: deps.now?.() ?? new Date().toISOString() })
    return { status: 'done', enabled, skipped }
  } catch (error) {
    const reason = error?.message ?? String(error)
    try {
      await deps.writeFile(patchPath, originalPatch)
      if (installStarted) {
        await deps.runCommand('npm', ['install', '-g', `@deepseek-ai/dsh@${currentVersion}`, '--no-audit', '--no-fund'])
        await deps.launchRestart(context)
      }
    } catch (rollbackError) {
      deps.log?.(`[dsh-web-updater] rollback failed: ${rollbackError?.message ?? rollbackError}`)
    }
    await setState({ status: 'failed', step: 'failed', reason, finishedAt: deps.now?.() ?? new Date().toISOString() })
    return { status: 'failed', reason }
  }
}