/** Acervo v1, original local knowledge graph. Links use stable note IDs. */
export type Note = {
  id:string; title:string; body:string; tags:string[]; links:string[];
  source:string|null; updatedAt:string;
};
export const MAX_NOTES=300;
const text=(v:unknown,max:number):v is string=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
const norm=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR");
export function safeReference(value:unknown):string|null {
  if(typeof value!=="string"||value.length>1000)return null;
  try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export function validNote(value:unknown):value is Note {
  if(!value||typeof value!=="object")return false;
  const n=value as Partial<Note>;
  return text(n.id,80)&&text(n.title,160)&&typeof n.body==="string"&&n.body.length<=5000&&
    Array.isArray(n.tags)&&n.tags.length<=12&&n.tags.every(t=>text(t,40))&&new Set(n.tags.map(norm)).size===n.tags.length&&
    Array.isArray(n.links)&&n.links.length<=30&&n.links.every(id=>text(id,80)&&id!==n.id)&&new Set(n.links).size===n.links.length&&
    (n.source===null||safeReference(n.source)!==null)&&typeof n.updatedAt==="string"&&Number.isFinite(Date.parse(n.updatedAt));
}
export function noteDraft(id:string,title:string,body:string,tags:string,links:string[],source:string,now=new Date()):Note|null{
  const normalizedTags=[...new Map(tags.split(",").map(t=>t.trim()).filter(Boolean).map(t=>[norm(t),t])).values()];
  if(!Number.isFinite(now.getTime())||(source.trim()&&!safeReference(source.trim())))return null;
  const note={id,title:title.trim(),body:body.trim(),tags:normalizedTags,links:[...new Set(links)],source:safeReference(source.trim()),updatedAt:now.toISOString()};
  return validNote(note)?note:null;
}
export function searchNotes(notes:readonly Note[],query="",tag=""){
  const terms=norm(query).trim().split(/\s+/).filter(Boolean);
  return notes.filter(n=>(!tag||n.tags.some(t=>norm(t)===norm(tag)))&&terms.every(t=>norm([n.title,n.body,...n.tags,n.source??""].join(" ")).includes(t)))
    .sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt)||a.id.localeCompare(b.id));
}
export function noteConnections(notes:readonly Note[],id:string){
  const current=notes.find(n=>n.id===id);
  return {outgoing:notes.filter(n=>current?.links.includes(n.id)),incoming:notes.filter(n=>n.links.includes(id)),missing:current?.links.filter(link=>!notes.some(n=>n.id===link))??[]};
}
export function parseNotes(raw:string):Note[]{
  if(raw.length>3500000)throw Error("Acervo muito grande.");
  const value:unknown=JSON.parse(raw);
  if(!value||typeof value!=="object")throw Error("Formato inválido.");
  const {version,notes}=value as {version?:unknown;notes?:unknown};
  if(version!==1||!Array.isArray(notes)||notes.length>MAX_NOTES||!notes.every(validNote)||new Set(notes.map(n=>n.id)).size!==notes.length)throw Error("Acervo inválido.");
  return notes.map(({id,title,body,tags,links,source,updatedAt})=>({id,title,body,tags:[...tags],links:[...links],source:safeReference(source),updatedAt}));
}
export const serializeNotes=(notes:readonly Note[])=>JSON.stringify({version:1,notes});
export function mergeNotes(current:readonly Note[],incoming:readonly Note[]){
  const ids=new Set(current.map(n=>n.id));
  const added=incoming.filter(n=>!ids.has(n.id));
  if(current.length+added.length>MAX_NOTES)throw Error("Limite de 300 notas atingido.");
  return {notes:[...current,...added],added:added.length,skipped:incoming.length-added.length};
}
/** Deleting a note preserves other notes and their unresolved references. */
export function removeNote(notes:readonly Note[],id:string){return notes.filter(n=>n.id!==id);}
