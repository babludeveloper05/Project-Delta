'use client';

import { TrendingUp } from 'lucide-react';
import { Badge, ProgressBar, Stat } from '@/lib/delta-ui';

interface QuickStatsData {
  xpK: string;
  rank: number;
  totalRanks: number;
  todayXp: number;
}

interface QuickStatsWidgetProps {
  data: QuickStatsData;
  onNavigate: (tab: string) => void;
}

export function QuickStatsWidget({ data }: QuickStatsWidgetProps) {
  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Quick Stats</span>
        </div>
        <Badge variant="success" size="sm">+{data.todayXp} today</Badge>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        <Stat
          label="XP"
          value={data.xpK}
          accent
          icon={<TrendingUp className="size-3.5" />}
        />
        <Stat
          label="Rank"
          value={`#${data.rank}`}
          delta={`of ${data.totalRanks}`}
        />
      </div>

      {/* Rank progress */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[0.65rem] text-muted-foreground">Rank progress</span>
          <span className="text-[0.65rem] tabular-nums text-muted-foreground">
            #{data.rank} → #{Math.max(1, data.rank - 1)}
          </span>
        </div>
        <ProgressBar
          value={1 - (data.rank - 1) / data.totalRanks}
          height={5}
        />
      </div>
    </div>
  );
}
