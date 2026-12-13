import { civilDate, dateKey, shiftDate } from "./dates.ts";

export const googleDestinations = {
  gmail: { title: "Gmail", href: "https://mail.google.com/mail/u/0/" },
  calendar: { title: "Google Calendar", href: "https://calendar.google.com/calendar/" },
  tasks: { title: "Google Tasks", href: "https://tasks.google.com/" },
  drive: { title: "Google Drive", href: "https://drive.google.com/drive/my-drive" },
  docs: { title: "Google Docs", href: "https://docs.google.com/document/" },
  sheets: { title: "Google Sheets", href: "https://docs.google.com/spreadsheets/" },
  slides: { title: "Google Slides", href: "https://docs.google.com/presentation/" },
  forms: { title: "Google Forms", href: "https://docs.google.com/forms/" },
  keep: { title: "Google Keep", href: "https://keep.google.com/" },
  meet: { title: "Google Meet", href: "https://meet.google.com/" },
  contacts: { title: "Google Contatos", href: "https://contacts.google.com/" },
} as const;
export type GoogleDestination = keyof typeof googleDestinations;
export type GoogleRead = {
  service: "calendar"|"drive"|"docs"|"sheets"|"slides";
  id?: string; query?: string; period?: "today"|"tomorrow"|"week";
};
export type GoogleIntent =
  | {kind:"googleLaunch"; target?:GoogleDestination; query?:string}
  | {kind:"googleRead"; request:GoogleRead};
const aliases: Record<string,GoogleDestination> = {
  gmail:"gmail","google calendar":"calendar","google agenda":"calendar",
  "calendario google":"calendar","google tasks":"tasks","tarefas google":"tasks",
  "google drive":"drive",drive:"drive","google docs":"docs",docs:"docs",
  "google sheets":"sheets","planilhas google":"sheets","google slides":"slides",
  "apresentacoes google":"slides","google forms":"forms","google keep":"keep",
  "google meet":"meet","google contatos":"contacts","contatos google":"contacts"
};
const norm = (v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[.!?]+$/,"");
export function googleFile(raw:string):GoogleRead|null {
  try {
    const url=new URL(raw);
    if(url.origin!=="https://docs.google.com"||url.username||url.password)return null;
    const match=/^\/(document|spreadsheets|presentation)\/d\/([\w-]{1,200})(?:\/edit|\/view|\/preview|\/copy)?\/?$/.exec(url.pathname);
    if(!match)return null;
    return {service:match[1]==="document"?"docs":match[1]==="spreadsheets"?"sheets":"slides",id:match[2]};
  }catch{return null}
}
export function parseGoogleIntent(raw:string):GoogleIntent|null {
  if(raw.length>1200)return null;
  const v=norm(raw).replace(/^n\.?e\.?x\.?[, ]+/,"");
  if(/^(servicos google|abrir google|central google|apps google)$/.test(v))return {kind:"googleLaunch"};
  const launch=/^(?:abra|abrir|abre) (?:o |a )?(.+)$/.exec(v);
  if(launch&&Object.hasOwn(aliases,launch[1]))return {kind:"googleLaunch",target:aliases[launch[1]]};
  const cal=/^(?:agenda|calendario) google(?: de| para)? (hoje|amanha|semana|esta semana)$/.exec(v);
  if(cal)return {kind:"googleRead",request:{service:"calendar",period:cal[1]==="hoje"?"today":cal[1]==="amanha"?"tomorrow":"week"}};
  const search=/^(?:buscar|pesquisar) (?:no |na )?(drive|gmail)(?: google)?\s*:\s*(.+)$/i.exec(raw.trim());
  if(search){
    const query=search[2].trim();
    if(query.length<2||query.length>100)return null;
    return search[1].toLowerCase()==="gmail"?{kind:"googleLaunch",target:"gmail",query}:{kind:"googleRead",request:{service:"drive",query}};
  }
  const read=/^(?:ler|consultar|abrir no nex) (?:arquivo|documento|planilha|apresentacao|apresentação)(?: google)?\s*:\s*(\S+)$/i.exec(raw.trim());
  if(read){const request=googleFile(read[1]);return request?{kind:"googleRead",request}:null;}
  return null;
}
export function googleLaunchRows(target?:GoogleDestination,query?:string) {
  return Object.entries(googleDestinations).filter(([k])=>!target||k===target).map(([id,service])=>({
    id,title:service.title,note:"Abre no navegador com a conta já conectada.",
    webViewLink:id==="gmail"&&query?service.href+"#search/"+encodeURIComponent(query):service.href
  }));
}
export function driveSearchLink(query:string){return "https://drive.google.com/drive/search?q="+encodeURIComponent(query);}
export function googlePeriod(period:NonNullable<GoogleRead["period"]>,now=new Date()){
  const start=shiftDate(civilDate(dateKey(now)),period==="tomorrow"?1:0);
  const end=shiftDate(start,period==="week"?7:1);
  const key=(d:Date)=>d.toISOString().slice(0,10);
  return {timeMin:key(start)+"T00:00:00-03:00",timeMax:key(end)+"T00:00:00-03:00"};
}
/** Adapted from PhoneBox CalendarMonitor.Current/Next, MIT Ersin KOÇ,
 * fork commit 846d85b. No feed credentials are imported. */
export function googleCalendarSignals(items:unknown[],now=new Date()){
  const valid=items.flatMap(item=>{
    if(!item||typeof item!=="object")return [];
    const e=item as {summary?:unknown;start?:{dateTime?:string};end?:{dateTime?:string}};
    const start=Date.parse(e.start?.dateTime??""),end=Date.parse(e.end?.dateTime??"");
    return Number.isFinite(start)&&end>start?[{title:typeof e.summary==="string"?e.summary:"Compromisso",start,end}]:[];
  }).sort((a,b)=>a.start-b.start);
  const current=valid.filter(e=>e.start<=now.getTime()&&e.end>now.getTime());
  const upcoming=valid.filter(e=>e.start>now.getTime());
  return {current,next:upcoming.filter(e=>e.start===upcoming[0]?.start)};
}

/** Query is a literal Drive filename fragment, not a caller-controlled query expression. */
export function driveNameQuery(query?:string) {
  return query ? "trashed=false and name contains '" + query.trim().replaceAll("\\","\\\\").replaceAll("'","\\'") + "'" : "trashed=false";
}
