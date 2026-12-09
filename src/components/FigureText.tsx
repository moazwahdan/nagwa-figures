import { ALEF_GLYPH, FONT_ALEF, FONT_AR, FONT_EN } from '../core/fonts';
import { ALEF_LOOP, isLatinInArabic, isLatinOnly } from '../core/labels';
import type { Lang, Vec } from '../core/types';
interface TxtProps {
  pos: Vec;
  text: string;
  lang: Lang;
  size: number;
  italic?: boolean;
  interactive: boolean;
  locked: boolean;
  owner?: string;
  shapeId?: string;
  labelKey?: string;
  con?: string;
  direction?:'ltr'|'rtl';
  /** Arabic function name: د on the right, (س) to its left. */
  paint?: 'fn-rtl';
  sub?: string;
  flip?: boolean;
  /** Text colour. Default black. */
  color?: string;
}

/** A single Latin or Greek letter standing alone (not part of a word such as cm). */
const VAR_RE = /((?<![A-Za-z\u0370-\u03FF])[A-Za-z\u03B1-\u03C9](?![A-Za-z\u0370-\u03FF]))/;

function AlefLoop({ size, color = '#000' }: { size: number; color?: string }) {
  return (
    <text
      x={0}
      y={0}
      dy="0.35em"
      textAnchor="middle"
      fontSize={size}
      fontFamily={FONT_ALEF}
      fill={color}
    >
      {ALEF_GLYPH}
    </text>
  );
}

export function Txt({ pos, text: rawText, lang, size, italic, interactive, locked, owner, shapeId, labelKey, con, direction, paint, sub, flip, color = '#000' }: TxtProps) {
  /* "English digits and symbols" mode also turns typed Arabic-Indic digits into 0-9 in the Arabic image. */
  const text = lang === 'ar' && isLatinInArabic() ? rawText.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/\u066B/g, '.') : rawText;
  /* "English digits and symbols" mode: Latin-only text in the Arabic image is drawn exactly like the English image. */
  const eff: Lang = lang === 'ar' && isLatinInArabic() && isLatinOnly(text) ? 'en' : lang;
  const attrs: Record<string, unknown> = {};
  if (interactive) {
    if (shapeId) attrs['data-shape-id'] = shapeId;
    if (labelKey) attrs['data-label-key'] = labelKey;
    if (con) attrs['data-con'] = con;
    attrs['data-owner'] = owner ?? '';
    attrs['data-locked'] = locked ? '1' : '0';
    attrs.style = { cursor: locked ? 'default' : 'grab' };
    attrs.pointerEvents = 'all';
  }
  if (paint === 'fn-rtl' && eff === 'ar') {
    const m = /^(.*)\((.*)\)\s*$/.exec(text);
    const letter = m?.[1] ?? text;
    const arg = m ? `(${m[2]})` : '';
    const letterW = Math.max(size * 0.55, [...letter].length * size * 0.62);
    const argW = [...arg].length * size * 0.55;
    const gap = size * 0.06;
    const total = letterW + (arg ? argW + gap : 0);
    return (
      <g transform={`translate(${pos.x} ${pos.y})`} {...attrs}>
        <text x={total / 2 - letterW / 2} y={0} dy="0.35em" textAnchor="middle" fontSize={size} fontFamily={FONT_AR} fill={color}>{letter}</text>
        {arg ? <text x={-(total / 2 - argW / 2)} y={0} dy="0.35em" textAnchor="middle" fontSize={size} fontFamily={FONT_AR} unicodeBidi="bidi-override" direction="ltr" fill={color}>{arg}</text> : null}
        {sub ? <text x={size * 0.28} y={size * 0.42} fontSize={size * 0.62} fontFamily={FONT_AR} fill={color}>{sub}</text> : null}
      </g>
    );
  }
  if (text.includes(ALEF_LOOP)) {
    const parts = text.split(ALEF_LOOP);
    if (parts.length === 2 && !parts[0] && !parts[1]) {
      return (
        <text
          x={0}
          y={0}
          dy="0.35em"
          textAnchor="middle"
          fontSize={size}
          fontFamily={FONT_ALEF}
          fill={color}
          transform={`translate(${pos.x} ${pos.y})`}
          {...attrs}
        >
          {ALEF_GLYPH}
          {sub ? <tspan fontSize={size * 0.62} dy={size * 0.28} fontStyle="normal">{sub}</tspan> : null}
        </text>
      );
    }
    return (
      <g transform={`translate(${pos.x} ${pos.y})`} {...attrs}>
        {parts.map((chunk, i) => (
          <g key={i} transform={`translate(${(i - (parts.length - 1) / 2) * size * 0.7} 0)`}>
            {i > 0 && <AlefLoop size={size} color={color} />}
            {chunk ? <text x={0} y={0} dy="0.35em" textAnchor="middle" fontSize={size} fontFamily={FONT_AR} fill={color}>{chunk}</text> : null}
          </g>
        ))}
        {sub ? <text x={size * 0.28} y={size * 0.42} fontSize={size * 0.62} fontFamily={FONT_AR} fill={color}>{sub}</text> : null}
      </g>
    );
  }
  /* A value written as a variable (x, a, θ, 2x + 1) is italic; names of points pass italic explicitly and are not touched. */
  const autoVars = italic === undefined && eff === 'en' && VAR_RE.test(text);
  return (
    <text
      x={0}
      y={0}
      dy="0.35em"
      textAnchor="middle"
      fontSize={size}
      fontFamily={eff === 'ar' ? FONT_AR : FONT_EN}
      fontStyle={italic && eff === 'en' ? 'italic' : 'normal'}
      unicodeBidi={flip || direction === 'ltr' ? 'bidi-override' : direction ? 'isolate' : undefined}
      direction={flip ? 'rtl' : (direction??(eff === 'ar' ? 'rtl' : 'ltr'))}
      fill={color}
      transform={`translate(${pos.x} ${pos.y})`}
      {...attrs}
    >
      {autoVars ? text.split(VAR_RE).map((part, i) => (i % 2 ? <tspan key={i} fontStyle="italic">{part}</tspan> : part)) : text}{sub ? <tspan fontSize={size * 0.62} dy={size * 0.28} fontStyle="normal">{sub}</tspan> : null}
    </text>
  );
}
