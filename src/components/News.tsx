import { useState, type ReactNode } from 'react'
import { agentById, agents } from '../data/agents'
import historyData from '../data/history.json'
import { useLang } from '../lib/i18n'
import { emblem } from '../data/emblems'
import { EmptyState, Hanko } from './art'
import { ago } from './marks'
import { cx } from './ui'

type Snap = { date: string; repos: Record<string, { stars: number; lastPush: string; archived: boolean; release: string | null }> }

const snapshots = (historyData as { snapshots: Snap[] }).snapshots

export function News({ onOpen }: { onOpen: (id: string) => void }) {
  const { lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const [range, setRange] = useState<'last' | 'all'>('last')
  // Long lists show their top entries; the rest open on request so the two columns stay even.
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const cap = <T,>(k: string, arr: T[], n: number) => (open[k] ? arr : arr.slice(0, n))
  const more = (k: string, total: number, n: number) =>
    total > n ? (
      <button type="button" onClick={() => setOpen((o) => ({ ...o, [k]: !o[k] }))} className="mt-4 self-start text-[14px] text-dim underline decoration-rule-2 underline-offset-4 hover:text-fg">
        {open[k] ? L('Show less', 'Daha az göster') : L(`Show ${total - n} more`, `${total - n} tane daha göster`)}
      </button>
    ) : null

  const latest = snapshots.at(-1)
  const base = range === 'last' ? snapshots.at(-2) : snapshots[0]
  if (!latest || !base || latest === base) {
    return (
      <Shell L={L}>
        <EmptyState title={L('Not enough history yet', 'Henüz yeterli geçmiş yok')} text={L('Changes appear after the second weekly update.', 'Değişiklikler ikinci haftalık güncellemeden sonra görünür.')} />
      </Shell>
    )
  }

  const ids = Object.keys(latest.repos).filter((id) => agentById[id])
  const releases = ids
    .filter((id) => latest.repos[id].release && latest.repos[id].release !== base.repos[id]?.release)
    .map((id) => ({ id, from: base.repos[id]?.release ?? null, to: latest.repos[id].release!, date: agentById[id].latestRelease?.date }))
  const archived = ids.filter((id) => latest.repos[id].archived && !base.repos[id]?.archived)
  const stars = ids
    .map((id) => ({ id, delta: latest.repos[id].stars - (base.repos[id]?.stars ?? latest.repos[id].stars), total: latest.repos[id].stars }))
    .filter((x) => x.delta !== 0)
    .sort((a, b) => b.delta - a.delta)
  const maxDelta = Math.max(1, ...stars.map((x) => Math.abs(x.delta)))
  const totalDelta = stars.reduce((n, x) => n + x.delta, 0)
  const pushed = ids.filter((id) => latest.repos[id].lastPush > base.date).sort((a, b) => latest.repos[b].lastPush.localeCompare(latest.repos[a].lastPush))
  const quiet = agents.filter((a) => a.maintenance !== 'active')

  const fmt = (d: string) => new Date(d).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long' })
  const headline = [
    releases.length ? L(`${releases.length} new release${releases.length > 1 ? 's' : ''}`, `${releases.length} yeni sürüm`) : null,
    L(`${totalDelta >= 0 ? '+' : ''}${totalDelta.toLocaleString('en-US')} stars across the catalogue`, `katalog genelinde ${totalDelta >= 0 ? '+' : ''}${totalDelta.toLocaleString('tr-TR')} yıldız`),
    L(`${pushed.length} of ${ids.length} agents shipped code`, `${ids.length} ajandan ${pushed.length} tanesi kod gönderdi`),
    archived.length ? L(`${archived.length} archived`, `${archived.length} arşivlendi`) : null,
  ].filter(Boolean)

  return (
    <Shell L={L}>
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <div role="tablist" className="flex border border-rule-2 p-0.5">
          {(['last', 'all'] as const).map((r) => (
            <button key={r} role="tab" type="button" aria-selected={range === r} onClick={() => setRange(r)} className={cx('px-3 py-1.5 text-sm', range === r ? 'bg-fg text-paper' : 'text-dim hover:text-fg')}>
              {r === 'last' ? L('Since last update', 'Son güncellemeden beri') : L('Since tracking began', 'Takip başladığından beri')}
            </button>
          ))}
        </div>
        <span className="text-sm text-dim tabular">{fmt(base.date)} → {fmt(latest.date)}</span>
      </div>

      <p key={range} className="ink-in display mt-6 max-w-[40ch] text-[clamp(1.4rem,2.6vw,2rem)] leading-snug">
        {headline.join(', ')}.
      </p>

      <div key={`g-${range}`} className="mt-8 grid gap-5 lg:grid-cols-2">
        <Card kanji="新" title={L('New releases', 'Yeni sürümler')} count={releases.length} extra={more('rel', releases.length, 4)}>
          {releases.length ? (
            <ol className="relative grid gap-4 border-l-2 border-rule pl-5">
              {cap('rel', releases, 4).map((r) => (
                <li key={r.id} className="relative">
                  <span aria-hidden className="absolute top-1.5 -left-[27px] size-3 rotate-45 bg-shu" />
                  <button type="button" onClick={() => onOpen(r.id)} className="flex items-center gap-2.5 hover:text-shu"><Hanko char={emblem(r.id)} size={26} tone="ink" /><span className="display text-[19px]">{agentById[r.id].name}</span></button>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[15px]">
                    {r.from && <span className="text-faint line-through">{r.from}</span>}
                    {r.from && <span aria-hidden className="text-faint">→</span>}
                    <span className="bg-fg px-1.5 py-0.5 text-[14px] text-paper">{r.to}</span>
                    {r.date && <span className="text-dim">{ago(r.date, lang)}</span>}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState small title={L('No new releases in this window', 'Bu aralıkta yeni sürüm yok')} />
          )}
        </Card>

        <Card kanji="星" title={L('Star growth', 'Yıldız artışı')} count={stars.length} extra={more('star', stars.length, 10)}>
          {stars.length ? (
            <ul className="grid gap-2">
              {cap('star', stars, 10).map((x, i) => (
                <li key={x.id}>
                  <button type="button" onClick={() => onOpen(x.id)} className="group grid w-full grid-cols-[110px_1fr_64px] items-center gap-3 text-left sm:grid-cols-[150px_1fr_72px]">
                    <span className="flex min-w-0 items-center gap-2"><Hanko char={emblem(x.id)} size={22} tone="ink" /><span className="display truncate text-[15.5px] group-hover:text-shu">{agentById[x.id].name}</span></span>
                    <span aria-hidden className="h-2.5 bg-rule">
                      <span className={cx('grow-bar block h-full', i === 0 ? 'bg-shu' : 'bg-fg')} style={{ width: `${Math.max(3, (Math.abs(x.delta) / maxDelta) * 100)}%`, animationDelay: `${i * 50}ms` }} />
                    </span>
                    <span className="tabular text-right text-[15px]">
                      {x.delta > 0 ? '+' : ''}
                      {x.delta}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState small title={L('No star changes', 'Yıldız değişimi yok')} />
          )}
        </Card>

        <Card kanji="動" title={L('Shipped code', 'Kod gönderenler')} count={pushed.length} extra={more('push', pushed.length, 12)}>
          <ul className="flex flex-wrap gap-1.5">
            {cap('push', pushed, 12).map((id) => (
              <li key={id}>
                <button type="button" onClick={() => onOpen(id)} className="flex items-center gap-2 border border-rule-2 bg-ink px-2.5 py-1.5 text-[15px] hover:border-fg">
                  <Hanko char={emblem(id)} size={20} tone="ink" /><span className="display">{agentById[id].name}</span>
                  <span className="text-[13.5px] text-faint">{ago(latest.repos[id].lastPush, lang)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card kanji="静" title={L('Gone quiet or archived', 'Sessizleşen veya arşivlenen')} count={quiet.length} extra={more('quiet', quiet.length, 6)}>
          {quiet.length ? (
            <ul className="grid gap-2">
              {cap('quiet', quiet, 6).map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => onOpen(a.id)} className="flex w-full items-center justify-between gap-3 border-b border-rule pb-2 text-left hover:text-shu">
                    <span className="flex items-center gap-2.5"><Hanko char={emblem(a.id)} size={24} tone="ink" /><span className="display text-[16px]">{a.name}</span></span>
                    <span className={cx('text-[14px]', a.maintenance === 'archived' ? 'text-shu' : 'text-dim')}>
                      {a.maintenance === 'archived' ? L('Archived', 'Arşivlendi') : `${L('no code for', 'kod gelmedi:')} ${ago(a.lastPush, lang)}`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState small title={L('Every agent is active', 'Tüm ajanlar aktif')} />
          )}
        </Card>
      </div>

    </Shell>
  )
}

function Shell({ L, children }: { L: (en: string, tr: string) => string; children: ReactNode }) {
  return (
    <div>
      <h1 className="display mt-2 text-[clamp(2.1rem,4.4vw,3.6rem)]">{L('What changed', 'Bu hafta ne değişti')}</h1>
      <p className="mt-4 max-w-[64ch] text-dim">
        {L('New releases, star growth and code activity, updated weekly from GitHub.', 'Yeni sürümler, yıldız artışı ve kod hareketi; her hafta GitHub’dan.')}
      </p>
      {children}
    </div>
  )
}

function Card({ kanji, title, count, extra, children }: { kanji: string; title: string; count: number; extra?: ReactNode; children: ReactNode }) {
  return (
    <section className="fx-lift fx-host plate ink-in flex h-full flex-col border border-rule bg-deck p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-2.5 text-[17px] font-bold">
        <span aria-hidden className="fx-turn kanji text-[20px] text-shu">{kanji}</span>
        {title}
        <span className="tabular ml-auto text-sm font-normal text-faint">{count}</span>
      </h2>
      {children}
      {extra}
    </section>
  )
}
