<script lang="ts">
  // Project Delta — SyllabusPage
  // Ported from React/Next.js to Svelte 5 runes.

  import { SUBJECTS, type Subject } from '$lib/data/seed';
  import { tint } from '$lib/utils';
  import { enter } from '$lib/motion';
  import GlassCard from '$lib/components/ui/GlassCard.svelte';
  import SectionTitle from '$lib/components/ui/SectionTitle.svelte';
  import ProgressBar from '$lib/components/ui/ProgressBar.svelte';
  import PrimaryButton from '$lib/components/ui/PrimaryButton.svelte';
  import {
    BookOpen,
    CircleCheckBig,
    Circle,
    Clock,
    Target,
    ArrowRight,
    Layers,
    ChevronDown
  } from '@lucide/svelte';

  // Local topic-done state — keyed by topic id. Initialized once from seed data.
  const initialDone: Record<string, boolean> = {};
  for (const sub of SUBJECTS) {
    for (const ch of sub.chapters) {
      for (const t of ch.topics) {
        initialDone[t.id] = t.done;
      }
    }
  }
  let topicDone = $state<Record<string, boolean>>({ ...initialDone });

  // Accordion open state — single-open (matches the original `type="single"`).
  let openSubject = $state<string>(SUBJECTS[0].id);

  // Highlight target topic (when Focus CTA is clicked). Transient flash.
  let highlightTopic = $state<string | null>(null);

  // Per-subject topic counts (recomputed whenever `topicDone` changes).
  const subjectStats = $derived.by(() => {
    return SUBJECTS.map((sub) => {
      let total = 0;
      let done = 0;
      for (const ch of sub.chapters) {
        for (const t of ch.topics) {
          total += 1;
          if (topicDone[t.id]) done += 1;
        }
      }
      return { id: sub.id, total, done, progress: total === 0 ? 0 : done / total };
    });
  });

  // Subject with the lowest progress, and the first incomplete topic within it.
  const focus = $derived.by(() => {
    let lowest: Subject | null = null;
    let lowestProgress = 2;
    for (const sub of SUBJECTS) {
      const stat = subjectStats.find((s) => s.id === sub.id);
      const p = stat?.progress ?? 1;
      if (p < lowestProgress) {
        lowestProgress = p;
        lowest = sub;
      }
    }
    let firstIncomplete:
      | { topic: Subject['chapters'][number]['topics'][number]; chapter: Subject['chapters'][number] }
      | null = null;
    if (lowest) {
      outer: for (const ch of lowest.chapters) {
        for (const t of ch.topics) {
          if (!topicDone[t.id]) {
            firstIncomplete = { topic: t, chapter: ch };
            break outer;
          }
        }
      }
    }
    return { lowestSubject: lowest, focusFirstIncomplete: firstIncomplete };
  });

  function toggleTopic(topicId: string) {
    topicDone[topicId] = !topicDone[topicId];
  }

  function handleFocusCta() {
    if (!focus.lowestSubject || !focus.focusFirstIncomplete) return;
    openSubject = focus.lowestSubject.id;
    highlightTopic = focus.focusFirstIncomplete.topic.id;
    // Clear the highlight after a moment so it's a transient flash.
    window.setTimeout(() => (highlightTopic = null), 2400);
  }

  // Chevron rotation depends on whether this subject is the open one.
  function isOpen(id: string): boolean {
    return openSubject === id;
  }

  function toggleSubject(id: string) {
    openSubject = openSubject === id ? '' : id;
  }

  function statFor(id: string) {
    return subjectStats.find((s) => s.id === id);
  }
</script>

<div in:enter={{ delay: 0 }}>
  <div in:enter={{ delay: 0.04 }}>
    <SectionTitle title="Syllabus" subtitle="Track your mastery across all subjects">
      {#snippet icon()}
        <BookOpen class="size-5" />
      {/snippet}
    </SectionTitle>
  </div>

  <!-- Subject summary row -->
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-5">
    {#each SUBJECTS as sub, i (sub.id)}
      {@const stat = statFor(sub.id)!}
      <div in:enter={{ delay: 0.08 + i * 0.04 }}>
        <GlassCard class="p-5 h-full delta-component-enter" hover>
          <div class="flex items-start justify-between mb-3">
            <span
              class="grid place-items-center size-12 rounded-xl text-2xl font-bold"
              style="background: {tint(sub.color, 0.15)}; color: {sub.color};"
            >
              {sub.glyph}
            </span>
            <span
              class="inline-flex items-center gap-1 font-semibold border tracking-wide whitespace-nowrap text-[11px] px-2.5 py-1 rounded-lg border-transparent"
              style="background: {sub.color}; color: oklch(0.16 0 60);"
            >
              {Math.round(stat.progress * 100)}%
            </span>
          </div>
          <div class="text-lg font-semibold text-foreground">{sub.name}</div>
          <div class="text-xs text-muted-foreground mt-0.5">
            {sub.chapters.length} chapters · {stat.done} / {stat.total} topics done
          </div>
          <div class="mt-3">
            <ProgressBar value={stat.progress} color={sub.color} />
          </div>
        </GlassCard>
      </div>
    {/each}
  </div>

  <!-- Two-column layout: accordion + sticky Focus card -->
  <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
    <!-- Accordion — takes 2/3 width on lg -->
    <div class="lg:col-span-2" in:enter={{ delay: 0.12 }}>
      <GlassCard class="p-4 sm:p-5 delta-component-enter" hover={false}>
        <div class="flex items-center justify-between mb-2 px-1">
          <div class="flex items-center gap-2">
            <Layers class="size-4 text-primary" />
            <span class="text-sm font-semibold">All subjects</span>
          </div>
          <span class="text-[11px] text-muted-foreground">Tap a topic to toggle done</span>
        </div>

        <div class="w-full">
          {#each SUBJECTS as sub, i (sub.id)}
            {@const stat = statFor(sub.id)!}
            {@const open = isOpen(sub.id)}
            <div class="border-b border-border/60 last:border-b-0">
              <!-- Accordion trigger -->
              <button
                type="button"
                onclick={() => toggleSubject(sub.id)}
                class="w-full hover:no-underline px-2 py-3 flex items-center gap-3 min-w-0 text-left delta-focusable"
                aria-expanded={open}
              >
                <span
                  class="grid place-items-center size-9 rounded-lg text-lg font-bold shrink-0"
                  style="background: {tint(sub.color, 0.13)}; color: {sub.color};"
                >
                  {sub.glyph}
                </span>
                <div class="min-w-0 text-left flex-1">
                  <div class="text-sm font-semibold text-foreground truncate">{sub.name}</div>
                  <div class="text-[11px] text-muted-foreground">{sub.chapters.length} chapters</div>
                </div>
                <ChevronDown
                  class="size-4 text-muted-foreground shrink-0 transition-transform duration-200 {open
                    ? 'rotate-180'
                    : ''}"
                />
              </button>

              <!-- Accordion content -->
              {#if open}
                <div class="px-1 pb-3">
                  <div class="space-y-2.5 pt-1">
                    {#each sub.chapters as ch (ch.id)}
                      {@const doneCount = ch.topics.filter((t) => topicDone[t.id]).length}
                      {@const chapterProgress = doneCount / ch.topics.length}
                      <div class="rounded-xl border border-border/60 bg-white/3 p-3">
                        <div class="flex items-center justify-between gap-2 mb-1.5">
                          <div class="text-sm font-semibold text-foreground">{ch.title}</div>
                          <div class="flex items-center gap-2 shrink-0">
                            <span class="text-[10px] text-muted-foreground">
                              {doneCount}/{ch.topics.length}
                            </span>
                            <span class="text-[10px] font-semibold" style="color: {sub.color};">
                              {Math.round(chapterProgress * 100)}%
                            </span>
                          </div>
                        </div>
                        <ProgressBar
                          value={chapterProgress}
                          color={sub.color}
                          height={4}
                          class="mb-3"
                        />
                        <div class="space-y-1">
                          {#each ch.topics as t (t.id)}
                            {@const done = topicDone[t.id] ?? false}
                            {@const isHi = highlightTopic === t.id}
                            <button
                              type="button"
                              onclick={() => toggleTopic(t.id)}
                              class="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors delta-focusable {isHi
                                ? 'bg-primary/10 ring-1 ring-primary/40'
                                : 'hover:bg-white/5'}"
                            >
                              {#if done}
                                <CircleCheckBig
                                  class="size-4 shrink-0"
                                  style="color: {sub.color};"
                                />
                              {:else}
                                <Circle class="size-4 shrink-0 text-muted-foreground" />
                              {/if}
                              <span
                                class="text-xs flex-1 truncate {done
                                  ? 'text-muted-foreground line-through'
                                  : 'text-foreground'}"
                              >
                                {t.title}
                              </span>
                              <span
                                class="text-[10px] text-muted-foreground shrink-0 flex items-center gap-1"
                              >
                                <Clock class="size-3" />
                                {t.minutes}m
                              </span>
                            </button>
                          {/each}
                        </div>
                      </div>
                    {/each}
                  </div>
                </div>
              {/if}
            </div>
          {/each}
        </div>
      </GlassCard>
    </div>

    <!-- Sticky Focus card -->
    <div class="lg:col-span-1" in:enter={{ delay: 0.16 }}>
      <div class="lg:sticky lg:top-24">
        <div
          class="glass rounded-2xl text-card-foreground p-5 delta-component-enter relative overflow-hidden"
          style="border-color: {tint(focus.lowestSubject?.color ?? 'oklch(0.78 0 65)', 0.4)};"
        >
          <div
            class="absolute -right-10 -top-10 size-32 rounded-full opacity-25 pointer-events-none"
            style="background: radial-gradient(circle, {focus.lowestSubject?.color ??
              'oklch(0.78 0 65)'}, transparent 70%);"
          ></div>

          <div class="flex items-center gap-2 mb-3">
            <span class="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
              <Target class="size-4" />
            </span>
            <span class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Focus next
            </span>
          </div>

          {#if focus.lowestSubject}
            {@const lowestStat = statFor(focus.lowestSubject.id)!}
            <div class="flex items-center gap-2 mb-2">
              <span
                class="grid place-items-center size-8 rounded-lg text-base font-bold"
                style="background: {tint(focus.lowestSubject.color, 0.13)}; color: {focus.lowestSubject.color};"
              >
                {focus.lowestSubject.glyph}
              </span>
              <span class="text-base font-semibold text-foreground">
                {focus.lowestSubject.name}
              </span>
            </div>
            <div class="text-xs text-muted-foreground mb-3">
              Lowest progress subject — needs attention.
            </div>
            <div class="mb-3">
              <ProgressBar value={lowestStat.progress} color={focus.lowestSubject.color} />
            </div>

            {#if focus.focusFirstIncomplete}
              <div class="rounded-xl bg-white/5 border border-border p-3 mb-3">
                <div class="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">
                  Next topic
                </div>
                <div class="text-sm font-medium text-foreground leading-snug">
                  {focus.focusFirstIncomplete.topic.title}
                </div>
                <div class="flex items-center gap-1 text-[11px] text-muted-foreground mt-1">
                  <Clock class="size-3" />
                  {focus.focusFirstIncomplete.topic.minutes} min · {focus.focusFirstIncomplete.chapter.title}
                </div>
              </div>
            {:else}
              <div class="rounded-xl bg-white/5 border border-border p-3 mb-3 text-sm text-muted-foreground">
                All topics in this subject are done. Pick another to keep going.
              </div>
            {/if}

            <PrimaryButton onclick={handleFocusCta} class="w-full">
              Open first incomplete topic
              <ArrowRight class="size-4" />
            </PrimaryButton>
          {/if}
        </div>
      </div>
    </div>
  </div>
</div>
