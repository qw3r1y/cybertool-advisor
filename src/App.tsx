import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Advisor } from './components/Advisor'
import { AgentProfile } from './components/AgentProfile'
import { Catalog } from './components/Catalog'
import { Compare } from './components/Compare'
import { Environment } from './components/Environment'
import { CommandPalette } from './components/CommandPalette'
import { News } from './components/News'
import { Scenarios } from './components/Scenarios'
import { Hanko, Splash } from './components/art'
import { cx } from './components/ui'
import { agentById, agents, statsUpdatedAt } from './data/agents'
import { questions } from './data/questions'
import { scenarios } from './data/scenarios'
import { useLang, type StringKey } from './lib/i18n'
import { readSharedAnswers } from './lib/share'
import { answeredCount, emptyAnswers, normalizeAnswers, scoreAgent, type Answers } from './lib/score'

type View = 'advisor' | 'scenarios' | 'catalog' | 'compare' | 'env' | 'news'
const NAV: { v: View; k: StringKey; short: [string, string]; kanji: string }[] = [
  { v: 'advisor', k: 'navAdvisor', short: ['Find', 'Bul'], kanji: '選' },
  { v: 'scenarios', k: 'navScenarios', short: ['Scenarios', 'Senaryo'], kanji: '策' },
  { v: 'catalog', k: 'navCatalog', short: ['Catalog', 'Katalog'], kanji: '録' },
  { v: 'compare', k: 'navCompare', short: ['Compare', 'Kıyasla'], kanji: '比' },
  { v: 'env', k: 'navEnv', short: ['My setup', 'Ortam'], kanji: '陣' },
  { v: 'news', k: 'navNews', short: ['News', 'Haber'], kanji: '報' },
]

function readHash(): View {
  const h = location.hash.replace('#/', '').split('?')[0] as View
  return NAV.some((n) => n.v === h) ? h : 'advisor'
}

function usePersist<T>(key: string, init: T) {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : init
    } catch {
      return init
    }
  })
  useEffect(() => localStorage.setItem(key, JSON.stringify(v)), [key, v])
  return [v, setV] as const
}

export default function App() {
  const { t, lang, setLang } = useLang()
  const [view, setView] = useState<View>(readHash)
  const [rawAnswers, setAnswers] = usePersist<Answers>('cta-answers', emptyAnswers)
  const answers = useMemo(() => normalizeAnswers(rawAnswers), [rawAnswers])
  const [step, setStep] = usePersist<number>('cta-step-v2', -1)
  const [compare, setCompare] = usePersist<string[]>('cta-compare', [])
  const [open, setOpen] = useState<string | null>(null)
  const [palette, setPalette] = useState(false)
  const [splash, setSplash] = useState(() => {
    if (sessionStorage.getItem('cta-splash') || matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    sessionStorage.setItem('cta-splash', '1')
    return true
  })
  const endSplash = useCallback(() => setSplash(false), [])

  // Ink wipe between pages, but not on the very first render.
  const firstView = useRef(true)
  const [wipeKey, setWipeKey] = useState(0)
  useEffect(() => {
    if (firstView.current) {
      firstView.current = false
      return
    }
    setWipeKey((k) => k + 1)
  }, [view])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((v) => !v)
      } else if (e.key === '/' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault()
        setPalette(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const applyScenario = useCallback(
    (a: Answers) => {
      setAnswers(a)
      setStep(questions.length)
      location.hash = '#/advisor'
    },
    [setAnswers, setStep],
  )
  const compareThese = useCallback(
    (ids: string[]) => {
      setCompare(ids.slice(0, 5))
      location.hash = '#/compare'
    },
    [setCompare],
  )
  const pages = useMemo(() => NAV.map((n) => ({ label: t(n.k), kanji: n.kanji, go: () => (location.hash = `#/${n.v}`) })), [t])

  // A shared link (#/advisor?r=...) opens straight on those results.
  useEffect(() => {
    const apply = () => {
      const shared = readSharedAnswers()
      if (shared) {
        setAnswers(shared)
        setStep(questions.length)
        history.replaceState(null, '', '#/advisor') // keep later edits from being overwritten on reload
      }
    }
    apply()
    window.addEventListener('hashchange', apply)
    return () => window.removeEventListener('hashchange', apply)
  }, [setAnswers, setStep])

  useEffect(() => {
    const on = () => setView(readHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [view, step])

  const toggleCompare = useCallback(
    (id: string) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 5 ? c : [...c, id])),
    [setCompare],
  )
  const close = useCallback(() => setOpen(null), [])
  const verified = agents.map((a) => a.lastVerified).sort().at(-1)

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-shu focus:px-3 focus:py-2 focus:text-onshu">
        {lang === 'tr' ? 'İçeriğe geç' : 'Skip to content'}
      </a>

      <header className="no-print relative border-b border-rule bg-ink/80 backdrop-blur lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-b-0 lg:bg-transparent lg:backdrop-blur-none">
        <div className="flex items-center justify-between gap-4 px-5 py-4 lg:block lg:px-7 lg:pt-9">
          <a href="#/advisor" onClick={() => setStep(-1)} className="flex items-center gap-3.5">
            <Hanko char="侍" size={46} />
            <span>
              <span className="display block text-[21px] leading-none">CyberTool</span>
              <span className="wide mt-1.5 block text-[15px] tracking-[0.2em] text-kin">Advisor</span>
            </span>
          </a>
          <p className="hidden text-sm text-faint lg:mt-5 lg:block">{t('appScope')}</p>
          <div className="flex items-center gap-2 lg:hidden">
            <button type="button" onClick={() => setPalette(true)} aria-label={lang === 'tr' ? 'Ara' : 'Search'} className="kanji grid size-9 place-items-center border border-rule-2 text-shu">探</button>
            <LangSwitch compact />
          </div>
        </div>

        <div className="hidden px-4 lg:mt-7 lg:block">
          <button type="button" onClick={() => setPalette(true)} className="flex w-full items-center gap-2.5 border border-rule-2 bg-deck px-3 py-2 text-left text-sm text-dim hover:border-fg hover:text-fg">
            <span aria-hidden className="kanji text-shu">探</span>
            <span className="flex-1">{lang === 'tr' ? 'Ara' : 'Search'}</span>
            <kbd className="border border-rule-2 px-1.5 text-[12.5px] text-faint">Ctrl K</kbd>
          </button>
        </div>

        <nav aria-label="Main" className="hidden px-3 pb-3 lg:mt-3 lg:block lg:px-4">
          <ul className="flex gap-1 lg:flex-col lg:gap-0.5">
            {NAV.map((n) => {
              const on = view === n.v
              return (
                <li key={n.v}>
                  <a
                    href={`#/${n.v}`}
                    aria-current={on ? 'page' : undefined}
                    className={cx(
                      'fx-host group relative flex items-center gap-3 px-3 py-2.5 whitespace-nowrap transition-colors',
                      on ? 'bg-deck-2 text-fg' : 'text-dim hover:bg-deck hover:text-fg',
                    )}
                  >
                    {on && <span aria-hidden className="absolute inset-y-1.5 left-0 w-[3px] bg-shu" />}
                    <span aria-hidden className={cx('fx-turn kanji text-[19px] transition-colors', on ? 'text-shu' : 'text-faint group-hover:text-kin')}>{n.kanji}</span>
                    <span className="flex-1"><span className="fx-ink pb-0.5">{t(n.k)}</span></span>
                    {n.v === 'compare' && compare.length > 0 && <span className="tabular bg-kin/15 px-1.5 text-sm text-kin">{compare.length}</span>}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="mt-auto hidden px-7 pb-8 lg:block">
          <LangSwitch />
          <p className="mt-5 text-sm text-faint">
            {t('verifiedOn')}: <span className="tabular text-dim">{verified}</span>
            <br />
            {lang === 'tr' ? 'GitHub istatistikleri' : 'GitHub stats'}: <span className="tabular text-dim">{statsUpdatedAt}</span>
            <br />
            {agents.length} {lang === 'tr' ? 'ajan' : 'agents'}
          </p>
        </div>
      </header>

      <main id="main" className="relative min-w-0 px-5 pt-8 pb-28 sm:px-8 lg:px-14 lg:py-12">
        {wipeKey > 0 && <PageTransition key={wipeKey} variant={TRANSITIONS[(wipeKey - 1) % TRANSITIONS.length]} kanji={NAV.find((n) => n.v === view)?.kanji ?? ''} label={t(NAV.find((n) => n.v === view)!.k)} />}
        <div key={view} className={cx('relative isolate mx-auto w-full max-w-[1240px]', wipeKey > 0 && (TRANSITIONS[(wipeKey - 1) % TRANSITIONS.length] === 'bleed' ? 'page-bleed' : 'page-in'))}>
        {view === 'advisor' && <Advisor answers={answers} setAnswers={setAnswers} step={step} setStep={setStep} compare={compare} onToggleCompare={toggleCompare} onOpen={setOpen} />}
        {view === 'scenarios' && <Scenarios onUse={applyScenario} onCompare={compareThese} onOpen={setOpen} />}
        {view === 'catalog' && <Catalog compare={compare} onToggleCompare={toggleCompare} onOpen={setOpen} />}
        {view === 'compare' && <Compare compare={compare} setCompare={setCompare} onOpen={setOpen} answers={answers} />}
        {view === 'env' && <Environment onOpen={setOpen} />}
        {view === 'news' && <News onOpen={setOpen} />}
        </div>
      </main>

      <nav aria-label={lang === 'tr' ? 'Alt menü' : 'Bottom navigation'} className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-fg bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="grid grid-cols-6">
          {NAV.map((n) => {
            const on = view === n.v
            return (
              <li key={n.v}>
                <a href={`#/${n.v}`} aria-current={on ? 'page' : undefined} className={cx('relative flex flex-col items-center gap-0.5 py-2 text-[12.5px]', on ? 'text-fg' : 'text-faint')}>
                  {on && <span aria-hidden className="absolute inset-x-3 top-0 h-[3px] bg-shu" />}
                  <span aria-hidden className={cx('kanji text-[20px] leading-none', on ? 'text-shu' : '')}>{n.kanji}</span>
                  {n.short[lang === 'tr' ? 1 : 0]}
                  {n.v === 'compare' && compare.length > 0 && <span className="tabular absolute top-1 right-2 grid size-4 place-items-center bg-shu text-[10px] text-onshu">{compare.length}</span>}
                </a>
              </li>
            )
          })}
        </ul>
      </nav>

      {splash && <Splash onDone={endSplash} />}

      <CommandPalette
        open={palette}
        onClose={() => setPalette(false)}
        pages={pages}
        onAgent={(id) => setOpen(id)}
        onScenario={(id) => {
          const sc = scenarios.find((x) => x.id === id)
          if (sc) applyScenario(sc.answers)
        }}
      />

      {open && agentById[open] && (
        <AgentProfile agent={agentById[open]} fit={answeredCount(answers) > 0 ? scoreAgent(agentById[open], answers) : null} onClose={close} onSwitch={setOpen} compare={compare} onToggleCompare={toggleCompare} />
      )}
    </div>
  )

  function LangSwitch({ className, compact }: { className?: string; compact?: boolean }) {
    return (
      <div role="group" aria-label="Language" className={cx('inline-flex border border-rule-2 p-0.5 text-sm', className)}>
        {(['tr', 'en'] as const).map((x) => (
          <button key={x} type="button" aria-pressed={lang === x} onClick={() => setLang(x)} className={cx('px-2.5 py-1', lang === x ? 'bg-shu text-onshu' : 'text-dim hover:text-fg')}>
            {compact ? x.toUpperCase() : x === 'tr' ? 'Türkçe' : 'English'}
          </button>
        ))}
      </div>
    )
  }
}

/** Page changes cycle through these, so the same one never plays twice in a row. */
type Transition = 'band' | 'stamp' | 'enso' | 'column' | 'bleed'
const TRANSITIONS: Transition[] = ['band', 'stamp', 'enso', 'column', 'bleed']

function PageTransition({ variant, kanji, label }: { variant: Transition; kanji: string; label: string }) {
  if (variant === 'band') return <PageBrush kanji={kanji} label={label} />
  if (variant === 'stamp')
    return (
      <div aria-hidden className="no-print">
        <span className="pt-center pt-ring" />
        <span className="pt-center pt-stamp kanji">{kanji}</span>
      </div>
    )
  if (variant === 'enso')
    return (
      <div aria-hidden className="pt-center pt-enso no-print grid place-items-center">
        <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-[100deg] text-fg">
          <circle cx="60" cy="60" r="52" pathLength={1} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" opacity=".92" />
        </svg>
        <span className="relative text-center">
          <span className="kanji block text-[clamp(3.4rem,8vh,5rem)] leading-none text-shu">{kanji}</span>
          <span className="display mt-2 block text-[15px] text-fg">{label}</span>
        </span>
      </div>
    )
  if (variant === 'column')
    return (
      <div aria-hidden className="pt-center pt-column no-print">
        <svg viewBox="0 0 100 600" preserveAspectRatio="none" className="absolute inset-0 size-full text-fg">
          <path fill="currentColor" d="M30 6 C48 2 66 4 78 10 C86 120 80 260 84 400 C88 500 82 560 74 592 C60 598 42 598 26 590 C18 520 24 420 18 300 C14 180 22 80 30 6 Z" />
        </svg>
        <span className="relative flex h-full flex-col items-center justify-center gap-4 text-paper">
          <span className="kanji text-[clamp(3rem,7vh,4.4rem)] leading-none">{kanji}</span>
          <span className="display text-[16px] [writing-mode:vertical-rl]">{label}</span>
          <span className="kanji mt-2 grid size-9 -rotate-6 place-items-center bg-shu text-[18px] text-onshu">{kanji}</span>
        </span>
      </div>
    )
  // 'bleed' animates the page itself; only a small seal marks the moment.
  return null
}

/** The page-change stroke: ink band, the page's kanji and name, a red seal at the tail. */
function PageBrush({ kanji, label }: { kanji: string; label: string }) {
  return (
    <div aria-hidden className="page-brush no-print">
      <svg viewBox="0 0 1000 200" preserveAspectRatio="none" className="absolute inset-0 size-full text-fg">
        <path
          fill="currentColor"
          d="M14 74 C90 40 230 28 400 34 C560 40 700 26 840 36 C900 40 950 46 986 58 C996 76 978 92 994 112 C982 132 996 150 970 160 C860 176 700 170 540 168 C380 166 220 176 90 168 C50 166 22 156 8 136 C18 116 2 96 14 74 Z"
        />
        <path fill="currentColor" opacity=".55" d="M900 44 L998 40 L996 46 L902 50 Z M920 150 L999 152 L997 158 L918 156 Z M880 98 L999 96 L998 100 L884 102 Z" />
      </svg>
      <div className="word relative flex h-full items-center justify-center gap-5 text-paper">
        <span className="kanji text-[clamp(3.6rem,9vh,6rem)] leading-none">{kanji}</span>
        <span className="display text-[clamp(1.2rem,2.6vh,1.7rem)]">{label}</span>
        <span className="seal kanji absolute right-[9%] bottom-[18%] grid size-10 place-items-center bg-shu text-[22px] text-onshu">{kanji}</span>
      </div>
    </div>
  )
}
