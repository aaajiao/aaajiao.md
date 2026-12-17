import type { IncomingMessage, ServerResponse } from 'node:http'

// Request and response as Vercel hands them to the Node.js handlers in api/:
// Node's own objects plus the helpers the handlers use. Declared here so the
// project does not install `@vercel/node` (the builder, with a large
// dependency tree) only to borrow two type names.
export type ApiRequest = IncomingMessage & {
  query: { [key: string]: string | string[] }
}

export type ApiResponse = ServerResponse & {
  status: (statusCode: number) => ApiResponse
  json: (body: unknown) => ApiResponse
  send: (body: unknown) => ApiResponse
}
