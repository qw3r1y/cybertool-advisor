// Refreshes the fast-moving numbers for every agent (stars, last push, latest
// release, archived flag) from the GitHub API and writes src/data/live.json.
// Hand-verified specifications in agents.ts are never touched.
import { readFileSync, writeFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/data/agents.ts', import.meta.url), 'utf8')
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
  const meta = await get(`https://api.github.com/repos/${repo}`)
  if (!meta) {
    console.warn(`skip ${id}: ${repo} not found`)
    if (previous.repos[id]) repos[id] = previous.repos[id]
    continue
  }
  const rel = await get(`https://api.github.com/repos/${repo}/releases/latest`)
  repos[id] = {
    stars: meta.stargazers_count,
    lastPush: meta.pushed_at.slice(0, 10),
    archived: meta.archived,
    latestRelease: rel?.tag_name ? { tag: rel.tag_name, date: rel.published_at.slice(0, 10) } : null,
  }
  console.log(id, repos[id].stars, repos[id].lastPush, repos[id].latestRelease?.tag ?? '-')
}

const changed = JSON.stringify(repos) !== JSON.stringify(previous.repos)
const out = { updatedAt: changed ? new Date().toISOString().slice(0, 10) : previous.updatedAt, repos }
writeFileSync(outFile, JSON.stringify(out, null, 2) + '\n')
console.log(changed ? 'live.json updated' : 'no changes')
