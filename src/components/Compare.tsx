import { useState, type ReactNode } from 'react'
import { agentById, agents } from '../data/agents'
import type { Agent, Lang, Target } from '../data/types'
import { useLang } from '../lib/i18n'
import { answeredCount, providerLabel, rank, type Answers } from '../lib/score'
import { TARGET_LABEL } from './AgentProfile'
import { Brush, Hanko } from './art'
import { AccessBoxes, ago, Dots, Mark, META_PROVIDERS } from './marks'
import { autonomyKey, cx, MaintTag } from './ui'

type L2 = (en: string, tr: string) => string

// Each row knows how to render a cell, how to compare values (to spot differences)
// and, where it makes sense, which value is best.
interface Row {
  label: (L: L2) => string
  key: (a: Agent) => string
  cell: (a: Agent, lang: Lang, t: (k: never) => string) => ReactNode
  best?: (list: Agent[]) => string[] // ids of the winning cells
}
interface Group {
  title: (L: L2) => string
  kanji: string
  rows: Row[]
}

const SETUP_N = { low: 1, medium: 2, high: 3 }
const TARGETS: Target[] = ['web', 'api', 'source', 'network', 'cloud', 'ad', 'mobile', 'llm']
const SHORT: Record<string, [string, string]> = { web: ['Web', 'Web'], api: ['API', 'API'], source: ['Code', 'Kod'], network: ['Net', 'Ağ'], cloud: ['Cloud', 'Bulut'], ad: ['AD', 'AD'], mobile: ['Mobile', 'Mobil'], llm: ['LLM', 'LLM'], ctf: ['CTF', 'CTF'] }
const maxBy = (list: Agent[], f: (a: Agent) => number) => {
  const m = Math.max(...list.map(f))
  return list.filter((a) => f(a) === m).map((a) => a.id)
}
const minBy = (list: Agent[], f: (a: Agent) => number) => {
  const m = Math.min(...list.map(f))
  return list.filter((a) => f(a) === m).map((a) => a.id)
}

const GROUPS: Group[] = [
  {
    title: (L) => L('How it tests', 'Nasıl test eder'),
    kanji: '技',
    rows: [
      { label: (L) => L('Autonomy', 'Otonomi'), key: (a) => a.autonomy, cell: (a, _l, t) => t(autonomyKey[a.autonomy] as never) },
      { label: (L) => L('Multi-agent', 'Çok ajanlı'), key: (a) => String(a.multiAgent), cell: (a, l) => <Mark v={a.multiAgent} lang={l} /> },
      { label: (L) => L('Access', 'Erişim'), key: (a) => a.access.join(), cell: (a) => <AccessBoxes access={a.access} />, best: (list) => maxBy(list, (a) => a.access.length) },
      {
        label: (L) => L('Targets', 'Hedefler'),
        key: (a) => a.targets.join(),
        cell: (a, l) => (
          <span className="grid grid-cols-4 gap-[3px]" title={a.targets.map((x) => TARGET_LABEL[x][l]).join(', ')}>
            {TARGETS.map((x) => (
              <span key={x} className={cx('px-1 py-0.5 text-center text-[10.5px] leading-tight', a.targets.includes(x) ? 'bg-fg text-paper' : 'border border-dashed border-rule-2 text-faint')}>
                {SHORT[x][l === 'tr' ? 1 : 0]}
              </span>
            ))}
          </span>
        ),
        best: (list) => maxBy(list, (a) => a.targets.filter((x) => TARGETS.includes(x)).length),
      },
      { label: (L) => L('Reads source code', 'Kaynak kodu okur'), key: (a) => String(a.access.includes('white')), cell: (a, l) => <Mark v={a.access.includes('white')} lang={l} /> },
      { label: (L) => L('Exploits', 'İstismar eder'), key: (a) => String(a.exploitation), cell: (a, l) => <Mark v={a.exploitation} lang={l} /> },
      { label: (L) => L('Validates findings', 'Bulguyu doğrular'), key: (a) => String(!!a.validation), cell: (a, l) => (a.validation ? <span title={a.validation[l]}><Mark v lang={l} /></span> : <Mark v={null} lang={l} />) },
    ],
  },
  {
    title: (L) => L('Models and where it runs', 'Model ve çalıştığı yer'),
    kanji: '場',
    rows: [
      {
        label: (L) => L('LLM providers', 'LLM sağlayıcıları'),
        key: (a) => a.providers.join(),
        cell: (a, l) => {
          const direct = a.providers.filter((p) => !(META_PROVIDERS as readonly string[]).includes(p))
          const meta = a.providers.filter((p) => (META_PROVIDERS as readonly string[]).includes(p))
          return (
            <span className="flex flex-wrap gap-1">
              {direct.slice(0, 5).map((p) => <span key={p} className="bg-deck-2 px-1.5 py-0.5 text-[12px]">{providerLabel(p)}</span>)}
              {direct.length > 5 && <span className="px-1 py-0.5 text-[12px] text-dim">+{direct.length - 5}</span>}
              {meta.map((p) => (
                <span key={p} className="border border-dashed border-rule-2 px-1.5 py-0.5 text-[12px]">
                  {({ 'openai-compatible': l === 'tr' ? '+ uyumlu uç nokta' : '+ compatible endpoint', litellm: '+ LiteLLM', 'mcp-client': l === 'tr' ? 'MCP istemcisi' : 'MCP client' } as Record<string, string>)[p]}
                </span>
              ))}
            </span>
          )
        },
        best: (list) => maxBy(list, (a) => a.providers.length + (a.providers.includes('litellm') ? 20 : 0) + (a.providers.includes('openai-compatible') ? 10 : 0)),
      },
      { label: (L) => L('Local LLM', 'Yerel LLM'), key: (a) => String(a.localLlm), cell: (a, l) => <Mark v={a.localLlm} lang={l} /> },
      {
        label: () => 'Docker',
        key: (a) => a.docker,
        cell: (a, l) => ({ required: l === 'tr' ? 'Gerekli' : 'Required', optional: l === 'tr' ? 'Opsiyonel' : 'Optional', none: l === 'tr' ? 'Kullanılmıyor' : 'Not used' })[a.docker],
      },
      {
        label: (L) => L('Platforms', 'Platformlar'),
        key: (a) => a.platforms.join(),
        cell: (a, l) => (a.platforms.length ? a.platforms.map((p) => ({ linux: 'Linux', macos: 'macOS', windows: 'Windows', wsl2: 'WSL2', kali: 'Kali', docker: 'Docker' })[p]).join(', ') : <span className="text-faint italic">{l === 'tr' ? 'Bilinmiyor' : 'Unknown'}</span>),
      },
      { label: (L) => L('Setup effort', 'Kurulum zorluğu'), key: (a) => a.setup, cell: (a, l) => <Dots level={a.setup} lang={l} />, best: (list) => minBy(list, (a) => SETUP_N[a.setup]) },
      { label: (L) => L('Minimum RAM', 'En az RAM'), key: (a) => String(a.resources?.ramGb ?? ''), cell: (a, l) => (a.resources?.ramGb ? `${a.resources.ramGb} GB` : <span className="text-faint italic">{l === 'tr' ? 'Yayımlanmamış' : 'Not published'}</span>) },
    ],
  },
  {
    title: (L) => L('Cost and health', 'Maliyet ve sağlık'),
    kanji: '金',
    rows: [
      { label: (L) => L('Open source', 'Açık kaynak'), key: (a) => `${a.openSource}${a.license}`, cell: (a, l) => <span className="inline-flex items-center gap-2"><Mark v={a.openSource} lang={l} label={false} />{a.license?.split(' ')[0]}</span> },
      { label: (L) => L('Paid tier', 'Ücretli katman'), key: (a) => String(a.hasCommercialTier), cell: (a, l) => <Mark v={a.hasCommercialTier} lang={l} /> },
      { label: (L) => L('Maintenance', 'Bakım'), key: (a) => a.maintenance, cell: (a) => <MaintTag m={a.maintenance} /> },
      { label: (L) => L('Last code push', 'Son kod push’u'), key: (a) => a.lastPush, cell: (a, l) => ago(a.lastPush, l), best: (list) => maxBy(list, (a) => new Date(a.lastPush).getTime()) },
      {
        label: (L) => L('GitHub stars', 'GitHub yıldızı'),
        key: (a) => String(a.stars),
        cell: (a) => {
          const max = Math.max(...agents.map((x) => x.stars))
          return (
            <span className="block">
              <span className="tabular text-[14px]">{a.stars >= 1000 ? `${(a.stars / 1000).toFixed(1)}k` : a.stars}</span>
              <span aria-hidden className="mt-1 block h-1 bg-rule"><span className="block h-full bg-fg" style={{ width: `${Math.max(3, (a.stars / max) * 100)}%` }} /></span>
            </span>
          )
        },
        best: (list) => maxBy(list, (a) => a.stars),
      },
    ],
  },
]

/** A few plain sentences about where the picked agents really differ. */
function summarize(list: Agent[], L: L2): string[] {
  if (list.length < 2) return []
  const out: string[] = []
  const names = (xs: Agent[]) => xs.map((a) => a.name).join(', ')
  const split = (test: (a: Agent) => boolean, yes: string, no: string) => {
    const y = list.filter(test)
    const n = list.filter((a) => !test(a))
    if (y.length && n.length) out.push(`${yes}: ${names(y)}. ${no}: ${names(n)}.`)
  }
  split((a) => a.access.includes('white'), L('Read source code', 'Kaynak kodu okuyanlar'), L('Outside only', 'Sadece dışarıdan test edenler'))
  split((a) => a.localLlm === true, L('Run on a local model', 'Yerel modelle çalışanlar'), L('Need a cloud key', 'Bulut anahtarı isteyenler'))
  split((a) => a.autonomy === 'full', L('Fully autonomous', 'Tamamen otonom olanlar'), L('Keep you in the loop', 'Seni sürece dahil edenler'))
  split((a) => a.docker !== 'required', L('No Docker needed', 'Docker istemeyenler'), L('Need Docker', 'Docker isteyenler'))
  const easiest = list.filter((a) => SETUP_N[a.setup] === Math.min(...list.map((x) => SETUP_N[x.setup])))
  if (easiest.length < list.length) out.push(`${L('Easiest to set up', 'Kurulumu en kolay')}: ${names(easiest)}.`)
  const archived = list.filter((a) => a.maintenance === 'archived')
  if (archived.length) out.push(`${L('Archived, no updates', 'Arşivlenmiş, güncelleme almıyor')}: ${names(archived)}.`)
  return out.slice(0, 5)
}

export function Compare({ compare, setCompare, onOpen, answers }: { compare: string[]; setCompare: (c: string[]) => void; onOpen: (id: string) => void; answers: Answers }) {
  const { t, lang } = useLang()
  const L: L2 = (en, tr) => (lang === 'tr' ? tr : en)
  const [diffOnly, setDiffOnly] = useState(false)
  const picked = compare.map((id) => agentById[id]).filter(Boolean)
  const toggle = (id: string) => setCompare(compare.includes(id) ? compare.filter((x) => x !== id) : compare.length >= 5 ? compare : [...compare, id])

  const live = agents.filter((a) => a.maintenance !== 'archived')
  const byStars = [...live].sort((x, y) => y.stars - x.stars)
  const presets: { l: string; ids: string[] }[] = [
    { l: L('Most popular 3', 'En popüler 3'), ids: byStars.slice(0, 3).map((a) => a.id) },
    { l: L('Run on a local model', 'Yerel modelle çalışanlar'), ids: byStars.filter((a) => a.localLlm).slice(0, 4).map((a) => a.id) },
    { l: L('Read source code', 'Kaynak kodu okuyanlar'), ids: byStars.filter((a) => a.access.includes('white')).slice(0, 4).map((a) => a.id) },
    { l: L('Keep a human in the loop', 'İnsanı sürece katanlar'), ids: byStars.filter((a) => a.autonomy === 'semi').slice(0, 4).map((a) => a.id) },
  ]
  if (answeredCount(answers) > 0) presets.unshift({ l: L('My top 3 from the questions', 'Anketime göre ilk 3'), ids: rank(agents, answers).slice(0, 3).map((r) => r.agent.id) })

  const summary = summarize(picked, L)

  return (
    <div>
      <p aria-hidden className="kanji text-[2.2rem] text-shu">比</p>
      <h1 className="display mt-2 text-[clamp(2.1rem,4.4vw,3.6rem)]">{t('compareTitle')}</h1>
      <Brush className="mt-3 h-3 w-40 text-shu" />
      <p className="mt-4 max-w-[64ch] text-dim">{L('Pick up to five agents, or start from a ready-made set.', 'En fazla beş ajan seç ya da hazır bir setle başla.')}</p>

      {/* Ready-made sets */}
      <div className="mt-7 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-bold text-dim">{L('Quick sets', 'Hazır setler')}</span>
        {presets.map((p) => (
          <button key={p.l} type="button" onClick={() => setCompare(p.ids)} className="border border-rule-2 bg-deck px-3 py-1.5 text-sm hover:border-fg">
            {p.l}
          </button>
        ))}
      </div>

      {/* Slots */}
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => {
          const a = picked[i]
          return a ? (
            <div key={a.id} className="ink-in plate-sm relative flex min-h-[64px] items-center gap-3 bg-fg px-3 py-2 text-paper">
              <Hanko char={['一', '二', '三', '四', '五'][i]} size={26} />
              <button type="button" onClick={() => onOpen(a.id)} className="display min-w-0 flex-1 truncate text-left text-[16px] hover:underline">{a.name}</button>
              <button type="button" onClick={() => toggle(a.id)} aria-label={`${t('remove')} ${a.name}`} className="px-1 text-paper/60 hover:text-paper">✕</button>
            </div>
          ) : (
            <div key={i} className="flex min-h-[64px] items-center justify-center border border-dashed border-rule-2 text-sm text-faint">
              {L('Empty slot', 'Boş yer')}
            </div>
          )
        })}
      </div>

      {/* Picker */}
      <details className="mt-3 border border-rule bg-deck" open={picked.length < 2}>
        <summary className="cursor-pointer px-4 py-3 text-sm font-bold text-dim hover:text-fg">{L('All agents', 'Tüm ajanlar')} <span className="font-normal text-faint">({compare.length} / 5)</span></summary>
        <ul className="grid gap-1.5 border-t border-rule p-3 sm:grid-cols-3 lg:grid-cols-4">
          {[...agents].sort((x, y) => y.stars - x.stars).map((a) => {
            const on = compare.includes(a.id)
            const full = !on && compare.length >= 5
            return (
              <li key={a.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={full}
                  onClick={() => toggle(a.id)}
                  className={cx('flex w-full items-center justify-between gap-2 border px-3 py-2 text-left transition-colors disabled:opacity-35', on ? 'border-shu bg-shu text-paper' : 'border-rule-2 bg-ink hover:border-fg')}
                >
                  <span className="min-w-0">
                    <span className="display block truncate text-[15px]">{a.name}</span>
                    <span className={cx('block text-[12px]', on ? 'text-paper/75' : 'text-faint')}>★ {a.stars >= 1000 ? `${(a.stars / 1000).toFixed(1)}k` : a.stars}</span>
                  </span>
                  <span aria-hidden className={cx('grid size-5 shrink-0 place-items-center text-[12px]', on ? 'bg-paper text-shu' : 'border border-rule-2')}>{on ? '✓' : '+'}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </details>

      {picked.length < 2 ? (
        <p className="plate mt-8 border border-dashed border-rule-2 bg-deck p-8 text-dim">{t('compareEmpty')}</p>
      ) : (
        <>
          {summary.length > 0 && (
            <section aria-label={L('Key differences', 'Temel farklar')} className="plate mt-8 border border-fg bg-deck p-5">
              <h2 className="wide flex items-center gap-2 text-[18px]"><span className="kanji text-shu">要</span>{L('Key differences', 'Temel farklar')}</h2>
              <ul className="mt-3 grid gap-1.5 text-[15px]">
                {summary.map((s) => <li key={s} className="flex gap-2.5"><span aria-hidden className="mt-[9px] size-[6px] shrink-0 rotate-45 bg-shu" />{s}</li>)}
              </ul>
            </section>
          )}

          <div className="mt-6 flex items-center justify-between gap-3">
            <p className="text-sm text-dim"><span aria-hidden className="mr-1.5 inline-block size-2.5 bg-matcha/25 ring-1 ring-matcha" />{L('Best value in the row', 'Satırdaki en iyi değer')}</p>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-dim">
              <input type="checkbox" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} className="size-4 accent-[var(--color-shu)]" />
              {t('diffOnly')}
            </label>
          </div>

          <div className="mt-3 overflow-x-auto border border-rule bg-deck">
            <table className="w-full min-w-[820px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-rule-2 bg-deck-2">
                  <th scope="col" className="sticky left-0 z-10 w-[170px] bg-deck-2 p-3" />
                  {picked.map((a) => (
                    <th key={a.id} scope="col" className="min-w-[170px] border-l border-rule p-3 align-top">
                      <button type="button" onClick={() => onOpen(a.id)} className="display text-[18px] hover:text-shu">{a.name}</button>
                    </th>
                  ))}
                </tr>
              </thead>
              {GROUPS.map((g) => {
                const rows = g.rows.map((r) => ({ r, differs: new Set(picked.map(r.key)).size > 1 })).filter((x) => !diffOnly || x.differs)
                if (!rows.length) return null
                return (
                  <tbody key={g.kanji}>
                    <tr className="bg-ink">
                      <th colSpan={picked.length + 1} scope="colgroup" className="px-3 pt-5 pb-2 text-left">
                        <span className="wide flex items-center gap-2 text-[15px]"><span className="kanji text-shu">{g.kanji}</span>{g.title(L)}</span>
                      </th>
                    </tr>
                    {rows.map(({ r, differs }) => {
                      const winners = differs && r.best ? r.best(picked) : []
                      return (
                        <tr key={r.label(L)} className="border-t border-rule">
                          <th scope="row" className={cx('sticky left-0 z-10 bg-deck p-3 align-top text-[13.5px] font-medium', differs ? 'text-fg' : 'text-faint')}>
                            <span className="flex items-start gap-2">
                              {differs && <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rotate-45 bg-shu" />}
                              {r.label(L)}
                            </span>
                          </th>
                          {picked.map((a) => {
                            const win = winners.includes(a.id) && winners.length < picked.length
                            return (
                              <td key={a.id} className={cx('border-l border-rule p-3 align-top', win && 'bg-matcha/10 shadow-[inset_0_0_0_1px_var(--color-matcha)]', !differs && 'text-dim')}>
                                {r.cell(a, lang, t as never)}
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                )
              })}
            </table>
          </div>
        </>
      )}
    </div>
  )
}
