// Project Delta — doubts feature service.
//
// This is the ONLY place the stream → single-shot REST → canned demo-mode
// fallback lives. DoubtsPage (the page) just builds the request body and
// the pending message, then calls `askDoubt()` — no network/error-handling
// logic in the page itself.
//
// Backend flow:
//   1. Try streaming via `streamDoubtAsk(body, onEvent)`.
//      - {type:'token'} → accumulate + clear pending flag on first token.
//      - {type:'done'}  → finalize message, clear demo mode.
//      - {type:'error'} → show inline error in the bubble.
//   2. If `streamDoubtAsk` throws BackendUnavailableError, fall back to a
//      single-shot `call('doubtAsk', { body })`. On success, clear demo mode
//      and finalize with the JSON `answer`.
//   3. If THAT also throws BackendUnavailableError, set `delta.demoMode = true`
//      and finalize the message with a canned demo answer that explains the
//      situation and gives a generic study tip.
//   4. Any other thrown error (e.g. 4xx from the gateway) → show a generic
//      "Could not reach the AI tutor" error bubble. Demo mode is left alone.

import { call, streamDoubtAsk, BackendUnavailableError } from '$lib/api/client';
import type { DoubtAskResponse } from '$lib/api/endpoints';
import { delta } from '$lib/store/delta.svelte';

export interface AskDoubtBody {
  question: string;
  subject: string;
  history: { role: string; content: string }[];
}

// Canned demo-mode answer (verbatim, unchanged from the original DoubtsPage).
const DEMO_ANSWER =
  "I'm currently running in demo mode — the AI backend service isn't connected. " +
  "Once you wire up the Bun+Hono AI service on port 3030 (per `src/lib/api/endpoints.ts`), " +
  "I'll be able to give you a real explanation. In the meantime, here's a study tip: " +
  'try breaking your problem into smaller sub-problems and tackling each one with first-principles reasoning.';

/**
 * Runs the doubt-asking cascade for one question. Updates the pending
 * assistant message (`pendingId`) in `threadId` directly via the store as
 * results come in — callers don't need to handle streaming chunks, only
 * create the pending message beforehand.
 */
export async function askDoubt(
  threadId: string,
  pendingId: string,
  body: AskDoubtBody
): Promise<void> {
  let acc = '';
  let firstTokenReceived = false;

  try {
    // 1) Streaming attempt.
    await streamDoubtAsk(body, (e) => {
      if (e.type === 'token') {
        acc += e.value;
        if (!firstTokenReceived) {
          firstTokenReceived = true;
          delta.updateDoubtMessage(threadId, pendingId, { content: acc, pending: false });
        } else {
          delta.updateDoubtMessage(threadId, pendingId, { content: acc });
        }
      } else if (e.type === 'done') {
        const final = e.value || acc;
        delta.updateDoubtMessage(threadId, pendingId, {
          content: final || '_(no response)_',
          subject: body.subject,
          pending: false
        });
        delta.setDemoMode(false);
      } else if (e.type === 'error') {
        delta.updateDoubtMessage(threadId, pendingId, {
          content: `⚠️ ${e.value}`,
          pending: false
        });
      }
    });
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      // 2) Fall back to single-shot `call('doubtAsk', ...)`.
      try {
        // NOTE: `EndpointResponse<K>` resolves to `unknown` because the
        // `Res` type parameter is declared on `Endpoint<M,Req,Res,Q>` but
        // never used in the interface body — so `infer R` has no binding
        // site. Cast to `DoubtAskResponse` here for type safety.
        const res = (await call('doubtAsk', { body })) as DoubtAskResponse;
        delta.setDemoMode(false);
        delta.updateDoubtMessage(threadId, pendingId, {
          content: res.answer || '_(no response)_',
          subject: res.subject || body.subject,
          pending: false
        });
      } catch (err2) {
        if (err2 instanceof BackendUnavailableError) {
          // 3) Both attempts failed with BackendUnavailableError → demo mode.
          delta.setDemoMode(true);
          delta.updateDoubtMessage(threadId, pendingId, {
            content: DEMO_ANSWER,
            subject: body.subject,
            pending: false,
            demo: true
          });
        } else {
          // Non-availability error from the single-shot call (e.g. 4xx).
          delta.updateDoubtMessage(threadId, pendingId, {
            content: '⚠️ Could not reach the AI tutor. Please try again.',
            pending: false
          });
        }
      }
    } else {
      // Non-availability error from the streaming attempt.
      delta.updateDoubtMessage(threadId, pendingId, {
        content: '⚠️ Could not reach the AI tutor. Please try again.',
        pending: false
      });
    }
  }
}
