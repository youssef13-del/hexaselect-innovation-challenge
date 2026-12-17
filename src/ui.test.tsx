// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { render, fireEvent, screen, within } from "@testing-library/react";
import { App } from "./App";
it("filtre, édite, recharge, arbitre et prépare le dossier du jury", () => {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k),
      setItem: (k: string, v: string) => store.set(k, v),
    },
  });
  window.scrollTo = vi.fn();
  window.print = vi.fn();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const view = render(<App />);
  const click = (s: string | RegExp) =>
    fireEvent.click(screen.getByRole("button", { name: s }));
  expect(screen.queryByLabelText("Ajouter au jury IDEA-001")).toBeNull();
  click(/Sélection jury/);
  expect(screen.getByText("Aucune idée validée pour le moment")).toBeTruthy();
  expect(screen.queryByText("Choisir manuellement")).toBeNull();
  click("Commencer l’évaluation");
  click("Fermer");
  const input = screen.getByRole("searchbox");
  fireEvent.keyDown(window, { key: "/" });
  expect(document.activeElement).toBe(input);
  fireEvent.change(input, { target: { value: "IDEA-039" } });
  click("Commencer l’évaluation");
  expect(screen.getByRole("dialog").textContent).toContain("IDEA-039");
  click("Valider et terminer");
  expect(screen.queryByRole("dialog")).toBeNull();
  click("Afficher toutes les idées");
  fireEvent.change(screen.getByLabelText("Direction"), {
    target: { value: "Maintenance" },
  });
  expect(screen.queryByLabelText(/Ouvrir IDEA-002/)).toBeNull();
  click(/Ouvrir IDEA-001/);
  click("Fiche suivante");
  click("Fiche précédente");
  click("Innovation 4");
  click("Valider et continuer");
  view.unmount();
  render(<App />);
  click(/Ouvrir IDEA-001/);
  expect(within(screen.getByRole("dialog")).getByText(/18\/20/)).toBeTruthy();
  expect(
    screen
      .getByRole("button", { name: "Innovation 4" })
      .hasAttribute("disabled") || document.querySelector("fieldset")?.disabled,
  ).toBeTruthy();
  expect(screen.getByText("Modifier l’évaluation")).toBeTruthy();
  click("Fermer");
  click(/Doublons/);
  click("Garder IDEA-002");
  click("Idées");
  click(/Ouvrir IDEA-014/);
  expect(
    within(screen.getByRole("dialog")).queryByText(/Valider et/),
  ).toBeNull();
  click("Revoir les doublons");
  click(/Sélection jury/);
  click("Sélection avec l’IA");
  click(/Simuler la proposition/);
  expect(document.querySelectorAll(".line")).toHaveLength(0);
  click(/Adopter la sélection/);
  expect(document.querySelectorAll(".line")).toHaveLength(2);
  click(/Imprimer/);
  expect(window.print).toHaveBeenCalled();
  expect(document.querySelectorAll(".report article")).toHaveLength(2);
  fireEvent.click(document.querySelector("#juryList .title")!);
  const confirm = vi
    .spyOn(window, "confirm")
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(true);
  click("Modifier l’évaluation");
  expect(document.querySelectorAll(".line")).toHaveLength(2);
  click("Modifier l’évaluation");
  expect(document.querySelectorAll(".line")).toHaveLength(1);
  click("Valider et terminer");
  expect(document.querySelectorAll(".line")).toHaveLength(1);
  confirm.mockRestore();
}, 15000);

it("filtre en un clic les idees dont l'evaluation reste a valider", () => {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k),
      setItem: (k: string, v: string) => store.set(k, v),
    },
  });
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /Afficher les id/ }));
  expect(
    screen
      .getByRole("button", { name: /Afficher les id/ })
      .getAttribute("aria-pressed"),
  ).toBe("true");
  expect(document.querySelectorAll("tbody tr")).toHaveLength(40);
  expect((screen.getByLabelText("Statut") as HTMLSelectElement).value).toBe(
    "Non valid\u00e9es",
  );
});
