import {useMemo} from "react";
import {ArrowUpRight,CalendarDays,Clock3,Radio,Target} from "lucide-react";
import {useNexus} from "../context/NexusContext";
import {useNex} from "../context/NexContext";
import {operationalBriefing} from "../lib/nex-local";
import {calendarCapacity} from "../lib/time-capacity";
import {occurrencesForDay} from "../lib/routine-context";
import {civilDate,dateKey,shiftDate} from "../lib/dates";

export function OrbitFieldReadouts({minute,onOpen}:{minute:number;onOpen:(sector:"telemetry"|"diagnostics")=>void}){
 const {workspace,loading,error}=useNexus(),nex=useNex();
 const data=useMemo(()=>{
   const now=new Date(minute*60000),key=dateKey(now),b=operationalBriefing(workspace,now);
   const c=calendarCapacity(occurrencesForDay(workspace.calendarCommitments,civilDate(key)),new Date(key+"T07:00:00-03:00"),new Date(key+"T22:00:00-03:00"));
   const days=Array.from({length:7},(_,i)=>({key:dateKey(shiftDate(civilDate(key),i-6)),minutes:0}));
   for(const s of workspace.focusSessions){if(s.status!=="completed"||!Number.isFinite(Date.parse(s.started_at)))continue;const d=days.find(d=>d.key===dateKey(new Date(s.started_at)));if(d)d.minutes+=Math.max(0,Number(s.actual_minutes)||0);}
   return {b,days,occupancy:Math.round(c.busyMinutes/Math.max(1,c.busyMinutes+c.freeMinutes)*100)};
 },[workspace,minute]);
 const ready=!loading&&!error,{b,days,occupancy}=data,max=Math.max(1,...days.map(d=>d.minutes));
 const providers=nex.status?Object.values(nex.status.providers).filter(Boolean).length:null;
 return <div className="orbit-field-readouts" aria-label="Leituras rápidas do campo holográfico">
   <button className="orbit-field-reading orbit-field-reading--agenda" type="button" onClick={()=>onOpen("telemetry")} aria-label="Expandir leitura da agenda">
    <span className="orbit-field-label"><CalendarDays size={14}/> Agenda <ArrowUpRight size={12}/></span>
    <div className="orbit-field-reading-main"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeOpacity=".24" strokeDasharray="1 4"/><circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="5"/>{ready&&<circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth="5" pathLength="100" strokeDasharray={occupancy+" 100"} transform="rotate(-90 32 32)"/>}<path d="M32 4V10M54 32H60M32 54V60M4 32H10" stroke="currentColor" strokeOpacity=".65"/></svg><div><strong>{ready?occupancy+"%":"—"}</strong><small>ocupado · 07–22h</small></div></div>
    <small>{ready?b.events.length+" compromissos restantes":error?"Dados indisponíveis":"Carregando"}</small>
   </button>
   <button className="orbit-field-reading orbit-field-reading--focus" type="button" onClick={()=>onOpen("telemetry")} aria-label="Expandir leitura de foco">
    <span className="orbit-field-label"><Clock3 size={14}/> Foco <ArrowUpRight size={12}/></span>
    <strong>{ready?b.focusMinutes:"—"}<small> min hoje</small></strong>
    <svg className="orbit-field-focus-chart" viewBox="0 0 150 35" role="img" aria-label={ready?"Foco registrado nos últimos sete dias: "+days.map(d=>d.minutes).join(", ")+" minutos":"Histórico indisponível"}><path d="M0 34H150M0 17H150" stroke="currentColor" strokeOpacity=".2" strokeDasharray="2 4"/>{ready&&days.map((d,i)=><rect key={d.key} x={4+i*21} y={34-d.minutes/max*30} width="11" height={d.minutes/max*30} rx="1.5" fill="currentColor" opacity={i===6?1:.46}/>)}</svg>
    <small>Histórico · 7 dias</small>
   </button>
   <button className="orbit-field-reading orbit-field-reading--missions" type="button" onClick={()=>onOpen("diagnostics")} aria-label="Expandir prioridades e bloqueios">
    <span className="orbit-field-label"><Target size={14}/> Prioridades <ArrowUpRight size={12}/></span>
    <strong>{ready?b.dueToday.length:"—"}<small> prazos hoje</small></strong>
    <span className="orbit-field-branches"><span>{ready?b.overdue.length:"—"} atrasadas</span><span>{ready?b.blocked.length:"—"} bloqueadas</span></span>
    <small>{ready?b.next?.title??"Sem missão elegível":"Contexto indisponível"}</small>
   </button>
   <button className="orbit-field-reading orbit-field-reading--links" type="button" onClick={()=>onOpen("diagnostics")} aria-label="Expandir conexões e instrumentos">
    <span className="orbit-field-label"><Radio size={14}/> Conexões <ArrowUpRight size={12}/></span>
    <strong>{providers??"—"}<small> provedores habilitados</small></strong>
    <span className="orbit-field-slots" aria-hidden="true">{Array.from({length:6},(_,i)=><i key={i} data-on={i<nex.windows.length}/>)}</span>
    <small>{nex.windows.length}/6 instrumentos · {nex.useAI?"IA opcional":"Motor local"}</small>
   </button>
 </div>;
}
