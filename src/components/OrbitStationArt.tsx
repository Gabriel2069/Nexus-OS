import { useId } from "react";
type Station = "calendar"|"finance"|"focus"|"projects"|"today";
export function OrbitStationArt({station}:{station:Station}){
  const u=useId().replaceAll(":","");
  const g=(s:string)=>"url(#"+u+s+")";
  const tint={calendar:"#9acbdf",finance:"#e1bd86",focus:"#b6a8ee",projects:"#a7c9f6",today:"#c7dff9"}[station];
  return <svg className="orbit-station-art" viewBox="0 0 220 156" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={u+"metal"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e7f2ff"/><stop offset=".22" stopColor={tint}/><stop offset=".53" stopColor="#425a78"/><stop offset=".78" stopColor="#819cbc"/><stop offset="1" stopColor="#243449"/></linearGradient>
      <linearGradient id={u+"glass"} x1="0" y1="0" x2=".9" y2="1"><stop stopColor={tint} stopOpacity=".64"/><stop offset=".32" stopColor="#354c69" stopOpacity=".94"/><stop offset=".78" stopColor="#182435"/><stop offset="1" stopColor="#101826"/></linearGradient>
      <linearGradient id={u+"face"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#334861"/><stop offset=".48" stopColor="#172638"/><stop offset="1" stopColor="#0c101b"/></linearGradient>
      <linearGradient id={u+"flare"}><stop stopColor="#e8f5ff" stopOpacity=".85"/><stop offset="1" stopColor={tint} stopOpacity="0"/></linearGradient>
      <radialGradient id={u+"halo"}><stop stopColor={tint} stopOpacity=".24"/><stop offset="1" stopColor={tint} stopOpacity="0"/></radialGradient>
      <radialGradient id={u+"lens"} cx=".3" cy=".19" r=".86"><stop stopColor="#dceaff"/><stop offset=".15" stopColor={tint}/><stop offset=".4" stopColor="#425b85"/><stop offset=".75" stopColor="#172438"/><stop offset="1" stopColor="#7796bc"/></radialGradient>
    </defs>
    <ellipse cx="110" cy="78" rx="106" ry="74" fill={g("halo")}/>
    <g fill="none" stroke={tint} strokeOpacity=".22"><ellipse cx="110" cy="92" rx="97" ry="32" transform="rotate(-18 110 92)"/><ellipse cx="110" cy="92" rx="84" ry="25" transform="rotate(-18 110 92)"/></g>
    {station==="calendar"&&<g transform="translate(38 18) rotate(-7 72 59)">
      <rect x="9" y="10" width="135" height="112" rx="20" fill="#080e18" stroke={g("metal")} strokeOpacity=".5"/>
      <rect width="135" height="112" rx="20" fill={g("glass")} stroke={g("metal")}/>
      <path d="M1 33H134" stroke={tint} strokeOpacity=".55"/>
      <rect x="9" y="40" width="117" height="63" rx="10" fill={g("face")} stroke={tint} strokeOpacity=".25"/>
      {[30,105].map(x=><rect key={x} x={x} y="-7" width="9" height="23" rx="4.5" fill={g("metal")}/>)}
      {Array.from({length:18},(_,i)=><rect key={i} x={17+(i%6)*18} y={48+Math.floor(i/6)*17} width="11" height="10" rx="3" fill={i===8?tint:"#607e9d"} opacity={i===8?1:.34}/>)}
      <path d="M12 15Q15 3 36 3H88" fill="none" stroke={g("flare")} strokeWidth="2" strokeLinecap="round"/>
    </g>}
    {station==="finance"&&<g transform="translate(32 20)">
      <rect x="8" y="13" width="132" height="100" rx="19" transform="rotate(-8 74 63)" fill="#101826" stroke={g("metal")}/>
      <rect x="0" y="4" width="135" height="103" rx="18" transform="rotate(-8 67 56)" fill={g("glass")} stroke={g("metal")}/>
      <path d="M16 25L119 11" stroke={g("flare")} strokeWidth="2"/>
      <g transform="translate(13 35) rotate(-8)">{[20,36,29,55].map((h,i)=><rect key={i} x={i*19} y={61-h} width="12" height={h} rx="4" fill={g("metal")} opacity={.56+i*.13}/>)}</g>
      <g transform="translate(120 80)"><ellipse cx="0" cy="13" rx="32" ry="24" fill="#111a27" stroke={g("metal")}/><ellipse cx="0" cy="5" rx="32" ry="24" fill={g("glass")} stroke={g("metal")}/><ellipse rx="25" ry="19" cy="5" fill="none" stroke={tint} strokeOpacity=".66"/><path d="M-9 9L-3 3 4 9 12-3" fill="none" stroke="#f3e3c5" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"/></g>
    </g>}
    {station==="focus"&&<g transform="translate(110 76)">
      <circle r="62" fill="#0d1420" stroke={g("metal")} strokeWidth="2"/>
      <circle r="56" fill={g("glass")} stroke={tint} strokeOpacity=".5"/>
      <circle r="46" fill={g("face")} stroke={g("metal")}/>
      {Array.from({length:32},(_,i)=><path key={i} d={i%4===0?"M0 -54V-47":"M0 -54V-51"} transform={"rotate("+i*11.25+")"} stroke={tint} opacity={i%4===0?.8:.4}/>)}
      <circle r="32" fill={g("lens")} stroke={tint} strokeOpacity=".6"/>
      <circle r="13" fill={g("face")} stroke={g("metal")}/>
      <path d="M-50 -30A59 59 0 0 1 0 -59" stroke="#eaf3ff" strokeWidth="2" fill="none" strokeLinecap="round"/>
      <path d="M-8 -8L0 0 14 -14" stroke="#eff7ff" strokeWidth="2" fill="none" strokeLinecap="round"/>
    </g>}
    {station==="projects"&&<g transform="translate(110 79)">
      <g transform="rotate(-23)" fill="none" stroke={g("metal")}><ellipse rx="91" ry="37"/><ellipse rx="77" ry="24" opacity=".55"/></g>
      <g transform="rotate(29)" fill="none" stroke={g("metal")}><ellipse rx="85" ry="38" opacity=".64"/></g>
      <circle r="35" fill={g("lens")} stroke={g("metal")} strokeWidth="1.5"/>
      <circle r="25" fill="none" stroke="#e5f1ff" strokeOpacity=".3"/>
      {[[-72,19,16],[66,-25,19],[38,40,11]].map(([x,y,r],i)=><g key={i} transform={"translate("+x+" "+y+")"}><circle r={r} fill={g("glass")} stroke={g("metal")}/><circle r={r-5} fill="none" stroke={tint} strokeOpacity=".55"/><circle r={r*.25} fill={tint}/></g>)}
      <path d="M-25 -23A35 35 0 0 1 0 -35" fill="none" stroke="#eaf3ff" strokeWidth="1.5"/>
    </g>}
    {station==="today"&&<g transform="translate(110 76)">
      <path d="M-63 26Q-28 -64 62 -34" fill="none" stroke={g("metal")} strokeWidth="4"/>
      <path d="M-70 38Q-20 -42 70 -16" fill="none" stroke={g("metal")} strokeWidth="1.5"/>
      <circle cx="-45" cy="4" r="20" fill={g("glass")} stroke={g("metal")}/>
      <circle cx="2" cy="-25" r="32" fill={g("lens")} stroke={g("metal")}/>
      <circle cx="53" cy="-29" r="12" fill={g("glass")} stroke={g("metal")}/>
      <path d="M-7 -25L-1 -18 12 -32" stroke="#f2f8ff" strokeWidth="2.7" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <g transform="translate(-50 32)"><rect width="102" height="21" rx="10.5" fill={g("face")} stroke={g("metal")}/><rect x="5" y="5" width="56" height="11" rx="5.5" fill={g("metal")}/></g>
    </g>}
  </svg>
}