'use client';

import { useState } from 'react';
import { Layers, RotateCcw, ChevronLeft, ChevronRight, Check, X, AlarmClock } from 'lucide-react';
import { cn, isCardDue, isCardLearned } from '@/lib/delta-utils';
import { useDelta } from '@/lib/store/delta';

interface Flashcard {
  id: string;
  front: string;
  back: string;
  subject: string;
  color: string;
}

interface FlashcardDeckMeta {
  id: string;
  name: string;
  subject: string;
  color: string;
  description: string;
}

interface FlashcardReviewData {
  decks: FlashcardDeckMeta[];
  cardsByDeck: Record<string, Flashcard[]>;
}

interface FlashcardReviewWidgetProps {
  data: FlashcardReviewData;
  onNavigate: (tab: string) => void;
}

/**
 * FlashcardReview — a compact flashcard review widget with 3D flip
 * animation and multi-deck selection.
 *
 * Round 7 promotion: previously a single static deck of 4 cards, the
 * widget now exposes 4 subject-specific decks (Physics, Chemistry, Math,
 * Mixed). Per-deck got/missed counters persist in the delta store
 * (`flashcardDeckProgress[deckId]`). Session-level progress stays local
 * (intentional — you review the deck fresh each time). Uses the
 * `renderer` behavior only.
 */
export function FlashcardReviewWidget({ data }: FlashcardReviewWidgetProps) {
  const decks = data?.decks ?? [];
  const cardsByDeck = data?.cardsByDeck ?? {};

  const [activeDeckId, setActiveDeckId] = useState<string>(decks[0]?.id ?? '');
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState<{ got: number; missed: number }>({ got: 0, missed: 0 });

  const recordFlashcardDeckReview = useDelta((s) => s.recordFlashcardDeckReview);
  const flashcardDeckProgress = useDelta((s) => s.flashcardDeckProgress);
  const flashcardSchedules = useDelta((s) => s.flashcardSchedules);

  // Round 8 — SM-2 "due today" computation. A card is due if it has no
  // schedule (never seen) or its dueAt has passed. Computed once per render;
  // due status only changes day-to-day, so this is fine within a session.
  const now = Date.now();
  const isDue = (cardId: string) => isCardDue(flashcardSchedules[cardId], now);

  // Empty state — no decks at all
  if (decks.length === 0) {
    return (
      <div className="flex flex-col gap-3 p-4 h-full">
        <div className="flex items-center gap-2">
          <Layers className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Flashcards</span>
        </div>
        <div className="flex-1 grid place-items-center">
          <p className="text-xs text-muted-foreground">No decks available</p>
        </div>
      </div>
    );
  }

  const rawCards = cardsByDeck[activeDeckId] ?? [];
  // Surface due cards first (stable sort preserves seed order within each group).
  const cards = [...rawCards].sort((a, b) => {
    const da = isDue(a.id) ? 0 : 1;
    const db = isDue(b.id) ? 0 : 1;
    return da - db;
  });
  const deckProgress = flashcardDeckProgress[activeDeckId] ?? { got: 0, missed: 0, reviewedCardIds: [], lastReviewedAt: null };
  const dueCount = rawCards.filter((c) => isDue(c.id)).length;
  const learnedCount = rawCards.filter((c) => isCardLearned(flashcardSchedules[c.id])).length;

  function switchDeck(deckId: string) {
    if (deckId === activeDeckId) return;
    setActiveDeckId(deckId);
    setIdx(0);
    setFlipped(false);
    setSessionReviewed({ got: 0, missed: 0 });
  }

  function nextCard() {
    setFlipped(false);
    setTimeout(() => {
      setIdx((i) => Math.min(i + 1, cards.length - 1));
    }, 150);
  }

  function markResult(got: boolean) {
    const card = cards[idx];
    if (!card) return;
    setSessionReviewed((r) => ({
      got: r.got + (got ? 1 : 0),
      missed: r.missed + (got ? 0 : 1),
    }));
    recordFlashcardDeckReview(activeDeckId, card.id, got);
    if (idx < cards.length - 1) {
      nextCard();
    }
  }

  function restart() {
    setIdx(0);
    setFlipped(false);
    setSessionReviewed({ got: 0, missed: 0 });
  }

  if (cards.length === 0) {
    return (
      <div className="flex flex-col gap-3 p-4 h-full">
        <div className="flex items-center gap-2">
          <Layers className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Flashcards</span>
        </div>
        <div className="flex-1 grid place-items-center">
          <p className="text-xs text-muted-foreground">No cards in this deck</p>
        </div>
      </div>
    );
  }

  const card = cards[idx];
  const isLast = idx === cards.length - 1;
  const allDone = isLast && sessionReviewed.got + sessionReviewed.missed >= cards.length;

  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Layers className="size-4 text-primary shrink-0" />
          <span className="text-sm font-semibold text-foreground truncate">Flashcards</span>
        </div>
        <span className="text-[0.6rem] text-muted-foreground/70 tabular-nums shrink-0" title="All-time review stats for this deck (persisted)">
          deck: {deckProgress.got}✓ {deckProgress.missed}✗
          {dueCount > 0 && (
            <span className="ml-1.5 text-primary font-semibold" title={`${dueCount} card${dueCount !== 1 ? 's' : ''} due for review`}>· {dueCount} due</span>
          )}
          {learnedCount > 0 && (
            <span className="ml-1.5 text-success/80 font-semibold" title={`${learnedCount} card${learnedCount !== 1 ? 's' : ''} learned (SM-2 reps ≥ 3)`}>· {learnedCount} learned</span>
          )}
        </span>
      </div>

      {/* Deck selector — chip row, scrolls horizontally if too many */}
      <div className="flex gap-1.5 overflow-x-auto scroll-thin -mx-1 px-1 pb-1">
        {decks.map((d) => {
          const isActive = d.id === activeDeckId;
          const deckCards = cardsByDeck[d.id] ?? [];
          const deckDue = deckCards.filter((c) => isDue(c.id)).length;
          return (
            <button
              key={d.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                switchDeck(d.id);
              }}
              aria-pressed={isActive}
              aria-label={`Switch to ${d.name} deck${deckDue > 0 ? `, ${deckDue} due` : ''}`}
              className={cn(
                'delta-focusable shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.65rem] font-medium transition-all',
                isActive
                  ? 'border-transparent text-foreground'
                  : 'border-border text-muted-foreground hover:text-foreground hover:border-primary/30',
              )}
              style={isActive ? { backgroundColor: `color-mix(in oklch, ${d.color} 22%, transparent)` } : undefined}
            >
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: d.color }}
                aria-hidden
              />
              {d.name}
              {deckDue > 0 && (
                <span
                  className="inline-flex items-center gap-0.5 rounded-full bg-primary/20 text-primary px-1 py-px text-[0.55rem] font-semibold tabular-nums leading-none"
                  title={`${deckDue} due for review`}
                >
                  <AlarmClock className="size-2" />{deckDue}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Progress line — current card index + session stats */}
      <div className="flex items-center justify-between text-[0.65rem] text-muted-foreground tabular-nums">
        <span>
          {allDone ? 'Done!' : `${idx + 1}/${cards.length}`}
          {sessionReviewed.got + sessionReviewed.missed > 0 && (
            <span className="ml-1.5 text-primary">· {sessionReviewed.got}✓</span>
          )}
        </span>
        <span className="truncate ml-2 text-muted-foreground/60" title={cards[0] ? decks.find((d) => d.id === activeDeckId)?.description ?? '' : ''}>
          {decks.find((d) => d.id === activeDeckId)?.description}
        </span>
      </div>

      {/* Round 8 — due-today banner when the active deck has due cards */}
      {dueCount > 0 && !allDone && (
        <div className="flex items-center gap-1.5 rounded-md bg-primary/10 border border-primary/20 px-2 py-1 text-[0.6rem] text-primary">
          <AlarmClock className="size-3 shrink-0" />
          <span className="font-medium">{dueCount} card{dueCount !== 1 ? 's' : ''} due now</span>
          <span className="text-muted-foreground">· SM-2 spaced repetition</span>
        </div>
      )}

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
            Reviewed {sessionReviewed.got + sessionReviewed.missed} · {sessionReviewed.got} correct · {learnedCount}/{rawCards.length} learned (SM-2)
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
