import { ArrowUpRight, Orbit } from "lucide-react";
import type { NexusProject } from "../types/nexus";
const clamp=(n:number)=>Math.max(0,Math.min(100,Number.isFinite(n)?n:0));
const statusTone:Record<string,string>={"Ativo":"var(--blue)","Ideia":"var(--muted)","Em espera":"var(--amber)","Concluído":"var(--green)","Arquivado":"var(--violet)"};
export function OrbitPortfolioMap({projects,selectedId,onSelect,disabled}:{projects:NexusProject[];selectedId:string|null;onSelect:(p:NexusProject)=>void;disabled:boolean}){
  const visible=projects.slice(0,12);
  const selected=projects.find(p=>p.id===selectedId);
  const inner=visible.slice(0,5),outer=visible.slice(5);
  const weights={Baixa:0.84,Média:0.91,Alta:1,Crítica:1.08};
  return <section className="orbit-portfolio-map" aria-label="Constelação interativa de projetos">
    <header><div><span className="eyebrow"><Orbit size={14}/> Portfólio</span><h2>Constelação de projetos</h2></div><span className="orbit-map-count">{visible.length} de {projects.length}</span></header>
    <div className="orbit-map-layout">
      <div className="orbit-project-field">
        <svg viewBox="0 0 400 400" className="orbit-map-geometry" aria-hidden="true"><circle cx="200" cy="200" r="184" strokeDasharray="1 7"/><circle cx="200" cy="200" r="149" strokeDasharray="5 7"/><circle cx="200" cy="200" r="91"/><circle cx="200" cy="200" r="51"/><path d="M200 8V392M8 200H392" strokeDasharray="2 7" opacity=".4"/></svg>
        <div className="orbit-project-field-center"><strong>{projects.length}</strong><small>projetos</small></div>
        {[inner,outer].flatMap((ring,ringIndex)=>ring.map((p,i)=>{
          const angle=-Math.PI/2+(i/ring.length)*Math.PI*2+ringIndex*.32,r=ringIndex?37.2:22.8;
          const progress=clamp(p.progress),active=selectedId===p.id;
          return <button type="button" key={p.id} disabled={disabled} className="orbit-project-node" style={{left:50+Math.cos(angle)*r+"%",top:50+Math.sin(angle)*r+"%",color:statusTone[p.status]??"var(--blue)",scale:weights[p.priority]}} aria-label={"Selecionar "+p.name+", "+progress+"%"} aria-pressed={active} title={p.name+" · "+progress+"%"} onClick={()=>onSelect(p)}><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" stroke="var(--hairline)" strokeWidth="2.5"/><circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="3" strokeDasharray={progress+" 100"} pathLength="100" transform="rotate(-90 24 24)" strokeLinecap="round"/></svg><span>{progress}<small>%</small></span></button>
        }))}
      </div>
      <div className="orbit-map-index">
        <span className="eyebrow">Projetos representados</span><small className="muted">Tamanho: prioridade · cor: estado · anel: progresso</small>
        {visible.length?visible.map((p)=><button type="button" disabled={disabled} key={p.id} aria-pressed={selectedId===p.id} onClick={()=>onSelect(p)}><i style={{background:statusTone[p.status]??"var(--blue)"}}/><span>{p.name}<small>{p.status} · {clamp(p.progress)}%</small></span><ArrowUpRight size={14}/></button>):<p>Nenhum projeto no recorte atual.</p>}
        {projects.length>visible.length&&<p>Os demais projetos estão na lista abaixo.</p>}
      </div>
    </div>
    {selected&&<footer><span>Em inspeção</span><strong>{selected.name}</strong><span>{clamp(selected.progress)}% concluído</span></footer>}
  </section>
}