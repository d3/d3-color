import assert from "node:assert";
import {it} from "vitest";
import * as d3 from "d3-color";
import {assertRgbApproxEqual} from "./asserts.js";

function close(actual, expected) {
  assert(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
}

it("oklab and oklch construct colors with numeric channels and default opacity", () => {
  const lab = d3.oklab("0.6", "-0.1", "0.2");
  const lch = d3.oklch("0.7", "0.15", "270", "0.4");
  assert(lab instanceof d3.oklab && lab instanceof d3.color);
  assert(lch instanceof d3.oklch && lch instanceof d3.color);
  assert.deepStrictEqual([lab.l, lab.a, lab.b, lab.opacity], [0.6, -0.1, 0.2, 1]);
  assert.deepStrictEqual([lch.l, lch.c, lch.h, lch.opacity], [0.7, 0.15, 270, 0.4]);
});

it("oklab converts sRGB primaries using the D65 white point", () => {
  for (const [name, l, a, b] of [
    ["red", 0.627955363921, 0.224863068426, 0.125846277331],
    ["lime", 0.866439617523, -0.233887580937, 0.179498445161],
    ["blue", 0.452013718174, -0.032456975171, -0.311528165678]
  ]) {
    const value = d3.oklab(name);
    close(value.l, l);
    close(value.a, a);
    close(value.b, b);
    assert.strictEqual(value.formatHex(), d3.color(name).formatHex());
  }
});

it("oklch converts colors to lightness, chroma and hue in degrees", () => {
  const value = d3.oklch("rebeccapurple");
  close(value.l, 0.440271796002);
  close(value.c, 0.160295999381);
  close(value.h, 303.372988488556);
  assert.strictEqual(value.formatHex(), "#663399");
});

it("oklab and oklch preserve opacity when converting other D3 colors", () => {
  const c = d3.hsl(120, 1, 0.5, 0.25);
  assertRgbApproxEqual(d3.oklab(c).rgb(), 0, 255, 0, 0.25);
  assert.strictEqual(d3.oklch(c).formatHex8(), "#00ff0040");
});

it("achromatic colors have zero chroma and an undefined hue", () => {
  for (const gray of [0, 1, 10, 128, 254, 255]) {
    const lab = d3.oklab(d3.rgb(gray, gray, gray));
    const lch = d3.oklch(lab);
    assert.strictEqual(lab.a, 0);
    assert.strictEqual(lab.b, 0);
    assert.strictEqual(lch.c, 0);
    assert(Number.isNaN(lch.h));
    assertRgbApproxEqual(lch.rgb(), gray, gray, gray, 1);
  }
  assert.strictEqual(d3.oklab("white").l, 1);
  assert.strictEqual(d3.oklab("black").l, 0);
});

it("oklch treats near-neutral hues as missing at the CSS Color 4 threshold", () => {
  assert(Number.isNaN(d3.oklch(d3.oklab(0.5, 0.000004, 0)).h));
  assert.strictEqual(d3.oklch(d3.oklab(0.5, 0.000005, 0)).h, 0);
  const h = d3.oklch(d3.oklab(0.5, 0.1, -1e-18)).h;
  assert(h >= 0 && h < 360);
});

it("neutral Oklab values stay achromatic when converted through RGB to HSL", () => {
  for (const l of [0, 0.1, 0.5, 1]) {
    const value = d3.oklab(l, 0, 0);
    assert(Number.isNaN(d3.hsl(value).h));
    assert(Number.isNaN(d3.hsl(d3.oklch(value)).h));
  }
  assert.strictEqual(d3.hsl(d3.oklab("white")).l, 1);
});

it("oklab and oklch convert directly without clipping via RGB", () => {
  const lab = d3.oklab(d3.oklch(0.8, 0.65, -90, 0.6));
  close(lab.a, 0);
  close(lab.b, -0.65);
  const lch = d3.oklch(lab);
  close(lch.h, 270);
  close(lch.c, 0.65);
  assert.strictEqual(lch.l, 0.8);
  assert.strictEqual(lch.opacity, 0.6);
  assert.strictEqual(lch.displayable(), false);
});

it("extended sRGB channels round-trip on both sides of zero", () => {
  const value = d3.oklab(d3.rgb(-80, 10, 300, 0.5)).rgb();
  close(value.r, -80);
  close(value.g, 10);
  close(value.b, 300);
  assert.strictEqual(value.opacity, 0.5);
});

it("missing chromatic coordinates yield neutral RGB", () => {
  assertRgbApproxEqual(d3.oklab(0.5, NaN, NaN).rgb(), 99, 99, 99, 1);
  assertRgbApproxEqual(d3.oklch(0.5, 0.3, NaN).rgb(), 99, 99, 99, 1);
});

it("oklab and oklch distinguish transparent from invalid colors", () => {
  for (const convert of [d3.oklab, d3.oklch]) {
    assertRgbApproxEqual(convert("transparent").rgb(), NaN, NaN, NaN, 0);
    assertRgbApproxEqual(convert("invalid").rgb(), NaN, NaN, NaN, NaN);
  }
});

it("oklab and oklch copy channels without normalizing them", () => {
  for (const convert of [d3.oklab, d3.oklch]) {
    const original = convert(1.1, 0.1, 400, 1.2);
    const copy = convert(original);
    assert.notStrictEqual(copy, original);
    assert.deepStrictEqual(copy, original);
    assert.strictEqual(original.copy({opacity: 0}).opacity, 0);
    assert.strictEqual(original.opacity, 1.2);
  }
});

it("brighter and darker vary only lightness, without mutating the input", () => {
  for (const convert of [d3.oklab, d3.oklch]) {
    const c = convert(0.5, 0.1, 0.2, 0.8);
    close(c.brighter().l, 0.68);
    close(c.darker().l, 0.32);
    assert.deepStrictEqual(c.brighter(0), c);
    assert.deepStrictEqual(c.darker(2), c.copy({l: 0.5 - 2 * 0.18}));
    assert.deepStrictEqual(c.brighter(3), c.copy({l: 0.5 + 3 * 0.18}));
    assert.strictEqual(c.l, 0.5);
  }
});
