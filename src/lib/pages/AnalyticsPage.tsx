'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Clock,
  Flame,
  Calendar,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  HEATMAP,
  WEAKNESS_RADAR,
  WEEKLY_ACTIVITY,
  SUBJECT_DISTRIBUTION,
} from '@/lib/data/seed';
import { useDelta } from '@/lib/store/delta';
import { cn, tint } from '@/lib/delta-utils';
import {
  GlassCard,
  SectionTitle,
  Stat,
  ProgressBar,
  Badge,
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

const HEATMAP_COLORS = [
  'bg-white/[0.03]',   // 0
  'bg-primary/20',     // 1
  'bg-primary/40',     // 2
  'bg-primary/60',     // 3
  'bg-primary/90',     // 4
];

/* ------------------------------------------------------------------ */
/*  AnalyticsPage                                                      */
/* ------------------------------------------------------------------ */

export function AnalyticsPage() {
  const { streak, xp } = useDelta();

  const totalMinutes = useMemo(
    () => WEEKLY_ACTIVITY.reduce((s, d) => s + d.minutes, 0),
    [],
  );
  const totalHours = (totalMinutes / 60).toFixed(1);
  const avgDaily = Math.round(totalMinutes / 7);

  // Weekly activity max for scaling
  const maxMinutes = Math.max(...WEEKLY_ACTIVITY.map((d) => d.minutes));

  // Heatmap: show last 4 weeks (4 rows × 7 columns)
  const recentHeatmap = HEATMAP.slice(-4);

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
            title="Analytics"
            subtitle="Understand your study patterns"
            icon={<BarChart3 className="size-5" />}
          />
        </motion.div>

        {/* ── Study time overview ─────────────────── */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <GlassCard className="p-4">
            <Stat
              label="Total hours"
              value={totalHours}
              accent
              icon={<Clock className="size-3.5" />}
            />
          </GlassCard>
          <GlassCard className="p-4">
            <Stat
              label="Avg daily"
              value={`${avgDaily}m`}
              icon={<Calendar className="size-3.5" />}
            />
          </GlassCard>
          <GlassCard className="p-4">
            <Stat
              label="Streak"
              value={streak}
              delta="days"
              icon={<Flame className="size-3.5" />}
            />
          </GlassCard>
          <GlassCard className="p-4">
            <Stat
              label="Total XP"
              value={xp.toLocaleString()}
              icon={<TrendingUp className="size-3.5" />}
            />
          </GlassCard>
        </motion.div>

        {/* ── Weekly activity bar chart ───────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Weekly Activity</h3>
              <Badge variant="default" size="sm">This week</Badge>
            </div>

            <div className="flex items-end gap-3 h-40">
              {WEEKLY_ACTIVITY.map((d) => {
                const pct = (d.minutes / maxMinutes) * 100;
                return (
                  <div key={d.day} className="flex-1 flex flex-col items-center gap-2">
                    <span className="text-[0.6rem] text-muted-foreground tabular-nums">
                      {d.minutes}m
                    </span>
                    <div className="w-full relative" style={{ height: '100%' }}>
                      <div
                        className="absolute bottom-0 w-full rounded-t-md bg-primary/30 transition-all duration-500"
                        style={{ height: `${pct}%` }}
                      >
                        <div className="absolute inset-x-0 bottom-0 h-1/2 rounded-t-md bg-primary/70" />
                      </div>
                    </div>
                    <span className="text-[0.6rem] text-muted-foreground">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Subject distribution ────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Subject Distribution</h3>
            <div className="space-y-3">
              {SUBJECT_DISTRIBUTION.map((s) => {
                const maxVal = Math.max(...SUBJECT_DISTRIBUTION.map((x) => x.value));
                const pct = (s.value / maxVal) * 100;
                return (
                  <div key={s.name} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-foreground">{s.name}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">{s.value}h</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: s.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Weakness radar (text-based) ─────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Target className="size-4 text-primary" />
                Weakness Radar
              </h3>
              <Badge variant="warning" size="sm">Needs attention</Badge>
            </div>
            <div className="space-y-3">
              {WEAKNESS_RADAR.sort((a, b) => a.score - b.score).map((w) => (
                <div key={w.subject} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-foreground">{w.subject}</span>
                    <span
                      className={cn(
                        'text-xs font-semibold tabular-nums',
                        w.score >= 0.8 ? 'text-success' :
                        w.score >= 0.6 ? 'text-warning' :
                        'text-destructive',
                      )}
                    >
                      {Math.round(w.score * 100)}%
                    </span>
                  </div>
                  <ProgressBar
                    value={w.score}
                    height={5}
                    color={
                      w.score >= 0.8 ? 'bg-success' :
                      w.score >= 0.6 ? 'bg-warning' :
                      'bg-destructive'
                    }
                  />
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Heatmap ─────────────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Study Heatmap</h3>
              <div className="flex items-center gap-1.5">
                <span className="text-[0.6rem] text-muted-foreground">Less</span>
                {HEATMAP_COLORS.map((c, i) => (
                  <span key={i} className={cn('size-3 rounded-sm', c)} />
                ))}
                <span className="text-[0.6rem] text-muted-foreground">More</span>
              </div>
            </div>

            <div className="space-y-1">
              {recentHeatmap.map((week, wi) => (
                <div key={wi} className="flex gap-1">
                  {week.map((val, di) => (
                    <span
                      key={di}
                      className={cn(
                        'flex-1 aspect-square rounded-sm min-w-4',
                        HEATMAP_COLORS[val] ?? HEATMAP_COLORS[0],
                      )}
                      title={`Intensity: ${val}`}
                    />
                  ))}
                </div>
              ))}
            </div>

            {/* Day labels */}
            <div className="flex gap-1">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <span key={i} className="flex-1 text-center text-[0.55rem] text-muted-foreground">
                  {d}
                </span>
              ))}
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>
    </div>
  );
}
