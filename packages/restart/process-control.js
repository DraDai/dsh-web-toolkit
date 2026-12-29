/** Restart and stop planning for the DSH Web host process. */
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'

export const SELF_RESPAWN_HELPER = readFileSync(new URL('./respawn-helper.js', import.meta.url), 'utf8')

/** Name a systemd unit from a /proc/self/cgroup file, preferring the innermost non-user unit. */
export function unitNameFromCgroup(text) {
  let unit = null
  for (const line of String(text ?? '').split('\n')) {
    const segments = line.trim().split('/').filter(Boolean)
    for (const segment of segments) {
      if (!segment.endsWith('.service') || segment.startsWith('user@')) continue
      if (/^[A-Za-z0-9_.@-]+\.service$/.test(segment)) unit = segment
    }
  }
  return unit
}

function readOverrides(env) {
  const rawMode = env.DSH_WEB_TOOLKIT_MODE || env.DSH_WEB_RESTART_MODE
  const forced = rawMode === 'systemd' || rawMode === 'self' ? rawMode : null
  const rawUnit = env.DSH_WEB_TOOLKIT_SERVICE || env.DSH_WEB_RESTART_SERVICE
  const configuredUnit = typeof rawUnit === 'string' && rawUnit.trim() !== '' ? rawUnit.trim() : null
  return { forced, configuredUnit }
}

function detectService({ env, cgroupText }) {
  const { forced, configuredUnit } = readOverrides(env)
  const detectedUnit = configuredUnit ?? unitNameFromCgroup(cgroupText)
  const systemd = forced === 'systemd'
    || (forced === null && Boolean(env.INVOCATION_ID) && detectedUnit !== null)
  return { systemd, unit: detectedUnit ?? 'dsh-web.service' }
}

export function resolveRestartPlan({
  env = process.env,
  cgroupText = '',
  pid = process.pid,
  argv = process.argv,
  execPath = process.execPath,
  cwd = process.cwd(),
} = {}) {
  const { systemd, unit } = detectService({ env, cgroupText })
  if (systemd) {
    return {
      mode: 'systemd',
      unit,
      command: 'systemctl',
      args: ['--user', '--no-block', 'restart', unit],
      cwd,
      env,
    }
  }
  return {
    mode: 'self',
    command: execPath,
    args: ['-e', SELF_RESPAWN_HELPER, String(pid), execPath, ...argv.slice(1)],
    cwd,
    env,
  }
}

export function resolveStopPlan({
  env = process.env,
  cgroupText = '',
  cwd = process.cwd(),
} = {}) {
  const { systemd, unit } = detectService({ env, cgroupText })
  if (systemd) {
    return {
      mode: 'systemd',
      unit,
      command: 'systemctl',
      args: ['--user', '--no-block', 'stop', unit],
      cwd,
      env,
    }
  }
  return { mode: 'self', cwd, env }
}

/** Launch the selected process-control command detached from this request. */
export function launchDetached(plan, { spawnImpl = spawn } = {}) {
  const child = spawnImpl(plan.command, plan.args, {
    cwd: plan.cwd,
    env: plan.env,
    detached: true,
    stdio: plan.mode === 'self' ? 'inherit' : 'ignore',
  })
  child.on('error', (error) => {
    console.error(`[dsh-web-toolkit] failed to start ${plan.command}:`, error)
  })
  child.unref()
  return child
}
