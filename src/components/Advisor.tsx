import { useMemo, useState, type CSSProperties } from 'react'
import { agents } from '../data/agents'
import { questions, type Question } from '../data/questions'
import { useLang } from '../lib/i18n'
import { answeredCount, emptyAnswers, rank, type Answers, type Result } from '../lib/score'
import { Brush, KANJI_NUM, SamuraiArt } from './art'
import { Choice } from './Choice'
import { Results } from './Results'
import { Btn, cx, Meter } from './ui'

interface Props {
  answers: Answers
  setAnswers: (a: Answers) => void
  step: number
  setStep: (n: number) => void
  compare: string[]
  onToggleCompare: (id: string) => void
  onOpen: (id: string) => void
}

// Quick mode asks only what decides most rankings: what you test, which model you can use, and your machine.
const QUICK_KEYS: Question['key'][] = ['targets', 'providers', 'infra']

export function Advisor({ answers, setAnswers, step, setStep, compare, onToggleCompare, onOpen }: Props) {
  const results = useMemo(() => rank(agents, { ...emptyAnswers, ...answers }), [answers])
  const [quick, setQuickState] = useState(() => localStorage.getItem('cta-quick') === '1')
  const setQuick = (v: boolean) => {
    localStorage.setItem('cta-quick', v ? '1' : '0')
    setQuickState(v)
  }
  const seq = quick ? questions.filter((q) => QUICK_KEYS.includes(q.key)) : questions

  if (step < 0)
    return (
      <Intro
        onStart={(q) => {
          setQuick(q)
          setStep(0)
        }}
      />
    )

  if (step >= seq.length) {
    return (
      <Results
        results={results}
        answers={answers}
        onReset={() => {
          setAnswers({ ...emptyAnswers })
          setStep(0)
        }}
        onFinishQuick={
          quick
            ? () => {
                setQuick(false)
                setStep(questions.findIndex((q) => !QUICK_KEYS.includes(q.key)))
              }
            : undefined
        }
        compare={compare}
        onToggleCompare={onToggleCompare}
        onOpen={onOpen}
      />
    )
  }

  return <QuestionScreen seq={seq} answers={answers} setAnswers={setAnswers} step={step} setStep={setStep} results={results} onOpen={onOpen} />
}

function Intro({ onStart }: { onStart: (quick: boolean) => void }) {
  const { t, lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  return (
    <section
      className="relative -mx-5 -mt-8 overflow-hidden sm:-mx-8 lg:-mx-14 lg:-mt-12"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty('--mx', String(((e.clientX - r.left) / r.width - 0.5) * 2))
        e.currentTarget.style.setProperty('--my', String(((e.clientY - r.top) / r.height - 0.5) * 2))
      }}
    >
      <div aria-hidden className="seigaiha absolute inset-0 [mask-image:linear-gradient(180deg,transparent,black_30%,black_70%,transparent)]" />
      <Petals />
      <div className="relative grid items-center gap-6 px-5 pt-10 pb-14 sm:px-8 lg:min-h-[calc(100dvh-1px)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:px-14 lg:py-12">
        <div className="relative z-10 animate-rise">
          <p className="flex items-center gap-3 text-kin">
            <span className="kanji text-xl">選</span>
            <span className="h-px w-10 bg-kin/60" />
            <span>{L('AI pentest agent advisor', 'AI pentest ajanı danışmanı')}</span>
          </p>
          <h1 className="display-serif mt-6 text-[clamp(2.6rem,6vw,5.2rem)] leading-[1.02]">
            {L('Choose your', 'Doğru kılıcı')}
            <br />
            {L('blade', 'seç')}
            <span className="text-shu">.</span>
          </h1>
          <p className="mt-6 max-w-[46ch] text-[18px] leading-relaxed text-dim">
            {L(
              `${agents.length} agents, 3 questions. See the one that fits you, and why.`,
              `${agents.length} ajan, 3 soru. Sana uyanı nedeniyle birlikte gör.`,
            )}
          </p>
          {/* Two doors: quick in red, detailed in ink. Same size, same shape, clearly two choices. */}
          <div className="mt-9 grid max-w-[620px] gap-4 sm:grid-cols-2">
            {[
              { quick: true, kanji: '速', title: L('Quick', 'Hızlı'), meta: L('3 questions · ~30 s', '3 soru · ~30 sn'), cls: 'bg-[linear-gradient(135deg,#c42a43,#9b1a30)] text-onshu' },
              { quick: false, kanji: '精', title: L('Detailed', 'Detaylı'), meta: L('8 questions · sharper', '8 soru · daha isabetli'), cls: 'bg-[linear-gradient(135deg,#2a2523,#141110)] text-paper' },
            ].map((d, i) => (
              <span key={d.kanji} className="rise-in block" style={{ animationDelay: `${0.25 + i * 0.12}s` }}>
              <span className="door block">
                <button
                  type="button"
                  onClick={() => onStart(d.quick)}
                  className={cx('plate-sm relative flex w-full items-center gap-4 overflow-hidden px-5 py-4 text-left', d.cls)}
                >
                  {/* A large faint kanji and a seigaiha wave give the surface depth */}
                  <span aria-hidden className="seigaiha absolute inset-0 opacity-60 mix-blend-soft-light" />
                  <span aria-hidden className="ghost kanji pointer-events-none absolute -right-3 -bottom-5 text-[104px] leading-none opacity-[0.1]">{d.kanji}</span>
                  <span aria-hidden className="gleam" />
                  <span aria-hidden className="door-kanji kanji relative text-[44px] leading-none">{d.kanji}</span>
                  <span className="relative min-w-0 flex-1">
                    <span className="display block text-[23px] leading-tight">{d.title}</span>
                    <span className="mt-1 block text-[14px] opacity-80">{d.meta}</span>
                  </span>
                  {/* A blade: a thin line that draws out, with a small tip */}
                  <span aria-hidden className="relative flex items-center">
                    <span className="blade block h-[2px] bg-current" />
                    <span className="block size-0 border-y-[5px] border-l-[8px] border-y-transparent border-l-current" />
                  </span>
                </button>
              </span>
              </span>
            ))}
          </div>
          <a href="#/catalog" className="mt-4 inline-block text-[15px] text-dim underline decoration-rule-2 underline-offset-4 hover:text-fg hover:decoration-kin">
            {L('Or browse all agents', 'Ya da tüm ajanlara göz at')}
          </a>
          <p className="mt-8 max-w-[56ch] border-l-2 border-shu/60 pl-3 text-[14px] leading-snug text-dim">{t('authorized')}</p>
        </div>
        <SamuraiArt className="pointer-events-none order-first mx-auto -mb-6 w-full max-w-[340px] sm:max-w-[440px] lg:order-none lg:-mr-6 lg:mb-0 lg:max-w-[620px]" />
      </div>
    </section>
  )
}

/** A few sakura petals drifting across the intro; decorative, still under reduced motion. */
const PETALS = [
  { l: 8, s: 13, d: 15, delay: -2, x: -12, o: 0.75 },
  { l: 22, s: 9, d: 19, delay: -9, x: -18, o: 0.55 },
  { l: 37, s: 14, d: 13, delay: -5, x: -10, o: 0.7 },
  { l: 51, s: 8, d: 21, delay: -14, x: -22, o: 0.5 },
  { l: 63, s: 12, d: 16, delay: -1, x: -16, o: 0.7 },
  { l: 76, s: 10, d: 18, delay: -11, x: -20, o: 0.6 },
  { l: 88, s: 15, d: 14, delay: -7, x: -14, o: 0.75 },
  { l: 96, s: 9, d: 22, delay: -16, x: -26, o: 0.5 },
]
function Petals() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
      {PETALS.map((p, i) => (
        <span
          key={i}
          className="petal"
          style={{ left: `${p.l}%`, '--petal-s': `${p.s}px`, '--petal-d': `${p.d}s`, '--petal-delay': `${p.delay}s`, '--petal-x': `${p.x}vw`, '--petal-o': p.o } as CSSProperties}
        />
      ))}
    </div>
  )
}

function QuestionScreen({ seq, answers, setAnswers, step, setStep, results, onOpen }: { seq: Question[]; answers: Answers; setAnswers: (a: Answers) => void; step: number; setStep: (n: number) => void; results: Result[]; onOpen: (id: string) => void }) {
  const { t, l, lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const q = seq[step]
  const isLast = step === seq.length - 1
  const value = (answers[q.key] ?? (q.multi ? [] : null)) as string[] | string | null
  const hasValue = Array.isArray(value) ? value.length > 0 : !!value

  const toggle = (q: Question, v: string) => {
    if (q.multi) {
      const cur = ((answers[q.key] as string[]) ?? []).slice()
      let next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]
      if (q.exclusive?.includes(v) && next.includes(v)) next = [v]
      else if (q.exclusive) next = next.filter((x) => !q.exclusive!.includes(x) || x === v)
      setAnswers({ ...answers, [q.key]: next })
    } else {
      setAnswers({ ...answers, [q.key]: answers[q.key] === v ? null : v })
    }
  }

  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section aria-labelledby="q-title" className="relative min-w-0 overflow-x-clip">
        <span key={`k${step}`} aria-hidden className="ink-bloom kanji pointer-events-none absolute -top-6 right-0 text-[clamp(8rem,18vw,15rem)] text-transparent select-none [-webkit-text-stroke:1.5px_rgba(200,50,31,.28)]">
          {KANJI_NUM[step]}
        </span>

        <Progress seq={seq} step={step} onJump={setStep} answers={answers} />

        <div key={step} className="relative">
          <h1 id="q-title" className="write-in display mt-10 max-w-[20ch] text-[clamp(2.1rem,4.4vw,3.6rem)]">
            {l(q.title)}
          </h1>
          <Brush className="stroke-in mt-3 h-2.5 w-36 text-shu" />
          <p className="rise-in mt-4 max-w-[60ch] text-[17px] text-dim" style={{ animationDelay: '0.35s' }}>{l(q.why)}</p>

          <p className="mt-9 mb-2 text-sm text-faint">{q.multi ? t('pickMany') : t('pickOne')}</p>
          <OptionList q={q} value={value} onToggle={(v) => toggle(q, v)} />

          {q.freeText && (
            <div className="mt-7 max-w-[640px]">
              <label htmlFor="notes" className="text-sm text-dim">{lang === 'tr' ? 'Listede olmayan bir ihtiyaç (opsiyonel)' : 'Something not on the list (optional)'}</label>
              <input
                id="notes"
                value={answers.notes}
                onChange={(e) => setAnswers({ ...answers, notes: e.target.value })}
                placeholder={lang === 'tr' ? 'Örnek: Kerberos saldırıları da test edilsin' : 'For example: Kerberos attacks too'}
                className="mt-2 w-full border-b border-rule-2 bg-transparent px-1 py-2 text-[16px] placeholder:text-faint focus:border-shu focus:outline-none"
              />
              <p className="mt-2 text-sm text-faint">{t('scoringNote')}</p>
            </div>
          )}

          <div className="mt-10 flex flex-wrap items-center gap-3">
            {step > 0 && <Btn onClick={() => setStep(step - 1)}>{t('back')}</Btn>}
            <Btn kind="primary" onClick={() => setStep(step + 1)}>
              {isLast ? t('seeResults') : hasValue ? t('next') : t('skip')}
            </Btn>
            {hasValue && (
              <Btn
                kind="quiet"
                onClick={() => {
                  setAnswers({ ...answers, [q.key]: q.multi ? [] : null, ...(q.freeText ? { notes: '' } : {}) })
                  setStep(step + 1)
                }}
              >
                {L('Not sure, skip', 'Emin değilim, atla')}
              </Btn>
            )}
            {!isLast && answeredCount(answers) >= 3 && (
              <Btn kind="quiet" onClick={() => setStep(seq.length)}>{t('seeResults')}</Btn>
            )}
          </div>
          <p className="mt-3 text-sm text-faint">{L('Not sure? Skip it: skipped questions do not count for or against any agent.', 'Emin değil misin? Atla; atlanan sorular hiçbir ajanın lehine ya da aleyhine sayılmaz.')}</p>
        </div>
      </section>

      <Banzuke results={results} answers={answers} onOpen={onOpen} />
    </div>
  )
}

function OptionList({ q, value, onToggle }: { q: Question; value: string[] | string | null; onToggle: (v: string) => void }) {
  const { l } = useLang()
  const isSel = (v: string) => (q.multi ? (value as string[]).includes(v) : value === v)
  const compact = q.options.length > 6
  const groups: { title: string | null; opts: Question['options'] }[] = []
  for (const o of q.options) {
    const title = o.group ? l(o.group) : null
    const g = groups.find((x) => x.title === title)
    if (g) g.opts.push(o)
    else groups.push({ title, opts: [o] })
  }
  return (
    <div role={q.multi ? 'group' : 'radiogroup'} aria-labelledby="q-title" className="grid gap-7">
      {groups.map((g) => (
        <div key={g.title ?? 'all'}>
          {g.title && (
            <h3 className="mb-1 flex items-center gap-3 text-sm font-bold text-dim">
              {g.title}
              <span aria-hidden className="h-px flex-1 bg-rule" />
            </h3>
          )}
          <div className={cx('grid gap-x-8', compact ? 'md:grid-cols-2' : 'max-w-[760px]')}>
            {g.opts.map((o) => (
              <div key={o.value} className="rise-in" style={{ animationDelay: `${0.45 + q.options.indexOf(o) * 0.05}s` }}>
              <Choice
                key={o.value}
                checked={isSel(o.value)}
                multi={q.multi}
                onClick={() => onToggle(o.value)}
                label={l(o.label)}
                hint={l(o.hint)}
                index={compact ? undefined : KANJI_NUM[q.options.indexOf(o)]}
                compact={compact}
              />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function Progress({ seq, step, onJump, answers }: { seq: Question[]; step: number; onJump: (n: number) => void; answers: Answers }) {
  const { t, l } = useLang()
  return (
    <nav aria-label={t('question')} className="relative flex items-center gap-5">
      <span className="flex items-baseline gap-2 whitespace-nowrap">
        <span className="kanji text-2xl text-shu">{KANJI_NUM[step]}</span>
        <span className="tabular text-sm text-dim">
          {t('question')} {step + 1} {t('of')} {seq.length}
        </span>
      </span>
      <ol className="flex max-w-[460px] flex-1 gap-1.5">
        {seq.map((q, i) => {
          const v = answers[q.key]
          const answered = Array.isArray(v) ? v.length > 0 : !!v
          return (
            <li key={q.key} className="flex-1">
              <button
                type="button"
                onClick={() => onJump(i)}
                aria-current={i === step ? 'step' : undefined}
                aria-label={l(q.title)}
                className={cx('block h-[5px] w-full -skew-x-[30deg] transition-colors', i === step ? 'bg-shu' : answered ? 'bg-kin/80' : 'bg-rule hover:bg-rule-2')}
              />
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

const ROW = 56

/** The ranking board, styled after a banzuke: ranks in kanji numerals, blades for scores. */
function Banzuke({ results, answers, onOpen }: { results: Result[]; answers: Answers; onOpen: (id: string) => void }) {
  const { t } = useLang()
  const [order] = useState(() => results.map((r) => r.agent.id))
  const pos = Object.fromEntries(results.map((r, i) => [r.agent.id, i]))
  const byId = Object.fromEntries(results.map((r) => [r.agent.id, r]))
  // One answer leaves most agents tied, so the board stays quiet until there is real signal.
  const started = answeredCount(answers) >= 2

  return (
    <aside aria-labelledby="live-title" className="xl:sticky xl:top-8 xl:self-start">
      <div className="plate relative border border-rule bg-deck">
        <div className="flex items-center gap-3 border-b border-rule px-5 py-4">
          <span aria-hidden className="kanji text-2xl text-kin">番付</span>
          <div className="min-w-0">
            <h2 id="live-title" className="wide text-[16px]">{t('liveRanking')}</h2>
            <p className="text-[14px] text-faint">{t('liveRankingHint')}</p>
          </div>
        </div>
        {!started && <p className="px-5 pt-4 text-sm text-dim">{t('emptyLive')}</p>}
        <ol className="relative mx-3 my-3" style={{ height: order.length * ROW }} aria-live="polite">
          {order.map((id) => {
            const r = byId[id]
            const i = pos[id]
            const lead = started && i === 0
            return (
              <li key={id} className="absolute inset-x-0 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ transform: `translateY(${i * ROW}px)`, height: ROW }}>
                <button
                  type="button"
                  onClick={() => onOpen(id)}
                  className={cx('group relative grid h-full w-full grid-cols-[34px_1fr_auto] items-center gap-x-3 px-2 text-left hover:bg-deck-2', lead && 'bg-shu/[0.08]', !started && 'opacity-60', started && i > 4 && 'opacity-50')}
                >
                  {lead && <span aria-hidden className="absolute inset-y-1 left-0 w-[2px] bg-shu" />}
                  <span className={cx('kanji text-center text-[17px]', lead ? 'text-shu' : 'text-faint')}>{KANJI_NUM[i]}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[16px] font-medium">{r.agent.name}</span>
                    <span className="mt-1.5 block"><Meter value={started ? r.score : 0} size="sm" /></span>
                  </span>
                  <span className={cx('display tabular w-9 text-right text-[17px]', started ? (r.score < 40 ? 'text-shu' : 'text-kin') : 'text-faint')}>{started ? r.score : '–'}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </aside>
  )
}
