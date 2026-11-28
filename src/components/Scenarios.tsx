import { useState } from 'react'
import { agents } from '../data/agents'
import { SCENARIO_GROUPS, scenarios, type Scenario, type ScenarioGroup } from '../data/scenarios'
import { useLang } from '../lib/i18n'
import { providerLabel, rank, type Answers } from '../lib/score'
import { Brush, Hanko, KANJI_NUM } from './art'
import { Btn, cx, Meter } from './ui'

const TARGET = { web: ['Web', 'Web'], api: ['API', 'API'], source: ['Source', 'Kaynak kod'], network: ['Network', 'Ağ'], cloud: ['Cloud', 'Bulut'] } as const

export function Scenarios({ onUse, onCompare, onOpen }: { onUse: (a: Answers) => void; onCompare: (ids: string[]) => void; onOpen: (id: string) => void }) {
  const { l, lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const [group, setGroup] = useState<ScenarioGroup | 'all'>('all')
  const list = scenarios.filter((s) => group === 'all' || s.group === group)

  return (
    <div>
      <p aria-hidden className="kanji text-[2.2rem] text-shu">策</p>
      <h1 className="display mt-2 text-[clamp(2.1rem,4.4vw,3.6rem)]">{L('Which agent for which job?', 'Hangi iş için hangi ajan?')}</h1>
      <Brush className="mt-3 h-3 w-40 text-shu" />
      <p className="mt-4 max-w-[64ch] text-dim">
        {L(
          `${scenarios.length} common situations with a ready answer, no questions needed. Each one is scored with the same rules as the questionnaire.`,
          `${scenarios.length} yaygın durum ve hazır cevabı; soru cevaplamana gerek yok. Her biri anketle aynı kurallarla puanlanıyor.`,
        )}
      </p>

      <div role="tablist" aria-label={L('Scenario groups', 'Senaryo grupları')} className="mt-8 flex flex-wrap gap-1.5 border-b border-rule pb-3">
        {[{ id: 'all' as const, kanji: '全', title: { en: 'All', tr: 'Tümü' } }, ...SCENARIO_GROUPS].map((g) => {
          const on = group === g.id
          const n = g.id === 'all' ? scenarios.length : scenarios.filter((s) => s.group === g.id).length
          return (
            <button key={g.id} role="tab" type="button" aria-selected={on} onClick={() => setGroup(g.id)} className={cx('flex items-center gap-2 border px-3.5 py-2 text-[15px] transition-colors', on ? 'border-fg bg-fg text-paper' : 'border-rule-2 bg-deck hover:border-fg')}>
              <span aria-hidden className={cx('kanji', on ? 'text-shu' : 'text-faint')}>{g.kanji}</span>
              {l(g.title)}
              <span className={cx('tabular text-[12px]', on ? 'text-paper/70' : 'text-faint')}>{n}</span>
            </button>
          )
        })}
      </div>

      <div key={group} className="mt-6 grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {list.map((s, i) => (
          <div key={s.id} className="ink-in" style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
            <Card s={s} onUse={onUse} onCompare={onCompare} onOpen={onOpen} />
          </div>
        ))}
      </div>
    </div>
  )
}

function Card({ s, onUse, onCompare, onOpen }: { s: Scenario; onUse: (a: Answers) => void; onCompare: (ids: string[]) => void; onOpen: (id: string) => void }) {
  const { l, lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const top = rank(agents, s.answers).slice(0, 3)
  const [first, ...others] = top
  const chips = [
    ...s.answers.targets.map((x) => TARGET[x as keyof typeof TARGET]?.[lang === 'tr' ? 1 : 0]),
    ...s.answers.access.map((x) => ({ black: 'Black-box', white: 'White-box', grey: 'Grey-box', unsure: '?' })[x]),
    ...s.answers.providers.map((p) => (p === 'nokey' ? L('No API key', 'API anahtarı yok') : providerLabel(p))),
  ].filter(Boolean) as string[]
  const groupName = SCENARIO_GROUPS.find((g) => g.id === s.group)?.title

  return (
    <article className="plate group/card flex h-full flex-col border border-rule bg-deck transition-colors hover:border-fg">
      {/* Ink header with the scenario's kanji as a watermark */}
      <header className="relative overflow-hidden bg-fg px-5 pt-5 pb-4 text-paper">
        <span aria-hidden className="kanji pointer-events-none absolute -top-4 -right-2 text-[120px] leading-none text-transparent [-webkit-text-stroke:1px_rgba(252,251,248,.22)] transition-transform duration-500 group-hover/card:-translate-x-1 group-hover/card:-rotate-6">
          {s.kanji}
        </span>
        <span className="relative flex items-center gap-2 text-[12px] text-paper/60">
          <Hanko char={s.kanji} size={22} />
          {groupName && l(groupName)}
        </span>
        <h2 className="display relative mt-3 text-[25px] leading-tight">{l(s.title)}</h2>
        <p className="relative mt-1 max-w-[42ch] text-[14px] text-paper/75">{l(s.who)}</p>
      </header>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[14.5px]">{l(s.why)}</p>
        <div className="mt-3 flex flex-wrap gap-1">
          {chips.map((c) => <span key={c} className="bg-deck-2 px-2 py-0.5 text-[12px] text-dim">{c}</span>)}
        </div>

        {first && (
          <button type="button" onClick={() => onOpen(first.agent.id)} className="group mt-5 flex items-center gap-3 border border-shu bg-shu/[0.06] p-3 text-left transition-colors hover:bg-shu/[0.12]">
            <Hanko char="将" size={32} className="-rotate-3" />
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] text-dim">{L('Best pick', 'En iyi seçim')}</span>
              <span className="display block truncate text-[20px] group-hover:text-shu">{first.agent.name}</span>
              <span className="mt-1 block"><Meter value={first.score} size="sm" /></span>
            </span>
            <span className="display tabular text-[30px] leading-none">{first.score}<span className="text-[0.45em]">%</span></span>
          </button>
        )}
        <ol className="mt-2 grid gap-1.5">
          {others.map((r, i) => (
            <li key={r.agent.id}>
              <button type="button" onClick={() => onOpen(r.agent.id)} className="group grid w-full grid-cols-[26px_1fr_90px_44px] items-center gap-2 border border-rule px-3 py-2 text-left hover:border-fg">
                <span className="kanji text-center text-faint">{KANJI_NUM[i + 1]}</span>
                <span className="display truncate text-[16px] group-hover:text-shu">{r.agent.name}</span>
                <Meter value={r.score} size="sm" />
                <span className="display tabular text-right text-[16px]">{r.score}%</span>
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <Btn kind="primary" onClick={() => onUse(s.answers)} className="py-2 text-sm">{L('See full results', 'Tüm sonuçları gör')}</Btn>
          <Btn onClick={() => onCompare(top.map((r) => r.agent.id))} className="py-2 text-sm">{L('Compare these 3', 'Bu 3’ünü karşılaştır')}</Btn>
        </div>
      </div>
    </article>
  )
}
