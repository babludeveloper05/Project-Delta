# Task 2 — Seed Data & API Client

## Summary
Ported all seed data, API endpoint catalog, gateway-aware fetch client, doubts service, and markdown rendering from the Svelte original to the Next.js 16 project.

## Files Created

| File | Description |
|---|---|
| `src/lib/data/seed.ts` | Complete seed data: SUBJECTS (3 subjects with full chapters/topics), VIDEOS (8), LIVE_SESSIONS (5), QUIZZES (3 with 15 questions total), LEADERBOARD (12 entries), ACHIEVEMENTS (12), HEATMAP, WEAKNESS_RADAR, WEEKLY_ACTIVITY, SUBJECT_DISTRIBUTION, RECENT_ACTIVITY (7), NOTIFICATIONS (5), plus helper functions fmtDuration, fmtRelative, fmtTime, fmtDate |
| `src/lib/api/endpoints.ts` | Endpoint catalog: ServiceId type, PORTS map, Method type, Endpoint interface, Request/Response types (HealthResponse, AuthUser, AuthSession, AuthRegisterRequest, AuthLoginRequest, AuthResponse, DoubtAskRequest, DoubtAskResponse), endpoint catalog (healthAi, healthRealtime, authRegister, authLogin, authLogout, authMe, doubtAsk), EndpointKey type |
| `src/lib/api/client.ts` | Gateway-aware fetch client: BackendUnavailableError class, buildUrl function, call function (typed fetch wrapper), EndpointResponse/EndpointRequest helper types, streamDoubtAsk (SSE streaming), realtimeUrl helper |
| `src/lib/features/doubts/doubts.service.ts` | Doubts feature service: askDoubt function with stream → REST → demo mode cascade, imports useDelta from @/lib/store/delta |
| `src/lib/markdown.ts` | Markdown rendering using marked + DOMPurify: renderMarkdown function returning sanitized HTML string |

## Key Adaptations (Svelte → Next.js)
- **Store access**: Changed from `delta` (Svelte runes singleton) to `useDelta.getState()` (Zustand)
- **Import paths**: Changed `$lib/` to `@/lib/`
- **Markdown**: Kept `marked` + `DOMPurify` approach (not react-markdown) as specified, for use with `dangerouslySetInnerHTML`
- **Packages installed**: `marked@18.0.5`, `dompurify@3.4.11`, `@types/dompurify@3.2.0`

## Lint & Dev Server
- ESLint: clean, no errors
- Dev server: running on port 3000, compiling successfully
