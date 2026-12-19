import { it, expect } from "vitest";
import { parse, empty } from "../src/domain";
import {
  checkedResults,
  mapResults,
  simulateScan,
  comparisonInput,
  scanBatch,
  excerptOf,
  proposedPairs,
} from "../src/duplicates/analysis";
import { merge } from "../src/campaign/campaign";
import csv from "../src/data/ideas.csv?raw";
const items = parse(csv);
const row = { a: 0, b: 39, score: 87, reason: "Même besoin" };
it("transmet les 40 fiches sans présélection ni identifiant", () => {
  const data = scanBatch(items, 0).batch.map(excerptOf);
  expect(comparisonInput.parse(data)).toHaveLength(40);
  expect(JSON.stringify(data)).not.toContain("IDEA-");
  expect(comparisonInput.safeParse([...data, "41"]).success).toBe(false);
});
it("accepte une paire nouvelle dans les deux sens une seule fois", () => {
  expect(
    mapResults({ results: [row, { ...row, a: 39, b: 0 }] }, items),
  ).toEqual({ "IDEA-001_IDEA-040": { score: 87, reason: "Même besoin" } });
  expect(proposedPairs(items, empty)).toEqual([]);
  expect(mapResults({ results: [] }, items)).toEqual({});
});
it("refuse les références et pourcentages incorrects", () => {
  for (const bad of [
    { score: 101 },
    { score: -1 },
    { a: 40 },
    { b: 0 },
    { reason: "" },
  ])
    expect(() =>
      checkedResults({ results: [{ ...row, ...bad }] }, 40),
    ).toThrow();
});
it("couvre les paires entre lots sans dépasser 40 fiches", () => {
  const many = Array.from({ length: 83 }, (_, i) => ({
    ...items[0],
    id: String(i),
  }));
  const seen = new Set<string>();
  for (let i = 0; i < scanBatch(many, 0).total; i++) {
    const { batch } = scanBatch(many, i);
    expect(batch.length).toBeLessThanOrEqual(40);
    batch.forEach((a, k) =>
      batch.slice(k + 1).forEach((b) => seen.add(a.id + "_" + b.id)),
    );
  }
  expect(seen.size).toBe((83 * 82) / 2);
});
it("conserve les avis inchangés et réactive la recherche après modification", () => {
  const state = {
    ...empty,
    scanIndex: 1,
    scanOpinions: simulateScan(items),
    decisions: { "IDEA-001_IDEA-007": "both" },
  };
  const c = { name: "demo", items, state };
  expect(merge(c, items).updated.state.scanIndex).toBe(1);
  const next = merge(c, [{ ...items[0], titre: "Autre" }]).updated.state;
  expect(next.scanIndex).toBe(0);
  expect(next.decisions).toEqual({});
  expect(next.scanOpinions?.["IDEA-001_IDEA-007"]).toBeUndefined();
  expect(next.scanOpinions?.["IDEA-002_IDEA-014"].score).toBe(100);
});
