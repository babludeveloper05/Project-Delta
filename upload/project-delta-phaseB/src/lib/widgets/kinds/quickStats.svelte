<script lang="ts">
  import Badge from '$lib/components/ui/Badge.svelte';
  import ProgressBar from '$lib/components/ui/ProgressBar.svelte';
  import { TrendingUp } from '@lucide/svelte';

  let { data }: { data: { xpK: string } } = $props();
</script>

<div class="flex items-start justify-between mb-3">
  <span class="grid place-items-center size-10 rounded-xl bg-primary/15 text-primary">
    <TrendingUp class="size-5" />
  </span>
  <Badge variant="warning">+320 today</Badge>
</div>
<div class="text-4xl font-bold text-foreground leading-none">{data.xpK}</div>
<div class="text-xs text-muted-foreground mt-1.5">total XP earned</div>
<div class="mt-3">
  <div class="flex justify-between text-[10px] text-muted-foreground mb-1">
    <span>Rank 4</span>
    <span>1,970 XP to rank 3</span>
  </div>
  <ProgressBar value={0.72} color="var(--primary)" />
</div>
