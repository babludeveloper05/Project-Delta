<script lang="ts">
  import { Quote, Award } from '@lucide/svelte';
  import type { TabId } from '$lib/store/delta.svelte';

  let {
    data,
    onNavigate
  }: { data: { quote: { text: string; author: string } }; onNavigate: (tab: TabId) => void } =
    $props();
</script>

<Quote class="size-8 text-primary/30 absolute top-4 right-4" />
<div class="text-base font-medium text-foreground leading-snug pr-8">
  &ldquo;{data.quote.text}&rdquo;
</div>
<div class="text-xs text-muted-foreground mt-2">— {data.quote.author}</div>
<div class="mt-4 flex items-center gap-2">
  <button
    type="button"
    onclick={() => onNavigate('achievements')}
    class="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors cursor-pointer"
  >
    <Award class="size-3.5" /> View achievements
  </button>
</div>
