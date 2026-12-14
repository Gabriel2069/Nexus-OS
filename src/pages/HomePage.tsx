import { destinations, useNavigation } from "../context/NavigationContext";
import { entityPath } from "../lib/navigation-state";
import { emitUI } from "../lib/ui-events";
import { StellarSpark } from "../components/CosmicEnvironment";
import { CosmicTexture } from "../components/CosmicEnvironment";
import {
  ArrowRight,
  Compass,
  Plus,
  Search,
  BriefcaseBusiness,
  ListChecks,
  Inbox,
  CalendarClock,
  CalendarDays,
  Check,
  Clock3,
  Coins,
  GraduationCap,
  Moon,
  Orbit,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { SurfaceCard } from "../components/SurfaceCard";
import { PageLoading } from "../components/PageLoading";
import { WorkspaceFeedback } from "../components/WorkspaceFeedback";
import { DayCompass } from "../components/DayCompass";
import { OrbitDayMap } from "../components/OrbitDayMap";
import { useNexus } from "../context/NexusContext";
import { dateKey } from "../lib/dates";
import { navigate } from "../lib/router";
import {
  formatOccurrenceTime,
  getRoutineContext,
} from "../lib/routine-context";
const dayLabel = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    timeZone: "America/Sao_Paulo",
  }).format(date);
const timeLabel = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(date);
const categoryLabel: Record<string, string> = {
  school: "Escola",
  class: "Aula",
  study: "Estudo",
  exam: "Prova",
  health: "Saúde",
  recovery: "Pausa",
  sleep: "Sono",
};
export function HomePage() {
  const { workspace, loading, error, refresh } = useNexus();
  const { pinned, recent } = useNavigation();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  const context = useMemo(
    () => getRoutineContext(workspace, now),
    [workspace, now],
  );
  const todayKey = dateKey(now);
  const todayFocus = workspace.focusSessions
    .filter(
      (session) =>
        session.status === "completed" &&
        dateKey(new Date(session.started_at)) === todayKey,
    )
    .reduce((sum, session) => sum + (session.actual_minutes ?? 0), 0);
  const checkinDone = workspace.checkin?.checkin_date === todayKey;
  const routineItems = workspace.routines.flatMap(
    (routine) => routine.routine_items ?? [],
  );
  const completedIds = new Set(
    workspace.routineCompletions
      .filter((item) => item.completion_date === dateKey())
      .map((item) => item.routine_item_id),
  );
  const eveningDone = routineItems
    .filter((item) => /fechar|vitória|amanhã/i.test(item.title))
    .some((item) => completedIds.has(item.id));
  const focusPath = context.suggestion.actionPath?.startsWith("/foco")
    ? context.suggestion.actionPath
    : "/foco";
  const timedToday = context.today.filter(
    (event) =>
      !event.isOptional &&
      !["sleep", "recovery"].includes(event.category) &&
      event.end.getTime() - event.start.getTime() < 20 * 60 * 60_000,
  );
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "America/Sao_Paulo",
    }).format(now),
  );
  const greeting =
    hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const openMissions = workspace.missions.filter((m) =>
    ["A fazer", "Em andamento"].includes(m.status),
  );
  const projects = workspace.projects
    .filter((p) => p.status === "Ativo")
    .slice(0, 3);
  const inboxCount = workspace.missions.filter(
    (m) => m.status === "Inbox",
  ).length;
  if (loading) return <PageLoading />;
  if (error)
    return (
      <div className="page-stack now-page">
        <WorkspaceFeedback error={error} retry={refresh} />
      </div>
    );
  return (
    <div className="page-stack now-page">
      <header className="now-heading">
        <div>
          <span className="eyebrow orbit-home-kicker"><Orbit size={14}/> Centro de comando</span>
          <h1>
            <StellarSpark />
            {greeting}
            {workspace.profile?.display_name
              ? `, ${workspace.profile.display_name}`
              : "."}
          </h1>
        </div>
        <div className="now-heading__time">
          <time dateTime={now.toISOString()}>{timeLabel(now)}</time>
          <span>{dayLabel(now)}</span>
        </div>
      </header>
      <div className="observatory-scene">
      <div className="observatory-scene__main">
      <section
        className={`now-stage now-stage--${context.suggestion.kind}`}
        aria-labelledby="now-next-title"
      >
        <CosmicTexture />
        <div className="now-stage__main">
          <div className="now-stage__copy">
            <span className="eyebrow">
              {context.current
                ? "Em andamento"
                : context.suggestion.optional
                  ? "Espaço para você"
                  : "Seu próximo passo"}
            </span>
            <h2 id="now-next-title">{context.suggestion.title}</h2>
            <p>{context.suggestion.detail}</p>
            <div className="now-stage__meta">
              {!context.current && context.freeMinutes > 0 && (
                <span>
                  <Clock3 size={14} />
                  {context.freeMinutes} min até o próximo limite
                </span>
              )}
              {context.current && (
                <span>
                  <Clock3 size={14} />
                  {formatOccurrenceTime(context.current)}
                </span>
              )}
              {context.next && (
                <span>
                  <CalendarClock size={14} />
                  {context.next.title} · {timeLabel(context.next.start)}
                </span>
              )}
            </div>
            {context.suggestion.actionPath ? (
              <button
                className="primary-button now-stage__action"
                onClick={() => navigate(context.suggestion.actionPath!)}
              >
                {context.suggestion.actionLabel ?? "Abrir"}
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                className="secondary-button now-stage__action"
                onClick={() =>
                  navigate(context.current ? "/calendario" : "/hoje")
                }
              >
                {context.current ? "Ver compromisso" : "Ver meu dia"}
                <ArrowRight size={16} />
              </button>
            )}
          </div>
          <div className="observatory-lens"><div className="orbit-dial-cradle"><svg className="orbit-dial-base" viewBox="0 0 320 320" aria-hidden="true"><ellipse cx="160" cy="244" rx="148" ry="35" fill="none" stroke="currentColor" strokeOpacity=".17"/><ellipse cx="160" cy="244" rx="128" ry="24" fill="none" stroke="currentColor" strokeOpacity=".24"/></svg><DayCompass now={now} events={timedToday} /></div><button className="observatory-lens__caption orbit-dial-link" onClick={()=>navigate("/calendario")}><span>Agenda de 24 horas</span><strong>Consultar agenda <ArrowRight size={12}/></strong></button></div>
        </div>
        <footer className="now-stage__footer">
          <span>
            <Orbit size={14} />
            {context.load === "cheio"
              ? "Agenda cheia"
              : context.load === "leve"
                ? "Há espaço na agenda"
                : "Agenda de hoje"}
          </span>
          <span>
            {workspace.journey
              ? `${workspace.journey.xp_earned} XP registrados hoje`
              : "Progresso do dia indisponível"}
          </span>
        </footer>
      </section>
      <OrbitDayMap now={now} events={timedToday} />
      <section className="observatory-readout orbit-command-deck" aria-label="Resumo dos dados carregados">
        <div className="orbit-command-deck__heading"><h2>Operações de hoje</h2><button className="text-button" onClick={()=>navigate("/hoje")}>Planejar dia <ArrowRight size={14}/></button></div>
        <div className="orbit-command-deck__modules">
          <button className="orbit-readout-module" data-tone="blue" onClick={()=>navigate("/missoes")}><span className="orbit-readout-glyph"><ListChecks size={23} strokeWidth={1.6}/></span><strong>{openMissions.length}</strong><span>Missões abertas</span><small>{openMissions.length ? "Ver fila de execução" : "Nenhuma pendente"}</small><ArrowRight className="orbit-readout-arrow" size={14}/></button>
          <button className="orbit-readout-module" data-tone="amber" onClick={()=>navigate("/inbox")}><span className="orbit-readout-glyph"><Inbox size={23} strokeWidth={1.6}/></span><strong>{inboxCount}</strong><span>Para decidir</span><small>{inboxCount ? "Organizar entradas" : "Inbox em dia"}</small><ArrowRight className="orbit-readout-arrow" size={14}/></button>
          <button className="orbit-readout-module" data-tone="violet" onClick={()=>navigate("/foco")}><span className="orbit-readout-glyph"><Clock3 size={23} strokeWidth={1.6}/></span><strong>{todayFocus}<small> min</small></strong><span>Foco hoje</span><small>Abrir concentração</small><ArrowRight className="orbit-readout-arrow" size={14}/></button>
        </div>
      </section>
      <SurfaceCard
        className="now-essentials"
        title="Ritual diário"
        eyebrow="Ritmo pessoal"
      >
        <div className="essential-loop">
          <button
            className={checkinDone ? "done" : ""}
            onClick={() => navigate("/hoje")}
          >
            <span>
              {checkinDone ? <Check size={16} /> : <Sparkles size={16} />}
            </span>
            <div>
              <strong>Como você está?</strong>
              <small>
                {checkinDone
                  ? "check-in registrado hoje"
                  : "energia e humor, em um instante"}
              </small>
            </div>
            <ArrowRight size={14} />
          </button>
          <button
            className={todayFocus > 0 ? "done" : ""}
            onClick={() => navigate(focusPath)}
          >
            <span>
              {todayFocus > 0 ? <Check size={16} /> : <Orbit size={16} />}
            </span>
            <div>
              <strong>Um bloco que importa</strong>
              <small>
                {todayFocus > 0
                  ? `${todayFocus} min registrados hoje`
                  : "quando houver espaço de verdade"}
              </small>
            </div>
            <ArrowRight size={14} />
          </button>
          <button
            className={eveningDone ? "done" : ""}
            onClick={() => navigate("/rotinas")}
          >
            <span>
              {eveningDone ? <Check size={16} /> : <Moon size={16} />}
            </span>
            <div>
              <strong>Fechar o dia</strong>
              <small>guardar o que ficou e desacelerar</small>
            </div>
            <ArrowRight size={14} />
          </button>
        </div>
      </SurfaceCard>
      </div>
      <aside className="observatory-scene__trajectory">
      <section className="now-support-grid">
        <SurfaceCard
          tone="blue"
          className="now-agenda"
          eyebrow="Trajetória do dia"
          title="Próximos compromissos"
          action={
            <button
              className="text-button"
              onClick={() => navigate("/calendario")}
              aria-label="Abrir Calendário"
            >
              <CalendarDays size={17} />
            </button>
          }
        >
          <div className="day-route">
            {timedToday.map((event) => {
              const current = event.start <= now && event.end > now,
                past = event.end <= now;
              return (
                <div
                  className={`day-route__item ${current ? "is-current" : ""} ${past ? "is-past" : ""}`}
                  key={event.id}
                >
                  <div className="day-route__time">
                    <strong>{timeLabel(event.start)}</strong>
                    <small>{timeLabel(event.end)}</small>
                  </div>
                  <span className="day-route__dot" aria-hidden="true" />
                  <div className="day-route__copy">
                    <span>
                      {categoryLabel[event.category] ?? event.category}
                      {current ? " · agora" : past ? " · encerrado" : ""}
                    </span>
                    <strong>{event.title}</strong>
                  </div>
                </div>
              );
            })}
            {!timedToday.length && (
              <div className="now-empty">
                <Orbit size={26} aria-hidden="true" />
                <strong>Seu dia tem espaço.</strong>
                <p>Nenhum compromisso fixo registrado para hoje.</p>
                <button
                  className="secondary-button"
                  onClick={() => navigate("/calendario")}
                >
                  Abrir agenda
                </button>
              </div>
            )}
          </div>
        </SurfaceCard>
      </section>
      </aside>
      </div>
      <div className="observatory-section-title"><h2>Em andamento</h2><span>Missões e projetos</span></div>
      <section className="now-workbench" aria-label="Trabalho em andamento">
        <SurfaceCard
          tone="rose"
          eyebrow="Execução"
          title="Missões abertas"
          action={
            <button
              className="text-button"
              onClick={() => navigate("/missoes")}
            >
              Ver todas <ArrowRight size={14} />
            </button>
          }
        >
          <div className="now-work-list">
            {openMissions.slice(0, 3).map((m) => (
              <button
                key={m.id}
                onClick={() => navigate(entityPath("mission", m.id))}
              >
                <ListChecks size={18} />
                <span>
                  <strong>{m.title}</strong>
                  <small>
                    {m.priority} · {m.duration_minutes ?? 45} min
                  </small>
                </span>
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
          {!openMissions.length && (
            <p className="panel-copy">
              Nenhuma missão aberta nos dados carregados. Crie uma quando houver
              algo concreto para fazer.
            </p>
          )}
        </SurfaceCard>
        <SurfaceCard
          tone="violet"
          eyebrow="Direção"
          title="Projetos em movimento"
          action={
            <button
              className="text-button"
              onClick={() => navigate("/projetos")}
            >
              Ver todos <ArrowRight size={14} />
            </button>
          }
        >
          <div className="now-work-list">
            {projects.map((p) => (
              <button
                key={p.id}
                onClick={() => navigate(entityPath("project", p.id))}
              >
                <span className="orbit-project-mini-ring" aria-hidden="true"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" fill="none" stroke="var(--hairline)" strokeWidth="2"/><circle cx="22" cy="22" r="18" fill="none" stroke="var(--blue)" strokeWidth="2.5" pathLength="100" strokeDasharray={`${Math.max(0,Math.min(100,p.progress))} 100`} transform="rotate(-90 22 22)" strokeLinecap="round"/></svg><BriefcaseBusiness size={15}/></span>
                <span>
                  <strong>{p.name}</strong>
                  <small>
                    {p.next_action || "Definir a próxima ação"}
                  </small>
                </span>
                <span className="orbit-project-mini-progress">{p.progress}%</span>
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
          {!projects.length && (
            <p className="panel-copy">
              Nenhum projeto ativo nos dados carregados.
            </p>
          )}
        </SurfaceCard>
      </section>
      <div className="observatory-section-title"><h2>Seu espaço</h2><span>Áreas fixadas e recentes</span></div>
      <section className="now-launchpad" aria-label="Acessos e continuidade">
        <SurfaceCard
          tone="cyan"
          className="now-shortcuts"
          eyebrow="Seu espaço"
          title="Áreas favoritas"
          action={
            <button className="text-button" onClick={() => emitUI("command")}>
              <Compass size={16} />
              Explorar tudo
            </button>
          }
        >
          <div className="now-shortcut-grid">
            {pinned
              .filter((p) => p !== "/")
              .map((path) => {
                const d = destinations.find((d) => d.path === path)!;
                const Icon = d.icon;
                return (
                  <button key={path} onClick={() => navigate(path)}>
                    <span className={`tone-${d.tone}`}>
                      <Icon size={22} />
                    </span>
                    <strong>{d.label}</strong>
                    <small>{d.group}</small>
                    <ArrowRight size={14} />
                  </button>
                );
              })}
          </div>
          {!pinned.length && (
            <p className="panel-copy">
              Fixe as áreas que você mais usa em Explorar.
            </p>
          )}
          <div className="now-launchpad-actions">
            <button
              className="secondary-button"
              onClick={() => emitUI("quickAdd", { type: "inbox" })}
            >
              <Plus size={16} />
              Capturar ideia
            </button>
            <button
              className="secondary-button"
              onClick={() => emitUI("command")}
            >
              <Search size={16} />
              Encontrar item
            </button>
          </div>
        </SurfaceCard>
        <SurfaceCard
          tone="violet"
          className="now-resume"
          eyebrow="Continuidade"
          title="Continue de onde parou"
        >
          <div className="now-resume-list">
            {recent
              .filter((path) => path !== "/")
              .slice(0, 2)
              .map((path) => {
                const d = destinations.find((d) => d.path === path)!;
                const Icon = d.icon;
                return (
                  <button key={path} onClick={() => navigate(path)}>
                    <Icon size={19} />
                    <span>
                      <strong>{d.label}</strong>
                      <small>Área visitada recentemente</small>
                    </span>
                    <ArrowRight size={15} />
                  </button>
                );
              })}
          </div>
          {!recent.length && (
            <p className="panel-copy">
              As áreas que você visitar aparecem aqui para facilitar a volta.
            </p>
          )}
          <button
            className="now-inbox-signal"
            onClick={() => navigate("/inbox")}
          >
            <Inbox size={19} />
            <span>
              <strong>
                {inboxCount
                  ? `${inboxCount} ${inboxCount === 1 ? "entrada para decidir" : "entradas para decidir"}`
                  : "Caixa de entrada organizada"}
              </strong>
              <small>
                {inboxCount
                  ? "Dê um destino quando houver espaço."
                  : "Capture quando algo novo surgir."}
              </small>
            </span>
            <ArrowRight size={15} />
          </button>
        </SurfaceCard>
      </section>
      <section className="now-bottom-grid">
        <SurfaceCard
          eyebrow="Depois"
          title={context.later?.title ?? "O próximo passo pode esperar"}
        >
          <p className="panel-copy">
            {context.later?.detail ??
              "Volte quando este momento terminar. O Orbit organiza o que vem depois."}
          </p>
        </SurfaceCard>
        <SurfaceCard
          tone="amber"
          eyebrow="No horizonte"
          title={context.nextExam?.title ?? "Sem prova à vista"}
        >
          <div className="exam-glance">
            <GraduationCap size={22} />
            <div>
              {context.nextExam ? (
                <>
                  <strong>
                    {context.daysToExam === 0
                      ? "Hoje"
                      : context.daysToExam === 1
                        ? "Amanhã"
                        : `em ${context.daysToExam} dias`}
                  </strong>
                  <span>{dayLabel(context.nextExam.start)}</span>
                </>
              ) : (
                <>
                  <strong>A agenda está tranquila.</strong>
                  <span>Nenhuma prova futura registrada.</span>
                </>
              )}
            </div>
          </div>
          {context.nextExam && (
            <button
              className="text-button"
              onClick={() =>
                navigate(`/calendario?date=${dateKey(context.nextExam!.start)}`)
              }
            >
              Ver dia da prova <ArrowRight size={14} />
            </button>
          )}
        </SurfaceCard>
        <SurfaceCard
          tone="violet"
          eyebrow="Sua constelação"
          title={
            workspace.profile
              ? `Nível ${workspace.profile.level}`
              : "Seu percurso"
          }
        >
          <div className="now-progress">
            <Trophy size={21} />
            {workspace.profile ? (
              <div>
                <strong>
                  {workspace.profile.xp_total.toLocaleString("pt-BR")} XP
                </strong>
                <span>
                  <Coins size={13} />
                  {workspace.profile.nexus_coins} coins
                </span>
              </div>
            ) : (
              <p className="panel-copy">
                A progressão aparece quando seu perfil estiver disponível.
              </p>
            )}
          </div>
        </SurfaceCard>
      </section>
    </div>
  );
}
