import { useEffect, useRef } from 'react'
import type { Agent } from '../data/types'
import { useLang } from '../lib/i18n'
import { providerLabel } from '../lib/score'
import { autonomyKey, CompareButton, CopyCmd, Field, hostOf, MaintTag, setupKey, Stars, Tag, Unknown } from './ui'

const ACCESS = { black: 'Black-box', white: 'White-box', grey: 'Grey-box' }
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

function YesNo({ v }: { v: boolean | null }) {
  const { t } = useLang()
  if (v === null) return <Unknown />
  return <span>{v ? t('yes') : t('no')}</span>
}

export function AgentProfile({ agent: a, onClose, compare, onToggleCompare }: { agent: Agent; onClose: () => void; compare: string[]; onToggleCompare: (id: string) => void }) {
  const { t, l, lang } = useLang()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus()
    }
  }, [onClose])

  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="profile-title">
      <button type="button" aria-label={t('close')} onClick={onClose} className="absolute inset-0 bg-ink/70 backdrop-blur-[2px]" />
      <div ref={ref} tabIndex={-1} className="relative flex h-full w-full max-w-[720px] flex-col overflow-y-auto border-l border-rule-2 bg-deck outline-none">
        <header className="sticky top-0 z-10 border-b border-rule bg-deck/95 px-6 pt-6 pb-5 backdrop-blur sm:px-8">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id="profile-title" className="display text-3xl">{a.name}</h2>
              <p className="mt-2 max-w-[60ch] text-dim">{l(a.tagline)}</p>
            </div>
            <button type="button" onClick={onClose} className=" border border-rule-2 px-3 py-1.5 text-sm text-dim hover:text-fg">
              {t('close')}
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <MaintTag m={a.maintenance} />
            <Tag>{t(autonomyKey[a.autonomy])}</Tag>
            <Tag>{a.license ?? t('unknown')}</Tag>
            <Stars n={a.stars} />
            <span className="ml-auto">
              <CompareButton agent={a} compare={compare} onToggle={onToggleCompare} />
            </span>
          </div>
        </header>

        <div className="px-6 pb-10 sm:px-8">
          <section className="py-5">
            <h3 className="wide mb-1 text-lg font-semibold">{t('different')}</h3>
            <p className="max-w-[68ch]">{l(a.differentiator)}</p>
          </section>

          <dl>
            <Field label={L('Official website', 'Resmi site')}>
              {a.website ? <a className="text-fg underline decoration-rule-2 underline-offset-4 hover:decoration-shu" href={a.website} target="_blank" rel="noreferrer">{hostOf(a.website)}</a> : <Unknown />}
            </Field>
            <Field label="GitHub">
              <a className="text-fg underline decoration-rule-2 underline-offset-4 hover:decoration-shu" href={a.repo} target="_blank" rel="noreferrer">{hostOf(a.repo)}</a>
            </Field>
            <Field label={L('Model', 'Model')}>{a.openSource ? L('Open source', 'Açık kaynak') : L('Commercial', 'Ticari')}{a.hasCommercialTier && L(', with a commercial tier', ', ticari katmanı da var')}</Field>
            <Field label={L('Pricing', 'Fiyat')}>{l(a.pricing)}</Field>
            <Field label={L('Architecture', 'Mimari')}>{l(a.architecture)}{a.language && <span className="text-dim"> {L('Written in', 'Dil:')} {a.language}.</span>}</Field>
            <Field label={L('Multi-agent', 'Çok ajanlı')}><YesNo v={a.multiAgent} /></Field>
            <Field label={L('Autonomy', 'Otonomi')}>{t(autonomyKey[a.autonomy])}</Field>
            <Field label={L('Human intervention', 'İnsan müdahalesi')}>{l(a.human)}</Field>
            <Field label={L('Testing access', 'Test erişimi')}>{a.access.map((x) => ACCESS[x]).join(', ')}</Field>
            <Field label={L('Targets', 'Hedefler')}>{a.targets.map((x) => TARGET_LABEL[x][lang]).join(', ')}</Field>
            <Field label={L('Source code support', 'Kaynak kod desteği')}><YesNo v={a.access.includes('white')} /></Field>
            <Field label={L('Vulnerability classes', 'Zafiyet sınıfları')}>
              {a.vulnClasses ? <ul className="grid gap-0.5">{a.vulnClasses.map((v) => <li key={v}>{v}</li>)}</ul> : <Unknown />}
            </Field>
            <Field label={L('Exploitation', 'İstismar')}><YesNo v={a.exploitation} /></Field>
            <Field label={L('Validation', 'Doğrulama')}>{a.validation ? l(a.validation) : <Unknown />}</Field>
            <Field label={L('PoC generation', 'PoC üretimi')}><YesNo v={a.poc} /></Field>
            <Field label={L('Reporting', 'Raporlama')}>{a.reporting ? a.reporting.join(', ') : <Unknown />}</Field>
            <Field label={t('llmCompat')}>
              <div className="flex flex-wrap gap-1.5">{a.providers.map((p) => <Tag key={p}>{providerLabel(p)}</Tag>)}</div>
              {a.providerNote && <p className="mt-2 text-sm text-dim">{l(a.providerNote)}</p>}
            </Field>
            <Field label={L('API key required', 'API anahtarı gerekli')}>{a.apiKeyRequired ? t('yes') : L('No, a local-model path is documented', 'Hayır, yerel model yolu dokümante')}</Field>
            <Field label={L('Local LLM', 'Yerel LLM')}><YesNo v={a.localLlm} /></Field>
            <Field label="Docker">{{ required: L('Required', 'Gerekli'), optional: L('Optional', 'Opsiyonel'), none: L('Not used', 'Kullanılmıyor') }[a.docker]}</Field>
            <Field label={L('Documented platforms', 'Dokümante platformlar')}>{a.platforms.length ? a.platforms.map((p) => PLATFORM[p]).join(', ') : <Unknown />}</Field>
            <Field label={L('Resources', 'Kaynak ihtiyacı')}>
              {a.resources ? (
                <span>
                  {[a.resources.cpu && `CPU ${a.resources.cpu}`, a.resources.ram && `RAM ${a.resources.ram}`, a.resources.disk && `${L('Disk', 'Disk')} ${a.resources.disk}`].filter(Boolean).join('; ')}
                </span>
              ) : (
                <Unknown />
              )}
            </Field>
            <Field label={t('installDiff')}>
              {t(setupKey[a.setup])}. <span className="text-dim">{l(a.setupWhy)}</span>
            </Field>
            <Field label={L('Maintenance', 'Bakım')}>
              <MaintTag m={a.maintenance} /> <span className="ml-2 text-dim">{L('Last push', 'Son push')} {a.lastPush}</span>
            </Field>
            <Field label={L('Latest release', 'Son sürüm')}>{a.latestRelease ? `${a.latestRelease.tag} (${a.latestRelease.date})` : L('No tagged release', 'Etiketli sürüm yok')}</Field>
            <Field label={t('strengths')}>
              <ul className="grid gap-1">{a.strengths.map((s, i) => <li key={i}>{l(s)}</li>)}</ul>
            </Field>
            <Field label={L('Known limitations', 'Bilinen sınırlamalar')}>
              <ul className="grid gap-1">{a.limitations.map((s, i) => <li key={i}>{l(s)}</li>)}</ul>
            </Field>
            <Field label={L('Install', 'Kurulum')}>
              {a.install ? <CopyCmd cmd={a.install} /> : null}
              {a.installNote && <p className="mt-2 text-sm text-dim">{l(a.installNote)}</p>}
            </Field>
            <Field label={t('sources')}>
              <ul className="grid gap-0.5">
                {a.sources.map((s) => (
                  <li key={s}><a className="text-dim underline decoration-rule-2 underline-offset-4 hover:text-fg" href={s} target="_blank" rel="noreferrer">{hostOf(s)}</a></li>
                ))}
              </ul>
            </Field>
            <Field label={t('lastVerified')}>{a.lastVerified}</Field>
          </dl>
        </div>
      </div>
    </div>
  )
}
