<script lang="ts">
  // Project Delta — DoubtsPage
  // Ported from React/Next.js to Svelte 5 runes.
  //
  // Three-pane AI-tutor layout: thread list (left) | message thread (center top)
  // | ask box (center bottom, inside the same GlassCard as the messages).
  //
  // Backend flow (stream → single-shot REST → canned demo answer) now lives
  // in features/doubts/doubts.service.ts — this page only builds the
  // request + pending message and calls `askDoubt()`. See that file for the
  // full cascade description.

  import { renderMarkdown } from '$lib/markdown';
  import { delta, type DoubtMessage } from '$lib/store/delta.svelte';
  import { uid, tint } from '$lib/utils';
  import { fmtRelative } from '$lib/data/seed';
  import { enter, fade } from '$lib/motion';
  import { askDoubt } from '$lib/features/doubts/doubts.service';
  import GlassCard from '$lib/components/ui/GlassCard.svelte';
  import SectionTitle from '$lib/components/ui/SectionTitle.svelte';
  import PrimaryButton from '$lib/components/ui/PrimaryButton.svelte';
  import GhostButton from '$lib/components/ui/GhostButton.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Avatar from '$lib/components/ui/Avatar.svelte';
  import {
    HelpCircle,
    Plus,
    Send,
    Trash2,
    Pencil,
    Check,
    MessageSquare,
    PanelLeft,
    X,
    Info
  } from '@lucide/svelte';

  // Markdown parsing + sanitization is centralized in $lib/markdown.

  const SUBJECT_FILTERS = ['All', 'Physics', 'Chemistry', 'Math', 'General'] as const;
  type SubjectFilter = (typeof SUBJECT_FILTERS)[number];

  const SUBJECT_COLORS: Record<string, string> = {
    Physics: 'oklch(0.78 0 65)',
    Chemistry: 'oklch(0.72 0 160)',
    Math: 'oklch(0.8 0 300)',
    General: 'oklch(0.7 0 35)'
  };

  function subjectColor(s: string): string {
    return SUBJECT_COLORS[s] ?? 'oklch(0.7 0 35)';
  }

  // Shared class list for dynamic-color subject chips (the Svelte `Badge` only
  // exposes `variant`, not a per-instance `color` prop — same precedent as
  // LibraryPage / NotesPage / LivePage).
  const chipClass =
    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider';

  /* ------------------ State ------------------ */

  let subjectFilter = $state<SubjectFilter>('All');
  let input = $state('');
  let selectedSubject = $state<string>('General');
  let inFlight = $state(false);
  let editingTitle = $state(false);
  let titleDraft = $state('');
  let mobileSidebarOpen = $state(false);

  let messagesEndEl = $state<HTMLDivElement | null>(null);
  let textareaEl = $state<HTMLTextAreaElement | null>(null);
  let titleInputEl = $state<HTMLInputElement | null>(null);

  /* ------------------ Derived ------------------ */

  const activeThread = $derived(
    delta.doubtThreads.find((t) => t.id === delta.activeDoubtId) ?? null
  );

  const filteredThreads = $derived.by(() => {
    const sorted = [...delta.doubtThreads].sort((a, b) => b.createdAt - a.createdAt);
    if (subjectFilter === 'All') return sorted;
    return sorted.filter((t) => t.subject === subjectFilter);
  });

  /* ------------------ Effects ------------------ */

  // Auto-scroll to bottom whenever the message list grows OR the streaming
  // pending message's content changes.
  $effect(() => {
    const t = activeThread;
    if (!t) return;
    const last = t.messages[t.messages.length - 1];
    void t.messages.length;
    void last?.content;
    messagesEndEl?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  });

  // Auto-grow the textarea up to 200px tall.
  $effect(() => {
    void input;
    const el = textareaEl;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  });

  // Focus the title-edit input when entering edit mode (avoids the a11y
  // `autofocus` warning while preserving the original UX of focusing the
  // input the moment the user clicked the pencil).
  $effect(() => {
    if (editingTitle) {
      // Defer to next tick so the input has actually mounted.
      queueMicrotask(() => titleInputEl?.focus());
    }
  });

  /* ------------------ Handlers ------------------ */

  function handleNewDoubt() {
    delta.newDoubtThread('General');
    selectedSubject = 'General';
    input = '';
    mobileSidebarOpen = false;
  }

  function handleSelectThread(id: string) {
    delta.setActiveDoubt(id);
    mobileSidebarOpen = false;
    editingTitle = false;
  }

  async function handleSend() {
    const question = input.trim();
    if (!question || inFlight || !activeThread) return;

    const threadId = activeThread.id;
    const userMsg: DoubtMessage = {
      id: uid('m'),
      role: 'user',
      content: question,
      createdAt: Date.now()
    };
    const pendingId = uid('m');
    const pendingMsg: DoubtMessage = {
      id: pendingId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
      subject: selectedSubject,
      pending: true
    };

    delta.appendDoubtMessage(threadId, userMsg);
    delta.appendDoubtMessage(threadId, pendingMsg);
    input = '';
    inFlight = true;

    // Build history from the existing (non-pending) messages in this thread.
    const history = activeThread.messages
      .filter((m) => !m.pending)
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      await askDoubt(threadId, pendingId, { question, subject: selectedSubject, history });
    } finally {
      inFlight = false;
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function startEditTitle() {
    if (!activeThread) return;
    titleDraft = activeThread.title;
    editingTitle = true;
  }

  function commitTitle() {
    if (!activeThread) return;
    const next = titleDraft.trim();
    if (next) {
      // No `renameDoubtThread` action on the store — mutate the threads array
      // directly (the store exposes `$state` fields, so this propagates).
      delta.doubtThreads = delta.doubtThreads.map((t) =>
        t.id === activeThread.id ? { ...t, title: next } : t
      );
    }
    editingTitle = false;
  }

  function cancelTitle() {
    editingTitle = false;
  }

  function handleTitleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitTitle();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelTitle();
    }
  }

  function handleDeleteThread() {
    if (!activeThread) return;
    const id = activeThread.id;
    const remaining = delta.doubtThreads.filter((t) => t.id !== id);
    delta.doubtThreads = remaining;
    delta.activeDoubtId = remaining[0]?.id ?? null;
    editingTitle = false;
  }

  // Build a one-line preview of the last message in a thread, for the sidebar.
  function previewText(msgs: DoubtMessage[]): string {
    if (msgs.length === 0) return 'No messages yet';
    const last = msgs[msgs.length - 1];
    const prefix = last.role === 'user' ? 'You: ' : 'AI: ';
    const body = last.content.replace(/\s+/g, ' ').trim();
    if (!body) return last.pending ? 'Thinking…' : `${prefix}…`;
    const truncated = body.length > 60 ? body.slice(0, 60) + '…' : body;
    return prefix + truncated;
  }

  // Markdown → sanitized HTML for assistant messages.
  function parsedHtml(content: string): string {
    return renderMarkdown(content);
  }
</script>

<!-- Page-shell wrapper (matches HomePage / LibraryPage / NotesPage pattern) -->
<div class="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
  <!-- Header -->
  <div in:enter={{ delay: 0 }}>
    <SectionTitle title="Doubts" subtitle="AI tutor for JEE / CBSE / ICSE — ask anything">
      {#snippet icon()}
        <HelpCircle class="size-5" />
      {/snippet}
      {#snippet right()}
        <div class="flex items-center gap-2">
          <GhostButton class="lg:hidden" onclick={() => (mobileSidebarOpen = true)}>
            <PanelLeft class="size-3.5" /> Threads
          </GhostButton>
          <PrimaryButton onclick={handleNewDoubt}>
            <Plus class="size-4" /> New doubt
          </PrimaryButton>
        </div>
      {/snippet}
    </SectionTitle>
  </div>

  <!-- Three-pane AI-tutor layout: thread list | message thread | ask box -->
  <div
    class="grid lg:grid-cols-[18rem_1fr] gap-4 h-[calc(100vh-13rem)] min-h-[32rem]"
    in:enter={{ delay: 0.05 }}
  >
    <!-- Sidebar (desktop) -->
    <aside class="hidden lg:flex flex-col gap-3 min-h-0">
      <GlassCard class="flex flex-col h-full p-3 gap-3 min-h-0" hover={false}>
        {@render sidebarContent(true)}
      </GlassCard>
    </aside>

    <!-- Chat panel: header + messages + composer (ask box) -->
    <GlassCard class="flex flex-col overflow-hidden min-h-0" hover={false}>
      {#if !activeThread}
        <div class="flex-1 grid place-items-center">
          <EmptyState
            title="Select a doubt or start a new one"
            hint="Your AI tutor can explain concepts, solve problems, and walk through derivations step by step."
          >
            {#snippet icon()}
              <MessageSquare class="size-6" />
            {/snippet}
            {#snippet cta()}
              <PrimaryButton onclick={handleNewDoubt}>
                <Plus class="size-4" /> Start a new doubt
              </PrimaryButton>
            {/snippet}
          </EmptyState>
        </div>
      {:else}
        <!-- Demo-mode banner (subtle strip at the top of the thread pane) -->
        {#if delta.demoMode}
          <div
            class="flex items-center gap-2 px-4 py-2 border-b border-border text-[11px] leading-relaxed"
            style="background: {tint('oklch(0.8 0 65)', 0.1)}; color: oklch(0.85 0.08 65);"
          >
            <Info class="size-3.5 shrink-0" />
            <span>
              <strong>Demo mode</strong> — the AI backend isn't connected. Wire up the
              Bun+Hono service on <code class="font-mono">port 3030</code> (see
              <code class="font-mono">src/lib/api/endpoints.ts</code>) to enable live answers.
              Responses below are canned placeholders.
            </span>
          </div>
        {/if}

        <!-- Chat header: title (with edit) + subject chip + delete -->
        <div class="flex items-center gap-3 px-4 py-3 border-b border-border bg-white/[0.02]">
          <div class="min-w-0 flex-1">
            {#if editingTitle}
              <div class="flex items-center gap-2">
                <input
                  type="text"
                  value={titleDraft}
                  bind:this={titleInputEl}
                  oninput={(e) => (titleDraft = e.currentTarget.value)}
                  onkeydown={handleTitleKeydown}
                  aria-label="Edit thread title"
                  class="flex-1 min-w-0 bg-white/5 border border-border rounded-lg px-2.5 py-1.5 text-sm text-foreground outline-none focus:border-primary/50"
                />
                <button
                  type="button"
                  aria-label="Save title"
                  title="Save title"
                  onclick={commitTitle}
                  class="grid place-items-center size-8 rounded-full bg-white/5 border border-border text-foreground hover:bg-white/10 transition-colors shrink-0"
                >
                  <Check class="size-4" />
                </button>
              </div>
            {:else}
              <button
                type="button"
                onclick={startEditTitle}
                class="group flex items-center gap-2 text-left min-w-0"
                title="Rename thread"
              >
                <span class="text-sm font-semibold text-foreground truncate">{activeThread.title}</span>
                <Pencil class="size-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
              </button>
            {/if}
          </div>
          <span
            class={chipClass}
            style="background: {tint(subjectColor(activeThread.subject), 0.13)}; color: {subjectColor(activeThread.subject)};"
          >
            {activeThread.subject}
          </span>
          <button
            type="button"
            aria-label="Delete thread"
            title="Delete thread"
            onclick={handleDeleteThread}
            class="grid place-items-center size-9 rounded-full bg-white/5 border border-border text-foreground/85 hover:text-neutral-400 hover:border-neutral-400/30 hover:bg-white/10 transition-colors shrink-0"
          >
            <Trash2 class="size-4" />
          </button>
        </div>

        <!-- Messages -->
        <div class="flex-1 overflow-y-auto scroll-thin px-4 py-4 space-y-4">
          {#if activeThread.messages.length === 0}
            <div class="text-center text-sm text-muted-foreground py-8">
              Ask your first question to <span class="text-foreground font-medium">Delta AI Tutor</span>.
            </div>
          {/if}
          {#each activeThread.messages as m (m.id)}
            {@const isUser = m.role === 'user'}
            {#if isUser}
              <div class="flex justify-end">
                <div class="max-w-[85%] sm:max-w-[75%]">
                  <div class="rounded-2xl rounded-br-md bg-primary text-primary-foreground px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap">
                    {m.content}
                  </div>
                  <div class="text-[10px] text-muted-foreground mt-1 text-right">
                    {fmtRelative(m.createdAt)}
                  </div>
                </div>
              </div>
            {:else}
              <div class="flex justify-start gap-2.5">
                <Avatar name="Delta AI" size={32} color="oklch(0.72 0 160)" />
                <div class="max-w-[85%] sm:max-w-[75%]">
                  <div class="rounded-2xl rounded-bl-md glass px-4 py-3 text-sm text-foreground leading-relaxed min-h-[2.5rem]">
                    {#if m.pending}
                      <!-- "thinking…" animation: three pulsing dots until first token arrives -->
                      <div class="flex items-center gap-1 py-1" aria-label="AI is typing">
                        <span class="size-1.5 rounded-full bg-muted-foreground delta-typing-dot" style="animation-delay: 0ms;"></span>
                        <span class="size-1.5 rounded-full bg-muted-foreground delta-typing-dot" style="animation-delay: 150ms;"></span>
                        <span class="size-1.5 rounded-full bg-muted-foreground delta-typing-dot" style="animation-delay: 300ms;"></span>
                        <span class="sr-only">AI is typing…</span>
                      </div>
                    {:else}
                      <div class="doubts-prose">
                        {@html parsedHtml(m.content)}
                      </div>
                    {/if}
                  </div>
                  <div class="text-[10px] text-muted-foreground mt-1">
                    Delta AI · {fmtRelative(m.createdAt)}{#if m.subject && m.subject !== 'General'} · {m.subject}{/if}{#if m.demo} · demo{/if}
                  </div>
                </div>
              </div>
            {/if}
          {/each}
          <div bind:this={messagesEndEl}></div>
        </div>

        <!-- Composer (ask box): subject chips + textarea + Send button -->
        <div class="border-t border-border bg-white/[0.02] px-4 py-3 space-y-2">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10px] uppercase tracking-wider text-muted-foreground mr-1">Subject:</span>
            {#each SUBJECT_FILTERS.filter((s) => s !== 'All') as s (s)}
              <GhostButton active={selectedSubject === s} onclick={() => (selectedSubject = s)} class="px-2.5 py-1">
                {s}
              </GhostButton>
            {/each}
          </div>
          <div class="flex items-end gap-2">
            <textarea
              bind:this={textareaEl}
              value={input}
              oninput={(e) => (input = e.currentTarget.value)}
              onkeydown={handleKeyDown}
              placeholder="Ask anything — concepts, problems, derivations… (Enter to send, Shift+Enter for newline)"
              rows="1"
              aria-label="Ask your AI tutor"
              class="flex-1 resize-none bg-white/5 border border-border rounded-2xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none focus:border-primary/40 min-h-[3.5rem] scroll-thin"
            ></textarea>
            <PrimaryButton
              onclick={handleSend}
              disabled={inFlight || !input.trim()}
              class="rounded-2xl px-4 py-3"
            >
              <Send class="size-4" />
              <span class="sr-only">Send</span>
            </PrimaryButton>
          </div>
        </div>
      {/if}
    </GlassCard>
  </div>
</div>

<!-- Mobile sidebar drawer (lg:hidden trigger in the SectionTitle header) -->
{#if mobileSidebarOpen}
  <div class="fixed inset-0 z-50 lg:hidden flex">
    <button
      type="button"
      aria-label="Close threads panel"
      class="absolute inset-0 bg-black/60 backdrop-blur-sm cursor-default"
      onclick={() => (mobileSidebarOpen = false)}
      in:fade={{ duration: 150 }}
    ></button>
    <div
      class="relative left-0 top-0 bottom-0 w-80 max-w-[85vw] p-3 bg-background/95 border-r border-border overflow-y-auto scroll-thin"
      in:enter={{ duration: 220, y: 0 }}
    >
      <div class="flex items-center justify-between mb-3 px-1">
        <span class="text-sm font-semibold text-foreground">Doubt threads</span>
        <button
          type="button"
          aria-label="Close"
          title="Close"
          onclick={() => (mobileSidebarOpen = false)}
          class="grid place-items-center size-8 rounded-full bg-white/5 border border-border text-foreground hover:bg-white/10 transition-colors"
        >
          <X class="size-4" />
        </button>
      </div>
      <GlassCard class="flex flex-col p-3 gap-3" hover={false}>
        {@render sidebarContent(false)}
      </GlassCard>
    </div>
  </div>
{/if}

{#snippet sidebarContent(desktop: boolean)}
  <PrimaryButton onclick={handleNewDoubt} class="w-full">
    <Plus class="size-4" /> New doubt
  </PrimaryButton>

  <div class="flex flex-wrap gap-1.5">
    {#each SUBJECT_FILTERS as s (s)}
      <GhostButton active={subjectFilter === s} onclick={() => (subjectFilter = s)} class="px-2.5 py-1">
        {s}
      </GhostButton>
    {/each}
  </div>

  <div class="text-[10px] uppercase tracking-wider text-muted-foreground px-1">
    {filteredThreads.length} {filteredThreads.length === 1 ? 'thread' : 'threads'}
  </div>

  <div class={'space-y-1.5 ' + (desktop ? 'flex-1 overflow-y-auto scroll-thin -mx-1 px-1 min-h-0' : '')}>
    {#if filteredThreads.length === 0}
      <div class="text-center text-xs text-muted-foreground py-8 px-3">
        No doubts yet in this subject. Tap "New doubt" to ask your first question.
      </div>
    {:else}
      {#each filteredThreads as t (t.id)}
        {@const color = subjectColor(t.subject)}
        {@const isActive = t.id === delta.activeDoubtId}
        <button
          type="button"
          onclick={() => handleSelectThread(t.id)}
          class={`w-full text-left rounded-xl px-3 py-2.5 transition-all border ${isActive ? 'bg-primary/10 border-primary/30' : 'bg-white/[0.02] border-transparent hover:bg-white/5 hover:border-border'}`}
        >
          <div class="flex items-center gap-2 mb-1">
            <span class="size-1.5 rounded-full shrink-0" style="background: {color};"></span>
            <span class="text-xs font-medium text-foreground line-clamp-1 flex-1">{t.title}</span>
          </div>
          <div class="text-[10px] text-muted-foreground/80 line-clamp-1 mb-1">
            {previewText(t.messages)}
          </div>
          <div class="flex items-center justify-between text-[10px] text-muted-foreground">
            <span>{t.subject}</span>
            <span>{fmtRelative(t.createdAt)}</span>
          </div>
        </button>
      {/each}
    {/if}
  </div>
{/snippet}

<style>
  /* "thinking…" pulsing dots — three dots, staggered. */
  @keyframes delta-typing {
    0%,
    80%,
    100% {
      opacity: 0.35;
      transform: translateY(0);
    }
    40% {
      opacity: 1;
      transform: translateY(-3px);
    }
  }
  .delta-typing-dot {
    animation: delta-typing 0.9s ease-in-out infinite;
  }

  /* Markdown prose for assistant responses (scoped; global because the HTML
     is injected via {@html}, so Svelte's component scoping can't reach it). */
  .doubts-prose :global(h1) {
    font-size: 1.05rem;
    font-weight: 700;
    color: var(--color-foreground);
    margin: 0.6rem 0 0.4rem;
    line-height: 1.3;
  }
  .doubts-prose :global(h2) {
    font-size: 0.95rem;
    font-weight: 700;
    color: var(--color-foreground);
    margin: 0.55rem 0 0.35rem;
    line-height: 1.3;
  }
  .doubts-prose :global(h3) {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--color-foreground);
    margin: 0.45rem 0 0.3rem;
    line-height: 1.35;
  }
  .doubts-prose :global(p) {
    font-size: 0.875rem;
    line-height: 1.6;
    color: var(--color-foreground);
    margin: 0.4rem 0;
  }
  .doubts-prose :global(ul) {
    list-style: disc;
    padding-left: 1.25rem;
    margin: 0.4rem 0;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }
  .doubts-prose :global(ol) {
    list-style: decimal;
    padding-left: 1.5rem;
    margin: 0.4rem 0;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }
  .doubts-prose :global(li) {
    font-size: 0.875rem;
    line-height: 1.6;
    color: var(--color-foreground);
  }
  .doubts-prose :global(li::marker) {
    color: var(--color-muted-foreground);
  }
  .doubts-prose :global(strong) {
    font-weight: 600;
    color: var(--color-foreground);
  }
  .doubts-prose :global(em) {
    font-style: italic;
  }
  .doubts-prose :global(code) {
    font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: 0.75rem;
    background: oklch(1 0 0 / 0.1);
    color: var(--color-primary);
    padding: 0.1rem 0.35rem;
    border-radius: 0.3rem;
  }
  .doubts-prose :global(pre) {
    background: oklch(1 0 0 / 0.05);
    border: 1px solid var(--color-border);
    border-radius: 0.5rem;
    padding: 0.75rem 0.9rem;
    overflow-x: auto;
    margin: 0.5rem 0;
  }
  .doubts-prose :global(pre code) {
    background: transparent;
    color: var(--color-foreground);
    padding: 0;
    font-size: 0.78rem;
  }
  .doubts-prose :global(blockquote) {
    border-left: 3px solid var(--color-primary);
    padding: 0.1rem 0 0.1rem 0.85rem;
    margin: 0.5rem 0;
    color: var(--color-muted-foreground);
    font-style: italic;
  }
  .doubts-prose :global(a) {
    color: var(--color-primary);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .doubts-prose :global(table) {
    width: 100%;
    border-collapse: collapse;
    margin: 0.5rem 0;
    font-size: 0.78rem;
  }
  .doubts-prose :global(th),
  .doubts-prose :global(td) {
    border: 1px solid var(--color-border);
    padding: 0.35rem 0.55rem;
    text-align: left;
  }
  .doubts-prose :global(th) {
    background: oklch(1 0 0 / 0.05);
    font-weight: 600;
    color: var(--color-foreground);
  }
  .doubts-prose :global(hr) {
    border: 0;
    border-top: 1px solid var(--color-border);
    margin: 0.75rem 0;
  }
  .doubts-prose :global(:first-child) {
    margin-top: 0;
  }
  .doubts-prose :global(:last-child) {
    margin-bottom: 0;
  }
</style>
