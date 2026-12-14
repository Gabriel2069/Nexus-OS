import { useId } from "react";
export function OrbitFocusDial({progress,running}:{progress:number;running:boolean}){
  const id=useId().replaceAll(":","");
  const u=(n:string)=>"url(#"+id+n+")";
  const p=Math.max(0,Math.min(1,progress));
  const a=p*Math.PI*2-Math.PI/2;
  return <svg className="orbit-focus-dial" viewBox="0 0 320 320" aria-hidden="true">
    <defs>
      <linearGradient id={id+"rim"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#d7e8fd"/><stop offset=".16" stopColor="#7590b8"/><stop offset=".35" stopColor="#334760"/><stop offset=".58" stopColor="#172338"/><stop offset=".8" stopColor="#99a9cf"/><stop offset="1" stopColor="#3b506c"/></linearGradient>
      <linearGradient id={id+"metal"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#2e405b"/><stop offset=".48" stopColor="#152034"/><stop offset=".78" stopColor="#29384e"/><stop offset="1" stopColor="#101826"/></linearGradient>
      <radialGradient id={id+"face"} cx=".35" cy=".21" r=".8"><stop stopColor="#394465"/><stop offset=".4" stopColor="#1d293e"/><stop offset="1" stopColor="#0c101b"/></radialGradient>
      <radialGradient id={id+"glow"}><stop stopColor="#a69cda" stopOpacity=".22"/><stop offset="1" stopColor="#a69cda" stopOpacity="0"/></radialGradient>
      <linearGradient id={id+"progress"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#d6e7ff"/><stop offset=".5" stopColor="#a7c9f6"/><stop offset="1" stopColor="#b6a6e9"/></linearGradient>
    </defs>
    <circle cx="160" cy="160" r="157" fill={u("glow")}/>
    <circle cx="160" cy="160" r="148" fill={u("rim")}/>
    <circle cx="160" cy="160" r="145" fill={u("metal")}/>
    <circle cx="160" cy="160" r="138" fill="none" stroke="#b5c8e7" strokeOpacity=".29"/>
    <circle cx="160" cy="160" r="126" fill="#101826" stroke={u("rim")}/>
    <circle cx="160" cy="160" r="116" fill="none" stroke="#a7c9f6" strokeOpacity=".17" strokeWidth="7"/>
    <circle cx="160" cy="160" r="116" fill="none" stroke={u("progress")} strokeWidth="7" pathLength="100" strokeDasharray={(p*100)+" 100"} transform="rotate(-90 160 160)" strokeLinecap="round"/>
    {Array.from({length:60},(_,i)=><path key={i} d={i%5===0?"M160 18v12":"M160 20v5"} transform={"rotate("+i*6+" 160 160)"} stroke="#c6d8ee" strokeOpacity={i%5===0?.8:.33} strokeWidth={i%5===0?1.5:1}/>)}
    <circle cx="160" cy="160" r="99" fill={u("face")} stroke={u("rim")} strokeWidth="1.3"/>
    <path d="M85 96A99 99 0 0 1 160 61" fill="none" stroke="#d8eaff" strokeOpacity=".55" strokeLinecap="round" strokeWidth="1.4"/>
    {p>0&&<circle cx={160+116*Math.cos(a)} cy={160+116*Math.sin(a)} r="4.3" fill="#e8f5ff" stroke="#8eafe0" strokeWidth="1.5"/>}
    <circle cx="160" cy="235" r="3" fill={running?"#a7c9f6":"#77859d"}/>
  </svg>;
}
