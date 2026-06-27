<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import { delta } from '$lib/store/delta.svelte';
  import { pageEnter, pageExit, fade } from '$lib/motion';
  import { Triangle } from '@lucide/svelte';
  import TopNav from './TopNav.svelte';
  import LiveTicker from './LiveTicker.svelte';
  import Spotlight from './Spotlight.svelte';
  import HomePage from '$lib/components/pages/HomePage.svelte';
  import SyllabusPage from '$lib/components/pages/SyllabusPage.svelte';
  import LibraryPage from '$lib/components/pages/LibraryPage.svelte';
  import LivePage from '$lib/components/pages/LivePage.svelte';
  import NotesPage from '$lib/components/pages/NotesPage.svelte';
  import DoubtsPage from '$lib/components/pages/DoubtsPage.svelte';
  import TestsPage from '$lib/components/pages/TestsPage.svelte';
  import AnalyticsPage from '$lib/components/pages/AnalyticsPage.svelte';
  import LeaderboardPage from '$lib/components/pages/LeaderboardPage.svelte';
  import AchievementsPage from '$lib/components/pages/AchievementsPage.svelte';
  import ProfilePage from '$lib/components/pages/ProfilePage.svelte';
  import SettingsPage from '$lib/components/pages/SettingsPage.svelte';
  import type { TabId } from '$lib/store/delta.svelte';

  const PAGES: Record<TabId, Component> = {
    home: HomePage,
    syllabus: SyllabusPage,
    library: LibraryPage,
    live: LivePage,
    notes: NotesPage,
    doubts: DoubtsPage,
    tests: TestsPage,
    analytics: AnalyticsPage,
    leaderboard: LeaderboardPage,
    achievements: AchievementsPage,
    profile: ProfilePage,
    settings: SettingsPage
  };

  let mounted = $state(false);
  let mainEl: HTMLElement | null = $state(null);
  let scrollProgress = $state(0);

  const prefersReduced = $derived(
    typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  onMount(() => {
    mounted = true;
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      const typing =
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          (el as HTMLElement).isContentEditable);
      if (typing || delta.spotlightOpen) return;
      if (e.key === 'ArrowRight') delta.cycleTab(1);
      if (e.key === 'ArrowLeft') delta.cycleTab(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function onScroll() {
    if (!mainEl) return;
    const max = mainEl.scrollHeight - mainEl.clientHeight;
    scrollProgress = max > 0 ? mainEl.scrollTop / max : 0;
  }

  const ActivePage = $derived(PAGES[delta.activeTab] ?? HomePage);
  const pageKey = $derived(delta.activeTab + '-' + delta.direction);
</script>

{#if !mounted}
  <!-- Boot splash -->
  <div class="ambient fixed inset-0 grid place-items-center">
    <div class="flex flex-col items-center gap-4 relative z-10">
      <span class="grid place-items-center size-12 rounded-2xl bg-primary text-primary-foreground glow-primary">
        <Triangle size={24} class="fill-current" />
      </span>
      <div class="flex items-center gap-1.5">
        <span class="size-1.5 rounded-full bg-primary/60 animate-bounce" style="animation-delay:-0.2s;"></span>
        <span class="size-1.5 rounded-full bg-primary/60 animate-bounce" style="animation-delay:-0.1s;"></span>
        <span class="size-1.5 rounded-full bg-primary/60 animate-bounce"></span>
      </div>
    </div>
  </div>
{:else}
  <div class="ambient fixed inset-0 flex flex-col overflow-hidden">
    <!-- Scroll progress bar -->
    <div
      class="absolute top-24 left-0 right-0 h-[2px] bg-primary/70 origin-left z-40 pointer-events-none"
      style="transform: scaleX({scrollProgress}); transition: transform 0.1s linear;"
      aria-hidden="true"
    ></div>

    <!-- Parallax ambient glow (subtle, follows scroll progress) -->
    <div
      class="absolute inset-0 pointer-events-none -z-10"
      style="transform: translateY({scrollProgress * 60}px); background: radial-gradient(80% 50% at 20% 10%, oklch(0.32 0 60 / 0.18) 0%, transparent 60%), radial-gradient(60% 40% at 85% 90%, oklch(0.28 0 35 / 0.14) 0%, transparent 55%);"
      aria-hidden="true"
    ></div>

    <TopNav />
    <LiveTicker />

    <!-- Page viewport — below nav (64px) + live ticker (32px) = top-24 -->
    <div
      class="absolute inset-x-0 bottom-0 top-24"
      style="perspective: 1200px; perspective-origin: center center;"
    >
      {#key pageKey}
        <main
          bind:this={mainEl}
          onscroll={onScroll}
          class="absolute inset-0 overflow-y-auto overflow-x-hidden scroll-thin"
          style="transform-style: preserve-3d; backface-visibility: hidden;"
          in:pageEnter={{ dir: delta.direction, reduce: prefersReduced }}
          out:pageExit={{ dir: delta.direction, reduce: prefersReduced }}
        >
          <ActivePage />
        </main>
      {/key}
    </div>

    <Spotlight />
  </div>
{/if}
