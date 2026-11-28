import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Agent, Lang, Target } from '../data/types'
import { useLang } from '../lib/i18n'
import { providerLabel, type Result } from '../lib/score'
import { Hanko } from './art'
import { AccessBoxes, ago, Dots, Mark, META_PROVIDERS } from './marks'
import { autonomyKey, CompareButton, CopyCmd, cx, hostOf, MaintTag, Meter, ToneDot, Unknown } from './ui'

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
const ALL_TARGETS: Target[] = ['web', 'api', 'source', 'network', 'cloud', 'ad', 'mobile', 'llm', 'ctf']

type Tab = 'overview' | 'tech' | 'install' | 'sources'

export function AgentProfile({ agent: a, fit, onClose, compare, onToggleCompare }: { agent: Agent; fit: Result | null; onClose: () => void; compare: string[]; onToggleCompare: (id: string) => void }) {
  const { t, l, lang } = useLang()
  const ref = useRef<HTMLDivElement>(null)
  const [tab, setTab] = useState<Tab>('overview')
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
    { k: 'overview', l: L('Overview', 'Genel bakış') },
    { k: 'tech', l: L('Technical', 'Teknik') },
    { k: 'install', l: L('Install', 'Kurulum') },
    { k: 'sources', l: L('Sources', 'Kaynaklar') },
  ]

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="profile-title">
      <button type="button" aria-label={t('close')} onClick={onClose} className="absolute inset-0 bg-fg/40 backdrop-blur-[2px]" />
      <div ref={ref} tabIndex={-1} className="drawer-in relative flex h-full w-full max-w-[760px] flex-col overflow-y-auto border-l border-fg bg-ink outline-none">
        {/* Header */}
        <header className="relative border-b border-rule bg-deck px-6 pt-6 pb-0 sm:px-8">
          <span aria-hidden className="kanji pointer-events-none absolute top-3 right-24 text-[110px] leading-none text-transparent [-webkit-text-stroke:1px_rgba(181,34,58,.18)] select-none">{a.name[0]}</span>
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <MaintTag m={a.maintenance} />
                <span className="text-sm text-dim tabular">★ {a.stars.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')}</span>
                <span className="text-sm text-faint">· {L('updated', 'güncelleme')} {ago(a.lastPush, lang)}</span>
              </div>
              <h2 id="profile-title" className="display mt-2 text-[clamp(2rem,4vw,2.8rem)] leading-none">{a.name}</h2>
              <p className="mt-2 max-w-[56ch] text-dim">{l(a.tagline)}</p>
            </div>
            <button type="button" onClick={onClose} className="shrink-0 border border-rule-2 px-3 py-1.5 text-sm text-dim hover:border-fg hover:text-fg">
              {t('close')} <span aria-hidden className="ml-1 text-faint">Esc</span>
            </button>
          </div>
          <div className="relative mt-4 flex flex-wrap items-center gap-2">
            <a href={a.repo} target="_blank" rel="noreferrer" className="border border-fg bg-fg px-3 py-1.5 text-sm text-paper hover:bg-shu hover:border-shu">GitHub</a>
            {a.website && <a href={a.website} target="_blank" rel="noreferrer" className="border border-rule-2 px-3 py-1.5 text-sm hover:border-fg">{hostOf(a.website)}</a>}
            <CompareButton agent={a} compare={compare} onToggle={onToggleCompare} />
          </div>
          <div role="tablist" aria-label={a.name} className="relative mt-5 -mb-px flex gap-1 overflow-x-auto">
            {TABS.map((x) => (
              <button
                key={x.k}
                role="tab"
                type="button"
                id={`tab-${x.k}`}
                aria-selected={tab === x.k}
                aria-controls={`panel-${x.k}`}
                onClick={() => setTab(x.k)}
                className={cx('border-b-2 px-3 pb-3 text-[15px] whitespace-nowrap transition-colors', tab === x.k ? 'border-shu font-bold text-fg' : 'border-transparent text-dim hover:text-fg')}
              >
                {x.l}
              </button>
            ))}
          </div>
        </header>

        <div className="px-6 pt-6 pb-12 sm:px-8">
          {fit && <FitCard fit={fit} lang={lang} />}

          {/* At a glance: always visible, whatever the tab */}
          <section aria-label={L('At a glance', 'Tek bakışta')} className="grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-3">
            <Glance k={L('Autonomy', 'Otonomi')}>{t(autonomyKey[a.autonomy])}</Glance>
            <Glance k={L('Access', 'Erişim')}><AccessBoxes access={a.access} /></Glance>
            <Glance k={L('Setup', 'Kurulum')}><Dots level={a.setup} lang={lang} /></Glance>
            <Glance k={L('Local LLM', 'Yerel LLM')}><Mark v={a.localLlm} lang={lang} /></Glance>
            <Glance k="Docker">{{ required: L('Required', 'Gerekli'), optional: L('Optional', 'Opsiyonel'), none: L('Not used', 'Kullanılmıyor') }[a.docker]}</Glance>
            <Glance k={L('Multi-agent', 'Çok ajanlı')}><Mark v={a.multiAgent} lang={lang} /></Glance>
          </section>

          {/* Coverage matrix */}
          <section aria-label={L('What it tests', 'Neyi test eder')} className="mt-5">
            <h3 className="mb-2 text-sm font-bold text-dim">{L('What it tests', 'Neyi test eder')}</h3>
            <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {ALL_TARGETS.map((x) => {
                const on = a.targets.includes(x)
                return (
                  <li key={x} className={cx('flex items-center gap-2 px-2.5 py-2 text-[13px]', on ? 'bg-fg text-paper' : 'border border-dashed border-rule-2 text-faint')}>
                    <span aria-hidden className="text-[11px]">{on ? '■' : '□'}</span>
                    {TARGET_LABEL[x][lang]}
                    <span className="sr-only">{on ? L('supported', 'destekleniyor') : L('not supported', 'desteklenmiyor')}</span>
                  </li>
                )
              })}
            </ul>
          </section>

          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} key={tab} className="ink-in mt-8">
            {tab === 'overview' && <Overview a={a} lang={lang} />}
            {tab === 'tech' && <Technical a={a} lang={lang} />}
            {tab === 'install' && <Install a={a} lang={lang} />}
            {tab === 'sources' && <Sources a={a} lang={lang} />}
          </div>
        </div>
      </div>
    </div>
  )
}

function FitCard({ fit, lang }: { fit: Result; lang: Lang }) {
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const good = fit.reasons.filter((r) => r.tone === 'good').slice(0, 2)
  const bad = fit.reasons.filter((r) => r.tone !== 'good').slice(0, 2)
  return (
    <section aria-label={L('Fit with your answers', 'Cevaplarına göre uyum')} className="plate mb-5 grid gap-4 border border-fg bg-deck p-4 sm:grid-cols-[auto_1fr] sm:items-center">
      <div className="flex items-center gap-3">
        <Hanko char="合" size={34} className="-rotate-3" />
        <div>
          <div className={cx('display tabular text-4xl leading-none', fit.score < 40 ? 'text-shu' : 'text-fg')}>{fit.score}%</div>
          <div className="text-[12px] text-dim">{L('fit with your answers', 'cevaplarına göre uyum')}</div>
        </div>
      </div>
      <div className="min-w-0">
        <Meter value={fit.score} size="sm" />
        <ul className="mt-2.5 grid gap-1 text-[14px]">
          {fit.capped && <li className="flex gap-2 text-shu"><ToneDot tone="bad" />{fit.capped[lang]}</li>}
          {[...good, ...bad].map((r, i) => <li key={i} className="flex gap-2"><ToneDot tone={r.tone} />{r.text[lang]}</li>)}
        </ul>
      </div>
    </section>
  )
}

function Glance({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="bg-deck px-4 py-3">
      <div className="text-[12px] text-faint">{k}</div>
      <div className="mt-1 text-[15px] font-medium">{children}</div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7 first:mt-0">
      <h3 className="wide mb-3 flex items-center gap-3 text-[17px]">
        {title}
        <span aria-hidden className="h-px flex-1 bg-rule" />
      </h3>
      {children}
    </section>
  )
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[150px_1fr] gap-4 border-t border-rule py-2.5 first:border-t-0">
      <dt className="text-sm text-dim">{k}</dt>
      <dd className="text-[15px]">{children}</dd>
    </div>
  )
}

function Overview({ a, lang }: { a: Agent; lang: Lang }) {
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const l = (v: { en: string; tr: string }) => v[lang]
  return (
    <>
      <p className="display border-l-[3px] border-shu pl-4 text-[20px] leading-snug">{l(a.differentiator)}</p>

      <div className="mt-7 grid gap-4 sm:grid-cols-2">
        <div className="border-t-[3px] border-matcha bg-deck p-4">
          <h3 className="mb-2 text-sm font-bold text-matcha">{L('Strengths', 'Güçlü yanlar')}</h3>
          <ul className="grid gap-2 text-[14.5px]">{a.strengths.map((s, i) => <li key={i} className="flex gap-2.5"><ToneDot tone="good" />{l(s)}</li>)}</ul>
        </div>
        <div className="border-t-[3px] border-shu bg-deck p-4">
          <h3 className="mb-2 text-sm font-bold text-shu">{L('Limitations', 'Sınırlamalar')}</h3>
          <ul className="grid gap-2 text-[14.5px]">{a.limitations.map((s, i) => <li key={i} className="flex gap-2.5"><ToneDot tone="bad" />{l(s)}</li>)}</ul>
        </div>
      </div>

      <Section title={L('What it does with a finding', 'Bir bulguyla ne yapıyor')}>
        <ol className="grid gap-px border border-rule bg-rule sm:grid-cols-4">
          {[
            { k: L('Exploits', 'İstismar eder'), v: a.exploitation },
            { k: L('Validates', 'Doğrular'), v: a.validation ? true : null },
            { k: L('Writes a PoC', 'PoC yazar'), v: a.poc },
            { k: L('Reports', 'Raporlar'), v: a.reporting ? true : null },
          ].map((s, i) => (
            <li key={s.k} className="bg-deck px-3 py-3">
              <div className="flex items-center gap-2 text-[12px] text-faint"><span className="kanji text-[14px] text-shu">{['一', '二', '三', '四'][i]}</span>{s.k}</div>
              <div className="mt-1.5"><Mark v={s.v} lang={lang} /></div>
            </li>
          ))}
        </ol>
        <dl className="mt-3">
          <Row k={L('Validation', 'Doğrulama')}>{a.validation ? l(a.validation) : <Unknown />}</Row>
          <Row k={L('Reports', 'Rapor')}>{a.reporting ? a.reporting.join(', ') : <Unknown />}</Row>
          <Row k={L('Your role', 'Senin rolün')}>{l(a.human)}</Row>
        </dl>
      </Section>

      <Section title={L('Cost', 'Maliyet')}>
        <div className="flex flex-wrap gap-2">
          <span className={cx('px-2.5 py-1 text-sm', a.openSource ? 'bg-fg text-paper' : 'border border-rule-2')}>{a.openSource ? L('Open source', 'Açık kaynak') : L('Commercial', 'Ticari')}</span>
          {a.hasCommercialTier && <span className="border border-rule-2 px-2.5 py-1 text-sm">{L('Paid tier available', 'Ücretli katman var')}</span>}
          <span className="border border-rule-2 px-2.5 py-1 text-sm">{a.license ?? L('License unknown', 'Lisans bilinmiyor')}</span>
        </div>
        <p className="mt-3 max-w-[64ch] text-[15px]">{l(a.pricing)}</p>
      </Section>
    </>
  )
}

function Technical({ a, lang }: { a: Agent; lang: Lang }) {
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const l = (v: { en: string; tr: string }) => v[lang]
  const direct = a.providers.filter((p) => !(META_PROVIDERS as readonly string[]).includes(p))
  const meta = a.providers.filter((p) => (META_PROVIDERS as readonly string[]).includes(p))
  const metaText: Record<string, string> = {
    'openai-compatible': L('Any OpenAI-compatible endpoint (custom base URL)', 'OpenAI uyumlu her uç nokta (özel base URL)'),
    litellm: L('LiteLLM routing: 100+ providers', 'LiteLLM yönlendirmesi: 100’den fazla sağlayıcı'),
    'mcp-client': L('Whatever model your MCP client uses', 'MCP istemcinin kullandığı model'),
  }
  return (
    <>
      <Section title={L('Architecture', 'Mimari')}>
        <p className="max-w-[66ch] text-[15px] leading-relaxed">{l(a.architecture)}</p>
        {a.language && <p className="mt-2 text-sm text-dim">{L('Written in', 'Yazıldığı dil')}: {a.language}</p>}
      </Section>

      <Section title={L('LLM providers', 'LLM sağlayıcıları')}>
        {direct.length > 0 && (
          <>
            <p className="mb-2 text-[13px] text-faint">{L('Supported directly', 'Doğrudan destekleniyor')}</p>
            <div className="flex flex-wrap gap-1.5">{direct.map((p) => <span key={p} className="bg-fg px-2.5 py-1 text-[13px] text-paper">{providerLabel(p)}</span>)}</div>
          </>
        )}
        {meta.length > 0 && (
          <>
            <p className="mt-4 mb-2 text-[13px] text-faint">{L('Also reachable through', 'Ayrıca şu yolla')}</p>
            <ul className="grid gap-1.5">{meta.map((p) => <li key={p} className="border border-dashed border-rule-2 px-3 py-2 text-[14px]">{metaText[p]}</li>)}</ul>
          </>
        )}
        {a.providerNote && <p className="mt-3 max-w-[66ch] text-sm text-dim">{l(a.providerNote)}</p>}
        <dl className="mt-3">
          <Row k={L('API key', 'API anahtarı')}>{a.apiKeyRequired ? L('Required', 'Gerekli') : L('Not required: a local-model path is documented', 'Gerekmez: yerel model yolu dokümante')}</Row>
        </dl>
      </Section>

      <Section title={L('Runs on', 'Çalıştığı yer')}>
        <div className="flex flex-wrap gap-1.5">
          {a.platforms.length ? a.platforms.map((p) => <span key={p} className="border border-fg px-2.5 py-1 text-[13px]">{PLATFORM[p]}</span>) : <Unknown />}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-px border border-rule bg-rule">
          {(['cpu', 'ram', 'disk'] as const).map((k) => (
            <div key={k} className="bg-deck px-3 py-2.5">
              <div className="text-[12px] text-faint">{{ cpu: 'CPU', ram: 'RAM', disk: 'Disk' }[k]}</div>
              <div className="mt-0.5 text-[14px]">{a.resources?.[k] ?? <Unknown />}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title={L('Vulnerability classes', 'Zafiyet sınıfları')}>
        {a.vulnClasses ? (
          <div className="flex flex-wrap gap-1.5">{a.vulnClasses.map((v) => <span key={v} className="border border-rule-2 bg-deck px-2.5 py-1 text-[13px]">{v}</span>)}</div>
        ) : (
          <p className="text-[15px] text-faint">{L('Not listed in the project’s own docs.', 'Projenin kendi dokümanında listelenmemiş.')}</p>
        )}
      </Section>
    </>
  )
}

function Install({ a, lang }: { a: Agent; lang: Lang }) {
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const l = (v: { en: string; tr: string }) => v[lang]
  const prereq: string[] = []
  if (a.docker === 'required') prereq.push(L('Docker running', 'Çalışan Docker'))
  if (a.resources?.ram) prereq.push(`RAM: ${a.resources.ram}`)
  if (a.resources?.disk) prereq.push(`${L('Disk', 'Disk')}: ${a.resources.disk}`)
  prereq.push(a.apiKeyRequired ? L('An LLM API key or subscription', 'Bir LLM API anahtarı veya aboneliği') : L('An LLM key, or a local model', 'Bir LLM anahtarı ya da yerel model'))
  const steps: { title: string; body: ReactNode }[] = [
    { title: L('Prepare', 'Hazırlık'), body: <ul className="grid gap-1">{prereq.map((p) => <li key={p} className="flex gap-2"><ToneDot tone="warn" />{p}</li>)}</ul> },
    {
      title: L('Install', 'Kur'),
      body: a.install ? <CopyCmd cmd={a.install} /> : <p className="text-[15px]">{L('The README walks through an interactive setup instead of one command.', 'README tek komut yerine etkileşimli bir kurulum anlatıyor.')}</p>,
    },
    {
      title: L('Configure and run', 'Ayarla ve çalıştır'),
      body: (
        <div className="grid gap-2 text-[15px]">
          {a.installNote && <p>{l(a.installNote)}</p>}
          <p className="text-dim">{l(a.setupWhy)}</p>
          <a href={a.repo} target="_blank" rel="noreferrer" className="w-fit underline decoration-shu decoration-2 underline-offset-4 hover:text-shu">{L('Full instructions in the README', 'Tüm adımlar README’de')}</a>
        </div>
      ),
    },
  ]
  return (
    <>
      <ol className="grid gap-0">
        {steps.map((s, i) => (
          <li key={s.title} className="grid grid-cols-[44px_1fr] gap-4 pb-6">
            <div className="flex flex-col items-center">
              <span className="kanji grid size-10 place-items-center bg-fg text-[18px] text-paper">{['一', '二', '三'][i]}</span>
              {i < steps.length - 1 && <span aria-hidden className="mt-1 w-px flex-1 bg-rule-2" />}
            </div>
            <div className="min-w-0 pt-1.5">
              <h3 className="wide mb-2 text-[17px]">{s.title}</h3>
              {s.body}
            </div>
          </li>
        ))}
      </ol>
      {a.install?.includes('| bash') && <p className="border-l-2 border-shu pl-3 text-sm text-dim">{L('Review any script before piping it into a shell.', 'Bir script’i shell’e aktarmadan önce incele.')}</p>}
      <p className="mt-4 border-l-2 border-shu pl-3 text-sm text-dim">{L('Run it only against systems you own or have written permission to test.', 'Yalnızca sahibi olduğun veya yazılı test izni aldığın sistemlerde çalıştır.')}</p>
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
        <Row k={L('Stars', 'Yıldız')}>{a.stars.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')}</Row>
        <Row k={L('License', 'Lisans')}>{a.license ?? <Unknown />}</Row>
        <Row k={L('Specs verified', 'Özellikler doğrulandı')}>{a.lastVerified}</Row>
      </dl>
      <Section title={L('Where this comes from', 'Bilgiler nereden geliyor')}>
        <ul className="grid gap-1.5">
          {a.sources.map((s) => (
            <li key={s}>
              <a href={s} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 border border-rule-2 bg-deck px-3 py-2.5 text-[14px] hover:border-fg">
                {hostOf(s)}
                <span aria-hidden className="text-faint">↗</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-faint">
          {L('Fields the project does not document are shown as unknown, never guessed.', 'Projenin dokümante etmediği alanlar tahmin edilmez, bilinmiyor olarak gösterilir.')}
        </p>
      </Section>
    </>
  )
}
