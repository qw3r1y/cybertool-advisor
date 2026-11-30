import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { Agent, Autonomy, Level, Maintenance } from '../data/types'
import { useLang, type StringKey } from '../lib/i18n'
import type { Tone } from '../lib/score'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

export const autonomyKey: Record<Autonomy, StringKey> = { full: 'autonomyFull', semi: 'autonomySemi', assisted: 'autonomyAssisted' }
export const setupKey: Record<Level, StringKey> = { low: 'setupLow', medium: 'setupMedium', high: 'setupHigh' }
export const maintKey: Record<Maintenance, StringKey> = { active: 'maintActive', slowing: 'maintSlowing', archived: 'maintArchived' }

export function Tag({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | Tone }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 border-l-2 bg-deck-2/70 px-2 py-0.5 text-[14px] leading-5 whitespace-nowrap',
        tone === 'plain' && 'border-rule-2 text-dim',
        tone === 'good' && 'border-matcha text-matcha',
        tone === 'warn' && 'border-kin text-kin',
        tone === 'bad' && 'border-shu text-shu',
      )}
    >
      {children}
    </span>
  )
}

export function MaintTag({ m }: { m: Maintenance }) {
  const { t } = useLang()
  return <Tag tone={m === 'active' ? 'good' : m === 'slowing' ? 'warn' : 'bad'}>{t(maintKey[m])}</Tag>
}

/** Fit meter drawn as a blade: gold steel fills toward a cut tip. */
export function Meter({ value, size = 'md' }: { value: number; size?: 'sm' | 'md' | 'lg' }) {
  const h = size === 'lg' ? 10 : size === 'md' ? 7 : 5
  const low = value < 40
  return (
    <div className="relative w-full" style={{ height: h }} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <div className="absolute inset-0 bg-rule" style={{ clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 0 100%)' }} />
      <div
        className="absolute inset-y-0 left-0 transition-[width] duration-500 ease-out"
        style={{
          width: `${Math.max(value, 2)}%`,
          clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 50%, calc(100% - 8px) 100%, 0 100%)',
          background: low ? 'linear-gradient(90deg, var(--color-shu-deep), var(--color-shu))' : 'linear-gradient(90deg, var(--color-fg), color-mix(in oklab, var(--color-fg) 55%, var(--color-ink)))',
        }}
      />
    </div>
  )
}

/** Reasons as short tags; the full sentence is kept as the tooltip and for screen readers. */
export function ReasonTags({ items, lang }: { items: { tone: Tone; tag: { en: string; tr: string }; text: { en: string; tr: string } }[]; lang: 'en' | 'tr' }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((x, i) => (
        <li
          key={i}
          title={x.text[lang]}
          className={cx(
            'inline-flex items-center gap-1.5 py-1 pr-2.5 pl-1.5 text-[15px]',
            x.tone === 'good' ? 'bg-matcha/[0.09]' : x.tone === 'warn' ? 'bg-[#8a5a00]/[0.09]' : 'bg-shu/[0.08]',
          )}
        >
          <span className="-mt-[3px]"><ToneDot tone={x.tone} /></span>
          {x.tag[lang]}
          <span className="sr-only">: {x.text[lang]}</span>
        </li>
      ))}
    </ul>
  )
}

/** Cost in three short tags; the project's own pricing sentence is the tooltip. */
export function CostTags({ a, lang }: { a: Agent; lang: 'en' | 'tr' }) {
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const tags = [
    a.openSource ? L('Free software', 'Yazılım ücretsiz') : L('Closed source', 'Kapalı kaynak'),
    a.localLlm ? L('No API bill on a local model', 'Yerel modelle API ücreti yok') : L('You pay the LLM API', 'API ücreti senden'),
    ...(a.hasCommercialTier ? [L('Paid tier available', 'Ücretli katman var')] : []),
  ]
  return (
    <ul className="flex flex-wrap gap-1.5" title={a.pricing[lang]}>
      {tags.map((t) => <li key={t} className="bg-deck-2 px-2.5 py-1 text-[15px]">{t}</li>)}
    </ul>
  )
}

/** A reason marker you read at a glance: check for a fit, ! for a caveat, cross for a blocker. */
export function ToneDot({ tone }: { tone: Tone }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cx('mt-[3px] size-4 shrink-0', tone === 'good' ? 'stroke-matcha' : tone === 'warn' ? 'stroke-[#8a5a00]' : 'stroke-shu')}>
      {tone === 'good' && <path d="M3 8.5 6.5 12 13 4.5" />}
      {tone === 'warn' && <path d="M8 3v6.5M8 13v.01" />}
      {tone === 'bad' && <path d="M4 4l8 8M12 4l-8 8" />}
    </svg>
  )
}

export function CopyCmd({ cmd }: { cmd: string }) {
  const { t } = useLang()
  const [done, setDone] = useState(false)
  return (
    <div className="flex items-stretch overflow-hidden border border-rule-2 bg-ink">
      <span aria-hidden className="w-1 shrink-0 bg-shu" />
      <code className="min-w-0 flex-1 overflow-x-auto px-3 py-2.5 font-mono text-[14px] whitespace-pre text-fg">{cmd}</code>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard?.writeText(cmd)
          setDone(true)
          setTimeout(() => setDone(false), 1400)
        }}
        className="shrink-0 border-l border-rule-2 px-3 text-sm text-dim hover:bg-deck-2 hover:text-fg"
      >
        {done ? t('copied') : t('copy')}
      </button>
    </div>
  )
}

export function Stars({ n }: { n: number }) {
  const { t } = useLang()
  const v = n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n)
  return (
    <span className="tabular text-sm text-dim">
      {v} {t('stars')}
    </span>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-rule py-3 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-sm text-dim">{label}</dt>
      <dd className="text-[16px]">{children}</dd>
    </div>
  )
}

export function Unknown() {
  const { t } = useLang()
  return <span className="text-faint italic">{t('unknown')}</span>
}

export function hostOf(url: string) {
  try {
    const u = new URL(url)
    return u.hostname.replace(/^www\./, '') + (u.hostname === 'github.com' ? u.pathname : '')
  } catch {
    return url
  }
}

export function Btn({ children, onClick, kind = 'ghost', className, ...rest }: { children: ReactNode; onClick?: () => void; kind?: 'primary' | 'ghost' | 'quiet'; className?: string } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'className' | 'children'>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'inline-flex items-center justify-center gap-2 px-4 py-2 text-[16px] transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        kind === 'primary' && 'btn-gleam plate-sm bg-shu px-6 py-2.5 font-bold text-onshu hover:bg-[#931a2f]',
        kind === 'ghost' && 'border border-rule-2 text-dim hover:border-kin hover:text-fg',
        kind === 'quiet' && 'px-1 text-dim underline decoration-rule-2 underline-offset-4 hover:text-fg hover:decoration-kin',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

/** Compare toggle: a 比 seal that fills with ink once the agent is in the compare tray. */
export function CompareButton({ agent, compare, onToggle }: { agent: Agent; compare: string[]; onToggle: (id: string) => void }) {
  const { t } = useLang()
  const inList = compare.includes(agent.id)
  const full = !inList && compare.length >= 5
  return (
    <button
      type="button"
      aria-pressed={inList}
      disabled={full}
      title={full ? t('compareFull') : undefined}
      onClick={() => onToggle(agent.id)}
      className={cx(
        'group inline-flex h-9 items-stretch overflow-hidden border text-sm whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        inList ? 'border-fg bg-fg text-paper' : 'border-rule-2 bg-deck text-fg hover:border-fg',
      )}
    >
      <span aria-hidden className={cx('kanji grid w-9 place-items-center border-r text-[16px] transition-colors', inList ? 'border-paper/20 bg-shu text-onshu' : 'border-rule-2 text-shu group-hover:border-fg')}>
        比
      </span>
      <span className="flex items-center gap-1.5 px-3">
        <span aria-hidden className={cx('inline-block w-3 text-center transition-transform duration-300', inList ? 'rotate-0' : 'group-hover:rotate-90')}>{inList ? '✓' : '+'}</span>
        {inList ? t('inCompare') : t('addCompare')}
      </span>
    </button>
  )
}

/** A score: the number in the display serif, the % sign in the sans, sitting on the cap line so it never drifts. */
export function Pct({ v, className }: { v: number; className?: string }) {
  return (
    <span className={cx('display tabular inline-flex items-baseline leading-none whitespace-nowrap', className)}>
      {v}
      <span className="ml-[0.04em] font-sans text-[0.5em] font-medium tracking-normal">%</span>
    </span>
  )
}
