import { useMemo, useRef, useState } from "react";
import { Flag, Target, ArrowUpRight, Orbit } from "lucide-react";
import { useNexus } from "../context/NexusContext";
import { campaignAtlas, challengeDraft } from "../lib/campaign-atlas";
import { navigate } from "../lib/router";
import { entityPath } from "../lib/navigation-state";
import { SurfaceCard } from "./SurfaceCard";

export function CampaignAtlas() {
  const {workspace,addMission,userId,loading,error} = useNexus();
  const atlas=useMemo(()=>campaignAtlas(workspace),[workspace]);
  const [filter,setFilter]=useState<"all"|"active"|"blocked">("all");
  const [creating,setCreating]=useState(false);
  const [title,setTitle]=useState("");
  const [minutes,setMinutes]=useState(30);
  const [projectId,setProject]=useState("");
  const [attributeId,setAttribute]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const lock=useRef(false);
  const draft=challengeDraft({title,minutes,projectId,attributeId},workspace);
  const campaigns=atlas.campaigns.filter(c=>filter==="all"||(filter==="active"?c.project.status==="Ativo":c.blocked>0));
  async function submit(){
    if(!draft||!userId||loading||error||lock.current)return;
    lock.current=true;setBusy(true);setMessage("");
    try {
      await addMission(draft.title,draft.options);
      setTitle("");setCreating(false);setMessage("Desafio cadastrado. Consulte suas missões para acompanhar.");
    } catch(e){setMessage(e instanceof Error?e.message:"Não foi possível confirmar o cadastro. Confira as missões antes de repetir.");}
    finally{lock.current=false;setBusy(false);}
  }
  return <section className="campaign-atlas">
    <SurfaceCard eyebrow="Projetos e missões" title="Mapa de campanhas" tone="violet">
      <p className="muted">Campanhas são seus projetos existentes, sem duplicar registros. Progresso registrado e missões abertas carregadas.</p>
      <div className="rpg-filterbar"><label>Campanhas <select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}>
        <option value="all">Todas</option><option value="active">Ativas</option><option value="blocked">Com bloqueios</option>
      </select></label></div>
      <div className="campaign-grid">
        {campaigns.map(c=><article className="campaign-node" key={c.project.id}>
          <header><Flag size={17}/><span>{c.project.status}</span><span>{c.project.priority}</span></header>
          <h3>{c.project.name}</h3>
          <div className="campaign-progress">
            <span>Progresso registrado</span><strong>{c.progress===null?"Não informado":Math.round(c.progress)+"%"}</strong>
            {c.progress!==null&&<div className="attribute-xp-track" role="progressbar" aria-label={"Progresso de "+c.project.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.progress}><span style={{width:c.progress+"%"}}/></div>}
          </div>
          <p>{c.linked.length} missões abertas · {c.blocked} bloqueadas · {c.bosses} bosses</p>
          <p className="muted">{c.next?"Próxima missão sugerida: "+c.next.title:c.project.next_action?"Direção registrada: "+c.project.next_action:"Sem próxima missão elegível carregada."}</p>
          <button className="secondary-button" onClick={()=>navigate(entityPath("project",c.project.id))}>Abrir projeto <ArrowUpRight size={14}/></button>
        </article>)}
        {!campaigns.length&&<p className="empty-compact">Nenhum projeto nesta seleção.</p>}
      </div>
    </SurfaceCard>
    <SurfaceCard eyebrow="Ações especiais" title="Desafios e bosses" tone="amber">
      <p className="muted">Missões especiais já cadastradas. A conclusão usa as regras existentes de XP e coins.</p>
      <div className="reward-list">
        {atlas.challenges.map(m=><button className="reward-card" key={m.id} onClick={()=>navigate(entityPath("mission",m.id))}>
          <span className="reward-icon"><Target size={16}/></span><div><strong>{m.title}</strong><small>{m.mission_type} · {m.status}{atlas.eligibleIds.has(m.id)?" · disponível":""}</small></div><span className={"rank-chip rank-"+m.rank.toLowerCase()}>{m.rank}</span>
        </button>)}
        {!atlas.challenges.length&&<p className="empty-compact">Nenhum desafio ou boss aberto carregado.</p>}
      </div>
      <button className="secondary-button" disabled={busy||!userId} onClick={()=>{setCreating(v=>!v);setMessage("");}}>{creating?"Fechar formulário":"Criar desafio"}</button>
      {!userId&&<p className="muted">Entre na sua conta para cadastrar desafios.</p>}
      {creating&&<form className="nex-compose" onSubmit={e=>{e.preventDefault();void submit();}}>
        <label className="nex-field">Nome do desafio<input maxLength={200} required value={title} onChange={e=>setTitle(e.target.value)} disabled={busy}/></label>
        <label className="nex-field">Duração em minutos<input type="number" min={5} max={240} step={1} required value={minutes} onChange={e=>setMinutes(Number(e.target.value))} disabled={busy}/></label>
        <label className="nex-field">Campanha vinculada<select value={projectId} onChange={e=>setProject(e.target.value)} disabled={busy}>
          <option value="">Sem projeto</option>{workspace.projects.filter(p=>["Ativo","Ideia"].includes(p.status)).map(p=><option value={p.id} key={p.id}>{p.name}</option>)}
        </select></label>
        <label className="nex-field">Atributo vinculado<select value={attributeId} onChange={e=>setAttribute(e.target.value)} disabled={busy}>
          <option value="">Sem atributo</option>{workspace.attributes.map(a=><option value={a.id} key={a.id}>{a.label}</option>)}
        </select></label>
        <p className="muted">Padrão de missão C · 60 XP e 10 coins previstos. Não concede recompensas na criação.</p>
        <button className="primary-button" type="submit" disabled={!draft||busy||loading||Boolean(error)}>{busy?"Cadastrando…":"Confirmar novo desafio"}</button>
      </form>}
      {message&&<p role="status">{message}</p>}
    </SurfaceCard>
    <SurfaceCard eyebrow="Desenvolvimento conectado" title="Trilhas de atributos" tone="cyan">
      <div className="campaign-paths">
        {atlas.attributes.map(a=><article className="campaign-path" key={a.attribute.id}>
          <Orbit size={20}/><div><strong>{a.attribute.label} · Nv. {a.attribute.level}</strong><p>{a.open} missões abertas vinculadas</p>
          {a.next?<button className="text-button" onClick={()=>navigate(entityPath("mission",a.next!.id))}>{a.next.title} <ArrowUpRight size={13}/></button>:<small>Sem missão elegível vinculada.</small>}</div>
        </article>)}
        {!atlas.attributes.length&&<p className="empty-compact">Nenhum atributo cadastrado carregado.</p>}
      </div>
      <p className="muted">Trilhas são vínculos reais, não novas árvores de habilidades ou desbloqueios artificiais.</p>
    </SurfaceCard>
  </section>;
}
