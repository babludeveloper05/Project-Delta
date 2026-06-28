'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Send,
  Trash2,
  Pencil,
  X,
  Menu,
  MessageCircle,
  AlertTriangle,
  Search,
} from 'lucide-react';
import { useDelta, type DoubtThread, type DoubtMessage } from '@/lib/store/delta';
import { cn, uid, tint } from '@/lib/delta-utils';
import {
  GlassCard,
  SectionTitle,
  GhostButton,
  PrimaryButton,
  Badge,
  Avatar,
  EmptyState,
  IconButton,
} from '@/lib/delta-ui';
import { renderMarkdown } from '@/lib/markdown';
import { askDoubt } from '@/lib/features/doubts/doubts.service';
import { fmtRelative } from '@/lib/data/seed';
import { Time } from '@/components/Time';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const SUBJECT_CHIPS = ['All', 'Physics', 'Chemistry', 'Math', 'General'];

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

/* ------------------------------------------------------------------ */
/*  Typing dots animation                                              */
/* ------------------------------------------------------------------ */

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1 px-2">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-1.5 rounded-full bg-primary/60"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  DoubtsPage                                                         */
/* ------------------------------------------------------------------ */

export function DoubtsPage() {
  const store = useDelta();
  const {
    doubtThreads,
    activeDoubtId,
    demoMode,
    setActiveDoubt,
    newDoubtThread,
    appendDoubtMessage,
    updateDoubtMessage,
    deleteDoubtThread,
  } = store;

  const [subjectFilter, setSubjectFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [composerText, setComposerText] = useState('');
  const [composerSubject, setComposerSubject] = useState('General');
  const [editingTitle, setEditingTitle] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [mobileSidebar, setMobileSidebar] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeThread = doubtThreads.find((t) => t.id === activeDoubtId) ?? null;

  // Filter threads — by subject AND search query (title + message content)
  const filteredThreads = (() => {
    let list = subjectFilter === 'All'
      ? doubtThreads
      : doubtThreads.filter((t) => t.subject === subjectFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          t.messages.some((m) => m.content.toLowerCase().includes(q)),
      );
    }
    return list;
  })();

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length]);

  // ── Handlers ───────────────────────────────────────

  const handleCreateThread = useCallback(() => {
    const id = newDoubtThread(composerSubject || 'General');
    setComposerText('');
    setMobileSidebar(false);
    void id;
  }, [newDoubtThread, composerSubject]);

  const handleSend = useCallback(async () => {
    if (!composerText.trim() || !activeDoubtId || sending) return;

    const pendingId = uid('m');
    const userMsg: DoubtMessage = {
      id: uid('m'),
      role: 'user',
      content: composerText.trim(),
      subject: composerSubject,
      createdAt: Date.now(),
    };

    const pendingMsg: DoubtMessage = {
      id: pendingId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
      pending: true,
    };

    appendDoubtMessage(activeDoubtId, userMsg);
    appendDoubtMessage(activeDoubtId, pendingMsg);
    setComposerText('');
    setSending(true);

    try {
      const history = activeThread
        ? activeThread.messages.map((m) => ({ role: m.role, content: m.content }))
        : [];
      await askDoubt(activeDoubtId, pendingId, {
        question: userMsg.content,
        subject: composerSubject,
        history,
      });
    } catch {
      updateDoubtMessage(activeDoubtId, pendingId, {
        content: '⚠️ Something went wrong. Please try again.',
        pending: false,
      });
    } finally {
      setSending(false);
    }
  }, [composerText, activeDoubtId, activeThread, composerSubject, sending, appendDoubtMessage, updateDoubtMessage]);

  const handleDeleteThread = useCallback(
    (id: string) => {
      deleteDoubtThread(id);
    },
    [deleteDoubtThread],
  );

  const handleTitleSave = useCallback(
    (threadId: string) => {
      if (titleDraft.trim()) {
        // Store doesn't expose updateThreadTitle, so we just exit edit mode
        setEditingTitle(null);
      }
    },
    [titleDraft],
  );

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
            title="Doubts"
            subtitle="AI-powered tutoring — ask anything"
            icon={<MessageCircle className="size-5" />}
          />
        </motion.div>

        {/* ── Demo mode banner ───────────────────── */}
        {demoMode && (
          <motion.div variants={itemVariants}>
            <GlassCard className="flex items-center gap-3 p-3 border border-warning/30">
              <AlertTriangle className="size-4 text-warning shrink-0" />
              <p className="text-xs text-muted-foreground">
                Running in demo mode — AI backend is not connected. Responses are simulated.
              </p>
            </GlassCard>
          </motion.div>
        )}

        {/* ── Three-pane layout ──────────────────── */}
        <motion.div variants={itemVariants} className="flex gap-4 h-[calc(100vh-12rem)]">
          {/* ── Left sidebar: thread list ────────── */}
          {/* Mobile: drawer. Desktop: always visible. */}
          <div
            className={cn(
              'shrink-0 w-full md:w-72 flex flex-col gap-3 overflow-hidden',
              'md:flex',
              mobileSidebar ? 'flex' : 'hidden md:flex',
            )}
          >
            {/* Subject filter chips */}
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

            {/* New thread button */}
            <PrimaryButton className="w-full gap-2" onClick={handleCreateThread}>
              <Plus className="size-4" /> New thread
            </PrimaryButton>

            {/* Search box */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search doubts..."
                className="delta-focusable w-full bg-white/5 border border-border rounded-xl pl-8 pr-7 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/50"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>

            {/* Thread list */}
            <div className="flex-1 overflow-y-auto scroll-thin space-y-2">
              {filteredThreads.length === 0 && (
                <EmptyState
                  title="No threads yet"
                  hint="Create a new doubt thread to get started"
                  icon={<MessageCircle className="size-5" />}
                />
              )}
              {filteredThreads.map((thread) => (
                <div
                  key={thread.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setActiveDoubt(thread.id);
                    setMobileSidebar(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveDoubt(thread.id);
                      setMobileSidebar(false);
                    }
                  }}
                  className={cn(
                    'delta-focusable group w-full text-left p-3 rounded-xl transition-all duration-150 cursor-pointer',
                    'outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                    activeDoubtId === thread.id
                      ? 'glass-strong ring-1 ring-primary/20'
                      : 'hover:bg-white/5 hover:translate-x-0.5',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-foreground line-clamp-2 flex-1">
                      {thread.title}
                    </p>
                    {/* Delete button — separate from the card click target to avoid nested <button> */}
                    <IconButton
                      label="Delete thread"
                      size={7}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteThread(thread.id);
                      }}
                    >
                      <Trash2 className="size-3" />
                    </IconButton>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <Badge variant="default" size="sm">{thread.subject}</Badge>
                    <span className="text-[0.65rem] text-muted-foreground">
                      {thread.messages.length} msg · <Time ts={thread.createdAt} format={fmtRelative} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Center: message thread ───────────── */}
          <div className="flex-1 flex flex-col gap-3 min-w-0">
            {/* Thread header */}
            <GlassCard className="flex items-center gap-3 px-4 py-3">
              {/* Mobile menu toggle */}
              <IconButton
                label="Toggle sidebar"
                size={8}
                className="md:hidden"
                onClick={() => setMobileSidebar(!mobileSidebar)}
              >
                <Menu className="size-4" />
              </IconButton>

              {activeThread ? (
                <div className="flex-1 min-w-0 flex items-center gap-2">
                  {editingTitle === activeThread.id ? (
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="text"
                        value={titleDraft}
                        onChange={(e) => setTitleDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleTitleSave(activeThread.id);
                          if (e.key === 'Escape') setEditingTitle(null);
                        }}
                        className="flex-1 bg-transparent text-sm text-foreground border-b border-primary outline-none"
                        autoFocus
                      />
                      <IconButton
                        label="Save title"
                        size={7}
                        onClick={() => handleTitleSave(activeThread.id)}
                      >
                        <Pencil className="size-3" />
                      </IconButton>
                      <IconButton
                        label="Cancel"
                        size={7}
                        onClick={() => setEditingTitle(null)}
                      >
                        <X className="size-3" />
                      </IconButton>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-foreground truncate flex-1">
                        {activeThread.title}
                      </p>
                      <IconButton
                        label="Edit title"
                        size={7}
                        onClick={() => {
                          setTitleDraft(activeThread.title);
                          setEditingTitle(activeThread.id);
                        }}
                      >
                        <Pencil className="size-3" />
                      </IconButton>
                    </>
                  )}
                  <Badge variant="default" size="sm">{activeThread.subject}</Badge>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Select a thread</p>
              )}
            </GlassCard>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto scroll-thin space-y-3 px-1">
              {!activeThread && (
                <EmptyState
                  title="No thread selected"
                  hint="Choose a thread from the sidebar or create a new one"
                  icon={<MessageCircle className="size-5" />}
                />
              )}
              {activeThread?.messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className={cn(
                    'flex',
                    msg.role === 'user' ? 'justify-end' : 'justify-start',
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3',
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground rounded-br-md'
                        : 'glass rounded-bl-md',
                    )}
                  >
                    {msg.role === 'assistant' && msg.subject && (
                      <Badge variant="default" size="sm" className="mb-2">{msg.subject}</Badge>
                    )}
                    {msg.pending ? (
                      <TypingDots />
                    ) : (
                      <div
                        className={cn(
                          'text-sm leading-relaxed',
                          msg.role === 'user' ? '' : 'delta-prose prose-sm',
                        )}
                        {...(msg.role === 'assistant'
                          ? { dangerouslySetInnerHTML: { __html: renderMarkdown(msg.content) } }
                          : {})}
                      >
                        {msg.role === 'user' ? msg.content : undefined}
                      </div>
                    )}
                    {msg.demo && (
                      <p className="text-[0.65rem] text-warning mt-2 italic">Demo response</p>
                    )}
                  </div>
                </motion.div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            {activeThread && (
              <GlassCard className="p-3 space-y-3">
                {/* Subject chips */}
                <div className="flex flex-wrap gap-1.5">
                  {SUBJECT_CHIPS.filter((s) => s !== 'All').map((s) => (
                    <GhostButton
                      key={s}
                      active={composerSubject === s}
                      onClick={() => setComposerSubject(s)}
                      className="text-xs"
                    >
                      {s}
                    </GhostButton>
                  ))}
                </div>

                {/* Textarea + send */}
                <div className="flex items-end gap-2">
                  <textarea
                    ref={textareaRef}
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSend();
                      }
                    }}
                    placeholder="Ask your doubt..."
                    rows={2}
                    className="delta-focusable flex-1 bg-white/5 border border-border rounded-xl px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground resize-none outline-none focus:border-primary/50"
                  />
                  <IconButton
                    label="Send message"
                    size={10}
                    disabled={!composerText.trim() || sending}
                    onClick={() => void handleSend()}
                  >
                    <Send className="size-4" />
                  </IconButton>
                </div>
              </GlassCard>
            )}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
