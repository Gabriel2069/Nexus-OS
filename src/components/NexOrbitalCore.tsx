import { useId } from "react";
export function NexOrbitalCore({ state, coreRef }: { state: string; coreRef: React.RefObject<HTMLDivElement | null> }) {
  const id=useId().replaceAll(":","");
  return <div ref={coreRef} className="nex-orbital-core orbit-optical-core" data-state={state} aria-hidden="true">
    <svg className="orbit-core-instrument" viewBox="0 0 420 320"><defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor="currentColor" stopOpacity=".7"/><stop offset=".5" stopColor="currentColor" stopOpacity=".08"/><stop offset="1" stopColor="currentColor" stopOpacity=".45"/></linearGradient></defs>
    <g fill="none" stroke={"url(#"+id+")"}><circle cx="210" cy="145" r="137" strokeDasharray="1 6"/><circle cx="210" cy="145" r="122" strokeDasharray="64 14 4 14"/><path d="M18 145H64M356 145H402M210 3V24M210 266V310"/></g>
    <g className="orbit-core-calibration" fill="none" stroke="currentColor" opacity=".36">{Array.from({length:36},(_,i)=><path key={i} d={i%3===0?"M210 8v9":"M210 11v4"} transform={"rotate("+i*10+" 210 145)"}/>)}</g>
    <g className="orbit-hud-reticle" fill="none" stroke="currentColor" opacity=".48"><path d="M26 92V68H53M367 68H394V92M26 198V222H53M367 222H394V198"/><path d="M70 48H103L118 63M350 48H317L302 63M70 242H103L118 227M350 242H317L302 227" strokeWidth=".8"/><circle cx="210" cy="145" r="112" strokeDasharray="42 135 42 135 42 135 42 135" strokeWidth="2.2"/><circle cx="210" cy="145" r="141" strokeDasharray="110 112" strokeWidth=".7"/></g><g className="orbit-core-beacons" fill="currentColor">{[0,90,180,270].map(a=><g key={a} transform={"rotate("+a+" 210 145)"}><circle cx="210" cy="23" r="2.4"/><path d="M210 29V34" stroke="currentColor" opacity=".5"/></g>)}</g></svg>
    <img className="orbit-optical-art" src="/orb-optical.svg" alt="" draggable="false" />
    <span className="orbit-optical-signal" />
  </div>;
}
