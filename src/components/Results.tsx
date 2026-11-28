import { useState, type ReactNode } from 'react'
import { useLang } from '../lib/i18n'
import { providerLabel, type Answers, type Result } from '../lib/score'
import { Brush, Hanko, KANJI_NUM } from './art'
import { Btn, CompareButton, cx, MaintTag, Meter, setupKey, Tag, ToneDot } from './ui'

interface Props {
  results: Result[]
  answers: Answers
  onEdit: () => void
  onReset: () => void
  compare: string[]
  onToggleCompare: (id: string) => void
  onOpen: (id: string) => void
}

export function Results({ results, onEdit, onReset, compare, onToggleCompare, onOpen }: Props) {
  const { t, lang } = useLang()
  const top = results.slice(0, 3)
  const rest = results.slice(3)
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)

  return (
    <div className="max-w-[1080px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-3 text-kin">
            <span className="kanji text-xl">結果</span>
            <span className="h-px w-10 bg-kin/60" />
          </p>
          <h1 className="display mt-3 text-[clamp(2.1rem,4.4vw,3.6rem)]">{L('Your best matches', 'Sana en uygun olanlar')}</h1>
          <Brush className="mt-3 h-3 w-40 text-shu" />
          <p className="mt-4 max-w-[62ch] text-dim">{t('scoringNote')}</p>
        </div>
        <div className="flex gap-2">
          <Btn onClick={onEdit}>{t('editAnswers')}</Btn>
          <Btn kind="quiet" onClick={onReset}>{t('startOver')}</Btn>
        </div>
      </div>

      <ol className="mt-10 grid gap-6">
        {top.map((r, i) => (
          <ResultCard key={r.agent.id} r={r} rank={i} compare={compare} onToggleCompare={onToggleCompare} onOpen={onOpen} />
        ))}
      </ol>

      <section aria-labelledby="whynot" className="mt-16">
        <div className="flex items-baseline gap-3">
          <span aria-hidden className="kanji text-2xl text-shu">否</span>
          <h2 id="whynot" className="display text-[clamp(1.6rem,3vw,2.2rem)]">{t('whyNot')}</h2>
        </div>
        <p className="mt-2 text-dim">{t('whyNotHint')}</p>
        <ul className="mt-6 border-y border-rule">
          {rest.map((r, i) => {
            const neg = r.reasons.filter((x) => x.tone !== 'good').slice(0, 3)
            return (
              <li key={r.agent.id} className="grid gap-3 border-t border-rule py-4 first:border-t-0 sm:grid-cols-[48px_210px_1fr_auto] sm:items-start sm:gap-5">
                <span className="kanji hidden pt-1 text-xl text-faint sm:block">{KANJI_NUM[i + 3]}</span>
                <div>
                  <button type="button" onClick={() => onOpen(r.agent.id)} className="wide text-[17px] hover:text-shu">{r.agent.name}</button>
                  <div className="mt-2 flex items-center gap-3">
                    <span className={cx('display tabular w-11 text-lg', r.score < 40 ? 'text-shu' : 'text-kin')}>{r.score}%</span>
                    <span className="w-28"><Meter value={r.score} size="sm" /></span>
                  </div>
                </div>
                <ul className="grid gap-1 text-[15px]">
                  {r.capped && <li className="flex gap-2.5 text-shu"><ToneDot tone="bad" />{t('cappedBecause')} {r.capped[lang]}.</li>}
                  {neg.length ? (
                    neg.map((x, j) => <li key={j} className="flex gap-2.5 text-dim"><ToneDot tone={x.tone} />{x.text[lang]}</li>)
                  ) : (
                    <li className="text-dim">{L('A good fit too, just slightly behind on overall coverage.', 'Bu da uygun, sadece genel kapsamda biraz geride.')}</li>
                  )}
                </ul>
                <CompareButton agent={r.agent} compare={compare} onToggle={onToggleCompare} />
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

function ResultCard({ r, rank, compare, onToggleCompare, onOpen }: { r: Result; rank: number; compare: string[]; onToggleCompare: (id: string) => void; onOpen: (id: string) => void }) {
  const { t, l, lang } = useLang()
  const [open, setOpen] = useState(rank === 0)
  const a = r.agent
  const lead = rank === 0
  const good = r.reasons.filter((x) => x.tone === 'good')
  const bad = r.reasons.filter((x) => x.tone !== 'good')
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const id = `res-${a.id}`

  return (
    <li className={cx('plate relative overflow-hidden border bg-deck', lead ? 'border-shu/60' : 'border-rule')}>
      {lead && (
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-20 size-[340px] rounded-full bg-shu/90 [mask-image:radial-gradient(circle,black_58%,transparent_72%)]" />
      )}
      <div className="relative grid gap-5 p-6 sm:grid-cols-[1fr_auto] sm:p-8">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            {lead ? <Hanko char="将" size={38} className="-rotate-3" /> : <span className="kanji text-2xl text-faint">{KANJI_NUM[rank]}</span>}
            <span className="text-sm text-dim">{lead ? L('Best fit', 'En uygun seçim') : L(`Rank ${rank + 1}`, `${rank + 1}. sıra`)}</span>
          </div>
          <h2 className={cx('display mt-3', lead ? 'text-[clamp(2.2rem,4.6vw,3.6rem)]' : 'text-[clamp(1.7rem,3.2vw,2.4rem)]')}>{a.name}</h2>
          <p className="mt-2 max-w-[56ch] text-dim">{l(a.tagline)}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <MaintTag m={a.maintenance} />
            <Tag>{a.license}</Tag>
            <Tag>{L('Setup', 'Kurulum')}: {t(setupKey[a.setup])}</Tag>
          </div>
        </div>
        <div className={cx('relative self-start sm:w-[200px] sm:text-right')}>
          <div className={cx('display tabular leading-none', lead ? 'text-[5.5rem] text-paper' : 'text-6xl', !lead && (r.score < 40 ? 'text-shu' : 'text-kin'))}>
            {r.score}
            <span className="text-[0.4em]">%</span>
          </div>
          <div className={cx('mt-1 text-sm', lead ? 'text-paper/90' : 'text-dim')}>{t('match')}</div>
          {!lead && <div className="mt-3"><Meter value={r.score} size="md" /></div>}
        </div>
      </div>

      {r.capped && (
        <p className="relative mx-6 mb-4 border-l-2 border-shu bg-shu/[0.08] px-4 py-2.5 text-[15px] text-shu sm:mx-8">
          {t('cappedBecause')} {r.capped[lang]}.
        </p>
      )}

      <div className="relative grid gap-6 border-t border-rule px-6 py-6 sm:grid-cols-2 sm:px-8">
        <ReasonList title={t('whyMatch')} items={good.map((x) => ({ tone: x.tone, text: x.text[lang] }))} empty={L('Nothing specific matched yet. Answer more questions.', 'Henüz belirgin bir eşleşme yok. Daha fazla soru cevapla.')} />
        <ReasonList title={t('watchOut')} items={bad.map((x) => ({ tone: x.tone, text: x.text[lang] }))} empty={L('No conflicts with your answers.', 'Cevaplarınla çelişen bir şey yok.')} />
      </div>

      <div className="relative border-t border-rule px-6 sm:px-8">
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between py-4 text-left text-dim hover:text-fg">
          <span>{open ? L('Hide details', 'Ayrıntıları gizle') : L('Strengths, costs and requirements', 'Güçlü yanlar, maliyet ve gereksinimler')}</span>
          <span aria-hidden className={cx('size-2.5 border-r-2 border-b-2 border-current transition-transform', open ? '-rotate-[135deg]' : 'rotate-45')} />
        </button>
        {open && (
          <div id={id} className="grid gap-x-10 gap-y-6 pb-7 md:grid-cols-2">
            <Block title={t('strengths')}><ul className="grid gap-1.5">{a.strengths.map((s, i) => <li key={i} className="flex gap-2.5"><ToneDot tone="good" />{l(s)}</li>)}</ul></Block>
            <Block title={t('weaknesses')}><ul className="grid gap-1.5">{a.limitations.map((s, i) => <li key={i} className="flex gap-2.5"><ToneDot tone="bad" />{l(s)}</li>)}</ul></Block>
            <Block title={t('different')}>{l(a.differentiator)}</Block>
            <Block title={t('infraNeeded')}>
              {[
                { required: L('Docker required', 'Docker gerekli'), optional: L('Docker optional', 'Docker opsiyonel'), none: L('No Docker', 'Docker yok') }[a.docker],
                a.resources?.ram && `RAM ${a.resources.ram}`,
                a.resources?.disk && `${L('Disk', 'Disk')} ${a.resources.disk}`,
              ].filter(Boolean).join('; ')}
              {!a.resources && <span className="text-faint"> {L('Hardware needs not published.', 'Donanım ihtiyacı yayımlanmamış.')}</span>}
            </Block>
            <Block title={t('llmCompat')}>
              {a.providers.map(providerLabel).join(', ')}
              {a.localLlm && <span className="text-matcha"> {L('Local models supported.', 'Yerel model destekli.')}</span>}
            </Block>
            <Block title={t('costs')}>{l(a.pricing)}</Block>
            <Block title={t('installDiff')}>{t(setupKey[a.setup])}. <span className="text-dim">{l(a.setupWhy)}</span></Block>
          </div>
        )}
      </div>

      <div className="relative flex flex-wrap gap-2 border-t border-rule px-6 py-4 sm:px-8">
        <Btn onClick={() => onOpen(a.id)} className="py-1.5 text-sm">{t('details')}</Btn>
        <CompareButton agent={a} compare={compare} onToggle={onToggleCompare} />
      </div>
    </li>
  )
}

function ReasonList({ title, items, empty }: { title: string; items: { tone: 'good' | 'warn' | 'bad'; text: string }[]; empty: string }) {
  return (
    <div>
      <h3 className="wide mb-2.5 text-[15px] text-kin">{title}</h3>
      {items.length ? (
        <ul className="grid gap-1.5 text-[15px]">
          {items.map((x, i) => <li key={i} className="flex gap-2.5"><ToneDot tone={x.tone} />{x.text}</li>)}
        </ul>
      ) : (
        <p className="text-[15px] text-faint">{empty}</p>
      )}
    </div>
  )
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="wide mb-1.5 text-[15px] text-kin">{title}</h3>
      <div className="max-w-[60ch] text-[15px]">{children}</div>
    </div>
  )
}
