import { civilDate, dateKey, shiftDate } from "./dates";
import type { NexusWorkspace } from "../types/nexus";
import { pearson } from "./decision-engine";

export type ObservationRange=7|14|28;
const validTime=(s:string)=>Number.isFinite(Date.parse(s));
const validMinutes=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const sum=(values:number[])=>values.reduce((a,b)=>a+b,0);
const unique=<T extends {id:string}>(rows:readonly T[])=>[...new Map(rows.map(r=>[r.id,r])).values()];

export function observationReport(w:NexusWorkspace,range:ObservationRange,today:string){
  const base=civilDate(today);
  const keys=Array.from({length:range*2},(_,i)=>dateKey(shiftDate(base,i-range*2)));
  const days=keys.map(key=>({key,minutes:0,planned:0,sessions:0,comparable:0,actualComparable:0,distractions:0,missions:0,xp:0,energy:null as number|null,focusRecorded:false,xpRecorded:false}));
  const map=new Map(days.map(d=>[d.key,d]));
  const sessions=unique(w.focusSessions);
  const events=unique(w.activity);
  const checks=unique(w.dailyCheckins);
  const missions=new Map(w.missions.map(m=>[m.id,m]));
  const projects=new Map(w.projects.map(p=>[p.id,p]));
  const groups=new Map<string,{id:string;label:string;minutes:number;sessions:number}>();
  let invalidFocus=0, invalidActivity=0;
  for(const s of sessions){
    if(s.status!=="completed")continue;
    if(!validTime(s.started_at)){invalidFocus++;continue;}
    const d=map.get(dateKey(new Date(s.started_at)));
    if(!d)continue;
    if(!validMinutes(s.actual_minutes)){invalidFocus++;continue;}
    d.focusRecorded=true;d.minutes+=s.actual_minutes;d.sessions++;
    if(validMinutes(s.planned_minutes)&&s.planned_minutes>0){
      d.planned+=s.planned_minutes;d.actualComparable+=s.actual_minutes;d.comparable++;
    }
    if(validMinutes(s.distraction_count))d.distractions+=s.distraction_count;
    if(d.key>=keys[range]){
      const m=s.mission_id?missions.get(s.mission_id):null;
      const p=m?.project_id?projects.get(m.project_id):null;
      const id=p?"project:"+p.id:!s.mission_id?"unlinked":!m?"missingMission":!m.project_id?"noProject":"missingProject";
      const label=p?.name??(id==="unlinked"?"Sem missão vinculada":id==="missingMission"?"Missão não carregada":id==="noProject"?"Missão sem projeto":"Projeto não carregado");
      const group=groups.get(id)??{id,label,minutes:0,sessions:0};
      group.minutes+=s.actual_minutes;group.sessions++;groups.set(id,group);
    }
  }
  for(const e of events){
    if(!validTime(e.created_at)){invalidActivity++;continue;}
    const d=map.get(dateKey(new Date(e.created_at)));if(!d)continue;
    if(typeof e.xp_delta==="number"&&Number.isFinite(e.xp_delta)){
      d.xpRecorded=true;d.xp+=Math.max(0,e.xp_delta);
    }else invalidActivity++;
    if(e.event_type==="mission.completed")d.missions++;
  }
  // Check-ins are one per civil date. Never invent values for absent check-ins.
  for(const c of checks){
    const d=map.get(c.checkin_date);
    if(d&&typeof c.energy==="number"&&Number.isFinite(c.energy)&&c.energy>=1&&c.energy<=10)d.energy=c.energy;
  }
  function summarize(rows:typeof days){
    const paired=rows.filter(d=>d.energy!==null&&d.focusRecorded).map(d=>[d.energy!,d.minutes] as [number,number]);
    const energy=rows.flatMap(d=>d.energy===null?[]:[d.energy]);
    const planned=sum(rows.map(d=>d.planned)), actualComparable=sum(rows.map(d=>d.actualComparable));
    return {minutes:sum(rows.map(d=>d.minutes)),sessions:sum(rows.map(d=>d.sessions)),planned,actualComparable,
      comparable:sum(rows.map(d=>d.comparable)),missions:sum(rows.map(d=>d.missions)),xp:sum(rows.map(d=>d.xp)),
      focusDays:rows.filter(d=>d.focusRecorded).length,energyDays:energy.length,
      meanEnergy:energy.length?sum(energy)/energy.length:null,
      pairs:paired.length,energyFocus:paired.length>=7?pearson(paired):null};
  }
  const currentDays=days.slice(range),previousDays=days.slice(0,range);
  return {current:summarize(currentDays),previous:summarize(previousDays),currentDays,previousDays,
    groups:[...groups.values()].sort((a,b)=>b.minutes-a.minutes||a.label.localeCompare(b.label,"pt-BR")),
    focusMayBePartial:w.focusSessions.length>=120,activityMayBePartial:w.activity.length>=300,
    invalidFocus,invalidActivity};
}
