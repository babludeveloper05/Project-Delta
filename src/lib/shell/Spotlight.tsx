'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  Home,
  BookOpen,
  Video,
  Radio,
  StickyNote,
  HelpCircle,
  FileCheck,
  BarChart3,
  Trophy,
  Star,
  User,
  Settings,
  ChevronRight,
} from 'lucide-react';
import { useDelta, ALL_TAB_LABELS, type TabId } from '@/lib/store/delta';
import { cn } from '@/lib/delta-utils';
import { SUBJECTS, VIDEOS, QUIZZES } from '@/lib/data/seed';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface SpotlightResult {
  id: string;
  icon: React.ReactNode;
  label: string;
  hint?: string;
  category: string;
  action: () => void;
}

/* ------------------------------------------------------------------ */
/*  Icon mapping for tabs                                              */
/* ------------------------------------------------------------------ */

const TAB_ICONS: Record<TabId, React.ReactNode> = {
  home: <Home className="size-4" />,
  syllabus: <BookOpen className="size-4" />,
  library: <Video className="size-4" />,
  live: <Radio className="size-4" />,
  notes: <StickyNote className="size-4" />,
  doubts: <HelpCircle className="size-4" />,
  tests: <FileCheck className="size-4" />,
  analytics: <BarChart3 className="size-4" />,
  leaderboard: <Trophy className="size-4" />,
  achievements: <Star className="size-4" />,
  profile: <User className="size-4" />,
  settings: <Settings className="size-4" />,
};

/* ------------------------------------------------------------------ */
/*  Build search results                                               */
/* ------------------------------------------------------------------ */

function buildResults(setTab: (t: TabId) => void, enabledTabs: TabId[]): SpotlightResult[] {
  const results: SpotlightResult[] = [];

  for (const tabId of enabledTabs) {
    results.push({
      id: `nav-${tabId}`,
      icon: TAB_ICONS[tabId],
      label: ALL_TAB_LABELS[tabId],
      hint: 'Navigate',
      category: 'Navigate',
      action: () => setTab(tabId),
    });
  }

  for (const subject of SUBJECTS) {
    for (const chapter of subject.chapters) {
      results.push({
        id: `syllabus-${chapter.id}`,
        icon: <BookOpen className="size-4" />,
        label: chapter.title,
        hint: subject.name,
        category: 'Syllabus',
        action: () => setTab('syllabus'),
      });
    }
  }

  for (const video of VIDEOS) {
    results.push({
      id: `video-${video.id}`,
      icon: <Video className="size-4" />,
      label: video.title,
      hint: `${video.subject} · ${video.difficulty}`,
      category: 'Library',
      action: () => setTab('library'),
    });
  }

  for (const quiz of QUIZZES) {
    results.push({
      id: `quiz-${quiz.id}`,
      icon: <FileCheck className="size-4" />,
      label: quiz.title,
      hint: `${quiz.subject} · ${quiz.difficulty}`,
      category: 'Tests',
      action: () => setTab('tests'),
    });
  }

  return results;
}

/* ------------------------------------------------------------------ */
/*  Inner panel — remounted each time spotlight opens, so state resets */
/* ------------------------------------------------------------------ */

function SpotlightPanel({ onClose }: { onClose: () => void }) {
  const { setTab, enabledTabs } = useDelta();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const allResults = buildResults(setTab, enabledTabs);

  const filtered = query.trim()
    ? allResults.filter(
        (r) =>
          r.label.toLowerCase().includes(query.toLowerCase()) ||
          (r.hint && r.hint.toLowerCase().includes(query.toLowerCase())) ||
          r.category.toLowerCase().includes(query.toLowerCase()),
      )
    : allResults;

  const categoryOrder = ['Navigate', 'Syllabus', 'Library', 'Tests'];
  const grouped = categoryOrder
    .map((cat) => ({
      category: cat,
      items: filtered.filter((r) => r.category === cat),
    }))
    .filter((g) => g.items.length > 0);

  const flatItems = grouped.flatMap((g) => g.items);

  // Auto-focus on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Scroll active item into view
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-index="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, flatItems.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (flatItems[activeIndex]) {
        flatItems[activeIndex].action();
        onClose();
      }
    }
  }

  function handleQueryChange(e: React.ChangeEvent<HTMLInputElement>) {
    setQuery(e.target.value);
    setActiveIndex(0);
  }

  return (
    <>
      {/* Backdrop */}
      <motion.div
        className="absolute inset-0 bg-background/60 backdrop-blur-sm"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />

      {/* Panel */}
      <motion.div
        className="relative w-full max-w-lg rounded-xl glass-strong overflow-hidden shadow-2xl"
        initial={{ opacity: 0, scale: 0.96, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -8 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        role="dialog"
        aria-label="Search"
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06]">
          <Search className="size-4 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={handleQueryChange}
            onKeyDown={handleKeyDown}
            placeholder="Search tabs, chapters, videos, quizzes…"
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded bg-white/5 border border-white/[0.08] px-1.5 py-0.5 text-[0.6rem] text-muted-foreground font-mono">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div
          ref={listRef}
          className="max-h-72 overflow-y-auto scroll-thin py-1"
        >
          {flatItems.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              No results found
            </div>
          ) : (
            grouped.map((group) => (
              <div key={group.category}>
                <div className="px-4 pt-2 pb-1 text-[0.6rem] font-semibold uppercase tracking-wider text-muted-foreground/60">
                  {group.category}
                </div>
                {group.items.map((item) => {
                  const globalIndex = flatItems.indexOf(item);
                  return (
                    <button
                      key={item.id}
                      data-index={globalIndex}
                      onClick={() => {
                        item.action();
                        onClose();
                      }}
                      onMouseEnter={() => setActiveIndex(globalIndex)}
                      className={cn(
                        'w-full flex items-center gap-3 px-4 py-2 text-left transition-colors duration-100',
                        globalIndex === activeIndex
                          ? 'bg-primary/10 text-foreground'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <span className="shrink-0">{item.icon}</span>
                      <span className="flex-1 text-sm truncate">{item.label}</span>
                      {item.hint && (
                        <span className="text-[0.65rem] text-muted-foreground/60 truncate max-w-32">
                          {item.hint}
                        </span>
                      )}
                      <ChevronRight className="size-3 shrink-0 opacity-30" />
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center gap-4 px-4 py-2 border-t border-white/[0.06] text-[0.6rem] text-muted-foreground/50">
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-white/5 border border-white/[0.08] px-1 py-0.5 font-mono">↑↓</kbd>
            Navigate
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-white/5 border border-white/[0.08] px-1 py-0.5 font-mono">↵</kbd>
            Select
          </span>
          <span className="flex items-center gap-1">
            <kbd className="rounded bg-white/5 border border-white/[0.08] px-1 py-0.5 font-mono">esc</kbd>
            Close
          </span>
        </div>
      </motion.div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Spotlight — outer wrapper with keyboard shortcut + AnimatePresence */
/* ------------------------------------------------------------------ */

export function Spotlight() {
  const { spotlightOpen, setSpotlight } = useDelta();

  // Global keyboard shortcut (Cmd/Ctrl+K and Escape)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSpotlight(!spotlightOpen);
      }
      if (e.key === 'Escape' && spotlightOpen) {
        e.preventDefault();
        setSpotlight(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spotlightOpen, setSpotlight]);

  return (
    <AnimatePresence>
      {spotlightOpen && (
        <motion.div
          key="spotlight-overlay"
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[18vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <SpotlightPanel onClose={() => setSpotlight(false)} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
