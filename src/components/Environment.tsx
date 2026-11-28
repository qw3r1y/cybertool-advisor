import { useMemo, useState } from 'react'
import { agents } from '../data/agents'
import type { Agent, L10n } from '../data/types'
import { useLang } from '../lib/i18n'
import { Brush } from './art'
import { rank, type Answers, type QBudget, type QInfra, type QProvider, type QTarget, type QAccess, type Tone } from '../lib/score'
import { CopyCmd, cx, Meter } from './ui'

type Os = 'linux' | 'kali' | 'windows' | 'macos' | 'vps'
interface Env {
  os: Os
  ram: number
  gpu: boolean
  docker: boolean
  keys: QProvider[]
  budget: QBudget
  targets: QTarget[]
}

const t2 = (en: string, tr: string): L10n => ({ en, tr })
type Check = { tone: Tone; text: L10n }

function checkOs(a: Agent, e: Env): Check {
  const p = a.platforms
  const os = e.os === 'vps' ? 'linux' : e.os
  if (p.includes(os as never) || (os === 'kali' && p.includes('linux')) || (os === 'linux' && p.includes('kali'))) return { tone: 'good', text: t2('Native', 'Yerel') }
  if (os === 'windows' && p.includes('wsl2')) return { tone: 'warn', text: t2('WSL2', 'WSL2') }
  if (p.includes('docker')) return e.docker ? { tone: 'warn', text: t2('Via Docker', 'Docker ile') } : { tone: 'bad', text: t2('Needs Docker', 'Docker şart') }
  if (!p.length) return { tone: 'warn', text: t2('Not documented', 'Dokümante değil') }
  return { tone: 'bad', text: t2('Not supported', 'Desteklenmiyor') }
}

function checkDocker(a: Agent, e: Env): Check {
  if (a.docker === 'required') return e.docker ? { tone: 'good', text: t2('Required, present', 'Gerekli, var') } : { tone: 'bad', text: t2('Required, missing', 'Gerekli, yok') }
  if (a.docker === 'optional') return { tone: 'good', text: t2('Optional', 'Opsiyonel') }
  return { tone: 'good', text: t2('Not needed', 'Gerekmez') }
}

function checkRam(a: Agent, e: Env): Check {
  const need = a.resources?.ramGb
  if (!need) return { tone: 'warn', text: t2('Not published', 'Yayımlanmamış') }
  return e.ram >= need ? { tone: 'good', text: t2(`${need} GB min, ok`, `en az ${need} GB, yeterli`) } : { tone: 'bad', text: t2(`Needs ${need} GB`, `${need} GB ister`) }
}

function checkLlm(a: Agent, e: Env): Check {
  const LOCAL = ['ollama', 'lmstudio', 'vllm', 'nokey']
  const local = e.keys.some((k) => LOCAL.includes(k))
  const cloud = e.keys.filter((k) => !LOCAL.includes(k))
  const cloudHit = cloud.some(
    (k) =>
      a.providers.includes(k as never) ||
      (k !== 'subscription' && a.providers.includes('litellm')) ||
      (k !== 'subscription' && k !== 'anthropic' && k !== 'openai' && k !== 'bedrock' && a.providers.includes('openai-compatible')),
  )
  if (cloudHit) return { tone: 'good', text: t2('Your key works', 'Anahtarın çalışır') }
  if (local && a.localLlm) return { tone: e.gpu ? 'good' : 'warn', text: e.gpu ? t2('Local model', 'Yerel model') : t2('Local, CPU is slow', 'Yerel, CPU yavaş') }
  if (a.providers.includes('mcp-client')) return { tone: 'warn', text: t2('Needs MCP client', 'MCP istemcisi ister') }
  return { tone: 'bad', text: t2('No usable model', 'Kullanılabilir model yok') }
}

function checkBudget(a: Agent, e: Env): Check {
  if (e.budget === 'free') return a.localLlm ? { tone: 'good', text: t2('$0 with local model', 'Yerel modelle 0$') } : { tone: 'bad', text: t2('Needs paid API', 'Ücretli API ister') }
  if (e.budget === 'oss' || e.budget === 'free-api') return { tone: a.openSource ? 'good' : 'bad', text: t2('API costs only', 'Sadece API maliyeti') }
  return { tone: 'good', text: t2('Within budget', 'Bütçe dahilinde') }
}

const OS_OPTS: { v: Os; l: L10n }[] = [
  { v: 'linux', l: t2('Ubuntu / Linux', 'Ubuntu / Linux') },
  { v: 'kali', l: t2('Kali Linux', 'Kali Linux') },
  { v: 'windows', l: t2('Windows', 'Windows') },
  { v: 'macos', l: t2('macOS', 'macOS') },
  { v: 'vps', l: t2('VPS / cloud', 'VPS / bulut') },
]
const KEY_OPTS: { v: QProvider; l: string }[] = [
  { v: 'openai', l: 'OpenAI' },
  { v: 'anthropic', l: 'Anthropic' },
  { v: 'gemini', l: 'Gemini' },
  { v: 'deepseek', l: 'DeepSeek' },
  { v: 'openrouter', l: 'OpenRouter' },
  { v: 'xai', l: 'xAI (Grok)' },
  { v: 'mistral', l: 'Mistral' },
  { v: 'groq', l: 'Groq' },
  { v: 'together', l: 'Together AI' },
  { v: 'bedrock', l: 'AWS Bedrock' },
  { v: 'azure', l: 'Azure OpenAI' },
  { v: 'subscription', l: 'Claude / ChatGPT' },
  { v: 'ollama', l: 'Ollama' },
  { v: 'lmstudio', l: 'LM Studio' },
  { v: 'vllm', l: 'vLLM' },
]
const TARGET_OPTS: { v: QTarget; l: L10n }[] = [
  { v: 'web', l: t2('Web app', 'Web uygulaması') },
  { v: 'api', l: t2('API', 'API') },
  { v: 'source', l: t2('Source code', 'Kaynak kod') },
  { v: 'network', l: t2('Network', 'Ağ') },
  { v: 'cloud', l: t2('Cloud', 'Bulut') },
]
const BUDGET_OPTS: { v: QBudget; l: L10n }[] = [
  { v: 'free', l: t2('$0', '0$') },
  { v: 'free-api', l: t2('API costs only', 'Sadece API') },
  { v: 'commercial', l: t2('Commercial OK', 'Ticari olabilir') },
]

export function Environment({ onOpen }: { onOpen: (id: string) => void }) {
  const { t, l, lang } = useLang()
  const [env, setEnv] = useState<Env>({ os: 'linux', ram: 16, gpu: false, docker: true, keys: ['anthropic'], budget: 'free-api', targets: ['web'] })
  const set = <K extends keyof Env>(k: K, v: Env[K]) => setEnv((e) => ({ ...e, [k]: v }))

  const report = useMemo(() => {
    const infra: QInfra[] = [env.os, ...(env.docker ? (['docker'] as const) : []), env.gpu ? 'gpu' : 'cpu']
    const providers: QProvider[] = env.keys.length ? env.keys : ['nokey']
    const access: QAccess = env.targets.includes('source') ? 'grey' : 'black'
    const ans: Answers = { targets: env.targets, access: [access], autonomy: [], providers, infra, budget: [env.budget], experience: [], extras: [], notes: '', ramGb: env.ram }
    return rank(agents, ans).map((r) => {
      const checks = [checkOs(r.agent, env), checkDocker(r.agent, env), checkRam(r.agent, env), checkLlm(r.agent, env), checkBudget(r.agent, env)]
      const blocked = checks.some((c) => c.tone === 'bad') || r.agent.maintenance === 'archived'
      return { ...r, checks, blocked }
    }).sort((x, y) => Number(x.blocked) - Number(y.blocked) || y.score - x.score)
  }, [env])

  const best = report.find((r) => !r.blocked)

  return (
    <div>
      <p aria-hidden className="kanji text-[2.2rem] text-shu">陣</p>
      <h1 className="display max-w-[20ch] mt-2 text-[clamp(2.1rem,4.4vw,3.6rem)]">{t('envTitle')}</h1>
      <Brush className="mt-3 h-3 w-40 text-shu" />
      <p className="mt-3 max-w-[64ch] text-dim">{t('envLead')}</p>

      <div className="mt-8 grid gap-x-8 gap-y-6 border border-rule plate bg-deck p-5 sm:p-7 md:grid-cols-2 xl:grid-cols-3">
        <fieldset className="md:col-span-2 xl:col-span-3">
          <legend className="mb-2 text-sm font-semibold text-dim">{lang === 'tr' ? 'Neyi test edeceksin?' : 'What will you test?'}</legend>
          <div className="flex flex-wrap gap-1.5">
            {TARGET_OPTS.map((o) => {
              const on = env.targets.includes(o.v)
              return (
                <button key={o.v} type="button" aria-pressed={on} onClick={() => set('targets', on ? env.targets.filter((k) => k !== o.v) : [...env.targets, o.v])} className={cx(' border px-2.5 py-1.5 text-sm', on ? 'border-shu bg-shu/10 text-fg' : 'border-rule-2 text-dim hover:text-fg')}>
                  {l(o.l)}
                </button>
              )
            })}
          </div>
        </fieldset>
        <Seg label={t('envOs')} opts={OS_OPTS.map((o) => ({ v: o.v, l: l(o.l) }))} value={env.os} onChange={(v) => set('os', v as Os)} />
        <Seg label={t('envRam')} opts={[4, 8, 16, 32].map((n) => ({ v: String(n), l: n === 32 ? '32+ GB' : `${n} GB` }))} value={String(env.ram)} onChange={(v) => set('ram', Number(v))} />
        <Seg label={t('envBudget')} opts={BUDGET_OPTS.map((o) => ({ v: o.v, l: l(o.l) }))} value={env.budget} onChange={(v) => set('budget', v as QBudget)} />
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-dim">{t('envKeys')}</legend>
          <div className="flex flex-wrap gap-1.5">
            {KEY_OPTS.map((o) => {
              const on = env.keys.includes(o.v)
              return (
                <button key={o.v} type="button" aria-pressed={on} onClick={() => set('keys', on ? env.keys.filter((k) => k !== o.v) : [...env.keys, o.v])} className={cx(' border px-2.5 py-1.5 text-sm', on ? 'border-shu bg-shu/10 text-fg' : 'border-rule-2 text-dim hover:text-fg')}>
                  {o.l}
                </button>
              )
            })}
          </div>
          {env.keys.length === 0 && <p className="mt-2 text-sm text-kin">{lang === 'tr' ? 'Anahtar yok: yalnızca yerel model destekleyen ajanlar çalışır.' : 'No keys: only agents with local-model support will work.'}</p>}
        </fieldset>
        <Toggle label={t('envDocker')} value={env.docker} onChange={(v) => set('docker', v)} />
        <Toggle label={t('envGpu')} value={env.gpu} onChange={(v) => set('gpu', v)} />
      </div>

      {best && (
        <section aria-labelledby="best" className="mt-8 border border-shu/60 plate bg-deck p-5 sm:p-7">
          <p className="text-sm text-dim">{t('envBest')}</p>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="best" className="display text-3xl">{best.agent.name}</h2>
            <span className="display tabular text-4xl text-kin">{best.score}%</span>
          </div>
          <p className="mt-2 max-w-[64ch] text-dim">{l(best.agent.differentiator)}</p>
          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold text-dim">{t('envInstall')}</p>
            {best.agent.install ? <CopyCmd cmd={best.agent.install} /> : <p className="text-[15px]">{t('envNoCommand')}</p>}
            {best.agent.installNote && <p className="mt-2 text-sm text-dim">{l(best.agent.installNote)}</p>}
            {best.agent.install?.includes('| bash') && <p className="mt-2 text-sm text-faint">{t('reviewScript')}</p>}
          </div>
          <button type="button" onClick={() => onOpen(best.agent.id)} className="mt-5 border border-rule-2 px-3 py-1.5 text-sm hover:border-dim">{t('details')}</button>
        </section>
      )}

      <section aria-labelledby="report" className="mt-10">
        <h2 id="report" className="wide text-2xl font-bold">{t('envReport')}</h2>
        <div className="mt-4 overflow-x-auto border border-rule bg-deck/40">
          <table className="w-full min-w-[860px] border-collapse text-left text-[14.5px]">
            <thead className="bg-deck text-dim">
              <tr>
                <th scope="col" className="p-3.5 font-medium">{lang === 'tr' ? 'Ajan' : 'Agent'}</th>
                {(['colOs', 'colDocker', 'colRam', 'colLlm', 'colBudget'] as const).map((k) => <th key={k} scope="col" className="p-3.5 font-medium">{t(k)}</th>)}
                <th scope="col" className="w-[170px] p-3.5 font-medium">{t('colScore')}</th>
              </tr>
            </thead>
            <tbody>
              {report.map((r) => (
                <tr key={r.agent.id} className={cx('border-t border-rule', r.blocked && 'opacity-60')}>
                  <th scope="row" className="p-3.5 font-semibold">
                    <button type="button" onClick={() => onOpen(r.agent.id)} className="hover:text-shu">{r.agent.name}</button>
                    {r.agent.maintenance === 'archived' && <span className="block text-sm font-normal text-shu">{t('maintArchived')}</span>}
                  </th>
                  {r.checks.map((c, i) => (
                    <td key={i} className="p-3.5">
                      <span className={cx('inline-flex items-center gap-2', c.tone === 'good' ? 'text-fg' : c.tone === 'warn' ? 'text-kin' : 'text-shu')}>
                        <StatusIcon tone={c.tone} />
                        {c.text[lang]}
                      </span>
                    </td>
                  ))}
                  <td className="p-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className={cx('tabular w-10 font-semibold', r.blocked ? 'text-shu' : 'text-kin')}>{r.score}%</span>
                      <span className="flex-1"><Meter value={r.score} size="sm" /></span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function StatusIcon({ tone }: { tone: Tone }) {
  const label = { good: 'pass', warn: 'warning', bad: 'blocked' }[tone]
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0" role="img" aria-label={label}>
      {tone === 'good' && <path d="M3.5 8.5 6.5 11.5 12.5 4.5" fill="none" stroke="var(--color-matcha)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
      {tone === 'warn' && <path d="M8 3v6.5M8 12.5v.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
      {tone === 'bad' && <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
    </svg>
  )
}

function Seg({ label, opts, value, onChange }: { label: string; opts: { v: string; l: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-dim">{label}</legend>
      <div className="flex flex-wrap gap-1.5" role="radiogroup">
        {opts.map((o) => (
          <button key={o.v} type="button" role="radio" aria-checked={value === o.v} onClick={() => onChange(o.v)} className={cx(' border px-2.5 py-1.5 text-sm', value === o.v ? 'border-shu bg-shu/10 text-fg' : 'border-rule-2 text-dim hover:text-fg')}>
            {o.l}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 self-end">
      <span className="text-sm font-semibold text-dim">{label}</span>
      <button type="button" role="switch" aria-checked={value} aria-label={label} onClick={() => onChange(!value)} className={cx('relative h-7 w-12 rounded-full border transition-colors', value ? 'border-shu bg-shu' : 'border-rule-2 bg-ink')}>
        <span className={cx('absolute top-1/2 size-5 -translate-y-1/2 rounded-full transition-all', value ? 'left-[24px] bg-paper' : 'left-[3px] bg-dim')} />
      </button>
    </div>
  )
}
