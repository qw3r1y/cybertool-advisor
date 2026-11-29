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
}

export const emblem = (id: string) => EMBLEM[id] ?? '侍'
