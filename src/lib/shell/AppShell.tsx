'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Triangle } from 'lucide-react';
import { useDelta, type TabId } from '@/lib/store/delta';
import { cn } from '@/lib/delta-utils';
import { TopNav } from './TopNav';
import { LiveTicker } from './LiveTicker';
import { Spotlight } from './Spotlight';
import { ShortcutsHelp } from './ShortcutsHelp';
import { OnboardingFlow } from './OnboardingFlow';

/* ------------------------------------------------------------------ */
/*  Page imports                                                       */
/* ------------------------------------------------------------------ */

import { HomePage } from '@/lib/pages/HomePage';
import { SyllabusPage } from '@/lib/pages/SyllabusPage';
import { LibraryPage } from '@/lib/pages/LibraryPage';
import { LivePage } from '@/lib/pages/LivePage';
import { NotesPage } from '@/lib/pages/NotesPage';
import { DoubtsPage } from '@/lib/pages/DoubtsPage';
import { TestsPage } from '@/lib/pages/TestsPage';
import { AnalyticsPage } from '@/lib/pages/AnalyticsPage';
import { LeaderboardPage } from '@/lib/pages/LeaderboardPage';
import { AchievementsPage } from '@/lib/pages/AchievementsPage';
import { ProfilePage } from '@/lib/pages/ProfilePage';
import { SettingsPage } from '@/lib/pages/SettingsPage';

const PAGE_MAP: Record<TabId, React.ComponentType> = {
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
  settings: SettingsPage,
};

/* ------------------------------------------------------------------ */
/*  Boot splash                                                        */
/* ------------------------------------------------------------------ */

function BootSplash({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 1800);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-6 ambient"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5, ease: 'easeInOut' }}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <Triangle className="size-16 text-primary fill-primary" />
      </motion.div>

      {/* Bouncing dots */}
      <div className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-2 rounded-full bg-primary"
            initial={{ opacity: 0.3, y: 0 }}
            animate={{ opacity: [0.3, 1, 0.3], y: [0, -6, 0] }}
            transition={{
              duration: 0.8,
              repeat: Infinity,
              delay: i * 0.15,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Scroll progress bar                                                */
/* ------------------------------------------------------------------ */

function ScrollProgress({ scrollRef }: { scrollRef: React.RefObject<HTMLDivElement | null> }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    function onScroll() {
      const { scrollTop, scrollHeight, clientHeight } = el;
      const maxScroll = scrollHeight - clientHeight;
      setProgress(maxScroll > 0 ? scrollTop / maxScroll : 0);
    }

    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [scrollRef]);

  return (
    <div className="fixed top-16 inset-x-0 z-50 h-0.5">
      <motion.div
        className="h-full bg-primary origin-left"
        style={{ width: `${progress * 100}%` }}
        transition={{ duration: 0.1 }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page transition variants                                           */
/* ------------------------------------------------------------------ */

const pageVariants = {
  enter: (direction: 1 | -1) => ({
    x: direction * 120,
    opacity: 0,
    scale: 0.94,
    filter: 'blur(6px)',
    transformPerspective: 800,
    rotateY: direction * -4,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    filter: 'blur(0px)',
    transformPerspective: 800,
    rotateY: 0,
  },
  exit: (direction: 1 | -1) => ({
    x: direction * -80,
    opacity: 0,
    scale: 0.94,
    filter: 'blur(6px)',
    transformPerspective: 800,
    rotateY: direction * 4,
  }),
};

const pageTransition = {
  type: 'tween',
  ease: [0.22, 1, 0.36, 1],
  duration: 0.35,
};

/* ------------------------------------------------------------------ */
/*  AppShell                                                           */
/* ------------------------------------------------------------------ */

export function AppShell() {
  const { activeTab, direction, cycleTab, setTab } = useDelta();
  const [booted, setBooted] = useState(false);
  const [shellVisible, setShellVisible] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Manually rehydrate the persisted store after mount. We use skipHydration:true
  // in the store config to avoid SSR/client mismatches; the boot splash gives us
  // a safe ~1.8s window to pull from localStorage before any UI reads user state.
  useEffect(() => {
    // Type-narrow the persist API onto the store — runtime-safe if absent.
    const api = useDelta as unknown as { persist?: { rehydrate?: () => void | Promise<void> } };
    void api.persist?.rehydrate?.();
  }, []);

  // After boot splash, show shell with fade-in
  useEffect(() => {
    if (booted) {
      const timer = setTimeout(() => setShellVisible(true), 50);
      return () => clearTimeout(timer);
    }
  }, [booted]);

  // Keyboard navigation: arrow keys to cycle tabs
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        cycleTab(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        cycleTab(-1);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cycleTab]);

  const PageComponent = PAGE_MAP[activeTab];

  return (
    <>
      {/* Boot splash */}
      <AnimatePresence>
        {!booted && <BootSplash onComplete={() => setBooted(true)} />}
      </AnimatePresence>

      {/* Onboarding flow — self-gates on the `onboarded` store flag.
          Rendered only after boot splash so the persisted store has rehydrated. */}
      {booted && <OnboardingFlow />}

      {/* Main shell */}
      <motion.div
        className="fixed inset-0 ambient"
        initial={{ opacity: 0 }}
        animate={{ opacity: shellVisible ? 1 : 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        {/* TopNav */}
        <TopNav />

        {/* Live ticker */}
        <LiveTicker />

        {/* Scroll progress */}
        <ScrollProgress scrollRef={scrollRef} />

        {/* Main content area */}
        <div
          ref={scrollRef}
          className="absolute top-24 inset-x-0 bottom-0 overflow-y-auto scroll-thin"
        >
          {/* flex-col wrapper so the footer pins to the bottom via mt-auto,
              and the animated page grows to push it down when content is short. */}
          <div className="min-h-full flex flex-col">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={activeTab}
                custom={direction}
                variants={pageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={pageTransition}
                className="flex-1"
              >
                <PageComponent />
              </motion.div>
            </AnimatePresence>

            {/* Footer — pinned to viewport bottom when content is short,
                pushed down naturally when content overflows. */}
            <footer className="mt-auto py-6 text-center shrink-0">
              <p className="text-xs text-muted-foreground/40">
                Project Delta · Study Dashboard
              </p>
            </footer>
          </div>
        </div>

        {/* Spotlight overlay */}
        <Spotlight />

        {/* Keyboard shortcuts help overlay */}
        <ShortcutsHelp />
      </motion.div>
    </>
  );
}
