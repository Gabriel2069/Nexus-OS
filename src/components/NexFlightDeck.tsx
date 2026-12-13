import { CalendarDays, Clock3, Layers3, Target, BookOpen, ListChecks, Monitor, Activity, Inbox } from "lucide-react";

import { flightInstruments } from "../lib/flight-instruments";
const icons = { calendar: CalendarDays, target: Target, clock: Clock3, layers: Layers3, book: BookOpen, list: ListChecks, activity: Activity, inbox: Inbox, monitor: Monitor } as const;

export function NexFlightDeck({
  disabled,
  run,
}: {
  disabled: boolean;
  run: (command: string) => void;
}) {
  return (
    <section className="nex-flight-deck" aria-label="Instrumentos rápidos do N.E.X">
      <span className="eyebrow nex-flight-deck__label">Instrumentos locais</span>
      <div className="nex-flight-deck__grid">
        {flightInstruments.map(({ label, command, icon }, index) => { const Icon = icons[icon]; return (
          <button key={command} type="button" disabled={disabled} onClick={() => run(command)}>
            <span className="nex-instrument-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <Icon size={19} aria-hidden="true" />
            <span className="nex-instrument-name">{label}</span>
          </button>
        ); })}
      </div>
    </section>
  );
}
