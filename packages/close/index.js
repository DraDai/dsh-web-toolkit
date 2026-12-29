/** Host half of the close component: owner-only status and close routes. */
import { randomUUID } from 'node:crypto'
import { readCgroupText, sendJson, methodNotAllowed, requireOwner, readBody, requireJsonContentType } from './http.js'
import { resolveStopPlan, launchDetached } from './process-control.js'

export const STATUS_PATH = '/api/dsh-web-close/status'
export const CLOSE_PATH = '/api/dsh-web-close/close'
const MAX_BODY_BYTES = 64 * 1024
const CLOSE_DELAY_MS = 300
const BOOT_ID = randomUUID()
const STARTED_AT = new Date().toISOString()

export function applyClose(ctx, deps = {}) {
  const launch = deps.launch ?? launchDetached
  const exit = deps.exit ?? (() => process.exit(0))
  const delay = deps.delay ?? CLOSE_DELAY_MS
  const resolvePlan = deps.resolvePlan ?? (() => resolveStopPlan({ env: process.env, cgroupText: readCgroupText() }))
  let closingScheduled = false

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
  }), `dsh-web-toolkit: close GET ${STATUS_PATH}`)

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: CLOSE_PATH,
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
      if (closingScheduled) {
        sendJson(res, 202, { ok: true, bootId: BOOT_ID, mode: 'pending', alreadyScheduled: true })
        return
      }
      let plan
      try {
        plan = resolvePlan()
      } catch (error) {
        console.error('[dsh-web-toolkit] could not plan close:', error)
        sendJson(res, 500, { code: 'close-plan-failed', message: 'could not plan close' })
        return
      }
      closingScheduled = true
      sendJson(res, 202, { ok: true, bootId: BOOT_ID, mode: plan.mode })
      setTimeout(() => {
        try {
          if (plan.mode === 'systemd') launch(plan)
          else exit(0)
        } catch (error) {
          closingScheduled = false
          console.error('[dsh-web-toolkit] close failed:', error)
        }
      }, delay)
    },
  }), `dsh-web-toolkit: close POST ${CLOSE_PATH}`)
}

export const name = 'dsh-web-toolkit-close'
export const inject = ['webServer']

export function apply(ctx) {
  return applyClose(ctx)
}