import {useState} from "react";
import { Clock3 } from "lucide-react";
import type {FocusSession} from "../types/nexus";
import {dateKey,civilDate,shiftDate,APP_TIMEZONE} from "../lib/dates";
const clock=new Intl.DateTimeFormat("pt-BR",{hour:"2-digit",minute:"2-digit",timeZone:APP_TIMEZONE});
const weekday=new Intl.DateTimeFormat("pt-BR",{weekday:"short",timeZone:APP_TIMEZONE});
const minutes=(s:FocusSession)=>Math.max(0,Number(s.actual_minutes)||0);
export function OrbitFocusHistory({sessions}:{sessions:FocusSession[]}){
  const today=dateKey();
  const [chosen,setChosen]=useState<string|null>(null);
  const days=Array.from({length:7},(_,i)=>{
    const key=dateKey(shiftDate(civilDate(today),i-6));
    const rows=sessions.filter(s=>s.status==="completed"&&Number.isFinite(Date.parse(s.started_at))&&dateKey(new Date(s.started_at))===key).sort((a,b)=>a.started_at.localeCompare(b.started_at));
    return {key,rows,total:rows.reduce((sum,s)=>sum+minutes(s),0)};
  });
  const max=Math.max(1,...days.map(d=>d.total)),selected=days.find(d=>d.key===chosen)??days[6];
  return <section className="orbit-focus-history" aria-label="Histórico de foco dos últimos sete dias">
    <header><div><span className="eyebrow">Últimos 7 dias</span><h2>Ritmo de concentração</h2></div><div><strong>{days.reduce((sum,d)=>sum+d.total,0)}<small> min</small></strong><span>registrados</span></div></header>
    <div className="orbit-focus-week">{days.map(d=><button key={d.key} type="button" aria-label={d.key+", "+d.total+" minutos"} aria-pressed={selected.key===d.key} onClick={()=>setChosen(d.key)}><strong>{d.total}m</strong><div className="orbit-focus-column">{Array.from({length:10},(_,i)=><i key={i} data-lit={d.total/max*10>i}/>)}</div><small>{weekday.format(civilDate(d.key)).replace(".","")}</small><span>{d.key.slice(-2)}</span></button>)}</div>
    <div className="orbit-focus-tape"><header><Clock3 size={16}/><strong>{selected.key.slice(-2)}/{selected.key.slice(5,7)}</strong><span>{selected.rows.length} sessões concluídas · {selected.total} min</span></header>
      {selected.rows.length>0?<><div className="orbit-focus-tape-track" aria-hidden="true">{selected.rows.map(s=><i key={s.id} style={{flex:Math.max(1,minutes(s))}}/>)}</div><div className="orbit-focus-session-list">{selected.rows.map(s=><div key={s.id}><small>{clock.format(new Date(s.started_at))}</small><span>{s.label||"Sessão de foco"}</span><strong>{minutes(s)} min</strong></div>)}</div></>:<p className="muted">Nenhuma sessão concluída nos registros carregados para este dia.</p>}
    </div><small className="muted">Sessões agrupadas pelo dia de início, horário de Brasília. Segmentos do dia proporcionais à duração registrada, não à hora de início.</small>
  </section>;
}