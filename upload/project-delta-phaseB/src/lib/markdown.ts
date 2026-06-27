// Project Delta — shared markdown rendering.
//
// Both DoubtsPage (AI tutor responses) and NotesPage (user-authored notes)
// parse Markdown and inject the result via {@html}. `marked`'s output is
// NOT safe to inject directly — Markdown allows raw inline HTML passthrough,
// so unsanitized output is a real XSS vector on both ends: an AI response if
// the backend/gateway is ever compromised, and a user's own note if notes
// are ever synced, shared, or rendered for someone else.
//
// Centralizing parse + sanitize here means every {@html} call in the app
// goes through the same gate — there is exactly one place to fix or tighten
// the policy, rather than two copies that can drift.
//
// Requires the `dompurify` package (not present in this source-only export
// — add it: `npm install dompurify`).

import { marked } from 'marked';
import DOMPurify from 'dompurify';

// Configured once, here, instead of duplicated in every page that renders
// Markdown.
marked.setOptions({ breaks: true, gfm: true });

/**
 * Parse Markdown to HTML and sanitize it. The result is safe to pass to
 * `{@html}` — this is the only function in the app that should produce a
 * string destined for `{@html}` from user- or model-generated text.
 */
export function renderMarkdown(source: string): string {
  const rawHtml = marked.parse(source) as string;
  return DOMPurify.sanitize(rawHtml);
}
