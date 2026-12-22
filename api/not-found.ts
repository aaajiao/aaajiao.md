import type { ApiRequest, ApiResponse } from '../shared/http.js'
import { handleOptions, sendNotFound } from '../shared/respond.js'

// The last rewrites in vercel.json send here what nothing else answers: any
// unknown path asked for as Markdown, and unknown paths under /api. Browsers
// get Vercel's own 404 page.
export default function handler(req: ApiRequest, res: ApiResponse) {
  if (handleOptions(req, res)) return
  sendNotFound({ res, acceptHeader: req.headers.accept, message: 'There is nothing at this address.' })
}
