import type { Agent, L10n, Provider, Target } from '../data/types'

// Transparent, rule-based scoring. Every point gained or lost produces a reason
// the user can read, so the ranking is explainable and never a black box.

export type QTarget = Extract<Target, 'web' | 'api' | 'source' | 'network' | 'cloud'>
export type QAccess = 'black' | 'white' | 'grey' | 'unsure'
export type QAutonomy = 'full' | 'semi' | 'hitl'
export type QProvider =
  | 'openai' | 'anthropic' | 'gemini' | 'deepseek' | 'openrouter' | 'xai' | 'mistral' | 'groq' | 'together'
  | 'bedrock' | 'azure' | 'qwen' | 'kimi' | 'subscription'
  | 'ollama' | 'lmstudio' | 'vllm'
  | 'nokey'
const LOCAL_P: QProvider[] = ['ollama', 'lmstudio', 'vllm']
// Providers that expose an OpenAI-compatible API, so a "custom base URL" agent can reach them.
const OAI_COMPAT: QProvider[] = ['deepseek', 'openrouter', 'groq', 'together', 'xai', 'mistral', 'qwen', 'kimi', 'azure', 'gemini']
export type QInfra = 'kali' | 'linux' | 'windows' | 'macos' | 'docker' | 'vps' | 'gpu' | 'cpu'
export type QBudget = 'free' | 'oss' | 'free-api' | 'commercial' | 'unlimited'
export type QExperience = 'beginner' | 'intermediate' | 'advanced' | 'pro'

export interface Answers {
  targets: QTarget[]
  access: QAccess[]
  autonomy: QAutonomy[]
  providers: QProvider[]
  infra: QInfra[]
  budget: QBudget[]
  experience: QExperience[]
  extras: Extra[]
  notes: string
  ramGb?: number | null // only asked on the environment page
}

export const emptyAnswers: Answers = {
  targets: [],
  access: [],
  autonomy: [],
  providers: [],
  infra: [],
  budget: [],
  experience: [],
  extras: [],
  notes: '',
  ramGb: null,
}

export type Tone = 'good' | 'warn' | 'bad'
export interface Reason {
  dim: Dimension
  tone: Tone
  /** Two or three words, shown as a tag; the full sentence is the tooltip. */
  tag: L10n
  text: L10n
}
export type Dimension = 'targets' | 'access' | 'autonomy' | 'llm' | 'infra' | 'budget' | 'experience' | 'maintenance' | 'notes' | 'resources'

export interface Result {
  agent: Agent
  score: number // 0..100
  capped: L10n | null // why the score was capped, if a hard blocker fired
  reasons: Reason[]
  perDim: Partial<Record<Dimension, number>>
}

const WEIGHTS: Record<Exclude<Dimension, 'notes' | 'resources'>, number> = {
  targets: 25,
  access: 15,
  llm: 15,
  infra: 13,
  autonomy: 10,
  budget: 8,
  experience: 7,
  maintenance: 7,
}
const NOTES_WEIGHT = 12

// Agents whose documented workflow keeps a human in control of individual steps.
const HUMAN_IN_LOOP = new Set(['pentestgpt', 'pentestagent', 'redamon', 'artex', 'hexstrike', 'cai', 'pwner', 'antares', 'claude-pentest', 'kali-pentest', 'hexestra', 'mitsu', 'aria-x', 'clearwing', 'burp-ai-agent'])

const tl = (en: string, tr: string): L10n => ({ en, tr })

const TARGET_NAME: Record<QTarget, L10n> = {
  web: tl('web apps', 'web uygulamaları'),
  api: tl('APIs', 'API’ler'),
  source: tl('source code', 'kaynak kod'),
  network: tl('networks', 'ağlar'),
  cloud: tl('cloud', 'bulut'),
}

function listL(items: L10n[]): L10n {
  return { en: items.map((i) => i.en).join(', '), tr: items.map((i) => i.tr).join(', ') }
}

function scoreTargets(a: Agent, ans: Answers, r: Reason[]): number | null {
  if (!ans.targets.length) return null
  const hit = ans.targets.filter((t) => a.targets.includes(t))
  const miss = ans.targets.filter((t) => !a.targets.includes(t))
  if (hit.length) {
    const l = listL(hit.map((t) => TARGET_NAME[t]))
    r.push({ dim: 'targets', tone: 'good', tag: l, text: tl(`Covers ${l.en}.`, `${l.tr} kapsamında.`) })
  }
  if (miss.length) {
    const l = listL(miss.map((t) => TARGET_NAME[t]))
    r.push({ dim: 'targets', tone: hit.length ? 'warn' : 'bad', tag: tl(`No ${l.en}`, `${l.tr} yok`), text: tl(`Does not cover ${l.en}.`, `${l.tr} kapsamı yok.`) })
  }
  return hit.length / ans.targets.length
}

function scoreAccess(a: Agent, q: QAccess, r: Reason[]): number {
  if (q === 'unsure') {
    if (a.access.includes('black')) {
      r.push({ dim: 'access', tone: 'good', tag: tl('Black-box', 'Black-box'), text: tl('Works from the outside with just a URL or IP, the safest default when access is unclear.', 'Sadece bir URL veya IP ile dışarıdan çalışır; erişim belirsizse en güvenli varsayılan.') })
      return 1
    }
    r.push({ dim: 'access', tone: 'warn', tag: tl('Needs source code', 'Kaynak kod ister'), text: tl('Needs source code access.', 'Kaynak kod erişimi ister.') })
    return 0.4
  }
  if (a.access.includes(q)) {
    const label = { black: tl('black-box', 'black-box'), white: tl('white-box', 'white-box'), grey: tl('grey-box', 'grey-box') }[q]
    r.push({ dim: 'access', tone: 'good', tag: label, text: tl(`Supports ${label.en} testing.`, `${label.tr} testi destekliyor.`) })
    return 1
  }
  if (q === 'grey' && (a.access.includes('white') || a.access.includes('black'))) {
    r.push({ dim: 'access', tone: 'warn', tag: tl('No grey-box mode', 'Grey-box modu yok'), text: tl('No dedicated grey-box mode; you can pass credentials or context, but code and runtime are not combined.', 'Ayrı bir grey-box modu yok; kimlik veya bağlam verebilirsin ama kod ve çalışma zamanı birleştirilmez.') })
    return 0.6
  }
  if (q === 'black') {
    r.push({ dim: 'access', tone: 'bad', tag: tl('No black-box', 'Black-box yok'), text: tl('This edition needs the target’s source code; it cannot test black-box.', 'Bu sürüm hedefin kaynak kodunu ister; black-box test yapamaz.') })
    return 0
  }
  r.push({ dim: 'access', tone: 'bad', tag: tl('No white-box', 'White-box yok'), text: tl('Black-box only: it cannot read your source code.', 'Yalnızca black-box: kaynak kodunu okuyamaz.') })
  return 0.1
}

function scoreAutonomy(a: Agent, q: QAutonomy, r: Reason[]): number {
  const hitl = HUMAN_IN_LOOP.has(a.id)
  if (q === 'full') {
    if (a.autonomy === 'full') {
      r.push({ dim: 'autonomy', tone: 'good', tag: tl('Fully autonomous', 'Tam otonom'), text: tl('Runs end to end without someone driving each step.', 'Her adımı birinin yönetmesine gerek kalmadan baştan sona çalışır.') })
      return 1
    }
    r.push({ dim: 'autonomy', tone: 'warn', tag: tl('Needs steering', 'Yönlendirme ister'), text: tl('Expects you to steer or approve steps.', 'Adımları yönlendirmeni veya onaylamanı bekler.') })
    return a.autonomy === 'semi' ? 0.55 : 0.3
  }
  if (q === 'hitl') {
    if (hitl) {
      r.push({ dim: 'autonomy', tone: 'good', tag: tl('Human approval', 'İnsan onaylı'), text: tl('Keeps a human in control: approvals, guided or interactive mode.', 'Kontrolü insanda tutar: onaylar, rehberli veya etkileşimli mod.') })
      return 1
    }
    r.push({ dim: 'autonomy', tone: 'warn', tag: tl('No step approval', 'Adım onayı yok'), text: tl('Built to run unattended; step-by-step approval is not documented.', 'Gözetimsiz çalışmak için tasarlanmış; adım adım onay dokümante değil.') })
    return 0.35
  }
  // semi
  if (a.autonomy === 'semi' || hitl) {
    r.push({ dim: 'autonomy', tone: 'good', tag: tl('Semi-autonomous', 'Yarı otonom'), text: tl('Lets you mix autonomous runs with your own direction.', 'Otonom çalışmayı kendi yönlendirmenle karıştırmana izin verir.') })
    return 1
  }
  r.push({ dim: 'autonomy', tone: 'good', tag: tl('Autonomous, steerable', 'Otonom, yönlendirilebilir'), text: tl('Autonomous, and accepts instructions to steer it.', 'Otonom, yön vermek için talimat kabul eder.') })
  return 0.8
}

function providerCovers(a: Agent, p: Exclude<QProvider, 'nokey'>): number {
  const has = (x: Provider) => a.providers.includes(x)
  if (has(p as Provider)) return 1
  if (LOCAL_P.includes(p)) return a.localLlm ? (has('openai-compatible') || has('litellm') || p === 'ollama' ? 0.9 : 0.6) : has('mcp-client') ? 0.5 : 0
  if (p === 'subscription') return 0
  if (has('litellm')) return 0.85
  if (OAI_COMPAT.includes(p) && has('openai-compatible')) return 0.75
  if (has('mcp-client')) return 0.6 // depends on the MCP client the user picks
  return 0
}

function scoreLlm(a: Agent, ans: Answers, r: Reason[], caps: L10n[]): number | null {
  if (!ans.providers.length) return null
  const wantsNoKey = ans.providers.includes('nokey')
  const cloud = ans.providers.filter((p) => p !== 'nokey' && !LOCAL_P.includes(p))
  const localOnly = wantsNoKey || cloud.length === 0

  if (a.providers.includes('mcp-client')) {
    const names = ans.providers.filter((p) => p !== 'nokey').map(providerLabel).join(', ')
    r.push({
      dim: 'llm',
      tone: 'warn',
      tag: tl('Uses your MCP client’s model', 'MCP istemcinin modeli'), text: tl(
        `Has no model of its own: it uses your MCP client’s model. Pick a client that supports ${names || 'your provider'}.`,
        `Kendi modeli yok, MCP istemcinin modelini kullanır. ${names || 'Sağlayıcını'} destekleyen bir istemci seç.`,
      ),
    })
    return 0.6
  }

  if (localOnly) {
    if (a.localLlm) {
      r.push({ dim: 'llm', tone: 'good', tag: tl('Local model', 'Yerel model'), text: tl('Documented support for local models, so no API key is needed.', 'Yerel model desteği dokümante; API anahtarı gerekmez.') })
      if (ans.infra.includes('cpu') && !ans.infra.includes('gpu')) {
        r.push({ dim: 'llm', tone: 'warn', tag: tl('Slow on CPU', 'CPU’da yavaş'), text: tl('Local models on CPU only will be slow and weaker at multi-step exploitation.', 'Yalnızca CPU’da yerel modeller yavaş olur ve çok adımlı istismarda zayıf kalır.') })
        return 0.75
      }
      return 1
    }
    r.push({ dim: 'llm', tone: 'bad', tag: tl('Needs a cloud key', 'Bulut anahtarı ister'), text: tl('No documented local-model support; it needs a cloud API key.', 'Yerel model desteği dokümante değil; bulut API anahtarı ister.') })
    caps.push(tl('needs a cloud LLM key you said you cannot use', 'kullanamayacağını söylediğin bir bulut LLM anahtarı istiyor'))
    return 0
  }

  const all = ans.providers.filter((p): p is Exclude<QProvider, 'nokey'> => p !== 'nokey')
  const best = Math.max(0, ...all.map((p) => providerCovers(a, p)))
  if (best >= 1) {
    const matched = all.filter((p) => providerCovers(a, p) >= 1)
    const viaCompat = all.filter((p) => { const c = providerCovers(a, p); return c > 0 && c < 1 })
    const m = matched.map(providerLabel).join(', ')
    const v = viaCompat.map(providerLabel).join(', ')
    r.push({
      dim: 'llm',
      tone: 'good',
      tag: viaCompat.length ? tl(`${m}, ${v}`, `${m}, ${v}`) : tl(m, m), text: viaCompat.length
        ? tl(`Works with ${m}; ${v} through its OpenAI-compatible endpoint setting.`, `${m} ile çalışır; ${v} ise OpenAI uyumlu uç nokta ayarıyla çalışır.`)
        : tl(`Works with ${m}.`, `${m} ile çalışır.`),
    })
  } else if (best > 0) {
    const via = all.filter((p) => providerCovers(a, p) > 0).map(providerLabel).join(', ')
    r.push({ dim: 'llm', tone: 'good', tag: tl(`${via} (compatible)`, `${via} (uyumlu uç nokta)`), text: tl(`Works with ${via} through its OpenAI-compatible or LiteLLM endpoint setting.`, `${via} ile OpenAI uyumlu veya LiteLLM uç nokta ayarı üzerinden çalışır.`) })
  } else {
    r.push({ dim: 'llm', tone: 'bad', tag: tl('No matching LLM', 'Uyumlu LLM yok'), text: tl('None of your LLM providers are supported.', 'LLM sağlayıcılarının hiçbiri desteklenmiyor.') })
    caps.push(tl('none of your LLM providers are supported', 'LLM sağlayıcılarının hiçbiri desteklenmiyor'))
  }
  return best
}

export function providerLabel(p: string): string {
  return (
    {
      openai: 'OpenAI',
      anthropic: 'Anthropic',
      gemini: 'Gemini',
      deepseek: 'DeepSeek',
      openrouter: 'OpenRouter',
      ollama: 'Ollama',
      bedrock: 'AWS Bedrock',
      xai: 'xAI (Grok)',
      azure: 'Azure OpenAI',
      mistral: 'Mistral',
      groq: 'Groq',
      together: 'Together AI',
      qwen: 'Qwen',
      kimi: 'Kimi (Moonshot)',
      glm: 'GLM (Zhipu)',
      lmstudio: 'LM Studio',
      vllm: 'vLLM',
      litellm: 'LiteLLM',
      'openai-compatible': 'OpenAI-compatible',
      'mcp-client': 'MCP client',
      subscription: 'Claude / ChatGPT subscription',
    } as Record<string, string>
  )[p] ?? p
}

function scoreInfra(a: Agent, ans: Answers, r: Reason[]): number | null {
  const os = ans.infra.filter((x) => ['kali', 'linux', 'windows', 'macos'].includes(x))
  const hasDocker = ans.infra.includes('docker') || ans.infra.includes('vps')
  if (!ans.infra.length) return null
  let s = 0.5
  const p = a.platforms
  const native = os.filter((o) => p.includes(o as never) || ((o === 'kali') && p.includes('linux')) || (o === 'linux' && p.includes('kali')))
  if (ans.infra.includes('vps') && (p.includes('linux') || p.includes('docker'))) native.push('linux')
  if (native.length) {
    s = 1
    r.push({ dim: 'infra', tone: 'good', tag: tl('Runs on your OS', 'İşletim sistemine uygun'), text: tl('Documented to run on your operating system.', 'İşletim sisteminde çalıştığı dokümante.') })
  } else if (os.includes('windows') && p.includes('wsl2')) {
    s = 0.7
    r.push({ dim: 'infra', tone: 'warn', tag: tl('Windows via WSL2', 'WSL2 ile Windows'), text: tl('On Windows it runs through WSL2.', 'Windows’ta WSL2 üzerinden çalışır.') })
  } else if (p.includes('docker') && hasDocker) {
    s = 0.8
    r.push({ dim: 'infra', tone: 'warn', tag: tl('Docker only on your OS', 'Sisteminde sadece Docker ile'), text: tl('Runs in Docker, which you have. Native OS support is not documented.', 'Sahip olduğun Docker’da çalışır. Yerel işletim sistemi desteği dokümante değil.') })
  } else if (p.length === 0) {
    s = 0.5
    r.push({ dim: 'infra', tone: 'warn', tag: tl('OS unknown', 'İşletim sistemi bilinmiyor'), text: tl('Supported operating systems are not documented.', 'Desteklenen işletim sistemleri dokümante değil.') })
  } else if (os.length) {
    s = 0.2
    r.push({ dim: 'infra', tone: 'bad', tag: tl('OS not supported', 'İşletim sistemi desteklenmiyor'), text: tl('Your operating system is not among the documented platforms.', 'İşletim sistemin dokümante platformlar arasında değil.') })
  }
  if (a.docker === 'required' && !hasDocker) {
    s = Math.min(s, 0.45)
    r.push({ dim: 'infra', tone: 'warn', tag: tl('Needs Docker', 'Docker gerekli'), text: tl('Requires Docker, which you did not select.', 'Docker gerektiriyor, sen seçmedin.') })
  }
  return s
}

function scoreBudget(a: Agent, b: QBudget, r: Reason[]): number {
  const localPath = a.localLlm === true
  if (b === 'free') {
    if (localPath) {
      r.push({ dim: 'budget', tone: 'good', tag: tl('Free', 'Ücretsiz'), text: tl('Free software and can run on a local model with no API bill.', 'Ücretsiz yazılım; yerel modelle API faturası olmadan çalışabilir.') })
      return 1
    }
    r.push({ dim: 'budget', tone: 'warn', tag: tl('Paid API needed', 'Ücretli API gerekir'), text: tl('Software is free, but it needs a paid LLM API.', 'Yazılım ücretsiz ama ücretli bir LLM API’si gerekir.') })
    return 0.35
  }
  if (b === 'oss' || b === 'free-api') {
    if (a.openSource) {
      r.push({ dim: 'budget', tone: 'good', tag: tl('Open source', 'Açık kaynak'), text: tl('Open source; your only cost is model usage.', 'Açık kaynak; tek maliyetin model kullanımı.') })
      return 1
    }
    return 0.2
  }
  if (a.hasCommercialTier) {
    r.push({ dim: 'budget', tone: 'good', tag: tl('Paid tier', 'Ücretli katman'), text: tl('Has a paid tier with managed hosting or support.', 'Yönetilen barındırma veya destek sunan ücretli katmanı var.') })
    return 1
  }
  return 0.85
}

function scoreExperience(a: Agent, e: QExperience, r: Reason[]): number {
  const table = {
    beginner: { low: 1, medium: 0.55, high: 0.2 },
    intermediate: { low: 1, medium: 0.9, high: 0.5 },
    advanced: { low: 1, medium: 1, high: 0.85 },
    pro: { low: 1, medium: 1, high: 1 },
  }[e]
  const s = table[a.setup]
  if (s >= 0.9) r.push({ dim: 'experience', tone: 'good', tag: tl('Setup fits you', 'Kurulum uygun'), text: tl('Setup effort fits your experience.', 'Kurulum zorluğu deneyimine uygun.') })
  else r.push({ dim: 'experience', tone: s < 0.4 ? 'bad' : 'warn', tag: tl('Demanding setup', 'Zahmetli kurulum'), text: tl(`Setup is demanding: ${a.setupWhy.en}`, `Kurulum zahmetli: ${a.setupWhy.tr}`) })
  return s
}

function scoreMaintenance(a: Agent, r: Reason[], caps: L10n[]): number {
  if (a.maintenance === 'active') return 1
  if (a.maintenance === 'archived') {
    r.push({ dim: 'maintenance', tone: 'bad', tag: tl('Archived', 'Arşivlendi'), text: tl('Archived: no fixes or updates.', 'Arşivlendi: düzeltme veya güncelleme yok.') })
    caps.push(tl('the project is archived', 'proje arşivlendi'))
    return 0
  }
  r.push({ dim: 'maintenance', tone: 'warn', tag: tl('Slowing down', 'Yavaşladı'), text: tl(`Activity has slowed (last push ${a.lastPush}).`, `Aktivite yavaşladı (son push ${a.lastPush}).`) })
  return 0.55
}

function scoreResources(a: Agent, ans: Answers, r: Reason[], caps: L10n[]): void {
  if (!ans.ramGb || !a.resources?.ramGb) return
  if (ans.ramGb < a.resources.ramGb) {
    r.push({ dim: 'resources', tone: 'bad', tag: tl(`Needs ${a.resources.ramGb} GB RAM`, `${a.resources.ramGb} GB RAM ister`), text: tl(`Needs at least ${a.resources.ramGb} GB RAM; you have ${ans.ramGb} GB.`, `En az ${a.resources.ramGb} GB RAM ister; sende ${ans.ramGb} GB var.`) })
    caps.push(tl('not enough RAM', 'RAM yetersiz'))
  } else {
    r.push({ dim: 'resources', tone: 'good', tag: tl('Enough RAM', 'RAM yeterli'), text: tl(`Your ${ans.ramGb} GB RAM meets the ${a.resources.ramGb} GB minimum.`, `${ans.ramGb} GB RAM’in ${a.resources.ramGb} GB alt sınırını karşılıyor.`) })
  }
}

// Must-have features (question 8). Each maps to the agents whose own docs show it.
// The optional free text is matched against the same list by keyword.
export type Extra = 'cicd' | 'reports' | 'approvals' | 'autofix' | 'offline' | 'webui' | 'verified' | 'ad' | 'graphql' | 'mobile' | 'llmapps' | 'ctf'
export const EXTRAS: { key: Extra; re: RegExp; ids: string[]; label: L10n; hint: L10n }[] = [
  { key: 'verified', re: /false positive|yanlış pozitif|verif|doğrula|proof|kanıt|\bpoc\b/i, ids: ['shannon', 'pentest-swarm', 'strix', 'neurosploit'], label: tl('Proven findings only', 'Sadece kanıtlı bulgular'), hint: tl('Every finding backed by a working exploit or independent check.', 'Her bulgu çalışan bir istismar ya da bağımsız bir kontrolle kanıtlanmış olsun.') },
  { key: 'approvals', re: /approv|onay|human|insan/i, ids: ['redamon', 'artex', 'pentestagent', 'pwner', 'antares', 'kali-pentest', 'claude-pentest', 'mitsu', 'aria-x', 'clearwing'], label: tl('I approve risky steps', 'Riskli adımları ben onaylarım'), hint: tl('The agent stops and asks before exploiting.', 'Ajan istismardan önce durup izin ister.') },
  { key: 'offline', re: /offline|air.?gap|çevrimdışı|internet(siz| yok)|local only/i, ids: ['pentagi', 'pentest-swarm', 'neurosploit', 'redamon', 'pwner', 't3mp3st', 'aria-x'], label: tl('Fully offline', 'Tamamen çevrimdışı'), hint: tl('Runs on a local model; target data never leaves the machine.', 'Yerel modelle çalışır; hedef verisi makineden çıkmaz.') },
  { key: 'cicd', re: /ci\/?cd|github actions|pipeline/i, ids: ['strix', 'shannon', 'pentest-swarm'], label: tl('CI/CD gate', 'CI/CD kapısı'), hint: tl('Runs on every pull request and blocks risky merges.', 'Her pull request’te çalışır, riskli merge’leri durdurur.') },
  { key: 'autofix', re: /fix|patch|düzelt|remediat/i, ids: ['strix', 'redamon'], label: tl('Fix pull requests', 'Düzeltme PR’ı'), hint: tl('Opens a patch for what it finds.', 'Bulduğu açık için yama açar.') },
  { key: 'reports', re: /pdf|report|rapor|sarif/i, ids: ['shannon', 'pentagi', 'neurosploit', 'pentest-swarm', 'watchtower', 'agent-pentest-skills', 'deepsec', 'opencode-pentester', 'vigilo', 'clearwing', 'aria-x', 'agentic-bug-hunter'], label: tl('Client-ready report', 'Müşteriye verilecek rapor'), hint: tl('PDF, HTML or SARIF output you can hand over.', 'Teslim edebileceğin PDF, HTML veya SARIF çıktı.') },
  { key: 'webui', re: /dashboard|panel|arayüz|web interface|\bui\b/i, ids: ['pentagi', 'artex', 'redamon', 'pentest-swarm', 'antares', 'hexestra', 't3mp3st', 'bugtraceai', 'nyxstrike', 'aria-x', 'openhack'], label: tl('Web dashboard', 'Web paneli'), hint: tl('Follow runs in a browser instead of a terminal.', 'Çalışmayı terminal yerine tarayıcıdan izle.') },
  { key: 'graphql', re: /graphql/i, ids: ['pentest-swarm'], label: tl('GraphQL', 'GraphQL'), hint: tl('Dedicated GraphQL testing.', 'GraphQL’e özel test.') },
  { key: 'ad', re: /active directory|kerberos|domain controller/i, ids: ['neurosploit', 'adstrike', 'ares', 'cochise', 'mitsu'], label: tl('Active Directory', 'Active Directory'), hint: tl('Domain, Kerberos and AD attack paths.', 'Domain, Kerberos ve AD saldırı yolları.') },
  { key: 'mobile', re: /mobile|android|\bios\b|apk|ipa|mobil/i, ids: ['neurosploit'], label: tl('Mobile apps', 'Mobil uygulamalar'), hint: tl('APK or IPA analysis.', 'APK veya IPA analizi.') },
  { key: 'llmapps', re: /\bllm\b|prompt injection|jailbreak|chatbot/i, ids: ['neurosploit'], label: tl('LLM apps', 'LLM uygulamaları'), hint: tl('Prompt injection and jailbreak testing.', 'Prompt injection ve jailbreak testi.') },
  { key: 'ctf', re: /\bctf\b|hack ?the ?box|htb|tryhackme/i, ids: ['pentestgpt', 'artemis', 'pentestagent', 'hexstrike', 'communitytools', 'ctf-agent', 'sapper-v2', 't3mp3st'], label: tl('CTF practice', 'CTF pratiği'), hint: tl('Built for capture-the-flag challenges.', 'Capture-the-flag görevleri için.') },
]

function scoreNotes(a: Agent, ans: Answers, r: Reason[]): number | null {
  const fromText = ans.notes.trim() ? EXTRAS.filter((k) => k.re.test(ans.notes)).map((k) => k.key) : []
  const wanted = EXTRAS.filter((k) => (ans.extras ?? []).includes(k.key) || fromText.includes(k.key))
  if (!wanted.length) return null
  const hits = wanted.filter((k) => k.ids.includes(a.id))
  const miss = wanted.filter((k) => !k.ids.includes(a.id))
  if (hits.length) {
    const l = listL(hits.map((h) => h.label))
    r.push({ dim: 'notes', tone: 'good', tag: l, text: tl(`Has what you need: ${l.en}.`, `İstediğin özellik var: ${l.tr}.`) })
  }
  if (miss.length) {
    const l = listL(miss.map((h) => h.label))
    r.push({ dim: 'notes', tone: hits.length ? 'warn' : 'bad', tag: tl(`No ${l.en}`, `${l.tr} yok`), text: tl(`Not documented: ${l.en}.`, `Dokümante değil: ${l.tr}.`) })
  }
  return hits.length / wanted.length
}

/**
 * Multi-select answers: the agent counts as fitting if it fits ANY of the picked
 * values, so the best-scoring value wins and only its reasons are shown.
 */
function best<T>(values: T[], fn: (v: T, r: Reason[]) => number, out: Reason[]): number | null {
  if (!values.length) return null
  let top = -1
  let topReasons: Reason[] = []
  for (const v of values) {
    const rr: Reason[] = []
    const sc = fn(v, rr)
    if (sc > top) {
      top = sc
      topReasons = rr
    }
  }
  out.push(...topReasons)
  return top
}

/** Older saved answers stored single values; turn them into arrays. */
export function normalizeAnswers(raw: Partial<Record<keyof Answers, unknown>> | null | undefined): Answers {
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : v ? [v as T] : [])
  const r = raw ?? {}
  return {
    targets: arr(r.targets),
    access: arr(r.access),
    autonomy: arr(r.autonomy),
    providers: arr(r.providers),
    infra: arr(r.infra),
    budget: arr(r.budget),
    experience: arr(r.experience),
    extras: arr(r.extras),
    notes: typeof r.notes === 'string' ? r.notes : '',
    ramGb: typeof r.ramGb === 'number' ? r.ramGb : null,
  }
}

export function scoreAgent(a: Agent, ans: Answers): Result {
  const reasons: Reason[] = []
  const caps: L10n[] = []
  const perDim: Result['perDim'] = {}

  const dims: [keyof typeof WEIGHTS, number | null][] = [
    ['targets', scoreTargets(a, ans, reasons)],
    ['access', best(ans.access, (v, rr) => scoreAccess(a, v, rr), reasons)],
    ['autonomy', best(ans.autonomy, (v, rr) => scoreAutonomy(a, v, rr), reasons)],
    ['llm', scoreLlm(a, ans, reasons, caps)],
    ['infra', scoreInfra(a, ans, reasons)],
    ['budget', best(ans.budget, (v, rr) => scoreBudget(a, v, rr), reasons)],
    ['experience', best(ans.experience, (v, rr) => scoreExperience(a, v, rr), reasons)],
    ['maintenance', scoreMaintenance(a, reasons, caps)],
  ]
  scoreResources(a, ans, reasons, caps)

  let got = 0
  let total = 0
  for (const [d, s] of dims) {
    if (s === null) continue
    perDim[d] = s
    got += s * WEIGHTS[d]
    total += WEIGHTS[d]
  }
  const notes = scoreNotes(a, ans, reasons)
  if (notes !== null) {
    perDim.notes = notes
    got += notes * NOTES_WEIGHT
    total += NOTES_WEIGHT
  }
  let score = total ? (got / total) * 100 : 50

  // Hard blockers: a fundamental mismatch caps the score no matter how well the rest fits.
  if (ans.targets.length && perDim.targets === 0) caps.push(tl('it does not test any of your targets', 'hedeflerinin hiçbirini test etmiyor'))
  if (perDim.access === 0) caps.push(tl('it cannot work with your level of access', 'erişim seviyenle çalışamıyor'))
  let capped: L10n | null = null
  if (caps.length) {
    score = Math.min(score, 35)
    capped = listL(caps)
  }

  // Every reason is shown as its own sentence, so it must start with a capital letter.
  const cap = (t: string, loc: string) => t.charAt(0).toLocaleUpperCase(loc) + t.slice(1)
  for (const r of reasons) {
    r.text = { en: cap(r.text.en, 'en'), tr: cap(r.text.tr, 'tr') }
    r.tag = { en: cap(r.tag.en, 'en'), tr: cap(r.tag.tr, 'tr') }
  }

  return { agent: a, score: Math.round(Math.max(0, Math.min(100, score))), capped, reasons, perDim }
}

const SETUP_RANK = { low: 0, medium: 1, high: 2 } as const
const caveats = (r: Result) => r.reasons.filter((x) => x.tone !== 'good').length
const pushDays = (a: Agent) => (a.lastPush ? Math.floor((Date.now() - Date.parse(a.lastPush)) / 86_400_000) : 9999)

/**
 * Tie-breakers, in order, for agents with the same rounded score. Each is a plain
 * fact the reader can check, and the first one that differs decides the order.
 */
const TIEBREAKERS: { cmp: (x: Result, y: Result) => number; why: (x: Result, y: Result) => L10n }[] = [
  {
    cmp: (x, y) => caveats(x) - caveats(y),
    why: (x, y) => tl(`fewer caveats for you (${caveats(x)} vs ${caveats(y)})`, `senin için daha az uyarı var (${caveats(x)} uyarı, diğerinde ${caveats(y)})`),
  },
  {
    cmp: (x, y) => SETUP_RANK[x.agent.setup] - SETUP_RANK[y.agent.setup],
    why: () => tl('easier to set up', 'kurulumu daha kolay'),
  },
  {
    cmp: (x, y) => Math.floor(pushDays(x.agent) / 30) - Math.floor(pushDays(y.agent) / 30),
    why: (x, y) => tl(`updated more recently (${x.agent.lastPush} vs ${y.agent.lastPush})`, `daha yakın zamanda güncellendi (${x.agent.lastPush}, diğeri ${y.agent.lastPush})`),
  },
  {
    cmp: (x, y) => y.agent.stars - x.agent.stars,
    why: (x, y) => tl(`more widely used (${x.agent.stars.toLocaleString('en-US')} vs ${y.agent.stars.toLocaleString('en-US')} GitHub stars)`, `daha yaygın kullanılıyor (${x.agent.stars.toLocaleString('tr-TR')} GitHub yıldızı, diğerinde ${y.agent.stars.toLocaleString('tr-TR')})`),
  },
]

export function rank(list: Agent[], ans: Answers): Result[] {
  return list
    .map((a) => scoreAgent(a, ans))
    .sort((x, y) => {
      if (y.score !== x.score) return y.score - x.score
      for (const t of TIEBREAKERS) {
        const d = t.cmp(x, y)
        if (d) return d
      }
      return 0
    })
}

export function answeredCount(ans: Answers): number {
  return [ans.targets, ans.access, ans.autonomy, ans.providers, ans.infra, ans.budget, ans.experience, ans.extras ?? []].filter((x) => x.length > 0).length
}
