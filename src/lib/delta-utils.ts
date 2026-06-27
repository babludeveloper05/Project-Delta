import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function tint(color: string, alpha: number): string {
  if (color.startsWith('oklch(')) {
    const inner = color.slice('oklch('.length, color.endsWith(')') ? -1 : undefined);
    return `oklch(${inner} / ${alpha})`;
  }
  if (color.startsWith('#')) {
    const a = Math.round(alpha * 255)
      .toString(16)
      .padStart(2, '0');
    return color + a;
  }
  return color;
}

export function tintL(oklchStr: string, amt: number): string {
  const m = oklchStr.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)/);
  if (!m) return oklchStr;
  const [, lStr, c, h] = m;
  const l = Math.max(0, Math.min(1, parseFloat(lStr) + amt));
  return `oklch(${l.toFixed(3)} ${c} ${h})`;
}

export function greeting(d = new Date()): string {
  const h = d.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function range(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

export function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export function svgDataUri(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/* ------------------------------------------------------------------ */
/*  Spaced repetition (SM-2) — Round 8                                 */
/*  A lightweight SM-2 implementation tuned for binary got/missed      */
/*  flashcard reviews. Lives in delta-utils as a pure function so the  */
/*  store action can call it without introducing a new abstraction     */
/*  (stays in Phase B — no datasource behavior, no backend).           */
/* ------------------------------------------------------------------ */

export interface Sm2Schedule {
  /** Consecutive correct reviews (resets to 0 on a lapse). */
  reps: number;
  /** Ease factor (>= 1.3). Starts at 2.5, adjusted per review. */
  ease: number;
  /** Current interval in days. */
  intervalDays: number;
  /** When the card is next due (timestamp ms). */
  dueAt: number;
  /** When the card was last reviewed (timestamp ms). */
  lastReviewedAt: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Compute the next SM-2 schedule for a card given the prior schedule
 * (or undefined for a brand-new card) and whether the learner got it
 * right. "Got it" maps to quality 5, "Review again" to quality 2.
 * Returns a NEW object — does not mutate the input.
 */
export function computeSm2Schedule(
  prev: Sm2Schedule | undefined,
  got: boolean,
  now: number = Date.now(),
): Sm2Schedule {
  const quality = got ? 5 : 2;
  const ease = prev?.ease ?? 2.5;
  const reps = prev?.reps ?? 0;

  if (quality < 3) {
    // Lapse: reset reps, shorten interval to 1 day (relearn), lower ease.
    return {
      reps: 0,
      ease: Math.max(1.3, Math.round((ease - 0.2) * 100) / 100),
      intervalDays: 1,
      dueAt: now + 1 * DAY_MS,
      lastReviewedAt: now,
    };
  }

  const newReps = reps + 1;
  let interval: number;
  if (newReps === 1) interval = 1;
  else if (newReps === 2) interval = 6;
  else interval = Math.max(1, Math.round((prev?.intervalDays ?? 1) * ease));

  // Standard SM-2 ease update (quality=5 → ease +0.1).
  const newEase = Math.max(
    1.3,
    Math.round((ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))) * 100) / 100,
  );

  return {
    reps: newReps,
    ease: newEase,
    intervalDays: interval,
    dueAt: now + interval * DAY_MS,
    lastReviewedAt: now,
  };
}

/** A card is "due" if it has no schedule (never seen) or dueAt <= now. */
export function isCardDue(schedule: Sm2Schedule | undefined, now: number = Date.now()): boolean {
  if (!schedule) return true;
  return schedule.dueAt <= now;
}

/** A card is "learned" if it has been correctly reviewed at least 3 times (reps >= 3). */
export function isCardLearned(schedule: Sm2Schedule | undefined): boolean {
  if (!schedule) return false;
  return schedule.reps >= 3;
}

/* ------------------------------------------------------------------ */
/*  Date helpers — used by the StudyCalendar widget (Round 8)          */
/* ------------------------------------------------------------------ */

/** Local-date key 'YYYY-MM-DD' (no timezone drift). */
export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Parse a 'YYYY-MM-DD' key into a human-readable date string like "12 June 2026". */
export function parseDateKey(key: string): string {
  const [yStr, mStr, dStr] = key.split('-');
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const day = parseInt(dStr, 10);
  const month = monthNames[parseInt(mStr, 10) - 1] ?? '';
  const year = parseInt(yStr, 10);
  return `${day} ${month} ${year}`;
}
