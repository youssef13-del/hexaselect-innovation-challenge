import { z } from "zod";
import {
  juryEligible,
  rank,
  review,
  sum,
  labels,
  type Idea,
  type State,
} from "../domain.js";
export const prioritiesJury = [
  "Équilibre",
  "Impact",
  "Faisabilité",
  "Alignement stratégique",
  "Innovation",
] as const;
export type Priority = (typeof prioritiesJury)[number];
export const juryRequest = z.object({
  priority: z.enum(prioritiesJury),
  candidates: z
    .array(
      z.object({
        titre: z.string().max(110),
        theme: z.string().max(40),
        benefice: z.string().max(130),
        budget: z.number().nonnegative().nullable(),
        notes: z.array(z.number().int().min(1).max(5)).length(4),
        validee: z.literal(true),
      }),
    )
    .min(1)
    .max(20),
});
export type JuryInput = z.infer<typeof juryRequest>;
export const picks = z.object({
  picks: z
    .array(
      z.object({
        index: z.number().int().nonnegative(),
        reason: z.string().trim().min(1).max(500),
      }),
    )
    .min(1)
    .max(8),
});
export function checkedPicks(result: unknown, n: number) {
  const parsed = picks.parse(result);
  if (
    parsed.picks.length !== Math.min(8, n) ||
    parsed.picks.some((p) => p.index >= n) ||
    new Set(parsed.picks.map((p) => p.index)).size !== parsed.picks.length
  )
    throw Error("Liste incohérente");
  return parsed;
}
export function shortlist(items: Idea[], state: State, priority: Priority) {
  const axis = prioritiesJury.indexOf(priority) - 1;
  const score = (item: Idea) => {
    const e = review(item, state);
    return sum(e) + (axis < 0 ? 0 : e.scores[axis]);
  };
  const ranked = rank(
    items.filter((item) => juryEligible(item, state)),
    state,
  ).sort((a, b) => score(b) - score(a));
  const pool = ranked.slice(0, 20);
  const input: JuryInput = {
    priority,
    candidates: pool.map((r) => {
      const e = review(r, state);
      return {
        titre: r.titre.slice(0, 110),
        theme: r.theme.slice(0, 40),
        benefice: (r.benefices_attendus || r.description).slice(0, 130),
        budget: r.cost,
        notes: e.scores,
        validee: true,
      };
    }),
  };
  return { pool, input, count: ranked.length };
}
export function simulate(input: JuryInput) {
  return {
    picks: input.candidates.slice(0, 8).map((r, index) => {
      const axis =
        input.priority === "Équilibre"
          ? r.notes.indexOf(Math.max(...r.notes))
          : prioritiesJury.indexOf(input.priority) - 1;
      return {
        index,
        reason:
          labels[axis] +
          " · " +
          r.notes[axis] +
          "/5. " +
          (r.benefice.length === 130 ? r.benefice + "…" : r.benefice),
      };
    }),
  };
}
