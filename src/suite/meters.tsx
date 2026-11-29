import type { ReactNode } from "react";
import { gaugeTone, tipTexts } from "./gauge.js";
import { type GaugeLabels, useTips } from "./tip.js";

export type MeterProps = {
  value: number;
  band: { min: number; max: number };
  unit: string;
  label: string;
  to: number;
  compare?: { value: number; label: string; note?: string };
  format?: (n: number) => string;
} & GaugeLabels;

const plain = (n: number) => n.toLocaleString("en");
const slots = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `slot-${i + 1}`, n: i + 1 }));
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const describe = ({ value, band, unit, label, compare, format = plain }: MeterProps) =>
  `${label}: ${format(value)}${unit ? ` ${unit}` : ""}, usual ${format(band.min)} to ${format(band.max)}${compare ? `, ${compare.label} ${format(compare.value)}` : ""}`;

function Head({ value, unit, format = plain }: Pick<MeterProps, "value" | "unit" | "format">) {
  return (
    <span className="tk-meter-head">
      <span className="tk-meter-value">{format(value)}</span>
      <span className="tk-meter-unit">{unit}</span>
    </span>
  );
}

function Ghost({ cx, cy, r = 7 }: { cx: number; cy: number; r?: number }) {
  return <circle cx={cx.toFixed(1)} cy={cy.toFixed(1)} r={r} className="tk-gauge-compare" />;
}

export function ClockMeter(props: MeterProps) {
  const { value, band, to, compare } = props;
  const { box, tip, layer } = useTips();
  const texts = tipTexts(props);
  const c = 70;
  const r = 56;
  const at = (v: number, rr: number): [number, number] => {
    const a = -Math.PI / 2 + 2 * Math.PI * clamp01(v / to);
    return [c + rr * Math.cos(a), c + rr * Math.sin(a)];
  };
  const big = (a: number, b: number) => (clamp01(b / to) - clamp01(a / to) > 0.5 ? 1 : 0);
  const [wx, wy] = at(value, r - 12);
  const [b0x, b0y] = at(band.min, r);
  const [b1x, b1y] = at(band.max, r);
  const [gx, gy] = compare ? at(compare.value, r) : [0, 0];
  return (
    <figure className="tk-meter tk-meter-row" ref={box}>
      <svg viewBox="0 0 140 140" className="tk-meter-clock" role="img" aria-label={describe(props)}>
        <circle cx={c} cy={c} r={r} className="tk-meter-track" strokeWidth={10} />
        <g {...tip(texts.band)}>
          <path
            d={`M${b0x.toFixed(1)},${b0y.toFixed(1)} A${r},${r} 0 ${big(band.min, band.max)} 1 ${b1x.toFixed(1)},${b1y.toFixed(1)}`}
            className="tk-meter-band"
            strokeWidth={10}
          />
        </g>
        <g {...tip(texts.value)}>
          <path
            d={`M${c},${c} L${c},${c - (r - 12)} A${r - 12},${r - 12} 0 ${big(0, value)} 1 ${wx.toFixed(1)},${wy.toFixed(1)} Z`}
            className="tk-meter-fill"
          />
        </g>
        {compare ? (
          <g {...tip(texts.compare)}>
            <Ghost cx={gx} cy={gy} />
          </g>
        ) : null}
      </svg>
      <Head {...props} />
      {layer}
    </figure>
  );
}

export function BlockMeter(props: MeterProps) {
  const { value, band, to, compare } = props;
  const { box, tip, layer } = useTips();
  const texts = tipTexts(props);
  const n = Math.max(1, Math.ceil(to));
  const w = 280 / n;
  const lo = Math.max(1, Math.ceil(band.min));
  const hi = Math.max(lo, Math.floor(band.max));
  const cells = slots(n);
  const cell = (k: number) =>
    k <= Math.round(value)
      ? "tk-meter-on"
      : k >= lo && k <= hi
        ? "tk-meter-inband"
        : "tk-meter-off";
  const rect = (id: string, k: number) => (
    <rect
      key={id}
      x={10 + (k - 1) * w + 1}
      y={14}
      width={Math.max(1, w - 2)}
      height={32}
      rx={3}
      className={cell(k)}
    />
  );
  return (
    <figure className="tk-meter" ref={box}>
      <Head {...props} />
      <svg viewBox="0 0 300 74" className="tk-meter-svg" role="img" aria-label={describe(props)}>
        <g {...tip(texts.band)}>
          <rect
            x={10 + (lo - 1) * w}
            y={4}
            width={(hi - lo + 1) * w}
            height={4}
            rx={2}
            className="tk-meter-bandline"
          />
        </g>
        <g {...tip(texts.value)}>
          {cells.filter(({ n: k }) => k <= Math.round(value)).map(({ id, n: k }) => rect(id, k))}
        </g>
        {cells.filter(({ n: k }) => k > Math.round(value)).map(({ id, n: k }) => rect(id, k))}
        {compare ? (
          <g {...tip(texts.compare)}>
            <Ghost cx={10 + (Math.max(1, Math.round(compare.value)) - 0.5) * w} cy={62} />
          </g>
        ) : null}
      </svg>
      {layer}
    </figure>
  );
}

export function PipMeter(props: MeterProps) {
  const { value, band, to, compare } = props;
  const { box, tip, layer } = useTips();
  const texts = tipTexts(props);
  const n = Math.max(1, Math.round(to));
  const cell = 280 / n;
  const s = Math.min(cell - 6, 26);
  const xOf = (k: number) => 10 + (k - 1) * cell + (cell - s) / 2;
  const cells = slots(n);
  const inBand = (k: number) => k >= Math.max(1, band.min) && k <= band.max;
  const pip = (id: string, k: number) => (
    <rect
      key={id}
      x={xOf(k)}
      y={6}
      width={s}
      height={s}
      rx={5}
      className={k <= Math.round(value) ? "tk-meter-on" : "tk-meter-off"}
    />
  );
  return (
    <figure className="tk-meter" ref={box}>
      <Head {...props} />
      <svg viewBox="0 0 300 66" className="tk-meter-svg" role="img" aria-label={describe(props)}>
        <g {...tip(texts.band)}>
          {cells
            .filter(({ n: k }) => inBand(k))
            .map(({ id, n: k }) => (
              <rect
                key={id}
                x={xOf(k) - 3}
                y={3}
                width={s + 6}
                height={s + 6}
                rx={8}
                className="tk-meter-soft"
              />
            ))}
        </g>
        <g {...tip(texts.value)}>
          {cells.filter(({ n: k }) => k <= Math.round(value)).map(({ id, n: k }) => pip(id, k))}
        </g>
        {cells.filter(({ n: k }) => k > Math.round(value)).map(({ id, n: k }) => pip(id, k))}
        {compare && compare.value >= 1 ? (
          <g {...tip(texts.compare)}>
            <Ghost cx={10 + (Math.round(compare.value) - 1) * cell + cell / 2} cy={s + 22} r={6} />
          </g>
        ) : null}
      </svg>
      {layer}
    </figure>
  );
}

export function ZoneMeter({
  zones,
  ...props
}: MeterProps & { zones: { from: number; to: number; label: string }[] }) {
  const { value, band, to, compare } = props;
  const { box, tip, layer } = useTips();
  const texts = tipTexts(props);
  const x = (v: number) => 10 + clamp01(v / to) * 280;
  return (
    <figure className="tk-meter" ref={box}>
      <Head {...props} />
      <svg viewBox="0 0 300 64" className="tk-meter-svg" role="img" aria-label={describe(props)}>
        {zones.map((z, i) => (
          <g key={z.label}>
            <rect
              x={x(z.from) + (i ? 2 : 0)}
              y={10}
              width={x(z.to) - x(z.from) - (i ? 2 : 0)}
              height={16}
              rx={4}
              className="tk-meter-off"
            />
            <text
              x={(x(z.from) + x(z.to)) / 2}
              y={56}
              textAnchor="middle"
              className="tk-meter-tick"
            >
              {z.label}
            </text>
          </g>
        ))}
        <g {...tip(texts.band)}>
          <rect
            x={x(band.min)}
            y={10}
            width={Math.max(4, x(band.max) - x(band.min))}
            height={16}
            rx={4}
            className="tk-meter-bandfill"
          />
        </g>
        {compare ? (
          <g {...tip(texts.compare)}>
            <Ghost cx={x(compare.value)} cy={18} r={8} />
          </g>
        ) : null}
        <g {...tip(texts.value)}>
          <rect x={x(value) - 8} y={0} width={16} height={36} className="tk-gauge-hitbox" />
          <rect x={x(value) - 2} y={2} width={4} height={32} rx={2} className="tk-meter-marker" />
        </g>
      </svg>
      {layer}
    </figure>
  );
}

export function SplitMeter({ parts, ...props }: MeterProps & { parts: [string, string] }) {
  const { value, band, to } = props;
  const { box, tip, layer } = useTips();
  const texts = tipTexts(props);
  const pct = (v: number) => `${(clamp01(v / to) * 100).toFixed(1)}%`;
  return (
    <figure className="tk-meter" aria-label={describe(props)} ref={box}>
      <Head {...props} />
      <span className="tk-meter-split">
        <span style={{ width: pct(value) }} {...tip(texts.value, "tk-meter-split-on")} />
      </span>
      <span className="tk-meter-split-band">
        <span
          style={{ left: pct(band.min), width: `calc(${pct(band.max)} - ${pct(band.min)})` }}
          {...tip(texts.band)}
        />
      </span>
      <span className="tk-meter-split-labels">
        <span>{parts[0]}</span>
        <span>{parts[1]}</span>
      </span>
      {layer}
    </figure>
  );
}

export function IconMeter({ icon, ...props }: MeterProps & { icon: ReactNode }) {
  const { value, band, to, compare, format = plain, unit } = props;
  const { box, tip, layer } = useTips();
  const texts = tipTexts(props);
  const pct = (v: number) => `${(clamp01(v / to) * 100).toFixed(1)}%`;
  return (
    <figure className="tk-meter" aria-label={describe(props)} ref={box}>
      <span className="tk-meter-iconhead">
        <span className="tk-meter-icon" aria-hidden="true">
          {icon}
        </span>
        <span className="tk-meter-value">{format(value)}</span>
      </span>
      {unit ? <span className="tk-meter-unit">{unit}</span> : null}
      <span className="tk-meter-mini">
        <span
          style={{
            left: pct(band.min),
            width: `max(8px, calc(${pct(band.max)} - ${pct(band.min)}))`,
          }}
          {...tip(texts.band, "tk-meter-mini-band")}
        />
        {compare ? (
          <span
            style={{ left: pct(compare.value) }}
            {...tip(texts.compare, "tk-meter-mini-ghost")}
          />
        ) : null}
        <span style={{ left: pct(value) }} {...tip(texts.value, "tk-meter-mini-mark")} />
      </span>
      {layer}
    </figure>
  );
}

export const meterTone = gaugeTone;

export function MeterCard({
  label,
  verdict,
  tone = "within",
  children,
}: {
  label: string;
  verdict?: string;
  tone?: "below" | "within" | "above";
  children: ReactNode;
}) {
  return (
    <div className={verdict ? "tk-metercard" : "tk-metercard is-bare"}>
      <span className="tk-metercard-label">{label}</span>
      <div className="tk-metercard-body">{children}</div>
      {verdict ? <span className={`tk-metercard-verdict is-${tone}`}>{verdict}</span> : null}
    </div>
  );
}
