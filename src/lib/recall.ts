/** Recall v1: original bounded interval scheduler, not FSRS or Anki compatibility. */
export type Grade = "again"|"hard"|"good"|"easy";
export type Card = {
  id:string; subject:string; front:string; back:string;
  dueAt:string; intervalDays:number; reviews:number; lapses:number;
};
export const MAX_CARDS=500;
export function validateCard(value:unknown): value is Card {
  if(!value||typeof value!=="object")return false;
  const c=value as Partial<Card>;
  const text=(s:unknown,max:number)=>typeof s==="string"&&s.trim().length>0&&s.length<=max;
  const integer=(n:unknown,max:number)=>typeof n==="number"&&Number.isInteger(n)&&n>=0&&n<=max;
  return text(c.id,80)&&text(c.subject,80)&&text(c.front,1200)&&text(c.back,2000)&&
    typeof c.dueAt==="string"&&Number.isFinite(Date.parse(c.dueAt))&&
    integer(c.intervalDays,365)&&integer(c.reviews,1000000)&&integer(c.lapses,1000000)&&c.lapses!<=c.reviews!;
}
export function makeCard(id:string,subject:string,front:string,back:string,now=new Date()):Card|null {
  if(!Number.isFinite(now.getTime()))return null;
  const card={id,subject:subject.trim(),front:front.trim(),back:back.trim(),dueAt:now.toISOString(),intervalDays:0,reviews:0,lapses:0};
  return validateCard(card)?card:null;
}
export function reviewCard(card:Card,grade:Grade,now=new Date()):Card {
  if(!validateCard(card)||!Number.isFinite(now.getTime())||Date.parse(card.dueAt)>now.getTime()||
    !["again","hard","good","easy"].includes(grade)||card.reviews>=1000000)throw Error("Revisão inválida ou ainda não disponível.");
  const days=grade==="again"?0:Math.min(365,Math.max(1,
    grade==="hard"?Math.round(card.intervalDays*1.2):
    grade==="good"?Math.max(3,Math.round(card.intervalDays*2)):
    Math.max(7,Math.round(card.intervalDays*3))));
  const ms=days?days*86400000:10*60000;
  return {...card,intervalDays:days,dueAt:new Date(now.getTime()+ms).toISOString(),
    reviews:card.reviews+1,lapses:card.lapses+(grade==="again"?1:0)};
}
export function dueCards(cards:readonly Card[],now:Date,subject="") {
  return cards.filter(c=>(!subject||c.subject===subject)&&Date.parse(c.dueAt)<=now.getTime())
    .sort((a,b)=>Date.parse(a.dueAt)-Date.parse(b.dueAt)||a.id.localeCompare(b.id));
}
export function parseDeck(text:string):Card[] {
  if(text.length>4000000)throw Error("Arquivo muito grande.");
  const value:unknown=JSON.parse(text);
  if(!value||typeof value!=="object")throw Error("Formato inválido.");
  const {version,cards}=value as {version?:unknown;cards?:unknown};
  if(version!==1||!Array.isArray(cards)||cards.length>MAX_CARDS||!cards.every(validateCard)||
    new Set(cards.map(c=>c.id)).size!==cards.length)throw Error("Acervo inválido.");
  // Project only the declared fields, never retain arbitrary imported keys.
  return cards.map(({id,subject,front,back,dueAt,intervalDays,reviews,lapses})=>
    ({id,subject,front,back,dueAt,intervalDays,reviews,lapses}));
}
export const serializeDeck=(cards:readonly Card[])=>JSON.stringify({version:1,cards});
export function mergeDeck(current:readonly Card[],incoming:readonly Card[]) {
  const ids=new Set(current.map(c=>c.id));
  const added=incoming.filter(c=>!ids.has(c.id));
  if(current.length+added.length>MAX_CARDS)throw Error("Limite de 500 cartões atingido.");
  return {cards:[...current,...added],added:added.length,skipped:incoming.length-added.length};
}
