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

test("Mac audio commands cannot carry script or out-of-range input",()=>{
 assert.deepEqual(parseMacCommand("Volume do Mac para 45%"),{kind:"volume",level:45});
 assert.deepEqual(parseMacCommand("Silenciar Mac"),{kind:"mute",muted:true});
 assert.deepEqual(parseMacCommand("Volume do Mac"),{kind:"audio"});
 assert.equal(parseMacCommand("Volume do Mac para 101%"),null);
 assert.equal(parseMacCommand("Volume do Mac para 50; do shell script"),null);
});
test("Orbit commands are exact local requests",()=>{
  assert.deepEqual(parseMacCommand("Estado do Orbit"),{kind:"orbit"});
  assert.deepEqual(parseMacCommand("Abra o Orbit Click"),{kind:"orbitOpen",app:"click"});
  assert.deepEqual(parseMacCommand("Abrir Orbit Dock"),{kind:"orbitOpen",app:"dock"});
  assert.deepEqual(parseMacCommand("Abra Orbit Deck"),{kind:"orbitOpen",app:"deck"});
  assert.equal(parseMacCommand("Abra Orbit Click; terminal"),null);
  assert.equal(parseMacCommand("Abra Orbit Clean"),null);
});
test("A33 Orbit commands are discoverable in the catalog and validated locally",async()=>{
  const {filterCommandCatalog,catalogCommand}=await import("../src/lib/nex-command-catalog.ts");
  const entries=filterCommandCatalog("orbit","device");
  assert.ok(entries.some(c=>c.example==="Estado do Orbit"));
  assert.ok(entries.some(c=>c.example==="Abra o Orbit Deck"));
  for(const entry of entries)assert.ok(parseMacCommand(catalogCommand(entry)));
});
