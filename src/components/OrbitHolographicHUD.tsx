import {useMemo} from "react";
import {Activity,ArrowUpRight,CalendarDays,Clock3,Inbox,Layers3,ShieldCheck,Target,Radio,X} from "lucide-react";
import {useNexus} from "../context/NexusContext";
import {useNex} from "../context/NexContext";
import {operationalBriefing} from "../lib/nex-local";
import {calendarCapacity} from "../lib/time-capacity";
import {occurrencesForDay,formatOccurrenceTime} from "../lib/routine-context";
import {civilDate,dateKey,shiftDate} from "../lib/dates";
type Props={sector:"telemetry"|"diagnostics";onClose:()=>void;minute:number;disabled:boolean;phase:string;run:(command:string)=>void;onSettings:()=>void};
const duration=(n:number)=>n<60?n+"m":Math.floor(n/60)+"h "+String(n%60).padStart(2,"0")+"m";
const phases=[["idle","Espera"],["listening","Escuta"],["thinking","Análise"],["acting","Execução"],["speaking","Resposta"]];
export function OrbitHolographicHUD({sector,onClose,minute,disabled,phase,run,onSettings}:Props){
 const {workspace,loading,error}=useNexus(),nex=useNex();
 const data=useMemo(()=>{
   const now=new Date(minute*60000),key=dateKey(now),b=operationalBriefing(workspace,now);
   const start=new Date(key+"T07:00:00-03:00"),end=new Date(key+"T22:00:00-03:00");
   const c=calendarCapacity(occurrencesForDay(workspace.calendarCommitments,civilDate(key)),start,end);
   const days=Array.from({length:7},(_,i)=>({key:dateKey(shiftDate(civilDate(key),i-6)),minutes:0}));
   for(const session of workspace.focusSessions){
     if(session.status!=="completed"||!Number.isFinite(Date.parse(session.started_at)))continue;
     const d=days.find(d=>d.key===dateKey(new Date(session.started_at)));
     if(d)d.minutes+=Math.max(0,Number(session.actual_minutes)||0);
   }
   return {b,c,days,start,end,checkin:workspace.checkin?.checkin_date===key?workspace.checkin:null};
 },[workspace,minute]);
 const ready=!loading&&!error, {b,c,days,start,end,checkin}=data;
 const max=Math.max(1,...days.map(d=>d.minutes)),occupied=Math.round(c.busyMinutes/Math.max(1,c.busyMinutes+c.freeMinutes)*100);
 const providers=nex.status?Object.entries(nex.status.providers):[];
 const labels:Record<string,string>={groq:"Groq",gemini:"Gemini",workers:"Workers AI"};
 return <>
 {sector==="telemetry"&&<aside id="orb-hud-telemetry" className="orbit-hud-bank orbit-hud-left orbit-emergent-instrument" aria-label="Telemetria do dia">
  <header className="orbit-hud-title"><span><Activity size={15}/> Telemetria diária</span><small>{ready?"DADOS LOCAIS":error?"INDISPONÍVEL":"CARREGANDO"}</small><button className="icon-button orbit-hud-close" aria-label="Recolher telemetria" onClick={onClose}><X size={15}/></button></header>
  {ready?<><section className="orbit-hud-segment">
    <div className="orbit-hud-label"><span>Ocupação da agenda</span><small>07h · 22h</small></div>
    <div className="orbit-hud-capacity"><svg viewBox="0 0 112 112" role="img" aria-label={occupied+"% do período ocupado"}><circle cx="56" cy="56" r="49" fill="none" stroke="currentColor" strokeOpacity=".28" strokeDasharray="1 5"/><circle cx="56" cy="56" r="39" fill="none" stroke="currentColor" strokeOpacity=".13" strokeWidth="8"/><circle cx="56" cy="56" r="39" fill="none" stroke="currentColor" strokeWidth="7" pathLength="100" strokeDasharray={occupied+" 100"} transform="rotate(-90 56 56)"/><circle cx="56" cy="56" r="30" fill="none" stroke="currentColor" strokeOpacity=".2"/></svg><div><strong>{occupied}%</strong><small>ocupado</small></div></div>
    <div className="orbit-hud-range" aria-label="Distribuição dos intervalos ocupados entre 7 e 22 horas">{c.busy.map((r,i)=><i key={i} style={{left:(r.start-start.getTime())/(end.getTime()-start.getTime())*100+"%",width:(r.end-r.start)/(end.getTime()-start.getTime())*100+"%"}}/>)}</div>
    <div className="orbit-hud-pair"><span>Ocupado <b>{duration(c.busyMinutes)}</b></span><span>Livre <b>{duration(c.freeMinutes)}</b></span></div>
    <small className="orbit-hud-note">Compromissos obrigatórios com horário. Intervalos sobrepostos unidos; não é previsão de disponibilidade.</small>
  </section>
  <section className="orbit-hud-segment"><div className="orbit-hud-label"><span>Foco concluído</span><strong>{b.focusMinutes} min</strong></div><div className="orbit-hud-focus" aria-label="Minutos de foco dos últimos sete dias">{days.map(d=><div key={d.key} title={d.key+": "+d.minutes+" min"}><span>{d.minutes}</span><div><i style={{height:d.minutes/max*100+"%"}}/></div><small>{d.key.slice(-2)}</small></div>)}</div><small className="orbit-hud-note">Últimos 7 dias · sessões concluídas pelo início</small></section>
  <section className="orbit-hud-segment orbit-hud-metrics">
   {([{label:"Agenda restante",value:b.events.length,Icon:CalendarDays,command:"O que tenho hoje?"},{label:"Prazos hoje",value:b.dueToday.length,Icon:Target,command:"Resumo operacional"},{label:"Inbox",value:b.inbox.length,Icon:Inbox,command:"Mostre caixa de entrada"},{label:"Projetos ativos",value:b.projects.length,Icon:Layers3,command:"Resumo operacional"}]).map(({label,value,Icon,command})=><button key={label} disabled={disabled} onClick={()=>run(command)}><Icon size={14}/><span>{label}</span><strong>{value}</strong><ArrowUpRight size={12}/></button>)}
   <div className="orbit-hud-checkin"><span>Check-in de hoje</span><strong>{checkin?.mood??"Sem humor registrado"}</strong>{checkin?.energy!=null&&<small>Energia registrada: {checkin.energy}</small>}</div>
  </section></>:<p role={error?"alert":"status"}>{error?"Contexto local indisponível.":"Carregando contexto local…"}</p>}
 </aside>}
 {sector==="diagnostics"&&<aside id="orb-hud-diagnostics" className="orbit-hud-bank orbit-hud-right orbit-emergent-instrument" aria-label="Diagnóstico e próxima decisão">
  <header className="orbit-hud-title"><span><Radio size={15}/> Diagnóstico</span><small>SESSÃO</small><button className="icon-button orbit-hud-close" aria-label="Recolher diagnóstico" onClick={onClose}><X size={15}/></button></header>
  <section className="orbit-hud-segment">
   <div className="orbit-hud-label"><span>Estado do núcleo</span><small>ATUAL</small></div>
   <div className="orbit-hud-phases">{phases.map(([id,label])=><div key={id} data-active={phase===id}><i/><span>{label}</span>{phase===id&&<small>Ativo</small>}</div>)}</div>
  </section>
  <section className="orbit-hud-segment"><div className="orbit-hud-label"><span><ShieldCheck size={14}/> Conexões</span><small>CONFIGURAÇÃO</small></div>
   <div className="orbit-hud-link"><i data-enabled="true"/><span>Motor local</span><b>Disponível</b></div>
   <div className="orbit-hud-link"><i data-enabled={!!nex.status?.google}/><span>Google</span><b>{!nex.status?"Não verificado":nex.status.google?"Autorizado":"Sem autorização"}</b></div>
   {providers.map(([name,enabled])=><div className="orbit-hud-link" key={name}><i data-enabled={enabled}/><span>{labels[name]??name}</span><b>{enabled?"Habilitado":"Desabilitado"}</b></div>)}
   {!nex.status&&<small className="orbit-hud-note">Provedores ainda não verificados.</small>}
   <small className="orbit-hud-note">Configuração, não teste de latência ou disponibilidade.</small>
   <div className="orbit-hud-pair"><span>IA <b>{nex.useAI?"Opcional":"Desligada"}</b></span><span>Contexto IA <b>{nex.share?"Autorizado":"Privado"}</b></span></div>
   <button className="orbit-hud-action" onClick={onSettings}>Conexões e ajustes <ArrowUpRight size={13}/></button>
  </section>
  <section className="orbit-hud-segment orbit-hud-decision"><div className="orbit-hud-label"><span><Target size={14}/> Próxima decisão</span><small>REGRAS LOCAIS</small></div>
   {ready?<><strong>{b.next?.title??"Nenhuma missão elegível"}</strong>{b.next&&<small>{b.next.priority} · {b.next.duration_minutes==null?"Sem duração registrada":b.next.duration_minutes+" min estimados"}</small>}<div className="orbit-hud-alerts"><span>{b.overdue.length} atrasadas</span><span>{b.blocked.length} bloqueadas</span></div>{b.events[0]&&<small>Próximo compromisso: {formatOccurrenceTime(b.events[0])} · {b.events[0].title}</small>}<button className="orbit-hud-action" disabled={disabled} onClick={()=>run("Qual é meu próximo passo?")}>Consultar sugestão <ArrowUpRight size={13}/></button></>:<small>Contexto indisponível.</small>}
  </section>
  <section className="orbit-hud-segment orbit-hud-window"><div className="orbit-hud-label"><span>Instrumentos abertos</span><strong>{nex.windows.length}/6</strong></div><div className="orbit-hud-slots" aria-hidden="true">{Array.from({length:6},(_,i)=><i key={i} data-on={i<nex.windows.length}/>)}</div><small className="orbit-hud-note">{nex.messages.length} mensagens na conversa atual</small></section>
 </aside>}
 </>;
}
