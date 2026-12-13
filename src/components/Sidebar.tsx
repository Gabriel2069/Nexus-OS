import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronsLeft, ChevronsRight, Compass, Search } from "lucide-react";
import { emitUI } from "../lib/ui-events";
import { isCurrentDestination, navigation } from "../data/navigation";
import { navigate } from "../lib/router";
import { flightSector } from "../lib/flight-sectors";

type SidebarProps = { pathname: string; collapsed: boolean; onToggle: () => void };
const names: Record<string,string> = { Agora:"Ponte", Fazer:"Operações", Acompanhar:"Evolução", Áreas:"Estações", Sistema:"Arquivo" };

export function Sidebar({ pathname, collapsed, onToggle }: SidebarProps) {
  const activeGroup = navigation.find(g=>g.items.some(i=>isCurrentDestination(i.path,pathname)))?.label ?? "Agora";
  const [group,setGroup] = useState(activeGroup);
  useEffect(()=>setGroup(activeGroup),[activeGroup]);
  const selected = navigation.find(g=>g.label===group) ?? navigation[0];
  const nexActive = pathname==="/nex";
  return (
    <aside className={`sidebar atlas-sidebar ${collapsed?"sidebar--collapsed":""}`} data-motion-shell="sidebar">
      <div className="atlas-brand">
        <button className="brand-mark" onClick={()=>navigate("/")} aria-label="Ir para o início"><img src="/nexos-mark.svg" alt=""/></button>
        {!collapsed && <div><strong>NexOS</strong><small>ATLAS PESSOAL</small></div>}
        {!collapsed && <button className="atlas-collapse-small" onClick={onToggle} aria-label="Recolher menu lateral"><ChevronsLeft size={17}/></button>}
      </div>
      <button className="atlas-nex-entry" onClick={()=>navigate("/nex")} aria-current={nexActive?"page":undefined} aria-label="N.E.X, central de inteligência">
        <span className="atlas-nex-emblem" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeDasharray="1 4"/><ellipse cx="32" cy="32" rx="26" ry="12" transform="rotate(-32 32 32)" fill="none" stroke="currentColor" strokeOpacity=".55"/><path d="M32 8C34 21 43 30 56 32C43 34 34 43 32 56C30 43 21 34 8 32C21 30 30 21 32 8Z M32 26a6 6 0 1 0 0 12a6 6 0 1 0 0-12Z" fill="currentColor" fillRule="evenodd"/><circle cx="32" cy="32" r="3" fill="currentColor"/></svg></span>
        {!collapsed && <span className="atlas-nex-copy"><small>INTELIGÊNCIA</small><strong>N.E.X</strong><span>Central de comando</span></span>}
        {!collapsed && <ArrowUpRight className="atlas-nex-arrow" size={15}/>}
      </button>
      <button className="sidebar-explore atlas-search" onClick={()=>emitUI("command")} aria-label="Encontrar e abrir áreas"><Search size={16}/>{!collapsed&&<><span>Explorar sistema</span><kbd>⌘ K</kbd></>}</button>
      <nav className="sidebar__nav atlas-navigation" id="nexos-navigation" aria-label="Navegação principal">
        {!collapsed && <div className="atlas-nav-label"><span>ESTAÇÕES</span><span>05</span></div>}
        <div className="atlas-group-switch" role="group" aria-label="Famílias de destinos">
          {navigation.map((g,index)=>{
            const Icon=g.items.find(i=>i.path!=="/nex")?.icon??Compass;
            return <button key={g.label} aria-pressed={g.label===group} aria-label={names[g.label]??g.label} title={names[g.label]??g.label} onClick={()=>{setGroup(g.label);if(collapsed)onToggle();}}><span className="atlas-group-number">{String(index+1).padStart(2,"0")}</span><Icon size={18}/>{!collapsed&&<span>{names[g.label]??g.label}</span>}{!collapsed&&<ArrowDownRight size={12} className="atlas-group-arrow"/>}</button>;
          })}
        </div>
        {!collapsed&&<div key={selected.label} data-station={selected.label} className="atlas-destinations"><div className="atlas-nav-label"><span>{names[selected.label]??selected.label}</span><span>{selected.items.filter(i=>i.path!=="/nex").length}</span></div>
          {selected.items.filter(i=>i.path!=="/nex").map(item=>{
            const active=isCurrentDestination(item.path,pathname),Icon=item.icon;
            return <button key={item.path} className={`nav-item ${active?"nav-item--active":""}`} onClick={()=>navigate(item.path)} aria-current={active?"page":undefined}><span className={`nav-item__icon tone-${item.tone}`}><Icon size={18}/></span><span className="atlas-destination-copy"><strong>{item.label}</strong><small>{flightSector(item.path)[1]}</small></span><span className="atlas-destination-id" aria-hidden="true">{flightSector(item.path)[0]}</span></button>
          })}
        </div>}
      </nav>
      {!collapsed&&<div className="atlas-location"><svg viewBox="0 0 180 64" aria-hidden="true"><g fill="none" stroke="currentColor"><path d="M4 32H176M90 2V62" opacity=".25"/><ellipse cx="90" cy="32" rx="64" ry="25" strokeDasharray="2 5" opacity=".65"/><ellipse cx="90" cy="32" rx="32" ry="12" transform="rotate(-23 90 32)"/><circle cx="90" cy="32" r="5" fill="currentColor"/></g></svg><span>DESTINO ATUAL</span><strong>{flightSector(pathname)[0]} / {flightSector(pathname)[1]}</strong></div>}
      <button className="sidebar__collapse" aria-label={collapsed?"Expandir menu lateral":"Recolher menu lateral"} aria-expanded={!collapsed} aria-controls="nexos-navigation" onClick={onToggle}>{collapsed?<ChevronsRight size={16}/>:<ChevronsLeft size={16}/>} {!collapsed&&<span>Recolher estações</span>}</button>
    </aside>
  );
}
