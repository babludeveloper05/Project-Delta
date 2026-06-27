<script lang="ts">
  // Project Delta — HomePage
  // Ported from React/Next.js to Svelte 5 runes.

  import { delta, type TabId, type DashboardWidget } from '$lib/store/delta.svelte';
  import { SUBJECTS, LIVE_SESSIONS, RECENT_ACTIVITY } from '$lib/data/seed';
  import { tint, greeting } from '$lib/utils';
  import { enter } from '$lib/motion';
  import SectionTitle from '$lib/components/ui/SectionTitle.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import Node from '$lib/widgets/Node.svelte';
  import { definitions } from '$lib/widgets/definitions/registry';
  import Canvas from '$lib/canvas/Canvas.svelte';
  import type { Component } from 'svelte';
  import {
    Flame,
    TrendingUp,
    Sparkles,
    PlayCircle,
    HelpCircle,
    StickyNote,
    FileQuestion,
    Award
  } from '@lucide/svelte';

  const QUOTES = [
    { text: 'The expert in anything was once a beginner.', author: 'Helen Hayes' },
    {
      text: 'It does not matter how slowly you go as long as you do not stop.',
      author: 'Confucius'
    },
    {
      text: 'Success is the sum of small efforts repeated day in and day out.',
      author: 'Robert Collier'
    }
  ];

  // Today's plan (static demo content).
  // Subject dot colors reference theme tokens (not literal oklch duplicates)
  // so they stay correct in light mode and if the palette is ever retuned.
  // ProgressRing.svelte had the same hardcoded-literal issue (its `track`
  // default) — fixed there too. ProgressBar, Stat, and Badge were already
  // clean (no hardcoded color literals to begin with).
  const todayPlan = [
    {
      time: '09:00',
      title: 'Rotational Dynamics — Rolling motion',
      subject: 'Physics',
      color: 'var(--primary)'
    },
    {
      time: '11:30',
      title: 'Probability — Bayes theorem practice',
      subject: 'Math',
      color: 'var(--warning)'
    },
    {
      time: '16:00',
      title: 'Quiz: Rotational Dynamics Quick Check',
      subject: 'Physics',
      color: 'var(--primary)'
    },
    {
      time: '19:00',
      title: 'Live: Doubt Smash — Organic Reactions',
      subject: 'Chemistry',
      color: 'var(--success)'
    }
  ];

  // Weekly study totals + goal.
  const weeklyMinutes = 145 + 210 + 95 + 180 + 240 + 320 + 175;
  const weeklyGoal = 1800;

  // 14-day streak spark bars (deterministic heights).
  const streakBars = Array.from({ length: 14 }, (_, i) => 30 + ((i * 37) % 70));

  // Derived store data.
  const firstName = $derived(delta.profile.name.split(' ')[0]);
  const xpK = $derived((delta.xp / 1000).toFixed(1) + 'k');
  const xpDisplay = $derived(delta.xp.toLocaleString());
  const weeklyHours = $derived(Math.round(weeklyMinutes / 60));
  const weeklyMinsRem = $derived(weeklyMinutes % 60);
  const weeklyGoalHours = $derived(Math.round(weeklyGoal / 60));
  const weeklyPct = $derived(Math.round((weeklyMinutes / weeklyGoal) * 100));

  // Date / greeting / quote — computed once on mount (SPA, no SSR).
  const today = new Date();
  const dayName = today.toLocaleDateString('en-US', { weekday: 'long' });
  const dateStr = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  const liveNow = LIVE_SESSIONS.find((s) => s.status === 'live');
  const upcomingLive = LIVE_SESSIONS.filter((s) => s.status === 'upcoming').slice(0, 1);
  const quote = QUOTES[new Date().getDate() % QUOTES.length];
  const recentActivity = RECENT_ACTIVITY.slice(0, 6);

  // Quick-launch rail items.
  const QUICK_LAUNCH: { id: TabId; label: string; icon: Component; color: string }[] = [
    { id: 'doubts', label: 'Ask AI Doubt', icon: HelpCircle, color: 'oklch(0.7 0 200)' },
    { id: 'tests', label: 'Take a Test', icon: FileQuestion, color: 'oklch(0.8 0 300)' },
    { id: 'library', label: 'Browse Library', icon: PlayCircle, color: 'oklch(0.72 0 160)' },
    { id: 'notes', label: 'Open Notes', icon: StickyNote, color: 'oklch(0.78 0 65)' },
    { id: 'leaderboard', label: 'Leaderboard', icon: Award, color: 'oklch(0.82 0 75)' },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp, color: 'oklch(0.78 0 300)' }
  ];

  function go(tab: TabId) {
    delta.setTab(tab);
  }

  // Note: ordering is now the grid layout strategy's job (see
  // canvas/layouts/grid.ts) — Canvas receives the raw `delta.widgets` array.

  // Per-kind props for <Node>. The page owns all derived/demo data (as it
  // did before); kinds/* only ever receive what they need via `data`, never
  // touching the store or seed data directly — see widgets/registry.ts.
  function dataFor(widget: DashboardWidget): unknown {
    switch (widget.type) {
      case 'streak':
        return { streak: delta.streak, bars: streakBars };
      case 'todayPlan':
        return { items: todayPlan };
      case 'quickStats':
        return { xpK };
      case 'subjectFocus':
        return { subjects: SUBJECTS };
      case 'recentActivity':
        return { items: recentActivity };
      case 'weeklyGoal':
        return {
          hours: weeklyHours,
          minsRem: weeklyMinsRem,
          goalHours: weeklyGoalHours,
          pct: weeklyPct,
          fraction: weeklyMinutes / weeklyGoal
        };
      case 'upcoming':
        return { liveNow, upcomingLive };
      case 'motivation':
        return { quote };
      default:
        return undefined;
    }
  }
</script>

<!-- PageShell equivalent -->
<div class="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
  <!-- Header -->
  <div in:enter={{ delay: 0 }}>
    <SectionTitle
      title={`${greeting(today)}, ${firstName}`}
      subtitle={`${dayName}, ${dateStr} · ${delta.streak}-day streak · ${xpDisplay} XP`}
    >
      {#snippet icon()}
        <Sparkles class="size-5" />
      {/snippet}
      {#snippet right()}
        <Badge variant="primary">
          <Flame class="size-3" /> On Fire
        </Badge>
      {/snippet}
    </SectionTitle>
  </div>

  <!-- Bento grid — driven by delta.widgets (real store, not hardcoded order) -->
  <Canvas
    layout="grid"
    items={delta.widgets}
    itemKey={(w) => w.id}
    classFor={(w) => definitions[w.type]?.span ?? ''}
  >
    {#snippet children(widget, i)}
      <div in:enter={{ delay: i * 0.04 }}>
        <Node {widget} data={dataFor(widget)} onNavigate={go} />
      </div>
    {/snippet}
  </Canvas>

  <!-- Quick-launch rail -->
  <div
    class="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2"
    in:enter={{ delay: 0.36 }}
  >
    {#each QUICK_LAUNCH as q (q.id)}
      {@const Icon = q.icon}
      <button
        type="button"
        onclick={() => go(q.id)}
        class="glass rounded-xl p-3 flex flex-col items-center gap-2 hover:-translate-y-0.5 hover:border-primary/30 transition-all delta-focusable cursor-pointer border border-transparent"
      >
        <span
          class="grid place-items-center size-9 rounded-lg"
          style="background:{tint(q.color, 0.13)};color:{q.color};"
        >
          <Icon class="size-4" />
        </span>
        <span class="text-[11px] text-foreground font-medium text-center leading-tight">
          {q.label}
        </span>
      </button>
    {/each}
  </div>
</div>
