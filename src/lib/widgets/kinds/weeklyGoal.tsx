'use client';

import { Target } from 'lucide-react';
import { Badge, ProgressBar } from '@/lib/delta-ui';

interface WeeklyGoalData {
  hours: number;
  minutes: number;
  goalHours: number;
  currentMinutes: number;
}

interface WeeklyGoalWidgetProps {
  data: WeeklyGoalData;
  onNavigate: (tab: string) => void;
}

export function WeeklyGoalWidget({ data }: WeeklyGoalWidgetProps) {
  const goalMinutes = data.goalHours * 60;
  const progress = Math.min(1, data.currentMinutes / goalMinutes);
  const remaining = Math.max(0, goalMinutes - data.currentMinutes);
  const remHrs = Math.floor(remaining / 60);
  const remMin = Math.round(remaining % 60);

  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Weekly Goal</span>
        </div>
        <Badge variant="default" size="sm">Weekly</Badge>
      </div>

      {/* Time display */}
      <div className="flex items-baseline gap-1.5 mt-1">
        <span className="text-3xl font-bold tabular-nums text-foreground">
          {data.hours}
        </span>
        <span className="text-sm text-muted-foreground">h</span>
        <span className="text-3xl font-bold tabular-nums text-foreground">
          {data.minutes}
        </span>
        <span className="text-sm text-muted-foreground">m</span>
      </div>

      {/* Goal progress */}
      <div className="flex flex-col gap-1.5">
        <ProgressBar value={progress} height={6} />
        <div className="flex items-center justify-between">
          <span className="text-[0.65rem] text-muted-foreground">
            of {data.goalHours}h goal
          </span>
          <span className="text-[0.65rem] text-muted-foreground">
            {remHrs > 0 ? `${remHrs}h ${remMin}m` : `${remMin}m`} left
          </span>
        </div>
      </div>
    </div>
  );
}
