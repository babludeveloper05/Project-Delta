/* ------------------------------------------------------------------ */
/*  Project Delta — AI doubt-solving mini-service                      */
/*                                                                     */
/*  Bun + Hono service on port 3030 (HARD-CODED — not from PORT env).  */
/*  Backs the frontend contract in:                                    */
/*    src/lib/api/endpoints.ts        (PORTS.ai = 3030)                */
/*    src/lib/api/client.ts           (call + streamDoubtAsk)          */
/*    src/lib/features/doubts/doubts.service.ts  (stream → REST → demo) */
/*                                                                     */
/*  Routes:                                                            */
/*    GET  /api/ai/health   →  {status, service, version, timestamp}   */
/*    POST /api/ai/ask      →  JSON {answer, subject, usage?}          */
/*                          →  SSE  data:{"type":"token"|"done"|"error",*/
/*                                       "value":"..."}\n\n            */
/*                                                                     */
/*  The Accept header decides the response mode:                       */
/*    text/event-stream  → stream tokens as they arrive from the LLM   */
/*    anything else      → wait for the full completion, return JSON   */
/* ------------------------------------------------------------------ */

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { streamSSE } from 'hono/streaming';
import ZAI from 'z-ai-web-dev-sdk';

const PORT = 3030;
const VERSION = '1.0.0';

const app = new Hono();

// CORS: per task spec — allow all origins, GET/POST only, Content-Type + Accept headers.
app.use(
  '*',
  cors({
    origin: '*',
    allowMethods: ['GET', 'POST'],
    allowHeaders: ['Content-Type', 'Accept'],
  }),
);

/* ------------------------------------------------------------------ */
/*  JEE-tutor system prompt                                            */
/* ------------------------------------------------------------------ */

const SYSTEM_PROMPT = (subject: string) =>
  `You are Delta, an expert JEE (Joint Entrance Examination) tutor for Physics, Chemistry, and Mathematics.
The student's selected subject is: ${subject}.

Rules:
- Explain concepts from first principles, then build up to the answer.
- Use LaTeX-style notation inline (e.g., \\(F = ma\\)) when math is needed.
- Use markdown: bold for key terms, code blocks for equations, bullet points for steps.
- Keep answers concise but complete — aim for 150-300 words unless the student asks for detail.
- If the question is ambiguous, ask one clarifying question.
- Never fabricate facts. If unsure, say so.`;

/* ------------------------------------------------------------------ */
/*  Request types                                                      */
/* ------------------------------------------------------------------ */

interface HistoryEntry {
  role: 'user' | 'assistant';
  content: string;
}

interface AskBody {
  question?: unknown;
  subject?: unknown;
  history?: unknown;
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** Build the messages array: [system, ...history, user-question]. */
function buildMessages(body: AskBody): { messages: ChatMessage[]; subject: string } {
  const subjectRaw = typeof body.subject === 'string' ? body.subject.trim() : '';
  const subject = subjectRaw || 'General';

  const messages: ChatMessage[] = [{ role: 'system', content: SYSTEM_PROMPT(subject) }];

  if (Array.isArray(body.history)) {
    for (const h of body.history) {
      if (
        h &&
        typeof h === 'object' &&
        (h as HistoryEntry).role === 'user' &&
        typeof (h as HistoryEntry).content === 'string'
      ) {
        messages.push({ role: 'user', content: (h as HistoryEntry).content });
      } else if (
        h &&
        typeof h === 'object' &&
        (h as HistoryEntry).role === 'assistant' &&
        typeof (h as HistoryEntry).content === 'string'
      ) {
        messages.push({ role: 'assistant', content: (h as HistoryEntry).content });
      }
    }
  }

  const question = typeof body.question === 'string' ? body.question : '';
  messages.push({ role: 'user', content: question });

  return { messages, subject };
}

/* ------------------------------------------------------------------ */
/*  ZAI client (lazily created + cached)                               */
/*                                                                     */
/*  ZAI.create() reads .z-ai-config from disk (project / home / etc).  */
/*  The client is stateless after construction, so caching it for the  */
/*  process lifetime is safe — and avoids a stat+read per request.     */
/* ------------------------------------------------------------------ */

let zaiPromise: Promise<InstanceType<typeof ZAI>> | null = null;

function getZai(): Promise<InstanceType<typeof ZAI>> {
  if (!zaiPromise) {
    zaiPromise = ZAI.create();
  }
  return zaiPromise;
}

/* ------------------------------------------------------------------ */
/*  Routes                                                             */
/* ------------------------------------------------------------------ */

app.get('/api/ai/health', (c) => {
  return c.json(
    {
      status: 'ok',
      service: 'ai',
      version: VERSION,
      timestamp: Date.now(),
    },
    200,
  );
});

app.post('/api/ai/ask', async (c) => {
  // Parse + validate body.
  let body: AskBody;
  try {
    body = (await c.req.json()) as AskBody;
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }
  if (typeof body.question !== 'string' || !body.question.trim()) {
    return c.json({ error: 'Missing or empty "question" field' }, 400);
  }

  const { messages, subject } = buildMessages(body);
  const accept = c.req.header('Accept') ?? '';
  const wantsSSE = accept.includes('text/event-stream');

  // Resolve the ZAI client up front so init failures are reported uniformly.
  let zai: InstanceType<typeof ZAI>;
  try {
    zai = await getZai();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (wantsSSE) {
      // HTTP 200 with an error event — frontend parses it as an error event,
      // not a network failure (per task spec).
      return streamSSE(c, async (stream) => {
        await stream.writeSSE({ data: JSON.stringify({ type: 'error', value: `AI SDK init failed: ${msg}` }) });
      });
    }
    return c.json({ error: `AI SDK init failed: ${msg}` }, 500);
  }

  /* ── SSE streaming mode ─────────────────────────────────────────── */
  if (wantsSSE) {
    return streamSSE(c, async (stream) => {
      let full = '';
      try {
        // SDK returns a ReadableStream<Uint8Array> when stream:true is passed.
        // The stream's payload is itself SSE-formatted: each block is
        // `data: {choices:[{delta:{content:"..."}}]}\n\n`.
        const sdkStream = (await zai.chat.completions.create({
          messages,
          thinking: { type: 'disabled' },
          stream: true,
        })) as ReadableStream<Uint8Array>;

        const reader = sdkStream.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          // SSE messages are separated by a blank line.
          const parts = buffer.split('\n\n');
          buffer = parts.pop() ?? '';
          for (const block of parts) {
            const line = block.trim();
            if (!line.startsWith('data:')) continue;
            const payload = line.slice(5).trim();
            if (!payload || payload === '[DONE]') continue;
            try {
              const data = JSON.parse(payload) as {
                choices?: Array<{ delta?: { content?: string }; finish_reason?: string }>;
              };
              const choice = data.choices?.[0];
              const token = choice?.delta?.content;
              if (typeof token === 'string' && token.length > 0) {
                full += token;
                await stream.writeSSE({ data: JSON.stringify({ type: 'token', value: token }) });
              }
            } catch {
              // Malformed chunk — ignore, the next chunk will likely be valid.
            }
          }
        }

        await stream.writeSSE({ data: JSON.stringify({ type: 'done', value: full }) });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        await stream.writeSSE({ data: JSON.stringify({ type: 'error', value: msg }) });
      }
    });
  }

  /* ── JSON single-shot mode ──────────────────────────────────────── */
  try {
    const completion = await zai.chat.completions.create({
      messages,
      thinking: { type: 'disabled' },
    });
    const answer: string = completion?.choices?.[0]?.message?.content ?? '';
    const usage = completion?.usage;
    return c.json(
      {
        answer,
        subject,
        ...(usage ? { usage } : {}),
      },
      200,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return c.json({ error: msg }, 500);
  }
});

/* ------------------------------------------------------------------ */
/*  Boot                                                               */
/*  The default export is the Bun.serve() config — Bun auto-starts a   */
/*  server when index.ts is run via `bun index.ts` / `bun run dev`.    */
/* ------------------------------------------------------------------ */

const server = {
  port: PORT,
  fetch: app.fetch,
};

export default server;

console.log(`[ai-service] listening on http://localhost:${PORT}`);
console.log(`[ai-service] routes: GET /api/ai/health, POST /api/ai/ask`);
console.log(`[ai-service] dev mode (bun --hot) — auto-restarts on file change`);
