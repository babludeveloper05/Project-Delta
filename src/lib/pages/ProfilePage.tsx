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
} from 'lucide-react';
import { useDelta } from '@/lib/store/delta';
import { cn, initials } from '@/lib/delta-utils';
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
  const { profile, streak, xp, quizAttempts, setTab } = store;
  const firstName = profile.name.split(' ')[0];
  const rank = LEADERBOARD.find((e) => e.isYou)?.rank ?? 4;
  const joinDate = new Date(profile.joinedAt).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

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
      </motion.div>
    </div>
  );
}
