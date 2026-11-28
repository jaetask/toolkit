import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import {
  BlockMeter,
  ClockMeter,
  IconMeter,
  MeterCard,
  PipMeter,
  SplitMeter,
  ZoneMeter,
} from "./index.js";

const base = {
  band: { min: 5, max: 8 },
  label: "Read time",
  unit: "min",
  to: 10,
  compare: { value: 4, label: "Ours" },
};

test("every meter names its value, the usual band and ours, and shows ours as a hollow dot", () => {
  const all = [
    <ClockMeter key="c" value={8.2} {...base} />,
    <BlockMeter key="b" value={7} {...base} />,
    <PipMeter key="p" value={6} {...base} />,
    <ZoneMeter
      key="z"
      value={7}
      {...base}
      zones={[
        { from: 0, to: 5, label: "Short" },
        { from: 5, to: 10, label: "Long" },
      ]}
    />,
  ];
  for (const meter of all) {
    const html = renderToStaticMarkup(meter);
    assert.match(html, /aria-label="Read time: [\d.]+ min, usual 5 to 8, Ours 4"/);
    assert.match(html, /class="tk-gauge-compare"/);
  }
});

test("blocks and pips fill up to the value", () => {
  const blocks = renderToStaticMarkup(<BlockMeter value={3} {...base} />);
  assert.equal((blocks.match(/tk-meter-on/g) ?? []).length, 3);
  const pips = renderToStaticMarkup(<PipMeter value={4} {...base} />);
  assert.equal((pips.match(/tk-meter-on/g) ?? []).length, 4);
});

test("the split bar fills to the share, and the icon meter shows the icon and a mini strip", () => {
  const split = renderToStaticMarkup(
    <SplitMeter
      value={19.9}
      band={{ min: 15.9, max: 28.8 }}
      label="Product share"
      unit="% product"
      to={100}
      parts={["Product", "How-to"]}
    />,
  );
  assert.match(split, /width:19\.9%/);
  assert.match(split, />Product<.*>How-to</);
  const icon = renderToStaticMarkup(
    <IconMeter
      value={3.76}
      band={{ min: 3.76, max: 11.13 }}
      label="Bookmarks"
      unit="per 1,000 views"
      to={12}
      icon={<b>B</b>}
      compare={{ value: 5.48, label: "Ours" }}
    />,
  );
  assert.match(icon, /<b>B<\/b>/);
  assert.match(icon, /tk-meter-mini-ghost/);
});

test("a meter card puts the label on top, the meter in the middle and the verdict at the bottom", () => {
  const html = renderToStaticMarkup(
    <MeterCard label="Read time" verdict="Top of range" tone="above">
      <ClockMeter value={8} {...base} />
    </MeterCard>,
  );
  assert.match(
    html,
    /tk-metercard-label">Read time<\/span><div class="tk-metercard-body">.*<\/div><span class="tk-metercard-verdict is-above">Top of range</,
  );
});

test("a MeterCard without a verdict has no bottom line", () => {
  const html = renderToStaticMarkup(
    <MeterCard label="Read time">
      <ClockMeter value={8} {...base} />
    </MeterCard>,
  );
  assert.match(html, /^<div class="tk-metercard is-bare">/);
  assert.doesNotMatch(html, /tk-metercard-verdict/);
});
