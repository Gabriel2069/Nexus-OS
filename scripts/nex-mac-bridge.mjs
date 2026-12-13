import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { arch, freemem, totalmem, uptime, availableParallelism, platform } from "node:os";
import { pathToFileURL } from "node:url";

const exec = promisify(execFile);
export const DEFAULT_ORIGIN = "https://nexos.gtadeusz.workers.dev";
export const PORT = 41789;
export const APPS = Object.freeze({
  calculator: "Calculator",
  calendar: "Calendar",
  notes: "Notes",
  finder: "Finder",
});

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
  snapshot = deviceSnapshot,
  openApp = openMacApp,
} = {}) {
  const parsed = new URL(origin);
  if (parsed.origin !== origin || (parsed.protocol !== "https:" &&
    !["http://localhost:5173", "http://127.0.0.1:5173"].includes(origin))) {
    throw Error("Origem inválida: use uma origem HTTPS exata ou Vite local.");
  }
  let opening = false;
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
    if (!status && !appMatch) return respond(404, { error: "Rota inexistente." });
    if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
    if (!authorized(req.headers.authorization, token)) {
      return respond(401, { error: "Pareamento inválido." });
    }
    if (status && req.method === "GET") {
      return respond(200, { version: 1, ...snapshot(), allowOpen });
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
