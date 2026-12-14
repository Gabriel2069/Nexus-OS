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
const { buildExecutionPlan, filterMissions, projectSummary } = await import(
  "../src/lib/execution-plan.ts"
);
const { parseLocalIntent, localViewReadout, projectReadout } = await import(
  "../src/lib/nex-local.ts"
);
const { addNexWindow } = await import("../src/lib/nex-windows.ts");
const now = new Date("2026-10-14T12:00:00Z");
const mission = (id, patch = {}) => ({
  id,
  title: id,
  notes: null,
  status: "A fazer",
  priority: "Média",
  rank: "C",
  duration_minutes: 25,
  project_id: null,
  due_at: null,
  ...patch,
});
const workspace = (patch = {}) => ({
  missions: [],
  projects: [],
  calendarCommitments: [],
  academicSchedule: [],
  checkin: null,
  routines: [],
  routineCompletions: [],
  focusSessions: [],
  ...patch,
});
test("planning caps a manual budget at the next loaded calendar/study boundary and never splits a mission", () => {
  const w = workspace({
    missions: [
      mission("large", { priority: "Crítica", duration_minutes: 45 }),
      mission("fits", { duration_minutes: 20 }),
    ],
    calendarCommitments: [
      {
        id: "c",
        title: "Consulta",
        starts_at: "2026-10-14T12:30:00Z",
        ends_at: "2026-10-14T13:00:00Z",
        is_optional: false,
      },
    ],
  });
  const plan = buildExecutionPlan(w, 90, undefined, now);
  assert.equal(plan.available, 30);
  assert.deepEqual(
    plan.steps.map((s) => s.mission.id),
    ["fits"],
  );
  assert.equal(plan.plannedMinutes, 20);
  assert.equal(plan.remaining, 10);
  w.academicSchedule = [
    {
      id: "s",
      subject: "Aula",
      weekday: 3,
      start_time: "09:15",
      end_time: "10:00",
    },
  ];
  assert.equal(buildExecutionPlan(w, 90, undefined, now).available, 15);
  assert.equal(
    buildExecutionPlan(w, 90, undefined, new Date("2026-10-14T12:20:00Z"))
      .available,
    0,
  );
});
test("planning ignores optional/all-day events, terminal/blocked/Inbox tasks and paused projects; estimates are explicit", () => {
  const w = workspace({
    projects: [{ id: "p", status: "Em espera" }],
    missions: [
      mission("unknown", { duration_minutes: null }),
      mission("blocked", { status: "Bloqueada" }),
      mission("inbox", { status: "Inbox" }),
      mission("done", { status: "Feita" }),
      mission("paused", { project_id: "p" }),
    ],
    calendarCommitments: [
      {
        id: "o",
        title: "Opcional",
        starts_at: "2026-10-14T12:05:00Z",
        ends_at: "2026-10-14T12:30:00Z",
        is_optional: true,
      },
      {
        id: "all",
        title: "Dia",
        starts_at: "2026-10-14T03:00:00Z",
        ends_at: "2026-10-15T03:00:00Z",
        is_optional: false,
      },
    ],
  });
  const plan = buildExecutionPlan(w, 60, undefined, now);
  assert.equal(plan.available, 60);
  assert.equal(plan.steps.length, 1);
  assert.equal(plan.steps[0].estimated, true);
  assert.equal(plan.steps[0].minutes, 45);
  assert.equal(plan.blocked, 1);
  assert.equal(plan.inbox, 1);
  assert.equal(buildExecutionPlan(w, 45, "unknown", now).steps.length, 0);
});
test("planner does not cross Sao Paulo midnight and uses only today's checkin across browser timezones", () => {
  const w = workspace({
    missions: [mission("a")],
    checkin: {
      checkin_date: "2026-10-13",
      energy: 1,
      focus: 1,
      stress: 10,
      sleep_quality: 1,
    },
  });
  for (const tz of ["UTC", "Asia/Tokyo", "America/Sao_Paulo"]) {
    process.env.TZ = tz;
    const p = buildExecutionPlan(
      w,
      90,
      undefined,
      new Date("2026-10-15T02:50:00Z"),
    );
    assert.equal(p.available, 10);
    assert.equal(p.steps.length, 0);
    assert.equal(p.readiness.label, "Base neutra");
  }
});
test("ranked plan is deterministic, capped at five and only accounts displayed steps", () => {
  const w = workspace({
    missions: Array.from({ length: 12 }, (_, i) =>
      mission(String(i), { duration_minutes: 15 }),
    ),
  });
  const copy = JSON.stringify(w),
    p = buildExecutionPlan(w, 240, undefined, now);
  assert.equal(p.steps.length, 5);
  assert.equal(p.plannedMinutes, 75);
  assert.equal(p.remaining, 165);
  assert.equal(JSON.stringify(w), copy);
  assert.equal(buildExecutionPlan(w, NaN, undefined, now).requested, 45);
  assert.deepEqual(
    buildExecutionPlan(w, 240, undefined, now).steps.map((s) => s.mission.id),
    p.steps.map((s) => s.mission.id),
  );
});
test("mission filters compose project, status, accent-insensitive terms, time and civil deadlines", () => {
  const list = [
    mission("a", {
      title: "Revisar Física",
      notes: "Óptica",
      project_id: "p",
      due_at: "2026-10-14T01:00:00Z",
    }),
    mission("b", {
      title: "Física",
      status: "Feita",
      due_at: "2026-10-14T01:00:00Z",
    }),
    mission("c", { duration_minutes: null }),
  ];
  assert.deepEqual(
    filterMissions(
      list,
      {
        query: "optica fisica",
        project: "p",
        minutes: 25,
        deadline: "overdue",
      },
      now,
    ).map((m) => m.id),
    ["a"],
  );
  assert.equal(filterMissions(list, { deadline: "overdue" }, now).length, 1);
  assert.deepEqual(
    filterMissions(list, { project: "none", minutes: 25 }, now).map(
      (m) => m.id,
    ),
    ["b"],
  );
});
test("project dossier preserves manual progress and distinguishes completed focus from planned/cancelled time", () => {
  const p = { id: "p", name: "NexOS", status: "Ativo", progress: 12 };
  const w = workspace({
    projects: [p],
    missions: [
      mission("a", { project_id: "p" }),
      mission("b", { project_id: "p", status: "Feita" }),
      mission("blocked", { project_id: "p", status: "Bloqueada" }),
    ],
    focusSessions: [
      { mission_id: "b", status: "completed", actual_minutes: 23 },
      { mission_id: "a", status: "cancelled", actual_minutes: 15 },
      { mission_id: "other", status: "completed", actual_minutes: 100 },
    ],
  });
  const summary = projectSummary(p, w, now);
  assert.equal(summary.focusMinutes, 23);
  assert.equal(summary.done, 1);
  assert.equal(summary.blocked, 1);
  assert.equal(summary.next.id, "a");
  assert.equal(p.progress, 12);
  assert.match(projectReadout("nexos", w, now).reply, /23 min/);
  assert.match(
    projectReadout("unknown", w, now).reply,
    /Não encontrei um único/,
  );
});
test("expanded local grammar remains bounded, rejects prototype keys, and returns action proposals rather than execution", () => {
  assert.deepEqual(parseLocalIntent("Tenho 25 minutos"), {
    kind: "plan",
    minutes: 25,
  });
  assert.deepEqual(parseLocalIntent("Plano do dia"), {
    kind: "plan",
    minutes: 45,
  });
  assert.deepEqual(parseLocalIntent("Iniciar missão: Revisar física"), {
    kind: "missionStatus",
    title: "Revisar física",
    status: "Em andamento",
  });
  assert.deepEqual(parseLocalIntent("Bloquear missão: A e B"), {
    kind: "missionStatus",
    title: "A e B",
    status: "Bloqueada",
  });
  assert.deepEqual(parseLocalIntent("Resumo do projeto: NexOS"), {
    kind: "project",
    title: "NexOS",
  });
  for (const raw of [
    "constructor",
    "toString",
    "__proto__",
    "Tenho 500 minutos",
    "Tenho 5 minutos",
    "Tenho 25 minutos e conclua tudo",
    "Iniciar missão: " + "a".repeat(201),
  ])
    assert.equal(parseLocalIntent(raw), null, raw);
});
test("local day views filter routines, studies and focus by Sao Paulo day; empty is not fabricated", () => {
  const w = workspace({
    routines: [
      {
        id: "r",
        is_active: true,
        days_of_week: [3],
        routine_items: [{ id: "i" }],
      },
      { id: "daily", is_active: true, days_of_week: [], routine_items: [] },
      { id: "off", is_active: false, days_of_week: [3] },
    ],
    routineCompletions: [
      { routine_item_id: "i", completion_date: "2026-10-14" },
    ],
    academicSchedule: [
      { id: "s", weekday: 3, start_time: "09:00", end_time: "10:00" },
      { id: "other", weekday: 4, start_time: "08:00" },
    ],
    focusSessions: [
      {
        id: "f",
        started_at: "2026-10-14T12:00:00Z",
        status: "completed",
        actual_minutes: 25,
      },
    ],
  });
  assert.match(
    localViewReadout("routinesToday", w, now).records[0].note,
    /1 de 1/,
  );
  assert.equal(localViewReadout("routinesToday", w, now).records.length, 2);
  assert.equal(localViewReadout("studiesToday", w, now).records.length, 1);
  assert.equal(localViewReadout("focusToday", w, now).records.length, 1);
  assert.deepEqual(localViewReadout("blocked", w, now).records, []);
});
test("reopening a plan updates its input without replacing its window or a draft", () => {
  const w = {
    id: "stable",
    key: "plan",
    title: "Plan",
    body: { kind: "plan", minutes: 45 },
    minimized: true,
  };
  const updated = addNexWindow([w], {
    ...w,
    id: "other",
    body: { kind: "plan", minutes: 25 },
  });
  assert.equal(updated[0].id, "stable");
  assert.equal(updated[0].body.minutes, 25);
  assert.equal(updated[0].minimized, false);
  const draft = { ...w, body: { kind: "compose", area: "calendario" } };
  assert.equal(addNexWindow([draft], w)[0].body.kind, "compose");
});

test("custom focus durations stay exact within the existing database limits", async () => {
  const { validFocusMinutes } = await import("../src/lib/focus-clock.ts");
  for (const n of [1, 15, 20, 25, 45, 240])
    assert.equal(validFocusMinutes(n), true);
  for (const n of [0, -1, 241, NaN, Infinity, 20.5, "20"])
    assert.equal(validFocusMinutes(n), false);
});

test("ordered planning preserves the first over-budget priority and exposes deferred missions", () => {
  const w = workspace({ missions: [
    mission("large", { priority: "Crítica", duration_minutes: 90 }),
    mission("short", { duration_minutes: 15 }),
  ] });
  const fit = buildExecutionPlan(w, 30, undefined, now);
  const ordered = buildExecutionPlan(w, 30, undefined, now, "ordered");
  assert.deepEqual(fit.steps.map(s => s.mission.id), ["short"]);
  assert.deepEqual(ordered.steps, []);
  assert.deepEqual(ordered.deferred.map(m => m.id), ["large", "short"]);
  assert.equal(ordered.capacity.busyMinutes, 0);
  assert.equal(ordered.policy, "ordered");
});

test("A23 calendar capacity clips boundaries, merges overlap and ignores optional events", async () => {
  const { calendarCapacity } = await import("../src/lib/time-capacity.ts");
  const date = (time) => new Date("2026-12-14T" + time + ":00-03:00");
  const event = (start, end, isOptional = false) => ({start: date(start), end: date(end), isOptional});
  const items = [
    event("06:00", "08:00"), event("07:30", "09:00"),
    event("11:00", "12:00", true), event("12:00", "13:00"),
    event("18:00", "17:00"), event("21:00", "23:00"),
  ];
  const c = calendarCapacity(items, date("07:00"), date("22:00"));
  assert.equal(c.busyMinutes, 240);
  assert.equal(c.freeMinutes, 660);
  assert.deepEqual(c.windows.map(w => w.minutes), [180, 480]);
  assert.equal(calendarCapacity(items, date("22:00"), date("07:00")).freeMinutes, 0);
});

test("A24 memory lookup is local, scoped, accent-insensitive and ranked without mutation", async () => {
  const { searchMemories } = await import("../src/lib/nex-memory.ts");
  const memory = (id, module, content) => ({id, module, content, agent:"N.E.X"});
  const rows = [
    memory("a","estudos","Revisão de anatomia"),
    memory("b","geral","Anatomia e revisão"),
    memory("c","estudos","Revisão anatomia"),
    memory("d","financas","Orçamento"),
  ];
  const before = structuredClone(rows);
  assert.deepEqual(searchMemories(rows,"revisao anatomia").map(m => m.id), ["c","a","b"]);
  assert.deepEqual(searchMemories(rows,"revisão","estudos").map(m => m.id), ["a","c"]);
  assert.deepEqual(searchMemories(rows,"inexistente"), []);
  assert.deepEqual(rows, before);
  assert.deepEqual(parseLocalIntent("Listar memórias"), {kind:"memorySearch",query:"",module:"all"});
  assert.deepEqual(parseLocalIntent("Memórias de Estudos"), {kind:"memorySearch",query:"",module:"estudos"});
  assert.deepEqual(parseLocalIntent("Buscar memória: revisão"), {kind:"memorySearch",query:"revisão",module:"all"});
  assert.deepEqual(parseLocalIntent("Guardar memória de Estudos: Revisar anatomia"), {
    kind:"operation",operation:{kind:"memory.save",payload:{module:"estudos",content:"Revisar anatomia"}},
  });
  assert.equal(parseLocalIntent("Memórias de constructor"), null);
  const original = {id:"stable",key:"memory-search",title:"Memórias",body:{kind:"memory",query:"a",module:"all"},minimized:true};
  const next = addNexWindow([original], {...original,id:"other",body:{kind:"memory",query:"b",module:"estudos"}});
  assert.equal(next[0].id,"stable");
  assert.equal(next[0].body.query,"b");
  assert.equal(next[0].minimized,false);
});

test("A25 weekly planning respects time bounds, deadlines, academic blocks and daily cap", async () => {
  const { buildWeeklyPlan } = await import("../src/lib/execution-plan.ts");
  const time = new Date("2026-12-14T12:00:00Z");
  const w = workspace({
    missions: [
      mission("urgent", { duration_minutes:20, due_at:"2026-12-14T12:20:00Z" }),
      mission("second", { duration_minutes:25, due_at:"2026-12-14T13:40:00Z" }),
      mission("later", { duration_minutes:45 }),
      mission("too-long", { duration_minutes:120 }),
      mission("overdue", { due_at:"2026-12-14T11:00:00Z" }),
      mission("blocked", { status:"Bloqueada" }),
      mission("misses-deadline", {duration_minutes:30,due_at:"2026-12-14T12:15:00Z"}),
    ],
    calendarCommitments:[
      { id:"c",title:"Compromisso",starts_at:"2026-12-14T12:30:00Z",ends_at:"2026-12-14T13:00:00Z",is_optional:false },
      { id:"o",title:"Opcional",starts_at:"2026-12-14T12:00:00Z",ends_at:"2026-12-14T14:00:00Z",is_optional:true },
    ],
    academicSchedule:[{weekday:1,start_time:"11:00",end_time:"12:00",subject:"Aula"}],
  });
  const before = structuredClone(w);
  const plan = buildWeeklyPlan(w,60,undefined,time);
  assert.equal(plan.days.length,7);
  assert.deepEqual(plan.days[0].steps.map(s=>s.mission.id),["urgent","second"]);
  assert.equal(plan.days[0].steps[1].start.toISOString(),"2026-12-14T13:10:00.000Z");
  assert.equal(plan.days[0].plannedMinutes,45);
  assert.equal(plan.days[1].steps[0].mission.id,"later");
  assert.equal(plan.plannedCount,3);
  assert.deepEqual(plan.overdue.map(m=>m.id),["overdue"]);
  assert.deepEqual(new Set(plan.deferred.map(m=>m.id)),new Set(["too-long","misses-deadline"]));
  assert.deepEqual(w,before);
  assert.deepEqual(parseLocalIntent("Planejar minha semana"),{kind:"weeklyPlan",minutes:120});
  assert.deepEqual(parseLocalIntent("Planejar semana com 90 minutos por dia"),{kind:"weeklyPlan",minutes:90});
  assert.equal(parseLocalIntent("Planejar semana com 300 minutos por dia"),null);
});
test("A25 weekly scheduling reserves academic time and transition buffers, including full-day blockers", async () => {
  const { buildWeeklyPlan } = await import("../src/lib/execution-plan.ts");
  const time = new Date("2026-12-14T12:00:00Z");
  const w = workspace({
    missions:[mission("one",{duration_minutes:30}),mission("two",{duration_minutes:30})],
    academicSchedule:[{weekday:1,start_time:"09:00",end_time:"10:00",subject:"Aula"}],
    calendarCommitments:[{id:"all",title:"Dia protegido",starts_at:"2026-12-15T03:00:00Z",ends_at:"2026-12-16T03:00:00Z",is_optional:false}],
  });
  const p = buildWeeklyPlan(w,60,undefined,time);
  assert.equal(p.days[0].steps[0].start.toISOString(),"2026-12-14T13:10:00.000Z");
  assert.equal(p.days[0].steps[1].start.toISOString(),"2026-12-14T13:50:00.000Z");
  assert.equal(p.days[1].capacity.freeMinutes,0);
  assert.equal(p.days[1].steps.length,0);
});

test("A26 routine history counts actual unique completions and never retroactively assumes obligations", async () => {
  const { routineRhythm } = await import("../src/lib/routine-rhythm.ts");
  const routines=[
    {id:"r",is_active:true,days_of_week:[1],routine_items:[{id:"a",is_optional:false},{id:"b",is_optional:true}]},
    {id:"other",is_active:true,days_of_week:[2],routine_items:[{id:"c",is_optional:false}]},
    {id:"old",is_active:false,days_of_week:[],routine_items:[{id:"d",is_optional:false}]},
  ];
  const row=(id,item,date)=>({id,routine_item_id:item,completion_date:date});
  const records=[
    row("1","a","2026-12-14"),row("2","a","2026-12-14"),row("3","b","2026-12-14"),
    row("4","c","2026-12-13"),row("5","a","2026-11-17"),
    row("6","a","2026-11-16"),row("7","d","2026-12-14"),
    row("8","unknown","2026-12-14"),row("9","a","2026-12-15"),
  ];
  const before=structuredClone(records);
  const result=routineRhythm(routines,records,"2026-12-14");
  assert.equal(result.days.length,28);
  assert.equal(result.days[0].key,"2026-11-17");
  assert.equal(result.activeDays,3);
  assert.equal(result.recorded,4);
  assert.equal(result.todayRequired,1);
  assert.equal(result.todayDone,1);
  assert.equal(result.todayOptional,1);
  assert.equal(result.todayOptionalDone,1);
  assert.equal(routineRhythm(routines,records,"2026-12-14","r").recorded,3);
  assert.equal(routineRhythm(routines,[],"2026-12-14").activeDays,0);
  assert.deepEqual(records,before);
});

test("A27 campaign atlas keeps recorded progress, paused projects and blocked missions distinct", async () => {
  const {campaignAtlas,challengeDraft}=await import("../src/lib/campaign-atlas.ts");
  const w=workspace({
    projects:[{id:"p",name:"Campanha",status:"Ativo",priority:"Alta",progress:42},{id:"q",name:"Pausa",status:"Em espera",priority:"Média",progress:110}],
    attributes:[{id:"a",label:"Intelecto",level:2}],
    missions:[mission("one",{project_id:"p",attribute_id:"a",mission_type:"Desafio"}),
      mission("boss",{project_id:"p",mission_type:"Boss",status:"Bloqueada"}),
      mission("paused",{project_id:"q",attribute_id:"a",mission_type:"Desafio",priority:"Crítica"}),
      mission("done",{project_id:"p",mission_type:"Desafio",status:"Feita"})],
  });
  const before=structuredClone(w);
  const atlas=campaignAtlas(w,now);
  assert.equal(atlas.campaigns[0].progress,42);
  assert.equal(atlas.campaigns[0].blocked,1);
  assert.equal(atlas.campaigns[0].bosses,1);
  assert.equal(atlas.campaigns[0].next.id,"one");
  assert.equal(atlas.campaigns[1].next,null);
  assert.equal(atlas.campaigns[1].progress,100);
  assert.equal(atlas.attributes[0].next.id,"one");
  assert.equal(atlas.attributes[0].open,2);
  assert.deepEqual(atlas.challenges.map(m=>m.id),["one","boss","paused"]);
  const input={title:"  Desafio de revisão  ",minutes:30,projectId:"p",attributeId:"a"};
  assert.deepEqual(challengeDraft(input,w),{title:"Desafio de revisão",options:{
    mission_type:"Desafio",status:"A fazer",duration_minutes:30,project_id:"p",attribute_id:"a",
    rank:"C",priority:"Média",xp_base:60,xp_bonus:0,coins_base:10}});
  assert.equal(challengeDraft({...input,projectId:"q"},w),null);
  assert.equal(challengeDraft({...input,attributeId:"absent"},w),null);
  assert.equal(challengeDraft({...input,minutes:241},w),null);
  assert.equal(challengeDraft({...input,title:" "},w),null);
  assert.deepEqual(w,before);
});
test("A28 reward drafts reject invalid values and preserve explicit zero-cost rewards", async()=>{
  const {validateRewardDraft,rewardAvailability}=await import("../src/lib/reward-catalog.ts");
  const draft={name:"  Descanso  ",description:"  Uma pausa ",category:" ",cost:0,minimum_level:1};
  assert.deepEqual(validateRewardDraft(draft),{name:"Descanso",description:"Uma pausa",category:null,cost:0,minimum_level:1});
  for(const cost of [-1,0.5,100001,NaN,Infinity])assert.equal(validateRewardDraft({...draft,cost}),null);
  for(const minimum_level of [0,1.5,1001,NaN])assert.equal(validateRewardDraft({...draft,minimum_level}),null);
  assert.equal(validateRewardDraft({...draft,name:" "}),null);
  assert.equal(validateRewardDraft({...draft,description:"x".repeat(501)}),null);
  const reward={...draft,id:"r",is_active:true,cost:50,minimum_level:2};
  assert.equal(rewardAvailability(reward,{level:2,nexus_coins:50}),"available");
  assert.equal(rewardAvailability(reward,{level:1,nexus_coins:100}),"level");
  assert.equal(rewardAvailability(reward,{level:2,nexus_coins:49}),"coins");
  assert.equal(rewardAvailability({...reward,is_active:false},{level:2,nexus_coins:50}),"archived");
  assert.equal(rewardAvailability(reward,null),"unknown");
});
test("A29 Recall schedules bounded intervals and imports without replacing existing cards", async()=>{
  const {makeCard,reviewCard,dueCards,parseDeck,serializeDeck,mergeDeck}=await import("../src/lib/recall.ts");
  const at=new Date("2026-12-14T12:00:00Z");
  const card=makeCard("a","Anatomia","  Pergunta "," Resposta ",at);
  assert.equal(card.front,"Pergunta");
  assert.equal(makeCard("b","","P","R",at),null);
  const again=reviewCard(card,"again",at);
  assert.equal(again.dueAt,"2026-12-14T12:10:00.000Z");
  assert.equal(again.lapses,1);
  assert.equal(again.reviews,1);
  assert.equal(reviewCard(card,"good",at).intervalDays,3);
  assert.equal(reviewCard(card,"easy",at).intervalDays,7);
  assert.equal(reviewCard({...card,intervalDays:365},"easy",at).intervalDays,365);
  assert.throws(()=>reviewCard(again,"good",at));
  assert.deepEqual(dueCards([again,card],at,"Anatomia").map(c=>c.id),["a"]);
  assert.equal(dueCards([card],at,"Outra").length,0);
  assert.deepEqual(parseDeck(serializeDeck([card])),[card]);
  assert.throws(()=>parseDeck(serializeDeck([card,card])));
  assert.throws(()=>parseDeck(serializeDeck([{...card,intervalDays:-1}])));
  assert.deepEqual(mergeDeck([card],[{...card,front:"Outro"},{...card,id:"b"}]),{cards:[card,{...card,id:"b"}],added:1,skipped:1});
  assert.equal(card.reviews,0);
});
test("A30 knowledge notes preserve stable links, backlinks, validation and non-destructive imports", async()=>{
  const {noteDraft,searchNotes,noteConnections,parseNotes,serializeNotes,mergeNotes,removeNote,safeReference}=await import("../src/lib/knowledge-notes.ts");
  const now=new Date("2026-12-14T12:00:00Z");
  const a=noteDraft("a"," Anatomia ","Nó sinoatrial","Coração, coracao, Medicina",["b","b"],"https://example.org/ref",now);
  const b=noteDraft("b","Fisiologia","Potencial de ação","Medicina",[],"",now);
  assert.deepEqual(a.tags,["coracao","Medicina"]);
  assert.deepEqual(a.links,["b"]);
  assert.equal(noteDraft("x","X","","",["x"],"",now),null);
  assert.equal(noteDraft("x","X","","",[],"javascript:alert(1)",now),null);
  assert.equal(safeReference("https://user:pass@example.org"),null);
  assert.equal(safeReference("http://example.org"),null);
  assert.deepEqual(searchNotes([a,b],"no sinoatrial","medicina").map(n=>n.id),["a"]);
  assert.deepEqual(noteConnections([a,b],"b").incoming.map(n=>n.id),["a"]);
  assert.deepEqual(noteConnections([a,b],"a").outgoing.map(n=>n.id),["b"]);
  assert.deepEqual(noteConnections(removeNote([a,b],"b"),"a").missing,["b"]);
  assert.deepEqual(parseNotes(serializeNotes([a,b])),[a,b]);
  assert.throws(()=>parseNotes(serializeNotes([a,a])));
  assert.deepEqual(mergeNotes([a],[{...a,title:"Replacement"},b]),{notes:[a,b],added:1,skipped:1});
});
test("A31 observation uses completed equal civil periods, excludes today and separates missing project links", async()=>{
  const {observationReport}=await import("../src/lib/observation-report.ts");
  const session=(id,date,actual,mission_id=null,extra={})=>({id,started_at:date,status:"completed",actual_minutes:actual,planned_minutes:30,mission_id,distraction_count:0,...extra});
  const w=workspace({
    missions:[mission("m",{project_id:"p"})],projects:[{id:"p",name:"Projeto"}],
    focusSessions:[session("a","2026-12-13T20:00:00Z",40,"m"),session("b","2026-12-12T20:00:00Z",20,"missing"),
      session("c","2026-12-06T20:00:00Z",30),session("today","2026-12-14T03:00:00Z",100),
      session("bad","2026-12-13T20:00:00Z",null),session("cancel","2026-12-13T20:00:00Z",100,null,{status:"cancelled"})],
    activity:[{id:"e",created_at:"2026-12-13T20:00:00Z",event_type:"mission.completed",xp_delta:60}],
    dailyCheckins:[{id:"k",checkin_date:"2026-12-13",energy:7},{id:"j",checkin_date:"2026-12-11",energy:4}],
  });
  const r=observationReport(w,7,"2026-12-14");
  assert.equal(r.currentDays[0].key,"2026-12-07");
  assert.equal(r.previousDays[0].key,"2026-11-30");
  assert.equal(r.current.minutes,60);
  assert.equal(r.previous.minutes,30);
  assert.equal(r.current.actualComparable,60);
  assert.equal(r.current.planned,60);
  assert.equal(r.current.missions,1);
  assert.equal(r.current.xp,60);
  assert.equal(r.current.energyDays,2);
  assert.equal(r.current.pairs,1);
  assert.equal(r.current.energyFocus,null);
  assert.equal(r.invalidFocus,1);
  assert.deepEqual(r.groups.map(g=>[g.id,g.minutes]),[["project:p",40],["missingMission",20]]);
  assert.equal(observationReport({...w,focusSessions:Array.from({length:120},(_,i)=>session(String(i),"2026-12-13T20:00:00Z",1))},7,"2026-12-14").focusMayBePartial,true);
});
