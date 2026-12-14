import { OrbitWeekAtlas } from "../components/OrbitWeekAtlas";
import { OrbitStationArt } from "../components/OrbitStationArt";
import { StellarSpark } from "../components/CosmicEnvironment";
import { civilDate, dateKey, monthDate, shiftDate } from "../lib/dates";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Focus,
  Plus,
  RotateCcw,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { PageLoading } from "../components/PageLoading";
import { WorkspaceFeedback } from "../components/WorkspaceFeedback";
import { SurfaceCard } from "../components/SurfaceCard";
import { useNexus } from "../context/NexusContext";
import { navigate } from "../lib/router";
import { supabase } from "../lib/supabase";
import { emitUI } from "../lib/ui-events";
import { occurrencesForDay, upcomingOccurrences } from "../lib/routine-context";
import type { CalendarOccurrence } from "../lib/routine-context";
import { calendarCapacity } from "../lib/time-capacity";

const weekday = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
const TZ = "America/Sao_Paulo";
const iso = dateKey;
const time = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(date);
const fullDate = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  }).format(date);
const compactDate = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    timeZone: TZ,
  })
    .format(date)
    .replace(".", "");
const categoryTone: Record<string, string> = {
  school: "blue",
  class: "cyan",
  study: "violet",
  exam: "rose",
  health: "green",
  recovery: "slate",
  sleep: "slate",
  personal: "green",
  family: "green",
  social: "rose",
};
const categoryName: Record<string, string> = {
  school: "Escola",
  class: "Aula",
  study: "Estudo",
  exam: "Prova",
  health: "Saúde",
  recovery: "Pausa",
  sleep: "Sono",
  personal: "Pessoal",
  family: "Família",
  social: "Social",
};

function initialDate() {
  const value = new URLSearchParams(window.location.search).get("date");
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = civilDate(value);
    if (!Number.isNaN(parsed.getTime()) && dateKey(parsed) === value)
      return parsed;
  }
  return civilDate(dateKey());
}
function atLocal(date: Date, hhmm: string) {
  return new Date(`${iso(date)}T${hhmm}:00-03:00`);
}
function isTimed(event: CalendarOccurrence) {
  return event.end.getTime() - event.start.getTime() < 20 * 60 * 60_000;
}
function focusPreset(minutes: number) {
  return minutes >= 90 ? 90 : minutes >= 60 ? 60 : minutes >= 45 ? 45 : 25;
}

function freeWindows(date: Date, events: CalendarOccurrence[], now: Date) {
  if (iso(date) < iso(now)) return [];
  const start = atLocal(date, "07:00");
  const end = atLocal(date, "22:00");
  const lower = iso(date) === iso(now) && now > start ? now : start;
  return calendarCapacity(events, lower, end).windows.filter(window => window.minutes >= 25);
}

export function CalendarPage() {
  const { workspace, userId, refresh, completeMission, loading, error } =
    useNexus();
  const now = new Date();
  const actionPending = useRef(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [completing, setCompleting] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [view, setView] = useState<"month" | "week">("month");
  const [cursor, setCursor] = useState(() => {
    const d = initialDate();
    return monthDate(d.getUTCFullYear(), d.getUTCMonth());
  });
  const [expandedEvent, setExpandedEvent] = useState<string | null>(null);
  const [updatingEvent, setUpdatingEvent] = useState<string | null>(null);
  const year = cursor.getUTCFullYear();
  const month = cursor.getUTCMonth();
  const monthLabel = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: TZ,
  }).format(cursor);
  const cells = useMemo(() => {
    const first = monthDate(year, month);
    const start = monthDate(year, month, 1 - first.getUTCDay());
    return Array.from({ length: 42 }, (_, i) => {
      return shiftDate(start, i);
    });
  }, [year, month]);
  const missionsByDate = useMemo(() => {
    const map = new Map<string, typeof workspace.missions>();
    workspace.missions.forEach((mission) => {
      if (
        !mission.due_at ||
        ["Inbox", "Feita", "Cancelada"].includes(mission.status)
      )
        return;
      const key = iso(new Date(mission.due_at));
      map.set(key, [...(map.get(key) ?? []), mission]);
    });
    return map;
  }, [workspace.missions]);
  const selectedEvents = useMemo(
    () => occurrencesForDay(workspace.calendarCommitments, selectedDate),
    [workspace.calendarCommitments, selectedDate],
  );
  const selectedMissions = missionsByDate.get(iso(selectedDate)) ?? [];
  const windows = freeWindows(selectedDate, selectedEvents, now);
  const busyMinutes = calendarCapacity(
    selectedEvents,
    atLocal(selectedDate, "00:00"),
    atLocal(shiftDate(selectedDate, 1), "00:00"),
  ).busyMinutes;
  const weekStart = shiftDate(selectedDate, -selectedDate.getUTCDay());
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = shiftDate(weekStart, index);
    const events = occurrencesForDay(workspace.calendarCommitments, date);
    const capacity = calendarCapacity(events, atLocal(date, "07:00"), atLocal(date, "22:00"));
    const missions = missionsByDate.get(iso(date)) ?? [];
    return { date, events, capacity, missions };
  });
  const upcomingCalendar = useMemo(
    () =>
      upcomingOccurrences(workspace.calendarCommitments, now, 16)
        .filter((event) => !["sleep", "recovery"].includes(event.category))
        .slice(0, 6),
    [workspace.calendarCommitments, now],
  );
  const selectedIsToday = iso(selectedDate) === iso(now);

  function selectDay(date: Date) {
    const next = civilDate(iso(date));
    setSelectedDate(next);
    setExpandedEvent(null);
    if (next.getUTCMonth() !== month || next.getUTCFullYear() !== year)
      setCursor(monthDate(next.getUTCFullYear(), next.getUTCMonth()));
    window.history.replaceState({}, "", `/calendario?date=${iso(next)}`);
    if (window.matchMedia("(max-width:760px)").matches)
      window.setTimeout(
        () =>
          document.querySelector(".calendar-day-inspector")?.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
              .matches
              ? "instant"
              : "smooth",
            block: "start",
          }),
        80,
      );
  }
  function shiftSelected(days: number) {
    selectDay(shiftDate(selectedDate, days));
  }
  function goToday() {
    const today = civilDate(dateKey());
    setCursor(monthDate(today.getUTCFullYear(), today.getUTCMonth()));
    selectDay(today);
  }
  function addForSelected() {
    emitUI("quickAdd", { type: "mission", dueDate: iso(selectedDate) });
  }
  async function toggleConditional(event: CalendarOccurrence) {
    if (actionPending.current) return;
    actionPending.current = true;
    setUpdatingEvent(event.sourceId);
    setActionError(null);
    try {
      if (!userId)
        throw new Error("Entre na sua conta para atualizar este compromisso.");
      const { error } = await supabase
        .from("calendar_commitments")
        .update({
          is_optional: !event.isOptional,
          updated_at: new Date().toISOString(),
        })
        .eq("id", event.sourceId)
        .eq("user_id", userId);
      if (error) throw error;
      await refresh();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível atualizar o compromisso.",
      );
    } finally {
      setUpdatingEvent(null);
      actionPending.current = false;
    }
  }
  async function finishMission(id: string) {
    if (actionPending.current) return;
    actionPending.current = true;
    setCompleting(id);
    setActionError(null);
    try {
      await completeMission(id);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível concluir a missão.",
      );
    } finally {
      setCompleting(null);
      actionPending.current = false;
    }
  }

  const canToggle = (event: CalendarOccurrence) =>
    event.isOptional ||
    /condicional|substitutiva/i.test(`${event.title} ${event.note ?? ""}`);

  if (loading) return <PageLoading />;
  if (error) return <WorkspaceFeedback error={error} retry={refresh} />;

  return (
    <div className="page-stack calendar-page calendar-page--connected calendar-page--consultable">
      <section className="orbital-heading orbit-station-heading" data-station="calendar">
        <OrbitStationArt station="calendar"/>
        <div>
          <span className="eyebrow">Seu tempo</span>
          <h1>
            Calendário
            <StellarSpark />
          </h1>
          <p>
            Compromissos, capacidade da semana, prazos e janelas livres.
          </p>
        </div>
        <button className="primary-button" onClick={addForSelected}>
          <CalendarPlus size={16} />
          Missão em {selectedIsToday ? "hoje" : compactDate(selectedDate)}
        </button>
      </section>
      {actionError && (
        <p className="orbital-action-error" role="alert">
          {actionError}
        </p>
      )}
      <section className="calendar-layout calendar-layout--consultable">
        <div className="calendar-chart-column">
        <OrbitWeekAtlas days={weekDays} selectedDate={selectedDate} onSelect={selectDay} onShift={shiftSelected}/>
        <SurfaceCard className="calendar-card">
          <div className="calendar-toolbar">
            <strong>{view === "month" ? monthLabel : compactDate(weekStart) + " · " + compactDate(shiftDate(weekStart, 6))}</strong>
            <div>
              <button
                aria-label={view === "month" ? "Mês anterior" : "Semana anterior"}
                className="icon-button"
                onClick={() => view === "month" ? setCursor(monthDate(year, month - 1)) : shiftSelected(-7)}
              >
                <ChevronLeft size={16} />
              </button>
              <button className="text-button" onClick={goToday}>
                Hoje
              </button>
              <button
                aria-label={view === "month" ? "Próximo mês" : "Próxima semana"}
                className="icon-button"
                onClick={() => view === "month" ? setCursor(monthDate(year, month + 1)) : shiftSelected(7)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
          <div className="view-switcher" aria-label="Visualização do calendário">
            <button className={view === "month" ? "active" : ""} aria-pressed={view === "month"} onClick={() => setView("month")}>Mês</button>
            <button className={view === "week" ? "active" : ""} aria-pressed={view === "week"} onClick={() => setView("week")}>Semana</button>
          </div>
          {view === "month" ? <>
          <div className="calendar-weekdays">
            {weekday.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="calendar-grid">
            {cells.map((date) => {
              const key = iso(date);
              const fixed = occurrencesForDay(
                workspace.calendarCommitments,
                date,
              ).filter(
                (event) => !["sleep", "recovery"].includes(event.category),
              );
              const missions = missionsByDate.get(key) ?? [];
              const today = key === iso(now);
              const selected = key === iso(selectedDate);
              const muted = date.getUTCMonth() !== month;
              const total = fixed.length + missions.length;
              return (
                <button
                  type="button"
                  tabIndex={
                    selected ||
                    (!cells.some((cell) => iso(cell) === iso(selectedDate)) &&
                      key === iso(cursor))
                      ? 0
                      : -1
                  }
                  id={`calendar-day-${key}`}
                  aria-current={today ? "date" : undefined}
                  aria-pressed={selected}
                  aria-label={`${fullDate(date)} · ${total} itens`}
                  className={`calendar-day calendar-day--button ${today ? "today" : ""} ${selected ? "selected" : ""} ${muted ? "muted" : ""}`}
                  key={key}
                  onClick={() => selectDay(date)}
                  onKeyDown={(e) => {
                    const offset =
                      e.key === "ArrowLeft"
                        ? -1
                        : e.key === "ArrowRight"
                          ? 1
                          : e.key === "ArrowUp"
                            ? -7
                            : e.key === "ArrowDown"
                              ? 7
                              : e.key === "Home"
                                ? -date.getUTCDay()
                                : e.key === "End"
                                  ? 6 - date.getUTCDay()
                                  : null;
                    if (offset === null) return;
                    e.preventDefault();
                    const next = shiftDate(date, offset);
                    selectDay(next);
                    requestAnimationFrame(() =>
                      document
                        .getElementById(`calendar-day-${iso(next)}`)
                        ?.focus(),
                    );
                  }}
                >
                  <span className="calendar-number">{date.getUTCDate()}</span>
                  <div className="calendar-events calendar-events--desktop">
                    {fixed.slice(0, 2).map((event) => (
                      <span
                        key={event.id}
                        className={`calendar-event calendar-event--${categoryTone[event.category] ?? "slate"} ${event.isOptional ? "is-optional" : ""}`}
                      >
                        {event.isOptional
                          ? "se necessário · "
                          : `${time(event.start)} `}
                        {event.title}
                      </span>
                    ))}
                    {missions.slice(0, 1).map((mission) => (
                      <span
                        key={mission.id}
                        className={`calendar-event rank-${mission.rank.toLowerCase()}`}
                      >
                        {mission.title}
                      </span>
                    ))}
                    {total >
                      Math.min(fixed.length, 2) +
                        Math.min(missions.length, 1) && (
                      <small>
                        +
                        {total -
                          Math.min(fixed.length, 2) -
                          Math.min(missions.length, 1)}
                      </small>
                    )}
                  </div>
                  <div className="calendar-dots" aria-hidden="true">
                    {fixed.slice(0, 4).map((event) => (
                      <i
                        className={`tone-bg-${categoryTone[event.category] ?? "slate"} ${event.isOptional ? "is-optional" : ""}`}
                        key={event.id}
                      />
                    ))}
                    {missions.slice(0, 2).map((mission) => (
                      <i
                        className={`rank-${mission.rank.toLowerCase()}`}
                        key={mission.id}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
          </> : (
            <div className="calendar-week-overview">
              <p className="panel-copy">Disponibilidade estimada entre 7h e 22h, com sono e recuperação registrados protegidos. Compromissos opcionais e eventos longos não bloqueiam automaticamente. Somente agenda NexOS carregada.</p>
              <div className="free-window-list">
                {weekDays.map(({date, events, capacity, missions}) => (
                  <button key={iso(date)} className="free-window calendar-week-row" aria-pressed={iso(date) === iso(selectedDate)} aria-label={fullDate(date)} onClick={() => selectDay(date)}>
                    <div>
                      <strong>{compactDate(date)}</strong>
                      <span>{events.length} compromissos · {missions.length} missões</span>
                    </div>
                    <div className="calendar-week-capacity">
                      <div className="calendar-day-band" aria-hidden="true"><span style={{width: Math.min(100, capacity.busyMinutes / 900 * 100) + "%"}}/></div>
                      <span>{Math.floor(capacity.freeMinutes / 60)}h {capacity.freeMinutes % 60}min sem bloqueio</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

        </SurfaceCard>
        <SurfaceCard
          tone="green"
          eyebrow="Espaço disponível"
          title={windows.length ? "Janelas livres" : "Sem janela longa"}
        >
          <div className="free-window-list">
            {windows.slice(0, 4).map((window, index) => {
              const preset = focusPreset(window.minutes);
              const current =
                selectedIsToday &&
                index === 0 &&
                window.start <= now &&
                window.end > now;
              return (
                <div
                  className="free-window"
                  key={`${window.start.toISOString()}-${window.end.toISOString()}`}
                >
                  <div>
                    <strong>
                      {time(window.start)}–{time(window.end)}
                    </strong>
                    <span>{window.minutes} min livres</span>
                  </div>
                  {current && (
                    <button
                      className="secondary-button"
                      onClick={() => navigate(`/foco?minutes=${preset}`)}
                    >
                      <Focus size={14} />
                      Foco {preset}
                    </button>
                  )}
                </div>
              );
            })}
            {!windows.length && (
              <p className="panel-copy">
                Entre 7h e 22h não há um intervalo livre de pelo menos 25
                minutos neste dia.
              </p>
            )}
          </div>
        </SurfaceCard>
        </div>
        <aside className="calendar-agenda calendar-day-inspector">
          <SurfaceCard tone="blue" className="day-inspector-card">
            <div className="day-inspector__header">
              <div>
                <span className="eyebrow">Dia selecionado</span>
                <h2>{fullDate(selectedDate)}</h2>
              </div>
              <div>
                <button
                  className="icon-button"
                  aria-label="Dia anterior"
                  onClick={() => shiftSelected(-1)}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  className="icon-button"
                  aria-label="Próximo dia"
                  onClick={() => shiftSelected(1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
            <div className="calendar-day-band" aria-label={`${Math.round(busyMinutes)} minutos ocupados no dia`}><span style={{width: Math.max(0,Math.min(100,busyMinutes/1440*100))+"%"}}/></div>
            <div className="day-inspector__metrics">
              <span>
                <strong>
                  {selectedEvents.filter((e) => !e.isOptional).length}
                </strong>{" "}
                compromissos
              </span>
              <span>
                <strong>{selectedMissions.length}</strong> missões
              </span>
              <span>
                <strong>{Math.round((busyMinutes / 60) * 10) / 10}h</strong>{" "}
                ocupadas
              </span>
            </div>
            <div className="day-inspector__actions">
              <button className="primary-button" onClick={addForSelected}>
                <Plus size={15} />
                Nova missão
              </button>
              {!selectedIsToday && (
                <button className="secondary-button" onClick={goToday}>
                  <RotateCcw size={15} />
                  Voltar a hoje
                </button>
              )}
            </div>
          </SurfaceCard>
          <SurfaceCard
            eyebrow="Agenda"
            title={
              selectedEvents.length || selectedMissions.length
                ? "Tudo deste dia"
                : "Dia sem itens"
            }
          >
            <div className="day-detail-list">
              {selectedEvents.map((event) => {
                const expanded = expandedEvent === event.id;
                return (
                  <article
                    className={`day-detail-item ${event.isOptional ? "is-optional" : ""}`}
                    key={event.id}
                  >
                    <button
                      className="day-detail-item__main"
                      aria-expanded={expanded}
                      onClick={() =>
                        setExpandedEvent(expanded ? null : event.id)
                      }
                    >
                      <span
                        className={`agenda-category tone-${categoryTone[event.category] ?? "slate"}`}
                      >
                        <Clock3 size={14} />
                      </span>
                      <div>
                        <small>
                          {isTimed(event)
                            ? `${time(event.start)}–${time(event.end)}`
                            : "dia inteiro"}{" "}
                          · {categoryName[event.category] ?? event.category}
                        </small>
                        <strong>{event.title}</strong>
                      </div>
                      <ArrowRight
                        className={expanded ? "is-rotated" : ""}
                        size={14}
                      />
                    </button>
                    {expanded && (
                      <div className="day-detail-item__expanded">
                        <p>{event.note || "Sem observações adicionais."}</p>
                        {event.isOptional && (
                          <span className="conditional-note">
                            Este item é condicional e não ocupa sua rotina
                            enquanto permanecer assim.
                          </span>
                        )}
                        {canToggle(event) && (
                          <button
                            className="text-button"
                            disabled={Boolean(updatingEvent || completing)}
                            onClick={() => void toggleConditional(event)}
                          >
                            {event.isOptional
                              ? "Considerar como compromisso real"
                              : "Voltar a tratar como condicional"}
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
              {selectedMissions.map((mission) => (
                <article className="day-mission-item" key={mission.id}>
                  <span
                    className={`rank-chip rank-${mission.rank.toLowerCase()}`}
                  >
                    {mission.rank}
                  </span>
                  <div>
                    <strong>{mission.title}</strong>
                    <small>
                      {mission.duration_minutes
                        ? `${mission.duration_minutes} min · `
                        : ""}
                      {mission.priority}
                    </small>
                  </div>
                  <div className="day-mission-actions">
                    {selectedIsToday && (
                      <button
                        className="icon-button"
                        aria-label={`Focar em ${mission.title}`}
                        onClick={() =>
                          navigate(
                            `/foco?minutes=${mission.duration_minutes ?? 45}&mission=${mission.id}`,
                          )
                        }
                      >
                        <Focus size={14} />
                      </button>
                    )}
                    <button
                      className="icon-button"
                      aria-label={`Concluir ${mission.title}`}
                      disabled={Boolean(completing || updatingEvent)}
                      onClick={() => void finishMission(mission.id)}
                    >
                      <CheckCircle2 size={15} />
                    </button>
                  </div>
                </article>
              ))}
              {!selectedEvents.length && !selectedMissions.length && (
                <div className="empty-compact">
                  <CalendarDays size={17} />
                  Nada marcado. Esse dia pode continuar livre.
                </div>
              )}
            </div>
          </SurfaceCard>
        </aside>
      </section>
      <section className="calendar-horizon">
        <SurfaceCard
          tone="slate"
          eyebrow="Adiante"
          title="Próximos compromissos"
        >
          <div className="agenda-list">
            {upcomingCalendar.map((event) => (
              <button
                className={`agenda-item agenda-item--calendar agenda-item--button ${event.isOptional ? "agenda-item--optional" : ""}`}
                key={event.id}
                onClick={() => selectDay(event.start)}
              >
                <span
                  className={`agenda-category tone-${categoryTone[event.category] ?? "slate"}`}
                >
                  <CalendarDays size={14} />
                </span>
                <div>
                  <strong>{event.title}</strong>
                  <small>
                    {compactDate(event.start)} ·{" "}
                    {event.isOptional ? "se necessário" : time(event.start)}
                  </small>
                </div>
              </button>
            ))}
            {!upcomingCalendar.length && (
              <p className="panel-copy">
                Nenhum próximo compromisso cadastrado.
              </p>
            )}
          </div>
        </SurfaceCard>
      </section>
    </div>
  );
}
