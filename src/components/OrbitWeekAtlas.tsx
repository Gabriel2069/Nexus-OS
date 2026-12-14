import {useState} from "react";
import {CalendarDays,ChevronLeft,ChevronRight,Clock3,Target} from "lucide-react";
import {dateKey,shiftDate,APP_TIMEZONE} from "../lib/dates";
import {calendarCapacity} from "../lib/time-capacity";
import type {CalendarOccurrence} from "../lib/routine-context";
type Day={date:Date;events:CalendarOccurrence[];missions:readonly unknown[]};
const periods=[{label:"Manhã",from:"07:00",to:"12:00"},{label:"Tarde",from:"12:00",to:"18:00"},{label:"Noite",from:"18:00",to:"22:00"}] as const;
const fmt=new Intl.DateTimeFormat("pt-BR",{weekday:"short",timeZone:APP_TIMEZONE});
const time=(d:Date,h:string)=>new Date(dateKey(d)+"T"+h+":00-03:00");
const duration=(m:number)=>m<60?m+" min":Math.floor(m/60)+"h"+(m%60?" "+m%60+"min":"");
export function OrbitWeekAtlas({days,selectedDate,onSelect,onShift}:{days:Day[];selectedDate:Date;onSelect:(date:Date)=>void;onShift:(days:number)=>void}){
  const [period,setPeriod]=useState<number|null>(null);
  const data=days.map(d=>({...d,key:dateKey(d.date),cells:periods.map(p=>{const c=calendarCapacity(d.events,time(d.date,p.from),time(d.date,p.to));return {...c,label:p.label,from:p.from,to:p.to,total:c.busyMinutes+c.freeMinutes}})}));
  const selected=data.find(d=>d.key===dateKey(selectedDate));
  const total=selected?.cells.reduce((n,c)=>n+c.busyMinutes,0)??0;
  const selectedCell=period===null?null:selected?.cells[period];
  const capacity=selectedCell??(selected?calendarCapacity(selected.events,time(selected.date,"07:00"),time(selected.date,"22:00")):null);
  const first=data[0]?.key,last=data.at(-1)?.key;
  return <section className="orbit-week-atlas" aria-label="Mapa de ocupação da semana selecionada">
    <header className="orbit-week-heading"><div><span className="eyebrow"><CalendarDays size={13}/> Semana selecionada</span><h2>Mapa do tempo</h2></div><div className="orbit-week-nav"><button className="icon-button" aria-label="Recuar mapa uma semana" onClick={()=>onShift(-7)}><ChevronLeft size={17}/></button><small>{first?.slice(8)}/{first?.slice(5,7)} · {last?.slice(8)}/{last?.slice(5,7)}</small><button className="icon-button" aria-label="Avançar mapa uma semana" onClick={()=>onShift(7)}><ChevronRight size={17}/></button></div></header>
    <div className="orbit-week-grid">
      <div aria-hidden="true"/>
      {data.map(d=><button className="orbit-week-day" key={d.key} type="button" aria-label={"Consultar "+d.key} aria-pressed={d.key===dateKey(selectedDate)&&period===null} onClick={()=>{setPeriod(null);onSelect(d.date)}}><small>{fmt.format(d.date).replace(".","")}</small><strong>{d.key.slice(-2)}</strong></button>)}
      {periods.map((p,i)=><div className="orbit-week-row" key={p.label}><span>{p.label}<small>{p.from}–{p.to}</small></span>{data.map(d=>{const c=d.cells[i],ratio=c.total?c.busyMinutes/c.total:0;return <button className="orbit-heat-cell" key={d.key} type="button" aria-label={d.key+", "+p.label+", "+duration(c.busyMinutes)+" ocupado de "+duration(c.total)} title={duration(c.busyMinutes)+" ocupados"} aria-pressed={d.key===dateKey(selectedDate)&&period===i} data-load={ratio===0?0:Math.ceil(ratio*4)} onClick={()=>{setPeriod(i);onSelect(d.date)}}><span className="orbit-heat-fill" style={{height:ratio*100+"%"}}/><strong>{Math.round(ratio*100)}%</strong></button>})}</div>)}
    </div>
    <div className="orbit-week-legend"><span>Ocupação por período</span>{[0,1,2,3,4].map(n=><i key={n} data-load={n}/>)}<span>0–100%</span></div>
    {selected&&capacity&&<div className="orbit-week-readout"><div className="orbit-week-gauge"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--hairline)" strokeWidth="9"/><circle cx="50" cy="50" r="42" fill="none" stroke="var(--blue)" strokeWidth="9" pathLength="100" strokeDasharray={(100*capacity.busyMinutes/Math.max(1,capacity.busyMinutes+capacity.freeMinutes))+" 100"} transform="rotate(-90 50 50)" strokeLinecap="round"/></svg><strong>{Math.round(100*capacity.busyMinutes/Math.max(1,capacity.busyMinutes+capacity.freeMinutes))}%</strong></div><div><strong>{selected.key.slice(-2)}/{selected.key.slice(5,7)} · {selectedCell?.label??"07h às 22h"}</strong><span><Clock3 size={14}/> {duration(capacity.busyMinutes)} ocupados · {duration(capacity.freeMinutes)} livres</span><span><Target size={14}/> {selected.missions.length} prazos no dia</span>{selectedCell&&<button className="text-button" onClick={()=>setPeriod(null)}>Ver dia inteiro · {duration(total)} ocupados</button>}</div></div>}
    <small className="muted">Somente compromissos obrigatórios com horário, conforme o cálculo de disponibilidade do Orbit. Sobreposições não são somadas duas vezes; opcionais e eventos de 20h ou mais não bloqueiam a capacidade. Horário de Brasília.</small>
  </section>;
}