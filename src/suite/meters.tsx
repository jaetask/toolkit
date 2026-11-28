import type { ReactNode } from "react";
import { gaugeTone } from "./gauge.js";

export type MeterProps = {
  value: number;
  band: { min: number; max: number };
  unit: string;
  label: string;
  to: number;
  compare?: { value: number; label: string };
  format?: (n: number) => string;
};

const plain = (n: number) => n.toLocaleString("en");
const slots = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `slot-${i + 1}`, n: i + 1 }));
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const describe = ({ value, band, unit, label, compare, format = plain }: MeterProps) =>
  `${label}: ${format(value)} ${unit}, usual ${format(band.min)} to ${format(band.max)}${compare ? `, ${compare.label} ${format(compare.value)}` : ""}`;

function Head({ value, unit, format = plain }: Pick<MeterProps, "value" | "unit" | "format">) {
  return (
    <span className="tk-meter-head">
      <span className="tk-meter-value">{format(value)}</span>
      <span className="tk-meter-unit">{unit}</span>
    </span>
  );
}

function Ghost({
  cx,
  cy,
  r = 7,
  compare,
  unit,
  format = plain,
}: { cx: number; cy: number; r?: number } & Pick<MeterProps, "compare" | "unit" | "format">) {
  if (!compare) return null;
  return (
    <circle cx={cx.toFixed(1)} cy={cy.toFixed(1)} r={r} className="tk-gauge-compare">
      <title>{`${compare.label}: ${format(compare.value)} ${unit}`}</title>
    </circle>
  );
}

export function ClockMeter(props: MeterProps) {
  const { value, band, to, compare } = props;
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
    <span className="tk-meter tk-meter-row" role="img" aria-label={describe(props)}>
      <svg viewBox="0 0 140 140" className="tk-meter-clock" aria-hidden="true">
        <circle cx={c} cy={c} r={r} className="tk-meter-track" strokeWidth={10} />
        <path
          d={`M${b0x.toFixed(1)},${b0y.toFixed(1)} A${r},${r} 0 ${big(band.min, band.max)} 1 ${b1x.toFixed(1)},${b1y.toFixed(1)}`}
          className="tk-meter-band"
          strokeWidth={10}
        />
        <path
          d={`M${c},${c} L${c},${c - (r - 12)} A${r - 12},${r - 12} 0 ${big(0, value)} 1 ${wx.toFixed(1)},${wy.toFixed(1)} Z`}
          className="tk-meter-fill"
        />
        <Ghost cx={gx} cy={gy} {...props} />
      </svg>
      <Head {...props} />
    </span>
  );
}

export function BlockMeter(props: MeterProps) {
  const { value, band, to, compare } = props;
  const n = Math.max(1, Math.ceil(to));
  const w = 280 / n;
  const lo = Math.max(1, Math.ceil(band.min));
  const hi = Math.max(lo, Math.floor(band.max));
  return (
    <span className="tk-meter" role="img" aria-label={describe(props)}>
      <Head {...props} />
      <svg viewBox="0 0 300 74" className="tk-meter-svg" aria-hidden="true">
        <rect
          x={10 + (lo - 1) * w}
          y={4}
          width={(hi - lo + 1) * w}
          height={4}
          rx={2}
          className="tk-meter-bandline"
        />
        {slots(n).map(({ id, n: k }) => (
          <rect
            key={id}
            x={10 + (k - 1) * w + 1}
            y={14}
            width={Math.max(1, w - 2)}
            height={32}
            rx={3}
            className={
              k <= Math.round(value)
                ? "tk-meter-on"
                : k >= lo && k <= hi
                  ? "tk-meter-inband"
                  : "tk-meter-off"
            }
          />
        ))}
        {compare ? (
          <Ghost cx={10 + (Math.max(1, Math.round(compare.value)) - 0.5) * w} cy={62} {...props} />
        ) : null}
      </svg>
    </span>
  );
}

export function PipMeter(props: MeterProps) {
  const { value, band, to, compare } = props;
  const n = Math.max(1, Math.round(to));
  const cell = 280 / n;
  const s = Math.min(cell - 6, 26);
  return (
    <span className="tk-meter" role="img" aria-label={describe(props)}>
      <Head {...props} />
      <svg viewBox="0 0 300 66" className="tk-meter-svg" aria-hidden="true">
        {slots(n).map(({ id, n: k }) => {
          const x = 10 + (k - 1) * cell + (cell - s) / 2;
          const inBand = k >= Math.max(1, band.min) && k <= band.max;
          return (
            <g key={id}>
              {inBand ? (
                <rect
                  x={x - 3}
                  y={3}
                  width={s + 6}
                  height={s + 6}
                  rx={8}
                  className="tk-meter-soft"
                />
              ) : null}
              <rect
                x={x}
                y={6}
                width={s}
                height={s}
                rx={5}
                className={k <= Math.round(value) ? "tk-meter-on" : "tk-meter-off"}
              />
            </g>
          );
        })}
        {compare && compare.value >= 1 ? (
          <Ghost
            cx={10 + (Math.round(compare.value) - 1) * cell + cell / 2}
            cy={s + 22}
            r={6}
            {...props}
          />
        ) : null}
      </svg>
    </span>
  );
}

export function ZoneMeter({
  zones,
  ...props
}: MeterProps & { zones: { from: number; to: number; label: string }[] }) {
  const { value, band, to, compare } = props;
  const x = (v: number) => 10 + clamp01(v / to) * 280;
  return (
    <span className="tk-meter" role="img" aria-label={describe(props)}>
      <Head {...props} />
      <svg viewBox="0 0 300 64" className="tk-meter-svg" aria-hidden="true">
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
        <rect
          x={x(band.min)}
          y={10}
          width={Math.max(4, x(band.max) - x(band.min))}
          height={16}
          rx={4}
          className="tk-meter-bandfill"
        />
        {compare ? <Ghost cx={x(compare.value)} cy={18} r={8} {...props} /> : null}
        <rect x={x(value) - 2} y={2} width={4} height={32} rx={2} className="tk-meter-marker" />
      </svg>
    </span>
  );
}

export function SplitMeter({ parts, ...props }: MeterProps & { parts: [string, string] }) {
  const { value, band, to } = props;
  const pct = (v: number) => `${(clamp01(v / to) * 100).toFixed(1)}%`;
  return (
    <span className="tk-meter" role="img" aria-label={describe(props)}>
      <Head {...props} />
      <span className="tk-meter-split">
        <span className="tk-meter-split-on" style={{ width: pct(value) }} />
      </span>
      <span className="tk-meter-split-band">
        <span style={{ left: pct(band.min), width: `calc(${pct(band.max)} - ${pct(band.min)})` }} />
      </span>
      <span className="tk-meter-split-labels">
        <span>{parts[0]}</span>
        <span>{parts[1]}</span>
      </span>
    </span>
  );
}

export function IconMeter({ icon, ...props }: MeterProps & { icon: ReactNode }) {
  const { value, band, to, compare, format = plain, unit } = props;
  const pct = (v: number) => `${(clamp01(v / to) * 100).toFixed(1)}%`;
  return (
    <span className="tk-meter" role="img" aria-label={describe(props)}>
      <span className="tk-meter-iconhead">
        <span className="tk-meter-icon" aria-hidden="true">
          {icon}
        </span>
        <span className="tk-meter-value">{format(value)}</span>
      </span>
      <span className="tk-meter-unit">{unit}</span>
      <span className="tk-meter-mini">
        <span
          className="tk-meter-mini-band"
          style={{
            left: pct(band.min),
            width: `max(8px, calc(${pct(band.max)} - ${pct(band.min)}))`,
          }}
        />
        {compare ? (
          <span
            className="tk-meter-mini-ghost"
            style={{ left: pct(compare.value) }}
            title={`${compare.label}: ${format(compare.value)} ${unit}`}
          />
        ) : null}
        <span className="tk-meter-mini-mark" style={{ left: pct(value) }} />
      </span>
    </span>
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
