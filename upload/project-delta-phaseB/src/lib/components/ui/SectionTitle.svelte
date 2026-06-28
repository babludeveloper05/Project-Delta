<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    title,
    subtitle = '',
    icon = undefined,
    right = undefined
  }: {
    title: string;
    subtitle?: string;
    icon?: Snippet;
    right?: Snippet;
  } = $props();
</script>

<div class="flex items-end justify-between gap-4 mb-5">
  <div class="flex items-start gap-3 min-w-0">
    {#if icon}
      <span class="grid place-items-center size-10 rounded-xl bg-primary/15 text-primary shrink-0 elev-1">
        {@render icon()}
      </span>
    {/if}
    <div class="min-w-0">
      <h1 class="text-xl sm:text-2xl font-semibold tracking-tight text-foreground truncate">{title}</h1>
      {#if subtitle}
        <p class="text-sm text-muted-foreground mt-0.5 truncate">{subtitle}</p>
      {/if}
    </div>
  </div>
  {#if right}
    <div class="shrink-0">{@render right()}</div>
  {/if}
</div>
