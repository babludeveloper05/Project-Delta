'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { Triangle, Search, Bell } from 'lucide-react';
import { useDelta, ALL_TAB_LABELS, type TabId } from '@/lib/store/delta';
import { cn } from '@/lib/delta-utils';
import { Avatar, IconButton } from '@/lib/delta-ui';
import { NOTIFICATIONS, fmtRelative } from '@/lib/data/seed';
import { Time } from '@/components/Time';

/* ------------------------------------------------------------------ */
/*  Sliding pill bar                                                   */
/* ------------------------------------------------------------------ */

function PillTabBar() {
  const { activeTab, enabledTabs, setTab } = useDelta();
  const barRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Map<TabId, HTMLButtonElement>>(new Map());
  const [pill, setPill] = useState({ left: 0, width: 0 });

  const measure = useCallback(() => {
    const btn = btnRefs.current.get(activeTab);
    const bar = barRef.current;
    if (!btn || !bar) return;
    const barRect = bar.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    setPill({
      left: btnRect.left - barRect.left,
      width: btnRect.width,
    });
  }, [activeTab]);

  useEffect(() => {
    measure();
  }, [measure, enabledTabs]);

  // Re-measure on resize
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (barRef.current) ro.observe(barRef.current);
    return () => ro.disconnect();
  }, [measure]);

  return (
    <div
      ref={barRef}
      className="relative flex items-center gap-1 rounded-full bg-white/5 p-1 border border-white/[0.06]"
    >
      {/* Sliding pill */}
      <span
        className="absolute top-1 bottom-1 rounded-full bg-cream dark:bg-cream/90 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          left: pill.left,
          width: pill.width,
        }}
      />

      {enabledTabs.map((tabId) => {
        const isActive = tabId === activeTab;
        return (
          <button
            key={tabId}
            ref={(el) => {
              if (el) btnRefs.current.set(tabId, el);
            }}
            onClick={() => setTab(tabId)}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'delta-focusable relative z-10 rounded-full px-3.5 py-1.5 text-xs font-medium',
              'transition-colors duration-200 whitespace-nowrap',
              'hover:scale-[1.04] active:scale-[0.97]',
              isActive
                ? 'text-cream-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {ALL_TAB_LABELS[tabId]}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Notifications dropdown                                             */
/* ------------------------------------------------------------------ */

function NotificationsDropdown() {
  const [open, setOpen] = useState(false);
  const unread = NOTIFICATIONS.filter((n) => !n.read).length;

  return (
    <div className="relative">
      <IconButton
        label="Notifications"
        size={9}
        onClick={() => setOpen((o) => !o)}
        badge={
          unread > 0 ? (
            <span className="flex items-center justify-center size-4 rounded-full bg-destructive text-[0.55rem] font-bold text-destructive-foreground">
              {unread}
            </span>
          ) : undefined
        }
      >
        <Bell className="size-4" />
      </IconButton>

      {open && (
        <>
          {/* Backdrop to close */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-full mt-2 z-50 w-80 rounded-xl glass-strong overflow-hidden">
            <div className="p-3 border-b border-white/[0.06]">
              <h3 className="text-sm font-semibold">Notifications</h3>
            </div>
            <div className="max-h-80 overflow-y-auto scroll-thin">
              {NOTIFICATIONS.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    'px-3 py-2.5 border-b border-white/[0.04] hover:bg-white/5 transition-colors',
                    !n.read && 'bg-primary/5',
                  )}
                >
                  <p className="text-xs font-medium leading-snug">{n.title}</p>
                  <p className="text-[0.7rem] text-muted-foreground mt-0.5 leading-snug">
                    {n.body}
                  </p>
                  <p className="text-[0.6rem] text-muted-foreground/60 mt-1">
                    <Time ts={n.at} format={fmtRelative} />
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  TopNav                                                             */
/* ------------------------------------------------------------------ */

export function TopNav() {
  const { setTab, setSpotlight, profile } = useDelta();

  return (
    <header className="fixed top-0 inset-x-0 z-50 h-16 glass-strong border-b border-white/[0.06]">
      <div className="flex items-center h-full px-4 gap-4">
        {/* Logo */}
        <button
          onClick={() => setTab('home')}
          className="flex items-center gap-2 delta-focusable rounded-lg p-1"
          aria-label="Go home"
        >
          <Triangle className="size-6 text-primary fill-primary" />
          <span className="text-sm font-bold tracking-tight hidden sm:inline">Delta</span>
        </button>

        {/* Center nav pills */}
        <div className="flex-1 flex justify-center overflow-x-auto scroll-none">
          <PillTabBar />
        </div>

        {/* Right cluster */}
        <div className="flex items-center gap-2">
          <IconButton
            label="Search (⌘K)"
            size={9}
            onClick={() => setSpotlight(true)}
          >
            <Search className="size-4" />
          </IconButton>

          <NotificationsDropdown />

          <button
            onClick={() => setTab('profile')}
            className="delta-focusable rounded-full"
            aria-label="Profile"
          >
            <Avatar name={profile.name} size={8} color={profile.avatarColor} />
          </button>
        </div>
      </div>
    </header>
  );
}
