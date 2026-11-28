// Data model for the AI pentest agent database.
// Rule: never invent a specification. Anything not stated by the project's own
// README, docs or official site is `null` and rendered as "Unknown".

export type Lang = 'en' | 'tr'
export type L10n = { en: string; tr: string }

export type Autonomy = 'full' | 'semi' | 'assisted'
export type Access = 'black' | 'white' | 'grey'
export type Target = 'web' | 'api' | 'source' | 'network' | 'cloud' | 'ctf' | 'llm' | 'mobile' | 'ad'
export type Provider =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'deepseek'
  | 'openrouter'
  | 'bedrock'
  | 'xai'
  | 'azure'
  | 'mistral'
  | 'groq'
  | 'together'
  | 'qwen'
  | 'kimi'
  | 'glm'
  | 'ollama'
  | 'lmstudio'
  | 'vllm'
  | 'openai-compatible'
  | 'litellm'
  | 'mcp-client'
  | 'subscription'
export type Platform = 'linux' | 'macos' | 'windows' | 'wsl2' | 'kali' | 'docker'
export type Maintenance = 'active' | 'slowing' | 'archived'
export type Level = 'low' | 'medium' | 'high'
export type Docker = 'required' | 'optional' | 'none'

export type Classification =
  | 'fully-autonomous'
  | 'semi-autonomous'
  | 'ai-assisted'
  | 'multi-agent'
  | 'black-box'
  | 'white-box'
  | 'grey-box'
  | 'web'
  | 'api'
  | 'network'
  | 'cloud'
  | 'source-aware'
  | 'vuln-discovery'
  | 'exploit-validation'
  | 'auto-reporting'

export interface Resources {
  cpu: string | null
  ram: string | null
  disk: string | null
  ramGb: number | null // minimum RAM in GB, used for scoring; null when not stated
}

export interface Agent {
  id: string
  name: string
  tagline: L10n
  website: string | null
  repo: string
  openSource: boolean
  hasCommercialTier: boolean
  license: string | null
  pricing: L10n
  architecture: L10n
  language: string | null
  classification: Classification[]
  autonomy: Autonomy
  multiAgent: boolean | null
  access: Access[]
  targets: Target[]
  providers: Provider[]
  providerNote: L10n | null
  apiKeyRequired: boolean // false only when a no-key (local model) path is documented
  localLlm: boolean | null
  docker: Docker
  platforms: Platform[]
  resources: Resources | null
  setup: Level // assessment derived from documented prerequisites
  setupWhy: L10n
  maintenance: Maintenance
  latestRelease: { tag: string; date: string } | null
  lastPush: string
  stars: number
  exploitation: boolean | null
  validation: L10n | null
  poc: boolean | null
  reporting: string[] | null
  human: L10n
  vulnClasses: string[] | null
  strengths: L10n[]
  limitations: L10n[]
  differentiator: L10n
  install: string | null
  installNote: L10n | null
  sources: string[]
  lastVerified: string
}
