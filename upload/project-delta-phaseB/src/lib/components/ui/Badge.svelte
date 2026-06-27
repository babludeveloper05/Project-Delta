<script lang="ts">
  import { cn } from '$lib/utils';
  import type { Snippet } from 'svelte';

  let {
    variant = 'default',
    size = 'md',
    class: klass = '',
    children
  }: {
    variant?: 'default' | 'primary' | 'cream' | 'success' | 'warning' | 'danger' | 'outline';
    size?: 'sm' | 'md' | 'lg';
    class?: string;
    children: Snippet;
  } = $props();

  const variants: Record<string, string> = {
    default: 'bg-white/8 text-foreground border-border',
    primary: 'bg-primary text-primary-foreground border-transparent',
    cream: 'bg-cream text-cream-foreground border-transparent',
    success: 'bg-success text-success-foreground border-transparent',
    warning: 'bg-warning text-warning-foreground border-transparent',
    danger: 'bg-destructive text-destructive-foreground border-transparent',
    outline: 'bg-transparent text-foreground border-border'
  };
  const sizes: Record<string, string> = {
    sm: 'text-[10px] px-2 py-0.5 rounded-md',
    md: 'text-[11px] px-2.5 py-1 rounded-lg',
    lg: 'text-xs px-3 py-1.5 rounded-lg'
  };
</script>

<span
  class={cn('inline-flex items-center gap-1 font-semibold border tracking-wide whitespace-nowrap', variants[variant], sizes[size], klass)}
>
  {@render children()}
</span>
