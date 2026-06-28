<script lang="ts">
  // Project Delta — LibraryPage
  // Ported from React/Next.js to Svelte 5 runes.

  import { VIDEOS, SUBJECTS, fmtDuration, type VideoItem } from '$lib/data/seed';
  import { tint } from '$lib/utils';
  import { enter, scaleIn, scaleOut, fade } from '$lib/motion';
  import GlassCard from '$lib/components/ui/GlassCard.svelte';
  import SectionTitle from '$lib/components/ui/SectionTitle.svelte';
  import Stat from '$lib/components/ui/Stat.svelte';
  import GhostButton from '$lib/components/ui/GhostButton.svelte';
  import {
    Library,
    Film,
    PlayCircle,
    CircleCheckBig,
    Clock,
    User,
    Bookmark,
    X
  } from '@lucide/svelte';

  type Filter = 'All' | 'Physics' | 'Chemistry' | 'Math';
  const FILTERS: Filter[] = ['All', 'Physics', 'Chemistry', 'Math'];

  // Difficulty badge color (constant — matches original `oklch(0.6 0 60)`).
  const DIFFICULTY_COLOR = 'oklch(0.6 0 60)';

  // Shared class list for dynamic-color chips (the Svelte Badge only exposes
  // `variant`, not a per-instance `color` prop, so we hand-render the chip
  // with the exact same classes + inline-style background/color as the
  // original React `Badge`).
  const badgeClass =
    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider';

  function subjectColor(name: string): string {
    return SUBJECTS.find((s) => s.name === name)?.color ?? 'oklch(0.78 0 65)';
  }

  function fmtWatchTime(seconds: number): string {
    const totalMinutes = Math.floor(seconds / 60);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    if (h === 0) return `${m}m`;
    return `${h}h ${m}m`;
  }

  let filter = $state<Filter>('All');
  let activeVideo = $state<VideoItem | null>(null);

  const filtered = $derived(
    filter === 'All' ? VIDEOS : VIDEOS.filter((v) => v.subject === filter)
  );

  const stats = $derived.by(() => {
    const total = VIDEOS.length;
    const watched = VIDEOS.filter((v) => v.watched > 0).length;
    const totalWatchedSec = VIDEOS.reduce((sum, v) => sum + v.watched, 0);
    return { total, watched, totalWatchedSec };
  });

  // Dialog-time derivations (null-safe so the markup below can reference them
  // without re-narrowing `activeVideo` inside the {#if} block).
  const activeColor = $derived(
    activeVideo ? subjectColor(activeVideo.subject) : 'oklch(0.78 0 65)'
  );
  const activeWatchedPct = $derived(
    activeVideo
      ? activeVideo.duration === 0
        ? 0
        : activeVideo.watched / activeVideo.duration
      : 0
  );
  const activeIsComplete = $derived(
    !!activeVideo && activeVideo.watched >= activeVideo.duration && activeVideo.duration > 0
  );

  function openVideo(v: VideoItem) {
    activeVideo = v;
  }

  function closeDialog() {
    activeVideo = null;
  }

  function onBackdropClick(e: MouseEvent) {
    // Only close if the click landed on the backdrop itself, not the inner card.
    if (e.target === e.currentTarget) closeDialog();
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && activeVideo) closeDialog();
  }

  // Hand-rolled SVG play-circle icon for the play-button overlays (per task
  // instructions — not pulled from lucide). Rendered as a Snippet so the
  // grid-card overlay (size-7) and the dialog mock player (size-9) share one
  // source of truth.
  function playIconClass(sizeClass: string): string {
    return sizeClass;
  }
</script>

<svelte:window onkeydown={onKeydown} />

<!-- PageShell equivalent -->
<div class="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
  <!-- Header + subject filters -->
  <div in:enter={{ delay: 0 }}>
    <SectionTitle
      title="Library"
      subtitle="Concept videos, deep-dives, and replays"
    >
      {#snippet icon()}
        <Library class="size-5" />
      {/snippet}
      {#snippet right()}
        <div class="flex items-center gap-1.5 flex-wrap">
          {#each FILTERS as f (f)}
            <GhostButton active={filter === f} onclick={() => (filter = f)}>{f}</GhostButton>
          {/each}
        </div>
      {/snippet}
    </SectionTitle>
  </div>

  <!-- Stats row -->
  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5" in:enter={{ delay: 0.05 }}>
    <GlassCard class="p-4 delta-component-enter" hover={false}>
      <Stat
        label="Total videos"
        value={`${stats.total}`}
        delta="across 3 subjects"
        accent="oklch(0.78 0 65)"
      >
        {#snippet icon()}<Film class="size-5" />{/snippet}
      </Stat>
    </GlassCard>
    <GlassCard class="p-4 delta-component-enter" hover={false}>
      <Stat
        label="Watched"
        value={`${stats.watched} / ${stats.total}`}
        delta="started or completed"
        accent="oklch(0.72 0 160)"
      >
        {#snippet icon()}<PlayCircle class="size-5" />{/snippet}
      </Stat>
    </GlassCard>
    <GlassCard class="p-4 delta-component-enter" hover={false}>
      <Stat
        label="Watch time"
        value={fmtWatchTime(stats.totalWatchedSec)}
        delta="total time invested"
        accent="oklch(0.8 0 300)"
      >
        {#snippet icon()}<Clock class="size-5" />{/snippet}
      </Stat>
    </GlassCard>
  </div>

  <!-- Video grid -->
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
    {#each filtered as v, i (v.id)}
      {@const color = subjectColor(v.subject)}
      {@const watchedPct = v.duration === 0 ? 0 : v.watched / v.duration}
      {@const isComplete = v.watched >= v.duration && v.duration > 0}
      <div class="group h-full" in:enter={{ delay: 0.1 + Math.min(i, 8) * 0.04 }}>
        <button
          type="button"
          class="block w-full h-full text-left bg-transparent border-0 p-0 cursor-pointer"
          onclick={() => openVideo(v)}
          aria-label="Open {v.title}"
        >
          <GlassCard class="overflow-hidden delta-component-enter h-full flex flex-col" hover>
            <!-- Thumbnail -->
            <div class="relative h-36 shrink-0" style="background: {v.thumbnail};">
              <div class="absolute inset-0 bg-black/20"></div>
              <!-- Play button overlay (hand-rolled SVG per task spec) -->
              <div class="absolute inset-0 grid place-items-center">
                <span
                  class="grid place-items-center size-12 rounded-full bg-white/15 backdrop-blur-md border border-white/30 text-white transition-transform duration-300 group-hover:scale-110"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    class={playIconClass('size-7')}
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <polygon points="16 12 10 8 10 16" fill="currentColor" stroke="none" />
                  </svg>
                </span>
              </div>
              <!-- Duration badge -->
              <span
                class="absolute bottom-2 right-2 rounded-md bg-black/65 backdrop-blur-sm px-1.5 py-0.5 text-[10px] font-mono text-white"
              >
                {fmtDuration(v.duration)}
              </span>
              <!-- Complete check -->
              {#if isComplete}
                <span
                  class="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/60 backdrop-blur-sm px-2 py-0.5 text-[10px] font-semibold text-white"
                >
                  <CircleCheckBig size={12} color={color} />
                  Done
                </span>
              {/if}
              <!-- Watched progress bar -->
              <div class="absolute bottom-0 left-0 right-0 h-1 bg-black/30">
                <div
                  class="h-full transition-all"
                  style="width: {Math.min(100, watchedPct * 100)}%; background: {color}; box-shadow: 0 0 8px -1px {color};"
                ></div>
              </div>
            </div>

            <!-- Body -->
            <div class="p-3.5 flex flex-col flex-1">
              <div class="text-sm font-semibold text-foreground leading-snug line-clamp-2 min-h-[2.5rem]">
                {v.title}
              </div>
              <div class="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-1.5">
                <User class="size-3" />
                <span class="truncate">{v.instructor}</span>
              </div>
              <div class="mt-2.5 flex items-center gap-1.5 flex-wrap">
                <span
                  class={badgeClass}
                  style="background: {tint(color, 0.13)}; color: {color};"
                >{v.subject}</span>
                <span
                  class={badgeClass}
                  style="background: {tint(DIFFICULTY_COLOR, 0.13)}; color: {DIFFICULTY_COLOR};"
                >{v.difficulty}</span>
              </div>
            </div>
          </GlassCard>
        </button>
      </div>
    {/each}
  </div>

  {#if filtered.length === 0}
    <div class="mt-4" in:enter={{ delay: 0.1 }}>
      <GlassCard class="p-10 delta-component-enter" hover={false}>
        <div class="text-sm text-muted-foreground text-center">
          No videos in this category yet.
        </div>
      </GlassCard>
    </div>
  {/if}
</div>

<!-- Mock player dialog (static placeholder, no real playback) -->
{#if activeVideo}
  <div
    class="fixed inset-0 z-50 grid place-items-center p-4"
    role="presentation"
    onclick={onBackdropClick}
  >
    <!-- Backdrop -->
    <div
      class="absolute inset-0 bg-black/60 backdrop-blur-sm"
      in:fade={{ duration: 160 }}
      out:fade={{ duration: 120 }}
      aria-hidden="true"
    ></div>

    <!-- Dialog card -->
    <div
      class="relative w-full sm:max-w-2xl glass-strong rounded-2xl border border-border p-5 elev-2"
      role="dialog"
      aria-modal="true"
      aria-label={activeVideo.title}
      in:scaleIn={{ duration: 220 }}
      out:scaleOut={{ duration: 160 }}
    >
      <!-- Close (the original shadcn Dialog rendered this automatically) -->
      <button
        type="button"
        class="absolute top-3 right-3 grid place-items-center size-8 rounded-full bg-white/5 border border-border text-muted-foreground hover:text-foreground hover:bg-white/10 delta-focusable"
        onclick={closeDialog}
        aria-label="Close"
      >
        <X class="size-4" />
      </button>

      <!-- Header -->
      <div class="mb-3 pr-8">
        <h2 class="text-base font-semibold text-foreground leading-snug">
          {activeVideo.title}
        </h2>
        <p class="text-xs text-muted-foreground mt-0.5">
          {activeVideo.instructor} · {activeVideo.chapter} · {fmtDuration(activeVideo.duration)}
        </p>
      </div>

      <!-- Mock 16:9 player (static placeholder) -->
      <div
        class="relative w-full rounded-xl overflow-hidden border border-border"
        style="aspect-ratio: 16 / 9; background: {activeVideo.thumbnail};"
      >
        <div class="absolute inset-0 bg-black/35"></div>
        <div class="absolute inset-0 grid place-items-center">
          <button
            type="button"
            class="grid place-items-center size-16 rounded-full bg-white/20 backdrop-blur-md border border-white/40 text-white transition-transform hover:scale-110 delta-focusable"
            aria-label="Play video"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              class={playIconClass('size-9')}
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <polygon points="16 12 10 8 10 16" fill="currentColor" stroke="none" />
            </svg>
          </button>
        </div>
        <!-- Mock playback progress -->
        <div class="absolute bottom-0 left-0 right-0 h-1 bg-black/40">
          <div
            class="h-full"
            style="width: {Math.min(100, activeWatchedPct * 100)}%; background: {activeColor};"
          ></div>
        </div>
      </div>

      <!-- Footer actions -->
      <div class="flex items-center justify-between gap-3 flex-wrap pt-3">
        <div class="flex items-center gap-2 flex-wrap">
          <span
            class={badgeClass}
            style="background: {tint(activeColor, 0.13)}; color: {activeColor};"
          >{activeVideo.subject}</span>
          <span
            class={badgeClass}
            style="background: {tint(DIFFICULTY_COLOR, 0.13)}; color: {DIFFICULTY_COLOR};"
          >{activeVideo.difficulty}</span>
          <span class="inline-flex items-center gap-1 text-[11px] text-muted-foreground ml-1">
            <Clock class="size-3" />
            {fmtDuration(activeVideo.watched)} / {fmtDuration(activeVideo.duration)}
          </span>
        </div>
        <GhostButton onclick={closeDialog}>
          <CircleCheckBig class="size-3.5" /> Mark as complete
        </GhostButton>
      </div>

      <!-- Mock chapter context -->
      <div class="flex items-start gap-2 rounded-lg bg-white/5 border border-border p-3 mt-3">
        <Bookmark class="size-4 text-primary shrink-0 mt-0.5" />
        <div class="text-xs text-muted-foreground">
          From chapter
          <span class="text-foreground font-medium">{activeVideo.chapter}</span>.
          {activeIsComplete
            ? " You've completed this video — replay it anytime."
            : ' Pick up where you left off, or restart from the beginning.'}
        </div>
      </div>
    </div>
  </div>
{/if}
