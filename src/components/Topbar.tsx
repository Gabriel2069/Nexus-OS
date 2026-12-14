import {
  Orbit,
  Compass,
  PanelRight,
  Bell,
  Command,
  Settings2,
  RefreshCw,
  Plus,
  Search,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { WorkspaceRail } from "./WorkspaceRail";
import { OrbitSettings } from "./OrbitSettings";
import { useOverlay } from "../lib/use-overlay";
import { useNexus } from "../context/NexusContext";
import { isCurrentDestination, navigation } from "../data/navigation";
import { emitUI } from "../lib/ui-events";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
type TopbarProps = { pathname: string; railOpen?:boolean; onToggleRail?:()=>void };

export function Topbar({ pathname, railOpen, onToggleRail }: TopbarProps) {
  const { workspace, notifications } = useNexus();
  const preferences = useOverlay("shellPreferences");
  const [settingsSection, setSettingsSection] = useState<"general" | "updates">("general");
  function openSettings(section: "general" | "updates") {
    setSettingsSection(section);
    preferences.show();
  }
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(
    null,
  );
  const route = useMemo(() => {
    for (const group of navigation) {
      const item = group.items.find((candidate) =>
        isCurrentDestination(candidate.path, pathname),
      );
      if (item) return { group: group.label, label: item.label, Icon:item.icon };
    }
    return { group: "Orbit", label: "Sistema", Icon:Compass };
  }, [pathname]);
  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  async function install() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }
  const name = workspace.profile?.display_name || "Seu espaço";
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const avatarUrl = workspace.profile?.avatar_url;
  return (
    <header className="topbar" data-motion-shell="topbar">
      <div className="topbar__context">
        <div
          className="topbar__route"
          aria-label="Local atual"
          data-motion="route-context"
        >
          <span className="atlas-route-emblem" aria-hidden="true"><route.Icon size={21} strokeWidth={1.6}/></span>
          <div className="atlas-route-copy"><small>{route.group}</small>
          <strong key={route.label} className="route-label-enter">{route.label}</strong></div>
        </div>
        <button
          className="command-search"
          onClick={() => emitUI("command")}
          aria-label="Explorar áreas e itens"
          data-motion="command-trigger"
        >
          <Search size={16} />
          <span>Buscar no Orbit</span>
          <span className="key-hint">
            <Command size={12} />K
          </span>
        </button>
      </div>
      <div className="topbar__actions">
        {onToggleRail && <button className="icon-button orbit-rail-toggle" onClick={onToggleRail} aria-pressed={railOpen} aria-label="Painel contextual do ORB"><PanelRight size={17}/></button>}
        <button
          className="quick-add-top"
          onClick={() => emitUI("quickAdd")}
          data-motion="primary-action"
        >
          <Plus size={15} />
          <span>Novo</span>
        </button>
        {pathname !== "/nex" && (
          <button
            className="icon-button"
            onClick={() => emitUI("nex")}
            aria-label="Abrir ORB"
          >
            <Orbit size={20} strokeWidth={1.7} />
          </button>
        )}
        <button
          className="icon-button"
          onClick={() => openSettings("general")}
          aria-label="Ajustes do Orbit"
          title="Ajustes do Orbit"
          data-orbit-settings-trigger
          aria-haspopup="dialog"
        >
          <Settings2 size={17} />
        </button>
        <button
          className="icon-button notification-button"
          onClick={() => emitUI("notifications")}
          aria-label={`Notificações${notifications.length ? `: ${notifications.length} lembretes` : ""}`}
          data-motion="icon-action"
        >
          <Bell size={17} />
          {notifications.length > 0 && <span aria-hidden="true" />}
        </button>
        <button
          className="avatar avatar--button"
          title={`${name} · editar perfil`}
          onClick={() => emitUI("profile")}
          aria-label="Editar perfil"
          data-motion="avatar"
        >
          {avatarUrl ? <img src={avatarUrl} alt="" /> : initials}
        </button>
      </div>
      <div className="orbit-toolbar-secondary"><WorkspaceRail pathname={pathname} /></div>
      <div className="orbit-update-entry">
        <button className="secondary-button orbit-update-button" onClick={() => openSettings("updates")} aria-label="Atualizar Orbit" aria-haspopup="dialog">
          <RefreshCw size={14} aria-hidden="true" /><span>Atualizar Orbit</span>
        </button>
      </div>
      {preferences.open && <OrbitSettings initialSection={settingsSection} onClose={preferences.close} onInstall={installPrompt ? install : undefined} />}
    </header>
  );
}
