<script lang="ts">
  import { cn } from '$lib/utils';
  import type { Snippet } from 'svelte';

  let {
    label,
    onclick,
    size = 36,
    badge = undefined,
    class: klass = '',
    disabled = false,
    children
  }: {
    label: string;
    onclick?: () => void;
    size?: number;
    badge?: Snippet;
    class?: string;
    disabled?: boolean;
    children: Snippet;
  } = $props();
</script>

<button
  type="button"
  aria-label={label}
  title={label}
  {disabled}
  onclick={onclick}
  class={cn(
    'relative grid place-items-center rounded-full bg-white/5 border border-border text-foreground/85 hover:bg-white/10 hover:text-foreground transition-colors delta-focusable disabled:opacity-40 disabled:cursor-not-allowed',
    klass
  )}
  style="width:{size}px;height:{size}px;"
>
  {@render children()}
  {#if badge}{@render badge()}{/if}
</button>
