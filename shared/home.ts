import { escapeUrl } from './jsonToMarkdown.js'
import { slugFromUrl } from './slug.js'
import type { Work } from './types.js'
import { endYear, newestFirst } from './years.js'

const ORIGIN = 'https://aaajiao.md'

// The markers in index.html that `renderHome` fills.
const ARCHIVE_MARKER = '<!--archive-->'
const JSON_LD_MARKER = '<!--json-ld-->'

// The same words as the summary in public/llms.txt.
const INTRO =
  'aaajiao (徐文恺, Xu Wenkai) is a media artist based between Berlin and Shanghai. Born 1984 in Xi’an; studied computer science at Wuhan University. His practice uses concepts from technology as filters to reveal patterns in society — algorithmic governance, platform politics, digital identity, trade infrastructure.'

// Agents often read only the first 100,000 characters of a page, so the whole
// text has to stay below that. Every work is in it with all its facts, but a
// long description is cut to about this many characters.
const EXCERPT_EN = 300
const EXCERPT_ZH = 150

// Readers of this version cannot open the four views, so it links to what
// the views show.
const LINKS: [href: string, text: string, note: string][] = [
  ['/docs.md', 'API documentation', 'how to read a single work, a year or everything, as JSON or Markdown'],
  ['/api/works', 'All works as JSON', 'more than 300,000 characters; add ?year=2024 or ?type=Installation for a part of it'],
  ['/llms-full.txt', 'All works as Markdown', 'the full archive in one file, about the same size'],
  ['/openapi.json', 'OpenAPI description', 'every endpoint of the API, with its parameters and responses'],
  ['/api', 'API index', 'endpoints and formats at a glance'],
  ['/llms.txt', 'llms.txt', 'site index: API, agent skill, interviews and documents'],
  ['https://raw.githubusercontent.com/aaajiao/aaajiao.md/main/skills/aaajiao/SKILL.md', 'Agent skill', 'aaajiao’s concepts, method and voice'],
  ['https://eventstructure.com', 'eventstructure.com', 'aaajiao’s website, where each work has its page'],
]

function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/g, (ch) =>
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : '&quot;',
  )
}

// `escapeUrl` because a few image URLs contain spaces, and agents often read
// a page converted to Markdown.
function link(href: string, text = href): string {
  return `<a href="${escapeHtml(escapeUrl(href))}">${escapeHtml(text)}</a>`
}

/** The Chinese title, unless the scraper only repeated the title there. */
function chineseTitle(work: Work): string {
  const title = work.title_cn.trim()
  return title === work.title.trim() ? '' : title
}

function field(label: string, html: string): string {
  return html ? `<p><strong>${label}</strong>: ${html}</p>` : ''
}

/** The start of a text, up to the last sentence or word that fits; `[…]` marks a cut. */
function excerpt(text: string, max: number): string {
  const chars = [...text.trim().replace(/\s+/g, ' ')]
  if (chars.length <= max) return chars.join('')
  const start = chars.slice(0, max).join('')
  const sentence = /^.*(?:[.!?](?= )|[。！？])/.exec(start)?.[0] ?? ''
  const kept = sentence.length >= max / 2 ? sentence : start.replace(/ [^ ]*$/, '')
  return `${kept} […]`
}

function description(label: string, text: string, lang: string, max: number): string {
  if (!text.trim()) return ''
  return `<p lang="${lang}"><strong>${label}</strong>: ${escapeHtml(excerpt(text, max))}</p>`
}

function workHtml(work: Work): string {
  const slug = slugFromUrl(work.url)
  const cn = chineseTitle(work)
  return [
    `<article id="${escapeHtml(slug)}">`,
    `<h3>${escapeHtml(work.title)}${cn ? ` / <span lang="zh">${escapeHtml(cn)}</span>` : ''}</h3>`,
    field('Year', escapeHtml(work.year)),
    field('Type', escapeHtml(work.type)),
    field('Materials', escapeHtml(work.materials)),
    field('Size', escapeHtml(work.size)),
    field('Duration', escapeHtml(work.duration)),
    field('Credits', escapeHtml(work.credits)),
    description('中文描述', work.description_cn, 'zh', EXCERPT_ZH),
    description('Description', work.description_en, 'en', EXCERPT_EN),
    work.video_link ? field('Video', link(work.video_link)) : '',
    // Images are only counted. The record has their URLs, and an <img> would
    // be fetched at full size: without JavaScript a browser ignores
    // loading="lazy".
    field(
      'More',
      [
        link(`/api/works/${slug}`, 'full record'),
        link(work.url, 'page'),
        work.images.length > 0 ? `${work.images.length} ${work.images.length === 1 ? 'image' : 'images'}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
    ),
    '</article>',
  ]
    .filter(Boolean)
    .join('\n')
}

function archiveHtml(works: Work[]): string {
  const byYear = new Map<number, Work[]>()
  for (const work of works) {
    const year = endYear(work.year)
    byYear.set(year, [...(byYear.get(year) ?? []), work])
  }
  const years = [...byYear.keys()].filter((year) => year > 0)
  const summary = works.length > 0 ? `<p>${works.length} works · ${years[years.length - 1]}–${years[0]}</p>` : ''
  // With the titles, a reader that gets only the start of the page still
  // learns of every work
  const contents = years
    .map((year) => {
      const ofYear = byYear.get(year)!
      const titles = ofYear.map((work) => escapeHtml(work.title)).join('; ')
      return `<p><a href="#${year}">${year}</a> (${link(`/api/works?year=${year}`, String(ofYear.length))}): ${titles}</p>`
    })
    .join('\n')

  return [
    '<div id="archive">',
    '<header>',
    '<h1>aaajiao</h1>',
    '<p>作品档案 / Works Archive</p>',
    '</header>',
    '<main>',
    `<p>${escapeHtml(INTRO)}</p>`,
    `<ul>\n${LINKS.map(([href, text, note]) => `<li>${link(href, text)}: ${escapeHtml(note)}</li>`).join('\n')}\n</ul>`,
    '<p>This is the text of the archive. A description that ends in […] is cut; the full record of the work has all of it, and the image URLs. With JavaScript, the page shows the archive in four views: .md, curl, bin and skill.</p>',
    summary,
    contents && `<nav aria-label="Years">\n${contents}\n</nav>`,
    ...[...byYear].map(([year, ofYear]) =>
      [`<h2 id="${year || 'undated'}">${year || 'Undated'}</h2>`, ...ofYear.map(workHtml)].join('\n'),
    ),
    '</main>',
    '</div>',
  ]
    .filter(Boolean)
    .join('\n')
}

/** schema.org data: the artist, the site, and every work with the facts the page states about it. */
function jsonLd(works: Work[]): object {
  const artist = { '@id': `${ORIGIN}/#aaajiao` }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        ...artist,
        name: 'aaajiao',
        alternateName: ['徐文恺', 'Xu Wenkai'],
        jobTitle: 'Media artist',
        description: INTRO,
        birthDate: '1984',
        birthPlace: { '@type': 'Place', name: 'Xi’an, China' },
        alumniOf: { '@type': 'CollegeOrUniversity', name: 'Wuhan University' },
        workLocation: [
          { '@type': 'Place', name: 'Berlin' },
          { '@type': 'Place', name: 'Shanghai' },
        ],
        url: `${ORIGIN}/`,
        sameAs: ['https://eventstructure.com', 'https://en.wikipedia.org/wiki/Aaajiao', 'https://github.com/aaajiao'],
      },
      {
        '@type': 'WebSite',
        '@id': `${ORIGIN}/#website`,
        name: 'aaajiao.md',
        alternateName: '作品档案 / Works Archive',
        url: `${ORIGIN}/`,
        inLanguage: ['en', 'zh'],
        about: artist,
      },
      {
        '@type': 'CollectionPage',
        '@id': `${ORIGIN}/`,
        name: 'aaajiao — 作品档案 / Works Archive',
        url: `${ORIGIN}/`,
        isPartOf: { '@id': `${ORIGIN}/#website` },
        about: artist,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: works.length,
          itemListElement: works.map((work, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
              '@type': 'VisualArtwork',
              '@id': `${ORIGIN}/#${slugFromUrl(work.url)}`,
              name: work.title,
              // JSON.stringify leaves out the fields a work does not have
              alternateName: chineseTitle(work) || undefined,
              url: work.url,
              creator: artist,
              dateCreated: endYear(work.year) ? String(endYear(work.year)) : undefined,
              artform: work.type || undefined,
              artMedium: work.materials || undefined,
              image: work.images.length > 0 ? escapeUrl(work.images[0]) : undefined,
            },
          })),
        },
      },
    ],
  }
}

/**
 * The homepage's HTML with the archive in it: every work as text inside
 * `#root`, and the same works as JSON-LD at the end of the body. Agents that
 * do not run JavaScript read this. In a browser the script in index.html's
 * head hides it before the first paint, and React replaces it when it mounts.
 */
export function renderHome(template: string, works: Work[]): string {
  const sorted = newestFirst(works)
  // `<` is escaped so that no value can close the script element. The
  // replacements are functions because `$` in a string one is special.
  const data = JSON.stringify(jsonLd(sorted)).replace(/</g, '\\u003c')
  return template
    .replace(ARCHIVE_MARKER, () => archiveHtml(sorted))
    .replace(JSON_LD_MARKER, () => (sorted.length > 0 ? `<script type="application/ld+json">${data}</script>` : ''))
}
