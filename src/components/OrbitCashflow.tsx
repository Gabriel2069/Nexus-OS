import { useId,useMemo,useState } from "react";
import { ArrowDownLeft,ArrowUpRight } from "lucide-react";
import { amountCents,type ReportEntry } from "../lib/finance-report";
const brl=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
const money=(n:number)=>brl.format(n/100);
export function OrbitCashflow({entries,month,income,expense}:{entries:ReportEntry[];month:string;income:number;expense:number}){
  const uid=useId().replaceAll(":","");
  const [day,setDay]=useState<number|null>(null);
  const days=useMemo(()=>{
    const [y,m]=month.split("-").map(Number);
    const length=new Date(Date.UTC(y,m,0)).getUTCDate();
    const a=Array.from({length},(_,i)=>({day:i+1,income:0,expense:0,net:0,count:0}));
    for(const e of entries){
      if(e.status!=="realized"||!e.entry_date.startsWith(month+"-")||!/^\d{4}-\d{2}-\d{2}$/.test(e.entry_date))continue;
      const row=a[Number(e.entry_date.slice(-2))-1],c=amountCents(e.amount);
      if(!row||c===null)continue;
      if(e.kind==="income")row.income+=c;else if(e.kind==="expense")row.expense+=c;else continue;
      row.count++;
    }
    let sum=0;return a.map(r=>({...r,net:sum+=r.income-r.expense}));
  },[entries,month]);
  const total=income+expense;
  const share=total?income/total*100:0;
  const upper=Math.max(0,...days.map(r=>r.net)),lower=Math.min(0,...days.map(r=>r.net)),range=upper-lower||1;
  const x=(i:number)=>18+i/Math.max(1,days.length)*524;
  const y=(n:number)=>12+(upper-n)/range*124;
  const zero=y(0);
  const path=days.reduce((p,r,i)=>p+" H"+x(i+1)+" V"+y(r.net),"M"+x(0)+" "+zero);
  const active=days.find(r=>r.day===day)??days.filter(r=>r.count).at(-1)??days[0];
  return <section className="orbit-cashflow" aria-label="Fluxo de caixa dos registros carregados">
    <div className="orbit-cashflow-overview">
      <div className="orbit-cashflow-ring"><svg viewBox="0 0 160 160" aria-hidden="true"><defs><linearGradient id={uid+"in"} x2="1" y2="1"><stop stopColor="#c6f4da"/><stop offset="1" stopColor="#478e82"/></linearGradient><linearGradient id={uid+"out"} x2="1" y2="1"><stop stopColor="#f4b8a7"/><stop offset="1" stopColor="#a46174"/></linearGradient></defs><circle cx="80" cy="80" r="69" fill="none" stroke="var(--orbit-edge)" strokeDasharray="1 5"/><circle cx="80" cy="80" r="55" fill="none" stroke="var(--hairline)" strokeWidth="16"/>{total>0&&<g transform="rotate(-90 80 80)"><circle cx="80" cy="80" r="55" fill="none" stroke={"url(#"+uid+"in)"} strokeWidth="16" pathLength="100" strokeDasharray={share+" 100"}/><circle cx="80" cy="80" r="55" fill="none" stroke={"url(#"+uid+"out)"} strokeWidth="16" pathLength="100" strokeDasharray={(100-share)+" 100"} strokeDashoffset={-share}/></g>}<circle cx="80" cy="80" r="42" fill="none" stroke="var(--orbit-edge)"/></svg><div><small>Movimentado</small><strong>{money(total)}</strong></div></div>
      <div className="orbit-cashflow-ledger"><span>Saldo dos registros</span><strong>{money(income-expense)}</strong><div><ArrowDownLeft size={17}/><span>Entradas</span><b>{money(income)}</b></div><div><ArrowUpRight size={17}/><span>Saídas</span><b>{money(expense)}</b></div><small>Somente realizados · não representa saldo bancário</small></div>
    </div>
    <div className="orbit-cashflow-trace">
      <header><h3>Trajetória do mês</h3><small>Saldo acumulado a partir de zero</small></header>
      <svg viewBox="0 0 560 150" role="img" aria-label={"Saldo acumulado dos registros: "+money(income-expense)}>
      <defs><linearGradient id={uid+"fill"} x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--blue)" stopOpacity=".28"/><stop offset="1" stopColor="var(--blue)" stopOpacity=".02"/></linearGradient></defs>
      <path d={"M18 "+zero+" H542"} stroke="var(--muted)" strokeDasharray="3 4" opacity=".6" fill="none"/>
      <path d={path+" L542 "+zero+" Z"} fill={"url(#"+uid+"fill)"}/>
      <path d={path} stroke="var(--blue)" strokeWidth="2.3" strokeLinejoin="round" fill="none"/>
      {days.filter(r=>r.count).map(r=><circle key={r.day} cx={x(r.day)} cy={y(r.net)} r={active?.day===r.day?4.5:2.5} fill="var(--blue)" stroke="var(--panel)" strokeWidth="1.5"/>)}
      {active&&<path d={"M"+x(active.day)+" 8 V143"} stroke="var(--blue)" strokeOpacity=".35" strokeDasharray="2 4"/>}
      </svg>
      <div className="orbit-cashflow-days" aria-label="Selecionar dia do mês">{days.map(r=><button key={r.day} type="button" aria-label={"Dia "+r.day+", saldo acumulado "+money(r.net)} title={"Dia "+r.day} data-entry={r.count>0} aria-pressed={active?.day===r.day} onClick={()=>setDay(r.day)}><span>{r.day}</span></button>)}</div>
      {active&&<div className="orbit-cashflow-detail"><span>Dia {active.day} · {active.count} registros</span><span>Entradas <b>{money(active.income)}</b></span><span>Saídas <b>{money(active.expense)}</b></span><span>Acumulado <b>{money(active.net)}</b></span></div>}
      {!total&&<p className="muted">Sem movimentações realizadas no recorte carregado.</p>}
    </div>
  </section>;
}