<script lang="ts">
  import { onMount } from 'svelte';
  import {
    Search,
    Home,
    BookOpen,
    Library,
    Radio,
    StickyNote,
    HelpCircle,
    FileQuestion,
    BarChart3,
    Trophy,
    Award,
    User,
    Settings,
    Sparkles,
    CornerDownLeft,
    ArrowUp,
    ArrowDown
  } from '@lucide/svelte';
  import { delta, ALL_TAB_LABELS, TAB_ORDER, type TabId } from '$lib/store/delta.svelte';
  import { SUBJECTS, VIDEOS, QUIZZES, fmtDuration } from '$lib/data/seed';
  import { cn, tint } from '$lib/utils';
  import { scaleIn, scaleOut, fade } from '$lib/motion';
  import type { Snippet } from 'svelte';
  import type { Icon as IconType } from '@lucide/svelte';

  const TAB_ICONS: Record<TabId, typeof Home> = {
    home: Home,
    syllabus: BookOpen,
    library: Library,
    live: Radio,
    notes: StickyNote,
    doubts: HelpCircle,
    tests: FileQuestion,
    analytics: BarChart3,
    leaderboard: Trophy,
    achievements: Award,
    profile: User,
    settings: Settings
  };

  interface Item {
    id: string;
    label: string;
    hint: string;
    icon: typeof Home;
    action: () => void;
    group: 'Navigate' | 'Syllabus' | 'Library' | 'Tests';
    accent: string;
  }

  let query = $state('');
  let activeIndex = $state(0);
  let inputEl: HTMLInputElement | null = $state(null);
  let listEl: HTMLDivElement | null = $state(null);

  // Build the master item list — stable unless tabs/seed change.
  const items = $derived.by<Item[]>(() => {
    const navItems: Item[] = TAB_ORDER.map((id) => {
      const Icon = TAB_ICONS[id];
      return {
        id: `nav-${id}`,
        label: ALL_TAB_LABELS[id],
        hint: 'Jump to page',
        icon: Icon,
        group: 'Navigate',
        accent: 'oklch(0.78 0 65)',
        action: () => {
          delta.setTab(id);
          delta.setSpotlight(false);
        }
      };
    });

    const syllabusItems: Item[] = SUBJECTS.flatMap((sub) =>
      sub.chapters.slice(0, 2).map((ch) => ({
        id: `sy-${ch.id}`,
        label: ch.title,
        hint: `${sub.name} • ${Math.round(ch.progress * 100)}% complete`,
        icon: BookOpen,
        group: 'Syllabus',
        accent: sub.color,
        action: () => {
          delta.setTab('syllabus');
          delta.setSpotlight(false);
        }
      }))
    );

    const videoItems: Item[] = VIDEOS.slice(0, 4).map((v) => ({
      id: `vid-${v.id}`,
      label: v.title,
      hint: `${v.subject} • ${fmtDuration(v.duration)}`,
      icon: Library,
      group: 'Library',
      accent: 'oklch(0.72 0 160)',
      action: () => {
        delta.setTab('library');
        delta.setSpotlight(false);
      }
    }));

    const quizItems: Item[] = QUIZZES.map((q) => ({
      id: `qz-${q.id}`,
      label: q.title,
      hint: `${q.subject} • ${q.questions.length} questions`,
      icon: FileQuestion,
      group: 'Tests',
      accent: 'oklch(0.8 0 300)',
      action: () => {
        delta.setTab('tests');
        delta.setSpotlight(false);
      }
    }));

    return [...navItems, ...syllabusItems, ...videoItems, ...quizItems];
  });

  const filtered = $derived.by<Item[]>(() => {
    if (!query.trim()) return items;
    const q = query.toLowerCase();
    return items.filter(
      (it) => it.label.toLowerCase().includes(q) || it.hint.toLowerCase().includes(q)
    );
  });

  const grouped = $derived.by<Record<string, Item[]>>(() => {
    const g: Record<string, Item[]> = {};
    for (const it of filtered) {
      (g[it.group] ??= []).push(it);
    }
    return g;
  });

  const flat = $derived(Object.values(grouped).flat());

  // Reset active index when filter changes.
  $effect(() => {
    void query;
    activeIndex = 0;
  });

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = Math.min(flat.length - 1, activeIndex + 1);
      scrollActiveIntoView();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = Math.max(0, activeIndex - 1);
      scrollActiveIntoView();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      flat[activeIndex]?.action();
    }
  }

  function scrollActiveIntoView() {
    queueMicrotask(() => {
      if (!listEl) return;
      const el = listEl.querySelector<HTMLElement>('[data-active="true"]');
      el?.scrollIntoView({ block: 'nearest' });
    });
  }

  onMount(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        delta.setSpotlight(!delta.spotlightOpen);
      } else if (e.key === 'Escape' && delta.spotlightOpen) {
        delta.setSpotlight(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Focus input whenever spotlight opens.
  $effect(() => {
    if (delta.spotlightOpen) {
      requestAnimationFrame(() => inputEl?.focus());
    } else {
      query = '';
    }
  });
</script>

{#if delta.spotlightOpen}
  <!-- Backdrop -->
  <div
    class="fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] px-4"
    transition:fade={{ duration: 180 }}
  >
    <button
      type="button"
      aria-label="Close spotlight"
      class="absolute inset-0 bg-black/60 backdrop-blur-sm cursor-default"
      onclick={() => delta.setSpotlight(false)}
    ></button>

    <!-- Panel -->
    <div
      class="relative w-full max-w-xl glass-strong rounded-2xl border border-border overflow-hidden elev-2"
      transition:scaleIn={{ duration: 220 }}
    >
      <div class="flex items-center gap-3 px-4 py-3.5 border-b border-border">
        <Search size={16} class="text-muted-foreground" />
        <input
          bind:this={inputEl}
          bind:value={query}
          onkeydown={onKeyDown}
          placeholder="Search pages, syllabus, videos, tests…"
          class="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground"
        />
        <kbd class="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">ESC</kbd>
      </div>

      <div bind:this={listEl} class="max-h-[52vh] overflow-y-auto scroll-thin p-2">
        {#if flat.length === 0}
          <div class="py-10 text-center text-sm text-muted-foreground">
            No results for &ldquo;{query}&rdquo;
          </div>
        {:else}
          {#each Object.entries(grouped) as [group, list] (group)}
            <div
              class="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold px-2 pt-2 pb-1"
            >
              {group}
            </div>
            {#each list as it (it.id)}
              {@const idx = flat.findIndex((x) => x.id === it.id)}
              {@const active = idx === activeIndex}
              {@const Icon = it.icon}
              <button
                type="button"
                data-active={active}
                onmouseenter={() => (activeIndex = idx)}
                onclick={() => it.action()}
                class={cn(
                  'w-full flex items-center gap-3 rounded-xl px-3 py-2.5 cursor-pointer transition-colors text-left',
                  active ? 'bg-white/8' : 'hover:bg-white/4'
                )}
              >
                <span
                  class="grid place-items-center size-8 rounded-lg shrink-0"
                  style="background:{tint(it.accent, 0.15)};color:{it.accent};"
                >
                  <Icon size={16} />
                </span>
                <div class="min-w-0 flex-1">
                  <div class="text-sm text-foreground truncate">{it.label}</div>
                  <div class="text-[11px] text-muted-foreground truncate">{it.hint}</div>
                </div>
                {#if active}
                  <CornerDownLeft size={14} class="text-muted-foreground shrink-0" />
                {/if}
              </button>
            {/each}
          {/each}
        {/if}
      </div>

      <div class="border-t border-border px-4 py-2 flex items-center justify-between text-[10px] text-muted-foreground">
        <div class="flex items-center gap-3">
          <span class="flex items-center gap-1">
            <ArrowUp size={12} />
            <ArrowDown size={12} /> navigate
          </span>
          <span class="flex items-center gap-1">
            <CornerDownLeft size={12} /> select
          </span>
        </div>
        <div class="flex items-center gap-1">
          <Sparkles size={12} />
          <span>Project Delta</span>
        </div>
      </div>
    </div>
  </div>
{/if}
