'use client';

/* ------------------------------------------------------------------ */
/*  OnboardingFlow — multi-step welcome / setup flow for Project Delta */
/*                                                                    */
/*  Renders null when `onboarded === true`. Otherwise shows a         */
/*  full-screen glass modal (z-[150]) walking the user through 4      */
/*  steps: Welcome → Profile → Theme → Finish.                        */
/*                                                                    */
/*  Escape is intentionally NOT handled — the user must either        */
/*  complete the flow or click the "Skip onboarding" link.            */
/* ------------------------------------------------------------------ */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Triangle,
  Moon,
  Sun,
  Monitor,
  ArrowRight,
  ArrowLeft,
  Check,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import { useDelta, type ThemeMode } from '@/lib/store/delta';
import { cn } from '@/lib/delta-utils';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const TOTAL_STEPS = 4;

const EXAM_OPTIONS = [
  'JEE Main 2026',
  'JEE Advanced 2026',
  'NEET 2026',
  'CBSE Class 12 2026',
] as const;

interface ThemeOption {
  value: ThemeMode;
  label: string;
  icon: typeof Moon;
}

const THEME_OPTIONS: ThemeOption[] = [
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
];

// Shared easing — matches Spotlight / ShortcutsHelp for consistency.
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/* ------------------------------------------------------------------ */
/*  Small presentational helpers                                       */
/* ------------------------------------------------------------------ */

function StepHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="space-y-1.5">
      <h2 className="text-2xl font-bold text-foreground">{title}</h2>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </div>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <span className="text-xs font-medium text-muted-foreground">{children}</span>
  );
}

const inputClass =
  'w-full bg-white/5 border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50 transition-colors placeholder:text-muted-foreground/60';

function SummaryRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="shrink-0">{icon}</span>
        {label}
      </span>
      <span className="text-xs font-semibold text-foreground truncate max-w-[60%] text-right">
        {value}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  OnboardingFlow                                                     */
/* ------------------------------------------------------------------ */

export function OnboardingFlow() {
  const onboarded = useDelta((s) => s.onboarded);
  const completeOnboarding = useDelta((s) => s.completeOnboarding);
  const profile = useDelta((s) => s.profile);
  const setProfile = useDelta((s) => s.setProfile);
  const theme = useDelta((s) => s.theme);
  const setTheme = useDelta((s) => s.setTheme);

  const [step, setStep] = useState(1);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Focus the first input when the profile step appears.
  // Deferred one tick so AnimatePresence has mounted the field.
  useEffect(() => {
    if (step !== 2) return;
    const t = window.setTimeout(() => nameInputRef.current?.focus(), 80);
    return () => window.clearTimeout(t);
  }, [step]);

  // Guard: render nothing for already-onboarded users.
  if (onboarded) return null;

  const canAdvance = step !== 2 || profile.name.trim().length > 0;

  const handleNext = () => {
    if (canAdvance && step < TOTAL_STEPS) setStep((s) => s + 1);
  };
  const handleBack = () => {
    if (step > 1) setStep((s) => s - 1);
  };
  // Round 7 — finish seeds exam-specific starter goals + note via
  // completeOnboarding() rather than a bare setOnboarded(true). The
  // action is idempotent (no duplicate labels / notes) so replaying
  // onboarding from Settings will not stack duplicates.
  const handleFinish = () => completeOnboarding();
  const handleSkip = () => completeOnboarding();

  const progressPct = (step / TOTAL_STEPS) * 100;

  return (
    <div className="fixed inset-0 z-[150] grid place-items-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-md"
        aria-hidden="true"
      />

      {/* Modal card */}
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Project Delta onboarding"
        className={cn(
          'relative w-full max-w-lg p-8 rounded-3xl glass-strong',
          'border border-white/[0.06] shadow-2xl',
        )}
        initial={{ scale: 0.95, opacity: 0, y: 8 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE }}
      >
        {/* Progress indicator */}
        <div className="mb-6">
          <div
            className="h-1 rounded-full bg-white/5 overflow-hidden"
            role="progressbar"
            aria-label="Onboarding progress"
            aria-valuemin={1}
            aria-valuemax={TOTAL_STEPS}
            aria-valuenow={step}
          >
            <motion.div
              className="h-full bg-primary rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.4, ease: EASE }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[0.65rem] text-muted-foreground/70 tabular-nums">
            <span>
              Step {step} of {TOTAL_STEPS}
            </span>
            <span>
              {step < TOTAL_STEPS
                ? `${TOTAL_STEPS - step} step${TOTAL_STEPS - step > 1 ? 's' : ''} left`
                : 'Ready to go'}
            </span>
          </div>
        </div>

        {/* Step body — slide/fade between steps */}
        <div className="min-h-[280px] flex flex-col justify-center">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -40, opacity: 0 }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              {step === 1 && (
                <div className="flex flex-col items-center text-center gap-5 py-4">
                  <Triangle className="size-16 text-primary fill-primary" />
                  <div className="space-y-1.5">
                    <h2 className="text-2xl font-bold text-foreground">
                      Welcome to Project Delta
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Your spatial learning OS for JEE 2026
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/[0.03] px-3 py-1 text-[0.7rem] text-muted-foreground">
                    <Sparkles className="size-3.5 text-primary" />
                    <span>4 quick steps · about 30 seconds</span>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4 py-1">
                  <StepHeading
                    title="Set up your profile"
                    subtitle="A few details so we can personalize your dashboard."
                  />
                  <div className="space-y-3">
                    <label className="block space-y-1.5">
                      <FieldLabel>Name</FieldLabel>
                      <input
                        ref={nameInputRef}
                        type="text"
                        value={profile.name}
                        onChange={(e) => setProfile({ name: e.target.value })}
                        placeholder="Your name"
                        autoComplete="off"
                        className={inputClass}
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <FieldLabel>Exam</FieldLabel>
                      <select
                        value={profile.exam}
                        onChange={(e) => setProfile({ exam: e.target.value })}
                        className={inputClass}
                      >
                        {EXAM_OPTIONS.map((opt) => (
                          <option
                            key={opt}
                            value={opt}
                            className="bg-background text-foreground"
                          >
                            {opt}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1.5">
                      <FieldLabel>Bio</FieldLabel>
                      <textarea
                        value={profile.bio}
                        onChange={(e) => setProfile({ bio: e.target.value })}
                        placeholder="What are you studying right now?"
                        className={cn(inputClass, 'min-h-[80px] resize-none')}
                      />
                    </label>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4 py-1">
                  <StepHeading
                    title="Choose your theme"
                    subtitle="Pick how Delta looks. You can change this later in Settings."
                  />
                  <div className="grid grid-cols-3 gap-3">
                    {THEME_OPTIONS.map((opt) => {
                      const selected = theme === opt.value;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setTheme(opt.value)}
                          aria-label={`Use ${opt.label} theme`}
                          aria-pressed={selected}
                          className={cn(
                            'p-4 rounded-xl border text-center transition-colors',
                            selected
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/40',
                          )}
                        >
                          <Icon
                            className={cn(
                              'size-6 mx-auto mb-2',
                              selected ? 'text-primary' : 'text-foreground',
                            )}
                          />
                          <span
                            className={cn(
                              'text-xs font-medium',
                              selected ? 'text-primary' : 'text-foreground',
                            )}
                          >
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="flex flex-col items-center text-center gap-4 py-2">
                  <span className="grid place-items-center size-16 rounded-full bg-primary/10">
                    <Check className="size-8 text-primary" />
                  </span>
                  <div className="space-y-1.5">
                    <h2 className="text-2xl font-bold text-foreground">
                      You&apos;re all set!
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Here&apos;s a quick summary of your setup.
                    </p>
                  </div>
                  <div className="w-full rounded-xl border border-border bg-white/[0.02] p-4 space-y-2.5 text-left">
                    <SummaryRow
                      icon={<Sparkles className="size-3.5 text-muted-foreground" />}
                      label="Name"
                      value={profile.name.trim() || '—'}
                    />
                    <SummaryRow
                      icon={
                        <GraduationCap className="size-3.5 text-muted-foreground" />
                      }
                      label="Exam"
                      value={profile.exam}
                    />
                    <SummaryRow
                      icon={
                        theme === 'dark' ? (
                          <Moon className="size-3.5 text-muted-foreground" />
                        ) : theme === 'light' ? (
                          <Sun className="size-3.5 text-muted-foreground" />
                        ) : (
                          <Monitor className="size-3.5 text-muted-foreground" />
                        )
                      }
                      label="Theme"
                      value={theme.charAt(0).toUpperCase() + theme.slice(1)}
                    />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer navigation */}
        <div className="mt-6 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1}
              className={cn(
                'inline-flex items-center gap-1.5 text-sm transition-colors',
                step === 1
                  ? 'text-muted-foreground/40 cursor-not-allowed'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <ArrowLeft className="size-4" />
              Back
            </button>

            {step < TOTAL_STEPS ? (
              <button
                type="button"
                onClick={handleNext}
                disabled={!canAdvance}
                className={cn(
                  'inline-flex items-center gap-1.5 bg-primary text-primary-foreground',
                  'rounded-full px-6 py-2.5 text-sm font-semibold',
                  'hover:opacity-90 transition-opacity',
                  !canAdvance &&
                    'opacity-40 cursor-not-allowed hover:opacity-40',
                )}
              >
                Next
                <ArrowRight className="size-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className={cn(
                  'inline-flex items-center gap-1.5 bg-primary text-primary-foreground',
                  'rounded-full px-6 py-2.5 text-sm font-semibold',
                  'hover:opacity-90 transition-opacity',
                )}
              >
                <Sparkles className="size-4" />
                Start studying
              </button>
            )}
          </div>

          {/* Skip link — bottom right */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSkip}
              className="text-[0.7rem] text-muted-foreground/60 hover:text-muted-foreground transition-colors"
            >
              Skip onboarding →
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
