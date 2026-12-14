import { useEffect, useId, useState } from "react";
export function NexOrbitalCore({ state, coreRef, live=false }: { state: string; coreRef: React.RefObject<HTMLDivElement | null>; live?:boolean }) {
  const id=useId().replaceAll(":","");
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    const node=coreRef.current;
    if(!live||!node){setVisible(false);return;}
    let intersecting=false;
    const sync=()=>setVisible(intersecting&&!document.hidden);
    const observer=new IntersectionObserver(entries=>{intersecting=entries.some(e=>e.isIntersecting);sync();},{threshold:.12});
    observer.observe(node);document.addEventListener("visibilitychange",sync);
    return()=>{observer.disconnect();document.removeEventListener("visibilitychange",sync);};
  },[live,coreRef]);
  return <div ref={coreRef} className="nex-orbital-core orbit-optical-core" data-state={state} data-motion={live&&visible?"running":"paused"} aria-hidden="true">
    <svg className="orbit-core-instrument" viewBox="0 0 420 320"><defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor="currentColor" stopOpacity=".7"/><stop offset=".5" stopColor="currentColor" stopOpacity=".08"/><stop offset="1" stopColor="currentColor" stopOpacity=".45"/></linearGradient></defs>
    <g fill="none" stroke={"url(#"+id+")"}><circle cx="210" cy="145" r="137" strokeDasharray="1 6"/><circle cx="210" cy="145" r="122" strokeDasharray="64 14 4 14"/><path d="M18 145H64M356 145H402M210 3V24M210 266V310"/></g>
    <g className="orbit-core-calibration" fill="none" stroke="currentColor" opacity=".36">{Array.from({length:36},(_,i)=><path key={i} d={i%3===0?"M210 8v9":"M210 11v4"} transform={"rotate("+i*10+" 210 145)"}/>)}</g>
    <g className="orbit-hud-reticle" fill="none" stroke="currentColor" opacity=".48"><path d="M26 92V68H53M367 68H394V92M26 198V222H53M367 222H394V198"/><path d="M70 48H103L118 63M350 48H317L302 63M70 242H103L118 227M350 242H317L302 227" strokeWidth=".8"/><circle cx="210" cy="145" r="112" strokeDasharray="42 135 42 135 42 135 42 135" strokeWidth="2.2"/><circle cx="210" cy="145" r="141" strokeDasharray="110 112" strokeWidth=".7"/></g><g className="orbit-core-beacons" fill="currentColor">{[0,90,180,270].map(a=><g key={a} transform={"rotate("+a+" 210 145)"}><circle cx="210" cy="23" r="2.4"/><path d="M210 29V34" stroke="currentColor" opacity=".5"/></g>)}</g></svg>
    <img className="orbit-optical-art" src="/orb-optical.svg" alt="" draggable="false" />
    <svg className="orbit-live-optics" viewBox="0 0 420 320" aria-hidden="true">
      <defs><linearGradient id={id+"beam"} x2="1" y2="1"><stop stopColor="currentColor" stopOpacity="0"/><stop offset=".7" stopColor="currentColor" stopOpacity=".12"/><stop offset="1" stopColor="currentColor" stopOpacity=".65"/></linearGradient></defs>
      <g className="orbit-live-rotor" fill="none" stroke="currentColor">
        <circle cx="210" cy="145" r="132" strokeWidth=".9" strokeDasharray="3 6 20 35" opacity=".34"/>
        <path d="M210 13 A132 132 0 0 1 332 95" strokeWidth="2" strokeLinecap="round"/>
        <path d="M210 277 A132 132 0 0 1 88 195" strokeWidth="1.3" strokeLinecap="round" opacity=".65"/>
        <circle cx="332" cy="95" r="3.5" fill="currentColor" stroke="none"/>
        <circle cx="88" cy="195" r="2.5" fill="currentColor" stroke="none"/>
        <path d="M210 145L210 13 A132 132 0 0 1 274 30Z" fill={"url(#"+id+"beam)"} stroke="none" opacity=".42"/>
      </g>
      <g className="orbit-live-counter" fill="none" stroke="currentColor">
        <circle cx="210" cy="145" r="141" strokeWidth=".7" strokeDasharray="1 9" opacity=".4"/>
        <path d="M69 145 A141 141 0 0 1 110 45 M351 145 A141 141 0 0 1 310 245" strokeWidth="1.4" opacity=".74"/>
        {[0,120,240].map(a=><g key={a} transform={"rotate("+a+" 210 145)"}><path d="M210 4V10" strokeWidth="1.7"/><circle cx="210" cy="13" r="2" fill="currentColor" stroke="none"/></g>)}
      </g>
      <circle className="orbit-live-response" cx="210" cy="145" r="118" fill="none" stroke="currentColor" strokeWidth="1.7"/>
    </svg>
    <span className="orbit-optical-signal" />
  </div>;
}
