import test from "node:test";
import assert from "node:assert/strict";
import { flightSector, flightSectors } from "../src/lib/flight-sectors.ts";
test("all 21 design coordinates are unique and canonical tutorial alias is preserved",()=>{assert.equal(Object.keys(flightSectors).length,21);assert.equal(new Set(Object.values(flightSectors).map(v=>v[0])).size,21);assert.deepEqual(flightSector("/guia"),flightSector("/tutorial"));assert.equal(flightSector("/unknown")[0],"00");});
