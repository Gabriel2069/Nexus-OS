import {useMemo,useState} from "react";
import {ChartNoAxesCombined,Clock3,Target} from "lucide-react";
import {useNexus} from "../context/NexusContext";
import {dateKey} from "../lib/dates";
import {observationReport,type ObservationRange} from "../lib/observation-report";
import {SurfaceCard} from "./SurfaceCard";
const minutes=(v:number)=>Math.round(v).toLocaleString("pt-BR")+" min";
const dateLabel=(v:string)=>v.slice(8,10)+"/"+v.slice(5,7);
const number=(v:number)=>v.toLocaleString("pt-BR",{maximumFractionDigits:1});
export function ObservationStudio(){
  const {workspace}=useNexus();
  const [range,setRange]=useState<ObservationRange>(7);
  const today=dateKey();
  const report=useMemo(()=>observationReport(workspace,range,today),[workspace,range,today]);
  const {current,previous}=report;
  const maximum=Math.max(1,...report.currentDays.map(d=>d.minutes),...report.previousDays.map(d=>d.minutes));
  const metrics=[
    {label:"Foco registrado",now:current.minutes,before:previous.minutes,format:minutes,partial:report.focusMayBePartial},
    {label:"Missões registradas como concluídas",now:current.missions,before:previous.missions,format:number,partial:report.activityMayBePartial},
    {label:"XP positivo registrado",now:current.xp,before:previous.xp,format:number,partial:report.activityMayBePartial},
  ];
  return <SurfaceCard eyebrow="Observatório · comparação" title="Ritmo entre períodos" tone="cyan" className="observation-studio">
    <p className="muted">Dois períodos consecutivos de mesma duração, encerrados antes de hoje. Indicadores dos registros carregados, não de toda a sua atividade.</p>
    <div className="view-switcher" aria-label="Períodos completos">{([7,14,28] as const).map(n=><button key={n} className={range===n?"active":""} aria-pressed={range===n} onClick={()=>setRange(n)}>{n} dias</button>)}</div>
    <div className="observation-periods"><span>Atual: {dateLabel(report.currentDays[0].key)} a {dateLabel(report.currentDays.at(-1)!.key)}</span><span>Anterior: {dateLabel(report.previousDays[0].key)} a {dateLabel(report.previousDays.at(-1)!.key)}</span></div>
    {(report.focusMayBePartial||report.activityMayBePartial)&&<p role="status">Cobertura possivelmente parcial: {report.focusMayBePartial?"limite de 120 sessões de foco atingido. ":""}{report.activityMayBePartial?"limite de 300 eventos atingido.":""} As diferenças podem refletir dados não carregados.</p>}
    {(report.invalidFocus>0||report.invalidActivity>0)&&<p role="status">Registros inválidos ignorados: {report.invalidFocus} foco · {report.invalidActivity} atividade.</p>}
    <div className="observation-metrics">{metrics.map(m=><article key={m.label}><span className="eyebrow">{m.label}</span><strong>{m.format(m.now)}</strong><small>Anterior: {m.format(m.before)}</small><span>{m.partial?"Comparação parcial":m.now===m.before?"Sem diferença registrada":(m.now>m.before?"+":"−")+m.format(Math.abs(m.now-m.before))}</span></article>)}</div>
    <section className="observation-panel">
      <h3><ChartNoAxesCombined size={17}/> Foco por dia relativo</h3>
      <p className="muted">Barras emparelhadas na mesma escala; vazio significa ausência de minutos registrados.</p>
      <div className="observation-plot" role="img" aria-label="Comparação de minutos de foco por dia dos dois períodos">
        {report.currentDays.map((day,i)=><div className="observation-day" key={day.key} title={dateLabel(day.key)+": "+minutes(day.minutes)+"; anterior: "+minutes(report.previousDays[i].minutes)}>
          <div className="observation-bars"><span data-period="previous" style={{height:report.previousDays[i].minutes/maximum*100+"%"}}/><span data-period="current" style={{height:day.minutes/maximum*100+"%"}}/></div>
          <small>{i+1}</small>
        </div>)}
      </div>
      <div className="observation-legend"><span data-period="current">Atual</span><span data-period="previous">Anterior</span><small>Escala máxima: {minutes(maximum)}</small></div>
      <details><summary>Valores por dia</summary><div className="observation-day-table">{report.currentDays.map((d,i)=><div key={d.key}><span>{dateLabel(d.key)} · {minutes(d.minutes)}</span><span>{dateLabel(report.previousDays[i].key)} · {minutes(report.previousDays[i].minutes)}</span></div>)}</div></details>
    </section>
    <div className="observation-detail">
      <section className="observation-panel"><h3><Clock3 size={17}/> Distribuição do foco</h3>
        {report.groups.map(g=><div className="observation-group" key={g.id}><span>{g.label}</span><strong>{minutes(g.minutes)}</strong><div className="observation-track"><i style={{width:current.minutes?g.minutes/current.minutes*100+"%":"0%"}}/></div><small>{g.sessions} sessões · {current.minutes?Math.round(g.minutes/current.minutes*100):0}% dos minutos registrados</small></div>)}
        {!report.groups.length&&<p className="muted">Nenhuma sessão concluída com duração válida.</p>}
        <p className="muted">Vínculos usam missões e projetos atualmente carregados. Não inferimos o projeto de uma missão ausente.</p>
      </section>
      <section className="observation-panel"><h3><Target size={17}/> Planejado e realizado</h3>
        {current.comparable>0?<><strong>{minutes(current.actualComparable)} realizados / {minutes(current.planned)} previstos</strong><p>{current.comparable} sessões concluídas com duração planejada válida · {number(current.actualComparable/current.planned*100)}% do tempo previsto</p></>:<p className="muted">Sem sessões comparáveis.</p>}
        <h3>Energia e foco</h3>
        <p>{current.energyDays} check-ins válidos · {current.focusDays} dias com foco registrado · {current.pairs} dias pareados.</p>
        <p>{current.energyFocus===null?"São necessários pelo menos sete dias pareados e variação nos dois indicadores.": "Correlação de Pearson: r = "+current.energyFocus.toFixed(2)+". Associação descritiva, não causalidade."}</p>
        <small className="muted">Apenas dias com energia e foco efetivamente registrados; ausência não é zero. Não é uma avaliação clínica.</small>
      </section>
    </div>
  </SurfaceCard>;
}
