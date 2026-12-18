// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { it, vi, expect, afterEach } from "vitest";
import { Explore, JuryInsights } from "../src/components/Explore";
import { GroqPanel } from "../src/evaluation/GroqPanel";
import { parse, review, empty } from "../src/domain";
import csv from "../src/data/ideas.csv?raw";
const items = parse(csv);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("permet de filtrer depuis le graphique", () => {
  const choose = vi.fn();
  render(
    <Explore
      items={items}
      filters={[]}
      choose={choose}
      get={(i) => review(i, empty)}
    />,
  );
  fireEvent.click(screen.getByText(/Explorer les/));
  fireEvent.click(screen.getByText("Note moyenne"));
  fireEvent.click(screen.getByText("Énergie"));
  expect(choose).toHaveBeenCalledWith(1, "Énergie");
});
it("montre le dépassement et les budgets inconnus sans modifier le classement", () => {
  const selection = [items[0], items[6]];
  render(<JuryInsights selected={selection} get={(i) => review(i, empty)} />);
  fireEvent.click(screen.getByText(/Comparer les notes/));
  fireEvent.change(screen.getByLabelText(/Enveloppe/), {
    target: { value: "35000" },
  });
  expect(screen.getByRole("status").textContent).toMatch(
    /Dépassement de 5.000.*hors 1/,
  );
  fireEvent.click(screen.getByText("Innovation"));
  expect(selection[0]).toBe(items[0]);
});
it("demande un avis uniquement sur clic et laisse le choix de l’appliquer", async () => {
  const apply = vi.fn(),
    current = { ...items[0].seed!, valid: false };
  const data = { configured: true, model: "test", used: 0, wait: 0, limit: 40 };
  const mock = vi.fn(async (path: string) => ({
    ok: true,
    json: async () =>
      path.endsWith("status") ? data : { ...data, review: current },
  }));
  vi.stubGlobal("fetch", mock);
  render(
    <GroqPanel
      current={current}
      idea={items[0]}
      remember={vi.fn()}
      busy={false}
      setBusy={() => {}}
      apply={apply}
    />,
  );
  const button = await screen.findByText("Générer une évaluation IA");
  expect(document.querySelector("input[type=password]")).toBeNull();
  expect(screen.queryByText(/connecter/i)).toBeNull();
  fireEvent.click(button);
  const action = await screen.findByText("Appliquer cet avis");
  expect(apply).not.toHaveBeenCalled();
  fireEvent.click(action);
  expect(apply).toHaveBeenCalledTimes(1);
  expect(mock.mock.calls.map((c) => c[0])).toEqual([
    "/api/groq/status",
    "/api/groq/evaluate",
  ]);
});
