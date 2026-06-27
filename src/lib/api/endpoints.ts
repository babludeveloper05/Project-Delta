/* ------------------------------------------------------------------ */
/*  Project Delta — Backend-agnostic endpoint contract                 */
/*                                                                     */
/*  The frontend is the dictator. This file declares every endpoint    */
/*  the UI may call, the port each one lives on (via the Caddy         */
/*  gateway's ?XTransformPort= mechanism), and the request/response    */
/*  shapes. No backend code exists in this project — these specs are   */
/*  consumed by `client.ts` to build gateway URLs. If a backend is     */
/*  not running, callers should catch `BackendUnavailableError` and    */
/*  fall back to seed data with a visible "Demo mode" indicator.       */
/* ------------------------------------------------------------------ */

/** Logical service identifier — maps 1:1 to a TCP port via PORTS. */
export type ServiceId = 'auth' | 'api' | 'ai' | 'realtime';

/** Service → TCP port map. Edit here if you re-deploy backends. */
export const PORTS: Record<ServiceId, number> = {
  auth: 8000, // FastAPI /api/auth/* (pluggable)
  api: 8000, // FastAPI /api/* (pluggable) — same process as auth by default
  ai: 3030, // Bun + Hono /api/ai/* using z-ai-web-dev-sdk
  realtime: 3003 // Bun + socket.io
};

/** HTTP method. */
export type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

/** Endpoint spec: method + path (under a service) + typed request/response. */
export interface Endpoint<
  M extends Method,
  Req,
  Res,
  Q extends Record<string, string | number | boolean | undefined> | undefined = undefined
> {
  service: ServiceId;
  method: M;
  path: string; // e.g. "/api/ai/ask" — must start with "/"
  /** Optional path-param interpolator: pass an object, get the interpolated path. */
  params?: (p: Record<string, string | number>) => string;
  /** Optional query-string builder. */
  query?: (q: Q) => Record<string, string>;
}

/* ------------------------------------------------------------------ */
/*  Request / Response type aliases                                    */
/* ------------------------------------------------------------------ */

export interface HealthResponse {
  status: 'ok' | 'degraded' | 'failed';
  service: string;
  version?: string;
  timestamp: number;
  details?: Record<string, unknown>;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarColor?: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface AuthRegisterRequest {
  email: string;
  password: string;
  name: string;
}

export interface AuthLoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: AuthUser;
  session: AuthSession;
}

export interface DoubtAskRequest {
  question: string;
  subject?: string;
  history?: { role: 'user' | 'assistant'; content: string }[];
}

export interface DoubtAskResponse {
  answer: string;
  subject: string;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
}

/* ------------------------------------------------------------------ */
/*  Endpoint catalog                                                   */
/*  Add new endpoints here — never hardcode URLs in feature code.      */
/* ------------------------------------------------------------------ */

export const endpoints = {
  /* Health */
  healthAi: {
    service: 'ai',
    method: 'GET',
    path: '/api/ai/health'
  } as const satisfies Endpoint<'GET', undefined, HealthResponse>,

  healthRealtime: {
    service: 'realtime',
    method: 'GET',
    path: '/api/realtime/health'
  } as const satisfies Endpoint<'GET', undefined, HealthResponse>,

  /* Auth (FastAPI :8000) */
  authRegister: {
    service: 'auth',
    method: 'POST',
    path: '/api/auth/register'
  } as const satisfies Endpoint<'POST', AuthRegisterRequest, AuthResponse>,

  authLogin: {
    service: 'auth',
    method: 'POST',
    path: '/api/auth/login'
  } as const satisfies Endpoint<'POST', AuthLoginRequest, AuthResponse>,

  authLogout: {
    service: 'auth',
    method: 'POST',
    path: '/api/auth/logout'
  } as const satisfies Endpoint<'POST', undefined, { ok: boolean }>,

  authMe: {
    service: 'auth',
    method: 'GET',
    path: '/api/auth/me'
  } as const satisfies Endpoint<'GET', undefined, { user: AuthUser }>,

  /* AI doubt solver (Bun :3030) — single-shot, non-streaming.
     For SSE streaming, see client.ts `streamDoubtAsk`. */
  doubtAsk: {
    service: 'ai',
    method: 'POST',
    path: '/api/ai/ask'
  } as const satisfies Endpoint<'POST', DoubtAskRequest, DoubtAskResponse>
} as const;

export type EndpointMap = typeof endpoints;
export type EndpointKey = keyof EndpointMap;
