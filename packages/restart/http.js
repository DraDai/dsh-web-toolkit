/** Shared HTTP helpers for owner-only toolkit routes. */
import { readFileSync } from 'node:fs'

export function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

export function methodNotAllowed(res, allow) {
  res.setHeader('allow', allow)
  sendJson(res, 405, { code: 'method-not-allowed', message: `use ${allow}` })
}

export function requireOwner(peer, res) {
  if (peer?.principal?.kind === 'owner') return true
  sendJson(res, 403, { code: 'forbidden', message: 'owner access required' })
  return false
}

export async function readBody(req, limit) {
  let total = 0
  let body = ''
  for await (const chunk of req) {
    total += chunk.length
    if (total > limit) {
      const error = new Error('request body too large')
      error.code = 'BODY_TOO_LARGE'
      throw error
    }
    body += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk)
  }
  return body
}

export function requireJsonContentType(req, res) {
  const essence = String(req.headers?.['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase()
  if (essence === 'application/json') return true
  sendJson(res, 415, { code: 'unsupported-media-type', message: 'content-type must be application/json' })
  return false
}

export function loopbackHost(req) {
  const host = String(req.headers?.host ?? '')
  return /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(host)
}

export function readCgroupText() {
  try {
    return readFileSync('/proc/self/cgroup', 'utf8')
  } catch {
    return ''
  }
}
