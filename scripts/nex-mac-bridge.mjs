import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { arch, freemem, totalmem, uptime, availableParallelism, platform, cpus } from "node:os";
import { pathToFileURL } from "node:url";
import { homedir } from "node:os";
import { join } from "node:path";
import { lstat } from "node:fs/promises";

const exec = promisify(execFile);
export const DEFAULT_ORIGIN = "https://nexos.gtadeusz.workers.dev";
export const PORT = 41789;
export const APPS = Object.freeze({
  calculator: "Calculator",
  calendar: "Calendar",
  notes: "Notes",
  finder: "Finder",
  safari: "Safari",
  reminders: "Reminders",
  music: "Music",
  preview: "Preview",
});

// These fixed names reflect the inspected packaging, not a claim of code-signing identity.
export const ORBIT_BUNDLES = Object.freeze({
  click: Object.freeze(["Orbit Click.app","OrbitClick.app","MagicClick.app"]),
  dock: Object.freeze(["Orbit Dock.app","OrbitDock.app","DockDoor.app"]),
  deck: Object.freeze(["Orbit Deck.app","OrbitDeck.app","PhoneBox.app"]),
});
export async function orbitCandidates(id) {
  if(platform()!=="darwin"||!Object.hasOwn(ORBIT_BUNDLES,id))return [];
  const results=[];
  for(const folder of ["/Applications",join(homedir(),"Applications")]){
    for(const name of ORBIT_BUNDLES[id]){
      const path=join(folder,name);
      try{if((await lstat(path)).isDirectory()&&(await lstat(join(path,"Contents","Info.plist"))).isFile())results.push(path);}
      catch{}
    }
  }
  return results;
}
async function openOrbitBundle(path){
  if(platform()!=="darwin")throw Error("Disponível apenas no macOS");
  await exec("/usr/bin/open",[path],{timeout:5000,maxBuffer:4096});
}

export function cpuCounters(entries = cpus()) {
  return entries.reduce((acc, cpu) => ({
    idle: acc.idle + cpu.times.idle,
    total: acc.total + Object.values(cpu.times).reduce((sum, t) => sum + t, 0),
  }), { idle: 0, total: 0 });
}
export function cpuUsage(before, after) {
  if (!before) return null;
  const total = after.total - before.total;
  const idle = after.idle - before.idle;
  if (!(total > 0) || idle < 0 || idle > total) return null;
  return Math.round((1 - idle / total) * 100);
}
export function parseBattery(value) {
  if (typeof value !== "string") return null;
  const source = value.match(/Now drawing from '([^']+)'/);
  const match = value.match(/(\d{1,3})%;\s*([^;]+)/);
  if (!source || !match) return null;
  const percent = Number(match[1]);
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) return null;
  return { percent, externalPower: source[1] === "AC Power", charging: /^charging$/i.test(match[2].trim()) };
}
async function readBattery() {
  if (platform() !== "darwin") return null;
  try {
    const { stdout } = await exec("/usr/bin/pmset", ["-g", "batt"], { timeout: 1500, maxBuffer: 4096 });
    return parseBattery(stdout);
  } catch { return null; }
}
export function deviceSnapshot() {
  return {
    platform: platform(),
    architecture: arch(),
    logicalCores: availableParallelism(),
    totalMemory: totalmem(),
    freeMemory: freemem(),
    uptimeSeconds: Math.floor(uptime()),
    observedAt: new Date().toISOString(),
  };
}

async function openMacApp(app) {
  if (platform() !== "darwin") throw Error("Disponível apenas no macOS");
  await exec("/usr/bin/open", ["-a", app], { timeout: 5000, maxBuffer: 4096 });
}

// PhoneBox Unix/AudioControl.cs (MIT): fixed AppleScript volume commands,
// with readback. N.E.X uses explicit on-demand reads, never a polling osascript loop.
export function parseAudio(value) {
  const m=/^(\d{1,3})\s*,\s*(true|false)$/i.exec(String(value).trim());
  return m&&Number(m[1])<=100?{level:Number(m[1]),muted:m[2].toLowerCase()==="true"}:null;
}
async function macAudio(action) {
  if(platform()!=="darwin")throw Error("Disponível apenas no macOS");
  const read=async()=>parseAudio((await exec("/usr/bin/osascript",["-e","set v to get volume settings\nreturn ((output volume of v) as text) & \", \" & ((output muted of v) as text)"],{timeout:1800,maxBuffer:4096})).stdout);
  if(action.kind==="volume"){
    if(!Number.isInteger(action.level)||action.level<0||action.level>100)throw Error("Volume inválido");
    await exec("/usr/bin/osascript",["-e","set volume output volume "+action.level+" without output muted"],{timeout:1800,maxBuffer:4096});
  }else if(action.kind==="mute"){
    await exec("/usr/bin/osascript",["-e",action.muted?"set volume with output muted":"set volume without output muted"],{timeout:1800,maxBuffer:4096});
  }
  return read();
}
function authorized(value, token) {
  if (typeof value !== "string" || !value.startsWith("Bearer ")) return false;
  const a = Buffer.from(value.slice(7)), b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

// The bridge is opt-in, loopback-only, and has no arbitrary shell or file access.
export function createBridge({
  origin = DEFAULT_ORIGIN,
  token = randomBytes(32).toString("hex"),
  allowOpen = false,
  allowAudio = false,
  allowOrbit = false,
  findOrbit = orbitCandidates,
  launchOrbit = openOrbitBundle,
  audio = macAudio,
  snapshot = deviceSnapshot,
  openApp = openMacApp,
} = {}) {
  const parsed = new URL(origin);
  if (parsed.origin !== origin || (parsed.protocol !== "https:" &&
    !["http://localhost:5173", "http://127.0.0.1:5173"].includes(origin))) {
    throw Error("Origem inválida: use uma origem HTTPS exata ou Vite local.");
  }
  let opening = false;
  let previousCpu = cpuCounters();
  let battery = null, batteryAt = 0;
  let batteryRead = null;
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Vary", "Origin");
    const address = server.address();
    const expectedHost = typeof address === "object" && address ? "127.0.0.1:" + address.port : "";
    const respond = (code, data) => {
      res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(data));
    };
    if (req.headers.host !== expectedHost || req.headers.origin !== origin) {
      return respond(403, { error: "Origem ou host não autorizado." });
    }
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Authorization");
    res.setHeader("Access-Control-Allow-Private-Network", "true");
    const route = req.url ?? "";
    const status = route === "/v1/status";
    const appMatch = /^\/v1\/open\/([a-z]+)$/.exec(route);
    const orbitRead=route==="/v1/orbit";
    const orbitOpen=/^\/v1\/orbit\/open\/([a-z]+)$/.exec(route);
    const audioRead=route==="/v1/audio";
    const level=/^\/v1\/audio\/volume\/(\d{1,3})$/.exec(route);
    const mute=/^\/v1\/audio\/mute\/(true|false)$/.exec(route);
    if (!status && !appMatch && !audioRead && !level && !mute && !orbitRead && !orbitOpen) return respond(404, { error: "Rota inexistente." });
    if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
    if (!authorized(req.headers.authorization, token)) {
      return respond(401, { error: "Pareamento inválido." });
    }
    if (status && req.method === "GET") {
      const counters = cpuCounters();
      const cpuPercent = cpuUsage(previousCpu, counters);
      previousCpu = counters;
      if (Date.now() - batteryAt >= 30000) {
        batteryRead ??= readBattery().then((value) => { battery = value; batteryAt = Date.now(); }).finally(() => { batteryRead = null; });
        await batteryRead;
      }
      return respond(200, { version: 1, ...snapshot(), cpuPercent, battery, allowOpen, allowAudio, allowOrbit });
    }
    if (orbitRead || orbitOpen) {
      if (orbitOpen && !Object.hasOwn(ORBIT_BUNDLES,orbitOpen[1])) return respond(404,{error:"App fora da lista Orbit."});
      if ((orbitRead&&req.method!=="GET")||(orbitOpen&&req.method!=="POST")) return respond(405,{error:"Método não permitido."});
      if (!allowOrbit) return respond(403,{error:"Consulta Orbit desativada."});
      if (orbitOpen&&!allowOpen) return respond(403,{error:"Abertura de apps desativada."});
      if (opening) return respond(429,{error:"Outra operação em andamento."});
      opening=true;
      try{
        if(orbitRead){
          const apps=await Promise.all(Object.keys(ORBIT_BUNDLES).map(async id=>{
            const paths=await findOrbit(id);
            return {id,state:paths.length===0?"absent":paths.length===1?"found":"multiple"};
          }));
          return respond(200,{apps,observedAt:new Date().toISOString()});
        }
        const paths=await findOrbit(orbitOpen[1]);
        if(paths.length!==1)return respond(409,{error:"Nenhuma instalação única localizada."});
        await launchOrbit(paths[0]);
        return respond(200,{accepted:true,app:orbitOpen[1]});
      }catch{return respond(503,{error:"Não foi possível consultar ou abrir o aplicativo."});}
      finally{opening=false;}
    }
    if ((audioRead&&req.method==="GET")||((level||mute)&&req.method==="POST")){
      if(!audioRead&&!allowAudio)return respond(403,{error:"Controle de áudio desativado."});
      if(level&&Number(level[1])>100)return respond(400,{error:"Volume fora do intervalo."});
      if(opening)return respond(429,{error:"Outra operação em andamento."});
      opening=true;
      try {
        const action=audioRead?{kind:"audio"}:level?{kind:"volume",level:Number(level[1])}:{kind:"mute",muted:mute[1]==="true"};
        const result=await audio(action);
        if(!result||!Number.isInteger(result.level)||result.level<0||result.level>100||typeof result.muted!=="boolean")return respond(503,{error:"Áudio indisponível nesta saída."});
        return respond(200,{...result,observedAt:new Date().toISOString()});
      }catch{return respond(503,{error:"Não foi possível verificar o áudio do macOS."});}
      finally{opening=false;}
    }
    if (appMatch && req.method === "POST") {
      if (!allowOpen) return respond(403, { error: "Abertura de apps desativada." });
      if (!Object.hasOwn(APPS, appMatch[1])) return respond(404, { error: "App fora da lista permitida." });
      if (opening) return respond(429, { error: "Uma abertura já está em andamento." });
      opening = true;
      try {
        await openApp(APPS[appMatch[1]]);
        return respond(200, { accepted: true, app: appMatch[1] });
      } catch {
        return respond(503, { error: "O macOS não aceitou a abertura." });
      } finally {
        opening = false;
      }
    }
    return respond(405, { error: "Método não permitido." });
  });
  server.requestTimeout = 5000;
  server.headersTimeout = 5000;
  server.maxHeadersCount = 24;
  return { server, token };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (platform() !== "darwin") {
    console.error("N.E.X Mac Bridge é destinado ao macOS.");
    process.exitCode = 1;
  } else {
    const { server, token } = createBridge({
      origin: process.env.NEX_BRIDGE_ORIGIN || DEFAULT_ORIGIN,
      allowOpen: process.argv.includes("--allow-open"),
      allowAudio: process.argv.includes("--allow-audio"),
      allowOrbit: process.argv.includes("--allow-orbit"),
    });
    server.on("error", (error) => {
      console.error("Não foi possível iniciar a ponte:", error.message);
      process.exitCode = 1;
    });
    server.listen(PORT, "127.0.0.1", () => {
      console.log("N.E.X Mac Bridge · 127.0.0.1:" + PORT);
      console.log("Chave temporária (não compartilhe): " + token);
      console.log("Cole a chave no instrumento Mac do N.E.X. Ctrl+C encerra e invalida a chave.");
    });
  }
}
