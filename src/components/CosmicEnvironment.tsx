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
// A18: low-light astronomical optics. One static SVG, no per-frame background work.
const skies: Record<string,{hue:string; secondary:string; angle:number; x:number; y:number}> = {
 central:{hue:"#8dbbce",secondary:"#253e58",angle:-25,x:1400,y:-140},
 time:{hue:"#83b5b9",secondary:"#244452",angle:-12,x:1350,y:25},
 work:{hue:"#8ea6c0",secondary:"#263a58",angle:-36,x:1470,y:5},
 life:{hue:"#ad9dbd",secondary:"#40324e",angle:22,x:1430,y:-70},
 data:{hue:"#c5ac85",secondary:"#493d32",angle:-18,x:1510,y:130},
 knowledge:{hue:"#8cb3a5",secondary:"#294b49",angle:34,x:1390,y:40},
};
const stars=Array.from({length:170},(_,i)=>({x:(i*197.173+17)%1440,y:(i*i*13.137+i*31.731+9)%900,r:i%23===0?1.2:i%5===0?.65:.36,alpha:i%11===0?.62:.22}));
export function CosmicEnvironment({sector="central"}:{sector?:string}={}) {
 const sky=skies[sector]??skies.central, id="atlas-sky-"+sector;
 return <div className="nexos-environment atlas-environment" aria-hidden="true" data-sky={sector}>
 <svg className="atlas-sky" style={{color:sky.hue}} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
 <defs>
 <radialGradient id={id+"nebula"} cx=".78" cy=".17" r=".75"><stop stopColor="var(--sky-depth)" stopOpacity=".72"/><stop offset=".45" stopColor="var(--sky-depth)" stopOpacity=".24"/><stop offset="1" stopColor="var(--sky-base)" stopOpacity="0"/></radialGradient>
 <radialGradient id={id+"limb"} cx=".06" cy=".38" r=".94"><stop stopColor="var(--sky-light)" stopOpacity=".75"/><stop offset=".12" stopColor="var(--sky-depth)"/><stop offset=".44" stopColor="var(--sky-mid)"/><stop offset=".79" stopColor="var(--sky-base)"/><stop offset="1" stopColor="var(--sky-edge)"/></radialGradient>
 <radialGradient id={id+"aura"}><stop offset=".80" stopColor="var(--sky-light)" stopOpacity="0"/><stop offset=".87" stopColor="var(--sky-light)" stopOpacity=".18"/><stop offset=".9" stopColor="var(--sky-light)" stopOpacity=".08"/><stop offset="1" stopColor="var(--sky-light)" stopOpacity="0"/></radialGradient>
 <linearGradient id={id+"veil"}><stop stopColor="var(--sky-base)" stopOpacity=".82"/><stop offset=".52" stopColor="var(--sky-base)" stopOpacity=".35"/><stop offset="1" stopColor="var(--sky-base)" stopOpacity=".04"/></linearGradient>
 <clipPath id={id+"clip"}><circle r="420"/></clipPath>
 </defs>
 <rect width="1440" height="900" fill={"url(#"+id+"nebula)"}/>
 <g fill="var(--sky-stars)">{stars.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={p.r} opacity={p.alpha}/>)}</g>
 <g transform={`translate(${sky.x} ${sky.y}) rotate(${sky.angle})`}>
 <circle r="478" fill={"url(#"+id+"aura)"}/>
 <g stroke="var(--sky-light)" opacity=".29"><ellipse rx="660" ry="166" strokeWidth=".7"/><ellipse rx="681" ry="181" strokeWidth=".45" strokeDasharray="18 6 2 9"/><ellipse rx="704" ry="196" strokeWidth=".5"/><ellipse rx="637" ry="153" strokeWidth="1.3"/></g>
 <circle r="420" fill={"url(#"+id+"limb)"} stroke="var(--sky-light)" strokeOpacity=".42" strokeWidth=".85"/>
 <g clipPath={"url(#"+id+"clip)"} stroke="var(--sky-light)" opacity=".065">
 {Array.from({length:30},(_,i)=><path key={i} d={`M-440 ${i*29-440} Q-175 ${i*29-520} 20 ${i*29-431} T440 ${i*29-375}`}/>)}
 </g>
 <path d="M-420 0 A420 420 0 0 1 0 -420" stroke="var(--sky-light)" strokeOpacity=".64" strokeWidth="1.5"/>
 <path d="M-660 0 A660 166 0 0 0 660 0" stroke="var(--sky-light)" strokeOpacity=".36" strokeWidth="1.2"/>
 </g>
 <g stroke="var(--sky-light)" opacity=".16"><path d="M0 760 Q720 465 1450 790"/><path d="M0 787 Q720 498 1450 822" strokeDasharray="1 8"/><path d="M0 822 Q720 535 1450 858"/></g>
 <rect width="1440" height="900" fill={"url(#"+id+"veil)"}/>
 </svg><div className="atlas-sky-vignette"/>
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
