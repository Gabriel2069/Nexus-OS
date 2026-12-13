import { useEffect, useRef, useState } from "react";
import { Monitor, RefreshCw, Lock, ArrowUpRight } from "lucide-react";

const endpoint = "http://127.0.0.1:41789";
const apps = [
  ["calculator", "Calculadora"],
  ["calendar", "Calendário"],
  ["notes", "Notas"],
  ["finder", "Finder"],
] as const;
type AppId = (typeof apps)[number][0];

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
    ) && s.freeMemory <= s.totalMemory;
}

export function NexMacBridge() {
  const [draft, setDraft] = useState("");
  const secret = useRef("");
  const request = useRef<AbortController | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<AppId | null>(null);
  useEffect(() => () => {
    request.current?.abort();
    secret.current = "";
  }, []);

  async function call(path: string, method: "GET" | "POST", key: string) {
    const controller = new AbortController();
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
      return await response.json() as unknown;
    } catch (error) {
      if (request.current === controller) {
        setMessage(error instanceof Error && error.message.startsWith("Ponte recusou")
          ? error.message
          : "Ponte indisponível. Confira o Terminal, a origem e a permissão de rede local do navegador.");
        if (method === "GET") {
          secret.current = "";
          setSnapshot(null);
        }
      }
      return null;
    } finally {
      clearTimeout(timer);
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  async function connect(key: string) {
    if (!/^[a-f0-9]{64}$/.test(key)) {
      setMessage("Cole a chave temporária de 64 caracteres exibida no Terminal.");
      return;
    }
    const data = await call("/v1/status", "GET", key);
    if (valid(data)) {
      secret.current = key;
      setSnapshot(data);
      setDraft("");
      setMessage("Leitura local recebida.");
    } else if (data !== null) {
      secret.current = "";
      setSnapshot(null);
      setMessage("Resposta de ponte incompatível.");
    }
  }

  function disconnect() {
    request.current?.abort();
    request.current = null;
    secret.current = "";
    setDraft("");
    setSnapshot(null);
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

  return (
    <details className="nex-mac-bridge">
      <summary>
        <Monitor size={19} aria-hidden="true" />
        <span>Mac · Ponte local</span>
        <small>{snapshot ? "Pareado" : "Desconectado"}</small>
      </summary>
      <div className="nex-mac-bridge__content">
        <p className="muted">Pareamento desta sessão. A chave não é armazenada nem enviada à IA ou ao servidor NexOS. Somente o computador que executa a ponte pode ser consultado.</p>
        {snapshot ? (
          <>
            <div className="nex-mac-bridge__metrics">
              <div><span>Arquitetura</span><strong>{snapshot.architecture}</strong></div>
              <div><span>Núcleos lógicos disponíveis</span><strong>{snapshot.logicalCores}</strong></div>
              <div><span>Memória total</span><strong>{gb(snapshot.totalMemory)} GiB</strong></div>
              <div><span>Memória livre (sistema)</span><strong>{gb(snapshot.freeMemory)} GiB</strong></div>
              <div><span>Tempo ligado</span><strong>{Math.floor(snapshot.uptimeSeconds / 3600)} h</strong></div>
            </div>
            <p className="muted">Última leitura: {new Date(snapshot.observedAt).toLocaleTimeString("pt-BR")}. Não é monitoramento contínuo.</p>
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
