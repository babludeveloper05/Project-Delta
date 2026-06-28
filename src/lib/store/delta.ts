import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { uid, computeSm2Schedule, dateKey, type Sm2Schedule } from '@/lib/delta-utils';

/**
 * Round 7 — onboarding → personalized seed.
 * When a user finishes onboarding, a few exam-specific starter goals and a
 * starter note are appended to the store. This makes the first-run feel
 * personalized: a JEE Main aspirant sees Main-specific goals, a NEET
 * aspirant sees Biology goals, etc. The seeds are intentionally short and
 * actionable — they are starting points, not full study plans.
 */
const EXAM_ONBOARDING_SEED: Record<string, { goals: string[]; note: { title: string; body: string } }> = {
  'JEE Main 2026': {
    goals: [
      'Complete NCERT Physics Class 11 chapters',
      'Solve 50 previous-year JEE Main problems',
      'Memorize key Physics formula sheet',
      'Revise Chemistry reaction map weekly',
    ],
    note: {
      title: 'JEE Main — Starter Plan',
      body: '# JEE Main 2026 — Starter Plan\n\n## Priority areas\n- **Physics**: Mechanics, Rotational Motion, Thermodynamics\n- **Chemistry**: Physical chemistry formulas, Organic reaction map\n- **Math**: Calculus, Coordinate Geometry, Probability\n\n## Daily rhythm\n- 2h focused study per subject\n- 30min flashcard review\n- 1 mock problem set\n\n## Weekly\n- 1 full mock test (Sunday morning)\n- Review mistakes on Monday',
    },
  },
  'JEE Advanced 2026': {
    goals: [
      'Master Rotational Dynamics (Advanced level)',
      'Solve 30 previous-year JEE Advanced problems',
      'Build organic reaction mechanism map',
      'Practice multi-concept Math problems daily',
    ],
    note: {
      title: 'JEE Advanced — Starter Plan',
      body: '# JEE Advanced 2026 — Starter Plan\n\n## Priority areas\n- **Physics**: Rotational dynamics, EM induction, Modern Physics\n- **Chemistry**: Organic mechanisms, Coordination compounds\n- **Math**: Calculus (definite integrals), Probability, 3D geometry\n\n## Daily rhythm\n- 3h deep-work blocks (1 per subject)\n- 45min Advanced-level problem solving\n- 15min flashcard review\n\n## Weekly\n- 1 full Advanced mock (Sunday)\n- Error log review (Saturday)',
    },
  },
  'NEET 2026': {
    goals: [
      'Read NCERT Biology line-by-line (Class 11 + 12)',
      'Practice 100 Biology MCQs per week',
      'Master Genetics & Evolution diagrams',
      'Revise Physics formulas daily',
    ],
    note: {
      title: 'NEET 2026 — Starter Plan',
      body: '# NEET 2026 — Starter Plan\n\n## Priority areas\n- **Biology** (50% weight): NCERT line-by-line, diagrams, terminology\n- **Physics**: Formulas, numerical practice\n- **Chemistry**: Organic reactions, periodic trends\n\n## Daily rhythm\n- 3h Biology (NCERT + MCQs)\n- 1.5h Physics numericals\n- 1.5h Chemistry\n\n## Weekly\n- 1 full NEET mock (Sunday)\n- Biology diagram revision (Wednesday)',
    },
  },
  'CBSE Class 12 2026': {
    goals: [
      'Complete NCERT exercises for all subjects',
      'Prepare board-style long-answer notes',
      'Revise sample papers (last 5 years)',
      'Practice diagram-based questions',
    ],
    note: {
      title: 'CBSE Class 12 — Starter Plan',
      body: '# CBSE Class 12 2026 — Starter Plan\n\n## Priority areas\n- **Physics**: Derivations + numerical practice\n- **Chemistry**: NCERT intext + named reactions\n- **Math**: NCERT exemplar + previous-year papers\n\n## Daily rhythm\n- 2h per subject (NCERT + notes)\n- 30min sample-paper practice\n\n## Weekly\n- 1 full mock (Saturday)\n- Note revision (Sunday morning)',
    },
  },
  default: {
    goals: ['Set up your weekly study goals', 'Complete your first focus session', 'Try the AI doubt solver'],
    note: {
      title: 'Welcome — Starter Plan',
      body: '# Welcome to Project Delta\n\n## Quick start\n- Use the **Study Timer** on the dashboard for focused sessions\n- Ask the **AI tutor** any subject question\n- Track your **weekly goals** and review **flashcards**\n\n## Tips\n- Consistency beats intensity. 25min daily > 5h once a week.\n- Spaced repetition: review flashcards before they\'re due.\n- Don\'t be afraid to ask "dumb" doubts — that\'s how you learn.',
    },
  },
};

export type TabId =
  | 'home' | 'syllabus' | 'library' | 'live' | 'notes' | 'doubts'
  | 'tests' | 'analytics' | 'leaderboard' | 'achievements' | 'profile' | 'settings';

export type ThemeMode = 'dark' | 'light' | 'system';

export interface DashboardWidget {
  id: string;
  type: 'streak' | 'todayPlan' | 'recentActivity' | 'quickStats' | 'subjectFocus' | 'weeklyGoal' | 'motivation' | 'upcoming' | 'focusChart' | 'goalTracker' | 'flashcardReview' | 'weeklySchedule' | 'subjectMastery' | 'studyCalendar';
  title: string;
  x: number; y: number; w: number; h: number; z: number;
}

export interface DoubtMessage { id: string; role: 'user' | 'assistant'; content: string; createdAt: number; subject?: string; pending?: boolean; demo?: boolean; }
export interface DoubtThread { id: string; title: string; subject: string; messages: DoubtMessage[]; createdAt: number; }
export interface Note { id: string; title: string; body: string; tag: string; updatedAt: number; pinned: boolean; }
export interface Profile { name: string; handle: string; bio: string; exam: string; avatarColor: string; joinedAt: number; }
export interface QuizAttempt { quizId: string; score: number; total: number; takenAt: number; }
export interface StudySession { id: string; preset: string; minutes: number; completedAt: number; }
export interface Goal { id: string; label: string; done: boolean; }
export interface FlashcardProgress { reviewedCardIds: string[]; got: number; missed: number; lastReviewedAt: number | null; }
/**
 * Per-deck flashcard progress, keyed by deck id. Round 7 promoted the
 * single-deck `flashcardProgress` field to a record so each deck (Physics,
 * Chemistry, Math, Mixed) tracks its own got/missed/reviewed-card-ids.
 * The persist migrate() (v1 → v2) moves any prior single-deck data into
 * the `deck-mixed` slot for continuity.
 */
export type FlashcardDeckProgress = Record<string, FlashcardProgress>;

export const TAB_ORDER: TabId[] = ['home','syllabus','library','live','notes','doubts','tests','analytics','leaderboard','achievements','profile','settings'];

export const ALL_TAB_LABELS: Record<TabId, string> = {
  home:'Home', syllabus:'Syllabus', library:'Library', live:'Live', notes:'Notes', doubts:'Doubts',
  tests:'Tests', analytics:'Analytics', leaderboard:'Ranks', achievements:'Wins', profile:'Profile', settings:'Settings'
};

interface DeltaState {
  activeTab: TabId; direction: 1 | -1; spotlightOpen: boolean; theme: ThemeMode;
  profile: Profile; enabledTabs: TabId[]; widgets: DashboardWidget[];
  doubtThreads: DoubtThread[]; activeDoubtId: string | null;
  notes: Note[]; activeNoteId: string | null;
  quizAttempts: QuizAttempt[]; streak: number; xp: number;
  studySessions: StudySession[]; // persisted — completed pomodoro sessions
  goals: Goal[]; // persisted — GoalTracker widget state
  flashcardDeckProgress: FlashcardDeckProgress; // persisted — Round 7 multi-deck progress
  flashcardSchedules: Record<string, Sm2Schedule>; // persisted — Round 8 SM-2 per-card schedule
  /**
   * Round 10 (R10-C) — per-day study minutes, keyed by 'YYYY-MM-DD'.
   * Single source of truth for the Profile heatmap and the StudyCalendar
   * widget. Written by `recordStudySession` (real session minutes) and
   * `recordQuizAttempt` (5 min per attempt — quizzes count as study time).
   * Replaces the synthetic 120-day activity pattern previously generated
   * inline in HomePage/ProfilePage.
   */
  studyDays: Record<string, number>; // persisted — R10-C per-day study minutes
  onboarded: boolean; demoMode: boolean;
  setTab: (t: TabId) => void;
  cycleTab: (d: number) => void;
  setSpotlight: (open: boolean) => void;
  setTheme: (t: ThemeMode) => void;
  setProfile: (p: Partial<Profile>) => void;
  setEnabledTabs: (t: TabId[]) => void;
  setWidgets: (w: DashboardWidget[]) => void;
  setActiveDoubt: (id: string | null) => void;
  newDoubtThread: (subject?: string) => string;
  appendDoubtMessage: (threadId: string, msg: DoubtMessage) => void;
  updateDoubtMessage: (threadId: string, msgId: string, patch: Partial<DoubtMessage>) => void;
  deleteDoubtThread: (id: string) => void;
  setActiveNote: (id: string | null) => void;
  upsertNote: (n: Note) => void;
  deleteNote: (id: string) => void;
  recordQuizAttempt: (a: QuizAttempt) => void;
  recordStudySession: (s: Omit<StudySession, 'id'>) => void;
  toggleGoal: (id: string) => void;
  addGoal: (label: string) => void;
  removeGoal: (id: string) => void;
  recordFlashcardDeckReview: (deckId: string, cardId: string, got: boolean) => void;
  resetAllFlashcardProgress: () => void;
  addXp: (n: number) => void;
  setOnboarded: (v: boolean) => void;
  completeOnboarding: () => void;
  setDemoMode: (v: boolean) => void;
  resetAllData: () => void;
}

export const useDelta = create<DeltaState>()(
  persist(
    (set, get) => ({
  activeTab: 'home', direction: 1, spotlightOpen: false, theme: 'dark' as ThemeMode,
  profile: {
    name: 'Aarav Mehta', handle: '@aarav.learning',
    bio: 'JEE 2026 aspirant. Physics > Chemistry > Math. Currently grinding rotational dynamics.',
    exam: 'JEE Advanced 2026', avatarColor: 'oklch(0.72 0 35)', joinedAt: Date.now() - 1000*60*60*24*92
  },
  enabledTabs: [...TAB_ORDER],
  widgets: [
    { id:'w1', type:'streak', title:'Streak', x:24, y:24, w:360, h:168, z:1 },
    { id:'w2', type:'todayPlan', title:"Today's Plan", x:408, y:24, w:540, h:168, z:1 },
    { id:'w3', type:'quickStats', title:'Quick Stats', x:972, y:24, w:456, h:168, z:1 },
    { id:'w4', type:'subjectFocus', title:'Subject Focus', x:24, y:216, w:540, h:280, z:1 },
    { id:'w5', type:'recentActivity', title:'Recent Activity', x:588, y:216, w:540, h:280, z:1 },
    { id:'w6', type:'weeklyGoal', title:'Weekly Goal', x:1164, y:216, w:264, h:280, z:1 },
    { id:'w7', type:'upcoming', title:'Upcoming', x:24, y:520, w:924, h:168, z:1 },
    { id:'w8', type:'motivation', title:'Motivation', x:972, y:520, w:456, h:168, z:1 },
    { id:'w9', type:'focusChart', title:'Focus Chart', x:972, y:520, w:456, h:168, z:1 },
    { id:'w10', type:'goalTracker', title:'Weekly Goals', x:24, y:520, w:456, h:280, z:1 },
    { id:'w11', type:'flashcardReview', title:'Flashcards', x:588, y:520, w:540, h:280, z:1 },
    { id:'w12', type:'weeklySchedule', title:'This Week', x:1164, y:520, w:264, h:280, z:1 },
    { id:'w13', type:'subjectMastery', title:'Mastery', x:24, y:824, w:540, h:300, z:1 },
    { id:'w14', type:'studyCalendar', title:'Study Calendar', x:588, y:824, w:540, h:300, z:1 }
  ],
  doubtThreads: [
    { id:'d-seed-1', title:'Why does a rolling cylinder accelerate differently from a sliding block?', subject:'Physics', createdAt: Date.now()-1000*60*60*26, messages: [
      { id:'m1', role:'user', content:'Why does a rolling cylinder accelerate differently from a sliding block on the same incline?', createdAt: Date.now()-1000*60*60*26 },
      { id:'m2', role:'assistant', subject:'Physics', content:"Great question! When a cylinder **rolls without slipping**, some of the gravitational potential energy goes into **rotational kinetic energy** (½Iω²), not just translational KE (½mv²).\n\nFor a solid cylinder: I = ½mr², and ω = v/r. So:\n- Total KE = ½mv² + ½(½mr²)(v/r)² = ½mv² + ¼mv² = **¾mv²**\n- A sliding block has only ½mv².\n\nBy energy conservation, the cylinder reaches the bottom with **less linear speed** (v = √(4gh/3)) than the block (v = √(2gh)). Less linear speed on the same incline means **less linear acceleration**: a = g·sinθ / (1 + I/(mr²)) = **g·sinθ / 1.5** for a solid cylinder, vs g·sinθ for the block.\n\n**Key insight:** Rolling 'locks' translation and rotation together — some gravitational energy must spin the cylinder, leaving less for forward motion.", createdAt: Date.now()-1000*60*60*25.9 }
    ]},
    { id:'d-seed-2', title:'How do I identify the limiting reagent quickly?', subject:'Chemistry', createdAt: Date.now()-1000*60*60*24*3, messages: [
      { id:'m1', role:'user', content:'How do I identify the limiting reagent quickly during an exam?', createdAt: Date.now()-1000*60*60*24*3 },
      { id:'m2', role:'assistant', subject:'Chemistry', content:'The fastest method is the **"divide by stoichiometric coefficient"** trick:\n\n1. Write the balanced equation.\n2. For each reactant, compute `moles given ÷ coefficient in balanced eqn`.\n3. The **smallest value** = limiting reagent.\n\n**Key insight:** The reactant that "runs out first" relative to its stoichiometric need is the limiter — divide by coefficient to compare apples-to-apples.', createdAt: Date.now()-1000*60*60*24*3+60000 }
    ]}
  ],
  activeDoubtId: 'd-seed-1',
  notes: [
    { id:'n1', title:'Rotational Dynamics — Key Formulas', tag:'Physics', pinned:true, updatedAt:Date.now()-1000*60*60*5, body:'# Rotational Dynamics\n\n## Core relations\n- **Torque**: τ = r × F\n- **Moment of inertia**: I = Σ mᵢrᵢ²\n- **Angular momentum**: L = Iω\n- Rolling: v = rω, a = rα' },
    { id:'n2', title:'Organic — Named Reactions', tag:'Chemistry', pinned:false, updatedAt:Date.now()-1000*60*60*24*2, body:'# Named Reactions\n\n## Aldol condensation\nβ-hydroxy aldehyde → α,β-unsaturated aldehyde.\n\n## Cannizzaro\nAldehyde without α-H + conc. base → alcohol + carboxylate.' },
    { id:'n3', title:'Probability — Bayes', tag:'Math', pinned:false, updatedAt:Date.now()-1000*60*60*24*4, body:'# Probability\n\nP(A|B) = P(A∩B) / P(B)\n\n## Bayes\' theorem\nP(A|B) = [P(B|A) · P(A)] / P(B)' },
    { id:'n4', title:'Thermodynamics — Signs', tag:'Physics', pinned:false, updatedAt:Date.now()-1000*60*60*24*6, body:'# Thermodynamics\n\nΔU = Q + W (W done on the gas is +)\n\nCarnot: η = 1 - T_cold/T_hot' }
  ],
  activeNoteId: 'n1',
  quizAttempts: [
    { quizId:'q1', score:4, total:5, takenAt:Date.now()-1000*60*60*24*2 },
    { quizId:'q2', score:3, total:5, takenAt:Date.now()-1000*60*60*24*4 },
    { quizId:'q3', score:5, total:5, takenAt:Date.now()-1000*60*60*24*6 },
    { quizId:'q1', score:3, total:5, takenAt:Date.now()-1000*60*60*24*8 },
    { quizId:'q2', score:4, total:5, takenAt:Date.now()-1000*60*60*24*10 }
  ],
  studySessions: [],
  goals: [
    { id: 'g1', label: 'Finish Rotational Dynamics chapter', done: true },
    { id: 'g2', label: 'Solve 20 problems from HCV', done: false },
    { id: 'g3', label: 'Complete Organic Chemistry mock', done: true },
    { id: 'g4', label: 'Revise Bayes theorem', done: false },
  ],
  flashcardDeckProgress: {},
  flashcardSchedules: {},
  studyDays: {}, // R10-C — per-day study minutes, keyed by 'YYYY-MM-DD'
  streak: 47, xp: 12840, onboarded: true, demoMode: false,

  setTab: (t) => { const s=get(); if(s.activeTab===t) return; const c=TAB_ORDER.indexOf(s.activeTab), n=TAB_ORDER.indexOf(t); set({activeTab:t,direction:n>c?1:-1}); },
  cycleTab: (d) => { const s=get(); const c=TAB_ORDER.indexOf(s.activeTab); const n=(c+d+TAB_ORDER.length)%TAB_ORDER.length; set({activeTab:TAB_ORDER[n],direction:d>=0?1:-1}); },
  setSpotlight: (open) => set({spotlightOpen:open}),
  setTheme: (t) => set({theme:t}),
  setProfile: (p) => set((s)=>({profile:{...s.profile,...p}})),
  setEnabledTabs: (t) => set({enabledTabs:t}),
  setWidgets: (w) => set({widgets:w}),
  setActiveDoubt: (id) => set({activeDoubtId:id}),
  newDoubtThread: (subject='General') => { const id=uid('d'); set((s)=>({doubtThreads:[{id,title:'New doubt',subject,createdAt:Date.now(),messages:[]},...s.doubtThreads],activeDoubtId:id})); return id; },
  appendDoubtMessage: (threadId,msg) => set((s)=>({doubtThreads:s.doubtThreads.map(t=>t.id===threadId?{...t,messages:[...t.messages,msg],title:t.title==='New doubt'&&msg.role==='user'?msg.content.slice(0,70)+(msg.content.length>70?'…':''):t.title}:t)})),
  updateDoubtMessage: (threadId,msgId,patch) => set((s)=>({doubtThreads:s.doubtThreads.map(t=>t.id===threadId?{...t,messages:t.messages.map(m=>m.id===msgId?{...m,...patch}:m)}:t)})),
  deleteDoubtThread: (id) => set((s) => {
    const doubtThreads = s.doubtThreads.filter((t) => t.id !== id);
    return {
      doubtThreads,
      activeDoubtId: s.activeDoubtId === id ? (doubtThreads[0]?.id ?? null) : s.activeDoubtId,
    };
  }),
  setActiveNote: (id) => set({activeNoteId:id}),
  upsertNote: (n) => set((s)=>{const exists=s.notes.some(x=>x.id===n.id); return{notes:exists?s.notes.map(x=>x.id===n.id?n:x):[n,...s.notes],activeNoteId:n.id};}),
  deleteNote: (id) => set((s)=>{const notes=s.notes.filter(x=>x.id!==id); return{notes,activeNoteId:s.activeNoteId===id?notes[0]?.id??null:s.activeNoteId};}),
  recordQuizAttempt: (a) => set((s) => {
    // R10-C — credit 5 minutes of study time to the day the quiz was taken.
    // Quizzes count as study time; this keeps the heatmap/calendar accurate
    // for users who mainly take quizzes rather than running the timer.
    const dayKey = dateKey(new Date(a.takenAt));
    return {
      quizAttempts: [a, ...s.quizAttempts],
      studyDays: {
        ...s.studyDays,
        [dayKey]: (s.studyDays[dayKey] ?? 0) + 5,
      },
    };
  }),
  recordStudySession: (sess) => set((s) => {
    // R10-C — accumulate the session's real minutes into studyDays for the
    // day the session completed. Uses sess.completedAt (always Date.now()
    // from the StudyTimer, but kept generic for accuracy).
    const dayKey = dateKey(new Date(sess.completedAt));
    return {
      studySessions: [...s.studySessions, { ...sess, id: uid('ss') }].slice(-200), // cap at 200 entries
      studyDays: {
        ...s.studyDays,
        [dayKey]: (s.studyDays[dayKey] ?? 0) + sess.minutes,
      },
    };
  }),
  toggleGoal: (id) => set((s) => ({
    goals: s.goals.map((g) => (g.id === id ? { ...g, done: !g.done } : g)),
  })),
  addGoal: (label) => set((s) => ({
    goals: [...s.goals, { id: uid('g'), label: label.trim(), done: false }],
  })),
  removeGoal: (id) => set((s) => ({
    goals: s.goals.filter((g) => g.id !== id),
  })),
  recordFlashcardDeckReview: (deckId, cardId, got) => set((s) => {
    const prev = s.flashcardDeckProgress[deckId] ?? { reviewedCardIds: [], got: 0, missed: 0, lastReviewedAt: null };
    const reviewedCardIds = prev.reviewedCardIds.includes(cardId)
      ? prev.reviewedCardIds
      : [...prev.reviewedCardIds, cardId];
    const now = Date.now();
    return {
      flashcardDeckProgress: {
        ...s.flashcardDeckProgress,
        [deckId]: {
          reviewedCardIds,
          got: prev.got + (got ? 1 : 0),
          missed: prev.missed + (got ? 0 : 1),
          lastReviewedAt: now,
        },
      },
      // Round 8 — also advance the SM-2 schedule for this card.
      flashcardSchedules: {
        ...s.flashcardSchedules,
        [cardId]: computeSm2Schedule(s.flashcardSchedules[cardId], got, now),
      },
    };
  }),
  resetAllFlashcardProgress: () => set({ flashcardDeckProgress: {}, flashcardSchedules: {} }),
  addXp: (n) => set((s)=>({xp:s.xp+n})),
  setOnboarded: (v) => set({onboarded:v}),
  /**
   * Round 7 — onboarding → personalized seed sync.
   * When the user finishes onboarding, append a few exam-specific starter
   * goals + a starter note based on their `profile.exam`. Idempotent: if
   * the seeded goal labels already exist, no duplicates are added.
   */
  completeOnboarding: () => {
    const s = get();
    const exam = s.profile.exam || '';
    const seeds = EXAM_ONBOARDING_SEED[exam] ?? EXAM_ONBOARDING_SEED.default;
    const existingLabels = new Set(s.goals.map((g) => g.label));
    const newGoals = seeds.goals
      .filter((label) => !existingLabels.has(label))
      .map((label) => ({ id: uid('g'), label, done: false }));
    const hasStarterNote = s.notes.some((n) => n.tag === 'Starter' && n.title === seeds.note.title);
    const newNote = hasStarterNote ? null : {
      id: uid('n'),
      title: seeds.note.title,
      tag: 'Starter',
      pinned: false,
      updatedAt: Date.now(),
      body: seeds.note.body,
    };
    set({
      onboarded: true,
      goals: [...s.goals, ...newGoals],
      notes: newNote ? [newNote, ...s.notes] : s.notes,
    });
  },
  setDemoMode: (v) => set({demoMode:v}),
  resetAllData: () => {
    // Wipes persisted localStorage and forces a re-load from seed.
    if (typeof window !== 'undefined') {
      try { window.localStorage.removeItem('delta-store-v1'); } catch { /* ignore */ }
      window.location.reload();
    }
  },
    }),
    {
      name: 'delta-store-v1',
      version: 4,
      storage: createJSONStorage(() => (typeof window !== 'undefined' ? window.localStorage : {
        getItem: () => null,
        setItem: () => undefined,
        removeItem: () => undefined,
      } as Storage)),
      // v1 → v2: promote legacy single-deck `flashcardProgress` into the
      // new per-deck `flashcardDeckProgress` record. The legacy data is
      // parked under the 'deck-mixed' deck id so prior review counts are
      // preserved (rather than silently dropped). After migration the
      // legacy field is left in memory for one render cycle (harmless —
      // no widget reads it after Round 7) and the new field takes over.
      //
      // v3 → v4 (R10-C): introduce the `studyDays` per-day study-minutes
      // record. To avoid a regression where existing users would see an
      // empty heatmap/calendar after the bump, we backfill `studyDays`
      // from existing persisted activity — `studySessions` contributes its
      // real `minutes` per `completedAt` day, and each `quizAttempt`
      // contributes 5 minutes (matching the new `recordQuizAttempt`
      // behavior). If there is no source data, `studyDays` defaults to
      // `{}` (fresh user → empty heatmap is the correct behavior).
      migrate: (persisted: any, version: number) => {
        if (!persisted) return persisted;
        if (version < 2) {
          const legacy = persisted.flashcardProgress;
          if (legacy && (legacy.got > 0 || legacy.missed > 0 || legacy.reviewedCardIds?.length > 0)) {
            persisted = {
              ...persisted,
              flashcardDeckProgress: {
                ...(persisted.flashcardDeckProgress ?? {}),
                'deck-mixed': legacy,
              },
            };
          }
        }
        if (version < 4) {
          const studyDays: Record<string, number> = {};
          const sessions: StudySession[] = Array.isArray(persisted.studySessions) ? persisted.studySessions : [];
          for (const ss of sessions) {
            if (!ss || typeof ss.completedAt !== 'number' || typeof ss.minutes !== 'number') continue;
            const k = dateKey(new Date(ss.completedAt));
            studyDays[k] = (studyDays[k] ?? 0) + ss.minutes;
          }
          const quizzes: QuizAttempt[] = Array.isArray(persisted.quizAttempts) ? persisted.quizAttempts : [];
          for (const qa of quizzes) {
            if (!qa || typeof qa.takenAt !== 'number') continue;
            const k = dateKey(new Date(qa.takenAt));
            studyDays[k] = (studyDays[k] ?? 0) + 5;
          }
          persisted = { ...persisted, studyDays };
        }
        return persisted;
      },
      // Skip transient UI state — only persist user data.
      partialize: (s) => ({
        profile: s.profile,
        enabledTabs: s.enabledTabs,
        doubtThreads: s.doubtThreads,
        notes: s.notes,
        quizAttempts: s.quizAttempts,
        studySessions: s.studySessions,
        goals: s.goals,
        flashcardDeckProgress: s.flashcardDeckProgress,
        flashcardSchedules: s.flashcardSchedules,
        studyDays: s.studyDays,
        streak: s.streak,
        xp: s.xp,
        onboarded: s.onboarded,
        demoMode: s.demoMode,
        theme: s.theme,
      }),
      // Skip auto-hydration on import — we manually rehydrate in AppShell after mount
      // to avoid SSR/client hydration mismatches.
      skipHydration: true,
    }
  )
);
