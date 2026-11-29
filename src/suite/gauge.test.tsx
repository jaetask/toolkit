import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ArcGauge, gaugeTone, LineGauge } from "./index.js";

test("the arc gauge shows the value, its unit, and the usual band", () => {
  const html = renderToStaticMarkup(
    <ArcGauge
      value={1667}
      band={{ min: 1218, max: 1957 }}
      scale={{ from: 0, to: 2500 }}
      unit="words"
      label="Words"
    />,
  );
  assert.match(html, /aria-label="Words: 1,667 words, usual 1,218 to 1,957"/);
  assert.match(html, />1,667</);
  assert.match(html, />words</);
  assert.match(html, />2,500</);
  assert.match(html, /tk-gauge-dot is-within/);
});

test("a value outside the band is marked below or above, and the scale grows to hold it", () => {
  assert.equal(gaugeTone(908, { min: 1218, max: 1957 }), "below");
  assert.equal(gaugeTone(2400, { min: 1218, max: 1957 }), "above");
  const html = renderToStaticMarkup(
    <ArcGauge
      value={3000}
      band={{ min: 1218, max: 1957 }}
      scale={{ from: 0, to: 2500 }}
      unit="words"
      label="Words"
    />,
  );
  assert.match(html, />3,000</);
  assert.match(html, /tk-gauge-dot is-above/);
});

test("a compare value shows as a hollow dot and in the label", () => {
  const html = renderToStaticMarkup(
    <ArcGauge
      value={1957}
      band={{ min: 1218, max: 1957 }}
      scale={{ from: 0, to: 2500 }}
      unit="words"
      label="Words"
      compare={{ value: 908, label: "Ours" }}
    />,
  );
  assert.match(html, /usual 1,218 to 1,957, Ours 908"/);
  assert.match(html, /class="tk-gauge-compare"/);
  assert.match(html, /aria-label="Ours: 908"/);
});

test("the line gauge lays the arc flat: the number sits over its tick, and a value below the scale sits at the start", () => {
  const html = renderToStaticMarkup(
    <LineGauge
      value={0}
      band={{ min: 0, max: 3 }}
      scale={{ from: 1, to: 5 }}
      unit=""
      label="Numbered"
      compare={{ value: 2, label: "Ours" }}
    />,
  );
  assert.match(html, /aria-label="Numbered: 0, usual 0 to 3, Ours 2"/);
  assert.match(
    html,
    /<text x="23.0" y="35" text-anchor="middle" class="tk-gauge-pin is-within">0<\/text>/,
  );
  assert.match(html, />1<\/text>/);
  assert.match(html, />5<\/text>/);
  assert.match(html, /tk-gauge-compare/);
  assert.doesNotMatch(html, /tk-gauge-unit/);
});

test("every marker names itself on hover and focus: the value, the usual band and ours with its note", () => {
  const html = renderToStaticMarkup(
    <LineGauge
      value={7}
      band={{ min: 5, max: 10 }}
      scale={{ from: 3, to: 12 }}
      unit=""
      label="Headings"
      valueLabel="Nevo's average"
      bandLabel="His usual"
      compare={{ value: 4, label: "Ours", note: "The future of software" }}
    />,
  );
  assert.match(html, /tabindex="0" role="img" aria-label="Nevo&#x27;s average: 7"/);
  assert.match(html, /aria-label="His usual: 5–10"/);
  assert.match(html, /aria-label="Ours: 4 · The future of software"/);
});
