import { useEffect, useRef, useState } from "react";
import { Monitor, RefreshCw, Lock, ArrowUpRight } from "lucide-react";
import { useOverlay } from "../lib/use-overlay";
import { ModalSurface } from "./ModalSurface";
import { useNex } from "../context/NexContext";
import { macApps, orbitApps, validOrbitInventory, type OrbitInventory, type OrbitApp, type MacApp, type MacTool, type MacIntent } from "../lib/nex-mac-command";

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
  allowAudio?: boolean;
  allowOrbit?: boolean;
  cpuPercent?: number | null;
  battery?: { percent: number; externalPower: boolean; charging: boolean } | null;
};
const gb = (bytes: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(bytes / 1024 ** 3);
function valid(value: unknown): value is Snapshot {
  if (!value || typeof value !== "object") return false;
  const s = value as Snapshot;
  return s.version === 1 && s.platform === "darwin" &&
    typeof s.architecture === "string" && (s.allowOrbit === undefined || typeof s.allowOrbit === "boolean") && typeof s.allowOpen === "boolean" && (s.allowAudio === undefined || typeof s.allowAudio === "boolean") &&
    typeof s.observedAt === "string" && Number.isFinite(Date.parse(s.observedAt)) &&
    [s.logicalCores, s.totalMemory, s.freeMemory, s.uptimeSeconds].every(
      (n) => typeof n === "number" && Number.isFinite(n) && n >= 0,
    ) && s.freeMemory <= s.totalMemory &&
    (s.cpuPercent == null || (Number.isFinite(s.cpuPercent) && s.cpuPercent >= 0 && s.cpuPercent <= 100)) &&
    (s.battery == null || (Number.isFinite(s.battery.percent) && s.battery.percent >= 0 && s.battery.percent <= 100 && typeof s.battery.externalPower === "boolean" && typeof s.battery.charging === "boolean"));
}

export function NexMacBridge() {
  const { registerMacTool } = useNex();
  const overlay = useOverlay("nexMac");
  const tool = useRef<MacTool>(async () => "Ferramenta Mac indisponível.");
  const [draft, setDraft] = useState("");
  const secret = useRef("");
  const request = useRef<AbortController | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<AppId | null>(null);
  const [orbit,setOrbit]=useState<OrbitInventory|null>(null);
  const [pendingOrbit,setPendingOrbit]=useState<OrbitApp|null>(null);
  const [pendingAudio,setPendingAudio]=useState<Extract<MacIntent,{kind:"volume"|"mute"}>|null>(null);
  const [audio,setAudio]=useState<{level:number;muted:boolean}|null>(null);
  const [level,setLevel]=useState(50);
  const [live, setLive] = useState(false);
  const refreshRef = useRef<() => void>(() => {});
  useEffect(()=>{if(!overlay.open){setPending(null);setPendingAudio(null);setPendingOrbit(null);}},[overlay.open]);
  useEffect(() => () => {
    request.current?.abort();
    request.current = null;
    secret.current = "";
  }, []);
  useEffect(() => registerMacTool((intent, signal) => tool.current(intent, signal)), [registerMacTool]);

  useEffect(() => {
    if (!live) return;
    const tick = () => { if (!document.hidden && overlay.open && secret.current && !request.current) refreshRef.current(); };
    const timer = window.setInterval(tick, 10000);
    return () => window.clearInterval(timer);
  }, [live,overlay.open]);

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
        if (path === "/v1/status" && method === "GET") {
          secret.current = "";
          setSnapshot(null);
          setOrbit(null);setPendingOrbit(null);
          setLive(false);
          setPending(null);
          setPendingAudio(null);
          setAudio(null);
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
      if(!data.allowOrbit){setOrbit(null);setPendingOrbit(null);}
      setDraft("");
      setMessage("Leitura local recebida.");
      return data;
    } else if (data !== null) {
      secret.current = "";
      setSnapshot(null);
          setOrbit(null);setPendingOrbit(null);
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
          setOrbit(null);setPendingOrbit(null);
    setLive(false);
    setPending(null);
    setPendingAudio(null);
    setAudio(null);
    setBusy(false);
    setMessage("Desconectado da sessão. Encerre a ponte para invalidar a chave.");
  }

  async function open(id: AppId) {
    setPending(null);
    const result = await call("/v1/open/" + id, "POST", secret.current);
    if (result && typeof result === "object" && "accepted" in result && result.accepted === true) {
      setMessage("O comando de abertura foi aceito pelo macOS.");
    }
  }

  async function readAudio(action:Extract<MacIntent,{kind:"audio"|"volume"|"mute"}>,signal?:AbortSignal){
    const route=action.kind==="audio"?"/v1/audio":action.kind==="volume"?"/v1/audio/volume/"+action.level:"/v1/audio/mute/"+action.muted;
    const result=await call(route,action.kind==="audio"?"GET":"POST",secret.current,signal);
    if(!result||typeof result!=="object")return null;
    const value=result as {level?:unknown;muted?:unknown};
    if(typeof value.level!=="number"||!Number.isInteger(value.level)||value.level<0||value.level>100||typeof value.muted!=="boolean")return null;
    const next={level:value.level,muted:value.muted};setAudio(next);setLevel(next.level);setMessage("Áudio verificado: "+next.level+"%"+(next.muted?", silenciado":"")+".");return next;
  }
  async function readOrbit(signal?:AbortSignal){
    const result=await call("/v1/orbit","GET",secret.current,signal);
    if(!validOrbitInventory(result)){setOrbit(null);setPendingOrbit(null);return null;}
    setOrbit(result);return result;
  }
  async function launchOrbit(id:OrbitApp){
    setPendingOrbit(null);
    const result=await call("/v1/orbit/open/"+id,"POST",secret.current);
    if(result&&typeof result==="object"&&"accepted" in result&&result.accepted===true)setMessage("O macOS aceitou a abertura. Não é uma verificação de execução ou identidade do app.");
  }
  refreshRef.current = () => { if (secret.current && !request.current) void connect(secret.current); };
  tool.current = async (intent, signal) => {
    overlay.show();
    if (signal.aborted) return "Consulta cancelada.";
    if (!secret.current) return "Pareie o Mac no instrumento local. Não consultei o computador.";
    if (busy || request.current) return "A ponte já está realizando uma consulta. Tente novamente ao terminar.";
    if(intent.kind==="orbit"||intent.kind==="orbitOpen"){
      if(!snapshot?.allowOrbit)return "Consulta Orbit desativada. Reinicie a ponte com --allow-orbit.";
      const inventory=await readOrbit(signal);
      if(!inventory||signal.aborted)return "Não consegui confirmar o inventário Orbit.";
      if(intent.kind==="orbit")return inventory.apps.map(a=>orbitApps[a.id]+": "+(a.state==="found"?"uma instalação localizada":a.state==="multiple"?"nomes duplicados":"não localizado")).join(" · ")+". Os nomes não certificam a origem do binário.";
      if(!snapshot.allowOpen)return "Abertura desativada na ponte. Nenhuma ação executada.";
      if(inventory.apps.find(a=>a.id===intent.app)?.state!=="found")return "Não há uma instalação única localizada. Nenhuma ação executada.";
      setPendingOrbit(intent.app);setPending(null);setPendingAudio(null);
      return "Confirme a abertura de "+orbitApps[intent.app]+" no instrumento Mac. Ainda não executei.";
    }
    if (intent.kind==="audio"){
      const state=await readAudio(intent,signal);return state?"Áudio do Mac: "+state.level+"%"+(state.muted?", silenciado":"")+".":"Áudio não confirmado. A saída pode não oferecer controle de volume.";
    }
    if(intent.kind==="volume"||intent.kind==="mute"){
      if(!snapshot?.allowAudio)return "Controle de áudio desativado na ponte local. Não alterei o dispositivo.";
      setPending(null);setPendingOrbit(null);setPendingAudio(intent);return "Preparei o ajuste de áudio. Confirme no instrumento Mac; nenhuma alteração foi feita.";
    }
    if (intent.kind === "open") {
      if (!snapshot?.allowOpen) return "A abertura de apps está desativada na ponte. A conexão continua somente leitura.";
      setPendingAudio(null);setPendingOrbit(null);setPending(intent.app);
      return "Preparei a abertura de " + macApps[intent.app] + ". Confirme no instrumento Mac; ainda não executei a ação.";
    }
    const data = await connect(secret.current, signal);
    if (!data) return "Não consegui atualizar o Mac. Confira a ponte local.";
    return "Mac conectado. " + data.logicalCores + " núcleos lógicos disponíveis, " + gb(data.totalMemory) + " GiB de memória total e " + gb(data.freeMemory) + " GiB livres conforme o sistema." + (data.battery ? " Bateria em " + data.battery.percent + "%." : "") + (data.cpuPercent == null ? "" : " CPU em " + data.cpuPercent + "% no intervalo medido.") + " Os detalhes estão no instrumento Mac.";
  };

  if(!overlay.open)return null;
  return (
    <ModalSurface className="overlay" label="Controle local do Mac" onClose={()=>{setPending(null);setPendingAudio(null);setPendingOrbit(null);overlay.close();}}>
    <section className="shell-preferences nex-mac-bridge">
      <header>
        <Monitor size={19} aria-hidden="true" />
        <span>Mac · Ponte local</span>
        <small>{snapshot ? "Pareado" : "Desconectado"}</small>
        <button className="icon-button" aria-label="Fechar controle Mac" onClick={()=>{setPending(null);setPendingAudio(null);setPendingOrbit(null);overlay.close();}}>×</button>
      </header>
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
            <div className="nex-compose__actions"><button className="secondary-button" disabled={busy} onClick={()=>void readAudio({kind:"audio"})}>Consultar áudio</button>{audio&&<span>{audio.level}% · {audio.muted?"Silenciado":"Ativo"}</span>}</div>
            {snapshot.allowAudio&&<div className="nex-compose"><label>Volume desejado: {level}%<input type="range" min={0} max={100} value={level} onChange={e=>setLevel(Number(e.target.value))}/></label><div className="nex-compose__actions"><button className="secondary-button" onClick={()=>{setPending(null);setPendingOrbit(null);setPendingAudio({kind:"volume",level});}}>Revisar volume</button><button className="secondary-button" onClick={()=>{setPending(null);setPendingOrbit(null);setPendingAudio({kind:"mute",muted:true});}}>Silenciar</button><button className="secondary-button" onClick={()=>{setPending(null);setPendingOrbit(null);setPendingAudio({kind:"mute",muted:false});}}>Reativar áudio</button></div>{pendingAudio&&<div className="nex-compose__actions"><span>{pendingAudio.kind==="volume"?"Ajustar para "+pendingAudio.level+"%?":pendingAudio.muted?"Silenciar o áudio?":"Reativar o áudio?"}</span><button className="primary-button" disabled={busy} onClick={()=>{const action=pendingAudio;setPendingAudio(null);void readAudio(action);}}>Confirmar áudio</button><button className="secondary-button" onClick={()=>setPendingAudio(null)}>Cancelar</button></div>}</div>}
            <div className="nex-compose">
              <strong>Constelação Orbit</strong>
              <p className="muted">Busca apenas nomes conhecidos em Aplicativos e Aplicativos do usuário. Não verifica assinatura, versão, processo ativo ou origem do binário.</p>
              {snapshot.allowOrbit?<><button className="secondary-button" disabled={busy} onClick={()=>void readOrbit()}>Consultar aplicativos Orbit</button>
                {orbit&&<><small>Leitura: {new Date(orbit.observedAt).toLocaleTimeString("pt-BR")}</small>
                  <div className="nex-mac-bridge__apps">{orbit.apps.map(a=><div key={a.id}><strong>{orbitApps[a.id]}</strong><p>{a.state==="found"?"Nome localizado":a.state==="multiple"?"Instalações ambíguas":"Não localizado"}</p>{a.state==="found"&&snapshot.allowOpen&&<button className="secondary-button" disabled={busy} onClick={()=>{setPendingOrbit(a.id);setPending(null);setPendingAudio(null);}}>Preparar abertura</button>}</div>)}</div>
                  {pendingOrbit&&<div className="nex-compose__actions"><span>Abrir a instalação localizada de {orbitApps[pendingOrbit]}? A origem não foi certificada.</span><button className="primary-button" disabled={busy} onClick={()=>void launchOrbit(pendingOrbit)}>Confirmar abertura</button><button className="secondary-button" onClick={()=>setPendingOrbit(null)}>Cancelar</button></div>}
                </>}
              </>:<p className="muted">Inicie a ponte com <code>--allow-orbit</code> para habilitar a consulta; <code>--allow-open</code> também é necessário para abertura.</p>}
            </div>
            {snapshot.allowOpen ? (
              <div className="nex-mac-bridge__apps">
                {apps.map(([id, label]) => (
                  <button className="secondary-button" key={id} disabled={busy} onClick={() => {setPendingAudio(null);setPendingOrbit(null);setPending(id);}}><ArrowUpRight size={16} /> {label}</button>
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
            <p>Use a ponte local existente. Na pasta do repositório, execute <code>node scripts/nex-mac-bridge.mjs</code>. Para habilitar ações explicitamente, use <code>--allow-open --allow-audio --allow-orbit</code>. Não instala pacotes.</p>
            <label className="nex-field">Chave temporária
              <input type="password" autoComplete="off" spellCheck={false} maxLength={64} value={draft} onChange={(event) => setDraft(event.target.value)} />
            </label>
            <button className="primary-button" disabled={busy || draft.trim().length !== 64}>{busy ? "Verificando…" : "Parear Mac"}</button>
          </form>
        )}
        {message && <p role="status">{message}</p>}
      </div>
    </section>
    </ModalSurface>
  );
}
