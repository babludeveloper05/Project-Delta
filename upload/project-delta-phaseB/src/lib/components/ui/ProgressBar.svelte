<script lang="ts">
  import { cn, tint } from '$lib/utils';

  let {
    value = 0,
    color = 'var(--primary)',
    height = 6,
    class: klass = ''
  }: {
    value?: number; // 0..1
    color?: string;
    height?: number;
    class?: string;
  } = $props();
</script>

<div
  class={cn('w-full rounded-full overflow-hidden bg-white/8', klass)}
  style="height:{height}px;"
  role="progressbar"
  aria-valuenow={Math.round(value * 100)}
>
  <div
    class="h-full rounded-full transition-all duration-700"
    style="width:{Math.min(100, Math.max(0, value * 100))}%;background:linear-gradient(90deg, {color}, {tint(color, 0.8)});box-shadow:0 0 12px -2px {tint(color, 0.5)};"
  ></div>
</div>
