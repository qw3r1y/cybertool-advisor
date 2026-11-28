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
        'inline-flex items-center gap-1.5 border-l-2 bg-deck-2/70 px-2 py-0.5 text-[13px] leading-5 whitespace-nowrap',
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
          background: low ? 'linear-gradient(90deg, #7e1528, #b5223a)' : 'linear-gradient(90deg, #1a1716, #4a403a 75%, #8a7e71)',
        }}
      />
    </div>
  )
}

export function ToneDot({ tone }: { tone: Tone }) {
  return (
    <span
      aria-hidden
      className={cx('mt-[8px] size-[7px] shrink-0 rotate-45', tone === 'good' ? 'bg-matcha' : tone === 'warn' ? 'bg-kin' : 'bg-shu')}
    />
  )
}

export function CopyCmd({ cmd }: { cmd: string }) {
  const { t } = useLang()
  const [done, setDone] = useState(false)
  return (
    <div className="flex items-stretch overflow-hidden border border-rule-2 bg-ink">
      <span aria-hidden className="w-1 shrink-0 bg-shu" />
      <code className="min-w-0 flex-1 overflow-x-auto px-3 py-2.5 font-mono text-[13px] whitespace-pre text-fg">{cmd}</code>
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
      <dd className="text-[15px]">{children}</dd>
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
        'inline-flex items-center justify-center gap-2 px-4 py-2 text-[15px] transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        kind === 'primary' && 'plate-sm bg-shu px-6 py-2.5 font-bold text-paper hover:bg-[#931a2f]',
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

export function CompareButton({ agent, compare, onToggle }: { agent: Agent; compare: string[]; onToggle: (id: string) => void }) {
  const { t } = useLang()
  const inList = compare.includes(agent.id)
  const full = !inList && compare.length >= 5
  return (
    <button
      type="button"
      disabled={full}
      title={full ? t('compareFull') : undefined}
      onClick={() => onToggle(agent.id)}
      className={cx(
        'border px-3 py-1.5 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        inList ? 'border-matcha/60 bg-matcha/10 text-matcha' : 'border-rule-2 text-dim hover:border-kin hover:text-fg',
      )}
    >
      {inList ? t('inCompare') : t('addCompare')}
    </button>
  )
}
