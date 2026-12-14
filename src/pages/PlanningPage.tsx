import { OrbitStationArt } from "../components/OrbitStationArt";
import { StellarSpark } from "../components/CosmicEnvironment";
import { ExecutionWorkbench } from "../components/ExecutionWorkbench";
import { WeeklyWorkbench } from "../components/WeeklyWorkbench";
export function PlanningPage() {
  return (
    <div className="page-stack planning-page">
      <header className="orbital-heading orbit-station-heading" data-station="planning">
        <OrbitStationArt station="planning"/>
        <div>
          <span className="eyebrow">Decidir · preparar · executar</span>
          <h1>
            Planejamento
            <StellarSpark />
          </h1>
          <p>
            Uma sequência possível a partir das suas missões, projetos e agenda.
            Ajuste o recorte e leve o próximo passo ao Foco.
          </p>
        </div>
      </header>
      <ExecutionWorkbench />
      <WeeklyWorkbench />
    </div>
  );
}
