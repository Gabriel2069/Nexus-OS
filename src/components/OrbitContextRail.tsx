import { ArrowUpRight, CalendarDays, CircleDot, Inbox, Layers, Target } from "lucide-react";
import { useNexus } from "../context/NexusContext";
import { useNex } from "../context/NexContext";
import { navigate } from "../lib/router";
import { emitUI } from "../lib/ui-events";
export function OrbitContextRail({ pathname }: { pathname: string }) {
  const { workspace, loading, error } = useNexus();
  const nex = useNex();
  const entries = [
    { label: "Projetos ativos", value: workspace.projects.filter(p => p.status === "Ativo").length, Icon: Layers, path: "/projetos" },
    { label: "Missões abertas", value: workspace.missions.filter(m => ["A fazer", "Em andamento"].includes(m.status)).length, Icon: Target, path: "/missoes" },
    { label: "Aguardando triagem", value: workspace.missions.filter(m => m.status === "Inbox").length, Icon: Inbox, path: "/inbox" },
  ];
  const isProjects = pathname === "/projetos";
  const actions = isProjects ? [{ label: "Planejar próximo bloco", path: "/planejamento", Icon: CalendarDays }] : [{ label: "Ver agenda", path: "/calendario", Icon: CalendarDays }, { label: "Organizar entradas", path: "/inbox", Icon: Inbox }];
  return <aside className="orbit-context-rail" aria-label="Contexto do ORB">
    <div className="orbit-rail-hero">
      <button className="orbit-rail-expand" onClick={() => navigate("/nex")} aria-label="Abrir central do ORB"><ArrowUpRight size={17} /></button>
      <img className="orbit-rail-art" src="/orb-optical.svg" alt="" /><h2>ORB</h2><p>{isProjects ? "Inteligência de projetos" : "Seu núcleo operacional"}</p>
      <span className="orbit-rail-status"><CircleDot size={12} />{nex.busy ? "Processando" : nex.useAI ? "IA opcional" : "Modo local"}</span>
    </div>
    <section className="orbit-rail-section"><h3>Panorama</h3>
      {!loading && !error ? entries.map(({label,value,Icon,path}) => <button key={path} className="orbit-rail-row" onClick={() => navigate(path)}><Icon size={17} /><span>{label}</span><strong>{value}</strong></button>) : <p role={error ? "alert" : "status"}>{error ? "Contexto indisponível" : "Carregando contexto…"}</p>}
    </section>
    <section className="orbit-rail-section"><h3>Acessos rápidos</h3>{actions.map(({label,path,Icon}) => <button key={path} className="orbit-rail-row" onClick={() => navigate(path)}><Icon size={17} /><span>{label}</span><ArrowUpRight size={13} /></button>)}</section>
    <div className="orbit-rail-bottom"><button className="primary-button" onClick={() => emitUI("nex")}>Conversar com ORB <ArrowUpRight size={16} /></button><small>Você controla o compartilhamento de contexto.</small></div>
  </aside>;
}
