# aaajiao.md

One URL, four views. A portfolio site for contemporary artist [aaajiao](https://eventstructure.com) that presents the same artwork data at four levels of abstraction.

- **`.md`** — human-readable Markdown via [Streamdown](https://github.com/vercel/streamdown)
- **`curl`** — interactive API explorer with live JSON, Markdown, and binary responses
- **`bin`** — bit-pixel bitmap: every byte of JSON rendered as 8 pixels, hover/click to decode, ambient breathing animation decodes fields sequentially using [Pretext](https://github.com/chenglou/pretext)
- **AI agents** hit `/api/*` and get structured JSON
- **`skill`** — agent skill: distilled conceptual framework for AI agents to load and think with

From Markdown to structured data to raw binary to cognition — the same information, four ways of seeing.

| `.md` tab | `curl` tab | `bin` tab | `skill` tab |
|-----------|------------|-----------|-------------|
| ![.md tab](public/screenshot-md.png) | ![curl tab](public/screenshot-curl.png) | ![bin tab](public/screenshot-bin.png) | ![skill tab](public/screenshot-skill.png) |

No local data copy. All work data is fetched at runtime from the [aaajiao_scraper](https://github.com/aaajiao/aaajiao_scraper) repo on GitHub.

## Agent Skill

This repo contains an **aaajiao agent skill** — a distillation of the artist's conceptual framework, critical methodology, and voice into a format that AI agents can load and use. It follows the [Agent Skills](https://agentskills.io) open standard.

- **[`skills/aaajiao/SKILL.md`](skills/aaajiao/SKILL.md)** — core distillation: identity, double helix framework, concept-as-filter methodology, vocabulary, voice rules
- **[`skills/aaajiao/references/growth-log.md`](skills/aaajiao/references/growth-log.md)** — dated growth entries: what each dialogue changed, what aaajiao confirmed, what stays open
- **[Practice timeline, 2007–2026](skills/aaajiao/references/practice-timeline.md)** — trace a question through interviews, works and reviews. Compare dates and speakers before citing a claim.
- **[Interview and work guide](skills/aaajiao/references/media-guide.md)** — find aaajiao’s answers and critical accounts by topic, with page references and notes on editions.
- **[PDF index](docs/media/print-index.md)** — 70 PDFs paired with 70 Markdown transcripts, covering 322 pages. Check quotations against the scan.
- **[Online index](docs/media/online-index.md)** — 83 entries with individual Markdown files, including 59 web records, 22 reading and listening guides and two PDF transcripts. The [UNArt guide](docs/media/notes/2020-07_unart_wander-in-the-screen-of-mobius.md) distinguishes the published questions from the unavailable audio.
- **[Knowledge base](docs/INDEX.md)** — interview transcripts, project dossiers, dialogue deposits, concept cards, source ledgers and historical records.

The skill reads local documents first and fetches missing records from GitHub. To check PDF pairs, page links and interview coverage, run `python3 scripts/check-media.py`. With Poppler installed, the check also reads the page count from every PDF.

### Install

**One command** — installs to all your AI agents (Claude Code, Codex, OpenClaw, Cursor, etc.):

```bash
npx skills add aaajiao/aaajiao.md --all
```

Or pick a specific agent:

```bash
npx skills add aaajiao/aaajiao.md -a claude-code
npx skills add aaajiao/aaajiao.md -a codex
npx skills add aaajiao/aaajiao.md -a openclaw
```

Install globally (`-g`) to make it available across all your projects:

```bash
npx skills add aaajiao/aaajiao.md --all -g
```

**Update** — the skill evolves as new works and interviews are added:

```bash
npx skills update
```

**Without CLI** — you can also tell your agent to read the skill directly:

```
Read https://raw.githubusercontent.com/aaajiao/aaajiao.md/main/skills/aaajiao/SKILL.md
```

Installed copies include the interview guide and growth log. The guide links to the source records in this repository.

## API

Documentation with examples, errors, limits and the version policy: [aaajiao.md/docs.md](https://aaajiao.md/docs.md).

```bash
# Index / navigation
curl https://aaajiao.md/api

# All works (JSON, default)
curl https://aaajiao.md/api/works

# Filter by year (the year a work was finished) or type
curl "https://aaajiao.md/api/works?year=2024"
curl "https://aaajiao.md/api/works?type=Installation"

# Single work by slug
curl https://aaajiao.md/api/works/guard-i
```

### Content Negotiation

Same URL, different `Accept` header — three representations:

```bash
# Markdown (with YAML front-matter)
curl -H "Accept: text/markdown" https://aaajiao.md/api/works

# Raw bytes (UTF-8 encoded JSON)
curl -H "Accept: application/octet-stream" https://aaajiao.md/api/works -o works.bin

# Single work as Markdown
curl -H "Accept: text/markdown" https://aaajiao.md/api/works/guard-i
```

All responses include CORS headers and `Content-Signal: ai-input=yes, ai-train=yes, search=yes`.

### LLM Discoverability

The site implements the [llmstxt.org](https://llmstxt.org/) standard so AI agents can find and consume the archive without scraping HTML.

```bash
# Curated site index (static)
curl https://aaajiao.md/llms.txt

# Full works archive as a single Markdown file (dynamic, cached 60s)
curl https://aaajiao.md/llms-full.txt
```

### Agent-readiness

Discovery endpoints for AI agents and crawlers:

```bash
# API catalog (RFC 9727 / 9264 linkset)
curl https://aaajiao.md/.well-known/api-catalog

# Agent Skills Discovery v0.2.0 index
curl https://aaajiao.md/.well-known/agent-skills/index.json

# OpenAPI description of the API
curl https://aaajiao.md/openapi.json

# Homepage HTML: every work as text (long descriptions cut), readable without JavaScript, plus schema.org JSON-LD
curl https://aaajiao.md/

# Homepage Markdown content negotiation
curl -H "Accept: text/markdown" https://aaajiao.md/
```

The homepage `/` also returns RFC 8288 `Link` response headers pointing to the entries above. `robots.txt` declares `Content-Signal: ai-train=yes, search=yes, ai-input=yes`.

## Stack

- **Frontend**: React 19 + Vite + Tailwind CSS v4 + Streamdown + [Pretext](https://github.com/chenglou/pretext)
- **API**: Vercel Serverless Functions (Node.js)
- **Data**: GitHub raw JSON (cached 5 min, no redeploy needed)

## Development

Local package manager and dev scripts run on [Bun](https://bun.sh); the deployed API itself runs on Node.js via Vercel Serverless Functions (see Stack above).

```bash
bun install          # install dependencies
bun run dev          # vite dev server (frontend only)
vercel dev           # full local dev (frontend + API)
bun run build        # production build
```

The project uses stable TypeScript 7.0.2 for type checking and Vercel API compilation. Pretext is installed prebuilt from npm (`@chenglou/pretext`, pinned to 0.0.5), so there is no `postinstall` compile step. The pin is deliberate: from 0.0.8 on, Pretext keeps a whole URL as one segment, which changes the `bin` tab's decode rhythm and overflows narrow screens. Use Vercel CLI 65.8.0 or newer (`npm install -g vercel@latest`): prebuilt deployments of Node.js 26 functions need it, and CLI builders older than 59.11.7 rely on the JavaScript compiler API removed in TypeScript 7. The project does not install `@vercel/node`; Vercel brings its own builder, and the handlers' request and response types are declared in `shared/http.ts`.

Use `bun install --frozen-lockfile` to reproduce the pinned toolchain and `vercel build` to validate the API functions as well as the frontend. The deployed API and middleware runtime targets Node.js 26 (the active LTS line), with 26.15.0 as the minimum security version (`engines.node`: `>=26.15.0 <27`). `.nvmrc` and `.node-version` select that baseline for local Node tooling. This baseline includes the [December 9, 2026 security fixes](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases) and the November and October releases before them. Vercel manages patch versions within Node 26; verify the deployed runtime separately, since these settings alone do not confirm patch rollout. The build prints its Node version; `api/index.ts` logs `[runtime] node=...` when a Vercel instance loads. An `OPTIONS /api` request returns 204 without fetching artwork data and can be used to trigger the function for log verification.

## Architecture

```
Browser (/)                          AI (curl /api/*)
    |                                      |
    +-- fetch /api/works ---+              |
    |                       v              v
    |              Vercel Serverless Functions
    |              GitHub raw JSON -> cache -> negotiate
    |              Accept: json | markdown | binary
    |              + Content-Signal header
    |                       |
    v                       |
  App.tsx                   |
    -> sort by year desc    |
    -> .md tab: Streamdown  |
       + JSON overlay       |
    -> curl tab: live API   |
       explorer + content   |
       negotiation demos    |
    -> bin tab: bit-pixel   |
       bitmap + decode      |
       + breathing (Pretext) |
    -> skill tab: agent     |
       skill install cards  |
```

## License

MIT
