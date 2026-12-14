import assert from "node:assert/strict";
import test from "node:test";
import { getLcpBreakdown } from "./lcp-breakdown.mjs";

test("extracts and reconciles Lighthouse LCP phases for an image", () => {
  const phases = getLcpBreakdown({
    "largest-contentful-paint": { numericValue: 3040.62 },
    metrics: { details: { items: [{ timeToFirstByte: 460, lcpLoadDelay: 903, lcpLoadDuration: 1327 }] } },
  });

  assert.deepEqual(phases, {
    timeToFirstByteMs: 460,
    resourceLoadDelayMs: 903,
    resourceLoadDurationMs: 1327,
    elementRenderDelayMs: 350.62,
  });
});

test("keeps absent resource phases empty for a text LCP", () => {
  const phases = getLcpBreakdown({
    "largest-contentful-paint": { numericValue: 2868.93 },
    metrics: { details: { items: [{ timeToFirstByte: 460 }] } },
  });

  assert.deepEqual(phases, {
    timeToFirstByteMs: 460,
    resourceLoadDelayMs: null,
    resourceLoadDurationMs: null,
    elementRenderDelayMs: 2408.93,
  });
});

test("returns null phases when the report has no corresponding metrics", () => {
  assert.deepEqual(getLcpBreakdown(), {
    timeToFirstByteMs: null,
    resourceLoadDelayMs: null,
    resourceLoadDurationMs: null,
    elementRenderDelayMs: null,
  });
});
