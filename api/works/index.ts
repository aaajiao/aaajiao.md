import type { ApiRequest, ApiResponse } from '../../shared/http.js'
import type { Work } from '../../shared/types.js'
import { fetchWorks } from '../../shared/fetchWorks.js'
import { sendNegotiated, handleOptions } from '../../shared/respond.js'
import { endYear } from '../../shared/years.js'

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (handleOptions(req, res)) return

  try {
    let works: Work[] = await fetchWorks()

    // Filter by query params (Vercel gives string | string[] for repeated params)
    const { year, type } = req.query
    // By the year a work was finished, as the site groups the archive: a
    // work of "2017-2019" is in 2019 only
    if (year) {
      const y = Number(Array.isArray(year) ? year[0] : year)
      works = works.filter((w) => endYear(w.year) === y)
    }
    if (type) {
      const t = (Array.isArray(type) ? type[0] : type).toLowerCase()
      works = works.filter((w) => w.type.toLowerCase() === t)
    }

    sendNegotiated({ res, acceptHeader: req.headers.accept, data: works })
  } catch {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.status(500).json({ error: 'Internal server error' })
  }
}
