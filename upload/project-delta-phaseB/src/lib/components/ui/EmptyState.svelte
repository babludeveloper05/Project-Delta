<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    title,
    hint = '',
    icon = undefined,
    cta = undefined
  }: {
    title: string;
    hint?: string;
    icon?: Snippet;
    cta?: Snippet;
  } = $props();
</script>

<div class="flex flex-col items-center text-center gap-3 py-10 px-6">
  {#if icon}
    <span class="grid place-items-center size-14 rounded-2xl bg-white/5 border border-border text-primary">
      {@render icon()}
    </span>
  {/if}
  <h3 class="text-lg font-semibold text-foreground">{title}</h3>
  {#if hint}
    <p class="text-sm text-muted-foreground max-w-sm">{hint}</p>
  {/if}
  {#if cta}
    {@render cta()}
  {/if}
</div>
