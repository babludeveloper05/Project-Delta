'use client';

import { useState } from 'react';
import { Target, Check, Plus } from 'lucide-react';
import { cn } from '@/lib/delta-utils';

interface Goal {
  id: string;
  label: string;
  done: boolean;
}

interface GoalTrackerData {
  goals: Goal[];
  weeklyHoursStudied: number;
  weeklyHoursGoal: number;
}

interface GoalTrackerWidgetProps {
  data: GoalTrackerData;
  onNavigate: (tab: string) => void;
}

/**
 * GoalTracker — weekly study goals with interactive checkboxes and a
 * circular progress ring showing hours-studied vs. weekly target.
 *
 * Uses only the `renderer` behavior (Phase B). Goal state is local to
 * the widget for this round — promoting it to the store would be a
 * Phase C datasource trigger.
 */
export function GoalTrackerWidget({ data }: GoalTrackerWidgetProps) {
  const [goals, setGoals] = useState<Goal[]>(data.goals ?? []);
  const [newGoalText, setNewGoalText] = useState('');
  const [adding, setAdding] = useState(false);

  const weeklyHoursStudied = data.weeklyHoursStudied ?? 0;
  const weeklyHoursGoal = data.weeklyHoursGoal ?? 20;
  const hourProgress = Math.min(1, weeklyHoursStudied / weeklyHoursGoal);

  const completedCount = goals.filter((g) => g.done).length;
  const totalCount = goals.length;
  const goalProgress = totalCount > 0 ? completedCount / totalCount : 0;

  // Ring geometry
  const RADIUS = 38;
  const CIRC = 2 * Math.PI * RADIUS;
  const dashOffset = CIRC * (1 - hourProgress);

  function toggleGoal(id: string) {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, done: !g.done } : g)));
  }

  function addGoal() {
    const text = newGoalText.trim();
    if (!text) return;
    setGoals((prev) => [...prev, { id: `g-${Date.now()}`, label: text, done: false }]);
    setNewGoalText('');
    setAdding(false);
  }

  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Weekly Goals</span>
        </div>
        <span className="text-[0.65rem] text-muted-foreground tabular-nums">
          {completedCount}/{totalCount} done
        </span>
      </div>

      <div className="flex items-center gap-4 flex-1 min-h-0">
        {/* Progress ring */}
        <div className="relative shrink-0" style={{ width: 88, height: 88 }}>
          <svg width={88} height={88} viewBox="0 0 88 88" className="-rotate-90">
            {/* Track */}
            <circle
              cx={44}
              cy={44}
              r={RADIUS}
              fill="none"
              stroke="oklch(1 0 0 / 0.06)"
              strokeWidth={6}
            />
            {/* Progress */}
            <circle
              cx={44}
              cy={44}
              r={RADIUS}
              fill="none"
              stroke="oklch(0.78 0 65)"
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray={CIRC}
              strokeDashoffset={dashOffset}
              style={{
                transition: 'stroke-dashoffset 0.6s ease',
                filter: 'drop-shadow(0 0 4px oklch(0.78 0 65 / 0.5))',
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-base font-bold tabular-nums text-foreground leading-none">
              {weeklyHoursStudied}h
            </span>
            <span className="text-[0.6rem] text-muted-foreground mt-0.5">
              / {weeklyHoursGoal}h
            </span>
          </div>
        </div>

        {/* Goal list */}
        <div className="flex-1 flex flex-col gap-1 min-w-0 max-h-[120px] overflow-y-auto scroll-thin">
          {goals.length === 0 && !adding && (
            <p className="text-xs text-muted-foreground italic px-1 py-2">
              No goals yet — add one to get started.
            </p>
          )}
          {goals.map((goal) => (
            <button
              key={goal.id}
              type="button"
              onClick={() => toggleGoal(goal.id)}
              className={cn(
                'flex items-center gap-2 text-left rounded-md px-1.5 py-1 transition-colors hover:bg-white/[0.04]',
                goal.done && 'opacity-50',
              )}
            >
              <span
                className={cn(
                  'grid place-items-center size-4 rounded border shrink-0 transition-colors',
                  goal.done
                    ? 'bg-primary border-primary text-primary-foreground'
                    : 'border-border/60',
                )}
              >
                {goal.done && <Check className="size-2.5" />}
              </span>
              <span
                className={cn(
                  'text-xs text-foreground flex-1 truncate',
                  goal.done && 'line-through',
                )}
              >
                {goal.label}
              </span>
            </button>
          ))}

          {/* Add goal input */}
          {adding ? (
            <div className="flex items-center gap-1 px-1.5 py-1">
              <input
                type="text"
                value={newGoalText}
                onChange={(e) => setNewGoalText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addGoal();
                  if (e.key === 'Escape') {
                    setAdding(false);
                    setNewGoalText('');
                  }
                }}
                placeholder="New goal..."
                autoFocus
                className="delta-focusable flex-1 bg-white/5 border border-border rounded px-1.5 py-0.5 text-xs text-foreground outline-none focus:border-primary/50"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex items-center gap-1.5 text-left rounded-md px-1.5 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <Plus className="size-3" />
              <span>Add goal</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
