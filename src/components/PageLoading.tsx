import { OrbitStateArt } from "./OrbitStateArt";
export function PageLoading() {
 return <section className="workspace-loading orbit-loading" role="status" aria-live="polite"><OrbitStateArt kind="loading"/><h2>Carregando sua área</h2><p>Consultando os dados do Orbit.</p><div className="workspace-loading__lines" aria-hidden="true"><i/><i/><i/></div></section>;
}