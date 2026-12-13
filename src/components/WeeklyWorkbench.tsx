import { useMemo, useState } from "react";
import { CalendarClock, Orbit } from "lucide-react";
import { useNexus } from "../context/NexusContext";
import { buildWeeklyPlan } from "../lib/execution-plan";
import { APP_TIMEZONE, civilDate } from "../lib/dates";
import { navigate } from "../lib/router";
import { SurfaceCard } from "./SurfaceCard";
import { WorkspaceFeedback } from "./WorkspaceFeedback";

const clock = (date: Date) => date.toLocaleTimeString("pt-BR", {
  timeZone: APP_TIMEZONE, hour: "2-digit", minute: "2-digit",
});
const dayLabel = (key: string) => civilDate(key).toLocaleDateString("pt-BR", {
  timeZone: APP_TIMEZONE, weekday: "long", day: "numeric", month: "short",
});

export function WeeklyWorkbench({initialMinutes = 120}: {initialMinutes?: number}) {
  const {workspace, loading, error, refresh} = useNexus();
  const [minutes,setMinutes] = useState(initialMinutes);
  const [project,setProject] = useState("");
  const [now,setNow] = useState(() => new Date());
  const plan = useMemo(() => buildWeeklyPlan(workspace,minutes,project || undefined,now),
    [workspace,minutes,project,now]);
  if(loading) return <p role="status">Preparando os próximos sete dias…</p>;
  if(error) return <WorkspaceFeedback error={error} retry={refresh}/>;
  return (
    <SurfaceCard className="execution-workbench" tone="blue">
      <header className="execution-heading">
        <div><span className="eyebrow"><Orbit size={12}/> Planejamento conectado</span>
          <h2>Próximos sete dias</h2>
          <p>Distribuição sugerida, sem reservar horários ou alterar missões.</p></div>
        <span className="surface-chip">Sem IA</span>
      </header>
      <div className="execution-controls">
        <label>Limite diário de missões
          <select value={minutes} onChange={e=>{setMinutes(Number(e.target.value));setNow(new Date());}}>
            {[...new Set([15,30,45,60,90,120,180,240,initialMinutes])].sort((a,b)=>a-b).map(m=><option key={m} value={m}>{m} min</option>)}
          </select>
        </label>
        <label>Projeto
          <select value={project} onChange={e=>{setProject(e.target.value);setNow(new Date());}}>
            <option value="">Todos em execução</option>
            {workspace.projects.map(p=><option key={p.id} value={p.id}>{p.name} · {p.status}</option>)}
          </select>
        </label>
        <button className="secondary-button" onClick={()=>setNow(new Date())}>Recalcular</button>
      </div>
      <div className="execution-summary" aria-live="polite">
        <strong>{plan.plannedCount} missões · {plan.plannedMinutes} min planejados</strong>
        <span>{plan.deferred.length} sem encaixe · {plan.overdue.length} com prazo vencido</span>
        <small>Das 7h às 22h, com margem de 10 min ao redor de compromissos e entre missões. Somente dados carregados; não inclui Google não sincronizado.</small>
      </div>
      <div className="nex-readout">
        {plan.days.map(day=><section className="nex-readout-sector" key={day.key}>
          <header><CalendarClock size={17}/><h3>{dayLabel(day.key)}</h3><small>{day.plannedMinutes}/{plan.cap} min</small></header>
          <div className="execution-capacity">
            <div className="execution-capacity__heading"><strong>Tempo não bloqueado</strong><small>{day.capacity.freeMinutes} min · {day.capacity.busyMinutes} protegidos</small></div>
            <div className="execution-capacity__track" role="img" aria-label={day.capacity.freeMinutes + " minutos sem bloqueios"}>
              {[...day.capacity.free.map(b=>({...b,busy:false})),...day.capacity.busy.map(b=>({...b,busy:true}))].sort((a,b)=>a.start-b.start).map(b=><span key={b.start+":"+b.end} data-busy={b.busy} style={{flexGrow:b.end-b.start}}/>)}
            </div>
          </div>
          {day.steps.map(step=><article key={step.mission.id} className="nex-readout-record">
            <header className="nex-readout-record__header"><strong>{step.mission.title}</strong><span>{step.minutes} min{step.estimated?" (estimativa)":""}</span></header>
            <p>{clock(step.start)} · {clock(step.end)} · {step.mission.priority}</p>
          </article>)}
          {!day.steps.length&&<p className="muted">Nenhuma missão encaixada. O intervalo permanece sem reserva.</p>}
          <button className="secondary-button" onClick={()=>navigate("/calendario?date="+day.key)}>Consultar dia no calendário</button>
        </section>)}
        {plan.overdue.length>0&&<section className="nex-readout-sector"><header><h3>Prazos vencidos · revisar</h3></header>
          <p>Não entram automaticamente no plano. Revise os prazos antes de encaixar.</p>
          {plan.overdue.map(m=><article className="nex-readout-record" key={m.id}><strong>{m.title}</strong></article>)}
        </section>}
        {plan.deferred.length>0&&<section className="nex-readout-sector"><header><h3>Sem encaixe neste horizonte</h3></header>
          {plan.deferred.map(m=><article className="nex-readout-record" key={m.id}><strong>{m.title}</strong></article>)}
        </section>}
      </div>
    </SurfaceCard>
  );
}
