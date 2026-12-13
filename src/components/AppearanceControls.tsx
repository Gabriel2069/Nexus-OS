import { Monitor, Moon, Orbit, Pause, Sun } from "lucide-react";
import { useAppearance } from "../context/AppearanceContext";
export function AppearanceControls() {
  const { themeMode, toggleTheme, atmosphere, reduced, toggleAtmosphere } =
    useAppearance();
  const motionLabel = reduced
    ? "Atmosfera estática: movimento reduzido do dispositivo"
    : atmosphere
      ? "Pausar atmosfera"
      : "Ativar atmosfera";
  const themeLabel = themeMode === "system" ? "Aparência automática (sistema)" : themeMode === "light" ? "Aparência clara" : "Aparência escura";
  return (
    <div className="appearance-controls">
      <button
        className="icon-button theme-button"
        onClick={toggleTheme}
        aria-label={`${themeLabel}. Alternar aparência`}
        title={`${themeLabel}. Alternar entre automática, clara e escura.`}
      >
        {themeMode === "system" ? <Monitor size={18} aria-hidden="true" /> : themeMode === "light" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
      </button>
      <button
        className="icon-button atmosphere-button"
        onClick={toggleAtmosphere}
        disabled={reduced}
        aria-label={motionLabel}
        title={motionLabel}
        aria-pressed={atmosphere}
      >
        {atmosphere ? (
          <Pause size={17} aria-hidden="true" />
        ) : (
          <Orbit size={18} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
