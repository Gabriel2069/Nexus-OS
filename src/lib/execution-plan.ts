import { civilDate, dateKey, shiftDate } from "./dates";
import { getReadiness, rankMissions } from "./decision-engine";
import { normalizeSearch } from "./navigation-state";
import { occurrencesForDay } from "./routine-context";
import { capacityBetween, tasksWithinBudget } from "./time-capacity";
import type {
  NexusMission,
  NexusProject,
  NexusWorkspace,
} from "../types/nexus";

export function executable(m: NexusMission) {
  return ["A fazer", "Em andamento"].includes(m.status);
}
/** Shared eligibility for planning and N.E.X recommendations. Unknown/paused projects are not executable. */
export function executionCandidates(w: NexusWorkspace, projectId?: string) {
  const projects = new Map(w.projects.map(p => [p.id, p]));
  return w.missions.filter(m => executable(m) && (!projectId || m.project_id === projectId) && (!m.project_id || ["Ativo", "Ideia"].includes(projects.get(m.project_id)?.status ?? "")));
}
export function missionMinutes(m: NexusMission) {
  return m.duration_minutes && m.duration_minutes > 0 ? m.duration_minutes : 45;
}
export function projectSummary(
  project: NexusProject,
  w: NexusWorkspace,
  now = new Date(),
) {
  const missions = w.missions.filter((m) => m.project_id === project.id);
  const open = missions.filter(
    (m) => !["Feita", "Cancelada"].includes(m.status),
  );
  const checkin = w.checkin?.checkin_date === dateKey(now) ? w.checkin : null;
  return {
    missions,
    open,
    done: missions.filter((m) => m.status === "Feita").length,
    blocked: open.filter((m) => m.status === "Bloqueada").length,
    next: ["Ativo", "Ideia"].includes(project.status)
      ? (rankMissions(open, checkin, now)[0]?.mission ?? null)
      : null,
    focusMinutes: w.focusSessions
      .filter(
        (s) =>
          s.status === "completed" &&
          s.mission_id &&
          missions.some((m) => m.id === s.mission_id),
      )
      .reduce((sum, s) => sum + Math.max(0, s.actual_minutes ?? 0), 0),
  };
}
export function filterMissions(
  missions: NexusMission[],
  options: {
    query?: string;
    project?: string;
    status?: string;
    deadline?: string;
    minutes?: number;
  },
  now = new Date(),
) {
  const terms = normalizeSearch(options.query ?? "")
      .split(/\s+/)
      .filter(Boolean),
    today = dateKey(now);
  return missions.filter((m) => {
    const due =
      m.due_at && Number.isFinite(Date.parse(m.due_at))
        ? dateKey(new Date(m.due_at))
        : null;
    return (
      terms.every((term) =>
        normalizeSearch(`${m.title} ${m.notes ?? ""}`).includes(term),
      ) &&
      (!options.project ||
        (options.project === "none"
          ? !m.project_id
          : m.project_id === options.project)) &&
      (!options.status || m.status === options.status) &&
      (!options.minutes || missionMinutes(m) <= options.minutes) &&
      (!options.deadline ||
        (options.deadline === "today" && due === today) ||
        (options.deadline === "overdue" &&
          !!due &&
          due < today &&
          executable(m)) ||
        (options.deadline === "none" && !due))
    );
  });
}
export function buildExecutionPlan(
  w: NexusWorkspace,
  requestedMinutes = 45,
  projectId?: string,
  now = new Date(),
  policy: "fit" | "ordered" = "fit",
  externalBlockers: {title:string;start:Date;end:Date;source:string}[] = [],
) {
  const requested = Number.isFinite(requestedMinutes)
    ? Math.max(15, Math.min(240, Math.floor(requestedMinutes)))
    : 45;
  const key = dateKey(now),
    day = civilDate(key);
  const blockers = occurrencesForDay(w.calendarCommitments, day)
    .filter(
      (e) =>
        !e.isOptional &&
        e.end > now &&
        e.end.getTime() > e.start.getTime() &&
        e.end.getTime() - e.start.getTime() < 20 * 3600000,
    )
    .map((e) => ({
      title: e.title,
      start: e.start,
      end: e.end,
      source: "Calendário",
    }));
  for (const s of w.academicSchedule) {
    if (
      s.weekday !== day.getUTCDay() ||
      !s.end_time ||
      !/^\d\d:\d\d(?::\d\d)?$/.test(s.start_time) ||
      !/^\d\d:\d\d(?::\d\d)?$/.test(s.end_time)
    )
      continue;
    const start = new Date(`${key}T${s.start_time.slice(0, 5)}:00-03:00`),
      end = new Date(`${key}T${s.end_time.slice(0, 5)}:00-03:00`);
    if (Number.isFinite(start.getTime()) && end > start && end > now)
      blockers.push({ title: s.subject, start, end, source: "Estudos" });
  }
  blockers.push(...externalBlockers.filter(b=>Number.isFinite(b.start.getTime())&&Number.isFinite(b.end.getTime())&&b.end>b.start&&b.end>now));
  blockers.sort((a, b) => a.start.getTime() - b.start.getTime());
  const blocker = blockers.find((e) => e.end > now) ?? null;
  const midnight = new Date(`${dateKey(shiftDate(day, 1))}T00:00:00-03:00`);
  const available = Math.max(
    0,
    Math.min(
      requested,
      Math.floor(
        ((blocker?.start.getTime() ?? midnight.getTime()) - now.getTime()) /
          60000,
      ),
      Math.floor((midnight.getTime() - now.getTime()) / 60000),
    ),
  );
  const capacity = capacityBetween(blockers.map(b => ({ start: b.start.getTime(), end: b.end.getTime() })), now.getTime(), midnight.getTime());
  const currentCheckin = w.checkin?.checkin_date === key ? w.checkin : null;
  const projects = new Map(w.projects.map((p) => [p.id, p]));
  const candidates = executionCandidates(w, projectId);
  const ranked = rankMissions(candidates, currentCheckin, now);
  const ordered = tasksWithinBudget(ranked, available, ({ mission }) => missionMinutes(mission));
  const queue = policy === "ordered" ? ordered.within : ranked;
  let used = 0;
  const steps = queue
    .flatMap(({ mission }) => {
      const minutes = missionMinutes(mission);
      if (used + minutes > available) return [];
      const start = new Date(now.getTime() + used * 60000);
      used += minutes;
      return [
        {
          mission,
          minutes,
          estimated: !mission.duration_minutes,
          project: mission.project_id
            ? projects.get(mission.project_id)
            : undefined,
          start,
          end: new Date(now.getTime() + used * 60000),
          reason:
            mission.due_at &&
            Number.isFinite(Date.parse(mission.due_at)) &&
            dateKey(new Date(mission.due_at)) <= key
              ? "Prazo merece atenção"
              : mission.status === "Em andamento"
                ? "Retomar o que já começou"
                : `Prioridade ${mission.priority.toLowerCase()}`,
        },
      ];
    })
    .slice(0, 5);
  // The cap is part of the plan: do not charge time for entries not displayed.
  const plannedMinutes = steps.reduce((sum, s) => sum + s.minutes, 0);
  const selectedIds = new Set(steps.map(s => s.mission.id));
  const deferred = ranked.filter(({ mission }) => !selectedIds.has(mission.id)).map(({ mission }) => mission);
  return {
    capacity,
    policy,
    deferred,
    requested,
    available,
    plannedMinutes,
    remaining: available - plannedMinutes,
    steps,
    blocker,
    readiness: getReadiness(currentCheckin),
    candidateCount: candidates.length,
    inbox: w.missions.filter((m) => m.status === "Inbox").length,
    blocked: w.missions.filter(
      (m) =>
        m.status === "Bloqueada" && (!projectId || m.project_id === projectId),
    ).length,
    undirected: w.projects.filter(
      (p) => p.status === "Ativo" && !p.next_action?.trim(),
    ).length,
    generatedAt: now,
  };
}

/** Seven civil days, bounded local scheduling. No writes, AI or inferred availability
 * from external calendars. A25 reuses the A12 interval union (Super Productivity).
 * Fixed window 07:00–22:00, ten-minute transition margins, daily execution cap.
 */
export function buildWeeklyPlan(
  w: NexusWorkspace,
  dailyMinutes = 120,
  projectId?: string,
  now = new Date(),
) {
  const cap = Number.isFinite(dailyMinutes)
    ? Math.max(15, Math.min(240, Math.floor(dailyMinutes))) : 120;
  const today = dateKey(now);
  const minute = 60_000, transition = 10 * minute;
  const at = (key: string, time: string) => new Date(key + "T" + time + ":00-03:00").getTime();
  const candidates = executionCandidates(w, projectId);
  const ranked = rankMissions(candidates, w.checkin?.checkin_date === today ? w.checkin : null, now);
  const dueTime = (m: NexusMission) => m.due_at ? Date.parse(m.due_at) : Infinity;
  const overdue = ranked.filter(({mission}) => dueTime(mission) <= now.getTime()).map(({mission}) => mission);
  const remaining = ranked.filter(({mission}) => dueTime(mission) > now.getTime())
    .sort((a,b) => {
      const aDue = dueTime(a.mission), bDue = dueTime(b.mission);
      const aNear = aDue < now.getTime() + 7 * 86400000;
      const bNear = bDue < now.getTime() + 7 * 86400000;
      return aNear !== bNear ? (aNear ? -1 : 1) :
        aNear && aDue !== bDue ? aDue - bDue : b.score - a.score;
    }).map(({mission}) => mission);
  const days = Array.from({length:7}, (_, index) => {
    const day = shiftDate(civilDate(today), index);
    const key = dateKey(day);
    const start = Math.max(at(key, "07:00"), Math.ceil(now.getTime()/minute)*minute);
    const end = at(key, "22:00");
    const events = occurrencesForDay(w.calendarCommitments, day);
    const blockers = events.filter(e => !e.isOptional && Number.isFinite(e.start.getTime()) &&
      Number.isFinite(e.end.getTime()) && e.end > e.start)
      .map(e => ({start:e.start.getTime()-transition,end:e.end.getTime()+transition}));
    // Long commitments block this proposal conservatively, unlike the calendar overview.
    for (const s of w.academicSchedule) {
      if (s.weekday !== day.getUTCDay() || !s.end_time ||
          !/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(s.start_time) ||
          !/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(s.end_time)) continue;
      const a = at(key,s.start_time.slice(0,5)), b = at(key,s.end_time.slice(0,5));
      if (b>a) blockers.push({start:a-transition,end:b+transition});
    }
    const capacity = capacityBetween(blockers,start,end);
    const steps: {mission:NexusMission;start:Date;end:Date;minutes:number;estimated:boolean}[] = [];
    let used=0;
    for (const gap of capacity.free) {
      let cursor=Math.ceil(gap.start/minute)*minute;
      while (cursor<gap.end && used<cap) {
        const index = remaining.findIndex(m => {
          const duration = missionMinutes(m);
          return Number.isInteger(duration) && duration>0 && duration<=cap-used &&
            cursor+duration*minute<=gap.end && cursor+duration*minute<=dueTime(m);
        });
        if(index<0) break;
        const [mission]=remaining.splice(index,1);
        const minutes=missionMinutes(mission);
        const finish=cursor+minutes*minute;
        steps.push({mission,start:new Date(cursor),end:new Date(finish),minutes,estimated:!mission.duration_minutes});
        used+=minutes;
        cursor=finish+transition;
      }
    }
    return {key,capacity,steps,plannedMinutes:used};
  });
  const excludedIds = new Set([...overdue,...remaining,...days.flatMap(d=>d.steps.map(s=>s.mission))].map(m=>m.id));
  const invalid = candidates.filter(m=>!excludedIds.has(m.id));
  return {days,cap,overdue,deferred:[...remaining,...invalid],
    plannedMinutes:days.reduce((sum,d)=>sum+d.plannedMinutes,0),
    plannedCount:days.reduce((sum,d)=>sum+d.steps.length,0),
    candidateCount:candidates.length};
}
