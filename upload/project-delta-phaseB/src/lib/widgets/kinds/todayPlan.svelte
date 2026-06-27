<script lang="ts">
  import Badge from '$lib/components/ui/Badge.svelte';
  import { CalendarCheck } from '@lucide/svelte';

  interface PlanItem {
    time: string;
    title: string;
    subject: string;
    color: string;
  }

  let { data }: { data: { items: PlanItem[] } } = $props();
</script>

<div class="flex items-center justify-between mb-3">
  <div class="flex items-center gap-2">
    <CalendarCheck class="size-4 text-primary" />
    <span class="text-sm font-semibold">Today's Plan</span>
  </div>
  <Badge>{data.items.length} items</Badge>
</div>
<div class="space-y-2 max-h-44 overflow-y-auto scroll-thin pr-1">
  {#each data.items as p (p.time + p.title)}
    <div class="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-white/5 transition-colors">
      <span class="text-[11px] font-mono text-muted-foreground w-10 shrink-0">
        {p.time}
      </span>
      <span class="size-2 rounded-full shrink-0" style="background:{p.color};"></span>
      <span class="text-sm text-foreground truncate flex-1">{p.title}</span>
      <span class="text-[10px] text-muted-foreground shrink-0">{p.subject}</span>
    </div>
  {/each}
</div>
