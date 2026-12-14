export function NexOrbitalCore({ state, coreRef }: { state: string; coreRef: React.RefObject<HTMLDivElement | null> }) {
  return <div ref={coreRef} className="nex-orbital-core orbit-optical-core" data-state={state} aria-hidden="true">
    <img className="orbit-optical-art" src="/orb-optical.svg" alt="" draggable="false" />
    <span className="orbit-optical-signal" />
  </div>;
}
