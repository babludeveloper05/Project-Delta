'use client';

import { motion } from 'framer-motion';
import { Award, Check, Lock } from 'lucide-react';
import { ACHIEVEMENTS, fmtDate } from '@/lib/data/seed';
import { cn, tint } from '@/lib/delta-utils';
import { useAnimatedNumber } from '@/hooks/use-animated-number';
import { Time } from '@/components/Time';
import {
  GlassCard,
  SectionTitle,
  Badge,
  ProgressBar,
  EmptyState,
} from '@/lib/delta-ui';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const RARITY_VARIANT: Record<string, 'default' | 'primary' | 'warning' | 'danger'> = {
  common: 'default',
  rare: 'primary',
  epic: 'warning',
  legendary: 'danger',
};

// R10-D — rarity rank used to identify the rarest unlocked achievement.
// Ties broken by most recent `unlockedAt`. The rarest unlocked icon gets
// `.delta-float` for a subtle spotlight float. Purely derived from existing
// data — no state, no data-flow change.
const RARITY_RANK: Record<string, number> = {
  common: 0,
  rare: 1,
  epic: 2,
  legendary: 3,
};

/* ------------------------------------------------------------------ */
/*  AchievementsPage                                                   */
/* ------------------------------------------------------------------ */

export function AchievementsPage() {
  const unlocked = ACHIEVEMENTS.filter((a) => a.unlocked);
  const locked = ACHIEVEMENTS.filter((a) => !a.unlocked);

  // Animated count-up for the headline "unlocked" stat (R8-A polish).
  const animatedUnlocked = useAnimatedNumber(unlocked.length, 700);

  // R10-D — id of the rarest unlocked achievement (highest rarity rank,
  // ties broken by most recent unlock). Used to apply `.delta-float`.
  const rarestUnlockedId = unlocked.length > 0
    ? [...unlocked].sort((a, b) =>
        (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0) ||
        (b.unlockedAt ?? 0) - (a.unlockedAt ?? 0)
      )[0].id
    : null;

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
            title="Achievements"
            subtitle={`${unlocked.length} of ${ACHIEVEMENTS.length} unlocked`}
            icon={<Award className="size-5" />}
          />
        </motion.div>

        {/* ── Summary stat row (animated unlocked count) ── */}
        <motion.div variants={itemVariants} className="grid grid-cols-3 gap-3">
          <GlassCard className="p-3 text-center">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Unlocked</p>
            <p className="text-2xl font-bold delta-text-gradient delta-gradient-text tabular-nums leading-tight mt-1">
              {Math.round(animatedUnlocked)}
            </p>
          </GlassCard>
          <GlassCard className="p-3 text-center">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Locked</p>
            <p className="text-2xl font-bold text-foreground tabular-nums leading-tight mt-1">{locked.length}</p>
          </GlassCard>
          <GlassCard className="p-3 text-center">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total</p>
            <p className="text-2xl font-bold text-foreground tabular-nums leading-tight mt-1">{ACHIEVEMENTS.length}</p>
          </GlassCard>
        </motion.div>

        {/* ── Unlocked ───────────────────────────── */}
        {unlocked.length === 0 ? (
          <motion.div variants={itemVariants}>
            <EmptyState
              title="No achievements unlocked yet"
              hint="Complete lessons, maintain streaks, and ace quizzes to earn your first badge."
              icon={<Award className="size-5" />}
            />
          </motion.div>
        ) : (
          <motion.div variants={itemVariants} className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
              Unlocked
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {unlocked.map((a, i) => (
                <div key={a.id} className="delta-fade-in-up" style={{ ['--di' as any]: Math.min(i, 8) }}>
                  <GlassCard className="delta-shimmer-sweep delta-lit-edge delta-card-press delta-card-hover hover:-translate-y-0.5 transition-transform hover:shadow-[0_8px_24px_-8px_color-mix(in_oklch,var(--warning)_45%,transparent)] p-4 text-center space-y-3 h-full">
                    {/* Unlocked checkmark badge */}
                    <span
                      aria-label="Unlocked"
                      className="delta-pop-in absolute top-2 right-2 grid place-items-center size-5 rounded-full bg-success text-success-foreground shadow-sm z-10"
                    >
                      <Check className="size-3" />
                    </span>

                    {/* R10-D — pulsing primary glow dot at top-left, mirrors
                        the checkmark at top-right as a "live/unlocked"
                        indicator (vs locked cards which have neither). */}
                    <span className="delta-glow-dot absolute top-3 left-3" aria-hidden="true" />

                    {/* Icon with colored background. The rarest unlocked
                        achievement's icon gets `.delta-float` (R10-D). */}
                    <div
                      className={cn(
                        'mx-auto flex items-center justify-center size-14 rounded-2xl text-2xl',
                        a.id === rarestUnlockedId && 'delta-float',
                      )}
                      style={{ backgroundColor: tint(a.color, 0.15) }}
                    >
                      {a.icon}
                    </div>

                    <div>
                      <h4 className="text-sm font-semibold text-foreground">{a.title}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                        {a.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-2">
                      <Badge variant={RARITY_VARIANT[a.rarity] ?? 'default'} size="sm">
                        {a.rarity}
                      </Badge>
                      {a.unlockedAt && (
                        <span className="text-[0.6rem] text-muted-foreground">
                          <Time ts={a.unlockedAt} format={fmtDate} placeholder="---" />
                        </span>
                      )}
                    </div>
                  </GlassCard>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Locked ─────────────────────────────── */}
        {locked.length === 0 ? (
          <motion.div variants={itemVariants}>
            <EmptyState
              title="All achievements unlocked"
              hint="You've earned every badge — legendary work. Check back for new challenges soon."
              icon={<Award className="size-5" />}
            />
          </motion.div>
        ) : (
          <motion.div variants={itemVariants} className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider flex items-center gap-2">
              <Lock className="size-3.5" /> Locked
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {locked.map((a, i) => {
                const hasProgress = a.progress !== undefined && a.progress > 0;
                const pct = Math.round((a.progress ?? 0) * 100);
                return (
                  <div key={a.id} className="delta-fade-in-up" style={{ ['--di' as any]: Math.min(i, 8) }}>
                    <GlassCard
                      className="opacity-80 p-4 text-center space-y-3 relative overflow-hidden h-full"
                    >
                      {/* Subtle locked overlay tint */}
                      <div className="absolute inset-0 bg-white/[0.015] pointer-events-none" />

                      {/* Muted icon with dashed ring + lock badge */}
                      <div className="relative mx-auto flex items-center justify-center size-14 rounded-2xl text-2xl bg-white/[0.03] border border-dashed border-border/60">
                        <span className="opacity-50 grayscale">{a.icon}</span>
                        <span className="absolute -bottom-1 -right-1 grid place-items-center size-5 rounded-full bg-background border border-border/60">
                          <Lock className="size-2.5 text-muted-foreground" />
                        </span>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-foreground/70">{a.title}</h4>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                          {a.description}
                        </p>
                      </div>

                      {/* Progress bar — always render for consistent card height */}
                      <div className="space-y-1 min-h-[2.25rem] flex flex-col justify-end">
                        {hasProgress ? (
                          <>
                            <ProgressBar value={a.progress ?? 0} height={3} color="oklch(0.72 0 40)" />
                            <span className="text-[0.6rem] text-muted-foreground tabular-nums">
                              {pct}% complete
                            </span>
                          </>
                        ) : (
                          <>
                            <div className="h-[3px] w-full rounded-full bg-white/[0.04]" />
                            <span className="text-[0.6rem] text-muted-foreground/60 italic">
                              Not started
                            </span>
                          </>
                        )}
                      </div>

                      <Badge variant="outline" size="sm" className="gap-1 relative">
                        {a.rarity}
                      </Badge>
                    </GlassCard>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
