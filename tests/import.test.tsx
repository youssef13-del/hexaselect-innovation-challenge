// @vitest-environment jsdom
import { test, expect, vi, afterEach } from "vitest";
import {
  render,
  fireEvent,
  screen,
  cleanup,
  within,
} from "@testing-library/react";
import { App } from "../src/App";
import { parse, empty, review, signature, duplicates } from "../src/domain";
import { merge, aiHistory } from "../src/campaign/campaign";
import { GroqPanel } from "../src/evaluation/GroqPanel";

const raw =
  "id,titre,description,nom,budget_estime\n" +
  Array.from({ length: 125 }, (_, i) =>
    [
      i + 1,
      "Projet " + (i + 1),
      "Amélioration " + (i + 1),
      "Confidentiel",
      "15k€",
    ].join(","),
  ).join("\n");
const ideas = parse(raw);
const note = { scores: [4, 4, 4, 4], reasons: ["a", "b", "c", "d"] };
const previous = {
  name: "Projet",
  items: ideas,
  state: {
    ...empty,
    edits: { "1": { ...note, valid: true, suggestion: note } },
    jury: ["1"],
  },
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("fusionne sans perte et sans réévaluer les fiches identiques", () => {
  const incoming = parse(
    "id;titre;description;budget_estime\n1;Projet 1;Amélioration 1;15000\n200;Nouveau;Pilote;",
  );
  const result = merge(previous, incoming);
  expect(result.updated.items).toHaveLength(126);
  expect(result).toMatchObject({
    kept: 1,
    unchanged: 1,
    added: 1,
    changed: [],
  });
  expect(result.updated.state.edits["1"].valid).toBe(true);
  expect(result.updated.state.jury).toEqual(["1"]);
  expect(JSON.stringify(result)).not.toContain("Confidentiel");
  expect(duplicates(ideas)).toEqual([]);
});
test("invalide seulement une fiche dont le contenu a changé", () => {
  const result = merge(
    previous,
    parse("id\ttitre\tdescription\n1\tProjet 1\tAutre idée"),
  );
  expect(result.changed).toEqual(["1"]);
  expect(result.updated.state.jury).toEqual([]);
  expect(result.updated.state.edits["1"]).toMatchObject({
    valid: false,
    changed: true,
    previous: note,
  });
  expect(aiHistory(result.updated.items, result.updated.state.edits).size).toBe(
    0,
  );
});
test("refuse les fichiers sans titre et sans identifiant unique", () => {
  expect(() => parse("id,description\n1,A")).toThrow(/titre/);
  expect(() => parse("id,titre,description\n1,A,B\n1,A,C")).toThrow(/répété/);
});
test("un avis enregistré est disponible même sur une copie, sans aucun appel", () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const copy = { ...ideas[0], id: "AUTRE" };
  const cached = aiHistory(previous.items, previous.state.edits).get(
    signature(copy),
  );
  render(
    <GroqPanel
      idea={copy}
      current={review(copy, empty)}
      cached={cached}
      remember={vi.fn()}
      apply={vi.fn()}
      busy={false}
      setBusy={() => {}}
    />,
  );
  expect(screen.getByText("Appliquer cet avis")).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();
  expect(document.body.textContent).not.toMatch(/groq/i);
});
test("importe une campagne de 125 idées, recharge puis revient à la démo", async () => {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k),
      setItem: (k: string, v: string) => store.set(k, v),
    },
  });
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const view = render(<App />);
  fireEvent.click(screen.getByText("Importer un CSV"));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("Fichier CSV"), {
    target: {
      files: [
        {
          name: "Nantes.csv",
          arrayBuffer: async () => new TextEncoder().encode(raw).buffer,
        },
      ],
    },
  });
  await dialog.findByText("125 idées lues");
  fireEvent.click(dialog.getByLabelText(/Créer une campagne/));
  fireEvent.click(dialog.getByText("Confirmer l’import"));
  expect(screen.getByText("Explorer les 125 idées")).toBeTruthy();
  expect(document.querySelectorAll("tbody tr")).toHaveLength(50);
  fireEvent.click(screen.getByText(/Afficher la suite/));
  expect(document.querySelectorAll("tbody tr")).toHaveLength(100);
  view.unmount();
  render(<App />);
  expect(screen.getByText("Explorer les 125 idées")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Campagne active"), {
    target: { value: "0" },
  });
  expect(screen.getByText("Explorer les 40 idées")).toBeTruthy();
}, 15000);
