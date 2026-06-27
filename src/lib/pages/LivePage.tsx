'use client';

import { motion } from 'framer-motion';
import {
  Radio,
  Clock,
  Bell,
  Play,
  Users,
  Calendar,
} from 'lucide-react';
import { LIVE_SESSIONS, fmtTime, fmtDuration, fmtRelative, fmtDate } from '@/lib/data/seed';
import { tint } from '@/lib/delta-utils';
import { Time } from '@/components/Time';
import {
  GlassCard,
  SectionTitle,
  Badge,
  PrimaryButton,
  GhostButton,
  EmptyState,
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

/* ------------------------------------------------------------------ */
/*  LivePage                                                           */
/* ------------------------------------------------------------------ */

export function LivePage() {
  const liveNow = LIVE_SESSIONS.filter((s) => s.status === 'live');
  const upcoming = LIVE_SESSIONS.filter((s) => s.status === 'upcoming');
  const replays = LIVE_SESSIONS.filter((s) => s.status === 'replay');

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
            title="Live Sessions"
            subtitle="Join live classes or catch up on replays"
            icon={<Radio className="size-5" />}
          />
        </motion.div>

        {/* ── Live now ───────────────────────────── */}
        {liveNow.length === 0 ? (
          <motion.div variants={itemVariants}>
            <EmptyState
              title="No live sessions right now"
              hint="Check the upcoming schedule below — the next class starts soon."
              icon={<Radio className="size-5" />}
            />
          </motion.div>
        ) : (
          <motion.div variants={itemVariants} className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="delta-live-dot size-2 rounded-full bg-red-500" />
              <h3 className="text-sm font-semibold uppercase tracking-wider delta-text-gradient">
                Live Now
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-4">
              {liveNow.map((s, i) => (
                <div key={s.id} className="delta-fade-in-up" style={{ ['--di' as any]: Math.min(i, 8) }}>
                  <GlassCard glow className="group delta-card-press hover:-translate-y-0.5 transition-transform p-5 overflow-hidden relative">
                    {/* Animated border accent */}
                    <div
                      className="absolute inset-x-0 top-0 h-1"
                      style={{ backgroundColor: s.color }}
                    />
                    {/* Red-tinted left accent on hover */}
                    <div
                      className="absolute left-0 top-1 bottom-1 w-1 rounded-r-full opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                      style={{ backgroundColor: 'color-mix(in oklch, var(--destructive) 55%, transparent)' }}
                    />
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div
                        className="flex items-center justify-center size-16 rounded-xl shrink-0"
                        style={{ backgroundColor: tint(s.color, 0.15) }}
                      >
                        <Radio className="size-7" style={{ color: s.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="danger" size="sm" className="gap-1">
                            <span className="delta-live-dot inline-block size-1.5 rounded-full bg-current" />
                            LIVE NOW
                          </Badge>
                          <Badge variant="default" size="sm">{s.subject}</Badge>
                        </div>
                        <h3 className="text-lg font-semibold text-foreground">{s.title}</h3>
                        <div className="flex items-center gap-3 mt-1.5 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="size-3.5" />
                            {s.viewers?.toLocaleString()} watching
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="size-3.5" />
                            Started <Time ts={s.startsAt} format={fmtRelative} />
                          </span>
                          <span>{s.instructor}</span>
                        </div>
                      </div>
                      <PrimaryButton className="gap-2 shrink-0">
                        <Radio className="size-4" /> Join now
                      </PrimaryButton>
                    </div>
                  </GlassCard>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Upcoming sessions ──────────────────── */}
        {upcoming.length > 0 && (
          <motion.div variants={itemVariants} className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider flex items-center gap-2">
              <Calendar className="size-4 text-muted-foreground" />
              Upcoming
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcoming.map((s, i) => (
                <div key={s.id} className="delta-fade-in-up h-full" style={{ ['--di' as any]: Math.min(i, 8) }}>
                  <GlassCard className="delta-lit-edge delta-card-press hover:-translate-y-0.5 transition-transform p-4 space-y-3 h-full">
                    <div className="flex items-center gap-2">
                      <Badge variant="default" size="sm">{s.subject}</Badge>
                      <Badge variant="outline" size="sm">{fmtDuration(s.duration * 60)}</Badge>
                    </div>
                    <h4 className="text-sm font-medium text-foreground">{s.title}</h4>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="size-3" />
                      <Time ts={s.startsAt} format={fmtTime} placeholder="--:--" />
                      <span className="text-muted-foreground/60">·</span>
                      <Time ts={s.startsAt} format={fmtDate} placeholder="---" />
                    </div>
                    <p className="text-xs text-muted-foreground">{s.instructor}</p>
                    <GhostButton className="w-full gap-2">
                      <Bell className="size-3.5" /> Remind me
                    </GhostButton>
                  </GlassCard>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Past sessions / Replays ────────────── */}
        {replays.length > 0 && (
          <motion.div variants={itemVariants} className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider flex items-center gap-2">
              <Play className="size-4 text-muted-foreground" />
              Replays
            </h3>
            <div className="space-y-2">
              {replays.map((s, i) => (
                <div key={s.id} className="delta-fade-in-up" style={{ ['--di' as any]: Math.min(i, 8) }}>
                  <GlassCard className="delta-lit-edge delta-card-press hover:-translate-y-0.5 transition-transform p-4">
                    <div className="flex items-center gap-4">
                      <div
                        className="flex items-center justify-center size-10 rounded-xl shrink-0"
                        style={{ backgroundColor: tint(s.color, 0.15) }}
                      >
                        <Play className="size-4" style={{ color: s.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-foreground truncate">{s.title}</h4>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <span>{s.subject}</span>
                          <span className="text-muted-foreground/60">·</span>
                          <span>{s.instructor}</span>
                          <span className="text-muted-foreground/60">·</span>
                          <span>{fmtDuration(s.duration * 60)}</span>
                        </div>
                      </div>
                      <GhostButton className="gap-2 shrink-0">
                        <Play className="size-3.5" /> Watch replay
                      </GhostButton>
                    </div>
                  </GlassCard>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
