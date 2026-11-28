import { emptyAnswers, type Answers } from '../lib/score'
import type { L10n } from './types'

export type ScenarioGroup = 'role' | 'surface' | 'limit'

export interface Scenario {
  id: string
  group: ScenarioGroup
  kanji: string
  title: L10n
  who: L10n
  why: L10n
  answers: Answers
}

const t = (en: string, tr: string): L10n => ({ en, tr })
const A = (a: Partial<Answers>): Answers => ({ ...emptyAnswers, ...a })

// Each scenario is just a preset set of answers; the ranking itself comes from
// the same scoring rules as the questionnaire.
export const scenarios: Scenario[] = [
  {
    id: 'bugbounty',
    group: 'role',
    kanji: '賞',
    title: t('Bug bounty', 'Bug bounty'),
    who: t('You hunt on public programmes from the outside.', 'Halka açık programlarda dışarıdan av yapıyorsun.'),
    why: t('Black-box web and API testing, proof for every finding, reports you can submit.', 'Black-box web ve API testi, her bulgu için kanıt, gönderilebilir rapor.'),
    answers: A({ targets: ['web', 'api'], access: ['black'], autonomy: ['full', 'semi'], providers: ['anthropic', 'openai', 'openrouter'], budget: ['free-api'], experience: ['advanced'], extras: ['verified', 'reports'] }),
  },
  {
    id: 'ctf',
    group: 'role',
    kanji: '習',
    title: t('CTF and learning', 'CTF ve öğrenme'),
    who: t('You are learning on labs, HTB or TryHackMe.', 'Lab’larda, HTB’de veya TryHackMe’de öğreniyorsun.'),
    why: t('Guided or interactive modes, cheap or local models, easy setup.', 'Rehberli veya etkileşimli modlar, ucuz ya da yerel model, kolay kurulum.'),
    answers: A({ targets: ['web', 'network'], access: ['black'], autonomy: ['hitl', 'semi'], providers: ['deepseek', 'ollama'], budget: ['free', 'free-api'], experience: ['beginner'], extras: ['ctf'] }),
  },
  {
    id: 'enterprise',
    group: 'role',
    kanji: '城',
    title: t('Client or internal pentest', 'Müşteri veya kurum içi pentest'),
    who: t('You test systems you are authorised for, with a report at the end.', 'Yetkili olduğun sistemleri test ediyor, sonunda rapor teslim ediyorsun.'),
    why: t('Web, API and network scope; you approve risky steps; client-ready output.', 'Web, API ve ağ kapsamı; riskli adımları sen onaylarsın; müşteriye hazır çıktı.'),
    answers: A({ targets: ['web', 'api', 'network'], access: ['grey', 'black'], autonomy: ['hitl', 'semi'], providers: ['anthropic', 'openai', 'bedrock'], infra: ['linux', 'docker'], budget: ['commercial'], experience: ['pro'], extras: ['approvals', 'reports', 'verified'] }),
  },
  {
    id: 'cicd',
    group: 'role',
    kanji: '流',
    title: t('Developer and CI/CD', 'Geliştirici ve CI/CD'),
    who: t('You own the code and want every pull request tested.', 'Kod senin; her pull request’in test edilmesini istiyorsun.'),
    why: t('Reads source, runs in the pipeline, opens fix pull requests.', 'Kaynak kodu okur, pipeline’da çalışır, düzeltme PR’ı açar.'),
    answers: A({ targets: ['source', 'web', 'api'], access: ['white'], autonomy: ['full'], providers: ['anthropic', 'openai'], infra: ['docker', 'linux'], budget: ['free-api'], experience: ['intermediate'], extras: ['cicd', 'autofix', 'verified'] }),
  },
  {
    id: 'offline',
    group: 'limit',
    kanji: '密',
    title: t('Fully offline', 'Tamamen çevrimdışı'),
    who: t('Target data must never leave your machine.', 'Hedef verisi makinenden asla çıkmamalı.'),
    why: t('Local models only, no API key, self-hosted.', 'Sadece yerel model, API anahtarı yok, kendi sunucunda.'),
    answers: A({ targets: ['web', 'network'], access: ['black'], providers: ['nokey'], infra: ['linux', 'docker', 'gpu'], budget: ['free'], extras: ['offline'] }),
  },
  {
    id: 'windows',
    group: 'limit',
    kanji: '窓',
    title: t('Quick start on Windows', 'Windows’ta hızlı başlangıç'),
    who: t('You are on a Windows laptop and want something running today.', 'Windows dizüstündesin ve bugün bir şey çalıştırmak istiyorsun.'),
    why: t('Native Windows support or Docker Desktop, easy setup, one cloud key.', 'Yerel Windows desteği veya Docker Desktop, kolay kurulum, tek bulut anahtarı.'),
    answers: A({ targets: ['web'], access: ['black'], autonomy: ['semi', 'full'], providers: ['anthropic', 'openai', 'deepseek'], infra: ['windows', 'docker'], budget: ['free-api'], experience: ['beginner', 'intermediate'] }),
  },
  {
    id: 'zero',
    group: 'limit',
    kanji: '零',
    title: t('Zero budget', 'Sıfır bütçe'),
    who: t('You cannot pay for software or tokens.', 'Yazılıma da token’a da para ödeyemiyorsun.'),
    why: t('Open source plus a local model; slower, but costs nothing.', 'Açık kaynak ve yerel model; daha yavaş ama maliyeti sıfır.'),
    answers: A({ targets: ['web'], access: ['black'], providers: ['ollama', 'nokey'], infra: ['linux', 'docker', 'cpu'], budget: ['free'], experience: ['intermediate'] }),
  },
  {
    id: 'api',
    group: 'surface',
    kanji: '門',
    title: t('API security', 'API güvenliği'),
    who: t('Your attack surface is REST or GraphQL endpoints.', 'Saldırı yüzeyin REST veya GraphQL uç noktaları.'),
    why: t('Tests every endpoint from a spec; checks object and function-level authorisation.', 'Tanımdaki her uç noktayı test eder; nesne ve fonksiyon seviyesinde yetkilendirmeyi kontrol eder.'),
    answers: A({ targets: ['api'], access: ['black', 'grey'], autonomy: ['full', 'semi'], providers: ['anthropic', 'openai', 'openrouter'], budget: ['free-api'], extras: ['verified', 'graphql'] }),
  },
  {
    id: 'source',
    group: 'surface',
    kanji: '典',
    title: t('Source code audit', 'Kaynak kod denetimi'),
    who: t('You have the repository and want exploitable bugs, not lint noise.', 'Depo elinde; lint gürültüsü değil, istismar edilebilir hata istiyorsun.'),
    why: t('White-box agents that read the code and prove findings against a running copy.', 'Kodu okuyup bulguları çalışan bir kopyada kanıtlayan white-box ajanlar.'),
    answers: A({ targets: ['source', 'web'], access: ['white', 'grey'], autonomy: ['full'], providers: ['anthropic', 'openai'], budget: ['free-api'], extras: ['verified', 'reports'] }),
  },
  {
    id: 'network',
    group: 'surface',
    kanji: '網',
    title: t('Internal network and AD', 'İç ağ ve Active Directory'),
    who: t('You are inside the perimeter with an IP range in scope.', 'Çevrenin içindesin, kapsamda bir IP aralığı var.'),
    why: t('Host and service discovery, Active Directory paths, long autonomous runs.', 'Host ve servis keşfi, Active Directory yolları, uzun otonom çalışmalar.'),
    answers: A({ targets: ['network'], access: ['black', 'grey'], autonomy: ['full', 'semi'], providers: ['anthropic', 'openai', 'openrouter'], infra: ['kali', 'linux'], budget: ['free-api'], experience: ['advanced'], extras: ['ad'] }),
  },
  {
    id: 'cloud',
    group: 'surface',
    kanji: '雲',
    title: t('Cloud infrastructure', 'Bulut altyapısı'),
    who: t('Your assets live in AWS, Azure or GCP.', 'Varlıkların AWS, Azure veya GCP’de.'),
    why: t('Agents that document cloud as a target. Few do, so expect a short list.', 'Bulutu hedef olarak dokümante eden ajanlar. Az sayıda olduğu için liste kısa.'),
    answers: A({ targets: ['cloud', 'network'], access: ['grey', 'black'], autonomy: ['semi', 'full'], providers: ['anthropic', 'openai', 'bedrock'], budget: ['free-api', 'commercial'], experience: ['advanced'] }),
  },
  {
    id: 'llmapps',
    group: 'surface',
    kanji: '言',
    title: t('LLM and chatbot apps', 'LLM ve chatbot uygulamaları'),
    who: t('You ship an app built on a language model.', 'Dil modeli üzerine kurulu bir uygulama yayınlıyorsun.'),
    why: t('Prompt injection and jailbreak testing alongside the usual web checks.', 'Olağan web kontrollerinin yanında prompt injection ve jailbreak testi.'),
    answers: A({ targets: ['web', 'api'], access: ['black', 'grey'], autonomy: ['full', 'semi'], providers: ['anthropic', 'openai'], budget: ['free-api'], extras: ['llmapps'] }),
  },
]

export const SCENARIO_GROUPS: { id: ScenarioGroup; kanji: string; title: L10n }[] = [
  { id: 'role', kanji: '人', title: t('By role', 'Kim için') },
  { id: 'surface', kanji: '的', title: t('By attack surface', 'Saldırı yüzeyine göre') },
  { id: 'limit', kanji: '制', title: t('By constraint', 'Kısıta göre') },
]
