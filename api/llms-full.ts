import type { ApiRequest, ApiResponse } from '../shared/http.js'
import { fetchWorks } from '../shared/fetchWorks.js'
import { jsonToMarkdown, buildFrontMatter } from '../shared/jsonToMarkdown.js'
import { handleOptions } from '../shared/respond.js'

const CONTENT_SIGNAL = 'ai-input=yes, ai-train=yes, search=yes'

// Many agents get this file for `Accept: text/markdown` on the homepage and
// read only its first 100,000 characters, about a third.
const SIZE_NOTE = `
> The full archive, more than 300,000 characters. If your copy is cut off, read one year (https://aaajiao.md/api/works?year=2019) or one work (https://aaajiao.md/api/works/guard-i) at a time; https://aaajiao.md/docs.md explains how.

`

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (handleOptions(req, res)) return

  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600')
  res.setHeader('Content-Signal', CONTENT_SIGNAL)
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8')

  try {
    const works = await fetchWorks()
    res.send(buildFrontMatter(works.length) + SIZE_NOTE + jsonToMarkdown(works))
  } catch {
    res.status(500).send('# Error\n\nFailed to fetch works.\n')
  }
}
