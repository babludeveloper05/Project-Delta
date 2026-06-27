import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { uid } from '@/lib/delta-utils';

export type TabId =
  | 'home' | 'syllabus' | 'library' | 'live' | 'notes' | 'doubts'
  | 'tests' | 'analytics' | 'leaderboard' | 'achievements' | 'profile' | 'settings';

export type ThemeMode = 'dark' | 'light' | 'system';

export interface DashboardWidget {
  id: string;
  type: 'streak' | 'todayPlan' | 'recentActivity' | 'quickStats' | 'subjectFocus' | 'weeklyGoal' | 'motivation' | 'upcoming' | 'focusChart' | 'goalTracker' | 'flashcardReview' | 'weeklySchedule';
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
  flashcardProgress: FlashcardProgress; // persisted — FlashcardReview widget state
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
  recordFlashcardReview: (cardId: string, got: boolean) => void;
  resetFlashcardProgress: () => void;
  addXp: (n: number) => void;
  setOnboarded: (v: boolean) => void;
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
    { id:'w12', type:'weeklySchedule', title:'This Week', x:1164, y:520, w:264, h:280, z:1 }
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
  flashcardProgress: { reviewedCardIds: [], got: 0, missed: 0, lastReviewedAt: null },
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
  recordQuizAttempt: (a) => set((s)=>({quizAttempts:[a,...s.quizAttempts]})),
  recordStudySession: (sess) => set((s) => ({
    studySessions: [...s.studySessions, { ...sess, id: uid('ss') }].slice(-200), // cap at 200 entries
  })),
  toggleGoal: (id) => set((s) => ({
    goals: s.goals.map((g) => (g.id === id ? { ...g, done: !g.done } : g)),
  })),
  addGoal: (label) => set((s) => ({
    goals: [...s.goals, { id: uid('g'), label: label.trim(), done: false }],
  })),
  removeGoal: (id) => set((s) => ({
    goals: s.goals.filter((g) => g.id !== id),
  })),
  recordFlashcardReview: (cardId, got) => set((s) => ({
    flashcardProgress: {
      reviewedCardIds: s.flashcardProgress.reviewedCardIds.includes(cardId)
        ? s.flashcardProgress.reviewedCardIds
        : [...s.flashcardProgress.reviewedCardIds, cardId],
      got: s.flashcardProgress.got + (got ? 1 : 0),
      missed: s.flashcardProgress.missed + (got ? 0 : 1),
      lastReviewedAt: Date.now(),
    },
  })),
  resetFlashcardProgress: () => set({
    flashcardProgress: { reviewedCardIds: [], got: 0, missed: 0, lastReviewedAt: null },
  }),
  addXp: (n) => set((s)=>({xp:s.xp+n})),
  setOnboarded: (v) => set({onboarded:v}),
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
      version: 1,
      storage: createJSONStorage(() => (typeof window !== 'undefined' ? window.localStorage : {
        getItem: () => null,
        setItem: () => undefined,
        removeItem: () => undefined,
      } as Storage)),
      // Skip transient UI state — only persist user data.
      partialize: (s) => ({
        profile: s.profile,
        enabledTabs: s.enabledTabs,
        doubtThreads: s.doubtThreads,
        notes: s.notes,
        quizAttempts: s.quizAttempts,
        studySessions: s.studySessions,
        goals: s.goals,
        flashcardProgress: s.flashcardProgress,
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
