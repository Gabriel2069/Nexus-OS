import { dateKey } from "../lib/dates";
const tz = "America/Sao_Paulo";
const clock = new Intl.DateTimeFormat("en-GB",{hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:tz});
const toMinute = (d:Date) => {const [h,m]=clock.format(d).split(":").map(Number);return h*60+m;};
const polar=(minutes:number,r:number)=>{const a=minutes/1440*Math.PI*2-Math.PI/2;return [160+Math.cos(a)*r,160+Math.sin(a)*r] as const;};
const arc=(start:number,end:number,r:number)=>{const a=polar(start,r),b=polar(Math.min(end,start+1439.99),r);return `M${a[0]} ${a[1]} A${r} ${r} 0 ${end-start>720?1:0} 1 ${b[0]} ${b[1]}`;};
type EventSpan = {id:string;start:Date;end:Date};
export function DayCompass({now,events}:{now:Date;events:EventSpan[]}) {
 const minutes=toMinute(now),key=dateKey(now),needle=polar(minutes,123);
 const spans=events.flatMap(e=>{const start=dateKey(e.start)<key?0:toMinute(e.start),end=dateKey(e.end)>key?1440:toMinute(e.end);return end>start?[{id:e.id,start,end}]:[];});
 return <div className="day-compass" role="img" aria-label={`Agora são ${clock.format(now)}; ${spans.length} intervalos de compromissos registrados neste dia.`}>
 <svg viewBox="0 0 320 320" aria-hidden="true">
  <circle cx="160" cy="160" r="144" fill="none" stroke="currentColor" strokeOpacity=".26" strokeDasharray="1 7"/>
  <circle cx="160" cy="160" r="131" fill="none" stroke="currentColor" strokeOpacity=".42"/>
  <circle cx="160" cy="160" r="112" fill="none" stroke="currentColor" strokeOpacity=".14" strokeWidth="11"/>
  {spans.map((e,i)=><path key={e.id+":"+i} d={arc(e.start,e.end,112)} fill="none" stroke="var(--violet)" strokeWidth="6" strokeLinecap="butt" strokeOpacity=".8"/>)}
  {Array.from({length:96},(_,i)=>{const a=polar(i*15,127),b=polar(i*15,i%4===0?137:i%2===0?133:130);return <path key={i} d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke="currentColor" strokeWidth={i%4===0?1:.65} opacity={i%4===0?.65:.25}/>;})}
  <path d={arc(0,minutes,143)} stroke="currentColor" strokeWidth="2.4" fill="none" strokeOpacity=".78"/>
  <circle cx="160" cy="160" r="87" stroke="currentColor" strokeOpacity=".15" fill="none"/>
  <path d="M160 48V75M160 245V272M48 160H75M245 160H272" stroke="currentColor" strokeOpacity=".2" strokeDasharray="2 5"/>
  <path d={`M${needle[0]} ${needle[1]}L${polar(minutes,141)[0]} ${polar(minutes,141)[1]}`} stroke="currentColor" strokeWidth="2.5"/>
  <circle cx={needle[0]} cy={needle[1]} r="4.5" fill="currentColor" stroke="var(--bg)" strokeWidth="2"/>
  <g fill="currentColor" fontSize="10" fontFamily="var(--nx-display)" textAnchor="middle" opacity=".75"><text x="160" y="21">00</text><text x="298" y="164">06</text><text x="160" y="306">12</text><text x="22" y="164">18</text></g>
 </svg>
 <div className="day-compass__time"><span>HORA LOCAL</span><strong>{clock.format(now)}</strong><small>{spans.length} {spans.length===1?"compromisso":"compromissos"}</small></div>
 </div>;
}
