<script lang="ts">
  // Project Delta — Node.
  //
  // This is the ONLY component that renders widget chrome. A Node is empty
  // by itself (Unity GameObject / Figma Frame) — what it does is entirely a
  // function of which behaviors its NodeDefinition declares:
  //   - `renderer`   behavior → what content to draw inside the chrome.
  //   - `navigation` behavior → if present, wrap the whole node in a button
  //                  that navigates to a tab. If absent, no button.
  //
  // Adding a new widget never touches this file — see definitions/registry.ts.
  // Adding a new BEHAVIOR KIND (datasource, drag/resize, ...) means handling
  // it here once, the same way `navigation` is handled below — but only do
  // that when an actual widget needs it (see ARCHITECTURE.md §7, Phase B).

  import GlassCard from '$lib/components/ui/GlassCard.svelte';
  import { definitions } from './definitions/registry';
  import { findBehavior } from './behaviors';
  import type { DashboardWidget, TabId } from '$lib/store/delta.svelte';

  let {
    widget,
    data,
    onNavigate
  }: {
    widget: DashboardWidget;
    data: unknown;
    onNavigate: (tab: TabId) => void;
  } = $props();

  const def = $derived(definitions[widget.type]);
  const rendererBehavior = $derived(def ? findBehavior(def.behaviors, 'renderer') : undefined);
  const navBehavior = $derived(def ? findBehavior(def.behaviors, 'navigation') : undefined);
</script>

{#if def && rendererBehavior}
  {@const Content = rendererBehavior.component}
  {#if navBehavior}
    <button
      type="button"
      class="block w-full h-full text-left bg-transparent border-0 p-0 cursor-pointer"
      onclick={() => onNavigate(navBehavior.target)}
      aria-label={navBehavior.label}
    >
      <GlassCard class={`p-5 h-full delta-component-enter ${def.cardClass ?? ''}`}>
        <Content {data} {onNavigate} />
      </GlassCard>
    </button>
  {:else}
    <GlassCard class={`p-5 h-full delta-component-enter ${def.cardClass ?? ''}`}>
      <Content {data} {onNavigate} />
    </GlassCard>
  {/if}
{/if}
