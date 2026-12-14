import {ArrowRight,AlertCircle,CheckCircle2,Layers,Target} from "lucide-react";
import type {NexusProject,NexusMission} from "../types/nexus";
import {navigate} from "../lib/router";
import {entityPath} from "../lib/navigation-state";
export function OrbitProjectRelations({project,missions}:{project:NexusProject;missions:NexusMission[]}){
  const linked=missions.filter(m=>m.project_id===project.id);
  const groups=[
    {label:"Em execução",items:linked.filter(m=>["A fazer","Em andamento","Inbox"].includes(m.status)),Icon:Target,tone:"blue"},
    {label:"Bloqueadas",items:linked.filter(m=>m.status==="Bloqueada"),Icon:AlertCircle,tone:"amber"},
    {label:"Concluídas",items:linked.filter(m=>m.status==="Feita"),Icon:CheckCircle2,tone:"green"}
  ];
  return <section className="orbit-project-relations" aria-label={"Missões vinculadas a "+project.name}>
    <header><h3>Rede de execução</h3><small>{linked.length} vínculos registrados</small></header>
    <div className="orbit-relations-hub"><Layers size={20}/><div><strong>{project.name}</strong><small>{project.next_action||"Próxima ação não definida"}</small></div></div>
    <div className="orbit-relations-branches">{groups.map(({label,items,Icon,tone})=><div className="orbit-relation-branch" key={label} data-tone={tone}><header><Icon size={17}/><span>{label}</span><strong>{items.length}</strong></header>{items.slice(0,3).map(m=><button key={m.id} type="button" onClick={()=>navigate(entityPath("mission",m.id))}><span>{m.title}</span><ArrowRight size={13}/></button>)}{!items.length&&<small>Sem missões neste estado</small>}{items.length>3&&<small>+ {items.length-3} no inspetor</small>}</div>)}</div>
    <small className="muted">Vínculos reais projeto → missão; não representam dependências entre projetos. Canceladas: {linked.filter(m=>m.status==="Cancelada").length}.</small>
  </section>;
}