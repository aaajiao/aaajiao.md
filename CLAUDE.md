# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Portfolio website and agent skill for contemporary artist aaajiao. Two components:

### Website (aaajiao.md)
One URL, four views of the same data:
- **`.md` tab** — Markdown rendered via Streamdown (human-readable)
- **`curl` tab** — interactive API explorer (structured JSON, Markdown, and binary examples)
- **`bin` tab** — bit-pixel bitmap visualization with breathing decode animation (Pretext sequential bit→text reflow)
- **`skill` tab** — agent skill install/quick-start cards (`npx skills add`, direct SKILL.md read, knowledge base overview)
- **AI agents** hit `/api/*` endpoints and get raw JSON

The homepage's HTML holds every work as text, with long descriptions cut, so an agent that does not run JavaScript reads the same works (`api/home.ts`). The requirements this follows are at [agentready.org](https://www.agentready.org).

The view is kept in the URL fragment, so the site is still one URL: `#curl`, `#bin` and `#skill` open that view, `#2019` opens the `.md` view at the heading of 2019, `#guard-i` at that work (the slug `/api/works/guard-i` takes), and no fragment is the `.md` view from the top.

The API supports HTTP content negotiation — the same URL returns JSON, Markdown, or raw bytes depending on the `Accept` header. A `Content-Signal` header declares data usage rights (`ai-input=yes, ai-train=yes, search=yes`).

### Agent Skill (`skills/aaajiao/`)
A distillation of aaajiao's conceptual framework into the [Agent Skills](https://agentskills.io) standard. `SKILL.md` contains the core identity, methodology, and voice rules. Dated growth entries live in `skills/aaajiao/references/growth-log.md`. Reference documents live in `docs/` — interviews, project dossiers, dialogue deposits, concept cards, source ledgers, media coverage (59 web records, 22 notes and 70 PDFs with paginated Markdown), and an archive of superseded documents. The skill reads `docs/` via GitHub raw URLs so external users can access them without cloning the repo.

All work data is fetched from GitHub (`aaajiao/aaajiao_scraper` repo → `aaajiao_works.json`) with in-memory caching and ETag-based conditional requests.

## Commands

```bash
bun install          # install dependencies
bun run dev          # Vite dev server (frontend only, no API)
vercel dev           # full local dev (frontend + serverless API functions)
bun run build        # tsc + vite build → dist/
```

No test runner or linter is configured.

Use Node.js 26.15.0 or newer within 26.x for Node tooling and Vercel functions; `.nvmrc`, `.node-version`, and `engines.node` define this security baseline. Bun remains the package manager. Do not change global runtimes during repository maintenance. Vercel manages deployed patch versions, so verify deployment separately.

Dependency updates: `.github/dependabot.yml` asks Dependabot for weekly Bun updates (minor and patch grouped, majors and TypeScript one by one). `@chenglou/pretext` is ignored there on purpose — see Gotchas — and so are major versions of `@types/node`, which follow the Node baseline. GitHub's dependency graph does not read `bun.lock`, so Dependabot alerts stay empty; run `bun audit` to check advisories (it reports none since `@vercel/node` was removed).

## Architecture

```
Browser (/)                          AI (curl /api/*)
    │                                      │
    ├─ fetch /api/works ──────┐            │
    │                         ▼            ▼
    │              Vercel Serverless Functions (api/)
    │              fetchWorks() — in-memory cache
    │              ├─ <60s: return cached
    │              └─ ≥60s: ETag conditional fetch
    │                  ├─ 304: reuse cache
    │                  └─ 200: update cache
    │                         │
    │              negotiateFormat(Accept header)
    │              ├─ application/json → JSON
    │              ├─ text/markdown → Markdown + front-matter
    │              └─ application/octet-stream → raw bytes
    │              + Content-Signal header on all responses
    │                         │
    ▼                         │
App.tsx                       │
  → sort works by year desc   │
  → SiteHeader: .md / curl /  │
    bin / skill tab switch    │
    + theme                   │
  → .md tab: Streamdown +     │
    JSON overlay + download   │
    (static import, default)  │
  → curl / bin / skill tabs:  │
    React.lazy + Suspense     │
  → curl tab: interactive     │
    API explorer + content    │
    negotiation examples      │
  → bin tab: bit-pixel bitmap │
    + hover/click decode      │
    + breathing decode (Pretext│
      sequential bit→text)    │
  → skill tab: agent skill    │
    install/quick-start cards │
```

**Data flow**: `GitHub raw URL → fetchWorks() (cached) → api/works/ → negotiateFormat(Accept) → JSON / Markdown / bytes → App.tsx (sort) → .md tab (Portfolio chunks + Streamdown) or curl tab (live API responses + negotiation demos) or bin tab (binary bitmap) or skill tab (agent skill install cards)`

### Frontend (`src/`)

- `App.tsx` — fetches `/api/works`, sorts works newest-first, takes the active view, year and work from `useRoute` (the URL fragment), builds the year index, manages the theme, passes `Work[]` to active tab inside `<main>`. A navigation without a year or a known work scrolls to the top; those two are scrolled to by `Portfolio`. `curl`/`bin`/`skill` are `React.lazy()`-loaded behind a single `Suspense` (`MdTab` stays a static import as the default tab). A failed fetch shows the error with a `retry` button that runs the fetch again
- `components/SiteHeader.tsx` — site title, `ViewTabs`, theme toggle button. Watches itself with an IntersectionObserver and shows `PinnedBar` once no part of the header is on screen; when the bar hides while it holds the keyboard focus (back to top, a tab switch), focus moves to the active tab in the header
- `components/ViewTabs.tsx` — the `.md`/`curl`/`bin`/`skill` switcher, used by the header and the pinned bar. The tabs are links (`href="#curl"` …; the active one carries `aria-current="page"`): a plain click switches in place, a modified click opens the view in a new tab. Exports `isPlainClick`
- `components/PinnedBar.tsx` — the `position: fixed` bar that replaces the header after it scrolls away: wordmark (back to top), `ViewTabs`, a `<select>` showing the year being read that jumps to any other (`.md` view only), back to top, theme toggle. `inert` while hidden. On a phone the wordmark and the theme toggle are left out so the tabs fit on one line
- `components/ThemeToggle.tsx` — light/dark mode toggle (sun/moon icon)
- `components/MdTab.tsx` — Markdown view container: the number of works and span of years, JSON overlay toggle (`{ }` button), download button, then `YearContents` across the full width; wraps Portfolio
- `components/YearContents.tsx` — the year index (`nav[aria-label="Years"]`), set as a table of contents: every year that has works, in rows of ten (five on a phone), each with its number of works raised beside it like a footnote mark (`2019¹¹`). Each year is a link to its heading (`#2019`, accessible name "2019, 11 works"). It replaced a chart of one square per work, which aaajiao turned down in December 2026 as not in the site's style; keep the index in text
- `components/YearHeading.tsx` — the heading that starts each year in the archive: the year (an `h2`, styled by `.prose .year-heading h2` in `index.css`), a rule, and the year's work count linked to `/api/works?year=<year>` in a new tab. It carries `id="<year>"` and `data-year-anchor`: the year's jump target and what `useCurrentYear` reads
- `components/CurlTab.tsx` — interactive API explorer: lists all endpoints with live responses, copy-to-clipboard curl commands (via `lib/clipboard.ts`), JSON syntax highlighting via `jsonHighlight.ts` and Markdown syntax highlighting via `mdHighlight.ts`. Includes content negotiation examples (Markdown and Binary endpoints with custom `Accept` headers). Responses are cached in a module-level `Map` keyed by endpoint so switching tabs away and back doesn't reset to "loading" or refetch
- `components/Portfolio.tsx` — chunked Streamdown rendering with fade-in animation; receives `showJson` prop for JSON overlay mode. Puts a `YearHeading` before the first work of each year. For a jump to a year or a work it asks `useChunkedWorks` for every chunk down to that work and scrolls to the year's heading or the work in a layout effect (`scrollToAndHold`), once per navigation
- `components/WorkLayered.tsx` — single work card: Streamdown markdown foreground with optional semi-transparent JSON background overlay (via `mix-blend-multiply`/`screen`); wrapped in `React.memo` so unchanged works skip re-render when new chunks mount. Its root carries the work's slug as `id`, so `#guard-i` is a real anchor
- `components/WorkImage.tsx` — the `.md` tab's images: `LazyImage` (plain lazy-loaded `<img>` with a placeholder height until it loads) and `ImageLink` (the link around a work image plus a hover/focus download button beside it, not inside it). Wired into Streamdown through `COMPONENTS` in `lib/streamdown.ts`. Also holds the scroll-anchoring fallback for Safari — see Gotchas
- `components/BinTab.tsx` — bin tab container: serializes works to JSON, encodes to bytes, builds byte offset map, manages breathing decode animation via `useBreathingDecode`, renders BitGrid
- `components/BitGrid.tsx` — triple-canvas bit-pixel renderer: base canvas (1:1 pixelated bitmap) + overlay canvas (hover/click highlights) + flow canvas (breathing decode: mixed bit-strips + Pretext text at CSS resolution). Unified tooltip card for all interaction states; it sits above its field, or below it within `CARD_FLIP_BELOW` px of the top of the bitmap so it never covers the site header, and below it when the field has less than `CARD_ROOM_ABOVE` px under the pinned bar. Rows under the pinned bar count as not visible for the breathing decode. Handles mouse hover (RAF-throttled), click lock/unlock, touch (a tap locks or unlocks on `touchend`, a swipe scrolls and changes nothing), Escape key, and breathing pause/resume
- `components/SkillTab.tsx` — skill tab: install/quick-start/content/update command cards for the aaajiao agent skill (`npx skills add`, direct SKILL.md read via GitHub raw URL, knowledge base overview), copy-to-clipboard per card, previews highlighted via `skillHighlight.ts`
- `hooks/useBreathingDecode.ts` — RAF-based animation hook: cycles through visible field regions with decode (progress 0→1, segments appear one by one) → hold → encode (1→0, segments revert to bits). Picks regions from visible viewport via scroll-reported byte range. Exposes pause/resume for interaction override. Does not run under `prefers-reduced-motion: reduce` (hover and tap still decode)
- `hooks/usePrefersReducedMotion.ts` — `matchMedia('(prefers-reduced-motion: reduce)')` as a hook, live-updating
- `hooks/useRoute.ts` — the current `Route` (`{ tab, year, work? }`) from the URL fragment, plus `navigate(route)` and `noteYear(year)`. A tab switch pushes a history entry, a year or a work replaces the current one; after a jump to a work, `noteYear` keeps its fragment until the reader scrolls out of the work's year; Back/Forward and hand-edited fragments arrive through `popstate`/`hashchange`. `seq` goes up on every navigation so the same year can be jumped to twice. Year and work jumps run as a React transition and `pending` is true until they are on screen
- `hooks/useCurrentYear.ts` — the year of the works at the top of the viewport in the `.md` view (from the `data-year-anchor` year headings), for the pinned bar's select; reports scroll-driven changes so `useRoute.noteYear` can keep the fragment on the year being read
- `lib/route.ts` — `TabId`, `TABS`, `Route`, `parseHash` (a view, a four-digit year, or else anything shaped like a slug is a work), `routeHash`, `routeHref`, `writeRoute` (push/replaceState, which fire no events)
- `lib/years.ts` — `endYear(year)` (re-exported from `shared/years.ts`), `buildYearIndex(works)` (years that have works, the first work and the works of each, every work's position by slug), `resolveYear` (a year without works lands on the nearest earlier one), `yearAnchorId`
- `lib/layout.ts` — `PINNED_BAR_HEIGHT` and `SCROLL_OFFSET`, the two pixel values shared by the bar, the jumps, the year tracking and `BitGrid`
- `lib/scrollHold.ts` — `scrollToAndHold(el)`: scrolls an element under the pinned bar and re-aligns it while images and fonts above it are still settling, until the reader scrolls or 2 s pass
- `lib/clipboard.ts` — shared `copyToClipboard(text)` used by CurlTab and SkillTab: `navigator.clipboard.writeText` with a hidden-textarea + `execCommand('copy')` fallback (deliberately kept despite deprecation — it's the only path that works when the Clipboard API is blocked; called through a local type so editors don't flag the deprecated lib.dom signature)
- `lib/jsonToMarkdown.ts` — re-export shim: forwards all exports from `shared/jsonToMarkdown.ts` so frontend imports remain unchanged
- `lib/downloadImage.ts` — `downloadImage(url)` for the image download button: fetches the cross-origin file and saves it from a blob (`<a download>` is ignored across origins); if the image host refuses the fetch it opens the image in a new tab instead
- `lib/streamdown.ts` — exports `LINK_SAFETY`, a shared module-level `{ enabled: false }` config object, and `COMPONENTS`, which replaces Streamdown's image block with `LazyImage` and renders a link whose only content is an image as `ImageLink` (every other link falls through to Streamdown's `defaultComponents.a`). Both are passed to every Streamdown call site (`Portfolio.tsx`, `WorkLayered.tsx`) — see the `linkSafety` and image gotchas below. Both call sites import `Streamdown` from `streamdown/core` (no raw HTML) — see the Markdown links gotcha
- `lib/jsonHighlight.ts` — lightweight JSON syntax highlighter: HTML-escapes the stringified input before wrapping matches in `<span>` classes (keys, strings, numbers, booleans, null), so scraped work data can't inject markup via the `dangerouslySetInnerHTML` call sites that render it
- `lib/mdHighlight.ts` — lightweight Markdown syntax highlighter for the curl tab's Markdown content-negotiation preview (YAML front-matter, headings, `//` comments, bold, links)
- `lib/skillHighlight.ts` — lightweight syntax highlighter for the skill tab's command-card previews (numbers, file paths, agent tool names, CLI flags); reuses the `json-*` CSS classes from `index.css`
- `lib/byteOffsetMap.ts` — JSON string → byte offset field mapping:
  - `FieldRegion` interface (start/end byte offsets, JSON path, key, value, work index)
  - `buildByteOffsetMap(jsonString)` — character-level parser with UTF-8 byte offset computation
  - `findRegion(regions, byteOffset)` — O(log n) binary search for field lookup
- `hooks/useChunkedWorks.ts` — progressive loading hook: renders 10 works at a time, IntersectionObserver triggers next chunk with `rootMargin: '200px'`; visible count is held in a module-level variable so it survives tab-switch unmount/remount instead of resetting to the first chunk. An optional `revealIndex` renders every chunk up to that work at once (a year jump); those chunks don't fade in
- `hooks/useTheme.ts` — dark/light theme hook: reads from `localStorage` (key `aaajiao-theme`), falls back to `prefers-color-scheme`, sets `data-theme` attribute on `<html>`. `localStorage` reads/writes are wrapped in try/catch (falls back to system theme / stays in-memory if storage is blocked); a `matchMedia` `change` listener live-updates the theme on OS changes, but only until the user makes an explicit choice
- `hooks/useContainerWidth.ts` — ResizeObserver-based container width hook, used by BitGrid for responsive layout

Styling: Tailwind CSS v4 via `@tailwindcss/vite` plugin. Streamdown requires `@source` directive in `src/index.css` to pick up its utility classes. The two typefaces (DM Mono for the header, tabs, buttons, titles and field labels; IBM Plex Sans for running text) are self-hosted through `@fontsource/dm-mono` and `@fontsource/ibm-plex-sans`, imported in `src/main.tsx`; `index.html` preloads the three Latin files every page uses.

### Serverless API (`api/`)

Vercel Node.js functions (not part of the Vite build; `tsconfig.json` only covers `src/`).

- `api/home.ts` — `GET /` (via `middleware.ts`) → the built `dist/index.html` with every work in it: as text inside `#root`, and as schema.org JSON-LD at the end of the body (`shared/home.ts`). Always current, like the API, because it is rendered from `fetchWorks()` and not at build time. If the works cannot be read it sends the page with the introduction and links only, uncached; if the template is missing from its bundle it redirects to the static `/index.html`
- `api/index.ts` — `GET /api` → API index/navigation JSON with `content_negotiation` and `llms_txt` fields describing supported formats and AI-discovery endpoints
- `api/works/index.ts` — `GET /api/works` → all works, supports `?year=` (by end year: a work of `2017-2019` is in 2019 only, as on the site) and `?type=` query filters. Uses `sendNegotiated()` for content negotiation
- `api/works/[slug].ts` — `GET /api/works/:slug` → single work lookup by URL slug. Uses `sendNegotiated()` for content negotiation
- `api/llms-full.ts` — `GET /llms-full.txt` (via vercel.json rewrite) → full works archive as a single Markdown file. Reuses `fetchWorks()` (60s cache) + `buildFrontMatter` + `jsonToMarkdown`, with a note at the top that says how to read a part of it. Always returns `text/markdown; charset=utf-8` with `Content-Signal` header
- `api/not-found.ts` — 404 with links to go on from, for what nothing else answers: any unknown path asked for with `text/markdown` in `Accept` (Markdown), and unknown paths under `/api` (JSON, or Markdown on request). Reached through the last two rewrites in `vercel.json`, which must stay last. A browser on an unknown path still gets Vercel's own 404 page
- `api/api-catalog.ts` — `GET /.well-known/api-catalog` (via vercel.json rewrite) → linkset (RFC 9264) describing all API endpoints, their service-doc, and alternate representations. The first context lists the endpoints as `item`, as RFC 9727 asks; every other member of a context is an array of link targets (RFC 9264). Returns `application/linkset+json` with the RFC 9727 profile
- `api/agent-skills.ts` — `GET /.well-known/agent-skills/index.json` (via vercel.json rewrite) → Agent Skills Discovery v0.2.0 index. Fetches `skills/aaajiao/SKILL.md` from GitHub raw, computes the `digest` (`sha256:{hex}`) and parses `name`/`description`/`metadata.version` from its frontmatter (5-min cache, no hardcoded copy), returns `{$schema, skills: [{name, type: "skill-md", description, version, url, digest}]}`. `$schema` must be the exact URI `https://schemas.agentskills.io/discovery/0.2.0/schema.json` and `type` must be `"skill-md"` or `"archive"` — clients reject/skip unrecognized values; `version` is an extension field (clients ignore unknown fields)

All 8 handlers set `Access-Control-Allow-Origin: *` and `Content-Signal: ai-input=yes, ai-train=yes, search=yes`, and call `handleOptions(req, res)` first to short-circuit CORS preflight (`OPTIONS` → 204 + `Access-Control-Allow-Methods: GET, HEAD, OPTIONS` + `Access-Control-Allow-Headers: Accept, Content-Type`) before any other handler logic runs. `Cache-Control` and `Vary` differ per endpoint:
- `api/works/index.ts`, `api/works/[slug].ts` (via `sendNegotiated`): `Cache-Control: s-maxage=300, stale-while-revalidate=600`, `Vary: Accept`, `Content-Type` per negotiated format
- `api/home.ts`: `Cache-Control: s-maxage=300, stale-while-revalidate=86400`, `Vary: Accept`, `Content-Type: text/html; charset=utf-8`
- 404s (`sendNotFound`): `Cache-Control: public, max-age=0, must-revalidate`, `Vary: Accept`
- `api/index.ts`: same `Cache-Control` as `/api/works`, no `Vary` (it doesn't negotiate), `Content-Type: application/json`
- `api/llms-full.ts`: same `Cache-Control`, no `Vary` (always Markdown), `Content-Type: text/markdown; charset=utf-8`
- `api/api-catalog.ts`: `Cache-Control: s-maxage=86400, stale-while-revalidate=604800` (intentionally longer — the catalog changes rarely), no `Vary`, `Content-Type: application/linkset+json`
- `api/agent-skills.ts`: `Cache-Control: s-maxage=300, stale-while-revalidate=86400`, no `Vary`, `Content-Type: application/json`

Content negotiation on `/api/works` and `/api/works/:slug`:
- `Accept: application/json` (default) → JSON
- `Accept: text/markdown` → Markdown with YAML front-matter + `x-markdown-tokens` header
- `Accept: application/octet-stream` → raw UTF-8 bytes of JSON + `x-content-bytes` header

Slug derivation: last segment of the eventstructure.com URL, lowercased (e.g. `https://eventstructure.com/Guard-I` → `guard-i`). `shared/slug.ts` does it for the API, the curl tab's example and the site's `#guard-i` fragments.

### Shared (`shared/`)

- `shared/types.ts` — `Work` interface (canonical type) and `GITHUB_RAW_URL` constant, used by both frontend and API
- `shared/slug.ts` — `slugFromUrl(url)`, the work slug used by `/api/works/:slug` and the `#slug` fragment
- `shared/years.ts` — `endYear(year)`: the year a work was finished. The site sorts and groups by it and `?year=` filters by it, so a year's chapter and its query hold the same works. `newestFirst(works)` is the archive's order, used by the site and by the homepage's text
- `shared/home.ts` — `renderHome(template, works)`: fills the `<!--archive-->` and `<!--json-ld-->` markers of `index.html`. The text version has the introduction from `public/llms.txt`, links to the API and discovery files, a year index with every title, and every work under an `id` equal to its slug, so `#2019` and `#guard-i` also work without JavaScript. Descriptions are cut to `EXCERPT_EN` / `EXCERPT_ZH` characters and images only counted; each work links to its full record (see the page length gotcha). The JSON-LD has the artist (`Person`), the site, and an `ItemList` of `VisualArtwork`
- `shared/http.ts` — `ApiRequest` / `ApiResponse`: the request and response types of the `api/` handlers (Node's `IncomingMessage` / `ServerResponse` plus the `query`, `status`, `json`, and `send` members Vercel adds). Declared locally so the project does not install `@vercel/node` for types — see Gotchas
- `shared/fetchWorks.ts` — cached data fetcher used by all API handlers. In-memory cache with 60s TTL; uses ETag (`If-None-Match`) for conditional requests so GitHub returns 304 when data hasn't changed. Falls back to stale cache if GitHub is unreachable. Concurrent callers hitting a stale/empty cache share a single in-flight promise instead of issuing duplicate GitHub fetches
- `shared/negotiate.ts` — `Accept` header parser: `negotiateFormat(header) → 'json' | 'markdown' | 'binary'`, matching exact types, partial wildcards (`text/*` → markdown, `application/*` → json), and `*/*` (→ json); sorted by quality then RFC 9110 specificity (exact > partial wildcard > `*/*`). Also exports `prefersMarkdown(header)` — true only when `text/markdown`'s effective quality is >0 and strictly greater than `text/html`'s; used by `middleware.ts`
- `shared/jsonToMarkdown.ts` — markdown conversion functions (moved from `src/lib/`):
  - `headerMarkdown()` — title + separator
  - `workToMarkdown(work)` — single work → markdown. Field values and titles go through `escapeInline` and link/image destinations through `escapeUrl` (see the Markdown escaping gotcha); a `title_cn` equal to `title` is not repeated; each image gets the work title as alt text
  - `worksChunkToMarkdown(works)` — array of works → markdown
  - `jsonToMarkdown(works)` — full markdown (header + all works), used for download
  - `buildFrontMatter(worksCount)` — YAML front-matter block
  - `workToMarkdownWithFrontMatter(work)` — single work markdown with YAML front-matter
- `shared/respond.ts` — `sendNegotiated({ res, acceptHeader, data })`: dispatches response based on negotiated format. Sets `Content-Signal`, `Vary: Accept`, CORS, and Cache-Control headers on all responses. Also exports `sendNotFound({ res, acceptHeader, message })` — the 404 of `api/not-found.ts` and `/api/works/:slug`, as Markdown or JSON — and `handleOptions(req, res)` — short-circuits CORS preflight; called first in all eight `api/` handlers

### Vercel Config

`vercel.json` maps routes: `/api` → `api/index`, `/api/works` → `api/works/index`, `/api/works/:slug` → `api/works/[slug]` (plus a trailing-slash variant `/api/works/:slug/`), `/llms-full.txt` → `api/llms-full`, `/.well-known/api-catalog` → `api/api-catalog`, `/.well-known/agent-skills/index.json` → `api/agent-skills`. Framework is set to `vite`. `functions` adds `dist/index.html` to the bundle of `api/home.ts`; Vercel builds the frontend before the functions, so the file is there. `/docs` serves `docs.md`. `/openapi.json` and `/docs.md` are static and get their CORS and `Content-Signal` headers here. Rewrites run after the file system, so the catch-all ones at the end only see paths that nothing answers; the one for every path is limited to `Accept: text/markdown` so that it cannot take over Vite's own paths under `vercel dev`.

A `headers` block on `/` adds an RFC 8288 `Link` response header pointing to `/.well-known/api-catalog`, `/.well-known/agent-skills/index.json`, `/openapi.json`, `/docs.md`, `/api`, `/llms.txt`, and `/llms-full.txt`, plus `Vary: Accept`. This is what agent-readiness scanners look for as the entry point.

### Routing Middleware (`middleware.ts`)

Vercel rewrites with `has` (header conditions) **don't fire when a static file matches `/`** — the SPA's `index.html` is served before the conditional rewrite is evaluated. To negotiate Markdown on the homepage, `middleware.ts` runs before static serving, calling `prefersMarkdown()` (`shared/negotiate.ts`) — quality-aware, so it rewrites `/` to `/llms-full.txt` only when `text/markdown`'s effective quality is >0 and strictly greater than `text/html`'s. Every other request for `/`, browsers included, is rewritten to `/api/home`. Under `vercel dev` it calls `next()` instead, because Vite serves its own `index.html` there.

The middleware runs on the Node.js runtime (`config.runtime: 'nodejs'`), the same Node version as the API functions; Vercel has deprecated the edge runtime for middleware and warns about it at build time. `next()` and `rewrite()` still come from `@vercel/edge`, which has no dependencies and works on either runtime (`@vercel/functions` exports the same two helpers but installs about two dozen packages).

### LLM Discoverability ([llmstxt.org](https://llmstxt.org/))

- `public/llms.txt` — static curated site index (navigation, what's where). Built into `dist/` and served as `text/plain` by Vercel.
- `/llms-full.txt` — dynamic full Markdown dump (handled by `api/llms-full.ts` via vercel.json rewrite). Stays in sync with scraper data; never becomes a stale snapshot.
- `public/docs.md` — the API documentation, for people and agents: examples, formats, errors, limits, version policy. Written by hand: change it together with `openapi.json`.
- `public/openapi.json` — OpenAPI 3.1 description of `/api`, `/api/works`, `/api/works/{slug}`, and `/llms-full.txt`. Written by hand: change it together with a handler's parameters, responses or the `Work` type. Linked from the homepage (head, text and `Link` header), `/api`, the API catalog (`service-desc`), and `llms.txt`.
- `public/robots.txt` — declares `Content-Signal: ai-train=yes, search=yes, ai-input=yes`, sitemap, and points to llms.txt / llms-full.txt in comments.

Rule of thumb: **`llms.txt` static, `llms-full.txt` dynamic.** Static index almost never changes; full content must reflect current data or it rots.

### Agent-readiness discovery (`.well-known/`)

Endpoints aimed at automated discovery by AI agents and scanners (e.g. [isitagentready.com](https://isitagentready.com/)):

- `/.well-known/api-catalog` — RFC 9727 / RFC 9264 linkset of all API endpoints
- `/.well-known/agent-skills/index.json` — Agent Skills Discovery v0.2.0 index pointing to `skills/aaajiao/SKILL.md` with digest and version
- Homepage `Link` response header lists the entries above so agents can discover them without crawling
- Homepage HTML: the whole archive as text, plus JSON-LD, without running JavaScript
- Homepage content negotiation: `curl -H "Accept: text/markdown" https://aaajiao.md/` returns the full Markdown archive (rewrites to `/llms-full.txt`)

### Agent Skill (`skills/aaajiao/`)

- `skills/aaajiao/SKILL.md` — core distillation (~4700 words, Core first): identity, double helix framework, concept-as-filter methodology, voice rules, key works, working vocabulary, living-skill method, one-line Growth Log index, knowledge base pointers
- `skills/aaajiao/references/growth-log.md` — full dated Growth Log entries (`emerging` / `testing`); ships with the skill, kept out of `SKILL.md` to keep it short
- `.claude/skills/update-aaajiao/` — internal maintenance skill (deposit route, source-material route, counts, version, changelog) and `regression-prompts.md` for checking the skill after edits

### Knowledge Base (`docs/`)

- `docs/interview/` — podcast transcripts and artist interviews (primary sources for voice and thinking)
- `docs/project/` — current active project dossiers
- `docs/dialogues/` — curated dialogue deposits and their template
- `docs/concepts/` — Concept Return cards and their template
- `docs/archive/` — superseded project formulations, time-bound applications, and personal correspondence; read as provenance, not current instruction
- `docs/INDEX.md` — documentation status, replacement relationships, and archive rules
- `skills/aaajiao/references/practice-timeline.md` — dated statements, conflicting editions and links to primary records, 2007–2026
- `skills/aaajiao/references/media-guide.md` — interviews and works by subject, source distinctions and page references
- `docs/media/articles/` — 59 online records, including excerpts, summaries and edition notes
- `docs/media/notes/` — 22 reading and listening guides with source links
- `docs/media/pdf/` and `docs/media/transcripts/` — 70 PDFs matched to 70 Markdown files. Each transcript links to the scan, names each PDF page and records the PDF SHA-256.
- `docs/media/print-index.md` — pair each PDF (`Repo:`) with its transcript (`Text:`). Retain page markers for image-only pages.
- `docs/media/online-index.md` — each entry has a Markdown record. Label references with no readable original as bibliographic records. Run `python3 scripts/check-media.py` after changing the archive.

These files are not part of the Vite build. They serve as reference material for the agent skill, accessed via GitHub raw URLs.

## Key Data Source

All artwork data comes from:
`https://raw.githubusercontent.com/aaajiao/aaajiao_scraper/main/aaajiao_works.json`

When the scraper pushes new data, the site reflects it within ~60s (in-memory TTL) + Vercel edge cache (5 min) without redeployment.

## Gotchas

- **TypeScript 7 and Vercel**: Vercel compiles `api/` and `middleware.ts` with its own `@vercel/node` builder. Vercel CLI resolves its own copy of it (41.0.2 with CLI 69.4.0), whatever the project installs. Use Vercel CLI 65.8.0 or newer locally: prebuilt deployments of Node.js 26 functions need it, and builders older than CLI 59.11.7 call the JavaScript compiler API that TypeScript 7 removed and can fail even when `bun run build` passes. Type checking and the API builder use TypeScript 7 directly. Pretext is installed prebuilt from npm (`@chenglou/pretext`, pinned to 0.0.5), so there is no `postinstall` compile step. Validate compiler upgrades with a frozen install and the full `vercel build`.
- **`@vercel/node` is not installed on purpose**: it was only ever used for the `VercelRequest` / `VercelResponse` type names, yet it is the whole builder, and its dependency tree carried 48 `bun audit` advisories at 12.0.1 (`undici`, `tar`, `ajv`, `path-to-regexp`, and others); 41.0.2 still pins the same `undici`, `ajv`, and `path-to-regexp`. None of that reached production, since the function bundles from `vercel build` contain only this project's compiled files, but it could not be patched from here. `shared/http.ts` and `@types/node` provide the types instead.
- **Local `vercel build` needs no login**: with a `.vercel/project.json` that holds placeholder ids and a `settings` object (`{"projectId":"prj_local","orgId":"team_local","settings":{"framework":"vite","nodeVersion":"26.x"}}`), `vercel build` runs offline and writes `.vercel/output/`. Check each function's `.vc-config.json` for the runtime, and read the log for warnings. `vercel dev` does need a login.
- **API and middleware imports must use `.js` extension**: The project uses `"type": "module"` (ESM). Imports in `api/` files and in `middleware.ts` from `shared/types` must use `../../shared/types.js` (`./shared/negotiate.js` in the middleware) or Vercel functions crash at runtime with `Cannot find module`.
- **Streamdown `linkSafety`**: Streamdown defaults `linkSafety: { enabled: true }`, which converts `<a>` tags to `<button>` elements with a confirmation modal. Always pass `linkSafety={{ enabled: false }}` to make links directly clickable — and pass a **module-level constant** (`src/lib/streamdown.ts`'s `LINK_SAFETY`), never a fresh object literal per render: Streamdown's internal `memo()` compares `linkSafety` by reference, so a new `{ enabled: false }` object every render defeats the memoization.
- **Streamdown images**: Streamdown's default image block loads eagerly and wraps each image in a `<div>` with a hover-only download `<button>`, all inside the link `workToMarkdown` puts around the image. That is invalid markup, the button is styled with theme tokens this site doesn't define (transparent), and clicking it both downloads the file and follows the link. `COMPONENTS` in `src/lib/streamdown.ts` renders `LazyImage` and `ImageLink` (`src/components/WorkImage.tsx`) instead: a plain `<img loading="lazy">` inside its link, and our own download button as the link's sibling, shown on hover and keyboard focus and left out on devices without hover. An image has no height until it loads, so it keeps a placeholder `min-height` until then; without it a work's whole image stack sits inside the browser's lazy-loading distance and loads at once (64 requests at first paint instead of 11). Keep the wrapper's `my-4 inline-block` and the `<a>`'s `block`: with them the page lays out exactly as it did with Streamdown's block. Like `LINK_SAFETY`, `COMPONENTS` must stay a module-level constant.
- **Markdown escaping**: Work fields are plain text, but `workToMarkdown` output is parsed as Markdown by the `.md` tab and by anyone reading `/api/works` as `text/markdown`. Unescaped, a size such as `24*28*20cm` renders as "242820cm" and an image URL containing a space is not a link at all (the works BDSQ, HAL and Waving Bamboo showed raw Markdown instead of images). Keep new single-line fields behind `escapeInline` and new URLs behind `escapeUrl`. Descriptions are passed through unescaped on purpose: their blank lines and numbered lines should stay paragraphs and lists.
- **Touch on the bin tab**: React registers `touchstart` as a passive listener, so `preventDefault()` there does nothing and the tap's emulated `mousemove`/`click` still arrive. `BitGrid` decides on `touchend` (tap vs swipe) and its mouse handlers ignore events within `TOUCH_GHOST_MS` of a touch. Locking on `touchstart` made every tap lock and immediately unlock, and every scroll gesture toggle the lock.
- **Markdown links**: Use standard markdown link syntax `[text](url)` and `[![](img)](img)` instead of raw HTML `<a>` tags. The site imports `Streamdown` from `streamdown/core`, which leaves `rehype-raw` and `parse5` out of the bundle and shows raw HTML as escaped text. If work data ever needs raw HTML rendered, import from `streamdown` instead (about 50 kB gzipped more).
- **Pretext is pinned to 0.0.5 on purpose**: `BitGrid` reveals and wraps the breathing decode one Pretext segment at a time and never breaks inside a segment. Up to 0.0.6, Pretext splits a URL at its punctuation (`"https:`, `//`, `payload.`, …), as the GitHub commit the site was built on did. From 0.0.8 on (1.0.0 included) a whole URL is one segment: on the current data that is 2,136 segments wider than a 343px phone canvas instead of 7, and image URLs appear in one step. 0.0.5 is the oldest release without the text-analysis DoS advisory (GHSA-5478-66c3-rhxr, `<=0.0.4`) and segments 2,543 of the 2,550 fields exactly as before. Upgrading past 0.0.6 needs `BitGrid` to split wide segments first, then a check of the decode on a narrow viewport.
- **The archive text in the homepage**: a browser with JavaScript must never show it. The script in `index.html`'s head sets `data-js` on `<html>` before the body is parsed, the `<style>` beside it hides `#archive`, and React clears `#root` when it mounts, so the page looks as it did when `#root` was empty. If the app's script fails to load, `data-js` is removed and the text appears. Images are links there and not `<img>`: without JavaScript a browser ignores `loading="lazy"` and would fetch every full-size original at once. In `bun run dev` the markers stay empty.
- **Page length for agents**: many agents read only the first 100,000 characters of a page. With whole descriptions the homepage's text was about 170,000 as Markdown, and the test agent of is-agentic.com could not read the works before 2015. It is now about 90,000 for 170 works, and the titles of all works come first. After adding fields or links per work in `shared/home.ts`, or when the archive has grown by some twenty works, measure it again (HTML to Markdown, links included) and lower the excerpt lengths if it nears 100,000. `/api/works` and `/llms-full.txt` stay whole, since the site and the skill read them; their documentation points to `?year=` and single works.
- **Findings of is-agentic.com left open on purpose**: rate-limit headers (there is no limit to report), a command-line tool, and a developer portal with keys and a sandbox (the API needs neither).
- **No preload for `/api/works`**: a `<link rel="preload" as="fetch">` for it was tried to make up for the larger HTML. In Chromium the page then never reached `networkidle`, which browser agents and test scripts wait for.
- **Fragment routes**: the views are not separate paths, so nothing in `vercel.json` or `middleware.ts` knows about them, and `/` keeps its Markdown negotiation and `Link` header. `writeRoute` uses `pushState`/`replaceState`, which fire neither `popstate` nor `hashchange`; `useRoute` handles those two events only for Back/Forward and hand-edited fragments, and ignores the second of the pair by comparing the hash. `history.scrollRestoration` is `'manual'`: every navigation sets its own scroll position (top, a year, or a work), and the browser's restoring would run against the previous view's height. Back from another view therefore returns to the start of the year that was being read, not to the exact pixel.
- **Pinned bar offsets**: `PINNED_BAR_HEIGHT` (48) and `SCROLL_OFFSET` (64) in `src/lib/layout.ts` must match the bar's `h-12` in `PinnedBar.tsx` and `scroll-padding-top: 4rem` on `html` in `src/index.css`. The scroll padding is what puts a jump target, and an element focused with the keyboard, below the bar instead of under it.
- **IntersectionObserver callbacks get batches**: after a jump right at load, the header's observer and the chunk sentinel's observer can each deliver two entries in one call, the first of them stale. Read `entries[entries.length - 1]`. Reading `entries[0]` left the pinned bar hidden after opening `/#2019` directly.
- **Year jumps**: a jump to an early year mounts over a hundred works in one render. The chunk count for it is derived during render (`revealIndex` in `useChunkedWorks`), not set from an effect, so it belongs to the same render as the navigation; `useRoute` marks that render as a transition, which keeps the page responsive and gives the `jumping` state that dims the year index and the select. The scroll happens in `Portfolio`'s layout effect, before paint.
- **Scroll anchoring**: after a jump, the images above the viewport are unloaded placeholders, and each grows as the reader scrolls up to it. Chrome and Firefox keep the text still through that (`overflow-anchor`); Safari only does from version 27. For browsers where `CSS.supports('overflow-anchor', 'auto')` is false, a `ResizeObserver` in `WorkImage.tsx` scrolls the page by an image's growth when the image ended above the viewport. Without it the text is pushed down by hundreds of pixels at a time.
- **Tailwind font utilities come from `--font-*`**: the theme variables must be named `--font-display` and `--font-body` for the `font-display` / `font-body` classes to exist. They were `--font-family-display` / `--font-family-body` until December 2026, so `font-display` did nothing and the header, tabs and buttons were drawn in IBM Plex Sans.
- **Field labels**: Streamdown renders Markdown bold as `span[data-streamdown="strong"]`, not `<strong>`, so the label rule in `src/index.css` names both selectors.
- **Self-hosted fonts**: the preload links in `index.html` point into `/node_modules/@fontsource/…`; Vite rewrites them to hashed `/assets/*.woff2` in the build and serves them as written in dev. A new weight or style needs its `@fontsource/.../<weight>.css` import in `src/main.tsx`; a preload only for a file every page uses. No request leaves for Google Fonts.
- **Text contrast**: `--text-tertiary` (`#696969` light, `#828282` dark) and the light-theme syntax colours in `src/index.css` are the lightest values that still reach 4.5:1 on both `--bg` and `--code-bg` / `--bg-elevated`. Check the ratio on both backgrounds before lightening any of them.
- **Line length**: running text in `.prose` is capped at `35rem`. A work's images are inside `<p>` too, so the rule is `.prose p:not(:has(img))`; a plain `.prose p` cap shrinks every image to 560px.
- **Year sorting**: Works have year strings like `"2024"` or `"2018-2021"`. Sort by the end year (last segment after `-`) for correct chronological ordering. The year index, the year headings and `/api/works?year=` all use the end year too; until December 2026 the API matched the year as text, so `?year=2019` also returned works that started in 2019 and missed `2018-2021`.
- **Year headings are `.prose h2` too**: anything that counts works by `.prose h2` must leave out `.year-heading h2`.
- **`tsconfig.json` only covers `src/`**: API functions in `api/` are compiled separately by Vercel's build pipeline, not by the project's `tsc`.
