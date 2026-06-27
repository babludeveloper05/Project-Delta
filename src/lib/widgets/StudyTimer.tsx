'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, RotateCcw, Timer } from 'lucide-react';
import { cn, tint } from '@/lib/delta-utils';
import { GlassCard } from '@/lib/delta-ui';
import { useDelta } from '@/lib/store/delta';

/* ------------------------------------------------------------------ */
/*  StudyTimer — a live pomodoro-style study timer widget              */
/*  Lives on the HomePage as a standalone interactive card.            */
/*  Records completed sessions to the persisted delta store.           */
/* ------------------------------------------------------------------ */

const PRESETS = [
  { label: 'Focus', minutes: 25, color: 'oklch(0.78 0 65)' },
  { label: 'Short', minutes: 5, color: 'oklch(0.72 0 160)' },
  { label: 'Long', minutes: 15, color: 'oklch(0.8 0 300)' },
];

type TimerState = 'idle' | 'running' | 'paused' | 'done';

/* 8 confetti dots positioned in a ring around the center */
const CONFETTI_DOTS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * 360;
  return { angle, color: PRESETS[i % PRESETS.length].color };
});

export function StudyTimer() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(PRESETS[0].minutes * 60);
  const [state, setState] = useState<TimerState>('idle');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Subscribe to today's persisted session count.
  // Selector returns a primitive (number) so the reference is always stable.
  const sessionsToday = useDelta((s) => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const cutoff = startOfToday.getTime();
    return s.studySessions.filter((sess) => sess.completedAt >= cutoff).length;
  });
  const recordStudySession = useDelta((s) => s.recordStudySession);
  const addXp = useDelta((s) => s.addXp);

  // Read the full sessions array once, then derive last 3 via useMemo
  // to avoid creating a new array in the selector (which breaks
  // getServerSnapshot stability).
  const studySessions = useDelta((s) => s.studySessions);
  const recentSessions = useMemo(
    () => [...studySessions].reverse().slice(0, 3),
    [studySessions],
  );

  const currentPreset = PRESETS[presetIdx];
  const totalSeconds = currentPreset.minutes * 60;
  const progress = 1 - secondsLeft / totalSeconds;

  // Tick
  useEffect(() => {
    if (state !== 'running') return;
    intervalRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setState('done');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [state]);

  // When the timer hits 'done', record a session + award XP once per completion.
  // Using a ref guard prevents double-recording under StrictMode double-invoke.
  const recordedRef = useRef(false);
  useEffect(() => {
    if (state !== 'done' || recordedRef.current) return;
    recordedRef.current = true;
    recordStudySession({
      preset: currentPreset.label,
      minutes: currentPreset.minutes,
      completedAt: Date.now(),
    });
    // +10 XP per completed focus session
    addXp(10);
  }, [state, currentPreset, recordStudySession, addXp]);

  const handleStart = useCallback(() => {
    if (state === 'done') {
      setSecondsLeft(totalSeconds);
      recordedRef.current = false;
    }
    setState('running');
  }, [state, totalSeconds]);

  const handlePause = useCallback(() => {
    setState('paused');
  }, []);

  const handleReset = useCallback(() => {
    setState('idle');
    setSecondsLeft(totalSeconds);
    recordedRef.current = false;
  }, [totalSeconds]);

  const handlePresetChange = useCallback((idx: number) => {
    setPresetIdx(idx);
    setSecondsLeft(PRESETS[idx].minutes * 60);
    setState('idle');
    recordedRef.current = false;
  }, []);

  // Format mm:ss
  const mm = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
  const ss = (secondsLeft % 60).toString().padStart(2, '0');

  // Ring math
  const RADIUS = 54;
  const CIRC = 2 * Math.PI * RADIUS;
  const dashOffset = CIRC * (1 - progress);

  return (
    <GlassCard className="p-5 delta-component-enter relative overflow-hidden">
      {/* Ambient glow */}
      <div
        className="absolute -right-8 -top-8 size-32 rounded-full opacity-15 pointer-events-none transition-colors duration-500"
        style={{ background: `radial-gradient(circle, ${currentPreset.color}, transparent 70%)` }}
      />

      {/* Header */}
      <div className="flex items-center justify-between mb-4 relative">
        <div className="flex items-center gap-2">
          <span
            className="grid place-items-center size-8 rounded-lg"
            style={{ background: tint(currentPreset.color, 0.15), color: currentPreset.color }}
          >
            <Timer className="size-4" />
          </span>
          <span className="text-sm font-semibold text-foreground">Study Timer</span>
        </div>
        {sessionsToday > 0 && (
          <span className="text-[10px] text-muted-foreground">
            {sessionsToday} session{sessionsToday !== 1 ? 's' : ''} today
          </span>
        )}
      </div>

      {/* Timer ring + display */}
      <div className="flex flex-col items-center gap-4 relative">
        <div className={cn(
          'relative size-32 rounded-full',
          state === 'running' && 'delta-timer-running-ring',
        )}>
          {/* Completion confetti burst */}
          <AnimatePresence>
            {state === 'done' && (
              <div className="delta-timer-complete">
                {CONFETTI_DOTS.map((dot, i) => (
                  <span
                    key={i}
                    className="delta-timer-complete-dot"
                    style={{
                      background: dot.color,
                      '--dx': `${Math.cos((dot.angle * Math.PI) / 180) * 48}px`,
                      '--dy': `${Math.sin((dot.angle * Math.PI) / 180) * 48}px`,
                      animationDelay: `${i * 40}ms`,
                    } as React.CSSProperties}
                  />
                ))}
              </div>
            )}
          </AnimatePresence>

          <svg viewBox="0 0 120 120" className="size-full -rotate-90">
            {/* Track */}
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              stroke="oklch(1 0 0 / 0.08)"
              strokeWidth="6"
            />
            {/* Progress */}
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              stroke={currentPreset.color}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={CIRC}
              strokeDashoffset={dashOffset}
              style={{
                transition: 'stroke-dashoffset 0.5s linear',
                filter: `drop-shadow(0 0 6px ${tint(currentPreset.color, 0.5)})`,
              }}
            />
          </svg>
          {/* Center text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-foreground tabular-nums tracking-tight">
              {mm}:{ss}
            </span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">
              {state === 'done' ? 'Complete!' : state === 'running' ? 'Focusing' : state === 'paused' ? 'Paused' : 'Ready'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {state === 'running' ? (
            <button
              type="button"
              onClick={handlePause}
              className="delta-focusable delta-soft-pulse grid place-items-center size-10 rounded-full bg-white/8 border border-border text-foreground hover:bg-white/12 transition-colors"
              aria-label="Pause"
            >
              <Pause className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStart}
              className="delta-focusable grid place-items-center size-10 rounded-full text-primary-foreground transition-transform hover:scale-105 active:scale-95"
              style={{ background: currentPreset.color }}
              aria-label="Start"
            >
              <Play className="size-4 fill-current" />
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            disabled={state === 'idle'}
            className="delta-focusable grid place-items-center size-10 rounded-full bg-white/5 border border-border text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="Reset"
          >
            <RotateCcw className="size-4" />
          </button>
        </div>
      </div>

      {/* Last 3 completed sessions as pills */}
      <div className="flex items-center gap-1.5 mt-3 min-h-[22px] flex-wrap">
        {recentSessions.length === 0 ? (
          <span className="text-[10px] text-muted-foreground/60 italic">No sessions yet</span>
        ) : (
          recentSessions.map((sess) => (
            <span
              key={sess.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/5 text-muted-foreground border border-white/5"
            >
              <span className="capitalize">{sess.preset}</span>
              <span className="text-muted-foreground/60">{sess.minutes}m</span>
            </span>
          ))
        )}
      </div>

      {/* Preset tabs */}
      <div className="flex items-center gap-1.5 mt-3">
        {PRESETS.map((p, i) => (
          <button
            key={p.label}
            type="button"
            onClick={() => handlePresetChange(i)}
            className={cn(
              'flex-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-all delta-focusable',
              i === presetIdx
                ? 'bg-white/10 text-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-white/5',
            )}
            style={i === presetIdx ? { background: tint(p.color, 0.15), color: p.color } : undefined}
          >
            {p.label}
            <span className="block text-[9px] opacity-70">{p.minutes}m</span>
          </button>
        ))}
      </div>
    </GlassCard>
  );
}
