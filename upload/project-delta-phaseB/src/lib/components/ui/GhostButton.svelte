<script lang="ts">
  import { cn } from '$lib/utils';
  import type { Snippet } from 'svelte';

  let {
    onclick = undefined,
    class: klass = '',
    active = false,
    children
  }: {
    onclick?: () => void;
    class?: string;
    active?: boolean;
    children: Snippet;
  } = $props();
</script>

<button
  type="button"
  {onclick}
  class={cn(
    'inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all delta-focusable',
    active
      ? 'bg-primary text-primary-foreground'
      : 'bg-white/5 border border-border text-muted-foreground hover:text-foreground hover:bg-white/10',
    klass
  )}
>
  {@render children()}
</button>
