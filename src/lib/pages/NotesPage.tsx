'use client';

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Pin,
  PinOff,
  Trash2,
  Search,
  StickyNote,
  FileText,
  Check,
  Loader2,
  Menu,
} from 'lucide-react';
import { useDelta, type Note } from '@/lib/store/delta';
import { cn, uid } from '@/lib/delta-utils';
import {
  GlassCard,
  SectionTitle,
  GhostButton,
  PrimaryButton,
  Badge,
  EmptyState,
  IconButton,
} from '@/lib/delta-ui';
import { renderMarkdown } from '@/lib/markdown';
import { fmtRelative } from '@/lib/data/seed';
import { Time } from '@/components/Time';
import { useAnimatedNumber } from '@/hooks/use-animated-number';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const TAG_CHIPS = ['All', 'Physics', 'Chemistry', 'Math', 'General'];

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

/* ------------------------------------------------------------------ */
/*  NoteEditor — separate component keyed on activeNoteId              */
/*  so it resets local state when the active note changes              */
/* ------------------------------------------------------------------ */

function NoteEditor({ note }: { note: Note }) {
  const { upsertNote, deleteNote } = useDelta();

  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.body);
  const [tag, setTag] = useState(note.tag);
  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
  const charCount = body.length;
  // 200 wpm is the standard reading-speed estimate for prose.
  const readingTime = Math.max(1, Math.round(wordCount / 200));
  // Smoothly animate the word count whenever it changes (count-up).
  const animatedWordCount = useAnimatedNumber(wordCount, 400);

  // Save status: 'idle' | 'saving' | 'saved'
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Re-render every 5s so the "Saved · X ago" relative-time string stays
  // fresh after the user stops typing (fmtRelative is computed at render).
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 5000);
    return () => clearInterval(id);
  }, []);

  const commitEdit = useCallback(
    (patch: Partial<Note>) => {
      setSaveStatus('saving');
      upsertNote({
        ...note,
        title: patch.title ?? title,
        body: patch.body ?? body,
        tag: patch.tag ?? tag,
        updatedAt: Date.now(),
        ...(patch.pinned !== undefined ? { pinned: patch.pinned } : {}),
      });
      // Flip to "saved" after a short delay to give visual feedback
      if (savedTimer.current) clearTimeout(savedTimer.current);
      savedTimer.current = setTimeout(() => setSaveStatus('saved'), 500);
    },
    [note, title, body, tag, upsertNote],
  );

  useEffect(() => () => {
    if (savedTimer.current) clearTimeout(savedTimer.current);
  }, []);

  return (
    <>
      <GlassCard className="p-4 space-y-3">
        {/* Title */}
        <input
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            commitEdit({ title: e.target.value });
          }}
          className="delta-focusable w-full bg-transparent text-lg font-semibold text-foreground outline-none placeholder:text-muted-foreground"
          placeholder="Note title..."
        />

        {/* Tag selector + actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {TAG_CHIPS.filter((t) => t !== 'All').map((t) => (
            <GhostButton
              key={t}
              active={tag === t}
              onClick={() => {
                setTag(t);
                commitEdit({ tag: t });
              }}
              className="text-xs"
            >
              {t}
            </GhostButton>
          ))}
          <div className="flex-1" />
          <IconButton
            label={note.pinned ? 'Unpin' : 'Pin'}
            size={7}
            onClick={() => commitEdit({ pinned: !note.pinned })}
          >
            {note.pinned ? (
              <PinOff className="size-3.5" />
            ) : (
              <Pin className="size-3.5" />
            )}
          </IconButton>
          <IconButton
            label="Delete note"
            size={7}
            onClick={() => deleteNote(note.id)}
          >
            <Trash2 className="size-3.5" />
          </IconButton>
        </div>

        {/* Markdown textarea */}
        <textarea
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            commitEdit({ body: e.target.value });
          }}
          placeholder="Write in markdown..."
          rows={14}
          className="delta-focusable w-full bg-white/5 border border-border rounded-xl px-3 py-2 text-sm text-foreground font-mono placeholder:text-muted-foreground resize-y outline-none focus:border-primary/50"
        />

        {/* Stats bar — live word/char/reading-time + last-saved indicator */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground pt-2 border-t border-border/50">
          <span className="tabular-nums">
            {Math.round(animatedWordCount)} words
          </span>
          <span aria-hidden="true" className="opacity-50">·</span>
          <span className="tabular-nums">{charCount} chars</span>
          <span aria-hidden="true" className="opacity-50">·</span>
          <span className="tabular-nums whitespace-nowrap">{readingTime} min read</span>
          <span aria-hidden="true" className="opacity-50">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums whitespace-nowrap">
            {saveStatus === 'saving' ? (
              <>
                <Loader2 className="size-2.5 animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <Check className="size-2.5 text-success" />
                Saved · {fmtRelative(note.updatedAt)}
              </>
            )}
          </span>
        </div>
      </GlassCard>

      {/* Live preview */}
      <GlassCard className="p-4 flex-1 overflow-y-auto scroll-thin">
        <p className="text-[0.65rem] text-muted-foreground uppercase tracking-wider mb-3">
          Preview
        </p>
        <div
          className="delta-prose"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(body) }}
        />
      </GlassCard>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Note list item                                                     */
/* ------------------------------------------------------------------ */

function NoteListItem({
  note,
  active,
  onClick,
}: {
  note: Note;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'delta-focusable w-full text-left p-3 rounded-xl transition-colors',
        active ? 'glass-strong' : 'hover:bg-white/5',
      )}
    >
      <div className="flex items-center gap-2">
        {note.pinned && <Pin className="size-2.5 text-primary shrink-0" />}
        <p className="text-sm font-medium text-foreground truncate">{note.title}</p>
      </div>
      <div className="flex items-center gap-2 mt-1">
        <Badge variant="default" size="sm">{note.tag}</Badge>
        <span className="text-[0.65rem] text-muted-foreground"><Time ts={note.updatedAt} format={fmtRelative} /></span>
      </div>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  NotesPage                                                          */
/* ------------------------------------------------------------------ */

export function NotesPage() {
  const store = useDelta();
  const { notes, activeNoteId, setActiveNote, upsertNote, deleteNote } = store;

  const [tagFilter, setTagFilter] = useState('All');
  const [search, setSearch] = useState('');
  // Mobile drawer: mirrors DoubtsPage. Sidebar takes full width when visible on mobile,
  // hidden when a note is selected so the editor pane takes over.
  const [mobileSidebar, setMobileSidebar] = useState(true);

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? null;

  // Filtered notes
  const filteredNotes = useMemo(() => {
    let list = notes;
    if (tagFilter !== 'All') list = list.filter((n) => n.tag === tagFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q),
      );
    }
    // Pinned first
    return [...list].sort((a, b) => (a.pinned === b.pinned ? 0 : a.pinned ? -1 : 1));
  }, [notes, tagFilter, search]);

  // Pinned / all split
  const pinnedNotes = filteredNotes.filter((n) => n.pinned);
  const otherNotes = filteredNotes.filter((n) => !n.pinned);

  // Create new note
  const handleCreate = useCallback(() => {
    const id = uid('n');
    upsertNote({
      id,
      title: 'Untitled note',
      body: '',
      tag: 'General',
      updatedAt: Date.now(),
      pinned: false,
    });
    setActiveNote(id);
    setMobileSidebar(false);
  }, [upsertNote, setActiveNote]);

  return (
    <div className="min-h-full px-4 sm:px-6 lg:px-8 pt-6 pb-16 max-w-7xl mx-auto">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-4"
      >
        {/* ── Page header ────────────────────────── */}
        <motion.div variants={itemVariants}>
          <SectionTitle
            title="Notes"
            subtitle="Your markdown notebook"
            icon={<StickyNote className="size-5" />}
            right={
              <PrimaryButton className="gap-2" onClick={handleCreate}>
                <Plus className="size-4" /> New note
              </PrimaryButton>
            }
          />
        </motion.div>

        {/* ── Three-pane layout ──────────────────── */}
        <motion.div variants={itemVariants} className="flex gap-4 h-[calc(100vh-12rem)]">
          {/* ── Sidebar: note list ──────────────── */}
          {/* Mobile: drawer. Desktop: always visible. */}
          <div
            className={cn(
              'shrink-0 w-full md:w-64 flex flex-col gap-3 overflow-hidden',
              mobileSidebar ? 'flex' : 'hidden md:flex',
            )}
          >
            {/* Tag filter */}
            <div className="flex flex-wrap gap-1.5">
              {TAG_CHIPS.map((t) => (
                <GhostButton
                  key={t}
                  active={tagFilter === t}
                  onClick={() => setTagFilter(t)}
                  className="text-xs"
                >
                  {t}
                </GhostButton>
              ))}
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes..."
                className="delta-focusable w-full bg-white/5 border border-border rounded-xl pl-8 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none"
              />
            </div>

            {/* Pinned section */}
            <div className="flex-1 overflow-y-auto scroll-thin space-y-2">
              {pinnedNotes.length > 0 && (
                <div>
                  <p className="text-[0.65rem] text-muted-foreground uppercase tracking-wider px-1 mb-1.5 flex items-center gap-1">
                    <Pin className="size-2.5" /> Pinned
                  </p>
                  {pinnedNotes.map((n) => (
                    <NoteListItem
                      key={n.id}
                      note={n}
                      active={n.id === activeNoteId}
                      onClick={() => {
                        setActiveNote(n.id);
                        setMobileSidebar(false);
                      }}
                    />
                  ))}
                </div>
              )}
              {otherNotes.length > 0 && (
                <div>
                  {pinnedNotes.length > 0 && (
                    <p className="text-[0.65rem] text-muted-foreground uppercase tracking-wider px-1 mb-1.5">
                      All notes
                    </p>
                  )}
                  {otherNotes.map((n) => (
                    <NoteListItem
                      key={n.id}
                      note={n}
                      active={n.id === activeNoteId}
                      onClick={() => {
                        setActiveNote(n.id);
                        setMobileSidebar(false);
                      }}
                    />
                  ))}
                </div>
              )}
              {filteredNotes.length === 0 && (
                <EmptyState
                  title="No notes found"
                  hint="Create a new note or adjust your filters"
                  icon={<FileText className="size-5" />}
                />
              )}
            </div>
          </div>

          {/* ── Editor + Preview ────────────────── */}
          <div className="flex-1 flex flex-col gap-3 min-w-0">
            {/* Mobile sidebar toggle — mirrors DoubtsPage header hamburger */}
            <div className="md:hidden flex items-center gap-2">
              <IconButton
                label="Toggle sidebar"
                size={8}
                onClick={() => setMobileSidebar(!mobileSidebar)}
              >
                <Menu className="size-4" />
              </IconButton>
              {activeNote && (
                <p className="text-sm font-semibold text-foreground truncate">
                  {activeNote.title}
                </p>
              )}
            </div>

            {activeNote ? (
              <NoteEditor key={activeNote.id} note={activeNote} />
            ) : (
              <EmptyState
                title="No note selected"
                hint="Select a note from the sidebar or create a new one"
                icon={<StickyNote className="size-5" />}
                cta={
                  <PrimaryButton className="gap-2" onClick={handleCreate}>
                    <Plus className="size-4" /> Create note
                  </PrimaryButton>
                }
              />
            )}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
