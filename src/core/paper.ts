import type { StyleSettings } from './types';

/** CSS px at 96dpi. 1pt = 1/72 in. */
export const DEFAULT_VIEW_SCALE = 40;

export const PX_PER_PT = 96 / 72;
/** 1cm = 28.3465pt, so a line's on-page length is its length in pt divided by this. */
export const PT_PER_CM = 28.3465;
export const STROKE_PT = 0.797;
export const FONT_PT = 11.25;
/** Dot radius and arrow length stay a fixed multiple of the stroke. */
export const DOT_TO_STROKE = 1.5;
export const ARROW_TO_STROKE = 8;
export const MARK_TO_STROKE = 8;
export const ARC_TO_STROKE = 16;
/** A hair of white after the last ink, so the stroke is not clipped. */
export const CROP_PAD_PT = 1.5;

export const ptToPx = (pt: number) => pt * PX_PER_PT;

/** Caption layout size in world units so mixed notes match paper type, not 1-em overlays. */
export function captionEm(fontSize = ptToPx(FONT_PT), viewScale = DEFAULT_VIEW_SCALE): number {
  return fontSize / viewScale;
}

/** World-unit wrap width that stays inside the 200px question portrait at the default view scale. */
export const CAPTION_FIT_WORLD = 4.5;
export const pxToPt = (px: number) => px / PX_PER_PT;
/** On-page centimetres of a length measured in viewBox pixels. */
export const pxToCm = (px: number) => pxToPt(px) / PT_PER_CM;

export function tiedInk(style: StyleSettings, stroke = style.stroke): StyleSettings {
  return {
    ...style,
    stroke,
    dotRadius: stroke * DOT_TO_STROKE,
    markSize: stroke * MARK_TO_STROKE,
    arcRadius: stroke * ARC_TO_STROKE,
  };
}

/** Line weight and label size stay on paper values until the sliders are reopened. */
export function lockedPaperInk(style: StyleSettings): StyleSettings {
  const stroke = ptToPx(STROKE_PT);
  return tiedInk({ ...style, stroke, fontSize: ptToPx(FONT_PT) }, stroke);
}

/** Angle arcs: radius (in 40-px-per-stroke units) and arc line thickness (pt) by angle size. */
const ANGLE_ARC_TABLE: readonly (readonly [number, number, number])[] = [
  [10, 1.8, 1.4], [15, 1.4, 1.5], [20, 1.2, 1.5], [25, 1, 1.6], [35, 0.8, 1.7], [45, 0.7, 1.7],
  [55, 0.6, 1.8], [65, 0.5, 1.9], [89, 0.45, 2.0], [110, 0.4, 2.1], [250, 0.3, 2.2], [360, 0.25, 2.9],
];
/** Arc radius and arc line thickness (both px) for an angle of `deg` degrees. Smaller angles get a bigger arc so the label fits. */
export function angleArcFor(deg: number, stroke: number): { r: number; width: number } {
  const d = Math.min(360, Math.max(0, Math.abs(deg)));
  const row = ANGLE_ARC_TABLE.find(([hi]) => d < hi) ?? ANGLE_ARC_TABLE[ANGLE_ARC_TABLE.length - 1];
  return { r: row[1] * 40 * stroke, width: ptToPx(row[2]) };
}

/** Barbed arrow head used by charts and axes: length factor, half width and notch depth (shares of the head length). */
export const HEAD_LEN = 1.35;
export const HEAD_BODY = 0.72;
export function barbedHead(tip: { x: number; y: number }, dir: { x: number; y: number }, len: number): { x: number; y: number }[] {
  const base = { x: tip.x - dir.x * len, y: tip.y - dir.y * len }, nx = -dir.y, ny = dir.x, w = len * 0.4;
  return [tip, { x: base.x + nx * w, y: base.y + ny * w }, { x: base.x + dir.x * len * 0.28, y: base.y + dir.y * len * 0.28 }, { x: base.x - nx * w, y: base.y - ny * w }];
}
