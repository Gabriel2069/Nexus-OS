import { CalendarDays, Clock3, Layers3, Target, BookOpen, ListChecks, Monitor, Activity, Inbox } from "lucide-react";

const instruments = [
  { label: "Agenda", command: "O que tenho hoje?", Icon: CalendarDays },
  { label: "Próxima ação", command: "Qual é meu próximo passo?", Icon: Target },
  { label: "Planejar", command: "Plano do dia", Icon: Clock3 },
  { label: "Projetos", command: "Mostre projetos", Icon: Layers3 },
  { label: "Estudos", command: "Estudos de hoje", Icon: BookOpen },
  { label: "Rotinas", command: "Rotinas de hoje", Icon: ListChecks },
  { label: "Briefing", command: "Resumo operacional", Icon: Activity },
  { label: "Caixa de entrada", command: "Mostre caixa de entrada", Icon: Inbox },
  { label: "Meu Mac", command: "Estado do Mac", Icon: Monitor },
];

export function NexFlightDeck({
  disabled,
  run,
}: {
  disabled: boolean;
  run: (command: string) => void;
}) {
  return (
    <section className="nex-flight-deck" aria-label="Instrumentos rápidos do N.E.X">
      <span className="eyebrow">Instrumentos locais</span>
      <div className="nex-flight-deck__grid">
        {instruments.map(({ label, command, Icon }) => (
          <button key={command} type="button" disabled={disabled} onClick={() => run(command)}>
            <Icon size={19} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
