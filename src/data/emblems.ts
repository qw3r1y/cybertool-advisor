// A kanji emblem per agent, chosen from the name or what the agent does.
// Decorative only; screen readers skip it.
export const EMBLEM: Record<string, string> = {
  strix: '梟', // strix: owl
  shannon: '信', // information theory
  pentagi: '軍', // a team of agents
  pentestgpt: '問', // research and guided questions
  hexstrike: '撃', // strike
  cai: '研', // research framework
  artemis: '弓', // Artemis, the archer
  pentestagent: '士', // agent, warrior
  'pentest-swarm': '群', // swarm
  redamon: '赤', // red team
  neurosploit: '脳', // brain
  artex: '探', // explore
  decepticon: '偽', // deception
  cyberstrike: '雷', // strike, thunder
  'pentest-ai': '証', // proof
  xalgorix: '算', // algorithm
  luan1ao: '鳥', // bird
  darkmoon: '月', // moon
  'cyber-harness': '具', // tool harness
  vulnerator: '環', // the OODA loop
  'pentest-agents-suite': '衆', // a crowd of agents
  cairn: '石', // cairn: stacked stones
  raptor: '爪', // raptor: talon
  guardian: '守', // guard
  'pentest-copilot': '副', // co-pilot
  pentesterflow: '流', // flow
  hackingbuddygpt: '友', // buddy
  pentestcode: '碼', // code
  nebula: '星', // nebula
  airecon: '偵', // reconnaissance
  cain: '鎖', // chain
  redcell: '細', // cell
  redai: '検', // inspect
  apex: '頂', // apex
  deadend: '終', // dead end
  'cyber-autoagent': '機', // machine
  pwner: '網', // network
  watchtower: '塔', // tower
  blacksmith: '鍛', // forge
  antares: '宿', // star mansion
  adstrike: '城', // domain, castle
  hexestra: '卓', // workbench
  deepsec: '深', // deep
  'kali-pentest': '刃', // blade
  'claude-pentest': '査', // inspection
  'opencode-pentester': '開', // open
  communitytools: '輪', // circle, community
  'pentest-ai-agents': '隊', // squad
  ares: '戦', // war
  'agent-pentest-skills': '技', // skill
  'agentic-bug-hunter': '蟲', // bug
  'sapper-v2': '工', // sapper, engineer
  'open-kritt': '析', // analysis
  'burp-ai-agent': '拡', // extension
  't3mp3st': '嵐', // storm
  'clearwing': '翼', // wing
  'ctf-agent': '旗', // flag
  'numasec': '端', // terminal
  'mitsu': '蜜', // mitsu, honey
  'aida': '援', // aid
  'openhack': '解', // dissect
  'bugtraceai': '跡', // trace
  'nyxstrike': '夜', // nyx, night
  'aria-x': '歌', // aria
  'vigilo': '衛', // guard
  'vulnbot': '弱', // weakness
  'cochise': '酋', // chief
  'incalmo': '段', // stages
  'pentest-harness': '鞍', // harness
}

export const emblem = (id: string) => EMBLEM[id] ?? '侍'
