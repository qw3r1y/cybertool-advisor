import { useState } from 'react'
import { agentById, agents } from '../data/agents'
import type { Agent } from '../data/types'
import { useLang } from '../lib/i18n'
import { Brush } from './art'
import { providerLabel } from '../lib/score'
import { TARGET_LABEL } from './AgentProfile'
import { autonomyKey, cx, maintKey, setupKey } from './ui'

type Row = { label: [string, string]; get: (a: Agent, lang: 'en' | 'tr', t: (k: never) => string) => string }

const yn = (v: boolean | null, lang: 'en' | 'tr') => (v === null ? (lang === 'tr' ? 'Bilinmiyor' : 'Unknown') : v ? (lang === 'tr' ? 'Evet' : 'Yes') : lang === 'tr' ? 'Hayır' : 'No')

const ROWS: Row[] = [
  { label: ['Autonomy', 'Otonomi'], get: (a, _l, t) => t(autonomyKey[a.autonomy] as never) },
  { label: ['Architecture', 'Mimari'], get: (a, l) => a.architecture[l] },
  { label: ['Multi-agent', 'Çok ajanlı'], get: (a, l) => yn(a.multiAgent, l) },
  { label: ['Black / white / grey-box', 'Black / white / grey-box'], get: (a) => a.access.map((x) => ({ black: 'Black', white: 'White', grey: 'Grey' })[x]).join(', ') },
  { label: ['Exploitation', 'İstismar'], get: (a, l) => yn(a.exploitation, l) },
  { label: ['Vulnerability verification', 'Zafiyet doğrulama'], get: (a, l) => a.validation?.[l] ?? (l === 'tr' ? 'Dokümante değil' : 'Not documented') },
  { label: ['Source code analysis', 'Kaynak kod analizi'], get: (a, l) => yn(a.access.includes('white'), l) },
  { label: ['Supported targets', 'Desteklenen hedefler'], get: (a, l) => a.targets.map((x) => TARGET_LABEL[x][l]).join(', ') },
  { label: ['LLM compatibility', 'LLM uyumluluğu'], get: (a) => a.providers.map(providerLabel).join(', ') },
  { label: ['Local deployment', 'Yerel kurulum'], get: (a, l) => `${yn(a.localLlm, l)}${l === 'tr' ? ' (yerel LLM)' : ' (local LLM)'}; Docker ${{ required: l === 'tr' ? 'gerekli' : 'required', optional: l === 'tr' ? 'opsiyonel' : 'optional', none: l === 'tr' ? 'yok' : 'not used' }[a.docker]}` },
  { label: ['Pricing', 'Fiyat'], get: (a, l) => a.pricing[l] },
  { label: ['Open source', 'Açık kaynak'], get: (a, l) => `${yn(a.openSource, l)}, ${a.license ?? '?'}` },
  { label: ['Maintenance', 'Bakım'], get: (a, _l, t) => `${t(maintKey[a.maintenance] as never)}, ${a.latestRelease ? a.latestRelease.tag : '—'} (${a.lastPush})` },
  { label: ['Setup complexity', 'Kurulum zorluğu'], get: (a, l, t) => `${t(setupKey[a.setup] as never)}. ${a.setupWhy[l]}` },
]

export function Compare({ compare, setCompare, onOpen }: { compare: string[]; setCompare: (c: string[]) => void; onOpen: (id: string) => void }) {
  const { t, lang } = useLang()
  const [diffOnly, setDiffOnly] = useState(false)
  const picked = compare.map((id) => agentById[id]).filter(Boolean)
  const available = agents.filter((a) => !compare.includes(a.id))

  const rows = ROWS.map((r) => {
    const vals = picked.map((a) => r.get(a, lang, t as never))
    return { r, vals, differs: new Set(vals).size > 1 }
  })

  return (
    <div>
      <p aria-hidden className="kanji text-[2.2rem] text-shu">比</p>
      <h1 className="display mt-2 text-[clamp(2.1rem,4.4vw,3.6rem)]">{t('compareTitle')}</h1>
      <Brush className="mt-3 h-3 w-40 text-shu" />
      <p className="mt-3 max-w-[64ch] text-dim">{t('compareLead')}</p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {compare.length < 5 && (
          <label className="flex items-center gap-2">
            <span className="sr-only">{t('addCompare')}</span>
            <select
              value=""
              onChange={(e) => e.target.value && setCompare([...compare, e.target.value])}
              className=" border border-rule-2 bg-deck px-3 py-2 text-fg focus:border-shu focus:outline-none"
            >
              <option value="">{t('addCompare')}…</option>
              {available.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </label>
        )}
        <span className="tabular text-sm text-faint">{compare.length} / 5</span>
        {picked.length >= 2 && (
          <label className="ml-auto flex cursor-pointer items-center gap-2.5 text-sm text-dim">
            <input type="checkbox" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} className="size-4 accent-[var(--color-shu)]" />
            {t('diffOnly')}
          </label>
        )}
      </div>

      {picked.length < 2 ? (
        <p className="mt-8 border border-dashed border-rule-2 p-8 plate text-dim">{t('compareEmpty')}</p>
      ) : (
        <div className="mt-6 overflow-x-auto border border-rule bg-deck/40">
          <table className="w-full min-w-[760px] border-collapse text-left text-[14.5px]">
            <thead>
              <tr className="bg-deck">
                <th scope="col" className="sticky left-0 z-10 w-[190px] bg-deck p-4" />
                {picked.map((a) => (
                  <th key={a.id} scope="col" className="min-w-[180px] border-l border-rule p-4 align-top">
                    <button type="button" onClick={() => onOpen(a.id)} className="wide text-lg font-bold hover:text-shu">{a.name}</button>
                    <button type="button" onClick={() => setCompare(compare.filter((x) => x !== a.id))} className="mt-1 block text-sm font-normal text-faint hover:text-shu">{t('remove')}</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.filter((x) => !diffOnly || x.differs).map(({ r, vals, differs }) => (
                <tr key={r.label[0]} className="border-t border-rule">
                  <th scope="row" className={cx('sticky left-0 z-10 bg-ink p-4 align-top font-medium', differs ? 'text-fg' : 'text-faint')}>
                    <span className="flex items-start gap-2">
                      {differs && <span aria-hidden className="mt-2 size-1.5 shrink-0 rotate-45 bg-shu" />}
                      {lang === 'tr' ? r.label[1] : r.label[0]}
                    </span>
                  </th>
                  {vals.map((v, i) => (
                    <td key={i} className={cx('border-l border-rule p-4 align-top', differs ? 'text-fg' : 'text-dim')}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
