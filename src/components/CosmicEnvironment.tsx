import { useEffect, useRef } from "react";

/** Decorative only; pauses when outside the viewport and follows the global preference. */
export function CosmicLens() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (ref.current)
        ref.current.dataset.visible = String(entry.isIntersecting);
    });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className="cosmic-lens-scene"
      aria-hidden="true"
      data-visible="true"
    >
      <div className="cosmic-lens">
        <span className="cosmic-lens__core" />
        <span className="cosmic-lens__meridian" />
        <span className="cosmic-lens__orbit" data-ambient>
          <i data-ambient />
        </span>
      </div>
      <svg className="cosmic-vessel" viewBox="0 0 100 100">
        <path d="M50 8 69 70 91 88 55 77 50 89 45 77 9 88 31 70Z" />
        <path d="M50 28 50 67M40 80 50 97 60 80" />
      </svg>
    </div>
  );
}
const skies: Record<string,{hue:string; secondary:string; angle:number; x:number; y:number}> = {
 central:{hue:"#73c7ff",secondary:"#9274df",angle:-25,x:1185,y:34},
 time:{hue:"#73d3d9",secondary:"#446dd6",angle:-12,x:1320,y:100},
 work:{hue:"#809aff",secondary:"#5163d9",angle:-36,x:1260,y:10},
 life:{hue:"#b59af4",secondary:"#8b5cbe",angle:22,x:1160,y:65},
 data:{hue:"#e9bc79",secondary:"#a66661",angle:-18,x:1310,y:120},
 knowledge:{hue:"#82c7ba",secondary:"#527ac2",angle:34,x:1230,y:55},
};
const stars=Array.from({length:145},(_,i)=>{
 const x=(i*197.173+17)%1440, y=(i*i*13.137+i*31.731+9)%900;
 return {x,y,r:i%17===0?1.45:i%4===0?.85:.42,alpha:i%7===0?.7:.24};
});
export function CosmicEnvironment({sector="central"}:{sector?:string}={}) {
 const sky=skies[sector]??skies.central;
 const id="atlas-sky-"+sector;
 return <div className="nexos-environment atlas-environment" aria-hidden="true" data-sky={sector}>
   <svg className="atlas-sky" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
    <defs>
      <radialGradient id={id+"nebula"} cx=".63" cy=".3" r=".7"><stop stopColor={sky.secondary} stopOpacity=".53"/><stop offset=".45" stopColor={sky.hue} stopOpacity=".12"/><stop offset="1" stopColor="#02040c" stopOpacity="0"/></radialGradient>
      <radialGradient id={id+"aura"}><stop offset=".63" stopColor={sky.hue} stopOpacity="0"/><stop offset=".78" stopColor={sky.hue} stopOpacity=".12"/><stop offset=".84" stopColor={sky.hue} stopOpacity=".32"/><stop offset="1" stopColor={sky.hue} stopOpacity="0"/></radialGradient>
      <radialGradient id={id+"planet"} cx=".16" cy=".27" r=".94"><stop stopColor={sky.hue}/><stop offset=".18" stopColor={sky.secondary}/><stop offset=".42" stopColor="#20253f"/><stop offset=".66" stopColor="#0a1121"/><stop offset="1" stopColor="#050812"/></radialGradient>
      <linearGradient id={id+"veil"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#070a13" stopOpacity=".85"/><stop offset=".55" stopColor="#070a13" stopOpacity=".42"/><stop offset="1" stopColor="#070a13" stopOpacity=".06"/></linearGradient>
      <clipPath id={id+"clip"}><circle cx="0" cy="0" r="280"/></clipPath>
    </defs>
    <rect width="1440" height="900" fill={"url(#"+id+"nebula)"}/>
    <g fill="#e7f3ff">{stars.map((star,i)=><circle key={i} cx={star.x} cy={star.y} r={star.r} opacity={star.alpha}/>)}</g>
    <g transform={`translate(${sky.x} ${sky.y}) rotate(${sky.angle})`}>
      <circle r="345" fill={"url(#"+id+"aura)"}/>
      <g stroke={sky.hue} opacity=".48"><ellipse rx="448" ry="125" strokeWidth="1"/><ellipse rx="465" ry="145" strokeDasharray="22 6 2 12" strokeWidth=".7"/><ellipse rx="490" ry="168" strokeWidth=".5"/><ellipse rx="420" ry="109" strokeWidth="2.2" opacity=".42"/></g>
      <circle r="280" fill={"url(#"+id+"planet)"} stroke={sky.hue} strokeOpacity=".7" strokeWidth="1.5"/>
      <g clipPath={"url(#"+id+"clip)"} opacity=".18" stroke={sky.hue} strokeWidth=".8">
        {Array.from({length:21},(_,i)=><path key={i} d={`M-300 ${i*29-320} Q-65 ${i*29-410} 40 ${i*29-295} T305 ${i*29-240}`}/>)}
      </g>
      <path d="M-445 8 A448 125 0 0 0 445 8" stroke={sky.hue} strokeOpacity=".76" strokeWidth="2"/>
      <path d="M-465 3 A465 145 0 0 0 465 3" stroke={sky.hue} strokeOpacity=".35" strokeDasharray="3 8"/>
      <circle cx="-340" cy="82" r="3" fill="#e7f3ff"/><circle cx="391" cy="-66" r="2" fill={sky.hue}/>
    </g>
    <g stroke={sky.hue} opacity=".23"><path d="M20 658Q700 425 1450 756"/><path d="M0 713Q700 482 1450 802" strokeDasharray="3 9"/><path d="M0 765Q700 536 1450 853"/></g>
    <rect width="1440" height="900" fill={"url(#"+id+"veil)"}/>
    <g stroke={sky.hue} opacity=".55"><path d="M1365 454V490M1347 472H1383"/><circle cx="1365" cy="472" r="9" strokeDasharray="2 4"/><path d="M1086 398L1245 470L1365 472" strokeDasharray="2 7"/></g>
   </svg>
   <div className="atlas-sky-vignette"/>
 </div>;
}

export function OrbitalSignal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (ref.current)
        ref.current.dataset.visible = String(entry.isIntersecting);
    });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className="orbital-signal"
      aria-hidden="true"
      data-visible="true"
    >
      <div className="orbital-signal__sphere">
        <span className="orbital-signal__star" />
      </div>
      <div className="orbital-signal__path">
        <i data-ambient />
      </div>
      <span className="orbital-signal__latitude" />
    </div>
  );
}

/** One shared, static star chart; details stay outside the reading column. */
export function CosmicTexture() {
  return (
    <span className="visor-texture" aria-hidden="true">
      <svg className="visor-constellation" viewBox="0 0 180 110" fill="none">
        <path d="M18 87 52 58 89 76 124 29 161 46" />
        <path
          className="visor-constellation__arc"
          d="M16 105C72 4 144-8 177 60M38 110C102 15 155 14 180 81"
        />
        <circle cx="18" cy="87" r="1.4" />
        <circle cx="89" cy="76" r="1.5" />
        <circle cx="124" cy="29" r="2" />
        <circle cx="161" cy="46" r="1.3" />
        <path
          className="visor-constellation__star"
          d="m52 48 2.5 7.5L62 58l-7.5 2.5L52 68l-2.5-7.5L42 58l7.5-2.5Z"
        />
      </svg>
    </span>
  );
}
export function StellarSpark() {
  return <span className="stellar-spark" aria-hidden="true" />;
}
