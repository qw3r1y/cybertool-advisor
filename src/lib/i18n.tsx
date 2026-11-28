import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { L10n, Lang } from '../data/types'

const strings = {
  appName: { en: 'CyberTool Advisor', tr: 'CyberTool Advisor' },
  appScope: { en: 'AI pentest agents only', tr: 'Yalnızca AI pentest ajanları' },
  navAdvisor: { en: 'Find an agent', tr: 'Ajan bul' },
  navScenarios: { en: 'Scenarios', tr: 'Senaryolar' },
  navCatalog: { en: 'Catalog', tr: 'Katalog' },
  navCompare: { en: 'Compare', tr: 'Karşılaştır' },
  navEnv: { en: 'My environment', tr: 'Ortamım' },
  verifiedOn: { en: 'Data verified', tr: 'Veri doğrulama' },
  unknown: { en: 'Unknown', tr: 'Bilinmiyor' },
  yes: { en: 'Yes', tr: 'Evet' },
  no: { en: 'No', tr: 'Hayır' },
  back: { en: 'Back', tr: 'Geri' },
  next: { en: 'Next', tr: 'İleri' },
  skip: { en: 'Skip', tr: 'Atla' },
  seeResults: { en: 'See recommendations', tr: 'Önerileri gör' },
  startOver: { en: 'Start over', tr: 'Baştan başla' },
  editAnswers: { en: 'Edit answers', tr: 'Cevapları düzenle' },
  pickMany: { en: 'Pick all that apply', tr: 'Uyanların hepsini seç' },
  pickOne: { en: 'Pick one', tr: 'Birini seç' },
  question: { en: 'Question', tr: 'Soru' },
  of: { en: 'of', tr: '/' },
  liveRanking: { en: 'Live ranking', tr: 'Canlı sıralama' },
  liveRankingHint: { en: 'Updates with every answer.', tr: 'Her cevapta güncellenir.' },
  match: { en: 'match', tr: 'uyum' },
  cappedBecause: { en: 'Capped because', tr: 'Puan sınırlandı, çünkü' },
  whyMatch: { en: 'Why it fits', tr: 'Neden uygun' },
  watchOut: { en: 'Watch out for', tr: 'Dikkat' },
  strengths: { en: 'Strongest capabilities', tr: 'Güçlü yanları' },
  weaknesses: { en: 'Weaknesses and limitations', tr: 'Zayıf yanları ve sınırlamalar' },
  different: { en: 'What sets it apart', tr: 'Farkı ne' },
  infraNeeded: { en: 'Required infrastructure', tr: 'Gereken altyapı' },
  llmCompat: { en: 'LLM compatibility', tr: 'LLM uyumluluğu' },
  costs: { en: 'Expected costs', tr: 'Beklenen maliyet' },
  installDiff: { en: 'Installation difficulty', tr: 'Kurulum zorluğu' },
  whyNot: { en: 'Why not the alternatives?', tr: 'Neden diğerleri değil?' },
  whyNotHint: { en: 'The main reasons each remaining agent scored lower for you.', tr: 'Kalan her ajanın senin için neden daha düşük puan aldığının ana nedenleri.' },
  details: { en: 'Full profile', tr: 'Tam profil' },
  addCompare: { en: 'Add to compare', tr: 'Karşılaştırmaya ekle' },
  inCompare: { en: 'In compare', tr: 'Karşılaştırmada' },
  compareFull: { en: 'Compare holds five agents', tr: 'Karşılaştırma en fazla beş ajan alır' },
  close: { en: 'Close', tr: 'Kapat' },
  setupLow: { en: 'Easy', tr: 'Kolay' },
  setupMedium: { en: 'Moderate', tr: 'Orta' },
  setupHigh: { en: 'Demanding', tr: 'Zahmetli' },
  autonomyFull: { en: 'Fully autonomous', tr: 'Tamamen otonom' },
  autonomySemi: { en: 'Semi-autonomous', tr: 'Yarı otonom' },
  autonomyAssisted: { en: 'AI-assisted', tr: 'AI destekli' },
  maintActive: { en: 'Active', tr: 'Aktif' },
  maintSlowing: { en: 'Slowing', tr: 'Yavaşladı' },
  maintArchived: { en: 'Archived', tr: 'Arşivlendi' },
  catalogTitle: { en: 'AI pentest agents', tr: 'AI pentest ajanları' },
  catalogLead: {
    en: 'Every entry was checked against its own repository. Fields a project does not document are marked unknown, never guessed.',
    tr: 'Her kayıt kendi deposundan kontrol edildi. Projenin dokümante etmediği alanlar tahmin edilmez, bilinmiyor olarak işaretlenir.',
  },
  search: { en: 'Search by name or capability', tr: 'İsim veya yeteneğe göre ara' },
  filterBy: { en: 'Filter', tr: 'Filtre' },
  clearFilters: { en: 'Clear filters', tr: 'Filtreleri temizle' },
  noResults: { en: 'No agent matches every filter. Remove one to widen the list.', tr: 'Tüm filtrelere uyan ajan yok. Listeyi genişletmek için birini kaldır.' },
  stars: { en: 'stars', tr: 'yıldız' },
  compareTitle: { en: 'Compare agents', tr: 'Ajanları karşılaştır' },
  compareLead: { en: 'Pick up to five. Rows where the agents differ are highlighted; turn on "Differences only" to hide the rest.', tr: 'En fazla beş tane seç. Ajanların farklılaştığı satırlar vurgulanır; geri kalanı gizlemek için "Yalnızca farklar"ı aç.' },
  diffOnly: { en: 'Differences only', tr: 'Yalnızca farklar' },
  compareEmpty: { en: 'Add at least two agents to start comparing.', tr: 'Karşılaştırmaya başlamak için en az iki ajan ekle.' },
  remove: { en: 'Remove', tr: 'Çıkar' },
  envTitle: { en: 'Which agent should I install?', tr: 'Hangi ajanı kurmalıyım?' },
  envLead: {
    en: 'Describe the machine you will run it on. You get a pass, warn or block for every agent on each requirement, and an install command for the best fit.',
    tr: 'Çalıştıracağın makineyi anlat. Her ajan için her gereksinimde geçti, uyarı veya engel sonucu ve en uygun olanın kurulum komutunu alırsın.',
  },
  envOs: { en: 'Operating system', tr: 'İşletim sistemi' },
  envRam: { en: 'Memory', tr: 'Bellek' },
  envGpu: { en: 'GPU for local models', tr: 'Yerel model için GPU' },
  envDocker: { en: 'Docker installed', tr: 'Docker kurulu' },
  envKeys: { en: 'LLM access you have', tr: 'Sahip olduğun LLM erişimi' },
  envBudget: { en: 'Budget', tr: 'Bütçe' },
  envBest: { en: 'Install this first', tr: 'Önce bunu kur' },
  envInstall: { en: 'Install command from the official README', tr: 'Resmi README’deki kurulum komutu' },
  envNoCommand: { en: 'The README walks through an interactive setup instead of a single command.', tr: 'README tek komut yerine etkileşimli bir kurulum anlatıyor.' },
  envReport: { en: 'Compatibility report', tr: 'Uyumluluk raporu' },
  copy: { en: 'Copy', tr: 'Kopyala' },
  copied: { en: 'Copied', tr: 'Kopyalandı' },
  reviewScript: { en: 'Review any script before piping it into a shell.', tr: 'Bir script’i shell’e aktarmadan önce incele.' },
  colOs: { en: 'OS', tr: 'OS' },
  colDocker: { en: 'Docker', tr: 'Docker' },
  colRam: { en: 'RAM', tr: 'RAM' },
  colLlm: { en: 'LLM', tr: 'LLM' },
  colBudget: { en: 'Budget', tr: 'Bütçe' },
  colScore: { en: 'Fit', tr: 'Uyum' },
  sources: { en: 'Sources', tr: 'Kaynaklar' },
  lastVerified: { en: 'Last verified', tr: 'Son doğrulama' },
  scoringNote: {
    en: 'Scores come from fixed, visible rules. Notes are matched by keyword, not by an AI model.',
    tr: 'Puanlar sabit ve görünür kurallardan gelir. Notlar bir AI modeliyle değil, anahtar kelimeyle eşleştirilir.',
  },
  emptyLive: { en: 'Answer the first question to see how the agents line up.', tr: 'Ajanların nasıl sıralandığını görmek için ilk soruyu cevapla.' },
  authorized: {
    en: 'These agents run real exploits. Use them only on systems you own or have written permission to test.',
    tr: 'Bu ajanlar gerçek istismar çalıştırır. Yalnızca sahibi olduğun veya yazılı test izni aldığın sistemlerde kullan.',
  },
} satisfies Record<string, L10n>

export type StringKey = keyof typeof strings

interface Ctx {
  lang: Lang
  setLang: (l: Lang) => void
  t: (k: StringKey) => string
  l: (v: L10n | null | undefined) => string
}

const LangCtx = createContext<Ctx | null>(null)

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('cta-lang') as Lang) || (navigator.language.startsWith('tr') ? 'tr' : 'en'))
  useEffect(() => {
    localStorage.setItem('cta-lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  const value: Ctx = {
    lang,
    setLang,
    t: (k) => strings[k][lang],
    l: (v) => (v ? v[lang] : strings.unknown[lang]),
  }
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLang() {
  const c = useContext(LangCtx)
  if (!c) throw new Error('useLang outside LangProvider')
  return c
}
