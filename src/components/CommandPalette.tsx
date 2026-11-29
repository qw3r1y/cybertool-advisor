import { useEffect, useMemo, useRef, useState } from 'react'
import { agents } from '../data/agents'
import { scenarios } from '../data/scenarios'
import { useLang } from '../lib/i18n'
import { EmptyState } from './art'
import { cx } from './ui'

export interface PaletteItem {
  id: string
  kind: 'agent' | 'page' | 'scenario'
  label: string
  hint: string
  kanji: string
  keywords: string
  run: () => void
}

interface Props {
  open: boolean
  onClose: () => void
  pages: { label: string; kanji: string; go: () => void }[]
  onAgent: (id: string) => void
  onScenario: (id: string) => void
}

export function CommandPalette({ open, onClose, pages, onAgent, onScenario }: Props) {
  const { l, lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  const items: PaletteItem[] = useMemo(
    () => [
      ...agents.map((a) => ({
        id: `a-${a.id}`,
        kind: 'agent' as const,
        label: a.name,
        hint: l(a.tagline),
        kanji: '人',
        keywords: [a.name, a.tagline.en, a.tagline.tr, a.differentiator.en, ...(a.vulnClasses ?? []), ...a.targets, ...a.providers].join(' ').toLowerCase(),
        run: () => onAgent(a.id),
      })),
      ...scenarios.map((s) => ({
        id: `s-${s.id}`,
        kind: 'scenario' as const,
        label: l(s.title),
        hint: l(s.who),
        kanji: s.kanji,
        keywords: [s.title.en, s.title.tr, s.why.en, s.why.tr].join(' ').toLowerCase(),
        run: () => onScenario(s.id),
      })),
      ...pages.map((p) => ({ id: `p-${p.label}`, kind: 'page' as const, label: p.label, hint: L('Go to page', 'Sayfaya git'), kanji: p.kanji, keywords: p.label.toLowerCase(), run: p.go })),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, pages],
  )

  const needle = q.trim().toLowerCase()
  const list = needle ? items.filter((x) => x.label.toLowerCase().includes(needle) || x.keywords.includes(needle)).sort((a, b) => Number(!a.label.toLowerCase().startsWith(needle)) - Number(!b.label.toLowerCase().startsWith(needle))) : items
  const shown = list.slice(0, 12)

  useEffect(() => {
    if (open) {
      setQ('')
      setI(0)
      setTimeout(() => input.current?.focus(), 0)
    }
  }, [open])
  useEffect(() => setI(0), [q])

  if (!open) return null

  const choose = (x?: PaletteItem) => {
    if (!x) return
    onClose()
    x.run()
  }
  const kindLabel = { agent: L('Agent', 'Ajan'), scenario: L('Scenario', 'Senaryo'), page: L('Page', 'Sayfa') }

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label={L('Search', 'Ara')}>
      <button type="button" aria-label={L('Close', 'Kapat')} onClick={onClose} className="absolute inset-0 bg-fg/40 backdrop-blur-[2px]" />
      <div className="ink-in plate relative w-full max-w-[620px] border border-fg bg-deck shadow-[10px_10px_0_rgba(26,23,22,.15)]">
        <div className="flex items-center gap-3 border-b border-rule px-4">
          <span aria-hidden className="kanji text-xl text-shu">探</span>
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              else if (e.key === 'ArrowDown') { e.preventDefault(); setI((v) => Math.min(v + 1, shown.length - 1)) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setI((v) => Math.max(v - 1, 0)) }
              else if (e.key === 'Enter') choose(shown[i])
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={shown[i] ? `pal-${shown[i].id}` : undefined}
            placeholder={L('Search agents, scenarios, pages… ("ollama", "graphql", "ctf")', 'Ajan, senaryo, sayfa ara… ("ollama", "graphql", "ctf")')}
            className="h-14 flex-1 bg-transparent text-[16px] placeholder:text-faint focus:outline-none"
          />
          <kbd className="border border-rule-2 px-1.5 py-0.5 text-[12.5px] text-faint">Esc</kbd>
        </div>
        <ul id="palette-list" role="listbox" className="max-h-[52vh] overflow-y-auto p-1.5">
          {shown.length === 0 && <li><EmptyState small title={L('Nothing matches', 'Eşleşme yok')} text={L('Try a provider or a vulnerability class.', 'Bir sağlayıcı ya da zafiyet sınıfı dene.')} /></li>}
          {shown.map((x, idx) => (
            <li key={x.id} id={`pal-${x.id}`} role="option" aria-selected={idx === i}>
              <button
                type="button"
                onMouseEnter={() => setI(idx)}
                onClick={() => choose(x)}
                className={cx('grid w-full grid-cols-[32px_1fr_auto] items-center gap-3 px-3 py-2.5 text-left', idx === i ? 'bg-fg text-paper' : '')}
              >
                <span className={cx('kanji text-center text-lg', idx === i ? 'text-shu-on-ink' : 'text-faint')}>{x.kanji}</span>
                <span className="min-w-0">
                  <span className="display block truncate text-[16px]">{x.label}</span>
                  <span className={cx('block truncate text-[14px]', idx === i ? 'text-paper/70' : 'text-faint')}>{x.hint}</span>
                </span>
                <span className={cx('text-[12.5px]', idx === i ? 'text-paper/70' : 'text-faint')}>{kindLabel[x.kind]}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-4 border-t border-rule px-4 py-2 text-[13.5px] text-faint">
          <span>↑ ↓ {L('move', 'gezin')}</span>
          <span>Enter {L('open', 'aç')}</span>
        </div>
      </div>
    </div>
  )
}
