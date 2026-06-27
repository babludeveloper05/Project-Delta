'use client';

import { motion } from 'framer-motion';
import { Trophy, TrendingUp, TrendingDown, Minus, Medal } from 'lucide-react';
import { LEADERBOARD } from '@/lib/data/seed';
import { cn, initials, tint } from '@/lib/delta-utils';
import {
  GlassCard,
  SectionTitle,
  Avatar,
  Badge,
  Stat,
} from '@/lib/delta-ui';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

// Medal accent colors for the top-3 podium — per-entity identity (rank identity),
// not theme tokens. Used only as a thin top-border accent.
const MEDAL_ACCENT: Record<number, string> = {
  1: 'oklch(0.85 0.12 85)',  // gold
  2: 'oklch(0.78 0.03 250)', // silver
  3: 'oklch(0.7 0.08 55)',   // bronze
};

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

/* ------------------------------------------------------------------ */
/*  Trend icon                                                         */
/* ------------------------------------------------------------------ */

function TrendIcon({ trend }: { trend: 'up' | 'down' | 'flat' }) {
  if (trend === 'up') return <TrendingUp className="size-3.5 text-success" />;
  if (trend === 'down') return <TrendingDown className="size-3.5 text-destructive" />;
  return <Minus className="size-3.5 text-muted-foreground" />;
}

/* ------------------------------------------------------------------ */
/*  LeaderboardPage                                                    */
/* ------------------------------------------------------------------ */

export function LeaderboardPage() {
  const top3 = LEADERBOARD.slice(0, 3);
  const rest = LEADERBOARD.slice(3);

  // Podium order: 2nd (index 1), 1st (index 0), 3rd (index 2)
  const podiumOrder = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3;
  const podiumHeights = ['h-20', 'h-28', 'h-16']; // 2nd, 1st, 3rd

  return (
    <div className="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-8"
      >
        {/* ── Page header ────────────────────────── */}
        <motion.div variants={itemVariants}>
          <SectionTitle
            title="Leaderboard"
            subtitle="See how you rank among your peers"
            icon={<Trophy className="size-5" />}
          />
        </motion.div>

        {/* ── Top 3 podium ───────────────────────── */}
        <motion.div variants={itemVariants}>
          <div className="flex items-end justify-center gap-4 sm:gap-6 pt-8 pb-4">
            {podiumOrder.map((entry, i) => {
              const is1st = entry.rank === 1;
              const isYou = entry.isYou;
              const medal = MEDAL_ACCENT[entry.rank];

              return (
                <motion.div
                  key={entry.handle}
                  className="flex flex-col items-center gap-2"
                  initial={is1st ? { scale: 0.95 } : false}
                  animate={is1st ? { scale: 1 } : {}}
                  transition={is1st ? { duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.25 } : {}}
                >
                  {/* Avatar */}
                  <div className="relative">
                    <Avatar
                      name={entry.name}
                      size={is1st ? 16 : 12}
                      color={entry.avatarColor}
                      ring={is1st}
                    />
                    {is1st && (
                      <span className="absolute -top-2 -right-2 flex items-center justify-center size-6 rounded-full bg-warning text-warning-foreground">
                        👑
                      </span>
                    )}
                    {isYou && (
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-[0.55rem] font-bold text-primary bg-primary/20 px-1.5 rounded-full whitespace-nowrap">
                        YOU
                      </span>
                    )}
                  </div>

                  {/* Name + XP */}
                  <div className="text-center min-w-0">
                    <p className={cn(
                      'text-sm font-semibold text-foreground truncate max-w-[120px]',
                      is1st && 'text-base',
                    )}>
                      {entry.name}
                    </p>
                    <p className="text-xs text-primary font-semibold tabular-nums mt-0.5">
                      {entry.xp.toLocaleString()} XP
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate max-w-[120px]">
                      {entry.handle}
                    </p>
                  </div>

                  {/* Podium block */}
                  <div
                    className={cn(
                      'w-20 sm:w-24 rounded-t-xl flex items-center justify-center border-t-2 delta-card-hover',
                      podiumHeights[i],
                      is1st
                        ? 'bg-primary/30'
                        : 'bg-primary/15',
                    )}
                    style={medal ? { borderTopColor: medal } : undefined}
                  >
                    <span className={cn(
                      'text-2xl font-bold',
                      is1st ? 'text-primary' : 'text-muted-foreground',
                    )}>
                      #{entry.rank}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* ── Divider between podium and full rankings ── */}
        <div className="delta-divider-glow" aria-hidden="true" />

        {/* ── Full ranking table ─────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="overflow-hidden">
            <div className="divide-y divide-border">
              {LEADERBOARD.map((entry) => {
                const isYou = entry.isYou;
                return (
                  <div
                    key={entry.handle}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 transition-colors relative',
                      isYou
                        ? 'bg-primary/10 border-l-2 border-primary'
                        : 'hover:bg-white/[0.02]',
                    )}
                  >
                    {/* Rank */}
                    <span className={cn(
                      'w-8 text-center text-sm font-bold tabular-nums',
                      entry.rank <= 3 ? 'text-primary' : 'text-muted-foreground',
                      // Highlight the user's rank with a primary→foreground gradient
                      // when they're in the top 10 (R10-D polish).
                      isYou && entry.rank <= 10 && 'delta-gradient-text',
                    )}>
                      {entry.rank}
                    </span>

                    {/* Avatar */}
                    <Avatar name={entry.name} size={8} color={entry.avatarColor} />

                    {/* Name + handle */}
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        'text-sm font-medium truncate',
                        isYou ? 'text-primary' : 'text-foreground',
                      )}>
                        {entry.name}
                        {isYou && (
                          <>
                            {/* Pulsing primary glow dot — "you are here" indicator (R10-D). */}
                            <span className="delta-glow-dot align-middle ml-2 mr-0.5" aria-hidden="true" />
                            <span className="ml-1 text-[0.6rem] font-bold text-primary-foreground bg-primary px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                              You
                            </span>
                          </>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">{entry.handle}</p>
                    </div>

                    {/* Stats */}
                    <div className="hidden sm:flex items-center gap-4">
                      <span className="text-xs text-muted-foreground tabular-nums">
                        🔥 {entry.streak}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {Math.round(entry.accuracy * 100)}%
                      </span>
                    </div>

                    {/* XP */}
                    <span className="text-sm font-semibold text-primary tabular-nums">
                      {entry.xp.toLocaleString()}
                    </span>

                    {/* Trend */}
                    <div className="flex items-center gap-1">
                      <TrendIcon trend={entry.trend} />
                      {entry.delta !== 0 && (
                        <span className={cn(
                          'text-[0.65rem] tabular-nums',
                          entry.delta > 0 ? 'text-success' : 'text-destructive',
                        )}>
                          {entry.delta > 0 ? '+' : ''}{entry.delta}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>
    </div>
  );
}
