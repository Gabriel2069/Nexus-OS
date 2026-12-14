import { useAppearance } from "../context/AppearanceContext";
import { OrbitFieldReadouts } from "./OrbitFieldReadouts";
import { OrbitHolographicHUD } from "./OrbitHolographicHUD";
import { emitUI } from "../lib/ui-events";
import { useNexus } from "../context/NexusContext";
import { NexOrbitalCore } from "./NexOrbitalCore";

import { NexFlightDeck } from "./NexFlightDeck";
import { NexBriefing } from "./NexBriefing";
import { NexOperationCard } from "./NexInstruments";
import { nexAreas } from "../lib/nex-tools";
import { useEffect, useRef, useState } from "react";
import { useNexVoice } from "../lib/use-nex-voice";
import {
  ArrowUpRight,
  Activity,
  Pause,
  Play,
  MessageSquare,
  SlidersHorizontal,
  Settings2,
  Radio,
  RefreshCw,
  Layers3,
  Maximize2,
  Minimize2,
  PanelTop,
  ShieldCheck,
  Mic,
  Send,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { useNex } from "../context/NexContext";
import { nexModules, nexRequest } from "../lib/nex-api";
import { localExamples } from "../lib/nex-local";
import { useOverlay } from "../lib/use-overlay";
import { ModalSurface } from "./ModalSurface";
import { SurfaceCard } from "./SurfaceCard";
const labels = Object.fromEntries(
  Object.entries(nexAreas).map(([k, v]) => [k, v.label]),
);
export function NexConsole({ compact = false }: { compact?: boolean }) {
  const nex = useNex();
  const workspace = useNexus();
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setTime(new Date());
    }, 1000);
    return () => clearInterval(id);
  }, []);
  const [input, setInput] = useState("");
  const [view, setView] = useState<"cockpit" | "conversation" | "stage">("cockpit");
  const [sector,setSector]=useState<"telemetry"|"diagnostics"|"context"|null>(null);
  const [transcript,setTranscript]=useState(false);
  const {orbMotion:liveMotion,setOrbMotion:setLiveMotion}=useAppearance();
  const previousMessages=useRef(nex.messages.length);
  const immersive=!compact&&view!=="conversation";
  useEffect(()=>{if(nex.messages.length>previousMessages.current)setTranscript(true);previousMessages.current=nex.messages.length;},[nex.messages.length]);
  const [memory, setMemory] = useState("");
  const [disconnecting, setDisconnecting] = useState(false);
  const [deleting, setDeleting] = useState("");
  const [resource, setResource] = useState("");
  const [range, setRange] = useState("");
  const [service, setService] = useState("calendar");
  const [city, setCity] = useState("");
  const [history, setHistory] = useState<
    { id: string; kind: string; state: string }[]
  >([]);
  const importId = useRef(crypto.randomUUID());
  const coreRef = useRef<HTMLDivElement>(null);
  // The explicitly selected Google resource is immutable until consumed or cancelled.
  const messagesRef = useRef<HTMLDivElement>(null);
  const settingsOverlay = useOverlay("nexSettings");
  const [inlineSettings, setInlineSettings] = useState(false);
  const settings = compact
    ? {
        open: inlineSettings,
        show: () => setInlineSettings(true),
        close: () => setInlineSettings(false),
      }
    : settingsOverlay;
  useEffect(() => {
    if (nex.settingsRequested) {
      settings.show();
      nex.setSettingsRequested(false);
    }
  }, [nex.settingsRequested]);
  const voice = useNexVoice({
    coreRef,
    send: nex.send,
    run: nex.run,
    cancel: nex.cancel,
    error: nex.setError,
    draft: (value) => setInput((old) => (old ? `${old}\n${value}` : value)),
  });
  const { listening, speaking } = voice;
  const record = voice.record;
  const speak = voice.speak;
  useEffect(() => {
    const log = messagesRef.current;
    if (log && nex.messages.length) log.scrollTop = log.scrollHeight;
  }, [nex.messages.length,transcript,view]);
  async function submit() {
    const result = await nex.send(input);
    if (result) {
      setInput("");
      if (voice.autoSpeak) void voice.speak(result.reply);
    }
  }
  async function showContext() {
    const result = await nex.run((signal) =>
      nexRequest("context", { module: nex.module }, "POST", signal),
    );
    if (result) {
      nex.openWindow(
        `context:${nex.module}`,
        `Contexto · ${labels[nex.module]}`,
        { kind: "data", data: result },
      );
    }
  }
  async function read(service: string, id = resource) {
    const result = await nex.run((signal) =>
      nexRequest("google/read", { service, id, range }, "POST", signal),
    );
    if (result) {
      nex.openWindow(
        `google:${service}:${id}:${range}`,
        `Google · ${service}`,
        { kind: "data", data: result },
      );
    }
  }
  const state =
    voice.phase ||
    (listening
      ? "Escutando"
      : nex.busy
        ? nex.phase
        : speaking
          ? "Respondendo"
          : "Em espera");
  const locked = nex.busy || voice.active || listening;
  const phase = listening ? "listening" : speaking ? "speaking" : nex.busy ? nex.phase.includes("Executando") ? "acting" : "thinking" : "idle";
  const voiceControls = (
    <>
          <div className="nex-voice-controls">
            <button
              className={voice.active ? "primary-button" : "secondary-button"}
              aria-pressed={voice.active}
              disabled={
                !voice.active &&
                (nex.busy || listening || !nex.status?.providers.groq)
              }
              onClick={() => void voice.toggle()}
            >
              {voice.active ? <Square size={18} /> : <Mic size={18} />}{" "}
              {voice.active ? "Pausar conversa" : "Conversar por voz"}
            </button>
          </div>
          <p className="nex-voice-caption">
            {voice.active
              ? "Escuta ativa · pausa ao sair desta tela"
              : "Transcrição Groq · resposta por voz do dispositivo."}
          </p>
          <button
            className="text-button"
            onClick={() =>
              nex.openWindow("help", "Comandos sem IA", { kind: "help" })
            }
          >
            <Layers3 size={15} /> Comandos e janelas
          </button>
    </>
  );
  const modeControls = (
    <>
          <label className="nex-consent nex-mode">
            <input
              type="checkbox"
              checked={nex.useAI}
              disabled={nex.busy || voice.active}
              onChange={(e) => nex.setUseAI(e.target.checked)}
            />
            Usar IA em perguntas livres
          </label>
          <p className="nex-mode-caption">
            {nex.useAI
              ? "Comandos reconhecidos continuam locais; perguntas livres usam sua cota."
              : "Modo local · sem inferência. Consultas Google usam apenas a API autorizada."}
          </p>
    </>
  );
  const transmissionControls = (
    <>
          {compact && modeControls}
          <form
            className="nex-compose"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <label
              htmlFor={compact ? "nex-overlay-input" : "nex-input"}
              className="eyebrow"
            >
              Sua mensagem
            </label>
            <textarea
              id={compact ? "nex-overlay-input" : "nex-input"}
              maxLength={1200}
              value={input}
              disabled={nex.busy || listening}
              onChange={(e) => setInput(e.target.value)}
              aria-keyshortcuts="Control+Enter Meta+Enter"
              title="Ctrl/⌘ + Enter para enviar; Enter cria uma nova linha"
              onKeyDown={(e) => {
                if (
                  (e.ctrlKey || e.metaKey) &&
                  e.key === "Enter" &&
                  !e.nativeEvent.isComposing &&
                  !nex.busy &&
                  !voice.active &&
                  !listening &&
                  input.trim()
                ) {
                  e.preventDefault();
                  void submit();
                }
              }}
              placeholder="Fale com ORB…"
              rows={2}
            />
            {nex.googleContext&&<div className="nex-compose__actions" role="status"><span>Contexto Google autorizado para a próxima mensagem com IA · {nex.googleContext.service}{nex.googleContext.range?" · "+nex.googleContext.range:""}</span><button type="button" className="secondary-button" onClick={()=>nex.setGoogleContext(null)}>Remover contexto</button></div>}
            <div className="nex-compose__actions">
              <button
                type="button"
                className="secondary-button"
                disabled={
                  !voice.active && (nex.busy || !nex.status?.providers.groq)
                }
                onClick={voice.active ? voice.stop : record}
                aria-label={
                  voice.active
                    ? "Pausar conversa por voz"
                    : listening
                      ? "Encerrar gravação"
                      : "Ditar mensagem"
                }
              >
                {listening ? <Square size={18} /> : <Mic size={18} />}{" "}
                {voice.active
                  ? "Pausar"
                  : listening
                    ? "Concluir ditado"
                    : "Ditar"}
              </button>
              {speaking && !voice.active && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    voice.stop();
                  }}
                >
                  Parar voz
                </button>
              )}
              <button
                type="button"
                className="icon-button"
                aria-label="Respostas faladas"
                aria-pressed={voice.autoSpeak}
                onClick={() => voice.setAutoSpeak(!voice.autoSpeak)}
              >
                <Volume2 size={17} />
              </button>
              <button
                className="primary-button"
                disabled={
                  nex.busy || voice.active || listening || !input.trim()
                }
              >
                <Send size={17} />
                Enviar
              </button>
            </div>
          </form>
          {!compact && modeControls}
    </>
  );
  return (
    <div className={`nex-console ${compact ? "nex-console--compact" : "nex-cinematic orbit-holographic"+(immersive?" orbit-immersive":"")}`} data-view={compact ? "cockpit" : view}>
      <header className="nex-heading">
        <div className="nex-heading__title">
          <span className="eyebrow">Assistente pessoal</span>
          <h1>ORB <span className="nex-title-sub">Central holográfica</span></h1>
        </div>
        <div className="nex-flight-clock">
          <time dateTime={time.toISOString()}>
            {new Intl.DateTimeFormat("pt-BR", {
              timeZone: "America/Sao_Paulo",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }).format(time)}
          </time>
          <span>São Paulo</span>
        </div>
        <div className="nex-heading__actions">
          {!compact && (
            <div className="nex-view-switch" role="group" aria-label="Modo de visualização">
              <button type="button" aria-pressed={view === "cockpit"} onClick={() => setView("cockpit")}>Comando</button>
              <button type="button" aria-pressed={view === "conversation"} disabled={voice.active || listening || speaking} onClick={() => setView("conversation")}>Conversa</button>
              <button type="button" aria-pressed={view === "stage"} onClick={() => setView("stage")}>Palco</button>
            </div>
          )}
          <button
            className="icon-button"
            disabled={nex.busy}
            onClick={nex.load}
            aria-label="Verificar conexões"
            title="Verificar conexões"
          >
            <RefreshCw size={16} />
          </button>
          <button className="secondary-button" onClick={settings.show}>
            <Settings2 size={16} />
            Conexões e ajustes
          </button>
        </div>
      </header>
      {new URLSearchParams(window.location.search).get("google") ===
        "denied" && (
        <p className="nex-error" role="status">
          Autorização Google interrompida. Sua conexão anterior, se houver, será
          verificada abaixo.
        </p>
      )}
      <div className="nex-workspace" data-live-motion={liveMotion} data-sector={immersive?sector??"none":"none"} data-transcript={compact||view==="conversation"||transcript}>
        {immersive && (sector==="telemetry"||sector==="diagnostics") && <OrbitHolographicHUD sector={sector} onClose={()=>setSector(null)} minute={Math.floor(time.getTime()/60000)} phase={phase} disabled={locked} run={command=>void nex.send(command)} onSettings={settings.show}/> }
        {!compact && <div className="nex-hud-banner"><span><Radio size={14}/> ORB</span><span><ShieldCheck size={14}/>{nex.useAI ? "IA opcional" : "Processamento local"}</span><span>{nex.share ? "Contexto autorizado" : "Contexto privado"}</span></div>}
        <aside className="nex-command-rail" aria-label="Seu contexto no Orbit" data-revealed={!immersive||sector==="context"}>
          {immersive&&<header className="orbit-context-heading"><strong>Contexto e instrumentos</strong><button className="icon-button" aria-label="Recolher contexto" onClick={()=>setSector(null)}><X size={16}/></button></header>}
          {!compact && view==="conversation" && <NexBriefing disabled={locked} run={(command) => void nex.send(command)} />}
          <section className="nex-live-block">
            <span className="eyebrow">Instrumentos</span>
            <div className="nex-connection-line">
              <i data-connected={nex.useAI} />
              <span>Motor</span>
              <small>{nex.useAI ? "IA opcional" : "Local"}</small>
            </div>
            <div className="nex-connection-line">
              <i data-connected={nex.windows.length > 0} />
              <span>Janelas</span>
              <small>{nex.windows.length} / 6</small>
            </div>
            <button className="text-button" onClick={() => nex.showWindows(true)}>Restaurar janelas <ArrowUpRight size={14} /></button>
            <button className="text-button" onClick={() => nex.showWindows(false)}>Recolher janelas</button>
          </section>
          <section className="nex-live-block">
            <span className="eyebrow">Contexto</span>
            <label className="nex-field">
              Área
              <select
                value={nex.module}
                disabled={nex.busy || voice.active || listening}
                onChange={(e) =>
                  nex.setModule(e.target.value as typeof nex.module)
                }
              >
                {nexModules.map((m) => (
                  <option key={m} value={m}>
                    {labels[m]}
                  </option>
                ))}
              </select>
            </label>
            <label className="nex-consent">
              <input
                type="checkbox"
                checked={nex.share}
                disabled={nex.busy || voice.active || listening}
                onChange={(e) => nex.setShare(e.target.checked)}
              />
              Usar contexto do Orbit
            </label>
            <p className="muted">
              {nex.share
                ? "Consulta parcial do módulo e suas memórias."
                : "Somente a mensagem e a conversa recente vão à IA."}
            </p>
            <button
              className="text-button"
              disabled={nex.busy}
              onClick={showContext}
            >
              Ver dados disponíveis
            </button>
          </section>
          <section className="nex-live-block">
            <span className="eyebrow">Conexões</span>
            <div className="nex-connection-line">
              <i data-connected={!!nex.status?.google} />
              <span>Google</span>
              <small>
                {nex.status?.google ? "Autorizado" : "Não conectado"}
              </small>
            </div>
            <button className="text-button" onClick={settings.show}>
              Gerenciar conexões
              <ArrowUpRight size={14} />
            </button>
          </section>
        </aside>
        <section className="nex-core-card" aria-label="Núcleo ORB" data-phase={phase}>
          {!compact && view==="stage" && <div className="orbit-stage-horizon" aria-hidden="true"><i/><i/><i/></div>}
          {!compact && <div className="nex-reactor-index"><span>Núcleo ORB</span><span className="orbit-core-mode">{nex.useAI?"IA opcional":"Modo local"}</span>{immersive&&<button type="button" className="orbit-motion-toggle" aria-label={liveMotion?"Pausar movimento holográfico":"Retomar movimento holográfico"} aria-pressed={liveMotion} onClick={()=>setLiveMotion(!liveMotion)}>{liveMotion?<Pause size={13}/>:<Play size={13}/>}<span>{liveMotion?"Movimento":"Pausado"}</span></button>}</div>}
          <div className="nex-stage-assembly">
          {immersive&&<svg className="orbit-field-geometry" viewBox="0 0 900 460" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><radialGradient id="orb-field-light"><stop stopColor="#7bc7ef" stopOpacity=".12"/><stop offset="1" stopColor="#7bc7ef" stopOpacity="0"/></radialGradient></defs><ellipse cx="450" cy="223" rx="420" ry="211" fill="url(#orb-field-light)"/><g fill="none" stroke="currentColor"><ellipse cx="450" cy="223" rx="339" ry="151" strokeOpacity=".19" transform="rotate(-10 450 223)"/><ellipse cx="450" cy="223" rx="377" ry="186" strokeOpacity=".12" transform="rotate(9 450 223)"/><path d="M20 88H156L242 150M880 88H744L658 150M20 358H156L242 296M880 358H744L658 296" strokeOpacity=".24"/><path d="M450 0V42M450 404V458M0 223H92M808 223H900" strokeOpacity=".38" strokeDasharray="2 6"/><ellipse cx="450" cy="223" rx="275" ry="193" strokeOpacity=".19" strokeDasharray="34 7 2 7"/>{[0,60,120,180,240,300].map(a=><g key={a} transform={"rotate("+a+" 450 223)"}><path d="M450 13V25" strokeOpacity=".55"/><circle cx="450" cy="31" r="2" fill="currentColor" stroke="none" opacity=".45"/></g>)}<path d="M26 34H116L153 71M874 34H784L747 71M26 420H116L153 383M874 420H784L747 383" strokeOpacity=".4"/></g></svg>}
          
          {immersive&&<OrbitFieldReadouts minute={Math.floor(time.getTime()/60000)} onOpen={setSector}/>}
          <NexOrbitalCore
            state={
              listening
                ? "listening"
                : speaking
                  ? "speaking"
                  : nex.busy
                    ? nex.phase.includes("Executando")
                      ? "acting"
                      : "thinking"
                    : "idle"
            }
            coreRef={coreRef}
            live={immersive&&liveMotion}
          />
          </div>
          {immersive&&<nav className="orbit-radial-controls" aria-label="Instrumentos holográficos"><button type="button" className="orbit-sector-toggle" aria-expanded={sector==="telemetry"} aria-controls="orb-hud-telemetry" onClick={()=>setSector(v=>v==="telemetry"?null:"telemetry")}><Activity size={18}/><span>Telemetria</span></button><button type="button" className="orbit-sector-toggle" aria-expanded={transcript} onClick={()=>setTranscript(v=>!v)}><MessageSquare size={18}/><span>Transmissão{nex.messages.length>0?" · "+nex.messages.length:""}</span></button><button type="button" className="orbit-sector-toggle" aria-expanded={sector==="diagnostics"} aria-controls="orb-hud-diagnostics" onClick={()=>setSector(v=>v==="diagnostics"?null:"diagnostics")}><Radio size={18}/><span>Diagnóstico</span></button><button type="button" className="orbit-sector-toggle" aria-expanded={sector==="context"} onClick={()=>setSector(v=>v==="context"?null:"context")}><SlidersHorizontal size={18}/><span>Contexto</span></button></nav>}
          <div className="nex-core-identity">
            <span className="eyebrow">{compact ? "Inteligência pessoal" : "Assistente pessoal"}</span>
            {(compact||immersive) && <h2>ORB</h2>}
            <p className="nex-phase-label" role="status"><i aria-hidden="true" />{state}</p>
          </div>

          <div className="nex-state" role="status">
            {nex.status
              ? Object.entries(nex.status.providers)
                  .filter(([, v]) => v)
                  .map(([name]) => name)
                  .join(" · ") || "IA desconectada · verifique conexões"
              : "Conexões não verificadas"}
          </div>
          {compact && voiceControls}
        </section>

        <SurfaceCard
          className="nex-dialogue"
          title="Conversa"
          action={
            <div className="orbit-transcript-actions">{immersive&&<button className="icon-button" aria-label="Recolher transmissão" onClick={()=>setTranscript(false)}><Minimize2 size={16}/></button>}<button
              className="icon-button"
              disabled={nex.busy}
              aria-label="Limpar conversa"
              title="Limpar conversa"
              onClick={nex.clear}
            >
              <X size={16} />
            </button></div>
          }
        >
          <div
            ref={messagesRef}
            className="nex-messages"
            role="log"
            aria-label="Conversa com ORB"
            aria-live="polite"
          >
            {!nex.messages.length && (
              <div className="nex-empty">
                <div className="nex-transmission-mark orbit-conversation-mark" aria-hidden="true"><img src="/orb-optical.svg" alt=""/></div>
                <span className="eyebrow">ORB</span>
                <h2>Como posso ajudar?</h2>
                <p>
                  Fale comigo ou escreva. Os comandos locais abrem janelas;
                  ações pedem confirmação. IA é opcional.
                </p>
                <div className="nex-starters">
                  {localExamples.slice(0, 3).map((t) => (
                    <button key={t} onClick={() => setInput(t)}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {nex.messages.map((m, i) => (
              <article className={`nex-message nex-message--${m.role}`} key={i}>
                <span className="eyebrow">
                  {m.role === "user" ? "Você" : `ORB · ${m.provider}`}
                </span>
                <p>{m.content}</p>
                {m.role === "assistant" && (
                  <button
                    className="secondary-button"
                    aria-label="Ouvir resposta com voz local"
                    onClick={() => speak(m.content)}
                  >
                    <Volume2 size={16} />
                    Ouvir
                  </button>
                )}
                {m.workflow && <button className="secondary-button" onClick={()=>nex.openWorkflow(m.workflow!)}>Abrir sequência · {m.workflow.steps.length} operações</button>}
                {m.operation && m.operationId && (
                  <button
                    className="secondary-button"
                    onClick={() =>
                      nex.openReply(
                        {
                          reply: m.content,
                          provider: m.provider ?? "local",
                          model: "",
                          contextShared: false,
                          proposal: null,
                          operation: m.operation,
                        },
                        undefined,
                        m.operationId,
                      )
                    }
                  >
                    Abrir aprovação
                  </button>
                )}
                {!!m.panels?.length && (
                  <button
                    className="secondary-button"
                    onClick={() =>
                      nex.openReply({
                        reply: m.content,
                        provider: m.provider ?? "local",
                        model: "",
                        contextShared: false,
                        proposal: null,
                        panels: m.panels,
                      })
                    }
                  >
                    <Layers3 size={16} />
                    Ver resultados · {m.panels.length}
                  </button>
                )}
                {m.proposal && (
                  <button
                    className="secondary-button"
                    onClick={() =>
                      nex.openWindow(
                        `proposal:${m.proposal!.id}`,
                        "Aprovação · criação",
                        { kind: "proposal", proposalId: m.proposal!.id },
                      )
                    }
                  >
                    Abrir aprovação da criação
                  </button>
                )}
              </article>
            ))}
          </div>
          {nex.error && !nex.windows.length && (
            <p className="nex-error" role="alert">
              {nex.error}
            </p>
          )}
          {compact && transmissionControls}
        </SurfaceCard>
        {!compact && <section className="nex-command-bay" aria-label="Comando e transmissão"><div className="nex-command-bay__composer"><div className="nex-bay-label"><span>Canal de comando</span><span>{voice.active ? "Voz ativa" : "Entrada manual"}</span></div>{transmissionControls}<div className="nex-bay-voice">{voiceControls}</div></div><NexFlightDeck disabled={locked} run={(command) => void nex.send(command)} /></section>}
      </div>
      {!compact && nex.windows.length > 0 && (
        <section className="nex-window-shelf" aria-label="Instrumentos abertos nesta sessão">
          <header><div><span className="eyebrow">Janelas abertas</span><strong>{nex.windows.length} de 6 instrumentos</strong></div><button className="text-button" onClick={() => nex.showWindows(false)}>Recolher todos</button></header>
          <div className="nex-window-shelf__items">{nex.windows.map(w => <button key={w.id} type="button" onClick={() => nex.focusWindow(w.id)} title={w.title}><PanelTop size={18}/><span><strong>{w.title}</strong><small>{w.body.kind === "operation" || w.body.kind === "proposal" ? "Ação / revisão" : w.minimized ? "Recolhido" : "Instrumento"}</small></span>{w.minimized ? <Maximize2 size={14}/> : <ArrowUpRight size={14}/>}</button>)}</div>
          <button className="text-button" onClick={() => nex.showWindows(true)}><Minimize2 size={14}/> Restaurar todos</button>
        </section>
      )}
      {!compact && workspace.userId && <button className="secondary-button" onClick={()=>emitUI("nexMac")}>Mac · Controle local</button>}
      {settings.open && (
        <NexSettingsSurface inline={compact} onClose={settings.close}>
          <header>
            <div>
              <span className="eyebrow">ORB</span>
              <h2>Conexões e ajustes</h2>
            </div>
            <button
              className="icon-button"
              aria-label="Fechar ajustes ORB"
              onClick={settings.close}
            >
              <X size={18} />
            </button>
          </header>
          {nex.error && !nex.windows.length && (
            <p className="nex-error" role="alert">
              {nex.error}
            </p>
          )}
          <details className="nex-privacy">
            <summary>Contexto e permissões · {labels[nex.module]}</summary>
            <label className="nex-field">
              Contexto avançado
              <select
                value={nex.module}
                disabled={nex.busy || listening}
                onChange={(e) =>
                  nex.setModule(e.target.value as typeof nex.module)
                }
              >
                {nexModules.map((m) => (
                  <option value={m} key={m}>
                    {labels[m]}
                  </option>
                ))}
              </select>
            </label>
            <label className="nex-consent">
              <input
                type="checkbox"
                checked={nex.share}
                disabled={nex.busy || listening}
                onChange={(e) => nex.setShare(e.target.checked)}
              />
              Compartilhar dados deste módulo e memórias com a IA
            </label>
            <details className="nex-privacy">
              <summary>Privacidade e voz</summary>
              <p className="muted">
                No modo IA, sua mensagem e até quatro falas não locais são
                enviadas ao provedor. Contexto limitado aos registros
                consultados. Planos gratuitos podem usar mensagens para melhorar
                modelos. Áudio vai à Groq ao concluir o ditado ou detectar uma
                pausa no modo Conversar. A resposta falada usa somente voz
                local.
              </p>
            </details>
            <button
              className="secondary-button"
              disabled={nex.busy}
              onClick={showContext}
            >
              Inspecionar contexto
            </button>
          </details>
          <details className="nex-privacy">
            <summary>Registro de operações</summary>
            <button
              className="secondary-button"
              disabled={nex.busy}
              onClick={() =>
                void nex.run(async (signal) =>
                  setHistory(
                    await nexRequest(
                      "operations/history",
                      undefined,
                      "GET",
                      signal,
                    ),
                  ),
                )
              }
            >
              Consultar histórico
            </button>
            {history.map((h) => (
              <p key={h.id}>
                {h.kind} ·{" "}
                {h.state === "applied"
                  ? "Confirmada"
                  : "Pendente: confira o destino"}
              </p>
            ))}
          </details>
          <details className="nex-settings">
            <summary>Conexões, memória e instrumentos externos</summary>
            <div className="nex-support">
              <SurfaceCard
                title="Conexões Google"
                eyebrow={
                  nex.status?.google
                    ? "Conta autorizada"
                    : "Conectar é uma escolha sua"
                }
                tone="violet"
              >
                <p>
                  Autorize cada serviço quando precisar. Drive, Docs, Sheets e
                  Slides acessam apenas arquivos autorizados ao app; as ações de
                  escrita exigem prévia e confirmação.
                </p>
                <button
                  className="primary-button"
                  disabled={nex.busy}
                  onClick={() => nex.connect("workspace")}
                >
                  {nex.status?.google
                    ? "Ampliar conexão Google"
                    : "Conectar Google ao ORB"}
                </button>
                <p className="muted">
                  Uma autorização para agenda, tarefas e arquivos do app. O
                  Google apresenta as permissões antes de conceder acesso.
                </p>
                <label className="nex-field">
                  Serviço Google
                  <select
                    value={service}
                    disabled={nex.busy}
                    onChange={(e) => setService(e.target.value)}
                  >
                    {[
                      "calendar",
                      "tasks",
                      "drive",
                      "docs",
                      "sheets",
                      "slides",
                    ].map((s) => (
                      <option key={s} value={s}>
                        {(
                          {
                            calendar: "Calendário",
                            tasks: "Tarefas",
                            drive: "Arquivos",
                            docs: "Documentos",
                            sheets: "Planilhas",
                            slides: "Apresentações",
                          } as Record<string, string>
                        )[s] ?? s}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="secondary-button"
                  disabled={nex.busy || !nex.status?.google}
                  onClick={() => {
                    settings.close();
                    void read(service);
                  }}
                >
                  Consultar serviço
                  <ArrowUpRight size={15} />
                </button>
                <details className="nex-privacy">
                  <summary>Autorizações incrementais</summary>
                  <div className="nex-services">
                    {["calendar", "tasks", "drive"].map((s) => (
                      <button
                        className="secondary-button"
                        key={s}
                        disabled={nex.busy}
                        onClick={() => nex.connect(s)}
                      >
                        Autorizar {s}
                      </button>
                    ))}
                  </div>
                </details>
                <label className="nex-field">
                  ID de arquivo para Docs, Sheets ou Slides
                  <input
                    value={resource}
                    maxLength={200}
                    onChange={(e) => setResource(e.target.value)}
                  />
                </label>
                <label className="nex-field">
                  Intervalo A1 para Sheets (opcional)
                  <input
                    value={range}
                    maxLength={100}
                    onChange={(e) => setRange(e.target.value)}
                  />
                </label>
                <label className="nex-consent">
                  <input
                    type="checkbox"
                    checked={!!nex.googleContext && nex.googleContext.service===service && nex.googleContext.id===resource && nex.googleContext.range===range}
                    disabled={nex.busy}
                    onChange={(e) =>
                      nex.setGoogleContext(
                        e.target.checked
                          ? { service, id: resource, range }
                          : null,
                      )
                    }
                  />
                  Compartilhar esta consulta Google na próxima mensagem com IA
                </label>
                <div className="nex-compose__actions">
                  {["calendar_write", "tasks_write"].map((s) => (
                    <button
                      className="secondary-button"
                      key={s}
                      disabled={nex.busy}
                      onClick={() => nex.connect(s)}
                    >
                      Autorizar escrita ·{" "}
                      {s.startsWith("calendar") ? "Calendário" : "Tasks"}
                    </button>
                  ))}
                </div>
                <NexOperationCard
                  id={importId.current}
                  operation={{ kind: "google.calendar.import", payload: {} }}
                />
                {nex.status?.google && (
                  <button
                    className="secondary-button"
                    disabled={nex.busy}
                    onClick={() =>
                      disconnecting
                        ? void nex
                            .disconnect()
                            .then(() => setDisconnecting(false))
                        : setDisconnecting(true)
                    }
                  >
                    {disconnecting
                      ? "Confirmar desconexão e apagar tokens"
                      : "Desconectar Google"}
                  </button>
                )}
                {disconnecting && (
                  <button
                    className="secondary-button"
                    onClick={() => setDisconnecting(false)}
                  >
                    Manter conexão
                  </button>
                )}
                <a
                  href="https://myaccount.google.com/permissions"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Revisar permissões no Google
                </a>
              </SurfaceCard>
              <SurfaceCard
                title="Memória sob seu controle"
                eyebrow="Perfil e módulos"
                tone="cyan"
              >
                <p>
                  Salve apenas o que quer que ORB lembre. A conversa não é
                  gravada automaticamente. Memória atual: {labels[nex.module]}.
                </p>
                <label className="nex-field">
                  Nova memória
                  <textarea
                    maxLength={1200}
                    value={memory}
                    onChange={(e) => setMemory(e.target.value)}
                    rows={3}
                  />
                </label>
                <button
                  className="primary-button"
                  disabled={nex.busy || !memory.trim()}
                  onClick={async () => {
                    if (await nex.remember(memory)) setMemory("");
                  }}
                >
                  Salvar memória
                </button>
                <div className="nex-memory-list">
                  {nex.memories.map((m) => (
                    <article key={m.id}>
                      <span className="eyebrow">
                        {labels[m.module] ?? m.module} · {m.agent}
                      </span>
                      <p>{m.content}</p>
                      <button
                        className="secondary-button"
                        disabled={nex.busy}
                        onClick={() =>
                          deleting === m.id
                            ? void nex.forget(m.id).then(() => setDeleting(""))
                            : setDeleting(m.id)
                        }
                      >
                        {deleting === m.id ? "Confirmar exclusão" : "Excluir"}
                      </button>
                      {deleting === m.id && (
                        <button
                          className="secondary-button"
                          onClick={() => setDeleting("")}
                        >
                          Manter
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              </SurfaceCard>
            </div>
          </details>
          <details className="nex-settings">
            <summary>Clima e diagnóstico de conexões</summary>
            <form
              className="nex-compose"
              onSubmit={(e) => {
                e.preventDefault();
                void nex.run(async (signal) => {
                  const data = await nexRequest(
                    "weather",
                    { city },
                    "POST",
                    signal,
                  );
                  nex.openWindow(`weather:${city}`, "Previsão · " + city, {
                    kind: "data",
                    data,
                  });
                });
              }}
            >
              <label className="nex-field">
                Cidade (sem GPS)
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  maxLength={80}
                />
              </label>
              <button
                className="secondary-button"
                disabled={nex.busy || !city.trim()}
              >
                Consultar clima
              </button>
              <p className="muted">
                Open-Meteo · consulta gratuita para uso pessoal, sem localização
                automática.
              </p>
            </form>
            <p className="muted">
              Somente presença e habilitação; nenhum valor de chave é exibido.
            </p>
            {nex.status?.configuration &&
              Object.entries(nex.status.configuration).map(
                ([provider, items]) => (
                  <article key={provider}>
                    <strong>{provider}</strong>
                    <ul>
                      {Object.entries(items).map(([k, v]) => (
                        <li key={k}>
                          {{
                            keyPresent: "Chave disponível no Worker",
                            freeEnabled: "Uso gratuito habilitado",
                            bindingPresent: "Workers AI disponível",
                            clientPresent: "Cliente Google disponível",
                            secretPresent: "Segredo Google disponível",
                            redirectPresent: "Callback Google configurado",
                            encryptionPresent:
                              "Criptografia de tokens configurada",
                          }[k] ?? k}
                          : {v ? "Sim" : "Não"}
                        </li>
                      ))}
                    </ul>
                  </article>
                ),
              )}
          </details>
        </NexSettingsSurface>
      )}
    </div>
  );
}
function NexSettingsSurface({
  inline,
  onClose,
  children,
}: {
  inline: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const body = <section className="nex-settings-panel">{children}</section>;
  return inline ? (
    body
  ) : (
    <ModalSurface
      className="overlay"
      label="Conexões e ajustes ORB"
      onClose={onClose}
    >
      {body}
    </ModalSurface>
  );
}

export function NexOverlay({ onClose }: { onClose: () => void }) {
  return (
    <ModalSurface
      className="overlay"
      label="ORB Intelligence"
      onClose={onClose}
    >
      <section className="nex-overlay">
        <button
          className="secondary-button nex-overlay__close"
          aria-label="Fechar ORB"
          onClick={onClose}
        >
          <X />
        </button>
        <NexConsole compact />
      </section>
    </ModalSurface>
  );
}
