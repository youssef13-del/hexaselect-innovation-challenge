import { it, expect } from "vitest";
import {
  parse,
  budget,
  duplicates,
  rank,
  review,
  empty,
  sum,
  schema,
} from "./domain";
import raw from "./ideas.csv?raw";
const all = parse(raw);
it("importe les quarante fiches sans noms", () => {
  expect(all).toHaveLength(40);
  expect(all[0]).not.toHaveProperty("nom");
  expect(all[32].date).toBe("2026-10-03");
  expect(all.filter((i) => i.cost === null)).toHaveLength(7);
  expect(all.filter((i) => i.cost === 0)).toHaveLength(2);
  expect(all.reduce((a, i) => a + (i.cost ?? 0), 0)).toBe(1968000);
  expect(all.every((i) => i.seed)).toBe(true);
});
it("refuse un identifiant dupliqué", () =>
  expect(() => parse(raw.replace("IDEA-002", "IDEA-001"))).toThrow());
it.each([
  ["35k", 35000],
  ["15k€", 15000],
  ["?", null],
  ["0 €", 0],
  ["80 000 € (formation)", 80000],
] as const)("budget %s", (s, n) => expect(budget(s)).toBe(n));
it("distingue les contenus identiques et les variantes du covoiturage", () => {
  expect(duplicates(all).map((p) => [p.key, p.exact])).toEqual([
    ["IDEA-001_IDEA-007", false],
    ["IDEA-002_IDEA-014", true],
    ["IDEA-003_IDEA-019", false],
    ["IDEA-017_IDEA-018", false],
  ]);
});
it("applique la correction sans modifier la proposition", () => {
  const r = all[0],
    v = review(r, empty);
  const state = { ...empty, edits: { [r.id]: { ...v, scores: [5, 4, 4, 5] } } };
  expect(sum(review(r, state))).toBe(18);
  expect(sum(review(r, empty))).toBe(17);
  expect(schema.safeParse({ ...v, scores: [5, 6, 5, 3] }).success).toBe(false);
});
it("classe de façon stable et exclut le doublon secondaire", () => {
  expect(rank([all[13], all[1]], empty)[0]).toBe(all[1]);
  expect(rank(all, { ...empty, decisions: { pair: "IDEA-014" } })).toHaveLength(
    39,
  );
});
import { canPublish, exportText } from "./report";
it("bloque les sélections vides, en attente ou en conflit", () => {
  const a = all[0],
    s = { ...empty, edits: { [a.id]: { ...review(a, empty), valid: true } } };
  expect(canPublish([], s, false)).toBe(false);
  expect(canPublish([a], empty, false)).toBe(false);
  expect(canPublish([a], s, true)).toBe(false);
  expect(canPublish([a], s, false)).toBe(true);
});
it("exporte le commentaire validé en neutralisant les formules", () => {
  const a = all[0];
  const csv = exportText([a], {
    ...empty,
    edits: {
      [a.id]: {
        ...review(a, empty),
        valid: true,
        reasons: ["=1+2", "b", "c", "d"],
      },
    },
  });
  expect(csv).toContain("'=1+2");
  expect(csv).toContain("IDEA-001");
});
