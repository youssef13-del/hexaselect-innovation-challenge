import { z } from "zod";
import { pairKey, type Idea, type State } from "../domain.js";
export const comparisonInput = z
  .array(z.string().trim().min(1).max(230))
  .min(2)
  .max(40);
export type Batch = z.infer<typeof comparisonInput>;
export const levels = {
  probable: "Doublon très probable",
  similar: "Idées similaires",
  distinct: "Idées distinctes",
};
const opinion = z.object({
  score: z.number().int().min(0).max(100),
  reason: z.string().trim().min(1).max(320),
});
export type Opinions = Record<string, z.infer<typeof opinion>>;
const match = opinion.extend({
  a: z.number().int().nonnegative(),
  b: z.number().int().nonnegative(),
});
export function checkedResults(raw: unknown, count: number) {
  const { results } = z.object({ results: z.array(match).max(12) }).parse(raw);
  const seen = new Set<string>();
  return results.filter(({ a, b }) => {
    if (a === b || a >= count || b >= count)
      throw Error("Références invalides");
    const k = [a, b].sort().join(":");
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
export function excerptOf(r: Idea) {
  return (r.titre.slice(0, 105) + " — " + r.description).slice(0, 230).trim();
}
// Chaque groupe de 20 est comparé à chacun des autres, un lot par clic.
export function scanBatch(items: Idea[], index: number) {
  const groups = Math.ceil(items.length / 20);
  const total = items.length < 2 ? 0 : Math.max(1, (groups * (groups - 1)) / 2);
  if (index >= total) return { batch: [], total };
  if (groups <= 2) return { batch: items, total };
  let i = 0;
  while (index >= groups - i - 1) {
    index -= groups - i - 1;
    i++;
  }
  const j = i + 1 + index;
  return {
    batch: [
      ...items.slice(i * 20, i * 20 + 20),
      ...items.slice(j * 20, j * 20 + 20),
    ],
    total,
  };
}
export function mapResults(raw: unknown, batch: Idea[]) {
  const opinions: Opinions = {};
  for (const { a, b, ...value } of checkedResults(raw, batch.length)) {
    opinions[pairKey(batch[Math.min(a, b)].id, batch[Math.max(a, b)].id)] =
      value;
  }
  return opinions;
}
export function proposedPairs(items: Idea[], state: State) {
  const byId = new Map(items.map((r) => [r.id, r]));
  const keys = new Set([
    ...Object.keys(state.scanOpinions ?? {}),
    ...Object.keys(state.decisions),
  ]);
  return [...keys].flatMap((key) => {
    const [a, b] = key.split("_").map((id) => byId.get(decodeURIComponent(id)));
    return a && b && a !== b ? [{ a, b, key }] : [];
  });
}
const demo: Opinions = {
  "IDEA-001_IDEA-007": {
    score: 92,
    reason:
      "Les deux projets anticipent les pannes des compresseurs par des capteurs. Vérifiez si le modèle prédictif complète le pilote de Lyon.",
  },
  "IDEA-003_IDEA-019": {
    score: 89,
    reason:
      "Les deux assistants répondent aux questions RH sur les congés. La paie et la mutuelle pourraient compléter un même service.",
  },
  "IDEA-017_IDEA-018": {
    score: 78,
    reason:
      "Les deux solutions transforment une dictée en rapport. Comparez le format exigé par le client et les appareils utilisés.",
  },
  "IDEA-002_IDEA-014": {
    score: 100,
    reason:
      "Les deux fiches décrivent le même tableau de suivi des retards fournisseurs, avec le même périmètre.",
  },
};
export function simulateScan(batch: Idea[]) {
  const ids = new Set(batch.filter((r) => r.seed).map((r) => r.id));
  return Object.fromEntries(
    Object.entries(demo).filter(([key]) =>
      key.split("_").every((id) => ids.has(id)),
    ),
  );
}

// Ne remplacer que les avis du lot reçu, jamais les décisions de Camille.
export function saveScan(
  state: State,
  batch: Idea[],
  next: number,
  results: Opinions,
): State {
  const ids = new Set(batch.map((item) => item.id));
  const opinions = { ...state.scanOpinions };
  for (const key of Object.keys(opinions)) {
    if (
      !state.decisions[key] &&
      key.split("_").every((id) => ids.has(decodeURIComponent(id)))
    )
      delete opinions[key];
  }
  for (const [key, opinion] of Object.entries(results)) {
    if (!state.decisions[key]) opinions[key] = opinion;
  }
  return { ...state, scanIndex: next, scanOpinions: opinions };
}
