import { useCallback, useEffect, useMemo, useState } from 'react'
import { Advisor } from './components/Advisor'
import { AgentProfile } from './components/AgentProfile'
import { Catalog } from './components/Catalog'
import { Compare } from './components/Compare'
import { Environment } from './components/Environment'
import { CommandPalette } from './components/CommandPalette'
import { Scenarios } from './components/Scenarios'
import { Hanko } from './components/art'
import { cx } from './components/ui'
import { agentById, agents, statsUpdatedAt } from './data/agents'
import { questions } from './data/questions'
import { scenarios } from './data/scenarios'
import { useLang, type StringKey } from './lib/i18n'
import { readSharedAnswers } from './lib/share'
import { answeredCount, emptyAnswers, normalizeAnswers, scoreAgent, type Answers } from './lib/score'

type View = 'advisor' | 'scenarios' | 'catalog' | 'compare' | 'env'
const NAV: { v: View; k: StringKey; kanji: string }[] = [
  { v: 'advisor', k: 'navAdvisor', kanji: '選' },
  { v: 'scenarios', k: 'navScenarios', kanji: '策' },
  { v: 'catalog', k: 'navCatalog', kanji: '録' },
  { v: 'compare', k: 'navCompare', kanji: '比' },
  { v: 'env', k: 'navEnv', kanji: '陣' },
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
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-shu focus:px-3 focus:py-2 focus:text-paper">
        {lang === 'tr' ? 'İçeriğe geç' : 'Skip to content'}
      </a>

      <header className="no-print relative border-b border-rule bg-ink/80 backdrop-blur lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-b-0 lg:bg-transparent lg:backdrop-blur-none">
        <div className="flex items-center justify-between gap-4 px-5 py-4 lg:block lg:px-7 lg:pt-9">
          <a href="#/advisor" onClick={() => setStep(-1)} className="flex items-center gap-3.5">
            <Hanko char="侍" size={46} />
            <span>
              <span className="display block text-[21px] leading-none">CyberTool</span>
              <span className="wide mt-1.5 block text-[14px] tracking-[0.2em] text-kin">Advisor</span>
            </span>
          </a>
          <p className="hidden text-sm text-faint lg:mt-5 lg:block">{t('appScope')}</p>
          <LangSwitch className="lg:hidden" />
        </div>

        <div className="hidden px-4 lg:mt-7 lg:block">
          <button type="button" onClick={() => setPalette(true)} className="flex w-full items-center gap-2.5 border border-rule-2 bg-deck px-3 py-2 text-left text-sm text-dim hover:border-fg hover:text-fg">
            <span aria-hidden className="kanji text-shu">探</span>
            <span className="flex-1">{lang === 'tr' ? 'Ara' : 'Search'}</span>
            <kbd className="border border-rule-2 px-1.5 text-[11px] text-faint">Ctrl K</kbd>
          </button>
        </div>

        <nav aria-label="Main" className="overflow-x-auto px-3 pb-3 lg:mt-3 lg:overflow-visible lg:px-4">
          <ul className="flex gap-1 lg:flex-col lg:gap-0.5">
            {NAV.map((n) => {
              const on = view === n.v
              return (
                <li key={n.v}>
                  <a
                    href={`#/${n.v}`}
                    aria-current={on ? 'page' : undefined}
                    className={cx(
                      'group relative flex items-center gap-3 px-3 py-2.5 whitespace-nowrap transition-colors',
                      on ? 'bg-deck-2 text-fg' : 'text-dim hover:bg-deck hover:text-fg',
                    )}
                  >
                    {on && <span aria-hidden className="absolute inset-y-1.5 left-0 w-[3px] bg-shu" />}
                    <span aria-hidden className={cx('kanji text-[19px] transition-colors', on ? 'text-shu' : 'text-faint group-hover:text-kin')}>{n.kanji}</span>
                    <span className="flex-1">{t(n.k)}</span>
                    {n.v === 'compare' && compare.length > 0 && <span className="tabular bg-kin/15 px-1.5 text-sm text-kin">{compare.length}</span>}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="mt-auto hidden px-7 pb-8 lg:block">
          <span aria-hidden className="kanji vertical mb-6 hidden text-[13px] tracking-[0.5em] text-faint [@media(min-height:860px)]:block">人工知能侵入試験</span>
          <LangSwitch />
          <p className="mt-5 text-sm text-faint">
            {t('verifiedOn')}: <span className="tabular text-dim">{verified}</span>
            <br />
            {lang === 'tr' ? 'GitHub istatistikleri' : 'GitHub stats'}: <span className="tabular text-dim">{statsUpdatedAt}</span>
            <br />
            {agents.length} {lang === 'tr' ? 'ajan' : 'agents'}
          </p>
          <p className="mt-4 border-l-2 border-shu/60 pl-3 text-[13px] leading-snug text-faint">{t('authorized')}</p>
        </div>
      </header>

      <main id="main" className="min-w-0 px-5 py-8 sm:px-8 lg:px-14 lg:py-12">
        {view === 'advisor' && <Advisor answers={answers} setAnswers={setAnswers} step={step} setStep={setStep} compare={compare} onToggleCompare={toggleCompare} onOpen={setOpen} />}
        {view === 'scenarios' && <Scenarios onUse={applyScenario} onCompare={compareThese} onOpen={setOpen} />}
        {view === 'catalog' && <Catalog compare={compare} onToggleCompare={toggleCompare} onOpen={setOpen} />}
        {view === 'compare' && <Compare compare={compare} setCompare={setCompare} onOpen={setOpen} answers={answers} />}
        {view === 'env' && <Environment onOpen={setOpen} />}
        <p className="mt-16 border-l-2 border-shu/60 pl-3 text-[13px] text-faint lg:hidden">{t('authorized')}</p>
      </main>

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
        <AgentProfile agent={agentById[open]} fit={answeredCount(answers) > 0 ? scoreAgent(agentById[open], answers) : null} onClose={close} compare={compare} onToggleCompare={toggleCompare} />
      )}
    </div>
  )

  function LangSwitch({ className }: { className?: string }) {
    return (
      <div role="group" aria-label="Language" className={cx('inline-flex border border-rule-2 p-0.5 text-sm', className)}>
        {(['tr', 'en'] as const).map((x) => (
          <button key={x} type="button" aria-pressed={lang === x} onClick={() => setLang(x)} className={cx('px-2.5 py-1', lang === x ? 'bg-shu text-paper' : 'text-dim hover:text-fg')}>
            {x === 'tr' ? 'Türkçe' : 'English'}
          </button>
        ))}
      </div>
    )
  }
}
