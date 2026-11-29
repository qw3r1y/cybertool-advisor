import type { Access, Lang, Level } from '../data/types'
import { cx } from './ui'

/** Yes / no / unknown as a glyph, so a column of answers can be scanned at a glance. */
export function Mark({ v, lang, label }: { v: boolean | null; lang: Lang; label?: boolean }) {
  const text = v === null ? (lang === 'tr' ? 'Bilinmiyor' : 'Unknown') : v ? (lang === 'tr' ? 'Var' : 'Yes') : lang === 'tr' ? 'Yok' : 'No'
  return (
    <span className={cx('inline-flex items-center gap-1.5', v === true ? 'text-matcha' : v === false ? 'text-faint' : 'text-faint')}>
      <span aria-hidden className={cx('grid size-[18px] shrink-0 place-items-center text-[13.5px] font-bold', v === true ? 'bg-matcha text-paper' : v === false ? 'border border-rule-2' : 'border border-dashed border-rule-2')}>
        {v === true ? '✓' : v === false ? '✕' : '?'}
      </span>
      {label === false ? <span className="sr-only">{text}</span> : <span className={v === true ? 'text-fg' : ''}>{text}</span>}
    </span>
  )
}

/** Setup effort on a three-step scale. */
export function Dots({ level, lang }: { level: Level; lang: Lang }) {
  const n = { low: 1, medium: 2, high: 3 }[level]
  const word = { low: lang === 'tr' ? 'Kolay' : 'Easy', medium: lang === 'tr' ? 'Orta' : 'Moderate', high: lang === 'tr' ? 'Zahmetli' : 'Demanding' }[level]
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="flex gap-[3px]">
        {[1, 2, 3].map((i) => (
          <span key={i} className={cx('h-2.5 w-3 -skew-x-[20deg]', i <= n ? (n === 3 ? 'bg-shu' : 'bg-fg') : 'bg-rule')} />
        ))}
      </span>
      <span>{word}</span>
    </span>
  )
}

const ACC_SHORT = { black: 'B', grey: 'G', white: 'W' } as const
const ACC_FULL = { black: 'Black-box', grey: 'Grey-box', white: 'White-box' } as const

export function AccessBoxes({ access, size = 22 }: { access: Access[]; size?: number }) {
  return (
    <span className="inline-flex gap-1">
      {(['black', 'grey', 'white'] as const).map((x) => {
        const on = access.includes(x)
        return (
          <abbr
            key={x}
            title={`${ACC_FULL[x]}: ${on ? '✓' : '✕'}`}
            className={cx('grid place-items-center text-[12.5px] font-bold no-underline', on ? 'bg-fg text-paper' : 'border border-rule-2 text-faint')}
            style={{ width: size, height: size }}
          >
            {ACC_SHORT[x]}
          </abbr>
        )
      })}
    </span>
  )
}

export function ago(date: string, lang: Lang) {
  const days = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 86400000))
  if (days === 0) return lang === 'tr' ? 'bugün' : 'today'
  if (days < 31) return lang === 'tr' ? `${days} gün önce` : `${days}d ago`
  const m = Math.round(days / 30)
  return lang === 'tr' ? `${m} ay önce` : `${m} mo ago`
}

/** Providers that describe a route to many models rather than a single vendor. */
export const META_PROVIDERS = ['openai-compatible', 'litellm', 'mcp-client'] as const
