import { useMemo, useState, type ReactNode } from 'react'
import { agents } from '../data/agents'
import type { Agent, L10n } from '../data/types'
import { useLang } from '../lib/i18n'
import { rank, type Answers, type QAccess, type QBudget, type QInfra, type QProvider, type QTarget, type Tone } from '../lib/score'
import { Brush, Hanko } from './art'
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
type CheckId = 'os' | 'docker' | 'ram' | 'llm' | 'budget'
type Check = { id: CheckId; tone: Tone; text: L10n }
const LOCAL_KEYS: QProvider[] = ['ollama', 'lmstudio', 'vllm', 'nokey']

function checkOs(a: Agent, e: Env): Check {
  const p = a.platforms
  const os = e.os === 'vps' ? 'linux' : e.os
  const c = (tone: Tone, text: L10n): Check => ({ id: 'os', tone, text })
  if (p.includes(os as never) || (os === 'kali' && p.includes('linux')) || (os === 'linux' && p.includes('kali'))) return c('good', t2('Runs natively on your OS', 'İşletim sisteminde yerel çalışır'))
  if (os === 'windows' && p.includes('wsl2')) return c('warn', t2('On Windows only through WSL2', 'Windows’ta sadece WSL2 ile'))
  if (p.includes('docker')) return e.docker ? c('warn', t2('Runs in Docker; native OS support not documented', 'Docker’da çalışır; yerel OS desteği dokümante değil')) : c('bad', t2('Needs Docker, which you do not have', 'Docker ister, sende yok'))
  if (!p.length) return c('warn', t2('Supported OSes not documented', 'Desteklenen OS’ler dokümante değil'))
  return c('bad', t2('Your OS is not supported', 'İşletim sistemin desteklenmiyor'))
}

function checkDocker(a: Agent, e: Env): Check {
  const c = (tone: Tone, text: L10n): Check => ({ id: 'docker', tone, text })
  if (a.docker === 'required') return e.docker ? c('good', t2('Needs Docker; you have it', 'Docker ister; sende var')) : c('bad', t2('Needs Docker; install it first', 'Docker ister; önce kurman gerek'))
  return c('good', a.docker === 'optional' ? t2('Docker optional', 'Docker opsiyonel') : t2('No Docker needed', 'Docker gerekmez'))
}

function checkRam(a: Agent, e: Env): Check {
  const need = a.resources?.ramGb
  if (!need) return { id: 'ram', tone: 'warn', text: t2('RAM needs not published', 'RAM ihtiyacı yayımlanmamış') }
  return e.ram >= need ? { id: 'ram', tone: 'good', text: t2(`${need} GB minimum, you have enough`, `En az ${need} GB, yeterli`) } : { id: 'ram', tone: 'bad', text: t2(`Needs at least ${need} GB RAM`, `En az ${need} GB RAM ister`) }
}

function checkLlm(a: Agent, e: Env): Check {
  const c = (tone: Tone, text: L10n): Check => ({ id: 'llm', tone, text })
  const local = e.keys.some((k) => LOCAL_KEYS.includes(k))
  const cloud = e.keys.filter((k) => !LOCAL_KEYS.includes(k))
  const cloudHit = cloud.some(
    (k) =>
      a.providers.includes(k as never) ||
      (k !== 'subscription' && a.providers.includes('litellm')) ||
      (k !== 'subscription' && k !== 'anthropic' && k !== 'openai' && k !== 'bedrock' && a.providers.includes('openai-compatible')),
  )
  if (cloudHit) return c('good', t2('Works with your LLM access', 'LLM erişiminle çalışır'))
  if (local && a.localLlm) return e.gpu ? c('good', t2('Runs on your local model', 'Yerel modelinle çalışır')) : c('warn', t2('Local model on CPU will be slow', 'CPU’da yerel model yavaş olur'))
  if (a.providers.includes('mcp-client')) return c('warn', t2('Needs an MCP client that supports your model', 'Modelini destekleyen bir MCP istemcisi ister'))
  return c('bad', t2('None of your LLM access is supported', 'LLM erişiminin hiçbiri desteklenmiyor'))
}

function checkBudget(a: Agent, e: Env): Check {
  const c = (tone: Tone, text: L10n): Check => ({ id: 'budget', tone, text })
  if (e.budget === 'free') return a.localLlm ? c('good', t2('$0 with a local model', 'Yerel modelle 0$')) : c('bad', t2('Needs a paid LLM API', 'Ücretli LLM API’si ister'))
  if (e.budget === 'oss' || e.budget === 'free-api') return c(a.openSource ? 'good' : 'bad', t2('Only model costs', 'Sadece model maliyeti'))
  return c('good', t2('Within budget', 'Bütçe dahilinde'))
}

const OS_OPTS: { v: Os; l: L10n; hint: L10n }[] = [
  { v: 'linux', l: t2('Ubuntu / Linux', 'Ubuntu / Linux'), hint: t2('Any mainstream distro', 'Yaygın dağıtımlar') },
  { v: 'kali', l: t2('Kali Linux', 'Kali Linux'), hint: t2('Tools preinstalled', 'Araçlar hazır') },
  { v: 'windows', l: t2('Windows', 'Windows'), hint: t2('With or without WSL2', 'WSL2 ile veya olmadan') },
  { v: 'macos', l: t2('macOS', 'macOS'), hint: t2('Intel or Apple silicon', 'Intel veya Apple silicon') },
  { v: 'vps', l: t2('VPS / cloud', 'VPS / bulut'), hint: t2('A Linux server', 'Bir Linux sunucu') },
]
const KEY_GROUPS: { title: L10n; keys: { v: QProvider; l: string }[] }[] = [
  {
    title: t2('Cloud APIs', 'Bulut API’leri'),
    keys: [
      { v: 'openai', l: 'OpenAI' },
      { v: 'anthropic', l: 'Anthropic' },
      { v: 'gemini', l: 'Gemini' },
      { v: 'deepseek', l: 'DeepSeek' },
      { v: 'xai', l: 'xAI (Grok)' },
      { v: 'mistral', l: 'Mistral' },
      { v: 'groq', l: 'Groq' },
      { v: 'together', l: 'Together AI' },
    ],
  },
  {
    title: t2('Subscriptions and gateways', 'Abonelik ve ağ geçitleri'),
    keys: [
      { v: 'subscription', l: 'Claude / ChatGPT' },
      { v: 'openrouter', l: 'OpenRouter' },
      { v: 'bedrock', l: 'AWS Bedrock' },
      { v: 'azure', l: 'Azure OpenAI' },
    ],
  },
  {
    title: t2('Local', 'Yerel'),
    keys: [
      { v: 'ollama', l: 'Ollama' },
      { v: 'lmstudio', l: 'LM Studio' },
      { v: 'vllm', l: 'vLLM' },
    ],
  },
]
const TARGET_OPTS: { v: QTarget; l: L10n }[] = [
  { v: 'web', l: t2('Web app', 'Web uygulaması') },
  { v: 'api', l: t2('API', 'API') },
  { v: 'source', l: t2('Source code', 'Kaynak kod') },
  { v: 'network', l: t2('Network', 'Ağ') },
  { v: 'cloud', l: t2('Cloud', 'Bulut') },
]
const BUDGET_OPTS: { v: QBudget; l: L10n; hint: L10n }[] = [
  { v: 'free', l: t2('$0', '0$'), hint: t2('Local model only', 'Sadece yerel model') },
  { v: 'free-api', l: t2('API costs', 'API maliyeti'), hint: t2('Pay per token', 'Token başına öde') },
  { v: 'commercial', l: t2('Commercial OK', 'Ticari olabilir'), hint: t2('Paid tiers welcome', 'Ücretli katman olur') },
]
const CHECK_LABEL: Record<CheckId, L10n> = { os: t2('OS', 'OS'), docker: t2('Docker', 'Docker'), ram: t2('RAM', 'RAM'), llm: t2('LLM', 'LLM'), budget: t2('Budget', 'Bütçe') }
const RAM_MARKS = agents.filter((a) => a.resources?.ramGb).map((a) => ({ name: a.name, gb: a.resources!.ramGb! }))

export function Environment({ onOpen }: { onOpen: (id: string) => void }) {
  const { t, l, lang } = useLang()
  const L = (en: string, tr: string) => (lang === 'tr' ? tr : en)
  const [env, setEnv] = useState<Env>({ os: 'linux', ram: 16, gpu: false, docker: true, keys: ['anthropic'], budget: 'free-api', targets: ['web'] })
  const [keyQuery, setKeyQuery] = useState('')
  const set = <K extends keyof Env>(k: K, v: Env[K]) => setEnv((e) => ({ ...e, [k]: v }))
  const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

  const report = useMemo(() => {
    const infra: QInfra[] = [env.os, ...(env.docker ? (['docker'] as const) : []), env.gpu ? 'gpu' : 'cpu']
    const providers: QProvider[] = env.keys.length ? env.keys : ['nokey']
    const access: QAccess = env.targets.includes('source') ? 'grey' : 'black'
    const ans: Answers = { targets: env.targets, access: [access], autonomy: [], providers, infra, budget: [env.budget], experience: [], extras: [], notes: '', ramGb: env.ram }
    const e = { ...env, keys: providers }
    return rank(agents, ans).map((r) => {
      const checks = [checkOs(r.agent, e), checkDocker(r.agent, e), checkRam(r.agent, e), checkLlm(r.agent, e), checkBudget(r.agent, e)]
      if (r.agent.maintenance === 'archived') checks.push({ id: 'budget', tone: 'warn', text: t2('Archived: no updates', 'Arşivlendi: güncelleme yok') })
      const lane: 'ready' | 'warn' | 'blocked' = checks.some((c) => c.tone === 'bad') || r.capped ? 'blocked' : checks.some((c) => c.tone === 'warn') ? 'warn' : 'ready'
      return { ...r, checks, lane }
    })
  }, [env])

  const lanes = {
    ready: report.filter((r) => r.lane === 'ready'),
    warn: report.filter((r) => r.lane === 'warn'),
    blocked: report.filter((r) => r.lane === 'blocked'),
  }
  const best = lanes.ready[0] ?? lanes.warn[0]
  const q = keyQuery.trim().toLowerCase()

  return (
    <div>
      <p aria-hidden className="kanji text-[2.2rem] text-shu">陣</p>
      <h1 className="display mt-2 max-w-[20ch] text-[clamp(2.1rem,4.4vw,3.6rem)]">{t('envTitle')}</h1>
      <Brush className="mt-3 h-3 w-40 text-shu" />
      <p className="mt-4 max-w-[64ch] text-dim">{L('Describe your machine. Agents sort themselves into ready, works with caveats, and blocked.', 'Makineni anlat. Ajanlar kendiliğinden "hemen çalışır", "uyarıyla çalışır" ve "çalışmaz" diye ayrılır.')}</p>

      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
        {/* Machine card */}
        <section aria-label={L('Your machine', 'Makinen')} className="plate h-fit border border-fg bg-deck xl:sticky xl:top-8">
          <div className="flex items-center gap-3 border-b border-rule px-5 py-4">
            <Hanko char="機" size={32} />
            <h2 className="wide text-[18px]">{L('Your machine', 'Makinen')}</h2>
          </div>
          <div className="grid gap-6 p-5">
            <Block title={L('What will you test?', 'Neyi test edeceksin?')}>
              <div className="flex flex-wrap gap-1.5">
                {TARGET_OPTS.map((o) => <Pill key={o.v} on={env.targets.includes(o.v)} onClick={() => set('targets', toggleIn(env.targets, o.v))}>{l(o.l)}</Pill>)}
              </div>
            </Block>

            <Block title={L('Operating system', 'İşletim sistemi')}>
              <div role="radiogroup" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {OS_OPTS.map((o) => {
                  const on = env.os === o.v
                  return (
                    <button key={o.v} type="button" role="radio" aria-checked={on} onClick={() => set('os', o.v)} className={cx('flex flex-col items-start border px-3 py-2.5 text-left transition-colors', on ? 'border-fg bg-fg text-paper' : 'border-rule-2 bg-ink hover:border-fg')}>
                      <span className="text-[14px] font-bold">{l(o.l)}</span>
                      <span className={cx('text-[12px]', on ? 'text-paper/70' : 'text-faint')}>{l(o.hint)}</span>
                    </button>
                  )
                })}
              </div>
            </Block>

            <Block title={L('Memory', 'Bellek')} aside={<span className="display tabular text-2xl">{env.ram} GB</span>}>
              <input type="range" min={4} max={64} step={2} value={env.ram} onChange={(e) => set('ram', Number(e.target.value))} aria-label={L('Memory in GB', 'GB cinsinden bellek')} className="w-full accent-[var(--color-shu)]" />
              <div className="relative mt-1" style={{ height: 10 + RAM_MARKS.length * 15 }}>
                {RAM_MARKS.map((m, i) => {
                  const pct = ((m.gb - 4) / 60) * 100
                  const ok = env.ram >= m.gb
                  return (
                    <span key={m.name} className="absolute top-0 text-left" style={{ left: `${pct}%` }}>
                      <span aria-hidden className={cx('block w-px', ok ? 'bg-matcha' : 'bg-shu')} style={{ height: 6 + i * 15 }} />
                      <span className={cx('-ml-px block border-l pl-1 text-[11px] leading-none whitespace-nowrap', ok ? 'border-matcha text-matcha' : 'border-shu text-shu')}>{m.name} {m.gb} GB</span>
                    </span>
                  )
                })}
              </div>
              <p className="text-[12px] text-faint">{L('Marks show the published minimum for agents that state one.', 'İşaretler, gereksinimini yayımlayan ajanların alt sınırı.')}</p>
            </Block>

            <div className="grid grid-cols-2 gap-1.5">
              <Switch label="Docker" hint={env.docker ? L('Installed', 'Kurulu') : L('Not installed', 'Kurulu değil')} value={env.docker} onChange={(v) => set('docker', v)} />
              <Switch label="GPU" hint={env.gpu ? L('For local models', 'Yerel model için') : L('CPU only', 'Yalnızca CPU')} value={env.gpu} onChange={(v) => set('gpu', v)} />
            </div>

            <Block title={L('LLM access you have', 'Sahip olduğun LLM erişimi')}>
              {env.keys.length > 0 && (
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {env.keys.map((k) => (
                    <button key={k} type="button" onClick={() => set('keys', env.keys.filter((x) => x !== k))} className="group flex items-center gap-1.5 bg-shu px-2.5 py-1 text-[13px] text-paper">
                      {KEY_GROUPS.flatMap((g) => g.keys).find((x) => x.v === k)?.l}
                      <span aria-hidden className="text-paper/70 group-hover:text-paper">✕</span>
                    </button>
                  ))}
                </div>
              )}
              <input value={keyQuery} onChange={(e) => setKeyQuery(e.target.value)} placeholder={L('Search providers', 'Sağlayıcı ara')} className="mb-3 w-full border-b border-rule-2 bg-transparent px-1 py-1.5 text-[14px] placeholder:text-faint focus:border-shu focus:outline-none" />
              <div className="grid gap-3">
                {KEY_GROUPS.map((g) => {
                  const keys = g.keys.filter((k) => !q || k.l.toLowerCase().includes(q))
                  if (!keys.length) return null
                  return (
                    <div key={g.title.en}>
                      <p className="mb-1.5 text-[12px] text-faint">{l(g.title)}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {keys.map((k) => <Pill key={k.v} on={env.keys.includes(k.v)} onClick={() => set('keys', toggleIn(env.keys, k.v))}>{k.l}</Pill>)}
                      </div>
                    </div>
                  )
                })}
              </div>
              {env.keys.length === 0 && <p className="mt-2 text-[13px] text-shu">{L('No keys: only agents with local-model support can run.', 'Anahtar yok: yalnızca yerel model destekleyen ajanlar çalışabilir.')}</p>}
            </Block>

            <Block title={L('Budget', 'Bütçe')}>
              <div role="radiogroup" className="grid grid-cols-3 gap-1.5">
                {BUDGET_OPTS.map((o) => {
                  const on = env.budget === o.v
                  return (
                    <button key={o.v} type="button" role="radio" aria-checked={on} onClick={() => set('budget', o.v)} className={cx('border px-2.5 py-2 text-left', on ? 'border-fg bg-fg text-paper' : 'border-rule-2 bg-ink hover:border-fg')}>
                      <span className="block text-[14px] font-bold">{l(o.l)}</span>
                      <span className={cx('block text-[11.5px]', on ? 'text-paper/70' : 'text-faint')}>{l(o.hint)}</span>
                    </button>
                  )
                })}
              </div>
            </Block>
          </div>
        </section>

        {/* Result */}
        <div className="min-w-0">
          {best && (
            <section aria-labelledby="best" className="plate relative overflow-hidden border border-shu bg-deck p-5 sm:p-6">
              <div className="relative">
                <p className="flex items-center gap-2 text-sm text-dim"><Hanko char="将" size={26} />{t('envBest')}</p>
                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3 pr-2">
                  <button type="button" onClick={() => onOpen(best.agent.id)} className="display text-[clamp(1.8rem,3.4vw,2.6rem)] hover:text-shu">{best.agent.name}</button>
                  <span className="display tabular text-5xl text-shu">{best.score}%</span>
                </div>
                <p className="mt-1 max-w-[56ch] text-dim">{l(best.agent.differentiator)}</p>
                <div className="mt-4">
                  {best.agent.install ? <CopyCmd cmd={best.agent.install} /> : <p className="text-[15px]">{t('envNoCommand')}</p>}
                  {best.agent.installNote && <p className="mt-2 text-sm text-dim">{l(best.agent.installNote)}</p>}
                </div>
              </div>
            </section>
          )}

          <div className="mt-6 grid gap-8">
            <Lane title={L('Ready to run', 'Hemen çalışır')} kanji="可" tone="good" items={lanes.ready} lang={lang} onOpen={onOpen} empty={L('Nothing runs cleanly yet. Check the middle column.', 'Henüz sorunsuz çalışan yok. Ortadaki sütuna bak.')} />
            <Lane title={L('Works with caveats', 'Uyarıyla çalışır')} kanji="注" tone="warn" items={lanes.warn} lang={lang} onOpen={onOpen} empty={L('No caveats.', 'Uyarı yok.')} />
            <Lane title={L('Blocked', 'Çalışmaz')} kanji="否" tone="bad" items={lanes.blocked} lang={lang} onOpen={onOpen} empty={L('Nothing is blocked.', 'Engelli ajan yok.')} />
          </div>
        </div>
      </div>
    </div>
  )
}

type Row = ReturnType<typeof rank>[number] & { checks: Check[]; lane: string }

function Lane({ title, kanji, tone, items, lang, onOpen, empty }: { title: string; kanji: string; tone: Tone; items: Row[]; lang: 'en' | 'tr'; onOpen: (id: string) => void; empty: string }) {
  return (
    <section aria-label={title} className="min-w-0">
      <h2 className={cx('flex items-center gap-2 border-b-[3px] pb-2 text-[16px] font-bold', tone === 'good' ? 'border-matcha' : tone === 'warn' ? 'border-fg' : 'border-shu')}>
        <span className={cx('kanji text-[20px]', tone === 'good' ? 'text-matcha' : tone === 'warn' ? 'text-fg' : 'text-shu')}>{kanji}</span>
        {title}
        <span className="tabular ml-auto text-sm font-normal text-dim">{items.length}</span>
      </h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
        {items.length === 0 && <li className="border border-dashed border-rule-2 p-4 text-sm text-faint">{empty}</li>}
        {items.map((r) => {
          const issues = r.checks.filter((c) => c.tone !== 'good')
          return (
            <li key={r.agent.id} className="ink-in">
              <button type="button" onClick={() => onOpen(r.agent.id)} className={cx('group block w-full border bg-deck p-3 text-left transition-colors hover:border-fg', tone === 'bad' ? 'border-rule opacity-80' : 'border-rule')}>
                <span className="flex items-baseline justify-between gap-2">
                  <span className="display text-[17px] group-hover:text-shu">{r.agent.name}</span>
                  <span className={cx('display tabular text-[17px]', r.score < 40 ? 'text-shu' : 'text-fg')}>{r.score}%</span>
                </span>
                <span className="mt-1.5 block"><Meter value={r.score} size="sm" /></span>
                <span className="mt-2 flex gap-1" aria-hidden>
                  {r.checks.slice(0, 5).map((c) => (
                    <span key={c.id} title={`${CHECK_LABEL[c.id][lang]}: ${c.text[lang]}`} className={cx('px-1.5 py-0.5 text-[10.5px]', c.tone === 'good' ? 'bg-matcha/15 text-matcha' : c.tone === 'warn' ? 'bg-deck-2 text-fg' : 'bg-shu text-paper')}>
                      {CHECK_LABEL[c.id][lang]}
                    </span>
                  ))}
                </span>
                {(r.capped || issues.length > 0) && (
                  <span className="mt-2 block text-[13px] leading-snug text-dim">
                    {[r.capped ? (lang === 'tr' ? 'Neden: ' : 'Because ') + r.capped[lang] : null, ...issues.map((c) => c.text[lang])].filter(Boolean).slice(0, 2).join(' · ')}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Block({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2.5 flex w-full items-baseline justify-between text-sm font-bold text-dim">
        {title}
        {aside}
      </legend>
      {children}
    </fieldset>
  )
}

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cx('border px-2.5 py-1.5 text-[13.5px] transition-colors', on ? 'border-fg bg-fg text-paper' : 'border-rule-2 bg-ink hover:border-fg')}>
      {children}
    </button>
  )
}

function Switch({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={value} onClick={() => onChange(!value)} className={cx('flex items-center justify-between gap-3 border px-3 py-2.5 text-left transition-colors', value ? 'border-fg bg-fg text-paper' : 'border-rule-2 bg-ink hover:border-fg')}>
      <span>
        <span className="block text-[14px] font-bold">{label}</span>
        <span className={cx('block text-[12px]', value ? 'text-paper/70' : 'text-faint')}>{hint}</span>
      </span>
      <span aria-hidden className={cx('relative h-5 w-9 shrink-0 rounded-full transition-colors', value ? 'bg-shu' : 'bg-rule-2')}>
        <span className={cx('absolute top-0.5 size-4 rounded-full bg-paper transition-all', value ? 'left-[18px]' : 'left-0.5')} />
      </span>
    </button>
  )
}
