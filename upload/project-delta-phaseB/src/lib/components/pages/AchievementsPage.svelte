<script lang="ts">
  // Project Delta — AchievementsPage
  // Ported from React/Next.js to Svelte 5 runes.

  import { ACHIEVEMENTS, fmtRelative, type Achievement } from '$lib/data/seed';
  import { tint } from '$lib/utils';
  import { enter } from '$lib/motion';
  import GlassCard from '$lib/components/ui/GlassCard.svelte';
  import SectionTitle from '$lib/components/ui/SectionTitle.svelte';
  import Stat from '$lib/components/ui/Stat.svelte';
  import ProgressBar from '$lib/components/ui/ProgressBar.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import GhostButton from '$lib/components/ui/GhostButton.svelte';
  import { Award, Lock, Sparkles, Zap } from '@lucide/svelte';

  /* ------------------------------------------------------------------ */
  /*  Palette — rarity → OKLCH color (NO indigo/blue per project rules). */
  /*  common = neutral gray, rare = teal, epic = purple, legendary = gold. */
  /* ------------------------------------------------------------------ */

  const RARITY_COLOR: Record<Achievement['rarity'], string> = {
    common: 'oklch(0.65 0 60)',
    rare: 'oklch(0.72 0 160)',
    epic: 'oklch(0.68 0 300)',
    legendary: 'oklch(0.82 0 85)'
  };

  // XP awarded per rarity when an achievement is unlocked. The seed model
  // has no per-achievement XP, so this is a deterministic rarity-weighted
  // map (common 50 / rare 150 / epic 300 / legendary 500).
  const RARITY_XP: Record<Achievement['rarity'], number> = {
    common: 50,
    rare: 150,
    epic: 300,
    legendary: 500
  };

  /* ------------------------------------------------------------------ */
  /*  Filter chips — All / Unlocked / In Progress / Locked               */
  /* ------------------------------------------------------------------ */

  type Filter = 'all' | 'unlocked' | 'in-progress' | 'locked';
  let filter = $state<Filter>('all');

  /* ------------------------------------------------------------------ */
  /*  Derived — buckets, stats, and the filtered view                    */
  /* ------------------------------------------------------------------ */

  const total = $derived(ACHIEVEMENTS.length);
  const unlocked = $derived(ACHIEVEMENTS.filter((a) => a.unlocked));
  // "In progress" = not unlocked but has measurable progress (> 0).
  const inProgress = $derived(
    ACHIEVEMENTS.filter((a) => !a.unlocked && (a.progress ?? 0) > 0)
  );
  // "Locked" = not unlocked and not yet started (progress 0 / undefined).
  const locked = $derived(
    ACHIEVEMENTS.filter((a) => !a.unlocked && (a.progress ?? 0) === 0)
  );

  const FILTERS: { id: Filter; label: string; count: number }[] = $derived([
    { id: 'all', label: 'All', count: total },
    { id: 'unlocked', label: 'Unlocked', count: unlocked.length },
    { id: 'in-progress', label: 'In Progress', count: inProgress.length },
    { id: 'locked', label: 'Locked', count: locked.length }
  ]);

  const legendaryCount = $derived(
    ACHIEVEMENTS.filter((a) => a.unlocked && a.rarity === 'legendary').length
  );
  const completion = $derived(
    total === 0 ? 0 : Math.round((unlocked.length / total) * 100)
  );
  const xpEarned = $derived(
    unlocked.reduce((sum, a) => sum + RARITY_XP[a.rarity], 0)
  );

  // Filtered buckets for the two sections. When a filter is active, only
  // matching achievements appear in their respective section; the other
  // section renders its EmptyState.
  const earnedView = $derived.by<Achievement[]>(() => {
    if (filter === 'unlocked' || filter === 'all') return unlocked;
    return [];
  });
  const horizonView = $derived.by<Achievement[]>(() => {
    if (filter === 'unlocked') return [];
    if (filter === 'in-progress') return inProgress;
    if (filter === 'locked') return locked;
    return ACHIEVEMENTS.filter((a) => !a.unlocked); // 'all'
  });

  /* ------------------------------------------------------------------ */
  /*  Helpers                                                            */
  /* ------------------------------------------------------------------ */

  function pct(a: Achievement): number {
    return Math.round((a.progress ?? 0) * 100);
  }

  function rarityLabel(r: Achievement['rarity']): string {
    return r.charAt(0).toUpperCase() + r.slice(1);
  }
</script>

<!-- PageShell equivalent -->
<div class="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
  <!-- Header -->
  <div in:enter={{ delay: 0 }}>
    <SectionTitle title="Achievements" subtitle="Badges earned and milestones ahead">
      {#snippet icon()}
        <Award class="size-5" />
      {/snippet}
      {#snippet right()}
        <span
          class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border tracking-wide whitespace-nowrap"
          style="background: {tint('oklch(0.82 0 85)', 0.15)}; color: oklch(0.82 0 85); border-color: {tint('oklch(0.82 0 85)', 0.35)};"
        >
          <Sparkles class="size-3" />
          {unlocked.length} earned
        </span>
      {/snippet}
    </SectionTitle>
  </div>

  <!-- Summary row -->
  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6" in:enter={{ delay: 0.04 }}>
    <GlassCard class="p-4">
      <Stat
        label="Unlocked"
        value={`${unlocked.length} / ${total}`}
        delta={`${completion}% of all badges`}
        accent="oklch(0.78 0 65)"
      >
        {#snippet icon()}
          <Award class="size-5" />
        {/snippet}
      </Stat>
    </GlassCard>
    <GlassCard class="p-4">
      <Stat
        label="XP earned"
        value={xpEarned.toLocaleString()}
        delta={`from ${unlocked.length} badges`}
        accent="oklch(0.82 0 85)"
      >
        {#snippet icon()}
          <Zap class="size-5" />
        {/snippet}
      </Stat>
    </GlassCard>
    <GlassCard class="p-4">
      <Stat
        label="Legendary"
        value={String(legendaryCount)}
        delta="highest rarity owned"
        accent="oklch(0.68 0 300)"
      >
        {#snippet icon()}
          <Sparkles class="size-5" />
        {/snippet}
      </Stat>
    </GlassCard>
  </div>

  <!-- Filter chips: All / Unlocked / In Progress / Locked -->
  <div class="flex flex-wrap items-center gap-1.5 mb-6" in:enter={{ delay: 0.08 }}>
    {#each FILTERS as f (f.id)}
      <GhostButton active={filter === f.id} onclick={() => (filter = f.id)} class="px-3 py-1.5">
        {f.label}
        <span class="ml-1 text-[10px] opacity-70 font-mono">{f.count}</span>
      </GhostButton>
    {/each}
  </div>

  <!-- Earned section header -->
  <div class="flex items-baseline justify-between mb-3" in:enter={{ delay: 0.12 }}>
    <h2 class="text-base font-semibold text-foreground">Earned</h2>
    <span class="text-xs text-muted-foreground">{earnedView.length} unlocked</span>
  </div>

  {#if earnedView.length === 0}
    <div class="mb-8" in:enter={{ delay: 0.14 }}>
      <GlassCard hover={false}>
        <EmptyState
          title="No badges yet"
          hint="Complete lessons, maintain streaks and ace quizzes to earn your first badge."
        >
          {#snippet icon()}
            <Award class="size-6" />
          {/snippet}
        </EmptyState>
      </GlassCard>
    </div>
  {:else}
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
      {#each earnedView as a, i (a.id)}
        {@const rc = RARITY_COLOR[a.rarity]}
        <div in:enter={{ delay: 0.14 + i * 0.03 }}>
          <GlassCard class="p-4 h-full relative overflow-hidden group">
            <!-- Glow -->
            <div
              class="absolute -top-10 -right-10 size-28 rounded-full opacity-25 blur-2xl transition-opacity duration-500 group-hover:opacity-50 pointer-events-none"
              style="background: {a.color};"
              aria-hidden="true"
            ></div>
            <div class="flex items-start justify-between mb-3 relative">
              <span
                class="grid place-items-center size-12 rounded-2xl text-3xl"
                style="background: {tint(a.color, 0.2)}; box-shadow: inset 0 0 0 1px {tint(a.color, 0.25)};"
                aria-hidden="true"
              >
                <span aria-hidden="true">{a.icon}</span>
              </span>
              <!-- Rarity tag — custom span since Badge only exposes `variant`, not dynamic OKLCH color -->
              <span
                class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border tracking-wide whitespace-nowrap"
                style="background: {tint(rc, 0.15)}; color: {rc}; border-color: {tint(rc, 0.35)};"
              >
                {rarityLabel(a.rarity)}
              </span>
            </div>
            <h3 class="font-semibold text-sm text-foreground leading-tight">{a.title}</h3>
            <p class="text-xs text-muted-foreground mt-1 line-clamp-2 min-h-[2rem]">
              {a.description}
            </p>
            <div class="mt-3 flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <Sparkles class="size-3" color={a.color} />
              <span>Unlocked {a.unlockedAt ? fmtRelative(a.unlockedAt) : 'recently'}</span>
            </div>
          </GlassCard>
        </div>
      {/each}
    </div>
  {/if}

  <!-- On the horizon section header -->
  <div class="flex items-baseline justify-between mb-3" in:enter={{ delay: 0.18 }}>
    <h2 class="text-base font-semibold text-foreground">On the horizon</h2>
    <span class="text-xs text-muted-foreground">{horizonView.length} in progress</span>
  </div>

  {#if horizonView.length === 0}
    <div in:enter={{ delay: 0.2 }}>
      <GlassCard hover={false}>
        <EmptyState
          title="Every badge is earned"
          hint="You've collected the entire achievement collection. Legendary!"
        >
          {#snippet icon()}
            <Sparkles class="size-6" />
          {/snippet}
        </EmptyState>
      </GlassCard>
    </div>
  {:else}
    <div class="space-y-3">
      {#each horizonView as a, i (a.id)}
        {@const p = pct(a)}
        {@const rc = RARITY_COLOR[a.rarity]}
        <div in:enter={{ delay: 0.2 + i * 0.03 }}>
          <GlassCard class="p-4 sm:p-5">
            <div class="flex items-start gap-4">
              <span
                class="grid place-items-center size-12 rounded-2xl text-3xl shrink-0 grayscale opacity-60"
                style="background: {tint(a.color, 0.12)}; box-shadow: inset 0 0 0 1px {tint(a.color, 0.18)};"
                aria-hidden="true"
              >
                <span aria-hidden="true">{a.icon}</span>
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex items-start justify-between gap-3 flex-wrap">
                  <div class="min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                      <h3 class="font-semibold text-sm text-foreground">{a.title}</h3>
                      <span
                        class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border tracking-wide whitespace-nowrap"
                        style="background: {tint(rc, 0.15)}; color: {rc}; border-color: {tint(rc, 0.35)};"
                      >
                        {rarityLabel(a.rarity)}
                      </span>
                    </div>
                    <p class="text-xs text-muted-foreground mt-1">{a.description}</p>
                  </div>
                  <div class="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
                    <Lock class="size-3" />
                    <span>{p}% complete</span>
                  </div>
                </div>
                <div class="mt-3 flex items-center gap-3">
                  <ProgressBar value={a.progress ?? 0} color={a.color} class="flex-1" />
                  <span
                    class="text-xs font-mono font-medium w-10 text-right"
                    style="color: {a.color};"
                  >
                    {p}%
                  </span>
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      {/each}
    </div>
  {/if}
</div>
