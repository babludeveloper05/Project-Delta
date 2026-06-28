# Project Delta — Target Architecture

**Status:** Proposed (forward-looking design target)
**Current codebase:** ~7,600 LOC, 12 pages, single store, single API client. Not yet matching this doc.
**Why this doc exists:** the current `components/pages` + `components/ui` split works at today's size, but it has no answer for per-widget customization, a real widget/plugin model, or a dashboard that users can rearrange and extend. This document defines where things go *as those features get built*, so growth has a destination instead of accumulating ad hoc.

This is a target, not a sprint. See [Migration Plan](#migration-plan) for how to get here without a big-bang rewrite.

---

## 1. Goals

- **Customization-first dashboard.** Widgets must become real, independent components with their own props/state, not `{#if widget.type === 'x'}` branches inside a page file.
- **Clear ownership per layer.** A component's folder should tell you whether it's allowed to touch a store, call an API, or neither.
- **Predictable growth.** Adding a new page, widget, or service should mean *adding a folder*, not editing five existing files.
- **DX:** new contributor (or future-you) can guess where a file lives without grep.
- **UX:** shell, navigation, and page chrome stay decoupled from page content, so transitions/overlays/global nav don't get tangled into feature code.

## 2. File Structure

```
src/
├── app.html
├── app.css
│
├── routes/
│   ├── +layout.svelte          # mounts AppShell, no SSR
│   └── +page.svelte
│
└── lib/
    ├── shell/                  # global app chrome — always mounted, never page-specific
    │   ├── AppShell.svelte
    │   ├── TopNav.svelte
    │   ├── LiveTicker.svelte
    │   └── Spotlight.svelte
    │
    ├── pages/                  # one folder per tab/route — composition only
    │   ├── home/
    │   │   ├── HomePage.svelte
    │   │   ├── sections/        # page-specific layout chunks (not reused elsewhere)
    │   │   └── index.ts
    │   ├── doubts/
    │   ├── notes/
    │   ├── analytics/
    │   ├── syllabus/
    │   ├── library/
    │   ├── live/
    │   ├── tests/
    │   ├── leaderboard/
    │   ├── achievements/
    │   ├── profile/
    │   └── settings/
    │
    ├── widgets/                   # "Nodes" — see §4 for the GameObject/Figma-inspired model
    │   ├── Node.svelte              # the ONLY widget component — empty by itself, see below
    │   ├── definitions/             # "Main Components" (Figma) / Prefab assets (Unity) — registered once
    │   │   ├── registry.ts           # definitionId → { behaviors[], defaultProps }
    │   │   └── catalog/               # one small file per definition, just data — no markup
    │   │       ├── time.ts
    │   │       ├── video.ts
    │   │       ├── memo.ts
    │   │       ├── notes.ts
    │   │       └── todo.ts
    │   ├── behaviors/               # attachable capabilities — the "scripts" (Unity) / traits (Figma)
    │   │   ├── renderer/              # what to draw
    │   │   │   ├── registry.ts
    │   │   │   └── kinds/*.svelte       # content-only .svelte files (time, video, memo, ...)
    │   │   ├── datasource/            # what store/feature this node reads from
    │   │   │   └── sources/*.ts
    │   │   ├── interaction/           # draggable, resizable, clickable
    │   │   │   ├── draggable.ts
    │   │   │   └── resizable.ts
    │   │   └── persistence/           # autosave / sync-to-store
    │   │       └── autosave.ts
    │   ├── presets/                  # saved instance bundles — "Prefab instances" users can spawn
    │   │   └── study-timer.json
    │   └── inspector/
    │       └── PropertyPanel.svelte   # generic settings UI, generated from behaviors' declared schemas
    │
    ├── canvas/                   # ONE component. Behavior is a registered property, not a file.
    │   ├── Canvas.svelte           # renders <Canvas layout="grid|free|stack|svg" items={...} />
    │   ├── registry.ts             # layout name → strategy (positioning fn + constraints)
    │   └── layouts/                # strategies, NOT components — pure functions, no markup
    │       ├── grid.ts               # current default: static responsive grid
    │       ├── free.ts               # drag/resize, backed by x/y/w/h/z (future)
    │       └── stack.ts
    │
    ├── features/                 # cross-cutting domain logic with API + store, no UI
    │   ├── doubts/
    │   │   ├── doubts.service.ts   # wraps api/client calls for this domain
    │   │   └── doubts.store.ts
    │   ├── notes/
    │   ├── tests/
    │   └── auth/
    │
    ├── ui/                       # pure design system — no stores, no API, no domain logic
    │   ├── buttons/
    │   │   ├── PrimaryButton.svelte
    │   │   ├── GhostButton.svelte
    │   │   └── IconButton.svelte
    │   ├── cards/
    │   │   └── GlassCard.svelte
    │   ├── feedback/
    │   │   ├── EmptyState.svelte
    │   │   ├── Badge.svelte
    │   │   └── ProgressBar.svelte
    │   ├── layout/
    │   │   └── SectionTitle.svelte
    │   └── typography/
    │
    ├── store/
    │   ├── app.store.ts           # theme, onboarding, demo mode
    │   ├── navigation.store.ts    # activeTab, direction, spotlight
    │   ├── widget.store.ts        # dashboard widget layout/state
    │   ├── session.store.ts       # profile, streak, xp
    │   └── settings.store.ts
    │
    ├── api/
    │   ├── client.ts              # gateway fetch wrapper — unchanged
    │   ├── endpoints.ts           # endpoint catalog — unchanged
    │   └── services/
    │       ├── auth.service.ts
    │       ├── doubts.service.ts
    │       └── notes.service.ts
    │
    ├── models/                   # types only, no logic
    │   ├── user.ts
    │   ├── note.ts
    │   ├── widget.ts
    │   └── doubt.ts
    │
    ├── motion/
    │   ├── transitions.ts        # pageEnter/pageExit/enter/exit/fade
    │   └── springs.ts
    │
    ├── data/
    │   └── seed.ts                # demo content — unchanged, isolate behind a flag eventually
    │
    └── utils/
        ├── date.ts                # fmtRelative, fmtTime, fmtDate, fmtDuration
        ├── format.ts               # tint, tintL, initials, slug
        └── index.ts
```

## 3. UI Hierarchy

```
AppShell
│
├── TopNav
├── LiveTicker
├── Spotlight                       (global overlay, opened via Cmd/Ctrl-K)
│
└── ActivePage  (keyed by tab + direction, 3D transition in/out)
     │
     └── <Page>Island                e.g. HomePage
          │
          ├── Section                page-specific layout chunk (e.g. "Today" section)
          │    └── Canvas             layout="grid" | "free" | "stack" | "svg"
          │         ├── Node          definitionId="time"   (behaviors: renderer, persistence)
          │         ├── Node          definitionId="todo"   (behaviors: renderer, datasource, persistence)
          │         └── Node          definitionId="video"  (behaviors: renderer, datasource, interaction)
          │
          └── Section
               └── Canvas             layout="free"
                    └── Node          definitionId="memo"   (behaviors: renderer, persistence)
```

There is exactly **one** `Canvas` component and **one** `Node` component in the whole app. A `Node` is deliberately empty — it has a transform (position/size) and a list of attached **behaviors**. What it looks like and does is entirely a function of which behaviors are attached and what their properties are set to. See §4.

## 4. The Node Model (Unity GameObjects + Figma Components, applied to widgets)

The registry idea from before (one component, variants as data) is correct as far as it goes, but it still has a single axis of variation (`kind`). Real customization needs widgets to be *composed* from independent capabilities — exactly the problem Unity solved with **GameObject + Component**, and that Figma solved with **Main Component / Instance + exposed properties**. Borrowing both:

| Concept | Unity | Figma | Project Delta |
|---|---|---|---|
| Empty container, no inherent behavior | `GameObject` | `Frame` | `Node.svelte` |
| Attachable capability | `Component` (script) | — | `Behavior` |
| Registered template | Prefab asset | Main Component | `NodeDefinition` (in `definitions/catalog/`) |
| Placed copy, can override props | Prefab instance in scene | Instance | `NodeInstance` (an entry in the `widgets` store array) |
| Exposed, switchable property | Component property / Variant | Component property (variant, boolean, instance-swap) | A property declared on a `Behavior`'s schema |
| Generic property editor | Inspector panel | Right-hand properties panel | `PropertyPanel.svelte` |
| Container with its own placement rules | Canvas / Layout Group | Auto Layout frame | `Canvas.svelte` + a `layouts/*` strategy |

### Node = transform + behaviors, nothing else

```ts
// what one entry in the `widgets` store array actually is
interface NodeInstance {
  id: string;
  definitionId: string;            // which NodeDefinition this instance is based on
  transform: { x: number; y: number; w: number; h: number; z: number };
  overrides?: Record<string, unknown>; // per-instance property overrides
}
```

`Node.svelte` renders nothing on its own — it reads its `definitionId`, resolves the attached behaviors, and renders each one's contribution (a `Renderer` behavior draws content; an `Interaction` behavior adds drag handles; a `Persistence` behavior wires autosave). No behaviors attached → no UI. This is the same as an empty Unity `GameObject` rendering nothing until you attach a `MeshRenderer`.

### Definitions are composed from behaviors, not hardcoded per "kind"

```ts
// widgets/definitions/catalog/video.ts
export const videoDefinition: NodeDefinition = {
  id: 'video',
  behaviors: [
    renderer({ kind: 'video' }),
    dataSource({ source: 'liveSession' }),
    interaction({ draggable: true, resizable: true })
  ],
  defaultTransform: { w: 3, h: 2 }
};

// widgets/definitions/catalog/memo.ts
export const memoDefinition: NodeDefinition = {
  id: 'memo',
  behaviors: [
    renderer({ kind: 'memo' }),
    persistence({ autosave: true })
    // no dataSource, no interaction → static, self-contained sticky note
  ],
  defaultTransform: { w: 2, h: 2 }
};
```

This is the actual payoff: a **new widget is a new combination of existing behaviors**, not new logic. A "live quiz" widget might just be `renderer(quiz) + dataSource(testsFeed) + interaction(resizable)` — reusing three behaviors that already exist for other widgets, instead of writing a bespoke component from scratch.

### Properties are declared, not hand-wired (Figma variant model)

Each behavior declares its own property schema. A `Renderer` behavior for `time` might expose `{ format: 'clock' | 'countdown' | 'streak' }` the same way a Figma component exposes a variant dropdown. `PropertyPanel.svelte` is generic — it walks every behavior attached to the selected node, reads each one's schema, and renders the right control (select / toggle / color / slider) automatically. **Adding a new property to an existing behavior gets a working settings UI for free** — nobody writes a bespoke settings form per widget.

### Instances override; definitions stay canonical (Figma instance semantics)

A `NodeInstance` can override any property its definition exposes (e.g. this particular `time` node uses `format: 'countdown'` while the definition default is `'clock'`) without forking the definition. If the definition's default later changes, every instance that *didn't* override that property picks up the new default automatically — exactly how editing a Figma Main Component propagates to its instances, except for properties an instance has explicitly overridden.

### What this buys you, beyond the simpler registry

- **Combinatorial reuse.** Five behaviors can produce far more than five widget types, because definitions are *combinations*, not a 1:1 enum-to-file mapping.
- **Free settings UI.** No bespoke "Edit Memo Widget" form vs. "Edit Video Widget" form — one `PropertyPanel.svelte` driven by schemas.
- **Real plugin story.** A third-party widget is: write one new behavior (or none, if it's a new combination of existing ones) + one new `definitions/catalog/*.ts` file. Nothing else in the app changes.
- **The cost, stated plainly:** this is more indirection than the simple registry, and it's overkill if you only ever need 8–10 fixed widget types with no user-facing "build your own widget" feature. Don't build the full `behaviors/datasource` + `behaviors/persistence` split, generic `PropertyPanel`, and instance-override semantics until there's an actual product requirement (a widget marketplace, or users composing their own dashboards) that needs it — see the phased note in §7.

### Canvas keeps its own, simpler registry

`Canvas.svelte` doesn't need the full behavior-composition treatment — a layout strategy is a single function (`place(items, bounds)`), not a bundle of independent capabilities, so the flat `layouts/*` registry from before stays as-is. Don't force every part of the system into the same pattern just for consistency; use the simplest version of the idea that fits what's actually varying.

## 5. Layer Rules

| Layer | May import store? | May call API? | May contain layout/business logic? | Reused across pages? |
|---|---|---|---|---|
| `shell/` | yes (nav/theme only) | no | shell-level only | n/a (singleton) |
| `pages/` | yes | no (delegates to `features/`) | composition only | no |
| `canvas/Canvas.svelte` | no | no | none — delegates to `layouts/*` | yes — singular |
| `canvas/layouts/*` | no | no | positioning math only | yes |
| `widgets/Node.svelte` | no | no | none — resolves + renders attached behaviors | yes — singular |
| `widgets/definitions/*` | no | no | composition only (which behaviors + defaults) | yes |
| `widgets/behaviors/renderer/kinds/*` | **no** (props only) | **no** | content rendering only | yes |
| `widgets/behaviors/datasource/*` | yes (read-only, via `features/`) | indirectly (via `features/`) | binding logic only | yes |
| `widgets/behaviors/interaction/*` | no | no | drag/resize math only | yes |
| `features/` | yes | yes | yes — this is where it lives | by domain |
| `ui/` | **no** | **no** | **no** | yes — pure primitives |
| `store/` | n/a | no | state shape + actions only | n/a |
| `api/` | no | yes | request/response shaping only | n/a |

If a file wants to break one of these rules, that's a signal it's in the wrong folder — not a reason to make an exception. In particular: a `renderer/kinds/*` file should never reach into a store or call `features/` directly — if it needs data, that's what a `datasource` behavior is for, wired in by the definition.

## 6. What Changes vs. Today

- **Widgets become a `Node` + attached behaviors**, not one file per widget and not even a flat `kind → renderer` map long-term. `HomePage.svelte`'s `{#if widget.type === 'streak'} ... {:else if}` chain is replaced first by a simple registry (Phase A below), then evolves into `Node.svelte` + `definitions/` + `behaviors/` once you actually need combinable capabilities (drag, datasource, persistence) rather than just swappable content.
- **Canvas becomes one component + strategies**, not `GridCanvas`/`FreeformCanvas`/etc. as separate components. Today's `x/y/w/h/z` fields on `DashboardWidget` are unused — `layouts/grid.ts` (a static responsive grid, what exists today) is the only registered strategy until drag/resize is real. Don't write `layouts/free.ts` speculatively. Canvas does **not** need the full behavior-composition treatment — see the note at the end of §4.
- **`features/` absorbs the logic currently inline in page `<script>` blocks** — e.g. `DoubtsPage`'s stream → REST → demo-mode fallback chain becomes `features/doubts/doubts.service.ts`, leaving the page to call one function and render state.
- **Store splits by concern**, not by current file size — the trigger for splitting `delta.svelte.ts` is a new domain getting its own store, not a line-count threshold.

## 7. Migration Plan

Do **not** do this as one rewrite PR, and do **not** build the full Node/Behavior model on day one — it's the destination, not the starting move. Two phases:

**Phase A — get to "one component, variants as data" (low risk, do this now):** ✅ done.

1. ~~**Move, don't change.** `shell/` move...~~ ✅
2. ~~**Build a flat widget shell + registry first**...~~ ✅ (superseded by Phase B below)
3. ~~**Wrap the existing grid behavior as `layouts/grid.ts`**...~~ ✅ — `Canvas.svelte` unchanged by Phase B.
4. ~~**Introduce one `features/` module**...~~ ✅ — `features/doubts/doubts.service.ts`.
5. **Split `store/`** — not yet; no second domain needs its own store.
6. **Reorganize `pages/` into per-folder + `ui/` into subfolders** — not yet; cosmetic, lowest priority.

**Phase B — evolve into Nodes + Behaviors:** ✅ started.

Trigger that actually applied: 3 of 8 widgets (`streak`, `quickStats`, `upcoming`) already duplicated "click the whole widget → navigate to a tab," hardcoded as ad-hoc `clickTarget`/`clickLabel` fields in the flat registry and branched inline in `Widget.svelte`. That's real duplication, not a hypothetical one — so step 7 below was justified, not speculative.

7. ~~**Introduce one `Behavior` type at a time**...~~ ✅ — `renderer` (every widget) and `navigation` (the 3 that need it). `widgets/behaviors/index.ts` defines both; nothing else (`datasource`, drag/resize `interaction`, `persistence`) exists yet because no widget needs them.
8. ~~**Once 2–3 behaviors exist, introduce `NodeDefinition`**...~~ ✅ — `widgets/definitions/catalog/*.ts` (one file per widget, composed from behaviors) + `widgets/definitions/registry.ts`. `Widget.svelte` + the flat `widgets/registry.ts` were fully retired (all 8 widgets needed at minimum the `renderer` behavior, so there was no partial-migration case worth keeping the old file around for).
9. **Build `PropertyPanel.svelte` last**, once at least one behavior actually has more than a fixed prop set worth exposing. Building a generic inspector before there's a second configurable property is solving a UI problem you don't have yet.
10. **`layouts/free.ts` + drag/resize** is its own feature project regardless of phase — scope it separately when the product actually commits to a rearrangeable dashboard.


## Phase C — Data-bound widgets (`datasource` behavior)

**Builds:** a `datasource` behavior kind + `widgets/behaviors/datasource/sources/*.ts`, so a widget can declare "I read from `features/doubts`" instead of the page hand-computing its data in `dataFor()`.
**Trigger:** a dashboard widget needs *live* backend data instead of seed/demo content — e.g. a "recent doubts" widget pulling from `features/doubts`, or a real analytics widget once a backend exists. Right now every widget's data is static demo content computed in `HomePage`, so there's nothing to bind yet.
**Why wait:** building this now means guessing at a binding API before there's a second real data source to generalize across — exactly one is not enough to know the right shape.

## Phase D — Interactive canvas (`interaction` behavior + `layouts/free.ts`)

**Builds:** drag/resize behavior, a `free` layout strategy using the already-present-but-unused `x/y/w/h/z` fields on `DashboardWidget`, and a `persistence` behavior to save the user's custom layout.
**Trigger:** product actually commits to "users can rearrange their own dashboard" as a real feature, not a nice-to-have.
**Why wait:** this is a meaningfully sized feature on its own (collision detection, snap-to-grid, save/restore, mobile touch handling) — bundling it into an unrelated refactor would hide its real cost.

## Phase E — Generic property inspector (`PropertyPanel.svelte`)

**Builds:** one settings UI, auto-generated from whatever schema a behavior declares, replacing any one-off "edit this widget" form.
**Trigger:** a behavior actually grows a second configurable property worth exposing (e.g. the `time` renderer gaining a `format: clock | countdown | streak` choice). One property isn't enough to justify a generic system over just hardcoding a toggle.
**Why wait:** Unity/Figma-style generic inspectors pay off once there are several heterogeneous property sets to handle uniformly — with one, you're building infrastructure for a UI problem you don't have.

## Phase F — Third-party / user-authored widgets

**Builds:** a stable, documented `Behavior`/`NodeDefinition` API surface a plugin author can target, a manifest format for declaring a new widget, and — since this is the first phase where untrusted code could run in a user's browser — a real security review (sandboxing, permission scoping, what a third-party renderer is and isn't allowed to touch).
**Trigger:** an actual product decision to let users or third parties add widgets without forking the app. This is the "complete customization" goal from earlier in this conversation, but it's a security-and-API-design project in its own right, not a natural extension of Phases B–E.
**Why wait:** opening this up before Phase C/D exist means designing a plugin contract around capabilities (data binding, drag/resize) that don't have a stable shape yet — you'd be locking in an API for things still actively changing.

## Phase G — Store split by domain

**Builds:** `auth.store.ts`, `session.store.ts`, etc., splitting `delta.svelte.ts`.
**Trigger:** a second real domain needs its own store — most likely once auth/login is actually implemented (right now `endpoints.ts` defines auth calls but nothing in the UI uses them).

## Phase H — Cosmetic reorganization

**Builds:** `pages/` into per-folder structure, `ui/` into subfolders (`buttons/`, `cards/`, etc.).
**Trigger:** none needed — purely a "whenever convenient" cleanup, lowest risk, can happen any time without waiting on a product signal.

---

**Explicitly not on this list:** multi-workspace, realtime collaboration, a 1000-component plugin ecosystem — the things the very first architecture critique you showed me proposed designing for upfront. None of those have a trigger today, and I'd want a concrete product requirement (not just "this might scale") before turning any of them into even a conditional phase like the ones above.

Each step should ship independently and be revertible on its own.
