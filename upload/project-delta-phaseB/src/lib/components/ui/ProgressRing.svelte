<script lang="ts">
  let {
    value = 0,
    max = 1,
    size = 56,
    stroke = 6,
    color = 'var(--primary)',
    track = 'var(--border)',
    label = ''
  }: {
    value?: number;
    max?: number;
    size?: number;
    stroke?: number;
    color?: string;
    track?: string;
    label?: string;
  } = $props();

  const r = $derived((size - stroke) / 2);
  const c = $derived(2 * Math.PI * r);
  const pct = $derived(max > 0 ? Math.max(0, Math.min(1, value / max)) : 0);
  const dash = $derived(c * (1 - pct));
  const center = $derived(size / 2);
</script>

<svg width={size} height={size} viewBox="0 0 {size} {size}" class="block">
  <circle cx={center} cy={center} {r} fill="none" stroke={track} stroke-width={stroke} />
  <circle
    cx={center}
    cy={center}
    {r}
    fill="none"
    stroke={color}
    stroke-width={stroke}
    stroke-linecap="round"
    stroke-dasharray={c}
    stroke-dashoffset={dash}
    transform="rotate(-90 {center} {center})"
    style="transition: stroke-dashoffset 0.6s cubic-bezier(0.22,1,0.36,1);"
  />
  {#if label}
    <text
      x={center}
      y={center}
      text-anchor="middle"
      dominant-baseline="central"
      fill="currentColor"
      style="font-size:{size * 0.22}px;font-weight:600;"
    >
      {label}
    </text>
  {/if}
</svg>
