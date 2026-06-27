'use client';

import { Clock, BookOpen, HelpCircle, FileText, Video, Radio, Flame, Trophy } from 'lucide-react';
import { fmtRelative } from '@/lib/data/seed';
import type { ActivityItem } from '@/lib/data/seed';
import { cn } from '@/lib/delta-utils';
import { Time } from '@/components/Time';

interface RecentActivityData {
  items: ActivityItem[];
}

interface RecentActivityWidgetProps {
  data: RecentActivityData;
  onNavigate: (tab: string) => void;
}

const TYPE_ICON: Record<ActivityItem['type'], React.ReactNode> = {
  lesson: <BookOpen className="size-3.5" />,
  quiz: <Trophy className="size-3.5" />,
  note: <FileText className="size-3.5" />,
  doubt: <HelpCircle className="size-3.5" />,
  video: <Video className="size-3.5" />,
  live: <Radio className="size-3.5" />,
  streak: <Flame className="size-3.5" />,
};

export function RecentActivityWidget({ data }: RecentActivityWidgetProps) {
  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Recent Activity</span>
        </div>
        <span className="text-[0.65rem] text-muted-foreground">{data.items.length} items</span>
      </div>

      {/* Activity list */}
      <div className="flex flex-col gap-1.5 flex-1 min-h-0 overflow-y-auto scroll-thin">
        {data.items.map((item) => (
          <div
            key={item.id}
            className="flex items-start gap-2.5 py-1.5 group"
          >
            <span className="mt-0.5 flex-shrink-0 text-muted-foreground group-hover:text-primary transition-colors">
              {TYPE_ICON[item.type]}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-foreground leading-snug line-clamp-2">
                {item.title}
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[0.65rem] text-muted-foreground">
                  {item.subject}
                </span>
                <span className="text-[0.65rem] text-muted-foreground/60">·</span>
                <span className="text-[0.65rem] text-muted-foreground">
                  <Time ts={item.at} format={fmtRelative} />
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
