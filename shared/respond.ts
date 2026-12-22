import type { ApiRequest, ApiResponse } from './http.js'
import type { Work } from './types.js'
import type { Format } from './negotiate.js'
import { negotiateFormat } from './negotiate.js'
import {
  jsonToMarkdown,
  workToMarkdownWithFrontMatter,
  buildFrontMatter,
} from './jsonToMarkdown.js'

const CONTENT_SIGNAL = 'ai-input=yes, ai-train=yes, search=yes'

// Short-circuits CORS preflight requests. Call first in every handler;
// returns true if the request was an OPTIONS preflight (already responded to).
export function handleOptions(req: ApiRequest, res: ApiResponse): boolean {
  if (req.method !== 'OPTIONS') return false
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Accept, Content-Type')
  res.status(204).end()
  return true
}

function setCommonHeaders(res: ApiResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600')
  res.setHeader('Content-Signal', CONTENT_SIGNAL)
  res.setHeader('Vary', 'Accept')
}

function toMarkdown(data: Work | Work[]): string {
  if (Array.isArray(data)) {
    return buildFrontMatter(data.length) + jsonToMarkdown(data)
  }
  return workToMarkdownWithFrontMatter(data)
}

interface SendOptions {
  res: ApiResponse
  acceptHeader: string | null | undefined
  data: Work | Work[]
}

// Where a reader who followed a wrong address can go on from.
const WAYS_ON = [
  '- [API documentation](https://aaajiao.md/docs.md): every endpoint, with examples',
  '- [Site index](https://aaajiao.md/llms.txt): what is where',
  '- [Homepage](https://aaajiao.md/): every work, by year',
  '- [All works](https://aaajiao.md/api/works): the slug of a work is the last part of its URL, in lower case',
].join('\n')

/** 404 as Markdown for those who ask for it, as JSON for everyone else. `message` is one sentence, without any part of the request in it. */
export function sendNotFound({ res, acceptHeader, message }: Omit<SendOptions, 'data'> & { message: string }) {
  setCommonHeaders(res)
  // The address may exist after the next update of the works
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
  res.status(404)

  if (negotiateFormat(acceptHeader) === 'markdown') {
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
    res.send(`# 404 Not found\n\n${message}\n\n${WAYS_ON}\n`)
    return
  }
  res.setHeader('Content-Type', 'application/json')
  res.json({ error: message, documentation: 'https://aaajiao.md/docs.md' })
}

export function sendNegotiated({ res, acceptHeader, data }: SendOptions) {
  const format: Format = negotiateFormat(acceptHeader)
  setCommonHeaders(res)

  switch (format) {
    case 'markdown': {
      const md = toMarkdown(data)
      const tokens = md.split(/\s+/).length
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
      res.setHeader('x-markdown-tokens', String(tokens))
      res.send(md)
      break
    }
    case 'binary': {
      const json = JSON.stringify(data, null, 2)
      const bytes = Buffer.from(json, 'utf-8')
      res.setHeader('Content-Type', 'application/octet-stream')
      res.setHeader('x-content-bytes', String(bytes.length))
      res.send(bytes)
      break
    }
    default: {
      res.setHeader('Content-Type', 'application/json')
      res.json(data)
      break
    }
  }
}
