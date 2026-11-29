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
  assert.match(html, /<title>Ours: 908 words<\/title>/);
});

test("the line gauge is the arc laid flat: value, band, ends and a value below the scale held at the start", () => {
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
  assert.match(html, />0<\/text>/);
  assert.match(html, />1<\/text>/);
  assert.match(html, />5<\/text>/);
  assert.match(html, /<line x1="24.0" y1="127" x2="24.0"/);
  assert.match(html, /tk-gauge-compare/);
  assert.doesNotMatch(html, /tk-gauge-unit/);
});
