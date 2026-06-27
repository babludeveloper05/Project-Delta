/* ------------------------------------------------------------------ */
/*  Project Delta — Seed Data                                          */
/*  All demo content for syllabus, library, live, tests, analytics,    */
/*  leaderboard, achievements. Pages import from here.                  */
/* ------------------------------------------------------------------ */

export interface Subject {
  id: string;
  name: string;
  color: string; // oklch
  glyph: string;
  progress: number; // 0..1
  chapters: Chapter[];
}

export interface Chapter {
  id: string;
  title: string;
  progress: number;
  topics: { id: string; title: string; done: boolean; minutes: number }[];
}

export const SUBJECTS: Subject[] = [
  {
    id: 'physics',
    name: 'Physics',
    color: 'oklch(0.78 0 65)',
    glyph: '⚛',
    progress: 0.68,
    chapters: [
      {
        id: 'p1',
        title: 'Kinematics',
        progress: 1,
        topics: [
          { id: 'p1t1', title: 'Motion in a straight line', done: true, minutes: 42 },
          { id: 'p1t2', title: 'Relative velocity', done: true, minutes: 28 },
          { id: 'p1t3', title: 'Projectile motion', done: true, minutes: 56 }
        ]
      },
      {
        id: 'p2',
        title: 'Laws of Motion',
        progress: 1,
        topics: [
          { id: 'p2t1', title: "Newton's laws", done: true, minutes: 38 },
          { id: 'p2t2', title: 'Friction', done: true, minutes: 44 },
          { id: 'p2t3', title: 'Pseudo forces', done: true, minutes: 22 }
        ]
      },
      {
        id: 'p3',
        title: 'Rotational Dynamics',
        progress: 0.62,
        topics: [
          { id: 'p3t1', title: 'Moment of inertia', done: true, minutes: 64 },
          { id: 'p3t2', title: 'Torque & angular momentum', done: true, minutes: 48 },
          { id: 'p3t3', title: 'Rolling motion', done: false, minutes: 52 },
          { id: 'p3t4', title: 'Top precession', done: false, minutes: 38 }
        ]
      },
      {
        id: 'p4',
        title: 'Gravitation',
        progress: 0.15,
        topics: [
          { id: 'p4t1', title: "Kepler's laws", done: true, minutes: 30 },
          { id: 'p4t2', title: 'Gravitational field', done: false, minutes: 46 },
          { id: 'p4t3', title: 'Satellites & escape velocity', done: false, minutes: 40 }
        ]
      },
      {
        id: 'p5',
        title: 'Thermodynamics',
        progress: 0,
        topics: [
          { id: 'p5t1', title: 'Zeroth & first law', done: false, minutes: 44 },
          { id: 'p5t2', title: 'Second law & entropy', done: false, minutes: 58 },
          { id: 'p5t3', title: 'Carnot cycle', done: false, minutes: 50 }
        ]
      }
    ]
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    color: 'oklch(0.72 0 160)',
    glyph: '🧪',
    progress: 0.54,
    chapters: [
      {
        id: 'c1',
        title: 'Atomic Structure',
        progress: 1,
        topics: [
          { id: 'c1t1', title: 'Bohr model', done: true, minutes: 36 },
          { id: 'c1t2', title: 'Quantum numbers', done: true, minutes: 42 },
          { id: 'c1t3', title: 'Orbitals & shapes', done: true, minutes: 38 }
        ]
      },
      {
        id: 'c2',
        title: 'Chemical Bonding',
        progress: 0.85,
        topics: [
          { id: 'c2t1', title: 'VSEPR theory', done: true, minutes: 44 },
          { id: 'c2t2', title: 'Hybridization', done: true, minutes: 50 },
          { id: 'c2t3', title: 'Molecular orbital theory', done: false, minutes: 64 }
        ]
      },
      {
        id: 'c3',
        title: 'Thermodynamics (Chem)',
        progress: 0.4,
        topics: [
          { id: 'c3t1', title: "Enthalpy & Hess's law", done: true, minutes: 48 },
          { id: 'c3t2', title: 'Entropy & Gibbs energy', done: false, minutes: 56 },
          { id: 'c3t3', title: 'Spontaneity', done: false, minutes: 40 }
        ]
      },
      {
        id: 'c4',
        title: 'Organic — Basics',
        progress: 0.3,
        topics: [
          { id: 'c4t1', title: 'IUPAC nomenclature', done: true, minutes: 52 },
          { id: 'c4t2', title: 'Isomerism', done: false, minutes: 60 },
          { id: 'c4t3', title: 'Reaction mechanisms', done: false, minutes: 70 }
        ]
      }
    ]
  },
  {
    id: 'math',
    name: 'Mathematics',
    color: 'oklch(0.8 0 300)',
    glyph: '∑',
    progress: 0.71,
    chapters: [
      {
        id: 'm1',
        title: 'Calculus — Differential',
        progress: 1,
        topics: [
          { id: 'm1t1', title: 'Limits & continuity', done: true, minutes: 58 },
          { id: 'm1t2', title: 'Differentiation rules', done: true, minutes: 64 },
          { id: 'm1t3', title: 'Applications of derivatives', done: true, minutes: 72 }
        ]
      },
      {
        id: 'm2',
        title: 'Calculus — Integral',
        progress: 0.78,
        topics: [
          { id: 'm2t1', title: 'Indefinite integrals', done: true, minutes: 60 },
          { id: 'm2t2', title: 'Definite integrals', done: true, minutes: 56 },
          { id: 'm2t3', title: 'Area under curves', done: false, minutes: 48 }
        ]
      },
      {
        id: 'm3',
        title: 'Probability',
        progress: 0.55,
        topics: [
          { id: 'm3t1', title: 'Conditional probability', done: true, minutes: 44 },
          { id: 'm3t2', title: "Bayes' theorem", done: true, minutes: 52 },
          { id: 'm3t3', title: 'Random variables', done: false, minutes: 60 },
          { id: 'm3t4', title: 'Distributions', done: false, minutes: 50 }
        ]
      },
      {
        id: 'm4',
        title: 'Coordinate Geometry',
        progress: 0.5,
        topics: [
          { id: 'm4t1', title: 'Straight lines', done: true, minutes: 40 },
          { id: 'm4t2', title: 'Circles', done: true, minutes: 46 },
          { id: 'm4t3', title: 'Conic sections', done: false, minutes: 80 }
        ]
      }
    ]
  }
];

/* ------------------------------------------------------------------ */
/*  Library — videos                                                   */
/* ------------------------------------------------------------------ */

export interface VideoItem {
  id: string;
  title: string;
  subject: string;
  chapter: string;
  duration: number; // seconds
  watched: number; // seconds
  thumbnail: string; // gradient css
  instructor: string;
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced';
}

export const VIDEOS: VideoItem[] = [
  {
    id: 'v1',
    title: 'Rolling Motion — Intuition & Derivation',
    subject: 'Physics',
    chapter: 'Rotational Dynamics',
    duration: 1840,
    watched: 1120,
    thumbnail: 'linear-gradient(135deg, oklch(0.78 0 65), oklch(0.55 0 25))',
    instructor: 'Prof. R. Subramanian',
    difficulty: 'Advanced'
  },
  {
    id: 'v2',
    title: 'Moment of Inertia — Composite Bodies',
    subject: 'Physics',
    chapter: 'Rotational Dynamics',
    duration: 1420,
    watched: 1420,
    thumbnail: 'linear-gradient(135deg, oklch(0.7 0 35), oklch(0.55 0 65))',
    instructor: 'Prof. R. Subramanian',
    difficulty: 'Intermediate'
  },
  {
    id: 'v3',
    title: 'Hybridization Demystified — sp, sp², sp³',
    subject: 'Chemistry',
    chapter: 'Chemical Bonding',
    duration: 980,
    watched: 540,
    thumbnail: 'linear-gradient(135deg, oklch(0.72 0 160), oklch(0.55 0 200))',
    instructor: 'Dr. Anjali Verma',
    difficulty: 'Foundation'
  },
  {
    id: 'v4',
    title: 'Molecular Orbital Theory — Why O₂ is paramagnetic',
    subject: 'Chemistry',
    chapter: 'Chemical Bonding',
    duration: 1680,
    watched: 0,
    thumbnail: 'linear-gradient(135deg, oklch(0.65 0 180), oklch(0.5 0 160))',
    instructor: 'Dr. Anjali Verma',
    difficulty: 'Advanced'
  },
  {
    id: 'v5',
    title: "Bayes' Theorem — Disease Testing Walkthrough",
    subject: 'Math',
    chapter: 'Probability',
    duration: 1240,
    watched: 720,
    thumbnail: 'linear-gradient(135deg, oklch(0.8 0 300), oklch(0.6 0 340))',
    instructor: 'Shri. K. Iyer',
    difficulty: 'Intermediate'
  },
  {
    id: 'v6',
    title: 'Conic Sections — Parabola Deep Dive',
    subject: 'Math',
    chapter: 'Coordinate Geometry',
    duration: 2100,
    watched: 0,
    thumbnail: 'linear-gradient(135deg, oklch(0.78 0 280), oklch(0.55 0 320))',
    instructor: 'Shri. K. Iyer',
    difficulty: 'Advanced'
  },
  {
    id: 'v7',
    title: 'Carnot Cycle — The Ideal Heat Engine',
    subject: 'Physics',
    chapter: 'Thermodynamics',
    duration: 1520,
    watched: 0,
    thumbnail: 'linear-gradient(135deg, oklch(0.78 0 45), oklch(0.6 0 15))',
    instructor: 'Prof. R. Subramanian',
    difficulty: 'Intermediate'
  },
  {
    id: 'v8',
    title: 'IUPAC Nomenclature — Master the Rules',
    subject: 'Chemistry',
    chapter: 'Organic — Basics',
    duration: 1100,
    watched: 1100,
    thumbnail: 'linear-gradient(135deg, oklch(0.75 0 140), oklch(0.55 0 160))',
    instructor: 'Dr. Anjali Verma',
    difficulty: 'Foundation'
  }
];

/* ------------------------------------------------------------------ */
/*  Live sessions                                                      */
/* ------------------------------------------------------------------ */

export interface LiveSession {
  id: string;
  title: string;
  subject: string;
  instructor: string;
  startsAt: number;
  duration: number; // minutes
  status: 'live' | 'upcoming' | 'replay';
  viewers?: number;
  color: string;
}

const now = Date.now();
export const LIVE_SESSIONS: LiveSession[] = [
  {
    id: 'l1',
    title: 'Rotational Dynamics — Live Problem Marathon',
    subject: 'Physics',
    instructor: 'Prof. R. Subramanian',
    startsAt: now - 1000 * 60 * 12,
    duration: 90,
    status: 'live',
    viewers: 1284,
    color: 'oklch(0.78 0 65)'
  },
  {
    id: 'l2',
    title: 'Doubt Smash — Organic Reactions',
    subject: 'Chemistry',
    instructor: 'Dr. Anjali Verma',
    startsAt: now + 1000 * 60 * 60 * 2,
    duration: 60,
    status: 'upcoming',
    color: 'oklch(0.72 0 160)'
  },
  {
    id: 'l3',
    title: 'Probability — Conditional + Bayes Workshop',
    subject: 'Math',
    instructor: 'Shri. K. Iyer',
    startsAt: now + 1000 * 60 * 60 * 5,
    duration: 75,
    status: 'upcoming',
    color: 'oklch(0.8 0 300)'
  },
  {
    id: 'l4',
    title: 'Gravitation — Orbital Mechanics',
    subject: 'Physics',
    instructor: 'Prof. R. Subramanian',
    startsAt: now + 1000 * 60 * 60 * 24,
    duration: 90,
    status: 'upcoming',
    color: 'oklch(0.78 0 65)'
  },
  {
    id: 'l5',
    title: 'Replay — JEE 2025 Paper Analysis',
    subject: 'All',
    instructor: 'Delta Faculty',
    startsAt: now - 1000 * 60 * 60 * 24 * 2,
    duration: 120,
    status: 'replay',
    color: 'oklch(0.6 0 60)'
  }
];

/* ------------------------------------------------------------------ */
/*  Quizzes / Tests                                                    */
/* ------------------------------------------------------------------ */

export type QuestionDifficulty = 'Foundation' | 'Intermediate' | 'Advanced';

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  subject: string;
  /** Round 8 — per-question difficulty. Falls back to quiz-level if absent. */
  difficulty: QuestionDifficulty;
}

export interface Quiz {
  id: string;
  title: string;
  subject: string;
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced';
  questions: QuizQuestion[];
  bestScore: number | null;
}

export const QUIZZES: Quiz[] = [
  {
    id: 'q1',
    title: 'Rotational Dynamics — Quick Check',
    subject: 'Physics',
    difficulty: 'Intermediate',
    bestScore: 8,
    questions: [
      {
        id: 'q1a',
        prompt:
          'A solid cylinder rolls without slipping down an incline of angle θ. What is its linear acceleration?',
        options: ['g sinθ', '(2/3) g sinθ', '(1/2) g sinθ', '(5/7) g sinθ'],
        correctIndex: 1,
        explanation:
          'For a solid cylinder, I = ½mr². Using a = g sinθ / (1 + I/(mr²)) = g sinθ / (1 + ½) = (2/3) g sinθ.',
        subject: 'Physics',
        difficulty: 'Foundation'
      },
      {
        id: 'q1b',
        prompt: 'The moment of inertia of a thin uniform rod about its center, perpendicular to its length, is:',
        options: ['(1/12) M L²', '(1/3) M L²', '(1/2) M L²', 'M L²'],
        correctIndex: 0,
        explanation:
          'Standard result: I_center = (1/12) M L². About one end it becomes (1/3) M L² (parallel axis theorem).',
        subject: 'Physics',
        difficulty: 'Foundation'
      },
      {
        id: 'q1c',
        prompt: 'An ice skater pulls her arms in. Her angular velocity increases because:',
        options: [
          'Her moment of inertia increases',
          'External torque acts on her',
          'Angular momentum is conserved while I decreases',
          'Friction with the ice decreases'
        ],
        correctIndex: 2,
        explanation:
          'No external torque → L = Iω is conserved. When she pulls her arms in, I decreases, so ω must increase to keep L constant.',
        subject: 'Physics',
        difficulty: 'Intermediate'
      },
      {
        id: 'q1d',
        prompt:
          'A ring and a solid disc of the same mass and radius roll down the same incline. Which reaches the bottom first?',
        options: ['The ring', 'The solid disc', 'Both simultaneously', 'Depends on the angle'],
        correctIndex: 1,
        explanation:
          "Solid disc has smaller I/(mr²) = ½ vs ring's 1. Smaller I → more energy goes to translation → greater acceleration → reaches first.",
        subject: 'Physics',
        difficulty: 'Advanced'
      },
      {
        id: 'q1e',
        prompt: 'The SI unit of angular momentum is:',
        options: ['kg·m/s', 'kg·m²/s', 'kg·m/s²', 'kg·m²/s²'],
        correctIndex: 1,
        explanation: 'L = Iω → (kg·m²)(s⁻¹) = kg·m²/s.',
        subject: 'Physics',
        difficulty: 'Foundation'
      }
    ]
  },
  {
    id: 'q2',
    title: 'Chemical Bonding — MOT & VSEPR',
    subject: 'Chemistry',
    difficulty: 'Advanced',
    bestScore: 7,
    questions: [
      {
        id: 'q2a',
        prompt: 'According to VSEPR, the shape of SF₄ is:',
        options: ['Tetrahedral', 'See-saw', 'Square planar', 'Trigonal bipyramidal'],
        correctIndex: 1,
        explanation:
          'SF₄ has 4 bond pairs + 1 lone pair on S (AX₄E). The lone pair occupies an equatorial position → see-saw shape.',
        subject: 'Chemistry',
        difficulty: 'Intermediate'
      },
      {
        id: 'q2b',
        prompt: 'Which species is paramagnetic according to MOT?',
        options: ['N₂', 'O₂', 'F₂', 'C₂'],
        correctIndex: 1,
        explanation:
          'O₂ has 2 unpaired electrons in π* antibonding orbitals → paramagnetic. MOT successfully predicts this where valence-bond theory fails.',
        subject: 'Chemistry',
        difficulty: 'Advanced'
      },
      {
        id: 'q2c',
        prompt: 'The hybridization of carbon in CO₂ is:',
        options: ['sp', 'sp²', 'sp³', 'sp³d'],
        correctIndex: 0,
        explanation: 'CO₂ is O=C=O, linear. Two electron domains around C → sp hybridization.',
        subject: 'Chemistry',
        difficulty: 'Foundation'
      },
      {
        id: 'q2d',
        prompt: 'Bond order of N₂⁻ (compared to N₂) is:',
        options: ['Higher', 'Lower', 'Same', 'Zero'],
        correctIndex: 1,
        explanation: "Adding an electron to N₂'s π* antibonding orbital decreases bond order from 3 to 2.5.",
        subject: 'Chemistry',
        difficulty: 'Advanced'
      },
      {
        id: 'q2e',
        prompt: 'Which has the largest bond angle?',
        options: ['CH₄', 'NH₃', 'H₂O', 'BF₃'],
        correctIndex: 3,
        explanation: 'BF₃ is trigonal planar (120°) > CH₄ (109.5°) > NH₃ (107°) > H₂O (104.5°).',
        subject: 'Chemistry',
        difficulty: 'Intermediate'
      }
    ]
  },
  {
    id: 'q3',
    title: 'Probability — Bayes & Conditional',
    subject: 'Math',
    difficulty: 'Intermediate',
    bestScore: 9,
    questions: [
      {
        id: 'q3a',
        prompt: 'P(A) = 0.3, P(B) = 0.4, P(A∩B) = 0.12. Are A and B independent?',
        options: ['Yes', 'No', 'Cannot determine', 'They are mutually exclusive'],
        correctIndex: 0,
        explanation: 'P(A)·P(B) = 0.3 × 0.4 = 0.12 = P(A∩B) → independent.',
        subject: 'Math',
        difficulty: 'Foundation'
      },
      {
        id: 'q3b',
        prompt:
          'A disease affects 1 in 1000. A test is 99% accurate (both directions). You test positive. P(disease | +) ≈ ?',
        options: ['99%', 'about 9%', 'about 1%', 'about 50%'],
        correctIndex: 1,
        explanation:
          'Bayes: P(D|+) = P(+|D)·P(D) / P(+). P(+) = 0.99·0.001 + 0.01·0.999 ≈ 0.01098. P(D|+) = 0.99·0.001/0.01098 ≈ 0.09 → about 9%.',
        subject: 'Math',
        difficulty: 'Advanced'
      },
      {
        id: 'q3c',
        prompt: 'Two fair dice are rolled. P(sum = 7 | sum is odd)?',
        options: ['1/3', '1/4', '2/9', '6/36'],
        correctIndex: 0,
        explanation:
          'Odd sums: 3,5,7,9,11 with 2+4+6+4+2 = 18 outcomes. Sum=7 has 6 outcomes. P = 6/18 = 1/3.',
        subject: 'Math',
        difficulty: 'Intermediate'
      },
      {
        id: 'q3d',
        prompt: 'X ~ B(n, p). Variance of X is:',
        options: ['np', 'np(1-p)', 'np²', 'n p (1-p)²'],
        correctIndex: 1,
        explanation: 'Binomial variance = np(1-p). Mean = np.',
        subject: 'Math',
        difficulty: 'Foundation'
      },
      {
        id: 'q3e',
        prompt: 'If P(A) = 0, then A is:',
        options: [
          'Impossible event',
          'Certain event',
          'Independent of all B',
          'Both impossible and independent of all B'
        ],
        correctIndex: 3,
        explanation:
          'P(A)=0 → impossible. And P(A∩B) ≤ P(A) = 0 = P(A)·P(B), so A is independent of every B as well.',
        subject: 'Math',
        difficulty: 'Advanced'
      }
    ]
  }
];

/* ------------------------------------------------------------------ */
/*  Leaderboard                                                        */
/* ------------------------------------------------------------------ */

export interface LeaderEntry {
  rank: number;
  name: string;
  handle: string;
  xp: number;
  streak: number;
  accuracy: number;
  avatarColor: string;
  trend: 'up' | 'down' | 'flat';
  delta: number;
  isYou?: boolean;
}

export const LEADERBOARD: LeaderEntry[] = [
  { rank: 1, name: 'Ishaan Gupta', handle: '@ishaan.grind', xp: 18420, streak: 92, accuracy: 0.91, avatarColor: 'oklch(0.78 0 25)', trend: 'up', delta: 2 },
  { rank: 2, name: 'Saanvi Reddy', handle: '@saanvi.r', xp: 17890, streak: 78, accuracy: 0.89, avatarColor: 'oklch(0.78 0 300)', trend: 'flat', delta: 0 },
  { rank: 3, name: 'Vihaan Kapoor', handle: '@vihaan.k', xp: 17210, streak: 64, accuracy: 0.87, avatarColor: 'oklch(0.78 0 160)', trend: 'up', delta: 1 },
  { rank: 4, name: 'Aarav Mehta', handle: '@aarav.learning', xp: 12840, streak: 47, accuracy: 0.83, avatarColor: 'oklch(0.72 0 35)', trend: 'up', delta: 3, isYou: true },
  { rank: 5, name: 'Diya Sharma', handle: '@diya.s', xp: 12680, streak: 52, accuracy: 0.81, avatarColor: 'oklch(0.78 0 200)', trend: 'down', delta: -2 },
  { rank: 6, name: 'Arjun Nair', handle: '@arjun.n', xp: 12110, streak: 41, accuracy: 0.79, avatarColor: 'oklch(0.7 0 280)', trend: 'up', delta: 1 },
  { rank: 7, name: 'Ananya Iyer', handle: '@ananya.i', xp: 11890, streak: 38, accuracy: 0.85, avatarColor: 'oklch(0.78 0 90)', trend: 'flat', delta: 0 },
  { rank: 8, name: 'Kabir Singh', handle: '@kabir.s', xp: 11420, streak: 33, accuracy: 0.77, avatarColor: 'oklch(0.7 0 140)', trend: 'down', delta: -1 },
  { rank: 9, name: 'Myra Joshi', handle: '@myra.j', xp: 10980, streak: 29, accuracy: 0.82, avatarColor: 'oklch(0.78 0 320)', trend: 'up', delta: 2 },
  { rank: 10, name: 'Reyansh Rao', handle: '@reyansh.r', xp: 10420, streak: 26, accuracy: 0.74, avatarColor: 'oklch(0.7 0 60)', trend: 'flat', delta: 0 },
  { rank: 11, name: 'Aanya Malhotra', handle: '@aanya.m', xp: 9870, streak: 22, accuracy: 0.78, avatarColor: 'oklch(0.78 0 180)', trend: 'up', delta: 1 },
  { rank: 12, name: 'Ved Bhat', handle: '@ved.b', xp: 9420, streak: 19, accuracy: 0.71, avatarColor: 'oklch(0.7 0 220)', trend: 'down', delta: -3 }
];

/* ------------------------------------------------------------------ */
/*  Achievements / Wins                                                */
/* ------------------------------------------------------------------ */

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  unlocked: boolean;
  unlockedAt?: number;
  progress?: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'a1', title: 'First Steps', description: 'Complete your first lesson', icon: '🌱', color: 'oklch(0.72 0 140)', unlocked: true, unlockedAt: Date.now() - 1000*60*60*24*90, rarity: 'common' },
  { id: 'a2', title: 'Week Warrior', description: 'Maintain a 7-day streak', icon: '🔥', color: 'oklch(0.78 0 25)', unlocked: true, unlockedAt: Date.now() - 1000*60*60*24*40, rarity: 'common' },
  { id: 'a3', title: 'Month Master', description: 'Maintain a 30-day streak', icon: '⚡', color: 'oklch(0.8 0 65)', unlocked: true, unlockedAt: Date.now() - 1000*60*60*24*17, rarity: 'rare' },
  { id: 'a4', title: 'Quiz Crusher', description: 'Score 100% on any quiz', icon: '🎯', color: 'oklch(0.78 0 300)', unlocked: true, unlockedAt: Date.now() - 1000*60*60*24*6, rarity: 'rare' },
  { id: 'a5', title: 'Doubt Destroyer', description: 'Ask 25 AI doubts', icon: '💭', color: 'oklch(0.7 0 200)', unlocked: true, unlockedAt: Date.now() - 1000*60*60*24*12, rarity: 'rare' },
  { id: 'a6', title: 'Polymath', description: 'Complete 50% in all 3 subjects', icon: '🧠', color: 'oklch(0.78 0 160)', unlocked: true, unlockedAt: Date.now() - 1000*60*60*24*4, rarity: 'epic' },
  { id: 'a7', title: 'Night Owl', description: 'Study after 11 PM, 10 times', icon: '🦉', color: 'oklch(0.55 0 280)', unlocked: true, unlockedAt: Date.now() - 1000*60*60*24*22, rarity: 'common' },
  { id: 'a8', title: 'Top 10', description: 'Reach the top 10 of the leaderboard', icon: '🏆', color: 'oklch(0.82 0 75)', unlocked: true, unlockedAt: Date.now() - 1000*60*60*24*2, rarity: 'epic' },
  { id: 'a9', title: 'Century Club', description: 'Maintain a 100-day streak', icon: '💎', color: 'oklch(0.7 0 320)', unlocked: false, progress: 0.47, rarity: 'legendary' },
  { id: 'a10', title: 'Perfectionist', description: 'Score 100% on 10 quizzes', icon: '👑', color: 'oklch(0.82 0 85)', unlocked: false, progress: 0.3, rarity: 'legendary' },
  { id: 'a11', title: 'Speed Demon', description: 'Finish a quiz in under 5 min', icon: '💨', color: 'oklch(0.7 0 220)', unlocked: false, progress: 0, rarity: 'rare' },
  { id: 'a12', title: 'Library Lion', description: 'Watch 100 videos', icon: '📚', color: 'oklch(0.72 0 40)', unlocked: false, progress: 0.62, rarity: 'epic' }
];

/* ------------------------------------------------------------------ */
/*  Analytics — heatmap + radar + weekly                               */
/* ------------------------------------------------------------------ */

// 18 weeks × 7 days of study intensity (0..4)
export const HEATMAP: number[][] = Array.from({ length: 18 }, (_, w) =>
  Array.from({ length: 7 }, (_, d) => {
    const seed = (w * 7 + d) * 2654435761;
    const v = (Math.sin(seed) + 1) / 2;
    const recencyBias = w / 18;
    const intensity = Math.floor(v * 3 + recencyBias * 2);
    return Math.min(4, Math.max(0, intensity));
  })
);

export const WEAKNESS_RADAR = [
  { subject: 'Mechanics', score: 0.88 },
  { subject: 'Rotational', score: 0.62 },
  { subject: 'Thermo', score: 0.41 },
  { subject: 'Bonding', score: 0.78 },
  { subject: 'Organic', score: 0.52 },
  { subject: 'Calculus', score: 0.84 },
  { subject: 'Probability', score: 0.69 },
  { subject: 'Coordinate', score: 0.55 }
];

export const WEEKLY_ACTIVITY = [
  { day: 'Mon', minutes: 145, xp: 320 },
  { day: 'Tue', minutes: 210, xp: 480 },
  { day: 'Wed', minutes: 95, xp: 180 },
  { day: 'Thu', minutes: 180, xp: 420 },
  { day: 'Fri', minutes: 240, xp: 560 },
  { day: 'Sat', minutes: 320, xp: 720 },
  { day: 'Sun', minutes: 175, xp: 380 }
];

export const SUBJECT_DISTRIBUTION = [
  { name: 'Physics', value: 42, color: 'oklch(0.78 0 65)' },
  { name: 'Chemistry', value: 28, color: 'oklch(0.72 0 160)' },
  { name: 'Math', value: 30, color: 'oklch(0.8 0 300)' }
];

/* ------------------------------------------------------------------ */
/*  Flashcard decks (Round 7 — multi-deck system)                       */
/*  Each deck is a self-contained set of cards. The widget tracks        */
/*  per-deck review progress in the persisted store.                    */
/* ------------------------------------------------------------------ */

export interface FlashcardDeck {
  id: string;
  name: string;
  subject: string;       // free-form label shown in chip
  color: string;         // oklch entity identity color
  description: string;
  cards: { id: string; front: string; back: string; subject: string; color: string }[];
}

export const FLASHCARD_DECKS: FlashcardDeck[] = [
  {
    id: 'deck-physics',
    name: 'Physics Core',
    subject: 'Physics',
    color: 'oklch(0.78 0 65)',
    description: 'Mechanics & rotational motion essentials',
    cards: [
      { id: 'fc-p1', front: "State Newton's second law of motion.", back: 'F = ma — the net force on an object equals its mass times its acceleration.', subject: 'Physics', color: 'oklch(0.78 0 65)' },
      { id: 'fc-p2', front: 'Moment of inertia of a solid cylinder about its central axis?', back: 'I = ½mr²', subject: 'Physics', color: 'oklch(0.78 0 65)' },
      { id: 'fc-p3', front: 'Condition for rolling without slipping?', back: 'v = rω  (linear velocity equals angular velocity times radius). Friction is static, not kinetic.', subject: 'Physics', color: 'oklch(0.78 0 65)' },
      { id: 'fc-p4', front: 'Acceleration of a solid cylinder rolling down an incline of angle θ?', back: 'a = (2/3) g sin θ  (for solid cylinder; uses I = ½mr²).', subject: 'Physics', color: 'oklch(0.78 0 65)' },
      { id: 'fc-p5', front: 'Conservation of angular momentum condition?', back: 'When net external torque = 0, then L = Iω is conserved.', subject: 'Physics', color: 'oklch(0.78 0 65)' },
      { id: 'fc-p6', front: 'Kepler\u2019s third law (orbital period vs. radius)?', back: 'T² ∝ r³  — the square of the orbital period is proportional to the cube of the semi-major axis.', subject: 'Physics', color: 'oklch(0.78 0 65)' },
    ],
  },
  {
    id: 'deck-chemistry',
    name: 'Chemistry Essentials',
    subject: 'Chemistry',
    color: 'oklch(0.72 0 160)',
    description: 'Stoichiometry, moles, and organic reactions',
    cards: [
      { id: 'fc-c1', front: 'Define a limiting reagent.', back: 'The reactant completely consumed first in a chemical reaction, limiting the amount of product formed.', subject: 'Chemistry', color: 'oklch(0.72 0 160)' },
      { id: 'fc-c2', front: 'Fastest way to identify the limiting reagent?', back: 'Divide moles of each reactant by its stoichiometric coefficient. The smallest value is the limiter.', subject: 'Chemistry', color: 'oklch(0.72 0 160)' },
      { id: 'fc-c3', front: 'Aldol condensation product?', back: 'A β-hydroxy aldehyde (or ketone) that dehydrates to an α,β-unsaturated carbonyl.', subject: 'Chemistry', color: 'oklch(0.72 0 160)' },
      { id: 'fc-c4', front: 'Cannizzaro reaction conditions?', back: 'Aldehyde without an α-H + conc. base → disproportionation into an alcohol + carboxylate.', subject: 'Chemistry', color: 'oklch(0.72 0 160)' },
      { id: 'fc-c5', front: 'Molarity vs. molality — which is temperature dependent?', back: 'Molarity (mol/L) depends on volume and thus temperature. Molality (mol/kg) does not.', subject: 'Chemistry', color: 'oklch(0.72 0 160)' },
    ],
  },
  {
    id: 'deck-math',
    name: 'Math Formula Sprint',
    subject: 'Math',
    color: 'oklch(0.8 0 300)',
    description: 'Bayes, calculus, and coordinate geometry',
    cards: [
      { id: 'fc-m1', front: "State Bayes\u2019 theorem.", back: 'P(A|B) = [P(B|A) · P(A)] / P(B)', subject: 'Math', color: 'oklch(0.8 0 300)' },
      { id: 'fc-m2', front: 'Derivative of sin(x)?', back: 'd/dx sin(x) = cos(x)', subject: 'Math', color: 'oklch(0.8 0 300)' },
      { id: 'fc-m3', front: 'Integration by parts formula?', back: '∫u dv = uv − ∫v du', subject: 'Math', color: 'oklch(0.8 0 300)' },
      { id: 'fc-m4', front: 'Distance between (x₁,y₁) and (x₂,y₂)?', back: 'd = √((x₂−x₁)² + (y₂−y₁)²)', subject: 'Math', color: 'oklch(0.8 0 300)' },
      { id: 'fc-m5', front: 'Slope of line through (x₁,y₁) and (x₂,y₂)?', back: 'm = (y₂−y₁) / (x₂−x₁)', subject: 'Math', color: 'oklch(0.8 0 300)' },
      { id: 'fc-m6', front: 'Quadratic formula?', back: 'x = [−b ± √(b²−4ac)] / (2a)', subject: 'Math', color: 'oklch(0.8 0 300)' },
    ],
  },
  {
    id: 'deck-mixed',
    name: 'Mixed Review',
    subject: 'All',
    color: 'oklch(0.75 0 0)',
    description: 'A blend of Physics, Chemistry & Math',
    cards: [
      { id: 'fc-x1', front: 'What is the SI unit of force?', back: 'The newton (N). 1 N = 1 kg·m/s².', subject: 'Physics', color: 'oklch(0.78 0 65)' },
      { id: 'fc-x2', front: 'Number of moles in m grams of a substance with molar mass M?', back: 'n = m / M', subject: 'Chemistry', color: 'oklch(0.72 0 160)' },
      { id: 'fc-x3', front: 'Sum of angles in a triangle?', back: '180°', subject: 'Math', color: 'oklch(0.8 0 300)' },
      { id: 'fc-x4', front: 'Define specific heat capacity.', back: 'The heat required to raise the temperature of 1 kg of a substance by 1 K. Units: J/(kg·K).', subject: 'Physics', color: 'oklch(0.78 0 65)' },
      { id: 'fc-x5', front: 'What is an electrophile?', back: 'A species that accepts an electron pair in a chemical reaction (Lewis acid).', subject: 'Chemistry', color: 'oklch(0.72 0 160)' },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Subject mastery radar (Round 7 — new widget)                       */
/*  Proficiency scores 0..1 per (subject, dimension).                   */
/* ------------------------------------------------------------------ */

export interface MasterySlice {
  subject: string;
  color: string;          // oklch entity identity color
  scores: { dimension: string; value: number }[];
}

export const SUBJECT_MASTERY: MasterySlice[] = [
  {
    subject: 'Physics',
    color: 'oklch(0.78 0 65)',
    scores: [
      { dimension: 'Theory', value: 0.85 },
      { dimension: 'Problem Solving', value: 0.72 },
      { dimension: 'Speed', value: 0.64 },
      { dimension: 'Accuracy', value: 0.78 },
      { dimension: 'Application', value: 0.69 },
    ],
  },
  {
    subject: 'Chemistry',
    color: 'oklch(0.72 0 160)',
    scores: [
      { dimension: 'Theory', value: 0.78 },
      { dimension: 'Problem Solving', value: 0.65 },
      { dimension: 'Speed', value: 0.71 },
      { dimension: 'Accuracy', value: 0.82 },
      { dimension: 'Application', value: 0.58 },
    ],
  },
  {
    subject: 'Math',
    color: 'oklch(0.8 0 300)',
    scores: [
      { dimension: 'Theory', value: 0.74 },
      { dimension: 'Problem Solving', value: 0.88 },
      { dimension: 'Speed', value: 0.79 },
      { dimension: 'Accuracy', value: 0.66 },
      { dimension: 'Application', value: 0.81 },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Recent activity feed                                               */
/* ------------------------------------------------------------------ */

export interface ActivityItem {
  id: string;
  type: 'lesson' | 'quiz' | 'note' | 'doubt' | 'video' | 'live' | 'streak';
  title: string;
  subject: string;
  at: number;
}

export const RECENT_ACTIVITY: ActivityItem[] = [
  { id: 'ac1', type: 'video', title: "Watched 'Rolling Motion — Intuition'", subject: 'Physics', at: Date.now() - 1000*60*42 },
  { id: 'ac2', type: 'quiz', title: "Scored 4/5 on 'Rotational Dynamics — Quick Check'", subject: 'Physics', at: Date.now() - 1000*60*60*3 },
  { id: 'ac3', type: 'doubt', title: 'Asked about rolling cylinder acceleration', subject: 'Physics', at: Date.now() - 1000*60*60*26 },
  { id: 'ac4', type: 'note', title: "Updated note 'Rotational Dynamics — Key Formulas'", subject: 'Physics', at: Date.now() - 1000*60*60*29 },
  { id: 'ac5', type: 'lesson', title: "Completed 'Bayes' Theorem' topic", subject: 'Math', at: Date.now() - 1000*60*60*48 },
  { id: 'ac6', type: 'quiz', title: "Scored 5/5 on 'Probability — Bayes & Conditional'", subject: 'Math', at: Date.now() - 1000*60*60*54 },
  { id: 'ac7', type: 'streak', title: '47-day streak milestone reached', subject: '—', at: Date.now() - 1000*60*60*72 }
];

/* ------------------------------------------------------------------ */
/*  Notifications                                                      */
/* ------------------------------------------------------------------ */

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  at: number;
  read: boolean;
  kind: 'live' | 'quiz' | 'doubt' | 'streak' | 'system';
}

export const NOTIFICATIONS: NotificationItem[] = [
  { id: 'n1', title: '🔴 Live now: Rotational Dynamics marathon', body: 'Prof. Subramanian is solving problems live. 1,284 watching.', at: Date.now() - 1000*60*8, read: false, kind: 'live' },
  { id: 'n2', title: 'Quiz result', body: 'You scored 8/10 on Rotational Dynamics. +180 XP.', at: Date.now() - 1000*60*60*3, read: false, kind: 'quiz' },
  { id: 'n3', title: 'Doubt resolved', body: 'AI tutor answered your question about rolling cylinders.', at: Date.now() - 1000*60*60*25, read: true, kind: 'doubt' },
  { id: 'n4', title: '🔥 Streak milestone', body: '47 days! Keep it up — next badge at 100 days.', at: Date.now() - 1000*60*60*72, read: true, kind: 'streak' },
  { id: 'n5', title: 'New content', body: "'Carnot Cycle — The Ideal Heat Engine' added to Library.", at: Date.now() - 1000*60*60*96, read: true, kind: 'system' }
];

/* ------------------------------------------------------------------ */
/*  Time helpers (also exported for pages)                             */
/* ------------------------------------------------------------------ */

/** "M:SS" clock format for video durations. */
export function fmtDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** Relative time, supports future ("in 2 hr") and past ("3 hr ago"). */
export function fmtRelative(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 0) {
    const ahead = -diff;
    if (ahead < 1000 * 60 * 60) return `in ${Math.round(ahead / 60000)} min`;
    if (ahead < 1000 * 60 * 60 * 24) return `in ${Math.round(ahead / 3600000)} hr`;
    return `in ${Math.round(ahead / 86400000)} d`;
  }
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.round(diff / 60000)} min ago`;
  if (diff < 86400000) return `${Math.round(diff / 3600000)} hr ago`;
  return `${Math.round(diff / 86400000)} d ago`;
}

/** "4:30 PM" local time. */
export function fmtTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

/** "Mon, Jun 12" short date. */
export function fmtDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
