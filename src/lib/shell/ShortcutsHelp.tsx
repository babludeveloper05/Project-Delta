'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Keyboard, X } from 'lucide-react';
import { GlassCard } from '@/lib/delta-ui';

/* ------------------------------------------------------------------ */
/*  Shortcuts metadata                                                 */
/* ------------------------------------------------------------------ */

interface ShortcutGroup {
  title: string;
  items: { keys: string[]; label: string }[];
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Navigation',
    items: [
      { keys: ['⌘', 'K'], label: 'Open spotlight search' },
      { keys: ['→'], label: 'Next tab' },
      { keys: ['←'], label: 'Previous tab' },
      { keys: ['?'], label: 'Show this help' },
      { keys: ['Esc'], label: 'Close dialog / overlay' },
    ],
  },
  {
    title: 'Notes',
    items: [
      { keys: ['Tab'], label: 'Indent in markdown editor' },
    ],
  },
  {
    title: 'Doubts',
    items: [
      { keys: ['Enter'], label: 'Send message' },
      { keys: ['Shift', 'Enter'], label: 'New line in composer' },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  KeyCap — a single key cap                                          */
/* ------------------------------------------------------------------ */

function KeyCap({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex items-center justify-center min-w-[1.75rem] h-7 px-2 rounded-md bg-white/[0.06] border border-border text-xs font-semibold text-foreground tabular-nums shadow-[inset_0_-2px_0_rgba(0,0,0,0.15)]">
      {children}
    </kbd>
  );
}

/* ------------------------------------------------------------------ */
/*  ShortcutsHelp — modal triggered by "?" key                         */
/* ------------------------------------------------------------------ */

export function ShortcutsHelp() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // "?" is Shift+/ on most layouts
      if (e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        // Only trigger if not typing in an input
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />

          {/* Modal */}
          <motion.div
            className="relative w-full max-w-lg"
            initial={{ scale: 0.95, y: 12, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 12, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <GlassCard strong className="p-6 space-y-5">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
                    <Keyboard className="size-4" />
                  </span>
                  <h2 className="text-base font-semibold text-foreground">
                    Keyboard Shortcuts
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="grid place-items-center size-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* Shortcut groups */}
              <div className="space-y-4">
                {SHORTCUT_GROUPS.map((group) => (
                  <div key={group.title} className="space-y-2">
                    <p className="text-[0.65rem] font-semibold text-muted-foreground uppercase tracking-wider">
                      {group.title}
                    </p>
                    <div className="space-y-1.5">
                      {group.items.map((item) => (
                        <div
                          key={item.label}
                          className="flex items-center justify-between gap-3 py-1"
                        >
                          <span className="text-sm text-foreground">{item.label}</span>
                          <div className="flex items-center gap-1">
                            {item.keys.map((k, i) => (
                              <span key={i} className="flex items-center gap-1">
                                {i > 0 && (
                                  <span className="text-[0.6rem] text-muted-foreground">+</span>
                                )}
                                <KeyCap>{k}</KeyCap>
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Footer hint */}
              <p className="text-[0.65rem] text-muted-foreground/60 text-center pt-2 border-t border-border/40">
                Press <KeyCap>?</KeyCap> anywhere to toggle this dialog
              </p>
            </GlassCard>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
