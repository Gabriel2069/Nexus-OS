import { emitUI, UI_EVENTS } from "../lib/ui-events";
import { googleLaunchRows, driveSearchLink, googleCalendarSignals, googlePlanningBlockers } from "../lib/nex-google-command";
import { buildExecutionPlan } from "../lib/execution-plan";
import { dateKey, APP_TIMEZONE } from "../lib/dates";
import { parseMacCommand, type MacTool } from "../lib/nex-mac-command";
import type { NexOperation, NexPanel } from "../lib/nex-tools";
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { useNexus } from "./NexusContext";
import {
  parseLocalIntent,
  briefingReadout,
  localReadout,
  dayReadout,
  nextReadout,
  localTime,
  localViewReadout,
  projectReadout,
  searchReadout,
  overdueReadout,
} from "../lib/nex-local";
import {
  addNexWindow,
  type NexWindow,
  type NexWindowBody,
} from "../lib/nex-windows";
import { nexAreas, operationKinds, operationBatch } from "../lib/nex-tools";
import { navigate } from "../lib/router";
import {
  nexRequest,
  type NexModule,
  type Reply,
  type Proposal,
  type Memory,
  type NexStatus,
} from "../lib/nex-api";
type Message = {
  role: "user" | "assistant";
  content: string;
  provider?: string;
  proposal?: Proposal;
  operation?: NexOperation;
  operationId?: string;
  panels?: NexPanel[];
  workflow?: {id:string;steps:{id:string;operation:NexOperation}[]};
};
function useOwner() {
  const workspace = useNexus();
  const { refresh } = workspace;
  const [useAI, setUseAI] = useState(false);
  const macTool = useRef<MacTool | null>(null);
  const registerMacTool = useCallback((tool: MacTool) => {
    macTool.current = tool;
    return () => { if (macTool.current === tool) macTool.current = null; };
  }, []);
  const surfaceVersion = useRef(0);
  useEffect(() => {
    const events = Object.entries(UI_EVENTS)
      .filter(([key]) => key !== "nexWindow")
      .map(([, value]) => value);
    const changed = () => {
      surfaceVersion.current++;
    };
    events.forEach((event) => window.addEventListener(event, changed));
    return () =>
      events.forEach((event) => window.removeEventListener(event, changed));
  }, []);
  const [settingsRequested, setSettingsRequested] = useState(false);
  const [windows, setWindows] = useState<NexWindow[]>([]);
  const windowsRef = useRef<NexWindow[]>([]);
  const [proposals, setProposals] = useState<Record<string, Proposal>>({});
  const [operationStates, setOperationStates] = useState<
    Record<
      string,
      {
        preview?: {
          operation: NexOperation;
          before: unknown;
          label: string;
          warning: string;
        };
        receipt?: {
          applied: boolean;
          id: string;
          kind: string;
          area: keyof typeof nexAreas;
          href?: string;
          imported?: number;
          preserved?: number;
        };
      }
    >
  >({});
  function updateWindows(next: NexWindow[]) {
    windowsRef.current = next;
    setWindows(next);
  }
  function openWindow(
    key: string,
    title: string,
    body: NexWindowBody,
    reveal = true,
  ) {
    const old = windowsRef.current;
    const next = addNexWindow(old, {
      id: crypto.randomUUID(),
      key,
      title,
      body,
      minimized: false,
    });
    if (next === old) {
      setError(
        "Seis janelas abertas. Feche uma antes de abrir outra; aprovações e rascunhos foram preservados.",
      );
      return;
    }
    updateWindows(next);
    if (reveal) emitUI("nexWindow");
  }
  function closeWindow(id: string) {
    updateWindows(windowsRef.current.filter((w) => w.id !== id));
  }
  function focusWindow(id: string) {
    const w = windowsRef.current.find((w) => w.id === id);
    if (w)
      updateWindows([
        ...windowsRef.current.filter((w) => w.id !== id),
        { ...w, minimized: false },
      ]);
  }
  function minimizeWindow(id: string) {
    updateWindows(
      windowsRef.current.map((w) =>
        w.id === id ? { ...w, minimized: true } : w,
      ),
    );
  }
  function showWindows(visible: boolean) {
    updateWindows(
      windowsRef.current.map((w) => ({ ...w, minimized: !visible })),
    );
  }
  function openWorkflow(workflow: NonNullable<Message["workflow"]>, reveal=true){
    openWindow("workflow:"+workflow.id,"Sequência de operações",{kind:"workflow",steps:workflow.steps},reveal);
  }
  function makeWorkflow(raw: unknown){
    const operations=operationBatch(raw);
    return operations?{id:crypto.randomUUID(),steps:operations.map(operation=>({id:crypto.randomUUID(),operation}))}:undefined;
  }
  function openReply(
    answer: Reply,
    proposalId?: string,
    operationId?: string,
    reveal = true,
  ) {
    for (const p of answer.panels ?? [])
      openWindow(
        `panel:${p.google ?? "local"}:${p.area}`,
        `${p.google ? "Google · " : ""}${nexAreas[p.area].label}`,
        { kind: "panel", panel: p },
        reveal,
      );
    if (answer.operation && operationId)
      openWindow(
        `operation:${operationId}`,
        "Aprovação · " + operationKinds[answer.operation.kind],
        { kind: "operation", operation: answer.operation, operationId },
        reveal,
      );
    if (proposalId)
      openWindow(
        `proposal:${proposalId}`,
        "Aprovação · criação",
        {
          kind: "proposal",
          proposalId,
        },
        reveal,
      );
  }
  async function openArea(area: keyof typeof nexAreas) {
    if (workspace.loading || workspace.error) {
      setError(workspace.error ?? "Aguarde os dados do NexOS.");
      return;
    }
    const data = localReadout(area, workspace.workspace);
    if (data)
      openWindow(`local:${area}`, nexAreas[area].label, { kind: "data", data });
    else
      openWindow(`panel:local:${area}`, nexAreas[area].label, {
        kind: "panel",
        panel: { area },
      });
  }
  const [messages, setMessages] = useState<Message[]>([]);
  const [module, setModule] = useState<NexModule>("geral");
  const [share, setShare] = useState(false);
  const [googleContext, setGoogleContext] = useState<{
    service: string;
    id: string;
    range: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("Em espera");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<NexStatus | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const controller = useRef<AbortController | null>(null);
  const locked = useRef(false);
  useEffect(
    () => () => {
      controller.current?.abort();
      controller.current = null;
      locked.current = false;
    },
    [],
  );
  async function run<T>(
    job: (signal: AbortSignal) => Promise<T>,
    phaseName = "Consultando",
  ): Promise<T | undefined> {
    if (locked.current) return;
    locked.current = true;
    const control = new AbortController();
    controller.current = control;
    setBusy(true);
    setPhase(phaseName);
    setError("");
    try {
      return await job(control.signal);
    } catch (e) {
      if (!control.signal.aborted)
        setError(e instanceof Error ? e.message : "Pedido não concluído.");
    } finally {
      if (controller.current === control) {
        setBusy(false);
        setPhase("Em espera");
        locked.current = false;
        controller.current = null;
      }
    }
  }
  async function load() {
    await run(async (signal) => {
      const data = await nexRequest<NexStatus>(
        "status",
        undefined,
        "GET",
        signal,
      );
      setStatus(data);
      setMemories(
        await nexRequest<Memory[]>("memories", undefined, "GET", signal),
      );
    });
  }
  useEffect(() => {
    void load();
  }, []);
  async function send(input: string) {
    if (!input.trim() || locked.current) return;
    setError("");
    const intent = parseLocalIntent(input);
    function appendLocal(answer: Reply) {
      const proposal = answer.proposal
        ? { ...answer.proposal, id: crypto.randomUUID() }
        : undefined;
      const operationId = answer.operation ? crypto.randomUUID() : undefined;
      const workflow=makeWorkflow(answer.operations);
      if (proposal)
        setProposals((old) => ({ ...old, [proposal.id]: proposal }));
      setMessages((old) =>
        [
          ...old,
          { role: "user" as const, content: input, provider: "local" },
          {
            role: "assistant" as const,
            content: answer.reply,
            provider: "local",
            proposal,
            operation: answer.operation ?? undefined,
            operationId,
            workflow,
          },
        ].slice(-40),
      );
      if(workflow)openWorkflow(workflow);
      openReply(answer, proposal?.id, operationId);
      return answer;
    }
    const local = (reply: string, extra: Partial<Reply> = {}) =>
      appendLocal({
        reply,
        provider: "local",
        model: "deterministic",
        proposal: null,
        contextShared: false,
        ...extra,
      });
    const mac = parseMacCommand(input);
    if (mac) {
      const tool = macTool.current;
      if (!tool) return local("Abra a página N.E.X e pareie a ponte Mac para usar esta ferramenta local.");
      const answer = await run(async (signal) => {
        const reply = await tool(mac, signal);
        return signal.aborted ? undefined : reply;
      }, "Consultando Mac");
      return answer === undefined ? undefined : local(answer);
    }
    if (intent) {
      if (intent.kind === "workflow") return local("Preparei "+intent.operations.length+" operações independentes. Revise e confirme cada uma; nenhuma foi executada.",{operations:intent.operations});
      if (intent.kind === "memorySearch") {
        const records = await run(async (signal) => {
          const rows = await nexRequest<Memory[]>("memories", undefined, "GET", signal);
          if (signal.aborted) return undefined;
          setMemories(rows);
          return rows;
        }, "Consultando memórias");
        if (!records) return local("Não consegui atualizar as memórias nesta sessão. Nenhum conteúdo foi enviado à IA.");
        openWindow("memory-search", "Memórias N.E.X", {
          kind: "memory", query: intent.query, module: intent.module,
        });
        return local("Consulta de memórias preparada. A busca usa os registros autenticados, sem inferência.");
      }
      if (intent.kind === "operationHistory") {
        const data=await run(signal=>nexRequest<unknown>("operations/history",undefined,"GET",signal),"Consultando recibos");
        if(!Array.isArray(data))return local("Não consegui consultar o histórico de operações nesta sessão.");
        const rows=data.slice(0,20).flatMap(item=>{
          if(!item||typeof item!=="object"||!Object.hasOwn(operationKinds,item.kind))return [];
          const receipt=item.receipt;
          return [{title:operationKinds[item.kind as keyof typeof operationKinds],status:receipt?.applied===true?"Confirmada":item.state==="pending"?"Resultado pendente":"Não confirmada",note:String(item.created_at??"")+" · "+(receipt?.applied===true?"Recibo registrado no destino.":"Não repita automaticamente; confira o destino."),webViewLink:receipt?.href}];
        });
        openWindow("operation-history","Histórico de operações",{kind:"data",data:{summary:rows.length+" operações recentes registradas. Não inclui todas as ações locais.",records:rows}});
        return local("Abri os recibos das últimas operações registradas, incluindo resultados pendentes. Nenhuma operação foi repetida.");
      }
      if (intent.kind === "capabilities") {
        const current = await run(signal=>nexRequest<NexStatus>("status",undefined,"GET",signal),"Verificando conexões");
        if(!current) return local("Não consegui verificar as conexões remotas nesta sessão. Comandos locais e acesso direto Google continuam disponíveis.");
        setStatus(current);
        const rows = [
          {title:"Motor local",status:"Disponível",note:"Comandos determinísticos, sem consumo de IA."},
          {title:"Google",status:current.google?"Autorizado":"Sem autorização confirmada",note:current.google?"Escopos da sessão: "+current.google.scopes.join(", "):"Acesso direto pelo navegador continua disponível."},
          ...Object.entries(current.providers).map(([provider,enabled])=>({title:provider,status:enabled?"Habilitado":"Desabilitado",note:"Estado da configuração, não teste de chamada."})),
        ];
        openWindow("nex-capabilities","Estado do sistema",{kind:"data",data:{records:rows}});
        return local("Abri o diagnóstico das conexões. Nenhuma chamada de inferência foi feita.");
      }
      if (intent.kind === "prepareFocus") {
        navigate("/foco?"+new URLSearchParams({minutes:String(intent.minutes)}));
        return local("Abri o Foco com a duração solicitada. Uma sessão em andamento tem precedência; não iniciei nem encerrei o cronômetro.");
      }
      if (intent.kind === "projectPlan") {
        if(workspace.loading||workspace.error)return local("Os projetos ainda não estão disponíveis.");
        const matches=workspace.workspace.projects.filter(p=>p.name.localeCompare(intent.title,"pt-BR",{sensitivity:"base"})===0);
        if(matches.length!==1)return local("Não encontrei um único projeto com esse nome. Consulte os projetos antes de planejar.");
        openWindow("plan:"+matches[0].id,"Plano · "+matches[0].name,{kind:"plan",minutes:45,projectId:matches[0].id});
        return local("Preparei o planejamento do projeto com os horários e missões carregados. Nenhum registro foi alterado.");
      }
      if (intent.kind === "briefing") {
        if (workspace.loading || workspace.error) return local("Os dados do NexOS ainda não estão disponíveis. Atualize sua sessão antes do briefing.");
        const result = briefingReadout(workspace.workspace);
        openWindow("briefing", "Briefing operacional", { kind: "data", data: result.data });
        return local(result.reply);
      }
      if (intent.kind === "navigate") {
        navigate(nexAreas[intent.area].path);
        return local(`Abrindo ${nexAreas[intent.area].label}.`);
      }
      if (intent.kind === "stop") return local("Conversa pausada.");
      if (intent.kind === "windows") {
        showWindows(intent.visible);
        return local(
          intent.visible
            ? "Restaurei as janelas desta sessão."
            : "Recolhi as janelas. Formulários e aprovações continuam preservados nesta sessão.",
        );
      }
      if (intent.kind === "greeting")
        return local(
          `Estou aqui${workspace.workspace.profile?.display_name ? ", " + workspace.workspace.profile.display_name : ""}. Posso consultar sua agenda, abrir dados e preparar ações sem usar IA. Diga “comandos” para ver exemplos.`,
        );
      if (intent.kind === "time") return local(localTime());
      if (intent.kind === "help") {
        openWindow("help", "Comandos sem IA", { kind: "help" });
        return local(
          "Abri os comandos locais. Consultas não usam inferência; escritas continuam exigindo confirmação.",
        );
      }
      if (intent.kind === "googleLaunch") {
        openWindow("google-launch", "Central Google", {kind:"data",data:{service:"launcher",summary:"Acesso pela sessão do navegador. Nenhum dado foi lido ou enviado à IA.",records:googleLaunchRows(intent.target,intent.query)}});
        return local("Preparei os acessos Google. Abra o serviço na janela usando sua conta já conectada.");
      }
      if (intent.kind === "googlePlan") {
        if(workspace.loading||workspace.error)return local("O workspace local não está disponível. Nenhum planejamento combinado foi calculado.");
        const day=dateKey();
        const result=await run(async signal=>{
          const response=await nexRequest<{data:unknown}>("google/read",{service:"calendar",period:"today"},"POST",signal);
          return signal.aborted?undefined:response;
        },"Cruzando agenda e missões");
        if(!result||dateKey()!==day)return local("Não confirmei a agenda Google desta data. Não calculei uma janela livre sem essa informação.");
        const blockers=googlePlanningBlockers(result.data);
        if(!blockers)return local("A agenda Google retornou uma página incompleta ou horários inválidos. Não vou apresentar disponibilidade como confirmada.");
        const now=new Date(),plan=buildExecutionPlan(workspace.workspace,intent.minutes,undefined,now,"fit",blockers);
        const clock=(d:Date)=>new Intl.DateTimeFormat("pt-BR",{hour:"2-digit",minute:"2-digit",timeZone:APP_TIMEZONE}).format(d);
        const summary=plan.available+" min na janela imediata · "+plan.plannedMinutes+" min planejados. Consulta pontual do calendário primário Google e horários locais carregados; não reserva horários.";
        openWindow("google-plan","Plano combinado · Google + NexOS",{kind:"data",data:{summary,sectors:[
          {module:"calendario",records:[{title:"Capacidade restante até meia-noite",note:plan.capacity.freeMinutes+" min livres · "+plan.capacity.busyMinutes+" min ocupados"},...(plan.blocker?[{title:plan.blocker.title,note:clock(plan.blocker.start)+" a "+clock(plan.blocker.end)+" · "+plan.blocker.source}]:[]),...plan.capacity.free.slice(0,6).map(slot=>({title:clock(new Date(slot.start))+" a "+clock(new Date(slot.end)),note:"Intervalo livre nos dados consultados"}))]},
          {module:"missoes",records:plan.steps.map(step=>({...step.mission,note:clock(step.start)+" a "+clock(step.end)+" · "+step.minutes+" min"+(step.estimated?" estimados":"")}))},
        ]}});
        return local(summary);
      }
      if (intent.kind === "googleRead") {
        const request = intent.request;
        if (request.id) {
          openWindow("file:"+request.service+":"+request.id, "Google · "+request.service, {kind:"google",service:request.service,resource:request.id});
          return local("Preparei a consulta do arquivo indicado. A janela verificará a autorização existente; não li o arquivo ainda.");
        }
        const result = await run(signal => nexRequest<{service:string;data:{items?:unknown[];files?:unknown[]};limited:boolean}>("google/read",request,"POST",signal),"Consultando Google");
        if (!result) {
          const rows=request.query?[{title:"Buscar no Google Drive",webViewLink:driveSearchLink(request.query),note:"Pesquisa na conta do navegador; não é leitura pelo N.E.X."}]:googleLaunchRows(request.service==="calendar"?"calendar":"drive");
          openWindow("google-fallback","Google · acesso direto",{kind:"data",data:{service:"launcher",summary:"Consulta da API não confirmada. Abra o serviço no navegador conectado.",records:rows}});
          return local("Não consegui confirmar a consulta da API Google. Deixei o acesso direto disponível.");
        }
        const rows=result.data.items??result.data.files??[];
        const signals=request.service==="calendar"?googleCalendarSignals(rows):null;
        const summary=signals ? rows.length+" eventos retornados · "+signals.current.length+" em andamento · "+(signals.next.length?"Próximo: "+signals.next.map(e=>e.title).join(", "):"Nenhum próximo evento neste recorte") : rows.length+" arquivos retornados dentro das permissões existentes.";
        openWindow("google-targeted","Google · consulta",{kind:"data",data:{...result,summary,filtered:true}});
        return local(summary+". Consulta parcial, sem IA.");
      }
      if (intent.kind === "google") {
        openWindow(`panel:${intent.service}`, `Google · ${intent.service}`, {
          kind: "panel",
          panel: {
            area:
              intent.service === "calendar"
                ? "calendario"
                : intent.service === "tasks"
                  ? "inbox"
                  : "biblioteca",
            google: intent.service,
          },
        });
        return local(
          "Abri a consulta Google. Usa a API autorizada, sem inferência nem envio dos dados ao modelo.",
        );
      }
      if (intent.kind === "proposal")
        return local(
          "Confira a criação na janela de aprovação. Nenhum registro foi salvo ainda.",
          { proposal: { kind: intent.target, title: intent.title } },
        );
      if (intent.kind === "operation")
        return local(
          "Preparei a proposta. Revise os campos e confirme na janela; ainda não executei a ação.",
          { operation: intent.operation },
        );
      if (workspace.loading || workspace.error) {
        setError(workspace.error ?? "Aguarde os dados do NexOS.");
        return;
      }
      if (intent.kind === "weeklyPlan") {
        openWindow("weekly-plan", "Planejamento semanal", {kind:"weeklyPlan",minutes:intent.minutes});
        return local("Preparei uma proposta para os próximos sete dias, com limite de "+intent.minutes+" minutos de missões por dia. Nenhum horário foi reservado.");
      }
      if (intent.kind === "plan") {
        openWindow("execution-plan", "Planejar próximo bloco", {
          kind: "plan",
          minutes: intent.minutes,
        });
        return local(
          `Abri o planejamento de até ${intent.minutes} minutos com as regras do NexOS. Ele respeita os horários carregados e não reserva nem altera registros.`,
        );
      }
      if (intent.kind === "view") {
        openWindow("local-view", input.trim(), {
          kind: "data",
          data: localViewReadout(intent.view, workspace.workspace),
        });
        return local(
          "Abri o recorte dos dados carregados. Consulta local, sem IA.",
        );
      }
      if (intent.kind === "project") {
        const result = projectReadout(intent.title, workspace.workspace);
        openWindow("project-dossier", `Projeto · ${intent.title}`, {
          kind: "data",
          data: result.data,
        });
        return local(result.reply);
      }
      if (intent.kind === "complete" || intent.kind === "missionStatus") {
        const matches = workspace.workspace.missions.filter(
          (m) =>
            m.title.localeCompare(intent.title, "pt-BR", {
              sensitivity: "base",
            }) === 0 && !["Feita", "Cancelada"].includes(m.status),
        );
        if (matches.length !== 1) {
          openWindow("mission-choice", "Escolha a missão", {
            kind: "data",
            data: {
              module: "missoes",
              records: matches.length
                ? matches
                : workspace.workspace.missions
                    .filter((m) => !["Feita", "Cancelada"].includes(m.status))
                    .slice(0, 20),
            },
          });
          return local(
            "Não há uma única missão com esse título. Abra o item certo na janela; nenhuma conclusão foi executada.",
          );
        }
        if (intent.kind === "missionStatus") {
          if (matches[0].status === "Inbox")
            return local(
              "Esta missão ainda está na Caixa de entrada. Processe-a para definir seu contexto antes de iniciar ou bloquear.",
            );
          if (matches[0].status === intent.status)
            return local(
              "A missão já está nesse estado. Nenhuma operação foi preparada.",
            );
          return local(
            "Preparei a mudança de estado. Revise os dados atuais e confirme; ainda não alterei a missão.",
            {
              operation: {
                kind: "mission.edit",
                payload: {
                  id: matches[0].id,
                  title: matches[0].title,
                  status: intent.status,
                },
              },
            },
          );
        }
        return local(
          "Preparei a conclusão. Ela usa as recompensas existentes e precisa de revisão e confirmação.",
          {
            operation: {
              kind: "mission.complete",
              payload: { id: matches[0].id },
            },
          },
        );
      }
      if (intent.kind === "read") {
        await openArea(intent.area);
        return local(
          `Abri ${nexAreas[intent.area].label}. A consulta é parcial, sem IA.`,
        );
      }
      if (intent.kind === "search" || intent.kind === "overdue") {
        const result =
          intent.kind === "search"
            ? searchReadout(workspace.workspace, intent.query, intent.area)
            : overdueReadout(workspace.workspace);
        openWindow("local-search", result.title, {
          kind: "data",
          data: result.data,
        });
        return local(result.reply);
      }
      if (intent.kind === "agenda") {
        const result = dayReadout(workspace.workspace, intent.offset);
        openWindow(`agenda:${intent.offset}`, result.title, {
          kind: "data",
          data: result.data,
        });
        return local(result.reply);
      }
      if (intent.kind === "next") {
        const result = nextReadout(workspace.workspace);
        openWindow("next", "Próximo passo", {
          kind: "data",
          data: result.data,
        });
        return local(result.reply);
      }
    }
    if (/^(?:n\.?e\.?x\.?[, ]+)?preparar sequ[eê]ncia\s*:/i.test(input.trim())) return local("Sequência inválida. Use de duas a três operações independentes reconhecidas, separadas por |. Nenhuma foi preparada.");
    if (!useAI) {
      openWindow("help", "Comandos sem IA", { kind: "help" });
      return local(
        "Não reconheci um comando local seguro. Não consumi IA. Veja os exemplos ou ative “Usar IA” para uma pergunta livre.",
      );
    }
    const requestSurface = surfaceVersion.current;
    const result = await run(async (signal) => {
      // Google context is authorized for this message only, including failed attempts.
      const sharedGoogle = googleContext;
      setGoogleContext(null);
      const answer = await nexRequest<Reply>(
        "chat",
        {
          message: input,
          module,
          shareContext: share,
          googleContext: sharedGoogle,
          history: messages
            .filter((m) => m.provider !== "local")
            .slice(-4)
            .map((m) => ({ role: m.role, content: m.content })),
        },
        "POST",
        signal,
      );
      if (signal.aborted) return;
      const proposal = answer.proposal
        ? { ...answer.proposal, id: crypto.randomUUID() }
        : undefined;
      const operationId = answer.operation ? crypto.randomUUID() : undefined;
      const workflow=makeWorkflow(answer.operations);
      if(workflow)openWorkflow(workflow,surfaceVersion.current===requestSurface);
      if (proposal)
        setProposals((old) => ({ ...old, [proposal.id]: proposal }));
      openReply(
        answer,
        proposal?.id,
        operationId,
        surfaceVersion.current === requestSurface,
      );
      setMessages((old) =>
        [
          ...old,
          { role: "user" as const, content: input },
          {
            role: "assistant" as const,
            content: answer.reply,
            provider: answer.provider,
            operation: answer.operation ?? undefined,
            operationId,
            panels: answer.panels,
            proposal,
            workflow,
          },
        ].slice(-40),
      );
      return answer;
    }, "Organizando resposta");
    return result;
  }
  async function confirm(proposal: Proposal) {
    if (proposals[proposal.id]?.applied) return;
    await run(async (signal) => {
      const result = await nexRequest<{ id: string; applied: boolean }>(
        "actions",
        { ...proposal, confirmed: true },
        "POST",
        signal,
      );
      if (!result.applied) throw Error("Ação não confirmada.");
      setMessages((old) =>
        old.map((m) =>
          m.proposal?.id === proposal.id
            ? {
                ...m,
                proposal: { ...proposal, applied: true, missionId: result.id },
              }
            : m,
        ),
      );
      setProposals((old) => ({
        ...old,
        [proposal.id]: { ...proposal, applied: true, missionId: result.id },
      }));
      await refresh();
    }, "Executando ação confirmada");
  }
  async function remember(content: string) {
    return run(async (signal) => {
      await nexRequest("memories", { module, content }, "POST", signal);
      setMemories(
        await nexRequest<Memory[]>("memories", undefined, "GET", signal),
      );
      return true;
    });
  }
  async function forget(id: string) {
    await run(async (signal) => {
      await nexRequest("memories", { id }, "DELETE", signal);
      setMemories((old) => old.filter((m) => m.id !== id));
    });
  }
  async function connect(service: string) {
    await run(async (signal) => {
      const result = await nexRequest<{ url: string }>(
        "google/start",
        { service },
        "POST",
        signal,
      );
      const url = new URL(result.url);
      if (url.origin !== "https://accounts.google.com")
        throw Error("Destino Google inválido.");
      window.location.assign(url.toString());
    });
  }
  async function disconnect() {
    await run(async (signal) => {
      const result = await nexRequest<{ revoked: boolean }>(
        "google/disconnect",
        {},
        "POST",
        signal,
      );
      setStatus((old) => (old ? { ...old, google: null } : old));
      setGoogleContext(null);
      updateWindows(
        windowsRef.current.filter(
          (w) =>
            w.body.kind !== "google" &&
            !(w.body.kind === "panel" && w.body.panel.google) &&
            !(
              w.body.kind === "data" &&
              !!(w.body.data as { service?: string })?.service
            ),
        ),
      );
      if (!result.revoked)
        setError(
          "Conexão local removida. Confira e revogue também em myaccount.google.com/permissions.",
        );
    });
  }
  return {
    messages,
    useAI,
    setUseAI,
    windows,
    proposals,
    operationStates,
    settingsRequested,
    setSettingsRequested,
    setOperationState: (id: string, value: (typeof operationStates)[string]) =>
      setOperationStates((old) => ({ ...old, [id]: value })),
    openWindow,
    closeWindow,
    focusWindow,
    minimizeWindow,
    showWindows,
    openReply,
    openWorkflow,
    openArea,
    prepareProposal: (kind: "mission" | "inbox", title: string) => {
      if (!title.trim() || title.length > 200) {
        setError("Use um título de até 200 caracteres para capturar no NexOS.");
        return;
      }
      const p: Proposal = {
        id: crypto.randomUUID(),
        kind,
        title: title.trim(),
      };
      setProposals((old) => ({ ...old, [p.id]: p }));
      openWindow(`proposal:${p.id}`, "Aprovação · criação", {
        kind: "proposal",
        proposalId: p.id,
      });
    },
    prepareOperation: (operation: NexOperation) => {
      const id = crypto.randomUUID();
      openWindow(
        `operation:${id}`,
        "Aprovação · " + operationKinds[operation.kind],
        { kind: "operation", operation, operationId: id },
      );
    },
    module,
    setModule,
    share,
    setShare,
    googleContext,
    setGoogleContext,
    refreshWorkspace: refresh,
    busy,
    phase,
    error,
    setError,
    status,
    memories,
    load,
    send,
    registerMacTool,
    confirm,
    remember,
    forget,
    connect,
    disconnect,
    run,
    cancel: () => controller.current?.abort(),
    clear: () => {
      if (!locked.current) setMessages([]);
    },
  };
}
const Context = createContext<ReturnType<typeof useOwner> | null>(null);
function NexOwner({ children }: PropsWithChildren) {
  const value = useOwner();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function NexProvider({ children }: PropsWithChildren) {
  const { userId } = useNexus();
  return <NexOwner key={userId ?? "demo"}>{children}</NexOwner>;
}
export function useNex() {
  const value = useContext(Context);
  if (!value) throw Error("NexProvider ausente");
  return value;
}
