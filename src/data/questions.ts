import type { L10n } from './types'
import { EXTRAS, type Answers } from '../lib/score'

export interface Option {
  value: string
  label: L10n
  hint: L10n
  group?: L10n // options with a group are rendered under that heading
}

export interface Question {
  key: keyof Answers
  multi: boolean
  title: L10n
  why: L10n // why we ask: shown under the question so the user knows what it changes
  options: Option[]
  exclusive?: string[] // values that clear every other selection
  freeText?: boolean // also show an optional free-text field
}

const t = (en: string, tr: string): L10n => ({ en, tr })

export const questions: Question[] = [
  {
    key: 'targets',
    multi: true,
    title: t('What do you want to test?', 'Neyi test etmek istiyorsun?'),
    why: t(
      'Agents specialise. A web-app agent will not map an internal network, and most network agents ignore source code.',
      'Ajanlar uzmanlaşmıştır. Web uygulaması ajanı iç ağı haritalamaz, çoğu ağ ajanı da kaynak koda bakmaz.',
    ),
    options: [
      { value: 'web', label: t('Web application', 'Web uygulaması'), hint: t('A site or web app you reach in a browser.', 'Tarayıcıdan eriştiğin bir site veya web uygulaması.') },
      { value: 'api', label: t('API', 'API'), hint: t('REST or GraphQL endpoints, ideally with an OpenAPI or Postman file.', 'REST veya GraphQL uç noktaları; mümkünse OpenAPI veya Postman dosyasıyla.') },
      { value: 'source', label: t('Source code', 'Kaynak kod'), hint: t('A repository you can give the agent to read.', 'Ajana okuması için verebileceğin bir depo.') },
      { value: 'network', label: t('Network', 'Ağ'), hint: t('Hosts, services and ports on an IP range.', 'Bir IP aralığındaki host, servis ve portlar.') },
      { value: 'cloud', label: t('Cloud infrastructure', 'Bulut altyapısı'), hint: t('AWS, Azure or GCP accounts and their exposed services.', 'AWS, Azure veya GCP hesapları ve açık servisleri.') },
    ],
  },
  {
    key: 'access',
    multi: true,
    exclusive: ['unsure'],
    title: t('How much access do you have to the target?', 'Hedefe ne kadar erişimin var?'),
    why: t(
      'Some agents need the code to work at all. Others can only test from the outside.',
      'Bazı ajanlar kod olmadan hiç çalışmaz. Bazıları ise yalnızca dışarıdan test edebilir.',
    ),
    options: [
      { value: 'black', label: t('Black-box', 'Black-box'), hint: t('Only a URL or IP, like a real outside attacker.', 'Gerçek bir dış saldırgan gibi yalnızca URL veya IP.') },
      { value: 'white', label: t('White-box', 'White-box'), hint: t('Full source code, and usually a running copy too.', 'Tam kaynak kod, genelde çalışan bir kopyası da.') },
      { value: 'grey', label: t('Grey-box', 'Grey-box'), hint: t('Some inside knowledge: test accounts, docs or partial code.', 'Biraz iç bilgi: test hesapları, doküman veya kodun bir kısmı.') },
      { value: 'unsure', label: t('Not sure', 'Emin değilim'), hint: t('We will favour agents that work from the outside.', 'Dışarıdan çalışabilen ajanları öne çıkarırız.') },
    ],
  },
  {
    key: 'autonomy',
    multi: true,
    title: t('How hands-on do you want to be?', 'Ne kadar müdahil olmak istiyorsun?'),
    why: t(
      'Fully autonomous agents run exploits on their own. If the target is sensitive, approval steps matter more than speed.',
      'Tamamen otonom ajanlar istismarı kendi başına çalıştırır. Hedef hassassa onay adımları hızdan daha önemlidir.',
    ),
    options: [
      { value: 'full', label: t('Fully autonomous', 'Tamamen otonom'), hint: t('Point it at the target and read the report.', 'Hedefi göster, sonra raporu oku.') },
      { value: 'semi', label: t('Semi-autonomous', 'Yarı otonom'), hint: t('It works alone, but I want to steer it with instructions.', 'Kendi başına çalışsın ama talimatlarla yön vermek istiyorum.') },
      { value: 'hitl', label: t('Human-in-the-loop', 'Human-in-the-loop'), hint: t('I approve risky steps or work through it interactively.', 'Riskli adımları ben onaylarım ya da etkileşimli ilerlerim.') },
    ],
  },
  {
    key: 'providers',
    multi: true,
    exclusive: ['nokey'],
    title: t('Which LLM providers can you use?', 'Hangi LLM sağlayıcılarını kullanabilirsin?'),
    why: t(
      'Every agent here needs a model. Some only speak to one or two providers; a few run fully on local models. Pick everything you could use.',
      'Buradaki her ajanın bir modele ihtiyacı var. Bazıları yalnızca bir iki sağlayıcıyla çalışır; birkaçı tamamen yerel modelle çalışır. Kullanabileceğin her şeyi seç.',
    ),
    options: [
      { value: 'openai', label: t('OpenAI', 'OpenAI'), hint: t('GPT models through an API key.', 'API anahtarıyla GPT modelleri.'), group: t('Cloud APIs', 'Bulut API’leri') },
      { value: 'anthropic', label: t('Anthropic', 'Anthropic'), hint: t('Claude models through an API key.', 'API anahtarıyla Claude modelleri.'), group: t('Cloud APIs', 'Bulut API’leri') },
      { value: 'gemini', label: t('Google Gemini', 'Google Gemini'), hint: t('AI Studio or Vertex key.', 'AI Studio veya Vertex anahtarı.'), group: t('Cloud APIs', 'Bulut API’leri') },
      { value: 'deepseek', label: t('DeepSeek', 'DeepSeek'), hint: t('Low-cost hosted models.', 'Düşük maliyetli barındırılan modeller.'), group: t('Cloud APIs', 'Bulut API’leri') },
      { value: 'xai', label: t('xAI (Grok)', 'xAI (Grok)'), hint: t('Grok models.', 'Grok modelleri.'), group: t('Cloud APIs', 'Bulut API’leri') },
      { value: 'mistral', label: t('Mistral', 'Mistral'), hint: t('European hosted models.', 'Avrupa merkezli modeller.'), group: t('Cloud APIs', 'Bulut API’leri') },
      { value: 'qwen', label: t('Qwen', 'Qwen'), hint: t('Alibaba Cloud models.', 'Alibaba Cloud modelleri.'), group: t('Cloud APIs', 'Bulut API’leri') },
      { value: 'kimi', label: t('Kimi (Moonshot)', 'Kimi (Moonshot)'), hint: t('Moonshot AI models.', 'Moonshot AI modelleri.'), group: t('Cloud APIs', 'Bulut API’leri') },
      { value: 'groq', label: t('Groq', 'Groq'), hint: t('Very fast inference on open models.', 'Açık modellerde çok hızlı çıkarım.'), group: t('Cloud APIs', 'Bulut API’leri') },
      { value: 'together', label: t('Together AI', 'Together AI'), hint: t('Hosted Llama, Qwen, DeepSeek.', 'Barındırılan Llama, Qwen, DeepSeek.'), group: t('Cloud APIs', 'Bulut API’leri') },
      { value: 'subscription', label: t('Claude / ChatGPT subscription', 'Claude / ChatGPT aboneliği'), hint: t('A Pro or Plus plan instead of API credits.', 'API kredisi yerine Pro veya Plus planı.'), group: t('Subscriptions and gateways', 'Abonelik ve ağ geçitleri') },
      { value: 'openrouter', label: t('OpenRouter', 'OpenRouter'), hint: t('One key for hundreds of models.', 'Yüzlerce model için tek anahtar.'), group: t('Subscriptions and gateways', 'Abonelik ve ağ geçitleri') },
      { value: 'bedrock', label: t('AWS Bedrock', 'AWS Bedrock'), hint: t('Models inside your AWS account.', 'AWS hesabının içindeki modeller.'), group: t('Subscriptions and gateways', 'Abonelik ve ağ geçitleri') },
      { value: 'azure', label: t('Azure OpenAI', 'Azure OpenAI'), hint: t('OpenAI models inside Azure.', 'Azure içindeki OpenAI modelleri.'), group: t('Subscriptions and gateways', 'Abonelik ve ağ geçitleri') },
      { value: 'ollama', label: t('Ollama', 'Ollama'), hint: t('Easiest way to run models locally.', 'Yerelde model çalıştırmanın en kolay yolu.'), group: t('Local or self-hosted', 'Yerel veya kendi sunucun') },
      { value: 'lmstudio', label: t('LM Studio', 'LM Studio'), hint: t('Desktop app serving local models.', 'Yerel model sunan masaüstü uygulaması.'), group: t('Local or self-hosted', 'Yerel veya kendi sunucun') },
      { value: 'vllm', label: t('vLLM', 'vLLM'), hint: t('High-throughput server for your own GPU.', 'Kendi GPU’n için yüksek verimli sunucu.'), group: t('Local or self-hosted', 'Yerel veya kendi sunucun') },
      { value: 'nokey', label: t('No API key at all', 'Hiç API anahtarım yok'), hint: t('Only agents that run on a local model.', 'Yalnızca yerel modelle çalışan ajanlar.'), group: t('None', 'Hiçbiri') },
    ],
  },
  {
    key: 'infra',
    multi: true,
    title: t('Where will it run?', 'Nerede çalışacak?'),
    why: t(
      'Several agents need Docker, and a few document only Linux. Local models without a GPU are slow.',
      'Birçok ajan Docker ister, birkaçı yalnızca Linux’u dokümante eder. GPU’suz yerel modeller yavaştır.',
    ),
    options: [
      { value: 'kali', label: t('Kali Linux', 'Kali Linux'), hint: t('Security tools already installed.', 'Güvenlik araçları hazır kurulu.') },
      { value: 'linux', label: t('Ubuntu / Linux', 'Ubuntu / Linux'), hint: t('Any mainstream distribution.', 'Yaygın herhangi bir dağıtım.') },
      { value: 'windows', label: t('Windows', 'Windows'), hint: t('Native Windows, with or without WSL2.', 'Yerel Windows, WSL2 ile veya olmadan.') },
      { value: 'macos', label: t('macOS', 'macOS'), hint: t('Intel or Apple silicon.', 'Intel veya Apple silicon.') },
      { value: 'docker', label: t('Docker', 'Docker'), hint: t('Docker or Docker Desktop is installed.', 'Docker veya Docker Desktop kurulu.') },
      { value: 'vps', label: t('VPS / cloud server', 'VPS / bulut sunucu'), hint: t('A Linux server you control.', 'Kontrolündeki bir Linux sunucu.') },
      { value: 'gpu', label: t('GPU available', 'GPU var'), hint: t('Enough VRAM to run local models.', 'Yerel model çalıştıracak kadar VRAM.') },
      { value: 'cpu', label: t('CPU only', 'Yalnızca CPU'), hint: t('No usable GPU.', 'Kullanılabilir GPU yok.') },
    ],
  },
  {
    key: 'budget',
    multi: true,
    title: t('What can you spend?', 'Ne kadar harcayabilirsin?'),
    why: t(
      'Open-source agents are free to install, but model usage is usually the real cost of a scan.',
      'Açık kaynak ajanları kurmak ücretsizdir, ama bir taramanın asıl maliyeti genellikle model kullanımıdır.',
    ),
    options: [
      { value: 'free', label: t('Nothing at all', 'Hiçbir şey'), hint: t('Free software and a local model.', 'Ücretsiz yazılım ve yerel model.') },
      { value: 'oss', label: t('Open source only', 'Yalnızca açık kaynak'), hint: t('Code I can inspect and self-host.', 'İnceleyip kendim barındırabileceğim kod.') },
      { value: 'free-api', label: t('Free tool, pay for the API', 'Ücretsiz araç, API’ye öderim'), hint: t('I will pay per token.', 'Token başına öderim.') },
      { value: 'commercial', label: t('Commercial is fine', 'Ticari olabilir'), hint: t('Managed hosting or support is welcome.', 'Yönetilen barındırma veya destek olabilir.') },
      { value: 'unlimited', label: t('No limit', 'Sınır yok'), hint: t('Pick whatever works best.', 'En iyi çalışanı seç.') },
    ],
  },
  {
    key: 'experience',
    multi: true,
    title: t('How experienced are you with pentesting?', 'Pentest konusunda ne kadar deneyimlisin?'),
    why: t(
      'Some agents are one command; others mean building from source and wiring up databases.',
      'Bazı ajanlar tek komut; bazıları kaynaktan derleme ve veritabanı bağlama demek.',
    ),
    options: [
      { value: 'beginner', label: t('Beginner', 'Yeni başlıyorum'), hint: t('I am learning; labs and CTFs.', 'Öğreniyorum; lab’lar ve CTF’ler.') },
      { value: 'intermediate', label: t('Intermediate', 'Orta seviye'), hint: t('Comfortable with Docker and the terminal.', 'Docker ve terminal bana rahat.') },
      { value: 'advanced', label: t('Advanced', 'İleri seviye'), hint: t('I run my own tooling and infrastructure.', 'Kendi araçlarımı ve altyapımı yönetirim.') },
      { value: 'pro', label: t('Professional pentester', 'Profesyonel pentester'), hint: t('I do engagements for clients.', 'Müşteriler için test yapıyorum.') },
    ],
  },
  {
    key: 'extras',
    multi: true,
    freeText: true,
    title: t('Any must-have features?', 'Olmazsa olmaz bir özellik var mı?'),
    why: t(
      'These are what really separate the agents. Each pick raises the agents that document it; skip if none matter.',
      'Ajanları birbirinden asıl ayıran şeyler bunlar. Seçtiğin her özellik, onu dokümante eden ajanları öne çıkarır. Hiçbiri önemli değilse atla.',
    ),
    options: EXTRAS.map((e) => ({ value: e.key, label: e.label, hint: e.hint })),
  },
]
