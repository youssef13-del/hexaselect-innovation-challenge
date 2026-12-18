// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { JuryBuilder } from "../src/jury/JuryBuilder";
import { checkedPicks, shortlist, simulate } from "../src/jury/jury";
import { normalizeJury, empty, parse } from "../src/domain";
import csv from "../src/data/ideas.csv?raw";
const items = parse(csv);
const validated = {
  ...empty,
  edits: Object.fromEntries(
    items.map((r) => [r.id, { ...r.seed!, valid: true }]),
  ),
};
const click = (label: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name: label }));
function setup(result: unknown = {}) {
  const accept = vi.fn(),
    toggle = vi.fn();
  const request = vi.fn(async () => ({
    ok: true,
    json: async () => ({ review: result }),
  }));
  vi.stubGlobal("fetch", request);
  render(
    <JuryBuilder
      live
      items={items}
      state={{ ...validated, jury: ["IDEA-002"] }}
      open={vi.fn()}
      accept={accept}
      toggle={toggle}
    />,
  );
  return { accept, toggle, request };
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("permet de choisir à la main sans aucune requête", () => {
  const { toggle, request, accept } = setup();
  click("Choisir manuellement");
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "IDEA-001" },
  });
  click("Ajouter au jury IDEA-001");
  expect(toggle).toHaveBeenCalledWith(items[0]);
  expect(request).not.toHaveBeenCalled();
  expect(accept).not.toHaveBeenCalled();
});
it("attend la confirmation et autorise une sélection partielle", async () => {
  const picks = Array.from({ length: 8 }, (_, index) => ({
    index,
    reason: "Choix " + index,
  }));
  const { accept, request } = setup({ picks });
  click("Sélection avec l’IA");
  click("Innovation");
  expect(request).not.toHaveBeenCalled();
  click(/Demander une proposition/);
  await screen.findByText("Proposition à vérifier");
  expect(accept).not.toHaveBeenCalled();
  fireEvent.click(screen.getAllByRole("checkbox")[0]);
  click(/Remplacer ma liste/);
  expect(request).toHaveBeenCalledTimes(1);
  expect(accept.mock.calls[0][0]).toHaveLength(7);
  expect(accept.mock.calls[0].slice(1)).toEqual(["ai", "Innovation"]);
});
it("préserve les choix en cas de réponse invalide", async () => {
  const { accept } = setup({ picks: [] });
  click("Sélection avec l’IA");
  click(/Demander une proposition/);
  await screen.findByRole("alert");
  expect(accept).not.toHaveBeenCalled();
  expect(screen.getByText(/Ma liste \(1\)/)).toBeTruthy();
});
it("rejette un même index deux fois ou une référence inconnue", () => {
  const pick = { index: 0, reason: "Un choix" };
  expect(() => checkedPicks({ picks: [pick, pick] }, 2)).toThrow();
  expect(() => checkedPicks({ picks: [{ ...pick, index: 1 }] }, 1)).toThrow();
});
it("écarte les doublons confirmés et adapte la taille à la campagne", () => {
  const { pool, input } = shortlist(
    items.slice(0, 5),
    { ...validated, decisions: { pair: "IDEA-001" } },
    "Impact",
  );
  expect(pool).toHaveLength(4);
  expect(pool).not.toContain(items[0]);
  expect(simulate(input).picks).toHaveLength(4);
  expect(shortlist(items, validated, "Équilibre").pool).toHaveLength(20);
});
it("écarte les brouillons et nettoie les anciennes sélections", () => {
  expect(shortlist(items, empty, "Impact").pool).toEqual([]);
  const state = {
    ...empty,
    jury: ["IDEA-001", "IDEA-002", "IDEA-003", "inconnue"],
    edits: {
      "IDEA-001": validated.edits["IDEA-001"],
      "IDEA-003": { ...validated.edits["IDEA-003"], changed: true },
    },
    origins: { "IDEA-002": { type: "manual" as const } },
  };
  expect(normalizeJury(items, state)).toMatchObject({
    jury: ["IDEA-001"],
    origins: {},
  });
  expect(shortlist(items, state, "Impact").pool).toEqual([items[0]]);
});
