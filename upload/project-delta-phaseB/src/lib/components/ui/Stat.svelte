<script lang="ts">
  import { tint } from '$lib/utils';
  import type { Snippet } from 'svelte';

  let {
    label,
    value,
    delta = '',
    accent = 'var(--primary)',
    icon = undefined
  }: {
    label: string;
    value: string;
    delta?: string;
    accent?: string;
    icon?: Snippet;
  } = $props();
</script>

<div class="flex items-center gap-3">
  {#if icon}
    <span
      class="grid place-items-center size-10 rounded-xl shrink-0"
      style="background:{tint(accent, 0.15)};color:{accent};"
    >
      {@render icon()}
    </span>
  {/if}
  <div class="min-w-0">
    <div class="text-xs text-muted-foreground truncate">{label}</div>
    <div class="text-lg font-semibold text-foreground leading-tight">{value}</div>
    {#if delta}
      <div class="text-[11px] text-primary mt-0.5">{delta}</div>
    {/if}
  </div>
</div>
