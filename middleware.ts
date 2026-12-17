import { next, rewrite } from '@vercel/edge'
import { prefersMarkdown } from './shared/negotiate.js'

// Node.js runtime: Vercel has deprecated the edge runtime for middleware.
// As in api/, relative imports need the `.js` extension here.
export const config = {
  matcher: '/',
  runtime: 'nodejs',
}

export default function middleware(request: Request) {
  const accept = request.headers.get('accept') || ''

  if (!prefersMarkdown(accept)) {
    return next()
  }

  return rewrite(new URL('/llms-full.txt', request.url))
}
