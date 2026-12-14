import { useEffect, useRef, useState } from "react";
import { BookOpen, Link2, Download, Upload, Plus, ArrowUpRight } from "lucide-react";
import { isDemoMode } from "../lib/supabase";
import { useNexus } from "../context/NexusContext";
import { SurfaceCard } from "./SurfaceCard";
import { MAX_NOTES, noteDraft, searchNotes, noteConnections, parseNotes, serializeNotes, mergeNotes, removeNote, safeReference, type Note } from "../lib/knowledge-notes";

export function KnowledgeStudio({referencesOnly=false}:{referencesOnly?:boolean}){
  const {userId}=useNexus();
  const owner = userId ?? (isDemoMode ? "demo" : null);
  return owner?<KnowledgeOwner key={owner+":"+referencesOnly} owner={owner} referencesOnly={referencesOnly}/>:<SurfaceCard title="Acervo de notas" eyebrow="Segundo cérebro"><p>Entre na sua conta para consultar o acervo local.</p></SurfaceCard>;
}
function KnowledgeOwner({owner,referencesOnly}:{owner:string;referencesOnly:boolean}){
  const key="nexos:knowledge:v1:"+owner;
  const [notes,setNotes]=useState<Note[]|null>(null);
  const [query,setQuery]=useState("");
  const [tag,setTag]=useState("");
  const [selected,setSelected]=useState<string|null>(null);
  const [draftId,setDraftId]=useState<string|null>(null);
  const [title,setTitle]=useState("");
  const [body,setBody]=useState("");
  const [tags,setTags]=useState("");
  const [source,setSource]=useState("");
  const [links,setLinks]=useState<string[]>([]);
  const [confirmDelete,setConfirmDelete]=useState(false);
  const [incoming,setIncoming]=useState<Note[]|null>(null);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const snapshot=useRef<string|null>(null);
  const file=useRef<HTMLInputElement>(null);
  const mounted=useRef(false);
  function reload(){
    try{
      const raw=localStorage.getItem(key);const records=raw===null?[]:parseNotes(raw);
      snapshot.current=raw;setNotes(records);setError("");setDraftId(null);setIncoming(null);setConfirmDelete(false);
    }catch{setNotes(null);setError("Acervo indisponível ou inválido. Nenhum registro foi sobrescrito.");}
  }
  useEffect(()=>{
    mounted.current=true;reload();
    const changed=(event:StorageEvent)=>{if(event.key===key||event.key===null){reload();setMessage("Acervo alterado em outra aba; rascunho local fechado.");}};
    window.addEventListener("storage",changed);
    return()=>{mounted.current=false;window.removeEventListener("storage",changed);};
  },[key]);
  function save(next:Note[]){
    if(notes===null)return false;
    try{
      if(localStorage.getItem(key)!==snapshot.current){reload();setMessage("Acervo alterado em outra aba. Revise antes de repetir.");return false;}
      const raw=serializeNotes(next);parseNotes(raw);localStorage.setItem(key,raw);
      snapshot.current=raw;setNotes(next);setError("");return true;
    }catch{setError("Não foi possível salvar. O acervo anterior foi preservado.");return false;}
  }
  const all=notes??[];
  const visible=searchNotes(all,query,all.some(n=>n.tags.includes(tag))?tag:"").filter(n=>!referencesOnly||n.source!==null);
  const current=all.find(n=>n.id===selected);
  const connected=current?noteConnections(all,current.id):null;
  const tagList=[...new Set(all.flatMap(n=>n.tags))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
  function open(id:string){setSelected(id);setDraftId(null);setConfirmDelete(false);setError("");}
  function edit(note?:Note){
    setDraftId(note?.id??crypto.randomUUID());setTitle(note?.title??"");setBody(note?.body??"");setTags(note?.tags.join(", ")??"");
    setSource(note?.source??"");setLinks(note?.links??[]);setConfirmDelete(false);setError("");setMessage("");
  }
  const draft=draftId?noteDraft(draftId,title,body,tags,links,source):null;
  function submit(){
    if(!draft||!notes)return;
    const exists=notes.some(n=>n.id===draft.id);
    if(!exists&&notes.length>=MAX_NOTES){setError("Limite de 300 notas atingido.");return;}
    if(save(exists?notes.map(n=>n.id===draft.id?draft:n):[...notes,draft])){open(draft.id);setMessage("Nota salva neste navegador.");}
  }
  function exportFile(){
    if(!notes)return;
    const url=URL.createObjectURL(new Blob([serializeNotes(notes)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="nexos-acervo.json";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function importFile(upload?:File){
    if(!upload)return;
    try{if(upload.size>3500000)throw Error("Arquivo grande.");const records=parseNotes(await upload.text());if(mounted.current){setIncoming(records);setError("");}}
    catch{if(mounted.current){setIncoming(null);setError("Arquivo inválido. Use uma exportação Acervo v1 de até 3,5 MB.");}}
    finally{if(file.current)file.current.value="";}
  }
  return <SurfaceCard tone="violet" eyebrow="Acervo conectado" title={referencesOnly?"Referências pessoais":"Caderno de conhecimento"} className="knowledge-studio">
    {owner==="demo"&&<p role="status">Demonstração local isolada. Não é seu acervo real.</p>}
    <p className="muted">Notas e vínculos locais por conta e navegador, sem sincronização, criptografia própria ou envio à IA. Exporte backups e não armazene dados sensíveis.</p>
    {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
    {notes===null?<button className="secondary-button" onClick={reload}>Tentar carregar</button>:<>
      <div className="execution-summary"><strong>{notes.length}/{MAX_NOTES} notas · {tagList.length} temas</strong><small>{notes.filter(n=>n.source).length} referências HTTPS</small></div>
      <div className="execution-controls">
        <label>Busca<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Título, conteúdo, tema"/></label>
        <label>Tema<select value={tagList.includes(tag)?tag:""} onChange={e=>setTag(e.target.value)}><option value="">Todos</option>{tagList.map(t=><option key={t}>{t}</option>)}</select></label>
        <button className="primary-button" disabled={notes.length>=MAX_NOTES} onClick={()=>edit()}><Plus size={15}/> Nova nota</button>
        <button className="secondary-button" onClick={exportFile}><Download size={15}/> Exportar</button>
        <button className="secondary-button" onClick={()=>file.current?.click()}><Upload size={15}/> Importar</button>
        <input ref={file} hidden type="file" accept=".json,application/json" onChange={e=>void importFile(e.target.files?.[0])}/>
      </div>
      {incoming&&<div className="nex-compose"><p>Adicionar {incoming.length} notas? IDs existentes não serão substituídos.</p><button className="primary-button" onClick={()=>{try{const result=mergeNotes(notes,incoming);if(save(result.notes)){setIncoming(null);setMessage(result.added+" importadas · "+result.skipped+" preservadas.");}}catch(e){setError(e instanceof Error?e.message:"Falha na importação.");}}}>Confirmar importação</button><button className="secondary-button" onClick={()=>setIncoming(null)}>Cancelar</button></div>}
      <div className="knowledge-workspace">
        <div className="context-live-list knowledge-list" aria-label="Notas encontradas">
          {visible.map(n=><button className="context-live-item knowledge-note-button" aria-pressed={selected===n.id&&!draftId} key={n.id} onClick={()=>open(n.id)}><BookOpen size={16}/><span><strong>{n.title}</strong><small>{n.tags.join(" · ")||"Sem tema"}</small></span></button>)}
          {!visible.length&&<p className="empty-compact">Nenhuma nota nesta seleção.</p>}
        </div>
        <div className="knowledge-inspector">
          {draftId?<form className="nex-compose" onSubmit={e=>{e.preventDefault();submit();}}>
            <h3>{notes.some(n=>n.id===draftId)?"Editar nota":"Nova nota"}</h3>
            <label className="nex-field">Título<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)}/></label>
            <label className="nex-field">Conteúdo<textarea maxLength={5000} rows={9} value={body} onChange={e=>setBody(e.target.value)}/></label>
            <label className="nex-field">Temas separados por vírgula<input value={tags} maxLength={500} onChange={e=>setTags(e.target.value)}/></label>
            <label className="nex-field">Referência HTTPS opcional<input type="url" maxLength={1000} value={source} onChange={e=>setSource(e.target.value)}/></label>
            <fieldset className="knowledge-link-picker"><legend>Vincular outras notas ({links.length}/30)</legend>
              {all.filter(n=>n.id!==draftId).map(n=><label key={n.id}><input type="checkbox" checked={links.includes(n.id)} disabled={!links.includes(n.id)&&links.length>=30} onChange={e=>setLinks(old=>e.target.checked?[...old,n.id]:old.filter(id=>id!==n.id))}/>{n.title}</label>)}
              {links.filter(id=>!all.some(n=>n.id===id)).map(id=><label key={id}><input type="checkbox" checked onChange={()=>setLinks(old=>old.filter(x=>x!==id))}/>Referência ausente</label>)}
              {all.length===0&&<p className="muted">Crie outra nota para estabelecer vínculos.</p>}
            </fieldset>
            <button className="primary-button" type="submit" disabled={!draft}>Salvar nota</button><button className="secondary-button" type="button" onClick={()=>setDraftId(null)}>Cancelar</button>
          </form>:current&&connected?<article className="knowledge-reading">
            <span className="eyebrow">Nota · {current.tags.join(" · ")||"Sem tema"}</span><h3>{current.title}</h3>
            <p className="knowledge-body">{current.body||"Sem conteúdo."}</p>
            {safeReference(current.source)&&<a href={safeReference(current.source)!} target="_blank" rel="noopener noreferrer">Abrir referência <ArrowUpRight size={14}/></a>}
            <div className="knowledge-relations"><h4><Link2 size={15}/> Vínculos de saída ({connected.outgoing.length})</h4>{connected.outgoing.map(n=><button key={n.id} className="text-button" onClick={()=>open(n.id)}>{n.title}</button>)}
              {connected.missing.length>0&&<p>{connected.missing.length} referência(s) não localizada(s).</p>}<h4>Notas que apontam para esta ({connected.incoming.length})</h4>{connected.incoming.map(n=><button key={n.id} className="text-button" onClick={()=>open(n.id)}>{n.title}</button>)}
            </div>
            <div className="nex-compose__actions"><button className="secondary-button" onClick={()=>edit(current)}>Editar nota</button><button className="secondary-button" onClick={()=>setConfirmDelete(true)}>Excluir</button></div>
            {confirmDelete&&<div className="nex-compose"><p>Excluir esta nota? Os demais registros serão preservados; referências a ela ficarão sem destino.</p><button className="primary-button" onClick={()=>{if(save(removeNote(notes,current.id))){setSelected(null);setConfirmDelete(false);}}}>Confirmar exclusão</button><button className="secondary-button" onClick={()=>setConfirmDelete(false)}>Cancelar</button></div>}
          </article>:<p className="empty-compact">Selecione uma nota ou crie um registro para começar.</p>}
        </div>
      </div>
    </>}
  </SurfaceCard>;
}
