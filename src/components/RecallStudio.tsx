import { useEffect, useRef, useState } from "react";
import { BookOpen, Download, Layers, Plus, Upload } from "lucide-react";
import { isDemoMode } from "../lib/supabase";
import { useNexus } from "../context/NexusContext";
import { SurfaceCard } from "./SurfaceCard";
import { dueCards, makeCard, MAX_CARDS, mergeDeck, parseDeck, reviewCard, serializeDeck, type Card, type Grade } from "../lib/recall";
const grades:{key:Grade;label:string}[]=[{key:"again",label:"De novo"},{key:"hard",label:"Difícil"},{key:"good",label:"Bom"},{key:"easy",label:"Fácil"}];
const fmt=(iso:string)=>new Date(iso).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo",dateStyle:"short",timeStyle:"short"});
export function RecallStudio(){
  const {userId}=useNexus();
  const owner = userId ?? (isDemoMode ? "demo" : null);
  return owner?<RecallOwner key={owner} owner={owner}/>:<SurfaceCard title="Recall · Flashcards" eyebrow="Revisão espaçada"><p>Entre na sua conta para criar um acervo local neste navegador.</p></SurfaceCard>;
}
function RecallOwner({owner}:{owner:string}){
  const storageKey="nexos:recall:v1:"+owner;
  const [cards,setCards]=useState<Card[]|null>(null);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [subject,setSubject]=useState("");
  const [front,setFront]=useState("");
  const [back,setBack]=useState("");
  const [filter,setFilter]=useState("");
  const [mode,setMode]=useState<"review"|"library"|"create">("review");
  const [revealed,setRevealed]=useState<string|null>(null);
  const [now,setNow]=useState(()=>new Date());
  const [removing,setRemoving]=useState<string|null>(null);
  const [importing,setImporting]=useState<Card[]|null>(null);
  const file=useRef<HTMLInputElement>(null);
  const snapshot=useRef<string|null>(null);
  function reload(){
    try{
      const raw=localStorage.getItem(storageKey);
      const parsed=raw===null?[]:parseDeck(raw);
      snapshot.current=raw;setCards(parsed);setError("");setRevealed(null);setRemoving(null);setImporting(null);
    }catch{setCards(null);setError("Acervo indisponível ou inválido. Não foi sobrescrito.");}
  }
  useEffect(()=>{
    reload();
    const changed=(event:StorageEvent)=>{if(event.key===storageKey||event.key===null){reload();setNotice("Acervo atualizado em outra aba.");}};
    const timer=window.setInterval(()=>setNow(new Date()),30000);
    window.addEventListener("storage",changed);
    return()=>{window.removeEventListener("storage",changed);clearInterval(timer);};
  },[storageKey]);
  function save(next:Card[]){
    if(cards===null)return false;
    try{
      if(localStorage.getItem(storageKey)!==snapshot.current){
        reload();setNotice("Acervo mudou em outra aba. Revise antes de repetir.");return false;
      }
      const raw=serializeDeck(next);parseDeck(raw);
      localStorage.setItem(storageKey,raw);
      snapshot.current=raw;setCards(next);setError("");return true;
    }catch{setError("Não foi possível salvar neste navegador. O acervo anterior foi preservado.");return false;}
  }
  const subjects=[...new Set((cards??[]).map(c=>c.subject))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
  const scope=subjects.includes(filter)?filter:"";
  const due=dueCards(cards??[],now,scope);
  const current=due[0];
  function create(){
    if(!cards||cards.length>=MAX_CARDS)return;
    const card=makeCard(crypto.randomUUID(),subject,front,back);
    if(!card){setError("Preencha disciplina, pergunta e resposta.");return;}
    if(save([...cards,card])){setFront("");setBack("");setNow(new Date());setNotice("Cartão salvo neste navegador.");}
  }
  function rate(grade:Grade){
    if(!cards||!current||revealed!==current.id)return;
    try{
      const timestamp=new Date(),updated=reviewCard(current,grade,timestamp);
      if(save(cards.map(c=>c.id===updated.id?updated:c))){setRevealed(null);setNow(timestamp);setNotice("Próxima revisão: "+fmt(updated.dueAt));}
    }catch{setError("Não foi possível registrar a revisão.");}
  }
  function exportFile(){
    if(!cards)return;
    const url=URL.createObjectURL(new Blob([serializeDeck(cards)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="nexos-recall.json";a.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function importFile(upload:File|undefined){
    if(!upload)return;
    try{if(upload.size>4000000)throw Error("Arquivo muito grande.");setImporting(parseDeck(await upload.text()));setError("");}
    catch{setImporting(null);setError("Arquivo inválido. Use uma exportação Recall v1 de até 4 MB.");}
    finally{if(file.current)file.current.value="";}
  }
  return <SurfaceCard eyebrow="Aprendizagem ativa" title="Recall · Flashcards" tone="violet" className="recall-studio">
    {owner==="demo"&&<p role="status">Demonstração local isolada. Não é seu acervo real.</p>}
    <p className="muted">Acervo local por conta e navegador, sem sincronização ou criptografia própria. Não guarde dados sensíveis. Exporte cópias para evitar perdas. Algoritmo de intervalos v1, não FSRS.</p>
    {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
    {cards===null?<button className="secondary-button" onClick={reload}>Tentar carregar</button>:<>
      <section className="orbit-recall-map" aria-label="Distribuição do acervo de flashcards"><div className="orbit-recall-lens"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="51" fill="none" stroke="var(--orbit-edge)" strokeDasharray="2 5"/><circle cx="60" cy="60" r="42" fill="none" stroke="var(--hairline)" strokeWidth="8"/><circle cx="60" cy="60" r="42" fill="none" stroke="var(--violet)" strokeWidth="8" pathLength="100" strokeDasharray={(dueCards(cards,now).length/Math.max(1,cards.length)*100)+" 100"} transform="rotate(-90 60 60)"/></svg><div><strong>{dueCards(cards,now).length}</strong><small>para revisar</small></div></div><div className="orbit-recall-summary"><strong>{cards.length} cartões · {subjects.length} disciplinas</strong><small>{cards.filter(c=>c.reviews===0).length} ainda sem revisão · {cards.length-dueCards(cards,now).length} agendados para depois</small><div className="orbit-recall-subjects">{subjects.map(name=>{const all=cards.filter(c=>c.subject===name),n=dueCards(all,now).length;return <button key={name} type="button" aria-pressed={scope===name} onClick={()=>{setFilter(scope===name?"":name);setMode("review");setRevealed(null)}}><span>{name}</span><strong>{n}/{all.length}</strong><i style={{width:n/Math.max(1,all.length)*100+"%"}}/></button>})}</div>{!subjects.length&&<small>Crie cartões para formar seu mapa de revisão.</small>}</div></section>
      <div className="execution-summary"><strong>{due.length} para revisar · {cards.length}/{MAX_CARDS} cartões</strong><small>{subjects.length} disciplinas</small></div>
      <div className="view-switcher" aria-label="Recall">
        {(["review","library","create"] as const).map(m=><button key={m} className={mode===m?"active":""} aria-pressed={mode===m} onClick={()=>{setMode(m);setRevealed(null);setRemoving(null);setNow(new Date());}}>{m==="review"?"Revisar":m==="library"?"Acervo":"Criar"}</button>)}
      </div>
      <div className="execution-controls">
        <label>Disciplina<select value={scope} onChange={e=>{setFilter(e.target.value);setRevealed(null);setRemoving(null);}}><option value="">Todas</option>{subjects.map(s=><option key={s}>{s}</option>)}</select></label>
        <button className="secondary-button" onClick={exportFile}><Download size={15}/> Exportar</button>
        <button className="secondary-button" onClick={()=>file.current?.click()}><Upload size={15}/> Importar</button>
        <input type="file" ref={file} accept=".json,application/json" hidden onChange={e=>void importFile(e.target.files?.[0])}/>
      </div>
      {importing&&<div className="nex-compose"><p>Adicionar {importing.length} cartões do arquivo? IDs existentes serão preservados.</p><button className="primary-button" onClick={()=>{try{const merged=mergeDeck(cards,importing);if(save(merged.cards)){setNotice(merged.added+" importados · "+merged.skipped+" preservados.");setImporting(null);setNow(new Date());}}catch(e){setError(e instanceof Error?e.message:"Falha na importação.");}}}>Confirmar importação</button><button className="secondary-button" onClick={()=>setImporting(null)}>Cancelar</button></div>}
      {mode==="create"&&<form className="nex-compose" onSubmit={e=>{e.preventDefault();create();}}>
        <label className="nex-field">Disciplina<input maxLength={80} value={subject} onChange={e=>setSubject(e.target.value)} required list="recall-subjects"/><datalist id="recall-subjects">{subjects.map(s=><option key={s} value={s}/>)}</datalist></label>
        <label className="nex-field">Pergunta<textarea maxLength={1200} value={front} onChange={e=>setFront(e.target.value)} rows={3} required/></label>
        <label className="nex-field">Resposta<textarea maxLength={2000} value={back} onChange={e=>setBack(e.target.value)} rows={4} required/></label>
        <button className="primary-button" disabled={cards.length>=MAX_CARDS||!subject.trim()||!front.trim()||!back.trim()}><Plus size={15}/> Salvar cartão</button>
      </form>}
      {mode==="review"&&(current?<article className="recall-card">
        <span className="eyebrow"><BookOpen size={14}/> {current.subject}</span>
        <h3>{current.front}</h3>
        {revealed===current.id?<><div className="recall-answer">{current.back}</div><div className="recall-grades">{grades.map(g=><button key={g.key} className="secondary-button" onClick={()=>rate(g.key)}>{g.label}</button>)}</div></>:<button className="primary-button" onClick={()=>setRevealed(current.id)}>Revelar resposta</button>}
      </article>:<p className="empty-compact">Nenhum cartão disponível nesta seleção. Crie cartões ou volte quando houver revisões.</p>)}
      {mode==="library"&&<div className="recall-library">{cards.filter(c=>!scope||c.subject===scope).map(c=><article className="recall-card" key={c.id}>
        <span className="eyebrow"><Layers size={13}/> {c.subject}</span><strong>{c.front}</strong><details><summary>Ver resposta</summary><p className="recall-answer">{c.back}</p></details><small>{c.reviews} revisões · próxima: {fmt(c.dueAt)}</small>
        <button className="secondary-button" onClick={()=>setRemoving(c.id)}>Excluir cartão</button>{removing===c.id&&<div className="nex-compose__actions"><p>Excluir este cartão e seu progresso local?</p><button className="primary-button" onClick={()=>{if(save(cards.filter(x=>x.id!==c.id)))setRemoving(null);}}>Confirmar exclusão</button><button className="secondary-button" onClick={()=>setRemoving(null)}>Cancelar</button></div>}
      </article>)}</div>}
    </>}
  </SurfaceCard>;
}
