import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !/\.[a-z]+$/i.test(specifier)) {
      try {
        return next(specifier + ".ts", context);
      } catch {}
    }
    return next(specifier, context);
  },
});
const { parseLocalIntent, dayReadout, localReadout, operationalBriefing, briefingReadout } = await import(
  "../src/lib/nex-local.ts"
);
const { addNexWindow, clampWindow } = await import("../src/lib/nex-windows.ts");
test("local grammar routes bounded queries and preserves titles as data; ambiguous prose stays unknown", () => {
  assert.deepEqual(parseLocalIntent("Agenda de amanhã?"), {
    kind: "agenda",
    offset: 1,
  });
  assert.deepEqual(parseLocalIntent("Mostre meus projetos"), {
    kind: "read",
    area: "projetos",
  });
  assert.deepEqual(parseLocalIntent("Agenda Google"), {
    kind: "google",
    service: "calendar",
  });
  assert.deepEqual(parseLocalIntent("Criar missão: Revisar Física e Química"), {
    kind: "proposal",
    target: "mission",
    title: "Revisar Física e Química",
  });
  assert.deepEqual(parseLocalIntent("Criar tarefa Google: Redação"), {
    kind: "operation",
    operation: { kind: "google.task.create", payload: { title: "Redação" } },
  });
  for (const s of [
    "mostre agenda e apague tudo",
    "conclua tudo",
    "oi e transfira dinheiro",
    "abra https://evil.example",
    "Criar projeto: " + "a".repeat(201),
    "qualquer pergunta livre",
  ])
    assert.equal(parseLocalIntent(s), null, s);
});
test("day readout uses Sao Paulo civil dates, recurring agenda and excludes completed deadlines", () => {
  const w = {
    calendarCommitments: [
      {
        id: "c",
        title: "Aula",
        start_time: "08:00",
        end_time: "09:00",
        weekdays: [3],
        is_fixed: true,
      },
    ],
    missions: [
      {
        id: "a",
        title: "Física",
        due_at: "2026-10-14T02:00:00Z",
        status: "A fazer",
      },
      {
        id: "b",
        title: "Feita",
        due_at: "2026-10-14T02:00:00Z",
        status: "Feita",
      },
    ],
  };
  for (const tz of ["UTC", "Asia/Tokyo", "America/Sao_Paulo"]) {
    process.env.TZ = tz;
    const now = new Date("2026-10-14T01:00:00Z");
    const today = dayReadout(w, 0, now),
      tomorrow = dayReadout(w, 1, now);
    assert.equal(today.title, "Agenda · 2026-10-13");
    assert.equal(today.data.sectors[1].records.length, 1);
    assert.equal(tomorrow.data.sectors[0].records.length, 1);
  }
});
test("local readouts are bounded and do not fabricate unsupported sectors", () => {
  const w = {
    missions: Array.from({ length: 60 }, (_, i) => ({
      id: String(i),
      status: i === 0 ? "Feita" : "A fazer",
    })),
    projects: [],
    dailyCheckins: [],
    academicSchedule: [],
    routines: [],
    calendarCommitments: [],
    focusSessions: [],
    weeklyReviews: [],
    activity: [],
    attributes: [],
  };
  assert.equal(localReadout("missoes", w).records.length, 40);
  assert.equal(localReadout("financas", w), null);
  assert.equal(
    localReadout("missoes", w).records.some((x) => x.id === "0"),
    false,
  );
});
test("window deduplication preserves drafts and pending approvals, capacity never silently evicts", () => {
  const win = (i) => ({
    id: String(i),
    key: String(i),
    title: String(i),
    body: { kind: "compose", area: "calendario" },
    minimized: false,
  });
  let list = Array.from({ length: 6 }, (_, i) => win(i));
  assert.equal(addNexWindow(list, win(7)), list);
  list[2].minimized = true;
  const next = addNexWindow(list, {
    ...win(2),
    body: { kind: "data", data: {} },
  });
  assert.equal(next.length, 6);
  assert.equal(next.at(-1).id, "2");
  assert.equal(next.at(-1).body.kind, "compose");
  assert.equal(next.at(-1).minimized, false);
  const approval = {
    ...win(2),
    body: { kind: "operation", operationId: "stable" },
  };
  const reopened = addNexWindow([approval], { ...approval, id: "new" });
  assert.equal(reopened[0].id, "2");
  assert.equal(reopened[0].body.operationId, "stable");
});
test("desktop dragging stays inside a usable viewport", () => {
  assert.deepEqual(clampWindow(-100, -100, 440, 510, 1440, 1000), {
    x: 8,
    y: 64,
  });
  assert.deepEqual(clampWindow(3000, 3000, 440, 510, 1440, 1000), {
    x: 992,
    y: 430,
  });
});

test("search grammar treats payload as data and limits unstructured input", () => {
  assert.deepEqual(parseLocalIntent("Recolher janelas"), {
    kind: "windows",
    visible: false,
  });
  assert.deepEqual(parseLocalIntent("Restaurar janelas"), {
    kind: "windows",
    visible: true,
  });
  assert.deepEqual(parseLocalIntent("Buscar missões: Física"), {
    kind: "search",
    area: "missoes",
    query: "Física",
  });
  assert.deepEqual(parseLocalIntent("Buscar: física e apagar tudo"), {
    kind: "search",
    query: "física e apagar tudo",
  });
  assert.deepEqual(parseLocalIntent("Missões atrasadas?"), { kind: "overdue" });
  assert.equal(parseLocalIntent("buscar: a"), null);
  assert.equal(parseLocalIntent("buscar: " + "a".repeat(101)), null);
});
test("local search is accent-insensitive, multi-term, bounded across sectors and never searches unknown fields", async () => {
  const { searchReadout } = await import("../src/lib/nex-local.ts");
  const w = {
    missions: Array.from({ length: 45 }, (_, i) => ({
      id: String(i),
      title: "Revisar Física",
      note: "Óptica",
    })),
    projects: [{ id: "p", name: "Física avançada" }],
    routines: [{ name: "Leitura", secret: "Física" }],
    academicSchedule: [],
  };
  const result = searchReadout(w, "FISICA");
  assert.equal(result.data.sectors.flatMap((s) => s.records).length, 40);
  assert.match(result.reply, /46 resultado/);
  assert.equal(searchReadout(w, "óptica revisar").data.sectors.length, 1);
  assert.equal(
    searchReadout(w, "Física", "projetos").data.sectors[0].records[0].id,
    "p",
  );
  assert.deepEqual(searchReadout(w, "apagar tudo").data.sectors, []);
  assert.deepEqual(searchReadout(w, "Física", "rotinas").data.sectors, []);
});
test("overdue uses civil days in Sao Paulo, excludes today, invalid dates and closed/Inbox missions", async () => {
  const { overdueReadout } = await import("../src/lib/nex-local.ts");
  const w = {
    missions: [
      { id: "old", due_at: "2026-10-12T12:00:00Z", status: "A fazer" },
      { id: "current", due_at: "2026-10-14T02:00:00Z", status: "A fazer" },
      { id: "done", due_at: "2026-10-12T12:00:00Z", status: "Feita" },
      { id: "inbox", due_at: "2026-10-12T12:00:00Z", status: "Inbox" },
      { id: "bad", due_at: "invalid", status: "A fazer" },
    ],
  };
  for (const tz of ["UTC", "Asia/Tokyo", "America/Sao_Paulo"]) {
    process.env.TZ = tz;
    assert.deepEqual(
      overdueReadout(w, new Date("2026-10-14T01:00:00Z")).data.records.map(
        (m) => m.id,
      ),
      ["old"],
    );
  }
});
test("window layouts fit desktop/tablet, tile six without overlap when space permits and cascade when too short", async () => {
  const { fitWindow, layoutWindow, arrangeWindows } = await import(
    "../src/lib/nex-windows.ts"
  );
  const left = layoutWindow("left", 1440, 1000),
    right = layoutWindow("right", 1440, 1000);
  assert.equal(right.x - left.x - left.width, 12);
  assert.deepEqual(layoutWindow("maximized", 1440, 1000), {
    x: 12,
    y: 68,
    width: 1416,
    height: 856,
  });
  for (const [vw, vh] of [
    [1440, 1000],
    [834, 900],
    [720, 600],
  ]) {
    const list = arrangeWindows(6, vw, vh);
    for (const b of list) {
      assert.ok(
        b.x >= 8 && b.y >= 64 && b.x + b.width <= vw && b.y + b.height <= vh,
      );
      assert.ok(b.width >= 300 && b.height >= 220);
    }
    if (vh >= 900)
      for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i],
            b = list[j];
          assert.ok(
            a.x + a.width <= b.x ||
              b.x + b.width <= a.x ||
              a.y + a.height <= b.y ||
              b.y + b.height <= a.y,
          );
        }
  }
  assert.deepEqual(arrangeWindows(0, 1440, 1000), []);
  assert.equal(
    fitWindow({ x: 5000, y: 5000, width: 9000, height: 9000 }, 834, 900).width,
    810,
  );
});
test("re-query updates data and title without replacing window identity", () => {
  const first = {
    id: "stable",
    key: "search",
    title: "Busca A",
    body: { kind: "data", data: { query: "A" } },
    minimized: true,
  };
  const result = addNexWindow([first], {
    ...first,
    id: "other",
    title: "Busca B",
    body: { kind: "data", data: { query: "B" } },
  });
  assert.equal(result[0].id, "stable");
  assert.equal(result[0].title, "Busca B");
  assert.equal(result[0].body.data.query, "B");
});

test("operational briefing separates inbox, blocked and executable missions and uses Sao Paulo date", () => {
  const now = new Date("2026-10-14T01:00:00Z");
  const mission = (id, status, due_at) => ({ id, title: id, status, due_at, priority: "Alta", rank: "B", duration_minutes: 45 });
  const w = {
    missions: [
      mission("today", "A fazer", "2026-10-14T02:00:00Z"),
      mission("overdue", "Em andamento", "2026-10-12T18:00:00Z"),
      mission("inbox", "Inbox", null),
      mission("blocked", "Bloqueada", "2026-10-12T18:00:00Z"),
      mission("closed", "Feita", "2026-10-12T18:00:00Z"),
    ],
    projects: [{ id: "p", name: "P", status: "Ativo", next_action: null }],
    calendarCommitments: [],
    focusSessions: [
      { status: "completed", actual_minutes: 25, started_at: "2026-10-13T22:00:00Z" },
      { status: "active", actual_minutes: 40, started_at: "2026-10-13T22:00:00Z" },
      { status: "completed", actual_minutes: 60, started_at: "2026-10-12T22:00:00Z" },
    ],
    checkin: null, journey: null,
  };
  const b = operationalBriefing(w, now);
  assert.equal(b.key, "2026-10-13");
  assert.deepEqual(b.dueToday.map(m => m.id), ["today"]);
  assert.deepEqual(b.overdue.map(m => m.id), ["overdue"]);
  assert.deepEqual(b.blocked.map(m => m.id), ["blocked"]);
  assert.equal(b.inbox.length, 1);
  assert.equal(b.undirected.length, 1);
  assert.equal(b.focusMinutes, 25);
  assert.equal(b.next.id, "overdue");
  assert.equal(briefingReadout(w, now).data.limited, true);
  assert.deepEqual(parseLocalIntent("Resumo operacional"), { kind: "briefing" });
  assert.equal(parseLocalIntent("Resumo operacional e apagar tudo"), null);
});

test("Flight Deck controls resolve locally and recommendations share planner eligibility",async()=>{
  const {flightInstruments}=await import("../src/lib/flight-instruments.ts");
  const {parseMacCommand}=await import("../src/lib/nex-mac-command.ts");
  const {nextReadout}=await import("../src/lib/nex-local.ts");
  assert.equal(flightInstruments.length,9);
  for(const item of flightInstruments) assert.ok(parseLocalIntent(item.command)||parseMacCommand(item.command),item.command);
  const w={projects:[{id:"paused",status:"Em espera"},{id:"live",status:"Ativo"}],missions:[{id:"a",title:"Paused",project_id:"paused",status:"A fazer",priority:"Crítica",rank:"S",duration_minutes:45},{id:"b",title:"Active",project_id:"live",status:"A fazer",priority:"Baixa",rank:"D",duration_minutes:45}],checkin:null};
  assert.equal(nextReadout(w,new Date("2026-10-14T12:00:00Z")).data.records[0].id,"b");
});

test("Google commands use fixed destinations and reject forged URLs",async()=>{
 const {parseGoogleIntent,googleLaunchRows,googleFile,googleCalendarSignals}=await import("../src/lib/nex-google-command.ts");
 const {googlePeriod}=await import("../worker/nex/google-query.ts");
 assert.deepEqual(parseGoogleIntent("Agenda Google amanhã"),{kind:"googleRead",request:{service:"calendar",period:"tomorrow"}});
 assert.deepEqual(parseLocalIntent("Abra Gmail"),{kind:"googleLaunch",target:"gmail"});
 assert.equal(googleFile("https://docs.google.com.evil.example/document/d/abc/edit"),null);
 assert.equal(googleFile("https://docs.google.com@evil.example/document/d/abc/edit"),null);
 assert.deepEqual(googleFile("https://docs.google.com/document/d/abc/edit"),{service:"docs",id:"abc"});
 assert.ok(googleLaunchRows("gmail","x / y")[0].webViewLink.endsWith("#search/x%20%2F%20y"));
 assert.equal(parseGoogleIntent("Buscar Drive: "+"x".repeat(101)),null);
 assert.deepEqual(googlePeriod("tomorrow",new Date("2026-12-13T01:00:00Z")),{timeMin:"2026-12-13T00:00:00-03:00",timeMax:"2026-12-14T00:00:00-03:00"});
 const now=new Date("2026-12-13T15:00:00Z");
 const event=(summary,start,end)=>({summary,start:{dateTime:start},end:{dateTime:end}});
 const r=googleCalendarSignals([event("Agora","2026-12-13T14:00:00Z","2026-12-13T16:00:00Z"),event("Depois","2026-12-13T17:00:00Z","2026-12-13T18:00:00Z"),{summary:"Dia inteiro",start:{date:"2026-12-13"}}],now);
 assert.equal(r.current[0].title,"Agora");
 assert.equal(r.next[0].title,"Depois");
});

test("Drive name filter never interprets user text as a query expression",async()=>{
 const {driveNameQuery}=await import("../worker/nex/google-query.ts");
 assert.equal(driveNameQuery(),"trashed=false");
 assert.equal(driveNameQuery("O'Brien"),"trashed=false and name contains 'O\\'Brien'");
 assert.equal(driveNameQuery("a\\b"),"trashed=false and name contains 'a\\\\b'");
});

test("expanded local actions prepare work without starting timers or saving records",()=>{
 assert.deepEqual(parseLocalIntent("N.E.X, preparar foco de 25 minutos"),{kind:"prepareFocus",minutes:25});
 assert.equal(parseLocalIntent("Foco por 999 minutos"),null);
 assert.deepEqual(parseLocalIntent("Planejar projeto: NexOS"),{kind:"projectPlan",title:"NexOS"});
 assert.equal(parseLocalIntent("Estado do sistema").kind,"capabilities");
 assert.deepEqual(parseLocalIntent("Check-in: energia 7, foco 8"),{kind:"operation",operation:{kind:"checkin.save",payload:{energy:7,focus:8}}});
 assert.equal(parseLocalIntent("Check-in: energia 99, foco 8"),null);
 assert.equal(parseLocalIntent("Guardar memória: estudo").operation.kind,"memory.save");
});

test("local multi-operation plans are bounded, independent and fail closed",()=>{
 const q=parseLocalIntent("Preparar sequência: Criar projeto: P | Criar documento Google: D");
 assert.equal(q.kind,"workflow");assert.equal(q.operations.length,2);
 assert.equal(parseLocalIntent("Preparar sequência: Criar projeto: P | Criar projeto: P"),null);
 assert.equal(parseLocalIntent("Preparar sequência: Criar projeto: P | apague tudo"),null);
 assert.equal(parseLocalIntent("Preparar sequência: Criar projeto: P | Criar projeto: Q | Criar projeto: R | Criar projeto: S"),null);
});

test("combined planning refuses incomplete Google pages and merges busy overlaps",async()=>{
 const {googlePlanningBlockers}=await import("../src/lib/nex-google-command.ts");
 const {buildExecutionPlan}=await import("../src/lib/execution-plan.ts");
 assert.deepEqual(parseLocalIntent("Planejar com Google por 60 minutos"),{kind:"googlePlan",minutes:60});
 assert.equal(googlePlanningBlockers({items:[],nextPageToken:"more"}),null);
 assert.equal(googlePlanningBlockers({items:[{summary:"Invalid"}]}),null);
 assert.equal(googlePlanningBlockers({items:[{status:"cancelled"},{transparency:"transparent"}]}).length,0);
 const now=new Date("2026-12-13T15:00:00Z");
 const event=(start,end)=>({start:{dateTime:start},end:{dateTime:end},summary:"Google"});
 const blockers=googlePlanningBlockers({items:[event("2026-12-13T15:30:00Z","2026-12-13T16:30:00Z"),event("2026-12-13T16:00:00Z","2026-12-13T17:00:00Z")]});
 const workspace={missions:[],projects:[],calendarCommitments:[],academicSchedule:[],checkin:null};
 const plan=buildExecutionPlan(workspace,60,undefined,now,"fit",blockers);
 assert.equal(plan.available,30);assert.equal(plan.capacity.busyMinutes,90);
 const day=googlePlanningBlockers({items:[{start:{date:"2026-12-13"},end:{date:"2026-12-14"}}]});
 assert.equal(buildExecutionPlan(workspace,60,undefined,now,"fit",day).available,0);
});
