'use client';

import { useState } from 'react';
import { Target, Check, Plus, X } from 'lucide-react';
import { cn } from '@/lib/delta-utils';
import { useDelta } from '@/lib/store/delta';

interface GoalTrackerData {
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
 * Goal state lives in the persisted delta store (Round 5 promotion),
 * so checkboxes survive page reloads. Uses only the `renderer` behavior.
 */
export function GoalTrackerWidget({ data }: GoalTrackerWidgetProps) {
  const goals = useDelta((s) => s.goals);
  const toggleGoal = useDelta((s) => s.toggleGoal);
  const addGoal = useDelta((s) => s.addGoal);
  const removeGoal = useDelta((s) => s.removeGoal);
  const [newGoalText, setNewGoalText] = useState('');
  const [adding, setAdding] = useState(false);

  const weeklyHoursStudied = data.weeklyHoursStudied ?? 0;
  const weeklyHoursGoal = data.weeklyHoursGoal ?? 20;
  const hourProgress = Math.min(1, weeklyHoursStudied / weeklyHoursGoal);

  const completedCount = goals.filter((g) => g.done).length;
  const totalCount = goals.length;

  // Ring geometry
  const RADIUS = 38;
  const CIRC = 2 * Math.PI * RADIUS;
  const dashOffset = CIRC * (1 - hourProgress);

  function addNewGoal() {
    const text = newGoalText.trim();
    if (!text) return;
    addGoal(text);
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
            <div
              key={goal.id}
              className="group flex items-center gap-2 rounded-md px-1.5 py-1 transition-all duration-150 hover:bg-white/[0.04] hover:translate-x-0.5"
            >
              <button
                type="button"
                onClick={() => toggleGoal(goal.id)}
                className={cn(
                  'flex items-center gap-2 text-left flex-1 min-w-0',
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
              <button
                type="button"
                onClick={() => removeGoal(goal.id)}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity shrink-0 p-0.5"
                aria-label="Remove goal"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}

          {/* Add goal input */}
          {adding ? (
            <div className="flex items-center gap-1 px-1.5 py-1">
              <input
                type="text"
                value={newGoalText}
                onChange={(e) => setNewGoalText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addNewGoal();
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
