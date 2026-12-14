import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";

type ThemeMode = "system" | "light" | "dark";
type Appearance = {
  themeMode: ThemeMode;
  dark: boolean;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  orbMotion: boolean;
  setOrbMotion: (enabled: boolean) => void;
  atmosphere: boolean;
  reduced: boolean;
  toggleAtmosphere: () => void;
};
const Context = createContext<Appearance | null>(null);
function saved(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Preferences remain usable when storage is unavailable. */
  }
}

/** One preference owner for login, shell and portal surfaces. */
export function AppearanceProvider({ children }: PropsWithChildren) {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const mode = saved("nexos-theme-mode");
    return mode === "light" || mode === "dark" ? mode : "system";
  });
  const [orbMotion,setOrbMotion] = useState(() => saved("orbit-holographic-motion") !== "paused");
  useEffect(() => { save("orbit-holographic-motion",orbMotion ? "running" : "paused"); },[orbMotion]);
  const [systemDark, setSystemDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const dark = themeMode === "system" ? systemDark : themeMode === "dark";
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [requested, setRequested] = useState(
    () => saved("nexos-atmosphere") !== "paused",
  );
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#0c101b" : "#f0f5fa");
    document.documentElement.dataset.themeMode = themeMode;
    document.querySelector('meta[name="color-scheme"]')?.setAttribute("content", dark ? "dark" : "light");
    save("nexos-theme-mode", themeMode);
    save("nexus-theme", dark ? "dark" : "light");
  }, [dark, themeMode]);
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      root.dataset.atmosphere =
        requested && !reduced && !document.hidden ? "running" : "paused";
    };
    update();
    save("nexos-atmosphere", requested ? "running" : "paused");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, [requested, reduced]);
  return (
    <Context.Provider
      value={{
        dark,
        themeMode,
        setThemeMode,
        orbMotion,
        setOrbMotion,
        toggleTheme: () => setThemeMode((mode) => mode === "system" ? (dark ? "light" : "dark") : mode === "light" ? "dark" : "system"),
        atmosphere: requested && !reduced,
        reduced,
        toggleAtmosphere: () => setRequested((v) => !v),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useAppearance() {
  const value = useContext(Context);
  if (!value) throw new Error("AppearanceProvider is required");
  return value;
}
