<script lang="ts">
  import { cn } from '$lib/utils';
  import type { Snippet } from 'svelte';

  let {
    class: klass = '',
    strong = false,
    glow = false,
    hover = true,
    children
  }: {
    class?: string;
    strong?: boolean;
    glow?: boolean;
    hover?: boolean;
    children: Snippet;
  } = $props();
</script>

<div
  class={cn(strong ? 'glass-strong' : 'glass', 'rounded-2xl', hover && 'transition-transform hover:-translate-y-0.5', glow && 'glow-primary', klass)}
>
  {@render children()}
</div>
