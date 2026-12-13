import test from "node:test";
import assert from "node:assert/strict";
import { parseMacCommand } from "../src/lib/nex-mac-command.ts";

test("Mac commands are deterministic and bounded", () => {
  assert.deepEqual(parseMacCommand("N.E.X, como está meu Mac?"), { kind: "status" });
  assert.deepEqual(parseMacCommand("abra a Calculadora"), { kind: "open", app: "calculator" });
  assert.deepEqual(parseMacCommand("abrir calendário do Mac"), { kind: "open", app: "calendar" });
  assert.deepEqual(parseMacCommand("abra o Finder"), { kind: "open", app: "finder" });
  assert.deepEqual(parseMacCommand("abrir notas do Mac"), { kind: "open", app: "notes" });
  assert.equal(parseMacCommand("abra Terminal"), null);
  assert.equal(parseMacCommand("abra a Calculadora; rm -rf /"), null);
  assert.equal(parseMacCommand("abra calendário"), null);
  assert.equal(parseMacCommand("a".repeat(121)), null);
});

test("expanded allowlist remains exact and never accepts executable input", () => {
  assert.deepEqual(parseMacCommand("abra o Safari"), { kind: "open", app: "safari" });
  assert.deepEqual(parseMacCommand("abra os lembretes"), null);
  assert.deepEqual(parseMacCommand("abrir lembretes"), { kind: "open", app: "reminders" });
  assert.deepEqual(parseMacCommand("abrir música"), { kind: "open", app: "music" });
  assert.equal(parseMacCommand("abra Safari e execute um script"), null);
});
