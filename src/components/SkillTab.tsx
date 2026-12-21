import { useState, useCallback } from 'react'
import { highlightSkill } from '../lib/skillHighlight'
import { copyToClipboard } from '../lib/clipboard'

interface SkillSection {
  label: string
  description: string
  command: string
  content: string
}

export function SkillTab() {
  const [copiedIdx, setCopiedIdx] = useState<{ idx: number; failed: boolean } | null>(null)

  const repoUrl = 'https://github.com/aaajiao/aaajiao.md'
  const rawUrl = 'https://raw.githubusercontent.com/aaajiao/aaajiao.md/main/skills/aaajiao/SKILL.md'

  const sections: SkillSection[] = [
    {
      label: 'Install',
      description: '安装 / One command for all agents',
      command: 'npx skills add aaajiao/aaajiao.md --all',
      content: `// Installs to Claude Code, Codex, OpenClaw, Cursor, Gemini CLI, etc.
// Or pick one agent:
//   npx skills add aaajiao/aaajiao.md -a claude-code
//   npx skills add aaajiao/aaajiao.md -a codex
//
// Install globally (-g) for all projects:
//   npx skills add aaajiao/aaajiao.md --all -g`,
    },
    {
      label: 'Quick Start',
      description: '快速开始 / Tell your agent directly',
      command: `Read ${rawUrl}`,
      content: `// Paste this into any agent conversation.
// The skill tells the agent who aaajiao is,
// how he thinks, and where to find more.
//
// No install needed — the agent reads it,
// then fetches reference docs from GitHub
// as needed.`,
    },
    {
      label: 'What It Contains',
      description: '内容 / Distillation + knowledge base',
      command: `curl -s ${rawUrl} | head -20`,
      content: `// SKILL.md — the distillation (~4800 words)
//   Identity, double helix,
//   concept-as-filter methodology,
//   core stances, voice rules, 19 key works,
//   critical lens checklist, working vocabulary,
//   growth log index
//
// references/growth-log.md — dated entries in full
// references/media-guide.md — topics and pages
// references/practice-timeline.md — 2007–2026
//
// docs/ — the knowledge base (274 files)
//   interview/     13 files, including 6 time-coded films
//   project/       The Eve of Parasitism dossier
//   dialogues/     dated deposits + written outcomes
//   concepts/      concept cards
//   research/      source ledgers
//   archive/       letter, application, superseded docs
//   media/         70 PDFs + 70 transcripts (322 pages)
//                  59 web records + 22 notes
//
// aaajiao_works.json — 170-work snapshot`,
    },
    {
      label: 'Update',
      description: '更新 / Pull latest version',
      command: 'npx skills update',
      content: `// The skill evolves as new works and
// interviews are added to the repository.
//
// The skill reads local records first and
// fetches missing sources from GitHub.`,
    },
  ]

  const copy = useCallback((idx: number, text: string) => {
    copyToClipboard(text).then((ok) => {
      setCopiedIdx({ idx, failed: !ok })
      setTimeout(() => setCopiedIdx(null), 2000)
    })
  }, [])

  return (
    <div className="flex flex-col gap-8 mt-4">
      <div className="font-display text-[0.78rem] text-muted leading-[1.7]">
        <p>
          An <a href="https://agentskills.io" className="text-foreground underline decoration-border hover:decoration-foreground transition-colors duration-200" target="_blank" rel="noopener noreferrer">Agent Skill</a> that
          distills aaajiao's conceptual framework into a format AI agents can load and use.
          Not just data about the artist — a way of seeing the world.
        </p>
        <p className="mt-2 text-subtle">
          .md → human reads text / curl → machine reads structure / bin → machine reads bytes / <span className="text-foreground">skill → agent reads cognition</span>
        </p>
      </div>

      <div className="grid grid-cols-2 items-center gap-3 sm:flex sm:flex-wrap font-display text-[0.72rem] text-subtle">
        <a href={repoUrl} className="text-foreground underline decoration-border hover:decoration-foreground transition-colors duration-200" target="_blank" rel="noopener noreferrer">GitHub Repository</a>
        <span aria-hidden="true" className="hidden sm:inline">·</span>
        <a href={`${repoUrl}/tree/main/skills/aaajiao`} className="text-foreground underline decoration-border hover:decoration-foreground transition-colors duration-200" target="_blank" rel="noopener noreferrer">SKILL.md</a>
        <span aria-hidden="true" className="hidden sm:inline">·</span>
        <a href={`${repoUrl}/tree/main/docs`} className="text-foreground underline decoration-border hover:decoration-foreground transition-colors duration-200" target="_blank" rel="noopener noreferrer">Knowledge Base</a>
        <span aria-hidden="true" className="hidden sm:inline">·</span>
        <a href={`${repoUrl}/blob/main/skills/aaajiao/references/media-guide.md`} className="text-foreground underline decoration-border hover:decoration-foreground transition-colors duration-200" target="_blank" rel="noopener noreferrer">Interview Guide</a>
        <span aria-hidden="true" className="hidden sm:inline">·</span>
        <a href={`${repoUrl}/blob/main/skills/aaajiao/references/practice-timeline.md`} className="text-foreground underline decoration-border hover:decoration-foreground transition-colors duration-200" target="_blank" rel="noopener noreferrer">Practice Timeline</a>
        <span aria-hidden="true" className="hidden sm:inline">·</span>
        <a href={`${repoUrl}/blob/main/docs/media/print-index.md`} className="text-foreground underline decoration-border hover:decoration-foreground transition-colors duration-200" target="_blank" rel="noopener noreferrer">PDF Index</a>
      </div>

      {sections.map((section, idx) => (
        <div key={idx} className="border border-border rounded-sm overflow-hidden">
          <div className="flex items-baseline gap-3 px-[0.9rem] py-[0.6rem] border-b border-border bg-code">
            <span className="font-display text-[0.8rem] font-medium text-foreground">{section.label}</span>
            <span className="font-display text-[0.7rem] text-subtle">{section.description}</span>
          </div>
          <div className="flex items-center justify-between px-[0.9rem] py-2 border-b border-border bg-surface-elevated">
            <code className="font-display text-[0.78rem] text-foreground overflow-x-auto whitespace-nowrap">
              {section.command}
            </code>
            <button
              className="font-display text-[0.68rem] tracking-[0.04em] px-2 py-[0.2rem] border border-border rounded-sm bg-transparent text-muted cursor-pointer transition-colors duration-200 hover:text-foreground hover:border-foreground shrink-0 ml-3"
              onClick={() => copy(idx, section.command)}
            >
              {copiedIdx?.idx === idx ? (copiedIdx.failed ? 'copy failed' : 'copied') : 'copy'}
            </button>
          </div>
          <pre
            className="font-display text-[0.72rem] leading-[1.5] text-muted px-[0.9rem] py-[0.8rem] m-0 max-h-80 overflow-y-auto whitespace-pre-wrap wrap-anywhere"
            dangerouslySetInnerHTML={{ __html: highlightSkill(section.content) }}
          />
        </div>
      ))}
    </div>
  )
}
