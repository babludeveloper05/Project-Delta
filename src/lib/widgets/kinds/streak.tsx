'use client';

import { Flame } from 'lucide-react';
import { Badge, ProgressBar } from '@/lib/delta-ui';
import { cn } from '@/lib/delta-utils';

interface StreakData {
  streak: number;
  bars: number[];
}

interface StreakWidgetProps {
  data: StreakData;
  onNavigate: (tab: string) => void;
}

export function StreakWidget({ data }: StreakWidgetProps) {
  const maxBar = Math.max(...data.bars, 1);

  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="delta-flame">
            <Flame className="size-5 text-primary" />
          </span>
          <span className="text-2xl font-bold tabular-nums text-foreground">
            {data.streak}
          </span>
          <span className="text-sm text-muted-foreground">day streak</span>
        </div>
        <Badge variant="primary" size="sm">Streak</Badge>
      </div>

      {/* Sparkline */}
      <div className="flex items-end gap-[3px] h-8 flex-1 min-h-0">
        {data.bars.map((v, i) => (
          <div
            key={i}
            className={cn(
              'flex-1 rounded-sm transition-all duration-300',
              i === data.bars.length - 1
                ? 'bg-primary'
                : 'bg-primary/25',
            )}
            style={{ height: `${Math.max(8, (v / maxBar) * 100)}%` }}
          />
        ))}
      </div>

      {/* Subtle progress bar — 47/100 toward Century Club */}
      <div className="flex items-center gap-2">
        <span className="text-[0.65rem] text-muted-foreground">Century Club</span>
        <ProgressBar value={data.streak / 100} height={4} className="flex-1" />
        <span className="text-[0.65rem] tabular-nums text-muted-foreground">{data.streak}%</span>
      </div>
    </div>
  );
}
