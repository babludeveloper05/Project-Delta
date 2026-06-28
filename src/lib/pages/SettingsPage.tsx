'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Settings,
  Sun,
  Moon,
  Monitor,
  Pencil,
  GripVertical,
  Info,
  ChevronUp,
  ChevronDown,
  Bell,
  Clock,
  Zap,
  RotateCcw,
  Database,
  Trash2,
  HardDrive,
  Sparkles,
  Layers,
} from 'lucide-react';
import { useDelta, type ThemeMode, type TabId, TAB_ORDER, ALL_TAB_LABELS } from '@/lib/store/delta';
import { cn } from '@/lib/delta-utils';
import {
  GlassCard,
  SectionTitle,
  GhostButton,
  PrimaryButton,
  Badge,
  IconButton,
} from '@/lib/delta-ui';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: React.ReactNode; desc: string }[] = [
  { value: 'dark', label: 'Dark', icon: <Moon className="size-5" />, desc: 'Easy on the eyes' },
  { value: 'light', label: 'Light', icon: <Sun className="size-5" />, desc: 'Bright & clear' },
  { value: 'system', label: 'System', icon: <Monitor className="size-5" />, desc: 'Follow OS' },
];

/* ------------------------------------------------------------------ */
/*  Toggle switch (reusable)                                           */
/* ------------------------------------------------------------------ */

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={cn(
        'w-10 h-[22px] rounded-full transition-colors relative shrink-0 delta-focusable',
        checked ? 'bg-primary' : 'bg-white/10',
      )}
    >
      <span
        className={cn(
          'absolute top-[3px] size-4 rounded-full bg-white shadow-sm transition-transform duration-200',
          checked ? 'translate-x-[22px]' : 'translate-x-[3px]',
        )}
      />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  SettingsPage                                                       */
/* ------------------------------------------------------------------ */

export function SettingsPage() {
  const store = useDelta();
  const {
    theme, setTheme, profile, setProfile, enabledTabs, setEnabledTabs,
    demoMode, setDemoMode, notes, doubtThreads, quizAttempts, studySessions,
    streak, xp, onboarded,
    setOnboarded,
    flashcardDeckProgress, resetAllFlashcardProgress,
    resetAllData,
  } = store;

  // Profile editing
  const [editName, setEditName] = useState(profile.name);
  const [editBio, setEditBio] = useState(profile.bio);
  const [editing, setEditing] = useState(false);

  // Local tabs ordering (clone from store)
  const [localTabs, setLocalTabs] = useState<TabId[]>(enabledTabs);
  const [tabsChanged, setTabsChanged] = useState(false);

  // Notification preferences (local state)
  const [notifPrefs, setNotifPrefs] = useState({
    liveSessions: true,
    newDoubts: true,
    achievements: true,
    weeklyReport: false,
    studyReminders: true,
  });

  // Study preferences (local state)
  const [studyPrefs, setStudyPrefs] = useState({
    autoPlayVideos: false,
    showTimer: true,
    reducedMotion: false,
    soundEffects: true,
  });

  // ── Persistence: localStorage usage stats ────────────
  // Approximate the persisted size by serializing the same fields the store's
  // `partialize` writes. Computing this during render avoids the
  // `react-hooks/set-state-in-effect` lint rule and stays in sync with store
  // updates automatically. (The actual on-disk localStorage value may differ
  // slightly due to JSON spacing, but this is close enough for a settings display.)
  const [confirmReset, setConfirmReset] = useState(false);
  const storageBytes = useMemo(() => {
    const persisted = {
      profile, enabledTabs, doubtThreads, notes, quizAttempts,
      studySessions, streak, xp, onboarded, demoMode, theme,
      goals: store.goals,
      flashcardDeckProgress: store.flashcardDeckProgress,
    };
    try {
      return JSON.stringify(persisted).length;
    } catch {
      return 0;
    }
  }, [profile, enabledTabs, doubtThreads, notes, quizAttempts, studySessions, streak, xp, onboarded, demoMode, theme, store.goals, store.flashcardDeckProgress]);

  // Aggregate flashcard review counts across all decks (Round 7 multi-deck)
  const totalFlashcardGot = useMemo(
    () => Object.values(flashcardDeckProgress).reduce((s, p) => s + (p.got || 0), 0),
    [flashcardDeckProgress],
  );
  const totalFlashcardMissed = useMemo(
    () => Object.values(flashcardDeckProgress).reduce((s, p) => s + (p.missed || 0), 0),
    [flashcardDeckProgress],
  );

  // Auto-dismiss the reset confirm dialog after 5s of inactivity.
  useEffect(() => {
    if (!confirmReset) return;
    const t = setTimeout(() => setConfirmReset(false), 5000);
    return () => clearTimeout(t);
  }, [confirmReset]);

  const formatBytes = (n: number) => {
    if (n < 1024) return `${n} B`;
    return `${(n / 1024).toFixed(1)} KB`;
  };

  // ── Apply theme to <html> element ────────────────────
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      // system
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (prefersDark) root.classList.add('dark');
      else root.classList.remove('dark');
    }
  }, [theme]);

  function handleSaveProfile() {
    setProfile({ name: editName, bio: editBio });
    setEditing(false);
  }

  function toggleTab(tab: TabId) {
    setLocalTabs((prev) => {
      const next = prev.includes(tab)
        ? prev.filter((t) => t !== tab)
        : [...prev, tab];
      return next;
    });
    setTabsChanged(true);
  }

  function applyTabs() {
    // Ensure at least one tab is enabled
    if (localTabs.length === 0) return;
    setEnabledTabs(localTabs);
    setTabsChanged(false);
  }

  function resetTabs() {
    setLocalTabs([...TAB_ORDER]);
    setEnabledTabs([...TAB_ORDER]);
    setTabsChanged(false);
  }

  function moveTab(tab: TabId, direction: -1 | 1) {
    setLocalTabs((prev) => {
      const idx = prev.indexOf(tab);
      if (idx < 0) return prev;
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
      return next;
    });
    setTabsChanged(true);
  }

  return (
    <div className="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto delta-aurora">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-6 max-w-3xl mx-auto"
      >
        {/* ── Page header ────────────────────────── */}
        <motion.div variants={itemVariants}>
          <SectionTitle
            title="Settings"
            subtitle="Customize your experience"
            icon={<Settings className="size-5" />}
          />
        </motion.div>

        {/* ── Theme toggle ───────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4 delta-hover-lift">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
                <Sun className="size-4" />
              </span>
              <h3 className="text-sm font-semibold text-foreground delta-underline-grow">Appearance</h3>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  className={cn(
                    'delta-focusable flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 group',
                    theme === opt.value
                      ? 'border-primary bg-primary/10 text-foreground elev-1'
                      : 'border-transparent bg-white/[0.02] text-muted-foreground hover:border-border hover:bg-white/5',
                  )}
                >
                  <span className={cn(
                    'transition-transform group-hover:scale-110',
                    theme === opt.value && 'text-primary'
                  )}>
                    {opt.icon}
                  </span>
                  <span className="text-xs font-semibold">{opt.label}</span>
                  <span className="text-[10px] text-muted-foreground text-center leading-tight">{opt.desc}</span>
                </button>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Navigation customization ───────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4 delta-hover-lift">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
                  <GripVertical className="size-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-foreground delta-underline-grow">Navigation</h3>
                  <p className="text-[11px] text-muted-foreground">Reorder and toggle tabs</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {tabsChanged && (
                  <span className="text-[10px] text-warning flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-warning animate-pulse" />
                    Unsaved
                  </span>
                )}
                <GhostButton onClick={resetTabs} className="text-xs gap-1">
                  <RotateCcw className="size-3" /> Reset
                </GhostButton>
                <PrimaryButton onClick={applyTabs} className="text-xs" disabled={!tabsChanged}>
                  Apply
                </PrimaryButton>
              </div>
            </div>

            <div className="space-y-1">
              {localTabs.map((tab, i) => (
                <div
                  key={tab}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.02] hover:bg-white/5 transition-colors group"
                >
                  <GripVertical className="size-3.5 text-muted-foreground/30 shrink-0 group-hover:text-muted-foreground/60 transition-colors" />

                  <span className="text-sm text-foreground flex-1 font-medium">
                    {ALL_TAB_LABELS[tab]}
                  </span>

                  <span className="text-[10px] text-muted-foreground/50 font-mono">
                    #{i + 1}
                  </span>

                  <div className="flex items-center gap-0.5">
                    <IconButton
                      label="Move up"
                      size={7}
                      disabled={i === 0}
                      onClick={() => moveTab(tab, -1)}
                    >
                      <ChevronUp className="size-3.5" />
                    </IconButton>
                    <IconButton
                      label="Move down"
                      size={7}
                      disabled={i === localTabs.length - 1}
                      onClick={() => moveTab(tab, 1)}
                    >
                      <ChevronDown className="size-3.5" />
                    </IconButton>
                  </div>

                  <ToggleSwitch checked={true} onChange={() => toggleTab(tab)} />
                </div>
              ))}
            </div>

            {/* Show disabled tabs as re-addable */}
            {TAB_ORDER.filter((t) => !localTabs.includes(t)).length > 0 && (
              <div className="space-y-2 pt-2 border-t border-border/40">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Hidden tabs</p>
                <div className="flex flex-wrap gap-1.5">
                  {TAB_ORDER.filter((t) => !localTabs.includes(t)).map((tab) => (
                    <GhostButton
                      key={tab}
                      onClick={() => toggleTab(tab)}
                      className="text-xs gap-1"
                    >
                      + {ALL_TAB_LABELS[tab]}
                    </GhostButton>
                  ))}
                </div>
              </div>
            )}
          </GlassCard>
        </motion.div>

        {/* ── Notification preferences ───────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4 delta-hover-lift">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
                <Bell className="size-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-foreground delta-underline-grow">Notifications</h3>
                <p className="text-[11px] text-muted-foreground">Choose what to be notified about</p>
              </div>
            </div>

            <div className="space-y-1">
              {[
                { key: 'liveSessions' as const, label: 'Live sessions', desc: 'When a live class starts' },
                { key: 'newDoubts' as const, label: 'Doubt responses', desc: 'AI tutor replies' },
                { key: 'achievements' as const, label: 'Achievements', desc: 'When you unlock badges' },
                { key: 'weeklyReport' as const, label: 'Weekly report', desc: 'Summary every Sunday' },
                { key: 'studyReminders' as const, label: 'Study reminders', desc: 'Daily at 9 AM' },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground font-medium">{item.label}</p>
                    <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                  </div>
                  <ToggleSwitch
                    checked={notifPrefs[item.key]}
                    onChange={() => setNotifPrefs((p) => ({ ...p, [item.key]: !p[item.key] }))}
                  />
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Study preferences ──────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4 delta-hover-lift">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
                <Zap className="size-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-foreground delta-underline-grow">Study Preferences</h3>
                <p className="text-[11px] text-muted-foreground">Tune your learning experience</p>
              </div>
            </div>

            <div className="space-y-1">
              {[
                { key: 'autoPlayVideos' as const, label: 'Auto-play videos', desc: 'Start videos automatically' },
                { key: 'showTimer' as const, label: 'Show study timer', desc: 'Display timer on dashboard' },
                { key: 'reducedMotion' as const, label: 'Reduced motion', desc: 'Minimize animations' },
                { key: 'soundEffects' as const, label: 'Sound effects', desc: 'Audio feedback for actions' },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground font-medium">{item.label}</p>
                    <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                  </div>
                  <ToggleSwitch
                    checked={studyPrefs[item.key]}
                    onChange={() => setStudyPrefs((p) => ({ ...p, [item.key]: !p[item.key] }))}
                  />
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Profile editing ────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
                  <Pencil className="size-4" />
                </span>
                <h3 className="text-sm font-semibold text-foreground">Profile</h3>
              </div>
              {!editing ? (
                <GhostButton onClick={() => setEditing(true)} className="text-xs gap-1">
                  <Pencil className="size-3" /> Edit
                </GhostButton>
              ) : (
                <div className="flex gap-2">
                  <GhostButton onClick={() => { setEditing(false); setEditName(profile.name); setEditBio(profile.bio); }} className="text-xs">
                    Cancel
                  </GhostButton>
                  <PrimaryButton onClick={handleSaveProfile} className="text-xs">
                    Save
                  </PrimaryButton>
                </div>
              )}
            </div>

            {editing ? (
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground block mb-1.5 font-medium">Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="delta-focusable w-full bg-white/5 border border-border rounded-xl px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary/50 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1.5 font-medium">Bio</label>
                  <textarea
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    rows={3}
                    className="delta-focusable w-full bg-white/5 border border-border rounded-xl px-3 py-2.5 text-sm text-foreground outline-none resize-none focus:border-primary/50 transition-colors"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/[0.02] px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Name</p>
                  <p className="text-sm text-foreground mt-0.5">{profile.name}</p>
                </div>
                <div className="rounded-xl bg-white/[0.02] px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Handle</p>
                  <p className="text-sm text-foreground mt-0.5">{profile.handle}</p>
                </div>
                <div className="rounded-xl bg-white/[0.02] px-3 py-2.5 col-span-2">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Bio</p>
                  <p className="text-sm text-foreground mt-0.5">{profile.bio}</p>
                </div>
              </div>
            )}
          </GlassCard>
        </motion.div>

        {/* ── Data & persistence ─────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
                <Database className="size-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Data &amp; Persistence</h3>
                <p className="text-[11px] text-muted-foreground">Your data is saved locally in this browser</p>
              </div>
            </div>

            {/* Storage usage bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <HardDrive className="size-3" />
                  Local storage used
                </span>
                <span
                  key={storageBytes}
                  className="text-foreground font-mono tabular-nums delta-tick-pop"
                >
                  {formatBytes(storageBytes)} / 5 MB
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                <div
                  className="h-full bg-primary/60 transition-all duration-500"
                  style={{ width: `${Math.min(100, (storageBytes / (5 * 1024 * 1024)) * 100)}%` }}
                />
              </div>
            </div>

            {/* Persisted entity counts */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {[
                { label: 'Notes', count: notes.length, color: 'oklch(0.78 0 65)' },
                { label: 'Doubt threads', count: doubtThreads.length, color: 'oklch(0.72 0 200)' },
                { label: 'Quiz attempts', count: quizAttempts.length, color: 'oklch(0.78 0 300)' },
                { label: 'Study sessions', count: studySessions.length, color: 'oklch(0.72 0 160)' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl bg-white/[0.02] border border-border/40 px-3 py-2.5 text-center"
                >
                  {/* R11-C — `.delta-tick-pop` fires a 250ms pronounced scale
                      bounce when `item.count` changes. `key={item.count}` on
                      the inner `<p>` remounts it on count change, re-triggering
                      the animation. */}
                  <p
                    key={item.count}
                    className="text-lg font-bold tabular-nums delta-tick-pop"
                    style={{ color: item.color }}
                  >
                    {item.count}
                  </p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Reset button */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/40">
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground">Reset all data</p>
                <p className="text-[10px] text-muted-foreground">
                  Wipes notes, doubts, quizzes, and sessions. Cannot be undone.
                </p>
              </div>
              {confirmReset ? (
                <div className="flex items-center gap-2 shrink-0">
                  <GhostButton
                    onClick={() => setConfirmReset(false)}
                    className="text-xs"
                  >
                    Cancel
                  </GhostButton>
                  <button
                    type="button"
                    onClick={() => {
                      resetAllData();
                    }}
                    className="delta-focusable flex items-center gap-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 px-3 py-2 text-xs font-medium text-red-400 transition-colors"
                  >
                    <Trash2 className="size-3" />
                    Confirm wipe
                  </button>
                </div>
              ) : (
                <GhostButton
                  onClick={() => setConfirmReset(true)}
                  className="text-xs gap-1 text-red-400 hover:text-red-300 shrink-0"
                >
                  <Trash2 className="size-3" /> Reset
                </GhostButton>
              )}
            </div>
          </GlassCard>
        </motion.div>

        {/* ── About ──────────────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-3">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
                <Info className="size-4" />
              </span>
              <h3 className="text-sm font-semibold text-foreground">About</h3>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground">App version</span>
                <span className="text-foreground font-mono">1.0.0-beta</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground">Framework</span>
                <span className="text-foreground font-mono">Next.js 16</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground">Architecture</span>
                <span className="text-foreground font-mono">Phase B — Node/Behavior</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground">Demo mode</span>
                <ToggleSwitch checked={demoMode} onChange={() => setDemoMode(!demoMode)} />
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Getting started / onboarding replay ── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
                <Sparkles className="size-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-foreground">Getting Started</h3>
                <p className="text-[11px] text-muted-foreground">Revisit the welcome flow or reset flashcard stats</p>
              </div>
            </div>

            {/* Replay onboarding */}
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground">Replay onboarding</p>
                <p className="text-[10px] text-muted-foreground">
                  Walk through the welcome flow again — profile, theme, and exam setup.
                </p>
              </div>
              <GhostButton
                onClick={() => setOnboarded(false)}
                className="text-xs gap-1 shrink-0"
              >
                <Sparkles className="size-3" /> Replay
              </GhostButton>
            </div>

            {/* Reset flashcard stats — Round 7 multi-deck */}
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-border/40">
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <Layers className="size-3 text-muted-foreground" />
                  Reset flashcard stats
                </p>
                <p className="text-[10px] text-muted-foreground">
                  All-time review count across all decks: {totalFlashcardGot}✓ {totalFlashcardMissed}✗ — clears to zero.
                </p>
              </div>
              <GhostButton
                onClick={() => resetAllFlashcardProgress()}
                className="text-xs gap-1 text-red-400 hover:text-red-300 shrink-0"
                disabled={totalFlashcardGot === 0 && totalFlashcardMissed === 0}
              >
                <RotateCcw className="size-3" /> Reset
              </GhostButton>
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>
    </div>
  );
}
