import { ChevronsLeft, ChevronsRight, Search, ArrowUpRight } from "lucide-react";
import { emitUI } from "../lib/ui-events";
import { isCurrentDestination, navigation } from "../data/navigation";
import { navigate } from "../lib/router";
type SidebarProps = { pathname: string; collapsed: boolean; onToggle: () => void };
const groups: Record<string, string> = { Agora: "Principal", Fazer: "Operações", Acompanhar: "Evolução", Áreas: "Vida e produção", Sistema: "Sistema" };
export function Sidebar({ pathname, collapsed, onToggle }: SidebarProps) {
  return (
    <aside className={"sidebar atlas-sidebar orbit-sidebar" + (collapsed ? " sidebar--collapsed" : "")} data-motion-shell="sidebar">
      <div className="atlas-brand">
        <button className="brand-mark" onClick={() => navigate("/")} aria-label="Ir para o início"><img src="/nexos-mark.svg" alt="" /></button>
        {!collapsed && <div><strong>Orbit</strong><small>SISTEMA PESSOAL</small></div>}
        {!collapsed && <button className="atlas-collapse-small" onClick={onToggle} aria-label="Recolher menu lateral"><ChevronsLeft size={17} /></button>}
      </div>
      <button className="sidebar-explore atlas-search" onClick={() => emitUI("command")} aria-label="Encontrar e abrir áreas"><Search size={16} />{!collapsed && <><span>Buscar no Orbit</span><kbd>⌘ K</kbd></>}</button>
      <nav className="sidebar__nav atlas-navigation orbit-nav" id="nexos-navigation" aria-label="Navegação principal">
        {navigation.map(group => <div className="orbit-nav-group" key={group.label}>
          {!collapsed && <div className="orbit-nav-caption">{groups[group.label] ?? group.label}</div>}
          {group.items.filter(item => item.path !== "/nex").map(item => {
            const selected = isCurrentDestination(item.path, pathname);
            const Icon = item.icon;
            return <button key={item.path} className={"nav-item orbit-nav-item" + (selected ? " nav-item--active" : "")} onClick={() => navigate(item.path)} data-tone={item.tone} title={item.label} aria-label={item.label} aria-current={selected ? "page" : undefined}>
              <span className="nav-item__icon"><Icon size={17} strokeWidth={1.7} /></span>
              {!collapsed && <span className="orbit-nav-copy">{item.shortLabel ?? item.label}</span>}
              {selected && <i className="orbit-nav-selection" aria-hidden="true" />}
            </button>;
          })}
        </div>)}
      </nav>
      <button className="atlas-nex-entry orbit-core-entry" onClick={() => navigate("/nex")} aria-current={pathname === "/nex" ? "page" : undefined} aria-label="ORB, central de inteligência">
        <img className="orbit-sidebar-orb" src="/orb-optical.svg" alt="" />
        {!collapsed && <span className="atlas-nex-copy"><strong>ORB</strong><span>Centro de comando</span></span>}
        {!collapsed && <ArrowUpRight className="atlas-nex-arrow" size={14} />}
      </button>
      <button className="sidebar__collapse" aria-label={collapsed ? "Expandir menu lateral" : "Recolher menu lateral"} aria-expanded={!collapsed} aria-controls="nexos-navigation" onClick={onToggle}>{collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}{!collapsed && <span>Recolher</span>}</button>
    </aside>
  );
}
