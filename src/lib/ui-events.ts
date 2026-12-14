export const UI_EVENTS = {
  nex: "nexos:nex",
  nexWindow: "nexos:nex-window",
  nexInspect: "nexos:nex-inspect",
  nexSettings: "nexos:nex-settings",
  nexMac: "nexos:nex-mac",
  shellPreferences: "nexos:shell-preferences",
  inspect: "nexos:inspect",
  command: "nexus:command",
  quickAdd: "nexus:quick-add",
  notifications: "nexus:notifications",
  navigation: "nexus:navigation",
  profile: "nexus:profile",
} as const;

export type QuickAddDetail = {
  dueDate?: string;
  title?: string;
  type?: "mission" | "inbox";
  projectId?: string;
};

export function emitUI(event: keyof typeof UI_EVENTS, detail?: unknown) {
  window.dispatchEvent(new CustomEvent(UI_EVENTS[event], { detail }));
}
