import { clsx, type ClassValue } from 'clsx';

/** Tailwind-friendly className combiner. */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

/**
 * Inject an alpha channel into a color string.
 *   tint('oklch(0.78 0 65)', 0.13) → 'oklch(0.78 0 65 / 0.13)'
 *   tint('#ff0000', 0.5)            → '#ff000080'
 * This is the semantics used by the original Project Delta UI helpers.
 */
export function tint(color: string, alpha: number): string {
  if (color.startsWith('oklch(')) {
    const inner = color.slice('oklch('.length, color.endsWith(')') ? -1 : undefined);
    return `oklch(${inner} / ${alpha})`;
  }
  if (color.startsWith('#')) {
    const a = Math.round(alpha * 255)
      .toString(16)
      .padStart(2, '0');
    return color + a;
  }
  return color;
}

/** Lighten/darken an oklch color by adjusting its L channel. amt in [-1, 1]. */
export function tintL(oklchStr: string, amt: number): string {
  const m = oklchStr.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)/);
  if (!m) return oklchStr;
  const [, lStr, c, h] = m;
  const l = Math.max(0, Math.min(1, parseFloat(lStr) + amt));
  return `oklch(${l.toFixed(3)} ${c} ${h})`;
}

/** Greeting by local hour. */
export function greeting(d = new Date()): string {
  const h = d.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

/** Clamp a number. */
export function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

/** Range helper. */
export function range(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

/** Slugify. */
export function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Random id. */
export function uid(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Initials from a name. */
export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

/** SVG data URI helper. */
export function svgDataUri(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
