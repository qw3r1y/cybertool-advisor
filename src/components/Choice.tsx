import type { ReactNode } from 'react'
import { cx } from './ui'

/** Rough brush-stroke rectangle, stretched to the row. */
function BrushFill() {
  return (
    <svg aria-hidden viewBox="0 0 400 100" preserveAspectRatio="none" className="brush-fill pointer-events-none absolute -inset-x-1 -inset-y-[3px] h-[calc(100%+6px)] w-[calc(100%+8px)] text-shu">
      <path
        fill="currentColor"
        d="M3 9 C40 3 90 6 150 3 S270 5 330 2 S392 4 397 8 L399 30 L396 58 L398 90 C360 97 300 93 240 97 S120 94 70 97 S12 95 4 92 L2 64 L5 38 Z"
      />
      <path fill="#000" opacity=".08" d="M3 9 C60 14 140 10 220 13 S350 11 397 8 L398 18 C330 21 250 18 170 21 S40 18 3 20Z" />
    </svg>
  )
}

/** The stamp that lands when a row is chosen. */
function Seal({ char }: { char: string }) {
  return (
    <span
      aria-hidden
      className="stamp-in kanji grid size-9 place-items-center border-2 border-paper text-[17px] text-paper"
      style={{ clipPath: 'polygon(4% 3%, 97% 0, 100% 95%, 2% 100%)' }}
    >
      {char}
    </span>
  )
}

interface Props {
  checked: boolean
  multi: boolean
  onClick: () => void
  label: ReactNode
  hint?: ReactNode
  index?: string
  compact?: boolean
}

export function Choice({ checked, multi, onClick, label, hint, index, compact }: Props) {
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={checked}
      onClick={onClick}
      className={cx('choice group relative isolate flex w-full items-center gap-4 text-left', compact ? 'min-h-[60px] px-4 py-2.5' : 'min-h-[78px] px-5 py-3.5')}
    >
      <BrushFill />
      <span aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-px bg-rule-2" />
      <span aria-hidden className="ink-line absolute inset-x-0 bottom-0 h-[2px] bg-fg" />

      {index && <span className={cx('c-index kanji relative w-8 shrink-0 text-center text-faint', compact ? 'text-lg' : 'text-2xl')}>{index}</span>}

      <span className="relative min-w-0 flex-1">
        <span className={cx('c-label display block leading-snug', compact ? 'text-[17px]' : 'text-[21px]')}>{label}</span>
        {hint && <span className="c-hint mt-0.5 block text-[14px] leading-snug text-dim">{hint}</span>}
      </span>

      <span className="relative grid size-9 shrink-0 place-items-center">
        {checked ? (
          <Seal char="選" />
        ) : (
          <span aria-hidden className={cx('border-[1.5px] border-rule-2 transition-colors group-hover:border-fg', multi ? 'size-4' : 'size-4 rotate-45')} />
        )}
      </span>
    </button>
  )
}
