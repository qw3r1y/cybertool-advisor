import { useEffect, useId, type ReactNode } from 'react'

export const KANJI_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五']

/** Hero illustration: a vermilion sun cut in two by a katana slash, with 侍. */
export function SamuraiArt({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  const ink = `ink-${id}`
  const steel = `steel-${id}`
  const top = `top-${id}`
  const bot = `bot-${id}`
  const wrap = `wrap-${id}`
  // The slash runs from (60,500) to (600,150). Halves of the sun are clipped along it.
  return (
    <svg viewBox="0 0 640 600" className={className} aria-hidden>
      <defs>
        <filter id={ink} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="14" />
        </filter>
        <linearGradient id={steel} x1="0" y1="-1" x2="0" y2="1">
          <stop offset="0" stopColor="#8c857c" />
          <stop offset="0.45" stopColor="#efe9df" />
          <stop offset="1" stopColor="#b8b0a4" />
        </linearGradient>
        <pattern id={wrap} width="14" height="18" patternUnits="userSpaceOnUse">
          <rect width="14" height="18" fill="#1b1415" />
          <path d="M0 9 7 0 14 9 7 18Z" fill="#3a2b2c" />
          <path d="M7 4 10 9 7 14 4 9Z" fill="#d0aa62" opacity=".55" />
        </pattern>
        <clipPath id={top}>
          <path d="M0 0H640V0L640 130 0 490Z" />
        </clipPath>
        <clipPath id={bot}>
          <path d="M0 490 640 130V600H0Z" />
        </clipPath>
      </defs>

      {/* Speed lines, the anime touch. */}
      <g style={{ transform: `translate(calc(var(--mx, 0) * -22px), calc(var(--my, 0) * -14px))`, transition: 'transform .4s ease-out', stroke: 'var(--color-fg)' }} strokeLinecap="round" opacity=".28">
        <path d="M40 120 270 -10" strokeWidth="1" />
        <path d="M20 200 330 25" strokeWidth=".8" />
        <path d="M380 600 640 455" strokeWidth="1" />
        <path d="M300 600 640 410" strokeWidth=".6" />
        <path d="M470 600 640 505" strokeWidth="1.4" />
      </g>

      <g style={{ transform: `translate(calc(var(--mx, 0) * -10px), calc(var(--my, 0) * -8px))`, transition: 'transform .4s ease-out' }}>
      <g className="origin-[340px_300px] animate-sun">
        <g clipPath={`url(#${top})`} className="split-top">
          <circle cx="340" cy="300" r="205" fill="#b5223a" filter={`url(#${ink})`} />
        </g>
        <g clipPath={`url(#${bot})`} className="split-bot">
          <circle cx="340" cy="300" r="205" fill="#931a2f" filter={`url(#${ink})`} />
        </g>
      </g>

      </g>

      {/* Ink splatter. */}
      <g style={{ fill: 'var(--color-fg)' }} opacity=".8">
        <circle cx="560" cy="120" r="3" />
        <circle cx="584" cy="98" r="1.6" />
        <circle cx="120" cy="470" r="2.4" />
        <circle cx="98" cy="500" r="1.2" />
        <circle cx="603" cy="140" r="1" />
      </g>

      {/* The katana, drawn flat then rotated into place. */}
      <g style={{ transform: `translate(calc(var(--mx, 0) * 16px), calc(var(--my, 0) * 12px))`, transition: 'transform .4s ease-out' }}>
      <g transform="translate(64 548) rotate(-33)">
        <rect x="0" y="-9" width="118" height="18" fill={`url(#${wrap})`} />
        <rect x="-8" y="-10" width="10" height="20" fill="#d0aa62" />
        <ellipse cx="124" cy="0" rx="7" ry="24" fill="#2a2021" stroke="#d0aa62" strokeWidth="2" />
        <rect x="131" y="-8" width="14" height="16" fill="#d0aa62" />
        <path d="M145 -7 Q380 -10 585 -32 Q385 3 145 7Z" fill={`url(#${steel})`} />
        <path d="M160 3 q12 -3 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 -1 t24 -1 t24 -1 t24 -2 t24 -2 t24 -2 t24 -3 t24 -3" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.2" />
      </g>

      </g>

      {/* The cut itself: a bright stroke that draws once on load. */}
      <path d="M60 500 600 150" style={{ stroke: 'var(--color-fg)' }} strokeWidth="2" strokeLinecap="round" pathLength={1} strokeDasharray="1" className="animate-slash" />

      <text x="560" y="250" textAnchor="middle" className="kanji drift" fontSize="150" style={{ writingMode: 'vertical-rl', fill: 'var(--color-fg)' }}>侍</text>
    </svg>
  )
}

/** A red hanko seal with one kanji. */
/** A seal. `shu` (red) is reserved for the page's one accent; agent emblems use `ink`. */
export function Hanko({ char, size = 40, className, tone = 'shu' }: { char: string; size?: number; className?: string; tone?: 'shu' | 'ink' }) {
  return (
    <span
      aria-hidden
      className={`kanji inline-grid shrink-0 place-items-center ${tone === 'ink' ? 'bg-fg text-paper' : 'bg-shu text-onshu'} ${className ?? ''}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.58,
        clipPath: 'polygon(3% 2%, 97% 0, 100% 96%, 1% 100%)',
        boxShadow: 'inset 0 0 0 2px rgba(255,248,236,.35)',
      }}
    >
      {char}
    </span>
  )
}

/** A short brush stroke used as an underline or divider. */
export function Brush({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 14" preserveAspectRatio="none" className={className} aria-hidden>
      <path d="M2 9 C40 3 90 4 140 6 S200 8 218 4 L216 8 C190 12 150 11 110 10 S30 13 4 12Z" fill="currentColor" />
    </svg>
  )
}

/** Ensō: a single brush circle that draws itself. Used for empty and loading moments. */
export function Enso({ size = 96, className, children }: { size?: number; className?: string; children?: ReactNode }) {
  return (
    <span className={`relative inline-grid place-items-center ${className ?? ''}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="absolute inset-0 size-full" aria-hidden>
        <path d="M78 18 C40 8 10 38 14 70 C18 100 52 114 80 102 C104 92 112 62 100 40" fill="none" style={{ stroke: 'var(--color-fg)' }} strokeWidth="9" strokeLinecap="round" pathLength={1} strokeDasharray="1" className="enso-draw" />
        <path d="M100 40 C96 32 90 26 84 22" fill="none" style={{ stroke: 'var(--color-fg)' }} strokeWidth="3" strokeLinecap="round" opacity=".55" pathLength={1} strokeDasharray="1" className="enso-draw [animation-delay:.75s]" />
      </svg>
      {children && <span className="relative">{children}</span>}
    </span>
  )
}

/** Empty state: an invitation to act, never an apology. */
export function EmptyState({ title, text, action, small }: { title: string; text?: string; action?: ReactNode; small?: boolean }) {
  return (
    <div className={`ink-in flex flex-col items-center text-center ${small ? 'gap-2 py-6' : 'gap-3 py-12'}`}>
      <Enso size={small ? 56 : 96}>
        <span className={`kanji text-shu ${small ? 'text-lg' : 'text-3xl'}`}>無</span>
      </Enso>
      <p className={`display ${small ? 'text-[17px]' : 'text-[22px]'}`}>{title}</p>
      {text && <p className="max-w-[46ch] text-[16px] text-dim">{text}</p>}
      {action}
    </div>
  )
}

/** First-visit splash: the ensō draws around the seal, then the page appears. */
export function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 1250)
    return () => window.clearTimeout(t)
  }, [onDone])
  return (
    <div className="splash fixed inset-0 z-[80] grid place-items-center bg-ink" aria-hidden>
      <Enso size={150}>
        <span className="splash-seal kanji grid size-14 place-items-center bg-shu text-[30px] text-onshu">侍</span>
      </Enso>
    </div>
  )
}
