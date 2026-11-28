import { normalizeAnswers, type Answers } from './score'

// Answers travel in the URL hash (never sent to a server): #/advisor?r=<base64url JSON>.

function toB64Url(s: string) {
  const bytes = new TextEncoder().encode(s)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromB64Url(s: string) {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)
  const bin = atob(b64)
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

export function shareUrl(a: Answers) {
  // Keep the payload short: drop empty fields.
  const compact = Object.fromEntries(Object.entries(a).filter(([, v]) => (Array.isArray(v) ? v.length : v)))
  return `${location.origin}${location.pathname}#/advisor?r=${toB64Url(JSON.stringify(compact))}`
}

/** Reads shared answers from the current hash, if any. Returns null when absent or malformed. */
export function readSharedAnswers(): Answers | null {
  const m = location.hash.match(/[?&]r=([A-Za-z0-9_-]+)/)
  if (!m) return null
  try {
    return normalizeAnswers(JSON.parse(fromB64Url(m[1])))
  } catch {
    return null
  }
}
