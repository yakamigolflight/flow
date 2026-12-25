'use client';
import { useId, useLayoutEffect, useRef, useState } from 'react';

const EDGE = 16, STRENGTH = 44;

/**
 * Bends the page behind the edges of a glass element, like a real lens. Render `svg` anywhere next to the element.
 * Skipped on touch screens, where it would cost frames while scrolling.
 * Only Chromium can run an SVG filter on a backdrop; other browsers keep the plain blur from .glass-panel.
 * The filter reads a picture of the element: red moves pixels sideways, blue up and down, half of each not at all.
 */
export function useLens<T extends HTMLElement>(radius: number) {
  const ref = useRef<T>(null);
  const id = 'lens' + useId().replace(/\W/g, '');
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    if (!ref.current || !('userAgentData' in navigator) || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const watch = new ResizeObserver(([e]) => { const b = e.borderBoxSize[0]; setSize({ w: Math.round(b.inlineSize), h: Math.round(b.blockSize) }); });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  if (!size) return { ref, style: undefined, svg: null };
  const { w, h } = size, box = `width="${w}" height="${h}"`;
  const fade = (name: string, color: string, dir: string) => `<linearGradient id="${name}" ${dir}><stop stop-color="${color}"/><stop offset="1" stop-color="#000"/></linearGradient>`;
  const map = `<svg xmlns="http://www.w3.org/2000/svg" ${box}><defs>${fade('x', '#f00', 'x1="1" x2="0" y1="0" y2="0"')}${fade('y', '#00f', 'x1="0" x2="0" y1="1" y2="0"')}</defs>`
    + `<rect ${box} fill="#800080"/><rect ${box} rx="${radius}" fill="url(#x)"/><rect ${box} rx="${radius}" fill="url(#y)" style="mix-blend-mode:screen"/>`
    + `<rect x="${EDGE}" y="${EDGE}" width="${Math.max(0, w - 2 * EDGE)}" height="${Math.max(0, h - 2 * EDGE)}" rx="${Math.max(0, radius - EDGE)}" fill="#800080" style="filter:blur(7px)"/></svg>`;
  return {
    ref,
    style: { backdropFilter: `blur(6px) url(#${id}) saturate(1.6)` },
    svg: <svg width="0" height="0" className="absolute" aria-hidden><filter id={id} x="0" y="0" width={w} height={h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
      <feImage href={'data:image/svg+xml,' + encodeURIComponent(map)} x="0" y="0" width={w} height={h} result="map" />
      <feDisplacementMap in="SourceGraphic" in2="map" scale={STRENGTH} xChannelSelector="R" yChannelSelector="B" />
    </filter></svg>,
  };
}
