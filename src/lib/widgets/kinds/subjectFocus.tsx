'use client';

import { Target } from 'lucide-react';
import type { TabId } from '@/lib/store/delta';

interface SubjectEntry {
  glyph: string;
  name: string;
  color: string;
  progress: number;
}

interface SubjectFocusData {
  subjects: SubjectEntry[];
}

interface SubjectFocusWidgetProps {
  data: SubjectFocusData;
  onNavigate: (tab: TabId) => void;
}

export function SubjectFocusWidget({ data, onNavigate }: SubjectFocusWidgetProps) {
  return (
    <div className="flex flex-col gap-3 p-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="size-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Subject Focus</span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('syllabus')}
          className="text-xs text-primary hover:underline underline-offset-2 transition-colors"
        >
          View syllabus →
        </button>
      </div>

      {/* Subject bars */}
      <div className="flex flex-col gap-3 flex-1 min-h-0 justify-center">
        {data.subjects.map((s) => (
          <div key={s.name} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <span className="text-base leading-none">{s.glyph}</span>
              <span className="text-sm text-foreground flex-1">{s.name}</span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {Math.round(s.progress * 100)}%
              </span>
            </div>
            <div
              className="w-full overflow-hidden rounded-full bg-muted"
              style={{ height: 5 }}
              role="progressbar"
              aria-valuenow={Math.round(s.progress * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${s.progress * 100}%`,
                  backgroundColor: s.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
