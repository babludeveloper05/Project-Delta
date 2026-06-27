/* ------------------------------------------------------------------ */
/*  Project Delta — Next.js API proxy for /api/ai/*                    */
/*                                                                     */
/*  Why this exists:                                                   */
/*  The app is designed to be accessed through the Caddy gateway on    */
/*  :81, which reads the `?XTransformPort=3030` query param and        */
/*  reverse-proxies to the Bun+Hono AI service on :3030. But when the  */
/*  app is accessed directly on :3000 (dev preview, direct browser     */
/*  access, or any path that bypasses Caddy), `/api/ai/ask` hits the   */
/*  Next.js server which has no such route → 404, and the Doubts page  */
/*  falls back to demo mode even though the AI service is healthy.     */
/*                                                                     */
/*  This catch-all route forwards every `/api/ai/*` request to         */
/*  `http://localhost:3030/api/ai/*`, preserving method, headers, and  */
/*  body. It also streams the response so SSE (`text/event-stream`)    */
/*  works end-to-end.                                                  */
/*                                                                     */
/*  The AI service's PORTS.ai = 3030 is the single source of truth;    */
/*  this file mirrors that constant rather than importing from the     */
/*  browser-only `endpoints.ts` (which references `window`).           */
/* ------------------------------------------------------------------ */

import { type NextRequest } from 'next/server';

const AI_SERVICE_PORT = 3030;
const AI_SERVICE_ORIGIN = `http://localhost:${AI_SERVICE_PORT}`;

// Headers we forward from the inbound request to the AI service.
// Host is excluded (we set it explicitly); other hop-by-hop headers
// are dropped because they're connection-specific.
const FORWARD_HEADERS = [
  'content-type',
  'accept',
  'accept-language',
  'accept-encoding',
];

// Headers we copy from the AI service response back to the client.
const RESPONSE_HEADERS = [
  'content-type',
  'cache-control',
  'etag',
  'last-modified',
];

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function proxy(req: NextRequest): Promise<Response> {
  // Reconstruct the sub-path under /api/ai/ (e.g. ["ask"] → "ask").
  const segments = req.nextUrl.pathname
    .replace(/^\/api\/ai\//, '')
    .split('/')
    .filter(Boolean);
  const subPath = segments.join('/');

  // Carry over query params EXCEPT XTransformPort (which is a gateway
  // directive, not an AI-service param — forwarding it would be harmless
  // but misleading).
  const params = new URLSearchParams(req.nextUrl.searchParams);
  params.delete('XTransformPort');
  const targetUrl = `${AI_SERVICE_ORIGIN}/api/ai/${subPath}${
    params.toString() ? `?${params.toString()}` : ''
  }`;

  // Build forwarded headers.
  const headers = new Headers();
  for (const name of FORWARD_HEADERS) {
    const v = req.headers.get(name);
    if (v) headers.set(name, v);
  }
  headers.set('host', `localhost:${AI_SERVICE_PORT}`);

  // Body: GET/HEAD have no body; everything else re-streams the raw body.
  const method = req.method.toUpperCase();
  const init: RequestInit = {
    method,
    headers,
    redirect: 'manual',
  };
  if (method !== 'GET' && method !== 'HEAD') {
    init.body = await req.text();
    // duplex: 'half' is required for streaming request bodies in Node fetch.
    (init as RequestInit & { duplex?: 'half' }).duplex = 'half';
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, init);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(
      JSON.stringify({ error: `AI service unreachable: ${msg}` }),
      {
        status: 502,
        headers: { 'content-type': 'application/json' },
      },
    );
  }

  // Stream the response body through unchanged so SSE works.
  const respHeaders = new Headers();
  for (const name of RESPONSE_HEADERS) {
    const v = upstream.headers.get(name);
    if (v) respHeaders.set(name, v);
  }
  // If upstream didn't set a content-type, default to octet-stream.
  if (!respHeaders.has('content-type')) {
    respHeaders.set('content-type', 'application/octet-stream');
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: respHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
