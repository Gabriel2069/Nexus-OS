import { useState } from "react";
import { ArrowUpRight, CalendarDays, Clock3 } from "lucide-react";
import { dateKey } from "../lib/dates";
import { navigate } from "../lib/router";
type Span = { id: string; title: string; start: Date; end: Date; category: string };
const clock = new Intl.DateTimeFormat("en-GB", { timeZone:"America/Sao_Paulo", hour:"2-digit", minute:"2-digit", hourCycle:"h23" });
function minute(d: Date) { const [h,m] = clock.format(d).split(":").map(Number); return h*60+m; }
export function OrbitDayMap({now, events}:{now:Date;events:Span[]}) {
  const [selectedId, setSelectedId] = useState<string|null>(null);
  const key = dateKey(now);
  const spans = events.map(e=>({ ...e, from:dateKey(e.start)<key?0:minute(e.start), to:dateKey(e.end)>key?1440:minute(e.end) })).filter(e=>e.to>e.from).sort((a,b)=>a.from-b.from);
  const lanes:number[]=[];
  const placed=spans.map(e=>{ let lane=lanes.findIndex(end=>end<=e.from); if(lane===-1)lane=lanes.length; lanes[lane]=e.to;return {...e,lane}; });
  const selected=placed.find(e=>e.id===selectedId)??placed.find(e=>e.from<=minute(now)&&e.to>minute(now))??placed.find(e=>e.from>minute(now))??placed.at(-1);
  return <section className="orbit-day-map" aria-label="Mapa de compromissos do dia">
    <header><div><span className="eyebrow">Agenda</span><h2>Seu dia em órbita</h2></div><button className="text-button" onClick={()=>navigate("/calendario")}><CalendarDays size={15}/> Agenda <ArrowUpRight size={13}/></button></header>
    <div className="orbit-day-axis" aria-hidden="true">{[0,6,12,18,24].map(h=><span key={h}>{String(h).padStart(2,"0")}h</span>)}</div>
    <div className="orbit-day-track" style={{height:Math.max(46,lanes.length*23+14)}}>
      <div className="orbit-day-now" style={{left:minute(now)/14.4+"%"}} aria-hidden="true"><i/></div>
      {placed.map(e=><button key={e.id} type="button" aria-label={e.title+" · "+clock.format(e.start)+" a "+clock.format(e.end)} aria-pressed={selected?.id===e.id} title={e.title} className="orbit-day-span" data-past={e.end<=now} style={{left:e.from/14.4+"%",width:(e.to-e.from)/14.4+"%",top:8+e.lane*23}} onClick={()=>setSelectedId(e.id)} />)}
      {!placed.length&&<span className="orbit-day-empty">Sem compromissos fixos registrados.</span>}
    </div>
    {selected&&<div className="orbit-day-detail"><Clock3 size={16}/><div><small>{clock.format(selected.start)} · {clock.format(selected.end)}</small><strong>{selected.title}</strong></div><button className="text-button" onClick={()=>navigate("/calendario")}>Abrir <ArrowUpRight size={13}/></button></div>}
    {placed.length>0&&<div className="orbit-day-legend"><span><i/>Compromissos</span><span><i/>Agora</span><span>{placed.length} intervalos</span></div>}
  </section>;
}
