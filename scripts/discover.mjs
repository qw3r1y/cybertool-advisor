// Finds possible new AI pentest agents on GitHub and writes them to a review
// queue (src/data/candidates.json). Nothing is added to the catalogue
// automatically: a person checks each candidate's README first, then either
// adds it to agents.ts or lists it in src/data/candidates-ignore.json.
import { readFileSync, writeFileSync } from 'node:fs'

const read = (rel, fallback) => {
  try {
    return JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'))
  } catch {
    return fallback
  }
}

const agentsSrc = ['agents.ts', 'agents-batch4.ts', 'agents-batch5.ts'].map((f) => readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8')).join(String.fromCharCode(10))
const known = new Set([...agentsSrc.matchAll(/https:\/\/github\.com\/([\w.-]+\/[\w.-]+)/g)].map((m) => m[1].toLowerCase()))
const ignore = new Set(read('../src/data/candidates-ignore.json', { repos: [] }).repos.map((r) => r.repo.toLowerCase()))
const previous = read('../src/data/candidates.json', { items: [] })
const firstSeen = Object.fromEntries(previous.items.map((c) => [c.repo.toLowerCase(), c.firstSeen]))

const QUERIES = [
  'topic:ai-pentesting',
  'topic:ai-penetration-testing',
  'topic:autonomous-pentesting',
  '"autonomous pentest" in:name,description',
  '"pentest agent" in:name,description',
  '"penetration testing agent" in:name,description',
  '"ai pentester" in:name,description',
]
const MIN_STARS = 100
const MAX_IDLE_DAYS = 180

const headers = { 'User-Agent': 'cybertool-advisor-discovery', Accept: 'application/vnd.github+json' }
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`

const found = new Map()
for (const q of QUERIES) {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(`${q} stars:>=${MIN_STARS}`)}&sort=stars&order=desc&per_page=30`
  const r = await fetch(url, { headers })
  if (!r.ok) {
    console.warn(`query failed (${r.status}): ${q}`)
    continue
  }
  const { items } = await r.json()
  for (const it of items) {
    const key = it.full_name.toLowerCase()
    const idleDays = (Date.now() - new Date(it.pushed_at).getTime()) / 86400000
    if (it.fork || it.archived || idleDays > MAX_IDLE_DAYS || known.has(key) || ignore.has(key)) continue
    if (/\bawesome\b/i.test(it.full_name)) continue // curated link lists, not agents
    const prev = found.get(key)
    found.set(key, {
      repo: it.full_name,
      url: it.html_url,
      stars: it.stargazers_count,
      description: (it.description ?? '').slice(0, 220),
      pushedAt: it.pushed_at.slice(0, 10),
      firstSeen: firstSeen[key] ?? new Date().toISOString().slice(0, 10),
      matched: [...new Set([...(prev?.matched ?? []), q])],
    })
  }
  await new Promise((res) => setTimeout(res, 2500)) // stay well inside the search rate limit
}

const items = [...found.values()].sort((a, b) => b.stars - a.stars).slice(0, 40)
const out = { updatedAt: new Date().toISOString().slice(0, 10), items }
const before = JSON.stringify(previous.items.map((c) => [c.repo, c.stars]))
const after = JSON.stringify(items.map((c) => [c.repo, c.stars]))
if (before !== after) {
  writeFileSync(new URL('../src/data/candidates.json', import.meta.url), JSON.stringify(out, null, 2) + '\n')
  console.log(`candidates.json: ${items.length} candidates`)
} else {
  console.log('candidates unchanged')
}
for (const c of items) console.log(String(c.stars).padStart(6), c.repo)
