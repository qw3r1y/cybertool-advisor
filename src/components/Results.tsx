import { useRef, useState, type ReactNode } from 'react'
import { useLang } from '../lib/i18n'
import { providerLabel, type Answers, type Result } from '../lib/score'
import { Brush, Hanko, KANJI_NUM } from './art'
import { AccessBoxes, Dots, META_PROVIDERS } from './marks'
import { autonomyKey, Btn, CompareButton, cx, MaintTag, Meter, ToneDot } from './ui'

interface Props {
  results: Result[]
  answers: Answers
  onReset: () => void
  compare: string[]
  onToggleCompare: (id: string) => void
  onOpen: (id: string) => void
}

const TARGET: Record<string, [string, string]> = { web: ['Web', 'Web'], api: ['API', 'API'], source: ['Source code', 'Kaynak kod'], network: ['Network', 'Ağ'], cloud: ['Cloud', 'Bulut'] }

export function Results({ results, answers, onReset, compare, onToggleCompare, onOpen }: Props) {
  const { lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const [sel, setSel] = useState(results[0]?.agent.id)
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
    <div className="max-w-[1120px]">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p aria-hidden className="kanji text-[2.2rem] text-shu">結果</p>
          <h1 className="display mt-2 text-[clamp(2.1rem,4.4vw,3.6rem)]">{L('Your best matches', 'Sana en uygun olanlar')}</h1>
          <Brush className="mt-3 h-3 w-40 text-shu" />
        </div>
        <Btn onClick={onReset} className="no-print">{L('Start over', 'Baştan başla')}</Btn>
      </div>
      {picked.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm text-dim">{L('Based on', 'Seçimlerin')}:</span>
          {picked.map((c) => <span key={c} className="bg-deck-2 px-2 py-0.5 text-[13px]">{c}</span>)}
        </div>
      )}

      {/* Podium: the top three side by side, scannable in seconds */}
      <ol className="mt-8 grid gap-3 md:grid-cols-3">
        {top.map((r, i) => {
          const on = r.agent.id === selected?.agent.id
          const good = r.reasons.filter((x) => x.tone === 'good').length
          const warn = r.reasons.filter((x) => x.tone !== 'good').length
          return (
            <li key={r.agent.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => inspect(r.agent.id)}
                className={cx(
                  'plate group relative flex h-full w-full flex-col overflow-hidden border p-5 text-left transition-colors',
                  on ? 'border-fg bg-fg text-paper' : 'border-rule bg-deck hover:border-fg',
                )}
              >
                {i === 0 && <span aria-hidden className={cx('pointer-events-none absolute -top-16 -right-14 size-44 rounded-full', on ? 'bg-shu' : 'bg-shu/90')} />}
                <span className="relative flex items-center gap-2.5">
                  {i === 0 ? <Hanko char="将" size={30} className="-rotate-3" /> : <span className={cx('kanji text-2xl', on ? 'text-shu' : 'text-faint')}>{KANJI_NUM[i]}</span>}
                  <span className={cx('text-sm', on ? 'text-paper/75' : 'text-dim')}>{i === 0 ? L('Best fit', 'En uygun') : L(`Rank ${i + 1}`, `${i + 1}. sıra`)}</span>
                </span>
                <span className="relative mt-4 flex items-end justify-between gap-3">
                  <span className="display text-[26px] leading-tight">{r.agent.name}</span>
                  <span className={cx('display tabular text-[42px] leading-none', i === 0 && 'text-paper', !on && i !== 0 && (r.score < 40 ? 'text-shu' : 'text-fg'))}>{r.score}<span className="text-[0.45em]">%</span></span>
                </span>
                <span className="relative mt-3 block"><Meter value={r.score} size="sm" /></span>
                <span className={cx('relative mt-3 text-[14px] leading-snug', on ? 'text-paper/80' : 'text-dim')}>{r.agent.tagline[lang]}</span>
                <span className={cx('relative mt-auto flex items-center gap-4 pt-4 text-[13px]', on ? 'text-paper/80' : 'text-dim')}>
                  <span className="flex items-center gap-1.5"><span aria-hidden className="size-[7px] rotate-45 bg-matcha" />{good} {L('reasons', 'neden')}</span>
                  <span className="flex items-center gap-1.5"><span aria-hidden className={cx('size-[7px] rotate-45', warn ? 'bg-shu' : 'bg-rule-2')} />{warn} {L('caveats', 'uyarı')}</span>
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
          <Detail r={selected} compare={compare} onToggleCompare={onToggleCompare} onOpen={onOpen} />
        </section>
      )}

      {/* The rest */}
      {close.length > 0 && (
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
      {poor.length > 0 && (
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

function Detail({ r, compare, onToggleCompare, onOpen }: { r: Result; compare: string[]; onToggleCompare: (id: string) => void; onOpen: (id: string) => void }) {
  const { t, l, lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const a = r.agent
  const good = r.reasons.filter((x) => x.tone === 'good')
  const bad = r.reasons.filter((x) => x.tone !== 'good')
  const direct = a.providers.filter((p) => !(META_PROVIDERS as readonly string[]).includes(p))
  const meta = a.providers.filter((p) => (META_PROVIDERS as readonly string[]).includes(p))
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="display text-[24px]">{a.name}</h2>
          <MaintTag m={a.maintenance} />
          <span className="text-sm text-dim">{a.license}</span>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <Btn onClick={() => onOpen(a.id)} className="py-1.5 text-sm">{t('details')}</Btn>
          <CompareButton agent={a} compare={compare} onToggle={onToggleCompare} />
        </div>
      </header>

      {r.capped && <p className="mx-5 mt-4 border-l-2 border-shu bg-shu/[0.07] px-4 py-2.5 text-[15px] text-shu sm:mx-6">{t('cappedBecause')} {r.capped[lang]}.</p>}

      {/* Why / watch out */}
      <div className="grid gap-px bg-rule sm:grid-cols-2">
        <Panel title={L('Why it fits', 'Neden uygun')} tone="good" count={good.length}>
          {good.length ? <List items={good.map((x) => ({ tone: x.tone, text: x.text[lang] }))} /> : <Empty>{L('Answer more questions to see reasons.', 'Gerekçe görmek için daha çok soru cevapla.')}</Empty>}
        </Panel>
        <Panel title={L('Watch out for', 'Dikkat')} tone="bad" count={bad.length}>
          {bad.length ? <List items={bad.map((x) => ({ tone: x.tone, text: x.text[lang] }))} /> : <Empty>{L('Nothing conflicts with your answers.', 'Cevaplarınla çelişen bir şey yok.')}</Empty>}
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
            {direct.map((p) => <span key={p} className="bg-fg px-2 py-0.5 text-[12.5px] text-paper">{providerLabel(p)}</span>)}
            {meta.map((p) => (
              <span key={p} className="border border-dashed border-rule-2 px-2 py-0.5 text-[12.5px]">
                {({ 'openai-compatible': L('+ any OpenAI-compatible endpoint', '+ OpenAI uyumlu her uç nokta'), litellm: L('+ LiteLLM (100+ providers)', '+ LiteLLM (100+ sağlayıcı)'), 'mcp-client': L('Your MCP client’s model', 'MCP istemcinin modeli') } as Record<string, string>)[p]}
              </span>
            ))}
          </div>
          {a.localLlm && <p className="mt-2 text-[14px] text-matcha">{L('Runs on local models too.', 'Yerel modellerle de çalışır.')}</p>}
        </Panel>
        <Panel title={L('Cost', 'Maliyet')}>
          <p className="text-[14.5px]">{l(a.pricing)}</p>
        </Panel>
        <Panel title={L('Strengths', 'Güçlü yanlar')} tone="good">
          <List items={a.strengths.map((s) => ({ tone: 'good' as const, text: l(s) }))} />
        </Panel>
        <Panel title={L('Limitations', 'Sınırlamalar')} tone="bad">
          <List items={a.limitations.map((s) => ({ tone: 'bad' as const, text: l(s) }))} />
        </Panel>
      </div>
      <p className="display border-t border-rule px-5 py-4 text-[18px] leading-snug sm:px-6">
        <span className="kanji mr-2 text-shu">異</span>
        {l(a.differentiator)}
        <span className="mt-1 block font-sans text-[14px] text-dim">{l(a.setupWhy)}</span>
      </p>
    </>
  )
}

function Others({ title, hint, kanji, items, results, onInspect, compare, onToggleCompare }: { title: string; hint: string; kanji: string; items: Result[]; results: Result[]; onInspect: (id: string) => void; compare: string[]; onToggleCompare: (id: string) => void }) {
  const { lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const [open, setOpen] = useState<string | null>(null)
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
          const main = r.capped ? `${L('Capped:', 'Sınırlandı:')} ${r.capped[lang]}` : neg[0]?.text[lang] ?? L('Slightly behind on overall coverage.', 'Genel kapsamda biraz geride.')
          const more = (r.capped ? neg : neg.slice(1)).map((x) => x.text[lang])
          const isOpen = open === r.agent.id
          return (
            <li key={r.agent.id} className="border-b border-rule">
              <div className="grid items-center gap-3 py-3 sm:grid-cols-[40px_180px_150px_1fr_auto]">
                <span className="kanji hidden text-lg text-faint sm:block">{KANJI_NUM[rank] ?? rank + 1}</span>
                <button type="button" onClick={() => onInspect(r.agent.id)} className="display text-left text-[18px] hover:text-shu">{r.agent.name}</button>
                <span className="flex items-center gap-2.5">
                  <span className={cx('display tabular w-11 text-[18px]', r.capped || r.score < 40 ? 'text-shu' : 'text-fg')}>{r.score}%</span>
                  <span className="flex-1"><Meter value={r.score} size="sm" /></span>
                </span>
                <span className="flex min-w-0 items-start gap-2 text-[14.5px]">
                  <ToneDot tone={r.capped ? 'bad' : (neg[0]?.tone ?? 'warn')} />
                  <span className="min-w-0">
                    {main}
                    {more.length > 0 && (
                      <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.agent.id)} className="ml-2 text-[13px] text-dim underline decoration-rule-2 underline-offset-4 hover:text-fg">
                        {isOpen ? L('less', 'daha az') : `+${more.length} ${L('more', 'neden daha')}`}
                      </button>
                    )}
                  </span>
                </span>
                <span className="no-print flex gap-2 justify-self-start sm:justify-self-end">
                  <CompareButton agent={r.agent} compare={compare} onToggle={onToggleCompare} />
                </span>
              </div>
              {isOpen && (
                <ul className="ink-in grid gap-1 pb-3 text-[14px] text-dim sm:pl-[372px]">
                  {more.map((m) => <li key={m} className="flex gap-2"><ToneDot tone="warn" />{m}</li>)}
                </ul>
              )}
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
      <h3 className={cx('mb-2.5 flex items-center gap-2 text-[15px] font-bold', tone === 'good' ? 'text-matcha' : tone === 'bad' ? 'text-shu' : 'text-fg')}>
        {title}
        {count !== undefined && <span className="tabular text-[13px] font-normal text-faint">{count}</span>}
      </h3>
      {children}
    </div>
  )
}

function Tile({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="bg-ink px-5 py-3 sm:px-6">
      <div className="text-[12px] text-faint">{k}</div>
      <div className="mt-1 text-[14.5px] font-medium">{children}</div>
    </div>
  )
}

function List({ items }: { items: { tone: 'good' | 'warn' | 'bad'; text: string }[] }) {
  return (
    <ul className="grid gap-1.5 text-[14.5px]">
      {items.map((x, i) => <li key={i} className="flex gap-2.5"><ToneDot tone={x.tone} />{x.text}</li>)}
    </ul>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-[14.5px] text-faint">{children}</p>
}
