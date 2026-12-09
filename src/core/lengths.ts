import { geometryOf, toUnits } from './scene';
import { DEF_BY_ID } from './shapes2d';
import { buildWorld } from './world';
import { alongAngle, targetScenePos } from './angleSnap';
import type { Target } from './tools';
import type { SceneData, Vec } from './types';

/** Length ranges and the ratio each one divides by. A typed length v is drawn as v / ratio, so every drawn length stays between about 1 and 10 units. */
export const LENGTH_TIERS: readonly { max: number; ratio: number }[] = [
  { max: 10, ratio: 1 }, { max: 50, ratio: 5 }, { max: 100, ratio: 10 }, { max: 500, ratio: 50 }, { max: 1000, ratio: 100 },
];

/** Ratio (divisor) for a typed length. Beyond the table: one power of ten per decade. */
export function tierRatio(v: number): number {
  const a = Math.abs(v);
  for (const t of LENGTH_TIERS) if (a <= t.max) return t.ratio;
  return Math.pow(10, Math.ceil(Math.log10(a)) - 1);
}

/** Drawn length of a typed length under the image ratio (the ratio of the first typed length when none is set yet). */
export const drawnLength = (typed: number, ratio: number) => typed / ratio;
export const ratioOf = (data: Pick<SceneData, 'style'>) => data.style.lengthRatio && data.style.lengthRatio > 0 ? data.style.lengthRatio : 1;

const round = (n: number) => Math.round(n * 100) / 100;
export const lengthText = (n: number) => String(round(n));

export interface Measure { kind: 'side' | 'line' | 'angle'; what: string; at: Vec; value: number; drawn?: number }

const angleAt = (p: Vec, a: Vec, b: Vec) => {
  const u = { x: a.x - p.x, y: a.y - p.y }, v = { x: b.x - p.x, y: b.y - p.y };
  const d = Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y);
  return d < 1e-9 ? 0 : (Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / d))) * 180) / Math.PI;
};

/** Every length (real = drawn x ratio) and angle of the geometric shapes, their free lines and the constructions. `at` is in scene units. */
export function measureScene(data: SceneData): Measure[] {
  const out: Measure[] = [];
  const k = ratioOf(data);
  let lineNo = 0;
  for (const s of data.shapes) {
    const def = DEF_BY_ID[s.defId];
    if (!def || s.caption || s.chart || s.axes || def.group === 'Mechanics' || def.group === 'Statistics' || def.group === 'Axes') continue;
    const geo = geometryOf(s);
    if (geo.error || !geo.points || geo.points.length < 2) continue;
    const P = geo.points.map((p) => toUnits(s, p));
    const n = P.length, closed = !geo.open && n >= 3;
    const names = s.names ?? [];
    const free = s.defId === 'free-poly';
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = P[i], b = P[(i + 1) % n], drawn = Math.hypot(b.x - a.x, b.y - a.y);
      out.push({ kind: free ? 'line' : 'side', what: free ? `line ${++lineNo}` : `${names[i] ?? i + 1}${names[(i + 1) % n] ?? (i + 2)}`, at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, drawn, value: drawn * k });
    }
    if (!free && closed) for (let i = 0; i < n; i++) out.push({ kind: 'angle', what: `angle ${names[i] ?? i + 1}`, at: P[i], value: angleAt(P[i], P[(i + n - 1) % n], P[(i + 1) % n]) });
  }
  const w = buildWorld(data);
  for (const l of data.lines) {
    if (l.curve || l.via?.length || l.kind === 'force') continue;
    const A = w.ref(l.a), B = w.ref(l.b);
    if (!A || !B) continue;
    const drawn = Math.hypot(B.x - A.x, B.y - A.y);
    out.push({ kind: 'line', what: `line ${++lineNo}`, at: { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }, drawn, value: drawn * k });
  }
  for (const m of data.marks) {
    if (m.kind !== 'angle') continue;
    const at = w.ref(m.at), a = w.ref(m.a), b = w.ref(m.b);
    if (at && a && b) out.push({ kind: 'angle', what: `angle mark ${m.id}`, at, value: angleAt(at, a, b) });
  }
  return out;
}

/** Warnings about lengths: tiny or huge drawn lines, and a spread so wide that the short ones are hard to see. */
export function lengthWarnings(data: SceneData): string[] {
  const rows = measureScene(data).filter((m) => m.kind !== 'angle' && m.drawn !== undefined);
  const out: string[] = [];
  if (!rows.length) return out;
  const small = rows.filter((r) => (r.drawn as number) < 0.5), big = rows.filter((r) => (r.drawn as number) > 12);
  if (small.length) out.push(`${small.length} line(s) are drawn shorter than 0.5 unit (${small.slice(0, 3).map((r) => `${r.what} = ${lengthText(r.value)}`).join(', ')}). Use a smaller ratio or fewer length ranges in one image.`);
  if (big.length) out.push(`${big.length} line(s) are drawn longer than 12 units (${big.slice(0, 3).map((r) => `${r.what} = ${lengthText(r.value)}`).join(', ')}). Use a larger ratio.`);
  const d = rows.map((r) => r.drawn as number), mx = Math.max(...d), mn = Math.min(...d);
  if (mn > 0 && mx / mn > 12) out.push(`The longest line is ${Math.round(mx / mn)} times the shortest. Values this far apart cannot both be drawn to scale; keep lengths in one image close to each other.`);
  return out;
}

/** End point of a segment of typed length `real` that starts at `from` and points `deg` degrees (0 = right, 90 = up). Sets the image ratio from the first typed length. */
export function typedSegmentTarget(data: SceneData, from: Target, real: number, deg: number, ratio?: number): { target: Target; ratio: number } | null {
  const o = targetScenePos(data, from);
  if (!o || !(real > 0)) return null;
  const k = ratio && ratio > 0 ? ratio : tierRatio(real);
  const tip = alongAngle(o, deg, drawnLength(real, k));
  return { target: { kind: 'world', x: tip.x, y: tip.y }, ratio: k };
}

/** A typed length: 3.5, 3,5 or a fraction such as 7/2. Null when it is not a positive number. */
export function parseLength(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (!t) return null;
  const f = /^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(t);
  const v = f ? Number(f[1]) / Number(f[2]) : /^\d*\.?\d+$/.test(t) ? Number(t) : NaN;
  return Number.isFinite(v) && v > 0 ? v : null;
}
