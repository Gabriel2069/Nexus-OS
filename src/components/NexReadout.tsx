import { ArrowUpRight, CalendarDays, ListChecks, Layers3, Inbox, Clock3, BookOpen, Activity } from "lucide-react";
import { APP_TIMEZONE } from "../lib/dates";
import { nexAreas } from "../lib/nex-tools";
import { navigate } from "../lib/router";
import { entityPath } from "../lib/navigation-state";
import { emitUI } from "../lib/ui-events";
import { safeGoogleLink } from "../lib/nex-links";
import { useNex } from "../context/NexContext";
import { validFocusMinutes } from "../lib/focus-clock";
const instruments = { calendario: CalendarDays, missoes: ListChecks, projetos: Layers3, inbox: Inbox, foco: Clock3, estudos: BookOpen } as const;
const labels = Object.fromEntries(
  Object.entries(nexAreas).map(([k, v]) => [k, v.label]),
);
export function NexReadout({
  data,
  onFile,
  showDetails = true,
}: {
  data: unknown;
  onFile?: (service: string, id: string) => void;
  showDetails?: boolean;
}) {
  const nex = useNex();
  onFile ??= (service, id) =>
    nex.openWindow(`file:${service}:${id}`, `Google · ${service}`, {
      kind: "google",
      service,
      resource: id,
    });
  const payload = (data ?? {}) as {
    service?: string;
    records?: unknown[];
    module?: string;
    sectors?: { module: string; error?: string; records?: unknown[] }[];
    place?: string;
    summary?: string;
    filtered?: boolean;
    attribution?: string;
    data?: {
      items?: unknown[];
      files?: unknown[];
      title?: string;
      values?: unknown[][];
      slides?: unknown[];
      body?: unknown;
      current?: { temperature_2m: number; apparent_temperature: number };
      daily?: {
        time: string[];
        temperature_2m_min: number[];
        temperature_2m_max: number[];
      };
    };
  };
  const rawRows = payload.records ?? payload.data?.items ?? payload.data?.files;
  const rows = Array.isArray(rawRows) ? rawRows.filter((item): item is Record<string, unknown> => !!item && typeof item === "object" && !Array.isArray(item)).slice(0,40) : undefined;
  const sectors = Array.isArray(payload.sectors) ? payload.sectors.filter(s => !!s && typeof s.module === "string").slice(0, 12) : [];
  return (
    <div className="nex-readout">
      {payload.summary && <div className="nex-readout-summary"><Activity size={18} aria-hidden="true"/><p role="status">{payload.summary}</p></div>}
      {Array.isArray(payload.sectors) && sectors.length === 0 && (
        <p>Nenhum registro encontrado nos dados carregados.</p>
      )}
      {payload.service === "calendar" && !payload.filtered && (
        <button
          className="secondary-button"
          disabled={nex.busy}
          onClick={() =>
            nex.prepareOperation({
              kind: "google.calendar.import",
              payload: {},
            })
          }
        >
          Revisar importação da agenda · até 20 eventos
        </button>
      )}
      {sectors.map((s, index) => {
        const Icon = Object.hasOwn(instruments,s.module) ? instruments[s.module as keyof typeof instruments] : Activity;
        return <section className="nex-readout-sector" key={s.module + ":" + index}>
          <header><Icon size={17} aria-hidden="true"/><h3>{labels[s.module] ?? s.module}</h3>{Array.isArray(s.records) && !s.error && <small>{s.records.length} registros</small>}</header>
          {s.error ? (
            <p role="alert">{s.error}</p>
          ) : (
            <NexReadout data={s} onFile={onFile} showDetails={false} />
          )}
        </section>;
      })}
      {payload.place && (
        <>
          <h3>{payload.place}</h3>
          <p>
            {payload.data?.current?.temperature_2m} °C · sensação{" "}
            {payload.data?.current?.apparent_temperature} °C
          </p>
          {payload.data?.daily?.time.map((day, i) => (
            <article key={day}>
              <strong>{day}</strong>
              <p>
                {payload.data!.daily!.temperature_2m_min[i]}–
                {payload.data!.daily!.temperature_2m_max[i]} °C
              </p>
            </article>
          ))}
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            {payload.attribution}
          </a>
        </>
      )}
      {payload.data?.values && (
        <div className="nex-table-scroll">
          <table>
            <caption>Consulta parcial · até 40 linhas / 10 colunas</caption>
            <tbody>
              {payload.data.values.slice(0, 40).map((row, i) => (
                <tr key={i}>
                  {row.slice(0, 10).map((v, j) => (
                    <td key={j}>{String(v ?? "")}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(payload.data?.body || payload.data?.slides) && (
        <p className="nex-document-text">
          {extractText(payload.data?.body ?? payload.data?.slides).slice(
            0,
            6000,
          )}
        </p>
      )}
      {rows?.length === 0 && <p>Nenhum registro retornado nesta consulta.</p>}
      {rows?.map((item, i) => {
        const row = item as Record<string, unknown>;
        const title = String(
          row.title ??
            row.name ??
            row.summary ??
            row.subject ??
            row.label ??
            row.checkin_date ??
            "Registro",
        );
        const id = typeof row.id === "string" ? row.id : null;
        return (
          <article key={id ?? i} className="nex-readout-record">
            <header className="nex-readout-record__header"><strong>{title}</strong>{typeof row.status === "string" && <span className="nex-readout-status" data-status={row.status}>{row.status}</span>}</header>
            {payload.module === "projetos" && typeof row.progress === "number" && Number.isFinite(row.progress) && <div className="nex-readout-progress"><div><span>Progresso registrado</span><strong>{Math.round(Math.min(100, Math.max(0, row.progress)))}%</strong></div><div role="progressbar" aria-label="Progresso registrado" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,Math.max(0,row.progress))}><span style={{width:Math.min(100,Math.max(0,row.progress))+"%"}}/></div></div>}
            {payload.module === "missoes" && <div className="nex-readout-meta">{typeof row.priority === "string" && <span>{row.priority}</span>}{typeof row.rank === "string" && <span>Rank {row.rank}</span>}{validFocusMinutes(row.duration_minutes) && <span><Clock3 size={12}/>{String(row.duration_minutes)} min</span>}</div>}
            {safeGoogleLink(row.webViewLink ?? row.htmlLink) && (
              <a
                href={safeGoogleLink(row.webViewLink ?? row.htmlLink)!}
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir no Google
              </a>
            )}
            {id &&
              onFile &&
              typeof row.mimeType === "string" &&
              (
                {
                  "application/vnd.google-apps.document": "docs",
                  "application/vnd.google-apps.spreadsheet": "sheets",
                  "application/vnd.google-apps.presentation": "slides",
                } as Record<string, string>
              )[row.mimeType] && (
                <button
                  className="secondary-button"
                  onClick={() =>
                    onFile(
                      (
                        {
                          "application/vnd.google-apps.document": "docs",
                          "application/vnd.google-apps.spreadsheet": "sheets",
                          "application/vnd.google-apps.presentation": "slides",
                        } as Record<string, string>
                      )[row.mimeType as string],
                      id,
                    )
                  }
                >
                  Ler no N.E.X
                </button>
              )}
            {payload.service === "calendar" && Boolean(row.start) && typeof row.start === "object" && <p>{String((row.start as {dateTime?:string;date?:string}).dateTime ?? (row.start as {date?:string}).date ?? "")}</p>}
            {Boolean(row.note) && <p>{String(row.note)}</p>}
            {Boolean(row.next_action) && (
              <p>Próxima ação: {String(row.next_action)}</p>
            )}
            {typeof row.due_at === "string" && Number.isFinite(Date.parse(row.due_at)) && <p className="nex-readout-due"><CalendarDays size={14}/> Prazo: {new Intl.DateTimeFormat("pt-BR",{dateStyle:"short",timeStyle:"short",timeZone:APP_TIMEZONE}).format(new Date(row.due_at))}</p>}
            {payload.service === "tasks" && (
              <button
                className="secondary-button"
                disabled={nex.busy}
                onClick={() => nex.prepareProposal("inbox", title)}
              >
                Capturar no NexOS · cópia
              </button>
            )}
            {id &&
              ["missoes", "inbox"].includes(payload.module ?? "") &&
              !["Feita", "Cancelada"].includes(String(row.status)) && (
                <div className="nex-compose__actions">
                  {["A fazer", "Em andamento"].includes(String(row.status)) && (
                    <button
                      className="secondary-button"
                      onClick={() => {
                        navigate(
                          `/foco?${new URLSearchParams({ mission: id, minutes: String(validFocusMinutes(row.duration_minutes) ? row.duration_minutes : 45) })}`,
                        );
                      }}
                    >
                      Preparar foco
                    </button>
                  )}
                  <button
                    className="secondary-button"
                    disabled={nex.busy || row.status === "Inbox"}
                    onClick={() =>
                      nex.prepareOperation({
                        kind: "mission.complete",
                        payload: { id },
                      })
                    }
                  >
                    Revisar conclusão
                  </button>
                </div>
              )}
            {id &&
              ["missoes", "inbox"].includes(payload.module ?? "") &&
              ["A fazer", "Em andamento", "Bloqueada"].includes(
                String(row.status),
              ) && (
                <details className="nex-mission-actions">
                  <summary>Organizar missão</summary>
                  <div className="nex-compose__actions">
                    {(["A fazer", "Em andamento", "Bloqueada"] as const)
                      .filter(
                        (s) =>
                          s !== row.status &&
                          (row.status !== "Bloqueada" || s === "A fazer"),
                      )
                      .map((status) => (
                        <button
                          key={status}
                          className="secondary-button"
                          disabled={nex.busy}
                          onClick={() =>
                            nex.prepareOperation({
                              kind: "mission.edit",
                              payload: { id, title, status },
                            })
                          }
                        >
                          {status === "Em andamento"
                            ? "Revisar início"
                            : status === "Bloqueada"
                              ? "Revisar bloqueio"
                              : "Revisar retomada"}
                        </button>
                      ))}
                  </div>
                </details>
              )}
            {id && payload.module === "projetos" && (
              <div className="nex-compose__actions">
                <button
                  className="secondary-button"
                  onClick={() =>
                    nex.openWindow(`plan:${id}`, `Plano · ${title}`, {
                      kind: "plan",
                      minutes: 45,
                      projectId: id,
                    })
                  }
                >
                  Planejar ações
                </button>
                <button
                  className="secondary-button"
                  onClick={() =>
                    emitUI("quickAdd", { type: "mission", projectId: id })
                  }
                >
                  Adicionar missão ao projeto
                </button>
              </div>
            )}
            {id &&
              "records" in payload &&
              ["missoes", "agora", "inbox", "projetos", "rotinas"].includes(
                String((data as { module?: string }).module),
              ) && (
                <button
                  className="secondary-button"
                  onClick={() => {
                    navigate(
                      entityPath(
                        (data as { module?: string }).module === "projetos"
                          ? "project"
                          : payload.module === "rotinas"
                            ? "routine"
                            : "mission",
                        id,
                      ),
                    );
                    emitUI(
                      "inspect",
                      payload.module === "rotinas"
                        ? { kind: "routine", id }
                        : undefined,
                    );
                  }}
                >
                  {payload.module === "rotinas" ? "Abrir rotina" : "Abrir item"}
                  <ArrowUpRight size={15} />
                </button>
              )}
          </article>
        );
      })}
      {payload.data?.title && <h3>{payload.data.title}</h3>}
      {showDetails && (
        <details>
          <summary>Detalhes da consulta</summary>
          <pre>{JSON.stringify(data, null, 2).slice(0, 20000)}</pre>
        </details>
      )}
    </div>
  );
}

function extractText(v: unknown): string {
  if (!v || typeof v !== "object") return "";
  if (Array.isArray(v)) return v.map(extractText).join("");
  const r = v as Record<string, unknown>;
  if (r.textRun && typeof r.textRun === "object")
    return String((r.textRun as { content?: unknown }).content ?? "");
  return Object.values(r).map(extractText).join("");
}
