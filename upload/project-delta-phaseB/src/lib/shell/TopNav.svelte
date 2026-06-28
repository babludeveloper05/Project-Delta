<script lang="ts">
  import { onMount } from 'svelte';
  import { Bell, Search, Triangle } from '@lucide/svelte';
  import { delta, ALL_TAB_LABELS, TAB_ORDER, type TabId } from '$lib/store/delta.svelte';
  import { NOTIFICATIONS, fmtRelative } from '$lib/data/seed';
  import { cn, tint } from '$lib/utils';
  import Avatar from '$lib/components/ui/Avatar.svelte';
  import IconButton from '$lib/components/ui/IconButton.svelte';

  let notifOpen = $state(false);
  let now = $state(Date.now());

  onMount(() => {
    const t = setInterval(() => (now = Date.now()), 30000);
    return () => clearInterval(t);
  });

  const unread = $derived(NOTIFICATIONS.filter((n) => !n.read).length);

  // Pill geometry — track which tab is active to animate the sliding pill via FLIP.
  // We use absolute positioning of the pill, calculated from the active button's bounding rect.
  let navWrap: HTMLDivElement | null = $state(null);
  let pillStyle = $state<{ left: number; width: number }>({ left: 0, width: 0 });

  function updatePill() {
    if (!navWrap) return;
    const activeBtn = navWrap.querySelector<HTMLElement>('[data-active="true"]');
    if (!activeBtn) return;
    const wrapRect = navWrap.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    pillStyle = {
      left: btnRect.left - wrapRect.left,
      width: btnRect.width
    };
  }

  $effect(() => {
    // Re-position pill whenever activeTab or enabledTabs changes.
    void delta.activeTab;
    void delta.enabledTabs;
    // Defer to next tick so DOM is updated.
    queueMicrotask(updatePill);
  });

  onMount(() => {
    window.addEventListener('resize', updatePill);
    // After mount, give the layout one frame to settle.
    requestAnimationFrame(updatePill);
    return () => window.removeEventListener('resize', updatePill);
  });

  // (No props — TopNav reads everything from the `delta` store directly.)
</script>

<header
  class="fixed top-0 inset-x-0 z-50 h-16 glass-strong border-b border-border flex items-center px-3 sm:px-5 gap-2 sm:gap-4"
>
  <!-- Logo -->
  <button
    type="button"
    onclick={() => delta.setTab('home')}
    class="flex items-center gap-2.5 shrink-0 group delta-focusable rounded-xl"
    aria-label="Project Delta — Home"
  >
    <span
      class="grid place-items-center size-8 rounded-xl bg-primary text-primary-foreground glow-primary transition-transform group-hover:scale-105 group-active:scale-95"
    >
      <Triangle size={16} class="fill-current" />
    </span>
    <span class="hidden sm:block font-semibold tracking-tight text-[15px]">
      Project <span class="text-primary">Delta</span>
    </span>
  </button>

  <!-- Center nav -->
  <nav class="flex-1 flex items-center justify-center min-w-0">
    <div
      bind:this={navWrap}
      class="relative flex items-center gap-0.5 rounded-full bg-white/5 border border-border p-1 overflow-x-auto scroll-none max-w-full"
    >
      <!-- Sliding pill -->
      <span
        aria-hidden="true"
        class="absolute inset-y-1 rounded-full bg-cream elev-1"
        style="left:{pillStyle.left}px;width:{pillStyle.width}px;transition:left 0.34s cubic-bezier(0.22,1,0.36,1),width 0.34s cubic-bezier(0.22,1,0.36,1);"
      ></span>
      {#each delta.enabledTabs as id (id)}
        {@const on = delta.activeTab === id}
        <button
          type="button"
          data-active={on}
          onclick={() => delta.setTab(id as TabId)}
          aria-current={on ? 'page' : undefined}
          class={cn(
            'relative rounded-full px-2.5 sm:px-3.5 py-1.5 text-[12px] sm:text-[13px] font-medium transition-colors whitespace-nowrap delta-focusable z-[1]',
            on
              ? 'text-cream-foreground'
              : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
          )}
        >
          {ALL_TAB_LABELS[id]}
        </button>
      {/each}
    </div>
  </nav>

  <!-- Right cluster -->
  <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
    <button
      type="button"
      onclick={() => delta.setSpotlight(true)}
      class="hidden md:flex items-center gap-2 rounded-full bg-white/5 border border-border pl-3 pr-2 py-1.5 text-xs text-muted-foreground hover:bg-white/10 hover:text-foreground transition-colors delta-focusable"
      aria-label="Open search"
    >
      <Search size={14} />
      <span>Search</span>
      <kbd class="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">⌘K</kbd>
    </button>
    <button
      type="button"
      onclick={() => delta.setSpotlight(true)}
      class="md:hidden grid place-items-center rounded-full size-9 bg-white/5 border border-border text-muted-foreground hover:text-foreground delta-focusable"
      aria-label="Search"
    >
      <Search size={16} />
    </button>

    <!-- Notifications -->
    <div class="relative">
      <IconButton label="Notifications" onclick={() => (notifOpen = !notifOpen)}>
        <Bell size={16} />
        {#snippet badge()}
          {#if unread > 0}
            <span class="absolute top-0.5 right-0.5 size-2 rounded-full bg-primary ring-2 ring-background"></span>
          {/if}
        {/snippet}
      </IconButton>
      {#if notifOpen}
        <button
          type="button"
          aria-label="Close notifications"
          class="fixed inset-0 z-40 cursor-default"
          onclick={() => (notifOpen = false)}
        ></button>
        <div class="absolute right-0 top-12 z-50 w-80 max-w-[90vw] glass-strong rounded-2xl border border-border p-2 elev-2">
          <div class="flex items-center justify-between px-2 py-1.5">
            <span class="text-sm font-semibold">Notifications</span>
            <span class="text-[10px] text-muted-foreground">{unread} unread</span>
          </div>
          <div class="max-h-96 overflow-y-auto scroll-thin flex flex-col gap-1">
            {#each NOTIFICATIONS as n (n.id)}
              <div
                class={cn(
                  'rounded-xl px-3 py-2.5 cursor-pointer transition-colors hover:bg-white/5',
                  !n.read && 'bg-primary/8'
                )}
              >
                <div class="flex items-start gap-2">
                  {#if !n.read}
                    <span class="mt-1.5 size-1.5 rounded-full bg-primary shrink-0"></span>
                  {:else}
                    <span class="mt-1.5 size-1.5 shrink-0"></span>
                  {/if}
                  <div class="min-w-0 flex-1">
                    <div class="text-xs font-medium text-foreground truncate">{n.title}</div>
                    <div class="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{n.body}</div>
                    <div class="text-[10px] text-muted-foreground/70 mt-1">{fmtRelative(n.at)}</div>
                  </div>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </div>

    <button
      type="button"
      onclick={() => delta.setTab('profile')}
      aria-label="Open profile"
      class="rounded-full transition-transform hover:scale-105 delta-focusable"
    >
      <Avatar name={delta.profile.name} size={36} color={delta.profile.avatarColor} />
    </button>
  </div>
</header>
