<script lang="ts">
  // Project Delta — AnalyticsPage
  // Ported from React/Next.js to Svelte 5 runes.
  // All 8 chart surfaces are hand-rolled as inline SVG (no recharts):
  //   1. Study-time heatmap        — 18w × 7d div-grid (matches React source)
  //   2. Weakness radar            — 8-axis SVG polygon
  //   3. Weekly activity bar chart — dual-series SVG bars (minutes + XP)
  //   4. Subject distribution      — 3-slice SVG donut (stroke-dasharray on circle)
  //   5. Accuracy trend sparkline  — SVG polyline of last N quiz attempts
  //   6. XP growth cumulative area — SVG path (area + line)
  //   7. Streak calendar           — last 30 days, binary-fill div grid
  //   8. Time-of-day distribution  — 24-bar SVG histogram

  import { delta } from '$lib/store/delta.svelte';
  import {
    SUBJECTS,
    QUIZZES,
    HEATMAP,
    WEAKNESS_RADAR,
    WEEKLY_ACTIVITY,
    SUBJECT_DISTRIBUTION,
    RECENT_ACTIVITY,
    fmtDate,
    fmtRelative
  } from '$lib/data/seed';
  import { tint } from '$lib/utils';
  import { enter } from '$lib/motion';
  import GlassCard from '$lib/components/ui/GlassCard.svelte';
  import SectionTitle from '$lib/components/ui/SectionTitle.svelte';
  import Stat from '$lib/components/ui/Stat.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import type { Component } from 'svelte';
  import {
    BarChart3,
    Flame,
    TrendingUp,
    Target,
    BookCheck,
    Clock,
    PlayCircle,
    FileQuestion,
    StickyNote,
    HelpCircle,
    Sparkles,
    Radio
  } from '@lucide/svelte';

  // Per-type icon map for the recent-activity feed (mirrors HomePage).
  const ACTIVITY_ICON: Record<string, Component> = {
    video: PlayCircle,
    quiz: FileQuestion,
    note: StickyNote,
    doubt: HelpCircle,
    lesson: Sparkles,
    live: Radio,
    streak: Flame
  };

  /* ------------------------------------------------------------------ */
  /*  Palette + shared constants                                         */
  /* ------------------------------------------------------------------ */

  const AMBER = 'oklch(0.78 0 65)';
  const SAGE = 'oklch(0.72 0 160)';
  const PURPLE = 'oklch(0.8 0 300)';
  const GOLD = 'oklch(0.82 0 75)';
  const TERRACOTTA = 'oklch(0.7 0 35)';

  // Heatmap intensity scale (matches the React source exactly).
  const HEAT_COLORS = [
    'oklch(0.3 0 60)', // 0 — empty
    'oklch(0.78 0 65 / 0.25)',
    'oklch(0.78 0 65 / 0.5)',
    'oklch(0.78 0 65 / 0.75)',
    'oklch(0.78 0 65)'
  ];

  const MONTH_LABELS = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  // The Svelte Badge only exposes `variant`, not a dynamic `color` prop —
  // so colored chips (subject, range, count) render as plain styled spans.
  // Same precedent as TestsPage / NotesPage / DoubtsPage.
  const CHIP_CLASS =
    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider';

  function subjectColor(s: string): string {
    if (s === 'Physics') return AMBER;
    if (s === 'Chemistry') return SAGE;
    if (s === 'Math') return PURPLE;
    return TERRACOTTA;
  }
  function quizSubject(id: string): string {
    return QUIZZES.find((q) => q.id === id)?.subject ?? 'General';
  }

  /* ------------------------------------------------------------------ */
  /*  Headline stats (derived from delta store + seed)                  */
  /* ------------------------------------------------------------------ */

  const avgAccuracy = $derived.by(() => {
    if (delta.quizAttempts.length === 0) return 0;
    const sum = delta.quizAttempts.reduce(
      (acc, a) => acc + (a.total > 0 ? a.score / a.total : 0),
      0
    );
    return sum / delta.quizAttempts.length;
  });

  const topicsDone = $derived.by(() => {
    let done = 0;
    let total = 0;
    for (const sub of SUBJECTS) {
      for (const ch of sub.chapters) {
        for (const t of ch.topics) {
          total += 1;
          if (t.done) done += 1;
        }
      }
    }
    return { done, total };
  });

  const totalMinutes = $derived(WEEKLY_ACTIVITY.reduce((a, d) => a + d.minutes, 0));
  const totalXp = $derived(WEEKLY_ACTIVITY.reduce((a, d) => a + d.xp, 0));

  const quizTitleById = $derived.by(() => {
    const m = new Map<string, string>();
    for (const q of QUIZZES) m.set(q.id, q.title);
    return m;
  });

  /* ------------------------------------------------------------------ */
  /*  Heatmap meta — month labels aligned to week columns               */
  /* ------------------------------------------------------------------ */

  function buildHeatmapMeta(): { months: (string | null)[] } {
    // Weeks end today. Compute the start date of the first week (Sunday of
    // (totalWeeks - 1) weeks ago).
    const today = new Date();
    const totalWeeks = HEATMAP.length;
    const start = new Date(today);
    start.setDate(today.getDate() - (totalWeeks - 1) * 7 - today.getDay());

    const months: (string | null)[] = [];
    let lastMonth = -1;
    for (let w = 0; w < totalWeeks; w++) {
      const d = new Date(start);
      d.setDate(start.getDate() + w * 7);
      const m = d.getMonth();
      if (m !== lastMonth) {
        months.push(MONTH_LABELS[m]);
        lastMonth = m;
      } else {
        months.push(null);
      }
    }
    return { months };
  }

  const heatmapMeta = $derived(buildHeatmapMeta());

  /* ------------------------------------------------------------------ */
  /*  Chart 2 — Weakness radar (8-axis SVG polygon)                     */
  /*  viewBox 0 0 240 240, center (120,120), outer radius 80            */
  /* ------------------------------------------------------------------ */

  const RADAR_CX = 120;
  const RADAR_CY = 120;
  const RADAR_R = 80;
  const RADAR_N = WEAKNESS_RADAR.length; // 8

  function radarPoint(i: number, r: number): [number, number] {
    // Start at 12 o'clock (−90°) and go clockwise.
    const angle = (i / RADAR_N) * Math.PI * 2 - Math.PI / 2;
    return [RADAR_CX + Math.cos(angle) * r, RADAR_CY + Math.sin(angle) * r];
  }

  const RADAR_RINGS = [0.25, 0.5, 0.75, 1.0];

  // Closed ring polygon points for each ring level.
  const radarRingPoints = RADAR_RINGS.map((ring) =>
    Array.from({ length: RADAR_N }, (_, i) => radarPoint(i, ring * RADAR_R).join(',')).join(' ')
  );

  // Spokes from center to each outer vertex.
  const radarSpokes = WEAKNESS_RADAR.map((_, i) => radarPoint(i, RADAR_R));

  // Data polygon (closed by repeating the first point).
  const radarPolygon = $derived(
    WEAKNESS_RADAR.map((w, i) => radarPoint(i, w.score * RADAR_R).join(',')).join(' ') +
      ' ' +
      radarPoint(0, WEAKNESS_RADAR[0].score * RADAR_R).join(',')
  );

  // Axis labels placed slightly outside the outer ring.
  const radarLabels = WEAKNESS_RADAR.map((w, i) => {
    const [x, y] = radarPoint(i, RADAR_R + 16);
    const dx = x - RADAR_CX;
    const anchor = Math.abs(dx) < 5 ? 'middle' : dx > 0 ? 'start' : 'end';
    return { x, y, label: w.subject, anchor };
  });

  /* ------------------------------------------------------------------ */
  /*  Chart 3 — Weekly activity dual-series bar chart (minutes + XP)    */
  /*  viewBox 0 0 320 200                                                */
  /* ------------------------------------------------------------------ */

  const WB_W = 320;
  const WB_H = 200;
  const WB_PAD_L = 30;
  const WB_PAD_R = 8;
  const WB_PAD_T = 8;
  const WB_PAD_B = 24;
  const WB_CHART_W = WB_W - WB_PAD_L - WB_PAD_R;
  const WB_CHART_H = WB_H - WB_PAD_T - WB_PAD_B;
  const WB_MAX = Math.max(...WEEKLY_ACTIVITY.flatMap((d) => [d.minutes, d.xp])); // 720
  const WB_GROUP_W = WB_CHART_W / WEEKLY_ACTIVITY.length;
  const WB_BAR_W = Math.min(13, WB_GROUP_W * 0.38);
  const WB_GAP = 2;
  const WB_GRID_VALS = [0, WB_MAX * 0.5, WB_MAX];

  function wbGroupX(i: number): number {
    return WB_PAD_L + i * WB_GROUP_W + (WB_GROUP_W - (WB_BAR_W * 2 + WB_GAP)) / 2;
  }
  function wbBarY(val: number): number {
    return WB_PAD_T + WB_CHART_H * (1 - val / WB_MAX);
  }
  function wbBarH(val: number): number {
    return WB_CHART_H * (val / WB_MAX);
  }

  /* ------------------------------------------------------------------ */
  /*  Chart 4 — Subject distribution donut (3-slice SVG)                */
  /*  viewBox 0 0 160 160, center (80,80), radius 60, stroke-width 24   */
  /*  Implementation: a <circle> per slice with stroke-dasharray sized  */
  /*  to the slice's fraction of the circumference, rotated to start.   */
  /* ------------------------------------------------------------------ */

  const DONUT_CX = 80;
  const DONUT_CY = 80;
  const DONUT_R = 54;
  const DONUT_SW = 22;
  const DONUT_CIRC = 2 * Math.PI * DONUT_R;
  const donutTotal = SUBJECT_DISTRIBUTION.reduce((a, s) => a + s.value, 0);

  const donutSlices = SUBJECT_DISTRIBUTION.map((s, i) => {
    const frac = s.value / donutTotal;
    const dash = frac * DONUT_CIRC;
    const offsetFrac =
      SUBJECT_DISTRIBUTION.slice(0, i).reduce((a, x) => a + x.value, 0) / donutTotal;
    // Start at 12 o'clock (−90°) and rotate clockwise by the cumulative fraction.
    const rotateDeg = -90 + offsetFrac * 360;
    return {
      ...s,
      dash,
      gap: DONUT_CIRC - dash,
      rotateDeg,
      pct: Math.round(frac * 100)
    };
  });

  /* ------------------------------------------------------------------ */
  /*  Chart 5 — Accuracy trend sparkline (last N quiz attempts)         */
  /*  viewBox 0 0 200 60                                                 */
  /* ------------------------------------------------------------------ */

  const SP_W = 200;
  const SP_H = 60;
  const SP_PAD = 6;

  // Most-recent-first in the store → reverse to chronological for the line.
  const recentAttempts = $derived([...delta.quizAttempts].slice(0, 12).reverse());

  const sparkPoints = $derived(
    recentAttempts.map((a, i) => {
      const r = a.total > 0 ? a.score / a.total : 0;
      const denom = Math.max(1, recentAttempts.length - 1);
      const x = SP_PAD + (i / denom) * (SP_W - 2 * SP_PAD);
      const y = SP_PAD + (1 - r) * (SP_H - 2 * SP_PAD);
      return { x, y, r };
    })
  );

  const sparkPath = $derived(
    sparkPoints
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ')
  );

  const sparkArea = $derived(
    sparkPoints.length > 1
      ? `M ${sparkPoints[0].x.toFixed(1)} ${SP_H - SP_PAD} ` +
        sparkPoints.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
        ` L ${sparkPoints[sparkPoints.length - 1].x.toFixed(1)} ${SP_H - SP_PAD} Z`
      : ''
  );

  /* ------------------------------------------------------------------ */
  /*  Chart 6 — XP growth cumulative area chart                         */
  /*  viewBox 0 0 320 160                                                */
  /* ------------------------------------------------------------------ */

  const XP_W = 320;
  const XP_H = 160;
  const XP_PAD_L = 32;
  const XP_PAD_R = 8;
  const XP_PAD_T = 8;
  const XP_PAD_B = 20;
  const XP_CHART_W = XP_W - XP_PAD_L - XP_PAD_R;
  const XP_CHART_H = XP_H - XP_PAD_T - XP_PAD_B;

  // Cumulative XP across the 7 day series.
  const xpCumulative = WEEKLY_ACTIVITY.map(
    (_, i) => WEEKLY_ACTIVITY.slice(0, i + 1).reduce((a, x) => a + x.xp, 0)
  );
  const XP_MAX = xpCumulative[xpCumulative.length - 1] || 1;
  const XP_GRID_VALS = [0, XP_MAX * 0.5, XP_MAX];

  const xpPoints = xpCumulative.map((v, i) => {
    const x = XP_PAD_L + (i / (xpCumulative.length - 1)) * XP_CHART_W;
    const y = XP_PAD_T + (1 - v / XP_MAX) * XP_CHART_H;
    return { x, y, v };
  });

  const xpLinePath = xpPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const xpAreaPath =
    `M ${xpPoints[0].x.toFixed(1)} ${XP_PAD_T + XP_CHART_H} ` +
    xpPoints.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
    ` L ${xpPoints[xpPoints.length - 1].x.toFixed(1)} ${XP_PAD_T + XP_CHART_H} Z`;

  /* ------------------------------------------------------------------ */
  /*  Chart 7 — Streak calendar (last 30 days, binary fill)             */
  /*  Flatten HEATMAP week-major → take the last 30 day cells.          */
  /*  Rendered as a 6×5 div grid mirroring the heatmap's square idiom.  */
  /* ------------------------------------------------------------------ */

  const streakDays = $derived.by(() => {
    const flat: number[] = [];
    for (const week of HEATMAP) for (const day of week) flat.push(day);
    return flat.slice(-30);
  });

  /* ------------------------------------------------------------------ */
  /*  Chart 8 — Time-of-day distribution (24-bar histogram)             */
  /*  viewBox 0 0 480 160                                                */
  /*  Static synthesized values — peaks at morning (9–11) and evening   */
  /*  (18–22) study sessions. No seed data exists for this surface.     */
  /* ------------------------------------------------------------------ */

  const HOUR_VALUES = [
    1, 0, 0, 0, 0, 1, // 00–05
    3, 8, 12, 18, 22, 15, // 06–11
    8, 4, 6, 10, 14, 20, // 12–17
    28, 32, 26, 18, 10, 4 // 18–23
  ];
  const HOUR_MAX = Math.max(...HOUR_VALUES, 1);

  const TOD_W = 480;
  const TOD_H = 160;
  const TOD_PAD_L = 24;
  const TOD_PAD_R = 8;
  const TOD_PAD_T = 8;
  const TOD_PAD_B = 18;
  const TOD_CHART_W = TOD_W - TOD_PAD_L - TOD_PAD_R;
  const TOD_CHART_H = TOD_H - TOD_PAD_T - TOD_PAD_B;
  const TOD_BAR_W = TOD_CHART_W / HOUR_VALUES.length;
  // Show labels at 0, 6, 12, 18, 23 only — keeps the axis legible.
  const TOD_LABEL_HOURS = [0, 6, 12, 18, 23];

  function todBarX(i: number): number {
    return TOD_PAD_L + i * TOD_BAR_W + 1;
  }
  function todBarH(v: number): number {
    return TOD_CHART_H * (v / HOUR_MAX);
  }
  function todBarY(v: number): number {
    return TOD_PAD_T + (TOD_CHART_H - todBarH(v));
  }

  // Midnight = cool indigo, midday = warm amber, evening = terracotta.
  // Linear interpolation through three anchor hues keeps the gradient smooth.
  function todBarColor(hour: number): string {
    if (hour < 6) return 'oklch(0.7 0 220)'; // late-night indigo
    if (hour < 12) return AMBER; // morning amber
    if (hour < 18) return GOLD; // afternoon gold
    return TERRACOTTA; // evening terracotta
  }
</script>

<!-- PageShell equivalent -->
<div class="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
  <!-- Header -->
  <div in:enter={{ delay: 0 }}>
    <SectionTitle title="Analytics" subtitle="Your learning patterns, visualized">
      {#snippet icon()}
        <BarChart3 class="size-5" />
      {/snippet}
      {#snippet right()}
        <span
          class={CHIP_CLASS}
          style="background: {tint(GOLD, 0.13)}; color: {GOLD};"
        >
          <TrendingUp class="size-3" /> Last 18 weeks
        </span>
      {/snippet}
    </SectionTitle>
  </div>

  <!-- Top stat row -->
  <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
    <div in:enter={{ delay: 0.04 }}>
      <GlassCard class="p-4 h-full">
        <Stat
          label="Total XP"
          value={delta.xp.toLocaleString()}
          delta={`+${Math.round(delta.xp * 0.025)} this week`}
          accent={AMBER}
        >
          {#snippet icon()}
            <TrendingUp class="size-5" />
          {/snippet}
        </Stat>
      </GlassCard>
    </div>
    <div in:enter={{ delay: 0.08 }}>
      <GlassCard class="p-4 h-full">
        <Stat label="Streak" value={`${delta.streak} days`} delta="Personal best: 52" accent={TERRACOTTA}>
          {#snippet icon()}
            <Flame class="size-5" />
          {/snippet}
        </Stat>
      </GlassCard>
    </div>
    <div in:enter={{ delay: 0.12 }}>
      <GlassCard class="p-4 h-full">
        <Stat
          label="Avg accuracy"
          value={`${Math.round(avgAccuracy * 100)}%`}
          delta={`Across ${delta.quizAttempts.length} quizzes`}
          accent={SAGE}
        >
          {#snippet icon()}
            <Target class="size-5" />
          {/snippet}
        </Stat>
      </GlassCard>
    </div>
    <div in:enter={{ delay: 0.16 }}>
      <GlassCard class="p-4 h-full">
        <Stat
          label="Topics done"
          value={`${topicsDone.done}/${topicsDone.total}`}
          delta={`${Math.round((topicsDone.done / topicsDone.total) * 100)}% complete`}
          accent={PURPLE}
        >
          {#snippet icon()}
            <BookCheck class="size-5" />
          {/snippet}
        </Stat>
      </GlassCard>
    </div>
  </div>

  <!-- Heatmap (surface 1) -->
  <div class="mb-4" in:enter={{ delay: 0.2 }}>
    <GlassCard class="p-5">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h3 class="text-sm font-semibold text-foreground">Study intensity — last 18 weeks</h3>
          <p class="text-[11px] text-muted-foreground mt-0.5">
            {totalMinutes.toLocaleString()} minutes logged this week
          </p>
        </div>
        <div class="hidden sm:flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <span>Less</span>
          {#each HEAT_COLORS as c, i (i)}
            <span
              class="size-2.5 rounded-sm"
              style="background: {c};"
              aria-label="level {i}"
            ></span>
          {/each}
          <span>More</span>
        </div>
      </div>

      <div class="overflow-x-auto scroll-thin -mx-1 px-1 pb-1">
        <div class="inline-flex flex-col gap-1 min-w-max">
          <!-- Month labels (one per week column) -->
          <div class="flex gap-1 pl-8 mb-0.5">
            {#each heatmapMeta.months as m, i (i)}
              <div class="text-[10px] text-muted-foreground" style="width: 13px;">
                {m ?? ''}
              </div>
            {/each}
          </div>
          <!-- Day rows (7) -->
          {#each HEATMAP[0] as _, dayIdx (dayIdx)}
            <div class="flex items-center gap-1">
              <div class="w-7 text-[10px] text-muted-foreground text-right pr-1">
                {dayIdx === 1 ? 'M' : dayIdx === 3 ? 'W' : dayIdx === 5 ? 'F' : ''}
              </div>
              {#each HEATMAP as week, wIdx (wIdx)}
                <div
                  class="size-3 rounded-sm hover:ring-1 hover:ring-foreground/30 transition-all"
                  style="background: {HEAT_COLORS[week[dayIdx]] ?? HEAT_COLORS[0]};"
                  title="Week {wIdx + 1}, day {dayIdx + 1}: level {week[dayIdx]}"
                ></div>
              {/each}
            </div>
          {/each}
        </div>
      </div>
    </GlassCard>
  </div>

  <!-- Radar + Weekly bar chart (surfaces 2 + 3) -->
  <div class="grid lg:grid-cols-2 gap-4 mb-4">
    <!-- Radar -->
    <div in:enter={{ delay: 0.24 }}>
      <GlassCard class="p-5 h-full">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-semibold text-foreground">Strength by topic</h3>
          <span
            class={CHIP_CLASS}
            style="background: {tint(PURPLE, 0.13)}; color: {PURPLE};"
          >
            8 axes
          </span>
        </div>
        <div class="h-64 flex items-center justify-center">
          <svg viewBox="0 0 240 240" class="w-full h-full max-w-[280px]" role="img" aria-label="Strength radar across 8 topics">
            <!-- Concentric rings -->
            {#each radarRingPoints as pts, i (i)}
              <polygon
                points={pts}
                fill="none"
                stroke="oklch(0.5 0 60 / 0.3)"
                stroke-width="1"
              />
            {/each}
            <!-- Spokes -->
            {#each radarSpokes as pt, i (i)}
              <line
                x1={RADAR_CX}
                y1={RADAR_CY}
                x2={pt[0]}
                y2={pt[1]}
                stroke="oklch(0.5 0 60 / 0.25)"
                stroke-width="1"
              />
            {/each}
            <!-- Data polygon (translucent fill + crisp stroke) -->
            <polygon
              points={radarPolygon}
              fill={tint(AMBER, 0.3)}
              stroke={AMBER}
              stroke-width="2"
              stroke-linejoin="round"
            />
            <!-- Data vertices -->
            {#each WEAKNESS_RADAR as w, i (i)}
              {@const [px, py] = radarPoint(i, w.score * RADAR_R)}
              <circle cx={px} cy={py} r="2.5" fill={AMBER} />
            {/each}
            <!-- Axis labels -->
            {#each radarLabels as lbl, i (i)}
              <text
                x={lbl.x}
                y={lbl.y}
                font-size="10"
                fill="oklch(0.7 0 60)"
                text-anchor={lbl.anchor}
                dominant-baseline="middle"
              >
                {lbl.label}
              </text>
            {/each}
          </svg>
        </div>
        <p class="text-[11px] text-muted-foreground mt-2">
          Focus areas: <span class="text-foreground">Thermo</span>,
          <span class="text-foreground">Organic</span>.
        </p>
      </GlassCard>
    </div>

    <!-- Weekly dual-series bar chart -->
    <div in:enter={{ delay: 0.28 }}>
      <GlassCard class="p-5 h-full">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-semibold text-foreground">This week</h3>
          <span
            class={CHIP_CLASS}
            style="background: {tint(SAGE, 0.13)}; color: {SAGE};"
          >
            <Clock class="size-3" /> {Math.round(totalMinutes / 60)}h logged
          </span>
        </div>
        <div class="h-64">
          <svg viewBox="0 0 {WB_W} {WB_H}" class="w-full h-full" role="img" aria-label="Weekly study minutes and XP bar chart">
            <!-- Horizontal grid lines + y-axis tick labels -->
            {#each WB_GRID_VALS as g, i (i)}
              {@const y = WB_PAD_T + WB_CHART_H * (1 - g / WB_MAX)}
              <line
                x1={WB_PAD_L}
                y1={y}
                x2={WB_W - WB_PAD_R}
                y2={y}
                stroke="oklch(0.5 0 60 / 0.15)"
                stroke-dasharray="3 3"
              />
              <text
                x={WB_PAD_L - 4}
                y={y + 3}
                font-size="10"
                fill="oklch(0.7 0 60)"
                text-anchor="end"
              >
                {Math.round(g)}
              </text>
            {/each}
            <!-- Bars: minutes (amber) + XP (gold), side by side per day -->
            {#each WEEKLY_ACTIVITY as d, i (i)}
              {@const gx = wbGroupX(i)}
              <!-- minutes bar -->
              <rect
                x={gx}
                y={wbBarY(d.minutes)}
                width={WB_BAR_W}
                height={wbBarH(d.minutes)}
                rx="3"
                ry="3"
                fill={AMBER}
              >
                <title>{d.day}: {d.minutes} min</title>
              </rect>
              <!-- xp bar -->
              <rect
                x={gx + WB_BAR_W + WB_GAP}
                y={wbBarY(d.xp)}
                width={WB_BAR_W}
                height={wbBarH(d.xp)}
                rx="3"
                ry="3"
                fill={GOLD}
              >
                <title>{d.day}: {d.xp} XP</title>
              </rect>
              <!-- day label centered under the group -->
              <text
                x={gx + WB_BAR_W + WB_GAP / 2}
                y={WB_H - 6}
                font-size="11"
                fill="oklch(0.7 0 60)"
                text-anchor="middle"
              >
                {d.day}
              </text>
            {/each}
          </svg>
        </div>
        <div class="mt-2 flex items-center gap-4 text-[11px] text-muted-foreground">
          <span class="inline-flex items-center gap-1.5">
            <span class="size-2 rounded-sm" style="background: {AMBER};"></span> Minutes
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="size-2 rounded-sm" style="background: {GOLD};"></span> XP
          </span>
        </div>
      </GlassCard>
    </div>
  </div>

  <!-- Subject donut + Recent attempts (surfaces 4 + table) -->
  <div class="grid lg:grid-cols-3 gap-4 mb-4">
    <!-- Donut -->
    <div in:enter={{ delay: 0.32 }}>
      <GlassCard class="p-5 h-full">
        <h3 class="text-sm font-semibold text-foreground mb-3">Subject distribution</h3>
        <div class="h-52 flex items-center justify-center">
          <svg viewBox="0 0 160 160" class="w-full h-full max-w-[200px]" role="img" aria-label="Subject distribution donut">
            <!-- Background track (subtle) -->
            <circle
              cx={DONUT_CX}
              cy={DONUT_CY}
              r={DONUT_R}
              fill="none"
              stroke="oklch(0.5 0 60 / 0.12)"
              stroke-width={DONUT_SW}
            />
            <!-- One circle per slice: dasharray sizes the arc, rotation positions it -->
            {#each donutSlices as s, i (i)}
              <circle
                cx={DONUT_CX}
                cy={DONUT_CY}
                r={DONUT_R}
                fill="none"
                stroke={s.color}
                stroke-width={DONUT_SW}
                stroke-dasharray="{s.dash.toFixed(2)} {s.gap.toFixed(2)}"
                transform="rotate({s.rotateDeg.toFixed(2)} {DONUT_CX} {DONUT_CY})"
              >
                <title>{s.name}: {s.pct}%</title>
              </circle>
            {/each}
            <!-- Center label -->
            <text
              x={DONUT_CX}
              y={DONUT_CY - 4}
              font-size="20"
              font-weight="700"
              fill="oklch(0.95 0 60)"
              text-anchor="middle"
            >
              100%
            </text>
            <text
              x={DONUT_CX}
              y={DONUT_CY + 14}
              font-size="10"
              fill="oklch(0.65 0 60)"
              text-anchor="middle"
            >
              study mix
            </text>
          </svg>
        </div>
        <div class="mt-3 space-y-1.5">
          {#each SUBJECT_DISTRIBUTION as s, i (i)}
            <div class="flex items-center justify-between text-xs">
              <span class="inline-flex items-center gap-2 text-muted-foreground">
                <span class="size-2.5 rounded-sm" style="background: {s.color};"></span>
                {s.name}
              </span>
              <span class="text-foreground font-medium">{s.value}%</span>
            </div>
          {/each}
        </div>
      </GlassCard>
    </div>

    <!-- Recent attempts table -->
    <div class="lg:col-span-2" in:enter={{ delay: 0.36 }}>
      <GlassCard class="p-5 h-full">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-semibold text-foreground">Recent attempts</h3>
          <span
            class={CHIP_CLASS}
            style="background: {tint(PURPLE, 0.13)}; color: {PURPLE};"
          >
            {delta.quizAttempts.length} total
          </span>
        </div>
        {#if delta.quizAttempts.length === 0}
          <EmptyState
            title="No quiz attempts yet"
            hint="Take your first quiz from the Tests page to populate this list."
          >
            {#snippet icon()}
              <Target class="size-6" />
            {/snippet}
          </EmptyState>
        {:else}
          <div class="overflow-x-auto scroll-thin -mx-2">
            <table class="w-full text-sm">
              <thead>
                <tr class="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">
                  <th class="text-left font-medium px-2 py-2">Quiz</th>
                  <th class="text-left font-medium px-2 py-2 hidden sm:table-cell">Subject</th>
                  <th class="text-right font-medium px-2 py-2">Score</th>
                  <th class="text-right font-medium px-2 py-2">%</th>
                  <th class="text-right font-medium px-2 py-2 hidden sm:table-cell">Date</th>
                </tr>
              </thead>
              <tbody>
                {#each delta.quizAttempts.slice(0, 12) as a, i (i)}
                  {@const title = quizTitleById.get(a.quizId) ?? a.quizId}
                  {@const subj = quizSubject(a.quizId)}
                  {@const subjColor = subjectColor(subj)}
                  {@const pct = a.total > 0 ? a.score / a.total : 0}
                  {@const ringColor = pct >= 0.7 ? SAGE : pct >= 0.4 ? GOLD : TERRACOTTA}
                  <tr class="border-b border-border/50 last:border-0 hover:bg-white/[0.02] transition-colors">
                    <td class="px-2 py-2.5 text-foreground line-clamp-1 max-w-xs">{title}</td>
                    <td class="px-2 py-2.5 hidden sm:table-cell">
                      <span
                        class={CHIP_CLASS}
                        style="background: {tint(subjColor, 0.13)}; color: {subjColor};"
                      >
                        {subj}
                      </span>
                    </td>
                    <td class="px-2 py-2.5 text-right font-mono text-foreground">
                      {a.score}/{a.total}
                    </td>
                    <td class="px-2 py-2.5 text-right">
                      <span
                        class="inline-flex items-center justify-end gap-1.5 font-mono"
                        style="color: {ringColor};"
                      >
                        {Math.round(pct * 100)}%
                      </span>
                    </td>
                    <td class="px-2 py-2.5 text-right text-xs text-muted-foreground hidden sm:table-cell">
                      {fmtDate(a.takenAt)}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      </GlassCard>
    </div>
  </div>

  <!-- XP growth cumulative area chart (surface 6) -->
  <div class="mb-4" in:enter={{ delay: 0.4 }}>
    <GlassCard class="p-5">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-semibold text-foreground">XP earned — cumulative this week</h3>
        <span
          class={CHIP_CLASS}
          style="background: {tint(GOLD, 0.13)}; color: {GOLD};"
        >
          <TrendingUp class="size-3" /> {totalXp.toLocaleString()} XP
        </span>
      </div>
      <div class="h-56">
        <svg viewBox="0 0 {XP_W} {XP_H}" class="w-full h-full" role="img" aria-label="Cumulative XP growth across the week">
          <!-- Horizontal grid lines + y-axis tick labels -->
          {#each XP_GRID_VALS as g, i (i)}
            {@const y = XP_PAD_T + XP_CHART_H * (1 - g / XP_MAX)}
            <line
              x1={XP_PAD_L}
              y1={y}
              x2={XP_W - XP_PAD_R}
              y2={y}
              stroke="oklch(0.5 0 60 / 0.15)"
              stroke-dasharray="3 3"
            />
            <text
              x={XP_PAD_L - 4}
              y={y + 3}
              font-size="10"
              fill="oklch(0.7 0 60)"
              text-anchor="end"
            >
              {Math.round(g)}
            </text>
          {/each}
          <!-- Area fill (translucent gold) -->
          <path d={xpAreaPath} fill={tint(GOLD, 0.18)} stroke="none" />
          <!-- Line stroke -->
          <path d={xpLinePath} fill="none" stroke={GOLD} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
          <!-- Data points -->
          {#each xpPoints as p, i (i)}
            <circle cx={p.x} cy={p.y} r="3.5" fill={GOLD} stroke="oklch(0.16 0 60)" stroke-width="1.5">
              <title>{WEEKLY_ACTIVITY[i].day}: {p.v} XP cumulative</title>
            </circle>
          {/each}
          <!-- Day labels (x-axis) -->
          {#each WEEKLY_ACTIVITY as d, i (i)}
            <text
              x={xpPoints[i].x}
              y={XP_H - 4}
              font-size="11"
              fill="oklch(0.7 0 60)"
              text-anchor="middle"
            >
              {d.day}
            </text>
          {/each}
        </svg>
      </div>
    </GlassCard>
  </div>

  <!-- Accuracy sparkline + Streak calendar + Time-of-day histogram (surfaces 5, 7, 8) -->
  <div class="grid lg:grid-cols-3 gap-4">
    <!-- Accuracy sparkline -->
    <div in:enter={{ delay: 0.44 }}>
      <GlassCard class="p-5 h-full">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-semibold text-foreground">Accuracy trend</h3>
          <span
            class={CHIP_CLASS}
            style="background: {tint(SAGE, 0.13)}; color: {SAGE};"
          >
            {Math.round(avgAccuracy * 100)}% avg
          </span>
        </div>
        {#if sparkPoints.length < 2}
          <div class="h-40 flex items-center justify-center">
            <p class="text-xs text-muted-foreground text-center px-4">
              Take at least 2 quizzes to chart your accuracy trend.
            </p>
          </div>
        {:else}
          <div class="h-40">
            <svg viewBox="0 0 {SP_W} {SP_H}" class="w-full h-full" preserveAspectRatio="none" role="img" aria-label="Accuracy trend across recent quiz attempts">
              <!-- Baseline at 50% (mid) for reference -->
              <line
                x1={SP_PAD}
                y1={SP_PAD + (SP_H - 2 * SP_PAD) * 0.5}
                x2={SP_W - SP_PAD}
                y2={SP_PAD + (SP_H - 2 * SP_PAD) * 0.5}
                stroke="oklch(0.5 0 60 / 0.2)"
                stroke-dasharray="3 3"
              />
              <!-- Area + line -->
              <path d={sparkArea} fill={tint(SAGE, 0.18)} stroke="none" />
              <path d={sparkPath} fill="none" stroke={SAGE} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              <!-- Data points -->
              {#each sparkPoints as p, i (i)}
                <circle cx={p.x} cy={p.y} r="2.5" fill={SAGE}>
                  <title>Attempt {i + 1}: {Math.round(p.r * 100)}%</title>
                </circle>
              {/each}
            </svg>
          </div>
          <p class="text-[11px] text-muted-foreground mt-2">
            Last {sparkPoints.length} attempts · 0–100% scale
          </p>
        {/if}
      </GlassCard>
    </div>

    <!-- Streak calendar (last 30 days, binary fill) -->
    <div in:enter={{ delay: 0.48 }}>
      <GlassCard class="p-5 h-full">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-semibold text-foreground">Streak calendar</h3>
          <span
            class={CHIP_CLASS}
            style="background: {tint(TERRACOTTA, 0.13)}; color: {TERRACOTTA};"
          >
            <Flame class="size-3" /> {delta.streak} days
          </span>
        </div>
        <div class="grid grid-cols-6 gap-1.5" role="img" aria-label="Streak calendar — last 30 days">
          {#each streakDays as lvl, i (i)}
            {@const active = lvl >= 1}
            <div
              class="aspect-square rounded-sm transition-all"
              style="background: {active ? AMBER : 'oklch(0.3 0 60)'}; opacity: {active ? 1 : 0.5};"
              title="Day {i + 1}: {active ? 'studied' : 'no activity'}"
            ></div>
          {/each}
        </div>
        <p class="text-[11px] text-muted-foreground mt-3">
          Last 30 days · {streakDays.filter((d) => d >= 1).length} active
        </p>
      </GlassCard>
    </div>

    <!-- Time-of-day distribution (24-bar histogram) -->
    <div in:enter={{ delay: 0.52 }}>
      <GlassCard class="p-5 h-full">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-semibold text-foreground">Time-of-day</h3>
          <span
            class={CHIP_CLASS}
            style="background: {tint(AMBER, 0.13)}; color: {AMBER};"
          >
            <Clock class="size-3" /> 24h
          </span>
        </div>
        <div class="h-40">
          <svg viewBox="0 0 {TOD_W} {TOD_H}" class="w-full h-full" role="img" aria-label="Study time distribution by hour of day">
            <!-- Baseline -->
            <line
              x1={TOD_PAD_L}
              y1={TOD_PAD_T + TOD_CHART_H}
              x2={TOD_W - TOD_PAD_R}
              y2={TOD_PAD_T + TOD_CHART_H}
              stroke="oklch(0.5 0 60 / 0.2)"
            />
            <!-- 24 bars, colored by time-of-day band -->
            {#each HOUR_VALUES as v, i (i)}
              {@const h = todBarH(v)}
              {#if h > 0}
                <rect
                  x={todBarX(i)}
                  y={todBarY(v)}
                  width={TOD_BAR_W - 2}
                  height={h}
                  rx="1.5"
                  ry="1.5"
                  fill={todBarColor(i)}
                >
                  <title>{i}:00 — {v} sessions</title>
                </rect>
              {/if}
            {/each}
            <!-- Sparse hour labels (0, 6, 12, 18, 23) -->
            {#each TOD_LABEL_HOURS as hr, i (hr)}
              <text
                x={todBarX(hr) + (TOD_BAR_W - 2) / 2}
                y={TOD_H - 4}
                font-size="10"
                fill="oklch(0.7 0 60)"
                text-anchor="middle"
              >
                {hr}h
              </text>
            {/each}
          </svg>
        </div>
        <div class="mt-2 flex items-center gap-3 text-[10px] text-muted-foreground">
          <span class="inline-flex items-center gap-1.5">
            <span class="size-2 rounded-sm" style="background: oklch(0.7 0 220);"></span> Night
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="size-2 rounded-sm" style="background: {AMBER};"></span> AM
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="size-2 rounded-sm" style="background: {GOLD};"></span> PM
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="size-2 rounded-sm" style="background: {TERRACOTTA};"></span> Eve
          </span>
        </div>
      </GlassCard>
    </div>
  </div>

  <!-- Recent activity feed (uses RECENT_ACTIVITY seed; mirrors HomePage's feed) -->
  <div class="mt-4" in:enter={{ delay: 0.56 }}>
    <GlassCard class="p-5">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-semibold text-foreground">Recent activity</h3>
        <span
          class={CHIP_CLASS}
          style="background: {tint(AMBER, 0.13)}; color: {AMBER};"
        >
          <Clock class="size-3" /> last {RECENT_ACTIVITY.length} events
        </span>
      </div>
      <ol class="space-y-2.5">
        {#each RECENT_ACTIVITY as a, i (a.id)}
          {@const Icon = ACTIVITY_ICON[a.type] ?? Sparkles}
          {@const subjColor = subjectColor(a.subject)}
          <li class="flex items-start gap-3">
            <span
              class="grid place-items-center size-7 rounded-lg shrink-0 mt-0.5"
              style="background: {tint(subjColor, 0.13)}; color: {subjColor};"
            >
              <Icon class="size-3.5" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm text-foreground line-clamp-1">{a.title}</p>
              <p class="text-[11px] text-muted-foreground mt-0.5">
                {a.subject !== '—' ? a.subject + ' · ' : ''}{fmtRelative(a.at)}
              </p>
            </div>
          </li>
        {/each}
      </ol>
    </GlassCard>
  </div>
</div>
