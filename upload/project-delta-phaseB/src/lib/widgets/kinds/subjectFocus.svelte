<script lang="ts">
  import ProgressBar from '$lib/components/ui/ProgressBar.svelte';
  import { tint } from '$lib/utils';
  import { Target, ArrowRight } from '@lucide/svelte';
  import type { Subject } from '$lib/data/seed';
  import type { TabId } from '$lib/store/delta.svelte';

  let {
    data,
    onNavigate
  }: { data: { subjects: Subject[] }; onNavigate: (tab: TabId) => void } = $props();
</script>

<div class="flex items-center justify-between mb-4">
  <div class="flex items-center gap-2">
    <Target class="size-4 text-primary" />
    <span class="text-sm font-semibold">Subject Focus</span>
  </div>
  <button
    type="button"
    onclick={() => onNavigate('syllabus')}
    class="text-[11px] text-primary hover:underline flex items-center gap-1 bg-transparent border-0 cursor-pointer p-0"
  >
    Full syllabus <ArrowRight class="size-3" />
  </button>
</div>
<div class="space-y-3">
  {#each data.subjects as sub (sub.id)}
    <div>
      <div class="flex items-center justify-between mb-1">
        <div class="flex items-center gap-2">
          <span
            class="grid place-items-center size-6 rounded-md text-xs font-semibold"
            style="background:{tint(sub.color, 0.13)};color:{sub.color};"
          >
            {sub.glyph}
          </span>
          <span class="text-sm text-foreground">{sub.name}</span>
        </div>
        <span class="text-xs text-muted-foreground">
          {Math.round(sub.progress * 100)}%
        </span>
      </div>
      <ProgressBar value={sub.progress} color={sub.color} />
    </div>
  {/each}
</div>
