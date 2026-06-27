<script lang="ts">
  import { fmtRelative } from '$lib/data/seed';
  import type { ActivityItem } from '$lib/data/seed';
  import { Clock, PlayCircle, FileQuestion, StickyNote, HelpCircle, Sparkles, Radio, Flame } from '@lucide/svelte';
  import type { Component } from 'svelte';

  const ACTIVITY_ICON: Record<string, Component> = {
    video: PlayCircle,
    quiz: FileQuestion,
    note: StickyNote,
    doubt: HelpCircle,
    lesson: Sparkles,
    live: Radio,
    streak: Flame
  };

  let { data }: { data: { items: ActivityItem[] } } = $props();
</script>

<div class="flex items-center justify-between mb-3">
  <div class="flex items-center gap-2">
    <Clock class="size-4 text-primary" />
    <span class="text-sm font-semibold">Recent Activity</span>
  </div>
  <span class="text-[10px] text-muted-foreground">last 3 days</span>
</div>
<div class="space-y-1.5 max-h-44 overflow-y-auto scroll-thin pr-1">
  {#each data.items as a (a.id)}
    {@const Icon = ACTIVITY_ICON[a.type] ?? Sparkles}
    <div class="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-white/5 transition-colors">
      <span class="grid place-items-center size-7 rounded-lg bg-white/5 text-muted-foreground shrink-0">
        <Icon class="size-3.5" />
      </span>
      <div class="min-w-0 flex-1">
        <div class="text-xs text-foreground truncate">{a.title}</div>
        <div class="text-[10px] text-muted-foreground">{a.subject}</div>
      </div>
      <span class="text-[10px] text-muted-foreground shrink-0">
        {fmtRelative(a.at)}
      </span>
    </div>
  {/each}
</div>
