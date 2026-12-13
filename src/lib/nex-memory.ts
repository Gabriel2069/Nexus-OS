import type { Memory } from "./nex-api";
import { nexAreas, type NexArea } from "./nex-tools";

const normalize = (value: string) =>
  value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim();

export function memoryModule(value: string): NexArea | null {
  const key = normalize(value);
  return (Object.entries(nexAreas).find(([id, area]) =>
    normalize(id) === key || normalize(area.label) === key,
  )?.[0] as NexArea | undefined) ?? null;
}

/** Original NexOS lexical retrieval over the authenticated, bounded memory list.
 * No inference, embedding, external service, automatic extraction or storage.
 */
export function searchMemories(
  records: readonly Memory[],
  query = "",
  module: NexArea | "all" = "all",
) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const phrase = normalize(query);
  return records
    .filter((record) => module === "all" || record.module === module)
    .map((record, index) => {
      const content = normalize(record.content);
      const match = terms.every((term) => content.includes(term));
      return { record, index, match, score: phrase && content.includes(phrase) ? 1 : 0 };
    })
    .filter((row) => row.match)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ record }) => record);
}
