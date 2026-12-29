/** Host half of the restart component: owner-only status and restart routes. */
import { randomUUID } from 'node:crypto'
import { readCgroupText, sendJson, methodNotAllowed, requireOwner, readBody, requireJsonContentType } from './http.js'
import { resolveRestartPlan, launchDetached } from './process-control.js'

export const STATUS_PATH = '/api/dsh-web-restart/status'
export const RESTART_PATH = '/api/dsh-web-restart/restart'
const MAX_BODY_BYTES = 64 * 1024
const RESTART_DELAY_MS = 300
const SELF_EXIT_DELAY_MS = 150
const BOOT_ID = randomUUID()
const STARTED_AT = new Date().toISOString()

export function applyRestart(ctx, deps = {}) {
  const launch = deps.launch ?? launchDetached
  const exit = deps.exit ?? ((code) => process.exit(code))
  const delay = deps.delay ?? RESTART_DELAY_MS
  const selfExitDelay = deps.selfExitDelay ?? SELF_EXIT_DELAY_MS
  const resolvePlan = deps.resolvePlan ?? (() => resolveRestartPlan({ env: process.env, cgroupText: readCgroupText() }))
  let restartScheduled = false

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: STATUS_PATH,
    handler: (req, res, peer) => {
      if (!requireOwner(peer, res)) return
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        methodNotAllowed(res, 'GET, HEAD')
        return
      }
      const body = JSON.stringify({ ok: true, bootId: BOOT_ID, pid: process.pid, startedAt: STARTED_AT })
      res.statusCode = 200
      res.setHeader('content-type', 'application/json; charset=utf-8')
      res.setHeader('cache-control', 'no-store')
      if (req.method === 'HEAD') res.end()
      else res.end(body)
    },
  }), `dsh-web-toolkit: restart GET ${STATUS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: RESTART_PATH,
    handler: async (req, res, peer) => {
      if (!requireOwner(peer, res)) return
      if (req.method !== 'POST') {
        methodNotAllowed(res, 'POST')
        return
      }
      if (!requireJsonContentType(req, res)) return
      try {
        await readBody(req, MAX_BODY_BYTES)
      } catch (error) {
        if (error?.code === 'BODY_TOO_LARGE') {
          sendJson(res, 413, { code: 'payload-too-large', message: 'request body too large' })
        } else {
          sendJson(res, 400, { code: 'bad-request', message: 'could not read request body' })
        }
        return
      }
      if (restartScheduled) {
        sendJson(res, 202, { ok: true, bootId: BOOT_ID, mode: 'pending', alreadyScheduled: true })
        return
      }
      let plan
      try {
        plan = resolvePlan()
      } catch (error) {
        console.error('[dsh-web-toolkit] could not plan restart:', error)
        sendJson(res, 500, { code: 'restart-plan-failed', message: 'could not plan restart' })
        return
      }
      restartScheduled = true
      sendJson(res, 202, { ok: true, bootId: BOOT_ID, mode: plan.mode })
      setTimeout(() => {
        try {
          launch(plan)
          if (plan.mode === 'self') setTimeout(() => exit(0), selfExitDelay)
        } catch (error) {
          restartScheduled = false
          console.error('[dsh-web-toolkit] restart failed:', error)
        }
      }, delay)
    },
  }), `dsh-web-toolkit: restart POST ${RESTART_PATH}`)
}

export const name = 'dsh-web-toolkit-restart'
export const inject = ['webServer']

export function apply(ctx) {
  return applyRestart(ctx)
}