'use client';

import type { ReactNode } from 'react';
import type { DashboardWidget, TabId } from '@/lib/store/delta';
import { GlassCard } from '@/lib/delta-ui';
import { cn } from '@/lib/delta-utils';
import { definitions } from './definitions/registry';
import { findBehavior } from './behaviors';
import type { NavigationBehavior, RendererBehavior } from './behaviors';

interface NodeProps {
  widget: DashboardWidget;
  data: unknown;
  onNavigate: (tab: TabId) => void;
}

/**
 * Node — the ONLY widget chrome component.
 *
 * Looks up the NodeDefinition from the registry, resolves renderer and
 * navigation behaviors, and wraps the rendered content in a GlassCard.
 * If a navigation behavior exists the entire card becomes clickable.
 */
export function Node({ widget, data, onNavigate }: NodeProps) {
  const def = definitions[widget.type];

  if (!def) {
    return (
      <GlassCard className="p-4">
        <p className="text-sm text-muted-foreground">Unknown widget: {widget.type}</p>
      </GlassCard>
    );
  }

  const rendererB = findBehavior<RendererBehavior>(def.behaviors, 'renderer');
  const navB = findBehavior<NavigationBehavior>(def.behaviors, 'navigation');

  if (!rendererB) {
    return (
      <GlassCard className="p-4">
        <p className="text-sm text-muted-foreground">No renderer for: {widget.type}</p>
      </GlassCard>
    );
  }

  const Renderer = rendererB.component;

  const content: ReactNode = (
    <Renderer data={data} onNavigate={onNavigate} />
  );

  const cardClass = cn(
    'delta-component-enter',
    def.cardClass,
  );

  if (navB) {
    return (
      <button
        type="button"
        onClick={() => onNavigate(navB.target)}
        aria-label={navB.label}
        className={cn(
          'block text-left w-full h-full rounded-2xl',
          'transition-transform duration-200 hover:-translate-y-0.5',
          'delta-focusable',
        )}
      >
        <GlassCard className={cardClass} hover>
          {content}
        </GlassCard>
      </button>
    );
  }

  return (
    <GlassCard className={cardClass}>
      {content}
    </GlassCard>
  );
}
