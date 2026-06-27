/* ------------------------------------------------------------------ */
/*  Project Delta — Gateway-aware fetch client                         */
/*                                                                     */
/*  Every request goes through the Caddy gateway at :81. To target a   */
/*  non-default backend, we append `?XTransformPort=<port>` to the     */
/*  URL query. The gateway then reverse-proxies to                     */
/*  localhost:{query.XTransformPort}.                                  */
/*                                                                     */
/*  If a backend is unreachable, we throw `BackendUnavailableError`.   */
/*  Consumers (pages) catch this and fall back to seed data + a        */
/*  visible "Demo mode" indicator.                                     */
/* ------------------------------------------------------------------ */

import { PORTS, endpoints, type Endpoint, type EndpointKey } from './endpoints';

export class BackendUnavailableError extends Error {
  readonly endpoint: string;
  readonly cause_?: unknown;

  constructor(endpoint: string, cause?: unknown) {
    super(`Backend unavailable: ${endpoint}`);
    this.name = 'BackendUnavailableError';
    this.endpoint = endpoint;
    this.cause_ = cause;
  }
}

/** Build a gateway URL for an endpoint, interpolating path params and query. */
export function buildUrl<E extends Endpoint<any, any, any, any>>(
  ep: E,
  opts?: {
    params?: Record<string, string | number>;
    query?: Record<string, string | number | boolean | undefined>;
  }
): string {
  let path = ep.path;
  if (ep.params && opts?.params) {
    path = ep.params(opts.params);
  } else if (opts?.params) {
    // generic interpolation: replace :param tokens
    for (const [k, v] of Object.entries(opts.params)) {
      path = path.replace(`:${k}`, encodeURIComponent(String(v)));
    }
  }

  const url = new URL(path, window.location.origin);
  const port = PORTS[ep.service];
  // Always inject the transform port so the gateway routes correctly.
  url.searchParams.set('XTransformPort', String(port));
  if (opts?.query) {
    for (const [k, v] of Object.entries(opts.query)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
  }
  // Return a relative URL (pathname + search) so it stays on the same origin.
  return url.pathname + url.search;
}

/** Typed fetch wrapper. Throws `BackendUnavailableError` on network/HTTP failure. */
export async function call<K extends EndpointKey>(
  key: K,
  opts?: {
    body?: unknown;
    params?: Record<string, string | number>;
    query?: Record<string, string | number | boolean | undefined>;
    signal?: AbortSignal;
    headers?: Record<string, string>;
  }
): Promise<EndpointResponse<K>> {
  const ep = endpoints[key] as Endpoint<any, any, any, any>;
  const url = buildUrl(ep, { params: opts?.params, query: opts?.query });

  const init: RequestInit = {
    method: ep.method,
    signal: opts?.signal,
    headers: {
      'Content-Type': 'application/json',
      ...(opts?.headers ?? {})
    }
  };
  if (opts?.body !== undefined && ep.method !== 'GET') {
    init.body = JSON.stringify(opts.body);
  }

  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (err) {
    throw new BackendUnavailableError(`${ep.method} ${ep.path}`, err);
  }

  if (!res.ok) {
    // 404 / 5xx / 0 → backend not present (gateway couldn't route, or dev server
    // returned 404 for an unmatched route). Treat as BackendUnavailableError so
    // callers fall back to seed data with a visible "Demo mode" indicator.
    // 4xx (other than 404) → caller's fault (validation, auth, etc.).
    if (res.status === 404 || res.status >= 500 || res.status === 0) {
      throw new BackendUnavailableError(`${ep.method} ${ep.path} → ${res.status}`);
    }
    const text = await res.text().catch(() => '');
    throw new Error(`${ep.method} ${ep.path} → ${res.status}: ${text}`);
  }

  return (await res.json()) as EndpointResponse<K>;
}

/** Helper: extract the response type for a given endpoint key. */
export type EndpointResponse<K extends EndpointKey> =
  (typeof endpoints)[K] extends Endpoint<any, any, infer R, any> ? R : never;

/** Helper: extract the request body type for a given endpoint key. */
export type EndpointRequest<K extends EndpointKey> =
  (typeof endpoints)[K] extends Endpoint<any, infer Req, any, any> ? Req : never;

/* ------------------------------------------------------------------ */
/*  SSE-style streaming for AI doubts                                  */
/*  The backend should respond with text/event-stream. We parse the    */
/*  stream chunk-by-chunk and emit `{token}`, `{done}`, or `{error}`   */
/*  events. If the backend doesn't support SSE, the caller should      */
/*  fall back to `call('doubtAsk', ...)` (single-shot).                */
/* ------------------------------------------------------------------ */

export type DoubtStreamEvent =
  | { type: 'token'; value: string }
  | { type: 'done'; value: string }
  | { type: 'error'; value: string };

export async function streamDoubtAsk(
  body: { question: string; subject?: string; history?: { role: 'user' | 'assistant'; content: string }[] },
  onEvent: (e: DoubtStreamEvent) => void,
  signal?: AbortSignal
): Promise<void> {
  const url = buildUrl(endpoints.doubtAsk as Endpoint<any, any, any, any>);
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify(body),
      signal
    });
  } catch (err) {
    throw new BackendUnavailableError('POST /api/ai/ask (stream)', err);
  }

  if (!res.ok) {
    throw new BackendUnavailableError(`POST /api/ai/ask (stream) → ${res.status}`);
  }

  // If the backend didn't actually stream (no text/event-stream), fall back.
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('text/event-stream') || !res.body) {
    const json = await res.json().catch(() => null);
    if (json && typeof json.answer === 'string') {
      onEvent({ type: 'done', value: json.answer });
      return;
    }
    throw new BackendUnavailableError('POST /api/ai/ask (no body)');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      // SSE messages separated by "\n\n"
      const parts = buffer.split('\n\n');
      buffer = parts.pop() ?? '';
      for (const part of parts) {
        const line = part.trim();
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload) continue;
        try {
          const evt = JSON.parse(payload);
          if (evt.type === 'token' && typeof evt.value === 'string') {
            full += evt.value;
            onEvent({ type: 'token', value: evt.value });
          } else if (evt.type === 'done') {
            onEvent({ type: 'done', value: typeof evt.value === 'string' ? evt.value : full });
            return;
          } else if (evt.type === 'error') {
            onEvent({ type: 'error', value: String(evt.value) });
            return;
          }
        } catch {
          // ignore malformed lines
        }
      }
    }
    if (full) onEvent({ type: 'done', value: full });
  } finally {
    reader.releaseLock();
  }
}

/** Socket.io connection URL — use with `io("/?XTransformPort=3003", ...)`. */
export function realtimeUrl(): string {
  return `/?XTransformPort=${PORTS.realtime}`;
}
