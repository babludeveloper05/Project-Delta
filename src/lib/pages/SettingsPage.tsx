'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Settings,
  Sun,
  Moon,
  Monitor,
  Pencil,
  GripVertical,
  Info,
  ChevronRight,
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

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
  { value: 'dark', label: 'Dark', icon: <Moon className="size-4" /> },
  { value: 'light', label: 'Light', icon: <Sun className="size-4" /> },
  { value: 'system', label: 'System', icon: <Monitor className="size-4" /> },
];

/* ------------------------------------------------------------------ */
/*  SettingsPage                                                       */
/* ------------------------------------------------------------------ */

export function SettingsPage() {
  const store = useDelta();
  const { theme, setTheme, profile, setProfile, enabledTabs, setEnabledTabs, demoMode, setDemoMode } = store;

  // Profile editing
  const [editName, setEditName] = useState(profile.name);
  const [editBio, setEditBio] = useState(profile.bio);
  const [editing, setEditing] = useState(false);

  // Local tabs ordering (clone from store)
  const [localTabs, setLocalTabs] = useState<TabId[]>(enabledTabs);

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
  }

  function applyTabs() {
    setEnabledTabs(localTabs);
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
  }

  return (
    <div className="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-8 max-w-2xl mx-auto"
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
          <GlassCard className="p-6 space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Theme</h3>
            <div className="grid grid-cols-3 gap-3">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  className={cn(
                    'delta-focusable flex flex-col items-center gap-2 p-4 rounded-xl border transition-all duration-150',
                    theme === opt.value
                      ? 'border-primary bg-primary/10 text-foreground'
                      : 'border-border bg-white/[0.02] text-muted-foreground hover:border-primary/30 hover:bg-white/5',
                  )}
                >
                  {opt.icon}
                  <span className="text-xs font-medium">{opt.label}</span>
                </button>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Navigation customization ───────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Navigation</h3>
              <GhostButton onClick={applyTabs} className="text-xs">
                Apply changes
              </GhostButton>
            </div>
            <p className="text-xs text-muted-foreground">
              Reorder and toggle tabs in the navigation bar.
            </p>

            <div className="space-y-1">
              {localTabs.map((tab, i) => (
                <div
                  key={tab}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-white/5 transition-colors"
                >
                  <GripVertical className="size-3.5 text-muted-foreground/40 shrink-0" />

                  <span className="text-sm text-foreground flex-1">
                    {ALL_TAB_LABELS[tab]}
                  </span>

                  <div className="flex items-center gap-1">
                    <IconButton
                      label="Move up"
                      size={6}
                      disabled={i === 0}
                      onClick={() => moveTab(tab, -1)}
                    >
                      <ChevronRight className="size-3 rotate-180" />
                    </IconButton>
                    <IconButton
                      label="Move down"
                      size={6}
                      disabled={i === localTabs.length - 1}
                      onClick={() => moveTab(tab, 1)}
                    >
                      <ChevronRight className="size-3" />
                    </IconButton>
                  </div>

                  {/* Toggle visibility */}
                  <button
                    type="button"
                    onClick={() => toggleTab(tab)}
                    className={cn(
                      'w-8 h-4 rounded-full transition-colors relative',
                      'bg-primary/70',
                    )}
                  >
                    <span
                      className={cn(
                        'absolute top-0.5 size-3 rounded-full bg-white transition-transform',
                        'translate-x-4',
                      )}
                    />
                  </button>
                </div>
              ))}
            </div>

            {/* Show disabled tabs as re-addable */}
            {TAB_ORDER.filter((t) => !localTabs.includes(t)).length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">Hidden tabs:</p>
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

        {/* ── Profile editing ────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Profile</h3>
              {!editing ? (
                <IconButton label="Edit profile" size={7} onClick={() => setEditing(true)}>
                  <Pencil className="size-3.5" />
                </IconButton>
              ) : (
                <div className="flex gap-2">
                  <GhostButton onClick={() => setEditing(false)} className="text-xs">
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
                  <label className="text-xs text-muted-foreground block mb-1">Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="delta-focusable w-full bg-white/5 border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Bio</label>
                  <textarea
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    rows={3}
                    className="delta-focusable w-full bg-white/5 border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none resize-none focus:border-primary/50"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground">Name</p>
                  <p className="text-sm text-foreground">{profile.name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Handle</p>
                  <p className="text-sm text-foreground">{profile.handle}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Bio</p>
                  <p className="text-sm text-foreground">{profile.bio}</p>
                </div>
              </div>
            )}
          </GlassCard>
        </motion.div>

        {/* ── About ──────────────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Info className="size-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">About</h3>
            </div>
            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex items-center justify-between">
                <span>App version</span>
                <span className="text-foreground font-mono">1.0.0-beta</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Framework</span>
                <span className="text-foreground font-mono">Next.js 16</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Demo mode</span>
                <button
                  type="button"
                  onClick={() => setDemoMode(!demoMode)}
                  className={cn(
                    'w-8 h-4 rounded-full transition-colors relative',
                    demoMode ? 'bg-primary' : 'bg-white/10',
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 size-3 rounded-full bg-white transition-transform',
                      demoMode ? 'translate-x-4' : 'translate-x-0.5',
                    )}
                  />
                </button>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>
    </div>
  );
}
