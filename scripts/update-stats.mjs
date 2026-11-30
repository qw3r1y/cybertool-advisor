// Refreshes the fast-moving numbers for every agent (stars, last push, latest
// release, archived flag) from the GitHub API and writes src/data/live.json.
// Hand-verified specifications in agents.ts are never touched.
import { readFileSync, writeFileSync } from 'node:fs'

const src = ['agents.ts', 'agents-batch4.ts', 'agents-batch5.ts'].map((f) => readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8')).join(String.fromCharCode(10))
const pairs = [...src.matchAll(/id: '([^']+)',[\s\S]*?repo: 'https:\/\/github\.com\/([^']+)'/g)].map((m) => ({ id: m[1], repo: m[2] }))
if (!pairs.length) throw new Error('No agents found in agents.ts')

const headers = { 'User-Agent': 'cybertool-advisor-stats', Accept: 'application/vnd.github+json' }
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`

async function get(url) {
  const r = await fetch(url, { headers })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`${url} -> ${r.status}`)
  return r.json()
}

const outFile = new URL('../src/data/live.json', import.meta.url)
let previous = { repos: {} }
try {
  previous = JSON.parse(readFileSync(outFile, 'utf8'))
} catch {}

const repos = {}
for (const { id, repo } of pairs) {
  let meta
  try {
    meta = await get(`https://api.github.com/repos/${repo}`)
  } catch (e) {
    // Rate limit or a transient error: keep last week's numbers instead of failing the run.
    console.warn(`keep previous for ${id}: ${e.message}`)
    if (previous.repos[id]) repos[id] = previous.repos[id]
    continue
  }
  if (!meta) {
    console.warn(`skip ${id}: ${repo} not found`)
    if (previous.repos[id]) repos[id] = previous.repos[id]
    continue
  }
  const rel = await get(`https://api.github.com/repos/${repo}/releases/latest`).catch(() => null)
  repos[id] = {
    stars: meta.stargazers_count,
    lastPush: meta.pushed_at.slice(0, 10),
    archived: meta.archived,
    latestRelease: rel?.tag_name ? { tag: rel.tag_name, date: rel.published_at.slice(0, 10) } : null,
  }
  console.log(id, repos[id].stars, repos[id].lastPush, repos[id].latestRelease?.tag ?? '-')
}

const changed = JSON.stringify(repos) !== JSON.stringify(previous.repos)
const today = new Date().toISOString().slice(0, 10)
const out = { updatedAt: changed ? today : previous.updatedAt, repos }
writeFileSync(outFile, JSON.stringify(out, null, 2) + '\n')
console.log(changed ? 'live.json updated' : 'no changes')

// History for the "What changed" page: one snapshot per run, newest last, capped at 26 (~6 months).
if (changed) {
  const histFile = new URL('../src/data/history.json', import.meta.url)
  let hist = { snapshots: [] }
  try {
    hist = JSON.parse(readFileSync(histFile, 'utf8'))
  } catch {}
  const last = hist.snapshots.at(-1)?.repos ?? {}
  const snap = Object.fromEntries(
    Object.entries(repos).map(([id, r]) => [id, { stars: r.stars, lastPush: r.lastPush, archived: r.archived, release: r.latestRelease?.tag ?? last[id]?.release ?? null }]),
  )
  hist.snapshots = hist.snapshots.filter((x) => x.date !== today)
  hist.snapshots.push({ date: today, repos: snap })
  hist.snapshots = hist.snapshots.slice(-26)
  writeFileSync(histFile, JSON.stringify(hist, null, 2) + '\n')
  console.log('history.json updated')
}
