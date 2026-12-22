import type { ApiRequest, ApiResponse } from '../shared/http.js'
import { handleOptions } from '../shared/respond.js'

const ORIGIN = 'https://aaajiao.md'

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (handleOptions(req, res)) return

  res.setHeader('Content-Type', 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800')
  res.setHeader('Content-Signal', 'ai-input=yes, ai-train=yes, search=yes')

  res.json({
    linkset: [
      {
        anchor: `${ORIGIN}/.well-known/api-catalog`,
        item: [{ href: `${ORIGIN}/api` }, { href: `${ORIGIN}/api/works` }, { href: `${ORIGIN}/llms-full.txt` }],
      },
      {
        anchor: `${ORIGIN}/api`,
        'service-doc': [
          { href: `${ORIGIN}/docs.md`, type: 'text/markdown' },
          { href: `${ORIGIN}/api`, type: 'application/json' },
          { href: `${ORIGIN}/llms.txt`, type: 'text/plain' },
        ],
        'service-desc': [{ href: `${ORIGIN}/openapi.json`, type: 'application/json' }],
        author: [{ href: `${ORIGIN}/`, type: 'text/html' }],
      },
      {
        anchor: `${ORIGIN}/api/works`,
        'service-doc': [{ href: `${ORIGIN}/docs.md`, type: 'text/markdown' }],
        alternate: [
          { href: `${ORIGIN}/api/works`, type: 'application/json' },
          { href: `${ORIGIN}/api/works`, type: 'text/markdown' },
          { href: `${ORIGIN}/api/works`, type: 'application/octet-stream' },
        ],
      },
      {
        anchor: `${ORIGIN}/api/works/{slug}`,
        'service-doc': [{ href: `${ORIGIN}/docs.md`, type: 'text/markdown' }],
        alternate: [
          { href: `${ORIGIN}/api/works/{slug}`, type: 'application/json' },
          { href: `${ORIGIN}/api/works/{slug}`, type: 'text/markdown' },
          { href: `${ORIGIN}/api/works/{slug}`, type: 'application/octet-stream' },
        ],
      },
      {
        anchor: `${ORIGIN}/llms-full.txt`,
        describes: [{ href: `${ORIGIN}/api/works`, type: 'application/json' }],
      },
      {
        anchor: `${ORIGIN}/llms.txt`,
        describes: [{ href: `${ORIGIN}/`, type: 'text/html' }],
      },
      {
        anchor: `${ORIGIN}/.well-known/agent-skills/index.json`,
        describes: [{ href: `${ORIGIN}/`, type: 'text/html' }],
      },
    ],
  })
}
