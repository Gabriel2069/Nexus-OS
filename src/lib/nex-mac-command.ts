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
export const orbitApps = {click:"Orbit Click",dock:"Orbit Dock",deck:"Orbit Deck"} as const;
export type OrbitApp = keyof typeof orbitApps;
export type OrbitState = "found"|"absent"|"multiple";
export type OrbitInventory = {apps:{id:OrbitApp;state:OrbitState}[];observedAt:string};
export function validOrbitInventory(value:unknown):value is OrbitInventory {
  if(!value||typeof value!=="object")return false;
  const v=value as OrbitInventory;
  return typeof v.observedAt==="string"&&Number.isFinite(Date.parse(v.observedAt))&&Array.isArray(v.apps)&&v.apps.length===3&&new Set(v.apps.map(a=>a?.id)).size===3&&v.apps.every(a=>a&&Object.hasOwn(orbitApps,a.id)&&["found","absent","multiple"].includes(a.state));
}
export type MacIntent = {kind:"orbit"} | {kind:"orbitOpen";app:OrbitApp} | { kind: "status" } | { kind: "open"; app: MacApp } | {kind:"audio"} | {kind:"volume";level:number} | {kind:"mute";muted:boolean};
export type MacTool = (intent: MacIntent, signal: AbortSignal) => Promise<string>;

// These bounded device commands never leave the browser, even if AI is enabled.
export function parseMacCommand(raw: string): MacIntent | null {
  if (!raw || raw.length > 120) return null;
  const value = raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().trim().replace(/[.!?]+$/, "").replace(/^n\.?e\.?x\.?[, ]+/, "");
  if (/^(estado do orbit|apps orbit|consultar orbit|aplicativos orbit)$/.test(value)) return {kind:"orbit"};
  const orbit=/^(?:abra|abrir|abra o|abrir o) orbit (click|dock|deck)$/.exec(value);
  if(orbit)return {kind:"orbitOpen",app:orbit[1] as OrbitApp};
  if (/^(estado do mac|status do mac|como esta (o |meu )?mac|consultar mac|mostrar meu mac|atualizar mac)$/.test(value))
    return { kind: "status" };
  if (/^(volume do mac|audio do mac|estado do audio)$/.test(value)) return {kind:"audio"};
  const level=/^(?:volume do mac|ajustar volume do mac)(?: para|:)?\s*(\d{1,3})%?$/.exec(value);
  if(level)return Number(level[1])<=100?{kind:"volume",level:Number(level[1])}:null;
  if(/^(silenciar mac|silenciar audio do mac)$/.test(value))return {kind:"mute",muted:true};
  if(/^(reativar audio do mac|dessilenciar mac)$/.test(value))return {kind:"mute",muted:false};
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
