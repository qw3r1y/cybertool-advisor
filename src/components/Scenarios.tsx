import { useState } from 'react'
import { agents } from '../data/agents'
import { SCENARIO_GROUPS, scenarios, type Scenario, type ScenarioGroup } from '../data/scenarios'
import { useLang } from '../lib/i18n'
import { rank, type Answers } from '../lib/score'
import { Hanko, KANJI_NUM } from './art'
import { Btn, cx, Meter, Pct } from './ui'

export function Scenarios({ onUse, onCompare, onOpen }: { onUse: (a: Answers) => void; onCompare: (ids: string[]) => void; onOpen: (id: string) => void }) {
  const { l, lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const [group, setGroup] = useState<ScenarioGroup | 'all'>('all')
  const list = scenarios.filter((s) => group === 'all' || s.group === group)

  return (
    <div>
      <h1 className="display mt-2 text-[clamp(2.1rem,4.4vw,3.6rem)]">{L('Which agent for which job?', 'Hangi iş için hangi ajan?')}</h1>
      <p className="mt-4 max-w-[64ch] text-dim">
        {L(
          `Pick your situation, get the answer. No questions.`,
          `Durumunu seç, cevabı gör. Soru yok.`,
        )}
      </p>

      <div role="tablist" aria-label={L('Scenario groups', 'Senaryo grupları')} className="-mx-5 mt-8 flex gap-1.5 overflow-x-auto border-b border-rule px-5 pb-3 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {[{ id: 'all' as const, kanji: '全', title: { en: 'All', tr: 'Tümü' } }, ...SCENARIO_GROUPS].map((g) => {
          const on = group === g.id
          const n = g.id === 'all' ? scenarios.length : scenarios.filter((s) => s.group === g.id).length
          return (
            <button key={g.id} role="tab" type="button" aria-selected={on} onClick={() => setGroup(g.id)} className={cx('flex shrink-0 items-center gap-2 border px-3.5 py-2 text-[16px] whitespace-nowrap transition-colors', on ? 'border-fg bg-fg text-paper' : 'border-rule-2 bg-deck hover:border-fg')}>
              <span aria-hidden className={cx('kanji', on ? 'text-shu-on-ink' : 'text-faint')}>{g.kanji}</span>
              {l(g.title)}
              <span className={cx('tabular text-[13.5px]', on ? 'text-paper/70' : 'text-faint')}>{n}</span>
            </button>
          )
        })}
      </div>

      <div key={group} className="mt-6 grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {list.map((s, i) => (
          <div key={s.id} className="reveal" style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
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
  const groupName = SCENARIO_GROUPS.find((g) => g.id === s.group)?.title

  return (
    <article className="plate group/card flex h-full flex-col border border-rule bg-deck transition-colors hover:border-fg">
      {/* Ink header with the scenario's kanji as a watermark */}
      <header className="relative overflow-hidden bg-fg px-5 pt-5 pb-4 text-paper">
        <span aria-hidden className="kanji pointer-events-none absolute -top-4 -right-2 text-[120px] leading-none text-transparent [-webkit-text-stroke:1px_rgba(252,251,248,.22)] transition-transform duration-500 group-hover/card:-translate-x-1 group-hover/card:-rotate-6">
          {s.kanji}
        </span>
        <span className="relative flex items-center gap-2 text-[13.5px] text-paper/60">
          <Hanko char={s.kanji} size={22} />
          {groupName && l(groupName)}
        </span>
        <h2 className="display relative mt-3 min-h-[2lh] text-[25px] leading-tight">{l(s.title)}</h2>
      </header>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[16px]">{l(s.why)}</p>

        {first && (
          <button type="button" onClick={() => onOpen(first.agent.id)} className="group mt-5 flex items-center gap-3 border border-shu bg-shu/[0.06] p-3 text-left transition-colors hover:bg-shu/[0.12]">
            <Hanko char="将" size={32} className="-rotate-3" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] text-dim">{L('Best pick', 'En iyi seçim')}</span>
              <span className="display block truncate text-[20px] group-hover:text-shu">{first.agent.name}</span>
              <span className="mt-1 block"><Meter value={first.score} size="sm" /></span>
            </span>
            <Pct v={first.score} className="text-[30px]" />
          </button>
        )}
        <ol className="mt-2 grid gap-1.5">
          {others.map((r, i) => (
            <li key={r.agent.id}>
              <button type="button" onClick={() => onOpen(r.agent.id)} className="group grid w-full grid-cols-[26px_1fr_90px_44px] items-center gap-2 border border-rule px-3 py-2 text-left hover:border-fg">
                <span className="kanji text-center text-faint">{KANJI_NUM[i + 1]}</span>
                <span className="display truncate text-[16px] group-hover:text-shu">{r.agent.name}</span>
                <Meter value={r.score} size="sm" />
                <Pct v={r.score} className="justify-self-end text-[16px]" />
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
