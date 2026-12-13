import { useEffect, useRef, useState } from "react";
import { Monitor, RefreshCw, Lock, ArrowUpRight } from "lucide-react";
import { useNex } from "../context/NexContext";
import { macApps, type MacApp, type MacTool } from "../lib/nex-mac-command";

const endpoint = "http://127.0.0.1:41789";
const apps = Object.entries(macApps) as [MacApp, string][];
type AppId = MacApp;

type Snapshot = {
  version: number;
  platform: string;
  architecture: string;
  logicalCores: number;
  totalMemory: number;
  freeMemory: number;
  uptimeSeconds: number;
  observedAt: string;
  allowOpen: boolean;
  cpuPercent?: number | null;
  battery?: { percent: number; externalPower: boolean; charging: boolean } | null;
};
const gb = (bytes: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(bytes / 1024 ** 3);
function valid(value: unknown): value is Snapshot {
  if (!value || typeof value !== "object") return false;
  const s = value as Snapshot;
  return s.version === 1 && s.platform === "darwin" &&
    typeof s.architecture === "string" && typeof s.allowOpen === "boolean" &&
    typeof s.observedAt === "string" && Number.isFinite(Date.parse(s.observedAt)) &&
    [s.logicalCores, s.totalMemory, s.freeMemory, s.uptimeSeconds].every(
      (n) => typeof n === "number" && Number.isFinite(n) && n >= 0,
    ) && s.freeMemory <= s.totalMemory &&
    (s.cpuPercent == null || (Number.isFinite(s.cpuPercent) && s.cpuPercent >= 0 && s.cpuPercent <= 100)) &&
    (s.battery == null || (Number.isFinite(s.battery.percent) && s.battery.percent >= 0 && s.battery.percent <= 100 && typeof s.battery.externalPower === "boolean" && typeof s.battery.charging === "boolean"));
}

export function NexMacBridge() {
  const { registerMacTool } = useNex();
  const details = useRef<HTMLDetailsElement>(null);
  const tool = useRef<MacTool>(async () => "Ferramenta Mac indisponível.");
  const [draft, setDraft] = useState("");
  const secret = useRef("");
  const request = useRef<AbortController | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<AppId | null>(null);
  const [live, setLive] = useState(false);
  const refreshRef = useRef<() => void>(() => {});
  useEffect(() => () => {
    request.current?.abort();
    request.current = null;
    secret.current = "";
  }, []);
  useEffect(() => registerMacTool((intent, signal) => tool.current(intent, signal)), [registerMacTool]);

  useEffect(() => {
    if (!live) return;
    const tick = () => { if (!document.hidden && details.current?.open && secret.current && !request.current) refreshRef.current(); };
    const timer = window.setInterval(tick, 10000);
    return () => window.clearInterval(timer);
  }, [live]);

  async function call(path: string, method: "GET" | "POST", key: string, signal?: AbortSignal) {
    if (signal?.aborted) return null;
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    request.current?.abort();
    request.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 6000);
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(endpoint + path, {
        method,
        headers: { Authorization: "Bearer " + key },
        signal: controller.signal,
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) throw Error("Ponte recusou a operação (" + response.status + ").");
      const data: unknown = await response.json();
      return request.current === controller && !controller.signal.aborted ? data : null;
    } catch (error) {
      if (request.current === controller && !signal?.aborted) {
        setMessage(error instanceof Error && error.message.startsWith("Ponte recusou")
          ? error.message
          : "Ponte indisponível. Confira o Terminal, a origem e a permissão de rede local do navegador.");
        if (method === "GET") {
          secret.current = "";
          setSnapshot(null);
          setLive(false);
          setPending(null);
        }
      }
      return null;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  async function connect(key: string, signal?: AbortSignal) {
    if (!/^[a-f0-9]{64}$/.test(key)) {
      setMessage("Cole a chave temporária de 64 caracteres exibida no Terminal.");
      return;
    }
    const data = await call("/v1/status", "GET", key, signal);
    if (signal?.aborted) return;
    if (valid(data)) {
      secret.current = key;
      setSnapshot(data);
      setDraft("");
      setMessage("Leitura local recebida.");
      return data;
    } else if (data !== null) {
      secret.current = "";
      setSnapshot(null);
      setLive(false);
      setPending(null);
      setMessage("Resposta de ponte incompatível.");
    }
  }

  function disconnect() {
    request.current?.abort();
    request.current = null;
    secret.current = "";
    setDraft("");
    setSnapshot(null);
    setLive(false);
    setPending(null);
    setBusy(false);
    setMessage("Desconectado desta página. Encerre o Terminal para invalidar a chave.");
  }

  async function open(id: AppId) {
    setPending(null);
    const result = await call("/v1/open/" + id, "POST", secret.current);
    if (result && typeof result === "object" && "accepted" in result && result.accepted === true) {
      setMessage("O comando de abertura foi aceito pelo macOS.");
    }
  }

  refreshRef.current = () => { if (secret.current && !request.current) void connect(secret.current); };
  tool.current = async (intent, signal) => {
    if (details.current) {
      details.current.open = true;
      details.current.scrollIntoView({ block: "nearest" });
    }
    if (signal.aborted) return "Consulta cancelada.";
    if (!secret.current) return "Pareie o Mac no instrumento local. Não consultei o computador.";
    if (busy || request.current) return "A ponte já está realizando uma consulta. Tente novamente ao terminar.";
    if (intent.kind === "open") {
      if (!snapshot?.allowOpen) return "A abertura de apps está desativada na ponte. A conexão continua somente leitura.";
      setPending(intent.app);
      return "Preparei a abertura de " + macApps[intent.app] + ". Confirme no instrumento Mac; ainda não executei a ação.";
    }
    const data = await connect(secret.current, signal);
    if (!data) return "Não consegui atualizar o Mac. Confira a ponte local.";
    return "Mac conectado. " + data.logicalCores + " núcleos lógicos disponíveis, " + gb(data.totalMemory) + " GiB de memória total e " + gb(data.freeMemory) + " GiB livres conforme o sistema." + (data.battery ? " Bateria em " + data.battery.percent + "%." : "") + (data.cpuPercent == null ? "" : " CPU em " + data.cpuPercent + "% no intervalo medido.") + " Os detalhes estão no instrumento Mac.";
  };

  return (
    <details ref={details} className="nex-mac-bridge">
      <summary>
        <Monitor size={19} aria-hidden="true" />
        <span>Mac · Ponte local</span>
        <small>{snapshot ? "Pareado" : "Desconectado"}</small>
      </summary>
      <div className="nex-mac-bridge__content">
        <p className="muted">Pareamento desta sessão. A chave não é armazenada nem enviada à IA ou ao servidor NexOS. Somente o computador que executa a ponte pode ser consultado. Diga ou escreva “estado do Mac”, “abra a Calculadora” ou “abra o Finder”. Aberturas precisam de confirmação.</p>
        {snapshot ? (
          <>
            <div className="nex-mac-bridge__metrics">
              <div><span>Arquitetura</span><strong>{snapshot.architecture}</strong></div>
              <div><span>Núcleos lógicos disponíveis</span><strong>{snapshot.logicalCores}</strong></div>
              <div><span>Memória total</span><strong>{gb(snapshot.totalMemory)} GiB</strong></div>
              <div><span>Memória livre (sistema)</span><strong>{gb(snapshot.freeMemory)} GiB</strong></div>
              <div><span>Tempo ligado</span><strong>{Math.floor(snapshot.uptimeSeconds / 3600)} h</strong></div>
              <div><span>CPU · intervalo medido</span><strong>{snapshot.cpuPercent == null ? "Indisponível" : snapshot.cpuPercent + "%"}</strong></div>
              <div><span>Bateria</span><strong>{snapshot.battery ? snapshot.battery.percent + "%" : "Indisponível"}</strong>{snapshot.battery && <small>{snapshot.battery.charging ? "Carregando" : snapshot.battery.externalPower ? "Na tomada" : "Na bateria"}</small>}</div>
            </div>
            <p className="muted">Última leitura: {new Date(snapshot.observedAt).toLocaleTimeString("pt-BR")}. {live ? "Atualização a cada 10 s enquanto o painel estiver aberto e visível." : "Atualização manual."}</p>
            <label className="nex-consent"><input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} /> Monitoramento local ao vivo</label>
            <div className="nex-compose__actions">
              <button className="secondary-button" disabled={busy} onClick={() => void connect(secret.current)}><RefreshCw size={16} /> Atualizar</button>
              <button className="secondary-button" onClick={disconnect}>Desconectar</button>
            </div>
            {snapshot.allowOpen ? (
              <div className="nex-mac-bridge__apps">
                {apps.map(([id, label]) => (
                  <button className="secondary-button" key={id} disabled={busy} onClick={() => setPending(id)}><ArrowUpRight size={16} /> {label}</button>
                ))}
                {pending && (
                  <div className="nex-compose__actions">
                    <span>Autorizar abertura de {apps.find(([id]) => id === pending)?.[1]}?</span>
                    <button className="primary-button" disabled={busy} onClick={() => void open(pending)}>Confirmar</button>
                    <button className="secondary-button" onClick={() => setPending(null)}>Cancelar</button>
                  </div>
                )}
              </div>
            ) : <p className="muted"><Lock size={14} aria-hidden="true" /> Somente leitura. Abertura de apps requer iniciar a ponte com --allow-open.</p>}
          </>
        ) : (
          <form className="nex-compose" onSubmit={(event) => { event.preventDefault(); void connect(draft.trim()); }}>
            <p>Na pasta do repositório, execute <code>node scripts/nex-mac-bridge.mjs</code>.</p>
            <label className="nex-field">Chave temporária
              <input type="password" autoComplete="off" spellCheck={false} maxLength={64} value={draft} onChange={(event) => setDraft(event.target.value)} />
            </label>
            <button className="primary-button" disabled={busy || draft.trim().length !== 64}>{busy ? "Verificando…" : "Parear Mac"}</button>
          </form>
        )}
        {message && <p role="status">{message}</p>}
      </div>
    </details>
  );
}
