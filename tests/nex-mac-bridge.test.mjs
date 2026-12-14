import test from "node:test";
import assert from "node:assert/strict";
import { createBridge, DEFAULT_ORIGIN, parseBattery, cpuUsage } from "../scripts/nex-mac-bridge.mjs";

const token = "a".repeat(64);
async function fixture(t, options = {}) {
  const { server } = createBridge({ token, ...options });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port;
  return (path, init = {}) => fetch(base + path, {
    ...init,
    headers: { Origin: DEFAULT_ORIGIN, Authorization: "Bearer " + token, ...init.headers },
  });
}

test("only an authorized origin and session token can read real local metrics", async (t) => {
  const call = await fixture(t);
  assert.equal((await call("/v1/status", { headers: { Origin: "https://evil.example" } })).status, 403);
  assert.equal((await call("/v1/status", { headers: { Authorization: "Bearer wrong" } })).status, 401);
  const response = await call("/v1/status");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), DEFAULT_ORIGIN);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const data = await response.json();
  assert.equal(data.version, 1);
  assert.equal(data.allowOpen, false);
  assert.ok(data.totalMemory > 0);
  assert.ok(data.logicalCores > 0);
  assert.equal(Object.hasOwn(data, "token"), false);
});

test("write operations require opt-in and a fixed application allowlist", async (t) => {
  const denied = await fixture(t);
  assert.equal((await denied("/v1/open/calculator", { method: "POST" })).status, 403);
  const opened = [];
  const call = await fixture(t, { allowOpen: true, openApp: async (app) => { opened.push(app); } });
  assert.equal((await call("/v1/open/terminal", { method: "POST" })).status, 404);
  assert.equal((await call("/v1/open/calculator", { method: "GET" })).status, 405);
  assert.equal((await call("/v1/open/calculator", { method: "POST", headers: { Authorization: "Bearer wrong" } })).status, 401);
  const response = await call("/v1/open/calculator", { method: "POST" });
  assert.deepEqual(await response.json(), { accepted: true, app: "calculator" });
  assert.deepEqual(opened, ["Calculator"]);
  assert.equal((await call("/v1/shell", { method: "POST" })).status, 404);
});

test("CORS preflight is origin-restricted and remote plain HTTP origins are rejected", async (t) => {
  const call = await fixture(t);
  const response = await call("/v1/status", { method: "OPTIONS" });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-private-network"), "true");
  assert.equal((await call("/v1/status", { method: "OPTIONS", headers: { Origin: "null" } })).status, 403);
  assert.throws(() => createBridge({ origin: "http://evil.example" }), /Origem inválida/);
});

test("CPU deltas and macOS battery parsing report real values or unavailable", () => {
  assert.equal(cpuUsage({ total: 100, idle: 20 }, { total: 200, idle: 60 }), 60);
  assert.equal(cpuUsage({ total: 100, idle: 20 }, { total: 100, idle: 20 }), null);
  assert.equal(cpuUsage(null, { total: 100, idle: 20 }), null);
  assert.deepEqual(parseBattery("Now drawing from 'AC Power'\n -InternalBattery-0  82%; charging; 1:20 remaining"), { percent: 82, externalPower: true, charging: true });
  assert.deepEqual(parseBattery("Now drawing from 'Battery Power'\n -InternalBattery-0  42%; discharging; 1:20 remaining"), { percent: 42, externalPower: false, charging: false });
  assert.equal(parseBattery("No battery"), null);
});

test("audio tools use opt-in, bounded values, and actual readback",async t=>{
 const denied=await fixture(t,{audio:async()=>({level:40,muted:false})});
 assert.equal((await denied("/v1/audio/volume/50",{method:"POST"})).status,403);
 const actions=[];
 const call=await fixture(t,{allowAudio:true,audio:async a=>{actions.push(a);return {level:37,muted:false}}});
 assert.equal((await call("/v1/audio/volume/101",{method:"POST"})).status,400);
 assert.equal((await call("/v1/audio/volume/50",{method:"POST",headers:{Authorization:"Bearer wrong"}})).status,401);
 const data=await (await call("/v1/audio/volume/50",{method:"POST"})).json();
 assert.equal(data.level,37);
 assert.deepEqual(actions,[{kind:"volume",level:50}]);
 assert.equal((await call("/v1/audio/volume/50")).status,405);
});
test("Orbit inventory is opt-in, name-only, and launch rejects ambiguous or missing installations",async t=>{
  const paths={click:["/Applications/MagicClick.app"],dock:["/Applications/DockDoor.app","/Users/test/Applications/DockDoor.app"],deck:[]};
  const launches=[];
  const findOrbit=async id=>paths[id];
  const launchOrbit=async path=>launches.push(path);
  const denied=await fixture(t,{findOrbit,launchOrbit});
  assert.equal((await denied("/v1/orbit")).status,403);
  const readOnly=await fixture(t,{allowOrbit:true,findOrbit,launchOrbit});
  assert.equal((await readOnly("/v1/orbit/open/click",{method:"POST"})).status,403);
  const call=await fixture(t,{allowOrbit:true,allowOpen:true,findOrbit,launchOrbit});
  assert.equal((await call("/v1/orbit",{headers:{Authorization:"Bearer wrong"}})).status,401);
  assert.equal((await call("/v1/orbit",{headers:{Origin:"https://evil.example"}})).status,403);
  const data=await(await call("/v1/orbit")).json();
  assert.deepEqual(data.apps,[{id:"click",state:"found"},{id:"dock",state:"multiple"},{id:"deck",state:"absent"}]);
  assert.equal(JSON.stringify(data).includes("/Applications"),false);
  assert.equal((await call("/v1/orbit/open/terminal",{method:"POST"})).status,404);
  assert.equal((await call("/v1/orbit/open/click")).status,405);
  assert.equal((await call("/v1/orbit/open/dock",{method:"POST"})).status,409);
  assert.equal((await call("/v1/orbit/open/deck",{method:"POST"})).status,409);
  assert.deepEqual(await(await call("/v1/orbit/open/click",{method:"POST"})).json(),{accepted:true,app:"click"});
  assert.deepEqual(launches,["/Applications/MagicClick.app"]);
});
