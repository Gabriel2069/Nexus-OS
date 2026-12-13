import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Activity } from "lucide-react";
import { useNexus } from "../context/NexusContext";
import { civilDate, dateKey, shiftDate, APP_TIMEZONE } from "../lib/dates";
import { routineRhythm } from "../lib/routine-rhythm";
import { loadRoutineHistory } from "../lib/nexus-api";
import type { RoutineCompletion } from "../types/nexus";
import { SurfaceCard } from "./SurfaceCard";

const dayLabel = (key:string) => civilDate(key).toLocaleDateString("pt-BR", {
  timeZone:APP_TIMEZONE, day:"2-digit", month:"2-digit",
});
type History = {owner:string; day:string; rows:RoutineCompletion[]; partial:boolean};
export function RoutineRhythm() {
  const {workspace,userId} = useNexus();
  const today = dateKey();
  const [routine,setRoutine] = useState("");
  const [history,setHistory] = useState<History|null>(null);
  const [revision,setRevision] = useState(0);
  const [failure,setFailure] = useState("");
  const [pending,setPending] = useState(false);
  useEffect(()=>{
    setHistory(null);
    setFailure("");
    if(!userId) {setPending(false);return;}
    const control = new AbortController();
    setPending(true);
    loadRoutineHistory(userId,dateKey(shiftDate(civilDate(today),-27)),today,control.signal)
      .then(result=>{if(!control.signal.aborted)setHistory({...result,owner:userId,day:today});})
      .catch(()=>{if(!control.signal.aborted)setFailure("Não foi possível consultar o histórico.");})
      .finally(()=>{if(!control.signal.aborted)setPending(false);});
    return ()=>control.abort();
  },[userId,today,revision]);
  const valid = history?.owner === userId && history?.day === today ? history : null;
  const records = useMemo(()=>[
    ...(valid?.rows ?? []),
    ...workspace.routineCompletions.filter(row=>row.completion_date===today),
  ],[valid,workspace.routineCompletions,today]);
  const active = workspace.routines.filter(r=>r.is_active);
  const selection = active.some(r=>r.id===routine)?routine:"";
  const rhythm = routineRhythm(active,records,today,selection || undefined);
  const maximum=Math.max(1,...rhythm.days.map(d=>d.count));
  return (
    <SurfaceCard tone="green" eyebrow="Ritmo registrado" title="Constelação de constância" className="routine-rhythm">
      <div className="execution-controls">
        <label>Rotina
          <select value={selection} onChange={e=>setRoutine(e.target.value)}>
            <option value="">Todas as rotinas ativas</option>
            {active.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
        <button className="secondary-button" disabled={!userId || pending} onClick={()=>setRevision(n=>n+1)}>Atualizar histórico</button>
      </div>
      <div className="execution-summary">
        <strong>{rhythm.todayDone}/{rhythm.todayRequired} etapas essenciais hoje</strong>
        <span>{rhythm.todayOptionalDone}/{rhythm.todayOptional} opcionais registradas</span>
        {!rhythm.todayRequired&&<small>Nenhuma etapa essencial prevista para hoje.</small>}
      </div>
      {pending&&<p role="status">Consultando histórico de rotinas…</p>}
      {failure&&<p role="alert">{failure}</p>}
      {!userId&&<p className="muted">Entre na sua conta para consultar seu histórico. Nenhum dado histórico simulado.</p>}
      {valid&&<>
        <div className="execution-summary"><strong>{rhythm.activeDays} dias com registros · {rhythm.recorded} etapas registradas</strong><small>Últimos 28 dias, incluindo hoje · itens de rotinas atualmente ativas</small></div>
        <div className="rhythm-history-grid" aria-label="Registros de rotina por dia">
          {rhythm.days.map(day=><div key={day.key} className="rhythm-history-cell" data-active={day.count>0} style={{"--rhythm-intensity":Math.round(day.count/maximum*70+15)+"%"} as CSSProperties}>
            <span>{dayLabel(day.key)}</span><strong>{day.count || "·"}</strong>
            <span className="rhythm-history-caption">{day.count ? "etapas" : "sem registro"}</span>
          </div>)}
        </div>
        {valid.partial&&<p role="status">Consulta parcial: limite de 1.000 registros históricos. Os totais podem estar incompletos.</p>}
        <p className="muted"><Activity size={13} aria-hidden="true"/> Dias sem registro não significam falha. Não calculamos adesão histórica porque as rotinas e suas etapas podem ter mudado.</p>
      </>}
    </SurfaceCard>
  );
}
