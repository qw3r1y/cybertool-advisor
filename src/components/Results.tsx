import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useLang } from '../lib/i18n'
import { activeAlternative } from '../lib/insights'
import { providerLabel, type Answers, type Result } from '../lib/score'
import { emblem } from '../data/emblems'
import { Hanko } from './art'
import { AccessBoxes, Dots, META_PROVIDERS } from './marks'
import { autonomyKey, Btn, CompareButton, CostTags, cx, MaintTag, Pct, ReasonTags } from './ui'

interface Props {
  results: Result[]
  answers: Answers
  onReset: () => void
  /** Set when the visitor used quick mode; lets them answer the remaining questions. */
  onFinishQuick?: () => void
  compare: string[]
  onToggleCompare: (id: string) => void
  onOpen: (id: string) => void
}

const TARGET: Record<string, [string, string]> = { web: ['Web', 'Web'], api: ['API', 'API'], source: ['Source code', 'Kaynak kod'], network: ['Network', 'Ağ'], cloud: ['Cloud', 'Bulut'] }

export function Results({ results, answers, onReset, onFinishQuick, compare, onToggleCompare, onOpen }: Props) {
  const { lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const [sel, setSel] = useState(results[0]?.agent.id)
  const [showAll, setShowAll] = useState(false)
  const detailRef = useRef<HTMLDivElement>(null)
  const selected = results.find((r) => r.agent.id === sel) ?? results[0]
  const top = results.slice(0, 3)
  const rest = results.slice(3)
  const close = rest.filter((r) => !r.capped && r.score >= 60)
  const poor = rest.filter((r) => r.capped || r.score < 60)

  const inspect = (id: string) => {
    setSel(id)
    requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  // What the ranking is based on, so the reader keeps the context in view.
  const picked = [
    ...answers.targets.map((x) => TARGET[x]?.[lang === 'tr' ? 1 : 0]),
    ...answers.access.map((x) => ({ black: 'Black-box', white: 'White-box', grey: 'Grey-box', unsure: L('Access: not sure', 'Erişim: emin değil') })[x]),
    ...answers.providers.map((p) => (p === 'nokey' ? L('No API key', 'API anahtarı yok') : providerLabel(p))),
    ...answers.infra.map((x) => ({ kali: 'Kali', linux: 'Linux', windows: 'Windows', macos: 'macOS', docker: 'Docker', vps: 'VPS', gpu: 'GPU', cpu: 'CPU' })[x]),
  ].filter(Boolean) as string[]

  return (
    <div className="relative">
      <PetalBurst />
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p aria-hidden className="kanji text-[2.2rem] text-faint">結果</p>
          <h1 className="display mt-2 text-[clamp(2.1rem,4.4vw,3.6rem)]">{L('Your best matches', 'Sana en uygun olanlar')}</h1>
        </div>
        <Btn onClick={onReset} className="no-print">{L('Start over', 'Baştan başla')}</Btn>
      </div>
      {picked.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm text-dim">{L('Based on', 'Seçimlerin')}:</span>
          {picked.map((c) => <span key={c} className="bg-deck-2 px-2 py-0.5 text-[14px]">{c}</span>)}
        </div>
      )}

      {/* Podium: the top three side by side, scannable in seconds */}
      <ol className="-mx-5 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:-mx-8 sm:px-8 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0">
        {top.map((r, i) => {
          const on = r.agent.id === selected?.agent.id
          const good = r.reasons.filter((x) => x.tone === 'good').length
          const warn = r.reasons.filter((x) => x.tone !== 'good').length
          return (
            <li key={r.agent.id} className="fx-lift fx-host w-[82%] shrink-0 snap-start sm:w-[60%] md:w-auto">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => inspect(r.agent.id)}
                className={cx(
                  'fx-sheen plate group relative flex h-full w-full flex-col overflow-hidden border p-5 text-left transition-colors', !on && 'on-paper',
                  on ? 'border-fg bg-fg text-paper' : 'border-rule bg-deck hover:border-fg',
                )}
              >
                <span className="relative flex items-center gap-2.5">
                  <Hanko char={emblem(r.agent.id)} size={32} tone={on ? 'shu' : 'ink'} className="fx-turn -rotate-3" />
                  <span className={cx('text-sm', on ? 'text-paper/75' : 'text-dim')}>{i === 0 ? L('Best fit', 'En uygun') : L(`Rank ${i + 1}`, `${i + 1}. sıra`)}</span>
                </span>
                {i === 0 && (
                  // The best fit: a red sun in the corner with the score sitting inside it.
                  <>
                    <span aria-hidden className="pointer-events-none absolute -top-14 -right-14 size-[172px] rounded-full bg-shu" />
                    <Pct v={r.score} className="absolute top-6 right-6 text-[44px] text-onshu" />
                  </>
                )}
                <span className={cx('relative mt-4 flex items-end justify-between gap-3', i === 0 && 'pr-24')}>
                  <span className="display min-w-0 text-[26px] leading-tight">{r.agent.name}</span>
                  {i !== 0 && <Pct v={r.score} className={cx('shrink-0 text-[40px]', on ? 'text-paper' : r.score < 40 ? 'text-shu' : 'text-fg')} />}
                </span>
                <span className={cx('relative mt-3 text-[15px] leading-snug', on ? 'text-paper/80' : 'text-dim')}>{r.agent.tagline[lang]}</span>
                <span className={cx('relative mt-auto flex items-center gap-4 pt-4 text-[14px]', on ? 'text-paper/75' : 'text-dim')}>
                  <span>{L(`${good} reasons, ${warn} caveats`, `${good} neden, ${warn} uyarı`)}</span>
                  <span className={cx('ml-auto', on ? 'text-paper' : 'text-fg')}>{on ? L('Shown below', 'Aşağıda') : L('Inspect', 'İncele')}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      {/* Detail of the selected agent: all the information, grouped */}
      {selected && (
        <section ref={detailRef} key={selected.agent.id} aria-label={selected.agent.name} className="ink-in plate mt-4 scroll-mt-6 border border-fg bg-deck">
          <Detail r={selected} picked={answers.providers} compare={compare} onToggleCompare={onToggleCompare} onOpen={onOpen} />
        </section>
      )}

      {onFinishQuick && (
        <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3 border border-rule bg-deck px-5 py-4">
          <p className="text-[16px]">{L('Quick mode used 3 questions. Answer the other 5 for a sharper ranking.', 'Hızlı modda 3 soru cevapladın. Daha net bir sıralama için kalan 5 soruyu da cevapla.')}</p>
          <Btn onClick={onFinishQuick} className="py-2 text-sm">{L('Answer the rest', 'Kalanları cevapla')}</Btn>
        </div>
      )}

      {/* The rest stays out of the way until asked for */}
      {!showAll && rest.length > 0 && (
        <div className="no-print mt-10 flex justify-center">
          <Btn onClick={() => setShowAll(true)}>{L(`Show the full ranking (${rest.length} more agents)`, `Tüm sıralamayı göster (${rest.length} ajan daha)`)}</Btn>
        </div>
      )}
      {showAll && close.length > 0 && (
        <Others
          title={L('Close alternatives', 'Yakın alternatifler')}
          hint={L('Also a good fit; here is what holds each one back.', 'Bunlar da uygun; her birini geride bırakan neden aşağıda.')}
          kanji="次"
          items={close}
          results={results}
          onInspect={inspect}
          compare={compare}
          onToggleCompare={onToggleCompare}
        />
      )}
      {showAll && poor.length > 0 && (
        <Others
          title={L('Poor fit for you', 'Sana uymayanlar')}
          hint={L('A fundamental mismatch with your answers.', 'Cevaplarınla temel bir uyumsuzluk var.')}
          kanji="否"
          items={poor}
          results={results}
          onInspect={inspect}
          compare={compare}
          onToggleCompare={onToggleCompare}
        />
      )}
      <p className="mt-10 text-sm text-faint">{L('Scores come from fixed, visible rules, never from an AI model.', 'Puanlar sabit ve görünür kurallardan gelir, bir AI modelinden değil.')}</p>
    </div>
  )
}

function Detail({ r, picked, compare, onToggleCompare, onOpen }: { r: Result; picked: string[]; compare: string[]; onToggleCompare: (id: string) => void; onOpen: (id: string) => void }) {
  const { t, l, lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const a = r.agent
  const direct = a.providers.filter((p) => !(META_PROVIDERS as readonly string[]).includes(p))
  const meta = a.providers.filter((p) => (META_PROVIDERS as readonly string[]).includes(p))
  // Show the providers you picked first; the rest collapse into a count.
  const mine = direct.filter((p) => picked.includes(p as never))
  const lead = (mine.length ? mine : direct).slice(0, 3)
  const hidden = direct.length - lead.length
  const [allLlm, setAllLlm] = useState(false)
  const shownLlm = allLlm ? direct : lead
  const good = r.reasons.filter((x) => x.tone === 'good')
  const bad = r.reasons.filter((x) => x.tone !== 'good')
  const alt = activeAlternative(a)
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="display text-[24px]">{a.name}</h2>
          <MaintTag m={a.maintenance} />
          <span className="text-sm text-dim">{a.license}</span>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          {/* Same height and border as the compare button beside it */}
          <Btn onClick={() => onOpen(a.id)} className="h-9 py-0 text-sm">{t('details')}</Btn>
          <CompareButton agent={a} compare={compare} onToggle={onToggleCompare} />
        </div>
      </header>

      {alt && (
        <p className="mx-5 mt-4 text-[16px] sm:mx-6">
          {L('This project has slowed down. Closest active alternative: ', 'Bu projenin bakımı yavaşladı. En yakın aktif alternatif: ')}
          <button type="button" onClick={() => onOpen(alt.id)} className="font-bold underline decoration-shu underline-offset-4 hover:text-shu">{alt.name}</button>
        </p>
      )}
      {r.capped && <p className="mx-5 mt-4 border-l-2 border-shu bg-shu/[0.07] px-4 py-2.5 text-[16px] text-shu sm:mx-6">{t('cappedBecause')} {r.capped[lang]}.</p>}

      {/* Why / watch out */}
      <div className="grid gap-px bg-rule sm:grid-cols-2">
        <Panel title={L('Why it fits', 'Neden uygun')} tone="good" count={good.length}>
          {good.length ? <ReasonTags items={good} lang={lang} /> : <Empty>{L('Answer more questions to see reasons.', 'Gerekçe görmek için daha çok soru cevapla.')}</Empty>}
        </Panel>
        <Panel title={L('Watch out for', 'Dikkat')} tone="bad" count={bad.length}>
          {bad.length ? <ReasonTags items={bad} lang={lang} /> : <Empty>{L('Nothing conflicts with your answers.', 'Cevaplarınla çelişen bir şey yok.')}</Empty>}
        </Panel>
      </div>

      {/* Key facts as tiles */}
      <div className="grid grid-cols-2 gap-px border-y border-rule bg-rule lg:grid-cols-4">
        <Tile k={L('Autonomy', 'Otonomi')}>{t(autonomyKey[a.autonomy])}</Tile>
        <Tile k={L('Access', 'Erişim')}><AccessBoxes access={a.access} /></Tile>
        <Tile k={L('Setup', 'Kurulum')}><Dots level={a.setup} lang={lang} /></Tile>
        <Tile k={L('Needs', 'Gereken')}>
          {{ required: L('Docker', 'Docker'), optional: L('Docker optional', 'Docker opsiyonel'), none: L('No Docker', 'Docker yok') }[a.docker]}
          {a.resources?.ram && <span className="text-dim">, RAM {a.resources.ram}</span>}
        </Tile>
      </div>

      <div className="grid gap-px bg-rule md:grid-cols-2">
        <Panel title={L('LLM compatibility', 'LLM uyumluluğu')}>
          <div className="flex flex-wrap gap-1.5">
            {shownLlm.map((p) => <span key={p} className="bg-fg px-2 py-0.5 text-[14px] text-paper">{providerLabel(p)}</span>)}
            {!allLlm && hidden > 0 && (
              <button type="button" onClick={() => setAllLlm(true)} className="px-1 text-[14px] text-dim underline decoration-rule-2 underline-offset-4 hover:text-fg">
                {L(`and ${hidden} more`, `ve ${hidden} sağlayıcı daha`)}
              </button>
            )}
            {meta.map((p) => (
              <span key={p} className="border border-dashed border-rule-2 px-2 py-0.5 text-[14px]">
                {({ 'openai-compatible': L('+ any OpenAI-compatible endpoint', '+ OpenAI uyumlu her uç nokta'), litellm: L('+ LiteLLM (100+ providers)', '+ LiteLLM (100+ sağlayıcı)'), 'mcp-client': L('Your MCP client’s model', 'MCP istemcinin modeli') } as Record<string, string>)[p]}
              </span>
            ))}
          </div>
          {a.localLlm && <p className="mt-2 text-[15px] text-matcha">{L('Runs on local models too.', 'Yerel modellerle de çalışır.')}</p>}
        </Panel>
        <Panel title={L('Cost', 'Maliyet')}>
          <CostTags a={a} lang={lang} />
        </Panel>
      </div>
      <p className="display border-t border-rule px-5 py-4 text-[18px] leading-snug sm:px-6">
        <span className="kanji mr-2 text-shu">異</span>
        {l(a.differentiator)}
      </p>
    </>
  )
}

function Others({ title, hint, kanji, items, results, onInspect, compare, onToggleCompare }: { title: string; hint: string; kanji: string; items: Result[]; results: Result[]; onInspect: (id: string) => void; compare: string[]; onToggleCompare: (id: string) => void }) {
  const { lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  return (
    <section className="mt-12">
      <div className="flex items-baseline gap-3">
        <span aria-hidden className="kanji text-2xl text-shu">{kanji}</span>
        <h2 className="display text-[clamp(1.5rem,2.6vw,2rem)]">{title}</h2>
        <span className="tabular text-sm text-dim">{items.length}</span>
      </div>
      <p className="mt-1 text-dim">{hint}</p>
      <ul className="mt-4 border-t border-rule">
        {items.map((r) => {
          const rank = results.indexOf(r)
          const neg = r.reasons.filter((x) => x.tone !== 'good')
          return (
            <li key={r.agent.id} className="border-b border-rule">
              <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 py-3.5 sm:grid-cols-[32px_minmax(0,190px)_56px_1fr_auto]">
                <span className="tabular hidden text-[15px] text-faint sm:block">{rank + 1}</span>
                <button type="button" onClick={() => onInspect(r.agent.id)} className="display min-w-0 truncate text-left text-[18px] hover:text-shu">{r.agent.name}</button>
                <Pct v={r.score} className={cx('text-[18px]', r.capped || r.score < 40 ? 'text-shu' : 'text-fg')} />
                <span className="col-span-2 min-w-0 sm:col-span-1">
                  {neg.length ? <ReasonTags items={neg} lang={lang} /> : <span className="text-[16px] text-dim">{L('Slightly behind on overall coverage.', 'Genel kapsamda biraz geride.')}</span>}
                </span>
                <span className="no-print col-span-2 sm:col-span-1 sm:justify-self-end">
                  <CompareButton agent={r.agent} compare={compare} onToggle={onToggleCompare} />
                </span>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Panel({ title, tone, count, children }: { title: string; tone?: 'good' | 'bad'; count?: number; children: ReactNode }) {
  return (
    <div className="bg-deck px-5 py-4 sm:px-6">
      <h3 className={cx('mb-2.5 flex items-center gap-2 text-[16px] font-bold', tone === 'good' ? 'text-matcha' : tone === 'bad' ? 'text-shu' : 'text-fg')}>
        {title}
        {count !== undefined && <span className="tabular text-[14px] font-normal text-faint">{count}</span>}
      </h3>
      {children}
    </div>
  )
}

function Tile({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="bg-ink px-5 py-3 sm:px-6">
      <div className="text-[13.5px] text-faint">{k}</div>
      <div className="mt-1 text-[16px] font-medium">{children}</div>
    </div>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-[16px] text-faint">{children}</p>
}

/** Petals fall once when the ranking first appears, then are gone. */
const BURST = [
  { l: 6, s: 12, d: 3.4, delay: 0.1, x: -8 }, { l: 18, s: 9, d: 4.2, delay: 0.5, x: -12 }, { l: 31, s: 13, d: 3.1, delay: 0.25, x: -6 },
  { l: 44, s: 8, d: 4.6, delay: 0.8, x: -14 }, { l: 56, s: 12, d: 3.6, delay: 0.15, x: -9 }, { l: 67, s: 10, d: 4.1, delay: 0.6, x: -11 },
  { l: 78, s: 14, d: 3.3, delay: 0.35, x: -7 }, { l: 89, s: 9, d: 4.4, delay: 0.9, x: -13 }, { l: 95, s: 11, d: 3.8, delay: 0.45, x: -10 },
]
function PetalBurst() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-8 h-[90vh] overflow-hidden motion-reduce:hidden">
      {BURST.map((p, i) => (
        <span
          key={i}
          className="petal once"
          style={{ left: `${p.l}%`, '--petal-s': `${p.s}px`, '--petal-d': `${p.d}s`, '--petal-delay': `${p.delay}s`, '--petal-x': `${p.x}vw`, '--petal-o': 0.7 } as CSSProperties}
        />
      ))}
    </div>
  )
}
