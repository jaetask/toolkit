import { useEffect, useState } from "react";
import { type GaugeLabels, useTips } from "./tip.js";

export type GaugeTone = "below" | "within" | "above";

export const gaugeTone = (value: number, band: { min: number; max: number }): GaugeTone =>
  value < band.min ? "below" : value > band.max ? "above" : "within";

const R = 118;
const STROKE = 22;
const CX = 150;
const CY = 150;

const point = (t: number, r = R): [number, number] => {
  const a = Math.PI * (1 - t);
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
};

const arcPath = (t0: number, t1: number) => {
  const [x0, y0] = point(t0);
  const [x1, y1] = point(t1);
  return `M${x0.toFixed(1)},${y0.toFixed(1)} A${R},${R} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)}`;
};

type GaugeProps = {
  value: number;
  band: { min: number; max: number };
  scale?: { from: number; to: number };
  unit: string;
  label: string;
  compare?: { value: number; label: string; note?: string };
  format?: (n: number) => string;
} & GaugeLabels;

const plain = (n: number) => n.toLocaleString("en");

export const tipTexts = ({
  value,
  band,
  label,
  compare,
  valueLabel,
  bandLabel,
  format = plain,
}: Pick<
  GaugeProps,
  "value" | "band" | "label" | "compare" | "valueLabel" | "bandLabel" | "format"
>) => ({
  value: `${valueLabel ?? label}: ${format(value)}`,
  band: `${bandLabel ?? "Usual"}: ${format(band.min)}–${format(band.max)}`,
  compare: compare
    ? `${compare.label}: ${format(compare.value)}${compare.note ? ` · ${compare.note}` : ""}`
    : "",
});

const summary = ({ value, band, unit, label, compare, format = plain }: GaugeProps) =>
  `${label}: ${format(value)}${unit ? ` ${unit}` : ""}, usual ${format(band.min)} to ${format(band.max)}${compare ? `, ${compare.label} ${format(compare.value)}` : ""}`;

const scaleOf = ({ value, band, scale, compare }: GaugeProps) => {
  const from = scale?.from ?? 0;
  const to = Math.max(scale?.to ?? band.max * 1.3, value, band.max, compare?.value ?? 0, from + 1);
  return { from, to, at: (v: number) => Math.max(0, Math.min(1, (v - from) / (to - from))) };
};

export function ArcGauge(props: GaugeProps) {
  const { value, band, unit, compare, format = plain } = props;
  const { from, to, at } = scaleOf(props);
  const t = at(value);
  const [x0, y0] = point(t, R - STROKE / 2 - 6);
  const [x1, y1] = point(t, R + STROKE / 2 + 6);
  const tone = gaugeTone(value, band);
  const [cx, cy] = compare ? point(at(compare.value)) : [0, 0];
  const texts = tipTexts(props);
  const { box, tip, layer } = useTips();
  return (
    <span className="tk-gauge-box" ref={box}>
      <svg className="tk-gauge" viewBox="0 0 300 200" role="img" aria-label={summary(props)}>
        <path
          d={arcPath(0, 1)}
          className="tk-gauge-track"
          strokeWidth={STROKE}
          strokeLinecap="round"
        />
        <g {...tip(texts.band)}>
          <path
            d={arcPath(at(band.min), at(band.max))}
            className="tk-gauge-band"
            strokeWidth={STROKE}
          />
        </g>
        {compare ? (
          <g {...tip(texts.compare)}>
            <circle cx={cx.toFixed(1)} cy={cy.toFixed(1)} r={9} className="tk-gauge-compare" />
          </g>
        ) : null}
        <g {...tip(texts.value)}>
          <line
            x1={x0.toFixed(1)}
            y1={y0.toFixed(1)}
            x2={x1.toFixed(1)}
            y2={y1.toFixed(1)}
            className="tk-gauge-hit"
            strokeWidth={16}
          />
          <line
            x1={x0.toFixed(1)}
            y1={y0.toFixed(1)}
            x2={x1.toFixed(1)}
            y2={y1.toFixed(1)}
            className="tk-gauge-mark"
            strokeWidth={4}
            strokeLinecap="round"
          />
          <circle
            cx={x1.toFixed(1)}
            cy={y1.toFixed(1)}
            r={6}
            className={`tk-gauge-dot is-${tone}`}
          />
        </g>
        <text x={CX} y={CY - 24} textAnchor="middle" className="tk-gauge-value">
          {format(value)}
        </text>
        <text x={CX} y={CY + 8} textAnchor="middle" className="tk-gauge-unit">
          {unit}
        </text>
        <text x={CX - R} y={CY + 44} textAnchor="middle" className="tk-gauge-edge">
          {format(from)}
        </text>
        <text x={CX + R} y={CY + 44} textAnchor="middle" className="tk-gauge-edge">
          {format(to)}
        </text>
      </svg>
      {layer}
    </span>
  );
}

const LINE = { stroke: 18, pad: 14, top: 44 };

export function LineGauge(props: GaugeProps) {
  const { value, band, unit, compare, format = plain } = props;
  const { from, to, at } = scaleOf(props);
  const { box, tip, layer } = useTips();
  const [width, setWidth] = useState(300);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(120, Math.round(entry.contentRect.width)));
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [box]);
  const sw = LINE.stroke;
  const x0 = LINE.pad + sw / 2;
  const x1 = width - LINE.pad - sw / 2;
  const y = LINE.top + sw / 2;
  const x = (v: number) => x0 + at(v) * (x1 - x0);
  const tone = gaugeTone(value, band);
  const vx = x(value).toFixed(1);
  const texts = tipTexts(props);
  return (
    <span className="tk-gauge-box is-line" ref={box}>
      <svg
        className="tk-gauge tk-gauge-line"
        viewBox={`0 0 ${width} ${y + sw / 2 + 30}`}
        role="img"
        aria-label={summary(props)}
      >
        <line
          x1={x0}
          y1={y}
          x2={x1}
          y2={y}
          className="tk-gauge-track"
          strokeWidth={sw}
          strokeLinecap="round"
        />
        <g {...tip(texts.band)}>
          <line
            x1={x(band.min).toFixed(1)}
            y1={y}
            x2={Math.max(x(band.max), x(band.min) + 4).toFixed(1)}
            y2={y}
            className="tk-gauge-band"
            strokeWidth={sw}
          />
        </g>
        {compare ? (
          <g {...tip(texts.compare)}>
            <circle cx={x(compare.value).toFixed(1)} cy={y} r={7} className="tk-gauge-compare" />
          </g>
        ) : null}
        <g {...tip(texts.value)}>
          <line x1={vx} y1={y + 14} x2={vx} y2={6} className="tk-gauge-hit" strokeWidth={24} />
          <line
            x1={vx}
            y1={y + sw / 2 + 4}
            x2={vx}
            y2={y - sw / 2 - 4}
            className="tk-gauge-mark"
            strokeWidth={3}
            strokeLinecap="round"
          />
          <text
            x={Math.min(x1, Math.max(x0, x(value))).toFixed(1)}
            y={y - sw / 2 - 9}
            textAnchor="middle"
            className={`tk-gauge-pin is-${tone}`}
          >
            {format(value)}
            {unit ? <tspan className="tk-gauge-unit"> {unit}</tspan> : null}
          </text>
        </g>
        <text x={x0} y={y + sw / 2 + 22} textAnchor="middle" className="tk-gauge-edge">
          {format(from)}
        </text>
        <text x={x1} y={y + sw / 2 + 22} textAnchor="middle" className="tk-gauge-edge">
          {format(to)}
        </text>
      </svg>
      {layer}
    </span>
  );
}
