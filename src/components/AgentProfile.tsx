import { useEffect, useRef, useState, type ReactNode } from 'react'
import { emblem } from '../data/emblems'
import type { Agent, Lang } from '../data/types'
import { useLang } from '../lib/i18n'
import { activeAlternative, daysSincePush, isSilent } from '../lib/insights'
import { providerLabel, type Result } from '../lib/score'
import { Hanko } from './art'
import { AccessBoxes, ago, Dots, Mark, META_PROVIDERS } from './marks'
import { autonomyKey, CompareButton, CopyCmd, cx, hostOf, MaintTag, Meter, Pct, ReasonTags, ToneDot } from './ui'

const PLATFORM: Record<string, string> = { linux: 'Linux', macos: 'macOS', windows: 'Windows', wsl2: 'Windows (WSL2)', kali: 'Kali', docker: 'Docker' }
export const TARGET_LABEL: Record<string, { en: string; tr: string }> = {
  web: { en: 'Web apps', tr: 'Web uygulamaları' },
  api: { en: 'APIs', tr: 'API’ler' },
  source: { en: 'Source code', tr: 'Kaynak kod' },
  network: { en: 'Network', tr: 'Ağ' },
  cloud: { en: 'Cloud', tr: 'Bulut' },
  ctf: { en: 'CTF', tr: 'CTF' },
  llm: { en: 'LLM apps', tr: 'LLM uygulamaları' },
  mobile: { en: 'Mobile', tr: 'Mobil' },
  ad: { en: 'Active Directory', tr: 'Active Directory' },
}

type Tab = 'summary' | 'abilities' | 'install' | 'sources'

export function AgentProfile({ agent: a, fit, onClose, onSwitch, compare, onToggleCompare }: { agent: Agent; fit: Result | null; onClose: () => void; onSwitch: (id: string) => void; compare: string[]; onToggleCompare: (id: string) => void }) {
  const { t, l, lang } = useLang()
  const ref = useRef<HTMLDivElement>(null)
  const [tab, setTab] = useState<Tab>('summary')
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus()
    }
  }, [onClose])

  const TABS: { k: Tab; l: string }[] = [
    { k: 'summary', l: L('Summary', 'Özet') },
    { k: 'abilities', l: L('Abilities', 'Yetenekler') },
    { k: 'install', l: L('Setup', 'Kurulum') },
    { k: 'sources', l: L('Sources', 'Kaynaklar') },
  ]

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="profile-title">
      <button type="button" aria-label={t('close')} onClick={onClose} className="absolute inset-0 bg-fg/35 backdrop-blur-[2px]" />
      <div ref={ref} tabIndex={-1} className="drawer-in relative flex h-full w-full max-w-[680px] flex-col overflow-y-auto bg-ink shadow-[-24px_0_60px_-30px_rgba(26,23,22,.45)] outline-none">
        {/* Header: who it is, in one glance */}
        <header className="relative shrink-0 overflow-hidden bg-fg px-7 pt-7 pb-0 text-paper sm:px-9">
          <span aria-hidden className="kanji pointer-events-none absolute -top-6 right-16 text-[150px] leading-none text-transparent [-webkit-text-stroke:1px_rgba(252,251,248,.16)] select-none">{emblem(a.id)}</span>
          <div className="relative flex items-start justify-between gap-4">
            <Hanko char={emblem(a.id)} size={40} className="-rotate-3" />
            <button type="button" onClick={onClose} className="text-sm text-paper/60 hover:text-paper">
              {t('close')} <kbd className="ml-1 border border-paper/25 px-1 text-[12.5px]">Esc</kbd>
            </button>
          </div>
          <h2 id="profile-title" className="display relative mt-5 text-[clamp(2.1rem,4vw,2.9rem)] leading-none">{a.name}</h2>
          <p className="relative mt-3 max-w-[48ch] text-[16px] text-paper/70">{l(a.tagline)}</p>
          <p className="relative mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-paper/60">
            <span className={a.maintenance === 'active' ? 'text-[#a9bfe3]' : a.maintenance === 'archived' ? 'text-[#ff8fa0]' : ''}>{{ active: L('Active', 'Aktif'), slowing: L('Slowing', 'Yavaşladı'), archived: L('Archived', 'Arşivlendi') }[a.maintenance]}</span>
            <span className="tabular">★ {a.stars.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')}</span>
            <span>{L('updated', 'güncelleme')} {ago(a.lastPush, lang)}</span>
            <span>{a.license ?? L('No licence', 'Lisans yok')}</span>
          </p>
          <div className="relative mt-5 flex flex-wrap gap-2">
            <InstallButton cmd={a.install} onSteps={() => setTab('install')} />
            <a href={a.repo} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center bg-paper px-4 text-sm font-bold text-fg hover:bg-shu hover:text-onshu">GitHub</a>
            {a.website && <a href={a.website} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center border border-paper/30 px-4 text-sm hover:border-paper">{hostOf(a.website)}</a>}
            <span className="[&_button]:border-paper/30 [&_button]:bg-transparent [&_button]:text-paper">
              <CompareButton agent={a} compare={compare} onToggle={onToggleCompare} />
            </span>
          </div>
          <div role="tablist" aria-label={a.name} className="relative mt-7 flex gap-6 overflow-x-auto">
            {TABS.map((x) => (
              <button
                key={x.k}
                role="tab"
                type="button"
                id={`tab-${x.k}`}
                aria-selected={tab === x.k}
                aria-controls={`panel-${x.k}`}
                onClick={() => setTab(x.k)}
                className={cx('border-b-[3px] pb-3 text-[16px] whitespace-nowrap transition-colors', tab === x.k ? 'border-shu text-paper' : 'border-transparent text-paper/55 hover:text-paper')}
              >
                {x.l}
              </button>
            ))}
          </div>
        </header>

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} key={tab} className="ink-in px-7 pt-8 pb-14 sm:px-9">
          {tab === 'summary' && <Summary a={a} fit={fit} lang={lang} onSwitch={onSwitch} />}
          {tab === 'abilities' && <Abilities a={a} lang={lang} />}
          {tab === 'install' && <Install a={a} lang={lang} />}
          {tab === 'sources' && <Sources a={a} lang={lang} />}
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10 first:mt-0">
      <h3 className="mb-3 text-[14px] font-bold text-faint">{title}</h3>
      {children}
    </section>
  )
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-4 py-2">
      <dt className="text-sm text-dim">{k}</dt>
      <dd className="text-[16px]">{children}</dd>
    </div>
  )
}

function Summary({ a, fit, lang, onSwitch }: { a: Agent; fit: Result | null; lang: Lang; onSwitch: (id: string) => void }) {
  const { t } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const l = (v: { en: string; tr: string }) => v[lang]
  const alt = activeAlternative(a)
  const months = Math.floor(daysSincePush(a) / 30)
  return (
    <>
      {(isSilent(a) || alt) && (
        <div className="mb-8 border-l-2 border-shu bg-shu/[0.06] px-4 py-3">
          <p className="text-[16px] font-bold text-shu">
            {a.maintenance === 'archived'
              ? L('This project is archived: no more fixes.', 'Bu proje arşivlendi: artık düzeltme gelmiyor.')
              : L(`No commits for ${months} months.`, `${months} aydır hiç commit almadı.`)}
          </p>
          {alt && (
            <p className="mt-1 text-[16px]">
              {L('Closest actively maintained alternative: ', 'En yakın aktif alternatif: ')}
              <button type="button" onClick={() => onSwitch(alt.id)} className="font-bold underline decoration-shu underline-offset-4 hover:text-shu">{alt.name}</button>
            </p>
          )}
        </div>
      )}
      {fit && (
        <div className="mb-9 flex items-center gap-5">
          <Pct v={fit.score} className={cx('text-[52px]', fit.score < 40 ? 'text-shu' : 'text-fg')} />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] text-faint">{L('Fit with your answers', 'Cevaplarına göre uyum')}</p>
            <div className="mt-1.5"><Meter value={fit.score} size="sm" /></div>
            {fit.capped && <p className="mt-2 flex gap-2 text-[15px] text-shu"><ToneDot tone="bad" />{fit.capped[lang]}</p>}
            <div className="mt-2.5"><ReasonTags items={fit.reasons} lang={lang} /></div>
          </div>
        </div>
      )}

      <p className="display text-[22px] leading-snug">{l(a.differentiator)}</p>

      <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
        {[
          { k: L('Autonomy', 'Otonomi'), v: t(autonomyKey[a.autonomy]) },
          { k: L('Access', 'Erişim'), v: <AccessBoxes access={a.access} size={20} /> },
          { k: L('Setup', 'Kurulum'), v: <Dots level={a.setup} lang={lang} /> },
          { k: L('Local LLM', 'Yerel LLM'), v: <Mark v={a.localLlm} lang={lang} /> },
        ].map((x) => (
          <div key={x.k}>
            <dt className="text-[13.5px] text-faint">{x.k}</dt>
            <dd className="mt-1.5 text-[16px] font-medium">{x.v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        <div>
          <h3 className="mb-3 text-[14px] font-bold text-matcha">{L('Strengths', 'Güçlü yanlar')}</h3>
          <ul className="grid gap-2.5 text-[16px]">{a.strengths.map((s, i) => <li key={i} className="flex gap-2.5"><ToneDot tone="good" />{l(s)}</li>)}</ul>
        </div>
        <div>
          <h3 className="mb-3 text-[14px] font-bold text-shu">{L('Limitations', 'Sınırlamalar')}</h3>
          <ul className="grid gap-2.5 text-[16px]">{a.limitations.map((s, i) => <li key={i} className="flex gap-2.5"><ToneDot tone="bad" />{l(s)}</li>)}</ul>
        </div>
      </div>

      <Section title={L('Cost', 'Maliyet')}>
        <div className="mb-3 flex flex-wrap gap-1.5">
          <span className={cx('px-2.5 py-1 text-[14px]', a.openSource ? 'bg-fg text-paper' : 'bg-deck-2')}>{a.openSource ? L('Open source', 'Açık kaynak') : L('Commercial', 'Ticari')}</span>
          <span className="bg-deck-2 px-2.5 py-1 text-[14px]">{a.hasCommercialTier ? L('Paid tier available', 'Ücretli katman var') : L('No paid tier', 'Ücretli katman yok')}</span>
          <span className="bg-deck-2 px-2.5 py-1 text-[14px]">{a.license ?? L('No licence file', 'Lisans dosyası yok')}</span>
        </div>
        <p className="max-w-[60ch] text-[16px]">{l(a.pricing)}</p>
      </Section>
    </>
  )
}

function Abilities({ a, lang }: { a: Agent; lang: Lang }) {
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const l = (v: { en: string; tr: string }) => v[lang]
  const steps = [
    { k: L('Exploits', 'İstismar'), v: a.exploitation },
    { k: L('Validates', 'Doğrular'), v: a.validation ? true : null },
    { k: L('Writes a PoC', 'PoC yazar'), v: a.poc },
    { k: L('Reports', 'Rapor'), v: a.reporting ? true : null },
    { k: L('Multi-agent', 'Çok ajanlı'), v: a.multiAgent },
  ]
  return (
    <>
      <Section title={L('What it tests', 'Neyi test eder')}>
        <ul className="flex flex-wrap gap-1.5">
          {a.targets.map((x) => <li key={x} className="bg-fg px-2.5 py-1.5 text-[14px] text-paper">{TARGET_LABEL[x][lang]}</li>)}
        </ul>
      </Section>

      <Section title={L('What it does', 'Ne yapar')}>
        <ul className="flex flex-wrap gap-1.5">
          {steps.map((s) => (
            <li key={s.k} className={cx('inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[14px]', s.v === true ? 'bg-matcha/[0.09]' : 'bg-deck-2 text-dim')}>
              <span aria-hidden className={cx('font-bold', s.v === true ? 'text-matcha' : 'text-faint')}>{s.v === true ? '✓' : s.v === false ? '✕' : '?'}</span>
              {s.k}
              <span className="sr-only">: {s.v === true ? L('yes', 'var') : s.v === false ? L('no', 'yok') : L('unknown', 'bilinmiyor')}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-5">
          <Row k={L('Your role', 'Senin rolün')}>{l(a.human)}</Row>
          {a.validation && <Row k={L('How it validates', 'Nasıl doğrular')}>{l(a.validation)}</Row>}
          {a.reporting && <Row k={L('Report formats', 'Rapor biçimi')}>{a.reporting.join(', ')}</Row>}
        </dl>
      </Section>

      {a.vulnClasses && (
        <Section title={L('Vulnerability classes', 'Zafiyet sınıfları')}>
          <div className="flex flex-wrap gap-1.5">{a.vulnClasses.map((v) => <span key={v} className="bg-deck-2 px-2.5 py-1 text-[14px]">{v}</span>)}</div>
        </Section>
      )}

      <Section title={L('How it works', 'Nasıl çalışır')}>
        <p className="max-w-[62ch] text-[16px] leading-relaxed">{l(a.architecture)}</p>
        {a.language && <p className="mt-2 text-[14px] text-dim">{L('Written in', 'Yazıldığı dil')}: {a.language}</p>}
      </Section>
    </>
  )
}

function Install({ a, lang }: { a: Agent; lang: Lang }) {
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const l = (v: { en: string; tr: string }) => v[lang]
  const direct = a.providers.filter((p) => !(META_PROVIDERS as readonly string[]).includes(p))
  const meta = a.providers.filter((p) => (META_PROVIDERS as readonly string[]).includes(p))
  const metaText: Record<string, string> = {
    'openai-compatible': L('+ any OpenAI-compatible endpoint', '+ OpenAI uyumlu her uç nokta'),
    litellm: L('+ LiteLLM routing (100+ providers)', '+ LiteLLM yönlendirmesi (100+ sağlayıcı)'),
    'mcp-client': L('Your MCP client’s model', 'MCP istemcinin modeli'),
  }
  // Only what is known; unknown requirements are simply left out here.
  const needs = [
    { k: 'Docker', v: { required: L('Required', 'Gerekli'), optional: L('Optional', 'Opsiyonel'), none: L('Not used', 'Kullanılmıyor') }[a.docker] },
    { k: L('API key', 'API anahtarı'), v: a.apiKeyRequired ? L('Required', 'Gerekli') : L('Not needed with a local model', 'Yerel modelle gerekmez') },
    { k: 'RAM', v: a.resources?.ram ?? null },
    { k: 'Disk', v: a.resources?.disk ?? null },
    { k: L('Runs on', 'Çalıştığı yer'), v: a.platforms.length ? a.platforms.map((p) => PLATFORM[p]).join(', ') : null },
  ].filter((x) => x.v)
  return (
    <>
      <Section title={L('Install', 'Kurulum')}>
        <ol className="grid gap-3">
          <li className="grid grid-cols-[28px_1fr] items-start gap-3">
            <span className="display grid size-7 place-items-center bg-fg text-[14px] text-paper">1</span>
            <div className="min-w-0">
              {a.install ? <CopyCmd cmd={a.install} /> : <p className="pt-0.5 text-[16px]">{a.installNote ? l(a.installNote) : L('Follow the setup in the README.', 'README’deki kurulumu izle.')}</p>}
            </div>
          </li>
          {a.install && a.installNote && (
            <li className="grid grid-cols-[28px_1fr] items-start gap-3">
              <span className="display grid size-7 place-items-center bg-fg text-[14px] text-paper">2</span>
              <p className="pt-0.5 text-[16px]">{l(a.installNote)}</p>
            </li>
          )}
        </ol>
        <p className="mt-3 text-[14px] text-dim">
          {l(a.setupWhy)}{' '}
          <a href={a.repo} target="_blank" rel="noreferrer" className="underline decoration-shu underline-offset-4 hover:text-shu">{L('Full steps in the README', 'Tüm adımlar README’de')}</a>
        </p>
      </Section>

      {needs.length > 0 && (
        <Section title={L('Needs', 'Gereksinimler')}>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
            {needs.map((x) => (
              <div key={x.k}>
                <dt className="text-[14px] text-faint">{x.k}</dt>
                <dd className="mt-1 text-[16px]">{x.v}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      <Section title={L('Models', 'Modeller')}>
        <div className="flex flex-wrap gap-1.5">
          {direct.map((p) => <span key={p} className="bg-fg px-2.5 py-1 text-[14px] text-paper">{providerLabel(p)}</span>)}
          {meta.map((p) => <span key={p} className="border border-dashed border-rule-2 px-2.5 py-1 text-[14px]">{metaText[p]}</span>)}
        </div>
        {a.providerNote && <p className="mt-3 max-w-[60ch] text-[14px] text-dim">{l(a.providerNote)}</p>}
      </Section>

      <p className="mt-2 border-l-2 border-shu pl-3 text-[14px] text-dim">
        {a.install?.includes('| bash') && <>{L('Read any script before piping it into a shell. ', 'Bir script’i shell’e aktarmadan önce oku. ')}</>}
        {L('Run it only against systems you own or have written permission to test.', 'Yalnızca sahibi olduğun veya yazılı test izni aldığın sistemlerde çalıştır.')}
      </p>
    </>
  )
}

function Sources({ a, lang }: { a: Agent; lang: Lang }) {
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  return (
    <>
      <dl>
        <Row k={L('Latest release', 'Son sürüm')}>{a.latestRelease ? `${a.latestRelease.tag} (${a.latestRelease.date})` : L('No tagged release', 'Etiketli sürüm yok')}</Row>
        <Row k={L('Last code push', 'Son kod push’u')}>{a.lastPush} <span className="text-faint">({ago(a.lastPush, lang)})</span></Row>
        <Row k={L('Status', 'Durum')}><MaintTag m={a.maintenance} /></Row>
        <Row k={L('Last verified', 'Son doğrulama')}>{a.lastVerified}</Row>
      </dl>
      <Section title={L('Where this comes from', 'Bilgiler nereden geliyor')}>
        <ul className="grid gap-1">
          {a.sources.map((s) => (
            <li key={s}>
              <a href={s} target="_blank" rel="noreferrer" className="group flex items-center justify-between gap-3 py-2 text-[16px] hover:text-shu">
                {hostOf(s)}
                <span aria-hidden className="h-px w-6 bg-rule-2 transition-all group-hover:w-10 group-hover:bg-shu" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-faint">{L('Fields the project does not document are shown as unknown, never guessed.', 'Projenin dokümante etmediği alanlar tahmin edilmez, bilinmiyor olarak gösterilir.')}</p>
      </Section>
    </>
  )
}

/** The one thing most visitors came for: the install command, one click away. */
function InstallButton({ cmd, onSteps }: { cmd: string | null; onSteps: () => void }) {
  const { lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const [done, setDone] = useState(false)
  const cls = 'inline-flex h-9 items-center gap-2 bg-shu px-4 text-sm font-bold text-onshu transition-colors hover:bg-shu-deep'
  if (!cmd) return <button type="button" onClick={onSteps} className={cls}>{L('Setup steps', 'Kurulum adımları')}</button>
  return (
    <button
      type="button"
      title={cmd}
      onClick={() => {
        navigator.clipboard?.writeText(cmd)
        setDone(true)
        setTimeout(() => setDone(false), 1600)
      }}
      className={cls}
    >
      {done ? L('Copied to clipboard', 'Panoya kopyalandı') : L('Copy install command', 'Kurulum komutunu kopyala')}
    </button>
  )
}
