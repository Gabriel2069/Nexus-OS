import { useMemo, useEffect, useState } from "react";
import { CalendarDays, Target, Inbox, Clock3, AlertCircle, ArrowUpRight } from "lucide-react";
import { useNexus } from "../context/NexusContext";
import { operationalBriefing } from "../lib/nex-local";
import { formatOccurrenceTime } from "../lib/routine-context";

export function NexBriefing({ disabled, run }: { disabled: boolean; run: (command: string) => void }) {
  const { workspace, loading, error } = useNexus();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => { if (!document.hidden) setNow(new Date()); };
    const id = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const briefing = useMemo(() => operationalBriefing(workspace, now), [workspace, now]);
  if (loading || error) return <section className="nex-briefing" aria-label="Briefing operacional"><p role={error ? "alert" : "status"}>{error ? "Briefing indisponível. Confira a conexão do Orbit." : "Carregando seu contexto…"}</p></section>;
  const nextEvent = briefing.events[0];
  const entries = [
    { label: "Agenda restante", value: String(briefing.events.length), detail: nextEvent ? formatOccurrenceTime(nextEvent) + " · " + nextEvent.title : "Sem compromissos restantes", command: "O que tenho hoje?", Icon: CalendarDays },
    { label: "Prazos hoje", value: String(briefing.dueToday.length), detail: briefing.overdue.length + " atrasados · " + briefing.blocked.length + " bloqueados", command: "Resumo operacional", Icon: AlertCircle },
    { label: "Caixa de entrada", value: String(briefing.inbox.length), detail: "Aguardando triagem", command: "Mostre caixa de entrada", Icon: Inbox },
    { label: "Foco concluído", value: briefing.focusMinutes + " min", detail: briefing.journey ? briefing.journey.xp_earned + " XP na jornada de hoje" : "Sessões concluídas hoje", command: "Resumo do foco", Icon: Clock3 },
  ];
  return (
    <section className="nex-briefing" aria-label="Briefing operacional">
      <div className="nex-briefing__heading">
        <div><span className="eyebrow">Contexto local</span><strong>Seu dia em perspectiva</strong></div>
        <button className="secondary-button" disabled={disabled} onClick={() => run("Resumo operacional")}>Abrir briefing <ArrowUpRight size={14} /></button>
      </div>
      <div className="orbit-briefing-stage"><div className="orbit-briefing-signal" aria-hidden="true"><svg viewBox="0 0 180 180"><circle cx="90" cy="90" r="77" fill="none" stroke="var(--orbit-edge)" strokeDasharray="2 5"/><circle cx="90" cy="90" r="58" fill="none" stroke="var(--orbit-edge)"/>{[0,1,2,3].map(i=><g key={i} transform={"rotate("+(i*90+45)+" 90 90)"}><path d="M90 12V39" stroke="var(--blue)" strokeOpacity=".55"/><circle cx="90" cy="12" r="4" fill="var(--blue)"/></g>)}</svg><img src="/orb-optical.svg" alt=""/><span>Contexto local</span></div><div className="nex-briefing__grid">
        {entries.map(({ label, value, detail, command, Icon }) => (
          <button type="button" key={label} disabled={disabled} onClick={() => run(command)}>
            <span className="orbit-briefing-glyph"><Icon size={19} aria-hidden="true" strokeWidth={1.65}/></span>
            <span>{label}</span><strong>{value}</strong><small>{detail}</small>
          </button>
        ))}
      </div></div>
      <button className="nex-briefing__next" type="button" disabled={disabled} onClick={() => run("Qual é meu próximo passo?")}>
        <Target size={20} aria-hidden="true" /><span><small>Próxima ação sugerida</small><strong>{briefing.next?.title ?? "Nenhuma missão disponível nos dados carregados"}</strong></span><ArrowUpRight size={17} />
      </button>
      <small className="muted">Dados carregados · horário de São Paulo · sem inferência.</small>
    </section>
  );
}
