<script lang="ts">
  import { cn } from '$lib/utils';
  import type { Snippet } from 'svelte';

  let {
    onclick = undefined,
    class: klass = '',
    type = 'button',
    disabled = false,
    children
  }: {
    onclick?: () => void;
    class?: string;
    type?: 'button' | 'submit';
    disabled?: boolean;
    children: Snippet;
  } = $props();
</script>

<button
  {type}
  {disabled}
  {onclick}
  class={cn(
    'inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium bg-primary text-primary-foreground transition-all hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:pointer-events-none delta-focusable',
    klass
  )}
>
  {@render children()}
</button>
