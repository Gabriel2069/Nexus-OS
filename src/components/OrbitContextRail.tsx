import { useEffect,useMemo,useState } from "react";
import { ArrowUpRight, CalendarDays, CircleDot, Inbox, Layers, Target, Clock3, AlertCircle, PanelRightClose } from "lucide-react";
import { useNexus } from "../context/NexusContext";
import { useNex } from "../context/NexContext";
import { operationalBriefing } from "../lib/nex-local";
import { entityPath } from "../lib/navigation-state";
import { navigate } from "../lib/router";
import { emitUI } from "../lib/ui-events";
export function OrbitContextRail({ pathname,onClose }: { pathname: string;onClose:()=>void }) {
  const { workspace, loading, error } = useNexus();
  const nex = useNex();
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{const update=()=>{if(!document.hidden)setNow(new Date())}; const id=window.setInterval(update,60000);document.addEventListener("visibilitychange",update);return()=>{clearInterval(id);document.removeEventListener("visibilitychange",update)}},[]);
  const b=useMemo(()=>operationalBriefing(workspace,now),[workspace,now]);
  const isProjects=pathname==="/projetos";
  const entries=isProjects?[
    {label:"Projetos ativos",value:b.projects.length,Icon:Layers,path:"/projetos"},
    {label:"Sem próxima ação",value:b.undirected.length,Icon:AlertCircle,path:"/projetos?direction=missing"},
    {label:"Missões bloqueadas",value:b.blocked.length,Icon:Target,path:"/missoes"}
  ]:[
    {label:"Agenda restante",value:b.events.length,Icon:CalendarDays,path:"/calendario"},
    {label:"Prazos hoje",value:b.dueToday.length,Icon:Target,path:"/missoes"},
    {label:"Atrasadas",value:b.overdue.length,Icon:AlertCircle,path:"/missoes"},
    {label:"Para decidir",value:b.inbox.length,Icon:Inbox,path:"/inbox"}
  ];
  const ready=!loading&&!error;
  return <aside className="orbit-context-rail" aria-label="Contexto do ORB">
    <header className="orbit-rail-top"><span><CircleDot size={13}/> ORB</span><button className="icon-button" onClick={onClose} aria-label="Recolher painel ORB"><PanelRightClose size={16}/></button></header>
    <div className="orbit-rail-hero">
      <button className="orbit-rail-expand" onClick={()=>navigate("/nex")} aria-label="Abrir central do ORB"><ArrowUpRight size={17}/></button>
      <img className="orbit-rail-art" src="/orb-optical.svg" alt=""/><h2>{isProjects?"Portfólio":"Seu dia"}</h2><p>{isProjects?"Contexto dos projetos":"Resumo do ORB"}</p>
      <span className="orbit-rail-status"><CircleDot size={12}/>{nex.busy?"Processando":nex.useAI?"IA opcional":"Modo local"}</span>
    </div>
    <section className="orbit-rail-section"><h3>{isProjects?"Direção":"Panorama"}</h3>
      {ready?entries.map(({label,value,Icon,path})=><button key={label} className="orbit-rail-row" onClick={()=>navigate(path)}><Icon size={16}/><span>{label}</span><strong>{value}</strong></button>):<p role={error?"alert":"status"}>{error?"Contexto indisponível":"Carregando contexto…"}</p>}
    </section>
    {ready&&<section className="orbit-rail-section orbit-rail-priority"><h3>Próximo passo</h3>{b.next?<button className="orbit-rail-recommendation" onClick={()=>navigate(entityPath("mission",b.next!.id))}><Target size={19}/><span><small>Sugestão pelas regras locais</small><strong>{b.next.title}</strong></span><ArrowUpRight size={14}/></button>:<p>Nenhuma missão elegível nos dados carregados.</p>}<button className="orbit-rail-row" onClick={()=>navigate("/foco")}><Clock3 size={16}/><span>Foco registrado hoje</span><strong>{b.focusMinutes}m</strong></button></section>}
    <div className="orbit-rail-bottom"><button className="primary-button" onClick={()=>emitUI("nex")}>Conversar com ORB <ArrowUpRight size={16}/></button><small>Dados locais · contexto sob seu controle</small></div>
  </aside>;
}
