'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Search, Play, Clock } from 'lucide-react';
import { VIDEOS, fmtDuration, type VideoItem } from '@/lib/data/seed';
import { cn, tint } from '@/lib/delta-utils';
import {
  GlassCard,
  SectionTitle,
  Badge,
  ProgressBar,
  GhostButton,
  EmptyState,
} from '@/lib/delta-ui';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const SUBJECT_CHIPS = ['All', 'Physics', 'Chemistry', 'Math'];

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

/* ------------------------------------------------------------------ */
/*  LibraryPage                                                        */
/* ------------------------------------------------------------------ */

export function LibraryPage() {
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filteredVideos = useMemo(() => {
    let list: VideoItem[] = VIDEOS;
    if (subjectFilter !== 'All') list = list.filter((v) => v.subject === subjectFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((v) => v.title.toLowerCase().includes(q));
    }
    return list;
  }, [subjectFilter, search]);

  return (
    <div className="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-6"
      >
        {/* ── Page header ────────────────────────── */}
        <motion.div variants={itemVariants}>
          <SectionTitle
            title="Library"
            subtitle="Video lessons and lectures"
            icon={<BookOpen className="size-5" />}
          />
        </motion.div>

        {/* ── Filters ────────────────────────────── */}
        <motion.div variants={itemVariants} className="flex items-center gap-3 flex-wrap">
          <div className="flex flex-wrap gap-1.5">
            {SUBJECT_CHIPS.map((s) => (
              <GhostButton
                key={s}
                active={subjectFilter === s}
                onClick={() => setSubjectFilter(s)}
                className="text-xs"
              >
                {s}
              </GhostButton>
            ))}
          </div>
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search videos..."
              className="delta-focusable w-full bg-white/5 border border-border rounded-xl pl-8 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none"
            />
          </div>
        </motion.div>

        {/* ── Video grid ─────────────────────────── */}
        {filteredVideos.length === 0 ? (
          <motion.div variants={itemVariants}>
            <EmptyState
              title="No videos found"
              hint="Try adjusting your filters"
              icon={<BookOpen className="size-5" />}
            />
          </motion.div>
        ) : (
          <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredVideos.map((v) => {
              const progress = v.duration > 0 ? v.watched / v.duration : 0;
              const subjectColor =
                v.subject === 'Physics' ? 'oklch(0.78 0 65)' :
                v.subject === 'Chemistry' ? 'oklch(0.72 0 160)' :
                'oklch(0.8 0 300)';

              return (
                <GlassCard
                  key={v.id}
                  hover
                  className="overflow-hidden group cursor-pointer"
                >
                  {/* Thumbnail */}
                  <div
                    className="relative h-36 flex items-end p-3 transition-transform duration-300 group-hover:scale-[1.02]"
                    style={{ background: v.thumbnail }}
                  >
                    {/* Play overlay */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                      <span className="flex items-center justify-center size-12 rounded-full bg-white/20 backdrop-blur-sm">
                        <Play className="size-5 text-white fill-white" />
                      </span>
                    </div>

                    {/* Duration badge */}
                    <span className="text-[0.65rem] font-mono bg-black/50 text-white px-1.5 py-0.5 rounded">
                      {fmtDuration(v.duration)}
                    </span>

                    {/* Subject chip */}
                    <span
                      className="ml-auto text-[0.6rem] font-medium px-1.5 py-0.5 rounded-full"
                      style={{ backgroundColor: tint(subjectColor, 0.8), color: 'white' }}
                    >
                      {v.subject}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="p-3 space-y-2">
                    <h3 className="text-sm font-medium text-foreground line-clamp-2 leading-snug">
                      {v.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{v.instructor}</span>
                      <span className="text-muted-foreground/60">·</span>
                      <Badge
                        variant={
                          v.difficulty === 'Advanced' ? 'danger' :
                          v.difficulty === 'Intermediate' ? 'warning' : 'success'
                        }
                        size="sm"
                      >
                        {v.difficulty}
                      </Badge>
                    </div>

                    {/* Progress bar */}
                    {progress > 0 && (
                      <div className="space-y-1">
                        <ProgressBar value={progress} height={3} />
                        <div className="flex items-center justify-between">
                          <span className="text-[0.6rem] text-muted-foreground">
                            {fmtDuration(v.watched)} / {fmtDuration(v.duration)}
                          </span>
                          <span className="text-[0.6rem] text-muted-foreground">
                            {Math.round(progress * 100)}%
                          </span>
                        </div>
                      </div>
                    )}

                    {progress === 0 && (
                      <div className="flex items-center gap-1 text-[0.6rem] text-muted-foreground">
                        <Clock className="size-2.5" /> Not started
                      </div>
                    )}
                  </div>
                </GlassCard>
              );
            })}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
