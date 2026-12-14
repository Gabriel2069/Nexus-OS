import { localExamples, parseLocalIntent } from "./nex-local";
import { parseMacCommand } from "./nex-mac-command";
import { normalizeSearch } from "./navigation-state";

export type CommandGroup = "consult" | "organize" | "google" | "device";
export const commandGroups: Record<CommandGroup, string> = {
  consult: "Consultar e planejar",
  organize: "Preparar ações",
  google: "Serviços Google",
  device: "Mac e Orbit",
};
export type CatalogCommand = {
  example: string;
  group: CommandGroup;
  description: string;
  parameter?: {
    prefix: string;
    label: string;
    placeholder: string;
    maxLength: number;
    kind?: "url";
  };
};
const examples = [
  ...localExamples,
  "Projetos sem próxima ação",
  "Bloquear missão: Revisar física",
  "Retomar missão: Revisar física",
  "Concluir missão: Revisar física",
  "Que horas são?",
  "Estado do Mac",
  "Volume do Mac",
  "Estado do Orbit",
  "Abra o Orbit Click",
  "Abra o Orbit Dock",
  "Abra o Orbit Deck",
];
export const commandCatalog: CatalogCommand[] = examples.map((example) => {
  const intent = parseLocalIntent(example);
  const device = parseMacCommand(example);
  const action =
    !!intent &&
    ["proposal", "operation", "missionStatus", "complete"].includes(
      intent.kind,
    );
  const google =
    !!intent &&
    (intent.kind === "google" || intent.kind === "googlePlan" || intent.kind === "googleLaunch" || intent.kind === "googleRead" ||
      (intent.kind === "operation" &&
        intent.operation.kind.startsWith("google.")));
  const colon = example.indexOf(":");
  const fileLink = intent?.kind === "googleRead" && !!intent.request.id;
  const query = intent?.kind === "memorySearch" || intent?.kind === "search" || (intent?.kind === "googleRead" && !!intent.request.query) || (intent?.kind === "googleLaunch" && !!intent.query);
  return {
    example,
    group: device ? "device" : google ? "google" : action ? "organize" : "consult",
    description: device ? (device.kind === "orbitOpen" ? "Prepara abertura local; exige pareamento, permissão e confirmação." : "Consulta a ponte local pareada, sem enviar dados à IA.") : action
      ? "Prepara uma revisão. A execução exige confirmação."
      : google
        ? "Abre o serviço no navegador ou consulta a API autorizada. Não usa modelos."
        : "Usa os dados carregados e as regras locais.",
    ...(colon > -1
      ? {
          parameter: {
            prefix: example.slice(0, colon + 1),
            label:
              fileLink ? "Link do arquivo Google" : query
                ? "Termos da busca"
                : intent?.kind === "project"
                  ? "Nome exato do projeto"
                  : "Título do item",
            placeholder: example.slice(colon + 1).trim(),
            maxLength: fileLink ? 1000 : query ? 100 : intent?.kind === "operation" && intent.operation.kind === "memory.save" ? 1200 : 200,
            ...(fileLink ? {kind:"url" as const} : {}),
          },
        }
      : {}),
  };
});
export function filterCommandCatalog(
  query: string,
  group: CommandGroup | "all" = "all",
) {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  return commandCatalog.filter(
    (c) =>
      (group === "all" || c.group === group) &&
      terms.every((t) =>
        normalizeSearch(
          `${c.example} ${c.description} ${commandGroups[c.group]}`,
        ).includes(t),
      ),
  );
}
export function catalogCommand(command: CatalogCommand, value = "") {
  const parameter = command.parameter;
  if (parameter && (!value.trim() || value.trim().length > parameter.maxLength))
    return null;
  const text = parameter
    ? `${parameter.prefix} ${value.trim()}`
    : command.example;
  return parseLocalIntent(text) || parseMacCommand(text) ? text : null;
}
