<script lang="ts">
  import { onMount } from 'svelte';
  import { Radio, Clock } from '@lucide/svelte';
  import { LIVE_SESSIONS, fmtTime } from '$lib/data/seed';
  import { delta } from '$lib/store/delta.svelte';

  let now = $state(Date.now());

  onMount(() => {
    const t = setInterval(() => (now = Date.now()), 30000);
    return () => clearInterval(t);
  });

  const live = $derived(LIVE_SESSIONS.filter((s) => s.status === 'live'));
  const upcoming = $derived(
    LIVE_SESSIONS.filter((s) => s.status === 'upcoming')
      .sort((a, b) => a.startsAt - b.startsAt)
      .slice(0, 2)
  );

  // Build a stable list of items (each rendered as a snippet expression).
  const items = $derived([
    ...live.map((s) => ({
      id: s.id,
      kind: 'live' as const,
      title: s.title,
      viewers: s.viewers
    })),
    ...upcoming.map((s) => ({
      id: s.id,
      kind: 'upcoming' as const,
      title: s.title,
      at: fmtTime(s.startsAt)
    }))
  ]);

  // Duplicate the list three times for seamless marquee loop.
  const loop = $derived([...items, ...items, ...items]);
</script>

{#if items.length > 0}
  <button
    type="button"
    onclick={() => delta.setTab('live')}
    class="fixed top-16 inset-x-0 z-40 h-8 border-b border-border/60 bg-black/30 backdrop-blur-md overflow-hidden text-xs hover:bg-black/40 transition-colors delta-focusable"
    aria-label="Open Live page"
  >
    <div class="h-full flex items-center relative">
      <div class="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-black/40 to-transparent z-10 pointer-events-none"></div>
      <div class="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-black/40 to-transparent z-10 pointer-events-none"></div>
      <div class="flex items-center delta-marquee whitespace-nowrap">
        {#each loop as it, i (it.id + '-' + i)}
          <span class="px-6 flex items-center gap-2">
            {#if it.kind === 'live'}
              <span class="relative flex size-2">
                <span class="absolute inline-flex size-full rounded-full bg-primary delta-live-dot"></span>
                <span class="relative inline-flex size-2 rounded-full bg-primary"></span>
              </span>
              <span class="font-semibold text-foreground">LIVE NOW</span>
              <span class="text-muted-foreground">·</span>
              <span class="text-foreground">{it.title}</span>
              <span class="text-muted-foreground">·</span>
              <span class="text-primary">{it.viewers?.toLocaleString()} watching</span>
            {:else}
              <Clock size={12} class="text-muted-foreground" />
              <span class="text-muted-foreground">UPCOMING</span>
              <span class="text-muted-foreground">·</span>
              <span class="text-foreground">{it.title}</span>
              <span class="text-muted-foreground">·</span>
              <span class="text-primary">{it.at}</span>
            {/if}
          </span>
        {/each}
      </div>
    </div>
  </button>
{/if}
