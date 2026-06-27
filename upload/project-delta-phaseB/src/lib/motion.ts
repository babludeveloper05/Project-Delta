/* ------------------------------------------------------------------ */
/*  Project Delta — Svelte motion & transition presets                 */
/*  (Replaces the prior framer-motion helpers.)                        */
/* ------------------------------------------------------------------ */

import { cubicOut, cubicIn } from 'svelte/easing';
import type { EasingFunction, TransitionConfig } from 'svelte/transition';
import { spring, type Spring } from 'svelte/motion';

/** Cubic-bezier(0.22, 1, 0.36, 1) — the canonical "smooth out" easing. */
export const easeOutExpo: EasingFunction = (t) => 1 - Math.pow(2, -10 * t);

/** Cubic-bezier(0.4, 0, 0.2, 1) — the canonical "material" ease. */
export const easeMaterial: EasingFunction = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** Spring preset for the nav pill. */
export const navSpringOpts = { stiffness: 380, damping: 32, mass: 0.9 };

/** Make a spring-bound motion value. */
export function makeSpring(initial = 0): Spring<number> {
  return spring(initial, navSpringOpts);
}

/** Svelte `in:` transition — slide up + fade, staggered. */
export function enter(
  node: Element,
  opts: { delay?: number; duration?: number; y?: number } = {}
): TransitionConfig {
  const { delay = 0, duration = 320, y = 12 } = opts;
  return {
    delay,
    duration,
    easing: cubicOut,
    css: (t) => `opacity:${t}; transform: translateY(${(1 - t) * y}px) scale(${0.98 + 0.02 * t});`
  };
}

/** Svelte `out:` transition — fade + tiny scale. */
export function exit(
  node: Element,
  opts: { delay?: number; duration?: number } = {}
): TransitionConfig {
  const { delay = 0, duration = 200 } = opts;
  return {
    delay,
    duration,
    easing: cubicIn,
    css: (t) => `opacity:${t}; transform: scale(${0.97 + 0.03 * t});`
  };
}

/** Svelte `in:` 3D page-enter transition. dir: 1 = forward, -1 = back. */
export function pageEnter(
  node: Element,
  opts: { dir?: 1 | -1; reduce?: boolean } = {}
): TransitionConfig {
  const dir = opts.dir ?? 1;
  const reduce = opts.reduce ?? false;
  if (reduce) {
    return { duration: 180, easing: cubicOut, css: (t) => `opacity:${t};` };
  }
  return {
    duration: 420,
    easing: cubicOut,
    css: (t) => {
      const x = (1 - t) * dir * 48;
      const z = (1 - t) * -180;
      const scale = 0.94 + 0.06 * t;
      const blur = (1 - t) * 6;
      return `opacity:${t}; transform: translateX(${x}px) translateZ(${z}px) scale(${scale}); filter: blur(${blur}px);`;
    }
  };
}

/** Svelte `out:` 3D page-exit transition. */
export function pageExit(
  node: Element,
  opts: { dir?: 1 | -1; reduce?: boolean } = {}
): TransitionConfig {
  const dir = opts.dir ?? 1;
  const reduce = opts.reduce ?? false;
  if (reduce) {
    return { duration: 160, easing: cubicIn, css: (t) => `opacity:${t};` };
  }
  return {
    duration: 320,
    easing: cubicIn,
    css: (t) => {
      const x = (1 - t) * dir * -48;
      const z = (1 - t) * -180;
      const scale = 0.94 + 0.06 * t;
      const blur = (1 - t) * 6;
      return `opacity:${t}; transform: translateX(${x}px) translateZ(${z}px) scale(${scale}); filter: blur(${blur}px);`;
    }
  };
}

/** Svelte `in:` overlay scale-in (Spotlight, modals). */
export function scaleIn(node: Element, opts: { duration?: number } = {}): TransitionConfig {
  const { duration = 220 } = opts;
  return {
    duration,
    easing: cubicOut,
    css: (t) => `opacity:${t}; transform: scale(${0.96 + 0.04 * t}) translateY(${(1 - t) * 8}px);`
  };
}

/** Svelte `out:` overlay scale-out. */
export function scaleOut(node: Element, opts: { duration?: number } = {}): TransitionConfig {
  const { duration = 160 } = opts;
  return {
    duration,
    easing: cubicIn,
    css: (t) => `opacity:${t}; transform: scale(${0.96 + 0.04 * t}) translateY(${(1 - t) * 8}px);`
  };
}

/** Simple fade. */
export function fade(node: Element, opts: { duration?: number } = {}): TransitionConfig {
  const { duration = 180 } = opts;
  return { duration, easing: cubicOut, css: (t) => `opacity:${t};` };
}
