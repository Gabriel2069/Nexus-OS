import { useId } from "react";
/** Authored stationary optical architecture, not a telemetry feed. */
export function FlightArchitecture() {
  const id = useId().replaceAll(":", "");
  return (
    <svg className="nex-flight-architecture" viewBox="0 0 760 510" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <radialGradient id={id+"halo"}><stop stopColor="currentColor" stopOpacity=".13"/><stop offset=".55" stopColor="currentColor" stopOpacity=".025"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></radialGradient>
        <linearGradient id={id+"beam"} x1="0" x2="0" y1="0" y2="1"><stop stopColor="currentColor" stopOpacity="0"/><stop offset="1" stopColor="currentColor" stopOpacity=".18"/></linearGradient>
      </defs>
      <ellipse cx="380" cy="235" rx="305" ry="232" fill={"url(#"+id+"halo)"}/>
      <g fill="none" stroke="currentColor">
        <path d="M38 86V46H111 M649 46H722V86 M38 425V464H111 M649 464H722V425" opacity=".32"/>
        <path d="M110 125H169L222 171 M110 238H190 M110 350H169L222 305 M650 125H591L538 171 M650 238H570 M650 350H591L538 305" opacity=".26"/>
        <ellipse cx="380" cy="240" rx="247" ry="194" strokeDasharray="1 8" opacity=".42"/>
        <ellipse cx="380" cy="240" rx="229" ry="176" opacity=".14"/>
        <path d="M200 101A230 177 0 0 1 560 101 M200 379A230 177 0 0 0 560 379" strokeWidth="2.5" strokeDasharray="18 7 2 7" opacity=".4"/>
        <path d="M380 18V55 M380 423V458 M132 240H157 M603 240H628" opacity=".48"/>
        {Array.from({length:48},(_,i)=>{const a=i*Math.PI/24;return <path key={i} d={`M${380+Math.cos(a)*243} ${240+Math.sin(a)*190}L${380+Math.cos(a)*(i%4===0?255:248)} ${240+Math.sin(a)*(i%4===0?201:195)}`} opacity={i%4===0?.48:.19}/>})}
        <ellipse cx="380" cy="444" rx="147" ry="20" opacity=".24"/>
        <ellipse cx="380" cy="444" rx="111" ry="11" opacity=".4"/>
        <path d="M268 433L332 315H428L492 433Z" fill={"url(#"+id+"beam)"} stroke="none"/>
        <path d="M280 444H480 M380 426V462" opacity=".19"/>
      </g>
      <g fill="currentColor" opacity=".6">{[125,238,350].flatMap(y=>[110,650].map(x=><circle key={x+":"+y} cx={x} cy={y} r="2"/>))}</g>
    </svg>
  );
}
