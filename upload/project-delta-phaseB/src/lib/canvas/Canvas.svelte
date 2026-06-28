<script lang="ts" generics="T">
  // Project Delta — Canvas.
  //
  // ONE component for laying out a collection of items. Positioning logic
  // lives in `layouts/*.ts` strategies, looked up by name from `registry.ts`
  // — this file never changes when a new layout is added. Today only
  // `grid` exists; see registry.ts for why `free`/`stack` aren't here yet.

  import type { Snippet } from 'svelte';
  import { layouts } from './registry';

  let {
    layout = 'grid',
    items,
    itemKey,
    classFor,
    children
  }: {
    layout?: string;
    items: T[];
    itemKey: (item: T, index: number) => string | number;
    /** Optional extra per-item classes (e.g. a content-driven column span). */
    classFor?: (item: T, index: number) => string;
    children: Snippet<[T, number]>;
  } = $props();

  const strategy = $derived(layouts[layout] ?? layouts.grid);
  const ordered = $derived(strategy.order(items));
</script>

<div class={strategy.containerClass}>
  {#each ordered as item, i (itemKey(item, i))}
    <div class={`${strategy.itemClass(item, i)} ${classFor?.(item, i) ?? ''}`}>
      {@render children(item, i)}
    </div>
  {/each}
</div>
