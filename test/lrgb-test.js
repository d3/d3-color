import assert from "node:assert";
import {it} from "vitest";
import {color, hsl, lrgb, rgb} from "d3-color";
import {assertRgbApproxEqual} from "./asserts.js";

it("lrgb converts encoded sRGB channels to linear light", () => {
  const c = lrgb("rgba(0, 128, 255, 0.4)");
  assert(c instanceof lrgb);
  assert(c instanceof color);
  assert.strictEqual(c.r, 0);
  assert(Math.abs(c.g - 0.21586050011389926) < 1e-12);
  assert.strictEqual(c.b, 1);
  assertRgbApproxEqual(c.rgb(), 0, 128, 255, 0.4);
  assert.strictEqual(lrgb(hsl(120, 1, 0.5)).formatHex(), "#00ff00");
});

it("lrgb uses the linear segment at each transfer function threshold", () => {
  assert.strictEqual(lrgb(rgb(255 * 0.04045, 0, 0)).r, 0.04045 / 12.92);
  assert.strictEqual(lrgb(0.0031308, 0, 0).rgb().r, 255 * (12.92 * 0.0031308));
  assert.strictEqual(lrgb(0.5, 0.5, 0.5).formatHex(), "#bcbcbc");
});

it("lrgb preserves unrounded channels and opacity when copied or scaled", () => {
  const c = lrgb("0.25", -0.1, 1.2, "0.5");
  assert.notStrictEqual(lrgb(c), c);
  assert.deepStrictEqual(lrgb(c), lrgb(0.25, -0.1, 1.2, 0.5));
  assert.deepStrictEqual(c.darker(), lrgb(0.25 * 0.7, -0.1 * 0.7, 1.2 * 0.7, 0.5));
  assert.deepStrictEqual(c.brighter(0), c);
  assert.strictEqual(lrgb(0, 0, 0).opacity, 1);
});

it("lrgb retains undefined channels for invalid and transparent colors", () => {
  assert.deepStrictEqual(lrgb("invalid"), lrgb(NaN, NaN, NaN, NaN));
  assert.deepStrictEqual(lrgb("transparent"), lrgb(NaN, NaN, NaN, 0));
});
