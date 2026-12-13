import test from "node:test";
import assert from "node:assert/strict";
import { latRing, meridian, orbitalShell } from "../src/lib/ultron-orb-geometry.ts";

test("adapted Ultron spherical paths remain finite, bounded and at the requested radius", () => {
  for (const path of [latRing(1.05, 0.4), meridian(1.05, 1.2)]) {
    assert.equal(path.length, 49);
    for (const p of path) assert.ok(Math.abs(Math.hypot(p.x, p.y, p.z) - 1.05) < 1e-10);
  }
  const rings = orbitalShell();
  assert.equal(rings.length, 17);
  assert.ok(rings.every((ring) => ring.points.length === 49));
});
