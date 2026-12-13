import test from "node:test";
import assert from "node:assert/strict";
import { advanceOrbit, orbitPosition } from "../src/lib/jarvis-orbit.ts";
import { opticalOffset, displacementPixels } from "../src/lib/glass-optics.ts";
import { mergeTimeRanges, capacityBetween, tasksWithinBudget } from "../src/lib/time-capacity.ts";

test("Jarvis orbit integration keeps continuity, bounds suspended-frame delta and preserves radius", () => {
  const a = advanceOrbit(1, .05, 2);
  assert.ok(a > 1);
  assert.equal(advanceOrbit(1, 10, 2), advanceOrbit(1, .1, 2));
  const p = orbitPosition(a, .8, 300, 43);
  assert.ok(Math.abs(Math.hypot(p.x, p.y, p.z) - 120) < 1e-10);
});
test("Liquid Glass map is neutral at the center and symmetrically bounded", () => {
  assert.ok(Math.abs(opticalOffset(.5,.5).x) < 1e-10);
  assert.ok(Math.abs(opticalOffset(.03,.5).x + opticalOffset(.97,.5).x) < 1e-10);
  const m = displacementPixels(1000, 0);
  assert.equal(m.width, 128);
  assert.equal(m.height, 64);
  assert.equal(m.pixels.length, m.width * m.height * 4);
  assert.ok(m.pixels.every((v,i) => i % 4 !== 3 || v === 255));
});
test("Super Productivity merge and capacity avoid double counting overlapping calendar events", () => {
  const minute = 60000;
  const events = [{start: 10*minute,end:30*minute},{start:20*minute,end:40*minute},{start:40*minute,end:50*minute}];
  const original = JSON.stringify(events);
  assert.deepEqual(mergeTimeRanges(events), [{start:10*minute,end:50*minute}]);
  const c = capacityBetween(events, 0,60*minute);
  assert.equal(c.busyMinutes,40);
  assert.equal(c.freeMinutes,20);
  assert.deepEqual(c.free,[{start:0,end:10*minute},{start:50*minute,end:60*minute}]);
  assert.equal(JSON.stringify(events), original);
  const p = tasksWithinBudget([20,30,5],25,n=>n);
  assert.deepEqual(p.within,[20]);
  assert.deepEqual(p.beyond,[30,5]);
});
