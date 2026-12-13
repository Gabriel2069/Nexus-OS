import test from "node:test";
import assert from "node:assert/strict";
import { createBridge, DEFAULT_ORIGIN } from "../scripts/nex-mac-bridge.mjs";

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
