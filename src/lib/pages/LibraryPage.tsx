'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Search, Play, Clock, Eye, Bookmark } from 'lucide-react';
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

const SUBJECT_CHIPS = ['All', 'Physics', 'Chemistry', 'Math'] as const;
type SubjectFilter = (typeof SUBJECT_CHIPS)[number];

const SUBJECT_COLORS: Record<string, string> = {
  Physics: 'oklch(0.78 0 65)',
  Chemistry: 'oklch(0.72 0 160)',
  Math: 'oklch(0.8 0 300)',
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
/*  VideoCard                                                          */
/* ------------------------------------------------------------------ */

function VideoCard({ v, index = 0 }: { v: VideoItem; index?: number }) {
  const progress = v.duration > 0 ? v.watched / v.duration : 0;
  const subjectColor = SUBJECT_COLORS[v.subject] ?? 'oklch(0.78 0 65)';
  const [bookmarked, setBookmarked] = useState(false);

  return (
    <div
      className="delta-fade-in-up h-full"
      style={{ ['--di' as any]: Math.min(index, 8) }}
    >
    <GlassCard
      className="delta-lit-edge delta-card-press delta-card-hover delta-hover-lift hover:-translate-y-0.5 transition-transform overflow-hidden group cursor-pointer flex flex-col h-full"
    >
      {/* Thumbnail with gradient + pattern */}
      <div
        className="relative h-40 flex items-end p-3 overflow-hidden"
        style={{ background: v.thumbnail }}
      >
        {/* Decorative pattern overlay */}
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 20%, ${tint(subjectColor, 0.4)} 0%, transparent 50%), radial-gradient(circle at 80% 80%, ${tint(subjectColor, 0.3)} 0%, transparent 50%)`,
          }}
        />
        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        {/* Bookmark button */}
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setBookmarked((b) => !b); }}
          className="absolute top-2 right-2 grid place-items-center size-7 rounded-full bg-black/30 backdrop-blur-sm text-white/80 hover:text-white hover:bg-black/50 transition-colors delta-focusable z-10"
          aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark video'}
        >
          <Bookmark className={cn('size-3.5', bookmarked && 'fill-current')} />
        </button>

        {/* Play overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
          <motion.span
            initial={{ scale: 0.8 }}
            whileHover={{ scale: 1 }}
            className="flex items-center justify-center size-14 rounded-full bg-white/25 backdrop-blur-md border border-white/30"
          >
            <Play className="size-6 text-white fill-white ml-0.5" />
          </motion.span>
        </div>

        {/* Bottom row: duration + subject chip */}
        <div className="relative flex items-center gap-2 w-full">
          <span className="flex items-center gap-1 text-[0.65rem] font-mono bg-black/60 text-white px-2 py-0.5 rounded backdrop-blur-sm">
            <Clock className="size-2.5" />
            {fmtDuration(v.duration)}
          </span>
          <span
            className="ml-auto text-[0.6rem] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full backdrop-blur-sm"
            style={{ backgroundColor: tint(subjectColor, 0.9), color: 'oklch(0.16 0 60)' }}
          >
            {v.subject}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-4 space-y-2.5 flex-1 flex flex-col">
        <h3 className="text-sm font-semibold text-foreground line-clamp-2 leading-snug min-h-[2.5rem]">
          {v.title}
        </h3>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="truncate flex-1">{v.instructor}</span>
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

        {/* Progress bar or Not started */}
        <div className="mt-auto pt-2">
          {progress > 0 ? (
            <div className="space-y-1.5">
              <ProgressBar value={progress} height={4} color={subjectColor} />
              <div className="flex items-center justify-between">
                <span className="text-[0.6rem] text-muted-foreground tabular-nums">
                  {fmtDuration(v.watched)} / {fmtDuration(v.duration)}
                </span>
                <span className="text-[0.6rem] font-semibold tabular-nums" style={{ color: subjectColor }}>
                  {Math.round(progress * 100)}%
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-[0.65rem] text-muted-foreground">
                <Clock className="size-2.5" /> Not started
              </span>
              <span className="flex items-center gap-1 text-[0.65rem] text-muted-foreground">
                <Eye className="size-2.5" /> {((v.id.charCodeAt(1) * 137) % 9000 + 1000).toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>
    </GlassCard>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  LibraryPage                                                        */
/* ------------------------------------------------------------------ */

export function LibraryPage() {
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('All');
  const [search, setSearch] = useState('');

  const filteredVideos = useMemo(() => {
    let list: VideoItem[] = VIDEOS;
    if (subjectFilter !== 'All') list = list.filter((v) => v.subject === subjectFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((v) =>
        v.title.toLowerCase().includes(q) ||
        v.instructor.toLowerCase().includes(q)
      );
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
            subtitle={`${VIDEOS.length} video lessons and lectures`}
            icon={<BookOpen className="size-5" />}
            right={
              // R10-D — prominent total-resource-count badge in the header,
              // styled with `.delta-gradient-text` (primary→foreground clip).
              // R11-C — `.delta-underline-grow` adds a hover-grow underline
              // beneath the count for a subtle interactive cue.
              <span className="text-2xl font-bold tabular-nums delta-gradient-text delta-underline-grow">
                {VIDEOS.length}
              </span>
            }
          />
        </motion.div>

        {/* ── Filters ────────────────────────────── */}
        {/* R11-C — decorative shine-line divider between the page header and
            the filter bar. (The existing `.delta-divider-glow` between the
            filter bar and the video grid is preserved below.) */}
        <div className="delta-shine-line" aria-hidden="true" />
        <motion.div variants={itemVariants} className="flex items-center gap-3 flex-wrap">
          <div className="flex flex-wrap gap-1.5">
            {SUBJECT_CHIPS.map((s) => (
              <GhostButton
                key={s}
                active={subjectFilter === s}
                onClick={() => setSubjectFilter(s)}
                className="text-xs"
              >
                {s !== 'All' && (
                  <span
                    className="size-1.5 rounded-full"
                    style={{ background: SUBJECT_COLORS[s] }}
                  />
                )}
                {s}
              </GhostButton>
            ))}
          </div>
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search videos or instructors..."
              className="delta-focusable w-full bg-white/5 border border-border rounded-xl pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/40 transition-colors"
            />
          </div>
        </motion.div>

        {/* R10-D — glowing primary divider between the filter controls and
            the resource grid. Only rendered when there are videos to show. */}
        {filteredVideos.length > 0 && (
          <div className="delta-divider-glow" aria-hidden="true" />
        )}

        {/* ── Video grid ─────────────────────────── */}
        {filteredVideos.length === 0 ? (
          <motion.div variants={itemVariants}>
            <EmptyState
              title="No videos found"
              hint="Try adjusting your filters or search terms — or clear them to see everything."
              icon={<BookOpen className="size-5" />}
              cta={
                <GhostButton
                  className="text-xs gap-1.5"
                  onClick={() => { setSubjectFilter('All'); setSearch(''); }}
                >
                  Clear filters
                </GhostButton>
              }
            />
          </motion.div>
        ) : (
          <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredVideos.map((v, i) => (
              <VideoCard key={v.id} v={v} index={i} />
            ))}
            {/* "More on the way" teaser — uses `.delta-skeleton` for
                shimmering placeholder bars (R8-A loading-row consumer). */}
            <GlassCard className="delta-lit-edge p-4 flex flex-col gap-3 opacity-70">
              <div className="delta-skeleton h-32 rounded-xl" />
              <div className="delta-skeleton h-3 w-3/4 rounded-full" />
              <div className="delta-skeleton h-2.5 w-1/2 rounded-full" />
              <p className="text-[0.65rem] text-muted-foreground italic mt-auto">More lessons on the way…</p>
            </GlassCard>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
