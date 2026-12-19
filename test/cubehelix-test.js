import assert from "node:assert";
import {it} from "vitest";
import {color, cubehelix, rgb} from "d3-color";

it("cubehelix(…) returns an instance of cubehelix and color", () => {
  const c = cubehelix("steelblue");
  assert(c instanceof cubehelix);
  assert(c instanceof color);
});

it("cubehelix(color) returns undefined hue and zero saturation for grays", () => {
  for (let i = 1; i < 255; ++i) {
    const c = cubehelix(rgb(i, i, i));
    assert(Number.isNaN(c.h));
    assert.strictEqual(c.s, 0);
    assert.strictEqual(c.l, i / 255);
  }
});
