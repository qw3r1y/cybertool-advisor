// Prints the review-queue issue body (Markdown) from src/data/candidates.json.
import { readFileSync } from 'node:fs'

const { updatedAt, items } = JSON.parse(readFileSync(new URL('../src/data/candidates.json', import.meta.url), 'utf8'))
const lines = [
  `Possible new AI pentest agents found on GitHub (updated ${updatedAt}). None of these are in the catalogue yet.`,
  '',
  'For each candidate, read its README and decide:',
  '- **Add**: it genuinely performs AI-assisted or autonomous pentesting. Add an entry to `src/data/agents.ts` using only facts from its own sources.',
  '- **Skip**: list it in `src/data/candidates-ignore.json` with a short reason, so it stops appearing here.',
  '',
  '| Stars | Repository | Last push | First seen | Description |',
  '|---:|---|---|---|---|',
  ...items.map((c) => `| ${c.stars} | [${c.repo}](${c.url}) | ${c.pushedAt} | ${c.firstSeen} | ${c.description.replace(/\|/g, '\|')} |`),
]
console.log(lines.join('\n'))
