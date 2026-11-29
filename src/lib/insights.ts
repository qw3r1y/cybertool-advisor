import { agents } from '../data/agents'
import historyData from '../data/history.json'
import type { Agent } from '../data/types'

// Facts you only get by looking across all repos at once, not one repo at a time.

type Snap = { date: string; repos: Record<string, { stars: number }> }
const snapshots = (historyData as { snapshots: Snap[] }).snapshots

/** Agents that gained the most GitHub stars since the previous weekly snapshot. */
export function rising(n = 4): { agent: Agent; delta: number; since: string }[] {
  const latest = snapshots.at(-1)
  const base = snapshots.at(-2)
  if (!latest || !base) return []
  return agents
    .map((a) => ({ agent: a, delta: (latest.repos[a.id]?.stars ?? 0) - (base.repos[a.id]?.stars ?? latest.repos[a.id]?.stars ?? 0), since: base.date }))
    .filter((x) => x.delta > 0)
    .sort((x, y) => y.delta - x.delta)
    .slice(0, n)
}

export function daysSincePush(a: Agent): number {
  return Math.floor((Date.now() - new Date(a.lastPush).getTime()) / 86_400_000)
}

/** No commits for six months or more: likely abandoned even if not archived. */
export const SILENT_DAYS = 180
export const isSilent = (a: Agent) => a.maintenance === 'archived' || daysSincePush(a) >= SILENT_DAYS

/**
 * The closest actively maintained agent: same targets weigh most, then the same
 * kind of access, autonomy and local-model support. Only offered for agents that
 * are archived or have slowed down.
 */
export function activeAlternative(a: Agent): Agent | null {
  if (a.maintenance === 'active') return null
  let best: Agent | null = null
  let bestScore = 0
  for (const b of agents) {
    if (b.id === a.id || b.maintenance !== 'active') continue
    const s =
      a.targets.filter((t) => b.targets.includes(t)).length * 3 +
      a.access.filter((x) => b.access.includes(x)).length +
      (a.autonomy === b.autonomy ? 2 : 0) +
      (a.localLlm && b.localLlm ? 1 : 0)
    if (s > bestScore || (s === bestScore && best && b.stars > best.stars)) {
      best = b
      bestScore = s
    }
  }
  return bestScore >= 3 ? best : null
}
