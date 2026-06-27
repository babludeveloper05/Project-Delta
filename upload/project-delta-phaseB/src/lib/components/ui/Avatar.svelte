<script lang="ts">
  import { initials, cn } from '$lib/utils';

  let {
    name = '',
    size = 36,
    color = 'oklch(0.72 0 35)',
    ring = false,
    class: klass = ''
  }: {
    name?: string;
    size?: number;
    color?: string;
    ring?: boolean;
    class?: string;
  } = $props();

  const text = $derived(initials(name) || 'Δ');
  const fontSize = $derived(Math.round(size * 0.38));
</script>

<span
  class={cn('inline-grid place-items-center rounded-full font-semibold text-white select-none', klass)}
  style="width:{size}px;height:{size}px;background:{color};font-size:{fontSize}px;{ring
    ? 'box-shadow: 0 0 0 2px var(--background), 0 0 0 4px ' + color + '/.45;'
    : ''}"
  aria-label={name}
  title={name}
>
  {text}
</span>
