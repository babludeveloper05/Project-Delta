<script lang="ts">
  // Project Delta — NotesPage
  // Ported from React/Next.js to Svelte 5 runes.

  import { renderMarkdown } from '$lib/markdown';
  import { delta, type Note } from '$lib/store/delta.svelte';
  import { uid, tint } from '$lib/utils';
  import { fmtRelative } from '$lib/data/seed';
  import { enter } from '$lib/motion';
  import GlassCard from '$lib/components/ui/GlassCard.svelte';
  import SectionTitle from '$lib/components/ui/SectionTitle.svelte';
  import PrimaryButton from '$lib/components/ui/PrimaryButton.svelte';
  import GhostButton from '$lib/components/ui/GhostButton.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import {
    StickyNote,
    Plus,
    Search,
    Pin,
    PinOff,
    Trash2,
    Eye,
    Hash
  } from '@lucide/svelte';

  // Markdown parsing + sanitization is centralized in $lib/markdown.

  const TAGS = ['Physics', 'Chemistry', 'Math', 'General'] as const;
  type Tag = (typeof TAGS)[number];

  // Tag filter chips at the top of the sidebar (All + each known tag).
  const TAG_FILTERS: readonly string[] = ['All', ...TAGS];

  function tagColor(tag: string): string {
    const map: Record<string, string> = {
      Physics: 'oklch(0.78 0 65)',
      Chemistry: 'oklch(0.72 0 160)',
      Math: 'oklch(0.8 0 300)',
      General: 'oklch(0.6 0 60)'
    };
    return map[tag] ?? 'oklch(0.6 0 60)';
  }

  // Sidebar filter state
  let query = $state('');
  let tagFilter = $state<string>('All');

  // Active note derived from delta store
  const activeNote = $derived(
    delta.notes.find((n) => n.id === delta.activeNoteId) ?? null
  );

  // Filter by tag + search query (title/body), then sort: pinned first, then updatedAt desc.
  const sortedFiltered = $derived.by(() => {
    let list = delta.notes;
    if (tagFilter !== 'All') {
      list = list.filter((n) => n.tag === tagFilter);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });
  });

  const pinned = $derived(sortedFiltered.filter((n) => n.pinned));
  const others = $derived(sortedFiltered.filter((n) => !n.pinned));

  // Editor local state — initialized from activeNote, reset when switching notes.
  // The $effect below syncs local state from the store whenever the *id* of the
  // active note changes (NOT on every keystroke save — that would clobber the
  // user's in-progress edits).
  let title = $state('');
  let body = $state('');
  let tag = $state<Tag>('General');
  let pinnedLocal = $state(false);
  let lastSaved = $state(Date.now());

  let prevNoteId: string | null = null;
  $effect(() => {
    const n = activeNote;
    if (!n) {
      prevNoteId = null;
      return;
    }
    if (n.id !== prevNoteId) {
      prevNoteId = n.id;
      title = n.title;
      body = n.body;
      tag = (TAGS as readonly string[]).includes(n.tag) ? (n.tag as Tag) : 'General';
      pinnedLocal = n.pinned;
      lastSaved = n.updatedAt;
    }
  });

  const wordCount = $derived.by(() => {
    const t = body.trim();
    if (!t) return 0;
    return t.split(/\s+/).length;
  });

  // Markdown preview HTML (empty string when body is blank), sanitized.
  const previewHtml = $derived.by(() => {
    if (!body.trim()) return '';
    return renderMarkdown(body);
  });

  function handleNewNote() {
    delta.upsertNote({
      id: uid('n'),
      title: 'Untitled',
      body: '',
      tag: 'General',
      updatedAt: Date.now(),
      pinned: false
    });
  }

  function handleSelect(id: string) {
    delta.setActiveNote(id);
  }

  function handleDelete() {
    if (activeNote) delta.deleteNote(activeNote.id);
  }

  // Commit the editor's local state back to the delta store. Called on every
  // title/body/tag/pin change (matches the original React which called upsert
  // on every keystroke). `patch` overrides specific fields for the change that
  // triggered the commit (so the committed note has the freshest value even
  // before Svelte re-renders the local $state).
  function commit(patch: Partial<Note> = {}) {
    const n = activeNote;
    if (!n) return;
    const updated: Note = {
      ...n,
      title,
      body,
      tag,
      pinned: pinnedLocal,
      updatedAt: Date.now(),
      ...patch
    };
    lastSaved = updated.updatedAt;
    delta.upsertNote(updated);
  }

  function onTitle(v: string) {
    title = v;
    commit({ title: v });
  }
  function onBody(v: string) {
    body = v;
    commit({ body: v });
  }
  function onTag(t: Tag) {
    tag = t;
    commit({ tag: t });
  }
  function onPin() {
    pinnedLocal = !pinnedLocal;
    commit({ pinned: pinnedLocal });
  }
</script>

<!-- PageShell equivalent -->
<div class="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
  <!-- Header -->
  <div in:enter={{ delay: 0 }}>
    <SectionTitle title="Notes" subtitle="Your personal knowledge base">
      {#snippet icon()}
        <StickyNote class="size-5" />
      {/snippet}
      {#snippet right()}
        <PrimaryButton onclick={handleNewNote}>
          <Plus class="size-4" /> New note
        </PrimaryButton>
      {/snippet}
    </SectionTitle>
  </div>

  <!-- Three-pane layout: sidebar | editor | live preview -->
  <div
    class="grid grid-cols-1 lg:grid-cols-[18rem_minmax(0,1fr)_minmax(0,1fr)] gap-4 items-start"
    in:enter={{ delay: 0.05 }}
  >
    <!-- Sidebar -->
    <div class="lg:sticky lg:top-24">
      <GlassCard class="p-4 delta-component-enter" hover={false}>
        <!-- Tag filter chips (All / Physics / Chemistry / Math / General) -->
        <div class="flex items-center gap-1.5 flex-wrap mb-3">
          {#each TAG_FILTERS as f (f)}
            <GhostButton active={tagFilter === f} onclick={() => (tagFilter = f)}>
              {#if f !== 'All'}
                <span class="size-1.5 rounded-full" style="background: {tagColor(f)};"></span>
              {/if}
              {f}
            </GhostButton>
          {/each}
        </div>

        <!-- Search -->
        <div class="relative mb-3">
          <Search class="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            value={query}
            oninput={(e) => (query = e.currentTarget.value)}
            placeholder="Search notes…"
            aria-label="Search notes"
            class="w-full pl-8 h-8 text-xs rounded-full bg-white/5 border border-border text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-primary/40 delta-focusable"
          />
        </div>

        <!-- Pinned section -->
        {#if pinned.length > 0}
          <div class="mb-3">
            <div class="flex items-center gap-1.5 px-1 mb-1.5">
              <Pin class="size-3 text-primary" />
              <span class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Pinned
              </span>
            </div>
            <div class="space-y-1.5">
              {#each pinned as n (n.id)}
                {@const color = tagColor(n.tag)}
                <button
                  type="button"
                  onclick={() => handleSelect(n.id)}
                  class={`w-full text-left rounded-lg border px-2.5 py-2 transition-colors delta-focusable ${n.id === delta.activeNoteId ? 'border-primary/40 bg-primary/5' : 'border-border/50 bg-white/3 hover:bg-white/5 hover:border-border'}`}
                >
                  <div class="flex items-center gap-1.5 mb-0.5">
                    <Pin class="size-2.5 text-primary shrink-0" />
                    <span class="text-xs font-semibold text-foreground truncate flex-1">
                      {n.title || 'Untitled'}
                    </span>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <span
                      class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                      style="background: {tint(color, 0.13)}; color: {color};"
                    >
                      {n.tag}
                    </span>
                    <span class="text-[10px] text-muted-foreground ml-auto">
                      {fmtRelative(n.updatedAt)}
                    </span>
                  </div>
                </button>
              {/each}
            </div>
          </div>
        {/if}

        <!-- All notes -->
        <div>
          <div class="flex items-center justify-between px-1 mb-1.5">
            <span class="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              All notes
            </span>
            <span class="text-[10px] text-muted-foreground">{others.length}</span>
          </div>
          {#if others.length === 0}
            <div class="text-[11px] text-muted-foreground px-2 py-6 text-center">
              {query.trim() || tagFilter !== 'All' ? 'No matches.' : 'No notes yet.'}
            </div>
          {:else}
            <div class="max-h-[55vh] overflow-y-auto scroll-thin space-y-1.5 pr-1">
              {#each others as n (n.id)}
                {@const color = tagColor(n.tag)}
                <button
                  type="button"
                  onclick={() => handleSelect(n.id)}
                  class={`w-full text-left rounded-lg border px-2.5 py-2 transition-colors delta-focusable ${n.id === delta.activeNoteId ? 'border-primary/40 bg-primary/5' : 'border-border/50 bg-white/3 hover:bg-white/5 hover:border-border'}`}
                >
                  <div class="flex items-center gap-1.5 mb-0.5">
                    <span class="text-xs font-semibold text-foreground truncate flex-1">
                      {n.title || 'Untitled'}
                    </span>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <span
                      class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                      style="background: {tint(color, 0.13)}; color: {color};"
                    >
                      {n.tag}
                    </span>
                    <span class="text-[10px] text-muted-foreground ml-auto">
                      {fmtRelative(n.updatedAt)}
                    </span>
                  </div>
                </button>
              {/each}
            </div>
          {/if}
        </div>
      </GlassCard>
    </div>

    <!-- Editor + Preview (or empty state) -->
    {#if activeNote}
      <!-- Editor pane -->
      <div class="min-w-0">
        <GlassCard class="delta-component-enter flex flex-col" hover={false}>
          <!-- Header row: tag chip + last-saved + pin/delete -->
          <div class="flex items-center justify-between gap-2 px-4 py-3 border-b border-border/60">
            <div class="flex items-center gap-2 min-w-0">
              <span
                class="grid place-items-center size-7 rounded-lg shrink-0"
                style="background: {tint(tagColor(tag), 0.13)}; color: {tagColor(tag)};"
              >
                <Hash class="size-3.5" />
              </span>
              <span class="text-xs text-muted-foreground truncate">
                Last saved {fmtRelative(lastSaved)}
              </span>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onclick={onPin}
                aria-label={pinnedLocal ? 'Unpin note' : 'Pin note'}
                class={`grid place-items-center size-8 rounded-full border transition-colors delta-focusable ${pinnedLocal ? 'bg-primary/15 border-primary/40 text-primary' : 'bg-white/5 border-border text-muted-foreground hover:text-foreground hover:bg-white/10'}`}
              >
                {#if pinnedLocal}
                  <Pin class="size-3.5" />
                {:else}
                  <PinOff class="size-3.5" />
                {/if}
              </button>
              <button
                type="button"
                onclick={handleDelete}
                aria-label="Delete note"
                class="grid place-items-center size-8 rounded-full bg-white/5 border border-border text-muted-foreground hover:text-neutral-400 hover:bg-neutral-500/10 transition-colors delta-focusable"
              >
                <Trash2 class="size-3.5" />
              </button>
            </div>
          </div>

          <!-- Title + tag selector -->
          <div class="px-4 pt-4">
            <input
              type="text"
              value={title}
              oninput={(e) => onTitle(e.currentTarget.value)}
              placeholder="Untitled note"
              aria-label="Note title"
              class="w-full bg-transparent border-0 outline-none text-2xl font-semibold text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
            />
            <div class="flex items-center gap-1.5 flex-wrap mt-3">
              {#each TAGS as t (t)}
                <GhostButton active={tag === t} onclick={() => onTag(t)}>
                  <span class="size-1.5 rounded-full" style="background: {tagColor(t)};"></span>
                  {t}
                </GhostButton>
              {/each}
            </div>
          </div>

          <!-- Body textarea (monospace, plain) -->
          <div class="px-4 pt-3 flex-1">
            <textarea
              value={body}
              oninput={(e) => onBody(e.currentTarget.value)}
              placeholder="Start writing in markdown…"
              aria-label="Note body"
              rows="18"
              class="w-full font-mono text-sm min-h-[50vh] bg-white/3 border border-border/60 rounded-lg p-3 text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-primary/40 delta-focusable resize-y scroll-thin"
            ></textarea>
          </div>

          <!-- Footer: word count + last updated relative time -->
          <div class="flex items-center justify-between gap-2 px-4 py-2.5 border-t border-border/60 text-[11px] text-muted-foreground">
            <span>{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
            <span>Updated {fmtRelative(lastSaved)}</span>
          </div>
        </GlassCard>
      </div>

      <!-- Live preview pane -->
      <div class="min-w-0">
        <GlassCard class="delta-component-enter flex flex-col" hover={false}>
          <div class="flex items-center gap-2 px-4 py-3 border-b border-border/60">
            <Eye class="size-3.5 text-muted-foreground" />
            <span class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Preview
            </span>
          </div>
          <div class="px-5 py-4 min-h-[50vh] max-h-[70vh] overflow-y-auto scroll-thin notes-prose">
            {#if previewHtml}
              {@html previewHtml}
            {:else}
              <div class="text-sm text-muted-foreground text-center py-10">
                Nothing to preview yet — start writing.
              </div>
            {/if}
          </div>
        </GlassCard>
      </div>
    {:else}
      <!-- Empty state spanning editor + preview columns -->
      <div class="lg:col-span-2 min-w-0">
        <GlassCard class="delta-component-enter" hover={false}>
          <EmptyState
            title="Select a note"
            hint="Pick a note from the sidebar, or create a new one to start writing."
          >
            {#snippet icon()}
              <StickyNote class="size-6" />
            {/snippet}
            {#snippet cta()}
              <PrimaryButton onclick={handleNewNote}>
                <Plus class="size-4" /> New note
              </PrimaryButton>
            {/snippet}
          </EmptyState>
        </GlassCard>
      </div>
    {/if}
  </div>
</div>

<!-- Markdown preview typography (scoped to the .notes-prose wrapper). -->
<style>
  .notes-prose :global(h1) {
    font-size: 1.375rem;
    font-weight: 700;
    color: var(--color-foreground);
    margin: 1rem 0 0.5rem;
    line-height: 1.25;
  }
  .notes-prose :global(h2) {
    font-size: 1.125rem;
    font-weight: 700;
    color: var(--color-foreground);
    margin: 0.85rem 0 0.4rem;
    line-height: 1.3;
  }
  .notes-prose :global(h3) {
    font-size: 1rem;
    font-weight: 600;
    color: var(--color-foreground);
    margin: 0.65rem 0 0.3rem;
    line-height: 1.35;
  }
  .notes-prose :global(p) {
    font-size: 0.875rem;
    line-height: 1.6;
    color: var(--color-foreground);
    margin: 0.4rem 0;
  }
  .notes-prose :global(ul) {
    list-style: disc;
    padding-left: 1.25rem;
    margin: 0.4rem 0;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  .notes-prose :global(ol) {
    list-style: decimal;
    padding-left: 1.5rem;
    margin: 0.4rem 0;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  .notes-prose :global(li) {
    font-size: 0.875rem;
    line-height: 1.6;
    color: var(--color-foreground);
  }
  .notes-prose :global(li::marker) {
    color: var(--color-muted-foreground);
  }
  .notes-prose :global(strong) {
    font-weight: 600;
    color: var(--color-foreground);
  }
  .notes-prose :global(em) {
    font-style: italic;
  }
  .notes-prose :global(code) {
    font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: 0.75rem;
    background: oklch(1 0 0 / 0.1);
    color: var(--color-primary);
    padding: 0.1rem 0.35rem;
    border-radius: 0.3rem;
  }
  .notes-prose :global(pre) {
    background: oklch(1 0 0 / 0.05);
    border: 1px solid var(--color-border);
    border-radius: 0.5rem;
    padding: 0.75rem 0.9rem;
    overflow-x: auto;
    margin: 0.5rem 0;
  }
  .notes-prose :global(pre code) {
    background: transparent;
    color: var(--color-foreground);
    padding: 0;
    font-size: 0.78rem;
  }
  .notes-prose :global(blockquote) {
    border-left: 3px solid var(--color-primary);
    padding: 0.1rem 0 0.1rem 0.85rem;
    margin: 0.5rem 0;
    color: var(--color-muted-foreground);
    font-style: italic;
  }
  .notes-prose :global(a) {
    color: var(--color-primary);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .notes-prose :global(a:hover) {
    filter: brightness(1.15);
  }
  .notes-prose :global(table) {
    width: 100%;
    border-collapse: collapse;
    margin: 0.5rem 0;
    font-size: 0.8rem;
  }
  .notes-prose :global(th),
  .notes-prose :global(td) {
    border: 1px solid var(--color-border);
    padding: 0.35rem 0.55rem;
    text-align: left;
  }
  .notes-prose :global(th) {
    background: oklch(1 0 0 / 0.05);
    font-weight: 600;
    color: var(--color-foreground);
  }
  .notes-prose :global(hr) {
    border: 0;
    border-top: 1px solid var(--color-border);
    margin: 0.75rem 0;
  }
  .notes-prose :global(h1:first-child),
  .notes-prose :global(h2:first-child),
  .notes-prose :global(h3:first-child),
  .notes-prose :global(p:first-child) {
    margin-top: 0;
  }
</style>
