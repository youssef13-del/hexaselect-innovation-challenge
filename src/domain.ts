import Papa from "papaparse";
import { z } from "zod";
import mock from "./mock.json";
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
export type Edit = Review & { valid: boolean; groq?: Review };
export type State = {
  edits: Record<string, Edit>;
  decisions: Record<string, string>;
  jury: string[];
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
  id: z.string().min(1),
  titre: z.string().min(1),
  description: z.string().min(1),
  direction: z.string(),
  theme: z.string(),
  site: z.string(),
  benefices_attendus: z.string(),
  budget_estime: z.string(),
  date_depot: z.string(),
});
export function parse(csv: string) {
  const data = Papa.parse(csv, {
    header: true,
    delimiter: ";",
    skipEmptyLines: "greedy",
  });
  if (data.errors.length || !data.data.length)
    throw Error("CSV illisible ou vide");
  const ids = new Set();
  return data.data.map((row, i) => {
    const item = fields.safeParse(row);
    if (!item.success || ids.has(item.data.id))
      throw Error("Fiche invalide ou identifiant répété, ligne " + (i + 2));
    const r = item.data;
    ids.add(r.id);
    const seed = (mock as Record<string, Review>)[
      r.titre + "|" + r.description
    ];
    return {
      ...r,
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
      ...(r.seed ?? { scores: [0, 0, 0, 0], reasons: ["", "", "", ""] }),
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
const tokenize = (r: Idea) =>
  new Set(
    clean(r.titre + " " + r.description)
      .replace(
        /chatbot|assistant (?:ia|conversationnel)|robot/g,
        "agentconversationnel",
      )
      .replace(/(?:comptes? rendus?|rapports?)/g, "compterendu")
      .replace(/dict(?:e|ent|er|ee)\b/g, "dicter")
      .split(/[^a-z0-9]+/)
      .filter(
        (w) =>
          w.length > 3 &&
          !/^(pour|avec|dans|entre|plus|avoir|tous|sont|tout|chaque|jour|site|aujourd|pendant|avant|apres|cette|deux|leur|leurs|faire|afin|temps|place|sans|quand|vers|nous|pouvoir|meme|elle|cela|sous|quoi)$/.test(
            w,
          ),
      )
      .map((w) => w.replace(/s$/, "")),
  );
export function duplicates(items: Idea[]) {
  const terms = items.map(tokenize);
  return items.flatMap((a, i) =>
    items.slice(i + 1).flatMap((b, j) => {
      const words = [...terms[i]].filter((w) => terms[i + j + 1].has(w));
      const exact =
        clean(a.titre + " " + a.description) ===
        clean(b.titre + " " + b.description);
      const rare = words.filter(
        (w) => terms.filter((t) => t.has(w)).length <= 3,
      );
      return exact || (words.length >= 3 && rare.length >= 2)
        ? [{ a, b, key: a.id + "_" + b.id, exact, words }]
        : [];
    }),
  );
}
