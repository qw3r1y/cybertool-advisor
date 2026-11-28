# CyberTool Advisor

A focused advisor for **AI-powered penetration testing agents only**. It does not list traditional
scanners or standalone tools (Burp, ZAP, Nuclei, Nmap, Metasploit and so on).

**Live:** https://qw3r1y.github.io/cybertool-advisor/

Every push to `main` builds the site and deploys it to GitHub Pages through `.github/workflows/deploy.yml`.

## Run

```
npm install
npm run dev
```

## Features

- **Find an agent:** 8 multi-select questions with a live ranking; results as a top-3 podium with a grouped detail panel and explained alternatives.
- **Scenarios:** 12 ready-made situations (bug bounty, CTF, API, source audit, AD, cloud, offline, zero budget…) ranked with the same rules.
- **Catalog:** card and sortable table views, dropdown filters (target, how it works, runs on, LLM provider).
- **Compare:** up to five agents, quick sets, a plain-language summary of key differences and a grouped visual table.
- **My environment:** a machine card (OS, RAM, GPU, Docker, LLM access, budget) that sorts agents into ready / caveats / blocked.
- **Search:** Ctrl+K or `/` from any page.
- **Fresh stats:** `.github/workflows/update-stats.yml` refreshes stars, releases, last push and archived status every Monday into `src/data/live.json`. Hand-verified specs are never changed automatically.

## Structure

| Path | What it holds |
|---|---|
| `src/data/agents.ts` | The agent database. Each entry was checked against its own README and repo metadata on `lastVerified`. Anything not documented is `null` and shows as "Unknown". |
| `src/data/types.ts` | Data model and classification dimensions. |
| `src/data/questions.ts` | The 8-question advisor, TR/EN, with a "why we ask" line per question. |
| `src/lib/score.ts` | Rule-based scoring. Every point gained or lost produces a readable reason; hard blockers cap a score at 35. |
| `src/lib/i18n.tsx` | TR/EN strings and the language switch. |
| `src/data/scenarios.ts` | Scenario presets (answers only; ranking uses the normal scoring). |
| `src/data/live.json` | Weekly GitHub stats, written by `scripts/update-stats.mjs`. |
| `src/components/` | Advisor (questions + live ranking), Results, Catalog, Compare (up to 5), Environment report, Agent profile. |

## Adding an agent

1. Add an entry to `src/data/agents.ts`, using only facts from the project's own sources, and list those sources.
2. Set `lastVerified` to the day you checked.
3. Only add projects that genuinely perform AI-assisted or autonomous pentesting; coding assistants and generic LLMs do not belong here.
