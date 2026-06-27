'use client';

import { CalendarCheck } from 'lucide-react';
import { Badge } from '@/lib/delta-ui';
import { cn } from '@/lib/delta-utils';

interface PlanItem {
  time: string;
  title: string;
  subject: string;
  color: string;
}

interface TodayPlanData {
  items: PlanItem[];
}

interface TodayPlanWidgetProps {
  data: TodayPlanData;
  onNavigate: (tab: string) => void;
}

export function TodayPlanWidget({ data }: TodayPlanWidgetProps) {
  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarCheck className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Today&apos;s Plan</span>
        </div>
        <Badge variant="default" size="sm">{data.items.length} items</Badge>
      </div>

      {/* Item list */}
      <div className="flex flex-col gap-2 flex-1 min-h-0 overflow-y-auto scroll-thin">
        {data.items.map((item, i) => (
          <div
            key={i}
            className="flex items-center gap-3 py-1.5"
          >
            <span className="text-xs tabular-nums text-muted-foreground w-12 shrink-0">
              {item.time}
            </span>
            <span
              className="size-2 rounded-full shrink-0"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-sm text-foreground truncate flex-1">
              {item.title}
            </span>
            <span className={cn(
              'text-[0.65rem] px-1.5 py-0.5 rounded-md shrink-0',
              'bg-white/5 text-muted-foreground',
            )}>
              {item.subject}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
