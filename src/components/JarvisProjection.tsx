import { useId } from "react";
/** Optical scaffolding, not simulated telemetry. All actionable information is HTML. */
export function JarvisProjection() {
  const id = useId().replaceAll(":", "");
  return (
    <svg className="nex-jarvis-projection" viewBox="0 0 620 600" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={id+"field"}><stop stopColor="currentColor" stopOpacity=".22"/><stop offset=".62" stopColor="currentColor" stopOpacity=".04"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></radialGradient>
        <linearGradient id={id+"beam"} x1="0" x2="0" y1="0" y2="1"><stop stopColor="currentColor" stopOpacity="0"/><stop offset="1" stopColor="currentColor" stopOpacity=".20"/></linearGradient>
      </defs>
      <ellipse cx="310" cy="268" rx="308" ry="270" fill={"url(#"+id+"field)"}/>
      <g stroke="currentColor" strokeWidth=".7">
        <path d="M21 102V45H93 M527 45H599V102 M21 440V497H93 M527 497H599V440" opacity=".55"/>
        <path d="M0 160H50L90 201 M620 160H570L530 201 M0 372H50L90 333 M620 372H570L530 333" opacity=".38"/>
        <path d="M310 15V35M310 493V527M15 268H35M585 268H605" opacity=".7"/>
        <circle cx="310" cy="268" r="247" strokeDasharray="1 9" opacity=".55"/>
        <circle cx="310" cy="268" r="231" opacity=".22"/>
        <circle cx="310" cy="268" r="216" strokeDasharray="30 9 2 9" opacity=".4"/>
        <path d="M310 80A188 188 0 0 1 498 268 M310 456A188 188 0 0 1 122 268" opacity=".65" strokeWidth="2"/>
        <path d="M93 117H117L142 144 M527 117H503L478 144 M93 418H117L142 391 M527 418H503L478 391" opacity=".65"/>
      </g>
      <g stroke="currentColor" opacity=".4" strokeWidth=".65">
        {Array.from({length:16},(_,i)=><path key={i} d={`M${40+i*36} 584L${234+i*10} 482`}/>)}
        {[488,500,516,537,563,590].map(y=><path key={y} d={`M0 ${y}H620`}/>)}
      </g>
      <g stroke="currentColor">
        <path d="M234 376L135 526H485L386 376Z" fill={"url(#"+id+"beam)"} stroke="none"/>
        <ellipse cx="310" cy="526" rx="181" ry="43" opacity=".25"/>
        <ellipse cx="310" cy="526" rx="158" ry="31" strokeDasharray="3 6" opacity=".7"/>
        <ellipse cx="310" cy="526" rx="132" ry="24" opacity=".85" strokeWidth=".9"/><ellipse cx="310" cy="532" rx="132" ry="24" opacity=".32" strokeWidth=".6"/><path d="M178 526v6M442 526v6" opacity=".45"/><ellipse cx="310" cy="526" rx="118" ry="20" strokeDasharray="1 3" opacity=".65"/>
        <ellipse cx="310" cy="526" rx="98" ry="16" opacity=".55"/>
        <path d="M150 526H470M310 503V549" opacity=".4"/>
      </g>
      <g fill="currentColor" opacity=".85"><circle cx="93" cy="117" r="2"/><circle cx="527" cy="117" r="2"/><circle cx="93" cy="418" r="2"/><circle cx="527" cy="418" r="2"/></g>
    </svg>
  );
}
