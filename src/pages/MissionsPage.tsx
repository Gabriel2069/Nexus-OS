import { OrbitStationArt } from "../components/OrbitStationArt";
import { useEntityDraft, useNavigation } from "../context/NavigationContext";
import { PageLoading } from "../components/PageLoading";
import { WorkspaceFeedback } from "../components/WorkspaceFeedback";
import { civilDate, dateKey } from "../lib/dates";
import { CosmicTexture, StellarSpark } from "../components/CosmicEnvironment";
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Crosshair,
  Filter,
  Inbox,
  LayoutGrid,
  List,
  ListChecks,
  Search,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { SurfaceCard } from "../components/SurfaceCard";
import { useNexus } from "../context/NexusContext";
import { filterMissions, executionCandidates } from "../lib/execution-plan";
import { rankMissions } from "../lib/decision-engine";
import { useLocation, navigate } from "../lib/router";
import { emitUI, UI_EVENTS } from "../lib/ui-events";
import { entityPath } from "../lib/navigation-state";
import type { NexusMission } from "../types/nexus";

type MissionView = "board" | "list" | "focus";
const isoDate = (value: string | null) =>
  value ? dateKey(new Date(value)) : "";

function dueLabel(value: string | null) {
  if (!value) return "Sem prazo";
  const date = new Date(value);
  const today = new Date();
  const diff = Math.round(
    (civilDate(dateKey(date)).getTime() - civilDate(dateKey(today)).getTime()) /
      86_400_000,
  );
  if (diff < 0) return `${Math.abs(diff)}d atrasada`;
  if (diff === 0) return "Hoje";
  if (diff === 1) return "Amanhã";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    timeZone: "America/Sao_Paulo",
  })
    .format(date)
    .replace(".", "");
}

export function MissionsPage() {
  const { drafts } = useNavigation();
  const {
    workspace,
    completeMission,
    processMission,
    loading,
    error,
    refresh,
  } = useNexus();
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState(
    () => new URLSearchParams(location.search).get("project") ?? "",
  );
  const [statusFilter, setStatusFilter] = useState(
    () => new URLSearchParams(location.search).get("status") ?? "",
  );
  const [deadlineFilter, setDeadlineFilter] = useState("");
  const [durationFilter, setDurationFilter] = useState("");
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setProjectFilter(params.get("project") ?? "");
    setStatusFilter(params.get("status") ?? "");
    if (params.get("mission")) setSelectedId(params.get("mission"));
  }, [location.search]);
  const [rank, setRank] = useState("Todos");
  const [view, setView] = useState<MissionView>(() =>
    window.matchMedia("(max-width:760px)").matches ? "list" : "board",
  );
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get("mission"),
  );
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    const open = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (
        detail?.kind === "mission" &&
        typeof detail.id === "string" &&
        !pending.current
      )
        setSelectedId(detail.id);
    };
    window.addEventListener(UI_EVENTS.inspect, open);
    return () => window.removeEventListener(UI_EVENTS.inspect, open);
  }, []);
  const [actionError, setActionError] = useState<string | null>(null);

  const baseFiltered = useMemo(
    () =>
      filterMissions(workspace.missions, {
        query,
        project: projectFilter,
        status: statusFilter,
        deadline: deadlineFilter,
        minutes: durationFilter ? Number(durationFilter) : undefined,
      }),
    [
      workspace.missions,
      query,
      projectFilter,
      statusFilter,
      deadlineFilter,
      durationFilter,
    ],
  );
  const filtered = baseFiltered.filter((mission) => rank === "Todos" || mission.rank === rank);
  const eligible = new Set(executionCandidates(workspace).map(m=>m.id));
  const rankCounts = ["D","C","B","A","S"].map(value=>({value,count:baseFiltered.filter(m=>m.rank===value).length}));
  const maxRankCount = Math.max(1,...rankCounts.map(r=>r.count));
  const inbox = filtered.filter((m) => m.status === "Inbox");
  const active = filtered.filter(
    (m) => m.status === "A fazer" || m.status === "Em andamento",
  );
  const blocked = filtered.filter((m) => m.status === "Bloqueada");
  const totalXp = active.reduce((sum, m) => sum + m.xp_base + m.xp_bonus, 0);
  const focusQueue = useMemo(
    () =>
      rankMissions(
        active.filter(m=>eligible.has(m.id)),
        workspace.checkin?.checkin_date === dateKey()
          ? workspace.checkin
          : null,
      ).map((e) => e.mission),
    [active, eligible, workspace.checkin],
  );
  const focusTarget = focusQueue[0];
  const selected = workspace.missions.find((m) => m.id === selectedId) ?? null;
  const project = selected?.project_id
    ? workspace.projects.find((p) => p.id === selected.project_id)
    : null;
  const overdueCount = active.filter(
    (m) => m.due_at && dateKey(new Date(m.due_at)) < dateKey(),
  ).length;

  useEffect(() => {
    if (!selected) return;
    const frame = requestAnimationFrame(() => {
      const element = document.querySelector<HTMLElement>(".mission-inspector");
      element?.focus({ preventScroll: true });
      if (window.matchMedia("(max-width:920px)").matches)
        element?.scrollIntoView({
          block: "start",
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "instant"
            : "smooth",
        });
    });
    return () => cancelAnimationFrame(frame);
  }, [selected?.id]);
  function inspect(id: string) {
    if (pending.current) return;
    setSelectedId(id);
    setActionError(null);
    if (window.matchMedia("(max-width:920px)").matches)
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>(".mission-inspector")?.focus(),
      );
  }
  async function patch(
    patch: Partial<
      Pick<
        NexusMission,
        | "status"
        | "priority"
        | "rank"
        | "due_at"
        | "project_id"
        | "duration_minutes"
      >
    >,
  ) {
    if (!selected || pending.current) return false;
    pending.current = true;
    setSaving(true);
    setActionError(null);
    try {
      await processMission(selected.id, patch);
      return true;
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a missão.",
      );
      return false;
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  async function finish() {
    if (!selected || pending.current) return;
    pending.current = true;
    setSaving(true);
    setActionError(null);
    try {
      await completeMission(selected.id);
      drafts.delete(JSON.stringify(["mission", selected.id]));
      setSelectedId(null);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível concluir a missão.",
      );
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  if (loading && !selected) return <PageLoading />;
  if (error && !selected)
    return <WorkspaceFeedback error={error} retry={refresh} />;

  return (
    <div className="page-stack missions-page missions-page--consultable">
      <section className="orbital-heading orbit-station-heading" data-station="missions">
        <OrbitStationArt station="missions"/>
        <div>
          <span className="eyebrow">Tarefas e ações</span>
          <h1>
            Missões
            <StellarSpark />
          </h1>
          <p>
            Consulte a fila por contexto, abra qualquer missão para decidir
            prazo, prioridade, projeto e próxima ação sem sair da tela.
          </p>
        </div>
        <button className="primary-button" onClick={() => emitUI("quickAdd")}>
          <Sparkles size={15} />
          Nova missão
        </button>
      </section>

      {error && <WorkspaceFeedback error={error} retry={refresh} />}
      {actionError && (
        <p className="orbital-action-error" role="alert">
          {actionError}
        </p>
      )}
      {selectedId && !selected && !loading && !error && (
        <p className="orbital-action-error" role="status">
          A missão solicitada não está nos dados carregados. Consulte a lista ou
          atualize seu espaço.
        </p>
      )}
      <section className="mission-command-deck" aria-label="Controle da fila">
      <section className="mission-context-strip">
        <button
          disabled={!focusTarget}
          className={focusTarget ? "has-action" : ""}
          onClick={() => focusTarget && inspect(focusTarget.id)}
        >
          <span>Próxima recomendada</span>
          <strong>{focusTarget?.title ?? "Nenhuma missão ativa"}</strong>
          <small>
            {focusTarget
              ? `${focusTarget.duration_minutes ?? 45} min · ${dueLabel(focusTarget.due_at)}`
              : "A fila está limpa"}
          </small>
        </button>
        <button
          onClick={() => {
            setDeadlineFilter("overdue");
            setView("list");
          }}
        >
          <span>Atrasadas</span>
          <strong>{overdueCount}</strong>
          <small>
            {overdueCount ? "precisam de decisão" : "nenhuma pendência vencida"}
          </small>
        </button>
        <button onClick={() => setView("board")}>
          <span>Em aberto</span>
          <strong>{active.length}</strong>
          <small>{totalXp} XP possíveis</small>
        </button>
      </section>

      <div className="mission-command-deck__controls">
      <section className="mission-toolbar">
        <div className="mission-search">
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={200}
            aria-label="Buscar missão"
            placeholder="Buscar missão…"
          />
        </div>
        <div className="view-switcher" aria-label="Visualização das missões">
          <button
            aria-pressed={view === "board"}
            className={view === "board" ? "active" : ""}
            onClick={() => setView("board")}
          >
            <LayoutGrid size={14} />
            <span>Quadro</span>
          </button>
          <button
            aria-pressed={view === "list"}
            className={view === "list" ? "active" : ""}
            onClick={() => setView("list")}
          >
            <List size={14} />
            <span>Lista</span>
          </button>
          <button
            aria-pressed={view === "focus"}
            className={view === "focus" ? "active" : ""}
            onClick={() => setView("focus")}
          >
            <Crosshair size={14} />
            <span>Foco</span>
          </button>
        </div>
        <div className="mission-rank-spectrum" aria-label="Filtrar por rank">
          <div><span className="eyebrow">Distribuição / recorte atual</span><button type="button" aria-pressed={rank==="Todos"} onClick={()=>setRank("Todos")}>Todos · {baseFiltered.length}</button></div>
          <div className="mission-rank-spectrum__bars">{rankCounts.map(({value,count})=><button key={value} type="button" aria-label={`Rank ${value}, ${count} missões`} aria-pressed={rank===value} onClick={()=>setRank(value)}><span>{count}</span><i><b style={{height:(100*count/maxRankCount)+"%"}}/></i><strong>{value}</strong></button>)}</div>
        </div>
        <div className="mission-potential">
          <Zap size={14} />
          <span>{totalXp} XP em aberto</span>
        </div>
      </section>

      <section className="execution-filters" aria-label="Recorte das missões">
        <label>
          Projeto
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="Projeto das missões"
          >
            <option value="">Todos os projetos</option>
            <option value="none">Sem projeto</option>
            {workspace.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            {projectFilter &&
              projectFilter !== "none" &&
              !workspace.projects.some((p) => p.id === projectFilter) && (
                <option value={projectFilter}>Projeto não carregado</option>
              )}
          </select>
        </label>
        <label>
          Estado
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setView("list");
            }}
            aria-label="Estado das missões"
          >
            <option value="">Todos os estados</option>
            {[
              "Inbox",
              "A fazer",
              "Em andamento",
              "Bloqueada",
              "Feita",
              "Cancelada",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Prazo
          <select
            value={deadlineFilter}
            onChange={(e) => {
              setDeadlineFilter(e.target.value);
              setView("list");
            }}
            aria-label="Prazo das missões"
          >
            <option value="">Qualquer prazo</option>
            <option value="today">Hoje</option>
            <option value="overdue">Atrasadas em execução</option>
            <option value="none">Sem prazo</option>
          </select>
        </label>
        <label>
          Duração
          <select
            value={durationFilter}
            onChange={(e) => setDurationFilter(e.target.value)}
            aria-label="Duração das missões"
          >
            <option value="">Qualquer duração</option>
            {[25, 45, 90].map((m) => (
              <option key={m} value={m}>
                Até {m} min
              </option>
            ))}
          </select>
        </label>
        <button
          className="text-button"
          onClick={() => {
            setQuery("");
            setRank("Todos");
            setProjectFilter("");
            setStatusFilter("");
            setDeadlineFilter("");
            setDurationFilter("");
          }}
        >
          Limpar filtros
        </button>
        <span role="status">
          {filtered.length} de {workspace.missions.length} carregadas · duração
          ausente: estimativa de 45 min
        </span>
      </section>

      </div>
      </section>
      <div className="mission-queue-heading"><span className="eyebrow">Operações / fila ativa</span><h2>{view === "board" ? "Quadro de execução" : view === "focus" ? "Próxima operação" : "Registro de missões"}</h2></div>
      <section
        className={`mission-workspace ${selected ? "has-inspector" : ""}`}
      >
        <div className="mission-workspace__main">
          {view === "board" && (
            <section className="kanban-grid kanban-grid--advanced">
              <MissionColumn
                title="Inbox"
                icon={Inbox}
                missions={inbox}
                inspect={inspect}
                empty="Tudo processado."
              />
              <MissionColumn
                title="A fazer"
                icon={ListChecks}
                missions={active}
                inspect={inspect}
                empty="Nenhuma missão ativa."
                primary
              />
              <MissionColumn
                title="Bloqueadas"
                icon={Circle}
                missions={blocked}
                inspect={inspect}
                empty="Sem bloqueios."
              />
            </section>
          )}

          {view === "list" && (
            <SurfaceCard eyebrow="Lista" title={`${filtered.length} missões`}>
              <div className="mission-list-view">
                {filtered.map((m) => (
                  <button
                    className={`mission-list-row mission-list-row--button ${selectedId === m.id ? "selected" : ""}`}
                    data-mission-id={m.id}
                    key={m.id}
                    onClick={() => inspect(m.id)}
                  >
                    <span className={`rank-chip rank-${m.rank.toLowerCase()}`}>
                      {m.rank}
                    </span>
                    <div className="mission-list-row__main">
                      <strong>{m.title}</strong>
                      <small>{m.notes || m.status}</small>
                    </div>
                    <span className="mission-list-cell">{m.priority}</span>
                    <span className="mission-list-cell">
                      {m.duration_minutes ?? 45} min
                    </span>
                    <span className="mission-list-cell">
                      {dueLabel(m.due_at)}
                    </span>
                    <Crosshair size={15} />
                  </button>
                ))}
                {!filtered.length && (
                  <div className="empty-state-modern">
                    Nenhuma missão corresponde aos filtros.
                  </div>
                )}
              </div>
            </SurfaceCard>
          )}

          {view === "focus" && (
            <section className="mission-focus-view">
              <article className="mission-focus-hero">
                <CosmicTexture />
                {focusTarget ? (
                  <>
                    <div>
                      <span className="eyebrow">Próxima missão</span>
                      <h2>{focusTarget.title}</h2>
                      <p>
                        {focusTarget.notes ||
                          `${focusTarget.priority} · Rank ${focusTarget.rank} · ${dueLabel(focusTarget.due_at)}.`}
                      </p>
                    </div>
                    <div>
                      <div className="mission-meta">
                        <span
                          className={`rank-chip rank-${focusTarget.rank.toLowerCase()}`}
                        >
                          {focusTarget.rank}
                        </span>
                        <span>{focusTarget.duration_minutes ?? 45} min</span>
                        <span>
                          +{focusTarget.xp_base + focusTarget.xp_bonus} XP
                        </span>
                      </div>
                      <div className="now-actions">
                        <button
                          className="primary-button"
                          onClick={() =>
                            navigate(
                              `/foco?minutes=${focusTarget.duration_minutes ?? 45}&mission=${focusTarget.id}`,
                            )
                          }
                        >
                          Abrir foco
                        </button>
                        <button
                          className="secondary-button"
                          onClick={() => inspect(focusTarget.id)}
                        >
                          Consultar
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <span className="eyebrow">Sem missão ativa</span>
                      <h2>Nada pendente aqui.</h2>
                      <p>
                        Você pode capturar uma nova ação ou revisar a Inbox.
                      </p>
                    </div>
                    <button
                      className="secondary-button"
                      onClick={() => emitUI("quickAdd")}
                    >
                      Criar missão
                    </button>
                  </>
                )}
              </article>
              <SurfaceCard eyebrow="Depois" title="Próximas da fila">
                <div className="mission-queue">
                  {focusQueue.slice(1, 6).map((m, index) => (
                    <button key={m.id} onClick={() => inspect(m.id)}>
                      <span
                        className={`rank-chip rank-${m.rank.toLowerCase()}`}
                      >
                        {m.rank}
                      </span>
                      <div>
                        <strong>{m.title}</strong>
                        <small>
                          #{index + 2} · {m.priority} ·{" "}
                          {m.duration_minutes ?? 45} min · {dueLabel(m.due_at)}
                        </small>
                      </div>
                      <Crosshair size={15} />
                    </button>
                  ))}
                  {focusQueue.length <= 1 && (
                    <div className="empty-compact">
                      Sem outras missões na fila.
                    </div>
                  )}
                </div>
              </SurfaceCard>
            </section>
          )}
        </div>

        {selected && (
          <aside
            className="mission-inspector"
            tabIndex={-1}
            aria-label="Detalhes da missão"
            aria-busy={saving}
          >
            <SurfaceCard tone="rose" className="entity-inspector">
              <div className="entity-inspector__header">
                <div>
                  <span className="eyebrow">Missão selecionada</span>
                  <h2>{selected.title}</h2>
                </div>
                <button
                  className="icon-button"
                  disabled={saving}
                  onClick={() => {
                    const id = selectedId;
                    setSelectedId(null);
                    requestAnimationFrame(() =>
                      document
                        .querySelector<HTMLElement>(
                          `[data-mission-id="${CSS.escape(id ?? "")}"]`,
                        )
                        ?.focus(),
                    );
                  }}
                  aria-label="Fechar missão"
                >
                  <X size={16} />
                </button>
              </div>
              {selected.notes && <p className="panel-copy">{selected.notes}</p>}
              <div className="entity-inspector__meta">
                <span
                  className={`rank-chip rank-${selected.rank.toLowerCase()}`}
                >
                  {selected.rank}
                </span>
                <span>{selected.duration_minutes ?? 45} min</span>
                <span>+{selected.xp_base + selected.xp_bonus} XP</span>
                <span>{dueLabel(selected.due_at)}</span>
              </div>
              <div className="entity-inspector__actions">
                <button
                  className="primary-button"
                  disabled={
                    saving ||
                    ["Feita", "Cancelada", "Inbox"].includes(selected.status)
                  }
                  onClick={() =>
                    navigate(
                      `/foco?minutes=${selected.duration_minutes ?? 45}&mission=${selected.id}`,
                    )
                  }
                >
                  <Crosshair size={15} />
                  Focar
                </button>
                <button
                  className="secondary-button completion-button"
                  disabled={
                    saving ||
                    Boolean(error) ||
                    ["Feita", "Cancelada", "Inbox"].includes(selected.status)
                  }
                  onClick={() => void finish()}
                >
                  <CheckCircle2 size={15} />
                  Concluir
                </button>
              </div>
            </SurfaceCard>

            <SurfaceCard eyebrow="Decisão" title="Organizar esta missão">
              <MissionDecision
                key={selected.id}
                mission={selected}
                projects={workspace.projects}
                busy={saving || Boolean(error)}
                save={patch}
              />
            </SurfaceCard>
            <SurfaceCard
              tone="violet"
              eyebrow="Contexto"
              title={
                project ? "Projeto relacionado" : "Sem projeto relacionado"
              }
            >
              {project ? (
                <button
                  className="context-linked-entity"
                  onClick={() => navigate(entityPath("project", project.id))}
                >
                  <div>
                    <strong>{project.name}</strong>
                    <span>
                      {project.progress}% ·{" "}
                      {project.next_action || "sem próxima ação"}
                    </span>
                  </div>
                  <ArrowRightIcon />
                </button>
              ) : (
                <p className="panel-copy">
                  Se esta ação pertence a um resultado maior, ligue-a a um
                  projeto acima. Caso contrário, ela pode continuar
                  independente.
                </p>
              )}
              {selected.due_at && (
                <button
                  className="text-button inspector-calendar-link"
                  onClick={() =>
                    navigate(`/calendario?date=${isoDate(selected.due_at)}`)
                  }
                >
                  <CalendarDays size={14} />
                  Ver no calendário
                </button>
              )}
            </SurfaceCard>
          </aside>
        )}
      </section>
    </div>
  );
}

function ArrowRightIcon() {
  return <span aria-hidden="true">→</span>;
}
function MissionColumn({
  title,
  icon: Icon,
  missions,
  inspect,
  empty,
  primary = false,
}: {
  title: string;
  icon: typeof Inbox;
  missions: ReturnType<typeof useNexus>["workspace"]["missions"];
  inspect: (id: string) => void;
  empty: string;
  primary?: boolean;
}) {
  return (
    <SurfaceCard
      className={`mission-column-modern ${primary ? "mission-column-modern--primary" : ""}`}
      title={title}
      action={<span className="column-count">{missions.length}</span>}
    >
      <div className="mission-stack">
        {missions.map((m) => (
          <button
            className="mission-card-modern mission-card-modern--button"
            data-mission-id={m.id}
            key={m.id}
            onClick={() => inspect(m.id)}
          >
            <CosmicTexture />
            <header>
              <span className={`rank-chip rank-${m.rank.toLowerCase()}`}>
                {m.rank}
              </span>
              <span>{m.priority}</span>
            </header>
            <strong>{m.title}</strong>
            {m.notes && <p>{m.notes}</p>}
            <footer>
              <div>
                <span>{m.duration_minutes ?? 45}m</span>
                <span>+{m.xp_base + m.xp_bonus} XP</span>
                <span>{dueLabel(m.due_at)}</span>
              </div>
              <Crosshair size={16} />
            </footer>
          </button>
        ))}
        {!missions.length && (
          <div className="empty-column">
            <Icon size={19} />
            <span>{empty}</span>
          </div>
        )}
      </div>
    </SurfaceCard>
  );
}

function MissionDecision({
  mission,
  projects,
  busy,
  save,
}: {
  mission: NexusMission;
  projects: ReturnType<typeof useNexus>["workspace"]["projects"];
  busy: boolean;
  save: (
    patch: Partial<
      Pick<
        NexusMission,
        | "status"
        | "priority"
        | "rank"
        | "due_at"
        | "project_id"
        | "duration_minutes"
      >
    >,
  ) => Promise<boolean>;
}) {
  const [draft, setDraft, clearDraft] = useEntityDraft(
    ["mission", mission.id],
    {
      status: mission.status,
      priority: mission.priority,
      rank: mission.rank,
      project: mission.project_id ?? "",
      date: isoDate(mission.due_at),
      duration: mission.duration_minutes
        ? String(mission.duration_minutes)
        : "",
    },
  );
  const [saved, setSaved] = useState(false);
  const terminal = mission.status === "Feita";
  const field = <K extends keyof typeof draft>(
    key: K,
    value: (typeof draft)[K],
  ) => {
    setSaved(false);
    setDraft((d) => ({ ...d, [key]: value }));
  };
  return (
    <form
      className="stellar-decision"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || terminal) return;
        const success = await save({
          status: draft.status,
          priority: draft.priority,
          rank: draft.rank,
          project_id: draft.project || null,
          duration_minutes: draft.duration?.trim()
            ? Number(draft.duration)
            : null,
          due_at: draft.date ? `${draft.date}T23:59:00-03:00` : null,
        });
        if (success) clearDraft();
        setSaved(success);
      }}
    >
      <p className="entity-draft-hint">
        Troque de área sem perder o rascunho. Salve antes de atualizar a página.
      </p>
      <fieldset disabled={busy || terminal}>
        <div className="inspector-form-grid">
          <label>
            <span>Status</span>
            <select
              value={draft.status}
              onChange={(e) =>
                field("status", e.target.value as NexusMission["status"])
              }
            >
              {[
                "Inbox",
                "A fazer",
                "Em andamento",
                "Bloqueada",
                "Cancelada",
                ...(terminal ? ["Feita"] : []),
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Prioridade</span>
            <select
              value={draft.priority}
              onChange={(e) =>
                field("priority", e.target.value as NexusMission["priority"])
              }
            >
              {["Baixa", "Média", "Alta", "Crítica"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Rank</span>
            <select
              value={draft.rank}
              onChange={(e) =>
                field("rank", e.target.value as NexusMission["rank"])
              }
            >
              {["D", "C", "B", "A", "S"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Projeto</span>
            <select
              value={draft.project}
              onChange={(e) => field("project", e.target.value)}
            >
              <option value="">Sem projeto</option>
              {projects.map((p) => (
                <option value={p.id} key={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Duração estimada · minutos</span>
            <input
              type="number"
              min="1"
              max="240"
              step="1"
              value={draft.duration ?? ""}
              onChange={(e) => field("duration", e.target.value)}
              placeholder="Sem duração: estimativa de 45"
            />
          </label>
          <label className="inspector-form-grid__wide">
            <span>Prazo</span>
            <input
              type="date"
              value={draft.date}
              onChange={(e) => field("date", e.target.value)}
            />
          </label>
        </div>
        <button className="primary-button" type="submit">
          {busy ? "Salvando…" : "Salvar missão"}
        </button>
      </fieldset>
      {saved && <p role="status">Alterações salvas.</p>}
    </form>
  );
}
