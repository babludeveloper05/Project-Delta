<script lang="ts">
  import { fmtTime } from '$lib/data/seed';
  import type { LiveSession } from '$lib/data/seed';
  import { Radio, PlayCircle } from '@lucide/svelte';

  let {
    data
  }: { data: { liveNow: LiveSession | undefined; upcomingLive: LiveSession[] } } = $props();
</script>

<div class="flex items-center justify-between mb-3">
  <div class="flex items-center gap-2">
    <Radio class="size-4 text-neutral-500" />
    <span class="text-sm font-semibold">
      {data.liveNow ? 'Live Now' : 'Next Live'}
    </span>
  </div>
  {#if data.liveNow}
    <span class="inline-flex items-center gap-1.5 text-[10px] font-semibold text-neutral-500">
      <span class="relative flex size-2">
        <span class="absolute inline-flex size-full rounded-full bg-neutral-500 delta-live-dot"></span>
        <span class="relative inline-flex size-2 rounded-full bg-neutral-500"></span>
      </span>
      LIVE
    </span>
  {/if}
</div>
{#if data.liveNow}
  <div class="text-base font-semibold text-foreground mb-1 line-clamp-1">
    {data.liveNow.title}
  </div>
  <div class="text-xs text-muted-foreground mb-3">
    {data.liveNow.instructor} · {data.liveNow.subject} · {data.liveNow.viewers?.toLocaleString()} watching
  </div>
  <div class="inline-flex items-center gap-2 rounded-full bg-neutral-500/15 text-neutral-500 px-3 py-1.5 text-xs font-medium">
    <PlayCircle class="size-3.5" /> Join session
  </div>
{:else}
  <div class="text-sm text-muted-foreground mb-2">No active session</div>
  {#each data.upcomingLive as s (s.id)}
    <div>
      <div class="text-base font-semibold text-foreground mb-1 line-clamp-1">
        {s.title}
      </div>
      <div class="text-xs text-muted-foreground">
        {fmtTime(s.startsAt)} · {s.instructor}
      </div>
    </div>
  {/each}
{/if}
<div
  class="absolute -right-8 -bottom-8 size-32 rounded-full opacity-20 pointer-events-none"
  style="background:radial-gradient(circle, oklch(0.7 0 25), transparent 70%);"
></div>
