/* ------------------------------------------------------------------ */
/*  Project Delta — Svelte 5 runes store                               */
/*  Replaces the prior Zustand store. Exposes a singleton `delta`      */
/*  object whose fields are $state, and accessor functions.            */
/*  Usage: import { delta } from '$lib/store/delta.svelte';            */
/* ------------------------------------------------------------------ */

import { uid } from '$lib/utils';

export type TabId =
  | 'home'
  | 'syllabus'
  | 'library'
  | 'live'
  | 'notes'
  | 'doubts'
  | 'tests'
  | 'analytics'
  | 'leaderboard'
  | 'achievements'
  | 'profile'
  | 'settings';

export type ThemeMode = 'dark' | 'light' | 'system';

export interface DashboardWidget {
  id: string;
  type:
    | 'streak'
    | 'todayPlan'
    | 'recentActivity'
    | 'quickStats'
    | 'subjectFocus'
    | 'weeklyGoal'
    | 'motivation'
    | 'upcoming';
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
}

export interface DoubtMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  subject?: string;
  pending?: boolean;
  demo?: boolean; // true when the answer came from the local fallback
}

export interface DoubtThread {
  id: string;
  title: string;
  subject: string;
  messages: DoubtMessage[];
  createdAt: number;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  tag: string;
  updatedAt: number;
  pinned: boolean;
}

export interface Profile {
  name: string;
  handle: string;
  bio: string;
  exam: string;
  avatarColor: string;
  joinedAt: number;
}

export interface QuizAttempt {
  quizId: string;
  score: number;
  total: number;
  takenAt: number;
}

export const TAB_ORDER: TabId[] = [
  'home',
  'syllabus',
  'library',
  'live',
  'notes',
  'doubts',
  'tests',
  'analytics',
  'leaderboard',
  'achievements',
  'profile',
  'settings'
];

export const ALL_TAB_LABELS: Record<TabId, string> = {
  home: 'Home',
  syllabus: 'Syllabus',
  library: 'Library',
  live: 'Live',
  notes: 'Notes',
  doubts: 'Doubts',
  tests: 'Tests',
  analytics: 'Analytics',
  leaderboard: 'Ranks',
  achievements: 'Wins',
  profile: 'Profile',
  settings: 'Settings'
};

/* ------------------------------------------------------------------ */
/*  Store                                                              */
/* ------------------------------------------------------------------ */

class DeltaStore {
  /* Navigation */
  activeTab = $state<TabId>('home');
  direction = $state<1 | -1>(1);

  /* Spotlight */
  spotlightOpen = $state(false);

  /* Theme */
  theme = $state<ThemeMode>('dark');

  /* Profile */
  profile = $state<Profile>({
    name: 'Aarav Mehta',
    handle: '@aarav.learning',
    bio: 'JEE 2026 aspirant. Physics > Chemistry > Math. Currently grinding rotational dynamics.',
    exam: 'JEE Advanced 2026',
    avatarColor: 'oklch(0.72 0 35)',
    joinedAt: Date.now() - 1000 * 60 * 60 * 24 * 92
  });

  /* Nav customization */
  enabledTabs = $state<TabId[]>([...TAB_ORDER]);

  /* Dashboard widgets (Home bento) */
  widgets = $state<DashboardWidget[]>([
    { id: 'w1', type: 'streak', title: 'Streak', x: 24, y: 24, w: 360, h: 168, z: 1 },
    { id: 'w2', type: 'todayPlan', title: "Today's Plan", x: 408, y: 24, w: 540, h: 168, z: 1 },
    { id: 'w3', type: 'quickStats', title: 'Quick Stats', x: 972, y: 24, w: 456, h: 168, z: 1 },
    { id: 'w4', type: 'subjectFocus', title: 'Subject Focus', x: 24, y: 216, w: 540, h: 280, z: 1 },
    { id: 'w5', type: 'recentActivity', title: 'Recent Activity', x: 588, y: 216, w: 540, h: 280, z: 1 },
    { id: 'w6', type: 'weeklyGoal', title: 'Weekly Goal', x: 1164, y: 216, w: 264, h: 280, z: 1 },
    { id: 'w7', type: 'upcoming', title: 'Upcoming', x: 24, y: 520, w: 924, h: 168, z: 1 },
    { id: 'w8', type: 'motivation', title: 'Motivation', x: 972, y: 520, w: 456, h: 168, z: 1 }
  ]);

  /* Doubts (AI) */
  doubtThreads = $state<DoubtThread[]>([
    {
      id: 'd-seed-1',
      title: 'Why does a rolling cylinder accelerate differently from a sliding block?',
      subject: 'Physics',
      createdAt: Date.now() - 1000 * 60 * 60 * 26,
      messages: [
        {
          id: 'm1',
          role: 'user',
          content:
            'Why does a rolling cylinder accelerate differently from a sliding block on the same incline?',
          createdAt: Date.now() - 1000 * 60 * 60 * 26
        },
        {
          id: 'm2',
          role: 'assistant',
          subject: 'Physics',
          content:
            "Great question! When a cylinder **rolls without slipping**, some of the gravitational potential energy goes into **rotational kinetic energy** (½Iω²), not just translational KE (½mv²).\n\nFor a solid cylinder: I = ½mr², and ω = v/r. So:\n- Total KE = ½mv² + ½(½mr²)(v/r)² = ½mv² + ¼mv² = **¾mv²**\n- A sliding block has only ½mv².\n\nBy energy conservation, the cylinder reaches the bottom with **less linear speed** (v = √(4gh/3)) than the block (v = √(2gh)). Less linear speed on the same incline means **less linear acceleration**: a = g·sinθ / (1 + I/(mr²)) = **g·sinθ / 1.5** for a solid cylinder, vs g·sinθ for the block.\n\nThe key intuition: friction does **positive** work rotationally (it spins the cylinder up) while doing **negative** work translationally — net work is zero (pure rolling), but it redistributes energy from translation to rotation.\n\n**Key insight:** Rolling 'locks' translation and rotation together — some gravitational energy must spin the cylinder, leaving less for forward motion.",
          createdAt: Date.now() - 1000 * 60 * 60 * 25.9
        }
      ]
    },
    {
      id: 'd-seed-2',
      title: 'How do I identify the limiting reagent quickly?',
      subject: 'Chemistry',
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
      messages: [
        {
          id: 'm1',
          role: 'user',
          content: 'How do I identify the limiting reagent quickly during an exam?',
          createdAt: Date.now() - 1000 * 60 * 60 * 24 * 3
        },
        {
          id: 'm2',
          role: 'assistant',
          subject: 'Chemistry',
          content:
            'The fastest method is the **"divide by stoichiometric coefficient"** trick:\n\n1. Write the balanced equation.\n2. For each reactant, compute `moles given ÷ coefficient in balanced eqn`.\n3. The **smallest value** = limiting reagent.\n\nExample: 2H₂ + O₂ → 2H₂O. Given 5 mol H₂ and 2 mol O₂:\n- H₂: 5/2 = 2.5\n- O₂: 2/1 = 2 ← smaller, so O₂ limits.\n\nProduct yield is determined entirely by the limiting reagent. Don\'t forget to subtract the consumed amount of the excess reagent when computing leftover.\n\n**Key insight:** The reactant that "runs out first" relative to its stoichiometric need is the limiter — divide by coefficient to compare apples-to-apples.',
          createdAt: Date.now() - 1000 * 60 * 60 * 24 * 3 + 60000
        }
      ]
    }
  ]);
  activeDoubtId = $state<string | null>('d-seed-1');

  /* Notes */
  notes = $state<Note[]>([
    {
      id: 'n1',
      title: 'Rotational Dynamics — Key Formulas',
      tag: 'Physics',
      pinned: true,
      updatedAt: Date.now() - 1000 * 60 * 60 * 5,
      body: '# Rotational Dynamics\n\n## Core relations\n- **Torque**: τ = r × F, magnitude τ = rF sinθ\n- **Moment of inertia**: I = Σ mᵢrᵢ²\n- **Angular momentum**: L = Iω\n- **Newton\'s 2nd (rotational)**: τ_net = Iα\n\n## Parallel axis theorem\nI_axis = I_cm + Md²\n\n## Rolling without slipping\n- v = rω, a = rα\n- KE_total = ½mv² + ½Iω²\n- For solid sphere: a = (5/7)g sinθ\n- For hollow sphere: a = (3/5)g sinθ\n- For solid cylinder: a = (2/3)g sinθ\n- For ring: a = (1/2)g sinθ\n\n## Conservation\nWhen no external torque: L is conserved.\nI₁ω₁ = I₂ω₂ (e.g. ice skater pulling arms in)'
    },
    {
      id: 'n2',
      title: 'Organic — Named Reactions Cheat Sheet',
      tag: 'Chemistry',
      pinned: false,
      updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 2,
      body: '# Named Reactions\n\n## Aldol condensation\n2 aldehydes (with α-H) → β-hydroxy aldehyde (aldol) → α,β-unsaturated aldehyde on heating.\n\n## Cannizzaro\nAldehyde without α-H + conc. base → alcohol + carboxylate.\n\n## Friedel-Crafts alkylation\nArH + RCl / AlCl₃ → ArR. **Limitations**: rearrangement, polyalkylation, fails for strongly deactivating groups (-NO₂).\n\n## Sandmeyer\nArN₂⁺ + CuCl/HCl → ArCl. Used to convert diazonium to haloarenes.\n\n## Ozonolysis\nC=C + O₃, then Zn/H₂O → 2 carbonyls. Tells you the position of the double bond.'
    },
    {
      id: 'n3',
      title: 'Probability — Bayes & Conditional',
      tag: 'Math',
      pinned: false,
      updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 4,
      body: '# Probability\n\n## Conditional probability\nP(A|B) = P(A∩B) / P(B)\n\n## Bayes\' theorem\nP(A|B) = [P(B|A) · P(A)] / P(B)\n\n## Total probability\nP(B) = Σ P(B|Aᵢ) · P(Aᵢ)\n\n## Independent events\nP(A∩B) = P(A)·P(B)\n\n## Common pitfalls\n- Don\'t confuse P(A|B) with P(B|A) — they\'re usually different!\n- Bayes problems: build a tree diagram first.'
    },
    {
      id: 'n4',
      title: 'Thermodynamics — Signs & Cycles',
      tag: 'Physics',
      pinned: false,
      updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 6,
      body: '# Thermodynamics\n\n## Sign convention (physics)\n- ΔU = Q + W (W done **on** the gas is +)\n- W = -PΔV (work by gas during expansion is -)\n\n## Four processes\n| Process | ΔT | Q | W | ΔU |\n|---|---|---|---|---|\n| Isothermal | 0 | nRT ln(V₂/V₁) | -nRT ln(V₂/V₁) | 0 |\n| Isochoric | ≠0 | nCᵥΔT | 0 | nCᵥΔT |\n| Isobaric | ≠0 | nCₚΔT | -PΔV | nCᵥΔT |\n| Adiabatic | ≠0 | 0 | (P₁V₁-P₂V₂)/(1-γ) | nCᵥΔT |\n\n## Cycles\n- **Carnot** (max efficiency): η = 1 - T_cold/T_hot\n- **Otto** (petrol): η = 1 - 1/r^(γ-1)\n- **Diesel**: η = 1 - [1/γ · (r^γ-1)/(r-1)] · 1/r^(γ-1)'
    }
  ]);
  activeNoteId = $state<string | null>('n1');

  /* Quiz attempts */
  quizAttempts = $state<QuizAttempt[]>([
    { quizId: 'q1', score: 8, total: 10, takenAt: Date.now() - 1000 * 60 * 60 * 24 * 2 },
    { quizId: 'q2', score: 7, total: 10, takenAt: Date.now() - 1000 * 60 * 60 * 24 * 4 },
    { quizId: 'q3', score: 9, total: 10, takenAt: Date.now() - 1000 * 60 * 60 * 24 * 6 },
    { quizId: 'q4', score: 6, total: 10, takenAt: Date.now() - 1000 * 60 * 60 * 24 * 8 }
  ]);

  /* Streak / XP */
  streak = $state(47);
  xp = $state(12840);

  /* Onboarding */
  onboarded = $state(true);

  /* Demo-mode banner (set when the AI backend is unreachable) */
  demoMode = $state(false);

  /* ---------------- Actions ---------------- */

  setTab(t: TabId) {
    if (this.activeTab === t) return;
    const cur = TAB_ORDER.indexOf(this.activeTab);
    const next = TAB_ORDER.indexOf(t);
    this.direction = next > cur ? 1 : -1;
    this.activeTab = t;
  }

  cycleTab(delta: number) {
    const cur = TAB_ORDER.indexOf(this.activeTab);
    const next = (cur + delta + TAB_ORDER.length) % TAB_ORDER.length;
    this.direction = delta >= 0 ? 1 : -1;
    this.activeTab = TAB_ORDER[next];
  }

  setSpotlight(open: boolean) {
    this.spotlightOpen = open;
  }

  setTheme(t: ThemeMode) {
    this.theme = t;
  }

  setProfile(p: Partial<Profile>) {
    this.profile = { ...this.profile, ...p };
  }

  setEnabledTabs(t: TabId[]) {
    this.enabledTabs = t;
  }

  setWidgets(w: DashboardWidget[]) {
    this.widgets = w;
  }

  setActiveDoubt(id: string | null) {
    this.activeDoubtId = id;
  }

  newDoubtThread(subject = 'General'): string {
    const id = uid('d');
    const thread: DoubtThread = {
      id,
      title: 'New doubt',
      subject,
      createdAt: Date.now(),
      messages: []
    };
    this.doubtThreads = [thread, ...this.doubtThreads];
    this.activeDoubtId = id;
    return id;
  }

  appendDoubtMessage(threadId: string, msg: DoubtMessage) {
    this.doubtThreads = this.doubtThreads.map((t) =>
      t.id === threadId
        ? {
            ...t,
            messages: [...t.messages, msg],
            title:
              t.title === 'New doubt' && msg.role === 'user'
                ? msg.content.slice(0, 70) + (msg.content.length > 70 ? '…' : '')
                : t.title
          }
        : t
    );
  }

  updateDoubtMessage(threadId: string, msgId: string, patch: Partial<DoubtMessage>) {
    this.doubtThreads = this.doubtThreads.map((t) =>
      t.id === threadId
        ? { ...t, messages: t.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)) }
        : t
    );
  }

  setActiveNote(id: string | null) {
    this.activeNoteId = id;
  }

  upsertNote(n: Note) {
    const exists = this.notes.some((x) => x.id === n.id);
    this.notes = exists ? this.notes.map((x) => (x.id === n.id ? n : x)) : [n, ...this.notes];
    this.activeNoteId = n.id;
  }

  deleteNote(id: string) {
    this.notes = this.notes.filter((x) => x.id !== id);
    if (this.activeNoteId === id) {
      this.activeNoteId = this.notes[0]?.id ?? null;
    }
  }

  recordQuizAttempt(a: QuizAttempt) {
    this.quizAttempts = [a, ...this.quizAttempts];
  }

  addXp(n: number) {
    this.xp = this.xp + n;
  }

  setOnboarded(v: boolean) {
    this.onboarded = v;
  }

  setDemoMode(v: boolean) {
    this.demoMode = v;
  }
}

export const delta = new DeltaStore();
