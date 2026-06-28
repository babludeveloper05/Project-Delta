<script lang="ts">
  // Project Delta — LeaderboardPage
  // Ported from React/Next.js to Svelte 5 runes.

  import { LEADERBOARD, type LeaderEntry } from '$lib/data/seed';
  import { tint } from '$lib/utils';
  import { enter } from '$lib/motion';
  import GlassCard from '$lib/components/ui/GlassCard.svelte';
  import SectionTitle from '$lib/components/ui/SectionTitle.svelte';
  import GhostButton from '$lib/components/ui/GhostButton.svelte';
  import Avatar from '$lib/components/ui/Avatar.svelte';
  import ProgressBar from '$lib/components/ui/ProgressBar.svelte';
  import {
    Trophy,
    Crown,
    Flame,
    ArrowUp,
    ArrowDown,
    Minus,
    TrendingUp,
    Medal
  } from '@lucide/svelte';

  /* ------------------------------------------------------------------ */
  /*  Palette                                                            */
  /* ------------------------------------------------------------------ */

  const GOLD = 'oklch(0.82 0 75)';
  const SILVER = 'oklch(0.75 0 60)';
  const BRONZE = 'oklch(0.7 0 35)';
  const AMBER = 'oklch(0.78 0 65)';
  const SAGE = 'oklch(0.72 0 160)';
  const RED = 'oklch(0.7 0 25)';
  const VIOLET = 'oklch(0.8 0 300)';

  /* ------------------------------------------------------------------ */
  /*  State — season toggle (cosmetic, matches original no-op) + filter  */
  /* ------------------------------------------------------------------ */

  const SEASONS = ['This week', 'This month', 'All time'] as const;
  type Season = (typeof SEASONS)[number];
  let season = $state<Season>('All time');

  // Filter chips: All / Friends. "Friends" is a mock subset of handles
  // (includes the "you" entry so the your-rank banner still resolves).
  type Filter = 'all' | 'friends';
  let filter = $state<Filter>('all');

  const FRIENDS_HANDLES = new Set([
    '@ishaan.grind',
    '@vihaan.k',
    '@aarav.learning',
    '@arjun.n',
    '@myra.j'
  ]);

  /* ------------------------------------------------------------------ */
  /*  Derived — sorted entries, optionally filtered + re-ranked           */
  /* ------------------------------------------------------------------ */

  const entries = $derived.by<LeaderEntry[]>(() => {
    const sorted = [...LEADERBOARD].sort((a, b) => a.rank - b.rank);
    if (filter === 'friends') {
      const subset = sorted.filter((e) => FRIENDS_HANDLES.has(e.handle));
      // Re-rank within the friends subset so the leaderboard stays coherent.
      return subset.map((e, i) => ({ ...e, rank: i + 1 }));
    }
    return sorted;
  });

  const top3 = $derived(entries.slice(0, 3));
  const rest = $derived(entries.slice(3));
  const you = $derived(entries.find((e) => e.isYou) ?? null);
  const nextRank = $derived(
    you ? (entries.find((e) => e.rank === you.rank - 1) ?? null) : null
  );
  const xpGap = $derived(you && nextRank ? nextRank.xp - you.xp : 0);
  // Progress towards next rank (0..1). Higher = closer to overtaking.
  const overtakeProgress = $derived(
    you && nextRank ? Math.max(0, Math.min(1, you.xp / nextRank.xp)) : 1
  );

  // Podium visual order: [2nd, 1st, 3rd].
  const podiumOrder = $derived([
    top3.find((e) => e.rank === 2) ?? null,
    top3.find((e) => e.rank === 1) ?? null,
    top3.find((e) => e.rank === 3) ?? null
  ]);

  /* ------------------------------------------------------------------ */
  /*  Helpers                                                            */
  /* ------------------------------------------------------------------ */

  function medalColor(rank: number): string {
    return rank === 1 ? GOLD : rank === 2 ? SILVER : BRONZE;
  }

  function medalLabel(rank: number): string {
    return rank === 1 ? 'Champion' : rank === 2 ? 'Runner-up' : 'Third';
  }

  function trendColor(trend: LeaderEntry['trend']): string {
    return trend === 'up' ? SAGE : trend === 'down' ? RED : 'var(--muted-foreground)';
  }

  function fmtXp(xp: number): string {
    return xp.toLocaleString();
  }
</script>

<!-- PageShell equivalent -->
<div class="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
  <!-- Header -->
  <div in:enter={{ delay: 0 }}>
    <SectionTitle title="Leaderboard" subtitle="Top learners this season">
      {#snippet icon()}
        <Trophy class="size-5" />
      {/snippet}
      {#snippet right()}
        <div class="flex items-center gap-1.5">
          {#each SEASONS as s (s)}
            <GhostButton active={season === s} onclick={() => (season = s)} class="px-3 py-1.5">
              {s}
            </GhostButton>
          {/each}
        </div>
      {/snippet}
    </SectionTitle>
  </div>

  <!-- Filter chips: All / Friends -->
  <div class="flex items-center gap-1.5 mb-4" in:enter={{ delay: 0.04 }}>
    <GhostButton active={filter === 'all'} onclick={() => (filter = 'all')} class="px-3 py-1.5">
      All
    </GhostButton>
    <GhostButton active={filter === 'friends'} onclick={() => (filter = 'friends')} class="px-3 py-1.5">
      Friends
    </GhostButton>
    <span class="text-[11px] text-muted-foreground ml-1">
      {filter === 'friends' ? `${entries.length} friends` : `${entries.length} learners`}
    </span>
  </div>

  <!-- Podium (top 3) — visual order [2nd, 1st, 3rd], #1 elevated -->
  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4 items-end" in:enter={{ delay: 0.08 }}>
    {#each podiumOrder as entry, slotIdx (entry?.handle ?? `empty-${slotIdx}`)}
      {#if !entry}
        <div class="hidden sm:block" aria-hidden="true"></div>
      {:else}
        {@const isTop = entry.rank === 1}
        {@const mc = medalColor(entry.rank)}
        <div
          class={'rounded-2xl ' + (isTop ? 'sm:-mt-6' : '')}
          style={isTop ? `box-shadow: 0 0 40px -10px ${tint(GOLD, 0.5)};` : ''}
        >
          <GlassCard class="p-6 text-center relative overflow-hidden {isTop ? 'border-primary/40' : ''}">
            {#if isTop}
              <div
                class="absolute -top-8 -right-8 size-32 rounded-full opacity-30 pointer-events-none"
                style="background: radial-gradient(circle, {GOLD}, transparent 70%);"
              ></div>
            {/if}
            <div class="relative">
              {#if isTop}
                <Crown class="size-6 mx-auto mb-2" color={GOLD} />
              {/if}
              <div class="flex items-center justify-center gap-2 mb-3">
                <span
                  class="grid place-items-center size-7 rounded-full text-sm font-bold shrink-0"
                  style="background: {tint(mc, 0.13)}; color: {mc};"
                >
                  {entry.rank}
                </span>
                <span
                  class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border tracking-wide whitespace-nowrap"
                  style="background: {tint(mc, 0.13)}; color: {mc}; border-color: {tint(mc, 0.3)};"
                >
                  {medalLabel(entry.rank)}
                </span>
              </div>
              <Avatar name={entry.name} size={isTop ? 72 : 56} color={entry.avatarColor} />
              <div class="mt-3">
                <div class="text-sm font-semibold text-foreground">{entry.name}</div>
                <div class="text-[11px] text-muted-foreground">{entry.handle}</div>
              </div>
              <div class="mt-3 flex items-center justify-center gap-3 text-xs">
                <span class="inline-flex items-center gap-1 text-foreground font-semibold">
                  <Trophy class="size-3" color={mc} />
                  {fmtXp(entry.xp)}
                </span>
                <span class="inline-flex items-center gap-1 text-muted-foreground">
                  <Flame class="size-3" color={AMBER} />
                  {entry.streak}d
                </span>
              </div>
            </div>
          </GlassCard>
        </div>
      {/if}
    {/each}
  </div>

  <!-- Your rank banner -->
  {#if you}
    <div class="mb-4" in:enter={{ delay: 0.12 }}>
      <GlassCard class="p-5 relative overflow-hidden" hover={false}>
        <!-- Tinted gradient + primary-tinted border (original applied these via style on the card) -->
        <div
          class="absolute inset-0 pointer-events-none"
          style="background: linear-gradient(135deg, {tint(AMBER, 0.08)}, {tint(VIOLET, 0.06)});"
        ></div>
        <div
          class="absolute inset-0 pointer-events-none rounded-2xl"
          style="box-shadow: inset 0 0 0 1px {tint(AMBER, 0.3)};"
        ></div>
        <div class="relative flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div class="flex items-center gap-3">
            <Avatar name={you.name} size={48} color={you.avatarColor} />
            <div>
              <div class="text-[10px] uppercase tracking-wider text-muted-foreground">
                Your position
              </div>
              <div class="text-xl font-bold text-foreground">
                #{you.rank}
                <span class="text-sm font-normal text-muted-foreground">· {you.name}</span>
              </div>
            </div>
          </div>

          <div class="flex-1 w-full sm:w-auto">
            {#if nextRank}
              <div class="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                <span class="inline-flex items-center gap-1.5">
                  <TrendingUp class="size-3" color={AMBER} />
                  {fmtXp(xpGap)} XP to overtake
                  <span class="text-foreground font-medium">{nextRank.name}</span>
                  (#{nextRank.rank})
                </span>
                <span class="font-mono">{Math.round(overtakeProgress * 100)}%</span>
              </div>
              <ProgressBar value={overtakeProgress} color={AMBER} height={8} />
            {:else}
              <div class="text-sm text-foreground font-medium inline-flex items-center gap-2">
                <Crown class="size-4" color={GOLD} />
                You're at the top — keep grinding!
              </div>
            {/if}
          </div>

          <div class="flex items-center gap-2 text-xs text-muted-foreground">
            <span class="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/5">
              <Flame class="size-3" color={AMBER} />
              {you.streak}-day streak
            </span>
            <span class="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/5">
              <Medal class="size-3" color={SAGE} />
              {Math.round(you.accuracy * 100)}% accuracy
            </span>
          </div>
        </div>
      </GlassCard>
    </div>
  {/if}

  <!-- Full ranking (rank 4+) -->
  <div in:enter={{ delay: 0.16 }}>
    <GlassCard class="p-0 overflow-hidden" hover={false}>
      <div class="flex items-center justify-between px-5 py-3 border-b border-border">
        <h3 class="text-sm font-semibold text-foreground">Full ranking</h3>
        <span class="text-[11px] text-muted-foreground">{rest.length} learners below top 3</span>
      </div>
      <div class="max-h-[50vh] overflow-y-auto scroll-thin">
        <table class="w-full text-sm">
          <thead class="sticky top-0 bg-background/95 backdrop-blur z-10">
            <tr class="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
              <th class="text-left font-medium px-4 py-2.5 w-12">#</th>
              <th class="text-left font-medium px-2 py-2.5">Learner</th>
              <th class="text-right font-medium px-2 py-2.5">XP</th>
              <th class="text-right font-medium px-2 py-2.5 hidden sm:table-cell">Streak</th>
              <th class="text-right font-medium px-2 py-2.5 hidden sm:table-cell">Accuracy</th>
              <th class="text-right font-medium px-4 py-2.5 w-20">Trend</th>
            </tr>
          </thead>
          <tbody>
            {#each rest as e (e.handle)}
              <tr
                class="border-b border-border/40 last:border-0 transition-colors {e.isYou
                  ? 'bg-primary/10 border-primary/30'
                  : 'hover:bg-white/[0.02]'}"
              >
                <td class="px-4 py-3 text-muted-foreground font-mono">{e.rank}</td>
                <td class="px-2 py-3">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <Avatar name={e.name} size={32} color={e.avatarColor} />
                    <div class="min-w-0">
                      <div class="text-sm text-foreground font-medium truncate flex items-center gap-1.5">
                        {e.name}
                        {#if e.isYou}
                          <span class="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground">
                            You
                          </span>
                        {/if}
                      </div>
                      <div class="text-[11px] text-muted-foreground truncate">{e.handle}</div>
                    </div>
                  </div>
                </td>
                <td class="px-2 py-3 text-right font-mono text-foreground font-semibold">
                  {fmtXp(e.xp)}
                </td>
                <td class="px-2 py-3 text-right hidden sm:table-cell">
                  <span class="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Flame class="size-3" color={AMBER} />
                    {e.streak}d
                  </span>
                </td>
                <td class="px-2 py-3 text-right hidden sm:table-cell text-xs text-muted-foreground font-mono">
                  {Math.round(e.accuracy * 100)}%
                </td>
                <td class="px-4 py-3 text-right">
                  <span class="inline-flex items-center gap-1 text-xs font-mono" style="color: {trendColor(e.trend)};">
                    {#if e.trend === 'up'}
                      <ArrowUp class="size-3" color={SAGE} />
                    {:else if e.trend === 'down'}
                      <ArrowDown class="size-3" color={RED} />
                    {:else}
                      <Minus class="size-3 text-muted-foreground" />
                    {/if}
                    {e.delta !== 0 ? Math.abs(e.delta) : '—'}
                  </span>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </GlassCard>
  </div>

  <!-- Footer note -->
  <div class="mt-4 text-center text-[11px] text-muted-foreground" in:enter={{ delay: 0.2 }}>
    Rankings update every hour. Earn XP by completing lessons, quizzes, and asking doubts.
  </div>
</div>
