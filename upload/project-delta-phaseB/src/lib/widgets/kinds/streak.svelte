<script lang="ts">
  import Badge from '$lib/components/ui/Badge.svelte';
  import { Flame } from '@lucide/svelte';

  let { data }: { data: { streak: number; bars: number[] } } = $props();
</script>

<div class="flex items-start justify-between mb-3">
  <span class="grid place-items-center size-10 rounded-xl bg-neutral-500/15 text-neutral-400">
    <Flame class="size-5 delta-flame" />
  </span>
  <Badge variant="primary">Streak</Badge>
</div>
<div class="text-4xl font-bold text-foreground leading-none">{data.streak}</div>
<div class="text-xs text-muted-foreground mt-1.5">days in a row</div>
<div class="mt-3 flex items-end gap-1 h-8">
  {#each data.bars as h, bi (bi)}
    <div
      class="flex-1 rounded-sm bg-gradient-to-t from-neutral-500/40 to-neutral-400"
      style="height:{h}%;"
    ></div>
  {/each}
</div>
