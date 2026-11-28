import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { agents } from '../data/agents'
import type { Agent, Classification, L10n, Lang } from '../data/types'
import { useLang } from '../lib/i18n'
import { TARGET_LABEL } from './AgentProfile'
import { Brush } from './art'
import { autonomyKey, cx, MaintTag, setupKey, Stars, Tag } from './ui'

export const CLASS_LABEL: Record<Classification, L10n> = {
  'fully-autonomous': { en: 'Fully autonomous', tr: 'Tamamen otonom' },
  'semi-autonomous': { en: 'Semi-autonomous', tr: 'Yarı otonom' },
  'ai-assisted': { en: 'AI-assisted', tr: 'AI destekli' },
  'multi-agent': { en: 'Multi-agent', tr: 'Çok ajanlı' },
  'black-box': { en: 'Black-box', tr: 'Black-box' },
  'white-box': { en: 'White-box', tr: 'White-box' },
  'grey-box': { en: 'Grey-box', tr: 'Grey-box' },
  web: { en: 'Web apps', tr: 'Web uygulaması' },
  api: { en: 'API', tr: 'API' },
  network: { en: 'Network', tr: 'Ağ' },
  cloud: { en: 'Cloud', tr: 'Bulut' },
  'source-aware': { en: 'Source-code aware', tr: 'Kaynak koda duyarlı' },
  'vuln-discovery': { en: 'Vulnerability discovery', tr: 'Zafiyet keşfi' },
  'exploit-validation': { en: 'Exploitation and validation', tr: 'İstismar ve doğrulama' },
  'auto-reporting': { en: 'Autonomous reporting', tr: 'Otonom raporlama' },
}

const tl = (en: string, tr: string): L10n => ({ en, tr })

// Filters: the questions people actually ask when scanning a catalogue.
type Quick = { id: string; label: L10n; hint?: L10n; test: (a: Agent) => boolean }
const hasP = (a: Agent, p: string) => a.providers.includes(p as never) || (a.providers.includes('litellm') && !['ollama', 'subscription'].includes(p))
const PROVIDER_FILTERS = ['anthropic', 'openai', 'gemini', 'deepseek', 'openrouter', 'xai', 'bedrock', 'ollama', 'subscription'] as const
const PROVIDER_NAMES: Record<(typeof PROVIDER_FILTERS)[number], L10n> = {
  anthropic: tl('Anthropic', 'Anthropic'),
  openai: tl('OpenAI', 'OpenAI'),
  gemini: tl('Gemini', 'Gemini'),
  deepseek: tl('DeepSeek', 'DeepSeek'),
  openrouter: tl('OpenRouter', 'OpenRouter'),
  xai: tl('xAI (Grok)', 'xAI (Grok)'),
  bedrock: tl('AWS Bedrock', 'AWS Bedrock'),
  ollama: tl('Ollama', 'Ollama'),
  subscription: tl('Claude / ChatGPT subscription', 'Claude / ChatGPT aboneliği'),
}
const QUICK: { id: string; kanji: string; group: L10n; items: Quick[] }[] = [
  {
    id: 'target',
    kanji: '的',
    group: tl('Target', 'Hedef'),
    items: [
      { id: 't-web', label: tl('Web apps', 'Web uygulaması'), hint: tl('Sites and web apps in a browser', 'Tarayıcıdan erişilen siteler'), test: (a) => a.targets.includes('web') },
      { id: 't-api', label: tl('API', 'API'), hint: tl('REST, GraphQL, OpenAPI specs', 'REST, GraphQL, OpenAPI tanımları'), test: (a) => a.targets.includes('api') },
      { id: 't-src', label: tl('Source code', 'Kaynak kod'), hint: tl('Reads your repository', 'Deponu okuyarak test eder'), test: (a) => a.targets.includes('source') },
      { id: 't-net', label: tl('Network', 'Ağ'), hint: tl('Hosts, ports and services', 'Host, port ve servisler'), test: (a) => a.targets.includes('network') },
      { id: 't-cloud', label: tl('Cloud', 'Bulut'), hint: tl('AWS, Azure, GCP', 'AWS, Azure, GCP'), test: (a) => a.targets.includes('cloud') },
    ],
  },
  {
    id: 'how',
    kanji: '法',
    group: tl('How it works', 'Nasıl çalışır'),
    items: [
      { id: 'full', label: tl('Fully autonomous', 'Tamamen otonom'), hint: tl('Runs end to end on its own', 'Baştan sona kendi başına çalışır'), test: (a) => a.autonomy === 'full' },
      { id: 'multi', label: tl('Multi-agent', 'Çok ajanlı'), hint: tl('A team of specialised agents', 'Uzman ajanlardan oluşan ekip'), test: (a) => a.multiAgent === true },
      { id: 'proof', label: tl('Validates findings', 'Bulguyu doğrular'), hint: tl('Documented proof step before reporting', 'Raporlamadan önce dokümante kanıt adımı'), test: (a) => a.validation !== null },
      { id: 'approve', label: tl('Human approval', 'İnsan onayı'), hint: tl('You approve or steer each step', 'Adımları sen onaylar veya yönetirsin'), test: (a) => /approv|onay|human-in-the-loop|interactive/i.test(a.human.en) },
    ],
  },
  {
    id: 'run',
    kanji: '場',
    group: tl('Runs on', 'Çalıştığı yer'),
    items: [
      { id: 'local', label: tl('Local LLM', 'Yerel LLM'), hint: tl('Works without any API key', 'API anahtarı olmadan çalışır'), test: (a) => a.localLlm === true },
      { id: 'nodocker', label: tl('No Docker needed', 'Docker gerekmez'), hint: tl('Docker optional or unused', 'Docker opsiyonel veya kullanılmıyor'), test: (a) => a.docker !== 'required' },
      { id: 'win', label: tl('Windows', 'Windows'), hint: tl('Native or through WSL2', 'Yerel veya WSL2 üzerinden'), test: (a) => a.platforms.includes('windows') || a.platforms.includes('wsl2') },
      { id: 'easy', label: tl('Easy setup', 'Kolay kurulum'), hint: tl('One command or a short installer', 'Tek komut veya kısa bir kurulum'), test: (a) => a.setup === 'low' },
    ],
  },
  {
    id: 'llm',
    kanji: '脳',
    group: tl('LLM provider', 'LLM sağlayıcısı'),
    items: PROVIDER_FILTERS.map((p) => ({ id: `p-${p}`, label: PROVIDER_NAMES[p], test: (a: Agent) => hasP(a, p) })),
  },
]
const QUICK_ALL = QUICK.flatMap((g) => g.items)

type SortKey = 'stars' | 'updated' | 'setup' | 'name' | 'autonomy'
const SORTS: { k: SortKey; l: L10n }[] = [
  { k: 'stars', l: tl('Most popular', 'En popüler') },
  { k: 'updated', l: tl('Recently updated', 'Son güncellenen') },
  { k: 'setup', l: tl('Easiest setup', 'En kolay kurulum') },
  { k: 'autonomy', l: tl('Most autonomous', 'En otonom') },
  { k: 'name', l: tl('Name', 'İsim') },
]
const SETUP_RANK = { low: 0, medium: 1, high: 2 }
const AUTO_RANK = { full: 0, semi: 1, assisted: 2 }

function sortAgents(list: Agent[], k: SortKey) {
  const s = [...list]
  s.sort((x, y) => {
    // Archived projects always sink to the bottom.
    const arch = Number(x.maintenance === 'archived') - Number(y.maintenance === 'archived')
    if (arch) return arch
    if (k === 'stars') return y.stars - x.stars
    if (k === 'updated') return y.lastPush.localeCompare(x.lastPush)
    if (k === 'setup') return SETUP_RANK[x.setup] - SETUP_RANK[y.setup] || y.stars - x.stars
    if (k === 'autonomy') return AUTO_RANK[x.autonomy] - AUTO_RANK[y.autonomy] || y.stars - x.stars
    return x.name.localeCompare(y.name)
  })
  return s
}

const TODAY = new Date('2026-11-28T00:00:00Z').getTime()
function ago(date: string, lang: Lang) {
  const days = Math.max(0, Math.round((TODAY - new Date(date).getTime()) / 86400000))
  if (days === 0) return lang === 'tr' ? 'bugün' : 'today'
  if (days < 31) return lang === 'tr' ? `${days} gün önce` : `${days}d ago`
  const m = Math.round(days / 30)
  return lang === 'tr' ? `${m} ay önce` : `${m} mo ago`
}

const ACCESS_SHORT = { black: 'B', white: 'W', grey: 'G' } as const
const ACCESS_FULL = { black: 'Black-box', white: 'White-box', grey: 'Grey-box' } as const

export function Catalog({ compare, onToggleCompare, onOpen }: { compare: string[]; onToggleCompare: (id: string) => void; onOpen: (id: string) => void }) {
  const { t, l, lang } = useLang()
  const [q, setQ] = useState('')
  const [quick, setQuick] = useState<string[]>([])
  const [sort, setSort] = useState<SortKey>('stars')
  const [view, setView] = useState<'cards' | 'table'>(() => (localStorage.getItem('cta-catalog-view') as 'cards' | 'table') || 'cards')
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)

  const setV = (v: 'cards' | 'table') => {
    setView(v)
    localStorage.setItem('cta-catalog-view', v)
  }

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const tests = QUICK_ALL.filter((x) => quick.includes(x.id))
    const filtered = agents
      .filter((a) => tests.every((x) => x.test(a)))
      .filter((a) => !needle || [a.name, a.tagline.en, a.tagline.tr, a.architecture.en, a.differentiator.en, a.differentiator.tr, ...(a.vulnClasses ?? [])].join(' ').toLowerCase().includes(needle))
    return sortAgents(filtered, sort)
  }, [q, quick, sort])

  const toggleQuick = (id: string) => setQuick((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const countFor = (x: Quick) => agents.filter((a) => QUICK_ALL.filter((y) => quick.includes(y.id) && y.id !== x.id).every((y) => y.test(a)) && x.test(a)).length

  return (
    <div className="pb-24">
      <p aria-hidden className="kanji text-[2.2rem] text-shu">録</p>
      <h1 className="display mt-2 text-[clamp(2.1rem,4.4vw,3.6rem)]">{t('catalogTitle')}</h1>
      <Brush className="mt-3 h-3 w-40 text-shu" />
      <p className="mt-4 max-w-[64ch] text-dim">{t('catalogLead')}</p>

      {/* Toolbar */}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[240px] flex-1">
          <span className="sr-only">{t('search')}</span>
          <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint">
            <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="m13 13 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={L('Search: name, "GraphQL", "IDOR", "Kubernetes"…', 'Ara: isim, "GraphQL", "IDOR", "SSRF"…')}
            className="w-full border border-rule-2 bg-deck py-2.5 pr-3 pl-9 placeholder:text-faint focus:border-shu focus:outline-none"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-dim">
          {L('Sort', 'Sırala')}
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="border border-rule-2 bg-deck px-3 py-2.5 text-fg focus:border-shu focus:outline-none">
            {SORTS.map((s) => <option key={s.k} value={s.k}>{l(s.l)}</option>)}
          </select>
        </label>
        <div role="group" aria-label={L('View', 'Görünüm')} className="flex border border-rule-2 p-0.5">
          {(['cards', 'table'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setV(v)} className={cx('px-3 py-2 text-sm', view === v ? 'bg-fg text-paper' : 'text-dim hover:text-fg')}>
              {v === 'cards' ? L('Cards', 'Kart') : L('Table', 'Tablo')}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {QUICK.map((g) => (
          <FilterMenu key={g.id} g={g} active={quick} onToggle={toggleQuick} countFor={countFor} />
        ))}
      </div>
      {quick.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={L('Active filters', 'Aktif filtreler')}>
          {QUICK_ALL.filter((x) => quick.includes(x.id)).map((x) => (
            <li key={x.id} className="ink-in">
              <button type="button" onClick={() => toggleQuick(x.id)} className="group flex items-center gap-2 bg-fg py-1 pr-2 pl-3 text-sm text-paper hover:bg-shu">
                {l(x.label)}
                <span aria-hidden className="text-paper/60 group-hover:text-paper">✕</span>
                <span className="sr-only">{L('Remove filter', 'Filtreyi kaldır')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-dim" aria-live="polite">
          {L(`${list.length} of ${agents.length} agents`, `${agents.length} ajandan ${list.length} tanesi`)}
        </p>
        {(quick.length > 0 || q) && (
          <button type="button" onClick={() => { setQuick([]); setQ('') }} className="text-sm text-dim underline decoration-rule-2 underline-offset-4 hover:text-shu">
            {t('clearFilters')}
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <p className="plate mt-4 border border-dashed border-rule-2 bg-deck p-8 text-dim">{t('noResults')}</p>
      ) : view === 'cards' ? (
        <ul className="mt-4 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {list.map((a) => <AgentCard key={a.id} a={a} inCompare={compare.includes(a.id)} full={compare.length >= 5} onToggleCompare={onToggleCompare} onOpen={onOpen} />)}
        </ul>
      ) : (
        <AgentTable list={list} sort={sort} setSort={setSort} compare={compare} onToggleCompare={onToggleCompare} onOpen={onOpen} />
      )}

      {compare.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-fg bg-fg text-paper lg:left-[256px]">
          <div className="flex flex-wrap items-center gap-3 px-5 py-3 sm:px-8 lg:px-14">
            <span className="kanji text-xl text-shu">比</span>
            <span className="text-sm">{L(`${compare.length} selected to compare`, `Karşılaştırmak için ${compare.length} ajan seçildi`)}</span>
            <span className="hidden truncate text-sm text-paper/70 md:inline">{compare.map((id) => agents.find((a) => a.id === id)?.name).join(', ')}</span>
            <a href="#/compare" className="plate-sm ml-auto bg-shu px-5 py-2 text-sm font-bold text-paper hover:bg-[#931a2f]">
              {compare.length < 2 ? L('Pick one more', 'Bir tane daha seç') : L('Compare now', 'Şimdi karşılaştır')}
            </a>
          </div>
        </div>
      )}
    </div>
  )
}

function FilterMenu({ g, active, onToggle, countFor }: { g: (typeof QUICK)[number]; active: string[]; onToggle: (id: string) => void; countFor: (x: Quick) => number }) {
  const { l } = useLang()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const n = g.items.filter((x) => active.includes(x.id)).length

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(!open)}
        className={cx(
          'flex items-center gap-2.5 border py-2 pr-3 pl-2.5 text-[15px] transition-colors',
          n ? 'border-fg bg-fg text-paper' : open ? 'border-fg bg-deck' : 'border-rule-2 bg-deck hover:border-fg',
        )}
      >
        <span aria-hidden className={cx('kanji text-[17px]', n ? 'text-shu' : 'text-faint')}>{g.kanji}</span>
        {l(g.group)}
        {n > 0 && <span className="tabular grid size-5 place-items-center bg-shu text-[12px] text-paper">{n}</span>}
        <span aria-hidden className={cx('ml-0.5 size-[7px] border-r-[1.5px] border-b-[1.5px] border-current transition-transform', open ? 'translate-y-0.5 -rotate-[135deg]' : '-translate-y-0.5 rotate-45')} />
      </button>
      {open && (
        <div role="group" aria-label={l(g.group)} className="ink-in plate absolute top-[calc(100%+6px)] left-0 z-30 w-[320px] border border-fg bg-deck p-2 shadow-[6px_6px_0_rgba(26,23,22,.12)]">
          {g.items.map((x) => {
            const on = active.includes(x.id)
            const c = countFor(x)
            return (
              <button
                key={x.id}
                type="button"
                role="checkbox"
                aria-checked={on}
                disabled={!on && c === 0}
                onClick={() => onToggle(x.id)}
                className={cx('group flex w-full items-center gap-3 px-2.5 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-35', on ? 'bg-shu/10' : 'hover:bg-deck-2')}
              >
                <span aria-hidden className={cx('grid size-[18px] shrink-0 place-items-center border-[1.5px] transition-colors', on ? 'border-shu bg-shu' : 'border-rule-2 group-hover:border-fg')}>
                  {on && (
                    <svg viewBox="0 0 12 12" className="size-3 text-paper">
                      <path d="M2.2 6.4 4.8 8.8 9.8 3.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" className="animate-slash" />
                    </svg>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cx('block text-[15px]', on && 'font-bold')}>{l(x.label)}</span>
                  {x.hint && <span className="block text-[13px] leading-snug text-faint">{l(x.hint)}</span>}
                </span>
                <span className="flex w-14 shrink-0 flex-col items-end gap-1">
                  <span className="tabular text-[13px] text-dim">{c}</span>
                  <span aria-hidden className="h-[3px] w-full bg-rule">
                    <span className="block h-full bg-fg transition-[width] duration-300" style={{ width: `${(c / agents.length) * 100}%` }} />
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Check({ on, full, onClick, label }: { on: boolean; full: boolean; onClick: () => void; label: string }) {
  return (
    <label className={cx('flex cursor-pointer items-center gap-2 text-sm select-none', full && !on && 'cursor-not-allowed opacity-40')}>
      <input type="checkbox" checked={on} disabled={full && !on} onChange={onClick} className="size-4 accent-[var(--color-shu)]" />
      <span className={on ? 'text-fg' : 'text-dim'}>{label}</span>
    </label>
  )
}

function Spec({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] text-faint">{k}</dt>
      <dd className="mt-0.5 truncate text-[14px] font-medium">{children}</dd>
    </div>
  )
}

function Yes({ v, lang }: { v: boolean | null; lang: Lang }) {
  if (v === null) return <span className="text-faint">{lang === 'tr' ? 'Bilinmiyor' : 'Unknown'}</span>
  return v ? <span className="text-matcha">{lang === 'tr' ? 'Var' : 'Yes'}</span> : <span className="text-faint">{lang === 'tr' ? 'Yok' : 'No'}</span>
}

function AgentCard({ a, inCompare, full, onToggleCompare, onOpen }: { a: Agent; inCompare: boolean; full: boolean; onToggleCompare: (id: string) => void; onOpen: (id: string) => void }) {
  const { t, l, lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  return (
    <li className={cx('plate relative flex flex-col border bg-deck transition-colors', inCompare ? 'border-shu' : 'border-rule hover:border-rule-2', a.maintenance === 'archived' && 'opacity-75')}>
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <button type="button" onClick={() => onOpen(a.id)} className="wide text-left text-[22px] leading-tight hover:text-shu">{a.name}</button>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Stars n={a.stars} />
            <span className="text-sm text-faint">{L('updated', 'güncelleme')} {ago(a.lastPush, lang)}</span>
          </div>
        </div>
        <MaintTag m={a.maintenance} />
      </div>

      <p className="mt-3 px-5 text-[15px] text-dim">{l(a.differentiator)}</p>

      <dl className="mx-5 mt-4 grid grid-cols-3 gap-x-4 gap-y-3 border-t border-rule pt-4">
        <Spec k={L('Autonomy', 'Otonomi')}>{t(autonomyKey[a.autonomy])}</Spec>
        <Spec k={L('Access', 'Erişim')}>
          <span className="flex gap-1">
            {(['black', 'grey', 'white'] as const).map((x) => (
              <abbr key={x} title={ACCESS_FULL[x]} className={cx('grid size-5 place-items-center text-[11px] font-bold no-underline', a.access.includes(x) ? 'bg-fg text-paper' : 'border border-rule-2 text-faint')}>
                {ACCESS_SHORT[x]}
              </abbr>
            ))}
          </span>
        </Spec>
        <Spec k={L('Setup', 'Kurulum')}>{t(setupKey[a.setup])}</Spec>
        <Spec k={L('Local LLM', 'Yerel LLM')}><Yes v={a.localLlm} lang={lang} /></Spec>
        <Spec k="Docker">{{ required: L('Required', 'Gerekli'), optional: L('Optional', 'Opsiyonel'), none: L('Not used', 'Yok') }[a.docker]}</Spec>
        <Spec k={L('Validation', 'Doğrulama')}><Yes v={a.validation !== null ? true : null} lang={lang} /></Spec>
      </dl>

      <div className="mx-5 mt-4 mb-5 flex flex-wrap gap-1.5">
        {a.targets.map((x) => <Tag key={x}>{TARGET_LABEL[x][lang]}</Tag>)}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-rule px-5 py-3.5">
        <Check on={inCompare} full={full} onClick={() => onToggleCompare(a.id)} label={L('Compare', 'Karşılaştır')} />
        <button type="button" onClick={() => onOpen(a.id)} className="text-sm font-bold text-fg underline decoration-shu decoration-2 underline-offset-4 hover:text-shu">
          {t('details')}
        </button>
      </div>
    </li>
  )
}

function AgentTable({ list, sort, setSort, compare, onToggleCompare, onOpen }: { list: Agent[]; sort: SortKey; setSort: (k: SortKey) => void; compare: string[]; onToggleCompare: (id: string) => void; onOpen: (id: string) => void }) {
  const { t, lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const Head = ({ k, children, className }: { k?: SortKey; children: ReactNode; className?: string }) => (
    <th scope="col" aria-sort={k && sort === k ? 'descending' : undefined} className={cx('px-3 py-3 text-left text-[13px] font-bold whitespace-nowrap text-dim', className)}>
      {k ? (
        <button type="button" onClick={() => setSort(k)} className={cx('flex items-center gap-1 hover:text-fg', sort === k && 'text-shu')}>
          {children}
          <span aria-hidden className={cx('text-[10px]', sort === k ? 'opacity-100' : 'opacity-30')}>▼</span>
        </button>
      ) : (
        children
      )}
    </th>
  )
  return (
    <div className="mt-4 overflow-x-auto border border-rule bg-deck">
      <table className="w-full min-w-[1240px] border-collapse text-[14px]">
        <thead className="border-b border-rule-2 bg-deck-2">
          <tr>
            <Head className="w-10"><span className="sr-only">{L('Compare', 'Karşılaştır')}</span></Head>
            <Head k="name">{L('Agent', 'Ajan')}</Head>
            <Head k="autonomy">{L('Autonomy', 'Otonomi')}</Head>
            <Head>{L('Access', 'Erişim')}</Head>
            <Head>{L('Targets', 'Hedefler')}</Head>
            <Head>{L('Local LLM', 'Yerel LLM')}</Head>
            <Head>Docker</Head>
            <Head k="setup">{L('Setup', 'Kurulum')}</Head>
            <Head>{L('Status', 'Durum')}</Head>
            <Head k="updated">{L('Updated', 'Güncelleme')}</Head>
            <Head k="stars">{L('Stars', 'Yıldız')}</Head>
            <Head>{L('License', 'Lisans')}</Head>
          </tr>
        </thead>
        <tbody>
          {list.map((a) => {
            const on = compare.includes(a.id)
            return (
              <tr key={a.id} className={cx('border-t border-rule transition-colors hover:bg-deck-2', on && 'bg-shu/[0.06]', a.maintenance === 'archived' && 'opacity-70')}>
                <td className="px-3 py-3">
                  <input type="checkbox" aria-label={`${L('Compare', 'Karşılaştır')} ${a.name}`} checked={on} disabled={!on && compare.length >= 5} onChange={() => onToggleCompare(a.id)} className="size-4 accent-[var(--color-shu)]" />
                </td>
                <th scope="row" className="px-3 py-3 text-left">
                  <button type="button" onClick={() => onOpen(a.id)} className="wide text-[16px] whitespace-nowrap hover:text-shu">{a.name}</button>
                </th>
                <td className="px-3 py-3 whitespace-nowrap">{t(autonomyKey[a.autonomy])}</td>
                <td className="px-3 py-3 whitespace-nowrap">{a.access.map((x) => ACCESS_FULL[x].replace('-box', '')).join(' / ')}</td>
                <td className="min-w-[230px] px-3 py-3">{a.targets.map((x) => TARGET_LABEL[x][lang]).join(', ')}</td>
                <td className="px-3 py-3"><Yes v={a.localLlm} lang={lang} /></td>
                <td className="px-3 py-3 whitespace-nowrap">{{ required: L('Required', 'Gerekli'), optional: L('Optional', 'Opsiyonel'), none: '–' }[a.docker]}</td>
                <td className="px-3 py-3 whitespace-nowrap">{t(setupKey[a.setup])}</td>
                <td className="px-3 py-3"><MaintTag m={a.maintenance} /></td>
                <td className="tabular px-3 py-3 whitespace-nowrap text-dim">{ago(a.lastPush, lang)}</td>
                <td className="tabular px-3 py-3 whitespace-nowrap">{a.stars.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')}</td>
                <td className="px-3 py-3 whitespace-nowrap text-dim">{a.license?.split(' ')[0]}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
