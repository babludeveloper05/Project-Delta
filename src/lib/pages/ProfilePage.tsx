'use client';

import { motion } from 'framer-motion';
import {
  User,
  Flame,
  Trophy,
  Calendar,
  Settings,
  BookOpen,
  GraduationCap,
  Timer,
  Clock,
} from 'lucide-react';
import { useDelta } from '@/lib/store/delta';
import { cn, initials } from '@/lib/delta-utils';
import { fmtRelative } from '@/lib/data/seed';
import { Time } from '@/components/Time';
import {
  GlassCard,
  SectionTitle,
  Avatar,
  Badge,
  Stat,
  PrimaryButton,
  GhostButton,
} from '@/lib/delta-ui';
import { LEADERBOARD } from '@/lib/data/seed';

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
/*  ProfilePage                                                        */
/* ------------------------------------------------------------------ */

export function ProfilePage() {
  const store = useDelta();
  const { profile, streak, xp, quizAttempts, studySessions, setTab } = store;
  const firstName = profile.name.split(' ')[0];
  const rank = LEADERBOARD.find((e) => e.isYou)?.rank ?? 4;
  const joinDate = new Date(profile.joinedAt).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  // Study-session summaries (persisted store data).
  const totalFocusMinutes = studySessions.reduce((s, x) => s + x.minutes, 0);
  const totalFocusHours = (totalFocusMinutes / 60).toFixed(1);
  const recentSessions = [...studySessions].reverse().slice(0, 5);

  return (
    <div className="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-8 max-w-2xl mx-auto"
      >
        {/* ── Profile header ─────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 flex flex-col sm:flex-row items-center gap-6">
            <Avatar name={profile.name} size={16} color={profile.avatarColor} ring />
            <div className="text-center sm:text-left flex-1">
              <h1 className="text-2xl font-bold text-foreground">{profile.name}</h1>
              <p className="text-sm text-muted-foreground mt-0.5">{profile.handle}</p>
              <p className="text-sm text-muted-foreground mt-2 max-w-md">
                {profile.bio}
              </p>
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Stats row ──────────────────────────── */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <GlassCard className="p-4">
            <Stat
              label="Joined"
              value={joinDate}
              icon={<Calendar className="size-3.5" />}
            />
          </GlassCard>
          <GlassCard className="p-4">
            <Stat
              label="Streak"
              value={streak}
              accent
              delta="days"
              icon={<Flame className="size-3.5" />}
            />
          </GlassCard>
          <GlassCard className="p-4">
            <Stat
              label="XP"
              value={xp.toLocaleString()}
              icon={<Trophy className="size-3.5" />}
            />
          </GlassCard>
          <GlassCard className="p-4">
            <Stat
              label="Rank"
              value={`#${rank}`}
              icon={<User className="size-3.5" />}
            />
          </GlassCard>
        </motion.div>

        {/* ── Exam info card ─────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-3">
            <div className="flex items-center gap-2">
              <GraduationCap className="size-5 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Exam Info</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Target exam</p>
                <p className="text-sm text-foreground font-medium mt-0.5">{profile.exam}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Quizzes taken</p>
                <p className="text-sm text-foreground font-medium mt-0.5">{quizAttempts.length}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Best quiz score</p>
                <p className="text-sm text-foreground font-medium mt-0.5">
                  {quizAttempts.length > 0
                    ? `${Math.max(...quizAttempts.map((a) => a.score))}/${quizAttempts[0]?.total ?? 10}`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Avg accuracy</p>
                <p className="text-sm text-foreground font-medium mt-0.5">
                  {quizAttempts.length > 0
                    ? `${Math.round(
                        (quizAttempts.reduce((s, a) => s + a.score / a.total, 0) /
                          quizAttempts.length) *
                          100,
                      )}%`
                    : '—'}
                </p>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* ── Quick links ────────────────────────── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-4 space-y-2">
            <h3 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Quick links</h3>
            {[
              { label: 'Edit profile', tab: 'settings' as const, icon: <Settings className="size-4" /> },
              { label: 'View syllabus', tab: 'syllabus' as const, icon: <BookOpen className="size-4" /> },
              { label: 'Leaderboard', tab: 'leaderboard' as const, icon: <Trophy className="size-4" /> },
            ].map((link) => (
              <button
                key={link.tab}
                type="button"
                onClick={() => setTab(link.tab)}
                className="delta-focusable w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-left"
              >
                <span className="text-muted-foreground">{link.icon}</span>
                <span className="text-sm text-foreground flex-1">{link.label}</span>
                <span className="text-muted-foreground/40">→</span>
              </button>
            ))}
          </GlassCard>
        </motion.div>

        {/* ── Recent study sessions (persisted) ──── */}
        <motion.div variants={itemVariants}>
          <GlassCard className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid place-items-center size-8 rounded-lg bg-primary/15 text-primary">
                  <Timer className="size-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Focus Sessions</h3>
                  <p className="text-[11px] text-muted-foreground">Your recent pomodoro sessions</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-foreground tabular-nums">{totalFocusHours}h</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">total focus</p>
              </div>
            </div>

            {recentSessions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border/50 px-4 py-8 text-center">
                <Clock className="size-6 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No sessions yet</p>
                <p className="text-xs text-muted-foreground/70 mt-1">
                  Start a focus timer on the dashboard to log your first session.
                </p>
                <PrimaryButton
                  className="mt-4 text-xs gap-1.5"
                  onClick={() => setTab('home')}
                >
                  <Timer className="size-3.5" /> Go to timer
                </PrimaryButton>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-72 overflow-y-auto scroll-thin pr-1">
                {recentSessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.02] hover:bg-white/5 transition-colors"
                  >
                    <span className="grid place-items-center size-8 rounded-lg bg-primary/10 text-primary shrink-0">
                      <Timer className="size-3.5" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground font-medium capitalize truncate">
                        {s.preset} focus
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        <Time ts={s.completedAt} format={fmtRelative} placeholder="just now" />
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-foreground tabular-nums shrink-0">
                      {s.minutes}m
                    </span>
                    <Badge variant="success" size="sm">+10 XP</Badge>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </motion.div>
      </motion.div>
    </div>
  );
}
