'use client';

import { useState } from 'react';
import { Layers, RotateCcw, ChevronLeft, ChevronRight, Check, X } from 'lucide-react';
import { cn } from '@/lib/delta-utils';
import { useDelta } from '@/lib/store/delta';

interface Flashcard {
  id: string;
  front: string;
  back: string;
  subject: string;
  color: string;
}

interface FlashcardReviewData {
  cards: Flashcard[];
  dueCount: number;
}

interface FlashcardReviewWidgetProps {
  data: FlashcardReviewData;
  onNavigate: (tab: string) => void;
}

/**
 * FlashcardReview — a compact flashcard review widget with a 3D flip
 * animation. Click the card to reveal the answer, then mark "got it"
 * or "review again" to advance.
 *
 * Review progress persists to the delta store (Round 5 promotion),
 * so the got/missed counters survive page reloads. The current card
 * index resets per session (intentional — you review the deck fresh
 * each time). Uses the `renderer` behavior only.
 */
export function FlashcardReviewWidget({ data }: FlashcardReviewWidgetProps) {
  const cards = data.cards ?? [];
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState<{ got: number; missed: number }>({ got: 0, missed: 0 });
  const recordFlashcardReview = useDelta((s) => s.recordFlashcardReview);
  const storedGot = useDelta((s) => s.flashcardProgress.got);
  const storedMissed = useDelta((s) => s.flashcardProgress.missed);

  if (cards.length === 0) {
    return (
      <div className="flex flex-col gap-3 p-4 h-full">
        <div className="flex items-center gap-2">
          <Layers className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Flashcards</span>
        </div>
        <div className="flex-1 grid place-items-center">
          <p className="text-xs text-muted-foreground">No cards due for review</p>
        </div>
      </div>
    );
  }

  const card = cards[idx];
  const isLast = idx === cards.length - 1;

  function nextCard() {
    setFlipped(false);
    // Small delay so the flip-back animation plays before advancing
    setTimeout(() => {
      setIdx((i) => Math.min(i + 1, cards.length - 1));
    }, 150);
  }

  function markResult(got: boolean) {
    setSessionReviewed((r) => ({
      got: r.got + (got ? 1 : 0),
      missed: r.missed + (got ? 0 : 1),
    }));
    recordFlashcardReview(card.id, got);
    if (!isLast) {
      nextCard();
    }
  }

  function restart() {
    setIdx(0);
    setFlipped(false);
    setSessionReviewed({ got: 0, missed: 0 });
  }

  const allDone = idx === cards.length - 1 && (sessionReviewed.got + sessionReviewed.missed) >= cards.length;

  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Flashcards</span>
        </div>
        <span className="text-[0.65rem] text-muted-foreground tabular-nums">
          {allDone ? 'Done!' : `${idx + 1}/${cards.length}`}
          {sessionReviewed.got + sessionReviewed.missed > 0 && (
            <span className="ml-1.5 text-primary">· {sessionReviewed.got}✓</span>
          )}
        </span>
        <span className="text-[0.6rem] text-muted-foreground/60 tabular-nums" title="All-time review stats (persisted)">
          all-time: {storedGot}✓ {storedMissed}✗
        </span>
      </div>

      {/* Card flip area */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <div
          className="relative w-full"
          style={{ perspective: '600px', height: '120px' }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFlipped((f) => !f);
            }}
            className="delta-focusable absolute inset-0 rounded-xl transition-transform duration-500 cursor-pointer"
            style={{
              transformStyle: 'preserve-3d',
              transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            }}
            aria-label={flipped ? 'Show question' : 'Show answer'}
          >
            {/* Front face — question */}
            <div
              className="absolute inset-0 rounded-xl border p-3 flex flex-col items-center justify-center text-center"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                backgroundColor: 'rgba(255,255,255,0.03)',
                borderColor: 'rgba(255,255,255,0.08)',
              }}
            >
              <span
                className="text-[0.6rem] uppercase tracking-wider font-semibold mb-1.5"
                style={{ color: card.color }}
              >
                {card.subject} · Question
              </span>
              <p className="text-sm text-foreground leading-snug line-clamp-3">
                {card.front}
              </p>
              <span className="text-[0.6rem] text-muted-foreground mt-2">Click to flip</span>
            </div>

            {/* Back face — answer */}
            <div
              className="absolute inset-0 rounded-xl border p-3 flex flex-col items-center justify-center text-center"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderColor: card.color,
              }}
            >
              <span
                className="text-[0.6rem] uppercase tracking-wider font-semibold mb-1.5"
                style={{ color: card.color }}
              >
                Answer
              </span>
              <p className="text-sm text-foreground leading-snug line-clamp-3">
                {card.back}
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Controls */}
      {allDone ? (
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground">
            Reviewed {sessionReviewed.got + sessionReviewed.missed} cards · {sessionReviewed.got} correct
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              restart();
            }}
            className="delta-focusable flex items-center gap-1 rounded-full bg-white/5 border border-border px-2.5 py-1 text-[0.65rem] text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors"
          >
            <RotateCcw className="size-3" /> Restart deck
          </button>
        </div>
      ) : flipped ? (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              markResult(false);
            }}
            className="delta-focusable flex items-center gap-1 rounded-full bg-red-500/10 border border-red-500/20 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/20 transition-colors"
          >
            <X className="size-3" /> Review again
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              markResult(true);
            }}
            className="delta-focusable flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 text-xs text-emerald-400 hover:bg-emerald-500/20 transition-colors"
          >
            <Check className="size-3" /> Got it
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIdx((i) => Math.max(i - 1, 0));
              setFlipped(false);
            }}
            disabled={idx === 0}
            className="delta-focusable grid place-items-center size-7 rounded-full bg-white/5 border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            aria-label="Previous card"
          >
            <ChevronLeft className="size-3.5" />
          </button>
          <span className="text-[0.6rem] text-muted-foreground">
            Tap card to flip
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!isLast) nextCard();
            }}
            disabled={isLast}
            className="delta-focusable grid place-items-center size-7 rounded-full bg-white/5 border border-border text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            aria-label="Next card"
          >
            <ChevronRight className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
