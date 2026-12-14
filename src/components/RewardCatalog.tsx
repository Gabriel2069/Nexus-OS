import { useEffect, useRef, useState } from "react";
import { Archive, Award, Coins, Plus, RefreshCw } from "lucide-react";
import { useNexus } from "../context/NexusContext";
import { createPersonalReward, editArchivedReward, loadRewardCatalog, setRewardActive } from "../lib/nexus-api";
import { validateRewardDraft, type RewardDraft, type RewardRecord } from "../lib/reward-catalog";
import { SurfaceCard } from "./SurfaceCard";
const empty = ():RewardDraft => ({name:"",description:null,category:null,cost:50,minimum_level:1});
type Catalog={rows:RewardRecord[];partial:boolean};

export function RewardCatalog() {
  const {userId}=useNexus();
  return userId ? <RewardCatalogOwner key={userId} owner={userId}/> : null;
}
function RewardCatalogOwner({owner}:{owner:string}) {
  const {refresh}=useNexus();
  const [catalog,setCatalog]=useState<Catalog|null>(null);
  const [revision,setRevision]=useState(0);
  const [pending,setPending]=useState(true);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [filter,setFilter]=useState<"all"|"active"|"archived">("all");
  const [form,setForm]=useState<"new"|RewardRecord|null>(null);
  const [draft,setDraft]=useState<RewardDraft>(empty);
  const [confirmation,setConfirmation]=useState<RewardRecord|null>(null);
  const lock=useRef(false);
  useEffect(()=>{
    const controller=new AbortController();
    setPending(true);setError("");
    loadRewardCatalog(owner,controller.signal).then(data=>{
      if(!controller.signal.aborted)setCatalog(data);
    }).catch(()=>{if(!controller.signal.aborted){setCatalog(null);setError("Não foi possível consultar o catálogo.");}})
      .finally(()=>{if(!controller.signal.aborted)setPending(false);});
    return ()=>controller.abort();
  },[owner,revision]);
  const validated=validateRewardDraft(draft);
  function start(row:"new"|RewardRecord){
    if(busy||pending)return;
    setConfirmation(null);setMessage("");setError("");setForm(row);
    setDraft(row==="new"?empty():{name:row.name,description:row.description,category:row.category,cost:row.cost,minimum_level:row.minimum_level});
  }
  async function apply(job:()=>Promise<unknown>,success:string){
    if(lock.current||pending)return;
    lock.current=true;setBusy(true);setMessage("");setError("");
    try {
      await job();
      setForm(null);setConfirmation(null);setMessage(success);
      setRevision(n=>n+1);
      await refresh();
    } catch {
      setError("Não foi possível confirmar a alteração. Atualize o catálogo antes de repetir.");
      setForm(null);setConfirmation(null);setRevision(n=>n+1);
    } finally {lock.current=false;setBusy(false);}
  }
  const rows=catalog?.rows.filter(row=>filter==="all"||(filter==="active"?row.is_active:!row.is_active))??[];
  return <SurfaceCard tone="amber" eyebrow="Economia pessoal" title="Oficina de recompensas" className="reward-catalog">
    <p className="muted">Personalize recompensas usando coins e nível mínimo. Arquivar preserva resgates anteriores; não altera seu saldo.</p>
    <div className="execution-controls">
      <label>Catálogo<select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option value="all">Todas</option><option value="active">Ativas</option><option value="archived">Arquivadas</option></select></label>
      <button className="secondary-button" disabled={busy||pending} onClick={()=>start("new")}><Plus size={15}/> Nova recompensa</button>
      <button className="secondary-button" disabled={busy||pending} onClick={()=>{setForm(null);setConfirmation(null);setRevision(n=>n+1);}}><RefreshCw size={14}/> Atualizar</button>
    </div>
    {pending&&<p role="status">Consultando catálogo…</p>}
    {error&&<p role="alert">{error}</p>}
    {message&&<p role="status">{message}</p>}
    {catalog?.partial&&<p role="status">Consulta parcial: até 200 recompensas exibidas.</p>}
    {form&&<form className="nex-compose" onSubmit={e=>{
      e.preventDefault();if(!validated)return;
      void apply(()=>form==="new"?createPersonalReward(owner,validated):editArchivedReward(owner,form,validated),form==="new"?"Recompensa criada.":"Recompensa atualizada.");
    }}>
      <h3>{form==="new"?"Criar recompensa":"Editar recompensa arquivada"}</h3>
      <label className="nex-field">Nome<input value={draft.name} maxLength={120} required disabled={busy} onChange={e=>setDraft(d=>({...d,name:e.target.value}))}/></label>
      <label className="nex-field">Descrição<textarea value={draft.description??""} maxLength={500} rows={3} disabled={busy} onChange={e=>setDraft(d=>({...d,description:e.target.value}))}/></label>
      <label className="nex-field">Categoria<input value={draft.category??""} maxLength={60} disabled={busy} onChange={e=>setDraft(d=>({...d,category:e.target.value}))}/></label>
      <div className="execution-controls">
        <label>Custo em coins<input type="number" min={0} max={100000} step={1} required value={draft.cost} disabled={busy} onChange={e=>setDraft(d=>({...d,cost:e.target.valueAsNumber}))}/></label>
        <label>Nível mínimo<input type="number" min={1} max={1000} step={1} required value={draft.minimum_level} disabled={busy} onChange={e=>setDraft(d=>({...d,minimum_level:e.target.valueAsNumber}))}/></label>
      </div>
      <button className="primary-button" disabled={busy||pending||!validated} type="submit">Confirmar e salvar</button>
      <button className="secondary-button" type="button" disabled={busy} onClick={()=>setForm(null)}>Cancelar</button>
    </form>}
    {catalog&&!pending&&<div className="reward-catalog-list">
      {rows.map(row=><article key={row.id} className="campaign-node">
        <header><Award size={17}/><span>{row.category||"Pessoal"}</span><span>{row.is_active?"Ativa":"Arquivada"}</span></header>
        <h3>{row.name}</h3>{row.description&&<p>{row.description}</p>}
        <p><Coins size={14}/> {row.cost} coins · nível {row.minimum_level}+</p>
        <div className="nex-compose__actions">
          {!row.is_active&&<button className="secondary-button" disabled={busy} onClick={()=>start(row)}>Editar</button>}
          <button className="secondary-button" disabled={busy} onClick={()=>{setForm(null);setConfirmation(row);}}><Archive size={14}/>{row.is_active?"Arquivar":"Reativar"}</button>
        </div>
        {confirmation?.id===row.id&&<div className="nex-compose__actions">
          <p>{row.is_active?"Ocultar do catálogo de resgate, preservando o histórico?":"Tornar disponível para resgate novamente?"}</p>
          <button className="primary-button" disabled={busy} onClick={()=>void apply(()=>setRewardActive(owner,confirmation,!confirmation.is_active),"Estado atualizado.")}>Confirmar</button>
          <button className="secondary-button" disabled={busy} onClick={()=>setConfirmation(null)}>Cancelar</button>
        </div>}
      </article>)}
      {!rows.length&&<p className="empty-compact">Nenhuma recompensa nesta seleção.</p>}
    </div>}
  </SurfaceCard>;
}
