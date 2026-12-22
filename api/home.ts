import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ApiRequest, ApiResponse } from '../shared/http.js'
import type { Work } from '../shared/types.js'
import { fetchWorks } from '../shared/fetchWorks.js'
import { renderHome } from '../shared/home.js'
import { handleOptions } from '../shared/respond.js'

// The index.html that Vite built, with this deployment's asset names in it.
// `functions` in vercel.json puts it in this function's bundle.
let template: string | null = null

function readTemplate(): string {
  template ??= readFileSync(join(process.cwd(), 'dist/index.html'), 'utf8')
  return template
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (handleOptions(req, res)) return

  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Content-Signal', 'ai-input=yes, ai-train=yes, search=yes')
  res.setHeader('Vary', 'Accept')

  let html: string
  try {
    html = readTemplate()
  } catch (err) {
    // Without the template there is still the static page: the app, no archive text
    console.error('[home] template missing', err)
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Location', '/index.html')
    res.status(307).end()
    return
  }

  let works: Work[] = []
  try {
    works = await fetchWorks()
    // Longer stale time than the API: a visitor after a quiet day gets the
    // cached page at once while a fresh one is made
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=86400')
  } catch (err) {
    // GitHub is unreachable and nothing is cached. The page still opens; try
    // again on the next request
    console.error('[home] works unavailable', err)
    res.setHeader('Cache-Control', 'no-store')
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.send(renderHome(html, works))
}
