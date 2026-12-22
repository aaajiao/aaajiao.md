import type { Work } from './types.js'

export type { Work }

// Work fields are plain text, not Markdown. Escape the characters Markdown
// would read as emphasis, code or strikethrough, so a size such as
// "24*28*20cm" is not rendered as "242820cm". An underscore inside a word
// ("light_7.pmap") is never emphasis and stays as it is.
function escapeInline(text: string): string {
  const isWordChar = (ch: string | undefined) => ch !== undefined && /[\p{L}\p{N}]/u.test(ch)
  return text
    .replace(/[\\*`~]/g, '\\$&')
    .replace(/_/g, (match, offset: number, whole: string) =>
      isWordChar(whole[offset - 1]) && isWordChar(whole[offset + 1]) ? match : '\\_',
    )
}

// A Markdown link destination ends at the first space or unbalanced
// parenthesis, so "…/a copy1_o.jpg" would otherwise show up as literal text.
export function escapeUrl(url: string): string {
  return url.replace(/[\s()]/g, (ch) =>
    ch === '(' ? '%28' : ch === ')' ? '%29' : encodeURIComponent(ch),
  )
}

export function headerMarkdown(): string {
  return ['# aaajiao 作品集（完整元数据）', '', '---', ''].join('\n')
}

export function workToMarkdown(work: Work): string {
  const lines: string[] = []

  // The scraper repeats the title when a work has no separate Chinese title.
  const titleCn = work.title_cn && work.title_cn.trim() !== work.title.trim() ? work.title_cn : ''
  const title = titleCn
    ? `## ${escapeInline(work.title)} / ${escapeInline(titleCn)}`
    : `## ${escapeInline(work.title)}`
  lines.push(title, '')

  if (work.year) lines.push(`**Year**: ${escapeInline(work.year)}`, '')
  if (work.type) lines.push(`**Type**: ${escapeInline(work.type)}`, '')
  if (work.materials) lines.push(`**Materials**: ${escapeInline(work.materials)}`, '')
  if (work.size) lines.push(`**Size**: ${escapeInline(work.size)}`, '')
  if (work.duration) lines.push(`**Duration**: ${escapeInline(work.duration)}`, '')
  if (work.credits) lines.push(`**Credits**: ${escapeInline(work.credits)}`, '')
  if (work.video_link) lines.push(`**Video**: [${work.video_link}](${escapeUrl(work.video_link)})`, '')
  if (work.url) lines.push(`**URL**: [${work.url}](${escapeUrl(work.url)})`, '')

  if (work.description_cn) {
    lines.push(`**中文描述**: ${work.description_cn}`, '')
  }
  if (work.description_en) {
    lines.push(`**Description**: ${work.description_en}`, '')
  }

  if (work.images.length > 0) {
    lines.push('### 图片', '')
    // Alt text names the work, so a linked image is not an empty link to
    // screen readers and text-only readers.
    const altTitle = escapeInline(work.title).replace(/[[\]]/g, '\\$&')
    const total = work.images.length
    work.images.forEach((img, i) => {
      const alt = total > 1 ? `${altTitle} ${i + 1}/${total}` : altTitle
      const src = escapeUrl(img)
      lines.push(`[![${alt}](${src})](${src})`, '')
    })
  }

  lines.push('---', '')

  return lines.join('\n')
}

export function worksChunkToMarkdown(works: Work[]): string {
  return works.map(workToMarkdown).join('\n')
}

export function jsonToMarkdown(works: Work[]): string {
  return headerMarkdown() + worksChunkToMarkdown(works)
}

export function buildFrontMatter(worksCount: number): string {
  return [
    '---',
    'title: aaajiao portfolio',
    'source: https://github.com/aaajiao/aaajiao_scraper',
    `works_count: ${worksCount}`,
    `generated: ${new Date().toISOString()}`,
    '---',
    '',
  ].join('\n')
}

export function workToMarkdownWithFrontMatter(work: Work): string {
  const fields = [
    `title: "${work.title.replace(/"/g, '\\"')}"`,
    work.title_cn ? `title_cn: "${work.title_cn.replace(/"/g, '\\"')}"` : null,
    `year: "${work.year}"`,
    `type: "${work.type}"`,
    work.url ? `url: "${work.url}"` : null,
  ].filter(Boolean)

  const fm = ['---', ...fields, '---', ''].join('\n')

  return fm + '\n' + workToMarkdown(work)
}
