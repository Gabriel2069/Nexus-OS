export const macApps = {
  calculator: "Calculadora",
  calendar: "Calendário",
  notes: "Notas",
  finder: "Finder",
  safari: "Safari",
  reminders: "Lembretes",
  music: "Música",
  preview: "Pré-Visualização",
} as const;
export type MacApp = keyof typeof macApps;
export type MacIntent = { kind: "status" } | { kind: "open"; app: MacApp };
export type MacTool = (intent: MacIntent, signal: AbortSignal) => Promise<string>;

// These bounded device commands never leave the browser, even if AI is enabled.
export function parseMacCommand(raw: string): MacIntent | null {
  if (!raw || raw.length > 120) return null;
  const value = raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim().replace(/[.!?]+$/, "").replace(/^n\.?e\.?x\.?[, ]+/, "");
  if (/^(estado do mac|status do mac|como esta (o |meu )?mac|consultar mac|mostrar meu mac|atualizar mac)$/.test(value))
    return { kind: "status" };
  const match = /^(?:abra|abrir|abra o|abra a|abrir o|abrir a) (calculadora|calendario do mac|notas do mac|finder|safari|lembretes|musica|pre-visualizacao)$/.exec(value);
  if (!match) return null;
  const names = {
    calculadora: "calculator",
    "calendario do mac": "calendar",
    "notas do mac": "notes",
    finder: "finder",
    safari: "safari",
    lembretes: "reminders",
    musica: "music",
    "pre-visualizacao": "preview",
  } as const;
  return { kind: "open", app: names[match[1] as keyof typeof names] };
}
