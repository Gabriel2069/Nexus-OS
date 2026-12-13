/** Visual atlas; design coordinates, never measured telemetry. */
export const flightSectors = {
  "/nex": ["01", "Inteligência", "central"],
  "/": ["02", "Observatório", "central"],
  "/hoje": ["03", "Trajetória", "time"],
  "/calendario": ["04", "Cronologia", "time"],
  "/inbox": ["05", "Triagem", "work"],
  "/missoes": ["06", "Execução", "work"],
  "/rotinas": ["07", "Ritmo", "life"],
  "/foco": ["08", "Concentração", "time"],
  "/projetos": ["09", "Portfólio", "work"],
  "/life-rpg": ["10", "Evolução", "life"],
  "/metas": ["11", "Horizonte", "life"],
  "/insights": ["12", "Análise", "data"],
  "/revisao": ["13", "Recalibração", "data"],
  "/estudos": ["14", "Aprendizado", "knowledge"],
  "/saude": ["15", "Bem-estar", "life"],
  "/financas": ["16", "Recursos", "data"],
  "/conhecimento": ["17", "Relações", "knowledge"],
  "/tutorial": ["18", "Orientação", "central"],
  "/planejamento": ["19", "Estratégia", "time"],
  "/historico": ["20", "Memória", "data"],
  "/biblioteca": ["21", "Acervo", "knowledge"],
} as const;
export function flightSector(path: string) {
  return flightSectors[(path === "/guia" ? "/tutorial" : path) as keyof typeof flightSectors] ?? ["00", "Sistema", "central"];
}
