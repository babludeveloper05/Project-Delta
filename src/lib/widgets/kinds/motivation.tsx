'use client';

import { Quote } from 'lucide-react';
import { GhostButton } from '@/lib/delta-ui';
import type { TabId } from '@/lib/store/delta';

interface MotivationData {
  quote: string;
  author: string;
}

interface MotivationWidgetProps {
  data: MotivationData;
  onNavigate: (tab: TabId) => void;
}

export function MotivationWidget({ data, onNavigate }: MotivationWidgetProps) {
  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Quote className="size-4 text-primary" />
        <span className="text-sm font-semibold text-foreground">Motivation</span>
      </div>

      {/* Quote */}
      <div className="flex-1 flex flex-col justify-center gap-2">
        <blockquote className="text-sm leading-relaxed text-foreground/90 italic">
          &ldquo;{data.quote}&rdquo;
        </blockquote>
        <span className="text-xs text-muted-foreground">— {data.author}</span>
      </div>

      {/* CTA */}
      <div className="flex justify-end">
        <GhostButton
          size="sm"
          onClick={() => onNavigate('achievements')}
        >
          View achievements
        </GhostButton>
      </div>
    </div>
  );
}
