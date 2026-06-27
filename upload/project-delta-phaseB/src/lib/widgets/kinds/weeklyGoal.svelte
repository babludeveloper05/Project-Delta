<script lang="ts">
  import Badge from '$lib/components/ui/Badge.svelte';
  import ProgressBar from '$lib/components/ui/ProgressBar.svelte';
  import { Target } from '@lucide/svelte';

  let {
    data
  }: {
    data: { hours: number; minsRem: number; goalHours: number; pct: number; fraction: number };
  } = $props();
</script>

<div class="flex items-start justify-between mb-3">
  <span class="grid place-items-center size-10 rounded-xl bg-primary/15 text-primary">
    <Target class="size-5" />
  </span>
  <Badge variant="success">Weekly</Badge>
</div>
<div class="text-3xl font-bold text-foreground leading-none">
  {data.hours}h {data.minsRem}m
</div>
<div class="text-xs text-muted-foreground mt-1.5">
  of {data.goalHours}h goal
</div>
<div class="mt-auto pt-3">
  <ProgressBar value={data.fraction} color="var(--success)" />
  <div class="text-[10px] text-muted-foreground mt-1.5 text-right">
    {data.pct}% complete
  </div>
</div>
