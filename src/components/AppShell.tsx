const NexDesktop = lazy(() =>
  import("./NexDesktop").then((m) => ({ default: m.NexDesktop })),
);
import { useNex } from "../context/NexContext";
import { useNexus } from "../context/NexusContext";
import { NexMacBridge } from "./NexMacBridge";
import { NexModuleBridge } from "./NexModuleBridge";
import { useOverlay } from "../lib/use-overlay";
const NexOverlay = lazy(() =>
  import("./NexConsole").then((m) => ({ default: m.NexOverlay })),
);
import { RelatedAreas } from "./RelatedAreas";
import type { PropsWithChildren } from "react";
import { useEffect, useState, lazy, Suspense } from "react";
import { CommandPalette } from "./CommandPalette";
import { MobileDock } from "./MobileDock";
import { NotificationCenter } from "./NotificationCenter";
import { ProfileModal } from "./ProfileModal";
import { QuickCaptureModal } from "./QuickCaptureModal";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { OrbitContextRail } from "./OrbitContextRail";
import { CosmicEnvironment } from "./CosmicEnvironment";
import { emitUI } from "../lib/ui-events";
import { flightSector } from "../lib/flight-sectors";

type AppShellProps = PropsWithChildren<{ pathname: string }>;
type IOSNavigator = Navigator & { standalone?: boolean };

export function AppShell({ pathname, children }: AppShellProps) {
  const nexOverlay = useOverlay("nex");
  const nex = useNex();
  const [railOpen,setRailOpen]=useState(()=>typeof window!=="undefined" && window.matchMedia("(min-width: 1450px)").matches);
  const hasRail=["/","/hoje","/projetos"].includes(pathname);
  const {userId}=useNexus();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("nexos-atlas-sidebar") === "collapsed";
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("nexos-atlas-sidebar", collapsed ? "collapsed" : "open");
    } catch {
      /* The menu still works without persistent storage. */
    }
  }, [collapsed]);
  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as IOSNavigator).standalone);
    document.documentElement.classList.toggle("nexus-standalone", standalone);
    return () => document.documentElement.classList.remove("nexus-standalone");
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        document.querySelector('[aria-modal="true"]') ||
        (event.target instanceof HTMLElement &&
          event.target.closest(
            'input, textarea, select, [contenteditable="true"]',
          ))
      )
        return;
      if (event.key.toLowerCase() === "n") emitUI("quickAdd");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`app-shell atlas-shell ${collapsed ? "app-shell--collapsed" : ""}`} data-atlas-sector={flightSector(pathname)[2]} data-atlas-route={flightSector(pathname)[0]}>
      <a className="skip-link" href="#nexos-content">
        Ir para o conteúdo
      </a>
      <CosmicEnvironment sector={flightSector(pathname)[2]} />
      <Sidebar
        pathname={pathname}
        collapsed={collapsed}
        onToggle={() => setCollapsed((value) => !value)}
      />
      <div className="app-shell__content">
        <Topbar pathname={pathname} railOpen={hasRail&&railOpen} onToggleRail={hasRail?()=>setRailOpen(v=>!v):undefined} />
        <div className={"orbit-workspace" + (hasRail && railOpen ? " orbit-workspace--context" : "")}>
        <main
          id="nexos-content"
          tabIndex={-1}
          className="page-content"
          data-flight-sector={flightSector(pathname)[2]}
          key={pathname}
        >
          <NexModuleBridge pathname={pathname} />
          {children}
          <RelatedAreas pathname={pathname} />
        </main>
        {hasRail && railOpen && <OrbitContextRail pathname={pathname} onClose={()=>setRailOpen(false)} />}
        </div>
      </div>
      <MobileDock pathname={pathname} />
      {pathname !== "/nex" && nexOverlay.open && (
        <Suspense fallback={<p role="status">Abrindo ORB…</p>}>
          <NexOverlay onClose={nexOverlay.close} />
        </Suspense>
      )}
      {!!nex.windows.length && (
        <Suspense fallback={<p role="status">Abrindo instrumentos…</p>}>
          <NexDesktop />
        </Suspense>
      )}
      {userId && <NexMacBridge key={userId}/>}
      <CommandPalette />
      <QuickCaptureModal />
      <ProfileModal />
      <NotificationCenter />
    </div>
  );
}
