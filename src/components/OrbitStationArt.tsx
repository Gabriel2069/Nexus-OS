import { useId } from "react";
type Station = "calendar"|"finance"|"focus"|"projects"|"today"|"studies"|"routines"|"insights"|"inbox"|"missions"|"planning"|"tutorial"|"review"|"archive"|"history"|"knowledge"|"horizon"|"wellbeing";
export function OrbitStationArt({station}:{station:Station}){
  const u=useId().replaceAll(":","");
  const g=(s:string)=>"url(#"+u+s+")";
  const tint={calendar:"#9acbdf",finance:"#e1bd86",focus:"#b6a8ee",projects:"#a7c9f6",today:"#c7dff9",studies:"#b6a8ee",routines:"#8fcbb1",insights:"#9acbdf",inbox:"#a7c9f6",missions:"#c8dfff",planning:"#9acbdf",tutorial:"#8fcbb1",review:"#b6a8ee",archive:"#9fcbbd",history:"#e1bd86",knowledge:"#9acbdf",horizon:"#b6a8ee",wellbeing:"#8fcbb1"}[station];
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
    <ellipse cx="110" cy="126" rx="73" ry="13" fill="#060b15" opacity=".2"/>
    <path d="M31 121Q110 146 190 121" fill="none" stroke={tint} strokeOpacity=".15" strokeWidth=".9"/>
    <path d="M23 84V73H34M186 73H197V84" fill="none" stroke={tint} strokeOpacity=".28" strokeWidth=".9"/>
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
    {station==="studies"&&<g transform="translate(38 24) rotate(-8 70 50)">
      <rect x="12" y="15" width="128" height="92" rx="15" fill={g("face")} stroke={g("metal")}/>
      <rect x="6" y="8" width="128" height="92" rx="15" fill={g("glass")} stroke={g("metal")}/>
      <rect width="128" height="92" rx="15" fill={g("face")} stroke={g("metal")}/>
      <path d="M12 18H113M12 31H88M12 44H101" stroke={tint} strokeOpacity=".45" strokeWidth="2" strokeLinecap="round"/>
      <rect x="14" y="59" width="62" height="20" rx="10" fill={g("glass")} stroke={tint} strokeOpacity=".65"/>
      <circle cx="104" cy="70" r="25" fill={g("lens")} stroke={g("metal")}/><path d="M94 70L101 77 115 62" fill="none" stroke="#e6f2ff" strokeWidth="2.5" strokeLinecap="round"/>
    </g>}
    {station==="routines"&&<g transform="translate(26 22)">
      <path d="M20 37H130Q153 37 153 61Q153 84 130 84H26" stroke={g("metal")} strokeWidth="7" strokeLinecap="round" fill="none"/>
      {[[20,37],[76,37],[132,37],[153,62],[104,84],[48,84]].map(([x,y],i)=><g key={i} transform={"translate("+x+" "+y+")"}><circle r="16" fill={g("face")} stroke={g("metal")}/><circle r="11" fill={i<3?g("lens"):g("glass")} stroke={tint} strokeOpacity=".5"/>{i<3&&<path d="M-5 0L-1 4 6-5" fill="none" stroke="#e8f6f0" strokeWidth="1.8" strokeLinecap="round"/>}</g>)}
    </g>}
    {station==="insights"&&<g transform="translate(36 24) rotate(-6 73 54)">
      <rect width="148" height="111" rx="18" fill={g("glass")} stroke={g("metal")}/><rect x="10" y="10" width="128" height="91" rx="11" fill={g("face")} stroke={tint} strokeOpacity=".4"/>
      {[29,48,67,86].map(y=><path key={y} d={"M20 "+y+" H126"} stroke={tint} strokeOpacity=".18"/>)}
      <path d="M20 77L42 55 62 67 83 37 102 45 126 20" fill="none" stroke={tint} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M20 77L42 55 62 67 83 37 102 45 126 20V89H20Z" fill={tint} opacity=".12"/>
      <circle cx="83" cy="37" r="5" fill="#e4f4ff" stroke={g("metal")}/>
    </g>}
    {station==="inbox"&&<g transform="translate(35 20)">
      <rect x="28" y="0" width="91" height="83" rx="11" transform="rotate(8 73 40)" fill={g("glass")} stroke={g("metal")}/>
      <rect x="12" y="12" width="92" height="72" rx="11" transform="rotate(-9 58 48)" fill={g("face")} stroke={g("metal")}/>
      <path d="M9 53H139L149 89V110H0V89Z" fill={g("glass")} stroke={g("metal")} strokeLinejoin="round"/>
      <path d="M1 89H48L56 100H94L103 89H148" fill="none" stroke={g("metal")} strokeWidth="2"/>
      <path d="M13 61H134" stroke={g("flare")} strokeWidth="2"/>
    </g>}
    {station==="missions"&&<g transform="translate(110 78)">
      <g transform="rotate(-16)"><rect x="-61" y="-48" width="108" height="106" rx="17" fill={g("face")} stroke={g("metal")}/>{[-22,3,28].map(y=><g key={y}><rect x="-46" y={y-6} width="12" height="12" rx="3" fill={g("glass")} stroke={tint}/><path d={"M-26 "+y+" H29"} stroke={tint} strokeOpacity=".5" strokeWidth="2" strokeLinecap="round"/></g>)}</g>
      <circle cx="36" cy="18" r="35" fill={g("lens")} stroke={g("metal")} strokeWidth="2"/><circle cx="36" cy="18" r="26" fill="none" stroke="#dceaff" strokeOpacity=".5"/><path d="M22 18L32 28 51 8" fill="none" stroke="#eff7ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    </g>}
    {station==="planning"&&<g transform="translate(110 78)">
      <g transform="rotate(-15)"><rect x="-69" y="-46" width="138" height="92" rx="17" fill={g("glass")} stroke={g("metal")}/><path d="M-49 25L-20 -16 8 2 47 -27" stroke={tint} strokeWidth="3" fill="none" strokeLinecap="round"/>{[[-49,25],[-20,-16],[8,2],[47,-27]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="7" fill={g("face")} stroke={g("metal")}/>)}</g>
      <path d="M-8 48L52 -49 63 -34Z" fill={g("metal")} stroke="#dbeaff" strokeOpacity=".5"/><circle cx="-8" cy="48" r="5" fill={tint}/>
    </g>}
    {(station==="tutorial"||station==="knowledge")&&<g transform="translate(31 28)">
      <path d="M0 7Q37 -4 79 12Q121 -4 158 7V103Q116 89 79 104Q37 89 0 103Z" fill={g("glass")} stroke={g("metal")} strokeWidth="2"/>
      <path d="M79 12V104" stroke={g("metal")} strokeWidth="2"/>
      {[29,42,55,68].map(y=><g key={y} stroke={tint} strokeOpacity=".5" strokeWidth="2" strokeLinecap="round"><path d={"M15 "+y+" Q40 "+(y-6)+" 64 "+(y+3)}/><path d={"M94 "+(y+3)+" Q118 "+(y-6)+" 143 "+y}/></g>)}
      {station==="knowledge"&&<g fill={g("lens")} stroke={g("metal")}><circle cx="48" cy="49" r="13"/><circle cx="115" cy="41" r="14"/><circle cx="90" cy="76" r="10"/><path d="M60 52L103 44M105 52L96 67M59 55L81 70" fill="none"/></g>}
    </g>}
    {(station==="review"||station==="history")&&<g transform="translate(110 77)">
      <circle r="59" fill={g("face")} stroke={g("metal")} strokeWidth="2"/><circle r="49" fill={g("glass")} stroke={g("metal")}/>
      {Array.from({length:12},(_,i)=><path key={i} d="M0 -47V-40" transform={"rotate("+i*30+")"} stroke={tint}/>)}
      <circle r="35" fill={g("face")} stroke={tint} strokeOpacity=".6"/>
      {station==="history"?<path d="M0 -23V0L19 12" fill="none" stroke="#e8f3ff" strokeWidth="3" strokeLinecap="round"/>:<g fill="none" stroke="#e8f3ff" strokeWidth="2.5" strokeLinecap="round"><path d="M-17 -5A18 18 0 0 1 15 -12L20 -19V-7H8"/><path d="M17 5A18 18 0 0 1 -15 12L-20 19V7H-8"/></g>}
      <path d="M-46 -33A56 56 0 0 1 0 -56" fill="none" stroke="#e8f3ff" strokeOpacity=".7" strokeWidth="2"/>
    </g>}
    {station==="archive"&&<g transform="translate(38 23)">
      {[18,9,0].map((y,i)=><g key={y} transform={"translate("+i*5+" "+y+")"}><rect x="0" y="0" width="132" height="86" rx="14" fill={g("face")} stroke={g("metal")}/></g>)}
      <rect x="10" y="21" width="132" height="84" rx="14" fill={g("glass")} stroke={g("metal")}/><rect x="49" y="33" width="54" height="14" rx="7" fill={g("face")} stroke={tint} strokeOpacity=".6"/><path d="M20 61H132M20 81H132" stroke={tint} strokeOpacity=".28"/>
    </g>}
    {station==="horizon"&&<g transform="translate(110 78)">
      <circle r="56" fill={g("face")} stroke={g("metal")} strokeWidth="2"/>{[45,32,18].map(r=><circle key={r} r={r} fill="none" stroke={g("metal")} strokeWidth="3"/>)}<circle r="7" fill={g("lens")}/><path d="M0 0L43 -43" stroke="#e6f2ff" strokeWidth="3" strokeLinecap="round"/><path d="M38 -39L39 -59 58 -58 57 -39Z" fill={g("glass")} stroke={g("metal")}/>
    </g>}
    {station==="wellbeing"&&<g transform="translate(110 78)">
      <path d="M0 46C-15 29-65 0-54-27C-45-48-14-48 0-24C14-48 45-48 54-27C65 0 15 29 0 46Z" fill={g("glass")} stroke={g("metal")} strokeWidth="2"/>
      <path d="M-49 0H-25L-13-22 2 21 16-10 28 0H49" fill="none" stroke="#d5f5e8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M-44-22Q-35-39-17-31" stroke="#e6f2ff" strokeWidth="2" fill="none" strokeLinecap="round"/>
    </g>}
  </svg>
}