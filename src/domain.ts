import Papa from "papaparse";
import { z } from "zod";
import mock from "./data/mock.json" with { type: "json" };
export const labels = [
  "Impact",
  "Faisabilité",
  "Alignement stratégique",
  "Innovation",
];
export const priorities =
  "Performance industrielle, sécurité, environnement, numérique, satisfaction client et bien-être au travail";
export const schema = z.object({
  scores: z.array(z.number().int().min(1).max(5)).length(4),
  reasons: z.array(z.string().trim().min(1)).length(4),
});
export type Review = z.infer<typeof schema>;
export type Edit = Review & {
  valid: boolean;
  rejected?: boolean;
  simulated?: Review;
  groq?: Review;
  checkedAt?: string;
  suggestion?: Review;
  suggestedAt?: string;
  changed?: boolean;
  previous?: Review;
};
export type State = {
  edits: Record<string, Edit>;
  scanIndex?: number;
  scanOpinions?: import("./duplicates/analysis").Opinions;
  decisions: Record<string, string>;
  jury: string[];
  origins?: Record<
    string,
    { type: "manual" | "ai" | "simulation"; priority?: string; reason?: string }
  >;
};
export const empty: State = { edits: {}, decisions: {}, jury: [] };
export const clean = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
export const budget = (s: string) => {
  const m = s.replace(/\s/g, "").match(/^(\d+)(k)?(?:€|euros)?(?:\(.*\))?$/i);
  return m ? Number(m[1]) * (m[2] ? 1000 : 1) : null;
};
export const money = (n: number | null) =>
  n === null ? "À préciser" : n.toLocaleString("fr-FR") + " €";
const fields = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .refine((s) => !Object.hasOwn(Object.prototype, s)),
  titre: z.string().trim().min(1),
  description: z.string().trim().min(1),
  direction: z.string().trim().default(""),
  theme: z.string().trim().default(""),
  site: z.string().trim().default(""),
  benefices_attendus: z.string().trim().default(""),
  budget_estime: z.string().trim().default(""),
  date_depot: z.string().trim().default(""),
});
export function parse(csv: string) {
  const data = Papa.parse(csv.replace(/^\uFEFF/, ""), {
    header: true,
    delimitersToGuess: [";", ",", "\t"],
    transformHeader: (name) => clean(name.trim()).replace(/[ -]+/g, "_"),
    skipEmptyLines: "greedy",
  });
  if (!data.data.length) throw Error("Le fichier ne contient aucune idée.");
  const missing = ["id", "titre", "description"].filter(
    (k) => !data.meta.fields?.includes(k),
  );
  if (missing.length)
    throw Error("Colonnes manquantes : " + missing.join(", ") + ".");
  const error = data.errors.find((e) => e.code !== "UndetectableDelimiter");
  if (error)
    throw Error(
      "Ligne " +
        ((error.row ?? 0) + 2) +
        " illisible. Vérifiez les guillemets et les séparateurs.",
    );

  const ids = new Set();
  return data.data.map((row, i) => {
    const item = fields.safeParse(row);
    if (!item.success)
      throw Error(
        "Ligne " +
          (i + 2) +
          " : champ " +
          String(item.error.issues[0].path[0]) +
          " manquant ou invalide.",
      );
    if (ids.has(item.data.id))
      throw Error(
        "Ligne " + (i + 2) + " : identifiant répété " + item.data.id + ".",
      );
    const r = item.data;
    ids.add(r.id);
    const seed = (mock as Record<string, Review>)[
      r.titre + "|" + r.description
    ];
    return {
      ...r,
      direction: r.direction || "Non renseigné",
      theme: r.theme || "Non renseigné",
      site: r.site || "Non renseigné",
      date: r.date_depot.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/, "$3-$2-$1"),
      cost: budget(r.budget_estime),
      seed: seed ? schema.parse(seed) : undefined,
    };
  });
}
export type Idea = ReturnType<typeof parse>[number];
export function review(r: Idea, s: State): Edit {
  return (
    s.edits[r.id] ?? {
      scores: [0, 0, 0, 0],
      reasons: ["", "", "", ""],
      valid: false,
    }
  );
}
export const sum = (e: Review) => e.scores.reduce((a, b) => a + b, 0);
export function rank(items: Idea[], s: State) {
  const get = (r: Idea) => review(r, s);
  return items
    .filter(
      (r) =>
        !get(r).rejected &&
        !Object.values(s.decisions).includes(r.id) &&
        schema.safeParse(get(r)).success,
    )
    .sort(
      (a, b) =>
        sum(get(b)) - sum(get(a)) ||
        get(b).scores[0] - get(a).scores[0] ||
        get(b).scores[1] - get(a).scores[1] ||
        a.id.localeCompare(b.id),
    );
}
export function pairKey(a: string, b: string) {
  return [a, b]
    .map((x) => encodeURIComponent(x).replaceAll("_", "%5F"))
    .join("_");
}
export function evaluationInput(r: Idea) {
  const { titre, description, benefices_attendus, budget_estime, theme } = r;
  return { titre, description, benefices_attendus, budget_estime, theme };
}
export function signature(r: Idea) {
  return JSON.stringify(
    Object.values({
      ...evaluationInput(r),
      budget_estime: r.cost ?? r.budget_estime,
    }).map((v) => String(v).trim().replace(/\s+/g, " ")),
  );
}
export function juryEligible(item: Idea, state: State) {
  const edit = review(item, state);
  return (
    edit.valid &&
    !edit.rejected &&
    !edit.changed &&
    !Object.values(state.decisions).includes(item.id) &&
    schema.safeParse(edit).success
  );
}

export function normalizeJury(items: Idea[], state: State): State {
  if (!state.jury.length && !Object.keys(state.origins ?? {}).length)
    return state;
  const byId = new Map(items.map((item) => [item.id, item]));
  const jury = [...new Set(state.jury)].filter((id) => {
    const item = byId.get(id);
    return item && juryEligible(item, state);
  });
  const origins = Object.fromEntries(
    Object.entries(state.origins ?? {}).filter(([id]) => jury.includes(id)),
  );
  return { ...state, jury, origins };
}

export const total = (edit: Edit) =>
  edit.scores.every((n) => n > 0) ? sum(edit) : null;
export const proposalFor = (edit: Edit) =>
  edit.groq ?? edit.suggestion ?? edit.simulated;
