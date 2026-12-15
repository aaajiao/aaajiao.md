---
name: update-aaajiao
description: >
  Maintain the aaajiao agent skill in this repository. Use after a meaningful dialogue with
  aaajiao that should be deposited, after a Concept Return, or when new interviews, project
  documents, media articles, or works data are added and skills/aaajiao/ needs to reflect them.
  Triggers: "update skill", "update aaajiao skill", "deposit this dialogue", "沉淀这次对谈",
  "更新 skill", "new content added", "refresh skill", "concept return", "概念回访".
---

# Update aaajiao Skill

The skill has three parts that must stay in step:

| Part | Path | Holds |
|---|---|---|
| Core distillation | `skills/aaajiao/SKILL.md` | Core, Working Vocabulary, method, one-line Growth Log index, Knowledge Base pointers |
| Growth log | `skills/aaajiao/references/growth-log.md` | Full dated entries (`emerging` / `testing` / `settled`) |
| Memory | `docs/` | Dossiers, deposits, concept cards, ledgers, interviews, media, archive; status in `docs/INDEX.md` |

**Rule: `SKILL.md` is the distillation, `docs/` is the memory. If it is not structural, it stays in `docs/`.**

First decide which route applies. Most updates are Route A.

## Route A — A dialogue, seed, or Concept Return

Ask first: **what did this conversation change?** If nothing, change nothing.

1. **Separate voices.** List what aaajiao said or confirmed (quote the original language where it matters) and what the assistant proposed. Unconfirmed readings are recorded as `assistant-proposed`, never as his position.
2. **Dossier first.** If the dialogue changes an active project, update `docs/project/<project>.md` before anything else. A topic-based dialogue does not need a project.
3. **Deposit.** Write `docs/dialogues/YYYY-MM-DD-<slug>.md` from `docs/dialogues/_template.md`: starting situation, what changed, status, relations, next open question. A fuller edited exchange goes in a separate `-conversation.md` file; a written outcome (essay, proposal) in its own file.
4. **Source ledger.** If the deposit leans on outside sources or makes public, historical, or legal claims, write `docs/research/YYYY-MM-DD-<slug>-source-ledger.md`: source, date read, claim supported, confidence, public-use status, and what was *not* read.
5. **Concept card.** If a recurring concept changed materially, run a Concept Return and update or create its card in `docs/concepts/` from `docs/concepts/_template.md`. Keep earlier formulations beside the dated response.
6. **Index.** Add or update rows in `docs/INDEX.md` (Active, Sources, or Archive). A superseded document moves to `docs/archive/` with its replacement named.
7. **Growth log.** Add the full entry to `skills/aaajiao/references/growth-log.md` (heading `## YYYY-MM-DD — Title`, `**Status:**`, summary, `**Records:**`, `**Open question:**`) and one row to the Growth Log table in `SKILL.md`. A small addition to an existing deposit needs no new entry.
8. **Unconfirmed readings.** If the entry carries an assistant-proposed reading, fill the **Unconfirmed** column (`whole reading`, `one part`, or `one sentence`) and set **Revisit by** to three calendar months after the entry or its last dated addition (use the last day of the month if needed). Add the matching `**Unconfirmed (...):**` and `**Revisit by:**` lines to the full entry. When aaajiao confirms, corrects or rejects a reading, record his response in the deposit. Update both the index and full entry, clear the resolved flag and date, and note the outcome in the changelog. Leave any unresolved readings flagged.
9. **Lapsed readings.** On every update, check the Revisit by column against today's date. Check later deposits for his response to the specific reading, not just its subject. For each date that has passed without a return by aaajiao, apply the lapse rule in `SKILL.md` (*Unconfirmed Readings and Revisit Dates*): mark a whole interpretation `lapsed`; only after aaajiao approves the move, archive its deposit and ledger in `docs/archive/` and mark the row `archived`; mark a partial one `lapsed` in its deposit and drop the sentence from the skill. Keep confirmed facts and other sources intact. Update both log files and `docs/INDEX.md`, clear handled dates, repair inbound and relative links, and tell aaajiao what lapsed. Do not delete anything.
10. **Working Vocabulary.** If a new term is now in repeated use, add a row to the Working Vocabulary table in `SKILL.md` with its status and record. Do not add it to Key Vocabulary.
11. Continue with **Finish** below.

### Promotion to Core

A deposit joins Core only after it has been returned to, tested through work or reality, still holds, **and aaajiao confirms the promotion**. Then: set its status to `settled` in the growth log and index, move the term from Working Vocabulary to Key Vocabulary (or add the stance, lens, or anchor), and say so in the changelog. Never promote on the assistant's own judgment.

## Route B — New source material

For new interviews (`docs/interview/`), project documents (`docs/project/`), media (`docs/media/`), or works data.

1. **Works.** Refresh the snapshot and compare with the Key Works table:

   ```bash
   curl -s https://raw.githubusercontent.com/aaajiao/aaajiao_scraper/main/aaajiao_works.json -o aaajiao_works.json
   python3 -c "
   import json, datetime
   works = json.load(open('aaajiao_works.json')); print(len(works), 'works')
   cutoff = datetime.date.today().year - 1
   for w in works:
       y = w.get('year', '')
       try: end = int(y.split('-')[-1])
       except ValueError: end = 0
       if end >= cutoff: print(f\"{y:12} | {w['title']:40} | {w.get('type', '')}\")
   "
   ```

   Add a work to Key Works only if it introduces a new concept, method, or critical position.

2. **Read each new document fully.** Extract new vocabulary, stances, works, voice samples, and method refinements, then filter:

   | Add to SKILL.md | Keep only in docs/ |
   |---|---|
   | Structural concepts (new filters, new vocabulary) | Specific arguments or examples |
   | Stances that shape all future thinking | Positions on specific topics |
   | Works that demonstrate a new methodology | Works that extend existing patterns |
   | Quotes that define voice or method | Quotes that illustrate existing patterns |

3. **Knowledge Base.** Add the file to the matching table in `SKILL.md` with one line on why an agent would read it, and to `docs/INDEX.md`.

4. **Media.** For anything under `docs/media/`, add an entry to `docs/media/online-index.md` (articles) or `docs/media/print-index.md` (PDFs) with the source URL and a `Repo:` line, then check coverage:

   ```bash
   python3 -c "
   import os, unicodedata
   body = unicodedata.normalize('NFC', open('docs/media/online-index.md').read() + open('docs/media/print-index.md').read())
   for sub in ['articles', 'pdf']:
       missing = [f for f in os.listdir(f'docs/media/{sub}')
                  if not f.startswith('.') and unicodedata.normalize('NFC', f) not in body]
       if missing: print(f'{sub} NOT indexed: {missing}')
   "
   ```

   (NFC matters: macOS lists accented filenames such as `Numéro` in NFD.)

## Finish (both routes)

1. **Counts.** Recompute and update wherever they appear:

   ```bash
   wc -w skills/aaajiao/SKILL.md                      # word count
   find docs -type f | wc -l                          # docs/ file count
   ls docs/media/articles | wc -l; ls docs/media/pdf | wc -l
   python3 -c "import json; print(len(json.load(open('aaajiao_works.json'))))"
   grep -c '^| ' <(sed -n '/^## Key Works/,/^Not every/p' skills/aaajiao/SKILL.md)   # minus 1 header = key works
   ```

   - `src/components/SkillTab.tsx` — "What It Contains" card: word count, key-works count, docs file count, interview count, media counts, snapshot size
   - `skills/aaajiao/SKILL.md` — Critical Reception table (media counts)
   - `README.md`, `public/llms.txt`, `CLAUDE.md` — media counts

2. **Version and changelog.** Bump `metadata.version` in the `SKILL.md` frontmatter (the discovery endpoint `/.well-known/agent-skills/index.json` reads name, description, and version from it): patch for an addition to an existing record, minor for a new deposit or structural change. Add a `CHANGELOG.md` entry with *Added* / *Changed*, stating what was confirmed by aaajiao, what stays assistant-proposed, and that "nothing enters Core" when that is the case.

3. **Verify.**
   - [ ] `SKILL.md` stays under ~4800 words; full growth entries are in `references/growth-log.md`, not in `SKILL.md`
   - [ ] Every Growth Log row in `SKILL.md` has a full entry in `references/growth-log.md`, and the reverse
   - [ ] No Revisit by date in the Growth Log table is in the past without having been handled
   - [ ] No duplicate rows in the vocabulary or works tables; no term in both Key and Working Vocabulary
   - [ ] Every backticked `docs/...` path in `skills/aaajiao/` exists:

     ```bash
     grep -rhoE '`docs/[^`]+`' skills/aaajiao | tr -d '`' | sort -u | while read p; do [ -e "$p" ] || echo "MISSING $p"; done
     ```

   - [ ] Paths in `skills/aaajiao/` are backticked and repository-relative, not `../` Markdown links (the skill is also read from installed copies and raw URLs)
   - [ ] Media index coverage check passes (if media changed)
   - [ ] Regression prompts in `regression-prompts.md` (beside this file) still get answers that pass their checks. Run them when Core, Voice, Behaviors, or the description changed

4. **Commit** the docs, the skill, the changelog, and the counts together.

## What NOT to change without aaajiao's confirmation

- **Who** — only when biographical facts change
- **How He Sees the World**, the **Double Helix** diagram, **Core Stances**, **Key Vocabulary**, **Critical Lens** — only through a promotion to Core
- **Voice** and **Behaviors DO / DO NOT** — only when a new pattern of misuse is found
- The wording of anything aaajiao said. Quote, do not polish

Moving text between sections or files without changing it is maintenance and does not need confirmation; say so in the changelog.
