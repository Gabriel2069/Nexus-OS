import type { NexusWorkspace, NexusMission } from "../types/nexus";
import { rankMissions } from "./decision-engine";
import { executionCandidates } from "./execution-plan";
import { dateKey } from "./dates";

/** Views over existing projects and missions, not a second progression ledger. */
export function campaignAtlas(w: NexusWorkspace, now = new Date()) {
  const active = w.missions.filter(m => !["Feita","Cancelada"].includes(m.status));
  const eligible = executionCandidates(w);
  const ranked = rankMissions(eligible, w.checkin?.checkin_date === dateKey(now) ? w.checkin : null, now).map(x=>x.mission);
  const priority = {Crítica:0,Alta:1,Média:2,Baixa:3};
  const campaigns = w.projects.filter(p=>["Ativo","Ideia","Em espera"].includes(p.status))
    .map(project=>{
      const linked = active.filter(m=>m.project_id===project.id);
      const progress = Number.isFinite(project.progress) ? Math.min(100,Math.max(0,project.progress)) : null;
      return {project,progress,linked,blocked:linked.filter(m=>m.status==="Bloqueada").length,
        next:ranked.find(m=>m.project_id===project.id)??null,
        bosses:linked.filter(m=>m.mission_type==="Boss").length};
    })
    .sort((a,b)=>(a.project.status==="Ativo"?0:1)-(b.project.status==="Ativo"?0:1) ||
      priority[a.project.priority]-priority[b.project.priority]);
  const challenges = active.filter(m=>m.mission_type==="Desafio"||m.mission_type==="Boss");
  const attributes=w.attributes.map(attribute=>({
    attribute,
    next:ranked.find(m=>m.attribute_id===attribute.id)??null,
    open:active.filter(m=>m.attribute_id===attribute.id).length,
  }));
  return {campaigns,challenges,attributes,eligibleIds:new Set(eligible.map(m=>m.id))};
}

/** Validate a challenge draft; existing mission creation owns persistence and rewards. */
export function challengeDraft(raw:{title:string;minutes:number;projectId:string;attributeId:string},w:NexusWorkspace) {
  const title=raw.title.trim();
  if(!title||title.length>200||!Number.isInteger(raw.minutes)||raw.minutes<5||raw.minutes>240) return null;
  if(raw.projectId&&!w.projects.some(p=>p.id===raw.projectId&&["Ativo","Ideia"].includes(p.status))) return null;
  if(raw.attributeId&&!w.attributes.some(a=>a.id===raw.attributeId)) return null;
  const options:Partial<NexusMission>={
    mission_type:"Desafio",status:"A fazer",duration_minutes:raw.minutes,
    project_id:raw.projectId||null,attribute_id:raw.attributeId||null,
    rank:"C",priority:"Média",xp_base:60,xp_bonus:0,coins_base:10,
  };
  return {title,options};
}
