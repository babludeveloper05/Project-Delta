<script lang="ts">
  // Project Delta — SettingsPage
  // Ported from React/Next.js to Svelte 5 runes.

  import {
    delta,
    type TabId,
    type ThemeMode,
    ALL_TAB_LABELS,
    TAB_ORDER
  } from '$lib/store/delta.svelte';
  import { tint } from '$lib/utils';
  import { enter } from '$lib/motion';
  import GlassCard from '$lib/components/ui/GlassCard.svelte';
  import SectionTitle from '$lib/components/ui/SectionTitle.svelte';
  import PrimaryButton from '$lib/components/ui/PrimaryButton.svelte';
  import GhostButton from '$lib/components/ui/GhostButton.svelte';
  import {
    Settings as SettingsIcon,
    Moon,
    Sun,
    Monitor,
    Palette,
    Navigation,
    Bell,
    Download,
    Info,
    RotateCcw,
    Check,
    ExternalLink
  } from '@lucide/svelte';

  /* ------------------------------------------------------------------ */
  /*  Constants                                                          */
  /* ------------------------------------------------------------------ */
  const MIN_TABS = 4;
  const APP_VERSION = '1.0.0';

  const THEME_OPTIONS: { mode: ThemeMode; label: string; icon: typeof Moon }[] = [
    { mode: 'dark', label: 'Dark', icon: Moon },
    { mode: 'light', label: 'Light', icon: Sun },
    { mode: 'system', label: 'System', icon: Monitor }
  ];

  interface NotifPref {
    id: string;
    label: string;
    hint: string;
    defaultOn: boolean;
  }

  const NOTIF_PREFS: NotifPref[] = [
    { id: 'live', label: 'Live session alerts', hint: 'Get pinged when a class goes live', defaultOn: true },
    { id: 'quiz', label: 'Quiz reminders', hint: 'Daily nudge to finish scheduled quizzes', defaultOn: true },
    { id: 'streak', label: 'Streak warnings', hint: 'Warn before midnight if streak is at risk', defaultOn: true },
    { id: 'digest', label: 'Weekly digest', hint: 'Sunday summary of XP, accuracy & rank', defaultOn: false }
  ];

  const ABOUT_LINKS = ['Documentation', 'Privacy', 'Terms'];

  /* Build stamp — year.month, e.g. delta-2025.07. */
  const buildStamp = `delta-${new Date().getFullYear()}.${(new Date().getMonth() + 1)
    .toString()
    .padStart(2, '0')}`;

  /* ------------------------------------------------------------------ */
  /*  Local UI state                                                     */
  /* ------------------------------------------------------------------ */
  let notifState = $state<Record<string, boolean>>(
    Object.fromEntries(NOTIF_PREFS.map((n) => [n.id, n.defaultOn]))
  );

  const tabCounts = $derived({
    enabled: delta.enabledTabs.length,
    hidden: TAB_ORDER.length - delta.enabledTabs.length
  });

  /* ------------------------------------------------------------------ */
  /*  Theme — toggle <html class="dark"> based on delta.theme.           */
  /*  'system' follows prefers-color-scheme and re-applies on change.    */
  /*  app.html ships class="dark" so the first paint is dark; this       */
  /*  effect reconciles the class with the user's selection thereafter.  */
  /* ------------------------------------------------------------------ */
  $effect(() => {
    const mode = delta.theme;
    const root = document.documentElement;
    const apply = (dark: boolean) => root.classList.toggle('dark', dark);

    if (mode === 'dark') {
      apply(true);
    } else if (mode === 'light') {
      apply(false);
    } else {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches);
      const onChange = (e: MediaQueryListEvent) => apply(e.matches);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
  });

  /* ------------------------------------------------------------------ */
  /*  Handlers                                                           */
  /* ------------------------------------------------------------------ */
  function toggleTab(id: TabId) {
    const enabled = delta.enabledTabs;
    const isOn = enabled.includes(id);
    if (isOn) {
      // Turning off: enforce minimum.
      if (enabled.length <= MIN_TABS) return;
      delta.setEnabledTabs(enabled.filter((t) => t !== id));
    } else {
      // Turning on: re-insert in canonical order.
      const next = TAB_ORDER.filter((t) => enabled.includes(t) || t === id);
      delta.setEnabledTabs(next);
    }
  }

  function resetTabs() {
    delta.setEnabledTabs([...TAB_ORDER]);
  }

  function setNotif(id: string, on: boolean) {
    notifState = { ...notifState, [id]: on };
  }

  /* Browser-only JSON export — no backend roundtrip. */
  function exportData() {
    const payload = {
      app: 'Project Delta',
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      profile: delta.profile,
      notes: delta.notes,
      doubtThreads: delta.doubtThreads,
      quizAttempts: delta.quizAttempts
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `delta-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function themeCaption(mode: ThemeMode): string {
    if (mode === 'system') return 'Following your system preference. Switches automatically.';
    if (mode === 'dark') return 'Dark mode — easier on the eyes at night.';
    return 'Light mode — bright and high-contrast for daytime.';
  }
</script>

<!-- PageShell equivalent -->
<div class="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
  <!-- Header -->
  <div in:enter={{ delay: 0 }}>
    <SectionTitle title="Settings" subtitle="Make Delta yours">
      {#snippet icon()}
        <SettingsIcon class="size-5" />
      {/snippet}
      {#snippet right()}
        <span
          class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border tracking-wide whitespace-nowrap"
          style="background: {tint('oklch(0.78 0 65)', 0.15)}; color: oklch(0.78 0 65); border-color: {tint('oklch(0.78 0 65)', 0.35)};"
        >
          <Info class="size-3" />
          v{APP_VERSION}
        </span>
      {/snippet}
    </SectionTitle>
  </div>

  <!-- Appearance -->
  <div class="mb-4" in:enter={{ delay: 0.04 }}>
    <GlassCard class="p-5 sm:p-6">
      <div class="flex items-center gap-2 mb-4">
        <Palette class="size-4 text-primary" />
        <h2 class="text-sm font-semibold">Appearance</h2>
      </div>

      <div class="flex flex-col lg:flex-row gap-6">
        <!-- Theme picker -->
        <div class="flex-1 min-w-0">
          <div class="text-xs text-muted-foreground mb-2">Theme</div>
          <div class="flex flex-wrap gap-2">
            {#each THEME_OPTIONS as opt (opt.mode)}
              {@const Icon = opt.icon}
              {@const active = delta.theme === opt.mode}
              <GhostButton active={active} onclick={() => delta.setTheme(opt.mode)} class="px-4 py-2">
                <Icon class="size-3.5" />
                {opt.label}
              </GhostButton>
            {/each}
          </div>
          <p class="text-[11px] text-muted-foreground mt-2">{themeCaption(delta.theme)}</p>
        </div>

        <!-- Live preview -->
        <div class="lg:w-72 shrink-0">
          <div class="text-xs text-muted-foreground mb-2">Live preview</div>
          <div class="rounded-2xl border border-border bg-background p-4">
            <div class="flex items-center justify-between mb-3">
              <span class="text-sm font-semibold text-foreground">Card title</span>
              <span
                class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border tracking-wide whitespace-nowrap"
                style="background: {tint('oklch(0.78 0 65)', 0.15)}; color: oklch(0.78 0 65); border-color: {tint('oklch(0.78 0 65)', 0.35)};"
              >
                Live
              </span>
            </div>
            <p class="text-xs text-muted-foreground mb-3">
              Sample body text in the current theme — see how contrast feels before committing.
            </p>
            <div class="flex items-center gap-2">
              <PrimaryButton class="px-3 py-1 text-xs">
                <Check class="size-3" /> Primary
              </PrimaryButton>
              <GhostButton>Secondary</GhostButton>
            </div>
            <div class="mt-3 flex items-center gap-2 text-[10px] text-muted-foreground">
              <span class="size-2 rounded-full bg-primary"></span>
              <span>{delta.theme === 'system' ? 'system' : delta.theme} mode active</span>
            </div>
          </div>
        </div>
      </div>
    </GlassCard>
  </div>

  <!-- Navigation -->
  <div class="mb-4" in:enter={{ delay: 0.08 }}>
    <GlassCard class="p-5 sm:p-6">
      <div class="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div class="flex items-center gap-2">
          <Navigation class="size-4 text-primary" />
          <h2 class="text-sm font-semibold">Navigation</h2>
          <span class="text-[11px] text-muted-foreground">
            {tabCounts.enabled} shown · {tabCounts.hidden} hidden · min {MIN_TABS}
          </span>
        </div>
        <GhostButton onclick={resetTabs}>
          <RotateCcw class="size-3" /> Reset to default
        </GhostButton>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {#each TAB_ORDER as id (id)}
          {@const on = delta.enabledTabs.includes(id)}
          {@const wouldBreak = on && delta.enabledTabs.length <= MIN_TABS}
          <div
            class="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 border transition-colors delta-focusable {on
              ? 'bg-white/5 border-border'
              : 'bg-transparent border-border/50 opacity-70 hover:opacity-100'} {wouldBreak
              ? 'cursor-not-allowed'
              : ''}"
          >
            <span class="min-w-0">
              <span class="block text-sm text-foreground truncate">{ALL_TAB_LABELS[id]}</span>
              <span class="block text-[10px] text-muted-foreground capitalize">{id} tab</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label="Show {ALL_TAB_LABELS[id]} in nav"
              disabled={wouldBreak}
              onclick={() => toggleTab(id)}
              class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors delta-focusable {on
                ? 'bg-primary'
                : 'bg-border'} {wouldBreak ? 'opacity-50 cursor-not-allowed' : ''}"
            >
              <span
                class="inline-block size-4 rounded-full bg-foreground transition-transform"
                style="transform: translateX({on ? '18px' : '2px'});"
              ></span>
            </button>
          </div>
        {/each}
      </div>
      <p class="text-[11px] text-muted-foreground mt-3">
        Changes apply instantly to your top nav. You can always reset to the full 12-tab set.
      </p>
    </GlassCard>
  </div>

  <!-- Notifications -->
  <div class="mb-4" in:enter={{ delay: 0.12 }}>
    <GlassCard class="p-5 sm:p-6">
      <div class="flex items-center gap-2 mb-4">
        <Bell class="size-4 text-primary" />
        <h2 class="text-sm font-semibold">Notifications</h2>
      </div>
      <div class="space-y-1">
        {#each NOTIF_PREFS as n, i (n.id)}
          {#if i > 0}
            <hr class="my-1 border-border/60" />
          {/if}
          <div class="flex items-center justify-between gap-3 py-2.5">
            <div class="min-w-0">
              <div class="text-sm text-foreground">{n.label}</div>
              <div class="text-[11px] text-muted-foreground">{n.hint}</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={notifState[n.id] ?? false}
              aria-label={n.label}
              onclick={() => setNotif(n.id, !(notifState[n.id] ?? false))}
              class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors delta-focusable {notifState[
                n.id
              ]
                ? 'bg-primary'
                : 'bg-border'}"
            >
              <span
                class="inline-block size-4 rounded-full bg-foreground transition-transform"
                style="transform: translateX({notifState[n.id] ? '18px' : '2px'});"
              ></span>
            </button>
          </div>
        {/each}
      </div>
    </GlassCard>
  </div>

  <!-- Data export -->
  <div class="mb-4" in:enter={{ delay: 0.16 }}>
    <GlassCard class="p-5 sm:p-6">
      <div class="flex items-center gap-2 mb-4">
        <Download class="size-4 text-primary" />
        <h2 class="text-sm font-semibold">Data export</h2>
      </div>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-sm text-foreground">Export workspace as JSON</div>
          <div class="text-[11px] text-muted-foreground mt-0.5">
            Downloads your profile, notes, doubt threads and quiz history as a single JSON file.
            Runs entirely in your browser — no server roundtrip.
          </div>
        </div>
        <PrimaryButton onclick={exportData} class="shrink-0">
          <Download class="size-3.5" /> Export workspace
        </PrimaryButton>
      </div>
    </GlassCard>
  </div>

  <!-- About -->
  <div in:enter={{ delay: 0.2 }}>
    <GlassCard class="p-5 sm:p-6">
      <div class="flex items-center gap-2 mb-4">
        <Info class="size-4 text-primary" />
        <h2 class="text-sm font-semibold">About</h2>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div>
          <div class="text-[10px] uppercase tracking-wider text-muted-foreground">Product</div>
          <div class="text-foreground font-medium mt-0.5">
            Project Delta <span class="text-muted-foreground">v{APP_VERSION}</span>
          </div>
          <div class="text-[11px] text-muted-foreground mt-1">
            An adaptive EdTech learning dashboard. Built on SvelteKit 2, Svelte 5 runes, Tailwind
            CSS 4, and a backend-agnostic gateway client.
          </div>
        </div>
        <div>
          <div class="text-[10px] uppercase tracking-wider text-muted-foreground">Build</div>
          <div class="text-foreground font-medium mt-0.5 font-mono text-xs">{buildStamp}</div>
          <div class="text-[11px] text-muted-foreground mt-1">
            Single-route SPA · TypeScript strict · No tracking · Offline-first.
          </div>
        </div>
      </div>
      <hr class="my-4 border-border/60" />
      <div class="flex flex-wrap items-center gap-2">
        {#each ABOUT_LINKS as l (l)}
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors delta-focusable"
          >
            {l} <ExternalLink class="size-3" />
          </button>
        {/each}
        <span class="ml-auto text-[11px] text-muted-foreground">Crafted for serious learners.</span>
      </div>
    </GlassCard>
  </div>
</div>
