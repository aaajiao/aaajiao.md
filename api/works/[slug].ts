import type { ApiRequest, ApiResponse } from '../../shared/http.js'
import { fetchWorks } from '../../shared/fetchWorks.js'
import { sendNegotiated, sendNotFound, handleOptions } from '../../shared/respond.js'
import { slugFromUrl } from '../../shared/slug.js'

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (handleOptions(req, res)) return

  res.setHeader('Access-Control-Allow-Origin', '*')

  const { slug } = req.query
  if (!slug || typeof slug !== 'string') {
    res.status(400).json({ error: 'Missing slug parameter' })
    return
  }

  try {
    const works = await fetchWorks()
    const target = slug.toLowerCase()
    const work = works.find((w) => slugFromUrl(w.url) === target)

    if (!work) {
      sendNotFound({ res, acceptHeader: req.headers.accept, message: 'No work has this slug.' })
      return
    }

    sendNegotiated({ res, acceptHeader: req.headers.accept, data: work })
  } catch {
    res.status(500).json({ error: 'Internal server error' })
  }
}
