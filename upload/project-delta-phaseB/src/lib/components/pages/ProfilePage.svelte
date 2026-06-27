<script lang="ts">
  // Project Delta — ProfilePage
  // Ported from React/Next.js to Svelte 5 runes.

  import { delta, type Profile } from '$lib/store/delta.svelte';
  import {
    SUBJECTS,
    LEADERBOARD,
    QUIZZES,
    fmtDate,
    fmtRelative
  } from '$lib/data/seed';
  import { tint } from '$lib/utils';
  import { enter } from '$lib/motion';
  import GlassCard from '$lib/components/ui/GlassCard.svelte';
  import SectionTitle from '$lib/components/ui/SectionTitle.svelte';
  import Avatar from '$lib/components/ui/Avatar.svelte';
  import PrimaryButton from '$lib/components/ui/PrimaryButton.svelte';
  import GhostButton from '$lib/components/ui/GhostButton.svelte';
  import Stat from '$lib/components/ui/Stat.svelte';
  import ProgressBar from '$lib/components/ui/ProgressBar.svelte';
  import {
    User,
    Flame,
    Zap,
    HelpCircle,
    Award,
    Check,
    Pencil,
    TrendingUp,
    Target,
    Clock,
    Calendar
  } from '@lucide/svelte';

  /* ------------------------------------------------------------------ */
  /*  Exam options for the target-exam <select>.                         */
  /* ------------------------------------------------------------------ */
  const EXAM_OPTIONS = [
    'JEE Main 2026',
    'JEE Advanced 2026',
    'NEET 2026',
    'CBSE Class 12',
    'ICSE Class 12',
    'Foundation 9-10'
  ];

  /* Avatar color palette — no indigo/blue per project rules. */
  const AVATAR_COLORS = [
    'oklch(0.72 0 35)', // terracotta
    'oklch(0.78 0 65)', // amber
    'oklch(0.82 0 75)', // gold
    'oklch(0.72 0 160)', // sage
    'oklch(0.8 0 300)', // purple
    'oklch(0.7 0 320)' // magenta-purple
  ];

  /* ------------------------------------------------------------------ */
  /*  Edit-mode draft + color-picker state.                              */
  /* ------------------------------------------------------------------ */
  let editing = $state(false);
  let draft = $state<Profile>({ ...delta.profile });
  let colorPickerOpen = $state(false);

  /* Keep the draft in sync with the committed profile whenever we exit
     edit mode (or whenever the profile changes externally while not
     editing — e.g. picking a new avatar color commits immediately). */
  $effect(() => {
    void delta.profile;
    void editing;
    if (!editing) draft = { ...delta.profile };
  });

  /* ------------------------------------------------------------------ */
  /*  Derived — leaderboard "you" entry, top percentile, avg score, and  */
  /*  the last 5 quiz attempts for the activity timeline.                */
  /* ------------------------------------------------------------------ */
  const youEntry = $derived(LEADERBOARD.find((e) => e.isYou) ?? null);
  const topPct = $derived(
    youEntry ? Math.round((youEntry.rank / LEADERBOARD.length) * 100) : null
  );

  const avgScore = $derived.by(() => {
    const a = delta.quizAttempts;
    if (a.length === 0) return null;
    const sum = a.reduce((s, x) => s + x.score / x.total, 0);
    return Math.round((sum / a.length) * 100);
  });

  const recentAttempts = $derived(delta.quizAttempts.slice(0, 5));

  /* ------------------------------------------------------------------ */
  /*  Helpers                                                            */
  /* ------------------------------------------------------------------ */
  function quizTitle(id: string): string {
    return QUIZZES.find((q) => q.id === id)?.title ?? 'Untitled quiz';
  }

  function colorForPct(pct: number): string {
    if (pct >= 80) return 'oklch(0.72 0 160)';
    if (pct >= 60) return 'oklch(0.78 0 65)';
    return 'oklch(0.7 0 35)';
  }

  function verdictForPct(pct: number): string {
    if (pct >= 80) return 'Great';
    if (pct >= 60) return 'Good';
    return 'Retry';
  }

  function toggleEdit() {
    if (editing) {
      // Cancel — revert draft to the committed profile.
      draft = { ...delta.profile };
    }
    editing = !editing;
    colorPickerOpen = false;
  }

  function resetDraft() {
    draft = { ...delta.profile };
  }

  function save() {
    delta.setProfile({ ...draft });
    editing = false;
    colorPickerOpen = false;
  }

  /* Picking an avatar color commits immediately — it's a low-stakes
     cosmetic toggle, not part of the name/handle/bio/exam draft. */
  function pickColor(c: string) {
    delta.setProfile({ avatarColor: c });
    draft.avatarColor = c;
  }

  function onAvatarClick() {
    colorPickerOpen = !colorPickerOpen;
  }
</script>

<!-- PageShell equivalent -->
<div class="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
  <!-- Header -->
  <div in:enter={{ delay: 0 }}>
    <SectionTitle title="Profile" subtitle="Your learning identity">
      {#snippet icon()}
        <User class="size-5" />
      {/snippet}
      {#snippet right()}
        <span
          class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border tracking-wide whitespace-nowrap"
          style="background: {tint('oklch(0.72 0 35)', 0.15)}; color: oklch(0.72 0 35); border-color: {tint('oklch(0.72 0 35)', 0.35)};"
        >
          <Check class="size-3" />
          Joined {fmtDate(delta.profile.joinedAt)}
        </span>
      {/snippet}
    </SectionTitle>
  </div>

  <!-- Profile card: avatar + color picker | editable fields -->
  <div class="mb-6" in:enter={{ delay: 0.04 }}>
    <GlassCard class="p-5 sm:p-6">
      <div class="flex flex-col sm:flex-row gap-6">
        <!-- Left: avatar + color picker (opens on avatar click) -->
        <div class="flex flex-col items-center gap-4 shrink-0">
          <button
            type="button"
            onclick={onAvatarClick}
            aria-label="Change avatar color"
            aria-expanded={colorPickerOpen}
            class="relative rounded-full transition-transform hover:scale-105 delta-focusable"
          >
            <Avatar name={draft.name || '?'} size={96} color={delta.profile.avatarColor} />
          </button>
          {#if colorPickerOpen}
            <div class="flex flex-col items-center gap-2 w-full">
              <span class="text-[10px] uppercase tracking-wider text-muted-foreground">
                Avatar color
              </span>
              <div class="flex flex-wrap gap-1.5 justify-center max-w-[180px]">
                {#each AVATAR_COLORS as c (c)}
                  {@const on = delta.profile.avatarColor === c}
                  <button
                    type="button"
                    onclick={() => pickColor(c)}
                    aria-label="Pick avatar color"
                    aria-pressed={on}
                    class="size-6 rounded-full transition-transform hover:scale-110 delta-focusable"
                    style="background: {c}; box-shadow: {on
                      ? `0 0 0 2px var(--background), 0 0 0 4px ${c}`
                      : 'none'};"
                  ></button>
                {/each}
              </div>
            </div>
          {:else}
            <span class="text-[10px] uppercase tracking-wider text-muted-foreground">
              Tap avatar to recolor
            </span>
          {/if}
        </div>

        <!-- Right: editable fields (name / handle / bio / exam) -->
        <div class="flex-1 min-w-0 space-y-3">
          <!-- Name -->
          <div>
            <label class="text-[10px] uppercase tracking-wider text-muted-foreground" for="profile-name">
              Name
            </label>
            {#if editing}
              <input
                id="profile-name"
                bind:value={draft.name}
                class="mt-1 w-full h-9 rounded-lg bg-white/5 border border-border px-3 text-base font-semibold text-foreground delta-focusable"
              />
            {:else}
              <div class="mt-1 flex items-center gap-2 text-xl font-semibold text-foreground">
                <span>{delta.profile.name}</span>
              </div>
            {/if}
          </div>

          <!-- Handle -->
          <div>
            <label class="text-[10px] uppercase tracking-wider text-muted-foreground" for="profile-handle">
              Handle
            </label>
            {#if editing}
              <input
                id="profile-handle"
                bind:value={draft.handle}
                class="mt-1 w-full h-8 rounded-lg bg-white/5 border border-border px-3 text-sm font-mono text-foreground delta-focusable"
              />
            {:else}
              <div class="mt-1 text-sm text-muted-foreground font-mono">{delta.profile.handle}</div>
            {/if}
          </div>

          <!-- Bio -->
          <div>
            <label class="text-[10px] uppercase tracking-wider text-muted-foreground" for="profile-bio">
              Bio
            </label>
            {#if editing}
              <textarea
                id="profile-bio"
                bind:value={draft.bio}
                rows={3}
                placeholder="Tell others about your study goals..."
                class="mt-1 w-full rounded-lg bg-white/5 border border-border px-3 py-2 text-sm text-foreground resize-none delta-focusable"
              ></textarea>
            {:else}
              <p class="mt-1 text-sm text-muted-foreground">{delta.profile.bio}</p>
            {/if}
          </div>

          <!-- Exam + actions -->
          <div class="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4 pt-1">
            <div class="flex-1 min-w-0">
              <label class="text-[10px] uppercase tracking-wider text-muted-foreground" for="profile-exam">
                Target exam
              </label>
              {#if editing}
                <select
                  id="profile-exam"
                  bind:value={draft.exam}
                  class="mt-1 w-full h-9 rounded-lg bg-white/5 border border-border px-3 text-sm text-foreground delta-focusable"
                >
                  {#each EXAM_OPTIONS as opt (opt)}
                    <option value={opt}>{opt}</option>
                  {/each}
                </select>
              {:else}
                <div class="mt-1 text-sm text-foreground">{delta.profile.exam}</div>
              {/if}
            </div>
            <div class="shrink-0 flex items-center gap-2">
              {#if editing}
                <GhostButton onclick={resetDraft}>Reset</GhostButton>
                <GhostButton onclick={toggleEdit}>Cancel</GhostButton>
                <PrimaryButton onclick={save}>
                  <Check class="size-4" />
                  Save changes
                </PrimaryButton>
              {:else}
                <PrimaryButton onclick={toggleEdit}>
                  <Pencil class="size-4" />
                  Edit profile
                </PrimaryButton>
              {/if}
            </div>
          </div>
        </div>
      </div>
    </GlassCard>
  </div>

  <!-- Stats grid: streak, XP, quizzes taken, avg score, joined date -->
  <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6" in:enter={{ delay: 0.08 }}>
    <GlassCard class="p-4">
      <Stat
        label="Day streak"
        value={String(delta.streak)}
        delta="keep it going"
        accent="oklch(0.78 0 25)"
      >
        {#snippet icon()}<Flame class="size-5" />{/snippet}
      </Stat>
    </GlassCard>
    <GlassCard class="p-4">
      <Stat
        label="Total XP"
        value={delta.xp.toLocaleString()}
        delta={`rank ${youEntry?.rank ?? 4}`}
        accent="oklch(0.78 0 65)"
      >
        {#snippet icon()}<Zap class="size-5" />{/snippet}
      </Stat>
    </GlassCard>
    <GlassCard class="p-4">
      <Stat
        label="Quizzes taken"
        value={String(delta.quizAttempts.length)}
        delta="attempts logged"
        accent="oklch(0.8 0 300)"
      >
        {#snippet icon()}<HelpCircle class="size-5" />{/snippet}
      </Stat>
    </GlassCard>
    <GlassCard class="p-4">
      <Stat
        label="Avg score"
        value={avgScore === null ? '—' : `${avgScore}%`}
        delta="across all quizzes"
        accent="oklch(0.72 0 160)"
      >
        {#snippet icon()}<Target class="size-5" />{/snippet}
      </Stat>
    </GlassCard>
    <GlassCard class="p-4">
      <Stat
        label="Joined"
        value={fmtDate(delta.profile.joinedAt)}
        delta={fmtRelative(delta.profile.joinedAt)}
        accent="oklch(0.82 0 75)"
      >
        {#snippet icon()}<Calendar class="size-5" />{/snippet}
      </Stat>
    </GlassCard>
  </div>

  <!-- Leaderboard rank + Subject mastery -->
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
    <!-- Leaderboard rank -->
    <div in:enter={{ delay: 0.12 }}>
      <GlassCard class="p-5 h-full">
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center gap-2">
            <Award class="size-4 text-primary" />
            <span class="text-sm font-semibold">Leaderboard rank</span>
          </div>
          <span
            class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border tracking-wide whitespace-nowrap"
            style="background: {tint('oklch(0.82 0 75)', 0.15)}; color: oklch(0.82 0 75); border-color: {tint('oklch(0.82 0 75)', 0.35)};"
          >
            Top {topPct ?? '—'}%
          </span>
        </div>
        {#if youEntry}
          <div class="space-y-3">
            <div class="flex items-center gap-4">
              <span
                class="grid place-items-center size-14 rounded-2xl text-2xl font-bold"
                style="background: oklch(0.82 0 75 / 0.2); color: oklch(0.82 0 75);"
              >
                #{youEntry.rank}
              </span>
              <div class="min-w-0">
                <div class="text-base font-semibold text-foreground truncate">{youEntry.name}</div>
                <div class="text-xs text-muted-foreground font-mono">{youEntry.handle}</div>
              </div>
            </div>
            <div class="grid grid-cols-3 gap-2 pt-2">
              <div class="rounded-xl bg-white/5 px-3 py-2">
                <div class="text-[10px] uppercase text-muted-foreground">XP</div>
                <div class="text-sm font-semibold">{youEntry.xp.toLocaleString()}</div>
              </div>
              <div class="rounded-xl bg-white/5 px-3 py-2">
                <div class="text-[10px] uppercase text-muted-foreground">Accuracy</div>
                <div class="text-sm font-semibold">{Math.round(youEntry.accuracy * 100)}%</div>
              </div>
              <div class="rounded-xl bg-white/5 px-3 py-2">
                <div class="text-[10px] uppercase text-muted-foreground">Streak</div>
                <div class="text-sm font-semibold">{youEntry.streak}d</div>
              </div>
            </div>
            <div class="pt-1 text-[11px] text-muted-foreground flex items-center gap-1.5">
              <TrendingUp class="size-3" style="color: oklch(0.72 0 160);" />
              <span>
                Up {youEntry.delta} spot{youEntry.delta === 1 ? '' : 's'} this week
              </span>
            </div>
          </div>
        {:else}
          <p class="text-sm text-muted-foreground">Not ranked yet.</p>
        {/if}
      </GlassCard>
    </div>

    <!-- Subject mastery breakdown -->
    <div in:enter={{ delay: 0.16 }}>
      <GlassCard class="p-5 h-full">
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center gap-2">
            <Target class="size-4 text-primary" />
            <span class="text-sm font-semibold">Subject mastery</span>
          </div>
          <span class="text-[10px] text-muted-foreground">across {SUBJECTS.length} subjects</span>
        </div>
        <div class="space-y-4">
          {#each SUBJECTS as sub (sub.id)}
            <div>
              <div class="flex items-center justify-between mb-1.5">
                <div class="flex items-center gap-2">
                  <span
                    class="grid place-items-center size-6 rounded-md text-xs font-semibold"
                    style="background: {tint(sub.color, 0.2)}; color: {sub.color};"
                  >
                    {sub.glyph}
                  </span>
                  <span class="text-sm text-foreground">{sub.name}</span>
                </div>
                <span class="text-xs text-muted-foreground">
                  {Math.round(sub.progress * 100)}%
                </span>
              </div>
              <ProgressBar value={sub.progress} color={sub.color} />
            </div>
          {/each}
        </div>
      </GlassCard>
    </div>
  </div>

  <!-- Recent quiz activity timeline -->
  <div in:enter={{ delay: 0.2 }}>
    <GlassCard class="p-5">
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-2">
          <Clock class="size-4 text-primary" />
          <span class="text-sm font-semibold">Recent quiz activity</span>
        </div>
        <span class="text-[10px] text-muted-foreground">last 5 attempts</span>
      </div>
      {#if recentAttempts.length === 0}
        <p class="text-sm text-muted-foreground py-6 text-center">
          No quiz attempts yet. Head to the Tests tab to take your first quiz.
        </p>
      {:else}
        <ol class="relative pl-5 space-y-4">
          <span class="absolute left-1.5 top-1 bottom-1 w-px bg-border" aria-hidden="true"></span>
          {#each recentAttempts as a (a.quizId + '-' + a.takenAt)}
            {@const pct = Math.round((a.score / a.total) * 100)}
            {@const c = colorForPct(pct)}
            <li class="relative">
              <span
                class="absolute -left-[14px] top-1 size-3 rounded-full ring-2 ring-background"
                style="background: {c};"
                aria-hidden="true"
              ></span>
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-sm font-medium text-foreground line-clamp-1">
                    {quizTitle(a.quizId)}
                  </div>
                  <div class="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1.5">
                    <span>{a.score} / {a.total} · {pct}%</span>
                    <span aria-hidden="true">·</span>
                    <span>{fmtRelative(a.takenAt)}</span>
                  </div>
                </div>
                <span
                  class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border tracking-wide whitespace-nowrap"
                  style="background: {tint(c, 0.13)}; color: {c}; border-color: {tint(c, 0.3)};"
                >
                  {verdictForPct(pct)}
                </span>
              </div>
            </li>
          {/each}
        </ol>
      {/if}
    </GlassCard>
  </div>
</div>
