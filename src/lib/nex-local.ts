import { parseGoogleIntent, type GoogleIntent } from "./nex-google-command";
import { memoryModule } from "./nex-memory";
import { projectSummary, executionCandidates } from "./execution-plan";
import {
  localNexCommand,
  operation as validatedOperation,
  operationBatch,
  nexAreas,
  type NexArea,
  type NexOperation,
} from "./nex-tools";
import { civilDate, dateKey, shiftDate, APP_TIMEZONE } from "./dates";
import { occurrencesForDay, formatOccurrenceTime } from "./routine-context";
import { rankMissions } from "./decision-engine";
import type { NexusWorkspace } from "../types/nexus.ts";

export type LocalView =
  | "blocked"
  | "undirected"
  | "routinesToday"
  | "studiesToday"
  | "focusToday";
export type LocalIntent = GoogleIntent
  | { kind: "navigate"; area: NexArea }
  | { kind: "read"; area: NexArea }
  | { kind: "plan"; minutes: number }
  | { kind: "weeklyPlan"; minutes: number }
  | { kind: "project"; title: string }
  | { kind: "projectPlan"; title: string }
  | { kind: "prepareFocus"; minutes: number }
  | { kind: "capabilities" }
  | { kind: "operationHistory" }
  | { kind: "memorySearch"; query: string; module: NexArea | "all" }
  | { kind:"googlePlan"; minutes:number }
  | { kind: "workflow"; operations: NexOperation[] }
  | { kind: "view"; view: LocalView }
  | {
      kind: "missionStatus";
      title: string;
      status: "A fazer" | "Em andamento" | "Bloqueada";
    }
  | { kind: "agenda"; offset: number }
  | { kind: "google"; service: "calendar" | "tasks" | "drive" }
  | { kind: "proposal"; target: "mission" | "inbox"; title: string }
  | { kind: "operation"; operation: NexOperation }
  | { kind: "complete"; title: string }
  | {
      kind: "search";
      query: string;
      area?: "missoes" | "projetos" | "rotinas" | "estudos";
    }
  | { kind: "overdue" }
  | { kind: "windows"; visible: boolean }
  | { kind: "help" | "greeting" | "time" | "next" | "stop" | "briefing" };
const norm = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[.!?]+$/, "");
export const localExamples = [
  "Resumo operacional",
  "O que tenho hoje?",
  "Agenda de amanhã",
  "Qual é meu próximo passo?",
  "Mostre projetos",
  "Agenda Google",
  "Agenda Google hoje",
  "Planejar com agenda Google",
  "Planejar com Google por 60 minutos",
  "Agenda Google amanhã",
  "Agenda Google esta semana",
  "Central Google",
  "Abra Gmail",
  "Abra Google Drive",
  "Buscar Drive: NexOS",
  "Buscar Gmail: confirmação",
  "Ler documento: https://docs.google.com/document/d/ID/edit",
  "Tarefas Google",
  "Arquivos Google",
  "Criar missão: Revisar física",
  "Capturar: Uma ideia",
  "Criar projeto: Novo projeto",
  "Criar tarefa Google: Revisar redação",
  "Buscar: física",
  "Buscar projetos: NexOS",
  "Missões atrasadas",
  "Recolher janelas",
  "Restaurar janelas",
  "Tenho 25 minutos",
  "Plano do dia",
  "Planejar minha semana",
  "Planejar semana com 90 minutos por dia",
  "Preparar foco de 25 minutos",
  "Planejar projeto: NexOS",
  "Estado do sistema",
  "Histórico de operações",
  "Guardar memória: Preferência de estudo",
  "Guardar memória de Estudos: Preferência de revisão",
  "Listar memórias",
  "Buscar memória: revisão",
  "Memórias de Estudos",
  "Revisão semanal: Balanço da semana",
  "Criar documento Google: Notas",
  "Criar planilha Google: Controle",
  "Criar apresentação Google: Projeto",
  "Resumo do projeto: NexOS",
  "Missões bloqueadas",
  "Rotinas de hoje",
  "Estudos de hoje",
  "Resumo do foco",
  "Iniciar missão: Revisar física",
];

/** Exact bounded grammar. Quoted payloads are data, never a second command. */
export function parseLocalIntent(raw: string): LocalIntent | null {
  if (!raw.trim() || raw.length > 1200) return null;
  raw=raw.trim().replace(/^n\.?e\.?x\.?[, ]+/i,"");
  const workflow=/^preparar sequ[eê]ncia\s*:\s*(.+)$/i.exec(raw);
  if(workflow){
    const parts=workflow[1].split("|").map(p=>p.trim());
    if(parts.length<2||parts.length>3||parts.some(p=>!p||/^preparar sequ[eê]ncia/i.test(p)))return null;
    const operations=operationBatch(parts.map(p=>{const intent=parseLocalIntent(p);return intent?.kind==="operation"?intent.operation:null;}));
    return operations?{kind:"workflow",operations}:null;
  }
  const value = norm(raw),
    nav = localNexCommand(raw);
  if (nav) return nav;
  const external = parseGoogleIntent(raw);
  if (external) return external;
  if(value==="planejar com agenda google")return {kind:"googlePlan",minutes:45};
  const googlePlan=/^planejar com google por (\d{1,3}) (?:min|minutos)$/.exec(value);
  if(googlePlan){const minutes=Number(googlePlan[1]);return minutes>=15&&minutes<=240?{kind:"googlePlan",minutes}:null;}
  if (/^(historico de operacoes|recibos do nex|acoes executadas)$/.test(value)) return {kind:"operationHistory"};
  if (/^(estado do sistema|diagnostico do nex|conexoes do nex)$/.test(value)) return {kind:"capabilities"};
  const focus=/^(?:preparar foco de|foco por|foco de)\s+(\d{1,3}) (?:min|minutos)$/.exec(value);
  if(focus){const minutes=Number(focus[1]);return minutes>=5&&minutes<=240?{kind:"prepareFocus",minutes}:null;}
  const projectPlan=/^planejar projeto\s*:\s*(.+)$/i.exec(raw);
  if(projectPlan)return projectPlan[1].trim().length<=200?{kind:"projectPlan",title:projectPlan[1].trim()}:null;
  if (/^(listar memorias|mostrar memorias|minhas memorias)$/.test(value))
    return { kind: "memorySearch", query: "", module: "all" };
  const memorySearch = /^buscar mem[oó]rias?\s*:\s*(.+)$/i.exec(raw);
  if (memorySearch) {
    const query = memorySearch[1].trim();
    return query.length >= 2 && query.length <= 100
      ? { kind: "memorySearch", query, module: "all" } : null;
  }
  const scopedList = /^mem[oó]rias de (.+)$/i.exec(raw);
  if (scopedList) {
    const module = memoryModule(scopedList[1]);
    return module ? { kind: "memorySearch", query: "", module } : null;
  }
  const scopedSave = /^guardar mem[oó]ria de ([^:]+)\s*:\s*(.+)$/i.exec(raw);
  if (scopedSave) {
    const module = memoryModule(scopedSave[1]);
    const op = module && validatedOperation({kind:"memory.save",payload:{module,content:scopedSave[2]}});
    return op ? {kind:"operation",operation:op} : null;
  }
  const memory=/^(?:guardar mem[oó]ria|lembrar|revis[aã]o semanal)\s*:\s*(.+)$/i.exec(raw);
  if(memory){
    const op=validatedOperation(value.startsWith("revisao semanal")?{kind:"review.save",payload:{note:memory[1]}}:{kind:"memory.save",payload:{module:"geral",content:memory[1]}});
    return op?{kind:"operation",operation:op}:null;
  }
  const checkin=/^check-?in\s*:\s*energia\s*(\d{1,2})\s*,\s*foco\s*(\d{1,2})$/i.exec(raw);
  if(checkin){const op=validatedOperation({kind:"checkin.save",payload:{energy:Number(checkin[1]),focus:Number(checkin[2])}});return op?{kind:"operation",operation:op}:null;}

  if (/^(resumo operacional|briefing|briefing do dia|situacao do dia|painel operacional)$/.test(value))
    return { kind: "briefing" };
  if (/^(plano da semana|planejar minha semana|planejar semana|organizar minha semana)$/.test(value))
    return { kind: "weeklyPlan", minutes: 120 };
  const weekly = /^planejar semana com (\d{1,3}) (?:min|minutos) por dia$/.exec(value);
  if (weekly) {
    const minutes = Number(weekly[1]);
    return minutes >= 15 && minutes <= 240 ? {kind:"weeklyPlan",minutes} : null;
  }
  if (/^(plano do dia|planejar execucao|planejar meu dia)$/.test(value))
    return { kind: "plan", minutes: 45 };
  const budget = value.match(
    /^(?:tenho|planejar:)\s*(\d{1,3}) (?:min|minutos)$/,
  );
  if (budget) {
    const minutes = Number(budget[1]);
    return minutes >= 15 && minutes <= 240 ? { kind: "plan", minutes } : null;
  }
  const views: Record<string, LocalView> = {
    "missoes bloqueadas": "blocked",
    "projetos sem proxima acao": "undirected",
    "rotinas de hoje": "routinesToday",
    "estudos de hoje": "studiesToday",
    "resumo do foco": "focusToday",
  };
  if (Object.hasOwn(views, value)) return { kind: "view", view: views[value] };
  const dossier = raw
    .trim()
    .match(
      /^(?:resumo do projeto|resumir projeto|detalhes do projeto)\s*:\s*(.+)$/i,
    );
  if (dossier)
    return dossier[1].trim().length <= 200
      ? { kind: "project", title: dossier[1].trim() }
      : null;
  const state = raw
    .trim()
    .match(/^(iniciar|bloquear|retomar) miss[aã]o\s*:\s*(.+)$/i);
  if (state)
    return state[2].trim().length <= 200
      ? {
          kind: "missionStatus",
          title: state[2].trim(),
          status:
            state[1].toLowerCase() === "iniciar"
              ? "Em andamento"
              : state[1].toLowerCase() === "bloquear"
                ? "Bloqueada"
                : "A fazer",
        }
      : null;
  if (/^(recolher|minimizar) janelas$/.test(value))
    return { kind: "windows", visible: false };
  if (/^(restaurar|mostrar) janelas$/.test(value))
    return { kind: "windows", visible: true };
  if (/^(missoes atrasadas|o que esta atrasado|prazos vencidos)$/.test(value))
    return { kind: "overdue" };
  const search = raw
    .trim()
    .match(/^buscar(?: (miss[oõ]es|projetos|rotinas|estudos))?\s*:\s*(.+)$/i);
  if (search) {
    const query = search[2].trim();
    if (query.length < 2 || query.length > 100) return null;
    const areas = {
      missoes: "missoes",
      projetos: "projetos",
      rotinas: "rotinas",
      estudos: "estudos",
    } as const;
    const area = search[1]
      ? areas[norm(search[1]) as keyof typeof areas]
      : undefined;
    return { kind: "search", query, ...(area ? { area } : {}) };
  }
  if (
    /^(oi|ola|bom dia|boa tarde|boa noite|obrigado|obrigada|tudo bem)$/.test(
      value,
    )
  )
    return { kind: "greeting" };
  if (
    /^(ajuda|comandos|o que voce faz|o que posso pedir|quero capturar uma ideia)$/.test(
      value,
    )
  )
    return { kind: "help" };
  if (
    /^(que horas sao|qual a hora|hora|data de hoje|que dia e hoje)$/.test(value)
  )
    return { kind: "time" };
  if (
    /^(qual e meu proximo passo|proximo passo|o que fazer agora)$/.test(value)
  )
    return { kind: "next" };
  if (
    /^(agenda( de)?|o que tenho|meu dia|resumo( de)?|planejar|ajude a planejar meu dia)( (para )?(hoje|amanha))?$/.test(
      value,
    )
  )
    return { kind: "agenda", offset: value.includes("amanha") ? 1 : 0 };
  const google = value.match(
    /^(?:mostre |consultar |ver )?(agenda|calendario|tarefas|arquivos|drive)(?: do)? google$/,
  );
  if (google)
    return {
      kind: "google",
      service: /agenda|calendario/.test(google[1])
        ? "calendar"
        : google[1] === "tarefas"
          ? "tasks"
          : "drive",
    };
  const view = value.replace(
    /^(mostre|mostrar|ver|listar|consulte|consultar) (meus? |minhas? |o |a |os |as )?/,
    "",
  );
  const area = Object.entries(nexAreas).find(
    ([, e]) => norm(e.label) === view,
  )?.[0] as NexArea | undefined;
  if (area) return { kind: "read", area };
  const match = raw
    .trim()
    .match(
      /^(criar miss[aã]o|capturar|criar projeto|criar tarefa google|criar documento google|criar planilha google|criar apresenta[cç][aã]o google|concluir miss[aã]o)\s*:\s*(.+)$/i,
    );
  if (!match || match[2].trim().length > 200) return null;
  const verb = norm(match[1]),
    title = match[2].trim();
  if (verb === "criar missao" || verb === "capturar")
    return {
      kind: "proposal",
      target: verb === "capturar" ? "inbox" : "mission",
      title,
    };
  if (verb === "concluir missao") return { kind: "complete", title };
  const kinds = {
    "criar projeto": "project.create",
    "criar tarefa google": "google.task.create",
    "criar documento google": "google.docs.create",
    "criar planilha google": "google.sheets.create",
    "criar apresentacao google": "google.slides.create",
  } as const;
  const kind = kinds[verb as keyof typeof kinds];
  return kind
    ? {
        kind: "operation",
        operation: {
          kind,
          payload: { [kind === "project.create" ? "name" : "title"]: title },
        },
      }
    : null;
}

export function localReadout(area: NexArea, w: NexusWorkspace) {
  const open = w.missions.filter(
    (m) => !["Feita", "Cancelada"].includes(m.status),
  );
  const map: Partial<Record<NexArea, unknown[]>> = {
    missoes: open,
    inbox: open.filter((m) => m.status === "Inbox"),
    projetos: w.projects,
    hoje: w.dailyCheckins.filter((c) => c.checkin_date === dateKey()),
    estudos: w.academicSchedule,
    rotinas: w.routines,
    calendario: w.calendarCommitments,
    foco: w.focusSessions,
    revisao: w.weeklyReviews,
    historico: w.activity,
    life: w.attributes,
    metas: w.projects,
    planejamento: w.projects,
    biblioteca: w.weeklyReviews,
  };
  return map[area]
    ? {
        module: area,
        records: map[area]!.slice(0, 40),
        local: true,
        limited: true,
      }
    : null;
}
export function dayReadout(
  w: NexusWorkspace,
  offset: number,
  now = new Date(),
) {
  const day = shiftDate(civilDate(dateKey(now)), offset),
    key = dateKey(day);
  const events = occurrencesForDay(w.calendarCommitments, day);
  const missions = w.missions.filter(
    (m) =>
      m.due_at &&
      dateKey(new Date(m.due_at)) === key &&
      !["Feita", "Cancelada", "Inbox"].includes(m.status),
  );
  return {
    title: `Agenda · ${key}`,
    reply: `${offset ? "Amanhã" : "Hoje"}, há ${events.length} compromisso(s) e ${missions.length} missão(ões) com prazo nos dados carregados.`,
    data: {
      local: true,
      limited: true,
      sectors: [
        {
          module: "calendario",
          records: events.map((e) => ({
            title: e.title,
            note: formatOccurrenceTime(e),
          })),
        },
        { module: "missoes", records: missions },
      ],
    },
  };
}
/** Snapshot of loaded, owner-scoped records; not an exhaustive remote query. */
export function operationalBriefing(w: NexusWorkspace, now = new Date()) {
  const key = dateKey(now);
  const day = civilDate(key);
  const active = w.missions.filter((m) => ["A fazer", "Em andamento"].includes(m.status));
  const overdue = active.filter((m) => m.due_at && Number.isFinite(Date.parse(m.due_at)) && dateKey(new Date(m.due_at)) < key);
  const dueToday = active.filter((m) => m.due_at && Number.isFinite(Date.parse(m.due_at)) && dateKey(new Date(m.due_at)) === key);
  const blocked = w.missions.filter((m) => m.status === "Bloqueada");
  const inbox = w.missions.filter((m) => m.status === "Inbox");
  const projects = w.projects.filter((p) => p.status === "Ativo");
  const undirected = projects.filter((p) => !p.next_action?.trim());
  const events = occurrencesForDay(w.calendarCommitments, day).filter((e) => e.end > now);
  const next = rankMissions(executionCandidates(w), w.checkin?.checkin_date === key ? w.checkin : null, now)[0]?.mission ?? null;
  const focusMinutes = w.focusSessions.filter((f) => f.status === "completed" &&
    Number.isFinite(Date.parse(f.started_at)) && dateKey(new Date(f.started_at)) === key)
    .reduce((sum, f) => sum + Math.max(0, f.actual_minutes ?? 0), 0);
  const journey = w.journey?.journey_date === key ? w.journey : null;
  return { key, active, overdue, dueToday, blocked, inbox, projects, undirected,
    events, next, focusMinutes, journey };
}
export function briefingReadout(w: NexusWorkspace, now = new Date()) {
  const b = operationalBriefing(w, now);
  const summary = `${b.events.length} compromissos restantes · ${b.dueToday.length} prazos hoje · ${b.overdue.length} atrasados · ${b.inbox.length} entradas. Dados carregados.`;
  return {
    reply: summary + (b.next ? " Próxima ação sugerida: " + b.next.title + "." : " Nenhuma missão disponível para sugerir."),
    data: {
      local: true, limited: true, summary,
      sectors: [
        { module: "calendario", records: b.events.slice(0, 8).map(e => ({ title: e.title, note: formatOccurrenceTime(e) })) },
        { module: "missoes", records: [...new Map([...(b.next ? [b.next] : []), ...b.overdue, ...b.dueToday, ...b.blocked].map(m => [m.id, m])).values()].slice(0, 12) },
        { module: "inbox", records: b.inbox.slice(0, 8) },
        { module: "projetos", records: b.undirected.slice(0, 8) },
        { module: "foco", records: [{ title: "Foco concluído hoje", note: b.focusMinutes + " min registrados nos dados carregados" }] },
      ],
    },
  };
}
export function nextReadout(w: NexusWorkspace, now = new Date()) {
  const m = rankMissions(executionCandidates(w), w.checkin?.checkin_date === dateKey(now) ? w.checkin : null, now)[0]?.mission ?? null;
  return {
    reply: m
      ? `Próximo passo sugerido: ${m.title}. Usei as regras de prioridade, prazo e carga do NexOS, sem IA.`
      : "Nenhuma missão disponível para sugerir nos dados carregados.",
    data: {
      module: "missoes",
      records: m ? [m] : [],
      local: true,
      limited: true,
    },
  };
}
export function localTime(now = new Date()) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: APP_TIMEZONE,
    dateStyle: "full",
    timeStyle: "short",
  }).format(now);
}

/** Search only the loaded, owner-scoped workspace. Terms never become instructions. */
export function searchReadout(
  w: NexusWorkspace,
  query: string,
  area?: "missoes" | "projetos" | "rotinas" | "estudos",
) {
  const sources = {
    missoes: w.missions,
    projetos: w.projects,
    rotinas: w.routines,
    estudos: w.academicSchedule,
  };
  const terms = norm(query).split(/\s+/).filter(Boolean);
  let total = 0,
    remaining = 40;
  const sectors = Object.entries(sources)
    .filter(([key]) => !area || key === area)
    .map(([module, records]) => {
      const matches = records.filter((record) => {
        const row = record as unknown as Record<string, unknown>;
        const text = norm(
          [
            "title",
            "name",
            "subject",
            "note",
            "notes",
            "description",
            "next_action",
          ]
            .map((key) => (typeof row[key] === "string" ? row[key] : ""))
            .join(" "),
        );
        return terms.length > 0 && terms.every((term) => text.includes(term));
      });
      total += matches.length;
      const selected = matches.slice(0, remaining);
      remaining -= selected.length;
      return { module, records: selected };
    })
    .filter((sector) => sector.records.length);
  return {
    title: `Busca · ${query}`,
    reply: `Encontrei ${total} resultado(s) nos dados carregados. Mostro até 40, sem usar IA.`,
    data: {
      local: true,
      limited: true,
      summary: `${total} resultado(s) · dados carregados · até 40 exibidos`,
      sectors,
    },
  };
}
export function overdueReadout(w: NexusWorkspace, now = new Date()) {
  const today = dateKey(now);
  const missions = w.missions
    .filter(
      (m) =>
        m.due_at &&
        !["Feita", "Cancelada", "Inbox"].includes(m.status) &&
        Number.isFinite(Date.parse(m.due_at)) &&
        dateKey(new Date(m.due_at)) < today,
    )
    .sort((a, b) => a.due_at!.localeCompare(b.due_at!));
  return {
    title: "Missões atrasadas",
    reply: `Há ${missions.length} missão(ões) com prazo anterior a hoje, em São Paulo, nos dados carregados.`,
    data: {
      module: "missoes",
      records: missions.slice(0, 40),
      local: true,
      limited: true,
    },
  };
}

export function localViewReadout(
  view: LocalView,
  w: NexusWorkspace,
  now = new Date(),
) {
  const key = dateKey(now),
    weekday = civilDate(key).getUTCDay();
  const views = {
    blocked: {
      module: "missoes",
      records: w.missions.filter((m) => m.status === "Bloqueada"),
    },
    undirected: {
      module: "projetos",
      records: w.projects.filter(
        (p) => p.status === "Ativo" && !p.next_action?.trim(),
      ),
    },
    routinesToday: {
      module: "rotinas",
      records: w.routines
        .filter(
          (r) =>
            r.is_active &&
            (!r.days_of_week.length || r.days_of_week.includes(weekday)),
        )
        .map((r) => {
          const items = [...(r.routine_items ?? [])].sort(
            (a, b) => a.sort_order - b.sort_order,
          );
          const completed = new Set(
            w.routineCompletions
              .filter((c) => c.completion_date === key)
              .map((c) => c.routine_item_id),
          );
          const next = items.find((i) => !completed.has(i.id));
          return {
            ...r,
            next_action:
              next?.title ??
              (items.length
                ? "Etapas de hoje concluídas"
                : "Sem etapas carregadas"),
            note: `${items.filter((i) => completed.has(i.id)).length} de ${items.length} etapas concluídas hoje`,
          };
        }),
    },
    studiesToday: {
      module: "estudos",
      records: w.academicSchedule
        .filter((s) => s.weekday === weekday)
        .sort((a, b) => a.start_time.localeCompare(b.start_time))
        .map((s) => ({
          ...s,
          note: `${s.start_time.slice(0, 5)}–${s.end_time?.slice(0, 5) ?? "fim não definido"}`,
        })),
    },
    focusToday: {
      module: "foco",
      records: w.focusSessions
        .filter(
          (s) =>
            Number.isFinite(Date.parse(s.started_at)) &&
            dateKey(new Date(s.started_at)) === key,
        )
        .map((s) => ({
          ...s,
          title: s.label ?? "Sessão de foco",
          note: `${s.actual_minutes ?? 0} min registrados · ${s.status}`,
        })),
    },
  };
  const data = views[view];
  return {
    ...data,
    records: data.records.slice(0, 40),
    local: true,
    limited: true,
    summary: `${data.records.length} registro(s) nos dados carregados · até 40 exibidos`,
  };
}
export function projectReadout(
  title: string,
  w: NexusWorkspace,
  now = new Date(),
) {
  const projects = w.projects.filter(
    (p) => p.name.localeCompare(title, "pt-BR", { sensitivity: "base" }) === 0,
  );
  if (projects.length !== 1)
    return {
      reply:
        "Não encontrei um único projeto com esse nome. Escolha o registro correto; nenhuma ação foi feita.",
      data: {
        module: "projetos",
        records: projects.length
          ? projects.slice(0, 40)
          : w.projects.slice(0, 40),
        local: true,
        limited: true,
      },
    };
  const p = projects[0],
    summary = projectSummary(p, w, now);
  return {
    reply: `${p.name}: ${summary.open.length} missão(ões) abertas, ${summary.blocked} bloqueada(s), ${summary.done} concluída(s) e ${summary.focusMinutes} min de foco registrado nos dados carregados.`,
    data: {
      local: true,
      limited: true,
      sectors: [
        { module: "projetos", records: [p] },
        { module: "missoes", records: summary.open.slice(0, 40) },
      ],
    },
  };
}
