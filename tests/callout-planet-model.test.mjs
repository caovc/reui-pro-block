import test from "node:test";
import assert from "node:assert/strict";
import { orientation, projectPlanet } from "../src/blocks/commerce/callout-planet.ts";

function raster(width, height = width) {
  return { width, height, data: new Uint8ClampedArray(width * height * 4) };
}
const map = raster(16, 8);
for (let y = 0; y < map.height; y++) {
  for (let x = 0; x < map.width; x++) {
    map.data.set([15 * x, 30 * y, 64, 255], (y * map.width + x) * 4);
  }
}
function render(longitude, latitude = 0, kind = "earth") {
  const output = raster(21);
  projectPlanet(output, map, { kind, longitude, latitude });
  return output;
}
function sample(output, x = 10, y = 10) {
  const index = (y * output.width + x) * 4;
  return output.data.slice(index, index + 4);
}

test("A globe keeps north upright and clips both outside corners", () => {
  const equator = render(0);
  assert.equal(sample(equator, 0, 0)[3], 0);
  assert.equal(sample(equator, 20, 20)[3], 0);
  assert.equal(sample(equator)[3], 255);
  assert.ok(sample(equator, 10, 3)[1] < sample(equator, 10, 17)[1]);
  assert.ok(sample(render(80))[0] > sample(render(-80))[0]);
  assert.ok(sample(render(0, 90))[1] < sample(render(0, -90))[1]);
  assert.equal(orientation({ kind: "earth", longitude: 360, latitude: 190 }).sin, 1);
});

test("Longitude wraps cleanly through the map seam without changing the shaded half", () => {
  assert.deepEqual(render(-20, 24), render(340, 24));
  assert.deepEqual(render(-180), render(180));
  const before = sample(render(179.99));
  const after = sample(render(-179.99));
  assert.ok(Math.abs(before[0] - after[0]) <= 1);
  for (const longitude of [0, 90, 180, 270]) {
    const mars = render(longitude, 30, "mars");
    // Blue is constant in the synthetic map. Only the stationary sun changes it.
    assert.ok(sample(mars, 4, 8)[2] > sample(mars, 16, 12)[2]);
  }
});

test("Both planets keep the source map intact and project to a stable still", () => {
  const original = map.data.slice();
  const earth = render(27, 30);
  const mars = render(27, 30, "mars");
  assert.notDeepEqual(earth, mars);
  assert.deepEqual(earth, render(27, 30));
  assert.deepEqual(original, map.data);
});
